import { NextResponse } from "next/server";
import { guestNameKey, type GuestCounts, type GuestResponse } from "@/lib/guest-attendance";
import { sql } from "@/lib/server/db";
import { requireStatus, requireText, requireUuid } from "@/lib/server/validation";
import type { Status } from "@/lib/types";

const recentLimit = 20;
const maxBodyBytes = 8192;

function problem(code: string, status: number, matches?: GuestResponse[]) {
  return NextResponse.json({ code, ...(matches && { matches }) }, {
    status, headers: status === 429 ? { "Retry-After": "60" } : undefined,
  });
}

function rowToGuest(row: Record<string, unknown>): GuestResponse {
  const iso = (value: unknown) => new Date(String(value)).toISOString();
  return {
    id: String(row.id), eventId: String(row.event_id), name: String(row.name),
    nameNumber: Number(row.name_number), status: row.status as Status, comment: String(row.comment),
    createdAt: iso(row.created_at), updatedAt: iso(row.updated_at),
    cancelledAt: row.cancelled_at ? iso(row.cancelled_at) : null, version: Number(row.version),
  };
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") throw new Error();
  const reader = request.body?.getReader();
  if (!reader) throw new Error();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0, text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBodyBytes) { await reader.cancel(); throw new Error(); }
      text += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } finally {
    reader.releaseLock();
  }
}

function fields(body: Record<string, unknown>) {
  const name = requireText(body.name, "name", 60, true);
  const key = guestNameKey(name);
  if (!key || key.length > 240 || /\p{Cc}/u.test(name)) throw new Error();
  if (body.allowDuplicate !== undefined && typeof body.allowDuplicate !== "boolean") throw new Error();
  return {
    name, key, status: requireStatus(body.status),
    comment: requireText(body.comment ?? "", "comment", 1000),
    allowDuplicate: body.allowDuplicate === true,
  };
}

function isCrossOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin !== null && origin !== new URL(request.url).origin;
}

// Same-event writes are serialized before the next statement takes its snapshot.
// This conflicts with soft-delete and other guest writes, but not FK key-share locks.
const lockEvent = (eventId: string) =>
  sql`select id from events where id = ${eventId} and deleted_at is null for no key update`;

const matchingRows = (eventId: string, key: string, id: string) =>
  sql`select * from guest_responses where event_id = ${eventId}
      and (name_key = ${key} or id = ${id}) order by created_at, id`;

export async function GET(request: Request) {
  const eventId = new URL(request.url).searchParams.get("eventId");
  if (eventId !== null) {
    try { requireUuid(eventId, "eventId"); } catch { return problem("INVALID", 400); }
  }
  try {
    if (eventId !== null) {
      const rows = await sql`select g.* from guest_responses g join events e on e.id = g.event_id
        where e.deleted_at is null and g.event_id = ${eventId} order by g.created_at, g.id`;
      return NextResponse.json(rows.map(rowToGuest));
    }
    const rows = await sql`select g.event_id, g.status, count(*)::int as total
      from guest_responses g join events e on e.id = g.event_id
      where e.deleted_at is null and g.cancelled_at is null group by g.event_id, g.status`;
    const counts: GuestCounts = {};
    for (const row of rows) {
      const event = counts[String(row.event_id)] ??= { join: 0, pending: 0, absent: 0 };
      event[row.status as Status] = Number(row.total);
    }
    return NextResponse.json(counts);
  } catch { return problem("FAILED", 500); }
}

export async function POST(request: Request) {
  if (isCrossOrigin(request)) return problem("FORBIDDEN", 403);
  let eventId: string, id: string, input: ReturnType<typeof fields>;
  try {
    const body = await readBody(request);
    eventId = requireUuid(body.eventId, "eventId");
    id = requireUuid(body.id, "id");
    input = fields(body);
  } catch { return problem("INVALID", 400); }

  const { name, key, status, comment, allowDuplicate } = input;
  try {
    const [events, inserted, existing, recent] = await sql.transaction([
      lockEvent(eventId),
      sql`insert into guest_responses (id, event_id, name, name_key, name_number, status, comment)
        select ${id}, e.id, ${name}, ${key},
          (select coalesce(max(g.name_number), 0) + 1 from guest_responses g
           where g.event_id = e.id and g.name_key = ${key}), ${status}, ${comment}
        from events e where e.id = ${eventId} and e.deleted_at is null
          and (${allowDuplicate} or not exists (select 1 from guest_responses g
                where g.event_id = e.id and g.name_key = ${key}))
          and (select count(*) from guest_responses g where g.event_id = e.id
               and g.created_at > clock_timestamp() - interval '1 minute') < ${recentLimit}
        on conflict (id) do nothing returning *`,
      matchingRows(eventId, key, id),
      sql`select count(*)::int as total from guest_responses where event_id = ${eventId}
        and created_at > clock_timestamp() - interval '1 minute'`,
    ], { isolationLevel: "ReadCommitted" });
    if (!events.length) return problem("NOT_FOUND", 404);
    if (inserted[0]) return NextResponse.json(rowToGuest(inserted[0]), { status: 201 });
    const retry = existing.find(row => row.id === id);
    if (retry) return NextResponse.json(rowToGuest(retry));
    if (!allowDuplicate && existing.length) return problem("DUPLICATE_NAME", 409, existing.map(rowToGuest));
    if (Number(recent[0]?.total) >= recentLimit) return problem("RATE_LIMITED", 429);
    return problem("CONFLICT", 409);
  } catch { return problem("FAILED", 500); }
}

export async function PATCH(request: Request) {
  if (isCrossOrigin(request)) return problem("FORBIDDEN", 403);
  let eventId: string, id: string, version: number, action: "edit" | "cancel" | "restore";
  let input: ReturnType<typeof fields> | undefined;
  try {
    const body = await readBody(request);
    eventId = requireUuid(body.eventId, "eventId");
    id = requireUuid(body.id, "id");
    if (typeof body.version !== "number" || !Number.isInteger(body.version) || body.version < 1 || body.version >= 2147483647) throw new Error();
    version = body.version;
    if (body.action !== "edit" && body.action !== "cancel" && body.action !== "restore") throw new Error();
    action = body.action;
    if (action === "edit") input = fields(body);
  } catch { return problem("INVALID", 400); }

  try {
    const mutation = input
      ? sql`update guest_responses g set name = ${input.name}, name_key = ${input.key},
          name_number = case when g.name_key = ${input.key} then g.name_number else
            (select coalesce(max(s.name_number), 0) + 1 from guest_responses s
             where s.event_id = g.event_id and s.name_key = ${input.key}) end,
          status = ${input.status}, comment = ${input.comment},
          updated_at = clock_timestamp(), version = g.version + 1
        where g.id = ${id} and g.event_id = ${eventId} and g.version = ${version}
          and g.cancelled_at is null and exists (select 1 from events e where e.id = g.event_id and e.deleted_at is null)
          and (g.name_key = ${input.key} or ${input.allowDuplicate} or not exists
            (select 1 from guest_responses s where s.event_id = g.event_id and s.name_key = ${input.key}))
        returning g.*`
      : sql`update guest_responses g
        set cancelled_at = case when ${action === "cancel"} then clock_timestamp() else null end,
          updated_at = clock_timestamp(), version = g.version + 1
        where g.id = ${id} and g.event_id = ${eventId} and g.version = ${version}
          and (g.cancelled_at is null) = ${action === "cancel"}
          and exists (select 1 from events e where e.id = g.event_id and e.deleted_at is null)
        returning g.*`;
    const [events, updated, matches] = await sql.transaction([
      lockEvent(eventId), mutation, matchingRows(eventId, input?.key ?? "", id),
    ], { isolationLevel: "ReadCommitted" });
    if (!events.length) return problem("NOT_FOUND", 404);
    if (updated[0]) return NextResponse.json(rowToGuest(updated[0]));
    const current = matches.find(row => row.id === id);
    if (!current) return problem("NOT_FOUND", 404);
    if (input && current.version === version && !current.cancelled_at && current.name_key !== input.key) {
      const others = matches.filter(row => row.id !== id);
      if (others.length) return problem("DUPLICATE_NAME", 409, others.map(rowToGuest));
    }
    return problem("CONFLICT", 409);
  } catch { return problem("FAILED", 500); }
}
