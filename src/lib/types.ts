export type Status = "join" | "pending" | "absent";
export type Member = { id: string; name: string; number: number | null; active: boolean };
export type Event = { id: string; date: string; time: string; venue: string; venueUrl?: string; notes?: string };
export type Response = { eventId: string; memberId: string; status: Status; comment?: string; updatedAt: string };
