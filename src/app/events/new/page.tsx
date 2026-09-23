"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { eventRepository, safeVenueUrl } from "@/lib/event-repository";
import { formatDate } from "@/components/ui";
import { useSettings } from "@/components/app-shell";
import { parseDateOnly, tokyoNowParts } from "@/lib/date-time";
import { getVenueHistory, saveVenueHistory, VenueOption, venuePresets } from "@/lib/venue-options";

type VenueMode = "preset" | "custom";

export default function NewEvent() {
  const router = useRouter();
  const { language, t } = useSettings();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [venueMode, setVenueMode] = useState<VenueMode>("custom");
  const [venue, setVenue] = useState("");
  const [venueUrl, setVenueUrl] = useState("");
  const [venueHistory, setVenueHistory] = useState<VenueOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dateParts = parseDateOnly(date);

  useEffect(() => {
    const current = tokyoNowParts();
    setDate(`${current.year}-${current.month}-${current.day}`);
    setVenueHistory(getVenueHistory());
  }, []);

  function choosePreset(preset: VenueOption) {
    setVenueMode("preset");
    setVenue(preset.venue);
    setVenueUrl(preset.venueUrl);
  }

  function chooseCustom() {
    setVenueMode("custom");
    setVenue("");
    setVenueUrl("");
  }

  function chooseHistory(value: string) {
    const item = venueHistory.find(option => option.venue === value);
    if (!item) return;
    setVenue(item.venue);
    setVenueUrl(item.venueUrl);
  }

  async function submit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const form = new FormData(submitEvent.currentTarget);
      const normalizedVenue = venue.trim();
      const normalizedVenueUrl = safeVenueUrl(venueUrl);
      if (!normalizedVenue) {
        setError(language === "en" ? "Enter a venue." : "会場名を入力してください。");
        return;
      }
      if (normalizedVenueUrl === null) {
        setError(language === "en" ? "Enter a valid http or https URL." : "会場URLはhttpまたはhttpsで入力してください。");
        return;
      }
      const id = crypto.randomUUID();
      await eventRepository.createEvent({ id, date, time, venue: normalizedVenue, venueUrl: normalizedVenueUrl, notes: String(form.get("notes") || "") });
      if (venueMode === "custom") setVenueHistory(saveVenueHistory({ venue: normalizedVenue, venueUrl: normalizedVenueUrl }));
      router.push("/");
    } catch {
      setError(language === "en" ? "Could not save the event." : "予定の保存に失敗しました。");
    } finally {
      setSaving(false);
    }
  }

  return <main className="app">
    <button className="back" onClick={() => router.back()}>‹ {t("backHome")}</button>
    <form className="form-card" onSubmit={submit}>
      <h1>{t("createEvent")}</h1>
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="field">
        <label>{t("date")}</label>
        <div className="picker-field"><span>▣</span><strong>{dateParts ? (language === "ja" ? `${dateParts.year}年${formatDate(date, language)}` : formatDate(date, language)) : ""}</strong><span>›</span><input aria-label={t("date")} type="date" value={date} onChange={changeEvent => setDate(changeEvent.target.value)} required/></div>
      </div>
      <div className="field">
        <label>{t("startTime")}</label>
        <div className="picker-field"><span>◷</span><strong>{time}</strong><span>›</span><input aria-label={t("startTime")} type="time" value={time} onChange={changeEvent => setTime(changeEvent.target.value)} required/></div>
      </div>
      <fieldset className="venue-picker">
        <legend>{t("venueChoice")}</legend>
        <div className="venue-mode-grid">
          {venuePresets.map(preset => <button type="button" className={venueMode === "preset" && venue === preset.venue ? "active" : ""} onClick={() => choosePreset(preset)} key={preset.venue}>{t("presetVenue")}<small>{preset.venue}</small></button>)}
          <button type="button" className={venueMode === "custom" ? "active" : ""} onClick={chooseCustom}>{t("customVenue")}</button>
        </div>
      </fieldset>
      {venueMode === "custom" && venueHistory.length > 0 && <div className="field recent-venues">
        <label>{t("recentVenues")}</label>
        <select value="" onChange={changeEvent => chooseHistory(changeEvent.target.value)}><option value="">{t("chooseRecentVenue")}</option>{venueHistory.map(item => <option value={item.venue} key={item.venue}>{item.venue}</option>)}</select>
      </div>}
      <div className="field">
        <label>{t("venue")}</label>
        <input name="venue" value={venue} onChange={changeEvent => setVenue(changeEvent.target.value)} placeholder="J-GREEN堺" required readOnly={venueMode === "preset"}/>
      </div>
      <div className="field optional">
        <label>{t("venueUrl")} <small>{language === "ja" ? "任意" : "Optional"}</small></label>
        <input name="venueUrl" type="url" value={venueUrl} onChange={changeEvent => setVenueUrl(changeEvent.target.value)} placeholder="https://maps.google.com/..." readOnly={venueMode === "preset"}/>
      </div>
      <div className="field optional">
        <label>{t("notes")} <small>{language === "ja" ? "任意" : "Optional"}</small></label>
        <textarea name="notes" placeholder={language === "en" ? "Meeting time or notes" : "集合時間や持ち物など"}/>
      </div>
      <button className="primary large-action" type="submit" disabled={saving}>{saving ? t("saving") : t("create")}</button>
    </form>
  </main>;
}
