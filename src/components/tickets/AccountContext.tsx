"use client";
import { RestoreCredits } from "@/components/tickets/RestoreCredits";
import Link from "next/link";
import { accounts, type Evidence } from "@/lib/accounts";
import {
  useAccountRecords,
  useTransactions,
  type TransactionRecord,
} from "@/lib/transactionsStore";
import { useRecord } from "@/lib/workspace";
import { verification } from "@/lib/desk";
import { topics, type Topic } from "@/lib/supportTopics";
export function Payment({ t }: { t: TransactionRecord }) {
  return (
    <Link
      className="detail detail-link"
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
  chat = false,caseId,
}: {
  id: string;
  topic?: Topic;
  scope?: string;
  chat?: boolean;caseId?:string;
}) {
  const user = accounts.find((a) => a.id === id),
    tx = useTransactions().filter((t) => t.userId === id),
    records = useAccountRecords().filter(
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
      {chat && topic === "maintenance" ? (
        <>
          {records.map((r) => (
            <MaintenanceSummary key={r.id} record={r} />
          ))}
          {!records.length && (
            <p className="muted">No linked maintenance invoice.</p>
          )}
        </>
      ) : (
        <>
          {tx.map((t) => (
            <RestoreCredits key={t.txnId} t={t} caseId={caseId} />
          ))}
          {records.map((r) => (
            <div key={r.id} className="detail">
              <span className="text-link">
                {topics[r.topic].label} · {r.id}
              </span>
              <strong>{r.title}</strong>
              {r.payment && (topic ? <ReceiptComparison record={r} scope={scope} />:<Link className="text-link" href={"/transactions/"+r.id}>Compare receipt ↗</Link>)}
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
              {(chat?r.details.slice(0,1):r.details).map((line) => (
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
              {chat ? (
                <details>
                  <summary className="text-link cursor-pointer">
                    Details &amp; checklist
                  </summary>
                  <div className="stack mt-2 gap-1.5">
                    {r.details.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                    <ul className="list-disc pl-4 text-xs text-[#526b81]">
                      {verification[r.topic].map((k) => (
                        <li key={k}>{k}</li>
                      ))}
                    </ul>
                  </div>
                </details>
              ) : (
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
              )}
            </div>
          ))}
          {!records.length && (
            <p className="muted">
              No linked {topic ? topics[topic].label.toLowerCase() : "support"}{" "}
              records available.
            </p>
          )}
          {!chat && <details>
            <summary className="text-link">
              Payments & rewards ({tx.length})
            </summary>
            <div className="stack mt-3">
              {tx.map((t) => (
                <Payment key={t.txnId} t={t} />
              ))}
            </div>
          </details>}
          <small>Sample records · external confirmation unavailable</small>
        </>
      )}
    </div>
  );
}

export function ReceiptComparison({
  record: r,
  scope,
}: {
  record: Evidence;
  scope?: string;
}) {
  const [values, write] = useRecord(
    scope || "comparison:" + r.account + ":" + r.id,
    emptyReceipt,
  );
  const { receipt, amount, date } = values,
    enter = (receipt: string) => write({ ...values, receipt }),
    setAmount = (amount: string) => write({ ...values, amount }),
    setDate = (date: string) => write({ ...values, date });
  if (!r.payment) return null;
  return (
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
            onChange={(e) => write({ ...values, exception: e.target.value })}
          />
        </label>
      )}
    </fieldset>
  );
}

export function MaintenanceSummary({
  record,
  link = true,
}: {
  record: Evidence;
  link?: boolean;
}) {
  if (!record.payment) return null;
  const { billed, received } = record.payment;
  const balance = billed - received;
  const [plot, period] = record.title.split(" · ");
  const currency = (n: number) => "₹" + n.toLocaleString("en-IN");
  const rows = [
    ["Invoice ID", record.id],
    ["Farmland", plot],
    ["Total billed", currency(billed)],
    ["Amount paid", currency(received)],
    [balance < 0 ? "Overpayment" : "Outstanding", currency(Math.abs(balance))],
  ];
  return (
    <div className="detail">
      <strong>Maintenance payment</strong>
      <small>{period} · Sample ledger</small>
      <dl className="grid gap-2 py-2">
        {rows.map(([label, value]) => (
          <div key={label} className="row between">
            <dt className="muted">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className="row between">
          <dt className="muted">Status</dt>
          <dd className={balance === 0 ? "tag ok" : "tag warn"}>
            {balance === 0
              ? "Paid"
              : balance < 0
                ? "Overpaid"
                : received > 0
                  ? "Partially paid"
                  : "Unpaid"}
          </dd>
        </div>
      </dl>
      {link && (
        <Link className="text-link" href={"/transactions/" + record.id}>
          View transaction ↗
        </Link>
      )}
    </div>
  );
}
