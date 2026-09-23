"use client";

import { members } from "./mock-data";

export const DEVICE_MEMBER_ID_KEY = "fc-sotoyama-member-id";

export function getDeviceMemberId(): string | null {
  if (typeof window === "undefined") return null;

  const memberId = localStorage.getItem(DEVICE_MEMBER_ID_KEY);
  if (memberId && members.some((member) => member.id === memberId && member.active)) return memberId;

  if (memberId) localStorage.removeItem(DEVICE_MEMBER_ID_KEY);
  return null;
}

export function setDeviceMemberId(memberId: string | null) {
  if (typeof window === "undefined") return;
  if (memberId && members.some((member) => member.id === memberId && member.active)) {
    localStorage.setItem(DEVICE_MEMBER_ID_KEY, memberId);
    return;
  }
  localStorage.removeItem(DEVICE_MEMBER_ID_KEY);
}

export function setDeviceMemberIdIfUnset(memberId: string): string | null {
  if (typeof window === "undefined") return null;

  try {
    const currentMemberId = getDeviceMemberId();
    if (currentMemberId) return currentMemberId;

    setDeviceMemberId(memberId);
    return getDeviceMemberId();
  } catch {
    return null;
  }
}
