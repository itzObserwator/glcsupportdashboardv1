import type { ThreadMsg, TicketItem } from "./ticketsStore";
import { topics, type Topic } from "./supportTopics";
import { evidence } from "./accounts";
import { previewPayments, previewRecords } from "./previewHistory";
import { INITIAL_TRANSACTIONS } from "./ledger";

// Both dashboards use the existing lead identity for admin ownership.
export const supportAdmin = "Support lead";

export type Chat = {
  id: string;
  account: string;
  topic: Topic;
  opened: number;
  owner: string;
  messages: ThreadMsg[];
  closed?: number;
  history?: {
    closed: number;
    agent: string;
    rating?: number;
    outcome: string;
    resolution?: string;
  }[];
  reopened?: number;
  outcome?: string;
  firstReply?: number;
  reference?: string;
  sample?: boolean;
  prior?: string;
  respondedBy?: string;
  resolvedBy?: string;
  transfers?: { reason?:string; from: string; to: string; at: number }[];
  rating?: number;
};
export type Desk = {
  error?: string;
  invitations?: Record<string, number>;
  chats: Chat[];
  tickets: TicketItem[];
  agent: string;
  team: string;
  agents: string[];
  roster?: { name: string; team: string; disabled?: boolean }[];
  receivingTeams?: string[];
  lead: boolean;
  restorations?: import("./creditRestoration").CreditRestoration[];
  version: number;
};
export const blank: Desk = {
  chats: [],
  tickets: [],
  agent: "",
  team: "",
  agents: [],
  lead: false,
  version: 0,
};
export function errorMessage(error: unknown, fallback = "Something went wrong. Please retry.") {
  if (error instanceof Error && error.message.trim()) return error.message;
  const text = String(error ?? "").replace(/^Error:\s*/i, "").trim();
  return text || fallback;
}
export function fileLabel(file: NonNullable<ThreadMsg["attachment"]>) {
  const type = file.url.split(";", 1)[0].split("/")[1]?.toUpperCase() || "File";
  return type + " · " + (file.originalName || file.name);
}
export function previewMessage(m?: ThreadMsg) {
  return m?.text || (m?.attachment ? fileLabel(m.attachment) : "");
}
export function ticketStatus(t: TicketItem, c?: Chat) {
  if (!c || !waiting(c) || t.status === "Needs reply") return t.status;
  return t.status === "Awaiting customer"
    ? "Needs reply"
    : t.status + " · Needs reply";
}
function pendingSince(c: Chat) {
  if (c.closed) return;
  let since: number | undefined;
  for (let i = c.messages.length - 1; i >= 0; i--) {
    const message = c.messages[i];
    if (message.kind === "reference") continue;
    if (message.sender !== "user") break;
    since = message.at ?? c.opened;
  }
  return since;
}
export function waiting(c: Chat) {
  return pendingSince(c) !== undefined;
}
export function waitingSince(c: Chat) {
  return pendingSince(c) ?? c.messages.at(-1)?.at ?? c.opened;
}
export function stateOf(c: Chat, t?: TicketItem) {
  if (c.closed)
    return t?.outcome === "Unverified / rejected"
      ? "Closed · rejected"
      : "Resolved";
  if (t?.status === "Awaiting customer" && !waiting(c)) return "Awaiting customer";
  if (t) return "Ticket raised";
  if (waiting(c)) return c.owner ? "Active" : "Waiting";
  return "Awaiting customer";
}
export function age(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m === 0) return "Under 1 minute";
  return m >= 1440
    ? Math.floor(m / 1440) + "d " + Math.floor((m % 1440) / 60) + "h"
    : m >= 60
      ? Math.floor(m / 60) + "h " + (m % 60) + "m"
      : m + "m";
}
export function sameClaim(account: string, left?: string, right?: string, preview = false) {
  if (!left?.trim() || !right?.trim()) return false;
  const ids = new Set([left.trim().toUpperCase()]);
  const records = preview ? [...evidence, ...previewRecords] : evidence;
  const txs = preview ? [...INITIAL_TRANSACTIONS, ...previewPayments] : INITIAL_TRANSACTIONS;
  const groups = [
    ...records
      .filter((x) => x.account === account)
      .map((x) => [x.id, ...(x.refs || [])]),
    ...txs.filter((x) => x.userId === account).map((x) => [
      x.txnId,
      x.utr,
    ]),
  ];
  let size;
  do {
    size = ids.size;
    for (const group of groups)
      if (group.some((k) => ids.has(k))) group.forEach((k) => ids.add(k));
  } while (size !== ids.size);
  return ids.has(right.trim().toUpperCase());
}
export function checkRef(account: string, topic: Topic, raw: string, preview = false) {
  const key = raw.trim().toUpperCase();
  if (!key) return "";
  const records = (preview ? [...evidence,...previewRecords] : evidence).filter((r) =>
    [r.id, ...(r.refs || [])].includes(key),
  );
  const tx = (preview ? [...INITIAL_TRANSACTIONS,...previewPayments] : INITIAL_TRANSACTIONS).filter((t) => [t.txnId, t.utr].includes(key));
  if (!tx.length && !records.length) return "Unknown reference";
  if (
    records.some((r) => r.account !== account) ||
    tx.some((t) => t.userId !== account)
  )
    return "Account mismatch";
  if (records.length > 1 || tx.length > 1) return "Ambiguous reference";
  if (records.length)
    return records[0].topic === topic ? "" : "Wrong support area";
  const types: Record<Topic, string[]> = {
    credits: ["Withdrawal", "Farmland Reward", "Credit Purchase"],
    land: ["Doc Unlock Refund"],
    field: ["Field Collection"],
    subscription: ["Subscription"],
    certified: [],
    maintenance: [],
    general: [],
  };
  return types[topic].includes(tx[0].type) ? "" : "Wrong support area";
}
export const teams: string[] = Array.from(
  new Set(Object.values(topics).map((t) => t.queue)),
);
export const timeLabel = (n: number) =>
  new Date(n).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " IST";
export function referenceText(t: TicketItem) {
  return (
    "Hi " +
    t.submitter +
    ", we need more time to investigate your request. Your support ticket number is " +
    t.id +
    ". We’ll update you by " +
    timeLabel(t.followUp!) +
    ". Please quote this number when following up."
  );
}

export const verification: Record<Topic, string[]> = {
  general: ["Information only · no financial, access or property claim"],
  credits: [
    "Reward event and eligibility",
    "Expected and posted credits compared",
    "Previous grants and reversals checked",
  ],
  maintenance: [
    "Invoice and plot matched",
    "Receipt and amount reconciled",
    "Balance and duplicate payments checked",
  ],
  land: [
    "Owner and plot verified",
    "Document revisions reviewed",
    "Access or correction confirmed",
  ],
  subscription: [
    "Plan and payment matched",
    "Renewal or cancellation checked",
    "Entitlements confirmed",
  ],
  certified: [
    "Plot and owner matched",
    "Required documents reviewed",
    "Decision and validity confirmed",
  ],
  field: ["Collection and receipt matched", "Settlement confirmed"],
};
