"use client";

import { useEffect, useRef, useState } from "react";
import { useSettings } from "./app-shell";
import { AttendanceFields } from "./attendance-fields";
import { guestDisplayName, type GuestResponse } from "@/lib/guest-attendance";
import { guestCopy } from "@/lib/guest-copy";
import { readGuestHistory, updateGuestHistory } from "@/lib/guest-history";
import { GuestRequestError, guestRepository } from "@/lib/guest-repository";
import type { Status } from "@/lib/types";

export function GuestResponseForm({ eventId, initialGuestId, disabled, saving, setSaving, onSaved }: {
  eventId: string; initialGuestId: string | null; disabled: boolean; saving: boolean;
  setSaving: (saving: boolean) => void; onSaved: () => void;
}) {
  const { language, t } = useSettings();
  const copy = guestCopy[language];
  const busy = useRef(false);
  const draftId = useRef<string | null>(null);
  const [guests, setGuests] = useState<GuestResponse[]>([]);
  const [editing, setEditing] = useState<GuestResponse | null>(null);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<Status>("join");
  const [history, setHistory] = useState<string[]>([]);
  const [matches, setMatches] = useState<GuestResponse[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(false);
  const [loaded, setLoaded] = useState(false);

  function select(guest: GuestResponse | null) {
    setEditing(guest);
    setName(guest?.name ?? "");
    setStatus(guest?.status ?? "join");
    setComment(guest?.comment ?? "");
    setMatches([]);
    setError("");
    setNotice(false);
    draftId.current = null;
  }

  useEffect(() => {
    try { setHistory(readGuestHistory(window.localStorage)); } catch { /* Optional history. */ }
    let active = true;
    void guestRepository.list(eventId).then(items => {
      if (!active) return;
      setGuests(items);
      const initial = items.find(guest => guest.id === initialGuestId && !guest.cancelledAt);
      if (initial) select(initial);
      else if (initialGuestId) setError("conflict");
      setLoaded(true);
    }).catch(() => { if (active) setError("unavailable"); });
    return () => { active = false; };
  }, [eventId, initialGuestId]);

  function clearDuplicate() {
    setMatches([]);
    draftId.current = null;
  }

  function remember(value: string, action: "add" | "remove") {
    try { setHistory(updateGuestHistory(window.localStorage, value, action)); } catch { /* Optional history. */ }
  }

  async function mutate(action: "save" | "cancel" | "restore", guest = editing, allowDuplicate = false) {
    if (!loaded || disabled || busy.current || (action === "save" && !name.trim())) return;
    busy.current = true;
    setSaving(true);
    setError("");
    setNotice(false);
    try {
      if (action === "save") {
        const fields = { name, status, comment, allowDuplicate };
        const saved = guest
          ? await guestRepository.update(guest, { action: "edit", ...fields })
          : await guestRepository.create({ eventId, id: draftId.current ??= crypto.randomUUID(), ...fields });
        remember(saved.name, "add");
        onSaved();
      } else if (guest) {
        const saved = await guestRepository.update(guest, { action });
        setGuests(items => items.some(item => item.id === saved.id)
          ? items.map(item => item.id === saved.id ? saved : item)
          : [...items, saved]);
        if (action === "cancel") select(null);
        else setMatches([]);
        setNotice(true);
      }
    } catch (cause) {
      if (cause instanceof GuestRequestError && cause.code === "DUPLICATE_NAME") {
        setMatches(cause.matches);
      } else if (cause instanceof GuestRequestError && ["CONFLICT", "NOT_FOUND"].includes(cause.code)) {
        try {
          const current = await guestRepository.list(eventId);
          setGuests(current);
          select(current.find(item => item.id === guest?.id && !item.cancelledAt) ?? null);
        } catch { setLoaded(false); }
        setError("conflict");
      } else {
        setError(cause instanceof GuestRequestError && cause.code === "RATE_LIMITED" ? "rate" : "failed");
      }
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const active = guests.filter(guest => !guest.cancelledAt);
  const cancelled = guests.filter(guest => guest.cancelledAt);
  const inactive = disabled || !loaded || saving;
  const message = error === "unavailable" ? copy.unavailable : error === "conflict" ? copy.conflict : error === "rate" ? copy.rate : copy.failed;

  return <form className="guest-form" onSubmit={event => { event.preventDefault(); void mutate("save"); }}>
    {!loaded && !error && <p role="status">{t("loading")}</p>}
    {error && <p className="error-message" role="alert">{message}</p>}
    {notice && <p role="status">{t("answerUpdated")}</p>}
    {active.length > 0 && <div className="field">
      <label htmlFor="guest-existing">{copy.manage}</label>
      <select id="guest-existing" disabled={inactive} value={editing?.id ?? ""} onChange={event =>
        select(active.find(guest => guest.id === event.target.value) ?? null)}>
        <option value="">{copy.new}</option>
        {active.map(guest => <option key={guest.id} value={guest.id}>{guestDisplayName(guest, language)}</option>)}
      </select>
    </div>}
    <div className="field">
      <label htmlFor="guest-name">{copy.name}</label>
      <input id="guest-name" value={name} required maxLength={60} disabled={inactive}
        onChange={event => { setName(event.target.value); clearDuplicate(); }}/>
    </div>
    {!editing && history.length > 0 && <details className="guest-tools">
      <summary>{copy.history}</summary>
      {history.map(item => <div className="guest-tool-row" key={item}>
        <button type="button" className="secondary" disabled={inactive} onClick={() => { setName(item); clearDuplicate(); }}>{item}</button>
        <button type="button" className="secondary" disabled={inactive}
          aria-label={`${copy.removeHistory}: ${item}`} onClick={() => remember(item, "remove")}>×</button>
      </div>)}
    </details>}
    <AttendanceFields status={status} comment={comment} disabled={inactive}
      onStatus={value => { setStatus(value); clearDuplicate(); }}
      onComment={value => { setComment(value); clearDuplicate(); }}/>
    {matches.length > 0 && <section className="guest-tools" aria-label={copy.duplicate}>
      <p role="alert">{copy.duplicate}</p>
      {matches.map(guest => <div className="guest-tool-row" key={guest.id}>
        <span>{guestDisplayName(guest, language)}</span>
        <button type="button" className="secondary" disabled={inactive} onClick={() =>
          guest.cancelledAt ? void mutate("restore", guest) : select(guest)}>
          {guest.cancelledAt ? copy.restore : copy.edit}
        </button>
      </div>)}
      <button type="button" className="secondary" disabled={inactive} onClick={() => void mutate("save", editing, true)}>{copy.separate}</button>
    </section>}
    <button type="submit" className="primary large-action" disabled={inactive || !name.trim()}>{saving ? t("submitting") : t("submit")}</button>
    {editing && <button type="button" className="secondary guest-cancel" disabled={inactive}
      onClick={() => { if (window.confirm(copy.cancelConfirm)) void mutate("cancel"); }}>{copy.cancel}</button>}
    {cancelled.length > 0 && <details className="guest-tools">
      <summary>{copy.cancelled}</summary>
      {cancelled.map(guest => <div className="guest-tool-row" key={guest.id}>
        <span>{guestDisplayName(guest, language)}</span>
        <button type="button" className="secondary" disabled={inactive} onClick={() => void mutate("restore", guest)}>{copy.restore}</button>
      </div>)}
    </details>}
  </form>;
}
