import type { Status } from "./types";

export type GuestResponse = {
  id: string;
  eventId: string;
  name: string;
  nameNumber: number;
  status: Status;
  comment: string;
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  version: number;
};

export type AttendanceCounts = Record<Status, number>;
export type GuestCounts = Record<string, AttendanceCounts>;

export function guestNameKey(name: string) {
  return name.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

export function guestDisplayName(guest: Pick<GuestResponse, "name" | "nameNumber">, language: "ja" | "en") {
  if (guest.nameNumber === 1) return guest.name;
  return language === "ja" ? `${guest.name}（${guest.nameNumber}）` : `${guest.name} (${guest.nameNumber})`;
}

export function countGuestResponses(guests: GuestResponse[]): AttendanceCounts {
  const counts: AttendanceCounts = { join: 0, pending: 0, absent: 0 };
  for (const guest of guests) if (!guest.cancelledAt) counts[guest.status]++;
  return counts;
}
