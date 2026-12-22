"use client";
import { previewAgent } from "@/lib/previewChat";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Thread } from "@/components/tickets/Thread";
import { SupportReview } from "@/components/tickets/SupportReview";
import { topics, ticketTopic } from "@/lib/supportTopics";
import {
  updateTicket,
  useTickets,
  type TicketItem,
  type ThreadMsg,
} from "@/lib/ticketsStore";
import { confirmAction } from "@/components/ui/ConfirmDialog";
import { useDesk, act } from "@/lib/deskClient";
import { ticketStatus } from "@/lib/desk";
import { useRecord, stamp } from "@/lib/workspace";
export default function TicketPage() {
  const desk = useDesk();
  const back = useSearchParams().get("back");
  const overview =
    process.env.NEXT_PUBLIC_GLC_ADMIN === "1" && back?.startsWith("/?queue=");
  const { id } = useParams(),
    ticket = useTickets().find((t) => t.id === id);
  return (
    <AppShell>
      <TopBar title={String(id)} compactTitle="Ticket" />
      <div className="workspace">
        <Link
          className="text-link"
          href={
            back && (overview || back.startsWith("/tickets?"))
              ? back
              : "/tickets"
          }
        >
          ← Back to {overview ? "overview" : "tickets"}
        </Link>
        {ticket ? (
          <Case key={ticket.id} ticket={ticket} />
        ) : !desk.version ? (
          <p role="status">{desk.error || "Loading ticket…"}</p>
        ) : (
          <section className="panel">
            <h2>Ticket not found</h2>
            <p>No ticket matches {id}. Check the ID or return to the queue.</p>
          </section>
        )}
      </div>
    </AppShell>
  );
}
function Case({ ticket: t }: { ticket: TicketItem }) {
  const desk = useDesk();
  const convo = desk.chats.find((c) => t.creator && c.id === t.chatId);
  const [copyStatus, copy] = useState("Copy ID");
  const [tab, set] = useState("Chat");
  const [chat, save] = useRecord<ThreadMsg[]>(
    "thread:" + (t.chatId || t.id),
    t.messages,
  );
  const [draft, edit] = useRecord("email:" + t.id, "");
  const [address, confirm] = useState(false);
  const topic = ticketTopic(t) || "general";
  const verified = t.emailThread?.find(
    (m) => m.direction === "inbound" && m.fromEmail === t.submitterEmail,
  );
  async function reply(m: ThreadMsg, options: object) {
    if (convo) {
      if (
        convo.owner &&
        convo.owner !== (desk.agent || previewAgent) &&
        !(await confirmAction(
          "Send a reply on a ticket assigned to " + convo.owner + "?",
          "Reply on assigned ticket",
          "Send reply",
        ))
      )
        return false;
      await act("reply", convo.id, {
        ...options,
        previousOwner: convo.owner,
        text: m.text,
        attachment: m.attachment,
      });
      return true;
    }
    if (t.chatId) {
      if (!save([...chat, m])) return false;
      updateTicket(t.id, (x) => ({ ...x, lastReply: m.time }));
      return true;
    }
    return !!updateTicket(t.id, (x) => ({
      ...x,
      messages: [...x.messages, m],
    }));
  }
  return (
    <div className="split">
      <section className="panel stack thread xl:sticky xl:top-24">
        <div className="flex items-center justify-between gap-1">
          <strong className="select-all break-all">{t.id}</strong>
          <button
            className="text-link shrink-0"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(t.id);
                copy("Copied");
              } catch {
                copy("Select ID");
              }
            }}
          >
            {copyStatus}
          </button>
        </div>
        <div className="row between">
          <h2>{t.submitter}</h2>
          <span className="tag">
            {ticketStatus(t, convo)} {t.outcome}
          </span>
          {!t.creator && <small>Sample · local only</small>}
          {convo && (
            <small>
              Raised by {t.creator} · {t.tier} ·{" "}
              {t.sharedAt
                ? t.seenAt
                  ? "Received"
                  : "Sent to chat"
                : "Reference pending"}
            </small>
          )}
          {t.chatId && (
            <Link className="text-link" href={"/conversations?id=" + t.chatId}>
              Open conversation →
            </Link>
          )}
        </div>
        <div className="row">
          {(convo ? ["Chat", "Activity"] : ["Chat", "Email", "Activity"]).map(
            (x) => (
              <button
                key={x}
                aria-pressed={tab === x}
                className={tab === x ? "primary" : "secondary"}
                onClick={() => set(x)}
              >
                {x}
              </button>
            ),
          )}
        </div>
        {tab === "Chat" && (
          <Thread
            chatId={convo?.id}
            topic={topic}
            ticket={t}
            thread={(t.chatId || t.id) + ":" + (convo?.reopened || 0)}
            messages={convo?.messages ?? (t.chatId ? chat : t.messages)}
            preview={convo?.sample}
            shared={!!convo && !convo.sample}
            onSend={reply}
            reply={topics[topic].reply}
            closed={t.stage === "closed"}
          />
        )}
        {tab === "Activity" && (
          <div className="stack overflow-auto">
            {t.opened && <small>Created {stamp(t.opened)}</small>}
            {t.activityLog.map((a) => (
              <div key={a.id} className="detail">
                <strong>{a.title}</strong>
                {a.meta}
              </div>
            ))}
          </div>
        )}
        {tab === "Email" && (
          <div className="stack overflow-auto">
            {t.emailThread?.map((m) => (
              <div key={m.id} className="detail">
                <strong>{m.subject}</strong>
                <small>
                  {m.fromName} · {m.time}
                </small>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </div>
            ))}
            <p className="muted">
              Drafts stay in this browser. Delivery is handled by your mail app.
            </p>
            <button
              className="text-link"
              onClick={() =>
                edit([draft, topics[topic].reply].filter(Boolean).join(" "))
              }
            >
              Insert evidence request
            </button>
            <textarea
              className="control"
              rows={5}
              maxLength={4000}
              aria-label="Email draft"
              value={draft}
              onChange={(e) => edit(e.target.value)}
            />
            {verified ? (
              <>
                <label className="!flex">
                  <input
                    type="checkbox"
                    checked={address}
                    onChange={(e) => confirm(e.target.checked)}
                  />
                  I verified the recipient {t.submitterEmail}
                </label>
                {address && draft.trim() && (
                  <a
                    className="primary"
                    href={
                      "mailto:" +
                      encodeURIComponent(t.submitterEmail).replace("%40", "@") +
                      "?subject=" +
                      encodeURIComponent(t.id + " · " + t.issue) +
                      "&body=" +
                      encodeURIComponent(draft)
                    }
                  >
                    Open mail draft
                  </a>
                )}
              </>
            ) : (
              <small>
                No verified contact. Request a confirmed address before
                emailing.
              </small>
            )}
          </div>
        )}
      </section>
      <aside className="panel">
        {convo?.sample ? (
          <div className="stack">
            <h2 className="section-title">Sample ticket · {t.id}</h2>
            <small>
              Saved in this tab only · {t.priority} priority ·{" "}
              {t.owner || "Unassigned"}
            </small>
            <strong>
              {topics[topic].label} · {t.reason}
            </strong>
            <p>{t.issue}</p>
            {t.reference && <p>{t.reference}</p>}
            <strong>Investigation</strong>
            <p>{t.investigation}</p>
            <strong>Reason for delay</strong>
            <p>{t.delay}</p>
            {t.followUp && <p>Next update · {stamp(t.followUp)}</p>}
            <Link className="text-link" href={"/conversations?id=" + convo.id}>
              {t.sharedAt
                ? "View reference in chat"
                : "Share reference in chat"}{" "}
              →
            </Link>
          </div>
        ) : (
          <SupportReview
            key={
              (t.revision || topic) +
              ":" +
              t.reopens?.length +
              ":" +
              (t.reference || "")
            }
            ticket={t}
            topic={topic}
          />
        )}
      </aside>
    </div>
  );
}
