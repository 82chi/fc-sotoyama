import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { optionalHttpUrl, requireDate, requireText, requireTime, requireUuid } from "@/lib/server/validation";
import { parseDateOnly, parseTimeOnly } from "@/lib/date-time";

function eventRow(row: Record<string, unknown>) {
  const date=parseDateOnly(row.date); const time=parseTimeOnly(row.start_time); if(!date||!time)throw new Error("Invalid event date or time from database.");
  return { id: String(row.id), date: date.value, time, venue: String(row.venue), venueUrl: row.venue_url ? String(row.venue_url) : "", notes: row.note ? String(row.note) : "" };
}

export async function GET() {
  try {
    const rows = await sql.query("select id, date, start_time, venue, venue_url, note from events where deleted_at is null order by date, start_time");
    return NextResponse.json(rows.map(eventRow));
  } catch {
    return NextResponse.json({ error: "Could not load events." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const id = requireUuid(body.id);
    const date = requireDate(body.date);
    const time = requireTime(body.time);
    const venue = requireText(body.venue, "venue", 200, true);
    const venueUrl = optionalHttpUrl(body.venueUrl);
    const note = requireText(body.notes ?? "", "notes", 2000);
    const rows = await sql.query("insert into events (id,date,start_time,venue,venue_url,note) values ($1,$2,$3,$4,$5,$6) returning id,date,start_time,venue,venue_url,note", [id, date, time, venue, venueUrl, note || null]);
    return NextResponse.json(eventRow(rows[0]), { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create event." }, { status: 400 });
  }
}
