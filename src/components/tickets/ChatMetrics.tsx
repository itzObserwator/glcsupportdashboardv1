"use client";
import { useState } from "react";
import Link from "next/link";
import { useDesk } from "@/lib/deskClient";
import { waiting, age, waitingSince } from "@/lib/desk";
import { useRecord, useClock, csv, download, stamp } from "@/lib/workspace";
import { topics, topicKeys } from "@/lib/supportTopics";
import type { Options } from "@/lib/reports";
export function ChatMetrics({ options,team=false }: { options?: Options;team?:boolean }) {
  const d = useDesk(),
    clock = useClock(),
    now = Math.max(
      clock,
      ...d.chats.map((c) => c.messages.at(-1)?.at || c.opened),
    );
  const [selectedPerformer, select] = useState("");
  const cohort = d.chats.filter(
    (c) =>
      !options ||
      (c.opened >= (options.start??now - Number(options.days) * 86400000) && c.opened<=(options.end??now)&&
        (!options.area || c.topic === options.area) &&
        (!options.origin || options.origin === "Support chat")),
  );
  const chats = cohort.filter(
    (c) => !options?.owner || options.owner === (c.owner || "Unassigned"),
  );
  const actors = Array.from(
    new Set(
      cohort
        .flatMap((c) => [
          c.respondedBy,
          c.resolvedBy,
          ...(c.history || []).map((h) => h.agent),
        ])
        .filter(Boolean),
    ),
  );
  const performer = actors.includes(selectedPerformer) ? selectedPerformer : "";
  const closedCycles = cohort.filter(
    (c) => c.closed && (!performer || performer === c.resolvedBy),
  );
  const history = cohort.flatMap((c) =>
    [
      ...(c.history || []),
      ...(c.closed
        ? [{ closed: c.closed, rating: c.rating, agent: c.resolvedBy }]
        : []),
    ]
      .filter((h) => !performer || h.agent === performer)
      .map((h) => ({ ...h, chat: c.id })),
  );
  const ratings = history.flatMap((h) => (h.rating ? [h.rating] : []));
  const cases = d.tickets.filter((t) => chats.some((c) => c.id === t.chatId));
  const [failures] = useRecord<Record<string, boolean>>("reference-errors", {});
  const pending = chats.filter(waiting),
    responses = cohort.filter(
      (c) => c.firstReply && (!performer || c.respondedBy === performer),
    ),
    resolved = chats.filter(
      (c) => c.closed && !cases.some((t) => t.chatId === c.id),
    );
  const commitments = cases.flatMap((t) => t.commitments || []),
    completed = commitments.filter((x) => x.done || x.due <= now),
    missed = commitments.filter((x) => (x.done || now) > x.due);
  const overdue = cases.filter((t) => t.followUp && t.followUp <= now);
  const average = (values: number[]) =>
    values.length
      ? age(values.reduce((a, b) => a + b, 0) / values.length)
      : "—";
  const rate = (n: number) =>
    chats.length ? Math.round((100 * n) / chats.length) + "%" : "—";
  const rows = chats.map((c) => {
    const t = cases.find((t) => t.chatId === c.id);
    return [
      c.id,
      topics[c.topic].label,
      c.owner || "Unassigned",
      stamp(c.opened),
      c.firstReply ? stamp(c.firstReply) : "",
      t?.id || "",
      t?.creator || "",
      t?.delay || "",
      t?.sharedAt ? stamp(t.sharedAt) : "",
      t?.seenAt ? stamp(t.seenAt) : "",
      t?.followUp ? stamp(t.followUp) : "",
      c.closed ? stamp(c.closed) : "",
      (c.history || []).filter((h) => h.outcome === "Resolved").length +
        Number(!!c.closed && !t),
      t?.closures?.length || 0,
      c.closed
        ? ((c.closed - (c.reopened || c.opened)) / 3600000).toFixed(2)
        : "",
      c.rating || "",
      c.respondedBy || "",
      c.resolvedBy || "",
      t?.outcome || "",
      (c.history || [])
        .map((h) =>
          [stamp(h.closed), h.agent, h.outcome, h.rating || "Unrated"].join(
            " · ",
          ),
        )
        .join(" | "),
    ];
  });
  const metrics: (string | number)[][] = [];
  if (!options)
    metrics.push(
      [
        "Resolved in chat",
        resolved.length,
        "/conversations?queue=Resolved%20in%20chat",
      ],
      ["Converted", cases.length, "/conversations?queue=Converted"],
      [
        "References pending",
        cases.filter((t) => !t.sharedAt).length,
        "/conversations?queue=Unshared",
      ],
    );
  else
    metrics.push(
      [
        "Awaiting support",
        pending.length,
        "/conversations?queue=Needs%20reply",
      ],
      [
        "Longest wait",
        pending.length
          ? age(now - Math.min(...pending.map(waitingSince)))
          : "—",
        "/conversations?queue=Needs%20reply",
      ],
      [
        "First response",
        average(responses.map((c) => c.firstReply! - c.opened)),
        "/reports",
      ],
      ["Overdue updates", overdue.length, "/tickets?view=Follow-up%20due"],
      [
        "Customer rating",
        ratings.length
          ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) +
            " / 5 · " +
            ratings.length +
            (ratings.length === 1 ? " rating" : " ratings")
          : "No ratings",
        "/conversations?queue=Resolved",
      ],
      [
        "On-time updates",
        completed.length
          ? Math.round(
              (100 * (completed.length - missed.length)) / completed.length,
            ) + "%"
          : "—",
        "/tickets?view=Follow-up%20due",
      ],
      [
        "Reopened cases",
        cases.filter((t) => t.activityLog.some((e) => e.title === "Reopened"))
          .length,
        "/tickets",
      ],
      [
        "Repeat contacts",
        Array.from(new Set(chats.map((c) => c.account))).filter(
          (id) => chats.filter((c) => c.account === id).length > 1,
        ).length,
        "/conversations?queue=All",
      ],
      ["Conversations", chats.length, "/conversations?queue=All"],
      ["Active chats", chats.filter((c) => !c.closed).length, "/conversations"],
      [
        "Resolved in chat",
        resolved.length + " · " + rate(resolved.length),
        "/conversations?queue=Resolved",
      ],
      ["Conversion", rate(cases.length), "/tickets"],
      [
        "Unshared references",
        cases.filter((t) => !t.sharedAt).length,
        "/tickets?view=Unshared",
      ],
      [
        "Failed sends here",
        cases.filter((t) => !t.sharedAt && failures[t.id]).length,
        "/tickets?view=Unshared",
      ],
      ["Missed commitments", missed.length, "/tickets?view=Follow-up%20due"],
      [
        "Time to closure",
        average(closedCycles.map((c) => c.closed! - (c.reopened || c.opened))),
        "/conversations?queue=Resolved",
      ],
      [
        "Reference receipts",
        cases.filter((t) => t.seenAt).length + " / " + cases.length,
        "/tickets",
      ],
    );
  const events = cases.flatMap((t) =>
    (t.commitments || []).map((e) => ({ ...e, t })),
  );
  const clear = !cases.some(
    (t) =>
      !t.sharedAt ||
      (t.stage !== "closed" && t.correction) ||
      (t.destination && !t.accepted),
  );
  function detail(label: string) {
    if (label === "Customer rating")
      return history
        .filter((h) => h.rating)
        .map((h) => (
          <Link
            key={h.chat + h.closed}
            className="detail"
            href={"/conversations?id=" + h.chat}
          >
            {stamp(h.closed)} · {h.rating}/5 · {h.agent}
          </Link>
        ));
    if (["On-time updates", "Missed commitments"].includes(label))
      return events
        .filter((e) =>
          label === "Missed commitments"
            ? (e.done || now) > e.due
            : e.done || e.due <= now,
        )
        .map((e, i) => (
          <Link key={i} className="detail" href={"/tickets/" + e.t.id}>
            {e.t.id} · Due {stamp(e.due)} ·{" "}
            {e.done ? stamp(e.done) : "Outstanding"}
          </Link>
        ));
    const matches = (
      label === "First response"
        ? responses
        : label === "Time to closure"
          ? closedCycles
          : chats
    ).filter((c) => {
      const t = cases.find((x) => x.chatId === c.id);
      switch (label) {
        case "Awaiting support":
        case "Longest wait":
          return waiting(c);
        case "First response":
          return c.firstReply;
        case "Overdue updates":
          return t?.followUp && t.followUp <= now;
        case "Customer rating":
          return c.rating;
        case "Reopened cases":
          return t?.reopens?.length;
        case "Repeat contacts":
          return chats.filter((x) => x.account === c.account).length > 1;
        case "Active chats":
          return !c.closed;
        case "Resolved in chat":
          return resolved.includes(c);
        case "Conversion":
        case "Reference receipts":
          return t;
        case "Unshared references":
          return t && !t.sharedAt;
        case "Failed sends here":
          return t && !t.sharedAt && failures[t.id];
        case "Time to closure":
          return c.closed;
        default:
          return true;
      }
    });
    if (label === "Repeat contacts")
      return Array.from(new Set(matches.map((c) => c.account))).map(
        (account) => (
          <div key={account} className="detail">
            {account}
            {matches
              .filter((c) => c.account === account)
              .map((c) => (
                <Link key={c.id} href={"/conversations?id=" + c.id}>
                  {stamp(c.opened)} ↗
                </Link>
              ))}
          </div>
        ),
      );
    return matches.map((c) => {
      const t = cases.find((x) => x.chatId === c.id);
      return (
        <Link className="detail" key={c.id} href={"/conversations?id=" + c.id}>
          {c.account} · {stamp(c.opened)} · {c.messages[0].text.slice(0, 50)}
          <small>
            {c.firstReply && "Response " + age(c.firstReply - c.opened)}{" "}
            {c.rating && c.rating + "/5"}{" "}
            {c.closed && "Closed " + stamp(c.closed)} {t?.id}{" "}
            {t?.seenAt && "Received " + stamp(t.seenAt)}{" "}
            {t?.reopens?.map(stamp).join(", ")}
          </small>
        </Link>
      );
    });
  }
  return (
    <section className={"stack " + (options ? "panel" : "chat-overview")}>
      <div className="row between">
        <h2 className="section-title">
          {team?"Team performance":"Conversation overview"}{!options && " · All time"}
        </h2>
        {d.version === -1 ? (
          <Link className="text-link" href="/admin">
            Set up support access →
          </Link>
        ) : options ? (
          <button
            disabled={!rows.length}
            className="secondary"
            onClick={() =>
              download(
                "Conversation outcomes",
                csv([
                  [
                    "Chat",
                    "Area",
                    "Owner",
                    "Started",
                    "First response",
                    "Ticket",
                    "Raised by",
                    "Delay",
                    "Posted",
                    "Received",
                    "Next update",
                    "Closed",
                    "Chat-only closures",
                    "Ticket closures",
                    "Latest closed cycle hours from contact or reopening (includes rejections, excludes active chats)",
                    "Rating",
                    "First responder",
                    "Closed by",
                    "Outcome",
                    "Earlier closures and ratings",
                  ],
                  ...rows,
                  [],
                  [
                    "Latest closed cycle hours · includes rejections, excludes active chats",
                    "Event count",
                    chats.filter((c) => c.closed).length,
                    "Mean hours",
                    chats.some((c) => c.closed)
                      ? (
                          chats
                            .filter((c) => c.closed)
                            .reduce(
                              (sum, c) =>
                                sum + c.closed! - (c.reopened || c.opened),
                              0,
                            ) /
                          3600000 /
                          chats.filter((c) => c.closed).length
                        ).toFixed(2)
                      : "—",
                  ],
                ]),
              )
            }
          >
            Export chat outcomes
          </button>
        ) : (
          <Link className="text-link" href="/conversations">
            Open inbox →
          </Link>
        )}
      </div>
      {d.version === -1 && (
        <small>
          Sample conversations · Replies and tickets stay in this browser. Sign
          in to contact customers.
        </small>
      )}
      {options && (
        <label>
          Performed by
          <select
            className="control"
            value={performer}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">All performers</option>
            {actors.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <small>
            First responses, ratings and closure times follow the performing
            agent across assignments. Queue counts and the CSV use current
            ownership.
          </small>
        </label>
      )}
      {options ? (
        team ? null : (
          <div className="stack gap-3">
            <div className="chat-stats">
              {metrics.slice(0, 5).map(([label, value]) => (
                <details className="panel" key={label}>
                  <summary className="cursor-pointer">
                    {label}
                    <strong className="block">{value}</strong>
                    {(label === "Customer rating" ||
                      label === "First response") && (
                      <small>
                        {options.days === "Custom"
                          ? "Selected dates"
                          : "Last " + options.days + " days"}
                      </small>
                    )}
                  </summary>
                  <div className="stack max-h-64 overflow-auto">
                    {detail(String(label)).length
                      ? detail(String(label))
                      : "No matching records"}
                  </div>
                </details>
              ))}
            </div>
            <details className="panel">
              <summary className="cursor-pointer font-medium">
                Secondary analytics ({metrics.length - 5})
              </summary>
              <div className="chat-stats mt-3">
                {metrics.slice(5).map(([label, value]) => (
                  <details className="panel" key={label}>
                    <summary className="cursor-pointer">
                      {label}
                      <strong className="block">{value}</strong>
                      {label === "Time to closure" && (
                        <small>
                          {closedCycles.length} latest closed cycles from
                          contact or reopening · includes rejections, excludes
                          active chats
                        </small>
                      )}
                    </summary>
                    <div className="stack max-h-64 overflow-auto">
                      {detail(String(label)).length
                        ? detail(String(label))
                        : "No matching records"}
                    </div>
                  </details>
                ))}
              </div>
            </details>
          </div>
        )
      ) : (
        <>
          {["Current work", "Historical outcomes"].map((heading, i) => (
            <div key={heading} className="stack">
              <h3>{heading}</h3>
              {!i && clear ? (
                <p className="detail">
                  {d.error
                    ? "Unable to confirm the queue. Reconnecting…"
                    : !d.version
                      ? "Loading current work…"
                      : "No references, approvals or handoffs pending."}
                </p>
              ) : (
                <div className={"chat-stats " + (i ? "outcomes" : "")}>
                  {[
                    ...metrics,
                    [
                      "Approvals",
                      cases.filter((t) => t.correction && t.stage !== "closed")
                        .length,
                      "/tickets?view=Approvals",
                    ],
                    [
                      "Handoffs",
                      cases.filter((t) => t.destination && !t.accepted).length,
                      "/tickets?view=Handoffs",
                    ],
                  ]
                    .filter(
                      ([label, value]) =>
                        (i === 1 || (!!value && value !== "—")) &&
                        Number(
                          ["Resolved in chat", "Converted"].includes(
                            String(label),
                          ),
                        ) === i,
                    )
                    .map(([label, value, url]) => {
                      const content = (
                        <>
                          <span>{label}</span>
                          <strong>{value}</strong>
                        </>
                      );
                      return value && value !== "—" ? (
                        <Link
                          className="panel stack"
                          key={label}
                          href={String(url)}
                        >
                          {content}
                        </Link>
                      ) : (
                        <article className="panel stack" key={label}>
                          {content}
                        </article>
                      );
                    })}
                </div>
              )}
            </div>
          ))}
        </>
      )}
      {options && (
        <>
          <small>
            Conversations opened in the selected period ·{" "}
            {d.agent ? "shared chats only" : "sample chats"}. Expand a metric
            for matching events. Rates use unique enquiries. Time to closure
            includes rejections and measures the latest closed cycle from
            contact or reopening.
          </small>
          {team&&<><h2>Agent workload</h2>
          <small>
            Ownership is current. First replies and closures are credited to the
            agent who performed each action.
          </small>
          {Array.from(
            new Set(
              cohort.flatMap((c) => [
                c.owner || "Unassigned",
                c.respondedBy,
                c.resolvedBy,
                ...(c.history || []).map((h) => h.agent),
              ]),
            ),
          )
            .filter((x) => x && (!performer || performer === x) && (!options.owner||options.owner===x))
            .map((owner) => {
              const owned = chats.filter(
                  (c) => (c.owner || "Unassigned") === owner,
                ),
                first = responses.filter((c) => c.respondedBy === owner);
              return (
                <div key={owner} className="detail">
                  <strong>{owner}</strong>
                  {owned.length} assigned · {owned.filter(waiting).length}{" "}
                  awaiting reply ·{" "}
                  {history.filter((h) => h.agent === owner).length} closed ·
                  Mean first response{" "}
                  {average(first.map((c) => c.firstReply! - c.opened))} (
                  {first.length} replies)
                </div>
              );
            })}
          </>}<h2>Support areas</h2>
          {topicKeys.map((k) => {
            const group = chats.filter((c) => c.topic === k);
            if (!group.length) return null;
            return (
              <Link
                key={k}
                href={
                  "/conversations?queue=All&area=" +
                  k +
                  "&owner=" +
                  encodeURIComponent(options.owner) +
                  "&from=" +
                  (options.start??now - Number(options.days) * 86400000) +
                  "&to=" +
                  (options.end??now)
                }
                className="row between detail"
              >
                <strong>{topics[k].label}</strong>
                {group.length} chats ·{" "}
                {resolved.filter((c) => c.topic === k).length} resolved in chat
                · {cases.filter((t) => t.topic === k).length} tickets
              </Link>
            );
          })}
          {cases.map((t) => (
            <Link key={t.id} href={"/tickets/" + t.id} className="detail">
              <strong>
                {t.id} · {t.owner}
              </strong>
              {t.delay}
              <small>
                {t.sharedAt
                  ? "Shared " + stamp(t.sharedAt)
                  : "Reference pending"}{" "}
                · {t.followUp ? "Update due " + stamp(t.followUp) : t.status}
              </small>
            </Link>
          ))}
        </>
      )}
    </section>
  );
}
