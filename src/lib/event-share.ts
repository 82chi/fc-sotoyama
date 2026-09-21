import type { Event } from "./types";
import { parseDateOnly, parseTimeOnly } from "./date-time";
import type { Language } from "./settings";

type ShareCounts = {
  join: number;
  pending: number;
};

function formatShareDate(dateValue: string, language: Language) {
  const date = parseDateOnly(dateValue);
  if (!date) throw new Error("Invalid event date");

  const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
  if (language === "en") {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return `${months[date.month - 1]} ${date.day} (${weekdays[weekday]})`;
  }

  return `${date.month}月${date.day}日（${["日", "月", "火", "水", "木", "金", "土"][weekday]}）`;
}

export function eventResponseUrl(origin: string, eventId: string) {
  return `${origin.replace(/\/$/, "")}/events/${encodeURIComponent(eventId)}/respond`;
}

export function formatEventShareText(event: Event, counts: ShareCounts, language: Language, origin: string) {
  const time = parseTimeOnly(event.time);
  if (!time) throw new Error("Invalid event time");

  const url = eventResponseUrl(origin, event.id);
  const note = event.notes?.trim();

  if (language === "en") {
    return [
      "Respond here:",
      url,
      "",
      `${formatShareDate(event.date, language)} ${time}`,
      `Venue: ${event.venue}`,
      `Going: ${counts.join}  Maybe: ${counts.pending}`,
      ...(note ? [`Note: ${note}`] : []),
    ].join("\n");
  }

  return [
    "回答をする：",
    url,
    "",
    `${formatShareDate(event.date, language)}${time}〜`,
    `場所：${event.venue}`,
    `参加：${counts.join}人　未定：${counts.pending}人`,
    ...(note ? [`備考：${note}`] : []),
  ].join("\n");
}

export async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Continue to the lightweight fallback for older or restricted browsers.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  try {
    if (!document.execCommand("copy")) throw new Error("Clipboard copy failed");
  } finally {
    textarea.remove();
  }
}
