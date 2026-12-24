"use client";
import { useMemo, useSyncExternalStore } from "react";
import { showToast } from "@/components/ui/Toast";
import type { TicketItem } from "./ticketsStore";
const change = "glc-workspace";
function subscribe(fn: () => void) {
  window.addEventListener(change, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(change, fn);
    window.removeEventListener("storage", fn);
  };
}
function keyFor(key: string) {
  return "glc-support:" + key;
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(keyFor(key), JSON.stringify(value));
    window.dispatchEvent(new Event(change));
    return true;
  } catch {
    showToast(
      "Storage full or unavailable. Your change was not saved. Free space and retry.",
    );
    return false;
  }
}
export function clearSubmittedDraft(key: string, submitted: string) {
  if (localStorage.getItem(keyFor(key)) === JSON.stringify(submitted))
    save(key, "");
}
const serverNull = () => null;
const serverZero = () => 0;
export function useRecord<T>(
  key: string,
  initial: T,
): [T, (value: T) => boolean] {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(keyFor(key)),
    serverNull,
  );
  const data = useMemo(() => (raw === null ? null : JSON.parse(raw)), [raw]);
  return [raw === null ? initial : data, (value) => save(key, value)];
}
export const profile: {
  name: string;
  email: string;
  alerts: boolean;
  firstName?: string;
  lastName?: string;
  dob?: string;
  phone?: string;
} = {
  name: process.env.NEXT_PUBLIC_GLC_ADMIN === "1" ? "Demo admin" : "Demo agent",
  email: "",
  alerts: true,
};
export function actor() {
  if (typeof window !== "undefined") {
    const saved = JSON.parse(localStorage.getItem(keyFor("profile")) || "null")?.name;
    if (saved) return saved;
  }
  return process.env.NEXT_PUBLIC_GLC_ADMIN === "1" ? "Demo admin" : "Demo agent";
}
export const stamp = (time = Date.now()) =>
  new Date(time).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " IST";
export const accountId = (t: TicketItem) => t.submitterId.replace(/^ID: /, "");
export const opened = (t: TicketItem) =>
  t.opened ?? (Date.parse(t.createdAt + " 09:00:00 GMT+0530") || 0);
export function openSince(
  t: Pick<TicketItem, "reopens"> & { opened: number },
  at: number,
) {
  return t.reopens?.findLast((time) => time <= at) ?? t.opened;
}
export function overSevenDays(since: number, at: number) {
  return since > 0 && at - since > 7 * 86400000;
}
export const priority = (t: TicketItem) =>
  t.priority ?? (t.slaRisk ? "Urgent" : "Normal");
export const due = (t: TicketItem) =>
  t.deadline ?? opened(t) + (priority(t) === "Urgent" ? 4 : 24) * 3600000;
export const atRisk = (t: TicketItem, now: number) =>
  t.stage !== "closed" && due(t) - now <= 3600000;
export function remaining(t: TicketItem, now: number) {
  if (t.stage === "closed") return "Closed";
  const min = Math.ceil(
    (due(t) - Math.max(now, t.reopens?.at(-1) ?? opened(t))) / 60000,
  );
  return min < 0
    ? "Overdue · " + stamp(due(t))
    : "Due in " + Math.floor(min / 60) + "h " + (min % 60) + "m";
}
function clock(fn: () => void) {
  const id = setInterval(fn, 30000);
  return () => clearInterval(id);
}
export function useClock() {
  return useSyncExternalStore(
    clock,
    () => Math.floor(Date.now() / 30000) * 30000,
    serverZero,
  );
}
export function durationLabel(hours: number) {
  const minutes = Math.round(hours * 60);
  if (minutes === 0 && hours > 0) return "<1 min";
  if (minutes < 60) return minutes + " min";
  const rest = minutes % 60;
  return Math.floor(minutes / 60) + "h" + (rest ? " " + rest + "m" : "");
}
export function log(t: TicketItem, title: string, note: string) {
  return [
    {
      id: String(Date.now()),
      title,
      meta: [actor(), stamp(), note].filter(Boolean).join(" · "),
      active: true,
    },
    ...t.activityLog.map((a) => ({ ...a, active: false })),
  ];
}
export function csv(rows: (string | number)[][]) {
  return rows
    .map((row) =>
      row
        .map((v) => {
          const text = String(v);
          return (
            '"' +
            (/^[\s]*[=+@-]/.test(text) ? "'" : "") +
            text.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}
export function download(name: string, data: string) {
  const url = URL.createObjectURL(
    new Blob(["\ufeff", data], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function closureEvents(
  t: Pick<
    TicketItem,
    | "id"
    | "closures"
    | "closedAt"
    | "outcomes"
    | "outcome"
    | "reopens"
    | "resolvedOnTime"
  > & { opened: number; deadline: number },
) {
  return (t.closures ?? (t.closedAt ? [t.closedAt] : [])).map((at, index) => ({
    id: t.id,
    at,
    rejected:
      (t.outcomes?.[index] ?? (at === t.closedAt ? t.outcome : "")) ===
      "Unverified / rejected",
    hours: Math.max(0, at - (t.reopens?.[index - 1] ?? t.opened)) / 3600000,
    onTime: t.resolvedOnTime?.[index] ?? at <= t.deadline,
  }));
}
