"use client";
import { seedEvents, seedResponses } from "./mock-data";
import { Event, Response, Status } from "./types";
const EVENTS="fc-sotoyama-events", RESPONSES="fc-sotoyama-responses";
const isStatus=(v:unknown):v is Status=>v==="join"||v==="pending"||v==="absent";
const isEvent=(v:unknown):v is Event=>!!v&&typeof v==="object"&&typeof (v as Event).id==="string"&&typeof (v as Event).date==="string"&&typeof (v as Event).time==="string"&&typeof (v as Event).venue==="string";
const isResponse=(v:unknown):v is Response=>!!v&&typeof v==="object"&&typeof (v as Response).eventId==="string"&&typeof (v as Response).memberId==="string"&&isStatus((v as Response).status)&&typeof (v as Response).updatedAt==="string";
function read<T>(key:string,fallback:T[],guard:(v:unknown)=>v is T):T[]{if(typeof window==="undefined")return fallback;try{const raw=localStorage.getItem(key);if(!raw)return fallback;const parsed:unknown=JSON.parse(raw);return Array.isArray(parsed)?parsed.filter(guard):fallback;}catch{return fallback;}}
function write<T>(key:string,value:T[]){localStorage.setItem(key,JSON.stringify(value));}
export function safeVenueUrl(value:string){if(!value)return "";try{const url=new URL(value);return url.protocol==="http:"||url.protocol==="https:"?url.toString():null;}catch{return null;}}
export const eventRepository={
  events:()=>read(EVENTS,seedEvents,isEvent), responses:()=>read(RESPONSES,seedResponses,isResponse),
  async listEvents(){return read(EVENTS,seedEvents,isEvent);}, async listResponses(){return read(RESPONSES,seedResponses,isResponse);},
  async getEvent(id:string){return (await this.listEvents()).find(event=>event.id===id);},
  async createEvent(event:Event){const all=await this.listEvents();write(EVENTS,[...all,event]);return event;},
  create(event:Event){write(EVENTS,[...this.events(),event]);},
  async updateEvent(event:Event){const all=await this.listEvents();if(!all.some(item=>item.id===event.id))throw new Error("Event not found");write(EVENTS,all.map(item=>item.id===event.id?event:item));return event;},
  update(event:Event){write(EVENTS,this.events().map(item=>item.id===event.id?event:item));},
  async deleteEvent(eventId:string){const events=await this.listEvents(),responses=await this.listResponses();write(EVENTS,events.filter(event=>event.id!==eventId));write(RESPONSES,responses.filter(response=>response.eventId!==eventId));},
  remove(eventId:string){write(EVENTS,this.events().filter(event=>event.id!==eventId));write(RESPONSES,this.responses().filter(response=>response.eventId!==eventId));},
  async upsertResponse(response:Response){const all=await this.listResponses();write(RESPONSES,[...all.filter(item=>!(item.eventId===response.eventId&&item.memberId===response.memberId)),response]);return response;}
};
