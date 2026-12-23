"use client";

import { previewPayments, previewRecords } from "./previewHistory";
import { useDesk } from "./deskClient";
import { canRestore, type CreditRestoration } from "./creditRestoration";
import { useMemo, useSyncExternalStore } from "react";
import type { BadgeVariant, TicketItem } from "./ticketsStore";

export type TransactionStatus = "Partially paid" | "Successful" | "Pending" | "Failed";
export type CreditsStatus =
  "Credited" | "Not Credited" | "Pending" | "Debited" | "Refunded" | "N/A";

export interface TransactionRecord {
  txnId: string;
  utr: string;
  userName: string;
  userId: string;
  userRole: "User" | "Agent" | "Field Officer";
  type:
    | "Maintenance payment"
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
  restoration?: CreditRestoration;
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

export function transactionTime(t: TransactionRecord) {
 const [date,time] = t.timestamp.split(" • ");
 return Date.parse(date+" "+(time||"12:00 AM")+" GMT+0530");
}
const maintenance: TransactionRecord[]=evidence.flatMap(r=>{
 const user=accounts.find(a=>a.id===r.account);
 if(!r.payment||!user) return [];
 const {received,billed,date}=r.payment;
 return [{txnId:r.id,utr:r.refs?.[0]||"",userName:user.name,userId:user.id,userRole:user.role,type:"Maintenance payment",amount:"₹"+received.toLocaleString("en-IN"),status:received>=billed?"Successful":received?"Partially paid":"Pending",creditsStatus:"N/A",creditsAmount:0,creditsAwarded:false,paymentMethod:"Receipt",gateway:"Sample ledger",timestamp:new Date(date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}),notes:r.title}];
});
const serverTransactions = () => INITIAL_TRANSACTIONS;
export function useTransactions(): TransactionRecord[] {
  const { restorations, version } = useDesk();
  const rows = useSyncExternalStore(
    subscribe,
    readStorage,
    serverTransactions,
  );
  return useMemo(() => {
    // Recoverable grants always come from the same fixture as the server.
    const grants = INITIAL_TRANSACTIONS.filter(canRestore);
    const ledger = version === -1 ? [...previewPayments, ...rows] : [...rows];
    for (const grant of grants) {
      const index = ledger.findIndex((row) => row.txnId === grant.txnId);
      const restoration = restorations?.find(
        (r) => r.txnId === grant.txnId && r.account === grant.userId,
      );
      ledger[index < 0 ? ledger.length : index] = restoration
        ? {
            ...grant,
            restoration,
            creditsStatus: "Credited",
            creditsAwarded: true,
            grantReview: undefined,
            creditedAt: new Date(restoration.at).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            }),
            grantChecked: restoration.at,
          }
        : grant;
    }
    return [...ledger,...maintenance].sort((a,b)=>transactionTime(b)-transactionTime(a));
  }, [rows, restorations, version]);
}

export function getStatusBadgeVariant(status: TransactionStatus): BadgeVariant {
  switch (status) {
    case "Successful":
      return "success";
    case "Partially paid":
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

import { accounts, evidence } from "./accounts";
export function useAccountRecords() {
  return useDesk().version === -1 ? [...evidence, ...previewRecords] : evidence;
}
export function linkedTickets(t: TransactionRecord, all: TicketItem[]) {
  const refs = [
    t.txnId,
    t.utr,
    ...[...evidence, ...previewRecords]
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
  if (t.restoration) return "Restored";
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
