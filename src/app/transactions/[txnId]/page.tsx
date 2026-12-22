"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import {
  useTransactions,
  linkedTickets,
  fulfillment,
} from "@/lib/transactionsStore";
import { useDesk } from "@/lib/deskClient";
import { ticketStatus, age } from "@/lib/desk";
import { useClock, stamp } from "@/lib/workspace";
import { useTickets } from "@/lib/ticketsStore";
import { Payment } from "@/components/tickets/AccountContext";

export default function Transaction() {
  const now = useClock(),
    desk = useDesk();
  const { txnId } = useParams(),
    all = useTransactions(),
    t = all.find((t) => t.txnId === txnId),
    allTickets = useTickets(),
    tickets = t ? linkedTickets(t, allTickets) : [];
  return (
    <AppShell>
      <TopBar title="Payment details" />
      <div className="workspace">
        <Link className="text-link" href="/transactions">
          ← Transactions
        </Link>
        {!t ? (
          <p>Transaction not found</p>
        ) : (
          <div className="split">
            <section className="panel stack">
              <div className="row between">
                <h2>
                  {t.txnId} · {t.amount}
                </h2>
                <span className="tag">{t.status}</span>
              </div>
              <Link className="text-link" href={"/investors?id=" + t.userId}>
                {t.userName} · {t.userId}
              </Link>
              <div className="detail">
                <strong>
                  {t.type} · {t.timestamp}
                </strong>
                Reference · {t.utr}
                <p>
                  {t.gateway} · {t.paymentMethod} {t.bankDetails}
                </p>
                <p>{t.notes}</p>
              </div>
              <strong>Fulfillment · {fulfillment(t, now)}</strong>
              {t.creditsAmount > 0 && (
                <div className="detail">
                  Sample wallet ledger · {t.gateway}
                  <small>
                    Expected grant ·{" "}
                    {t.grantDue ? stamp(t.grantDue) : "No deadline supplied"}
                  </small>
                  {t.grantDue && now > t.grantDue && !t.creditsAwarded && (
                    <small>
                      Past expected grant time · {age(now - t.grantDue)}
                    </small>
                  )}
                  <small>
                    Last check ·{" "}
                    {t.grantChecked ? stamp(t.grantChecked) : "Unknown"}
                  </small>
                  <small>
                    Expected credits · {t.creditsAmount} · Ledger state ·{" "}
                    {t.creditsStatus}
                  </small>
                </div>
              )}
              {["Failed grant", "Overdue grant", "Missing grant"].includes(
                fulfillment(t, now),
              ) && (
                <p className="detail warn">
                  Check the wallet ledger and previous grants before escalating
                  a missing credit.
                </p>
              )}
              {fulfillment(t, now) === "Pending grant" && (
                <p>Check payment settlement before reviewing the grant.</p>
              )}
              <h2>Reconciliation history</h2>
              <p>
                {t.timestamp} · {t.status} in sample ledger
              </p>
              <p>
                {t.creditedAt} · {t.creditsAmount} credits · {t.creditsStatus}
              </p>
              {t.type === "Withdrawal" && (
                <p className="tag warn">
                  Historical withdrawal · conversion rate unverified. Review
                  agreement before using the ₹1 reward rate.
                </p>
              )}
              <p className="muted">
                No external approval record is connected. Settlement, reversals
                and wallet grants are unavailable. Record a review on the linked
                ticket.
              </p>
              {tickets.map((x) => (
                <Link
                  key={x.id}
                  href={"/tickets/" + x.id}
                  className="secondary"
                >
                  {x.id} ·{" "}
                  {ticketStatus(
                    x,
                    desk.chats.find((c) => c.id === x.chatId),
                  )}{" "}
                  {x.outcome} →
                </Link>
              ))}
              {!tickets.length && (
                <Link
                  className="secondary"
                  href={
                    "/conversations?account=" + t.userId + "&ref=" + t.txnId
                  }
                >
                  Find conversation for payment
                </Link>
              )}
            </section>
            <section className="panel stack">
              <h2>Other account activity</h2>
              {all
                .filter((x) => x.userId === t.userId && x !== t)
                .map((x) => (
                  <Payment key={x.txnId} t={x} />
                ))}
              {all.filter((x) => x.userId === t.userId).length === 1 &&
                "No other payments."}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
