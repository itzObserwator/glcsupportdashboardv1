"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { promptAction } from "@/components/ui/ConfirmDialog";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { UserChats } from "@/components/tickets/UserChats";
import { accounts, roleName } from "@/lib/accounts";
import { useTickets } from "@/lib/ticketsStore";
import { accountId, stamp, useRecord, csv, download } from "@/lib/workspace";
import { ticketStatus } from "@/lib/desk";
import { useDesk } from "@/lib/deskClient";
import { AccountContext } from "@/components/tickets/AccountContext";
export default function Users() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") || "";
  const role = params.get("role") || "All roles";
  const state = params.get("state") || "All accounts";
  const id = params.get("id");
  function updateParam(key: string, value: string, fallback = "") {
    const next = new URLSearchParams(params);
    if (value && value !== fallback) next.set(key, value);
    else next.delete(key);
    router.replace("/investors" + (next.size ? "?" + next : ""), {
      scroll: false,
    });
  }
  const set = (v: string) => updateParam("q", v);
  const filter = (v: string) => updateParam("role", v, "All roles");
  const change = (v: string) => updateParam("state", v, "All accounts");
  const list = accounts.filter(
    (a) =>
      (role === "All roles" || roleName(a.role) === role) &&
      (state === "All accounts" ||
        (state === "Pending KYC" ? a.kyc.startsWith("Pending") : a.hold)) &&
      (a.name + " " + a.id).toLowerCase().includes(q.toLowerCase()),
  );
  const a = list.find((x) => x.id === id);
  const tickets = useTickets().filter((t) => accountId(t) === id);
  const { agent, chats } = useDesk();
  const [referrals, save] = useRecord<Record<string, string>>("referrals", {});
  return (
    <AppShell>
      <TopBar title="Users" />
      <div className="workspace">
        <div className="row">
          <input
            className="control"
            aria-label="Find account"
            placeholder="Name or account ID"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <select
            className="control"
            aria-label="Role"
            value={role}
            onChange={(e) => filter(e.target.value)}
          >
            {["All roles", "Investor", "Agent", "Field Officer"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            className="control"
            aria-label="Account status"
            value={state}
            onChange={(e) => change(e.target.value)}
          >
            {["All accounts", "Pending KYC", "Escrow holds"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button
            className="secondary"
            onClick={() =>
              download(
                "accounts",
                csv([
                  ["ID", "Name", "Role", "KYC"],
                  ...list.map((a) => [a.id, a.name, roleName(a.role), a.kyc]),
                ]),
              )
            }
          >
            Export CSV
          </button>
        </div>
        <div className="split">
          <div className="panel stack">
            <h2>Directory · {list.length}</h2>
            {!list.length && "No matching accounts"}
            {list.map((u) => (
              <Link
                key={u.id}
                href={"/investors?id=" + u.id + "#account"}
                className={"record " + (u === a ? "bg-blue-50" : "")}
              >
                <strong>{u.name}</strong>
                <span>{u.id}</span>
                <span>{roleName(u.role)}</span>
                <span className="tag">{u.kyc}</span>
              </Link>
            ))}
          </div>
          <section
            id="account"
            className={
              "panel stack scroll-mt-28 " + (id ? "max-xl:order-first" : "")
            }
          >
            {a ? (
              <>
                <h2>
                  {a.name} · {roleName(a.role)}
                </h2>
                <UserChats key={a.id} account={a.id} />
                <strong>Tickets ({tickets.length})</strong>
                {tickets.map((t) => (
                  <Link className="detail" href={"/tickets/" + t.id} key={t.id}>
                    {t.id} ·{" "}
                    {ticketStatus(
                      t,
                      chats.find((c) => c.id === t.chatId),
                    )}{" "}
                    {t.outcome} · {t.issue}
                  </Link>
                ))}
                <AccountContext id={a.id} />
                {a.role === "User" &&
                  (referrals[a.id] ? (
                    <div className="detail">
                      {referrals[a.id]}
                      <small>Local record only · no automated delivery</small>
                      {agent &&
                        !referrals[a.id].includes("Acknowledged manually") && (
                          <button
                            className="text-link"
                            onClick={async () => {
                              const by = await promptAction({
                                title: "Record external acknowledgement",
                                message:
                                  "Who confirmed receipt outside this dashboard?",
                                inputLabel: "Confirmed by",
                                inputPlaceholder: "Name or team",
                                inputRequired: true,
                                confirmLabel: "Save record",
                              });
                              if (by?.trim())
                                save({
                                  ...referrals,
                                  [a.id]:
                                    referrals[a.id].replace(
                                      / · (awaiting acknowledgement|no delivery · acknowledgement unconfirmed)$/,
                                      "",
                                    ) +
                                    " · Acknowledged manually by " +
                                    by.trim() +
                                    " · recorded by " +
                                    agent +
                                    " · " +
                                    stamp(),
                                });
                            }}
                          >
                            Record external acknowledgement
                          </button>
                        )}
                    </div>
                  ) : (
                    <button
                      disabled={!agent}
                      className="secondary"
                      onClick={() =>
                        save({
                          ...referrals,
                          [a.id]:
                            "Wealth management · local referral by " +
                            agent +
                            " · " +
                            stamp() +
                            " · no delivery · acknowledgement unconfirmed",
                        })
                      }
                    >
                      Record wealth referral locally · no delivery
                    </button>
                  ))}
              </>
            ) : id ? (
              accounts.some((x) => x.id === id) ? (
                <div>
                  Selected user hidden by filters.{" "}
                  <button
                    className="text-link"
                    onClick={() => {
                      const next = new URLSearchParams();
                      if (id) next.set("id", id);
                      router.replace(
                        "/investors" + (next.size ? "?" + next : ""),
                        { scroll: false },
                      );
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <p className="detail text-[#5c7488]">Account unavailable</p>
              )
            ) : (
              <p className="detail text-[#5c7488]">
                Select a user to see their support history and assets.
              </p>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
