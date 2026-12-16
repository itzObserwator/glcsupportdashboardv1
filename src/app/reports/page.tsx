"use client";

import React, { useState } from "react";
import {
  ChevronRight,
  ShieldCheck,
  Gauge,
  Landmark,
  Users,
  Download,
  MoreHorizontal,
  Pencil,
  Lock,
  Check,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Modal } from "@/components/ui/Modal";
import { CountUp } from "@/components/ui/CountUp";
import { Select } from "@/components/ui/Select";

const DATA_POINTS = [
  "Escrow Clearances (₹)",
  "SLA Breaches",
  "Ticket Volumes",
];

export default function ReportsPage() {
  const [range, setRange] = useState("Last 30 Days");
  const [builderOpen, setBuilderOpen] = useState(false);
  const [selectedPoints, setSelectedPoints] = useState<string[]>([
    "Ticket Volumes",
  ]);
  const [dateRangeFilter, setDateRangeFilter] = useState("Last 30 Days");
  const [tierFilter, setTierFilter] = useState("All Tiers");
  const [originFilter, setOriginFilter] = useState("All Channels");
  const [generatedMsg, setGeneratedMsg] = useState(false);

  const togglePoint = (pt: string) => {
    setSelectedPoints((prev) =>
      prev.includes(pt) ? prev.filter((x) => x !== pt) : [...prev, pt]
    );
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratedMsg(true);
    setTimeout(() => {
      setGeneratedMsg(false);
      setBuilderOpen(false);
    }, 900);
  };

  return (
    <AppShell bgClass="bg-[#F3F4F6]">
      <TopBar
        title="Reports"
        actions={
          <div className="flex items-center gap-3">
            <Select
              value={range}
              onChange={setRange}
              options={["Last 30 Days", "Last 90 Days", "Year to Date"]}
              pill
              ariaLabel="Report date range"
              className="w-[155px]"
            />

            <button
              type="button"
              onClick={() => setBuilderOpen(true)}
              className="h-10 rounded-full bg-[#2780C4] px-5 text-[13px] font-semibold text-white shadow-[0_4px_12px_-2px_rgba(39,128,196,0.35)] transition-colors hover:bg-[#1E6BA8] cursor-pointer"
            >
              Create Custom Report
            </button>
          </div>
        }
      />
      <div className="w-full space-y-8 p-6 lg:p-8">

        {/* 2x2 Analytical Bento Matrix */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Module A: Support & Compliance */}
          <div className="flex flex-col justify-between rounded-[32px] border border-white/80 bg-white p-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-medium text-[#18210E]">
                Support &amp; Compliance
              </h2>
              <ShieldCheck
                className="h-5 w-5 text-[#18210E]/50"
                strokeWidth={1.75}
              />
            </div>

            <div className="my-6 flex justify-center">
              <div className="relative flex h-28 w-48 items-end justify-center overflow-hidden">
                <svg viewBox="0 0 180 95" className="h-full w-full">
                  <path
                    d="M 18 85 A 72 72 0 0 1 162 85"
                    fill="none"
                    stroke="#EAEEF3"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 18 85 A 72 72 0 0 1 155 68"
                    fill="none"
                    stroke="#2780C4"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute bottom-1 text-center">
                  <p className="text-[18px] font-semibold text-[#18210E]">
                    <CountUp value={94} suffix="%" />
                  </p>
                  <p className="text-[12px] text-[#5C7488]">SLA Compliance</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {[
                {
                  title: "SLA Breach & Resolution Audit",
                  desc: "Logs of missed deadlines and fix times.",
                },
                {
                  title: "Channel Volume Matrix",
                  desc: "Ticket counts by User App, Agent App, and Field Officer.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between rounded-xl bg-[#0F2A3F]/[0.05] p-4 transition-colors hover:bg-[#EAF3FB]/70 cursor-pointer"
                >
                  <div>
                    <p className="text-[14px] font-medium text-[#18210E]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#5C7488]">{item.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#5C7488]" />
                </div>
              ))}
            </div>
          </div>

          {/* Module B: Pipeline Velocity */}
          <div className="flex flex-col justify-between rounded-[32px] border border-white/80 bg-white p-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-medium text-[#18210E]">
                Pipeline Velocity
              </h2>
              <Gauge className="h-5 w-5 text-[#18210E]/50" strokeWidth={1.75} />
            </div>

            <div className="my-6 space-y-2.5 py-4">
              <p className="text-[13px] font-medium text-[#5C7488]">
                Clearance Velocity
              </p>
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#E5E2DE]">
                <div className="w-[36%] bg-[#2780C4]/55" />
                <div className="w-[48%] bg-[#2780C4]" />
                <div className="w-[8%] bg-[#2780C4]/35" />
              </div>
              <div className="flex justify-between text-[12px] text-[#5C7488]">
                <span>Intake</span>
                <span>Processing</span>
                <span>Exceptions</span>
              </div>
            </div>

            <div className="space-y-3">
              {[
                {
                  title: "Asset Turn-Back Analysis",
                  desc: "Count of files rejected by field teams.",
                },
                {
                  title: "Clearance Velocity Report",
                  desc: "Average time from AI scan to final legal approval.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between rounded-xl bg-[#0F2A3F]/[0.05] p-4 transition-colors hover:bg-[#EAF3FB]/70 cursor-pointer"
                >
                  <div>
                    <p className="text-[14px] font-medium text-[#18210E]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#5C7488]">{item.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#5C7488]" />
                </div>
              ))}
            </div>
          </div>

          {/* Module C: Financial Ledger */}
          <div className="flex flex-col justify-between rounded-[32px] border border-white/80 bg-white p-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-medium text-[#0F2A3F]">
                Financial Ledger
              </h2>
              <Landmark
                className="h-5 w-5 text-[#18210E]/50"
                strokeWidth={1.75}
              />
            </div>

            <div className="my-8 flex items-center gap-4">
              <span className="text-[40px] font-medium tracking-tight text-[#2780C4]">
                <CountUp value={24.5} decimals={1} prefix="₹" suffix=" Cr" />
              </span>
              <span className="rounded-full bg-[#2780C4]/10 px-3 py-1 text-[12px] font-semibold text-[#2780C4]">
                ↗ +12%
              </span>
            </div>

            <div className="space-y-3">
              {[
                {
                  title: "Escrow Transaction Ledger",
                  desc: "Record of all user fund transfers.",
                },
                {
                  title: "RO Deployment Fee Reconciliation",
                  desc: "Tracks the collected ₹2,500/acre field fees.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between rounded-xl bg-[#0F2A3F]/[0.05] p-4 transition-colors hover:bg-[#EAF3FB]/70 cursor-pointer"
                >
                  <div>
                    <p className="text-[14px] font-medium text-[#18210E]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#5C7488]">{item.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#5C7488]" />
                </div>
              ))}
            </div>
          </div>

          {/* Module D: Investor Relations */}
          <div className="flex flex-col justify-between rounded-[32px] border border-white/80 bg-white p-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-medium text-[#18210E]">
                User Relations
              </h2>
              <Users className="h-5 w-5 text-[#18210E]/50" strokeWidth={1.75} />
            </div>

            <div className="my-6 flex h-32 items-end gap-2.5 pt-4">
              <div className="h-[38%] flex-1 rounded-t-md bg-[#2780C4]/20" />
              <div className="h-[58%] flex-1 rounded-t-md bg-[#2780C4]/45" />
              <div className="h-[78%] flex-1 rounded-t-md bg-[#2780C4]/70" />
              <div className="h-[98%] flex-1 rounded-t-md bg-[#2780C4]" />
            </div>

            <div className="space-y-3">
              {[
                {
                  title: "KYC Drop-Off & Approval Rates",
                  desc: "Aadhaar and PAN card success rates.",
                },
                {
                  title: "Fractional Tier Migration",
                  desc: "Silver to Platinum tier upgrade velocity.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between rounded-xl bg-[#0F2A3F]/[0.05] p-4 transition-colors hover:bg-[#EAF3FB]/70 cursor-pointer"
                >
                  <div>
                    <p className="text-[14px] font-medium text-[#18210E]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#5C7488]">{item.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#5C7488]" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Export Ledger Table */}
        <section className="rounded-[32px] border border-white/80 bg-white p-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <h2 className="text-[16px] font-medium text-[#18210E]">
            Generated &amp; Scheduled Exports
          </h2>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead>
                <tr className="border-b border-[#C6C7BD]/30 text-[13px] font-medium text-[#5C7488]">
                  <th className="py-3.5 pr-4">Report Name</th>
                  <th className="px-4 py-3.5">Format</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="py-3.5 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C6C7BD]/15 text-[14px]">
                <tr>
                  <td className="py-4 pr-4 font-medium text-[#18210E]">
                    Weekly Escrow Clearances
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-semibold text-[#5C7488]">
                      CSV
                    </span>
                  </td>
                  <td className="px-4 py-4 font-medium text-[#2780C4]">
                    ✓ Ready
                  </td>
                  <td className="py-4 pl-4 text-right">
                    <button
                      type="button"
                      className="rounded-lg p-1.5 text-[#2780C4] hover:bg-[#EAF3FB]"
                      aria-label="Download Weekly Escrow Clearances"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-medium text-[#18210E]">
                    Q1 Support Audit
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-semibold text-[#5C7488]">
                      PDF
                    </span>
                  </td>
                  <td className="px-4 py-4 text-[#5C7488]">⏳ 45%</td>
                  <td className="py-4 pl-4 text-right">
                    <button
                      type="button"
                      className="rounded-lg p-1.5 text-[#5C7488] hover:bg-[#F6F9FC]"
                      aria-label="More options"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-medium text-[#18210E]">
                    Daily VO2 Rejection
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-semibold text-[#5C7488]">
                      Excel
                    </span>
                  </td>
                  <td className="px-4 py-4 font-medium text-[#2780C4]">
                    18:00
                  </td>
                  <td className="py-4 pl-4 text-right">
                    <button
                      type="button"
                      className="rounded-lg p-1.5 text-[#5C7488] hover:bg-[#F6F9FC]"
                      aria-label="Edit schedule"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Floating Footer Pill */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-6 py-3 text-[13px] text-[#454840] shadow-[0_4px_16px_rgba(0,0,0,0.05)] backdrop-blur-md">
            <Lock className="h-3.5 w-3.5 text-[#454840]" strokeWidth={1.75} />
            Institutional Ledger: 14,563 Total Cases • Verified by Ram Varma
          </div>
        </div>
      </div>

      {/* Create Custom Report Modal */}
      <Modal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        title="Create Custom Report"
        maxWidthClass="max-w-[800px]"
      >
        <form onSubmit={handleGenerate}>
          <div className="flex items-center justify-between px-8 py-6">
            <h2 className="text-[22px] font-semibold text-[#141B2B]">
              Create Custom Report
            </h2>
            <button
              type="button"
              onClick={() => setBuilderOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#585F6C] hover:bg-[#F6F9FC] cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-8 px-8 py-4 md:grid-cols-2">
            {/* Left Column: Data Points */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#585F6C]">
                Select Data Points
              </p>
              <p className="mt-2 text-[12px] font-medium text-[#585F6C]">
                List of Data Points
              </p>
              <div className="mt-3 space-y-3">
                {DATA_POINTS.map((pt) => {
                  const checked = selectedPoints.includes(pt);
                  return (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => togglePoint(pt)}
                      className={`flex h-12 w-full items-center gap-3 rounded-full border px-4 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                        checked
                          ? "border-[#2780C4] bg-[#EAF3FB]/40 text-[#141B2B]"
                          : "border-[#C3C6D7] bg-white text-[#141B2B] hover:bg-[#F6F9FC]"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          checked
                            ? "border-[#2780C4] bg-[#2780C4] text-white"
                            : "border-[#C3C6D7] bg-white"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
                      </span>
                      <span>{pt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Filters */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#585F6C]">
                Report Filters
              </p>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#585F6C]">
                    Date Range
                  </label>
                  <Select
                    value={dateRangeFilter}
                    onChange={setDateRangeFilter}
                    options={["Last 30 Days", "Last 90 Days", "Q1 2026"]}
                    pill
                    ariaLabel="Date Range"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#585F6C]">
                    User Tier
                  </label>
                  <Select
                    value={tierFilter}
                    onChange={setTierFilter}
                    options={["All Tiers", "Platinum", "Silver"]}
                    pill
                    ariaLabel="User Tier"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#585F6C]">
                    Ticket Origin
                  </label>
                  <Select
                    value={originFilter}
                    onChange={setOriginFilter}
                    options={[
                      "All Channels",
                      "User App",
                      "Agent App",
                      "Field Officer",
                      "Direct Email",
                    ]}
                    pill
                    ariaLabel="Ticket Origin"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-4 border-t border-[#C3C6D7]/50 bg-white px-8 py-6">
            <button
              type="button"
              onClick={() => setBuilderOpen(false)}
              className="h-12 rounded-full border border-[#C3C6D7] px-6 text-[13px] font-medium text-[#141B2B] hover:bg-[#F6F9FC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-12 rounded-full bg-[#2780C4] px-8 text-[13px] font-semibold text-white shadow-[0_6px_16px_-4px_rgba(39,128,196,0.4)] hover:bg-[#1E6BA8] cursor-pointer"
            >
              {generatedMsg ? "Report Queued ✓" : "Generate Report"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
