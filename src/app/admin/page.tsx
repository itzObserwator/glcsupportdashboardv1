"use client";
import { useContext, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Protected, session } from "@/components/layout/Session";
import { useDesk } from "@/lib/deskClient";
import { errorMessage, teams } from "@/lib/desk";
import { profile, useRecord } from "@/lib/workspace";

type Status = { text: string; tone: "ok" | "err" } | null;

function StatusText({ status }: { status: Status }) {
  if (!status) return null;
  return (
    <p
      role={status.tone === "err" ? "alert" : "status"}
      className={
        status.tone === "err"
          ? "text-xs font-medium text-[#b42318]"
          : "text-xs font-medium text-[#116950]"
      }
    >
      {status.text}
    </p>
  );
}

export default function Admin() {
  const desk = useDesk();
  const [user, save] = useRecord("profile", profile),
    locked = useContext(Protected);
  const [editing, edit] = useState(false);
  const [draftAlerts, setDraftAlerts] = useState<boolean | null>(null);
  const alertsOn = draftAlerts ?? user.alerts;
  const [prefStatus, setPrefStatus] = useState<Status>(null);
  const [pwStatus, setPwStatus] = useState<Status>(null);
  const [agentStatus, setAgentStatus] = useState<Status>(null);
  return (
    <AppShell>
      <TopBar
        title={
          process.env.NEXT_PUBLIC_GLC_ADMIN === "1"
            ? "Team & access"
            : "Account"
        }
      />
      <div className="workspace">
        <div className="split">
          <form
            key={JSON.stringify(user)}
            className="panel stack"
            onChange={() => {
              edit(true);
              setPrefStatus(null);
            }}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const name = String(f.get("name")).trim();
              if (!name)
                return setPrefStatus({ text: "Enter a name.", tone: "err" });
              if (
                save({
                  name,
                  email: String(f.get("email")),
                  alerts: f.has("alerts"),
                })
              ) {
                setPrefStatus({ text: "Preferences saved.", tone: "ok" });
                setDraftAlerts(null);
                edit(false);
              }
            }}
          >
            <h2>Local preferences</h2>
            <small>
              Signed in as {desk.agent || "preview"}
              {desk.team && " · " + desk.team}. Display name is used for local
              preview logs and drafts; the top bar shows your signed-in account.
            </small>
            <label>
              Display name
              <input
                className="control"
                name="name"
                defaultValue={user.name}
                required
                maxLength={64}
              />
            </label>
            <label>
              Contact email
              <input
                name="email"
                className="control"
                type="email"
                defaultValue={user.email}
              />
            </label>
            <label className="inline-check justify-between">
              <span>Show chat and ticket notifications</span>
              <input
                type="checkbox"
                name="alerts"
                role="switch"
                aria-checked={alertsOn}
                checked={alertsOn}
                onChange={(e) => {
                  setDraftAlerts(e.target.checked);
                  edit(true);
                  setPrefStatus(null);
                }}
                className="sr-only peer"
              />
              <span
                aria-hidden="true"
                className="relative inline-flex h-6 w-11 shrink-0 rounded-full bg-[#cbd5e1] transition-colors peer-checked:bg-[#2f8f5c] peer-focus-visible:ring-2 peer-focus-visible:ring-[#2780c4] peer-focus-visible:ring-offset-2 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-xs after:transition-transform peer-checked:after:translate-x-5"
              />
            </label>
            <div className="row">
              <button className="primary" disabled={!editing}>
                Save changes
              </button>
              <button
                type="reset"
                className="secondary"
                onClick={() => {
                  setDraftAlerts(null);
                  edit(false);
                  setPrefStatus(null);
                }}
              >
                Cancel
              </button>
              {editing && (
                <small className="text-[#9a6700]">Unsaved changes</small>
              )}
            </div>
            <StatusText status={prefStatus} />
          </form>
          <form
            className="panel stack"
            onSubmit={async (e) => {
              e.preventDefault();
              setPwStatus(null);
              const f = new FormData(e.currentTarget);
              if (f.get("next") !== f.get("confirm"))
                return setPwStatus({
                  text: "Passwords do not match.",
                  tone: "err",
                });
              try {
                await session(
                  "change",
                  String(f.get("current") || ""),
                  String(f.get("next")),
                );
                location.reload();
              } catch (err) {
                setPwStatus({ text: errorMessage(err), tone: "err" });
              }
            }}
          >
            <h2>{locked ? "Change password" : "Protect this workspace"}</h2>
            <p className="muted">
              {desk.agent || "Preview"} ·{" "}
              {locked ? "Password required on sign-in" : "Demo access is open"}.
              {process.env.NEXT_PUBLIC_GLC_ADMIN === "1" &&
                !locked &&
                " Set a support lead password to add agents. This also protects the executive dashboard. "}
              A password applies to this server. New chats and tickets are
              shared on this server. Older records stay in this browser.
            </p>
            {locked && (
              <label>
                Current password
                <input
                  className="control"
                  type="password"
                  name="current"
                  required
                />
              </label>
            )}
            <label>
              New password · 12 characters minimum
              <input
                className="control"
                type="password"
                name="next"
                minLength={12}
                required
              />
            </label>
            <label>
              Confirm password
              <input
                className="control"
                type="password"
                name="confirm"
                required
              />
            </label>
            <button className="secondary self-start">Save password</button>
            <StatusText status={pwStatus} />
          </form>
        </div>
        {desk.lead && (
          <form
            className="panel stack w-full"
            onSubmit={async (e) => {
              e.preventDefault();
              setAgentStatus(null);
              const form = e.currentTarget,
                f = new FormData(form);
              try {
                await session(
                  "add",
                  String(f.get("password")),
                  String(f.get("next")),
                  String(f.get("name")),
                  String(f.get("team")),
                );
                form.reset();
                setAgentStatus({
                  text: "Support agent added. They can sign in with their name and password.",
                  tone: "ok",
                });
              } catch (err) {
                setAgentStatus({ text: errorMessage(err), tone: "err" });
              }
            }}
          >
            <h2>Add support agent</h2>
            <div className="row" aria-label="Current agents">
              {desk.agents.map((name) => (
                <span key={name} className="tag">
                  {name}
                </span>
              ))}
            </div>
            <label>
              Agent name
              <input
                className="control"
                required
                name="name"
                maxLength={60}
              />
            </label>
            <label>
              Team
              <select className="control" name="team">
                {teams.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Agent password
              <input
                className="control"
                name="next"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
            </label>
            <label>
              Lead password
              <input
                className="control"
                name="password"
                type="password"
                required
              />
            </label>
            <button className="primary self-start">Add agent</button>
            <StatusText status={agentStatus} />
          </form>
        )}
      </div>
    </AppShell>
  );
}
