import { includePreviewHistory } from "./previewHistory";
import { restoreGrant } from "./creditRestoration";
import { accounts, reasons } from "./accounts";
import {
  supportAdmin,
  checkRef,
  referenceText,
  timeLabel,
  type Desk,
} from "./desk";
import { topics, type Topic } from "./supportTopics";
import type { ThreadMsg, TicketItem } from "./ticketsStore";

const storageKey = "glc:preview-chats:v1";
export const previewAgent = "Demo agent";
export const previewAgents=[previewAgent,"Asha Rao","Kiran Shah","Meera Patel",supportAdmin];

export function restorePreview(desk: Desk) {
  const stored = sessionStorage.getItem(storageKey);
  if (stored) {
    const { chats, tickets, restorations = [] } = JSON.parse(stored);
    return includePreviewHistory({
      ...desk,
      chats: (chats as Desk["chats"]).map((chat) => ({
        ...chat,
        opened:
          chat.opened ||
          desk.chats.find((c) => c.id === chat.id)?.opened ||
          Date.now(),
      })),
      tickets,
      restorations,
    });
  }
  return includePreviewHistory(desk);
}

type Fields = {
  account?: string;
  caseId?:string;category?:string;
  text?: string;
  attachment?: ThreadMsg["attachment"];
  topic?: Topic;
  owner?: string;
  previousOwner?: string;
  latest?: string;
  reference?: string;
  reason?: string;
  issue?: string;
  investigation?: string;
  delay?: string;
  priority?: string;
  followUp?: number;
  fulfill?: boolean;
  again?: boolean;
};

// Never send a sample action to the authenticated desk or a customer.
export function previewAction(
  desk: Desk,
  action: string,
  id: string,
  fields: Fields, legacy:TicketItem[]=[],
) {
  const next = structuredClone(desk);
  if (action === "restoreCredits") {
    if (
      desk.version !== -1 ||
      desk.agent ||
      process.env.NEXT_PUBLIC_GLC_ADMIN === "1"
    )
      throw Error("Executive preview required.");
    // Legacy preview tickets live in the browser queue rather than the chat store.
    const error = restoreGrant(next, id, fields, previewAgent,legacy);
    if (error) throw Error(error);
    return persistPreview(next);
  }
  const chat = next.chats.find((c) => c.id === id);
  if (!chat?.sample || desk.version !== -1 || desk.agent)
    throw Error("Select a sample chat.");
  const admin = process.env.NEXT_PUBLIC_GLC_ADMIN === "1";
  if (!admin && (
    (action === "assign" && (chat.owner || fields.owner !== previewAgent)) ||
    (action === "raise" && fields.owner && fields.owner !== (chat.owner || previewAgent))
  )) throw Error("Only a support admin can change ownership.");
  const ticket = next.tickets.find((t) => t.chatId === id);
  const now = Date.now();
  const text = fields.text?.trim() || "";
  const reference = fields.reference?.trim().toUpperCase() || "";
  const add = (
    text: string,
    kind?: ThreadMsg["kind"],
    attachment?: ThreadMsg["attachment"],
  ) =>
    chat.messages.push({
      id: crypto.randomUUID(),
      sender: "agent",
      author: previewAgent,
      time: timeLabel(now),
      at: now,
      text,
      kind,
      attachment,
    });
  const future = () => {
    if (!fields.followUp || fields.followUp <= now)
      throw Error("Choose a future customer update time.");
    return fields.followUp;
  };

  if (chat.closed && action !== "reopen") throw Error("Reopen the chat first.");
  switch (action) {
    case "reply": {
      if (!text && !fields.attachment) throw Error("Enter a reply.");
      chat.owner ||= previewAgent;
      chat.respondedBy ??= previewAgent;
      chat.firstReply ??= now;
      if (ticket && fields.fulfill) {
        const last = ticket.commitments?.at(-1);
        if (last) last.done = now;
        ticket.followUp = future();
        ticket.commitments?.push({ due: ticket.followUp });
        add(
          text + "\nNext update by " + timeLabel(ticket.followUp) + ".",
          "update",
          fields.attachment,
        );
      } else add(text, undefined, fields.attachment);
      if (ticket) ticket.lastReply = timeLabel(now);
      break;
    }
    case "raise": {
      if (ticket) throw Error("This conversation already has a ticket.");
      if (!chat.firstReply) throw Error("Reply before raising a ticket.");
      const { reason, issue, investigation, delay } = fields;
      if (
        !reason ||
        !reasons[chat.topic].includes(reason) ||
        !issue?.trim() ||
        !investigation?.trim() ||
        !delay?.trim()
      )
        throw Error("Complete the issue, investigation and reason for delay.");
      const error = checkRef(chat.account, chat.topic, reference, true);
      if (error) throw Error(error);
      chat.owner = fields.owner || chat.owner || previewAgent;
      chat.reference = reference;
      const account = accounts.find((a) => a.id === chat.account)!;
      const due = future();
      const priority = fields.priority === "Urgent" ? "Urgent" : "Normal";
      const sample: TicketItem = {
        id: "TKT-DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
        chatId: id,
        creator: previewAgent,
        owner: chat.owner,
        topic: chat.topic,
        issue,
        reason,
        investigation,
        delay,
        reference,
        priority,
        followUp: due,
        commitments: [{ due }],
        opened: now,
        updated: now,
        deadlines: [
          { at: now, due: now + (priority === "Urgent" ? 4 : 24) * 3600000 },
        ],
        createdAt: timeLabel(now),
        stage: "open",
        status: "Open",
        statusVariant: "info",
        origin: "Support chat",
        originType: "chat",
        roleLabel: account.role,
        tier: account.role,
        submitter: account.name,
        submitterId: "ID: " + account.id,
        submitterInitials: account.name[0],
        submitterEmail: "",
        category: "ops",
        slaRisk: false,
        txnId: "",
        creditsBalance: 0,
        creditsToGrant: 0,
        metric1Label: topics[chat.topic].reference,
        metric1Value: reference,
        suggestedReplies: [],
        action1: "",
        action2: "",
        messages: [],
        activityLog: [
          {
            id: crypto.randomUUID(),
            title: "Raised from sample chat",
            meta: timeLabel(now),
          },
        ],
      };
      next.tickets.unshift(sample);
      break;
    }
    case "share":
      if (!ticket || (ticket.sharedAt && !fields.again))
        throw Error("Check the ticket reference.");
      if (!ticket.followUp || ticket.followUp <= now) {
        ticket.followUp = future();
        ticket.commitments?.push({ due: ticket.followUp });
      }
      add(referenceText(ticket), "reference");
      ticket.sharedAt = now;
      ticket.activityLog.unshift({
        id: crypto.randomUUID(),
        title: "Reference posted in sample chat",
        meta: timeLabel(now),
      });
      break;
    case "assign":
      if (
        fields.previousOwner !== undefined &&
        fields.previousOwner !== chat.owner
      )
        throw Error("The chat owner changed. Review the assignment.");
      (chat.transfers??=[]).push({from:chat.owner,to:fields.owner||"",at:now,reason:fields.reason});
      chat.owner = fields.owner || "";
      ticket?.activityLog.unshift({
        id: crypto.randomUUID(),
        title: "Assigned",
        meta: (chat.owner || "Unassigned") + " · " + timeLabel(now),
      });
      break;
    case "topic":
      if (!fields.topic || ticket)
        throw Error("Choose a support area before raising a ticket.");
      chat.topic = fields.topic;
      chat.reference = "";
      break;
    case "attach": {
      const error = checkRef(chat.account, chat.topic, reference, true);
      if (error) throw Error(error);
      chat.reference = reference;
      break;
    }
    case "resolveTicket":
      if (!ticket?.sharedAt || ticket.stage === "closed" || !text || text.length > 4000)
        throw Error("Share the ticket reference and enter a resolution of up to 4,000 characters.");
      if (fields.latest !== chat.messages.at(-1)?.id)
        throw Error("Review the latest message before resolving.");
      ticket.stage = "closed";
      ticket.status = "Closed";
      ticket.statusVariant = "success";
      ticket.closedAt = now;
      ticket.outcome = "Resolved";
      ticket.resolvedBy = previewAgent;
      (ticket.closures ??= []).push(now);
      ticket.lastReply = timeLabel(now);
      ticket.activityLog.unshift({ id: crypto.randomUUID(), title: "Resolved in chat", meta: timeLabel(now) });
      chat.closed = now;
      chat.outcome = text;
      chat.resolvedBy = previewAgent;
      add(text, "resolution");
      break;
    case "resolve":
      if (!chat.firstReply || ticket || !text)
        throw Error("Reply first and enter a resolution.");
      chat.closed = now;
      chat.outcome = text;
      chat.resolvedBy = previewAgent;
      add(text, "resolution");
      break;
    case "reopen":
      if (ticket) {
        ticket.stage = "open";
        ticket.status = "Reopened";
        ticket.statusVariant = "pending";
        delete ticket.closedAt;
        delete ticket.outcome;
        delete ticket.resolvedBy;
        (ticket.reopens ??= []).push(now);
      }
      chat.closed = undefined;
      chat.reopened = now;
      chat.owner ||= previewAgent;
      chat.outcome = undefined;
      add("Conversation reopened.");
      break;
    default:
      throw Error("This action requires a signed-in support agent.");
  }
  if (ticket) {
    ticket.updated = now;
    ticket.owner = chat.owner;
  }
  return persistPreview(next);
}

function persistPreview(next: Desk) {
  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        chats: next.chats,
        tickets: next.tickets,
        restorations: next.restorations,
      }),
    );
  } catch {
    throw Error(
      "Could not save this preview. Check browser storage or remove the attachment.",
    );
  }
  return next;
}
