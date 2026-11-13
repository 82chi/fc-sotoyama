"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { eventRepository } from "@/lib/event-repository";
import { members } from "@/lib/mock-data";
import { Event, Response, Status } from "@/lib/types";
import { formatDate, RefreshButton } from "@/components/ui";
import { getDeviceMemberId } from "@/lib/device-member";
import { useSettings } from "@/components/app-shell";
import { countGuestResponses, guestDisplayName, type GuestResponse } from "@/lib/guest-attendance";
import { guestCopy } from "@/lib/guest-copy";
import { guestRepository } from "@/lib/guest-repository";
const sortOptions = [["number","numberOrder"],["name","nameOrder"]] as const;
type Sort = (typeof sortOptions)[number][0];

function GuestMember({ guest, language }: { guest: GuestResponse; language: "ja" | "en" }) {
  const name = guestDisplayName(guest, language);
  const copy = guestCopy[language];
  return <div className="member guest-member">
    <span className="name">{name} <small className="guest-label">{copy.guest}</small></span>
    <Link className="guest-edit-link" href={`/events/${guest.eventId}/respond?guest=${guest.id}`}
      aria-label={`${copy.edit}: ${name}`}>{copy.edit}</Link>
    {guest.comment && <span className="comment">{guest.comment}</span>}
  </div>;
}

export default function EventDetail() {
  const { id } = useParams<{id:string}>(); const router=useRouter();
  const {language,t}=useSettings();
  const [event,setEvent]=useState<Event>(); const [responses,setResponses]=useState<Response[]>([]); const [memberId,setMemberId]=useState<string|null>(null); const [expanded,setExpanded]=useState<Record<Status,boolean>>({join:true,pending:false,absent:false}); const [sort,setSort]=useState<Sort>("number"); const [sortOpen,setSortOpen]=useState(false); const [notice,setNotice]=useState(""); const [error,setError]=useState(""); const [loading,setLoading]=useState(true); const [responsesLoading,setResponsesLoading]=useState(true); const [refreshing,setRefreshing]=useState(false); const [deleting,setDeleting]=useState(false); const [confirmDelete,setConfirmDelete]=useState(false);
  const fetchEvent = useCallback(() => eventRepository.getEvent(id),[id]);
  const fetchResponses = useCallback(() => eventRepository.listResponses(id),[id]);
  const [guestList, setGuestList] = useState<{ eventId: string; rows: GuestResponse[] }>({ eventId: "", rows: [] });
  const [guestError, setGuestError] = useState(false);
  const [guestRefresh, setGuestRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    void guestRepository.list(id).then(rows => {
      if (active) {
        setGuestList({ eventId: id, rows });
        setGuestError(false);
      }
    }).catch(() => { if (active) setGuestError(true); });
    return () => { active = false; };
  }, [id, guestRefresh]);
  useEffect(()=>{let active=true;setLoading(true);setResponsesLoading(true);void fetchEvent().then(nextEvent=>{if(active)setEvent(nextEvent);}).catch(()=>{if(active)setError(t("refreshFailed"));}).finally(()=>{if(active)setLoading(false);});void fetchResponses().then(nextResponses=>{if(active)setResponses(nextResponses);}).catch(()=>{if(active)setError(t("refreshFailed"));}).finally(()=>{if(active)setResponsesLoading(false);});setMemberId(getDeviceMemberId());const message=new URLSearchParams(window.location.search).get("updated");if(message){setNotice(message==="event" ? t("eventUpdated") : t("answerUpdated"));}return()=>{active=false;};},[fetchEvent,fetchResponses,t]);
  useEffect(()=>{if(notice){const timer=window.setTimeout(()=>setNotice(""),4000); return ()=>window.clearTimeout(timer);}},[notice]);
  async function refresh(){if(refreshing)return;setRefreshing(true);setGuestRefresh(current=>current+1);setResponsesLoading(true);setError("");try{const [[nextEvent,nextResponses]]=await Promise.all([Promise.all([fetchEvent(),fetchResponses()]),new Promise(resolve=>window.setTimeout(resolve,1000))]);setEvent(nextEvent);setResponses(nextResponses);}catch{setError(t("refreshFailed"));}finally{setResponsesLoading(false);setRefreshing(false);}}
  async function remove(){if(!event||deleting)return;setDeleting(true);try{await eventRepository.deleteEvent(event.id,memberId);router.push("/");}catch{setError(t("refreshFailed"));setDeleting(false);}}
  const guests = guestList.eventId === id ? guestList.rows : [];
  const counts = countGuestResponses(guests);
  responses.forEach(response => counts[response.status]++);
  const guestRows: Record<Status, GuestResponse[]> = { join: [], pending: [], absent: [] };
  for (const guest of guests) if (!guest.cancelledAt) guestRows[guest.status].push(guest);
  const listedByStatus=useMemo(()=>{
    const sortMembers=(status:Status)=>responses.filter(r=>r.status===status).flatMap(r=>{const m=members.find(member=>member.id===r.memberId);return m?[{r,m}]:[];}).sort((a,b)=>sort==="name"?a.m.name.localeCompare(b.m.name,"ja"):(a.m.number??Infinity)-(b.m.number??Infinity) || a.m.name.localeCompare(b.m.name,"ja"));
    return {join:sortMembers("join"),pending:sortMembers("pending"),absent:sortMembers("absent")};
  },[responses,sort]);
  if(!event) return <main className="app">{loading?<div className="page-loading"><span className="spinner"/>{t("loading")}</div>:<><button className="back" onClick={()=>router.push("/")}>‹ {t("backHome")}</button><p className="error-message" role="alert">{error||t("refreshFailed")}</p></>}</main>;
  const statusText:Record<Status,string>={join:t("attendance"),pending:t("maybe"),absent:t("notGoing")};
  return <main className="app"><div className="detail-nav"><button className="back" onClick={()=>router.push("/")}>‹ {t("backHome")}</button><div><RefreshButton className="detail-action" onRefresh={refresh} refreshing={refreshing} refreshLabel={t("refresh")} refreshingLabel={t("refreshing")}/><Link className="icon-action detail-action" href={`/events/${id}/edit`}>✎ {t("edit")}</Link><button className="danger-action detail-action" onClick={()=>setConfirmDelete(true)}>⌫ {t("delete")}</button></div></div>{notice&&<div className="success-toast"><strong>✓</strong>{notice}<button onClick={()=>setNotice("")} aria-label="close">×</button></div>}{error&&<div className="error-message">{error}</div>}<section className="detail"><h1>{formatDate(event.date,language)}</h1><div className="event-facts"><div>🕒　{event.time}</div><div>📍　{event.venueUrl ? <a href={event.venueUrl} target="_blank" rel="noreferrer">{event.venue} ↗</a> : event.venue}</div>{event.notes&&<div>📝　{event.notes}</div>}</div></section><Link className="primary attendance-action" href={`/events/${id}/respond`}>✎　{t("respondEdit")}</Link><section className="attendees">{guestError && <p className="guest-warning" role="status">{guestCopy[language].unavailable}</p>}<div className="list-heading"><h2>{t("attendance")}</h2><button className="sort-trigger" onClick={()=>setSortOpen(!sortOpen)} aria-expanded={sortOpen} disabled={responsesLoading}>{t("sort")}</button></div>{responsesLoading?<div className="responses-loading"><span className="spinner"/>{t("loading")}</div>:<>{sortOpen&&<div className="sort-menu">{sortOptions.map(([key,label])=><button type="button" key={key} aria-pressed={sort===key} className={sort===key?"active":""} onClick={()=>{setSort(key);setSortOpen(false);}}>{t(label)}</button>)}</div>}<div className="accordion-list">{(["join","pending","absent"] as Status[]).map(status=><section key={status} className={`accordion-section ${status} ${expanded[status]?"open":""}`}><button className="accordion-trigger" type="button" onClick={()=>setExpanded(current=>({...current,[status]:!current[status]}))} aria-expanded={expanded[status]}><span className="accordion-label"><i aria-hidden/> {statusText[status]} ({counts[status]})</span><span className="accordion-chevron" aria-hidden>{expanded[status]?"⌃":"⌄"}</span></button>{expanded[status]&&<div className="accordion-panel">{listedByStatus[status].map(({m,r})=><div className="member" key={m.id}><span className="number">{m.number===null?"-":String(m.number)}</span><span className="name">{m.name}</span>{r.comment&&<span className="comment">{r.comment}</span>}</div>)}{guestRows[status].map(guest=><GuestMember key={guest.id} guest={guest} language={language}/>)}{!listedByStatus[status].length && !guestRows[status].length && <div className="member">{t("noResponses")}</div>}</div>}</section>)}</div></>}</section>{confirmDelete&&<div className="modal-backdrop" role="presentation"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title"><div className="delete-mark">⌫</div><h2 id="delete-title">{t("deleteQuestion")}</h2><p>{formatDate(event.date,language)}<br/>{event.time}　{event.venue}</p><small>{t("irreversible")}</small><div className="dialog-actions"><button className="secondary" onClick={()=>setConfirmDelete(false)} disabled={deleting}>{t("cancel")}</button><button className="delete-confirm" onClick={remove} disabled={deleting}>{deleting?t("deleting"):t("deleteConfirm")}</button></div></section></div>}</main>;
}
