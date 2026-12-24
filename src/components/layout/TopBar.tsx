"use client";
import Link from "next/link";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { EASE_OUT, prefersReducedMotion } from "@/lib/motion";
import { Bell, Search } from "lucide-react";
import { useDesk } from "@/lib/deskClient";
import { signOut } from "./Session";
import {
  previewMessage,
  waiting,
  waitingSince,
  age,
  timeLabel,
} from "@/lib/desk";
import { accounts, evidence } from "@/lib/accounts";
import { previewRecords } from "@/lib/previewHistory";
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
  const identity = desk.agent || (desk.version === -1 ? (process.env.NEXT_PUBLIC_GLC_ADMIN==="1"?"Demo admin":"Demo agent") : "Account");
  const [read, mark] = useRecord<string[]>("read:" + desk.agent, []);
  const [q, set] = useState(""),
    [open, show] = useState("");
  const input = useRef<HTMLInputElement>(null),
    bar = useRef<HTMLDivElement>(null),
    accountBtn = useRef<HTMLButtonElement>(null),
    accountMenu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open !== "account") return;
    const frame = requestAnimationFrame(() =>
      accountMenu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [open]);
  useEffect(() => {
    if (!open || !bar.current || prefersReducedMotion()) return;
    const pop = bar.current.querySelector<HTMLElement>(".pop");
    if (!pop) return;
    const tween = gsap.fromTo(
      pop,
      { autoAlpha: 0, y: -6, scale: 0.98 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.18,
        ease: EASE_OUT,
        clearProps: "transform,opacity,visibility",
      },
    );
    return () => {
      tween.kill();
    };
  }, [open]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        const wasAccount = accountMenu.current?.contains(document.activeElement);
        input.current?.blur();
        show("");
        if (wasAccount) accountBtn.current?.focus();
      }
      if (input.current && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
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
  const isAdmin = process.env.NEXT_PUBLIC_GLC_ADMIN === "1";
  const pages = [
    ["/", isAdmin ? "Page · Overview" : "Page · Dashboard"],
    ["/conversations", "Page · Conversations"],
    ["/tickets", "Page · Tickets"],
    ["/investors", "Page · Users"],
    ["/transactions", "Page · Transactions"],
    ...(isAdmin ? [["/reports", "Page · Reports"]] : []),
    ["/admin", isAdmin ? "Page · Team & access" : "Page · Account"],
  ];
  const allResults = query
    ? [
        ...pages,
        ...tickets.map((t) => [
          "/tickets/" + t.id,
          ["Ticket", t.id, t.submitter, t.issue, t.reference]
            .filter(Boolean)
            .join(" · "),
        ]),
        ...accounts.map((a) => [
          "/investors?id=" + a.id,
          ["User", a.name, a.id, a.role].join(" · "),
        ]),
        ...txns.map((t) => [
          "/transactions/" + t.txnId,
          ["Payment", t.txnId, t.utr, t.userName].join(" · "),
        ]),
        ...(desk.version === -1
          ? [...evidence, ...previewRecords]
          : evidence
        ).map((r) => [
          "/investors?id=" + r.account,
          ["Evidence", r.id, r.title, ...(r.refs || [])].join(" · "),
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
  const results = allResults.slice(0, 25);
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
        .filter(
          (x) =>
            !!desk.agent &&
            (x.from === desk.agent || (desk.lead && x.to === desk.agent)),
        )
        .map((x) => ({
          key: c.id + x.at,
          url: "/conversations?id=" + c.id,
          id: "Transfer",
          submitter: c.account,
          status:
            x.to === desk.agent
              ? "Assigned to you · From " + (x.from || "Unassigned")
              : x.to || "Unassigned",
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
    <>
      <header className="dashboard-topbar">
        <h1 className={title === "Dashboard" ? "hidden" : ""}>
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
          {isAdmin && (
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
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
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
                className="control control-pill-search"
                placeholder="Search…"
                title="Search tickets, users, payments and pages"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-[11px] text-slate-600">
                ⌘K
              </kbd>
              <span className="sr-only" role="status">
                {open === "search" && query
                  ? allResults.length + " results. Use arrow keys to navigate."
                  : ""}
              </span>
              {open === "search" && query && (
                <div className="pop" id="workspace-results">
                  {results.length ? (
                    <>
                      {results.map(([url, label]) => (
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
                      ))}
                      {allResults.length > results.length && (
                        <p className="px-3 pt-2 text-[11px] text-[#5c7488]">
                          Showing {results.length} of {allResults.length} matches.
                          Refine your search.
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="px-3 py-2 text-xs text-[#5c7488]">
                      No matching records
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          {user.alerts && (
            <div className="relative">
              <button
                aria-label={
                  unread.length
                    ? `Notifications (${unread.length} unread)`
                    : "Notifications"
                }
                className="relative grid size-9 place-items-center rounded-full border border-[#DCE6F0] bg-white text-[#415e76] shadow-[0_1px_2px_rgba(15,42,63,0.04)] transition-colors hover:border-[#BFD4E6] hover:bg-[#F3F8FC] hover:text-[#0F2A3F]"
                aria-expanded={open === "bell"}
                onClick={() => show(open === "bell" ? "" : "bell")}
              >
                <Bell size={16} strokeWidth={1.7} />
                {!!unread.length && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#2780C4] ring-2 ring-white"
                  />
                )}
              </button>
              {open === "bell" && (
                <div className="pop" role="region" aria-label="Notifications">
                  <div className="row between pb-2">
                    <b>{unread.length} unread</b>
                    <button
                      className="text-link disabled:opacity-40"
                      disabled={!unread.length}
                      onClick={() => mark(alerts.map((a) => a.key))}
                    >
                      Mark all read
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="border-t border-[#EAEEF3] py-4 text-center text-xs text-[#5c7488]">
                      No notifications — you&apos;re all caught up.
                    </p>
                  ) : (
                    Array.from(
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
                      <div
                        key={group}
                        className="border-t border-[#EAEEF3] pt-2"
                      >
                        <strong className="px-2 text-[11px] uppercase tracking-wider text-[#5c7488]">
                          {group}
                        </strong>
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
                    ))
                  )}
                </div>
              )}
            </div>
          )}
          <div className="relative">
            <button
              ref={accountBtn}
              type="button"
              aria-haspopup="menu"
              aria-expanded={open === "account"}
              onClick={() => show(open === "account" ? "" : "account")}
              className="topbar-profile row row-nowrap rounded-full border border-[#DCE6F0] bg-white px-2 shadow-[0_1px_2px_rgba(15,42,63,0.04)] transition-colors hover:border-[#BFD4E6] hover:bg-[#F3F8FC]"
            >
              <b
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2780C4] to-[#00629E] text-xs font-semibold text-white shadow-[0_2px_6px_rgba(0,98,158,0.28)] ring-2 ring-[#EAF3FB]"
              >
                {identity
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)}
              </b>
              <span className="truncate text-left max-md:sr-only">
                {identity}
                <small className="block">
                  {isAdmin
                    ? "Support admin"
                    : desk.lead
                      ? "Support lead"
                      : "Support executive"}
                  {desk.team && " · " + desk.team}
                </small>
              </span>
            </button>
            {open === "account" && (
              <div
                ref={accountMenu}
                className="pop right-0 min-w-[210px]"
                role="menu"
                aria-label="Account menu"
                onKeyDown={(e) => {
                  const items = Array.from(
                    e.currentTarget.querySelectorAll<HTMLElement>(
                      '[role="menuitem"]',
                    ),
                  );
                  if (!items.length) return;
                  const i = items.indexOf(
                    document.activeElement as HTMLElement,
                  );
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    items[(i + 1) % items.length].focus();
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    items[i <= 0 ? items.length - 1 : i - 1].focus();
                  } else if (e.key === "Home") {
                    e.preventDefault();
                    items[0].focus();
                  } else if (e.key === "End") {
                    e.preventDefault();
                    items.at(-1)?.focus();
                  }
                }}
              >
                <div className="border-b border-[#EAEEF3] px-3 pb-2 pt-1">
                  <strong className="block text-sm text-[#0f2a3f]">
                    {identity}
                  </strong>
                  <small className="text-[#5c7488]">
                    {isAdmin
                      ? "Support admin"
                      : desk.lead
                        ? "Support lead"
                        : "Support executive"}
                    {desk.team && " · " + desk.team}
                  </small>
                </div>
                <Link
                  role="menuitem"
                  href="/admin"
                  onClick={() => show("")}
                >
                  {isAdmin ? "Team & access" : "Account settings"}
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full rounded-[10px] px-[10px] py-[10px] text-left text-sm text-[#b42318] hover:bg-[#fceded]"
                  onClick={() => {
                    show("");
                    void signOut();
                  }}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      {desk.error && (
        <div
          role="alert"
          className="border-b border-[#f3c6c6] bg-[#fef2f2] px-6 py-2 text-xs font-medium text-[#9b2c2c]"
        >
          {desk.error}
        </div>
      )}
    </>
  );
}
