"use client";
import { previewAgent } from "@/lib/previewChat";
import Link from "next/link";
import { TransferToAdmin } from "@/components/tickets/TransferToAdmin";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { accounts, areas } from "@/lib/accounts";
import { confirmAction } from "@/components/ui/ConfirmDialog";
import { act, useDesk } from "@/lib/deskClient";
import {
  type Chat,
  errorMessage,
  previewMessage,
  age,
  waiting,
  waitingSince,
  stateOf,
  referenceText,
  teams,
} from "@/lib/desk";
import { topics, topicKeys } from "@/lib/supportTopics";
import { stamp, useClock, useRecord } from "@/lib/workspace";
import { TopBar } from "@/components/layout/TopBar";
import { AppShell } from "@/components/layout/AppShell";
import { Thread } from "@/components/tickets/Thread";

import { AccountHistory } from "@/components/tickets/AccountHistory";
import { AccountContext } from "@/components/tickets/AccountContext";
import { Reopen } from "@/components/tickets/Reopen";
import { AssignCase, assignmentLabel } from "@/components/admin/AssignCase";
import { RaiseTicket } from "@/components/tickets/RaiseTicket";
function stateTagClass(label: string) {
  if (label === "Resolved") return "tag ok";
  if (label === "Closed · rejected") return "tag urgent";
  if (label === "Waiting" || label === "Active") return "tag warn";
  return "tag";
}
const name = (c: Chat) => accounts.find((a) => a.id === c.account)!.name;
export default function Conversations() {
  const d = useDesk(),
    params = useSearchParams(),
    router = useRouter(),
    now = useClock();
  const id = params.get("id"),
    filter = params.get("queue") || (id ? "All" : "Open"),
    account = params.get("account"),
    area = params.get("area"),
    ref = params.get("ref");
  const [search, searchFor] = useState(params.get("q") || ""),
    order = params.get("order") || "Longest waiting";
  const [seen] = useRecord<Record<string, string>>("chat-seen:" + d.agent, {});
  function url(fields: Record<string, string>) {
    const p = new URLSearchParams(params);
    if (search) p.set("q", search);
    else p.delete("q");
    for (const [k, v] of Object.entries(fields))
      if (v) p.set(k, v);
      else p.delete(k);
    return "/conversations?" + p;
  }
  function change(k: string, v: string) {
    router.replace(url({ [k]: v, id: "" }), { scroll: false });
  }
  const ticket = (c: Chat) => d.tickets.find((t) => t.chatId === c.id);
  const list = d.chats
    .filter(
      (c) =>
        (!params.get("from") || c.opened >= Number(params.get("from"))) &&
        (!params.get("to") || c.opened <= Number(params.get("to"))) &&
        (!params.get("owner") ||
          (c.owner || "Unassigned") === params.get("owner")) &&
        (!account || c.account === account) &&
        (!area || c.topic === area) &&
        [
          name(c),
          c.account,
          c.id,
          ticket(c)?.id,
          ...c.messages.flatMap((m) => [
            m.text,
            m.attachment?.originalName,
            m.attachment?.name,
          ]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (filter === "All" ||
          (filter === "Resolved in chat" && !!c.closed && !ticket(c)) ||
          (filter === "Converted" && !!ticket(c)) ||
          (filter === "Unshared" && ticket(c) && !ticket(c)?.sharedAt) ||
          (filter === "Open" && !c.closed) ||
          (filter === "Needs reply" && waiting(c)) ||
          (filter === "Mine" &&
            c.owner === (d.agent || previewAgent) &&
            !c.closed) ||
          (filter === "Unassigned" && !c.owner && !c.closed) ||
          (filter === "Ticket raised" && !c.closed && !!ticket(c)) ||
          filter === stateOf(c, ticket(c))),
    )
    .sort((a, b) =>
      order === "Latest activity"
        ? (b.messages.at(-1)?.at || 0) - (a.messages.at(-1)?.at || 0)
        : Number(waiting(b)) - Number(waiting(a)) ||
          waitingSince(a) - waitingSince(b),
    );
  const c = id ? d.chats.find((x) => x.id === id) : account && list.length===1 && !params.has("inbox") ? list[0]:undefined;
  return (
    <AppShell>
      <TopBar title="Conversations" />
      <div className={"workspace "+(c?"conversation-open":"")}>
        {d.version === -1 && (
          <div className="row between">
            <small>
              Sample workspace · Replies and tickets stay in this tab. No
              customer messages are sent.
            </small>
            <Link href="/admin" className="text-link">
              Set up live support →
            </Link>
          </div>
        )}
        <div className="chat-layout">
          <aside
            aria-label="Inbox"
            className={"panel stack inbox " + (c ? "max-md:hidden" : "")}
          >
            <div className="row between">
              <h2>Inbox · {list.length}</h2>
              <Link
                className="text-link"
                href="/conversations"
                onClick={() => searchFor("")}
              >
                Reset
              </Link>
            </div>
            {account && (
              <small>
                {account} {ref && " · " + ref}
              </small>
            )}
            {(params.get("owner") || params.get("from")) && (
              <small>
                {params.get("owner") || "All owners"} ·{" "}
                {params.get("from") && stamp(Number(params.get("from")))} –{" "}
                {params.get("to") && stamp(Number(params.get("to")))}
              </small>
            )}
            <input
              className="control"
              aria-label="Search inbox"
              placeholder="Search conversations"
              value={search}
              onChange={(e) => {
                const value = e.target.value;
                searchFor(value);
                const p = new URLSearchParams(params);
                if (value) p.set("q", value);
                else p.delete("q");
                if (id) p.delete("id");
                router.replace("/conversations?" + p, { scroll: false });
              }}
            />
            <select
              aria-label="Queue"
              className="control"
              value={filter}
              onChange={(e) => change("queue", e.target.value)}
            >
              {["Open","Needs reply","Mine","Unassigned","All"].map(x=><option key={x}>{x}</option>)}
              <optgroup label="Conversation status">{["Waiting","Active","Awaiting customer","Resolved","Closed · rejected","Resolved in chat"].map(x=><option key={x}>{x}</option>)}</optgroup>
              <optgroup label="Ticket follow-up">{["Ticket raised","Converted","Unshared"].map(x=><option key={x}>{x}</option>)}</optgroup>
            </select>
            <details open={!!area || order!=="Longest waiting"}><summary className="text-link cursor-pointer">More filters</summary><div className="stack mt-2">
            <select
              aria-label="Filter support area"
              className="control"
              value={area || ""}
              onChange={(e) => change("area", e.target.value)}
            >
              <option value="">All support areas</option>
              {topicKeys.map((k) => (
                <option key={k} value={k}>
                  {topics[k].label}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort chats"
              className="control"
              value={order}
              onChange={(e) => change("order", e.target.value)}
            >
              <option>Longest waiting</option>
              <option>Latest activity</option>
            </select>
            </div></details>
            {!list.length && (
              <p>
                {d.version ? "No matching conversations." : "Loading inbox…"}
              </p>
            )}
            {list.map((x) => {
              const m = x.messages.at(-1)!,
                t = ticket(x);
              return (
                <Link
                  key={x.id}
                  href={url({
                    id: x.id,
                    queue: filter,
                  })}
                  scroll={false}

                  className={
                    "detail " + (x === c ? "ring-1 ring-blue-400" : "")
                  }
                >
                  <strong>
                    {waiting(x) && seen[x.id] !== m.id ? "● " : ""}
                    {name(x)}
                  </strong>
                  <small>
                    {x.sample ? "Sample" : "Shared"} · {x.account} ·{" "}
                    {m.at ? stamp(m.at) : m.time}
                  </small>
                  <span className="line-clamp-2">{previewMessage(m)}</span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className={stateTagClass(stateOf(x, t)) + " tag-compact"}>
                      {stateOf(x, t)}
                    </span>
                    {waiting(x) && (
                      <span className="tag warn tag-compact">
                        Needs reply{m.at ? " · " + age(now - waitingSince(x)) : ""}
                      </span>
                    )}
                    <small>
                      {x.owner || "Unassigned"} · {topics[x.topic].label}
                      {t?.id ? " · " + t.id : ""}
                    </small>
                  </span>
                </Link>
              );
            })}
          </aside>
          {c ? (
            <Conversation
              outside={!list.includes(c)}
              next={list[0] && url({ id: list[0].id, queue: filter })}
              key={c.id}
              c={c}
              back={url({ id: "",inbox:"1",queue:filter })}
              refId={ref || ""}
            />
          ) : (
            <div className="panel stack md:col-span-2">
              <h2>
                {id && d.version
                  ? "Conversation unavailable"
                  : "Select a conversation"}
              </h2>
              <p className="muted">
                Reply here first. Raise a ticket only when investigation needs
                more time.
              </p>
              {account && (
                <Link className="text-link" href={"/investors?id=" + account}>
                  View account and chat invitations →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
function Conversation({
  outside,
  next,
  c,
  back,
  refId,
}: {
  outside: boolean;
  next?: string;
  c: Chat;
  back: string;
  refId: string;
}) {
  const d = useDesk(),
    now = useClock(),
    a = accounts.find((x) => x.id === c.account)!,
    t = d.tickets.find((t) => t.chatId === c.id);
  const [failed, recordFailure] = useRecord<Record<string, boolean>>(
    "reference-errors",
    {},
  );
  const assignment = {
    id: c.id,
    name: a.name,
    topic: c.topic,
    issue: previewMessage(c.messages.at(-1)),
    owner: c.owner,
    chat: c,
    ticket: t,
  };
  const [assigning, setAssigning] = useState<typeof assignment>();
  const admin =
    process.env.NEXT_PUBLIC_GLC_ADMIN === "1" && (d.lead || d.version === -1);
  const [modal, open] = useState(false),
    [tools, expand] = useState(false),
    [error, fail] = useState(""),
    [busy, set] = useState(false),
    [outcome, edit] = useState(""),
    [resolve, show] = useState(""),
    [again, resend] = useState(false),
    [copied, copy] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const toolsPanel = useRef<HTMLElement>(null);
  const moreMenu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(e: Event) {
      const menu = moreMenu.current;
      if (!menu?.open) return;
      if (e instanceof KeyboardEvent && e.key === "Escape") {
        menu.open = false;
      } else if (e.type === "pointerdown" && !menu.contains(e.target as Node)) {
        menu.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, []);
  useEffect(() => {
    if (!tools) return;
    const trigger = opener.current;
    const panel = toolsPanel.current!;
    const desktop = matchMedia("(min-width: 1200px)");
    const close = () => expand(false);
    panel.querySelector("button")?.focus();
    desktop.addEventListener("change", close);
    function keyboard(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if (e.key !== "Tab") return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "a[href],button,input,select,textarea,summary,[tabindex]",
        ),
      ).filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.matches(":disabled") &&
          el.getClientRects().length,
      );
      if (document.activeElement === (e.shiftKey ? items[0] : items.at(-1))) {
        e.preventDefault();
        (e.shiftKey ? items.at(-1) : items[0])?.focus();
      }
    }
    panel.addEventListener("keydown", keyboard);
    return () => {
      panel.removeEventListener("keydown", keyboard);
      desktop.removeEventListener("change", close);
      trigger?.focus({ preventScroll: true });
    };
  }, [tools]);
  const agent = c.sample && d.version === -1 ? previewAgent : d.agent;
  async function run(action: string, fields: object = {}) {
    if (busy) return false;
    if (
      ["resolve", "reply", "share"].includes(action) &&
      c.owner &&
      c.owner !== agent &&
      !(await confirmAction(
        c.owner +
          " owns this conversation. Send as " +
          agent +
          " and keep the current assignment?",
        "Send on assigned chat",
        "Send anyway",
      ))
    )
      return false;
    set(true);
    fail("");
    try {
      await act(action, c.id, { previousOwner: c.owner, ...fields });
      if (action === "share" && t) recordFailure({ ...failed, [t.id]: false });
      return true;
    } catch (e) {
      if (action === "share" && t) recordFailure({ ...failed, [t.id]: true });
      fail(errorMessage(e));
      return false;
    } finally {
      set(false);
    }
  }
  const [revised, setRevised] = useState("");
  const expired = !!t && (!t.followUp || t.followUp <= now);
  const active = !!agent && !c.closed;
  const canTransfer =
    process.env.NEXT_PUBLIC_GLC_ADMIN !== "1" &&
    !d.lead &&
    (!!d.agent || d.version === -1) &&
    !c.closed &&
    t?.stage !== "closed";
  const hasMoreActions =
    canTransfer ||
    (active && !c.owner) ||
    (active && !!c.owner && c.owner !== agent) ||
    (!!c.closed && (!!c.sample || !!d.agent));
  return (
    <>
      <section className="panel stack thread">
        <div className="row between">
          <Link scroll={false} href={back} className="text-link">
            ← Inbox
          </Link>
          <strong>
            {a.name} · {a.id} <span className="tag">{a.role}</span>
          </strong>
          <AccountHistory account={a} current={c} />
          <small role="status">
            {c.owner
              ? (admin ? "Assigned to " : "Handler · ") + c.owner
              : admin
                ? "Unassigned"
                : "Claim now or reply directly"}
          </small>
          <button
            className="text-link case-tools-toggle"
            ref={opener}
            aria-expanded={tools}
            aria-controls="case-tools"
            onClick={() => expand(!tools)}
          >
            {tools ? "Chat" : "Case tools"}
          </button>
        </div>
        <div className="row between">
          <div className="row">
            <span className={stateTagClass(stateOf(c, t))}>
              {stateOf(c, t)}
            </span>
            {waiting(c) && <span className="tag warn">Needs reply</span>}
            <small>
              {c.sample ? "Sample · " : ""}
              {c.opened ? age(now - c.opened) : "Preview"}
            </small>
          </div>
          <div className="row">
            {active && !t && (
              <button
                className="primary"
                disabled={!c.firstReply || busy}
                onClick={() => open(true)}
              >
                Raise ticket
              </button>
            )}
            {hasMoreActions && (
              <details className="relative" ref={moreMenu}>
                <summary className="secondary btn-compact cursor-pointer list-none">
                  More ▾
                </summary>
                <div className="absolute right-0 top-full z-20 mt-1 flex min-w-[190px] flex-col gap-2 rounded-2xl border border-[#d9e6f1] bg-white p-3 shadow-lg">
                  <TransferToAdmin key={c.id} chat={c} ticket={t} disabled={busy} />
                  {active && !c.owner && (
                    <button
                      className="secondary w-full"
                      onClick={() => {
                        if (moreMenu.current) moreMenu.current.open = false;
                        void run("assign", { owner: agent });
                      }}
                    >
                      Accept chat
                    </button>
                  )}
                  {active && c.owner && c.owner !== agent && (
                    <button
                      className="secondary w-full"
                      onClick={async () => {
                        if (moreMenu.current) moreMenu.current.open = false;
                        if (
                          await confirmAction(
                            "Take over this conversation from " + c.owner + "?",
                            "Take over chat",
                            "Take over",
                          )
                        )
                          void run("assign", { owner: agent });
                      }}
                    >
                      Take over
                    </button>
                  )}
                  {c.closed && c.sample && (
                    <button
                      className="secondary w-full"
                      onClick={() => {
                        if (moreMenu.current) moreMenu.current.open = false;
                        void run("reopen");
                      }}
                    >
                      Reopen sample chat
                    </button>
                  )}
                  {c.closed && d.agent && <Reopen id={c.id} ticket={t?.id} />}
                </div>
              </details>
            )}
            {c.closed && c.rating && (
              <span className="tag">Rated {c.rating}/5</span>
            )}
          </div>
        </div>
        {c.history?.length ? (
          <details>
            <summary>Previous outcomes ({c.history.length})</summary>
            {c.history.map((h) => (
              <p key={h.closed}>
                {stamp(h.closed)} · {h.agent} · {h.outcome} ·{" "}
                {h.rating ? h.rating + "/5" : "Unrated"}
              </p>
            ))}
          </details>
        ) : null}
        {outside && (
          <small>
            Outside current filters.{" "}
            {next && (
              <Link href={next} className="text-link">
                Next result →
              </Link>
            )}
          </small>
        )}
        {d.chats
          .filter((x) => x.id === c.prior || x.prior === c.id)
          .map((x) => (
            <Link
              key={x.id}
              className="text-link"
              href={"/conversations?id=" + x.id}
            >
              {x.id === c.prior
                ? "Prior enquiry · review for reopening"
                : "Follow-up enquiry"}{" "}
              ·{" "}
              {d.tickets.find((y) => y.chatId === x.id)?.id ||
                x.messages[0].text.slice(0, 36)}
            </Link>
          ))}
        {t && (
          <details
            className="detail shrink-0 reference-summary"
            key={String(t.sharedAt) + again}
            open={!t.sharedAt || again}
          >
            <summary className="cursor-pointer">
              {t.id} ·{" "}
              {t.seenAt
                ? "Received"
                : t.sharedAt
                  ? c.sample
                    ? "Posted in sample chat"
                    : "Sent · awaiting receipt"
                  : "Reference pending"}
            </summary>
            <div className="row between">
              <Link className="text-link" href={"/tickets/" + t.id}>
                {t.id} ↗
              </Link>
              <button
                className="text-link"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(t.id);
                    copy(true);
                  } catch {
                    fail("Select and copy the ticket ID manually.");
                  }
                }}
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <small>
              {t.status} ·{" "}
              {t.seenAt
                ? "Received by customer chat"
                : t.sharedAt
                  ? "Sent to chat"
                  : failed[t.id]
                    ? "Send failed · retry"
                    : "Reference pending"}
            </small>
            {active && (!t.sharedAt || again) ? (
              <>
                <p>
                  {expired
                    ? "Previous commitment expired or missing. Choose a future update."
                    : t.followUp
                      ? referenceText(t)
                      : "Your support ticket number is " + t.id + "."}
                </p>
                {expired && (
                  <label>
                    Revised update · local time
                    <input
                      type="datetime-local"
                      className="control"
                      value={revised}
                      onChange={(e) => setRevised(e.target.value)}
                    />
                    {Date.parse(revised) > now &&
                      referenceText({ ...t, followUp: Date.parse(revised) })}
                  </label>
                )}
                <button
                  className="primary"
                  disabled={busy || (expired && !(Date.parse(revised) > now))}
                  onClick={async () => {
                    if (
                      await run("share", {
                        again,
                        version: t.updated,
                        followUp: expired ? Date.parse(revised) : undefined,
                      })
                    )
                      resend(false);
                  }}
                >
                  {busy
                    ? "Sending…"
                    : failed[t.id]
                      ? "Retry reference"
                      : c.sample
                        ? "Post reference in sample chat"
                        : "Send reference to customer"}
                </button>
              </>
            ) : (
              active && (
                <button className="text-link" onClick={() => resend(true)}>
                  Share again
                </button>
              )
            )}
          </details>
        )}
        {error && <p role="alert">{error}</p>}
        {active && !c.firstReply && (
          <small>
            Reply first. If the issue needs more time, raise a ticket.
          </small>
        )}
        <div className={"thread-desktop-only" + (tools ? " is-hidden" : "")}>
          <Thread
            chatId={c.id}
            topic={c.topic}
            ticket={t}
            thread={c.id + ":" + (c.reopened || 0)}
            messages={c.messages}
            shared={!c.sample}
            preview={c.sample}
            closed={!active}
            onSend={(m, options) =>
              run("reply", {
                ...options,
                text: m.text,
                attachment: m.attachment,
              })
            }
            reply={topics[c.topic].reply}
          />
        </div>
      </section>
      <aside
        id="case-tools"
        aria-label="Case tools"
        ref={toolsPanel}
        role={tools ? "dialog" : undefined}
        aria-modal={tools || undefined}
        className={"panel stack case-tools " + (tools ? "expanded" : "")}
      >
        <div className="row between">
          <h2>Case tools</h2>
          <button
            className="text-link case-tools-toggle"
            onClick={() => expand(false)}
          >
            Back to chat
          </button>
        </div>
        {c.transfers?.at(-1)?.reason && <div className="detail"><strong>Transfer summary</strong>{c.transfers.at(-1)?.reason}</div>}
        <label>
          Support area
          <select
            className="control"
            aria-label="Support area"
            disabled={!active || !!t}
            value={c.topic}
            onChange={(e) => run("topic", { topic: e.target.value })}
          >
            {areas(a.role).map((x) => (
              <option key={x} value={x}>
                {topics[x].label}
              </option>
            ))}
          </select>
        </label>
        {admin ? (
          <div className="stack gap-1.5">
            <span className="text-[13px] font-medium">Assigned to</span>
            <div className="row between">
              <span className="text-sm text-[#455f76]">
                {c.owner || "Unassigned"}
              </span>
              {active && (
                <button
                  type="button"
                  className="secondary btn-compact"
                  disabled={busy || !!d.error}
                  onClick={() => setAssigning(assignment)}
                >
                  {assignmentLabel(c.owner, true)}
                </button>
              )}
            </div>
          </div>
        ) : (
          <label>
            Assigned to
            <select
              className="control"
              disabled={!active}
              value={c.owner}
              onChange={async (e) => {
                const nextOwner = e.target.value;
                if (
                  !c.owner ||
                  (await confirmAction(
                    "Transfer from " +
                      c.owner +
                      " to " +
                      (nextOwner || "Unassigned") +
                      "?",
                    "Transfer chat",
                    "Transfer",
                  ))
                )
                  void run("assign", { owner: nextOwner });
              }}
            >
              <option value="">Unassigned</option>
              {[...d.agents, ...teams].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        )}
        {active && !t && (
          <form
            className="stack"
            key={c.topic+":"+c.reference}
            onSubmit={(e) => {
              e.preventDefault();
              run("attach", {
                reference: new FormData(e.currentTarget).get("reference"),
              });
            }}
          >
            <label>
              {topics[c.topic].reference}
              <input
                className="control"
                name="reference"
                defaultValue={c.reference || refId}
              />
            </label>
            <button className="secondary">Link evidence</button>
            {c.reference && <small>Linked · {c.reference}</small>}
          </form>
        )}
        {active && !t && (
          <>
            <button
              className="secondary"
              disabled={!c.firstReply}
              onClick={() => show(resolve ? "" : c.messages.at(-1)!.id)}
            >
              Resolve in chat
            </button>
            {resolve && resolve !== c.messages.at(-1)?.id && (
              <button
                className="text-link"
                onClick={() => show(c.messages.at(-1)!.id)}
              >
                New message · I reviewed the latest reply
              </button>
            )}
            {resolve && (
              <>
                <label>
                  Resolution for customer
                  <textarea
                    className="control"
                    maxLength={4000}
                    value={outcome}
                    onChange={(e) => edit(e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  disabled={
                    resolve !== c.messages.at(-1)?.id || !outcome.trim() || busy
                  }
                  onClick={async () => {
                    if (
                      await run("resolve", { text: outcome, latest: resolve })
                    )
                      expand(false);
                  }}
                >
                  Send and resolve
                </button>
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {t && (
          <Link href={"/tickets/" + t.id} className="text-link">
            Review ticket {t.followUp && " · update by " + stamp(t.followUp)} →
          </Link>
        )}
        <AccountContext id={c.account} topic={c.topic} caseId={c.id} chat />

      </aside>
      {assigning && (
        <AssignCase
          item={assigning}
          current={assignment}
          close={() => setAssigning(undefined)}
        />
      )}
      {modal && (
        <RaiseTicket key={c.topic} chat={c} close={() => open(false)} />
      )}
    </>
  );
}
