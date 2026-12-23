import type { Evidence } from "./accounts";
import { timeLabel, type Chat, type Desk } from "./desk";
import type { TicketItem, ThreadMsg } from "./ticketsStore";
import type { TransactionRecord } from "./transactionsStore";

const account = "CHAT-SL";
const name = "Samantha Luthra";
const owner = "Demo agent";

const payment = {
  userName: name,
  userId: account,
  userRole: "User",
  paymentMethod: "UPI",
  gateway: "Sample wallet",
  status: "Successful",
  creditsStatus: "Credited",
  creditsAwarded: true,
} as const;

export const previewPayments: TransactionRecord[] = [
  {
    ...payment,
    txnId: "TXN-SL-102",
    utr: "DEMO-SL-102",
    type: "Credit Purchase",
    amount: "₹999",
    creditsAmount: 20,
    timestamp: "17 Dec 2026 • 09:15 AM",
    creditedAt: "17 Dec 2026 • 09:16 AM",
    notes: "20 document credits added after the top-up.",
  },
  {
    ...payment,
    txnId: "TXN-SL-101",
    utr: "DEMO-SL-101",
    type: "Subscription",
    amount: "₹2,499",
    creditsAmount: 50,
    timestamp: "10 Dec 2026 • 10:00 AM",
    creditedAt: "10 Dec 2026 • 10:42 AM",
    linkedTicketId: "TKT-DEMO-SL-101",
    notes:
      "Pro plan renewal. A delayed wallet update completed after support reviewed the payment.",
  },
];

export const previewRecords: Evidence[] = [
  {
    account,
    topic: "subscription",
    id: "SUB-SL-101",
    title: "Pro plan · December renewal",
    refs: ["TXN-SL-101"],
    details: [
      "10 Dec 2026 – 9 Jan 2027",
      "50 document credits posted on 10 Dec 2026.",
    ],
  },
  {
    account,
    topic: "land",
    id: "LAND-SL-019",
    title: "GLC-SOS-19 · Farmland documents",
    details: [
      "Ownership verified on 3 Dec 2026.",
      "Access to the plot map restored on 18 Dec 2026.",
    ],
  },
];

const cases = [
  {
    day: 18,
    number: "102",
    topic: "land",
    reference: "LAND-SL-019",
    reason: "Document access",
    issue: "The plot map for GLC-SOS-19 won’t open.",
    reply:
      "I can see the plot on your account. I’ll check the map permissions.",
    investigation:
      "The ownership record was verified, but the map link had expired.",
    resolution:
      "I’ve refreshed the map link. You can open it under Farmland documents.",
  },
  {
    day: 10,
    number: "101",
    topic: "subscription",
    reference: "TXN-SL-101",
    reason: "Missing plan credits",
    issue: "I renewed Pro this morning. Why are my 50 credits missing?",
    reply: "Your renewal payment went through. I’ll check the wallet update.",
    investigation:
      "Payment was captured before the wallet had finished updating.",
    resolution:
      "Your 50 credits are now in the wallet. You can refresh the app to see them.",
  },
] as const;

// Merge by ID so saved preview changes survive reloads and older tabs gain the examples.
export function includePreviewHistory(desk: Desk) {
  if (desk.version !== -1 || desk.agent) return desk;
  for (const example of cases) {
    const {
      number,
      topic,
      reference,
      issue,
      investigation,
      resolution,
      reason,
    } = example;
    const id = "TKT-DEMO-SL-" + number,
      chatId = "CHAT-SL-" + number;
    const at = (minute: number) =>
      Date.UTC(2026, 11, example.day, 4, 30 + minute);
    const opened = at(12),
      closed = at(44);
    const message = (
      minute: number,
      sender: ThreadMsg["sender"],
      text: string,
      kind?: ThreadMsg["kind"],
    ): ThreadMsg => ({
      id: chatId + "-" + minute,
      at: at(minute),
      time: timeLabel(at(minute)),
      sender,
      author: sender === "user" ? name : owner,
      text,
      kind,
    });
    const messages = [
      message(5, "user", issue),
      message(7, "agent", example.reply),
      message(
        13,
        "agent",
        "I’ve raised " +
          id +
          " for further review. I’ll update you here within an hour.",
        "reference",
      ),
      message(44, "agent", resolution, "resolution"),
    ];
    const chat: Chat = {
      id: chatId,
      account,
      topic,
      reference,
      owner,
      sample: true,
      opened: at(5),
      firstReply: at(7),
      respondedBy:owner,
      closed,
      resolvedBy: owner,
      outcome: "Resolved",
      messages,
    };
    const prior=desk.chats.find(c=>c.id===chatId); if(!prior) desk.chats.push(chat); else prior.respondedBy ??= owner;
    if (desk.tickets.some((t) => t.id === id)) continue;
    const ticket: TicketItem = {
      id,
      chatId,
      creator: owner,
      owner,
      topic,
      reference,
      reason,
      issue,
      investigation,
      opened,
      createdAt: timeLabel(opened),
      updated: closed,
      closedAt: closed,
      sharedAt: at(13),
      resolvedBy: owner,
      outcome: "Resolved",
      stage: "closed",
      status: "Closed",
      statusVariant: "success",
      closures: [closed],
      resolvedOnTime: [true],
      priority: "Normal",
      origin: "Support chat",
      originType: "chat",
      tier: "User",
      roleLabel: "User",
      submitter: name,
      submitterId: "ID: " + account,
      submitterInitials: "SL",
      submitterEmail: "",
      category: "ops",
      slaRisk: false,
      txnId: topic === "subscription" ? reference : "",
      creditsBalance: 0,
      creditsToGrant: 0,
      metric1Label: "Reference",
      metric1Value: reference,
      suggestedReplies: [],
      action1: "",
      action2: "",
      messages: [],
      activityLog: [
        { id: id + "-closed", title: resolution, meta: timeLabel(closed) },
        {
          id: id + "-opened",
          title: "Raised from sample chat",
          meta: timeLabel(opened),
        },
      ],
    };
    desk.tickets.push(ticket);
  }
  return desk;
}
