"use client";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { eventRepository } from "@/lib/event-repository";
import { Event } from "@/lib/types";
import { formatDate } from "@/components/ui";
import { useSettings } from "@/components/app-shell";

export default function EditEvent() {
  const {id}=useParams<{id:string}>(); const router=useRouter(); const {language,t}=useSettings(); const [event,setEvent]=useState<Event>(); const [date,setDate]=useState(""); const [time,setTime]=useState(""); const [saving,setSaving]=useState(false);
  useEffect(()=>{const current=eventRepository.events().find(item=>item.id===id);setEvent(current);setDate(current?.date||"");setTime(current?.time||"");},[id]);
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!event)return;setSaving(true);try{const f=new FormData(e.currentTarget);eventRepository.update({...event,date,time,venue:String(f.get("venue")),venueUrl:String(f.get("venueUrl")||""),notes:String(f.get("notes")||"")});router.push(`/events/${id}?updated=event`);}finally{setSaving(false);}}
  if(!event)return <main className="app"><div className="page-loading"><span className="spinner"/>{t("loading")}</div></main>;
  return <main className="app"><button className="back" onClick={()=>router.push(`/events/${id}`)}>‹ {t("backDetail")}</button><form className="form-card" onSubmit={submit}><h1>{t("editEvent")}</h1><div className="field"><label>{t("date")}</label><div className="picker-field"><span aria-hidden>▣</span><strong>{language==="ja"?`${new Date(`${date}T00:00:00`).getFullYear()}年${formatDate(date,language)}`:formatDate(date,language)}</strong><span aria-hidden>›</span><input aria-label={t("date")} type="date" value={date} onChange={e=>setDate(e.target.value)} required/></div></div><div className="field"><label>{t("startTime")}</label><div className="picker-field"><span aria-hidden>◷</span><strong>{time}</strong><span aria-hidden>›</span><input aria-label={t("startTime")} type="time" value={time} onChange={e=>setTime(e.target.value)} required/></div></div><div className="field"><label>{t("venue")}</label><input name="venue" defaultValue={event.venue} required/></div><div className="field optional"><label>{t("venueUrl")} <small>{language==="ja"?"任意":"Optional"}</small></label><input name="venueUrl" type="url" defaultValue={event.venueUrl||""} placeholder="https://maps.google.com/..."/></div><div className="field optional"><label>{t("notes")} <small>{language==="ja"?"任意":"Optional"}</small></label><textarea name="notes" defaultValue={event.notes||""} placeholder="集合時間や持ち物など"/></div><button className="primary large-action" type="submit" disabled={saving}>{saving?t("saving"):t("saveChanges")}</button></form></main>;
}
