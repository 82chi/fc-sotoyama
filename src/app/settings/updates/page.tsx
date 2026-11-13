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
      {appUpdates.map(update => <article className="card update-card" key={update.id}>
        <div className="update-heading"><strong>{update.version}</strong>{update.date&&<time>{update.date}</time>}</div>
        <h2>{update.title[language]}</h2>
        <p className={update.summary[language].includes("\n• ") ? "update-summary whitespace-pre-line" : "update-summary"}>{update.summary[language]}</p>
        <div className="update-sections">
          {update.sections.map(section => <section key={section.title.ja}>
            <h3>{section.title[language]}</h3>
            <p>{section.body[language]}</p>
          </section>)}
        </div>
      </article>)}
    </div>
  </main>;
}
