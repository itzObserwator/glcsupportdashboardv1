"use client";

import Link from "next/link";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { Reopen } from "./Reopen";
import { confirmAction, promptAction } from "@/components/ui/ConfirmDialog";
import {
  errorMessage,
  previewMessage,
  ticketStatus,
  sameClaim,
  checkRef,
  teams,
  verification,
} from "@/lib/desk";
import { act, useDesk } from "@/lib/deskClient";
import { evidence, areas, accounts } from "@/lib/accounts";
import {
  profile,
  useRecord,
  accountId,
  log,
  stamp,
  remaining,
  useClock,
  priority,
} from "@/lib/workspace";
import { emptyReceipt, AccountContext } from "./AccountContext";
import { rewards, topics, type Topic } from "@/lib/supportTopics";
import { updateTicket, useTickets, type TicketItem } from "@/lib/ticketsStore";
import { useTransactions } from "@/lib/transactionsStore";

const field =
  "mt-1 block w-full min-w-0 rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800";
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
});

function CommissionGuide() {
  const [value, setValue] = useState("");
  const [source, setSource] = useState("split");
  const amount = Number(value);
  const total = Math.round(amount * 2) / 100;
  const sourcing = Math.round(amount / 2) / 100;
  return (
    <details className="mt-3 rounded-xl border border-blue-100 bg-white p-3">
      <summary className="cursor-pointer font-semibold text-[#1165a7]">
        Commission estimate
      </summary>
      <p className="my-2">
        Only completed sales with internal approval qualify. Check prior 2%
        commitments. Calculate each sold portion separately using its final
        price and unique sale ID.
      </p>
      <label>
        Buyer source
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className={field}
        >
          <option value="split">Two agents · proposed</option>
          <option value="same">Same agent · proposed</option>
          <option value="direct">GLC direct · confirmed</option>
        </select>
      </label>
      <label className="mt-2 block">
        Final sale or portion value (₹)
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="5000000"
          className={field}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      {amount > 0 && Number.isSafeInteger(Math.round(amount * 100)) && (
        <div
          className="my-2 rounded-lg bg-blue-50 p-2 text-slate-800"
          aria-live="polite"
        >
          {source === "split" && (
            <>
              <p>Sourcing · 0.5% · {money.format(sourcing)}</p>
              <p>
                Referral · 1.5% ·{" "}
                {money.format(Math.round((total - sourcing) * 100) / 100)}
              </p>
            </>
          )}
          <strong>
            {source === "direct"
              ? "Sourcing"
              : source === "same"
                ? "Single agent"
                : "Combined"}{" "}
            · 2% · {money.format(total)}
          </strong>
          <p>Gross estimate before deductions</p>
        </div>
      )}
      <p className="mt-2">
        Use the first verified referral for the purchased property. No sale
        means no commission or buyer reward. Escalate duplicate claims, joint
        sourcing, inactive referrals and cancellations for review. Never reverse
        a payout automatically.
      </p>
    </details>
  );
}

export function TopicGuide({ topic }: { topic: Topic }) {
  return (
    <div className="rounded-2xl bg-[#f2f8fd] p-4 text-xs leading-relaxed text-slate-600">
      <p className="mb-1 font-semibold text-[#1165a7]">{topics[topic].queue}</p>
      <p>{topics[topic].guide}</p>
      {topic === "credits" && (
        <>
          <h4 className="mt-3 font-semibold text-slate-800">
            Rewards · 1 credit = ₹1
          </h4>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {rewards.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="mt-2">Track credits separately from commission.</p>
          <CommissionGuide />
        </>
      )}
    </div>
  );
}

export function SupportReview({
  resolveRef,
  ticket,
  topic,
}: {
  resolveRef?: Ref<(text: string) => Promise<boolean>>;
  ticket: TicketItem;
  topic: Topic;
}) {
  const id = accountId(ticket),
    [user] = useRecord("profile", profile),
    now = useClock();
  const desk = useDesk(),
    shared = !!ticket.creator;
  const canAssign = process.env.NEXT_PUBLIC_GLC_ADMIN === "1" && (desk.lead || desk.version === -1);
  const pendingHandoff = !canAssign && !!ticket.destination && !ticket.accepted;
  const scope =
    (desk.agent || "local") +
    ":" +
    ticket.id +
    ":" +
    (ticket.reopens?.at(-1) || 0);
  const [note, setNote] = useRecord("note:" + scope, "");
  const chat = desk.chats.find((c) => c.id === ticket.chatId);
  const customer = chat?.messages.findLast((m) => m.sender === "user");
  const last = chat?.messages.at(-1);
  const priorRequest =
    last?.sender === "agent" && last.kind !== "reference" && last.text
      ? last
      : undefined;
  const [reviewedCustomer, confirmCustomer] = useState("");
  const [requestId, confirmRequest] = useState("");
  const [checks, mark] = useState<string[]>([]);
  const person = accounts.find((x) => x.id === id);
  const [draft, saveDraft] = useRecord<Record<string, string>>(
    "review:" + scope + ":" + topic + ":" + (ticket.revision || ""),
    {},
  );
  const reference = draft.reference ?? ticket.reference ?? "",
    event = draft.event ?? ticket.rewardEvent ?? "",
    action = pendingHandoff || (!canAssign && draft.action === "Escalated") ? "" : draft.action || "",
    team = draft.team || ticket.destination || topics[topic].queue,
    follow = draft.follow || "";
  const edit = (key: string) => (value: string) =>
    saveDraft({ ...draft, [key]: value });
  const setReference = edit("reference"),
    select = edit("event"),
    route = edit("team"),
    schedule = edit("follow");
  const [text, message] = useRecord("public:" + scope, ""),
    rejected = draft.rejected === "true",
    [busy, wait] = useState(false);
  const [notice, notify] = useState("");
  const [reviewed, acknowledge] = useRecord("reviewed:" + scope, "");
  const stale = !!(text || note) && reviewed !== (ticket.revision || "");
  const receiptKey = "receipt:" + scope + ":" + (ticket.revision || topic);
  const [comparison] = useRecord(receiptKey, emptyReceipt);
  const transactions = useTransactions(),
    tickets = useTickets();
  const ref = reference.trim().toUpperCase();
  const same = (value?: string) =>
    Boolean(ref && value?.trim().toUpperCase() === ref);
  const hits = transactions.filter((t) => same(t.txnId) || same(t.utr));
  const records = evidence.filter((r) => same(r.id) || r.refs?.some(same));
  const mine = hits.filter((t) => t.userId === id);
  const assets = records.filter((r) => r.account === id);
  const problem = checkRef(id, topic, ref,desk.version===-1);
  const related = tickets.filter(
    (t) =>
      t.id !== ticket.id &&
      accountId(t) === id &&
      t.stage !== "closed" &&
      sameClaim(id, t.reference, ref, desk.version === -1),
  );
  const closed = ticket.stage === "closed",
    escalate = action === "Escalated";
  const statusField = useRef<HTMLSelectElement>(null);
  useImperativeHandle(resolveRef, () => async (resolution: string) => {
    if (busy || closed) return false;
    if (pendingHandoff) throw Error("The receiving team must accept the handoff before resolving.");
    if (resolution && text && resolution !== text &&
        !(await confirmAction("Replace the existing customer message draft in Case details?", "Review resolution", "Replace draft")))
      return false;
    if (resolution && !message(resolution)) return false;
    if (resolution && !text && !note) acknowledge(ticket.revision || "");
    confirmRequest("");
    confirmCustomer("");
    if (!saveDraft({ ...draft, action: "Closed", rejected: "false" })) return false;
    requestAnimationFrame(() => {
      statusField.current?.focus({ preventScroll: true });
      statusField.current?.scrollIntoView({ block: "center" });
    });
    return true;
  });
  async function remote(op: string, data: object, reset = false) {
    wait(true);
    notify("");
    try {
      await act(op, ticket.chatId!, { version: ticket.updated, ...data });
      notify("Saved");
      if (reset) {
        confirmRequest("");
        confirmCustomer("");
        setNote("");
        saveDraft({});
        if ("send" in data && data.send) message("");
        mark([]);
      }
    } catch (e) {
      notify(errorMessage(e));
    } finally {
      wait(false);
    }
  }
  function update(title: string, changes: Partial<TicketItem>, message = "") {
    if (shared) {
      if (changes.status === "Reopened") void remote("reopen", {});
      else if (changes.accepted) void remote("review", { state: "Accept" });
      else if (changes.priority)
        void remote("review", {
          state: "Priority",
          priority: changes.priority,
        });
      else
        void remote("assign", {
          owner: changes.owner,
          previousOwner: ticket.owner || "",
        });
      return false;
    }
    const saved = updateTicket(ticket.id, (t) => ({
      ...t,
      ...changes,
      activityLog: log(t, title, message),
    }));
    if (saved) notify(title);
    return saved;
  }
  async function submit(submittedAt: number, send = false) {
    if (
      shared &&
      action === "Closed" &&
      (!customer || reviewedCustomer !== customer.id)
    )
      return notify("Review the latest customer message before closing.");
    if (
      shared &&
      action === "Awaiting customer" &&
      !send &&
      (!priorRequest || requestId !== priorRequest.id)
    )
      return notify(
        "Send a request to the customer or confirm an existing one.",
      );
    if (stale) return notify("Review the earlier drafts first.");
    if (shared && !send && (action === "Closed" || follow || escalate))
      return notify("Use Send update to communicate this change.");
    if (
      action === "Closed" &&
      !rejected &&
      (checks.length !== verification[topic].length ||
        (!ref && topic !== "general"))
    )
      return notify("Complete the evidence checks before closing.");
    if (!note.trim() || closed) return;
    if (!shared && ref && !rejected && problem) return notify(problem);
    if (escalate && shared && !desk.receivingTeams?.includes(team))
      return notify(
        "Select a team with another executive available to accept.",
      );
    if (escalate && (!follow || Date.parse(follow) <= submittedAt))
      return notify("Choose a future follow-up time.");
    if (action === "Closed" && !rejected && problem) return notify(problem);
    if (note.length > 4000)
      return notify("Shorten your note to 4,000 characters.");
    if (shared && action === "Closed" && !rejected && ticket.correction)
      return notify("Category approval is pending.");
    if (shared && problem && !rejected) return notify(problem);
    if (shared && related.length)
      return notify("Resolve the duplicate reference first.");
    if (
      shared &&
      action !== "Closed" &&
      (follow ||
        (send && (!ticket.followUp || ticket.followUp <= submittedAt))) &&
      !(Date.parse(follow) > submittedAt)
    )
      return notify("Set a future update before sending.");
    if (
      shared &&
      send &&
      (!text.trim() ||
        !(await confirmAction(
          (ticket.owner && ticket.owner !== desk.agent
            ? "Assigned to " + ticket.owner + " · "
            : "") +
            "Send to " +
            ticket.submitter +
            " · " +
            id +
            "?\n\n" +
            text +
            (follow && action !== "Closed"
              ? "\nNext update · " + stamp(Date.parse(follow))
              : ""),
          action === "Closed" ? "Send resolution and close" : "Send update",
          action === "Closed" ? "Send & close" : "Send update",
        )))
    )
      return;
    if (shared) {
      void remote(
        "review",
        {
          state: action,
          comparison,
          note,
          reference: ref,
          event,
          team,
          reviewedCustomer,
          requestId,
          followUp: action === "Closed" ? undefined : Date.parse(follow),
          text: send ? text : "",
          send,
          checks,
          rejected,
        },
        true,
      );
      return;
    }
    if (action === "Closed" && event && !ref && !rejected)
      return notify("Enter the reward event reference before closing.");
    if (action === "Closed" && !text.trim())
      return notify("Enter a resolution for the customer.");
    if (action === "Closed" && !(await confirmAction(
      text.trim(), "Post resolution and close this sample ticket?", "Resolve locally"
    ))) return;
    const changes: Partial<TicketItem> = {
      ...(action === "Closed" ? {
        messages: [...ticket.messages, {
          id: crypto.randomUUID(), sender: "agent" as const, author: user.name,
          at: submittedAt, time: stamp(submittedAt), kind: "resolution" as const,
          text: text.trim(),
        }],
        lastReply: stamp(submittedAt),
      } : {}),
      reference: ref,
      ...(action === "Closed" && !rejected
        ? { verifiedAt: submittedAt, verifiedBy: user.name, checks }
        : {}),
      rewardEvent: event,
      topic,
    };
    if (action)
      Object.assign(changes, {
        status: action,
        stage: action === "Closed" ? "closed" : "open",
        closedAt: action === "Closed" ? submittedAt : undefined,
        closures:
          action === "Closed"
            ? [...(ticket.closures || []), submittedAt]
            : ticket.closures,
        outcome:
          action === "Closed"
            ? rejected
              ? "Unverified / rejected"
              : "Resolved"
            : undefined,
        statusVariant:
          action === "Closed" ? "success" : escalate ? "urgent" : "pending",
        destination: escalate ? team : undefined,
        accepted: false,
      });
    if (escalate) {
      changes.followUp = Date.parse(follow);
      changes.owner = team;
    }
    if (
      !update(
        action || "Note saved",
        changes,
        [escalate ? team + " · " + follow : "", ref, event, note]
          .filter(Boolean)
          .join(" · "),
      )
    )
      return;
    setNote("");
    if (action === "Closed") message("");
    saveDraft({});
  }
  return (
    <div className="stack">
      <div className="row between">
        <h2>{topics[topic].label}</h2>
        <span className="tag">{ticketStatus(ticket, chat)}</span>
      </div>
      <p>{ticket.issue}</p>
      {stale && (
        <div className="detail warn" role="alert">
          The category changed. Check the saved customer message and private
          note against this category before submitting.
          <button
            className="text-link"
            onClick={() => acknowledge(ticket.revision || "")}
          >
            I reviewed both drafts
          </button>
        </div>
      )}
      {shared && !closed && desk.agents.length < 2 && (
        <p>
          Moving a specialist case to General requires a second reviewer.{" "}
          <Link className="text-link" href="/admin">
            Add a reviewer
          </Link>{" "}
          or restore the previous category.
        </p>
      )}
      {ticket.comparison && (
        <p>
          Saved comparison · {ticket.comparison.record} ·{" "}
          {ticket.comparison.receipt} · ₹{ticket.comparison.amount} ·{" "}
          {ticket.comparison.date} · {ticket.comparison.exception || "Matched"}
        </p>
      )}
      {!closed && Object.keys(draft).length > 0 && (
        <button
          className="text-link"
          onClick={() => {
            saveDraft({});
            mark([]);
          }}
        >
          Reset review fields to saved ticket
        </button>
      )}
      <small>
        {shared ? "Shared customer chat" : "Sample · local changes only"} ·{" "}
        {ticket.outcome}
      </small>
      {shared && !closed && person && (
        <label>
          Reclassify support area
          <select
            className="control"
            value={topic}
            disabled={busy}
            onChange={async (e) => {
              const nextTopic = e.target.value;
              if (
                nextTopic === "general" &&
                desk.agents.length < 2 &&
                !(await confirmAction(
                  "No second reviewer is available. Verified closure will be blocked until another agent approves or you restore the category. Continue?",
                  "Reclassify to General support",
                  "Continue",
                ))
              )
                return;
              const reasonNote = await promptAction({
                title: "Reclassify support area",
                message:
                  "Explain the change to " +
                  topics[nextTopic as Topic].label +
                  ". Linked evidence and checks will reset.",
                inputLabel: "Reason for change",
                inputPlaceholder: "Why does this case belong in this area?",
                inputRequired: true,
                confirmLabel: "Reclassify",
              });
              if (reasonNote?.trim())
                void remote("topic", { topic: nextTopic, note: reasonNote });
              else notify("Reclassification cancelled.");
            }}
          >
            {areas(person.role).map((k) => (
              <option key={k} value={k}>
                {topics[k].label}
              </option>
            ))}
          </select>
        </label>
      )}
      {ticket.correction && (
        <div className="detail warn">
          Previous evidence · {topics[ticket.correction.topic].label} ·{" "}
          {ticket.correction.reference || "None linked"}
          <p>{ticket.correction.reason}</p>Verified closure needs another
          agent’s approval.
          {!closed && (
            <button
              className="text-link"
              onClick={() =>
                remote("topic", {
                  topic: ticket.correction!.topic,
                  note: "Restore previous category and evidence",
                })
              }
            >
              Restore previous category and evidence
            </button>
          )}
          {ticket.correction.by !== desk.agent && !closed && (
            <button
              className="secondary"
              onClick={async () => {
                if (
                  await confirmAction(
                    "Confirm that this enquiry requires general support only?",
                    "Approve category correction",
                    "Approve",
                  )
                )
                  void remote("approveCorrection", {});
              }}
            >
              Approve category correction
            </button>
          )}
        </div>
      )}
      {ticket.verifiedAt && (
        <small>
          Manually checked by {ticket.verifiedBy} · {stamp(ticket.verifiedAt)} ·{" "}
          {ticket.checks?.join(" · ")}
        </small>
      )}
      {shared && (
        <div className="detail">
          <strong>Raised by {ticket.creator}</strong>
          {ticket.investigation}
          <small>Delay · {ticket.delay}</small>
          {ticket.followUp && (
            <strong>
              Customer update {ticket.followUp <= now ? "overdue" : "due"} ·{" "}
              {stamp(ticket.followUp)}
            </strong>
          )}
          {!ticket.sharedAt && (
            <Link
              className="text-link"
              href={"/conversations?id=" + ticket.chatId}
            >
              Send reference in conversation →
            </Link>
          )}
          {ticket.outcome}
        </div>
      )}
      <small>
        {ticket.reason} · {remaining(ticket, now)}
      </small>
      {!closed && (
        <>
          {canAssign ? (
            <label>
              Assigned to
              <select
                className="control"
                value={ticket.owner || ""}
                onChange={async (e) => {
                  const nextOwner = e.target.value;
                  if (
                    !ticket.owner ||
                    (await confirmAction(
                      "Transfer from " +
                        ticket.owner +
                        " to " +
                        (nextOwner || "Unassigned") +
                        "?",
                      "Transfer ticket",
                      "Transfer",
                    ))
                  )
                    update(
                      "Owner changed",
                      { owner: nextOwner },
                      nextOwner || "Unassigned",
                    );
                }}
              >
                <option value="">Unassigned</option>
                {Array.from(new Set([...desk.agents, ...teams, ticket.owner]))
                  .filter(Boolean)
                  .map((s) => (
                    <option key={s}>{s}</option>
                  ))}
              </select>
            </label>
          ) : (
            <div>Assigned to<strong className="block">{ticket.owner || "Unassigned"}</strong></div>
          )}
          <label>
            Priority
            <select
              className="control"
              value={priority(ticket)}
              onChange={(e) =>
                update(
                  "Priority changed",
                  { priority: e.target.value },
                  e.target.value,
                )
              }
            >
              <option>Normal</option>
              <option>Urgent</option>
            </select>
          </label>
          {ticket.destination && (
            <div className="detail">
              {ticket.destination} ·{" "}
              {ticket.followUp && "Follow up " + stamp(ticket.followUp) + " · "}
              {ticket.accepted ? "Accepted" : "Awaiting acknowledgement"} ·
              {pendingHandoff ? "The receiving team must accept before changing status." : "Choose In review to end this handoff."}
              {!ticket.accepted &&
                shared &&
                desk.team === ticket.destination &&
                desk.agent !== ticket.escalatedBy && (
                  <button
                    className="secondary"
                    onClick={() =>
                      update(
                        "Handoff accepted",
                        { accepted: true, owner: user.name },
                        ticket.destination,
                      )
                    }
                  >
                    Accept handoff
                  </button>
                )}
            </div>
          )}
        </>
      )}
      <AccountContext
        id={id}
        caseId={ticket.id}
        topic={topic}
        scope={shared ? receiptKey : undefined}
      />
      <TopicGuide topic={topic} />
      {topic === "credits" && (
        <label>
          Reward or commission event
          <select
            className="control"
            disabled={closed}
            value={event}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">General credit enquiry</option>
            {[...rewards, "Sale commission", "Dispute or reversal"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        {topics[topic].reference}
        <input
          className="control"
          disabled={closed}
          value={reference}
          onChange={(e) => {
            mark([]);
            setReference(e.target.value);
          }}
        />
      </label>
      {ref && (
        <div className="detail" role="status">
          {problem ||
            "Sample record matches this account and support area. External verification unavailable."}
          {mine.map((t) => (
            <Link key={t.txnId} href={"/transactions/" + t.txnId}>
              {t.type} · {t.amount} · {t.status} →
            </Link>
          ))}
          {assets.map((r) => (
            <span key={r.id}>{r.title}</span>
          ))}
        </div>
      )}
      {related.map((t) => (
        <Link key={t.id} className="detail warn" href={"/tickets/" + t.id}>
          Check for duplicate requests · {t.id} · {t.status}
        </Link>
      ))}
      {closed && shared ? (
        <Reopen id={ticket.chatId!} ticket={ticket.id} />
      ) : closed ? (
        <button
          className="secondary"
          onClick={() =>
            update("Ticket reopened", {
              reopens: [...(ticket.reopens || []), Date.now()],
              stage: "open",
              status: "Reopened",
              statusVariant: "pending",
              closedAt: undefined,
              deadline:
                Date.now() + (priority(ticket) === "Urgent" ? 4 : 24) * 3600000,
            })
          }
        >
          Reopen Ticket
        </button>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(
              Date.now(),
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute("name") ===
                "send",
            );
          }}
        >
          <label>
            Case status
            <select
              className="control"
              ref={statusField}
              value={action}
              onChange={(e) => {
                confirmRequest("");
                confirmCustomer("");
                saveDraft({
                  ...draft,
                  action: e.target.value,
                  rejected: "false",
                });
              }}
            >
              <option value="">Keep {ticket.status}</option>
              {!pendingHandoff && ["In review", "Awaiting customer", "Escalated", "Closed"].filter(s => canAssign || s !== "Escalated").map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
          </label>
          {escalate && (
            <>
              <label>
                Receiving team
                <select
                  className="control"
                  required
                  value={
                    shared && !desk.receivingTeams?.includes(team) ? "" : team
                  }
                  onChange={(e) => route(e.target.value)}
                >
                  <option disabled value="">
                    Choose a receiving team
                  </option>
                  {teams.map((name) => {
                    const unavailable =
                      shared && !desk.receivingTeams?.includes(name);
                    return (
                      <option key={name} value={name} disabled={unavailable}>
                        {name}
                        {unavailable ? " · No other executive" : ""}
                      </option>
                    );
                  })}
                </select>
              </label>
            </>
          )}
          {(escalate || (shared && action !== "Closed")) && (
            <>
              <label>
                Follow-up deadline · local time
                <input
                  className="control"
                  type="datetime-local"
                  required={escalate}
                  value={follow}
                  onChange={(e) => schedule(e.target.value)}
                />
              </label>
            </>
          )}
          {shared && action === "Awaiting customer" && (
            <div className="detail">
              {priorRequest ? (
                <>
                  <p>Last public message · {priorRequest.text}</p>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={requestId === priorRequest.id}
                      onChange={(e) =>
                        confirmRequest(e.target.checked ? priorRequest.id : "")
                      }
                    />
                    This message asks the customer for information
                  </label>
                </>
              ) : (
                <p>
                  Send a public request for the information you need before
                  marking this case as waiting.
                </p>
              )}
            </div>
          )}
          {shared && action === "Closed" && customer && (
            <div className="detail">
              <strong>Latest customer message · {customer.time}</strong>
              <p>{previewMessage(customer)}</p>
              {customer.attachment && (
                <a
                  className="text-link"
                  download={customer.attachment.name}
                  href={customer.attachment.url}
                >
                  Review{" "}
                  {customer.attachment.originalName || customer.attachment.name}{" "}
                  ↓
                </a>
              )}
              {reviewedCustomer && reviewedCustomer !== customer.id && (
                <p role="alert">
                  New customer message. Check your resolution again.
                </p>
              )}
              <label className="inline-check">
                <input
                  type="checkbox"
                  checked={reviewedCustomer === customer.id}
                  onChange={(e) =>
                    confirmCustomer(e.target.checked ? customer.id : "")
                  }
                />
                I reviewed the latest customer message and any attachments
              </label>
            </div>
          )}
          {action === "Closed" && (
            <label>
              Resolution outcome
              <select
                className="control"
                value={rejected ? "reject" : "verify"}
                onChange={(e) =>
                  edit("rejected")(String(e.target.value === "reject"))
                }
              >
                <option value="verify">Verified resolution</option>
                <option value="reject">Unverified or rejected claim</option>
              </select>
            </label>
          )}
          {action === "Closed" && !rejected && (
            <fieldset className="detail">
              <legend>Verify evidence · {ref || "No linked record"}</legend>
              {verification[topic].map((k) => (
                <label key={k} className="inline-check">
                  <input
                    type="checkbox"
                    checked={checks.includes(k)}
                    onChange={(e) =>
                      mark(
                        e.target.checked
                          ? [...checks, k]
                          : checks.filter((x) => x !== k),
                      )
                    }
                  />{" "}
                  <span>{k}</span>
                </label>
              ))}
            </fieldset>
          )}
          {(shared || action === "Closed") && (
            <label className="detail">
              {shared ? "Public" : "Sample chat"} · {ticket.submitter} · {id} ·{" "}
              {action === "Closed"
                ? "Customer resolution"
                : escalate || follow
                  ? "Customer update (required)"
                  : "Customer update (optional)"}
              <textarea
                className="control"
                readOnly={busy}
                placeholder={shared ? "Visible in the customer chat" : "Write the resolution for the sample chat"}
                maxLength={4000}
                required={action === "Closed" || escalate || !!follow}
                value={text}
                onChange={(e) => {
                  if (!note && !text) acknowledge(ticket.revision || "");
                  message(e.target.value);
                }}
              />
              <small>{text.length}/4,000</small>
            </label>
          )}
          <label>
            Private · {escalate ? "Escalation reason" : "Internal note"}{" "}
            (required) · {note.length}/4,000
            <textarea
              className="control"
              rows={3}
              maxLength={4000}
              value={note}
              onChange={(e) => {
                if (!note && !text) acknowledge(ticket.revision || "");
                setNote(e.target.value);
              }}
              readOnly={busy}
              placeholder="Record evidence or next steps"
              required
            />
          </label>
          {shared && action !== "Closed" && (
            <small>
              Drafts saved on this device. Replies keep the current deadline.
              Enter a new time to complete and replace the current commitment.
            </small>
          )}
          {(!shared || (action !== "Closed" && !escalate && !follow)) && (
            <button
              className="secondary"
              disabled={
                stale ||
                busy ||
                !note.trim() ||
                (action === "Closed" && !text.trim()) ||
                (shared &&
                  action === "Awaiting customer" &&
                  requestId !== priorRequest?.id)
              }
            >
              {shared
                ? "Save internal changes"
                : action === "Closed"
                  ? "Save resolution and close locally"
                  : "Save locally"}
            </button>
          )}
          {shared && (
            <small role="status">
              {!ticket.sharedAt
                ? "Share the reference before sending updates."
                : !note.trim()
                  ? "Add a private note to save or send."
                  : !text.trim()
                    ? "Enter customer-facing text to send an update."
                    : ""}
            </small>
          )}
          {shared && (
            <button
              name="send"
              className="primary"
              disabled={
                busy ||
                stale ||
                (action === "Closed" && reviewedCustomer !== customer?.id) ||
                !ticket.sharedAt ||
                !text.trim() ||
                !note.trim()
              }
            >
              {action === "Closed"
                ? "Send resolution and close"
                : "Send update to " + ticket.submitter}
            </button>
          )}
        </form>
      )}
      <small role="status">{notice}</small>
    </div>
  );
}
