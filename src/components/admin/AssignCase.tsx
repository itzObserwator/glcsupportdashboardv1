"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { errorMessage, teams, type Chat } from "@/lib/desk";
import { act, useDesk } from "@/lib/deskClient";
import { topics, type Topic } from "@/lib/supportTopics";
import { due, useClock } from "@/lib/workspace";
import { useTickets, updateTicket, type TicketItem } from "@/lib/ticketsStore";

type Case = {
  id: string;
  name?: string;
  topic: Topic;
  issue?: string;
  owner: string;
  chat?: Chat;
  ticket?: TicketItem;
};

export function assignmentLabel(owner: string, chat: boolean) {
  const action = owner ? "Reassign" : "Assign";
  return chat ? action + " chat" : action;
}

export function AssignCase({
  item,
  current,
  close,
  notify,
}: {
  item: Case;
  current?: Case;
  close: () => void;
  notify?: (s: string) => void;
}) {
  const desk = useDesk();
  const title = item.chat ? assignmentLabel(item.owner, true) : "Assign case";
  const executives = desk.agents.filter((name) => name !== "Support lead");
  const ownerDeactivated =
    !!item.owner &&
    item.owner !== "Support lead" &&
    !teams.includes(item.owner) &&
    !executives.includes(item.owner);
  const tickets = useTickets();
  const now = useClock();
  const linked = new Set(tickets.map((t) => t.chatId));
  function workload(name: string) {
    const open = tickets.filter(
      (t) => t.owner === name && t.stage !== "closed",
    );
    const chats = desk.chats.filter(
      (c) => !c.closed && c.owner === name && !linked.has(c.id),
    );
    const count = open.length + chats.length;
    return (
      count +
      (count === 1 ? " case" : " cases") +
      " · " +
      open.filter((t) => due(t) <= now).length +
      " overdue"
    );
  }
  const [query, search]=useState("");
  const [owner, setOwner] = useState(item.owner);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const missingChat = desk.version !== -1 && !item.chat;
  const stale =
    !current ||
    current.owner !== item.owner ||
    current.chat?.id !== item.chat?.id ||
    current.ticket?.id !== item.ticket?.id ||
    current.chat?.closed !== item.chat?.closed;
  async function save() {
    if (busy || stale || missingChat || owner === item.owner) return;
    setBusy(true);
    try {
      if (item.chat)
        await act("assign", item.chat.id, { owner, previousOwner: item.owner });
      else if (desk.version === -1 && item.ticket) {
        if (!updateTicket(item.id, (t) => ({ ...t, owner })))
          throw Error("Could not save the sample assignment.");
      } else
        throw Error("Open this ticket to review its missing conversation.");
      notify?.(
        item.id + " · " + (owner ? "Assigned to " + owner : "Unassigned"),
      );
      close();
    } catch (e) {
      fail(errorMessage(e));
      setBusy(false);
    }
  }
  return (
    <Modal
      title={title}
      open
      onClose={() => {
        if (!busy) close();
      }}
      maxWidthClass="max-w-[440px]"
    >
      <form
        className="stack p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="row between">
          <h2 className="section-title">{title}</h2>
          <button
            aria-label="Close"
            type="button"
            disabled={busy}
            onClick={close}
            className="grid size-8 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>
        <strong>
          {item.name} · {topics[item.topic].label}
        </strong>
        <p className="text-sm break-words line-clamp-3">{item.issue}</p>
        <small>
          Current owner · {item.owner || "Unassigned"}
          {ownerDeactivated ? " (deactivated)" : ""}
        </small>
        {ownerDeactivated && (
          <small className="text-[#b42318]">
            Current owner is deactivated — select an active executive or team to
            reassign.
          </small>
        )}
        <label>Find executive<input className="control" type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Search by name"/></label>
        <label>
          {item.chat ? "Assign to" : "New owner"}
          <select
            className="control"
            disabled={busy || missingChat}
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="">Unassigned</option>
            {ownerDeactivated && (
              <option value={item.owner} disabled>
                {item.owner} (deactivated)
              </option>
            )}
            <optgroup label="Support executives">
              {executives
                .filter(
                  (n) =>
                    n === owner ||
                    n.toLowerCase().includes(query.trim().toLowerCase()),
                )
                .map((name) => (
                  <option key={name} value={name}>
                    {name} · {workload(name)}
                  </option>
                ))}
            </optgroup>
            {executives.length > 0 &&
              query.trim() &&
              !executives.some((n) =>
                n.toLowerCase().includes(query.trim().toLowerCase()),
              ) && (
                <option disabled value="__none__">
                  No matching executive
                </option>
              )}
            {desk.lead && (!item.chat || item.owner === "Support lead") && (
              <option disabled={!!item.chat}>Support lead</option>
            )}
            <optgroup label="Teams">
              {teams.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </optgroup>
          </select>
        </label>
        {desk.lead && !executives.length && (
          <Link href="/admin" className="text-link">
            Add a support executive in Team &amp; access →
          </Link>
        )}
        {desk.version === -1 && (
          <small>Sample ownership is shared across local ports in this browser. Messages stay in this tab.</small>
        )}
        {item.ticket && item.chat && (
          <small>
            This changes the owner of both the ticket and its conversation.
          </small>
        )}
        {(stale || missingChat || error || desk.error) && (
          <p role="alert">
            {missingChat
              ? "Open this ticket to review its missing conversation."
              : stale
                ? "The case changed. Close and review it again."
                : error || desk.error}
          </p>
        )}
        <button
          className="primary"
          disabled={
            stale || missingChat || busy || owner === item.owner || !!desk.error
          }
        >
          {busy ? "Saving…" : "Save assignment"}
        </button>
      </form>
    </Modal>
  );
}
