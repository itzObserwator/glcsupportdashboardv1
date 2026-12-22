"use client";
import { previewAgent } from "@/lib/previewChat";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { accounts, areas } from "@/lib/accounts";
import { act, useDesk } from "@/lib/deskClient";
import {
  type Chat,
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
import { TopicGuide } from "@/components/tickets/SupportReview";
import { AccountContext } from "@/components/tickets/AccountContext";
import { Reopen } from "@/components/tickets/Reopen";
import { RaiseTicket } from "@/components/tickets/RaiseTicket";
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
          filter === stateOf(c, ticket(c))),
    )
    .sort((a, b) =>
      order === "Latest activity"
        ? (b.messages.at(-1)?.at || 0) - (a.messages.at(-1)?.at || 0)
        : Number(waiting(b)) - Number(waiting(a)) ||
          waitingSince(a) - waitingSince(b),
    );
  const c = id ? d.chats.find((x) => x.id === id) : undefined;
  return (
    <AppShell>
      <TopBar title="Conversations" />
      <div className="workspace">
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
          <aside className={"panel stack inbox " + (c ? "max-md:hidden" : "")}>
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
                searchFor(e.target.value);
                if (id) change("id", "");
              }}
            />
            <select
              aria-label="Queue"
              className="control"
              value={filter}
              onChange={(e) => change("queue", e.target.value)}
            >
              {[
                "Open",
                "Needs reply",
                "Mine",
                "Unassigned",
                "Waiting",
                "Active",
                "Awaiting customer",
                "Ticket raised",
                "Resolved",
                "Closed · rejected",
                "Resolved in chat",
                "Converted",
                "Unshared",
                "All",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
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
                  <small>
                    {stateOf(x, t)}{" "}
                    {waiting(x) &&
                      " · Needs reply " +
                        (m.at ? age(now - waitingSince(x)) : "")}{" "}
                    · {x.owner || "Unassigned"}
                  </small>
                  <small>
                    {topics[x.topic].label} {t?.id}
                  </small>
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
              back={url({ id: "" })}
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
  const [modal, open] = useState(false),
    [tools, expand] = useState(false),
    [error, fail] = useState(""),
    [busy, set] = useState(false),
    [outcome, edit] = useState(""),
    [resolve, show] = useState(""),
    [again, resend] = useState(false),
    [copied, copy] = useState(false);
  const agent = c.sample && d.version === -1 ? previewAgent : d.agent;
  async function run(action: string, fields: object = {}) {
    if (busy) return false;
    if (
      ["resolve", "reply", "share"].includes(action) &&
      c.owner &&
      c.owner !== agent &&
      !window.confirm(
        c.owner +
          " owns this conversation. Send as " +
          agent +
          " and keep the current assignment?",
      )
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
      fail(String(e));
      return false;
    } finally {
      set(false);
    }
  }
  const [revised, setRevised] = useState("");
  const expired = !!t && (!t.followUp || t.followUp <= now);
  const active = !!agent && !c.closed;
  return (
    <>
      <section className="panel stack thread">
        <div className="row between">
          <Link scroll={false} href={back} className="text-link">
            ← Inbox
          </Link>
          <strong>
            {a.name} · {a.id}
          </strong>
          <small>
            {c.owner
              ? "Handler · " + c.owner
              : "First reply assigns this chat to you"}
          </small>
          <button
            className="text-link xl:hidden"
            onClick={() => expand(!tools)}
          >
            {tools ? "Chat" : "Case tools"}
          </button>
        </div>
        <div className="row between">
          <small>
            {stateOf(c, t)}
            {waiting(c) && " · Needs reply"} · {c.sample ? "Sample · " : ""}
            {c.opened ? age(now - c.opened) : "Preview"}
          </small>
          {active && !c.owner && (
            <button
              className="text-link"
              onClick={() => run("assign", { owner: agent })}
            >
              Accept chat
            </button>
          )}
          {active && c.owner && c.owner !== agent && (
            <button
              className="text-link"
              onClick={() => {
                if (window.confirm("Take over from " + c.owner + "?"))
                  void run("assign", { owner: agent });
              }}
            >
              Take over
            </button>
          )}
          {active && !t && (
            <button
              className="primary"
              disabled={!c.firstReply || busy}
              onClick={() => open(true)}
            >
              Raise ticket
            </button>
          )}
          {c.closed && c.rating && (
            <span className="tag">Rated {c.rating}/5</span>
          )}
          {c.closed && c.sample && (
            <button className="text-link" onClick={() => run("reopen")}>
              Reopen sample chat
            </button>
          )}
          {c.closed && d.agent && <Reopen id={c.id} ticket={t?.id} />}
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
        <div className={tools ? "hidden xl:contents" : "contents"}>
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
      <aside className={"panel stack case-tools " + (tools ? "expanded" : "")}>
        <div className="row between">
          <h2>Case tools</h2>
          <button className="text-link xl:hidden" onClick={() => expand(false)}>
            Back to chat
          </button>
        </div>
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
        <label>
          Assigned to
          <select
            className="control"
            disabled={!active}
            value={c.owner}
            onChange={(e) => {
              if (
                !c.owner ||
                window.confirm(
                  "Transfer from " +
                    c.owner +
                    " to " +
                    (e.target.value || "Unassigned") +
                    "?",
                )
              )
                void run("assign", { owner: e.target.value });
            }}
          >
            <option value="">Unassigned</option>
            {[...d.agents, ...teams].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {active && !t && (
          <form
            className="stack"
            key={c.topic}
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
        <AccountContext id={c.account} topic={c.topic} />
        <TopicGuide topic={c.topic} />
      </aside>
      {modal && (
        <RaiseTicket key={c.topic} chat={c} close={() => open(false)} />
      )}
    </>
  );
}
