"use client";

import { useContext, useState } from "react";
import { LogOut, SquarePen, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Protected, session, signOut } from "@/components/layout/Session";
import { Modal } from "@/components/ui/Modal";
import { useDesk } from "@/lib/deskClient";
import { errorMessage } from "@/lib/desk";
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

function VerifiedBadge() {
  return (
    <span
      className="acct-verified"
      role="img"
      aria-label="Verified account"
      title="Verified account"
    >
      <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
        <path
          d="M24 2.5l4.4 3.4 5.5-.6 2.8 4.8 5.2 2 .7 5.5 4 3.9-1.7 5.3 1.7 5.3-4 3.9-.7 5.5-5.2 2-2.8 4.8-5.5-.6L24 45.5l-4.4-3.4-5.5.6-2.8-4.8-5.2-2-.7-5.5-4-3.9L3.1 24l-1.7-5.3 4-3.9.7-5.5 5.2-2 2.8-4.8 5.5.6L24 2.5z"
          fill="#2780c4"
        />
        <path
          d="M16.5 24.4l5.1 5.1 10.2-10.6"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] || "", last: "" };
  return {
    first: parts.slice(0, -1).join(" "),
    last: parts[parts.length - 1],
  };
}

export function ExecutiveAccount() {
  const desk = useDesk();
  const locked = useContext(Protected);
  const [user, save] = useRecord("profile", profile);

  const fallbackName = desk.agent || user.name || "Demo agent";
  const nameParts = splitName(user.firstName ? `${user.firstName} ${user.lastName || ""}` : fallbackName);
  const initialFirst = user.firstName ?? nameParts.first;
  const initialLast = user.lastName ?? nameParts.last;

  const [firstName, setFirstName] = useState(initialFirst);
  const [lastName, setLastName] = useState(initialLast);
  const [dob, setDob] = useState(user.dob || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [email, setEmail] = useState(user.email || "");
  const [dirty, setDirty] = useState(false);
  const [prefStatus, setPrefStatus] = useState<Status>(null);

  const [pwOpen, setPwOpen] = useState(false);
  const [pwStatus, setPwStatus] = useState<Status>(null);
  const [pwBusy, setPwBusy] = useState(false);

  const displayName =
    desk.agent || [firstName, lastName].filter(Boolean).join(" ").trim() || "Demo agent";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const roleLabel = desk.lead
    ? "Support Lead"
    : desk.team
      ? `Support Executive · ${desk.team}`
      : "Support Executive";

  function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    const f = firstName.trim();
    const l = lastName.trim();
    if (!f) {
      setPrefStatus({ text: "Enter a first name.", tone: "err" });
      return;
    }
    const combinedName = [f, l].filter(Boolean).join(" ");
    if (
      save({
        ...user,
        name: combinedName,
        firstName: f,
        lastName: l,
        dob: dob.trim(),
        phone: phone.trim(),
        email: email.trim(),
        alerts: user.alerts,
      })
    ) {
      setDirty(false);
      setPrefStatus({ text: "Personal details saved.", tone: "ok" });
    }
  }

  function handleCancelDetails() {
    setFirstName(initialFirst);
    setLastName(initialLast);
    setDob(user.dob || "");
    setPhone(user.phone || "");
    setEmail(user.email || "");
    setDirty(false);
    setPrefStatus(null);
  }

  function handleToggleAlerts(next: boolean) {
    save({ ...user, alerts: next });
  }

  return (
    <AppShell>
      <TopBar title="Account" />
      <div className="workspace">
        <div className="acct-page">
          {/* Card 1: Farmland banner + overlapping avatar + identity + verified badge */}
          <section className="acct-card acct-hero" aria-label="Account profile">
            <div className="acct-banner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/account-banner.jpg"
                alt="Green Land Capital terraced farmland"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
            <div className="acct-hero-body">
              <div className="acct-hero-left">
                <div className="acct-avatar" aria-hidden="true">
                  {initials || "EX"}
                </div>
                <div className="acct-identity">
                  <h2>{displayName}</h2>
                  <p>{roleLabel}</p>
                </div>
              </div>
              <VerifiedBadge />
            </div>
          </section>

          {/* Card 2: Personal details 3x2 grid */}
          <form
            className="acct-card"
            onSubmit={handleSaveDetails}
            aria-label="Personal details"
          >
            <h2 className="acct-section-title">Personal details</h2>
            <div className="acct-grid">
              <label className="acct-field">
                First name
                <input
                  className="control"
                  value={firstName}
                  maxLength={40}
                  placeholder="Enter first name"
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setDirty(true);
                    setPrefStatus(null);
                  }}
                />
              </label>

              <label className="acct-field">
                Last name
                <input
                  className="control"
                  value={lastName}
                  maxLength={40}
                  placeholder="Enter last name"
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setDirty(true);
                    setPrefStatus(null);
                  }}
                />
              </label>

              <label className="acct-field">
                Date Of Birth
                <input
                  className="control"
                  value={dob}
                  placeholder="DD/MM/YYYY"
                  maxLength={16}
                  onChange={(e) => {
                    setDob(e.target.value);
                    setDirty(true);
                    setPrefStatus(null);
                  }}
                />
              </label>

              <label className="acct-field">
                Phone number
                <input
                  className="control"
                  type="tel"
                  value={phone}
                  placeholder="+91 00000 00000"
                  maxLength={24}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setDirty(true);
                    setPrefStatus(null);
                  }}
                />
              </label>

              <label className="acct-field">
                Email
                <input
                  className="control"
                  type="email"
                  value={email}
                  placeholder="name@company.com"
                  maxLength={80}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setDirty(true);
                    setPrefStatus(null);
                  }}
                />
              </label>

              <div className="acct-field">
                <span>Password</span>
                <div className="acct-password-wrap">
                  <input
                    className="control"
                    type="password"
                    value="xxxxxxxxxxx"
                    readOnly
                    aria-label="Password"
                  />
                  <button
                    type="button"
                    className="acct-password-btn"
                    aria-label={locked ? "Change password" : "Set workspace password"}
                    title={locked ? "Change password" : "Set workspace password"}
                    onClick={() => {
                      setPwStatus(null);
                      setPwOpen(true);
                    }}
                  >
                    <SquarePen size={16} strokeWidth={1.8} />
                  </button>
                </div>
              </div>
            </div>

            {(dirty || prefStatus) && (
              <div className="row mt-5">
                {dirty && (
                  <>
                    <button type="submit" className="primary btn-compact">
                      Save changes
                    </button>
                    <button
                      type="button"
                      className="secondary btn-compact"
                      onClick={handleCancelDetails}
                    >
                      Cancel
                    </button>
                  </>
                )}
                <StatusText status={prefStatus} />
              </div>
            )}
          </form>

          {/* Card 3: Alerts */}
          <section className="acct-card" aria-label="Alerts">
            <h2 className="acct-section-title">Alerts</h2>
            <div className="acct-alerts-row">
              <div>
                <strong>Notifications</strong>
                <span>Receive updates via Notifications</span>
              </div>
              <label className="acct-toggle" aria-label="Toggle notifications">
                <input
                  type="checkbox"
                  role="switch"
                  aria-checked={user.alerts}
                  checked={user.alerts}
                  onChange={(e) => handleToggleAlerts(e.target.checked)}
                  className="sr-only"
                />
                <span className="acct-toggle-track" aria-hidden="true" />
              </label>
            </div>
          </section>

          {/* Card 4: Logout */}
          <section className="acct-card" aria-label="Logout">
            <div className="acct-logout-row">
              <span>Want to logout?</span>
              <button
                type="button"
                className="acct-logout-btn"
                onClick={signOut}
              >
                <LogOut size={15} strokeWidth={2} />
                Logout
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Password Modal */}
      <Modal
        open={pwOpen}
        onClose={() => {
          if (!pwBusy) setPwOpen(false);
        }}
        title={locked ? "Change password" : "Protect this workspace"}
        maxWidthClass="max-w-[460px]"
      >
        <form
          className="stack p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setPwStatus(null);
            const f = new FormData(e.currentTarget);
            if (f.get("next") !== f.get("confirm")) {
              setPwStatus({ text: "Passwords do not match.", tone: "err" });
              return;
            }
            setPwBusy(true);
            try {
              await session(
                "change",
                String(f.get("current") || ""),
                String(f.get("next")),
              );
              location.reload();
            } catch (err) {
              setPwStatus({ text: errorMessage(err), tone: "err" });
              setPwBusy(false);
            }
          }}
        >
          <div className="row between">
            <h2 className="text-base font-semibold text-[#0f2a3f]">
              {locked ? "Change password" : "Protect this workspace"}
            </h2>
            <button
              type="button"
              className="secondary btn-compact"
              aria-label="Close password dialog"
              onClick={() => setPwOpen(false)}
              disabled={pwBusy}
            >
              <X size={15} />
            </button>
          </div>
          <p className="muted">
            {desk.agent || "Preview"} ·{" "}
            {locked ? "Password required on sign-in" : "Demo access is open"}.
            A password applies to this server.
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
          <div className="row">
            <button type="submit" className="primary" disabled={pwBusy}>
              {pwBusy ? "Saving…" : "Save password"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={pwBusy}
              onClick={() => setPwOpen(false)}
            >
              Cancel
            </button>
          </div>
          <StatusText status={pwStatus} />
        </form>
      </Modal>
    </AppShell>
  );
}
