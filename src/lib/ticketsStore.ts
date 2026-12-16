"use client";

import { useSyncExternalStore } from "react";

export type TicketStage = "open" | "awaiting_txn" | "credited" | "closed";
export type BadgeVariant = "urgent" | "pending" | "success" | "info" | "neutral";
export type ResolutionType =
  | "subscription_credit"
  | "agent_payout"
  | "agent_farmland_credits"
  | "doc_refund"
  | "field_payment";

export interface ThreadMsg {
  id: string;
  sender: "user" | "agent";
  author: string;
  time: string;
  text: string;
}

export interface ActivityEntry {
  id: string;
  title: string;
  meta: string;
  active?: boolean;
}

export interface EmailMessage {
  id: string;
  direction: "inbound" | "outbound";
  fromName: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  time: string;
  body: string;
}

export interface TicketItem {
  id: string;
  submitter: string;
  submitterInitials: string;
  submitterId: string;
  submitterEmail: string;
  tier: string;
  roleLabel: string;
  issue: string;
  origin: string;
  originType: "user" | "agent" | "field" | "email";
  createdAt: string;
  status: string;
  statusVariant: BadgeVariant;
  stage: TicketStage;
  resolutionType?: ResolutionType;
  category: "ops" | "tech";
  slaRisk: boolean;
  txnId: string;
  creditsBalance: number;
  creditsToGrant: number;
  linkStatus?: "Pending" | "Paid / Synced";
  paymentAmount?: string;
  payoutAmount?: string;
  metric1Label: string;
  metric1Value: string;
  suggestedReplies: string[];
  action1: string;
  action2: string;
  messages: ThreadMsg[];
  emailThread?: EmailMessage[];
  activityLog: ActivityEntry[];
}

const STORAGE_KEY = "glc-tickets-state-v5";
const CHANGE_EVENT = "glc-tickets-change";

export const INITIAL_TICKETS: TicketItem[] = [
  {
    id: "TKT-8901",
    submitter: "Arjun V.",
    submitterInitials: "AV",
    submitterId: "ID: GLC-USR-1092",
    submitterEmail: "arjun.v@gmail.com",
    tier: "User",
    roleLabel: "User App",
    issue: "Subscription paid, credits not added to unlock farmland docs",
    origin: "User App",
    originType: "user",
    createdAt: "15 Dec 2026",
    status: "SLA Risk",
    statusVariant: "urgent",
    stage: "open",
    resolutionType: "subscription_credit",
    category: "ops",
    slaRisk: true,
    txnId: "",
    creditsBalance: 0,
    creditsToGrant: 50,
    metric1Label: "SUBSCRIPTION",
    metric1Value: "Pro Plan",
    suggestedReplies: [
      "Could you please share your Transaction ID / UTR from your payment receipt so we can verify and credit your 50 credits right away?",
      "We've verified your ₹2,499 subscription payment and synced 50 credits to your User App wallet. Please refresh to unlock your farmland documents.",
    ],
    action1: "Sync 50 Subscription Credits",
    action2: "Unlock Farmland Document Access",
    messages: [
      {
        id: "m1",
        sender: "user",
        author: "User",
        time: "10:42 AM",
        text: "Hello, I purchased the subscription to buy credits for unlocking farmland documents. My payment was deducted and shows successful, but my credit balance is still 0 in the User App.",
      },
      {
        id: "m2",
        sender: "agent",
        author: "Support (You)",
        time: "10:45 AM",
        text: "Hi Arjun, we're looking into your subscription payment right now. Could you share your Transaction ID so we can verify and credit your wallet?",
      },
    ],
    activityLog: [
      { id: "a1", title: "Ticket Created", meta: "09:15 AM • via User App", active: true },
      { id: "a2", title: "SLA Alert", meta: "09:17 AM • Automated" },
      { id: "a3", title: "Support Assignment", meta: "09:30 AM • Ram Varma" },
    ],
    emailThread: [
      {
        id: "em-8901-1",
        direction: "inbound",
        fromName: "Arjun V.",
        fromEmail: "arjun.v@gmail.com",
        toEmail: "support@greenlandcapital.in",
        subject: "Pro Plan payment deducted (₹2,499) — 50 credits missing",
        time: "15 Dec 2026 • 10:40 AM",
        body: "Hi GLC Support,\n\nI paid ₹2,499 for the Pro Plan subscription via UPI, and the payment succeeded on my bank app. However, my User App wallet still shows 0 credits so I cannot unlock farmland documents.\n\nPlease check and credit my account.\n\nThanks,\nArjun V.",
      },
      {
        id: "em-8901-2",
        direction: "outbound",
        fromName: "GLC Support",
        fromEmail: "support@greenlandcapital.in",
        toEmail: "arjun.v@gmail.com",
        subject: "Re: Pro Plan payment deducted (₹2,499) — 50 credits missing",
        time: "15 Dec 2026 • 10:46 AM",
        body: "Hi Arjun,\n\nWe received your ticket (#TKT-8901) regarding your Pro Plan subscription payment. Please reply with your 12-digit UPI UTR / Transaction ID so we can verify the settlement and credit +50 credits to your wallet immediately.\n\nWarm regards,\nGLC Support Team",
      },
    ],
  },
  {
    id: "TKT-8902",
    submitter: "Ravi Kumar",
    submitterInitials: "RK",
    submitterId: "ID: GLC-AGT-318",
    submitterEmail: "ravi.kumar@gmail.com",
    tier: "Agent",
    roleLabel: "Agent App",
    issue: "Credit withdrawal successful in app, not credited to bank account",
    origin: "Agent App",
    originType: "agent",
    createdAt: "15 Dec 2026",
    status: "Open",
    statusVariant: "info",
    stage: "open",
    resolutionType: "agent_payout",
    category: "ops",
    slaRisk: false,
    txnId: "",
    creditsBalance: 370,
    creditsToGrant: 0,
    payoutAmount: "₹18,500",
    metric1Label: "APPROVED FARMLANDS",
    metric1Value: "14 Plots",
    suggestedReplies: [
      "Your farmland upload credits were approved and the ₹18,500 withdrawal was initiated. We've raised an IMPS UTR check with the bank.",
      "Could you share the withdrawal reference / Transaction ID from your Agent App so we can expedite the payout reconciliation?",
    ],
    action1: "Re-trigger IMPS Bank Settlement",
    action2: "Download Payout UTR Receipt",
    messages: [
      {
        id: "m1",
        sender: "user",
        author: "Agent",
        time: "10:05 AM",
        text: "My uploaded farmlands were approved by GLC and I withdrew my earned credits. The Agent App shows withdrawal successful, but the money has not been credited to my bank account.",
      },
      {
        id: "m2",
        sender: "agent",
        author: "Support (You)",
        time: "10:12 AM",
        text: "Hi Ravi, we are checking the bank IMPS settlement UTR for your withdrawal. We will update you as soon as the bank confirms.",
      },
    ],
    activityLog: [
      { id: "a1", title: "Ticket Created", meta: "10:05 AM • via Agent App", active: true },
      { id: "a2", title: "Support Assignment", meta: "10:10 AM • Ram Varma" },
    ],
    emailThread: [
      {
        id: "em-8902-1",
        direction: "inbound",
        fromName: "Ravi Kumar",
        fromEmail: "ravi.kumar@gmail.com",
        toEmail: "support@greenlandcapital.in",
        subject: "Bank payout not received after Agent credit withdrawal",
        time: "15 Dec 2026 • 10:04 AM",
        body: "Hello Support Team,\n\nI withdrew ₹18,500 worth of credits earned from my 14 approved farmland uploads. The Agent App shows withdrawal successful, but my bank account has not received the transfer yet.\n\nRegards,\nRavi Kumar (GLC-AGT-318)",
      },
    ],
  },
  {
    id: "TKT-8903",
    submitter: "Cody Fisher",
    submitterInitials: "CF",
    submitterId: "ID: GLC-FO-084",
    submitterEmail: "cody.fisher@gmail.com",
    tier: "Field Officer",
    roleLabel: "Field Officer",
    issue: "Payment link paid by user, status not updating on FO dashboard",
    origin: "Field Officer",
    originType: "field",
    createdAt: "14 Dec 2026",
    status: "SLA Risk",
    statusVariant: "urgent",
    stage: "open",
    resolutionType: "field_payment",
    category: "tech",
    slaRisk: true,
    txnId: "",
    creditsBalance: 0,
    creditsToGrant: 0,
    linkStatus: "Pending",
    paymentAmount: "₹12,000",
    metric1Label: "PAYMENT LINK",
    metric1Value: "#PAY-7731",
    suggestedReplies: [
      "We confirmed the user's ₹12,000 UPI payment on link #PAY-7731 and force-synced the callback—please refresh your Field Officer dashboard.",
      "Please share the UPI Transaction ID from the user's payment screen so we can manually reconcile the collection.",
    ],
    action1: "Force-Sync Payment Link Status",
    action2: "Notify Field Officer Dashboard",
    messages: [
      {
        id: "m1",
        sender: "user",
        author: "Field Officer",
        time: "11:20 AM",
        text: "I visited the user to collect a pending payment, generated a new payment link, and shared it. The user's payment is successful, but my Field Officer dashboard still shows payment pending.",
      },
      {
        id: "m2",
        sender: "agent",
        author: "Support (You)",
        time: "11:24 AM",
        text: "Hi Cody, we see the successful UPI transaction on link #PAY-7731. Escalating to sync the status on your Field Officer dashboard.",
      },
    ],
    activityLog: [
      { id: "a1", title: "Ticket Created", meta: "11:20 AM • via Field Officer", active: true },
      { id: "a2", title: "Escalated to Tech", meta: "11:25 AM • Ram Varma" },
    ],
    emailThread: [
      {
        id: "em-8903-1",
        direction: "inbound",
        fromName: "Cody Fisher",
        fromEmail: "cody.fisher@gmail.com",
        toEmail: "support@greenlandcapital.in",
        subject: "Payment link #PAY-7731 paid by user, still Pending on FO dashboard",
        time: "14 Dec 2026 • 11:18 AM",
        body: "Hi Team,\n\nI generated payment link #PAY-7731 (₹12,000) during my field visit. The user completed the UPI payment in front of me, but my Field Officer dashboard still shows Pending.\n\nPlease sync the callback.\n\nCody Fisher (GLC-FO-084)",
      },
    ],
  },
  {
    id: "TKT-8904",
    submitter: "Neha K.",
    submitterInitials: "NK",
    submitterId: "ID: GLC-USR-2041",
    submitterEmail: "neha.k@gmail.com",
    tier: "User",
    roleLabel: "User App",
    issue: "Farmland document unlock failed after credit deduction",
    origin: "User App",
    originType: "user",
    createdAt: "14 Dec 2026",
    status: "Awaiting TXN ID",
    statusVariant: "pending",
    stage: "awaiting_txn",
    resolutionType: "doc_refund",
    category: "ops",
    slaRisk: false,
    txnId: "",
    creditsBalance: 10,
    creditsToGrant: 20,
    metric1Label: "SUBSCRIPTION",
    metric1Value: "Starter",
    suggestedReplies: [
      "Could you share the Transaction ID for your credit top-up so we can restore the deducted credits?",
    ],
    action1: "Restore Deducted Credits",
    action2: "Unlock Farmland Document Access",
    messages: [
      {
        id: "m1",
        sender: "user",
        author: "User",
        time: "09:40 AM",
        text: "My credits were deducted when I tried to unlock a farmland document, but the PDF failed to open.",
      },
    ],
    activityLog: [
      { id: "a1", title: "Ticket Created", meta: "09:40 AM • via User App", active: true },
    ],
    emailThread: [
      {
        id: "em-8904-1",
        direction: "inbound",
        fromName: "Neha K.",
        fromEmail: "neha.k@gmail.com",
        toEmail: "support@greenlandcapital.in",
        subject: "Credits deducted but farmland PDF did not open",
        time: "14 Dec 2026 • 09:38 AM",
        body: "Hi Support,\n\n20 credits were deducted when I tapped unlock on a farmland document, but the PDF viewer failed to load. Please restore my credits or unlock the document.\n\nThanks,\nNeha K.",
      },
    ],
  },
  {
    id: "TKT-8905",
    submitter: "Suresh M.",
    submitterInitials: "SM",
    submitterId: "ID: GLC-AGT-512",
    submitterEmail: "suresh.m@gmail.com",
    tier: "Agent",
    roleLabel: "Agent App",
    issue: "GLC-approved farmland upload credits missing in Agent wallet",
    origin: "Agent App",
    originType: "agent",
    createdAt: "13 Dec 2026",
    status: "Open",
    statusVariant: "info",
    stage: "open",
    resolutionType: "agent_farmland_credits",
    category: "ops",
    slaRisk: false,
    txnId: "",
    creditsBalance: 120,
    creditsToGrant: 30,
    metric1Label: "APPROVED FARMLANDS",
    metric1Value: "6 Plots",
    suggestedReplies: [
      "We've verified your GLC farmland approval and credited +30 credits to your Agent App wallet.",
    ],
    action1: "Credit Approved Farmland Points",
    action2: "View GLC Approval Log",
    messages: [
      {
        id: "m1",
        sender: "user",
        author: "Agent",
        time: "08:55 AM",
        text: "Two of my uploaded farmlands were approved by GLC yesterday, but the credits are not yet reflected in my Agent App wallet.",
      },
    ],
    activityLog: [
      { id: "a1", title: "Ticket Created", meta: "08:55 AM • via Agent App", active: true },
    ],
    emailThread: [
      {
        id: "em-8905-1",
        direction: "inbound",
        fromName: "Suresh M.",
        fromEmail: "suresh.m@gmail.com",
        toEmail: "support@greenlandcapital.in",
        subject: "Approved farmland credits missing in Agent wallet",
        time: "13 Dec 2026 • 08:52 AM",
        body: "Hello GLC Team,\n\nMy 2 farmland listings were approved yesterday, but the +30 credits have not been added to my Agent App wallet.\n\nSuresh M. (GLC-AGT-512)",
      },
    ],
  },
];

let cachedRaw: string | null = null;
let cachedTickets: TicketItem[] = INITIAL_TICKETS;

function readTickets(): TicketItem[] {
  if (typeof window === "undefined") return INITIAL_TICKETS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_TICKETS;
    if (raw === cachedRaw) return cachedTickets;
    cachedRaw = raw;
    cachedTickets = JSON.parse(raw) as TicketItem[];
    return cachedTickets;
  } catch {
    return INITIAL_TICKETS;
  }
}

function writeTickets(next: TicketItem[]) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedTickets = next;
  window.localStorage.setItem(STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useTickets(): TicketItem[] {
  return useSyncExternalStore(subscribe, readTickets, () => INITIAL_TICKETS);
}

export function updateTicket(
  ticketId: string,
  updater: (t: TicketItem) => TicketItem
) {
  const current = readTickets();
  const next = current.map((t) => (t.id === ticketId ? updater(t) : t));
  writeTickets(next);
}

export function addTicketMessage(ticketId: string, text: string) {
  updateTicket(ticketId, (t) => ({
    ...t,
    messages: [
      ...t.messages,
      {
        id: `m-${Date.now()}`,
        sender: "agent",
        author: "Support (You)",
        time: "Just now",
        text,
      },
    ],
  }));
}

export function requestTxnIdAction(
  ticketId: string,
  subject: string,
  body: string
) {
  updateTicket(ticketId, (t) => ({
    ...t,
    stage: "awaiting_txn",
    status: "Awaiting TXN ID",
    statusVariant: "pending",
    messages: [
      ...t.messages,
      {
        id: `m-${Date.now()}`,
        sender: "agent",
        author: "Support (You) • Email Sent",
        time: "Just now",
        text: `[Email: ${subject}]\n${body}`,
      },
    ],
    emailThread: [
      ...(t.emailThread || []),
      {
        id: `em-${Date.now()}`,
        direction: "outbound",
        fromName: "GLC Support",
        fromEmail: "support@greenlandcapital.in",
        toEmail: t.submitterEmail,
        subject,
        time: "Just now",
        body,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: "Requested Transaction ID",
        meta: "Just now • Email Template sent",
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}

export function approveAndCreditAction(
  ticketId: string,
  txnId: string,
  creditsToAdd: number
) {
  updateTicket(ticketId, (t) => ({
    ...t,
    stage: "credited",
    status: "Approved & Credited",
    statusVariant: "info",
    txnId,
    creditsBalance: t.creditsBalance + creditsToAdd,
    slaRisk: false,
    messages: [
      ...t.messages,
      {
        id: `m-${Date.now()}`,
        sender: "agent",
        author: "Support (You)",
        time: "Just now",
        text: `Transaction ${txnId} verified and approved. +${creditsToAdd} credits have been added to your ${t.roleLabel} wallet.`,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: `Verified TXN ${txnId} • +${creditsToAdd} Credits`,
        meta: "Just now • Approved by Support",
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}

export function verifyAgentPayoutAction(ticketId: string, utrId: string) {
  updateTicket(ticketId, (t) => ({
    ...t,
    stage: "credited",
    status: "Bank Payout Settled",
    statusVariant: "info",
    txnId: utrId,
    slaRisk: false,
    messages: [
      ...t.messages,
      {
        id: `m-${Date.now()}`,
        sender: "agent",
        author: "Support (You)",
        time: "Just now",
        text: `IMPS settlement UTR ${utrId} verified (${t.payoutAmount || "₹18,500"}). The bank payout has been settled to your registered bank account.`,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: `Verified Bank UTR ${utrId} • Payout Settled`,
        meta: "Just now • Settled by Support",
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}

export function refundDocCreditsAction(
  ticketId: string,
  refId: string,
  creditsToRefund: number
) {
  updateTicket(ticketId, (t) => ({
    ...t,
    stage: "credited",
    status: "Credits Refunded",
    statusVariant: "info",
    txnId: refId,
    creditsBalance: t.creditsBalance + creditsToRefund,
    slaRisk: false,
    messages: [
      ...t.messages,
      {
        id: `m-${Date.now()}`,
        sender: "agent",
        author: "Support (You)",
        time: "Just now",
        text: `Document unlock failure verified (${refId}). +${creditsToRefund} deducted credits have been refunded to your User App wallet and document access restored.`,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: `Refunded +${creditsToRefund} Credits • Ref ${refId}`,
        meta: "Just now • Restored by Support",
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}

export function verifyAndSyncFieldPaymentAction(
  ticketId: string,
  txnId: string
) {
  updateTicket(ticketId, (t) => ({
    ...t,
    stage: "credited",
    status: "Paid & Synced on FO",
    statusVariant: "info",
    txnId,
    linkStatus: "Paid / Synced",
    slaRisk: false,
    messages: [
      ...t.messages,
      {
        id: `m-${Date.now()}`,
        sender: "agent",
        author: "Support (You)",
        time: "Just now",
        text: `Transaction ${txnId} verified for link ${t.metric1Value} (${t.paymentAmount || "₹12,000"}). Field Officer dashboard status has been synced from Pending to Paid.`,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: `Verified TXN ${txnId} • FO Dashboard Synced`,
        meta: "Just now • Marked Paid by Support",
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}

export function addManualTicketAction(params: {
  submitter: string;
  submitterInitials: string;
  submitterId: string;
  role: "User" | "Agent" | "Field Officer";
  categoryLabel: string;
  description: string;
}) {
  const newId = `TKT-${Math.floor(8910 + Math.random() * 80)}`;
  const originType =
    params.role === "Agent"
      ? "agent"
      : params.role === "Field Officer"
      ? "field"
      : "user";
  const origin =
    params.role === "Agent"
      ? "Agent App"
      : params.role === "Field Officer"
      ? "Field Officer"
      : "User App";

  const newTicket: TicketItem = {
    id: newId,
    submitter: params.submitter,
    submitterInitials: params.submitterInitials,
    submitterId: `ID: ${params.submitterId}`,
    submitterEmail: `${params.submitter
      .toLowerCase()
      .replace(/[^a-z]+/g, ".")
      .replace(/^\.|\.$/g, "")}@gmail.com`,
    tier: params.role,
    roleLabel: origin,
    issue: params.description.trim() || `${params.categoryLabel} support request`,
    origin,
    originType,
    createdAt: new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    status: "Open",
    statusVariant: "info",
    stage: "open",
    resolutionType:
      originType === "field"
        ? "field_payment"
        : originType === "agent"
        ? params.categoryLabel.toLowerCase().includes("payout") ||
          params.description.toLowerCase().includes("bank")
          ? "agent_payout"
          : "agent_farmland_credits"
        : params.description.toLowerCase().includes("pdf") ||
          params.description.toLowerCase().includes("unlock") ||
          params.description.toLowerCase().includes("refund")
        ? "doc_refund"
        : "subscription_credit",
    category: originType === "field" ? "tech" : "ops",
    slaRisk: false,
    txnId: "",
    creditsBalance: 0,
    creditsToGrant: 50,
    metric1Label: originType === "field" ? "PAYMENT LINK" : "PLAN / PLOTS",
    metric1Value: originType === "field" ? "#PAY-NEW" : "Pro Plan",
    suggestedReplies: [
      "Thank you for reaching out. Could you share your Transaction ID / UTR so we can verify and resolve this?",
    ],
    action1: "Verify & Resolve",
    action2: "View Account Log",
    messages: [
      {
        id: `m-${Date.now()}`,
        sender: "user",
        author: params.role,
        time: "Just now",
        text: params.description.trim() || `${params.categoryLabel} issue logged manually.`,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: "Manual Ticket Created",
        meta: `Just now • Logged for ${origin}`,
        active: true,
      },
    ],
    emailThread: [],
  };

  const current = readTickets();
  writeTickets([newTicket, ...current]);
  return newId;
}

export function closeTicketWithEmailAction(
  ticketId: string,
  subject: string,
  body: string
) {
  updateTicket(ticketId, (t) => ({
    ...t,
    stage: "closed",
    status: "Closed",
    statusVariant: "success",
    slaRisk: false,
    messages: [
      ...t.messages,
      {
        id: `m-${Date.now()}`,
        sender: "agent",
        author: "Support (You) • Closure Email Sent",
        time: "Just now",
        text: `[Email: ${subject}]\n${body}`,
      },
    ],
    emailThread: [
      ...(t.emailThread || []),
      {
        id: `em-${Date.now()}`,
        direction: "outbound",
        fromName: "GLC Support",
        fromEmail: "support@greenlandcapital.in",
        toEmail: t.submitterEmail,
        subject,
        time: "Just now",
        body,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: "Ticket Closed • Confirmation Emailed",
        meta: "Just now • Resolution completed",
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}

export function reopenTicketAction(ticketId: string) {
  updateTicket(ticketId, (t) => ({
    ...t,
    stage: "open",
    status: "Reopened",
    statusVariant: "pending",
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: "Ticket Reopened",
        meta: "Just now • Reopened by Support",
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}

export function sendEmailReplyAction(
  ticketId: string,
  subject: string,
  body: string
) {
  updateTicket(ticketId, (t) => ({
    ...t,
    emailThread: [
      ...(t.emailThread || []),
      {
        id: `em-${Date.now()}`,
        direction: "outbound",
        fromName: "GLC Support",
        fromEmail: "support@greenlandcapital.in",
        toEmail: t.submitterEmail,
        subject,
        time: "Just now",
        body,
      },
    ],
    activityLog: [
      {
        id: `a-${Date.now()}`,
        title: "Email Reply Sent",
        meta: `Just now • To ${t.submitterEmail}`,
        active: true,
      },
      ...t.activityLog.map((a) => ({ ...a, active: false })),
    ],
  }));
}
