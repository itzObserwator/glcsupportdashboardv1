"use client";
import { age as elapsed } from "@/lib/desk";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, ChevronDown } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { previewAgent } from "@/lib/previewChat";
import { teams, waiting } from "@/lib/desk";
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
  opened,
  openSince,
  overSevenDays,
} from "@/lib/workspace";

const tabs = ["Open", "In Progress", "Waiting", "Escalated", "Closed", "All"];
const filterGroups = [
  { label: "Deadlines", views: ["Due soon", "Overdue", "Over 7 days"] },
  {
    label: "Customer actions",
    views: ["Needs reply", "Follow-up due", "Unshared references"],
  },
  { label: "Admin review", views: ["Approvals", "Handoffs"] },
];
const actionViews = filterGroups.flatMap((group) => group.views);
function actionView(value: string | null) {
  if (value === "Breached") return "Overdue";
  if (value === "Unshared") return "Unshared references";
  return value && (actionViews.includes(value) || value === "SLA Risk")
    ? value
    : "";
}

export default function Tickets() {
  const params = useSearchParams(),
    desk = useDesk();
  const [search, set] = useState(params.get("q") || ""),
    [area, choose] = useState(params.get("area") || ""),
    [owner, assign] = useState(params.get("owner") || "All owners"),
    [level, rate] = useState(params.get("level") || "All priorities"),
    [order, sort] = useState(params.get("order") || "Nearest deadline");
  const router = useRouter();
  const requested = params.get("view") || "Open";
  const tab = tabs.includes(requested) ? requested : "Open";
  const focus =
    tab === "Closed"
      ? ""
      : actionView(params.get("focus")) || actionView(requested);
  const now = useClock();
  const tickets = useTickets();
  const [more, toggle] = useState(false);
  const filterKey = [tab, focus, search, area, owner, level, order].join("|");
  const [limitState, setLimitState] = useState({ key: filterKey, count: 25 });
  const limit = limitState.key === filterKey ? limitState.count : 25;
  const showMore = () =>
    setLimitState({ key: filterKey, count: limit + 25 });
  function clearExtra(key: string) {
    const params = new URLSearchParams(queue(tab).split("?")[1]);
    params.delete(key);
    return "/tickets?" + params;
  }
  const extra = ["tier", "from", "to", "origin"].filter((k) => params.get(k));
  const selectedArea = topicKeys.find((k) => k === area);
  const filters = [
    focus,
    area,
    owner === "All owners" ? "" : owner,
    level === "All priorities" ? "" : level,
    ...extra,
  ].filter(Boolean).length;
  function queue(view: string, anchor = "", action = focus) {
    const query = new URLSearchParams(params);
    for (const [k, v] of Object.entries({
      view,
      focus: view === "Closed" ? "" : action,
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
  if (!loaded)
    return (
      <AppShell>
        <TopBar title="Tickets" />
        <div className="workspace" role="status">
          {desk.error || "Loading tickets…"}
        </div>
      </AppShell>
    );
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
            ? t.owner === (desk.agent || previewAgent)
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
      case "Unshared references":
        return !!t.creator && !t.sharedAt;
      case "Due soon":
        return atRisk(t, now) && due(t) > now;
      case "Overdue":
        return due(t) <= now;
      case "SLA Risk":
        return atRisk(t, now);
      case "Approvals":
        return !!t.correction;
      case "Handoffs":
        return !!t.destination && !t.accepted;
      case "Needs reply":
        return needsReply(t);
      case "In Progress":
        return t.status === "In review";
      case "Waiting":
        return !needsReply(t) && t.status.startsWith("Awaiting");
      case "Escalated":
        return t.status === "Escalated";
      default:
        return true;
    }
  }
  const filtered = focus ? base.filter((t) => matches(t, focus)) : base;
  const statusLabel = (v: string) =>
    (v==="Open"?"All open":v) +
    " (" +
    (v === "Closed" ? base : filtered).filter((t) => matches(t, v)).length +
    ")";
  const list = filtered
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
        <div className="ticket-navigation">
          <nav className="ticket-tabs row" aria-label="Ticket status">
            {tabs.map((v) => (
              <Link
                href={queue(v)}
                aria-current={tab === v ? "page" : undefined}
                key={v}
                className={tab === v ? "primary" : "secondary"}
              >
                {statusLabel(v)}
              </Link>
            ))}
          </nav>
          <select
            className="control ticket-status-select"
            aria-label="Ticket status"
            value={tab}
            onChange={(e) =>
              router.push(queue(e.target.value), { scroll: false })
            }
          >
            {tabs.map((v) => (
              <option key={v} value={v}>
                {statusLabel(v)}
              </option>
            ))}
          </select>
          <button
            className="secondary ticket-filter-toggle"
            aria-expanded={more}
            aria-controls="ticket-filters"
            onClick={() => toggle(!more)}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            Filters{filters > 0 ? " (" + filters + ")" : ""}
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        </div>
        <div className="panel stack">
          <div className="row between">
            <strong aria-live="polite">
              {desk.agent ? "Shared" : "Sample · local only"} ·{" "}
              {tab === "Open" ? "All open" : tab}
              {focus && " · " + focus} ({list.length})
            </strong>
            <div className="row">
              <Link className="text-link" href="/conversations">
                Open conversations →
              </Link>
              <button
                className="text-link"
                onClick={() => {
                  set("");
                  choose("");
                  assign("All owners");
                  rate("All priorities");
                  sort("Nearest deadline");
                  router.replace("/tickets", { scroll: false });
                }}
              >
                Reset
              </button>
            </div>
          </div>
          {extra.length > 0 && (
            <div className="row">
              {extra.map((key) => (
                <Link
                  key={key}
                  className="text-link"
                  scroll={false}
                  href={clearExtra(key)}
                >
                  Clear {key} ·{" "}
                  {key === "from" || key === "to"
                    ? stamp(Number(params.get(key)))
                    : params.get(key)}{" "}
                  ×
                </Link>
              ))}
            </div>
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
          {!more && filters > 0 && (
            <div className="row">
              {area && (
                <button className="text-link" onClick={() => choose("")}>
                  Clear {selectedArea ? topics[selectedArea].label : area} ×
                </button>
              )}
              {owner !== "All owners" && (
                <button
                  className="text-link"
                  onClick={() => assign("All owners")}
                >
                  Clear {owner} ×
                </button>
              )}
              {level !== "All priorities" && (
                <button
                  className="text-link"
                  onClick={() => rate("All priorities")}
                >
                  Clear {level} ×
                </button>
              )}
              {focus && (
                <Link
                  className="text-link"
                  scroll={false}
                  href={queue(tab, "", "")}
                >
                  Clear {focus.toLowerCase()} filter ×
                </Link>
              )}
            </div>
          )}
          <div id="ticket-filters" hidden={!more}>
            <div className="row">
              <select
                className="control"
                aria-label="Deadline or action"
                value={focus}
                onChange={(e) =>
                  router.push(
                    queue(tab === "Closed" ? "Open" : tab, "", e.target.value),
                    { scroll: false },
                  )
                }
              >
                <option value="">All deadlines and actions</option>
                {focus === "SLA Risk" && (
                  <option value="SLA Risk">SLA risk</option>
                )}
                {filterGroups.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.views.map((view) => (
                      <option key={view} value={view}>
                        {view} (
                        {
                          base.filter(
                            (t) =>
                              matches(t, tab === "Closed" ? "Open" : tab) &&
                              matches(t, view),
                          ).length
                        }
                        )
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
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
                    ...desk.agents,
                    ...teams,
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
            <p className="muted mt-3">
              {tab === "Closed"
                ? "Deadline and action filters switch to open tickets."
                : "Open includes every unresolved ticket. In Progress shows tickets in review."}{" "}
              Due soon covers the last hour before the deadline. Overdue means
              the deadline has passed.
            </p>
          </div>
          {!list.length && (
            <p className="py-6 text-center text-sm text-[#5c7488]">
              No tickets match these filters.
            </p>
          )}
          {list.length > 0 && (
            <div className="record-head" aria-hidden="true">
              <span>Ticket &amp; submitter</span>
              <span>Issue</span>
              <span>Status</span>
              <span>SLA &amp; updates</span>
            </div>
          )}
          {list.slice(0, limit).map((t) => (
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
                {focus === "Over 7 days" && (
                  <small>
                    {t.reopens?.length ? "Reopened" : "Open since"}{" "}
                    {stamp(since(t))}
                  </small>
                )}
                {priority(t) !== "Urgent" && (
                  <small className="ticket-priority-mobile">
                    {priority(t)}
                  </small>
                )}
                {t.submitter}
                <small>{t.owner || "Unassigned"}</small>
              </div>
              <div>
                <strong>{t.issue}</strong>
                {t.creator && (
                  <small>
                    Raised by {t.creator}
                    {t.sharedAt && (t.seenAt ? " · Received" : " · Sent")}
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
                <div className="ticket-badges">
                  <span className={t.stage === "closed" ? "tag ok" : "tag"}>
                    {t.status === "In review"
                      ? "In Progress"
                      : t.status === "Awaiting customer" && needsReply(t)
                        ? "Open"
                        : t.status}{" "}
                    {t.outcome}
                  </span>
                  {t.sharedAt && <span className="tag ok">{t.seenAt?"Reference seen":"Reference shared"}</span>}
                  {t.stage !== "closed" && (
                    <>
                      {priority(t) === "Urgent" && (
                        <span className="tag ticket-alert">Urgent</span>
                      )}
                      {matches(t, "Due soon") && (
                        <span className="tag warn">Due soon</span>
                      )}
                      {needsReply(t) && t.status !== "Needs reply" && (
                        <span className="tag warn">Needs reply</span>
                      )}
                      {matches(t, "Approvals") && (
                        <span className="tag warn">Approval required</span>
                      )}
                      {matches(t, "Handoffs") && (
                        <span className="tag warn">Awaiting acceptance</span>
                      )}
                      {matches(t, "Follow-up due") && (
                        <span className="tag ticket-alert">Follow-up due</span>
                      )}
                      {matches(t, "Unshared references") && (
                        <span className="tag warn">Reference pending</span>
                      )}
                    </>
                  )}
                </div>
                {t.destination && (
                  <small>
                    {t.destination}
                    {t.accepted &&
                      " · Accepted by " +
                        (t.acceptedBy || t.owner) +
                        (t.acceptedAt ? " · " + stamp(t.acceptedAt) : "")}
                  </small>
                )}
                {priority(t) !== "Urgent" && <small>{priority(t)}</small>}
              </div>
              <div className={atRisk(t, now) ? "text-amber-800" : ""}>
                {t.stage !== "closed" && (
                  <small className={due(t) <= now ? "text-red-700" : ""}>
                    SLA{" "}
                    {due(t) <= now
                      ? "overdue by "+elapsed(now-due(t))
                      : remaining(t, now).toLowerCase()}{" "}
                    · {stamp(due(t))}
                  </small>
                )}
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
          {list.length > limit && (
            <button
              className="secondary self-start"
              onClick={showMore}
            >
              Show more tickets ({list.length - limit} remaining)
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
