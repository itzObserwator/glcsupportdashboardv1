"use client";
import { accounts } from "@/lib/accounts";
import {accountId} from "@/lib/workspace";
import {AccountHistory} from "@/components/tickets/AccountHistory";
import { previewAgent } from "@/lib/previewChat";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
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
import { confirmAction, promptAction } from "@/components/ui/ConfirmDialog";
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
  const customer=accounts.find(a=>a.id===accountId(t));
  const convo = desk.chats.find((c) => t.creator && c.id === t.chatId);
  const [copyStatus, copy] = useState("Copy ID");
  const [tab, set] = useState("Chat");
  const [mobilePane, setMobilePane] = useState<"chat" | "details">("chat");
  const [chat, save] = useRecord<ThreadMsg[]>(
    "thread:" + (t.chatId || t.id),
    t.messages,
  );
  const topic = ticketTopic(t) || "general";
  const resolveRef = useRef<(text: string) => Promise<boolean>>(null);
  async function startResolution(draft: string) {
    if (!convo?.sample) {
      if (!await resolveRef.current?.(draft)) return false;
      setMobilePane("details");
      return true;
    }
    if (!t.sharedAt)
      throw Error("Share the ticket reference in the conversation before resolving.");
    const text = draft
      ? (await confirmAction(draft, "Close this sample ticket and chat?", "Send and resolve")) && draft
      : await promptAction({
          title: "Resolve in chat",
          message: "Post the resolution and close this sample ticket and chat in this tab.",
          inputLabel: "Resolution for " + t.submitter,
          inputRequired: true,
          confirmLabel: "Send and resolve",
        });
    if (!text) return false;
    await act("resolveTicket", convo.id, { text, latest: convo.messages.at(-1)?.id });
    return true;
  }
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
    <div className="stack gap-3">
      <div className="row xl:hidden" role="tablist" aria-label="Ticket view">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "chat" && tab !== "Activity"}
          className={
            mobilePane === "chat" && tab !== "Activity" ? "primary" : "secondary"
          }
          onClick={() => {
            setMobilePane("chat");
            if (tab === "Activity") set("Chat");
          }}
        >
          Chat
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "details"}
          className={mobilePane === "details" ? "primary" : "secondary"}
          onClick={() => setMobilePane("details")}
        >
          Case details
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "chat" && tab === "Activity"}
          className={
            mobilePane === "chat" && tab === "Activity" ? "primary" : "secondary"
          }
          onClick={() => {
            setMobilePane("chat");
            set("Activity");
          }}
        >
          Activity
        </button>
      </div>
      <div className="split" id="ticket-thread">
        <section
          className={
            "panel stack thread xl:sticky xl:top-24 " +
            (mobilePane === "details" ? "max-xl:hidden" : "")
          }
        >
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
          {customer&&<AccountHistory account={customer} current={convo} caseId={t.id}/>}
          <a className="text-link xl:hidden" href="#ticket-tools">Case details ↓</a>
          {t.chatId && (
            <Link className="text-link" href={"/conversations?id=" + t.chatId}>
              Open conversation →
            </Link>
          )}
        </div>
        <div className="row">
          {["Chat", "Activity"].map((x) => (
            <button
              key={x}
              aria-pressed={tab === x}
              className={tab === x ? "primary" : "secondary"}
              onClick={() => set(x)}
            >
              {x}
            </button>
          ))}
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
            onResolve={process.env.NEXT_PUBLIC_GLC_ADMIN === "1" ? undefined : startResolution}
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
      </section>
      <aside
        className={
          "panel scroll-mt-24 " +
          (mobilePane === "chat" ? "max-xl:hidden" : "")
        }
        id="ticket-tools"
      >
        <button
          type="button"
          className="text-link xl:hidden"
          onClick={() => setMobilePane("chat")}
        >
          ← Back to conversation
        </button>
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
            resolveRef={resolveRef}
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
    </div>
  );
}
