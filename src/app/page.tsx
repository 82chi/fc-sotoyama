"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Event, Response } from "@/lib/types";
import { eventRepository } from "@/lib/event-repository";
import { EventCard, Header, isPast } from "@/components/ui";
import { useSettings } from "@/components/app-shell";

export default function Home() {
  const {t}=useSettings();
  const [events, setEvents] = useState<Event[]>([]); const [responses, setResponses] = useState<Response[]>([]); const [showPast, setShowPast] = useState(false); const [refreshing, setRefreshing] = useState(false); const [notice, setNotice] = useState(false);
  const load = () => { setEvents(eventRepository.events()); setResponses(eventRepository.responses()); };
  useEffect(() => { load(); }, []);
  function refresh() { setRefreshing(true); try { load(); setNotice(true); window.setTimeout(()=>setNotice(false), 2500); } finally { setRefreshing(false); } }
  const current = events.filter(e => !isPast(e)).sort((a,b)=>a.date.localeCompare(b.date)); const past = events.filter(isPast).sort((a,b)=>b.date.localeCompare(a.date));
  return <main className="app"><Header/>{notice&&<div className="inline-toast">{t("updated")}</div>}<Link className="primary" href="/events/new">＋ {t("createEvent")}</Link><div className="section-heading"><h2 className="section-title">{t("upcoming")}</h2><button className="refresh-button" onClick={refresh} disabled={refreshing}>{refreshing ? t("refreshing") : `↻ ${t("refresh")}`}</button></div>{current.length ? current.map(e=><EventCard key={e.id} event={e} responses={responses}/>) : <div className="card detail">{t("noEvents")}</div>}{past.length > 0 && <><button className="toggle" onClick={()=>setShowPast(!showPast)}>{showPast ? t("closePast") : t("viewPast")}</button>{showPast && <section>{past.map(e=><EventCard key={e.id} event={e} responses={responses}/>)}</section>}</>}</main>;
}
