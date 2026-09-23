"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSettings } from "@/components/app-shell";
import { appUpdates } from "@/lib/updates";

export default function UpdatesPage() {
  const router = useRouter();
  const { language, markUpdatesRead, t } = useSettings();

  useEffect(() => markUpdatesRead(), [markUpdatesRead]);

  return <main className="app">
    <button className="back" onClick={() => router.push("/settings")}>‹ {t("backSettings")}</button>
    <h1 className="page-title">{t("updates")}</h1>
    <div className="updates-list">
      {appUpdates.map(update => <article className="card update-card" key={update.version}>
        <div className="update-heading"><strong>{update.version}</strong>{update.date&&<time>{update.date}</time>}</div>
        {update.items.length ? <ul>{update.items.map((item,index)=><li key={index}>{item[language]}</li>)}</ul> : <p>{t("updatesPreparing")}</p>}
      </article>)}
    </div>
  </main>;
}
