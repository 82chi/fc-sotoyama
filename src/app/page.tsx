"use client";
import { useEffect, useState } from "react";
import { Event, Response } from "@/lib/types";
import { eventRepository } from "@/lib/event-repository";
import { EventCard, Header, isPast } from "@/components/ui";
import { useSettings } from "@/components/app-shell";

export default function Home() {
  const {t}=useSettings();
  const [events, setEvents] = useState<Event[]>([]); const [responses, setResponses] = useState<Response[]>([]); const [showPast, setShowPast] = useState(false); const [refreshing, setRefreshing] = useState(false); const [error,setError]=useState(""); const [toast,setToast]=useState<{id:number;success:boolean}|null>(null);
  const load = async () => { const [nextEvents,nextResponses]=await Promise.all([eventRepository.listEvents(),eventRepository.listResponses()]);setEvents(nextEvents);setResponses(nextResponses); };
  useEffect(() => { load().catch(()=>setError("データの読み込みに失敗しました。もう一度お試しください。")); }, []);
  useEffect(() => { if(!toast)return; const timer=window.setTimeout(()=>setToast(current=>current?.id===toast.id?null:current),1800); return ()=>window.clearTimeout(timer); }, [toast]);
  async function refresh() { if(refreshing)return; setRefreshing(true);setError(""); try { await Promise.all([load(),new Promise(resolve=>window.setTimeout(resolve,1000))]); } catch {setError(t("refreshFailed"));} finally { setRefreshing(false); } }
  function showCopyResult(success:boolean){setToast({id:Date.now(),success});}
  const current = events.filter(e => !isPast(e)).sort((a,b)=>a.date.localeCompare(b.date)); const past = events.filter(e => isPast(e)).sort((a,b)=>b.date.localeCompare(a.date));
  return <main className="app"><Header onRefresh={refresh} refreshing={refreshing} refreshLabel={t("refresh")} refreshingLabel={t("refreshing")}/>{error&&<div className="error-message">{error}</div>}<div className="section-heading"><h2 className="section-title">{t("upcoming")}</h2></div>{current.length ? current.map(e=><EventCard key={e.id} event={e} responses={responses} onCopyResult={showCopyResult}/>) : <div className="card detail">{t("noEvents")}</div>}{past.length > 0 && <><button className="toggle" onClick={()=>setShowPast(!showPast)}>{showPast ? t("closePast") : t("viewPast")}</button>{showPast && <section>{past.map(e=><EventCard key={e.id} event={e} responses={responses}/>)}</section>}</>}{toast&&<div className={`copy-toast ${toast.success?"success":"error"}`} role={toast.success?"status":"alert"} aria-live={toast.success?"polite":"assertive"}><span aria-hidden>{toast.success?"✓":"!"}</span>{toast.success?t("shareCopied"):t("copyFailed")}</div>}</main>;
}
