"use client";
import { useSyncExternalStore } from "react";
import { confirmAction } from "@/components/ui/ConfirmDialog";
import { due, stamp } from "./workspace";
import { previewAction, restorePreview, previewAgents } from "./previewChat";
import { blank, type Desk } from "./desk";
let data: Desk & { error?: string } = blank,
  timer: ReturnType<typeof setInterval> | undefined,
  seq = 0,
  applied = 0;
const listeners = new Set<() => void>();
const server = () => blank;
async function request(body?: object) {
  const n = ++seq;
  const response = await fetch("/api/desk", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Workspace unavailable");
  if (n > applied) {
    applied = n;
    if (
      result.version !== data.version ||
      result.agent !== data.agent ||
      result.error !== data.error ||
      (result.version !== -1 &&
        (JSON.stringify(result.agents) !== JSON.stringify(data.agents) ||
          JSON.stringify(result.receivingTeams) !==
            JSON.stringify(data.receivingTeams)))
    ) {
      data =
        result.version === -1
          ? restorePreview({ ...result, agents: previewAgents })
          : result;
      listeners.forEach((f) => f());
    }
  }
  return result as Desk;
}
function refresh() {
  if (!document.hidden)
    void request().catch(() => {
      data = { ...data, error: "Connection interrupted. Retrying…" };
      listeners.forEach((f) => f());
    });
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) {
    refresh();
    timer = setInterval(refresh, 5000);
    document.addEventListener("visibilitychange", refresh);
  }
  return () => {
    listeners.delete(cb);
    if (!listeners.size) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    }
  };
}
export function useDesk() {
  return useSyncExternalStore(subscribe, () => data, server);
}
export async function act(action: string, id: string, fields: object = {}) {
  const t = data.tickets.find((x) => x.chatId === id);
  const f = fields as {
    state?: string;
    priority?: string;
    followUp?: number;
    owner?: string;
  };
  const priorityChange = action === "review" && f.state === "Priority" && t;
  const promise = priorityChange ? t.followUp : f.followUp;
  const target = priorityChange
    ? (t.reopens?.at(-1) ?? t.opened!) +
      (f.priority === "Urgent" ? 4 : 24) * 3600000
    : action === "raise" || action === "reopen"
      ? Date.now() +
        ((t?.priority ?? f.priority) === "Urgent" ? 4 : 24) * 3600000
      : t
        ? due(t)
        : 0;
  const late =
    !!target &&
    !!promise &&
    f.state !== "Closed" &&
    (!!priorityChange || promise !== t?.followUp) &&
    promise > target;
  if (
    late &&
    !(await confirmAction(
      "Customer update " +
        stamp(promise!) +
        " is after the SLA target " +
        stamp(target) +
        ". Confirm this exception?",
      "Confirm SLA exception",
      "Confirm exception",
    ))
  )
    throw Error("Update cancelled.");
  const end =
    t?.destination &&
    ((action === "assign" && f.owner !== t.owner) ||
      (action === "review" &&
        ["Closed", "In review", "Awaiting customer", "Escalated"].includes(
          f.state || "",
        )));
  if (
    end &&
    !(await confirmAction(
      "End " +
        (t.accepted ? "accepted" : "pending") +
        " handoff to " +
        t.destination +
        "? New owner · " +
        (action === "assign"
          ? f.owner || "Unassigned"
          : f.state === "Escalated"
            ? (fields as { team: string }).team
            : t.accepted
              ? t.owner
              : data.agent),
      "End handoff",
      "Continue",
    ))
  )
    throw Error("Handoff unchanged.");
  if (data.version === -1) {
    data = previewAction(data, action, id, fields);
    listeners.forEach((f) => f());
    return data;
  }
  return request({
    action,
    id,
    confirmLate: late,
    ...(end ? { endTransfer: t.destination, version: t.updated } : {}),
    ...fields,
  });
}
