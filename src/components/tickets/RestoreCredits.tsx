"use client";

import { useState } from "react";
import Link from "next/link";
import { promptAction, confirmAction } from "@/components/ui/ConfirmDialog";
import { act, useDesk } from "@/lib/deskClient";
import { errorMessage } from "@/lib/desk";
import { canRestore } from "@/lib/creditRestoration";
import type { TransactionRecord } from "@/lib/transactionsStore";
import { stamp } from "@/lib/workspace";

export function RestoreCredits({
  t,
  onRestored,caseId, compact=false,
}: {
  t: TransactionRecord;
  caseId?:string;compact?:boolean;onRestored?: () => void;
}) {
  const desk = useDesk();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [category,setCategory]=useState("Wallet sync");
  const receipt = t.restoration;
  if (receipt) {
    const linkedChat = desk.chats.find(
      (c) =>
        c.id === receipt.caseId ||
        desk.tickets.some((x) => x.id === receipt.caseId && x.chatId === c.id),
    );
    return (
      <div className="detail break-words" role="status">
        <strong>Restored {receipt.credits} credits · Sample wallet</strong>
        <span>
          {t.txnId} · {receipt.actor} · {stamp(receipt.at)}
        </span>
        <span>
          {receipt.category ? receipt.category + " · " : ""}
          {receipt.reason}
        </span>
        {receipt.caseId && <span>Case · {receipt.caseId}</span>}
        {linkedChat && (
          <Link
            className="text-link"
            href={"/conversations?id=" + encodeURIComponent(linkedChat.id)}
          >
            Open chat to update customer →
          </Link>
        )}
        <small>{receipt.reference}</small>
      </div>
    );
  }
  if (
    !canRestore(t) ||
    process.env.NEXT_PUBLIC_GLC_ADMIN === "1" ||
    (!desk.agent && desk.version !== -1)
  )
    return null;

  const recipient = t.userName + " · " + t.userRole + " · " + t.userId;
  const summary =
    t.creditsAmount + " credits to " + recipient + " for " + t.txnId;
  async function restore() {
    setBusy(true);
    setError("");
    try {
      const reason = await promptAction({
        title: "Restore credits",
        message:
          "Review the failed grant of " +
          summary +
          ". This affects only the sample wallet.",
        inputLabel: "Reason for restoration (up to 500 characters)",
        inputRequired: true,
        confirmLabel: "Review",
      });
      if (!reason?.trim()) return;
      if (reason.trim().length > 500)
        throw Error("Use 500 characters or fewer.");
      if (
        !(await confirmAction(
          "Restore " +
            summary +
            "? "+category+" · "+(caseId||"Direct adjustment")+" · " +
            reason.trim() +
            ". This one-time change affects only the sample wallet.",
          "Confirm restoration",
          "Restore credits",
        ))
      )
        return;
      const result = await act("restoreCredits", t.txnId, {
        account: t.userId,
        reason: reason.trim(), category,caseId,
      });
      if (
        result.restorations?.some(
          (r) => r.txnId === t.txnId && r.account === t.userId,
        )
      )
        onRestored?.();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const action = (
    <div className="stack gap-2">
      <label>
        Reason category
        <select
          className="control"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {["Wallet sync", "Missing reward", "Subscription", "Other"].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
      </label>
      <button
        type="button"
        className="secondary self-start"
        disabled={busy || !!desk.error}
        onClick={restore}
      >
        {busy ? "Reviewing…" : "Restore credits"}
      </button>
      {error && <small role="alert">{error}</small>}
    </div>
  );
  if (onRestored || compact) return action;
  return (
    <div className="detail">
      <strong>Failed grant · {t.creditsAmount} credits</strong>
      <span>
        {t.type} · {t.txnId}
      </span>
      <small>
        Sample wallet ·{" "}
        {desk.version === -1 ? "This tab only" : "Shared with support"}
      </small>
      {action}
    </div>
  );
}
