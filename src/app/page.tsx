"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Event, Response } from "@/lib/types";
import { eventRepository } from "@/lib/event-repository";
import { EventCard, Header, isPast } from "@/components/ui";

export default function Home() {
  const [events, setEvents] = useState<Event[]>([]); const [responses, setResponses] = useState<Response[]>([]); const [showPast, setShowPast] = useState(false); const [refreshing, setRefreshing] = useState(false); const [notice, setNotice] = useState(false);
  const load = () => { setEvents(eventRepository.events()); setResponses(eventRepository.responses()); };
  useEffect(() => { load(); }, []);
  function refresh() { setRefreshing(true); try { load(); setNotice(true); window.setTimeout(()=>setNotice(false), 2500); } finally { setRefreshing(false); } }
  const current = events.filter(e => !isPast(e)).sort((a,b)=>a.date.localeCompare(b.date)); const past = events.filter(isPast).sort((a,b)=>b.date.localeCompare(a.date));
  return <main className="app"><Header/>{notice&&<div className="inline-toast">✓ 最新情報に更新しました</div>}<Link className="primary" href="/events/new">＋ 新しい予定を作成</Link><div className="section-heading"><h2 className="section-title">今後の予定</h2><button className="refresh-button" onClick={refresh} disabled={refreshing}>{refreshing ? "更新中..." : "↻ 更新"}</button></div>{current.length ? current.map(e=><EventCard key={e.id} event={e} responses={responses}/>) : <div className="card detail">予定はまだありません</div>}{past.length > 0 && <><button className="toggle" onClick={()=>setShowPast(!showPast)}>{showPast ? "過去の開催を閉じる" : "過去の開催を見る"}</button>{showPast && <section>{past.map(e=><EventCard key={e.id} event={e} responses={responses}/>)}</section>}</>}</main>;
}
