"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { useClock, stamp } from "@/lib/workspace";
import { RestoreCredits } from "@/components/tickets/RestoreCredits";
import { canRestore } from "@/lib/creditRestoration";

import { useTickets } from "@/lib/ticketsStore";
import {
  transactionTime, useTransactions,
  linkedTickets,
  fulfillment,
} from "@/lib/transactionsStore";
export default function Transactions() {
  const now = useClock();
  const tickets = useTickets();
  const all = useTransactions(),
    router = useRouter();
  const [q, set] = useState(""),
    [id, lookup] = useState(""),
    [filter, choose] = useState("All"),
    [error, fail] = useState("");
  const [restoredId, setRestoredId] = useState("");
  const restored = all.find((t) => t.txnId === restoredId && t.restoration);
  const [role,changeRole]=useState(""),[start,setStart]=useState(""),[end,setEnd]=useState(""),[order,sort]=useState("Newest");
  const filterKey = [filter, q, role, start, end, order].join("|");
  const [limitState, setLimitState] = useState({ key: filterKey, count: 25 });
  const limit = limitState.key === filterKey ? limitState.count : 25;
const matches=all.filter(t=>id.trim() && [t.txnId,t.utr,t.restoration?.reference].some(x=>x?.toLowerCase()===id.trim().toLowerCase()));
  const list = all.filter(t=>(!role||t.userRole===role)&&(!start||transactionTime(t)>=Date.parse(start+"T00:00:00+05:30"))&&(!end||transactionTime(t)<=Date.parse(end+"T23:59:59+05:30"))&&
    [
      t.txnId,
      t.utr,
      t.userId,
      t.userName,
      t.userRole,
      t.restoration?.reference,t.restoration?.actor,t.restoration?.caseId,t.notes,
      t.type,
      ...linkedTickets(t, tickets).map((x) => x.id),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  if(order==="Oldest")list.reverse();
  const tabs = [
    "All",
    "Ready to restore",
    "Restored",
    "Partially paid", "Successful",
    "Pending",
    "Failed",
    "Withdrawals",
    "Missing grant",
    "Pending grant",
    "Overdue grant",
    "Failed grant",
  ];
  function rows(tab: string) {
    return list.filter(
      (t) =>
        tab === "All" ||
        (tab === "Ready to restore" && canRestore(t)) ||
        t.status === tab ||
        (tab === "Withdrawals" && t.type === "Withdrawal") ||
        fulfillment(t, now) === tab ||
        (tab === "Missing grant" &&
          ["Failed grant", "Overdue grant"].includes(fulfillment(t, now))),
    );
  }
  const visible = rows(filter);
  return (
    <AppShell>
      <TopBar title="Transactions" />
      <div className="workspace">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (matches.length === 1)
              router.push("/transactions/" + matches[0].txnId);
            else
              fail(
                matches.length
                  ? "Multiple records. Select the correct account."
                  : "No exact match. Check the transaction ID, UTR, invoice or receipt number.",
              );
          }}
        >
          <div className="row between">
            <h2>Payment lookup</h2>
            <span className="tag">Sample ledger</span>
          </div>
          <div className="row">
            <input
              className="control"
              aria-label="Exact transaction ID, UTR, invoice or receipt number"
              placeholder="Transaction ID, UTR, invoice or receipt number"
              value={id}
              onChange={(e) => {
                lookup(e.target.value);
                fail("");
              }}
            />
            <button className="primary" disabled={!id.trim()}>
              Look up
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {error &&
            matches.map((t) => (
              <Link
                key={t.txnId}
                className="text-link"
                href={"/transactions/" + t.txnId}
              >
                {t.txnId} · {t.userId} · {t.amount}
              </Link>
            ))}
        </form>
        <section className="panel stack">
          <div className="row between history-filter">
            <h2>Transaction history</h2>
            <input
              className="control max-w-md"
              aria-label="Filter history"
              placeholder="Account, reference, type or ticket"
              value={q}
              onChange={(e) => set(e.target.value)}
            />
          </div>
          <div className="row flex-wrap pb-1">
            {tabs.slice(0, 3).map((x) => (
              <button
                key={x}
                className={
                  (filter === x ? "primary" : "secondary") + " shrink-0"
                }
                aria-pressed={filter === x}
                onClick={() => choose(x)}
              >
                {x} ({rows(x).length})
              </button>
            ))}
            <select
              className="control max-w-xs"
              aria-label="More transaction filters"
              value={tabs.slice(3).includes(filter) ? filter : ""}
              onChange={(e) => choose(e.target.value || "All")}
            >
              <option value="">More filters</option>
              {tabs.slice(3).map((x) => (
                <option key={x} value={x}>
                  {x} ({rows(x).length})
                </option>
              ))}
            </select>
          </div>
          <div className="row">
<label>Customer type<select className="control" value={role} onChange={e=>changeRole(e.target.value)}><option value="">All types</option>{["User","Agent","Field Officer"].map(x=><option key={x}>{x}</option>)}</select></label>
<label>From<input className="control" type="date" value={start} max={end} onChange={e=>setStart(e.target.value)}/></label>
<label>To<input className="control" type="date" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></label>
<label>Order<select className="control" value={order} onChange={e=>sort(e.target.value)}><option>Newest</option><option>Oldest</option></select></label>
<button className="text-link" onClick={()=>{changeRole("");setStart("");setEnd("");set("");choose("All");sort("Newest")}}>Reset filters</button></div>
{start && end && start>end && <p role="alert">Choose an end date on or after the start date.</p>}
          {restored && (
            <div role="status" className="row between">
              <Link
                className="text-link"
                href={"/transactions/" + restored.txnId}
              >
                Restored {restored.creditsAmount} credits to {restored.userName}{" "}
                · Sample wallet · View receipt ↗
              </Link>
              <button className="text-link" onClick={() => setRestoredId("")}>
                Dismiss
              </button>
            </div>
          )}
          {!visible.length && (
            <p className="py-6 text-center text-sm text-[#5c7488]">
              No matching transactions.
            </p>
          )}
          {visible.length > 0 && (
            <div className="record-head transaction-grid" aria-hidden="true">
              <span>Transaction &amp; user</span>
              <span>Type &amp; amount</span>
              <span>Payment status</span>
              <span>Credits &amp; actions</span>
            </div>
          )}
          {visible.slice(0, limit).map((t) => (
            <div key={t.txnId} className="record transaction-grid">
              <strong>
                <Link className="text-link" href={"/transactions/" + t.txnId}>
                  {t.txnId} ↗
                </Link>
                <small>
                  {t.userName} · {t.userRole}
                </small>
                <small>{t.userId}</small>
              </strong>
              <div>
                {t.type} · {t.amount}
                {t.type === "Maintenance payment" && (
                  <small>
                    {t.notes}
                    {t.utr ? " · " + t.utr : ""}
                  </small>
                )}
                {t.restoration && (
                  <small>
                    Restored by {t.restoration.actor} ·{" "}
                    {stamp(t.restoration.at)}
                    {t.restoration.caseId ? " · " + t.restoration.caseId : ""}
                  </small>
                )}
                <small>{t.timestamp}</small>
              </div>
              <span
                className={
                  "tag " +
                  (t.status === "Successful"
                    ? "ok"
                    : t.status === "Failed"
                      ? "urgent"
                      : "warn")
                }
              >
                {t.status}
              </span>
              <div className="flex flex-col items-start gap-1">
                <span
                  className={
                    "tag " +
                    (fulfillment(t, now).includes("grant") && t.creditsAmount
                      ? "warn"
                      : "")
                  }
                >
                  {t.creditsAmount ? t.creditsAmount + " credits · " : ""}{" "}
                  {fulfillment(t, now)}
                </span>
                {canRestore(t) && (
                  <RestoreCredits
                    t={t}
                    caseId={linkedTickets(t, tickets)[0]?.id}
                    onRestored={() => setRestoredId(t.txnId)}
                  />
                )}
                {t.restoration && (
                  <Link className="text-link" href={"/transactions/" + t.txnId}>
                    View receipt ↗
                  </Link>
                )}
                {t.grantDue &&
                  t.creditsAmount > 0 &&
                  fulfillment(t, now).includes("grant") && (
                    <small>Due · {stamp(t.grantDue)}</small>
                  )}
                {linkedTickets(t, tickets).map((x) => (
                  <Link
                    className="text-link"
                    href={"/tickets/" + x.id}
                    key={x.id}
                  >
                    {x.id} ↗
                  </Link>
                ))}
              </div>
            </div>
          ))}
          {visible.length > limit && (
            <button
              className="secondary self-start"
              onClick={() =>
                setLimitState({ key: filterKey, count: limit + 25 })
              }
            >
              Show more transactions ({visible.length - limit} remaining)
            </button>
          )}
        </section>
      </div>
    </AppShell>
  );
}
