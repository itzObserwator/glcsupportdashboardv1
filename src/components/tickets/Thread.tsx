"use client";
import { useSearchParams } from "next/navigation";
import type { TicketItem } from "@/lib/ticketsStore";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { useDesk } from "@/lib/deskClient";
import { errorMessage } from "@/lib/desk";
import { Paperclip, Send } from "lucide-react";
import { clearSubmittedDraft, useRecord, actor, stamp } from "@/lib/workspace";
import type { ThreadMsg } from "@/lib/ticketsStore";
export function Thread({
  thread,
  chatId,
  topic,
  ticket,
  messages,
  onSend,
  reply,
  closed,
  shared = false,
  preview = false,
}: {
  thread: string;
  chatId?: string;
  topic?: string;
  ticket?: TicketItem;
  messages: ThreadMsg[];
  onSend: (msg: ThreadMsg, options: object) => boolean | Promise<boolean>;
  reply: string;
  closed?: boolean;
  shared?: boolean;
  preview?: boolean;
}) {
  const agent = useDesk().agent;
  const scope = "draft:" + (agent || "preview") + ":" + thread;
  const [seen, mark] = useRecord<Record<string, string>>(
    "chat-seen:" + agent,
    {},
  );
  const latest = messages.at(-1);
  const draftRevision = ticket?.revision || (topic ? "area:" + topic : "");
  const [draft, set] = useRecord(scope, ""),
    [revision, review] = useRecord(scope + ":revision", "");
  const [promised, choose] = useState<number>(),
    [next, schedule] = useState("");
  const fulfill = promised !== undefined;

  const target = useSearchParams().get("message");
  const [attachment, attach] = useState<ThreadMsg["attachment"]>();
  const changed = revision !== draftRevision && !!(draft || attachment);
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const lastCount = useRef(messages.length);
  const pinned = useRef(true),
    [unread, flag] = useState(false);
  useEffect(() => {
    const box = body.current;
    if (!box) return;
    const observer = new ResizeObserver(() => {
      if (pinned.current && box.clientHeight) box.scrollTop = box.scrollHeight;
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (
      !agent ||
      !chatId ||
      latest?.sender !== "user" ||
      seen[chatId] === latest.id
    )
      return;
    const node = body.current?.lastElementChild;
    if (!node) return;
    let visible = false;
    const record = () => {
      if (visible && !document.hidden) mark({ ...seen, [chatId]: latest.id });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio > 0;
      record();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", record);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", record);
    };
  }, [agent, chatId, latest, seen, mark]);
  useEffect(() => {
    const box = body.current;
    const hit = document.getElementById("message-" + target);
    if (box && hit && box.contains(hit)) {
      box.scrollTop = hit.offsetTop;
      pinned.current = box.scrollHeight - box.scrollTop - box.clientHeight < 30;
    }
  }, [target, thread]);
  useEffect(() => {
    const box = body.current;
    if (!box) return;
    const increased = messages.length > lastCount.current;
    lastCount.current = messages.length;
    if (pinned.current) box.scrollTop = box.scrollHeight;
    else if (increased) {
      const frame = requestAnimationFrame(() => flag(true));
      return () => cancelAnimationFrame(frame);
    }
  }, [messages.length]);
  return (
    <>
      <div
        className="thread-body relative"
        ref={body}
        onScroll={({ currentTarget: b }) => {
          pinned.current = b.scrollHeight - b.scrollTop - b.clientHeight < 30;
          if (pinned.current) flag(false);
        }}
      >
        {messages.map((m) => (
          <div
            className={"bubble " + (m.sender === "agent" ? "mine" : "")}
            key={m.id}
            id={"message-" + m.id}
            style={
              target === m.id ? { outline: "2px solid #2781c1" } : undefined
            }
          >
            {m.text}
            {m.attachment && (
              <a
                className="block underline"
                download={m.attachment.name}
                href={m.attachment.url}
              >
                {m.attachment.originalName || m.attachment.name} ↓
              </a>
            )}
            <small>
              {m.author} · {m.time}
            </small>
          </div>
        ))}
      </div>
      {unread && (
        <button
          className="text-link"
          onClick={() => {
            const b = body.current!;
            b.scrollTop = b.scrollHeight;
            flag(false);
          }}
        >
          New messages · jump to latest ↓
        </button>
      )}
      {closed ? (
        <p className="tag">Closed · reopen to reply</p>
      ) : (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (changed) return;
            if (fulfill && promised !== ticket?.followUp)
              return fail(
                "The promised time changed. Clear the fulfillment checkbox and review the current time.",
              );
            if (fulfill && (!draft.trim() || !(Date.parse(next) > Date.now())))
              return fail("Write an update and set a future time.");
            if (draft.length > 4000)
              return fail("Shorten your reply to 4,000 characters.");
            if (busy || (!draft.trim() && !attachment)) return;
            wait(true);
            try {
              if (
                await onSend(
                  {
                    id: "msg-" + Date.now(),
                    sender: "agent",
                    author: actor(),
                    time: stamp(),
                    text: draft.trim(),
                    attachment,
                  },
                  {
                    topic,
                    revision: ticket?.revision,
                    fulfill,
                    previousDue: promised,
                    followUp: fulfill ? Date.parse(next) : undefined,
                  },
                )
              ) {
                choose(undefined);
                schedule("");
                pinned.current = true;
                if (body.current)
                  body.current.scrollTop = body.current.scrollHeight;
                flag(false);
                clearSubmittedDraft(scope, draft);
                attach(undefined);
                fail("");
              }
            } catch (e) {
              fail(errorMessage(e));
            } finally {
              wait(false);
            }
          }}
        >
          {changed && (
            <div role="alert">
              Category changed. Review this draft before sending.{" "}
              <button
                type="button"
                className="text-link"
                onClick={() => review(draftRevision)}
              >
                I reviewed this draft
              </button>
            </div>
          )}
          {ticket?.sharedAt && ticket.followUp && (
            <div>
              <label className="inline-check">
                <input
                  disabled={busy}
                  type="checkbox"
                  checked={fulfill}
                  onChange={(e) =>
                    choose(e.target.checked ? ticket.followUp : undefined)
                  }
                />{" "}
                Fulfill update due {stamp(ticket.followUp)}
              </label>
              {fulfill && (
                <label>
                  {" "}
                  Next update · device time
                  <input
                    required
                    className="control"
                    disabled={busy}
                    type="datetime-local"
                    value={next}
                    onChange={(e) => schedule(e.target.value)}
                  />
                  {next && stamp(Date.parse(next))}
                </label>
              )}
            </div>
          )}
          <div className="row between">
            <button
              type="button"
              className="text-link"
              onClick={() => {
                if (!draft && !attachment) review(draftRevision);
                set([draft, reply].filter(Boolean).join(" "));
              }}
            >
              Use suggested reply
            </button>
            <small>
              {draft.length}/4,000 ·{" "}
              {shared
                ? "Shared · visible to customer"
                : "Local only · no delivery"}
            </small>
          </div>
          {attachment && (
            <div className="detail">
              {attachment.url.startsWith("data:image/") && (
                <Image
                  unoptimized
                  width={140}
                  height={96}
                  className="max-h-24 object-contain"
                  alt="Attachment preview"
                  src={attachment.url}
                />
              )}
              <a download={attachment.name} href={attachment.url}>
                {attachment.name} ↓
              </a>
              <button
                disabled={busy}
                type="button"
                className="text-link justify-self-start"
                onClick={() => attach(undefined)}
              >
                Remove attachment
              </button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="flex items-center gap-2">
            <label
              className="cursor-pointer p-2 focus-within:ring-2"
              title="PDF, JPG or PNG · 1 MB"
            >
              <Paperclip size={17} />
              <input
                disabled={busy}
                type="file"
                className="sr-only"
                aria-label="Attach file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  if (
                    !["image/png", "image/jpeg", "application/pdf"].includes(
                      file.type,
                    ) ||
                    file.size > 1000000
                  )
                    return fail(
                      "Choose a PDF, PNG or JPG up to 1 MB and retry.",
                    );
                  const reader = new FileReader();
                  wait(true);
                  reader.onloadend = () => {
                    wait(false);
                    if (!reader.result)
                      return fail("Could not read file. Please retry.");
                    if (!draft && !attachment) review(draftRevision);
                    attach({ name: file.name, url: String(reader.result) });
                    fail("");
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            <textarea
              className="control flex-1"
              rows={2}
              maxLength={4000}
              aria-label="Reply"
              placeholder="Type your response…"
              value={draft}
              onChange={(e) => {
                if (!draft && !attachment) review(draftRevision);
                set(e.target.value);
              }}
            />
            <button
              aria-label={
                preview ? "Send sample reply" : shared ? "Send" : "Save locally"
              }
              className="primary"
              disabled={changed || busy || (!draft.trim() && !attachment)}
            >
              <Send size={16} />
              {chatId && <span>Send</span>}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
