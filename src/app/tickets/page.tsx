"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { waiting } from "@/lib/desk";
import { useDesk } from "@/lib/deskClient";
import { useTickets, type TicketItem } from "@/lib/ticketsStore";
import { topics, topicKeys, ticketTopic } from "@/lib/supportTopics";
import {
  useClock,
  atRisk,
  due,
  priority,
  remaining,
  stamp,
  profile,
  useRecord,
  opened,
  openSince,
  overSevenDays,
} from "@/lib/workspace";
export default function Tickets() {
  const params = useSearchParams(),
    desk = useDesk();
  const [search, set] = useState(params.get("q") || ""),
    [area, choose] = useState(params.get("area") || ""),
    [owner, assign] = useState(params.get("owner") || "All owners"),
    [level, rate] = useState(params.get("level") || "All priorities"),
    [order, sort] = useState(params.get("order") || "Nearest deadline");
  const tab = params.get("view") || "Open",
    now = useClock(),
    [user] = useRecord("profile", profile);
  const tickets = useTickets();
  const [more, toggle] = useState(false);
  const extra = ["tier", "from", "to", "origin"].filter((k) => params.get(k));
  const filters = [
    area,
    owner === "All owners" ? "" : owner,
    level === "All priorities" ? "" : level,
    ...extra,
  ].filter(Boolean).length;
  function queue(view: string, anchor = "") {
    const query = new URLSearchParams(params);
    for (const [k, v] of Object.entries({
      view,
      q: search,
      area,
      owner,
      level,
      order,
      anchor,
    }))
      if (v) query.set(k, v);
      else query.delete(k);
    return "/tickets?" + query;
  }
  const loaded = desk.version !== 0;
  useEffect(() => {
    const link = document.querySelector<HTMLElement>(
      ".ticket-tabs [aria-current=page]",
    );
    const bar = link?.parentElement;
    if (bar && link && bar.scrollWidth > bar.clientWidth)
      bar.scrollLeft =
        link.offsetLeft -
        bar.offsetLeft -
        (bar.clientWidth - link.offsetWidth) / 2;
  }, [tab, loaded]);
  const anchor = params.get("anchor");

  useEffect(() => {
    if (anchor && loaded)
      document.getElementById(anchor)?.scrollIntoView({ block: "center" });
  }, [anchor, loaded]);
  const base = tickets.filter(
    (t) =>
      (!params.get("tier") || t.tier === params.get("tier")) &&
      (!params.get("from") || opened(t) >= Number(params.get("from"))) &&
      (!params.get("to") || opened(t) <= Number(params.get("to"))) &&
      (!params.get("origin") || t.origin === params.get("origin")) &&
      (!area || ticketTopic(t) === area) &&
      (level === "All priorities" || priority(t) === level) &&
      (owner === "All owners" ||
        (owner === "Unassigned"
          ? !t.owner
          : owner === "Mine"
            ? t.owner === (desk.agent || user.name)
            : t.owner === owner)) &&
      [
        t.creator,
        t.chatId,
        t.submitter,
        t.submitterId,
        t.id,
        t.issue,
        t.reference,
        t.reason,
        t.owner,
        t.destination,
        topics[ticketTopic(t) || "general"].label,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  const since = (t: TicketItem) =>
    openSince({ opened: opened(t), reopens: t.reopens }, now);
  const needsReply = (t: TicketItem) =>
    desk.chats.some((c) => c.id === t.chatId && waiting(c));
  function matches(t: TicketItem, status: string) {
    if (status === "All") return true;
    if (status === "Closed") return t.stage === "closed";
    if (t.stage === "closed") return false;
    switch (status) {
      case "Over 7 days":
        return overSevenDays(since(t), now);
      case "Follow-up due":
        return !!t.followUp && t.followUp <= now;
      case "Unshared":
        return !!t.creator && !t.sharedAt;
      case "Due soon":
        return atRisk(t, now) && due(t) > now;
      case "Breached":
        return due(t) <= now;
      case "SLA Risk":
        return atRisk(t, now);
      case "Approvals":
        return !!t.correction;
      case "Handoffs":
        return !!t.destination && !t.accepted;
      case "Needs reply":
        return needsReply(t);
      case "Waiting":
        return !needsReply(t) && t.status.startsWith("Awaiting");
      case "Escalated":
        return t.status === "Escalated";
      default:
        return true;
    }
  }
  const list = base
    .filter((t) => matches(t, tab))
    .sort((a, b) =>
      order === "Oldest first"
        ? since(a) - since(b)
        : order === "Nearest deadline"
          ? Math.min(due(a), a.followUp ?? Infinity) -
            Math.min(due(b), b.followUp ?? Infinity)
          : (b.updated || opened(b)) - (a.updated || opened(a)),
    );
  return (
    <AppShell>
      <TopBar title="Tickets" />
      <div className="workspace">
        <div className="row between">
          <small className="md:hidden">Swipe for more queues →</small>
          <div className="ticket-tabs row">
            {[
              "Open",
              "Due soon",
              "Breached",
              "Over 7 days",
              "Needs reply",
              "Approvals",
              "Handoffs",
              "Waiting",
              "Escalated",
              "Follow-up due",
              "Unshared",
              "Closed",
              "All",
            ].map((v) => (
              <Link
                href={queue(v)}
                aria-current={tab === v ? "page" : undefined}
                key={v}
                className={tab === v ? "primary" : "secondary"}
              >
                {v} ({base.filter((t) => matches(t, v)).length})
              </Link>
            ))}
          </div>
          <Link className="text-link max-md:hidden" href="/conversations">
            Open conversations →
          </Link>
        </div>
        <div className="panel stack">
          <div className="row between">
            <strong>
              {desk.agent ? "Shared" : "Sample · local only"} · {tab} (
              {list.length})
            </strong>
            <button
              className="text-link md:hidden"
              aria-expanded={more}
              onClick={() => toggle(!more)}
            >
              Filters ({filters})
            </button>
            <button
              className="text-link"
              onClick={() => {
                set("");
                choose("");
                assign("All owners");
                rate("All priorities");
                sort("Nearest deadline");
                window.history.replaceState(null, "", "/tickets");
              }}
            >
              Reset
            </button>
          </div>
          {extra.length > 0 && (
            <small>
              {params.get("tier")} {params.get("origin")} ·{" "}
              {params.get("from") && stamp(Number(params.get("from")))} –{" "}
              {params.get("to") && stamp(Number(params.get("to")))}
            </small>
          )}
          <div className="row">
            <input
              className="control"
              placeholder="Filter tickets…"
              aria-label="Filter tickets"
              value={search}
              onChange={(e) => set(e.target.value)}
            />
          </div>
          <div className={"row " + (more ? "" : "max-md:!hidden")}>
            <select
              className="control"
              aria-label="Support area"
              value={area}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All support areas</option>
              {topicKeys.map((k) => (
                <option value={k} key={k}>
                  {topics[k].label}
                </option>
              ))}
            </select>
            <select
              className="control"
              aria-label="Owner"
              value={owner}
              onChange={(e) => assign(e.target.value)}
            >
              {Array.from(
                new Set([
                  "All owners",
                  "Mine",
                  "Unassigned",
                  ...tickets.map((t) => t.owner).filter(Boolean),
                ]),
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              className="control"
              aria-label="Priority"
              value={level}
              onChange={(e) => rate(e.target.value)}
            >
              <option>All priorities</option>
              <option>Urgent</option>
              <option>Normal</option>
            </select>
            <select
              className="control"
              aria-label="Sort tickets"
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              <option>Nearest deadline</option>
              <option>Oldest first</option>
              <option>Last updated</option>
            </select>
          </div>
          <p className={"muted " + (more ? "" : "max-md:!hidden")}>
            Open includes overlapping views. Due soon covers the final hour.
            Breached means past SLA. Follow-up due tracks missed customer
            updates. Targets · 4 hours urgent, 24 hours normal · SLA risk starts
            1 hour before the deadline.
          </p>
          {!list.length && "No tickets match these filters."}
          {list.map((t) => (
            <Link
              key={t.id}
              id={t.id}
              className="record ticket-row"
              href={
                "/tickets/" +
                t.id +
                "?back=" +
                encodeURIComponent(queue(tab, t.id))
              }
            >
              <div>
                <strong>{t.id}</strong>
                {tab === "Over 7 days" && (
                  <small>
                    {t.reopens?.length ? "Reopened" : "Open since"}{" "}
                    {stamp(since(t))}
                  </small>
                )}
                {t.stage !== "closed" && (
                  <small>
                    Next ·{" "}
                    {t.followUp && t.followUp < due(t)
                      ? "Customer update"
                      : "SLA"}{" "}
                    · {stamp(Math.min(due(t), t.followUp ?? Infinity))}
                  </small>
                )}
                <small className="md:hidden">
                  {priority(t)} · {remaining(t, now)}
                </small>
                {t.submitter}
                <small>{t.owner || "Unassigned"}</small>
              </div>
              <div>
                <strong>{t.issue}</strong>
                {t.creator && (
                  <small>
                    Raised by {t.creator} ·{" "}
                    {t.sharedAt
                      ? t.seenAt
                        ? "Received"
                        : "Sent"
                      : "Reference pending"}
                  </small>
                )}
                <small>
                  {topics[ticketTopic(t) || "general"].label} ·{" "}
                  {t.reference || t.origin}
                </small>
                <small>
                  Last response ·{" "}
                  {desk.chats.find((c) => c.id === t.chatId)?.messages.at(-1)
                    ?.time ||
                    t.lastReply ||
                    t.messages.at(-1)?.time ||
                    "—"}{" "}
                  · Opened {t.createdAt}
                </small>
              </div>
              <div>
                <span className="tag">
                  {needsReply(t) && t.status === "Awaiting customer"
                    ? "Needs reply"
                    : t.status}{" "}
                  {t.outcome}
                  {needsReply(t) &&
                    !["Awaiting customer", "Needs reply"].includes(t.status) &&
                    " · Needs reply"}
                  {t.stage !== "closed" &&
                    t.correction &&
                    " · Approval required"}
                  {t.destination &&
                    (t.accepted
                      ? " · Accepted by " +
                        (t.acceptedBy || t.owner) +
                        (t.acceptedAt ? " · " + stamp(t.acceptedAt) : "")
                      : " · Awaiting acceptance")}
                </span>
                <small>
                  {priority(t)} {t.destination && " · " + t.destination}
                </small>
              </div>
              <div className={atRisk(t, now) ? "text-amber-800" : ""}>
                <span className="max-md:hidden">{remaining(t, now)}</span>
                {t.followUp && (
                  <small className={t.followUp <= now ? "text-red-700" : ""}>
                    Update {t.followUp <= now ? "overdue" : "due"} ·{" "}
                    {stamp(t.followUp)}
                  </small>
                )}
                <small>Updated {stamp(t.updated || opened(t))}</small>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
