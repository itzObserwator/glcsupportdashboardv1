import type { TicketItem } from "./ticketsStore";

export const topics = {
  general: {
    label: "General support",
    queue: "Support",
    desc: "Account or other enquiry",
    reference: "Case reference",
    guide: "Check account identity and record the requested outcome.",
    reply:
      "Could you share the account reference and the details of your request?",
  },
  field: {
    label: "Field collections",
    queue: "Field operations",
    desc: "Payment links and collections",
    reference: "Payment link ID or UTR",
    guide:
      "Compare the collection link, paid amount and bank status. Refer unmatched payments to collections.",
    reply:
      "Please share the collection link ID, payment amount and receipt reference.",
  },
  credits: {
    label: "Agent credits",
    queue: "Agent rewards",
    desc: "Approval, referral rewards and commission",
    reference: "Reward event or sale ID",
    guide:
      "Match the agent and property to a verified event. Check the wallet for a previous award before escalating a missing credit.",
    reply:
      "Please share the agent ID and the land, purchase or referral ID so I can check the reward history.",
  },
  maintenance: {
    label: "Maintenance payments",
    queue: "Maintenance billing",
    desc: "Dues, receipts and payment reconciliation",
    reference: "Invoice ID or payment UTR",
    guide:
      "Match the plot, billing period and invoice amount to the receipt. Check for a pending or duplicate payment before requesting another payment.",
    reply:
      "Please share the plot ID, billing period, amount paid and receipt number or UTR so I can check your maintenance payment.",
  },
  land: {
    label: "Farmlands",
    queue: "Land operations",
    desc: "Listings, ownership and document access",
    reference: "Farmland or listing ID",
    guide:
      "Verify the plot, owner and listing stage. Check document access and record the exact correction or missing document for land operations.",
    reply:
      "Please share the farmland ID and which listing detail or document you need help with.",
  },
  subscription: {
    label: "Subscriptions",
    queue: "Subscription billing",
    desc: "Activation, renewals and cancellations",
    reference: "Subscription ID or payment UTR",
    guide:
      "Compare the plan, renewal date and payment status with account access. Check for duplicate charges and record any requested cancellation.",
    reply:
      "Please share your plan name, subscription ID and the payment reference if you were charged. I’ll check the activation or renewal status.",
  },
  certified: {
    label: "GLC certified farmlands",
    queue: "GLC verification",
    desc: "Certification status and verification",
    reference: "Application or certificate ID",
    guide:
      "Match the certificate to the property and official review record. Check missing documents or expiry. Refer mismatches to GLC verification before confirming certification.",
    reply:
      "Please share the farmland ID and certificate or application number so I can check the GLC verification record.",
  },
} as const;
export type Topic = keyof typeof topics;
export const topicKeys = Object.keys(topics) as Topic[];
export function ticketTopic(ticket: TicketItem): Topic | undefined {
  if (ticket.topic) return ticket.topic;
  if (ticket.resolutionType === "field_payment") return "field";
  switch (ticket.resolutionType) {
    case "agent_farmland_credits":
    case "agent_payout":
      return "credits";
    case "subscription_credit":
      return "subscription";
    case "doc_refund":
      return "land";
  }
}
export const rewards = [
  "250 credits · GLC approves sourced land",
  "500 credits · Referred buyer purchases the selected property",
  "300 credits · Referred agent’s first approved land submission",
];
