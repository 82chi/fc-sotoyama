"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Event, Response, Status } from "@/lib/types";
import { getDeviceMemberId } from "@/lib/device-member";
import { useSettings } from "./app-shell";
export const labels: Record<Status,string> = { join:"参加", pending:"未定", absent:"不参加" };
type HeaderProps = {
  onRefresh?: () => void;
  refreshing?: boolean;
  refreshLabel?: string;
  refreshingLabel?: string;
};

type RefreshButtonProps = Required<Pick<HeaderProps, "refreshing" | "refreshLabel" | "refreshingLabel">> & {
  onRefresh: () => void;
  className?: string;
};

export function RefreshButton({ onRefresh, refreshing, refreshLabel, refreshingLabel, className = "" }: RefreshButtonProps) {
  return <button className={`header-refresh ${className}`} type="button" aria-label={refreshLabel} aria-busy={refreshing || undefined} onClick={onRefresh} disabled={refreshing}><span className={refreshing ? "ball-spin" : ""} aria-hidden>⚽</span><span>{refreshing ? refreshingLabel : refreshLabel}</span></button>;
}

export function Header({ onRefresh, refreshing = false, refreshLabel = "更新", refreshingLabel = "更新中..." }: HeaderProps) {
  return <header className="header"><div className="brand">FC SOTOYAMA</div>{onRefresh ? <RefreshButton onRefresh={onRefresh} refreshing={refreshing} refreshLabel={refreshLabel} refreshingLabel={refreshingLabel}/> : <span className="ball" aria-hidden>⚽</span>}</header>;
}
export function formatDate(date: string, language:"ja"|"en"="ja") { const d = new Date(`${date}T00:00:00`); if(language==="en"){const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];const days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];return `${months[d.getMonth()]} ${d.getDate()} (${days[d.getDay()]})`;} return `${d.getMonth()+1}月${d.getDate()}日（${["日","月","火","水","木","金","土"][d.getDay()]}）`; }
function tokyoParts(now=new Date()){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(now);return Object.fromEntries(p.filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));}
export function isPast(event: Event, now=new Date()) { const p=tokyoParts(now); return `${p.year}-${p.month}-${p.day}`>event.date; }
export function eventCountdown(event:Event,language:"ja"|"en",now=new Date()){if(isPast(event,now))return null;const p=tokyoParts(now);const today=`${p.year}-${p.month}-${p.day}`;if(event.date>today){const start=new Date(`${event.date}T00:00:00Z`).getTime(), current=new Date(`${today}T00:00:00Z`).getTime();const days=Math.round((start-current)/86400000);return days===1?(language==="en"?"Tomorrow":"明日"):(language==="en"?`In ${days} days`:`あと${days}日`);}const start=new Date(`${event.date}T${event.time}:00+09:00`).getTime(),remaining=start-now.getTime();if(remaining<=0)return language==="en"?"Started":"開始済み";if(remaining<3600000)return language==="en"?"Starting soon":"まもなく";const hours=Math.ceil(remaining/3600000);return language==="en"?`In ${hours} hours`:`あと${hours}時間`;}
export function EventCard({ event, responses }: { event: Event; responses: Response[] }) { const {language,t}=useSettings(); const [memberId,setMemberId]=useState<string|null>(null); useEffect(()=>setMemberId(getDeviceMemberId()),[]); const counts = {join:0,pending:0,absent:0}; responses.filter(r=>r.eventId===event.id).forEach(r=>counts[r.status]++); const past = isPast(event); const countdown=eventCountdown(event,language); const started = countdown === (language === "en" ? "Started" : "開始済み"); const hasResponse=memberId ? responses.some(response=>response.eventId===event.id&&response.memberId===memberId) : false; return <article className="event card"><Link className="event-main-link" href={`/events/${event.id}`}><div className="event-top"><div className="event-title"><span className="date">{formatDate(event.date,language)}</span><span className="time">{event.time}〜</span></div>{past?<span className="badge done">{t("completed")}</span>:countdown&&<span className={`badge countdown ${started ? "started" : ""}`}>{countdown}</span>}</div><span className="card-chevron" aria-hidden>›</span></Link>{event.venueUrl ? <a className="venue venue-link" href={event.venueUrl} target="_blank" rel="noreferrer">📍 {event.venue} ↗</a> : <span className="venue">📍 {event.venue}</span>}<div className="counts"><span className="pill join">● {t("going")} {counts.join}</span><span className="pill pending">● {t("maybe")} {counts.pending}</span></div>{!past&&<Link className="card-response" href={`/events/${event.id}/respond`}>{hasResponse?t("editResponse"):t("respond")}</Link>}</article>; }
