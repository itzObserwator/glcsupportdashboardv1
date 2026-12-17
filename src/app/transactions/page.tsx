"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Check,
  Search,
  ArrowRight,
  X,
  XCircle,
  ArrowUpRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Badge } from "@/components/ui/Badge";
import {
  useTransactions,
  getStatusBadgeVariant,
} from "@/lib/transactionsStore";

type FilterTab =
  | "all"
  | "successful"
  | "pending"
  | "failed"
  | "withdrawals"
  | "missing_credits";

export default function TransactionsLedgerPage() {
  const router = useRouter();
  const transactions = useTransactions();
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const tbodyRef = useRef<HTMLTableSectionElement>(null);

  useEffect(() => {
    const tbody = tbodyRef.current;
    if (!tbody) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;

    const rows = tbody.querySelectorAll("tr");
    if (!rows.length) return;

    const tween = gsap.fromTo(
      rows,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.3,
        stagger: 0.04,
        ease: "power2.out",
        clearProps: "transform",
      }
    );

    return () => {
      tween.kill();
    };
  }, [activeTab]);

  const counts = useMemo(
    () => ({
      all: transactions.length,
      successful: transactions.filter((t) => t.status === "Successful").length,
      pending: transactions.filter((t) => t.status === "Pending").length,
      failed: transactions.filter((t) => t.status === "Failed").length,
      withdrawals: transactions.filter((t) => t.type === "Withdrawal").length,
      missingCredits: transactions.filter(
        (t) =>
          t.status !== "Failed" &&
          t.creditsAmount > 0 &&
          (t.creditsStatus === "Not Credited" || t.creditsStatus === "Pending")
      ).length,
    }),
    [transactions]
  );

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (activeTab === "successful" && t.status !== "Successful") return false;
      if (activeTab === "pending" && t.status !== "Pending") return false;
      if (activeTab === "failed" && t.status !== "Failed") return false;
      if (activeTab === "withdrawals" && t.type !== "Withdrawal") return false;
      if (
        activeTab === "missing_credits" &&
        !(
          t.status !== "Failed" &&
          t.creditsAmount > 0 &&
          (t.creditsStatus === "Not Credited" || t.creditsStatus === "Pending")
        )
      ) {
        return false;
      }

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          t.txnId.toLowerCase().includes(q) ||
          t.utr.toLowerCase().includes(q) ||
          t.userName.toLowerCase().includes(q) ||
          t.userId.toLowerCase().includes(q) ||
          (t.linkedTicketId?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [transactions, activeTab, query]);

  const handleCopy = (value: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard?.writeText(value);
    setCopiedId(value);
    setTimeout(() => setCopiedId((prev) => (prev === value ? null : prev)), 1800);
  };

  const handleQuickLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredTransactions.length > 0) {
      router.push(`/transactions/${filteredTransactions[0].txnId}`);
    }
  };

  const tabs: { key: FilterTab; label: string; icon?: React.ReactNode }[] = [
    { key: "all", label: `All (${counts.all})` },
    {
      key: "successful",
      label: `Successful (${counts.successful})`,
      icon: <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />,
    },
    {
      key: "pending",
      label: `Pending (${counts.pending})`,
      icon: <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />,
    },
    {
      key: "failed",
      label: `Failed (${counts.failed})`,
      icon: <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />,
    },
    {
      key: "withdrawals",
      label: `Withdrawals (${counts.withdrawals})`,
      icon: <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />,
    },
    {
      key: "missing_credits",
      label: `Missing Credits (${counts.missingCredits})`,
      icon: <span className="h-2 w-2 rounded-full bg-[#EF4444]" />,
    },
  ];

  return (
    <AppShell bgClass="bg-[#F3F4F6]">
      <TopBar
        title="Transactions Ledger"
        searchPlaceholder="Search Transaction ID, UTR, User, or Ticket ID..."
        searchValue={query}
        onSearchChange={setQuery}
      />

      <div className="w-full space-y-6 p-6 lg:p-8">
        {/* Quick Lookup Banner + Summary Metrics */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Quick TXN Lookup Card */}
          <form
            onSubmit={handleQuickLookupSubmit}
            className="flex flex-col justify-between rounded-[24px] border border-white/70 bg-white p-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)] lg:col-span-6"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A9AAB]">
                Instant Verification
              </span>
              <h2 className="mt-1 text-[16px] font-semibold text-[#0F2A3F]">
                Check Transaction ID Status &amp; Credits
              </h2>
              <p className="mt-0.5 text-[12px] text-[#5C7488]">
                Enter a Transaction ID or 12-digit UTR to verify whether payment
                is pending or successful and confirm credit allocation.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9AAB]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. TXN-904821 or 435109882714"
                  className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F8FAFC] pl-10 pr-4 text-[13px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={filteredTransactions.length === 0}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2780C4] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1E6BA8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Verify TXN
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-6">
            <div className="flex flex-col justify-between rounded-[24px] border border-white/70 bg-white p-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#8A9AAB]">
                  Successful
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F4EC] text-[#2F8F5C]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3">
                <p className="text-[26px] font-bold leading-none text-[#0F2A3F]">
                  {counts.successful}
                </p>
                <p className="mt-1.5 text-[11px] text-[#5C7488]">
                  Settled in ledger
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[24px] border border-white/70 bg-white p-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#8A9AAB]">
                  Pending
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FBF3DC] text-[#C99016]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3">
                <p className="text-[26px] font-bold leading-none text-[#0F2A3F]">
                  {counts.pending}
                </p>
                <p className="mt-1.5 text-[11px] text-[#5C7488]">
                  Awaiting gateway
                </p>
              </div>
            </div>

            <div className="col-span-2 flex flex-col justify-between rounded-[24px] border border-white/70 bg-white p-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)] sm:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#8A9AAB]">
                  Uncredited
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FCEDED] text-[#D14B4B]">
                  <Coins className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3">
                <p className="text-[26px] font-bold leading-none text-[#D14B4B]">
                  {counts.missingCredits}
                </p>
                <p className="mt-1.5 text-[11px] text-[#5C7488]">
                  Credits not synced
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            className="inline-flex flex-wrap items-center gap-1.5 rounded-[16px] border border-white/60 bg-white/70 p-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] backdrop-blur-md"
            role="tablist"
            aria-label="Transaction ledger filters"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex h-[43.5px] items-center gap-2 rounded-[14px] px-5 text-[13px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#2780C4] text-white shadow-xs"
                      : "text-[#5C7488] hover:bg-white/80 hover:text-[#0F2A3F]"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {query.trim() && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EAEEF3] bg-white px-4 text-[12px] font-medium text-[#5C7488] hover:text-[#0F2A3F] cursor-pointer"
            >
              Clear search
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Transactions Database Table */}
        <div className="overflow-hidden rounded-[24px] border border-white/70 bg-white shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E8EDF2] bg-[#FCFCFD] text-[11px] font-bold uppercase tracking-[0.05em] text-[#8A9AAB]">
                  <th className="whitespace-nowrap px-5 py-4">
                    Transaction ID / UTR
                  </th>
                  <th className="whitespace-nowrap px-5 py-4">User / Role</th>
                  <th className="whitespace-nowrap px-5 py-4">Type &amp; Method</th>
                  <th className="whitespace-nowrap px-5 py-4">Amount</th>
                  <th className="whitespace-nowrap px-5 py-4">TXN Status</th>
                  <th className="whitespace-nowrap px-5 py-4">
                    Credits Status
                  </th>
                  <th className="whitespace-nowrap px-5 py-4">Timestamp</th>
                  <th className="whitespace-nowrap px-5 py-4 text-right">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody ref={tbodyRef} className="divide-y divide-[#EAEEF3]">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-6 py-12 text-center text-[13px] text-[#5C7488]"
                    >
                      No transactions found matching &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((txn) => (
                    <tr
                      key={txn.txnId}
                      onClick={() => router.push(`/transactions/${txn.txnId}`)}
                      className="cursor-pointer transition-colors hover:bg-[#F6F9FC]"
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px] font-semibold text-[#2780C4]">
                            {txn.txnId}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleCopy(txn.txnId, e)}
                            className="rounded p-1 text-[#8A9AAB] hover:bg-[#EAEEF3] hover:text-[#0F2A3F]"
                            title="Copy Transaction ID"
                            aria-label={`Copy ${txn.txnId}`}
                          >
                            {copiedId === txn.txnId ? (
                              <Check className="h-3.5 w-3.5 text-[#2F8F5C]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#8A9AAB]">
                          UTR: {txn.utr}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="text-[13px] font-semibold text-[#0F2A3F]">
                          {txn.userName}
                        </div>
                        <div className="text-[11px] text-[#8A9AAB]">
                          {txn.userRole} • {txn.userId}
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
                        <Link
                          href={`/transactions/${txn.txnId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-[#2780C4] transition-colors hover:bg-[#EAF3FB]"
                        >
                          Inspect
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
