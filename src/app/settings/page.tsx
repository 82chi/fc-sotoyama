"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getDeviceMemberId } from "@/lib/device-member";
import { members } from "@/lib/mock-data";
import { Header } from "@/components/ui";
import { useSettings } from "@/components/app-shell";
export default function Settings(){const {theme,setTheme,language,t}=useSettings();const [memberId,setMemberId]=useState<string|null>(null);useEffect(()=>setMemberId(getDeviceMemberId()),[]);const member=members.find(item=>item.id===memberId);return <main className="app"><Header/><h1 className="page-title">{t("settings")}</h1><section className="settings-group"><h2>{t("display")}</h2><div className="settings-row"><span>☾　{t("darkMode")}</span><button aria-label={t("darkMode")} className={`theme-switch ${theme==="dark"?"on":""}`} onClick={()=>setTheme(theme==="dark"?"light":"dark")}><i/></button></div><Link className="settings-row link-row" href="/settings/language"><span>◎　{t("language")}</span><strong>{language==="ja"?t("japanese"):t("english")}　›</strong></Link></section><section className="settings-group"><h2>{t("deviceMember")}</h2><Link className="settings-row link-row device-member-row" href="/settings/member"><span>{member?.name||t("notSet")}</span><strong>{t("change")}　›</strong></Link></section></main>}
