"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { eventRepository } from "@/lib/event-repository";
import { formatDate } from "@/components/ui";

export default function NewEvent() {
  const router = useRouter(); const [date, setDate] = useState("2026-09-26"); const [time, setTime] = useState("19:00"); const [saving,setSaving]=useState(false);
  function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); setSaving(true); try { const f = new FormData(e.currentTarget); const id = `e-${Date.now()}`; eventRepository.create({ id, date, time, venue: String(f.get("venue")), venueUrl: String(f.get("venueUrl") || ""), notes: String(f.get("notes") || "") }); router.push(`/events/${id}`); } finally { setSaving(false); } }
  return <main className="app"><button className="back" onClick={()=>router.back()}>‹ 戻る</button><form className="form-card" onSubmit={submit}><h1>新しい予定を作成</h1><div className="field"><label>日付</label><div className="picker-field"><span aria-hidden>▣</span><strong>{new Date(`${date}T00:00:00`).getFullYear()}年{formatDate(date)}</strong><span aria-hidden>›</span><input aria-label="日付" type="date" value={date} onChange={e=>setDate(e.target.value)} required/></div></div><div className="field"><label>開始時間</label><div className="picker-field"><span aria-hidden>◷</span><strong>{time}</strong><span aria-hidden>›</span><input aria-label="開始時間" type="time" value={time} onChange={e=>setTime(e.target.value)} required/></div></div><div className="field"><label>会場名</label><input name="venue" placeholder="例：J-GREEN堺" required/></div><div className="field optional"><label>会場URL <small>任意</small></label><input name="venueUrl" type="url" placeholder="https://maps.google.com/..."/></div><div className="field optional"><label>備考 <small>任意</small></label><textarea name="notes" placeholder="集合時間や持ち物など"/></div><button className="primary large-action" type="submit" disabled={saving}>{saving?"保存中...":"予定を作成する"}</button></form></main>;
}
