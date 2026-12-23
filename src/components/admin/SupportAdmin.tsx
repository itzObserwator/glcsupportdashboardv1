"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MetricValues } from "@/components/MetricValues";
import { ExpandableText } from "@/components/ui/ExpandableText";
import {
  AssignmentDonut,
  CaseColumns,
  OverdueBars,
  ReplyBars,
} from "@/components/KpiVisuals";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  EASE_OUT,
  animateBarsX,
  animateBarsY,
  animateNumber,
  animateStagger,
  prefersReducedMotion,
} from "@/lib/motion";
import {
  ArrowUpRight,
  ChevronRight,
  Clock3,
  Inbox,
  MessageSquare,
  Search,
  UserRoundCog,
  UserRoundPlus,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { AssignCase, assignmentLabel } from "./AssignCase";
import { accounts } from "@/lib/accounts";
import {
  age,
  previewMessage,
  teams,
  waiting,
  waitingSince,
  type Chat,
} from "@/lib/desk";
import {confirmAction} from "@/components/ui/ConfirmDialog";
import {act, useDesk } from "@/lib/deskClient";
import { ticketTopic, topics, topicKeys } from "@/lib/supportTopics";
import { updateTicket,useTickets, type TicketItem } from "@/lib/ticketsStore";
import { due, priority, stamp, useClock } from "@/lib/workspace";
import {WorkloadTrend} from "./WorkloadTrend";
import "./admin.css";

const unassigned = "Unassigned";
function flagClass(label: string) {
  if (["Overdue", "Urgent", "Update due"].includes(label)) return "flag-urgent";
  if (
    ["Needs reply", "Approval", "Handoff", "Reference pending"].includes(label)
  )
    return "flag-pending";
  return "";
}
function avatarTone(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return ["", "avatar-teal", "avatar-indigo"][Math.abs(hash) % 3];
}
function caseList(tickets: TicketItem[], chats: Chat[], now: number) {
  const threads = new Map(chats.map((c) => [c.id, c]));
  const linked = new Set(tickets.map((t) => t.chatId));
  function record(ticket?: TicketItem, chat?: Chat) {
    const name =
      ticket?.submitter ||
      accounts.find((a) => a.id === chat?.account)?.name ||
      chat?.account;
    const topic = (ticket && ticketTopic(ticket)) || chat?.topic || "general";
    const owner = ticket?.owner ?? chat?.owner ?? "";
    const reply = !!chat && waiting(chat);
    const deadline = ticket ? due(ticket) : undefined;
    const late = !!deadline && deadline <= now;
    const follow = !!ticket?.followUp && ticket.followUp <= now;
    const handoff = !!ticket?.destination && !ticket.accepted;
    const approval = !!ticket?.correction;
    const unshared = !!ticket?.creator && !ticket.sharedAt;
    const urgent = !!ticket && priority(ticket) === "Urgent";
    const labels = [
      reply && "Needs reply",
      late && "Overdue",
      follow && "Update due",
      approval && "Approval",
      handoff && "Handoff",
      unshared && "Reference pending",
      urgent && "Urgent",
    ].filter(Boolean);
    const message = chat?.messages.at(-1);
    return {
      id: ticket?.id || chat!.id,
      ticket,
      chat,
      name,
      topic,
      owner,
      deadline,
      labels,
      issue: ticket?.issue || (message && previewMessage(message)) || "Enquiry",
      link: ticket
        ? "/tickets/" + encodeURIComponent(ticket.id)
        : "/conversations?id=" + encodeURIComponent(chat!.id),
      group: {
        "All open": true,
        Unassigned: !owner,
        "Needs reply": reply,
        Overdue: late,
        "Update due": follow,
        Handoffs: handoff,
        Approvals: approval,
        "Reference pending": unshared,
        Urgent: urgent,
      },
      rank: reply
        ? 0
        : follow || late
          ? 1
          : urgent || approval || handoff
            ? 2
            : !owner
              ? 3
              : 4,
      at: reply ? waitingSince(chat!) : deadline || chat?.opened || 0,
    };
  }
  // One case per open ticket, plus conversations that have not become tickets.
  return [
    ...tickets
      .filter((t) => t.stage !== "closed")
      .map((t) => record(t, t.chatId ? threads.get(t.chatId) : undefined)),
    ...chats
      .filter((c) => !c.closed && !linked.has(c.id))
      .map((c) => record(undefined, c)),
  ].sort((a, b) => a.rank - b.rank || a.at - b.at);
}
type Case = ReturnType<typeof caseList>[number];
type Group = keyof Case["group"];
const groups: Group[] = [
  "All open",
  "Unassigned",
  "Needs reply",
  "Overdue",
  "Update due",
  "Handoffs",
  "Approvals",
  "Reference pending",
  "Urgent",
];

export function SupportAdmin() {
  const params = useSearchParams();
  const desk = useDesk();
  const tickets = useTickets();
  const now = useClock();
  return (
    <AppShell>
      <TopBar title="Support admin" compactTitle="Admin" />
      <div className="lead-view">
        {!desk.version || !now ? (
          <p role="status">{desk.error || "Loading support cases…"}</p>
        ) : !desk.lead && desk.version !== -1 ? (
          <p>Sign in as Support lead to manage this workspace.</p>
        ) : (
          <Overview
            key={params.toString()}
            cases={caseList(tickets, desk.chats, now)}
            now={now}
          />
        )}
      </div>
    </AppShell>
  );
}

function Overview({ cases, now }: { cases: Case[]; now: number }) {
  const desk = useDesk();
  const sample = desk.version === -1;
  const rootRef = useRef<HTMLDivElement>(null);
  const queue = useRef<HTMLElement>(null);
  const params = useSearchParams();
  const [group, setGroup] = useState<Group>(
    groups.find((g) => g === params.get("queue")) || "All open",
  );
  const [owner, setOwner] = useState(params.get("owner") || "");
  const [area, setArea] = useState(params.get("area") || "");
  const [search, setSearch] = useState(params.get("q") || "");
  const [selected, select] = useState<Case>();
  const [picked,pick]=useState<Record<string,string>>({});
  const [recipient,choose]=useState("");
  const [saving,save]=useState(false);
  const [notice, notify] = useState("");
  const [limit, setLimit] = useState(
    Math.max(10, Number(params.get("limit")) || 10),
  );
  const teamSet = new Set(teams);
  const filterKey = `${group}:${owner}:${area}:${search.trim()}:${limit}`;
  const hasActiveFilter =
    group !== "All open" || !!area || !!owner || !!search.trim();
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      animateStagger(root, ".lead-heading", { y: 10, duration: 0.36 });
      animateStagger(root, ".lead-cards .kpi-card", {
        y: 14,
        duration: 0.42,
        stagger: 0.06,
        delay: 0.05,
      });
      animateStagger(root, ".lead-panels > section", {
        y: 14,
        duration: 0.44,
        stagger: 0.08,
        delay: 0.14,
      });
      animateStagger(root, "#case-queue", {
        y: 14,
        duration: 0.44,
        delay: 0.22,
      });
      animateBarsY(root, ".lead-bin i", 0.16);
      animateBarsX(root, ".lead-bar i, .lead-cards [data-mini-bar-x]", 0.2);
      root.querySelectorAll<HTMLElement>("[data-lead-num]").forEach((el) => {
        animateNumber(el, Number(el.dataset.leadNum), { duration: 0.6 });
      });
    }, root);
    const cards = Array.from(
      root.querySelectorAll<HTMLElement>(".lead-cards .kpi-card"),
    );
    const cleanups = cards.map((card) => {
      const enter = () =>
        gsap.to(card, { y: -2, duration: 0.2, ease: EASE_OUT });
      const leave = () =>
        gsap.to(card, {
          y: 0,
          scale: 1,
          duration: 0.22,
          ease: EASE_OUT,
          clearProps: "transform",
        });
      const down = () =>
        gsap.to(card, { scale: 0.985, duration: 0.1, ease: EASE_OUT });
      const up = () =>
        gsap.to(card, { scale: 1, duration: 0.16, ease: EASE_OUT });
      card.addEventListener("mouseenter", enter);
      card.addEventListener("mouseleave", leave);
      card.addEventListener("pointerdown", down);
      card.addEventListener("pointerup", up);
      return () => {
        card.removeEventListener("mouseenter", enter);
        card.removeEventListener("mouseleave", leave);
        card.removeEventListener("pointerdown", down);
        card.removeEventListener("pointerup", up);
      };
    });
    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);
  const firstQueueRender = useRef(true);
  useEffect(() => {
    if (firstQueueRender.current) {
      firstQueueRender.current = false;
      return;
    }
    const q = queue.current;
    if (!q || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      animateStagger(q, ".lead-case", {
        y: 8,
        duration: 0.28,
        stagger: { amount: 0.18, from: "start" },
      });
    }, q);
    return () => ctx.revert();
  }, [filterKey]);
  useEffect(() => {
    if (!hasActiveFilter || prefersReducedMotion()) return;
    const q = queue.current;
    if (!q) return;
    const chips = q.querySelectorAll(".lead-active-filters button");
    if (!chips.length) return;
    const tween = gsap.fromTo(
      chips,
      { autoAlpha: 0, scale: 0.94 },
      {
        autoAlpha: 1,
        scale: 1,
        duration: 0.2,
        stagger: 0.03,
        ease: EASE_OUT,
        clearProps: "transform,opacity,visibility",
      },
    );
    return () => {
      tween.kill();
    };
  }, [hasActiveFilter, group, area, owner]);
  const back =
    "/?" +
    new URLSearchParams({
      queue: group,
      owner,
      area,
      q: search,
      limit: String(limit),
    }) +
    "#case-queue";
  const count = (g: Group) => cases.filter((c) => c.group[g]).length;
  const tickets = cases.filter((c) => c.ticket).length;
  const cards = [
    {
      group: "All open",
      label: "Open cases",
      icon: Inbox,
      badge:
        tickets +
        (tickets === 1 ? " ticket" : " tickets") +
        " · " +
        (cases.length - tickets) +
        (cases.length - tickets === 1 ? " chat" : " chats"),
    },
    {
      group: "Unassigned",
      label: "Unassigned",
      icon: UserRoundPlus,
      badge: cases.length
        ? Math.round((count("Unassigned") * 100) / cases.length) + "% of open"
        : "No open cases",
    },
    {
      group: "Needs reply",
      label: "Needs reply",
      icon: MessageSquare,
      badge:
        count("Needs reply") > 0
          ? count("Needs reply") + " waiting"
          : "All caught up",
    },
    {
      group: "Overdue",
      label: "Overdue tickets",
      icon: Clock3,
      badge: "of " + tickets + (tickets === 1 ? " ticket" : " tickets"),
    },
  ] as const;
  const activeExecutives = desk.agents.filter((a) => a !== "Support lead");
  const validRecipient = activeExecutives.includes(recipient) ? recipient : "";
  const inactiveSet = new Set(
    (desk.roster || []).filter((m) => m.disabled).map((m) => m.name),
  );
  const owners = Array.from(
    new Set([...desk.agents, ...cases.map((c) => c.owner).filter(Boolean)]),
  );
  const workload = owners
    .map((name) => {
      const items = cases.filter((c) => c.owner === name);
      return {
        name,
        total: items.length,
        tickets: items.filter((c) => c.ticket).length,
        overdue: items.filter((c) => c.group.Overdue).length,
      };
    })
    .sort((a, b) => b.total - a.total);
  const areas = topicKeys
    .map((topic) => ({
      topic,
      total: cases.filter((c) => c.topic === topic).length,
    }))
    .sort((a, b) => b.total - a.total);
  const list = cases.filter(
    (c) =>
      c.group[group] &&
      (!area || area === c.topic) &&
      (!owner || owner === c.owner) &&
      [
        c.name,
        c.issue,
        c.id,
        c.chat?.id,
        c.ticket?.reference,
        c.owner,
        topics[c.topic].label,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const selectedRows=list.slice(0,limit).filter(c=>Object.hasOwn(picked,c.id));
  async function bulkAssign(){
    if(!validRecipient||saving||!selectedRows.length||!await confirmAction("Assign "+selectedRows.length+" selected cases to "+validRecipient+"? Linked chats and tickets move together.","Assign cases","Assign"))return;
    save(true);
    const failures:string[]=[];
    for(const c of selectedRows){
      try{
        if(c.owner!==picked[c.id])throw Error("Owner changed");
        if(c.chat)await act("assign",c.chat.id,{owner:validRecipient,previousOwner:c.owner});
        else if(!sample||!updateTicket(c.id,t=>{
          if((t.owner||"")!==c.owner||t.stage==="closed")throw Error("Case changed");
          return {...t,owner:validRecipient}
        }))throw Error("Unavailable");
      }catch{failures.push(c.id)}
    }
    notify(failures.length?"Review cases that could not be assigned · "+failures.join(", "):selectedRows.length+" assigned to "+validRecipient);
    pick({});save(false);
  }
  function filter(g: Group, person = "", topic = "") {
    setOwner(person);
    setGroup(g);
    setSearch("");
    setArea(topic);
    pick({});
    setLimit(10);
    queue.current?.focus({ preventScroll: true });
    queue.current?.scrollIntoView({ block: "start" });
  }
  return (
    <div ref={rootRef} data-gsap-root="" className="contents">
      <div className="lead-heading">
        <div>
          <h2>Team overview</h2>
          <p>
            {desk.error
              ? "Connection interrupted · Showing last known cases"
              : sample
                ? "Sample workspace · Changes stay in this browser"
                : "Shared workspace · Updates every 5 seconds"}
          </p>
        </div>
        <Link className="primary" href="/admin">
          <UserRoundCog size={16} />
          {sample ? "Set up team" : "Manage team"}
        </Link>
      </div>
      <section
        className="dashboard-kpis lead-cards"
        aria-label="Current support workload"
      >
        {cards.map(({ group: g, label, icon: Icon, badge }, index) => {
          const breakdown = topicKeys.map((topic) => ({
            topic,
            value: cases.filter((c) => c.group[g] && c.topic === topic).length,
          }));
          const activeAreas = breakdown.filter((a) => a.value > 0).length;
          const total = count(g);
          return (
            <MetricValues
              key={g}
              label={label}
              values={breakdown.map(({ topic, value }) => [
                topics[topic].label,
                String(value),
              ])}
              note={
                g === "Unassigned"
                  ? "Assigned cases · " + (cases.length - total)
                  : undefined
              }
            >
              <button
                className="dashboard-panel kpi-card"
                aria-pressed={group === g && !owner && !area}
                onClick={() => filter(g)}
              >
                <span className="kpi-heading">
                  <span>· {String(index + 1).padStart(2, "0")}</span>
                  <span className="kpi-icon">
                    <Icon size={16} strokeWidth={1.5} />
                  </span>
                </span>
                <span className="kpi-metric">
                  <span className="lead-metric-label">{label} · Current</span>
                  <span className="lead-metric-value">
                    <strong data-lead-num={total}>
                      {total.toLocaleString("en-IN")}
                    </strong>
                    {g!=="Unassigned"?<span className={"dashboard-trend "+(g==="Overdue"&&total?"urgent":"")}>{badge}</span>:<span className="dashboard-trend">{badge}</span>}
                  </span>
                </span>
                {g === "All open" ? (
                  <CaseColumns areas={breakdown} />
                ) : g === "Unassigned" ? (
                  <AssignmentDonut unassigned={total} total={cases.length} />
                ) : g === "Needs reply" ? (
                  <ReplyBars areas={breakdown} />
                ) : (
                  <OverdueBars areas={breakdown} />
                )}
                {g !== "Needs reply" && (
                  <span className="kpi-caption">
                    <span>
                      {g === "Unassigned"
                        ? "Assignment status"
                        : "By support area"}
                    </span>
                    <span>
                      {g === "Unassigned"
                        ? "View unassigned →"
                        : activeAreas + " of " + topicKeys.length + " areas"}
                    </span>
                  </span>
                )}
              </button>
            </MetricValues>
          );
        })}
      </section>
      <div className="lead-panels">
        <section>
          <div className="lead-title">
            <h2>Team workload</h2>
            <button onClick={() => filter("Unassigned")}>
              {count("Unassigned")} unassigned <ChevronRight size={14} />
            </button>
          </div>
          <p>Open cases by current owner · Team queues marked <em>Team</em> · Availability not tracked in preview</p>
            <Link className="text-link" href={"/reports?section=team&owner="+encodeURIComponent(owner)}>{owner && teamSet.has(owner) ? "Team queue report ↗" : "Team performance ↗"}</Link>
          <div className="lead-roster">
            <div className="lead-person">
              <span>Owner</span>
              <span>Chats only</span>
              <span>Tickets</span>
              <span>Overdue</span>
            </div>
            <button className="lead-person" onClick={()=>filter("Unassigned")}><span>Unassigned</span><span>{cases.filter(c=>!c.owner&&!c.ticket).length}</span><span>{cases.filter(c=>!c.owner&&c.ticket).length}</span><span>{cases.filter(c=>!c.owner&&c.group["Overdue"]).length}</span></button>
            {workload.map((w) => (
              <button
                key={w.name}
                aria-pressed={owner === w.name}
                className={
                  "lead-person" + (owner === w.name ? " is-active" : "")
                }
                onClick={() => filter("All open", w.name)}
              >
                <span>
                  <b className={avatarTone(w.name)}>
                    {w.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </b>
                  {w.name}
                  {teamSet.has(w.name) && (
                    <em className="lead-team-tag not-italic">Team</em>
                  )}
                  {inactiveSet.has(w.name) && (
                    <em className="lead-team-tag lead-inactive-tag not-italic">
                      Deactivated
                    </em>
                  )}
                </span>
                <span>{w.total - w.tickets}</span>
                <span>{w.tickets}</span>
                <span className={w.overdue ? "lead-red" : ""}>{w.overdue}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <div className="lead-title">
            <h2>Cases by support area</h2>
            <Link href="/reports">
              Reports <ArrowUpRight size={15} />
            </Link>
          </div>
          <p>Share of all open cases</p>
          <div className="lead-areas">
            {areas.map(({ topic, total }) => (
              <button
                key={topic}
                aria-pressed={area === topic}
                className={area === topic ? "is-active" : undefined}
                onClick={() => filter("All open", "", topic)}
              >
                <span>{topics[topic].label} · {Math.round(total*100/(cases.length||1))}%</span>
                <span className="lead-bar">
                  <i
                    style={{ width: (100 * total) / (cases.length || 1) + "%" }}
                  />
                </span>
                <b>{total}</b>
              </button>
            ))}
          </div>
        </section>
      </div>
      <section
        id="case-queue"
        className="lead-queue"
        ref={queue}
        tabIndex={-1}
        aria-label="Case queue"
      >
        <div className="lead-title">
          <h2>
            Case queue <span>{list.length}</span>
          </h2>
          <button onClick={() => filter("All open")}>Clear filters</button>
        </div>
        <div className="row mb-3">
        <button className="text-link" disabled={saving} onClick={()=>pick(selectedRows.length?{}:Object.fromEntries(list.slice(0,limit).map(c=>[c.id,c.owner])))}>{selectedRows.length?"Clear selection":"Select visible cases"}</button>
        {selectedRows.length>0&&<><select className="control max-w-xs" aria-label="Assign selected to" disabled={saving} value={validRecipient} onChange={e=>choose(e.target.value)}><option value="">Choose executive</option>{activeExecutives.map(n=><option key={n}>{n}</option>)}</select>
        <button className="primary" disabled={!validRecipient||saving||!!desk.error} onClick={bulkAssign}>{saving?"Assigning…":"Assign selected ("+selectedRows.length+")"}</button></>}
        </div>
        <div className="lead-filters" onChange={() => { setLimit(10); pick({}); }}>
          <label>
            <Search size={16} />
            <input
              aria-label="Find case"
              placeholder="Search cases…"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Case status"
            value={group}
            onChange={(e) => setGroup(e.target.value as Group)}
          >
            {groups.map((g) => (
              <option key={g} value={g}>
                {g} ({count(g)})
              </option>
            ))}
          </select>
          <select
            aria-label="Support area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
          >
            <option value="">All support areas</option>
            {topicKeys.map((t) => (
              <option key={t} value={t}>
                {topics[t].label}
              </option>
            ))}
          </select>
          <select
            aria-label="Current owner"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="">All owners</option>
            {owners.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
        {(group !== "All open" || area || owner || search.trim()) && (
          <div className="lead-active-filters">
            {group !== "All open" && (
              <button
                className="text-link"
                onClick={() => setGroup("All open")}
              >
                Clear {group} ×
              </button>
            )}
            {area && (
              <button className="text-link" onClick={() => setArea("")}>
                Clear {topics[area as keyof typeof topics]?.label || area} ×
              </button>
            )}
            {owner && (
              <button className="text-link" onClick={() => setOwner("")}>
                Clear {owner} ×
              </button>
            )}
            {search.trim() && (
              <button className="text-link" onClick={() => setSearch("")}>
                Clear “{search.trim()}” ×
              </button>
            )}
          </div>
        )}
        {notice && (
          <p role="status">
            <span>{notice}</span>
            <button
              type="button"
              className="text-link"
              onClick={() => notify("")}
            >
              Dismiss
            </button>
          </p>
        )}
        {!list.length && (
          <p className="lead-empty">
            {cases.length ? "No cases match these filters." : "No open cases."}
          </p>
        )}
        {list.length > 0 && (
          <div className="lead-case-head" aria-hidden="true">
            <span>Case</span>
            <span>Status &amp; SLA</span>
            <span>Owner</span>
          </div>
        )}
        {list.slice(0, limit).map((c) => (
          <div className="lead-case" key={c.id}>
            <Link
              href={
                c.ticket ? c.link + "?back=" + encodeURIComponent(back) : c.link
              }
            >
              <small>
                {c.ticket ? c.id : "Chat"} · {topics[c.topic].label}
              </small>
              <strong>
                {c.name} <ArrowUpRight size={13} />
              </strong>
              <ExpandableText className="case-summary" text={c.issue} limit={120} />
            </Link>
            <div>
              <div className="lead-flags">
                {c.labels.length
                  ? c.labels.map((label) => (
                      <span
                        key={String(label)}
                        className={flagClass(String(label))}
                      >
                        {label}
                      </span>
                    ))
                  : c.ticket?.status || "Awaiting customer"}
              </div>
              {c.group["Needs reply"] && c.at ? (
                <small>Waiting {age(now - c.at)}</small>
              ) : c.deadline ? (
                <small>{c.deadline<now?"Overdue by "+age(now-c.deadline):"Due"} · {stamp(c.deadline)}</small>
              ) : null}
            </div>
            <div className="lead-owner">
              <label className="row"><input type="checkbox" disabled={saving} aria-label={"Select "+c.name+" "+c.id} checked={Object.hasOwn(picked,c.id)} onChange={e=>{const next={...picked};if(e.target.checked)next[c.id]=c.owner;else delete next[c.id];pick(next)}}/>{c.owner || unassigned}</label>
              <button
                className="secondary"
                disabled={!!desk.error}
                onClick={() => {
                  notify("");
                  select(c);
                }}
              >
                {assignmentLabel(c.owner, !!c.chat)}
              </button>
            </div>
          </div>
        ))}
        {list.length > limit && (
          <button
            className="secondary mt-4"
            onClick={() => setLimit(limit + 10)}
          >
            Show more cases ({list.length - limit} remaining)
          </button>
        )}
      </section>
      <WorkloadTrend now={now}/>
      {selected && (
        <AssignCase
          item={selected}
          current={cases.find((c) => c.id === selected.id)}
          close={() => select(undefined)}
          notify={notify}
        />
      )}
    </div>
  );
}
