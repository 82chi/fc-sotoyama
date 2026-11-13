"use client";

import { useId } from "react";
import { useSettings } from "./app-shell";
import type { Status } from "@/lib/types";

export function AttendanceFields({ status, comment, disabled, onStatus, onComment }: {
  status: Status; comment: string; disabled: boolean;
  onStatus: (status: Status) => void; onComment: (comment: string) => void;
}) {
  const { language, t } = useSettings();
  const group = useId();
  const commentId = useId();
  const labels = { join: t("going"), pending: t("maybe"), absent: t("notGoing") };
  return <>
    <div className="field">
      <span id={group} className="attendance-label">{t("attendanceAnswer")}</span>
      <div className="choice-grid" role="group" aria-labelledby={group}>
        {(["join", "pending", "absent"] as const).map(choice =>
          <button type="button" disabled={disabled} aria-pressed={status === choice}
            className={`choice ${choice} ${status === choice ? "selected" : ""}`}
            onClick={() => onStatus(choice)} key={choice}>
            {choice === "join" ? "✓ " : choice === "pending" ? "▲ " : "× "}{labels[choice]}
          </button>)}
      </div>
    </div>
    <div className="field optional response-comment">
      <label htmlFor={commentId}>{t("comment")} <small>{language === "ja" ? "任意" : "Optional"}</small></label>
      <textarea id={commentId} value={comment} disabled={disabled} onChange={event => onComment(event.target.value)}
        placeholder={language === "ja" ? "少し遅れます、途中で帰ります など" : "Running late, leaving early, etc."}/>
    </div>
  </>;
}
