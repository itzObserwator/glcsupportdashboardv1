"use client";

import { useState } from "react";
import { chartRange, type Period } from "@/lib/chartRange";
import { useDesk } from "@/lib/deskClient";
import { useTickets } from "@/lib/ticketsStore";
import { opened } from "@/lib/workspace";

export function WorkloadTrend({ now }: { now: number }) {
  const [period, change] = useState<Period>("Last 7 days");
  const { chats } = useDesk();
  const tickets = useTickets();
  const { bins, start, until, indexOf, label } = chartRange(now, period);
  const rows = bins.map((bin) => ({
    ...bin,
    opened: 0,
    assigned: 0,
    closed: 0,
  }));
  function add(kind: "opened" | "assigned" | "closed", at?: number) {
    if (at && at >= start && at < until && at <= now) rows[indexOf(at)][kind]++;
  }
  // A chat that becomes a ticket is still a single incoming case.
  const linked = new Set(tickets.map((t) => t.chatId));
  for (const c of chats) {
    add("opened", c.opened);
    for (const transfer of c.transfers || [])
      if (transfer.to) add("assigned", transfer.at);
    if (!linked.has(c.id)) {
      for (const old of c.history || []) add("closed", old.closed);
      add("closed", c.closed);
    }
  }
  for (const t of tickets) {
    if (!t.chatId || !chats.some((c) => c.id === t.chatId))
      add("opened", opened(t));
    for (const at of t.closures ?? [t.closedAt]) add("closed", at);
  }
  const keys = ["opened", "assigned", "closed"] as const;
  const peak = Math.max(1, ...rows.flatMap((r) => keys.map((k) => r[k])));
  const colors = ["#267fc3", "#a4cce9", "#18527c"];
  return (
    <section className="lead-queue">
      <div className="lead-title">
        <h2>Case activity</h2>
        <select
          className="control max-w-44"
          value={period}
          aria-label="Case activity period"
          onChange={(e) => change(e.target.value as Period)}
        >
          {["Last 7 days", "Last 30 days", "Last 90 days"].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      <p className="muted">
        {label} · IST · Assignments count recorded changes of chat owner.
      </p>
      <div className="row my-4">
        {["Incoming", "Assignments", "Closures"].map((name, i) => (
          <span className="row" key={name}>
            <i
              style={{
                background: colors[i],
                width: 10,
                height: 10,
                borderRadius: 3,
              }}
            />
            {name} · {rows.reduce((sum, r) => sum + r[keys[i]], 0)}
          </span>
        ))}
      </div>
      <div className="overflow-x-auto">
        <div className="flex min-w-[520px] gap-2">
          {rows.map((r) => (
            <div key={r.title} className="flex-1 text-center" title={r.title}>
              <div className="flex h-32 items-end justify-center gap-1 border-b border-slate-200">
                {keys.map((key, i) => (
                  <span
                    className="relative w-4 rounded-t"
                    key={key}
                    style={{
                      background: colors[i],
                      height: (r[key] / peak) * 78 + "%",
                    }}
                  >
                    <small className="absolute bottom-full left-1/2 -translate-x-1/2">
                      {r[key]}
                    </small>
                  </span>
                ))}
              </div>
              <small>{r.label}</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
