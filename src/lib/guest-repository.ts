"use client";

import type { GuestCounts, GuestResponse } from "./guest-attendance";
import type { Status } from "./types";

export class GuestRequestError extends Error {
  constructor(readonly code: string, readonly matches: GuestResponse[] = []) {
    super(code);
  }
}

const endpoint = "/api/guest-responses";

async function request<T>(url: string, method = "GET", body?: object): Promise<T> {
  const response = await fetch(url, {
    method, cache: "no-store",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new GuestRequestError(data?.code ?? "FAILED", Array.isArray(data?.matches) ? data.matches : []);
  }
  return response.json() as Promise<T>;
}

type GuestFields = { name: string; status: Status; comment: string; allowDuplicate: boolean };

export const guestRepository = {
  counts: () => request<GuestCounts>(endpoint),
  list: (eventId: string) => request<GuestResponse[]>(`${endpoint}?eventId=${encodeURIComponent(eventId)}`),
  create: (data: GuestFields & { eventId: string; id: string }) => request<GuestResponse>(endpoint, "POST", data),
  update: (guest: GuestResponse, action: { action: "cancel" | "restore" } | ({ action: "edit" } & GuestFields)) =>
    request<GuestResponse>(endpoint, "PATCH", { ...action, id: guest.id, eventId: guest.eventId, version: guest.version }),
};
