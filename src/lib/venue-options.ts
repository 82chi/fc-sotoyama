"use client";

import { safeVenueUrl } from "./event-repository";

export type VenueOption = { venue: string; venueUrl: string };

export const venuePresets: VenueOption[] = [
  {
    venue: "J-GREEN堺",
    venueUrl: "https://jgreen-sakai.jp/",
  },
  {
    venue: "舞洲スポーツアイランド",
    venueUrl: "https://maps.app.goo.gl/PHHpgK2ERW1zohWr9?g_st=ic",
  },
  {
    venue: "大浜北公園",
    venueUrl: "https://maps.app.goo.gl/Jh2sLBnYciUv7uKP8?g_st=ic",
  },
  {
    venue: "ZEROフットサルパーク堺東",
    venueUrl: "https://maps.app.goo.gl/Mr61KQ7xGtZwFmNFA?g_st=ic",
  },
];

export const VENUE_HISTORY_KEY = "fc-sotoyama-venue-history";
const MAX_VENUE_HISTORY = 8;

export function parseVenueHistory(value: string | null): VenueOption[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const venue = "venue" in item && typeof item.venue === "string" ? item.venue.trim() : "";
      const rawUrl = "venueUrl" in item && typeof item.venueUrl === "string" ? item.venueUrl : "";
      const venueUrl = safeVenueUrl(rawUrl);
      if (!venue || venue.length > 200 || venueUrl === null) return [];
      return [{ venue, venueUrl }];
    }).slice(0, MAX_VENUE_HISTORY);
  } catch {
    return [];
  }
}

export function getVenueHistory(): VenueOption[] {
  if (typeof window === "undefined") return [];
  try {
    return parseVenueHistory(localStorage.getItem(VENUE_HISTORY_KEY));
  } catch {
    return [];
  }
}

export function saveVenueHistory(option: VenueOption): VenueOption[] {
  const venue = option.venue.trim();
  const venueUrl = safeVenueUrl(option.venueUrl);
  if (!venue || venue.length > 200 || venueUrl === null) return getVenueHistory();
  const next = [
    { venue, venueUrl },
    ...getVenueHistory().filter((item) => item.venue.toLocaleLowerCase("ja") !== venue.toLocaleLowerCase("ja")),
  ].slice(0, MAX_VENUE_HISTORY);
  try {
    localStorage.setItem(VENUE_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // History is an optional convenience; event creation must still succeed.
  }
  return next;
}
