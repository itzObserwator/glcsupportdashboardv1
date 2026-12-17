"use client";

import { useSyncExternalStore } from "react";
import type { BadgeVariant } from "@/components/ui/Badge";

export type TransactionStatus = "Successful" | "Pending" | "Failed";
export type CreditsStatus =
  | "Credited"
  | "Not Credited"
  | "Pending"
  | "Debited"
  | "Refunded"
  | "N/A";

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
  timestamp: string;
  linkedTicketId?: string;
  notes: string;
}

const STORAGE_KEY = "glc-transactions-ledger-v3";
const CHANGE_EVENT = "glc-transactions-change";

export const INITIAL_TRANSACTIONS: TransactionRecord[] = [
  {
    txnId: "TXN-904821",
    utr: "435109882714",
    userName: "Arjun V.",
    userId: "GLC-USR-1092",
    userRole: "User",
    type: "Subscription",
    amount: "₹2,499",
    paymentMethod: "UPI (PhonePe)",
    gateway: "Razorpay",
    status: "Successful",
    creditsAwarded: false,
    creditsAmount: 50,
    creditsStatus: "Not Credited",
    timestamp: "15 Dec 2026 • 10:38 AM",
    linkedTicketId: "TKT-8901",
    notes:
      "Pro Plan payment captured by Razorpay. Webhook callback timed out before wallet credit sync.",
  },
  {
    txnId: "TXN-904819",
    utr: "435109441092",
    userName: "Ravi Kumar",
    userId: "GLC-AGT-318",
    userRole: "Agent",
    type: "Withdrawal",
    amount: "₹18,500",
    paymentMethod: "IMPS Bank Transfer",
    gateway: "HDFC Corporate",
    bankDetails: "SBI •••• 7741 (SBIN0004120)",
    status: "Pending",
    creditsAwarded: false,
    creditsAmount: 370,
    creditsStatus: "Debited",
    timestamp: "15 Dec 2026 • 10:02 AM",
    linkedTicketId: "TKT-8902",
    notes:
      "370 earned credits debited from Agent wallet for ₹18,500 withdrawal. Awaiting beneficiary bank IMPS settlement confirmation.",
  },
  {
    txnId: "TXN-904812",
    utr: "435107882310",
    userName: "Meera S.",
    userId: "GLC-AGT-509",
    userRole: "Agent",
    type: "Withdrawal",
    amount: "₹10,000",
    paymentMethod: "IMPS Bank Transfer",
    gateway: "HDFC Corporate",
    bankDetails: "HDFC •••• 4821 (HDFC0001294)",
    status: "Successful",
    creditsAwarded: false,
    creditsAmount: 200,
    creditsStatus: "Debited",
    timestamp: "15 Dec 2026 • 09:25 AM",
    notes:
      "200 credits redeemed. ₹10,000 IMPS payout settled to Agent's registered HDFC bank account.",
  },
  {
    txnId: "TXN-904815",
    utr: "435108773201",
    userName: "Cody Fisher",
    userId: "GLC-FO-204",
    userRole: "Field Officer",
    type: "Field Collection",
    amount: "₹12,000",
    paymentMethod: "Payment Link (UPI)",
    gateway: "Cashfree",
    status: "Successful",
    creditsAwarded: false,
    creditsAmount: 0,
    creditsStatus: "N/A",
    timestamp: "15 Dec 2026 • 09:41 AM",
    linkedTicketId: "TKT-8903",
    notes:
      "Customer paid via Cashfree link. Settlement complete; Field Officer dashboard status sync pending.",
  },
  {
    txnId: "TXN-904810",
    utr: "435107119044",
    userName: "Suresh M.",
    userId: "GLC-AGT-412",
    userRole: "Agent",
    type: "Farmland Reward",
    amount: "₹0",
    paymentMethod: "Internal Ledger",
    gateway: "GLC Wallet Engine",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 100,
    creditsStatus: "Credited",
    creditedAt: "15 Dec 2026 • 09:12 AM",
    timestamp: "15 Dec 2026 • 09:12 AM",
    linkedTicketId: "TKT-8905",
    notes:
      "100 farmland approval credits issued to Agent App wallet for verified plot submissions.",
  },
  {
    txnId: "TXN-904804",
    utr: "435105992108",
    userName: "Priya Nair",
    userId: "GLC-USR-2841",
    userRole: "User",
    type: "Credit Purchase",
    amount: "₹999",
    paymentMethod: "UPI (GPay)",
    gateway: "Razorpay",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 20,
    creditsStatus: "Credited",
    creditedAt: "15 Dec 2026 • 08:45 AM",
    timestamp: "15 Dec 2026 • 08:44 AM",
    notes:
      "20-credit top-up pack captured and automatically credited to User App wallet.",
  },
  {
    txnId: "TXN-904798",
    utr: "435104338172",
    userName: "Vikram Singh",
    userId: "GLC-USR-3104",
    userRole: "User",
    type: "Subscription",
    amount: "₹4,999",
    paymentMethod: "Visa Credit Card",
    gateway: "Razorpay",
    status: "Pending",
    creditsAwarded: false,
    creditsAmount: 120,
    creditsStatus: "Pending",
    timestamp: "15 Dec 2026 • 08:19 AM",
    notes:
      "3DS authentication completed; awaiting issuing bank settlement confirmation before granting 120 credits.",
  },
  {
    txnId: "TXN-904792",
    utr: "435102884510",
    userName: "Neha K.",
    userId: "GLC-USR-1905",
    userRole: "User",
    type: "Doc Unlock Refund",
    amount: "₹499",
    paymentMethod: "Wallet Reversal",
    gateway: "GLC Wallet Engine",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 10,
    creditsStatus: "Credited",
    creditedAt: "14 Dec 2026 • 06:50 PM",
    timestamp: "14 Dec 2026 • 06:48 PM",
    linkedTicketId: "TKT-8904",
    notes:
      "Refunded 10 credits after farmland document PDF render timeout.",
  },
  {
    txnId: "TXN-904785",
    utr: "435101109234",
    userName: "Ananya Rao",
    userId: "GLC-USR-4019",
    userRole: "User",
    type: "Credit Purchase",
    amount: "₹1,499",
    paymentMethod: "NetBanking (ICICI)",
    gateway: "Cashfree",
    status: "Failed",
    creditsAwarded: false,
    creditsAmount: 30,
    creditsStatus: "Not Credited",
    timestamp: "14 Dec 2026 • 05:14 PM",
    notes:
      "Bank session expired before authorization. No funds debited; no credits issued.",
  },
  {
    txnId: "TXN-904779",
    utr: "435099812045",
    userName: "Karthik Reddy",
    userId: "GLC-USR-2270",
    userRole: "User",
    type: "Subscription",
    amount: "₹2,499",
    paymentMethod: "UPI (Paytm)",
    gateway: "Razorpay",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 50,
    creditsStatus: "Credited",
    creditedAt: "14 Dec 2026 • 03:22 PM",
    timestamp: "14 Dec 2026 • 03:21 PM",
    notes:
      "Pro Plan subscription active. 50 credits synced to wallet without delay.",
  },
  {
    txnId: "TXN-904774",
    utr: "435098331902",
    userName: "Deepak R.",
    userId: "GLC-AGT-614",
    userRole: "Agent",
    type: "Withdrawal",
    amount: "₹7,500",
    paymentMethod: "IMPS Bank Transfer",
    gateway: "HDFC Corporate",
    bankDetails: "ICICI •••• 9103 (ICIC0000412)",
    status: "Failed",
    creditsAwarded: true,
    creditsAmount: 150,
    creditsStatus: "Refunded",
    creditedAt: "14 Dec 2026 • 02:18 PM",
    timestamp: "14 Dec 2026 • 02:10 PM",
    notes:
      "IMPS payout rejected by beneficiary bank (IFSC mismatch). 150 credits automatically refunded to Agent wallet.",
  },
  {
    txnId: "TXN-904760",
    utr: "435096112840",
    userName: "Arjun V.",
    userId: "GLC-USR-1092",
    userRole: "User",
    type: "Credit Purchase",
    amount: "₹499",
    paymentMethod: "UPI (PhonePe)",
    gateway: "Razorpay",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 10,
    creditsStatus: "Credited",
    creditedAt: "10 Dec 2026 • 04:12 PM",
    timestamp: "10 Dec 2026 • 04:11 PM",
    notes: "10-credit starter pack purchased and credited to User App wallet.",
  },
  {
    txnId: "TXN-904748",
    utr: "435094220911",
    userName: "Ravi Kumar",
    userId: "GLC-AGT-318",
    userRole: "Agent",
    type: "Farmland Reward",
    amount: "₹0",
    paymentMethod: "Internal Ledger",
    gateway: "GLC Wallet Engine",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 370,
    creditsStatus: "Credited",
    creditedAt: "12 Dec 2026 • 11:30 AM",
    timestamp: "12 Dec 2026 • 11:30 AM",
    notes:
      "370 earned credits awarded for 14 approved farmland plot uploads.",
  },
  {
    txnId: "TXN-904735",
    utr: "435091883405",
    userName: "Meera S.",
    userId: "GLC-AGT-509",
    userRole: "Agent",
    type: "Farmland Reward",
    amount: "₹0",
    paymentMethod: "Internal Ledger",
    gateway: "GLC Wallet Engine",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 200,
    creditsStatus: "Credited",
    creditedAt: "11 Dec 2026 • 02:45 PM",
    timestamp: "11 Dec 2026 • 02:45 PM",
    notes: "200 credits awarded for 8 verified farmland listings.",
  },
  {
    txnId: "TXN-904722",
    utr: "435089774120",
    userName: "Ananya Rao",
    userId: "GLC-USR-4019",
    userRole: "User",
    type: "Credit Purchase",
    amount: "₹1,499",
    paymentMethod: "UPI (GPay)",
    gateway: "Cashfree",
    status: "Successful",
    creditsAwarded: true,
    creditsAmount: 30,
    creditsStatus: "Credited",
    creditedAt: "14 Dec 2026 • 05:22 PM",
    timestamp: "14 Dec 2026 • 05:21 PM",
    notes:
      "Retry payment via UPI GPay succeeded after earlier NetBanking failure. 30 credits added.",
  },
];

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

function writeStorage(next: TransactionRecord[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedParsed = next;
    window.localStorage.setItem(STORAGE_KEY, raw);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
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
    () => INITIAL_TRANSACTIONS
  );
}

export function grantTransactionCredits(txnId: string) {
  const list = readStorage();
  const now = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const next = list.map((item) => {
    if (item.txnId !== txnId) return item;
    return {
      ...item,
      status: "Successful" as TransactionStatus,
      creditsAwarded: true,
      creditsStatus: "Credited" as CreditsStatus,
      creditedAt: `Today • ${now}`,
      notes: `${item.notes} Manually verified & +${item.creditsAmount} credits synced by Support.`,
    };
  });
  writeStorage(next);
}

export function verifyPendingTransaction(txnId: string) {
  const list = readStorage();
  const next = list.map((item) => {
    if (item.txnId !== txnId) return item;
    if (item.type === "Withdrawal") {
      return {
        ...item,
        status: "Successful" as TransactionStatus,
        notes: `${item.notes} Bank IMPS settlement confirmed.`,
      };
    }
    const hasCredits = item.creditsAmount > 0;
    return {
      ...item,
      status: "Successful" as TransactionStatus,
      creditsStatus: hasCredits
        ? ("Not Credited" as CreditsStatus)
        : ("N/A" as CreditsStatus),
      notes: hasCredits
        ? `${item.notes} Gateway confirmed settlement. Ready to sync +${item.creditsAmount} credits.`
        : `${item.notes} Gateway confirmed settlement.`,
    };
  });
  writeStorage(next);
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
