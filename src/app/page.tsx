"use client";
import { useEffect, useState } from "react";
import { Event, Response } from "@/lib/types";
import { eventRepository } from "@/lib/event-repository";
import { EventCard, Header, isPast } from "@/components/ui";
import { useSettings } from "@/components/app-shell";

export default function Home() {
  const {t}=useSettings();
  const [events, setEvents] = useState<Event[]>([]); const [responses, setResponses] = useState<Response[]>([]); const [showPast, setShowPast] = useState(false); const [refreshing, setRefreshing] = useState(false); const [notice, setNotice] = useState(false); const [error,setError]=useState("");
  const load = async () => { const [nextEvents,nextResponses]=await Promise.all([eventRepository.listEvents(),eventRepository.listResponses()]);setEvents(nextEvents);setResponses(nextResponses); };
  useEffect(() => { load().catch(()=>setError("データの読み込みに失敗しました。もう一度お試しください。")); }, []);
  async function refresh() { setRefreshing(true);setError(""); try { await load(); setNotice(true); window.setTimeout(()=>setNotice(false), 2500); } catch {setError("更新に失敗しました。もう一度お試しください。");} finally { setRefreshing(false); } }
  const current = events.filter(e => !isPast(e)).sort((a,b)=>a.date.localeCompare(b.date)); const past = events.filter(e => isPast(e)).sort((a,b)=>b.date.localeCompare(a.date));
  return <main className="app"><Header onRefresh={refresh} refreshing={refreshing} refreshLabel={t("refresh")} refreshingLabel={t("refreshing")}/>{notice&&<div className="inline-toast">{t("updated")}</div>}{error&&<div className="error-message">{error}</div>}<div className="section-heading"><h2 className="section-title">{t("upcoming")}</h2></div>{current.length ? current.map(e=><EventCard key={e.id} event={e} responses={responses}/>) : <div className="card detail">{t("noEvents")}</div>}{past.length > 0 && <><button className="toggle" onClick={()=>setShowPast(!showPast)}>{showPast ? t("closePast") : t("viewPast")}</button>{showPast && <section>{past.map(e=><EventCard key={e.id} event={e} responses={responses}/>)}</section>}</>}</main>;
}
