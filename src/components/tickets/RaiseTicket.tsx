"use client";
import { previewAgent } from "@/lib/previewChat";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { act, useDesk } from "@/lib/deskClient";
import { topics } from "@/lib/supportTopics";
import { reasons, accounts } from "@/lib/accounts";
import { type Chat, errorMessage, teams, checkRef, sameClaim } from "@/lib/desk";
import { useRecord, stamp, useClock } from "@/lib/workspace";
export function RaiseTicket({
  chat: c,
  close,
}: {
  chat: Chat;
  close: () => void;
}) {
  const d = useDesk(),
    [error, fail] = useState(""),
    [busy, set] = useState(false);
  const [draft, save] = useRecord<Record<string, string>>(
    "raise:" + d.agent + ":" + c.id + ":" + c.topic,
    {},
  );
  const now = useClock();
  const evidence = c.messages
    .filter((m) => m.sender === "user" && m.attachment)
    .map((m) => m.attachment!.originalName || m.attachment!.name)
    .join(", ");
  const fields = {
    issue: c.messages
      .filter((m) => m.sender === "user")
      .map((m) => m.text)
      .join("\n")
      .slice(0, 2000),
    reference: c.reference || "",
    owner: c.owner || d.agent || previewAgent,
    ...draft,
  };
  const canAssign = process.env.NEXT_PUBLIC_GLC_ADMIN === "1" && (d.lead || d.version === -1);
  const owners = [...d.agents, ...teams];
  const [revision, refresh] = useState(0);
  const latest = c.messages.at(-1)?.id || "";
  const stale =
    !!draft.issue &&
    (draft.handler !== c.owner ||
      draft.latest !== latest ||
      draft.linked !== (c.reference || ""));
  const related = d.tickets.filter(
    (t) =>
      t.submitterId === "ID: " + c.account &&
      t.stage !== "closed" &&
      (t.topic === c.topic ||
        sameClaim(c.account, t.reference, fields.reference, d.version === -1)),
  );
  const conflict = related.some((t) =>
    sameClaim(c.account, t.reference, fields.reference, d.version === -1),
  );
  const warning = checkRef(c.account, c.topic, fields.reference,d.version===-1);
  return (
    <Modal
      title="Raise ticket"
      open
      onClose={close}
      maxWidthClass="max-w-[620px]"
    >
      <form
        key={revision}
        className="stack p-5 max-h-[90dvh]"
        onChange={(e) => {
          const f = new FormData(e.currentTarget);
          save({
            ...Object.fromEntries(Array.from(f, ([k, v]) => [k, String(v)])),
            handler: draft.handler ?? c.owner,
            latest: draft.latest ?? latest,
            linked: draft.linked ?? (c.reference || ""),
          });
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const f = new FormData(e.currentTarget);
          set(true);
          try {
            await act("raise", c.id, {
              ...Object.fromEntries(f),
              topic: c.topic,
              previousOwner: c.owner,
              latest,
              linked: c.reference || "",
              followUp: Date.parse(String(f.get("followUp"))),
            });
            save({});
            close();
          } catch (e) {
            fail(errorMessage(e));
          } finally {
            set(false);
          }
        }}
      >
        <div className="row between">
          <h2 className="section-title">Raise ticket</h2>
          <button type="button" className="text-link" onClick={close}>
            Save draft &amp; close
          </button>
        </div>
        <div className="stack overflow-auto">
          <div className="detail">
            <strong>
              {accounts.find((x) => x.id === c.account)?.name} · {c.account}
            </strong>
            {topics[c.topic].label} · {c.id}
            <small>
              {c.sample
                ? "Sample ticket · saved in this tab only"
                : "Full chat and attachments linked automatically"}
            </small>
          </div>
          {Object.keys(draft).length > 0 && (
            <div className="detail">
              <strong>
                {stale
                  ? "Messages, handler or evidence changed since this draft"
                  : "Draft saved · restored when reopened"}
              </strong>
              {stale && (
                <p>
                  {c.messages.at(-1)?.text} · {c.reference}
                </p>
              )}
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  save({});
                  refresh(revision + 1);
                }}
              >
                Discard draft and reload chat
              </button>
            </div>
          )}
          <label className="inline-check">
            <input type="checkbox" required />{" "}
            <span>
              Confirm {topics[c.topic].label} is the correct area. Change it in
              Case tools if needed.
            </span>
          </label>
          {related.map((t) => (
            <Link key={t.id} className="detail" href={"/tickets/" + t.id}>
              Open existing · {t.id} · {t.reference} · {t.issue}
            </Link>
          ))}
          {conflict && (
            <small role="alert">
              This reference is already linked to an open case. Open the
              matching ticket above.
            </small>
          )}
          {related.length > 0 && (
            <small>
              Continue the existing case for this issue. For a separate issue,
              describe the difference and use its own evidence.
            </small>
          )}
          <label>
            Issue type
            <select
              className="control"
              name="reason"
              required
              defaultValue={draft.reason || ""}
            >
              <option value="">Choose issue</option>
              {reasons[c.topic].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            {topics[c.topic].reference} (optional)
            <input
              className="control"
              name="reference"
              defaultValue={fields.reference}
            />
          </label>
          {warning && (
            <small role="alert">
              {warning} · correct or clear before creating
            </small>
          )}
          {c.messages.map(
            (m) =>
              m.attachment && (
                <a
                  key={m.id}
                  className="text-link"
                  download={m.attachment.name}
                  href={m.attachment.url}
                >
                  Review {m.attachment.url.split(";")[0].slice(5)} ·{" "}
                  {m.attachment.originalName || m.attachment.name} ↓
                </a>
              ),
          )}
          <label>
            Issue summary
            <textarea
              name="issue"
              maxLength={2000}
              placeholder={
                evidence
                  ? "Explain the issue with " + evidence
                  : "Describe the issue"
              }
              required
              className="control"
              defaultValue={fields.issue}
            />
          </label>
          <label>
            Investigation completed
            <textarea
              className="control"
              name="investigation"
              maxLength={4000}
              required
              defaultValue={draft.investigation}
            />
          </label>
          <label>
            Why more time is needed
            <input
              name="delay"
              className="control"
              required
              defaultValue={draft.delay}
            />
          </label>
          <div className="row">
            <label>
              Priority
              <select
                name="priority"
                className="control"
                defaultValue={draft.priority}
              >
                <option>Normal</option>
                <option>Urgent</option>
              </select>
            </label>
            {canAssign ? (
              <label>
                Assigned to
                <select
                  className="control"
                  name="owner"
                  defaultValue={owners.includes(fields.owner) ? fields.owner : owners.includes(d.agent) ? d.agent : previewAgent}
                >
                  {owners.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            ) : (
              <div>Assigned to<strong className="block">{c.owner || d.agent || previewAgent}</strong></div>
            )}
          </div>
          <p>
            Estimated SLA target ·{" "}
            {now
              ? stamp(now + (draft.priority === "Urgent" ? 4 : 24) * 3600000)
              : "…"}{" "}
            {draft.followUp &&
              " · Customer update " + stamp(Date.parse(draft.followUp))}
          </p>
          <label>
            Next customer update · local time
            <input
              type="datetime-local"
              name="followUp"
              required
              className="control"
              defaultValue={draft.followUp}
            />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        <button
          className="primary"
          disabled={busy || conflict || stale || !!warning}
        >
          Create ticket
        </button>
      </form>
    </Modal>
  );
}
