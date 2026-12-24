"use client";
import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { useClock, stamp } from "@/lib/workspace";

import { useTickets } from "@/lib/ticketsStore";
import {
  transactionTime, useTransactions,
  linkedTickets,
  fulfillment,
} from "@/lib/transactionsStore";
export default function Transactions() {
  const now = useClock();
  const tickets = useTickets();
  const all = useTransactions();
  const [q, set] = useState("");
  const [filter, choose] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [order, sort] = useState("Newest");
  const filterKey = [filter, q, start, end, order].join("|");
  const [limitState, setLimitState] = useState({ key: filterKey, count: 25 });
  const limit = limitState.key === filterKey ? limitState.count : 25;
  const visible = all.filter((t) =>
    (!filter || t.status === filter) &&
    (!start || transactionTime(t) >= Date.parse(start + "T00:00:00+05:30")) &&
    (!end || transactionTime(t) <= Date.parse(end + "T23:59:59+05:30")) &&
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
  if (order === "Oldest") visible.reverse();
  return (
    <AppShell>
      <TopBar title="Transactions" />
      <div className="workspace">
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
          <div className="row">
            <label>
              Payment status
              <select className="control" value={filter} onChange={(e) => choose(e.target.value)}>
                <option value="" disabled hidden>Select status</option>
                {["Successful", "Pending", "Failed"].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label>From<input className="control" type="date" value={start} max={end} onChange={e=>setStart(e.target.value)}/></label>
            <label>To<input className="control" type="date" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></label>
            <label>Order<select className="control" value={order} onChange={e=>sort(e.target.value)}><option>Newest</option><option>Oldest</option></select></label>
            <button className="text-link" onClick={() => {
              setStart("");
              setEnd("");
              set("");
              choose("");
              sort("Newest");
            }}>Reset filters</button>
          </div>
          {start && end && start > end && <p role="alert">Choose an end date on or after the start date.</p>}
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
