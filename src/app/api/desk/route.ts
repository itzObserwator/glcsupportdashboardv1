import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
  rmdirSync,
} from "node:fs";
import { randomUUID, randomBytes } from "node:crypto";
import { restoreGrant, type CreditRestoration } from "@/lib/creditRestoration";
import { adminHost, load, status, digest } from "@/lib/sessionServer";
import { initialThreads } from "@/lib/chats";
import { accounts, areas, reasons, evidence } from "@/lib/accounts";
import { topics, type Topic } from "@/lib/supportTopics";
import {
  supportAdmin,
  checkRef,
  sameClaim,
  verification,
  referenceText,
  teams,
  timeLabel,
  type Chat,
} from "@/lib/desk";
import type { TicketItem, ThreadMsg } from "@/lib/ticketsStore";

type State = {
  restorations?: CreditRestoration[];
  version: number;
  chats: Chat[];
  tickets: TicketItem[];
  links: Record<string, { account: string; expires: number }>;
};
const root = process.env.GLC_DESK_DIR || ".glc";
const file = root + "/desk.json";
const defaults: Record<string, Topic> = {
  suresh: "credits",
  arjun: "land",
  samantha: "maintenance",
  david: "subscription",
};
function read(): State {
  if (existsSync(file)) {
    const data: State = JSON.parse(readFileSync(file, "utf8"));
    // Repair legacy linked tickets where a reply claimed only the chat.
    const owners = new Map(data.chats.map((c) => [c.id, c.owner]));
    for (const t of data.tickets)
      if (t.chatId && !t.owner && owners.get(t.chatId))
        t.owner = owners.get(t.chatId);
    return data;
  }
  return { version: 1, links: {}, tickets: [], chats: [] };
}
type User = Awaited<ReturnType<typeof status>>;
function receivingTeams(agent: string) {
  const roster = load()?.agents || [];
  return teams.filter((team) =>
    roster.some(
      (member) => !member.disabled && member.team === team && member.name !== agent,
    ),
  );
}
function view(s: State, u: User) {
  const roster = (load()?.agents || []).map((a) => ({
    name: a.name,
    team: a.team,
    disabled: !!a.disabled,
  }));
  return Response.json(
    {
      version: s.version,
      restorations: s.restorations || [],
      invitations: Object.fromEntries(
        Object.values(s.links).map((l) => [l.account, l.expires]),
      ),
      chats: s.chats.filter((c) => !u.agent || !c.sample),
      tickets: s.tickets.filter(
        (t) => !s.chats.some((c) => c.sample && c.id === t.chatId),
      ),
      agent: u.agent,
      team: u.team,
      lead: u.lead,
      receivingTeams: u.agent ? receivingTeams(u.agent) : [],
      agents: ["Support lead", ...roster.filter((a) => !a.disabled).map((a) => a.name)],
      roster,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
function failure(error: string, code = 400) {
  return Response.json({ error }, { status: code });
}
function commit(fn: (state: State) => Response) {
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const lock = file + ".lock";
  try {
    mkdirSync(lock);
  } catch {
    return failure("Another update is in progress. Please retry.", 409);
  }
  try {
    const s = read(),
      before = s.version,
      result = fn(s);
    if (result.ok && !(existsSync(file) && before === s.version)) {
      writeFileSync(file + ".tmp", JSON.stringify(s), { mode: 0o600 });
      renameSync(file + ".tmp", file);
    }
    return result;
  } finally {
    rmdirSync(lock);
  }
}
export async function GET() {
  const user = await status();
  if (!user.active) return failure("Sign in to continue", 401);
  if (!user.agent) return view(readDemo(), user);
  return existsSync(file) ? view(read(), user) : commit((s) => view(s, user));
}
function readDemo(): State {
  // Anchor the sample threads to the most recent 10:53 am IST.
  const now = Date.now();
  const offset = (10 * 60 + 53 - 330) * 60000;
  const start = Math.floor((now - offset) / 86400000) * 86400000 - 330 * 60000;
  const sampleTime = (message: ThreadMsg) => {
    const [hours, minutes] = message.time.split(" ")[0].split(":").map(Number);
    return start + (hours * 60 + minutes) * 60000;
  };
  return {
    version: -1,
    tickets: [],
    links: {},
    chats: Object.entries(initialThreads).map(([id, messages]) => ({
      id,
      account: accounts.find((a) => a.chat === id)!.id,
      topic: defaults[id],
      messages: messages.map((m) => ({ ...m, at: sampleTime(m) })),
      owner: "",
      sample: true,
      opened: sampleTime(messages[0]),
    })),
  };
}
function clean(v: unknown) {
  return typeof v === "string" ? v.trim().slice(0, 4000) : "";
}
export async function POST(req: Request) {
  if (
    !req.headers.get("origin") ||
    new URL(req.headers.get("origin")!).host !== req.headers.get("host") ||
    req.headers.get("content-type") !== "application/json"
  )
    return failure("Invalid request", 403);
  const b = await req.json().catch(() => null);
  if (!b || typeof b.action !== "string") return failure("Invalid request");
  if (Object.values(b).some((v) => typeof v === "string" && v.length > 4000))
    return failure("Text exceeds 4,000 characters. Shorten it and retry.");
  const user = await status();
  const customer = typeof b.token === "string";
  if (!customer && !user.agent)
    return failure("Sign in as a support agent to manage conversations.", 403);
  const now = Date.now(),
    agent = user.agent,
    action = b.action;
  if (action === "restoreCredits") {
    if (customer || adminHost || !agent)
      return failure("Executive access required.", 403);
    if (
      Object.keys(b).some(
        (key) =>
          !["action", "id", "account", "reason","category","caseId", "confirmLate"].includes(key),
      )
    )
      return failure("Only the original grant can be restored.");
    return commit((s) => {
      const error = restoreGrant(s, b.id, b, agent);
      if (error)
        return failure(
          error,
          s.restorations?.some((r) => r.txnId === b.id) ? 409 : 400,
        );
      s.version++;
      return view(s, user);
    });
  }
  if (!customer && (action === "invite" || action === "revoke")) {
    const account = accounts.find((a) => a.id === b.id);
    if (!account) return failure("Account missing");
    const token = randomBytes(32).toString("hex");
    return commit((s) => {
      const existing = Object.values(s.links).find(
        (l) => l.account === account.id && l.expires > now,
      );
      if (existing && b.replace !== existing.expires)
        return failure(
          "Confirm the current invitation before replacing it.",
          409,
        );
      for (const [k, l] of Object.entries(s.links))
        if (l.account === account.id || l.expires < now) delete s.links[k];
      s.version++;
      if (action === "revoke") return view(s, user);
      s.links[digest(token)] = { account: account.id, expires: now + 86400000 };
      return Response.json({
        token,
        expires: now + 86400000,
        version: s.version,
      });
    });
  }
  return commit((s) => {
    const link = customer ? s.links[digest(b.token)] : undefined;
    if (customer && (!link || link.expires < now))
      return failure("Chat link expired. Request a new link.", 403);
    const message = clean(b.text);
    const account = accounts.find((a) => a.id === link?.account);
    let attachment: ThreadMsg["attachment"];
    if (b.attachment) {
      const { url, name } = b.attachment;
      if (
        typeof url !== "string" ||
        url.length > 1333500 ||
        !/^data:(image\/(png|jpeg)|application\/pdf);base64,[a-z0-9+/=]+$/i.test(
          url,
        )
      )
        return failure("Choose a PNG, JPEG or PDF up to 1 MB.");
      const data = Buffer.from(url.split(",")[1], "base64");
      const type = url.slice(5, url.indexOf(";"));
      const signature =
        type === "image/png"
          ? "89504e470d0a1a0a"
          : type === "image/jpeg"
            ? "ffd8ff"
            : "255044462d";
      if (
        data.length > 1000000 ||
        !data.subarray(0, 8).toString("hex").startsWith(signature)
      )
        return failure("File contents do not match the selected type.");
      attachment = {
        url,
        originalName: clean(name).split(/[\\/]/).pop()?.slice(0, 255),
        name:
          (clean(name)
            .replace(/[^a-z0-9 _-]/gi, "_")
            .slice(0, 80) || "Evidence") +
          "." +
          type.split("/")[1],
      };
    }
    function customerView() {
      const chats = s.chats.filter(
        (c) => c.account === link!.account && !c.sample,
      );
      return Response.json({
        draftScope: digest(b.token).slice(0, 24),
        name: account?.name,
        chats: chats.map((c) => ({
          id: c.id,
          closed: c.closed,
          rejected: s.tickets.some(
            (x) => x.chatId === c.id && x.outcome === "Unverified / rejected",
          ),
          rating: c.rating,
          prior: c.prior,
          followUp: s.tickets.find((t) => t.chatId === c.id && t.sharedAt)
            ?.followUp,
          reference: s.tickets.find((t) => t.chatId === c.id && t.sharedAt)?.id,
          messages: c.messages,
        })),
      });
    }
    if (customer && action === "list") return customerView();
    const id = clean(b.id);
    if (customer && action === "start" && account && (message || attachment)) {
      const prior = s.chats.find(
        (c) =>
          c.id === b.prior && c.closed && !c.sample && c.account === account.id,
      );
      if (b.prior && !prior) return failure("Previous enquiry unavailable.");
      const chatId = "CHAT-" + randomUUID();
      s.chats.unshift({
        id: chatId,
        prior: prior?.id,
        account: account.id,
        owner: "",
        opened: now,
        topic: "general",
        messages: [
          {
            id: randomUUID(),
            at: now,
            time: timeLabel(now),
            sender: "user",
            author: account.name,
            text: message,
            attachment,
          },
        ],
      });
      s.version++;
      return customerView();
    }
    const c = s.chats.find((x) => x.id === id);
    if (!c || c.sample) return failure("Conversation not found.", 404);
    const a = accounts.find((x) => x.id === c.account)!;
    const t = s.tickets.find((x) => x.chatId === id);
    if (
      !customer &&
      b.confirmLate !== true &&
      b.followUp &&
      !(action === "review" && b.state === "Closed") &&
      (action === "raise" || t)
    ) {
      const limit =
        action === "raise" || action === "reopen"
          ? now + ((t?.priority ?? b.priority) === "Urgent" ? 4 : 24) * 3600000
          : (t?.deadline ??
            t!.opened! + (t?.priority === "Urgent" ? 4 : 24) * 3600000);
      if (Number(b.followUp) > limit && b.followUp !== t?.followUp)
        return failure("Confirm the update after the SLA target.");
    }
    if (
      !customer &&
      t?.destination &&
      !t.accepted &&
      ((action === "assign" && b.owner !== c.owner) ||
        (action === "review" &&
          ["Closed", "In review", "Awaiting customer", "Escalated"].includes(
            b.state,
          ))) &&
      (b.endTransfer !== t.destination || b.version !== t.updated)
    )
      return failure("Confirm ending the current handoff.", 409);
    if (customer) {
      if (link?.account !== c.account || c.sample)
        return failure("Chat unavailable", 403);
      if (
        action === "receive" &&
        t?.sharedAt &&
        c.messages.some((m) => m.id === b.messageId && m.kind === "reference")
      ) {
        const delivery = t.deliveries?.find((x) => x.id === b.messageId);
        if (delivery && !delivery.seen) {
          delivery.seen = now;
          s.version++;
        }
        if (
          !t.seenAt &&
          c.messages.filter((m) => m.kind === "reference").at(-1)?.id ===
            b.messageId
        ) {
          t.seenAt = now;
          s.version++;
        }
        return Response.json({ ok: true });
      }
      if (
        action === "rate" &&
        c.closed &&
        Number.isInteger(b.rating) &&
        b.rating >= 1 &&
        b.rating <= 5
      ) {
        c.rating = b.rating;
        s.version++;
        return customerView();
      }
      if (action === "rate" && !c.closed)
        return failure("This chat reopened. The rating was not saved.", 409);
      if (action !== "reply") return failure("Chat unavailable", 403);
    }
    const msg = (text: string, kind?: ThreadMsg["kind"]): ThreadMsg => ({
      id: randomUUID(),
      time: timeLabel(now),
      at: now,
      sender: customer ? "user" : "agent",
      author: customer ? a.name : agent,
      text,
      kind,
    });
    const entry = (title: string, note = "") => ({
      id: randomUUID(),
      title,
      meta: [customer ? a.name : agent, timeLabel(now), note]
        .filter(Boolean)
        .join(" · "),
    });
    const previousOwner = c.owner;
    const done = () => {
      if (
        previousOwner !== c.owner &&
        (previousOwner || (action === "assign" && c.owner === supportAdmin))
      )
        (c.transfers ??= []).push({
          from: previousOwner,
          reason:action==="assign"?clean(b.reason):undefined,
          to: c.owner,
          at: now,
        });
      s.version++;
      return customer ? customerView() : view(s, user);
    };
    const agents = [
      "Support lead",
      ...(load()?.agents || []).map((a) => a.name),
    ];
    const owner = clean(b.owner);
    if (!user.lead && (
      (action === "assign" && (c.owner || owner !== agent)) ||
      (action === "raise" && owner && owner !== (c.owner || agent)) ||
      (action === "review" && clean(b.state) === "Escalated")
    )) return failure("Only a support admin can change ownership.", 403);
    const topic = b.topic as Topic;
    if (action === "reply") {
      if (c.closed) return failure("Reopen the enquiry before replying.");
      if (
        !customer &&
        b.previousOwner !== undefined &&
        b.previousOwner !== c.owner
      )
        return failure(
          "The handler changed. Check the latest assignment.",
          409,
        );
      if (!customer && !t && b.topic !== undefined && b.topic !== c.topic)
        return failure("Category changed. Review your draft.", 409);
      if (!customer && (b.revision ?? "") !== (t?.revision ?? ""))
        return failure("Category changed. Review your draft.", 409);
      const m = msg(message);
      if (!customer && b.fulfill) {
        const next = Number(b.followUp);
        if (
          !t?.sharedAt ||
          t.followUp !== b.previousDue ||
          !message ||
          !Number.isFinite(next) ||
          next <= now ||
          next >= 8640000000000000 ||
          next === t.followUp
        )
          return failure(
            "Review the current promise and enter a new future update time.",
          );
        const last = t.commitments?.at(-1);
        if (last && !last.done) last.done = now;
        (t.commitments ??= []).push({ due: next });
        t.followUp = next;
        m.kind = "update";
        m.text += "\nNext update for " + t.id + " by " + timeLabel(next) + ".";
        t.activityLog.unshift(entry("Update fulfilled", timeLabel(next)));
      }
      m.attachment = attachment;
      if (!message && !m.attachment) return failure("Enter a message");
      c.messages.push(m);
      if (!customer) {
        if (!c.firstReply) c.respondedBy = agent;
        c.firstReply ??= now;
        c.owner ||= agent;
        if (t) t.owner = c.owner;
      }
      if (t) {
        if (customer && t.status === "Awaiting customer")
          t.status = "Needs reply";
        if (!customer && t.status === "Needs reply") t.status = "In review";
        t.lastReply = m.time;
        t.updated = now;
      }
      return done();
    }
    if (action === "reopen" && c.closed) {
      const next = Number(b.followUp);
      if (
        t &&
        (!Number.isFinite(next) || next <= now || next >= 8640000000000000)
      )
        return failure("Set a future customer update to reopen.");
      if (
        t &&
        s.tickets.some(
          (x) =>
            x !== t &&
            x.stage !== "closed" &&
            x.submitterId === t.submitterId &&
            sameClaim(a.id, x.reference, t.reference),
        )
      )
        return failure("A related ticket is already open.");
      (c.history ??= []).push({
        closed: c.closed,
        agent: c.resolvedBy || "Unknown",
        rating: c.rating,
        outcome: t?.outcome || "Resolved",
        resolution: c.outcome,
      });
      c.reopened = now;
      c.owner ||= agent;
      const notice = msg(
        t
          ? "Ticket " +
              t.id +
              " reopened. Next update by " +
              timeLabel(next) +
              "."
          : "Your support conversation has reopened.",
        "update",
      );
      c.messages.push(notice);
      delete c.closed;
      delete c.outcome;
      delete c.resolvedBy;
      delete c.rating;
      if (t) {
        (t.reopens ??= []).push(now);
        t.stage = "open";
        t.status = "Reopened";
        delete t.closedAt;
        delete t.outcome;
        delete t.resolvedBy;
        delete t.checks;
        delete t.verifiedAt;
        delete t.verifiedBy;
        delete t.destination;
        delete t.accepted;
        delete t.acceptedBy;
        delete t.acceptedAt;
        t.followUp = next;
        t.owner = c.owner;
        t.lastReply = notice.time;
        (t.commitments ??= []).push({ due: next });
        t.deadline = now + (t.priority === "Urgent" ? 4 : 24) * 3600000;
        (t.deadlines ??= []).push({ at: now, due: t.deadline });
        t.updated = now;
        t.activityLog.unshift(entry("Reopened"));
      }
      return done();
    }
    if (c.closed) return failure("This enquiry is resolved.");
    if (
      action === "assign" &&
      (!owner || agents.includes(owner) || teams.includes(owner))
    ) {
      if (b.previousOwner !== c.owner)
        return failure(
          "Ownership changed. Refresh the conversation.",
          409,
        );
      c.owner = owner;
      if (t) {
        if (t.destination && owner !== previousOwner) {
          t.activityLog.unshift(
            entry("Handoff ended by reassignment", t.destination),
          );
          delete t.destination;
          delete t.escalatedBy;
          delete t.accepted;
          delete t.acceptedBy;
          delete t.acceptedAt;
          if (t.status === "Escalated") t.status = "In review";
        }
        t.owner = owner;
        t.activityLog.unshift(entry("Assigned", [owner,clean(b.reason)].filter(Boolean).join(" · ")));
        t.updated = now;
      }
      return done();
    }
    if (
      action === "topic" &&
      t &&
      areas(a.role).includes(topic) &&
      topic !== c.topic
    ) {
      if (b.version !== t.updated)
        return failure("Ticket changed. Review it again.", 409);
      if (!clean(b.note)) return failure("Give a reason for the change.");
      t.activityLog.unshift(
        entry(
          "Reclassified",
          topics[c.topic].label +
            " → " +
            topics[topic].label +
            " · " +
            clean(b.note) +
            " · previous evidence " +
            (t.reference || "none"),
        ),
      );
      const restored =
        t.correction?.topic === topic ? t.correction.reference : "";
      t.revision = randomUUID();
      delete t.comparison;
      if (topic === "general" && c.topic !== "general") {
        t.correction = {
          by: agent,
          topic: c.topic,
          reference: t.reference || "",
          reason: clean(b.note),
        };
      } else delete t.correction;
      t.topic = c.topic = topic;
      t.reference = c.reference = restored;
      t.reason = "Reclassified";
      delete t.rewardEvent;
      delete t.checks;
      delete t.verifiedAt;
      delete t.verifiedBy;
      t.updated = now;
      return done();
    }
    if (action === "approveCorrection" && t?.correction) {
      if (b.version !== t.updated)
        return failure("Refresh the ticket and retry.", 409);
      if (t.correction.by === agent)
        return failure("Another agent must review the correction.", 403);
      t.activityLog.unshift(
        entry("Category correction approved", t.correction.reason),
      );
      delete t.correction;
      t.updated = now;
      return done();
    }
    if (action === "topic" && !t && areas(a.role).includes(topic)) {
      c.topic = topic;
      c.reference = "";
      return done();
    }
    if (action === "attach" && !t) {
      const ref = clean(b.reference).toUpperCase(),
        error = checkRef(a.id, c.topic, ref);
      if (error) return failure(error);
      c.reference = ref;
      return done();
    }
    if (action === "resolve" && !t && message && c.firstReply) {
      if (b.latest !== c.messages.at(-1)?.id)
        return failure("Review the latest message before resolving.", 409);
      c.closed = now;
      c.outcome = message;
      c.resolvedBy = agent;
      c.messages.push(msg(message, "resolution"));
      return done();
    }
    const due = Number(b.followUp);
    const validDue =
      Number.isFinite(due) && due > now && due < 8640000000000000;
    if (action === "raise") {
      if (t) return view(s, user);
      if (b.previousOwner !== undefined && b.previousOwner !== c.owner)
        return failure("The handler changed. Reload your draft.", 409);
      if (!c.firstReply || !c.messages.some((m) => m.sender === "user"))
        return failure("Respond to the customer before raising a ticket.");
      const reason = clean(b.reason),
        issue = clean(b.issue),
        delay = clean(b.delay),
        investigation = clean(b.investigation);
      if (
        !reasons[c.topic].includes(reason) ||
        !issue ||
        !delay ||
        !investigation ||
        !validDue
      )
        return failure(
          "Complete the investigation, delay reason and future update time.",
        );
      const reference = clean(b.reference).toUpperCase();
      if (
        b.topic &&
        (b.topic !== c.topic ||
          b.latest !== c.messages.at(-1)?.id ||
          b.linked !== (c.reference || ""))
      )
        return failure("Conversation changed. Refresh your draft.", 409);
      const problem = checkRef(a.id, c.topic, reference);
      if (problem) return failure(problem);
      const conflict = s.tickets.find(
        (x) =>
          !s.chats.some((chat) => chat.sample && chat.id === x.chatId) &&
          x.submitterId === "ID: " + a.id &&
          reference &&
          sameClaim(a.id, x.reference, reference) &&
          x.stage !== "closed",
      );
      if (conflict)
        return failure(
          "Already under review in " +
            conflict.id +
            ". Open that ticket instead.",
        );
      const number =
        "TKT-" + randomUUID().replaceAll("-", "").toUpperCase().slice(0, 16);
      if (s.tickets.some((x) => x.id === number))
        return failure("Please retry.", 409);
      c.owner =
        owner && [...agents, ...teams].includes(owner)
          ? owner
          : c.owner || agent;
      c.reference = reference;
      s.tickets.unshift({
        id: number,
        chatId: id,
        creator: agent,
        owner: c.owner,
        investigation,
        delay,
        topic: c.topic,
        reference,
        reason,
        issue,
        priority: b.priority === "Urgent" ? "Urgent" : "Normal",
        followUp: due,
        commitments: [{ due }],
        deadlines: [
          { at: now, due: now + (b.priority === "Urgent" ? 4 : 24) * 3600000 },
        ],
        opened: now,
        updated: now,
        createdAt: timeLabel(now),
        stage: "open",
        status: "Open",
        statusVariant: "info",
        origin: "Support chat",
        originType: "chat",
        roleLabel: a.role,
        tier: a.role,
        submitter: a.name,
        submitterId: "ID: " + a.id,
        submitterInitials: a.name[0],
        submitterEmail: "",
        category: "ops",
        slaRisk: false,
        txnId: "",
        creditsBalance: 0,
        creditsToGrant: 0,
        metric1Label: topics[c.topic].reference,
        metric1Value: reference,
        suggestedReplies: [],
        action1: "",
        action2: "",
        messages: [],
        activityLog: [entry("Raised from chat", investigation + " · " + delay)],
      });
      return done();
    }
    if (!t) return failure("Select a valid action.");
    if (action === "share") {
      if (t.sharedAt && !b.again) return view(s, user);
      if (b.version !== undefined && b.version !== t.updated)
        return failure(
          "The ticket changed. Check the update time and retry.",
          409,
        );
      if (!t.followUp || t.followUp <= now) {
        if (!validDue)
          return failure("Choose a new future update before sharing.");
        t.activityLog.unshift(
          entry(
            "Update rescheduled",
            t.followUp
              ? timeLabel(t.followUp) + " → " + timeLabel(due)
              : timeLabel(due),
          ),
        );
        t.followUp = due;
        (t.commitments ??= []).push({ due });
      }
      c.messages.push(
        msg(
          t.followUp
            ? referenceText(t)
            : "Your support ticket number is " + t.id + ".",
          "reference",
        ),
      );
      t.deliveries ??= c.messages
        .filter((m) => m.kind === "reference")
        .slice(0, -1)
        .map((m, i) => ({
          id: m.id,
          sent: m.at ?? t.sharedAt!,
          seen: i === 0 ? t.seenAt : undefined,
        }));
      t.deliveries.push({ id: c.messages.at(-1)!.id, sent: now });
      t.sharedAt = now;
      t.lastReply = timeLabel(now);
      delete t.seenAt;
      t.updated = now;
      t.activityLog.unshift(entry("Reference posted to chat"));
      return done();
    }
    if (action === "review") {
      if (b.version !== t.updated)
        return failure(
          "Ticket changed. Review the latest details and retry.",
          409,
        );
      const state = clean(b.state),
        note = clean(b.note),
        ref = clean(b.reference).toUpperCase();
      if (state === "Accept") {
        if (
          !t.destination ||
          c.owner !== t.destination ||
          agent === t.escalatedBy ||
          user.team !== t.destination ||
          t.accepted
        )
          return failure(
            "Only another agent on the receiving team can accept.",
            403,
          );
        t.accepted = true;
        t.acceptedAt = now;
        t.acceptedBy = agent;
        t.owner = agent;
        c.owner = agent;
      } else if (state === "Priority") {
        if (t.priority === b.priority) return view(s, user);
        t.deadlines ??= [
          {
            at: t.opened!,
            due:
              t.deadline ??
              t.opened! + (t.priority === "Urgent" ? 4 : 24) * 3600000,
          },
        ];
        t.priority = b.priority === "Urgent" ? "Urgent" : "Normal";
        t.deadline =
          (t.reopens?.at(-1) ?? t.opened!) +
          (t.priority === "Urgent" ? 4 : 24) * 3600000;
        if (t.followUp && t.followUp > t.deadline && b.confirmLate !== true)
          return failure(
            "Confirm the customer update after the revised SLA target.",
          );
        t.deadlines.push({ at: now, due: t.deadline });
      } else {
        if (
          !note ||
          ![
            "",
            "Closed",
            "Escalated",
            "In review",
            "Awaiting customer",
          ].includes(state)
        )
          return failure("Enter an internal note.");
        if (
          state === "Closed" &&
          b.reviewedCustomer !==
            c.messages.findLast((m) => m.sender === "user")?.id
        )
          return failure(
            "Review the latest customer message before closing.",
            409,
          );
        if (state === "Awaiting customer" && !message) {
          const last = c.messages.at(-1);
          if (
            last?.sender !== "agent" ||
            last.kind === "reference" ||
            !last.text ||
            b.requestId !== last.id
          )
            return failure(
              "Send a request or confirm the last customer-facing message asks for information.",
            );
        }
        if (state !== "Closed" && b.followUp && !validDue)
          return failure("Choose a future follow-up time.");
        if (ref && !b.rejected && checkRef(a.id, c.topic, ref))
          return failure(checkRef(a.id, c.topic, ref));
        if (
          ref &&
          s.tickets.some(
            (x) =>
              x !== t &&
              x.stage !== "closed" &&
              x.submitterId === t.submitterId &&
              sameClaim(a.id, x.reference, ref),
          )
        )
          return failure("Another open ticket already covers this record.");
        if (state && state !== "Escalated" && t.destination) {
          t.activityLog.unshift(
            entry("Handoff ended", t.destination + " · " + state),
          );
          if (c.owner === t.destination) {
            if (!user.lead) return failure("Accept the team handoff before changing status.", 403);
            c.owner = t.owner = agent;
          }
          delete t.destination;
          delete t.accepted;
          delete t.acceptedBy;
          delete t.acceptedAt;
          delete t.escalatedBy;
        }
        if (state === "Closed") {
          const record = evidence.find(
            (x) =>
              x.account === a.id &&
              x.topic === c.topic &&
              x.payment &&
              [x.id, ...(x.refs || [])].includes(ref),
          );
          if (record?.payment && !b.rejected) {
            const receipt = clean(b.comparison?.receipt).toUpperCase(),
              amount = clean(b.comparison?.amount),
              date = clean(b.comparison?.date),
              exception = clean(b.comparison?.exception);
            if (
              !receipt ||
              !amount ||
              !Number.isFinite(Number(amount)) ||
              !date
            )
              return failure(
                "Enter the receipt, amount and date in Manual receipt comparison.",
              );
            const matches =
              record.refs?.includes(receipt) &&
              Number(amount) === record.payment.received &&
              date === record.payment.date;
            if (!matches && !exception)
              return failure(
                "Reconcile the receipt discrepancy or document an exception.",
              );
            t.comparison = {
              record: record.id,
              receipt,
              amount,
              date,
              exception: matches ? "" : exception,
            };
            t.activityLog.unshift(
              entry(
                matches ? "Receipt matched" : "Receipt exception",
                [record.id, receipt, amount, date, t.comparison.exception].join(
                  " · ",
                ),
              ),
            );
          }
          if (t.correction && !b.rejected)
            return failure(
              "A second agent must confirm the category correction before verified closure.",
            );
          const error = checkRef(a.id, c.topic, ref);
          if (!t.sharedAt || !message)
            return failure(
              "Share the reference and provide a customer resolution.",
            );
          if (!b.rejected && (error || (!ref && c.topic !== "general")))
            return failure(
              error || "Evidence required for verified resolution.",
            );
          if (!b.rejected) {
            if (
              !Array.isArray(b.checks) ||
              !verification[c.topic].every((k) => b.checks.includes(k))
            )
              return failure("Complete the verification checklist.");
            t.checks = verification[c.topic];
            t.verifiedAt = now;
            t.verifiedBy = agent;
          }
          (t.resolvedOnTime ??= []).push(
            now <=
              (t.deadline ??
                t.opened! + (t.priority === "Urgent" ? 4 : 24) * 3600000),
          );
          t.closedAt = now;
          t.resolvedBy = agent;
          c.closed = now;
          t.stage = "closed";
          c.outcome = message;
          c.resolvedBy = agent;
          t.outcome = b.rejected ? "Unverified / rejected" : "Verified";
          (t.outcomes ??= Array(t.closures?.length || 0).fill("Unknown")).push(
            t.outcome,
          );
          (t.closures ??= []).push(now);
        }
        if (state === "Escalated") {
          const team = clean(b.team);
          if (!teams.includes(team) || !validDue)
            return failure("Choose a receiving team and a future follow-up.");
          if (!receivingTeams(agent).includes(team))
            return failure(
              "Choose a team with another executive who can accept this handoff.",
              409,
            );
          t.destination = team;
          t.owner = team;
          c.owner = team;
          t.accepted = false;
          delete t.acceptedBy;
          delete t.acceptedAt;
          t.escalatedBy = agent;
        }
        if (message) {
          if (b.send !== true)
            return failure("Confirm sending the customer update.");
          if (!t.sharedAt) return failure("Share the ticket number first.");
          t.lastReply = timeLabel(now);
          c.messages.push(
            msg(
              t.id + " · " + message,
              state === "Closed" ? "resolution" : "update",
            ),
          );
          if (state === "Closed" || (validDue && due !== t.followUp)) {
            const pending = t.commitments?.at(-1);
            if (pending && !pending.done) pending.done = now;
            delete t.followUp;
          }
        }
        if (
          state !== "Closed" &&
          !validDue &&
          (!t.followUp || t.followUp <= now) &&
          (message || state)
        )
          return failure("Set the next customer update.");
        if (validDue && state !== "Closed" && due !== t.followUp) {
          if ((t.sharedAt || t.followUp) && !message)
            return failure("Send an update before changing the promised time.");
          t.followUp = due;
          (t.commitments ??= []).push({ due });
          if (t.sharedAt)
            c.messages.push(
              msg(
                "Next update for " + t.id + " by " + timeLabel(due) + ".",
                "update",
              ),
            );
        }
        if (state) t.status = state;
        else if (message && t.status === "Needs reply") t.status = "In review";
        t.reference = ref;
        c.reference = ref;
        t.rewardEvent = clean(b.event);
      }
      t.updated = now;
      t.activityLog.unshift(
        entry(
          state || (message ? "Update sent" : "Note saved"),
          [note, state === "Closed" ? t.outcome : ""]
            .filter(Boolean)
            .join(" · "),
        ),
      );
      return done();
    }
    return failure("Unknown action");
  });
}
