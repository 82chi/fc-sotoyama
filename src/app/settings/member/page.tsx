"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getDeviceMemberId, setDeviceMemberId } from "@/lib/device-member";
import { members } from "@/lib/mock-data";
import { useSettings } from "@/components/app-shell";

export default function DeviceMemberSettings() {
  const router = useRouter();
  const { t } = useSettings();
  const [memberId, setMemberId] = useState("");

  useEffect(() => setMemberId(getDeviceMemberId() || ""), []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeviceMemberId(memberId || null);
    router.push("/settings");
  }

  return <main className="app"><button className="back" onClick={() => router.push("/settings")}>‹ {t("backSettings")}</button><form className="form-card" onSubmit={submit}><h1>{t("deviceMember")}</h1><div className="field"><label>{t("yourName")}</label><select value={memberId} onChange={(event) => setMemberId(event.target.value)}><option value="">{t("notSet")}</option>{members.filter((member) => member.active).map((member) => <option key={member.id} value={member.id}>{member.number === null ? "-" : member.number}　{member.name}</option>)}</select></div><button className="primary large-action" type="submit">{t("save")}</button></form></main>;
}
