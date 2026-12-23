"use client";
import Link from "next/link";
import { useState } from "react";
import { useDesk } from "@/lib/deskClient";
import { confirmAction } from "@/components/ui/ConfirmDialog";
import { errorMessage, previewMessage, waiting, stateOf } from "@/lib/desk";
import { accounts } from "@/lib/accounts";
import { stamp, useClock } from "@/lib/workspace";
import { topics } from "@/lib/supportTopics";
export function UserChats({ account }: { account: string }) {
  const d = useDesk(),
    [url, set] = useState(""),
    [error, fail] = useState("");
  const now = useClock();
  const [{ issued, version }, remember] = useState({ issued: 0, version: 0 });
  const [revoked, forget] = useState(0);
  const expires = d.version < version ? issued : d.invitations?.[account] || 0;
  const active = expires > now && expires !== revoked;
  const identity =
    accounts.find((x) => x.id === account)?.name + " · " + account;
  return (
    <div className="stack">
      <div className="row between">
        <strong>Conversation history</strong>
        <Link href={"/conversations?account=" + account} className="text-link">
          Find conversation →
        </Link>
      </div>
      {d.chats
        .filter((c) => c.account === account)
        .sort((a, b) => b.opened - a.opened)
        .map((c) => {
          const t = d.tickets.find((t) => t.chatId === c.id);
          return (
            <Link
              key={c.id}
              href={"/conversations?id=" + c.id}
              className="detail"
            >
              <strong>
                {topics[c.topic].label} · {stateOf(c, t)}
                {waiting(c) && " · Needs reply"}
              </strong>
              <span>
                {previewMessage(c.messages[0])}
                {c.closed && c.outcome && c.outcome !== "Resolved"
                  ? " — " + c.outcome
                  : ""}
              </span>
              <small>
                {c.opened ? stamp(c.opened) : "Sample"} · {t?.id || "Chat only"}
              </small>
            </Link>
          );
        })}
      {d.agent && (
        <details>
          <summary className="text-link">Invite customer to chat</summary>
          <p className="muted">
            Only share with the verified account holder. Anyone with the link
            can view this account’s chat history for 24 hours. Generating a link
            revokes the previous one.
          </p>
          <strong>{identity}</strong>
          {active && (
            <p>
              Expires {stamp(expires)}{" "}
              <button
                className="secondary"
                onClick={async () => {
                  if (
                    !(await confirmAction(
                      "Revoke chat access for " + identity + "?",
                      "Revoke chat link",
                      "Revoke",
                      true,
                    ))
                  )
                    return;
                  try {
                    const res = await fetch("/api/desk", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "revoke",
                        id: account,
                        replace: expires,
                      }),
                    });
                    if (!res.ok) throw Error((await res.json()).error);
                    forget(expires);
                    set("");
                    fail("Revoked");
                  } catch (e) {
                    fail(errorMessage(e));
                  }
                }}
              >
                Revoke
              </button>
            </p>
          )}
          <button
            className="secondary"
            onClick={async () => {
              try {
                if (
                  !(await confirmAction(
                    (active
                      ? "Replace and revoke the current link for "
                      : "Generate a private chat link for ") +
                      identity +
                      "?",
                    active ? "Replace chat link" : "Generate chat link",
                    active ? "Replace link" : "Generate link",
                  ))
                )
                  return;
                const res = await fetch("/api/desk", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "invite",
                    id: account,
                    replace: expires,
                  }),
                });
                const data = await res.json();
                if (!res.ok) throw Error(data.error);
                remember({ issued: data.expires, version: data.version });
                set(location.origin + "/support-chat.html#" + data.token);
                fail("");
              } catch (e) {
                fail(errorMessage(e));
              }
            }}
          >
            Generate private link
          </button>
          {url && active && issued === expires && (
            <label>
              Customer chat link{" "}
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  navigator.clipboard.writeText(url).then(
                    () => fail("Copied"),
                    () => fail("Select and copy manually"),
                  )
                }
              >
                Copy
              </button>
              <input
                readOnly
                className="control"
                onFocus={(e) => e.target.select()}
                value={url}
              />
            </label>
          )}
          {error}
        </details>
      )}
    </div>
  );
}
