import { INITIAL_TRANSACTIONS } from "./ledger";
import type { TransactionRecord } from "./transactionsStore";

export type CreditRestoration = {
  reference: string;
  caseId?:string;
  category?:string;
  txnId: string;
  account: string;
  credits: number;
  reason: string;
  actor: string;
  at: number;
};

export function canRestore(t: TransactionRecord) {
  return (
    (t.userRole === "User" || t.userRole === "Agent") &&
    t.status === "Successful" &&
    t.grantReview === "Failed grant" &&
    !t.creditsAwarded &&
    !t.creditedAt &&
    t.creditsStatus === "Not Credited" &&
    Number.isSafeInteger(t.creditsAmount) &&
    t.creditsAmount > 0
  );
}

export function restoreGrant(
  desk: { restorations?: CreditRestoration[]; chats: {id:string;account:string}[];tickets:{id:string;submitterId:string}[] },
  id: string,
  fields: { account?: unknown; reason?: unknown;caseId?:unknown;category?:unknown },
  actor: string,
  legacy: {id:string;submitterId:string}[] = [],
) {
  const t = INITIAL_TRANSACTIONS.find((item) => item.txnId === id);
  if (!t || fields.account !== t.userId || !canRestore(t))
    return "No confirmed failed grant for this account and transaction.";
  const caseId=fields.caseId;
  if(caseId!==undefined && (typeof caseId!=="string" || !(desk.chats.some(c=>c.id===caseId&&c.account===t.userId)||[...desk.tickets,...legacy].some(ticket=>ticket.id===caseId&&ticket.submitterId.replace(/^ID: /,"")===t.userId))))
    return "Select a case belonging to this account.";
  const category=fields.category;
  if(category!==undefined && (typeof category!=="string"||!["Wallet sync","Missing reward","Subscription","Other"].includes(category))) return "Select a valid reason category.";
  const reason = typeof fields.reason === "string" ? fields.reason.trim() : "";
  if (!reason || reason.length > 500)
    return "Enter a reason of 1 to 500 characters.";
  if (desk.restorations?.some((r) => r.txnId === id))
    return "Credits already restored for this transaction.";
  (desk.restorations ??= []).push({
    reference: "CR-" + crypto.randomUUID(),
    txnId: id,
    account: t.userId,
    credits: t.creditsAmount,
    reason,caseId,category,
    actor,
    at: Date.now(),
  });
}
