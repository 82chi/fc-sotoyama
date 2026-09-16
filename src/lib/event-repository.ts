"use client";
import { seedEvents, seedResponses } from "./mock-data";
import { Event, Response } from "./types";
const EVENTS = "fc-sotoyama-events"; const RESPONSES = "fc-sotoyama-responses";
function read<T>(key: string, fallback: T): T { if (typeof window === "undefined") return fallback; const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
function write<T>(key: string, value: T) { localStorage.setItem(key, JSON.stringify(value)); }
export const eventRepository = {
  events: () => read<Event[]>(EVENTS, seedEvents), responses: () => read<Response[]>(RESPONSES, seedResponses),
  create(event: Event) { const all = this.events(); write(EVENTS, [...all, event]); },
  update(event: Event) { const all = this.events(); write(EVENTS, all.map(item => item.id === event.id ? event : item)); },
  remove(eventId: string) { write(EVENTS, this.events().filter(event => event.id !== eventId)); write(RESPONSES, this.responses().filter(response => response.eventId !== eventId)); },
  upsertResponse(response: Response) { const all = this.responses(); const rest = all.filter(r => !(r.eventId === response.eventId && r.memberId === response.memberId)); write(RESPONSES, [...rest, response]); }
};
