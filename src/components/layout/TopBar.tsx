"use client";
import Link from "next/link";

import { useEffect, useRef, useState } from "react";
import { Bell, Search } from "lucide-react";
import { useDesk } from "@/lib/deskClient";
import {
  previewMessage,
  waiting,
  waitingSince,
  age,
  timeLabel,
} from "@/lib/desk";
import { accounts, evidence } from "@/lib/accounts";
import { useTickets } from "@/lib/ticketsStore";
import { useTransactions } from "@/lib/transactionsStore";
import { profile, useRecord, due, atRisk, useClock } from "@/lib/workspace";
export function TopBar({
  title = "Dashboard",
  compactTitle,
}: {
  title?: string;
  compactTitle?: string;
}) {
  const desk = useDesk();
  const tickets = useTickets(),
    txns = useTransactions(),
    now = useClock();
  const [user] = useRecord("profile", profile);
  const [read, mark] = useRecord<string[]>("read:" + desk.agent, []);
  const [q, set] = useState(""),
    [open, show] = useState("");
  const input = useRef<HTMLInputElement>(null),
    bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        input.current?.blur();
        show("");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        show("search");
      }
    }
    function outside(e: Event) {
      if (!bar.current?.contains(e.target as Node)) show("");
    }
    document.addEventListener("keydown", keys);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", keys);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  const query = q.trim().toLowerCase();
  const results = query
    ? [
        ...tickets.map((t) => [
          "/tickets/" + t.id,
          [t.id, t.submitter, t.issue, t.reference].join(" · "),
        ]),
        ...accounts.map((a) => [
          "/investors?id=" + a.id,
          a.name + " · " + a.id + " · " + a.role,
        ]),
        ...txns.map((t) => [
          "/transactions/" + t.txnId,
          t.txnId + " · " + t.utr + " · " + t.userName,
        ]),
        ...evidence.map((r) => [
          "/investors?id=" + r.account,
          [r.id, r.title, ...(r.refs || [])].join(" · "),
        ]),
        ...desk.chats.flatMap((c) => {
          const url = "/conversations?id=" + c.id;
          const title = [
            "Chat",
            accounts.find((a) => a.id === c.account)?.name,
            c.id,
          ].join(" · ");
          return [
            [url, title],
            ...c.messages.flatMap((m) => {
              const s = [
                m.text,
                m.attachment?.originalName,
                m.attachment?.name,
              ].join(" ");
              const i = s.toLowerCase().indexOf(query);
              return i < 0
                ? []
                : [
                    [
                      url + "&message=" + encodeURIComponent(m.id),
                      title +
                        " · " +
                        s.slice(Math.max(0, i - 32), i + query.length + 48),
                    ],
                  ];
            }),
          ];
        }),
      ].filter(([, s]) => s.toLowerCase().includes(query))
    : [];
  const [failed] = useRecord<Record<string, boolean>>("reference-errors", {});
  const cases = tickets
    .filter(
      (t) =>
        t.stage !== "closed" &&
        ((t.correction && t.correction.by !== desk.agent) ||
          atRisk(t, now) ||
          (t.status === "Escalated" && !t.accepted) ||
          (t.creator && !t.sharedAt) ||
          (t.followUp && t.followUp - now <= 3600000)),
    )
    .map((t) => ({ ...t, key: t.id + ":" + t.updated + ":" + atRisk(t, now) }));
  const alerts = [
    ...desk.chats.flatMap((c) =>
      (c.transfers || [])
        .filter((x) => x.from === desk.agent)
        .map((x) => ({
          key: c.id + x.at,
          url: "/conversations?id=" + c.id,
          id: "Transfer",
          submitter: c.account,
          status: x.to || "Unassigned",
          issue: timeLabel(x.at),
        })),
    ),
    ...desk.chats.filter(waiting).map((c) => ({
      key: c.id + c.messages.at(-1)?.id,
      url: "/conversations?id=" + c.id,
      id: "Chat",
      submitter: accounts.find((a) => a.id === c.account)?.name,
      status:
        "Needs reply · " + (c.sample ? "Sample" : age(now - waitingSince(c))),
      issue: previewMessage(c.messages.at(-1)),
    })),
    ...cases.flatMap((t) => {
      const actions: string[] = [];
      if (t.correction && t.correction.by !== desk.agent)
        actions.push("Review category correction");
      if (t.creator && !t.sharedAt)
        actions.push(failed[t.id] ? "Retry reference" : "Share reference");
      if (t.followUp && t.followUp - now <= 3600000)
        actions.push(t.followUp <= now ? "Update overdue" : "Update due soon");
      if (atRisk(t, now))
        actions.push(due(t) <= now ? "SLA breached" : "Review SLA");
      if (t.status === "Escalated" && t.destination && !t.accepted)
        actions.push(
          t.destination === desk.team && desk.agent !== t.escalatedBy
            ? "Accept handoff"
            : "Track handoff",
        );
      return actions.map((status) => ({
        ...t,
        status,
        key: t.key + status,
        issue: [
          t.issue,
          t.destination,
          age(now - (t.updated || t.opened || now)) + " since activity",
          t.followUp ? "Update " + timeLabel(t.followUp) : "",
          "SLA " + timeLabel(due(t)),
        ]
          .filter(Boolean)
          .join(" · "),
        url: status.includes("reference")
          ? "/conversations?id=" + t.chatId
          : "/tickets/" + t.id,
      }));
    }),
  ];
  const unread = alerts.filter((t) => !read.includes(t.key));
  return (
    <header className="dashboard-topbar">
      {desk.error && <small role="alert">{desk.error}</small>}
      <h1 className={title === "Dashboard" ? "sr-only" : ""}>
        {compactTitle ? (
          <>
            <span className="hidden md:inline">{title}</span>
            <span className="md:hidden">{compactTitle}</span>
          </>
        ) : (
          title
        )}
      </h1>
      <div className="toolbar" ref={bar}>
        <div
          className="topbar-search relative min-w-0 flex-1"
          onKeyDown={(e) => {
            if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
            const links = Array.from(
              e.currentTarget.querySelectorAll<HTMLAnchorElement>(
                "#workspace-results a",
              ),
            );
            if (!links.length) return;
            e.preventDefault();
            const i = links.indexOf(
              document.activeElement as HTMLAnchorElement,
            );
            if (i === 0 && e.key === "ArrowUp") input.current?.focus();
            else
              links[
                e.key === "ArrowDown"
                  ? (i + 1) % links.length
                  : i < 0
                    ? links.length - 1
                    : i - 1
              ].focus();
          }}
        >
          <Search size={15} className="absolute left-3 top-3 text-slate-500" />
          <input
            ref={input}
            aria-label="Search workspace"
            type="search"
            aria-controls={
              open === "search" && query ? "workspace-results" : undefined
            }
            value={q}
            onFocus={() => show("search")}
            onChange={(e) => {
              set(e.target.value);
              show("search");
            }}
            className="control !rounded-full !pl-9 !pr-10"
            placeholder="Search…"
            title="Search tickets, users and payments"
          />
          <kbd className="absolute right-3 top-2 rounded p-1 text-xs text-slate-600">
            ⌘K
          </kbd>
          <span className="sr-only" role="status">
            {open === "search" && query
              ? results.length + " results. Use arrow keys to navigate."
              : ""}
          </span>
          {open === "search" && query && (
            <div className="pop" id="workspace-results">
              {results.length
                ? results.map(([url, label]) => (
                    <Link
                      key={url + label}
                      href={url}
                      onClick={() => {
                        set("");
                        show("");
                      }}
                    >
                      {label}
                    </Link>
                  ))
                : "No matching records"}
            </div>
          )}
        </div>
        {user.alerts && (
          <div className="relative">
            <button
              aria-label="Notifications"
              className="grid size-9 place-items-center rounded-full border border-slate-200"
              aria-expanded={open === "bell"}
              onClick={() => show(open === "bell" ? "" : "bell")}
            >
              <Bell size={16} />
              {!!unread.length && (
                <span className="absolute right-2 top-2 size-2 rounded-full bg-blue-500" />
              )}
            </button>
            {open === "bell" && (
              <div className="pop" role="region" aria-label="Notifications">
                <div className="row between">
                  <b>{unread.length} unread</b>
                  <button
                    className="text-link"
                    onClick={() => mark(alerts.map((a) => a.key))}
                  >
                    Mark all read
                  </button>
                </div>
                {Array.from(
                  new Set(
                    alerts.map((a) =>
                      a.id === "Chat"
                        ? "Reply"
                        : a.id === "Transfer"
                          ? "Transfers"
                          : a.status,
                    ),
                  ),
                ).map((group) => (
                  <div key={group}>
                    <strong>{group}</strong>
                    {alerts
                      .filter(
                        (a) =>
                          (a.id === "Chat"
                            ? "Reply"
                            : a.id === "Transfer"
                              ? "Transfers"
                              : a.status) === group,
                      )
                      .map((a) => (
                        <Link
                          key={a.key}
                          href={a.url}
                          onClick={() => {
                            mark([...read, a.key]);
                            show("");
                          }}
                        >
                          {!read.includes(a.key) && "● "}
                          {a.id} · {a.submitter} · {a.status}
                          <br />
                          {a.issue}
                        </Link>
                      ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <Link
          href="/admin"
          aria-label="Account settings"
          className="topbar-profile row !flex-nowrap rounded-full border border-slate-200 px-2"
        >
          <b className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-700 text-xs text-white">
            {(desk.agent || user.name)
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)}
          </b>
          <span className="truncate">
            {desk.agent || user.name}
            {desk.team && " · " + desk.team}
          </span>
        </Link>
      </div>
    </header>
  );
}
