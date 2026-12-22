import type { Topic } from "./supportTopics";
import { INITIAL_TRANSACTIONS } from "./ledger";
export type Role = "User" | "Agent" | "Field Officer";
export type Account = {
  id: string;
  name: string;
  role: Role;
  kyc: string;
  chat?: string;
  hold?: boolean;
};
export const accounts: Account[] = [
  {
    id: "GLC-USR-1092",
    name: "Arjun V.",
    kyc: "Verified",
    role: "User",
    chat: "arjun",
    hold: true,
  },
  { id: "GLC-USR-2041", name: "Neha K.", kyc: "Pending Aadhaar", role: "User" },
  { id: "GLC-USR-3018", name: "Meera N.", kyc: "Verified", role: "User" },
  {
    id: "GLC-AGT-512",
    name: "Suresh M.",
    kyc: "Verified",
    role: "Agent",
    chat: "suresh",
  },
  { id: "GLC-AGT-318", name: "Ravi Kumar", kyc: "Verified", role: "Agent" },
  {
    id: "GLC-FO-084",
    name: "Cody Fisher",
    kyc: "Verified",
    role: "Field Officer",
  },
  {
    id: "GLC-FO-119",
    name: "Vikram R.",
    kyc: "Verified",
    role: "Field Officer",
  },
  {
    id: "CHAT-SL",
    name: "Samantha Luthra",
    kyc: "Verified",
    role: "User",
    chat: "samantha",
  },
  {
    id: "CHAT-DW",
    name: "David Wilson",
    kyc: "Verified",
    role: "User",
    chat: "david",
  },
];
for (const t of INITIAL_TRANSACTIONS)
  if (!accounts.some((a) => a.id === t.userId))
    accounts.push({
      id: t.userId,
      name: t.userName,
      role: t.userRole,
      kyc: "Unknown",
    });
export const roleName = (role: Role) => (role === "User" ? "Investor" : role);
export const reasons: Record<Topic, string[]> = {
  credits: [
    "Missing reward",
    "Withdrawal",
    "Commission",
    "Attribution dispute",
  ],
  maintenance: [
    "Missing receipt",
    "Outstanding dues",
    "Duplicate payment",
    "Partial payment",
  ],
  land: ["Listing correction", "Ownership", "Document access", "Refund"],
  subscription: [
    "Activation",
    "Missing plan credits",
    "Renewal",
    "Cancellation",
    "Refund",
  ],
  certified: ["Application status", "Missing documents", "Rejection", "Expiry"],
  field: ["Payment link", "Collection status"],
  general: ["Account access", "Other"],
};
export const areas = (role: Role) =>
  (Object.keys(reasons) as Topic[]).filter((k) =>
    k === "credits"
      ? role === "Agent"
      : k === "field"
        ? role === "Field Officer"
        : true,
  );
export type Evidence = {
  account: string;
  topic: Topic;
  id: string;
  title: string;
  details: string[];
  refs?: string[];
  payment?: { billed: number; received: number; date: string };
};
export const evidence: Evidence[] = [
  {
    account: "GLC-USR-1092",
    topic: "land",
    id: "GLC-SOS-12",
    title: "Medchal · 2 acres",
    details: [
      "Owner on file · Arjun V.",
      "Listed 2 Nov → approved 18 Nov 2026",
      "Title deed accessible · water rights addendum pending",
      "Correction history · area verified 18 Nov",
      "Document revisions · title deed on file, water rights revision outstanding",
    ],
  },
  {
    account: "GLC-USR-1092",
    topic: "subscription",
    id: "SUB-1092",
    title: "Pro · active",
    refs: ["TXN-904821"],
    details: [
      "15 Dec 2026 – 14 Jan 2027 · ₹2,499",
      "50 document credits pending · renewal 15 Jan",
      "No cancellation or refund requested",
    ],
  },
  {
    account: "CHAT-DW",
    topic: "subscription",
    id: "SUB-DW",
    title: "Starter · renewal pending",
    details: [
      "15 Nov – 14 Dec 2026 · access expired",
      "Renewal payment unconfirmed · no refund recorded",
    ],
  },
  {
    account: "CHAT-SL",
    topic: "maintenance",
    id: "INV-019",
    title: "GLC-SOS-19 · Dec 2026",
    refs: ["RCPT-019"],
    payment: { billed: 3000, received: 1500, date: "2026-12-12" },
    details: [
      "₹3,000 billed · ₹1,500 received · ₹1,500 due",
      "Partial payment · RCPT-019 · 12 Dec 2026",
      "No duplicate receipt on file",
    ],
  },
  {
    account: "GLC-USR-1092",
    topic: "maintenance",
    id: "INV-012",
    title: "GLC-SOS-12 · Dec 2026",
    refs: ["RCPT-012"],
    payment: { billed: 2000, received: 2000, date: "2026-12-12" },
    details: [
      "₹2,000 billed · ₹2,000 received · ₹0 due",
      "Reconciled · RCPT-012 · 12 Dec 2026",
    ],
  },
  {
    account: "GLC-USR-1092",
    topic: "certified",
    id: "CERT-012",
    title: "GLC-SOS-12 · review pending",
    details: [
      "Applied 4 Dec → reviewed 12 Dec 2026 · GLC verification",
      "Outstanding · signed water rights addendum",
      "No certificate issued · expiry unavailable",
    ],
  },
  {
    account: "GLC-AGT-512",
    topic: "credits",
    id: "EV-512",
    title: "GLC-SOS-24 · approval reward",
    details: [
      "14 Dec 2026 · land approved · 250 credits eligible",
      "Award receipt missing · check previous grants",
      "Expected 250 · posted amount unverified. Compare event IDs before attributing other wallet grants.",
    ],
  },
  {
    account: "GLC-AGT-318",
    topic: "credits",
    id: "SALE-318",
    title: "GLC-SOS-18 · portion A · commission",
    details: [
      "Verified referral REF-18 · buyer B-18 · Ravi Kumar",
      "Sourcing agent GLC-AGT-512 · ₹50,00,000 final value",
      "Sale completed 12 Dec · approval pending · unpaid",
      "Buyer reward EV-318 · 500 credits pending",
    ],
    refs: ["REF-18", "EV-318"],
  },
  {
    account: "GLC-FO-084",
    topic: "field",
    id: "PAY-7731",
    title: "Collection · ₹12,000",
    details: ["Medchal · payment link pending reconciliation"],
    refs: ["TXN-904815"],
  },
];
