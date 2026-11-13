"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Event, Response, Status } from "@/lib/types";
import { getDeviceMemberId } from "@/lib/device-member";
import { isPastDate, parseDateOnly, parseTimeOnly, tokyoNowParts } from "@/lib/date-time";
import { copyText, formatEventShareText } from "@/lib/event-share";
import { APP_VERSION } from "@/lib/app-config";
import type { AttendanceCounts } from "@/lib/guest-attendance";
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
  return <header className="header"><div className="brand"><span>FC SOTOYAMA</span><small>{APP_VERSION}</small></div>{onRefresh ? <RefreshButton onRefresh={onRefresh} refreshing={refreshing} refreshLabel={refreshLabel} refreshingLabel={refreshingLabel}/> : <span className="ball" aria-hidden>⚽</span>}</header>;
}
export function formatDate(date: string, language:"ja"|"en"="ja") { const parts=parseDateOnly(date); if(!parts)return language==="en"?"Invalid date":"日付を確認してください"; const weekday=new Date(Date.UTC(parts.year,parts.month-1,parts.day)).getUTCDay(); if(language==="en"){const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];return `${months[parts.month-1]} ${parts.day} (${days[weekday]})`;} return `${parts.month}月${parts.day}日（${["日","月","火","水","木","金","土"][weekday]}）`; }
export function isPast(event: Event, now=new Date()) { return isPastDate(event.date,now); }
export function eventCountdown(event:Event,language:"ja"|"en",now=new Date()){const date=parseDateOnly(event.date),time=parseTimeOnly(event.time);if(!date||!time)return null;if(isPast(event,now))return null;const p=tokyoNowParts(now),today=`${p.year}-${p.month}-${p.day}`;if(date.value>today){const start=Date.UTC(date.year,date.month-1,date.day),current=Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day)),days=Math.round((start-current)/86400000);return days===1?(language==="en"?"Tomorrow":"明日"):(language==="en"?`In ${days} days`:`${days}日後`);}const [hours,minutes]=time.split(":").map(Number),start=Date.UTC(date.year,date.month-1,date.day,hours-9,minutes),remaining=start-now.getTime();if(remaining<=0)return language==="en"?"Started":"開始済み";if(remaining<3600000)return language==="en"?"Starting soon":"まもなく";const remainingHours=Math.ceil(remaining/3600000);return language==="en"?`In ${remainingHours} ${remainingHours===1?"hour":"hours"}`:`${remainingHours}時間後`;}
type EventCardProps = {
  event: Event;
  responses: Response[];
  guestCounts?: AttendanceCounts;
  onCopyResult?: (success: boolean) => void;
};

export function EventCard({ event, responses, guestCounts, onCopyResult }: EventCardProps) {
  const {language,t}=useSettings();
  const [memberId,setMemberId]=useState<string|null>(null);
  useEffect(()=>setMemberId(getDeviceMemberId()),[]);
  const counts = {join:guestCounts?.join ?? 0,pending:guestCounts?.pending ?? 0,absent:guestCounts?.absent ?? 0};
  responses.filter(r=>r.eventId===event.id).forEach(r=>counts[r.status]++);
  const date=parseDateOnly(event.date),time=parseTimeOnly(event.time);
  if(!date||!time)return <article className="event card"><p className="error-message" role="alert">{language==="en"?"Could not read this event date.":"予定の日付を読み込めませんでした。"}</p></article>;
  const safeEvent={...event,date:date.value,time};
  const past = isPast(safeEvent);
  const countdown=eventCountdown(safeEvent,language);
  const started = countdown === (language === "en" ? "Started" : "開始済み");
  const hasResponse=memberId ? responses.some(response=>response.eventId===event.id&&response.memberId===memberId) : false;

  async function copyShareText() {
    try {
      const shareText=formatEventShareText(safeEvent,counts,language);
      await copyText(shareText);
      onCopyResult?.(true);
    } catch {
      onCopyResult?.(false);
    }
  }

  const detailLabel=`${formatDate(date.value,language)} ${event.venue}`;
  return <article className="event card"><Link className="event-card-hitarea" href={`/events/${event.id}`} aria-label={detailLabel}/><div className="event-top"><div className="event-heading">{!past&&<button className="copy-event-button" type="button" aria-label={t("copyEvent")} title={t("copyEvent")} onClick={copyShareText}><svg viewBox="0 0 24 24" aria-hidden><rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/></svg></button>}<div className="event-title"><span className="date">{formatDate(date.value,language)}</span><span className="time">{time}〜</span></div></div>{past?<span className="badge done">{t("completed")}</span>:countdown&&<span className={`badge countdown ${started ? "started" : ""}`}>{countdown}</span>}</div>{event.venueUrl ? <a className="venue venue-link" href={event.venueUrl} target="_blank" rel="noreferrer">📍 {event.venue} ↗</a> : <span className="venue">📍 {event.venue}</span>}<div className="counts"><span className="pill join">● {t("going")} {counts.join}</span><span className="pill pending">● {t("maybe")} {counts.pending}</span></div>{!past&&<Link className="card-response" href={`/events/${event.id}/respond`}>{hasResponse?t("editResponse"):t("respond")}</Link>}</article>;
}
