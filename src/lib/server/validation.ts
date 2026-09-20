import "server-only";
import { members } from "@/lib/mock-data";
import { Status } from "@/lib/types";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const date = /^\d{4}-\d{2}-\d{2}$/;
const time = /^([01]\d|2[0-3]):[0-5]\d$/;

export function requireUuid(value: unknown, field = "id") {
  if (typeof value !== "string" || !uuid.test(value)) throw new Error(`${field} is invalid.`);
  return value;
}

export function requireMemberId(value: unknown) {
  if (typeof value !== "string" || !members.some((member) => member.id === value && member.active)) throw new Error("memberId is invalid.");
  return value;
}

export function requireStatus(value: unknown): Status {
  if (value !== "join" && value !== "pending" && value !== "absent") throw new Error("status is invalid.");
  return value;
}

export function requireDate(value: unknown) {
  if (typeof value !== "string" || !date.test(value) || Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())) throw new Error("date is invalid.");
  return value;
}

export function requireTime(value: unknown) {
  if (typeof value !== "string" || !time.test(value)) throw new Error("startTime is invalid.");
  return value;
}

export function requireText(value: unknown, field: string, max: number, required = false) {
  if (typeof value !== "string") throw new Error(`${field} is invalid.`);
  const text = value.trim();
  if ((required && !text) || text.length > max) throw new Error(`${field} is invalid.`);
  return text;
}

export function optionalHttpUrl(value: unknown) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 2048) throw new Error("venueUrl is invalid.");
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error();
    return url.toString();
  } catch {
    throw new Error("venueUrl is invalid.");
  }
}
