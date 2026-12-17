"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Coins,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  XCircle,
  ExternalLink,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Badge } from "@/components/ui/Badge";
import {
  useTransactions,
  grantTransactionCredits,
  verifyPendingTransaction,
  getStatusBadgeVariant,
  getCreditsBadgeVariant,
} from "@/lib/transactionsStore";

function TransactionInspectContent() {
  const params = useParams<{ txnId: string }>();
  const router = useRouter();
  const transactions = useTransactions();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyQuery, setHistoryQuery] = useState("");

  const txnId = decodeURIComponent(params?.txnId || "");

  const inspectedTxn = useMemo(
    () => transactions.find((t) => t.txnId === txnId) ?? null,
    [transactions, txnId]
  );

  const userTransactions = useMemo(() => {
    if (!inspectedTxn) return [];
    return transactions.filter((t) => t.userId === inspectedTxn.userId);
  }, [transactions, inspectedTxn]);

  const filteredUserTransactions = useMemo(() => {
    if (!historyQuery.trim()) return userTransactions;
    const q = historyQuery.trim().toLowerCase();
    return userTransactions.filter(
      (t) =>
        t.txnId.toLowerCase().includes(q) ||
        t.utr.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q) ||
        t.paymentMethod.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        t.creditsStatus.toLowerCase().includes(q)
    );
  }, [userTransactions, historyQuery]);

  const userStats = useMemo(() => {
    return {
      total: userTransactions.length,
      successful: userTransactions.filter((t) => t.status === "Successful")
        .length,
      pending: userTransactions.filter((t) => t.status === "Pending").length,
      failed: userTransactions.filter((t) => t.status === "Failed").length,
    };
  }, [userTransactions]);

  const handleCopy = (value: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard?.writeText(value);
    setCopiedId(value);
    setTimeout(() => setCopiedId((prev) => (prev === value ? null : prev)), 1800);
  };

  if (!inspectedTxn) {
    return (
      <AppShell bgClass="bg-[#F3F4F6]">
        <TopBar title="Transaction Details" hideSearch />
        <div className="p-6 lg:p-8">
          <div className="mx-auto max-w-lg rounded-[24px] border border-white/70 bg-white p-8 text-center shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
            <AlertCircle className="mx-auto h-10 w-10 text-[#C99016]" />
            <h1 className="mt-4 text-[18px] font-semibold text-[#0F2A3F]">
              Transaction Not Found
            </h1>
            <p className="mt-1.5 text-[13px] text-[#5C7488]">
              No transaction record matched ID{" "}
              <span className="font-mono font-semibold text-[#0F2A3F]">
                {txnId}
              </span>
              .
            </p>
            <Link
              href="/transactions"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-[#2780C4] px-5 text-[13px] font-semibold text-white hover:bg-[#1E6BA8]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Transactions Ledger
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell bgClass="bg-[#F3F4F6]">
      <TopBar
        leftContent={
          <div className="flex items-center gap-2 text-[13px]">
            <Link
              href="/transactions"
              className="font-medium text-[#5C7488] transition-colors hover:text-[#2780C4]"
            >
              Transactions Ledger
            </Link>
            <ChevronRight className="h-4 w-4 text-[#8A9AAB]" />
            <span className="font-mono font-semibold text-[#0F2A3F]">
              {inspectedTxn.txnId}
            </span>
          </div>
        }
        searchPlaceholder="Search user's TXN ID, UTR, type, or status..."
        searchValue={historyQuery}
        onSearchChange={setHistoryQuery}
      />

      <div className="w-full space-y-6 p-6 lg:p-8">
        {/* Back Link */}
        <div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5C7488] transition-colors hover:text-[#2780C4]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Transactions Ledger
          </Link>
        </div>

        {/* Inspected Transaction Detail Card */}
        <section className="rounded-[24px] border border-white/70 bg-white p-6 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAEEF3] pb-5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A9AAB]">
                Inspected Transaction
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="font-mono text-[22px] font-bold text-[#0F2A3F]">
                  {inspectedTxn.txnId}
                </h1>
                <button
                  type="button"
                  onClick={() => handleCopy(inspectedTxn.txnId)}
                  className="rounded-lg border border-[#EAEEF3] p-1.5 text-[#5C7488] hover:bg-[#F6F9FC] hover:text-[#0F2A3F] cursor-pointer"
                  aria-label="Copy Transaction ID"
                >
                  {copiedId === inspectedTxn.txnId ? (
                    <Check className="h-3.5 w-3.5 text-[#2F8F5C]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <Badge
                  variant={getStatusBadgeVariant(inspectedTxn.status)}
                  dot
                >
                  {inspectedTxn.status}
                </Badge>
                <Badge
                  variant={getCreditsBadgeVariant(inspectedTxn.creditsStatus)}
                >
                  {inspectedTxn.creditsStatus === "Credited"
                    ? `+${inspectedTxn.creditsAmount} Credits Added`
                    : inspectedTxn.creditsStatus === "Debited"
                      ? `-${inspectedTxn.creditsAmount} Credits Redeemed`
                      : inspectedTxn.creditsStatus === "Refunded"
                        ? `+${inspectedTxn.creditsAmount} Credits Refunded`
                        : inspectedTxn.creditsStatus}
                </Badge>
              </div>
              <p className="mt-1 font-mono text-[12px] text-[#8A9AAB]">
                UTR / Reference: {inspectedTxn.utr} • {inspectedTxn.timestamp}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {inspectedTxn.linkedTicketId && (
                <Link
                  href={`/tickets/${inspectedTxn.linkedTicketId}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#EAEEF3] bg-white px-4 text-[13px] font-semibold text-[#2780C4] hover:bg-[#F6F9FC]"
                >
                  Ticket #{inspectedTxn.linkedTicketId}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}

              {inspectedTxn.status === "Pending" && (
                <button
                  type="button"
                  onClick={() => verifyPendingTransaction(inspectedTxn.txnId)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FBF3DC] px-4 text-[13px] font-semibold text-[#9C6B08] transition-colors hover:bg-[#F5E7BE] cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  Re-check Gateway Status
                </button>
              )}

              {inspectedTxn.status === "Successful" &&
                inspectedTxn.creditsStatus === "Not Credited" &&
                inspectedTxn.creditsAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => grantTransactionCredits(inspectedTxn.txnId)}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2780C4] px-4 text-[13px] font-semibold text-white shadow-[0_4px_12px_-2px_rgba(39,128,196,0.35)] transition-colors hover:bg-[#1E6BA8] cursor-pointer"
                  >
                    <Coins className="h-4 w-4" />
                    Sync &amp; Grant +{inspectedTxn.creditsAmount} Credits
                  </button>
                )}
            </div>
          </div>

          {/* Credits Audit Callout */}
          <div
            className={`mt-5 rounded-2xl border p-4 ${
              inspectedTxn.creditsAwarded
                ? "border-[#CDE8D6] bg-[#F2FBF5]"
                : inspectedTxn.creditsStatus === "Not Credited" &&
                    inspectedTxn.status === "Successful"
                  ? "border-[#F7CACA] bg-[#FEF4F4]"
                  : "border-[#EAEEF3] bg-[#F8FAFC]"
            }`}
          >
            <div className="flex items-start gap-3">
              {inspectedTxn.creditsAwarded ? (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2F8F5C]" />
              ) : inspectedTxn.status === "Failed" ? (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D14B4B]" />
              ) : (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C99016]" />
              )}
              <div className="text-[13px] leading-relaxed text-[#0F2A3F]">
                <p className="font-semibold">
                  {inspectedTxn.creditsStatus === "Credited"
                    ? `Credits Verified: +${inspectedTxn.creditsAmount} credits added`
                    : inspectedTxn.creditsStatus === "Debited"
                      ? `Withdrawal Redemption: ${inspectedTxn.creditsAmount} credits debited for ${inspectedTxn.amount} payout`
                      : inspectedTxn.creditsStatus === "Refunded"
                        ? `Payout Failed: ${inspectedTxn.creditsAmount} credits refunded to wallet`
                        : inspectedTxn.creditsStatus === "Not Credited" &&
                            inspectedTxn.status === "Successful"
                          ? `Action Needed: Payment succeeded, but +${inspectedTxn.creditsAmount} credits were not added`
                          : inspectedTxn.status === "Pending"
                            ? "Transaction is still pending gateway settlement"
                            : inspectedTxn.creditsStatus === "N/A"
                              ? "No wallet credits associated with this transaction type"
                              : "Transaction failed — no credits issued"}
                </p>
                <p className="mt-1 text-[12px] text-[#5C7488]">
                  {inspectedTxn.notes}
                </p>
              </div>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <MetaField label="User" value={inspectedTxn.userName} />
            <MetaField
              label="Account ID"
              value={`${inspectedTxn.userId} (${inspectedTxn.userRole})`}
            />
            <MetaField label="Type" value={inspectedTxn.type} />
            <MetaField label="Amount" value={inspectedTxn.amount} bold />
            <MetaField
              label="Method / Gateway"
              value={`${inspectedTxn.paymentMethod} • ${inspectedTxn.gateway}`}
            />
            <MetaField
              label={inspectedTxn.bankDetails ? "Bank Account" : "Credited At"}
              value={
                inspectedTxn.bankDetails ||
                inspectedTxn.creditedAt ||
                "—"
              }
            />
          </div>
        </section>

        {/* All Transactions of That User */}
        <section className="overflow-hidden rounded-[24px] border border-white/70 bg-white shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAEEF3] px-6 py-5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A9AAB]">
                User Transaction History
              </span>
              <h2 className="mt-0.5 text-[17px] font-semibold text-[#0F2A3F]">
                All Transactions for {inspectedTxn.userName}{" "}
                <span className="text-[13px] font-normal text-[#8A9AAB]">
                  ({inspectedTxn.userId} • {inspectedTxn.userRole})
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[230px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A9AAB]" />
                <input
                  type="text"
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                  placeholder="Search TXN ID, UTR, type..."
                  className="h-9 w-full rounded-xl border border-[#EAEEF3] bg-[#F8FAFC] pl-8.5 pr-8 text-[12px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:bg-white focus:outline-none"
                />
                {historyQuery && (
                  <button
                    type="button"
                    onClick={() => setHistoryQuery("")}
                    aria-label="Clear transaction history search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A9AAB] hover:text-[#0F2A3F] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="rounded-full bg-[#F6F9FC] px-3 py-1 font-medium text-[#5C7488]">
                  Total: <strong className="text-[#0F2A3F]">{userStats.total}</strong>
                </span>
                <span className="rounded-full bg-[#E8F4EC] px-3 py-1 font-medium text-[#2F8F5C]">
                  Successful: <strong>{userStats.successful}</strong>
                </span>
                <span className="rounded-full bg-[#FBF3DC] px-3 py-1 font-medium text-[#C99016]">
                  Pending: <strong>{userStats.pending}</strong>
                </span>
                <span className="rounded-full bg-[#FCEDED] px-3 py-1 font-medium text-[#D14B4B]">
                  Failed: <strong>{userStats.failed}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E8EDF2] bg-[#FCFCFD] text-[11px] font-bold uppercase tracking-[0.05em] text-[#8A9AAB]">
                  <th className="whitespace-nowrap px-5 py-4">
                    Transaction ID / UTR
                  </th>
                  <th className="whitespace-nowrap px-5 py-4">Type &amp; Method</th>
                  <th className="whitespace-nowrap px-5 py-4">Amount</th>
                  <th className="whitespace-nowrap px-5 py-4">TXN Status</th>
                  <th className="whitespace-nowrap px-5 py-4">Credits Status</th>
                  <th className="whitespace-nowrap px-5 py-4">Timestamp</th>
                  <th className="whitespace-nowrap px-5 py-4 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEEF3]">
                {filteredUserTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-10 text-center text-[13px] text-[#5C7488]"
                    >
                      No transactions match &ldquo;{historyQuery}&rdquo; for{" "}
                      {inspectedTxn.userName}.
                    </td>
                  </tr>
                ) : (
                  filteredUserTransactions.map((txn) => {
                  const isCurrent = txn.txnId === inspectedTxn.txnId;
                  return (
                    <tr
                      key={txn.txnId}
                      onClick={() => router.push(`/transactions/${txn.txnId}`)}
                      className={`cursor-pointer transition-colors hover:bg-[#F6F9FC] ${
                        isCurrent ? "bg-[#EAF3FB]/60" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px] font-semibold text-[#2780C4]">
                            {txn.txnId}
                          </span>
                          {isCurrent && (
                            <span className="rounded-full bg-[#2780C4] px-2 py-0.5 text-[10px] font-semibold text-white">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#8A9AAB]">
                          UTR: {txn.utr}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="text-[13px] font-medium text-[#0F2A3F]">
                          {txn.type}
                        </div>
                        <div className="text-[11px] text-[#8A9AAB]">
                          {txn.paymentMethod}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[13px] font-semibold text-[#0F2A3F]">
                        {txn.amount}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <Badge variant={getStatusBadgeVariant(txn.status)} dot>
                          {txn.status}
                        </Badge>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {txn.creditsStatus === "Credited" ? (
                          <Badge variant="success">
                            Yes (+{txn.creditsAmount} Credits)
                          </Badge>
                        ) : txn.creditsStatus === "Not Credited" ? (
                          <Badge variant="urgent">
                            No (0 / {txn.creditsAmount} Credits)
                          </Badge>
                        ) : txn.creditsStatus === "Pending" ? (
                          <Badge variant="pending">
                            Pending (+{txn.creditsAmount} Credits)
                          </Badge>
                        ) : txn.creditsStatus === "Debited" ? (
                          <Badge variant="info">
                            -{txn.creditsAmount} Credits (Redeemed)
                          </Badge>
                        ) : txn.creditsStatus === "Refunded" ? (
                          <Badge variant="pending">
                            +{txn.creditsAmount} Credits (Refunded)
                          </Badge>
                        ) : (
                          <Badge variant="neutral">N/A</Badge>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[12px] text-[#5C7488]">
                        {txn.timestamp}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        {isCurrent ? (
                          <span className="text-[12px] font-medium text-[#8A9AAB]">
                            Viewing
                          </span>
                        ) : (
                          <Link
                            href={`/transactions/${txn.txnId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-[#2780C4] hover:bg-[#EAF3FB]"
                          >
                            Inspect
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function TransactionInspectPage() {
  return (
    <Suspense
      fallback={
        <AppShell bgClass="bg-[#F3F4F6]">
          <TopBar title="Transaction Details" hideSearch />
          <div className="p-6 lg:p-8">
            <div className="h-48 animate-pulse rounded-[24px] bg-white/80" />
          </div>
        </AppShell>
      }
    >
      <TransactionInspectContent />
    </Suspense>
  );
}

function MetaField({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#EAEEF3] bg-[#FCFCFD] p-3">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8A9AAB]">
        {label}
      </div>
      <div
        className={`mt-1 text-[13px] text-[#0F2A3F] ${
          bold ? "font-bold" : "font-medium"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
