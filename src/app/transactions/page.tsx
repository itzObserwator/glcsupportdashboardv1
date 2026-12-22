"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { useClock, stamp } from "@/lib/workspace";
import { useTickets } from "@/lib/ticketsStore";
import {
  useTransactions,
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
  const filterKey = filter + "|" + q;
  const [limitState, setLimitState] = useState({ key: filterKey, count: 25 });
  const limit = limitState.key === filterKey ? limitState.count : 25;
  const matches = all.filter(
    (t) =>
      id.trim() &&
      [t.txnId, t.utr].some((x) => x.toLowerCase() === id.trim().toLowerCase()),
  );
  const list = all.filter((t) =>
    [
      t.txnId,
      t.utr,
      t.userId,
      t.userName,
      t.type,
      ...linkedTickets(t, tickets).map((x) => x.id),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const tabs = [
    "All",
    "Successful",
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
        t.status === tab ||
        (tab === "Withdrawals" && t.type === "Withdrawal") ||
        fulfillment(t, now) === tab ||
        (tab === "Missing grant" &&
          ["Failed grant", "Overdue grant"].includes(fulfillment(t, now))),
    );
  }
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
                  : "No exact match. Check the full transaction ID or UTR.",
              );
          }}
        >
          <div className="row between">
            <h2>Payment lookup</h2>
            <span className="tag">Sample ledger · read only</span>
          </div>
          <div className="row">
            <input
              className="control"
              aria-label="Exact transaction ID or UTR"
              placeholder="Full transaction ID or UTR"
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
          <div className="row flex-nowrap overflow-x-auto pb-1">
            {tabs.map((x) => (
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
          </div>
          {!rows(filter).length && (
            <p className="py-6 text-center text-sm text-[#5c7488]">
              No matching transactions.
            </p>
          )}
          {rows(filter).length > 0 && (
            <div className="record-head" aria-hidden="true">
              <span>Transaction &amp; user</span>
              <span>Type &amp; amount</span>
              <span>Status</span>
              <span>Fulfillment</span>
            </div>
          )}
          {rows(filter).slice(0, limit).map((t) => (
            <div key={t.txnId} className="record">
              <strong>
                <Link className="text-link" href={"/transactions/" + t.txnId}>
                  {t.txnId} ↗
                </Link>
                <small>{t.userName}</small>
              </strong>
              <div>
                {t.type} · {t.amount}
                <small>
                  {t.userId} · {t.timestamp}
                </small>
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
              <div>
                <span
                  className={
                    "tag " +
                    (fulfillment(t, now).includes("grant") && t.creditsAmount
                      ? "warn"
                      : "")
                  }
                >
                  {t.creditsAmount || ""} {fulfillment(t, now)}
                </span>
                {t.creditsAmount > 0 &&
                  fulfillment(t, now).includes("grant") && (
                    <small>
                      Due · {t.grantDue ? stamp(t.grantDue) : "Unknown"}
                    </small>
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
          {rows(filter).length > limit && (
            <button
              className="secondary self-start"
              onClick={() =>
                setLimitState({ key: filterKey, count: limit + 25 })
              }
            >
              Show more transactions ({rows(filter).length - limit} remaining)
            </button>
          )}
        </section>
      </div>
    </AppShell>
  );
}
