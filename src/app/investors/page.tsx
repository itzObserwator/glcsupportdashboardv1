"use client";

import React, { useState } from "react";
import {
  MoreHorizontal,
  Map,
  Filter,
  Download,
  Award,
  AlertCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { CountUp } from "@/components/ui/CountUp";

const VELOCITY_FILTERS = [
  "All Users (3,420)",
  "VIP / High-Yield",
  "Pending KYC",
  "Escrow Holds (28)",
];

interface InvestorRecord {
  id: string;
  name: string;
  initials: string;
  code: string;
  acquired: string;
  tier: string;
  kycStatus: string;
  kycVariant: "success" | "pending";
  balance: string;
  balanceNote?: string;
  status: string;
  ltv: string;
}

const INVESTORS: InvestorRecord[] = [
  {
    id: "arjun",
    name: "Arjun V.",
    initials: "AV",
    code: "#INV-0992",
    acquired: "Acquired Q3 '23",
    tier: "Platinum",
    kycStatus: "Verified",
    kycVariant: "success",
    balance: "₹0.00",
    balanceNote: "Escrow Flag",
    status: "Active",
    ltv: "₹1.2 Cr",
  },
  {
    id: "neha",
    name: "Neha K.",
    initials: "NK",
    code: "#INV-4105 • Silver",
    acquired: "Acquired Q1 '24",
    tier: "Silver",
    kycStatus: "Pending Aadhaar",
    kycVariant: "pending",
    balance: "₹45.0 L",
    status: "Review",
    ltv: "₹45.0 L",
  },
];

export default function InvestorsPage() {
  const [activeFilter, setActiveFilter] = useState(VELOCITY_FILTERS[0]);
  const [selectedInvestorId, setSelectedInvestorId] = useState("arjun");
  const [routed, setRouted] = useState(false);

  const selected =
    INVESTORS.find((inv) => inv.id === selectedInvestorId) || INVESTORS[0];

  return (
    <AppShell bgClass="bg-[#F3F4F6]">
      <TopBar title="Users" />
      <div className="w-full space-y-6 p-6 lg:p-8">
        {/* Top Row: System Velocity (40%) + Asset Allocation Matrix (60%) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Quadrant 1: System Velocity */}
          <section className="flex flex-col justify-between rounded-[32px] border border-white bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] lg:col-span-5">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-[18px] font-semibold text-[#0F2A3F]">
                  System Velocity
                </h1>
                <p className="text-[12px] text-[#8A9AAB]">
                  Real-time throughput metrics
                </p>
              </div>
              <button
                type="button"
                className="rounded-lg p-1.5 text-[#5C7488] hover:bg-[#F6F9FC]"
                aria-label="System velocity options"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>

            {/* Radial Gauge */}
            <div className="my-6 flex flex-col items-center justify-center">
              <div className="relative flex h-44 w-44 items-center justify-center">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#EAEEF3"
                    strokeWidth="9"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#2780C4"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray="283 302"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[32px] font-bold text-[#0F2A3F]">
                    <CountUp value={94} />
                    <span className="text-[18px]">%</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#2780C4]">
                    Fully Verified
                  </span>
                </div>
              </div>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap gap-2">
              {VELOCITY_FILTERS.map((f) => {
                const active = f === activeFilter;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setActiveFilter(f)}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#2780C4] text-white"
                        : "bg-[#F6F9FC] text-[#5C7488] hover:bg-[#EAF3FB] hover:text-[#2780C4]"
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Quadrant 2: Asset Allocation Matrix */}
          <section className="flex flex-col justify-between rounded-[32px] border border-white bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] lg:col-span-7">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0F2A3F]">
                  Asset Allocation Matrix
                </h2>
                <p className="text-[12px] text-[#8A9AAB]">
                  Capital deployment across zones
                </p>
              </div>
              <Map className="h-5 w-5 text-[#5C7488]" strokeWidth={1.5} />
            </div>

            <div className="my-6 space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-[#0F2A3F]">
                  Global Deployment Status
                </span>
                <span className="font-bold text-[#0F2A3F]">
                  <CountUp value={482.5} decimals={1} prefix="₹" suffix=" Cr" />
                </span>
              </div>

              {/* Segmented Linear Bar */}
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#EAEEF3]">
                <div className="w-[65%] bg-[#2780C4]" />
                <div className="w-[25%] bg-[#2780C4]/55" />
                <div className="w-[10%] bg-[#2780C4]/25" />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1 text-[11px] text-[#5C7488]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#2780C4]" />
                  Fully Executed (65%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#2780C4]/55" />
                  Pending Deployment (25%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#2780C4]/25" />
                  Escrow Holds (10%)
                </span>
              </div>
            </div>

            {/* Floating Zone Cards */}
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#EAEEF3] bg-[#FCFCFD] px-4 py-3 shadow-xs">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2780C4] text-white">
                  <Map className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[#0F2A3F]">
                    Medchal Zone
                  </p>
                  <p className="text-[11px] text-[#5C7488]">₹120 Cr Active</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[#EAEEF3] bg-[#FCFCFD] px-4 py-3 shadow-xs">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2780C4] text-white">
                  <Map className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[#0F2A3F]">
                    Vikarabad Project
                  </p>
                  <p className="text-[11px] text-[#5C7488]">₹85 Cr Pending</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Bottom Row: Forensic Ledger (65%) + 360 Focus Dossier (35%) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Quadrant 3: Forensic Ledger */}
          <section className="overflow-hidden rounded-[32px] border border-white bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)] lg:col-span-8">
            <div className="flex items-center justify-between border-b border-[#EAEEF3] px-6 py-5">
              <h2 className="text-[18px] font-semibold text-[#0F2A3F]">
                Forensic Ledger
              </h2>
              <div className="flex items-center gap-2 text-[#5C7488]">
                <button
                  type="button"
                  className="rounded-lg p-2 hover:bg-[#F6F9FC]"
                  aria-label="Filter ledger"
                >
                  <Filter className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  className="rounded-lg p-2 hover:bg-[#F6F9FC]"
                  aria-label="Export ledger"
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto p-4">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-[#E8EDF2] text-[11px] font-semibold text-[#5C7488]">
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">KYC Status</th>
                    <th className="px-4 py-3">Balance / LTV</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEEF3]">
                  {INVESTORS.map((inv) => {
                    const active = inv.id === selectedInvestorId;
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => {
                          setSelectedInvestorId(inv.id);
                          setRouted(false);
                        }}
                        className={`cursor-pointer transition-colors ${
                          active ? "bg-[#F6F9FC]" : "hover:bg-[#FCFCFD]"
                        }`}
                      >
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar
                              initials={inv.initials}
                              size="md"
                              variant={active ? "blue" : "slate"}
                            />
                            <div>
                              <p className="text-[14px] font-semibold text-[#0F2A3F]">
                                {inv.name}
                              </p>
                              <p className="text-[11px] text-[#8A9AAB]">
                                {inv.code}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant={inv.kycVariant} dot>
                            {inv.kycStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <p className="flex items-center gap-1 text-[13px] font-semibold text-[#0F2A3F]">
                            {inv.balanceNote && (
                              <AlertCircle className="h-3.5 w-3.5 text-[#D14B4B]" />
                            )}
                            {inv.balance}
                          </p>
                          {inv.balanceNote && (
                            <p className="text-[10px] text-[#8A9AAB]">
                              {inv.balanceNote}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4 text-[13px] font-medium text-[#5C7488]">
                          {inv.status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Quadrant 4: 360 Focus Dossier */}
          <section className="flex flex-col justify-between rounded-[32px] border border-white bg-white/90 p-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)] lg:col-span-4">
            <div>
              <div className="flex items-start justify-between">
                <Avatar
                  initials={selected.initials}
                  size="xl"
                  variant="dark"
                  rounded="square"
                />
                <Badge variant="info">
                  <Award className="h-3 w-3" />
                  {selected.tier}
                </Badge>
              </div>

              <h3 className="mt-6 text-[22px] font-semibold text-[#2780C4]">
                {selected.name}
              </h3>
              <p className="mt-1 text-[12px] text-[#5C7488]">
                {selected.code} • {selected.acquired}
              </p>

              <div className="mt-8">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A9AAB]">
                  Lifetime Value (LTV)
                </p>
                <p className="mt-1 text-[34px] font-bold tracking-tight text-[#2780C4]">
                  {selected.ltv}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRouted(true)}
              className="mt-8 h-12 w-full rounded-full bg-[#2780C4] text-[11px] font-semibold uppercase tracking-[0.08em] text-white shadow-[0_6px_16px_-4px_rgba(39,128,196,0.4)] transition-colors hover:bg-[#1E6BA8] cursor-pointer"
            >
              {routed ? "Routed to Wealth Manager ✓" : "Route to Wealth Manager"}
            </button>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
