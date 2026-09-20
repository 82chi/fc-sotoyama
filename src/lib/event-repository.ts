"use client";
import { Event, Response } from "./types";
async function request<T>(url:string,init?:RequestInit):Promise<T>{const response=await fetch(url,{...init,headers:{"Content-Type":"application/json",...init?.headers},cache:"no-store"});if(!response.ok){const body=await response.json().catch(()=>null);throw new Error(body?.error||"Request failed.");}return response.status===204?undefined as T:response.json() as Promise<T>;}
export function safeVenueUrl(value:string){if(!value)return "";try{const url=new URL(value);return url.protocol==="http:"||url.protocol==="https:"?url.toString():null;}catch{return null;}}
export const eventRepository={
  listEvents:()=>request<Event[]>("/api/events"),listResponses:()=>request<Response[]>("/api/responses"),getEvent:(id:string)=>request<Event>(`/api/events/${encodeURIComponent(id)}`),createEvent:(event:Event)=>request<Event>("/api/events",{method:"POST",body:JSON.stringify(event)}),updateEvent:(event:Event)=>request<Event>(`/api/events/${encodeURIComponent(event.id)}`,{method:"PATCH",body:JSON.stringify(event)}),deleteEvent:(eventId:string,memberId?:string|null)=>request<void>(`/api/events/${encodeURIComponent(eventId)}`,{method:"DELETE",body:JSON.stringify({memberId})}),upsertResponse:(response:Response)=>request<Response>("/api/responses",{method:"POST",body:JSON.stringify(response)})
};
