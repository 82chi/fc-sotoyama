"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Event, Response } from "@/lib/types";
import { eventRepository } from "@/lib/event-repository";
import { EventCard, Header, isPast } from "@/components/ui";
import { useSettings } from "@/components/app-shell";
import { HomeLoading } from "@/components/home-loading";

export default function Home() {
  const {t}=useSettings();
  const [events, setEvents] = useState<Event[]>([]); const [responses, setResponses] = useState<Response[]>([]); const [showPast, setShowPast] = useState(false); const [refreshing, setRefreshing] = useState(false); const [error,setError]=useState(false); const [toast,setToast]=useState<{id:number;success:boolean}|null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const requestInFlight = useRef(false);
  const load = useCallback(async (revalidate = false) => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    if (revalidate) setRefreshing(true);
    setError(false);
    try {
      const [nextEvents,nextResponses] = await Promise.all([eventRepository.listEvents(),eventRepository.listResponses()]);
      setEvents(nextEvents);
      setResponses(nextResponses);
      setLoaded(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
      requestInFlight.current = false;
    }
  }, []);
  useEffect(() => {
    void load();
    const revalidateWhenVisible = () => {
      if (document.visibilityState === "visible") void load(true);
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) revalidateWhenVisible();
    };
    document.addEventListener("visibilitychange", revalidateWhenVisible);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", revalidateWhenVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [load]);
  useEffect(() => { if(!toast)return; const timer=window.setTimeout(()=>setToast(current=>current?.id===toast.id?null:current),1800); return ()=>window.clearTimeout(timer); }, [toast]);
  function showCopyResult(success:boolean){setToast({id:Date.now(),success});}
  const current = events.filter(e => !isPast(e)).sort((a,b)=>a.date.localeCompare(b.date)); const past = events.filter(e => isPast(e)).sort((a,b)=>b.date.localeCompare(a.date));
  return <main className="app">
    <Header/>
    {error&&<div className="error-message" role="alert">{t("refreshFailed")}</div>}
    <div className="section-heading"><h2 className="section-title">{t("upcoming")}</h2></div>
    {loading ? <HomeLoading label={t("loading")}/> : <>
      {refreshing && <HomeLoading label={t("loading")} compact/>}
      {loaded && (current.length ? current.map(e=><EventCard key={e.id} event={e} responses={responses} onCopyResult={showCopyResult}/>) : !refreshing && !error && <div className="card detail">{t("noEvents")}</div>)}
      {loaded && past.length > 0 && <><button className="toggle" onClick={()=>setShowPast(!showPast)}>{showPast ? t("closePast") : t("viewPast")}</button>{showPast && <section>{past.map(e=><EventCard key={e.id} event={e} responses={responses}/>)}</section>}</>}
    </>}
    {toast&&<div className={`copy-toast ${toast.success?"success":"error"}`} role={toast.success?"status":"alert"} aria-live={toast.success?"polite":"assertive"}><span aria-hidden>{toast.success?"✓":"!"}</span>{toast.success?t("shareCopied"):t("copyFailed")}</div>}
  </main>;
}
