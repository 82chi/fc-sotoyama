import { guestNameKey } from "./guest-attendance";

export const GUEST_HISTORY_KEY = "fc-sotoyama-guest-names";
const limit = 10;

export function readGuestHistory(storage: Storage): string[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(GUEST_HISTORY_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((name): name is string =>
      typeof name === "string" && name.length <= 60 && Boolean(name.trim())).slice(0, limit) : [];
  } catch {
    return [];
  }
}

export function updateGuestHistory(storage: Storage, name: string, action: "add" | "remove") {
  const current = readGuestHistory(storage).filter(item => guestNameKey(item) !== guestNameKey(name));
  const next = (action === "add" ? [name, ...current] : current).slice(0, limit);
  try { storage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next)); } catch { /* Attendance remains saved. */ }
  return next;
}
