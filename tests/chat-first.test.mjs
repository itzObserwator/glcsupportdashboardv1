// Run after a production build with node --test tests/chat-first.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import next from "next";

test("Only support can raise a ticket after responding to an enquiry", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "glc-chat-test-"));
  process.env.GLC_DESK_DIR = root;
  const app = next({ dev: false, hostname: "localhost" });
  const server = createServer(app.getRequestHandler());
  t.after(async () => {
    server.close();
    await app.close();
    await rm(root, { recursive: true, force: true });
  });
  await app.prepare();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  function client() {
    let cookie = "";
    return async (body, status = 200, path = "desk") => {
      const res = await fetch(origin + "/api/" + path, {
        method: "POST",
        headers: { origin, cookie, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      assert.equal(res.status, status, body.action);
      cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
      return res.json();
    };
  }
  const lead = client(),
    customer = client(),
    agent = client(),
    password = randomUUID();
  await customer({ action: "raise", id: "suresh" }, 403);
  await lead({ action: "change", next: password }, 200, "session");
  await lead(
    {
      action: "add",
      name: "Second",
      password,
      next: password,
      team: "Support",
    },
    200,
    "session",
  );
  await agent({ action: "login", name: "Second", password }, 200, "session");
  const { token } = await lead({ action: "invite", id: "GLC-USR-1092" });
  const restore = {
    action: "restoreCredits",
    id: "TXN-904821",
    account: "GLC-USR-1092",
    reason: "Wallet sync timed out",
  };
  await customer(restore, 403);
  await customer({ ...restore, token }, 403);
  await agent({ ...restore, account: "GLC-AGT-512" }, 400);
  await agent({ ...restore, reason: " " }, 400);
  await agent({ ...restore, amount: 500 }, 400);
  for (const [id, account] of [
    ["TXN-904810", "GLC-AGT-512"],
    ["TXN-904798", "GLC-USR-3104"],
    ["TXN-904785", "GLC-USR-4019"],
  ]) {
    await agent({ ...restore, id, account }, 400);
  }
  const { restorations } = await agent(restore);
  assert.equal(restorations[0].actor, "Second");
  assert.equal(restorations[0].credits, 50);
  await lead(restore, 409);
  const reward = await agent({
    ...restore,
    id: "TXN-904808",
    account: "GLC-AGT-512",
  });
  assert.deepEqual(
    reward.restorations.map((r) => r.credits),
    [50, 250],
  );
  assert.equal(reward.restorations[0].reference, restorations[0].reference);
  assert.equal(
    (await customer({ action: "list", token })).restorations,
    undefined,
  );
  const start = async (text) =>
    (await customer({ action: "start", token, text })).chats[0].id;
  const id = await start("Plan access");
  const raise = {
    action: "raise",
    id,
    reason: "Activation",
    issue: "Access",
    investigation: "Checked plan",
    delay: "Verification needed",
    followUp: Date.now() + 3600000,
    reference: "SUB-1092",
  };
  await customer({ ...raise, token }, 403);
  const claim = { action: "assign", id, previousOwner: "", owner: "Second" };
  await agent({ ...claim, owner: "Support lead" }, 403);
  assert.equal((await agent(claim)).chats[0].owner, "Second");
  await agent({ ...claim, previousOwner: "Second", owner: "" }, 403);
  const assignedChat = await lead({
    action: "assign",
    id,
    owner: "Support lead",
    previousOwner: "Second",
  });
  assert.equal(assignedChat.chats[0].owner, "Support lead");
  assert.equal(assignedChat.chats[0].transfers.at(-1).to, "Support lead");
  await lead({ action: "topic", id, topic: "subscription" });
  await lead(raise, 400);
  await lead({ action: "reply", id, text: "a".repeat(4001) }, 400);
  await agent(
    { action: "assign", id, previousOwner: "Support lead", owner: "Second" },
    403,
  );
  await lead({ action: "reply", id, text: "Checking access" });
  await agent({ ...raise, owner: "Second" }, 403);
  await lead({ ...raise, followUp: Date.now() + 48 * 3600000 }, 400);
  const {
    tickets: [ticket],
  } = await lead(raise);
  assert.equal((await agent(raise)).tickets.length, 1);
  const {
    tickets: [shared],
  } = await lead({ action: "share", id });
  const {
    chats: [chat],
  } = await customer({ action: "list", token });
  assert.ok(chat.messages.at(-1).text.includes(ticket.id));
  await customer({
    action: "receive",
    id,
    token,
    messageId: chat.messages.at(-1).id,
  });
  const review = {
    action: "review",
    id,
    note: "Private investigation",
    reference: "SUB-1092",
  };
  const resent = (await lead({ action: "share", id, again: true })).tickets[0];
  assert.equal(resent.seenAt, undefined);
  assert.equal(resent.deliveries.length, 2);
  await customer({
    action: "receive",
    id,
    token,
    messageId: chat.messages.at(-1).id,
  });
  await lead(
    { ...review, version: resent.updated, state: "Awaiting customer" },
    400,
  );
  const waiting = (
    await lead({
      ...review,
      version: resent.updated,
      state: "Awaiting customer",
      send: true,
      text: "Please send the receipt.",
    })
  ).tickets[0];
  assert.equal(waiting.seenAt, undefined);
  await customer({
    action: "receive",
    id,
    token,
    messageId: resent.deliveries[1].id,
  });
  await customer({ action: "reply", token, id, text: "Here is a receipt" });
  const latest = (await lead({ action: "share", id })).tickets[0];
  assert.equal(latest.status, "Needs reply");
  assert.ok(latest.seenAt);
  const normal = (await lead({ action: "reply", id, text: "Checking" }))
    .tickets[0];
  assert.equal(normal.status, "In review");
  assert.equal(normal.followUp, shared.followUp);
  const update = (
    await lead({
      action: "reply",
      id,
      text: "In progress",
      fulfill: true,
      previousDue: normal.followUp,
      followUp: Date.now() + 5400000,
    })
  ).tickets[0];
  assert.ok(update.commitments.at(-2).done);
  // Only the lead can route a conversation to another team.
  await agent(
    {
      ...review,
      version: update.updated,
      state: "Escalated",
      team: "Support",
      send: true,
      text: "Checking with support",
      followUp: Date.now() + 7200000,
    },
    403,
  );
  const {
    tickets: [escalated],
  } = await lead({
    ...review,
    version: update.updated,
    state: "Escalated",
    team: "Support",
    send: true,
    text: "Checking with support",
    followUp: Date.now() + 7200000,
  });
  await lead(
    { ...review, state: "In review", version: escalated.updated },
    409,
  );
  await lead(
    { action: "assign", id, previousOwner: "Support", owner: "Support lead" },
    409,
  );
  const before = (await customer({ action: "list", token })).chats[0].messages
    .length;
  const internal = await lead({
    ...review,
    version: escalated.updated,
    state: "",
  });
  assert.equal(internal.tickets[0].followUp, escalated.followUp);
  assert.equal(
    (await customer({ action: "list", token })).chats[0].messages.length,
    before,
  );
  const accept = {
    ...review,
    version: internal.tickets[0].updated,
    state: "Accept",
  };
  await lead(accept, 403);
  const {
    tickets: [accepted],
  } = await agent(accept);
  assert.ok(accepted.acceptedAt);
  assert.equal(accepted.acceptedBy, "Second");
  const reviewed = await agent({
    ...review,
    version: accepted.updated,
    state: "In review",
  });
  assert.equal(reviewed.tickets[0].destination, undefined);
  const reviewedCustomer = reviewed.chats
    .find((c) => c.id === id)
    .messages.findLast((m) => m.sender === "user").id;
  const close = {
    reviewedCustomer,
    ...review,
    state: "Closed",
    version: reviewed.tickets[0].updated,
    send: true,
    checks: [
      "Plan and payment matched",
      "Renewal or cancellation checked",
      "Entitlements confirmed",
    ],
    text: "Restored",
  };
  await agent({ ...close, reference: "INV-012" }, 400);
  await agent({ ...close, reference: "EV-512" }, 400);
  await agent({ ...close, checks: [] }, 400);
  await agent({ ...close, send: false }, 400);
  await agent({ ...close, reviewedCustomer: "older" }, 409);
  await agent({ ...close, followUp: 1 });
  const history = await customer({ action: "rate", rating: 5, id, token });
  assert.equal(history.chats[0].rating, 5);
  assert.ok(!JSON.stringify(history).includes(review.note));
  const follow = await customer({
    action: "start",
    token,
    prior: id,
    text: "More information",
    attachment: {
      url: "data:application/pdf;base64,JVBERi0xLjQK",
      name: "proof.pdf",
    },
  });
  assert.equal(follow.chats[0].prior, id);
  assert.ok(follow.chats[0].messages[0].attachment);
  const second = await start("Question");
  const replied = await agent({
    action: "reply",
    id: second,
    text: "Here is the information",
  });
  const newer = await customer({
    action: "reply",
    id: second,
    token,
    text: "One more question",
  });
  await agent(
    {
      action: "resolve",
      id: second,
      text: "Answered",
      latest: replied.chats.find((c) => c.id === second).messages.at(-1).id,
    },
    409,
  );
  const done = await agent({
    action: "resolve",
    id: second,
    latest: newer.chats.find((c) => c.id === second).messages.at(-1).id,
    text: "Answered",
  });
  assert.equal(done.tickets.length, 1);
  await agent({ ...raise, id: second }, 400);
  await agent({ action: "reopen", id }, 400);
  const nextUpdate = Date.now() + 7200000;
  const reopened = await agent({ action: "reopen", id, followUp: nextUpdate });
  const previous = reopened.chats.find((c) => c.id === id).history[0];
  assert.equal(previous.rating, 5);
  await customer({ action: "rate", rating: 4, id, token }, 409);
  assert.equal(previous.agent, "Second");
  assert.equal(reopened.tickets[0].followUp, nextUpdate);
  const publicChat = (await customer({ action: "list", token })).chats.find(
    (c) => c.id === id,
  );
  assert.match(publicChat.messages.at(-1).text, /reopened.*Next update/);
  const duplicate = await start("Duplicate payment");
  await lead({ action: "topic", id: duplicate, topic: "subscription" });
  await lead({ action: "reply", id: duplicate, text: "Checking" });
  for (const reference of ["TXN-904821", "435109882714"])
    await lead({ ...raise, id: duplicate, reference }, 400);
  const correction = await agent({
    action: "topic",
    id,
    topic: "general",
    note: "Information only",
    version: reopened.tickets[0].updated,
  });
  const revision = correction.tickets[0].updated;
  await agent({ action: "approveCorrection", id, version: revision }, 403);
  await agent(
    {
      ...close,
      reference: "",
      checks: ["Information only · no financial, access or property claim"],
      version: revision,
    },
    400,
  );
  const approved = await lead({
    action: "approveCorrection",
    id,
    version: revision,
  });
  await agent({
    ...close,
    reference: "",
    version: approved.tickets[0].updated,
    rejected: true,
    text: "Declined",
  });
  const rejected = (await customer({ action: "list", token })).chats.find(
    (c) => c.id === id,
  );
  assert.equal(rejected.rejected, true);
  assert.equal(rejected.followUp, undefined);
  const payment = await start("Receipt reconciliation");
  await lead({ action: "topic", id: payment, topic: "maintenance" });
  await lead({ action: "reply", id: payment, text: "Checking your payment" });
  await lead({
    ...raise,
    id: payment,
    reference: "INV-012",
    reason: "Missing receipt",
  });
  const paymentState = await lead({ action: "share", id: payment });
  const posted = paymentState.tickets[0];
  const comparison = {
    receipt: "RCPT-012",
    amount: "1999",
    date: "2026-12-12",
  };
  const paymentClose = {
    ...close,
    reviewedCustomer: paymentState.chats.find((c) => c.id === payment)
      .messages[0].id,
    id: payment,
    version: posted.updated,
    reference: "INV-012",
    checks: [
      "Invoice and plot matched",
      "Receipt and amount reconciled",
      "Balance and duplicate payments checked",
    ],
  };
  await lead(paymentClose, 400);
  await lead({ ...paymentClose, comparison }, 400);
  const verified = await lead({
    ...paymentClose,
    comparison: { ...comparison, amount: "2000" },
  });
  assert.equal(verified.tickets[0].comparison.amount, "2000");
  assert.equal(verified.tickets[0].outcome, "Verified");
  const newId = await start("Another enquiry");
  await lead({ action: "topic", id: newId, topic: "subscription" });
  await lead(
    { action: "reply", topic: "general", id: newId, text: "Earlier draft" },
    409,
  );
  await lead({
    action: "reply",
    topic: "subscription",
    id: newId,
    text: "Checking",
  });
  const raised = await lead({
    ...raise,
    id: newId,
    followUp: Date.now() + 8 * 3600000,
  });
  const changePriority = {
    action: "review",
    state: "Priority",
    priority: "Urgent",
    id: newId,
    version: raised.tickets[0].updated,
  };
  await lead(changePriority, 400);
  await lead({ ...changePriority, confirmLate: true });
  await lead({
    action: "assign",
    id: newId,
    owner: "",
    previousOwner: "Support lead",
  });
  const claimed = await agent({ action: "reply", id: newId, text: "Checking" });
  assert.equal(claimed.tickets[0].owner, "Second");
  assert.equal(claimed.chats.find((c) => c.id === newId).owner, "Second");
  await agent({action: "assign", id: newId, previousOwner: "Second", owner: "Support lead"}, 403);
  const transferred = await lead({
    action: "assign",
    id: newId,
    owner: "Support lead",
    previousOwner: "Second",
  });
  const transferredTicket = transferred.tickets.find((t) => t.chatId === newId);
  assert.equal(transferredTicket.owner, "Support lead");
  assert.equal(transferredTicket.id, claimed.tickets[0].id);
  assert.equal(
    transferred.chats.find((c) => c.id === newId).owner,
    "Support lead",
  );
  await lead(
    {
      action: "assign",
      id: newId,
      owner: "Support lead",
      previousOwner: "Second",
    },
    409,
  );
  const replace = reopened.invitations["GLC-USR-1092"];
  await lead({ action: "invite", id: "GLC-USR-1092" }, 409);
  await lead({ action: "revoke", id: "GLC-USR-1092", replace });
  await customer({ action: "list", token }, 403);
});
