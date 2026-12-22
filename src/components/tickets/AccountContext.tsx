"use client";
import Link from "next/link";
import { accounts, evidence } from "@/lib/accounts";
import {
  useTransactions,
  type TransactionRecord,
} from "@/lib/transactionsStore";
import { useRecord } from "@/lib/workspace";
import { verification } from "@/lib/desk";
import { topics, type Topic } from "@/lib/supportTopics";
export function Payment({ t }: { t: TransactionRecord }) {
  return (
    <Link
      className="detail hover:!bg-blue-50"
      href={"/transactions/" + t.txnId}
    >
      <strong>
        {t.type} · {t.amount}
      </strong>
      {t.txnId} · {t.status} ·{" "}
      {t.creditsStatus === "N/A"
        ? "No credits"
        : t.creditsAmount + " credits · " + t.creditsStatus}
    </Link>
  );
}
export const emptyReceipt = {
  receipt: "",
  amount: "",
  date: "",
  exception: "",
};
export function AccountContext({
  id,
  topic,
  scope,
}: {
  id: string;
  topic?: Topic;
  scope?: string;
}) {
  const [values, write] = useRecord(
    scope || "comparison:" + id + ":" + topic,
    emptyReceipt,
  );
  const { receipt, amount, date } = values,
    enter = (receipt: string) => write({ ...values, receipt }),
    setAmount = (amount: string) => write({ ...values, amount }),
    setDate = (date: string) => write({ ...values, date });
  const user = accounts.find((a) => a.id === id),
    tx = useTransactions().filter((t) => t.userId === id),
    records = evidence.filter(
      (r) => r.account === id && (!topic || r.topic === topic),
    );
  return (
    <div className="stack">
      <div className="row between">
        <Link className="text-link" href={"/investors?id=" + id}>
          {id} ↗
        </Link>
        <span className="muted">KYC · {user?.kyc || "Unknown"}</span>
      </div>
      {records.map((r) => (
        <div key={r.id} className="detail">
          <span className="text-link">
            {topics[r.topic].label} · {r.id}
          </span>
          <strong>{r.title}</strong>
          {r.payment && (
            <fieldset className="stack">
              <legend>Manual receipt comparison · sample ledger</legend>
              <label>
                Receipt number
                <input
                  className="control"
                  value={receipt}
                  onChange={(e) => enter(e.target.value)}
                />
              </label>
              <label>
                Received (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="control"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <label>
                Payment date
                <input
                  type="date"
                  className="control"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <small role="status">
                {!receipt || !amount || !date
                  ? "Enter all receipt details to compare."
                  : !r.refs?.includes(receipt.trim().toUpperCase())
                    ? "Receipt number mismatch"
                    : date !== r.payment.date
                      ? "Payment date mismatch"
                      : Number(amount) !== r.payment.received
                        ? "Amount mismatch · difference ₹" +
                          (Number(amount) - r.payment.received).toFixed(2)
                        : "Sample receipt matches · balance ₹" +
                          (r.payment.billed - r.payment.received)}
              </small>
              {scope && (
                <label>
                  Documented exception for a mismatch
                  <textarea
                    className="control"
                    maxLength={2000}
                    value={values.exception}
                    onChange={(e) =>
                      write({ ...values, exception: e.target.value })
                    }
                  />
                </label>
              )}
            </fieldset>
          )}
          <small>
            {
              {
                credits: "Reward and commission history",
                land: "Ownership and document revisions",
                certified: "Certification review",
                subscription: "Entitlement timeline",
                maintenance: "Payment reconciliation",
                field: "Collection review",
                general: "Account record",
              }[r.topic]
            }
          </small>
          {r.details.map((line) => (
            <span key={line}>{line}</span>
          ))}
          {r.refs?.map((ref) =>
            tx.some((t) => t.txnId === ref) ? (
              <Link
                key={ref}
                className="text-link"
                href={"/transactions/" + ref}
              >
                {ref} ↗
              </Link>
            ) : (
              <small key={ref}>{ref}</small>
            ),
          )}
          <details>
            <summary className="text-link">Review checklist</summary>
            <ul>
              {verification[r.topic].map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
            <small>
              Source · sample account register · record verification time in
              ticket review
            </small>
          </details>
        </div>
      ))}
      {!records.length && (
        <p className="muted">
          No linked {topic ? topics[topic].label.toLowerCase() : "support"}{" "}
          records available.
        </p>
      )}
      <details open={!topic}>
        <summary className="text-link">
          Payments & rewards ({tx.length})
        </summary>
        <div className="stack mt-3">
          {tx.map((t) => (
            <Payment key={t.txnId} t={t} />
          ))}
        </div>
      </details>
      <small>Sample records · external confirmation unavailable</small>
    </div>
  );
}
