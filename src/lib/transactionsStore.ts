"use client";

import { useSyncExternalStore } from "react";
import type { BadgeVariant } from "@/components/ui/Badge";

export type TransactionStatus = "Successful" | "Pending" | "Failed";
export type CreditsStatus =
  "Credited" | "Not Credited" | "Pending" | "Debited" | "Refunded" | "N/A";

export interface TransactionRecord {
  txnId: string;
  utr: string;
  userName: string;
  userId: string;
  userRole: "User" | "Agent" | "Field Officer";
  type:
    | "Subscription"
    | "Credit Purchase"
    | "Withdrawal"
    | "Farmland Reward"
    | "Field Collection"
    | "Doc Unlock Refund";
  amount: string;
  paymentMethod: string;
  gateway: string;
  bankDetails?: string;
  status: TransactionStatus;
  creditsAwarded: boolean;
  creditsAmount: number;
  creditsStatus: CreditsStatus;
  creditedAt?: string;
  grantDue?: number;
  grantChecked?: number;
  grantReview?: "Overdue grant" | "Failed grant";
  timestamp: string;
  linkedTicketId?: string;
  notes: string;
}

const STORAGE_KEY = "glc-transactions-ledger-v3";
const CHANGE_EVENT = "glc-transactions-change";

import { INITIAL_TRANSACTIONS } from "./ledger";
export { INITIAL_TRANSACTIONS };
let cachedRaw: string | null = null;
let cachedParsed: TransactionRecord[] = INITIAL_TRANSACTIONS;

function readStorage(): TransactionRecord[] {
  if (typeof window === "undefined") return INITIAL_TRANSACTIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = INITIAL_TRANSACTIONS;
      return INITIAL_TRANSACTIONS;
    }
    if (raw === cachedRaw) return cachedParsed;
    const parsed = JSON.parse(raw) as TransactionRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedRaw = raw;
      cachedParsed = parsed;
      return parsed;
    }
  } catch {
    // Fallback to initial transactions if storage is malformed
  }
  return INITIAL_TRANSACTIONS;
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onChange = () => callback();
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useTransactions(): TransactionRecord[] {
  return useSyncExternalStore(
    subscribe,
    readStorage,
    () => INITIAL_TRANSACTIONS,
  );
}

export function getStatusBadgeVariant(status: TransactionStatus): BadgeVariant {
  switch (status) {
    case "Successful":
      return "success";
    case "Pending":
      return "pending";
    case "Failed":
      return "urgent";
  }
}

export function getCreditsBadgeVariant(status: CreditsStatus): BadgeVariant {
  switch (status) {
    case "Credited":
      return "success";
    case "Not Credited":
      return "urgent";
    case "Pending":
      return "pending";
    case "Debited":
      return "info";
    case "Refunded":
      return "pending";
    case "N/A":
      return "neutral";
  }
}

import type { TicketItem } from "./ticketsStore";
import { evidence } from "./accounts";
export function linkedTickets(t: TransactionRecord, all: TicketItem[]) {
  const refs = [
    t.txnId,
    t.utr,
    ...evidence
      .filter((r) => r.account === t.userId && r.refs?.includes(t.txnId))
      .map((r) => r.id),
  ];
  return all.filter(
    (x) =>
      x.submitterId.replace(/^ID: /, "") === t.userId &&
      (x.id === t.linkedTicketId ||
        refs.includes(x.reference || "") ||
        x.txnId === t.txnId),
  );
}
export function fulfillment(t: TransactionRecord, now: number) {
  if (t.grantReview === "Failed grant") return t.grantReview;
  if (
    t.grantDue &&
    now > t.grantDue &&
    t.status === "Successful" &&
    ["Pending", "Not Credited"].includes(t.creditsStatus)
  )
    return "Overdue grant";
  if (t.creditsStatus === "N/A") return "No grant";
  if (t.creditsStatus === "Pending") return "Pending grant";
  if (t.creditsStatus === "Not Credited")
    return t.status === "Failed"
      ? "Payment failed · no grant"
      : t.status === "Successful"
        ? "Missing grant"
        : "Pending grant";
  return t.creditsStatus;
}
