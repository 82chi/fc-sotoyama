"use client";
import { useMemo, useState } from "react";
import { Header } from "@/components/ui";
import { members } from "@/lib/mock-data";
import { useSettings } from "@/components/app-shell";
export default function Players(){const {t}=useSettings();const [order,setOrder]=useState<"number"|"name">("number");const list=useMemo(()=>[...members].sort((a,b)=>order==="name"?a.name.localeCompare(b.name,"ja"):(a.number===null?1:b.number===null?-1:a.number-b.number)),[order]);return <main className="app"><Header/><h1 className="page-title">{t("players")}</h1><p className="page-subtitle">{members.length}{t("members")}</p><div className="segmented"><button className={order==="number"?"active":""} onClick={()=>setOrder("number")}>{t("numberOrder")}</button><button className={order==="name"?"active":""} onClick={()=>setOrder("name")}>{t("nameOrder")}</button></div><section className="card player-list">{list.map(member=><div className="member" key={member.id}><span className="number">{member.number===null?"-":member.number}</span><span className="name">{member.name}</span></div>)}</section></main>}
