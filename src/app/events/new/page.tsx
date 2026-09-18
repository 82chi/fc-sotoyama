"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { eventRepository } from "@/lib/event-repository";
import { formatDate } from "@/components/ui";
import { useSettings } from "@/components/app-shell";

export default function NewEvent() {
  const router = useRouter(); const {language,t}=useSettings(); const [date, setDate] = useState("2026-09-26"); const [time, setTime] = useState("19:00"); const [saving,setSaving]=useState(false);
  function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); setSaving(true); try { const f = new FormData(e.currentTarget); const id = `e-${Date.now()}`; eventRepository.create({ id, date, time, venue: String(f.get("venue")), venueUrl: String(f.get("venueUrl") || ""), notes: String(f.get("notes") || "") }); router.push(`/events/${id}`); } finally { setSaving(false); } }
  return <main className="app"><button className="back" onClick={()=>router.back()}>‹ {t("backHome")}</button><form className="form-card" onSubmit={submit}><h1>{t("createEvent")}</h1><div className="field"><label>{t("date")}</label><div className="picker-field"><span aria-hidden>▣</span><strong>{language==="ja"?`${new Date(`${date}T00:00:00`).getFullYear()}年${formatDate(date,language)}`:formatDate(date,language)}</strong><span aria-hidden>›</span><input aria-label={t("date")} type="date" value={date} onChange={e=>setDate(e.target.value)} required/></div></div><div className="field"><label>{t("startTime")}</label><div className="picker-field"><span aria-hidden>◷</span><strong>{time}</strong><span aria-hidden>›</span><input aria-label={t("startTime")} type="time" value={time} onChange={e=>setTime(e.target.value)} required/></div></div><div className="field"><label>{t("venue")}</label><input name="venue" placeholder="J-GREEN堺" required/></div><div className="field optional"><label>{t("venueUrl")} <small>{language==="ja"?"任意":"Optional"}</small></label><input name="venueUrl" type="url" placeholder="https://maps.google.com/..."/></div><div className="field optional"><label>{t("notes")} <small>{language==="ja"?"任意":"Optional"}</small></label><textarea name="notes" placeholder="集合時間や持ち物など"/></div><button className="primary large-action" type="submit" disabled={saving}>{saving?t("saving"):t("create")}</button></form></main>;
}
