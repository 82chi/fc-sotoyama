"use client";

import { useRouter } from "next/navigation";
import { useSettings } from "@/components/app-shell";
import { APP_VERSION } from "@/lib/app-config";
import styles from "./readme.module.css";

const content = {
  ja: {
    description: "サッカーチーム向けの予定・出欠管理Webアプリ。",
    detail: "スマートフォンを中心に、予定や参加状況をシンプルに確認できます。",
    features: ["予定の作成・共有", "出欠回答・変更・コメント", "参加状況の確認", "日本語 / English", "Light / Dark"],
  },
  en: {
    description: "An event and attendance management web app for a soccer team.",
    detail: "Designed primarily for smartphones, it makes checking events and attendance simple.",
    features: ["Create and share events", "Submit and edit attendance responses and comments", "View attendance", "日本語 / English", "Light / Dark"],
  },
};

const technologies = [
  ["Frontend", "Next.js / React / TypeScript"],
  ["Styling", "Tailwind CSS / CSS"],
  ["Backend / API", "Next.js Route Handlers"],
  ["Database", "Neon PostgreSQL"],
  ["Hosting", "Vercel"],
];

export default function ReadmePage() {
  const router = useRouter();
  const { language, t } = useSettings();
  const text = content[language];

  return <main className="app">
    <button className="back" onClick={() => router.push("/settings")}>‹ {t("backSettings")}</button>
    <header className={styles.header}>
      <h1 className="page-title">README</h1>
      {/* A public repository link can be added here once publication is approved. */}
    </header>
    <article className={`card ${styles.content}`} lang={language}>
      <h2 className={styles.title}>FC SOTOYAMA</h2>
      <p className={styles.description}>{text.description}<br/>{text.detail}</p>
      <section className={styles.section} aria-labelledby="readme-features">
        <h3 id="readme-features">Features</h3>
        <ul>{text.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
      </section>
      <section className={styles.section} aria-labelledby="readme-technologies">
        <h3 id="readme-technologies">Tech Stack</h3>
        <dl className={styles.technologies}>
          {technologies.map(([role, technology]) => <div key={role}>
            <dt>{role}<span aria-hidden> — </span></dt>
            <dd>{technology}</dd>
          </div>)}
        </dl>
      </section>
      <footer className={styles.version}><small>{APP_VERSION}</small></footer>
    </article>
  </main>;
}
