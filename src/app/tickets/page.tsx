"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  Plus,
  TrendingUp,
  Smartphone,
  Mail,
  Clock,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Badge } from "@/components/ui/Badge";
import { CreateManualTicketModal } from "@/components/tickets/CreateManualTicketModal";
import { useTickets, type TicketItem } from "@/lib/ticketsStore";

type TabKey = "open" | "closed" | "sla";

function OriginIcon({ type }: { type: TicketItem["originType"] }) {
  switch (type) {
    case "user":
      return <Smartphone className="h-4 w-4 text-[#2780C4]" strokeWidth={1.75} />;
    case "agent":
      return <TrendingUp className="h-4 w-4 text-[#2F8F5C]" strokeWidth={1.75} />;
    case "field":
      return <UserCheck className="h-4 w-4 text-[#9B59B6]" strokeWidth={1.75} />;
    case "email":
      return <Mail className="h-4 w-4 text-[#5C7488]" strokeWidth={1.75} />;
  }
}

export default function TicketsPage() {
  const router = useRouter();
  const tickets = useTickets();
  const [activeTab, setActiveTab] = useState<TabKey>("open");
  const [query, setQuery] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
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
      { opacity: 0, y: 14 },
      {
        opacity: 1,
        y: 0,
        duration: 0.35,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform",
      }
    );

    return () => {
      tween.kill();
    };
  }, [activeTab]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (activeTab === "open" && t.stage === "closed") return false;
      if (activeTab === "closed" && t.stage !== "closed") return false;
      if (activeTab === "sla" && (!t.slaRisk || t.stage === "closed"))
        return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          t.id.toLowerCase().includes(q) ||
          t.submitter.toLowerCase().includes(q) ||
          t.issue.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, activeTab, query]);

  const counts = useMemo(
    () => ({
      open: tickets.filter((t) => t.stage !== "closed").length,
      closed: tickets.filter((t) => t.stage === "closed").length,
      sla: tickets.filter((t) => t.slaRisk && t.stage !== "closed").length,
    }),
    [tickets]
  );

  const tabs: { key: TabKey; label: string; icon?: React.ReactNode }[] = [
    { key: "open", label: `Open (${counts.open})` },
    {
      key: "closed",
      label: `Closed (${counts.closed})`,
      icon: <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />,
    },
    {
      key: "sla",
      label: `SLA Risk (${counts.sla})`,
      icon: <span className="h-2 w-2 rounded-full bg-[#EF4444]" />,
    },
  ];

  return (
    <AppShell bgClass="bg-[#F3F4F6]">
      <TopBar
        title="Tickets"
        searchPlaceholder="Search by Ticket ID, User Name, or Land ID..."
        searchValue={query}
        onSearchChange={setQuery}
      />

      <div className="w-full space-y-6 p-6 lg:p-8">
        {/* Segmented Filter Tabs + Primary CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            className="inline-flex flex-wrap items-center gap-1.5 rounded-[16px] border border-white/60 bg-white/70 p-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] backdrop-blur-md"
            role="tablist"
            aria-label="Ticket queue filters"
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

          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2780C4] px-6 text-[13px] font-semibold text-white shadow-[0_4px_12px_-2px_rgba(39,128,196,0.35)] transition-colors hover:bg-[#1E6BA8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2780C4] focus-visible:ring-offset-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            Create Manual Ticket
          </button>
        </div>

        {/* Ticket Table */}
        <div className="overflow-hidden rounded-[24px] border border-white/70 bg-white shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8EDF2] bg-[#FCFCFD] text-[11px] font-bold uppercase tracking-[0.05em] text-[#8A9AAB]">
                  <th className="whitespace-nowrap px-5 py-4">Ticket ID</th>
                  <th className="whitespace-nowrap px-5 py-4">Raised By</th>
                  <th className="px-5 py-4">Issue</th>
                  <th className="whitespace-nowrap px-5 py-4">Origin</th>
                  <th className="whitespace-nowrap px-5 py-4">Created</th>
                  <th className="whitespace-nowrap px-5 py-4">Status</th>
                  <th className="whitespace-nowrap px-5 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody ref={tbodyRef} className="divide-y divide-[#EAEEF3]">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-[13px] text-[#5C7488]"
                    >
                      No tickets match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      onClick={() => router.push(`/tickets/${ticket.id}`)}
                      className="cursor-pointer transition-colors hover:bg-[#F6F9FC]"
                    >
                      <td className="whitespace-nowrap px-5 py-5">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="text-[13px] font-bold text-[#2780C4] hover:underline"
                        >
                          #{ticket.id}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-5 py-5">
                        <div className="text-[14px] font-semibold text-[#0F2A3F]">
                          {ticket.submitter}
                        </div>
                        <div className="text-[12px] font-medium text-[#8A9AAB]">
                          {ticket.tier}
                        </div>
                      </td>
                      <td className="max-w-[220px] px-5 py-5 xl:max-w-[300px]">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          title={ticket.issue}
                          className="block truncate text-[14px] font-medium text-[#0F2A3F] hover:text-[#2780C4]"
                        >
                          {ticket.issue}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-5 py-5">
                        <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#0F2A3F]">
                          <OriginIcon type={ticket.originType} />
                          {ticket.origin}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-[13px] font-medium text-[#5C7488]">
                        {ticket.createdAt || "15 Dec 2026"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-5">
                        <Badge variant={ticket.statusVariant} className="whitespace-nowrap">
                          {ticket.stage === "closed" ? (
                            <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                          ) : ticket.statusVariant === "urgent" ? (
                            <AlertCircle className="h-3 w-3" strokeWidth={2} />
                          ) : (
                            <Clock className="h-3 w-3" strokeWidth={2} />
                          )}
                          {ticket.status}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-right">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#2780C4] px-4 text-[12px] font-semibold text-white shadow-[0_2px_8px_rgba(39,128,196,0.25)] transition-colors hover:bg-[#1E6BA8]"
                        >
                          <span>View</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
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
      <CreateManualTicketModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </AppShell>
  );
}
