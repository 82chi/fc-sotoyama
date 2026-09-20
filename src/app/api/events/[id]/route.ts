import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { optionalHttpUrl, requireDate, requireMemberId, requireText, requireTime, requireUuid } from "@/lib/server/validation";
import { parseDateOnly, parseTimeOnly } from "@/lib/date-time";

function eventRow(row: Record<string, unknown>) {
  const date=parseDateOnly(row.date); const time=parseTimeOnly(row.start_time); if(!date||!time)throw new Error("Invalid event date or time from database.");
  return { id: String(row.id), date: date.value, time, venue: String(row.venue), venueUrl: row.venue_url ? String(row.venue_url) : "", notes: row.note ? String(row.note) : "" };
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = requireUuid((await params).id);
    const rows = await sql.query("select id,date,start_time,venue,venue_url,note from events where id=$1 and deleted_at is null", [id]);
    if (!rows[0]) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    return NextResponse.json(eventRow(rows[0]));
  } catch {
    return NextResponse.json({ error: "Could not load event." }, { status: 400 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = requireUuid((await params).id);
    const body = await request.json();
    const date = requireDate(body.date); const time = requireTime(body.time); const venue = requireText(body.venue, "venue", 200, true); const venueUrl = optionalHttpUrl(body.venueUrl); const note = requireText(body.notes ?? "", "notes", 2000);
    const rows = await sql.query("update events set date=$2,start_time=$3,venue=$4,venue_url=$5,note=$6 where id=$1 and deleted_at is null returning id,date,start_time,venue,venue_url,note", [id, date, time, venue, venueUrl, note || null]);
    if (!rows[0]) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    return NextResponse.json(eventRow(rows[0]));
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update event." }, { status: 400 }); }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = requireUuid((await params).id); const body = await request.json().catch(() => ({}));
    const deletedBy = body.memberId ? requireMemberId(body.memberId) : null;
    const rows = await sql.query("update events set deleted_at=now(),deleted_by_member_id=$2 where id=$1 and deleted_at is null returning id", [id, deletedBy]);
    if (!rows[0]) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    return new NextResponse(null, { status: 204 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete event." }, { status: 400 }); }
}
