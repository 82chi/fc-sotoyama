import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { requireMemberId, requireStatus, requireText, requireUuid } from "@/lib/server/validation";

export async function GET(request: Request) {
  const rawEventId = new URL(request.url).searchParams.get("eventId");
  let eventId: string | null = null;
  try {
    eventId = rawEventId ? requireUuid(rawEventId, "eventId") : null;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "eventId is invalid." }, { status: 400 });
  }
  try {
    const rows = eventId
      ? await sql.query("select r.event_id,r.member_id,r.status,r.comment,r.updated_at from responses r join events e on e.id=r.event_id where e.deleted_at is null and r.event_id=$1 order by r.updated_at desc", [eventId])
      : await sql.query("select r.event_id,r.member_id,r.status,r.comment,r.updated_at from responses r join events e on e.id=r.event_id where e.deleted_at is null order by r.updated_at desc");
    return NextResponse.json(rows.map((row: Record<string, unknown>) => ({ eventId: String(row.event_id), memberId: String(row.member_id), status: row.status, comment: row.comment ? String(row.comment) : "", updatedAt: new Date(String(row.updated_at)).toISOString() })));
  } catch { return NextResponse.json({ error: "Could not load responses." }, { status: 500 }); }
}

export async function POST(request: Request) {
  try {
    const body = await request.json(); const eventId = requireUuid(body.eventId, "eventId"); const memberId = requireMemberId(body.memberId); const status = requireStatus(body.status); const comment = requireText(body.comment ?? "", "comment", 1000);
    const rows = await sql.query("insert into responses (event_id,member_id,status,comment) select $1,$2,$3,$4 where exists (select 1 from events where id=$1 and deleted_at is null) on conflict (event_id,member_id) do update set status=excluded.status,comment=excluded.comment returning event_id,member_id,status,comment,updated_at", [eventId, memberId, status, comment || null]);
    if (!rows[0]) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    const row = rows[0] as Record<string, unknown>;
    return NextResponse.json({ eventId: String(row.event_id), memberId: String(row.member_id), status: row.status, comment: row.comment ? String(row.comment) : "", updatedAt: new Date(String(row.updated_at)).toISOString() });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save response." }, { status: 400 }); }
}
