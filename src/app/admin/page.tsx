"use client";
import { useContext, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Protected, session, signOut } from "@/components/layout/Session";
import { useDesk } from "@/lib/deskClient";
import { teams } from "@/lib/desk";
import { profile, useRecord } from "@/lib/workspace";
export default function Admin() {
  const desk = useDesk();
  const [user, save] = useRecord("profile", profile),
    [message, set] = useState(""),
    locked = useContext(Protected);
  const [editing, edit] = useState(false);
  return (
    <AppShell>
      <TopBar title="Account" />
      <div className="workspace">
        <div className="split">
          <form
            key={JSON.stringify(user)}
            className="panel stack"
            onChange={() => {
              edit(true);
              set("");
            }}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const name = String(f.get("name")).trim();
              if (!name) return set("Enter a name.");
              if (
                save({
                  name,
                  email: String(f.get("email")),
                  alerts: f.has("alerts"),
                })
              ) {
                set("Profile saved");
                edit(false);
              }
            }}
          >
            <h2>Local preferences</h2>
            <small>
              Signed in as {desk.agent || "preview"} · {desk.team} · Display
              name is a local preference.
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
            <label className="!flex items-center">
              <input
                type="checkbox"
                name="alerts"
                defaultChecked={user.alerts}
              />
              Show chat and ticket notifications
            </label>
            <div className="row">
              <button className="primary" disabled={!editing}>
                Save changes
              </button>
              <button
                type="reset"
                className="secondary"
                onClick={() => {
                  edit(false);
                  set("");
                }}
              >
                Cancel
              </button>
              {editing && "Unsaved changes"}
            </div>
          </form>
          <form
            className="panel stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (f.get("next") !== f.get("confirm"))
                return set("Passwords do not match.");
              try {
                await session(
                  "change",
                  String(f.get("current") || ""),
                  String(f.get("next")),
                );
                location.reload();
              } catch (err) {
                set(String(err));
              }
            }}
          >
            <h2>{locked ? "Change password" : "Protect this workspace"}</h2>
            <p className="muted">
              {desk.agent || "Read-only preview"} ·{" "}
              {locked ? "Password required on sign-in" : "Demo access is open"}.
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
            <button className="secondary">Save password</button>
          </form>
        </div>
        <div className="row between">
          <p role="status">{message}</p>
          {desk.lead && (
            <form
              className="panel stack w-full"
              onSubmit={async (e) => {
                e.preventDefault();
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
                  set(
                    "Support agent added. They can sign in with their name and password.",
                  );
                } catch (err) {
                  set(String(err));
                }
              }}
            >
              <h2>Add support agent</h2>
              <small>{desk.agents.join(" · ")}</small>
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
              <button className="primary">Add agent</button>
            </form>
          )}
          <button onClick={signOut} className="secondary">
            Sign out
          </button>
        </div>
      </div>
    </AppShell>
  );
}
