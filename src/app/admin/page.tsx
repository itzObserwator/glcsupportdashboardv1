"use client";
import { useContext, useState } from "react";
import { X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Protected, session } from "@/components/layout/Session";
import { ExecutiveAccount } from "@/components/admin/ExecutiveAccount";
import { Modal } from "@/components/ui/Modal";
import { confirmAction } from "@/components/ui/ConfirmDialog";
import { refreshDesk, useDesk } from "@/lib/deskClient";
import { errorMessage, teams } from "@/lib/desk";
import { profile, useRecord } from "@/lib/workspace";

type RosterMember = { name: string; team: string; disabled?: boolean };
const DEFAULT_PREVIEW_ROSTER: RosterMember[] = [
  { name: "Demo agent", team: teams[0] || "General Support" },
  { name: "Asha Rao", team: teams[1] || teams[0] || "General Support" },
  { name: "Kiran Shah", team: teams[2] || teams[0] || "General Support" },
  { name: "Meera Patel", team: teams[3] || teams[0] || "General Support" },
];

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
  return process.env.NEXT_PUBLIC_GLC_ADMIN === "1" ? (
    <TeamAndAccess />
  ) : (
    <ExecutiveAccount />
  );
}

function TeamAndAccess() {
  const desk = useDesk();
  const [user, save] = useRecord("profile", profile),
    locked = useContext(Protected);
  const [editing, edit] = useState(false);
  const [draftAlerts, setDraftAlerts] = useState<boolean | null>(null);
  const alertsOn = draftAlerts ?? user.alerts;
  const [prefStatus, setPrefStatus] = useState<Status>(null);
  const [pwStatus, setPwStatus] = useState<Status>(null);
  const [agentStatus, setAgentStatus] = useState<Status>(null);
  const [toggleError, setToggleError] = useState("");
  const [previewRoster, savePreviewRoster] = useRecord<RosterMember[]>(
    "preview-roster",
    DEFAULT_PREVIEW_ROSTER,
  );
  const [toggleTarget, setToggleTarget] = useState<{
    name: string;
    nextAction: "deactivate" | "reactivate";
  } | null>(null);
  const [leadPassword, setLeadPassword] = useState("");
  const [toggleBusy, setToggleBusy] = useState(false);
  const isPreview = desk.version === -1;
  const canManageTeam = desk.lead || (isPreview && process.env.NEXT_PUBLIC_GLC_ADMIN === "1");
  const roster: RosterMember[] = desk.lead
    ? desk.roster || []
    : previewRoster;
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
                  email: user.email,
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
        {canManageTeam && (
          <section className="panel stack w-full" aria-label="Support executives">
            <div className="row between">
              <div>
                <h2>Support executives</h2>
                <small>
                  {isPreview
                    ? "Preview mode · Changes stay in this browser. Protect this workspace above to create real sign-in accounts."
                    : "Deactivating an executive immediately ends their session and blocks sign-in."}
                </small>
              </div>
              <span className="tag">
                {roster.filter((m) => !m.disabled).length} active
              </span>
            </div>

            <div className="stack gap-2" aria-label="Current executives">
              <div className="record-head" aria-hidden="true">
                <span>Executive</span>
                <span>Team</span>
                <span>Status</span>
                <span>Action</span>
              </div>
              <div className="record roster-row">
                <strong>Support lead</strong>
                <span className="muted">All teams</span>
                <span className="tag ok">Active</span>
                <small className="muted">Owner</small>
              </div>
              {roster.length === 0 && (
                <p className="detail text-sm text-[#5c7488]">
                  No support executives added yet.
                </p>
              )}
              {roster.map((member) => (
                <div key={member.name} className="record roster-row">
                  <strong>{member.name}</strong>
                  <span>{member.team}</span>
                  <span className={member.disabled ? "tag urgent" : "tag ok"}>
                    {member.disabled ? "Deactivated" : "Active"}
                  </span>
                  <button
                    type="button"
                    className={
                      member.disabled
                        ? "secondary btn-compact justify-self-start"
                        : "secondary btn-compact justify-self-start text-[#b42318]"
                    }
                    onClick={async () => {
                      setAgentStatus(null);
                      const nextAction = member.disabled
                        ? "reactivate"
                        : "deactivate";
                      if (isPreview) {
                        if (
                          nextAction === "deactivate" &&
                          !(await confirmAction(
                            `Deactivate ${member.name}? They will appear inactive in this preview roster.`,
                            "Deactivate executive",
                            "Deactivate",
                            true,
                          ))
                        )
                          return;
                        if (
                          savePreviewRoster(
                            previewRoster.map((m) =>
                              m.name === member.name
                                ? { ...m, disabled: nextAction === "deactivate" }
                                : m,
                            ),
                          )
                        ) {
                          setAgentStatus({
                            text:
                              nextAction === "deactivate"
                                ? `${member.name} deactivated (preview).`
                                : `${member.name} reactivated (preview).`,
                            tone: "ok",
                          });
                        }
                        return;
                      }
                      setLeadPassword("");
                      setToggleError("");
                      setToggleTarget({ name: member.name, nextAction });
                    }}
                  >
                    {member.disabled ? "Reactivate" : "Deactivate"}
                  </button>
                </div>
              ))}
            </div>

            <form
              className="stack border-t border-[#e8eff6] pt-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setAgentStatus(null);
                const form = e.currentTarget,
                  f = new FormData(form);
                const execName = String(f.get("name") || "").trim();
                const execTeam = String(f.get("team") || "");
                if (!execName)
                  return setAgentStatus({
                    text: "Enter an executive name.",
                    tone: "err",
                  });
                if (isPreview) {
                  if (
                    execName === "Support lead" ||
                    teams.includes(execName) ||
                    previewRoster.some(
                      (m) => m.name.toLowerCase() === execName.toLowerCase(),
                    )
                  )
                    return setAgentStatus({
                      text: "Choose a unique executive name.",
                      tone: "err",
                    });
                  if (
                    savePreviewRoster([
                      ...previewRoster,
                      { name: execName, team: execTeam },
                    ])
                  ) {
                    form.reset();
                    setAgentStatus({
                      text: `${execName} added to the preview roster.`,
                      tone: "ok",
                    });
                  }
                  return;
                }
                try {
                  await session(
                    "add",
                    String(f.get("password")),
                    String(f.get("next")),
                    execName,
                    execTeam,
                  );
                  await refreshDesk();
                  form.reset();
                  setAgentStatus({
                    text: "Support executive added. They can sign in with their name and password.",
                    tone: "ok",
                  });
                } catch (err) {
                  setAgentStatus({ text: errorMessage(err), tone: "err" });
                }
              }}
            >
              <h3 className="text-[15px] font-semibold text-[#0f2a3f]">
                Add new support executive
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                <label>
                  Executive name
                  <input
                    className="control"
                    required
                    name="name"
                    maxLength={60}
                    placeholder="e.g. Priya Sharma"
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
                {!isPreview && (
                  <>
                    <label>
                      Executive password · 12 characters minimum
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
                  </>
                )}
              </div>
              <button className="primary self-start">
                Add support executive
              </button>
              <StatusText status={agentStatus} />
            </form>
          </section>
        )}
        {toggleTarget && (
          <Modal
            open
            title={
              toggleTarget.nextAction === "deactivate"
                ? "Deactivate executive"
                : "Reactivate executive"
            }
            onClose={() => {
              if (!toggleBusy) setToggleTarget(null);
            }}
            maxWidthClass="max-w-[420px]"
          >
            <form
              className="stack p-6"
              onSubmit={async (e) => {
                e.preventDefault();
                setToggleBusy(true);
                setToggleError("");
                try {
                  await session(
                    toggleTarget.nextAction,
                    leadPassword,
                    "",
                    toggleTarget.name,
                  );
                  await refreshDesk();
                  setAgentStatus({
                    text:
                      toggleTarget.nextAction === "deactivate"
                        ? `${toggleTarget.name} deactivated. Their active session has been ended.`
                        : `${toggleTarget.name} reactivated. They can sign in again.`,
                    tone: "ok",
                  });
                  setToggleTarget(null);
                  setLeadPassword("");
                } catch (err) {
                  setToggleError(errorMessage(err));
                } finally {
                  setToggleBusy(false);
                }
              }}
            >
              <div className="row between">
                <h2 className="section-title">
                  {toggleTarget.nextAction === "deactivate"
                    ? "Deactivate executive"
                    : "Reactivate executive"}
                </h2>
                <button
                  type="button"
                  aria-label="Close"
                  disabled={toggleBusy}
                  onClick={() => setToggleTarget(null)}
                  className="grid size-8 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm text-[#455f76]">
                {toggleTarget.nextAction === "deactivate"
                  ? `Enter your lead password to deactivate ${toggleTarget.name}. Their active session will end immediately and they will be blocked from signing in.`
                  : `Enter your lead password to reactivate ${toggleTarget.name} so they can sign in again.`}
              </p>
              <label>
                Lead password
                <input
                  className="control"
                  type="password"
                  required
                  value={leadPassword}
                  onChange={(e) => setLeadPassword(e.target.value)}
                />
              </label>
              {toggleError && (
                <p role="alert" className="text-xs font-medium text-[#b42318]">
                  {toggleError}
                </p>
              )}
              <div className="row justify-end">
                <button
                  type="button"
                  className="secondary"
                  disabled={toggleBusy}
                  onClick={() => setToggleTarget(null)}
                >
                  Cancel
                </button>
                <button className="primary" disabled={toggleBusy}>
                  {toggleBusy
                    ? "Saving…"
                    : toggleTarget.nextAction === "deactivate"
                      ? "Deactivate"
                      : "Reactivate"}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </AppShell>
  );
}
