"use client";
import { useRouter } from "next/navigation";
import { useSettings } from "@/components/app-shell";
import { Language } from "@/lib/settings";
export default function LanguageSettings(){const router=useRouter();const {language,setLanguage,t}=useSettings();function choose(value:Language){setLanguage(value);router.push("/settings");}return <main className="app"><button className="back" onClick={()=>router.push("/settings")}>‹ {t("backSettings")}</button><h1 className="page-title">{t("languageSettings")}</h1><p className="page-subtitle">{t("chooseLanguage")}</p><section className="card language-list">{(["ja","en"] as Language[]).map(value=><button key={value} onClick={()=>choose(value)}><span>{value==="ja"?"🇯🇵":"🇺🇸"}　{value==="ja"?t("japanese"):t("english")}</span><strong>{language===value?"●":"○"}</strong></button>)}</section></main>}
