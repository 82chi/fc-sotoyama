"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { members } from "@/lib/mock-data";
import { eventRepository } from "@/lib/event-repository";
import { getDeviceMemberId, setDeviceMemberIdIfUnset } from "@/lib/device-member";
import { Event, Status } from "@/lib/types";
import { formatDate } from "@/components/ui";
import { useSettings } from "@/components/app-shell";
import { AttendanceFields } from "@/components/attendance-fields";
import { GuestResponseForm } from "@/components/guest-response-form";
import { guestCopy } from "@/lib/guest-copy";

const guestOption = "guest";

export default function Respond() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { language, t } = useSettings();
  const [eventData, setEventData] = useState<Event>();
  const [eventLoading, setEventLoading] = useState(true);
  const [eventError, setEventError] = useState("");
  const [deviceMemberId, setDeviceMemberIdState] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [status, setStatus] = useState<Status>("join");
  const [comment, setComment] = useState("");
  const [responseLoading, setResponseLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmMemberId, setConfirmMemberId] = useState<string | null>(null);
  const [initialGuestId, setInitialGuestId] = useState<string | null>(null);
  const isGuest = selectedMemberId === guestOption;
  const selectedMember = members.find(member => member.id === selectedMemberId);
  const deviceMember = members.find(member => member.id === deviceMemberId);
  const confirmMember = members.find(member => member.id === confirmMemberId);

  useEffect(() => {
    const savedMemberId = getDeviceMemberId();
    const guestId = new URLSearchParams(window.location.search).get("guest");
    setDeviceMemberIdState(savedMemberId);
    setInitialGuestId(guestId);
    setSelectedMemberId(guestId ? guestOption : savedMemberId || "");
  }, []);

  useEffect(() => {
    let active = true;
    setEventLoading(true);
    void eventRepository.getEvent(id)
      .then(event => { if (active) setEventData(event); })
      .catch(() => { if (active) setEventError(language === "ja" ? "予定の読み込みに失敗しました。" : "Could not load the event."); })
      .finally(() => { if (active) setEventLoading(false); });
    return () => { active = false; };
  }, [id, language]);

  useEffect(() => {
    let active = true;
    setError("");
    setStatus("join");
    setComment("");
    if (!selectedMemberId || selectedMemberId === guestOption) {
      setResponseLoading(false);
      return () => { active = false; };
    }
    setResponseLoading(true);
    const requestedMemberId = selectedMemberId;
    void eventRepository.listResponses(id)
      .then(items => {
        if (!active || requestedMemberId !== selectedMemberId) return;
        const response = items.find(item => item.memberId === requestedMemberId);
        setStatus(response?.status || "join");
        setComment(response?.comment || "");
      })
      .catch(() => { if (active) setError(language === "ja" ? "回答の読み込みに失敗しました。もう一度お試しください。" : "Could not load the response. Please try again."); })
      .finally(() => { if (active) setResponseLoading(false); });
    return () => { active = false; };
  }, [id, language, selectedMemberId]);

  function requestSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (!selectedMember || saving || responseLoading || eventLoading) return;
    let currentDeviceMemberId = deviceMemberId;
    try {
      currentDeviceMemberId = getDeviceMemberId();
    } catch {
      // Keep using the value already loaded by this page when storage is unavailable.
    }
    if (currentDeviceMemberId !== deviceMemberId) setDeviceMemberIdState(currentDeviceMemberId);
    if (currentDeviceMemberId && selectedMemberId !== currentDeviceMemberId) {
      setConfirmMemberId(selectedMemberId);
      return;
    }
    void saveResponse(selectedMemberId);
  }

  async function saveResponse(memberId: string) {
    if (memberId !== selectedMemberId || saving || responseLoading) return;
    setSaving(true);
    setError("");
    try {
      await eventRepository.upsertResponse({ eventId: id, memberId, status, comment, updatedAt: new Date().toISOString() });
      const currentDeviceMemberId = setDeviceMemberIdIfUnset(memberId);
      if (currentDeviceMemberId) setDeviceMemberIdState(currentDeviceMemberId);
      router.push(`/events/${id}?updated=1`);
    } catch {
      setError(language === "ja" ? "回答の保存に失敗しました。もう一度お試しください。" : "Could not save the response. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function continueWithSelectedMember() {
    const memberId = confirmMemberId;
    setConfirmMemberId(null);
    if (memberId) void saveResponse(memberId);
  }

  const submitDisabled = !selectedMemberId || eventLoading || !eventData || responseLoading || saving;

  return <main className="app">
    <button className="back" onClick={() => router.push(`/events/${id}`)}>‹ {t("backDetail")}</button>
    <div className="form-card response-form">
      <h1>{t("attendanceAnswer")}</h1>
      {eventLoading ? <div className="response-event-loading"><span className="spinner"/>{t("loading")}</div> : eventData ? <section className="response-event-summary" aria-label={t("currentEvent")}>
        <strong>{formatDate(eventData.date, language)}</strong>
        <span>🕒　{eventData.time}</span>
        <span>📍　{eventData.venue}</span>
        {eventData.notes && <span>📝　{eventData.notes}</span>}
      </section> : null}
      {eventError && <p className="error-message" role="alert">{eventError}</p>}
      {selectedMember && <p className="device-member-note">{language === "ja" ? `${selectedMember.name}として回答します` : `Responding as ${selectedMember.name}`}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="field">
        <label htmlFor="response-name">{t("yourName")}</label>
        <select id="response-name" value={selectedMemberId} onChange={changeEvent => {
          setInitialGuestId(null);
          setSelectedMemberId(changeEvent.target.value);
        }} disabled={saving}>
          <option value="">{t("yourName")}</option>
          {members.filter(member => member.active).map(member => <option value={member.id} key={member.id}>{member.number === null ? "-" : member.number}　{member.name}</option>)}
          <option value={guestOption}>{guestCopy[language].choose}</option>
        </select>
      </div>
      {isGuest ? <GuestResponseForm key={id} eventId={id} initialGuestId={initialGuestId}
        disabled={eventLoading || !eventData} saving={saving} setSaving={setSaving}
        onSaved={() => router.push(`/events/${id}?updated=1`)}/>
        : <form onSubmit={requestSubmit}>
          <AttendanceFields status={status} comment={comment} disabled={responseLoading || saving}
            onStatus={setStatus} onComment={setComment}/>
          <button className="primary large-action" type="submit" disabled={submitDisabled}>{saving ? t("submitting") : responseLoading ? t("responseLoading") : t("submit")}</button>
        </form>}
    </div>
    {confirmMemberId && deviceMember && confirmMember && <div className="modal-backdrop" role="presentation"><section className="confirm-dialog member-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="member-confirm-title">
      <h2 id="member-confirm-title">{language === "ja" ? "回答者を確認" : "Confirm player"}</h2>
      <p>{language === "ja" ? <>この端末では「{deviceMember.name}」が設定されています。<br/>「{confirmMember.name}」として回答しますか？</> : <>This device is set to “{deviceMember.name}”.<br/>Respond as “{confirmMember.name}”?</>}</p>
      <div className="dialog-actions"><button className="secondary" type="button" onClick={() => setConfirmMemberId(null)} disabled={saving}>{t("cancel")}</button><button className="primary" type="button" onClick={continueWithSelectedMember} disabled={saving}>{t("continueAnswer")}</button></div>
    </section></div>}
  </main>;
}
