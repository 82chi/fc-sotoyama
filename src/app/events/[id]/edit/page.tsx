"use client";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { eventRepository } from "@/lib/event-repository";
import { Event } from "@/lib/types";
import { formatDate } from "@/components/ui";

export default function EditEvent() {
  const {id}=useParams<{id:string}>(); const router=useRouter(); const [event,setEvent]=useState<Event>(); const [date,setDate]=useState(""); const [time,setTime]=useState(""); const [saving,setSaving]=useState(false);
  useEffect(()=>{const current=eventRepository.events().find(item=>item.id===id);setEvent(current);setDate(current?.date||"");setTime(current?.time||"");},[id]);
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!event)return;setSaving(true);try{const f=new FormData(e.currentTarget);eventRepository.update({...event,date,time,venue:String(f.get("venue")),venueUrl:String(f.get("venueUrl")||""),notes:String(f.get("notes")||"")});router.push(`/events/${id}?updated=event`);}finally{setSaving(false);}}
  if(!event)return <main className="app"><div className="page-loading"><span className="spinner"/>読み込み中...</div></main>;
  return <main className="app"><button className="back" onClick={()=>router.push(`/events/${id}`)}>‹ 詳細に戻る</button><form className="form-card" onSubmit={submit}><h1>予定を編集</h1><div className="field"><label>日付</label><div className="picker-field"><span aria-hidden>▣</span><strong>{new Date(`${date}T00:00:00`).getFullYear()}年{formatDate(date)}</strong><span aria-hidden>›</span><input aria-label="日付" type="date" value={date} onChange={e=>setDate(e.target.value)} required/></div></div><div className="field"><label>開始時間</label><div className="picker-field"><span aria-hidden>◷</span><strong>{time}</strong><span aria-hidden>›</span><input aria-label="開始時間" type="time" value={time} onChange={e=>setTime(e.target.value)} required/></div></div><div className="field"><label>会場名</label><input name="venue" defaultValue={event.venue} required/></div><div className="field optional"><label>会場URL <small>任意</small></label><input name="venueUrl" type="url" defaultValue={event.venueUrl||""} placeholder="https://maps.google.com/..."/></div><div className="field optional"><label>備考 <small>任意</small></label><textarea name="notes" defaultValue={event.notes||""} placeholder="集合時間や持ち物など"/></div><button className="primary large-action" type="submit" disabled={saving}>{saving?"保存中...":"変更を保存"}</button></form></main>;
}
