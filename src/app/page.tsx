"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Ticket,
  Clock,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  FileCheck2,
  Sparkles,
  ArrowRight,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Badge } from "@/components/ui/Badge";
import { CountUp } from "@/components/ui/CountUp";
import { Select } from "@/components/ui/Select";

const KPI_CARDS = [
  {
    index: "· 01",
    label: "Open Tickets",
    value: 142,
    decimals: 0,
    suffix: "",
    trend: "-12%",
    trendUp: false,
    icon: Ticket,
    bars: [88, 88, 76, 68, 58, 50, 64],
  },
  {
    index: "· 02",
    label: "Avg. Resolution Time",
    value: 1.8,
    decimals: 1,
    suffix: " Hrs",
    trend: "-15 min",
    trendUp: false,
    icon: Clock,
    bars: [88, 88, 76, 68, 58, 50, 64],
  },
  {
    index: "· 03",
    label: "SLA Compliance",
    value: 96.4,
    decimals: 1,
    suffix: "%",
    trend: "+2.1%",
    trendUp: true,
    icon: ShieldCheck,
    bars: [52, 60, 66, 72, 80, 88, 100],
  },
];

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const OPENED_SERIES = [3.4, 5.5, 11.1, 10.6, 5.3, 4.5, 5.4, 4.2, 6.0, 2.8, 3.5, 2.3];
const RESOLVED_SERIES = [5.1, 7.2, 6.3, 4.4, 5.6, 7.3, 7.7, 5.1, 2.6, 3.3, 6.5, 8.3];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function donutSlicePath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

const DONUT_SLICES = [
  {
    label: "35%",
    start: 218,
    end: 344,
    rInner: 43,
    rOuter: 63,
    fill: "#85B7DE",
    textColor: "#0F2A3F",
    shadow: false,
  },
  {
    label: "40%",
    start: 346,
    end: 488,
    rInner: 43,
    rOuter: 67,
    fill: "#2780C4",
    textColor: "#FFFFFF",
    shadow: true,
  },
  {
    label: "25%",
    start: 130,
    end: 216,
    rInner: 43,
    rOuter: 61,
    fill: "#D8E8F6",
    textColor: "#292D30",
    shadow: false,
  },
];

function buildSmoothPath(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

const SOLVED_BARS = [
  148, 198, 232, 255, 284, 210, 180, 148, 188, 222, 234, 256,
];

const HEATMAP_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const HEATMAP_HOURS = [
  "8am",
  "9am",
  "10am",
  "11am",
  "12am",
  "1pm",
  "2pm",
  "3pm",
  "4pm",
  "5pm",
  "6pm",
  "7pm",
  "8pm",
];

const HEATMAP_DATA = [
  [5, 5, 5, 1, 1, 1, 1, 1, 1, 1, 1, 5, 5],
  [1, 4, 4, 4, 4, 1, 4, 1, 1, 4, 4, 4, 4],
  [1, 4, 4, 4, 4, 1, 4, 1, 1, 4, 4, 4, 4],
  [1, 4, 4, 4, 4, 4, 5, 4, 4, 4, 4, 4, 4],
  [1, 1, 1, 5, 5, 5, 4, 1, 1, 5, 5, 1, 1],
  [3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3],
  [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
];

const HEATMAP_COLORS: Record<number, string> = {
  1: "bg-[#2780C4]/[0.18]",
  2: "bg-[#2780C4]/[0.29]",
  3: "bg-[#2780C4]/[0.45]",
  4: "bg-[#2780C4]/[0.76]",
  5: "bg-[#2780C4]",
};

interface QueueItem {
  id: string;
  ticketId: string;
  badge: string;
  badgeVariant: "urgent" | "pending" | "success";
  channel: string;
  title: string;
  submitter: string;
  action: string;
  iconBg: string;
  iconColor: string;
  icon: typeof AlertCircle;
}

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: "q1",
    ticketId: "TKT-8901",
    badge: "URGENT",
    badgeVariant: "urgent",
    channel: "User App",
    title: "Credits Not Added After Payment",
    submitter: "Arjun V.",
    action: "Verify TXN & Sync 50 Credits",
    iconBg: "bg-[#FCEDED]",
    iconColor: "text-[#D14B4B]",
    icon: AlertCircle,
  },
  {
    id: "q2",
    ticketId: "TKT-8902",
    badge: "PENDING",
    badgeVariant: "pending",
    channel: "Agent App",
    title: "Bank Payout Not Credited",
    submitter: "Ravi Kumar",
    action: "Verify IMPS Bank Settlement",
    iconBg: "bg-[#FBF3DC]",
    iconColor: "text-[#C99016]",
    icon: FileCheck2,
  },
  {
    id: "q3",
    ticketId: "TKT-8903",
    badge: "HANDOFF",
    badgeVariant: "success",
    channel: "Field Officer",
    title: "Shared Link Not Synced on FO",
    submitter: "Cody Fisher",
    action: "Sync #PAY-7731 to Paid",
    iconBg: "bg-[#E8F4EC]",
    iconColor: "text-[#2F8F5C]",
    icon: Sparkles,
  },
];

export default function DashboardPage() {
  const [hoveredMonth, setHoveredMonth] = useState<number>(6); // July default highlight
  const [selectedYear, setSelectedYear] = useState("Year");
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const toggleResolve = (id: string) => {
    setResolvedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Build smooth SVG Bezier paths for 12 months
  const chartW = 640;
  const chartH = 190;
  const padL = 24;
  const padR = 14;
  const padT = 12;
  const padB = 26;
  const toXY = (val: number, idx: number) => ({
    x: padL + (idx / 11) * (chartW - padL - padR),
    y: chartH - padB - (val / 12) * (chartH - padT - padB),
  });
  const openedPts = OPENED_SERIES.map(toXY);
  const resolvedPts = RESOLVED_SERIES.map(toXY);
  const openedPath = buildSmoothPath(openedPts);
  const resolvedPath = buildSmoothPath(resolvedPts);

  return (
    <AppShell bgClass="bg-[#F6F9FC]">
      <TopBar
        title="Dashboard"
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        showShortcut
      />

      <div className="w-full space-y-5 p-6 lg:p-8">
        {/* KPI Row */}
        <section
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
          aria-label="Key Performance Indicators"
        >
          {KPI_CARDS.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="flex flex-col justify-between rounded-[28px] border border-[#EAEEF3] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-normal uppercase tracking-[0.28em] text-[#8A9AAB]">
                    {kpi.index}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF3FB] text-[#2780C4]">
                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[13px] font-normal text-[#5C7488]">
                    {kpi.label}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="text-[36px] font-medium leading-[52px] tracking-[-0.027em] text-[#0F2A3F]">
                      <CountUp
                        value={kpi.value}
                        decimals={kpi.decimals}
                        suffix={kpi.suffix}
                      />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3FB] px-2.5 py-0.5 text-[11px] font-medium text-[#2780C4]">
                      {kpi.trendUp ? (
                        <TrendingUp className="h-3 w-3" strokeWidth={1.75} />
                      ) : (
                        <TrendingDown className="h-3 w-3" strokeWidth={1.75} />
                      )}
                      {kpi.trend}
                    </span>
                  </div>
                </div>

                {/* Mini 7-bar sparkline */}
                <div className="mt-5">
                  <div className="flex h-12 items-end gap-2">
                    {kpi.bars.map((height, idx) => (
                      <div
                        key={idx}
                        style={{ height: `${height}%` }}
                        className={`flex-1 rounded-[7px] transition-all ${
                          idx === kpi.bars.length - 1
                            ? "bg-[#2780C4]"
                            : "bg-[#2780C4]/20"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#8A9AAB]">
                    <span>vs. last 7 days</span>
                    <span>now</span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Middle Analytics Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Ticket Activity Overview */}
          <div className="min-w-0 rounded-[28px] border border-[#EAEEF3] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-medium text-[#0F2A3F]">
                  Ticket Activity Overview
                </h2>
                <p className="text-[12px] text-[#8A9AAB]">
                  Volume vs. resolution rate.
                </p>
              </div>
              <Select
                value={selectedYear}
                onChange={setSelectedYear}
                options={["Year", "Quarter"]}
                pill
                ariaLabel="Select period"
                triggerClassName="h-8 bg-white px-3.5 text-[12px]"
              />
            </div>

            <div className="mt-4 flex items-center gap-5 text-[11px] text-[#5C7488]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#2780C4]" />
                New Tickets Opened
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#292D30]" />
                Tickets Resolved
              </span>
            </div>

            {/* Interactive SVG Smooth Curve Chart */}
            <div className="relative mt-6">
              {/* Floating Tooltip anchored near active month */}
              <div
                style={{
                  left: `${Math.min(Math.max((hoveredMonth / 11) * 82 + 6, 8), 66)}%`,
                }}
                className="pointer-events-none absolute -top-2 z-10 rounded-2xl border border-[#EAEEF3] bg-white px-4 py-2.5 text-[11px] shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all duration-150"
              >
                <p className="font-semibold text-[#0F2A3F]">
                  {FULL_MONTHS[hoveredMonth]}
                </p>
                <p className="mt-0.5 font-medium text-[#2780C4]">
                  New Tickets Opened :{" "}
                  {hoveredMonth === 6
                    ? 84
                    : Math.round(OPENED_SERIES[hoveredMonth] * 14)}
                </p>
                <p className="mt-0.5 font-medium text-[#0F2A3F]">
                  Tickets Resolved :{" "}
                  {hoveredMonth === 6
                    ? 78
                    : Math.round(RESOLVED_SERIES[hoveredMonth] * 10)}
                </p>
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-auto w-full overflow-visible"
                role="img"
                aria-label="Ticket Activity Overview line chart"
              >
                <defs>
                  <linearGradient id="openedLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2780C4" stopOpacity="0.2" />
                    <stop offset="14%" stopColor="#2780C4" stopOpacity="1" />
                    <stop offset="86%" stopColor="#2780C4" stopOpacity="1" />
                    <stop offset="100%" stopColor="#2780C4" stopOpacity="0.2" />
                  </linearGradient>
                  <linearGradient id="resolvedLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#292D30" stopOpacity="0.15" />
                    <stop offset="14%" stopColor="#292D30" stopOpacity="0.9" />
                    <stop offset="86%" stopColor="#292D30" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#292D30" stopOpacity="0.15" />
                  </linearGradient>
                  <linearGradient id="activeColGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#2780C4" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#2780C4" stopOpacity="0.04" />
                  </linearGradient>
                </defs>

                {/* Y-axis labels + dashed gridlines */}
                {[12, 10, 8, 6, 4, 2, 0].map((val) => {
                  const y = chartH - padB - (val / 12) * (chartH - padT - padB);
                  return (
                    <g key={val}>
                      <text
                        x={6}
                        y={y + 3}
                        fontSize="9"
                        fill="rgba(17,17,17,0.55)"
                      >
                        {val}
                      </text>
                      <line
                        x1={padL - 4}
                        x2={chartW - padR + 4}
                        y1={y}
                        y2={y}
                        stroke="#EAEEF3"
                        strokeDasharray="2.5 2.5"
                      />
                    </g>
                  );
                })}

                {/* Subtle month background columns + active highlight */}
                {MONTHS.map((_, idx) => {
                  const cx = padL + (idx / 11) * (chartW - padL - padR);
                  const colW = 24;
                  const active = hoveredMonth === idx;
                  const colTop = active ? openedPts[idx].y - 6 : padT + 4;
                  return (
                    <rect
                      key={idx}
                      x={cx - colW / 2}
                      y={colTop}
                      width={colW}
                      height={chartH - padB - colTop}
                      rx={6}
                      fill={active ? "url(#activeColGrad)" : "#F6F9FC"}
                      opacity={active ? 1 : 0.7}
                      onMouseEnter={() => setHoveredMonth(idx)}
                      className="cursor-pointer transition-all"
                    />
                  );
                })}

                {/* Smooth Curves */}
                <path
                  d={openedPath}
                  fill="none"
                  stroke="url(#openedLineGrad)"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                />
                <path
                  d={resolvedPath}
                  fill="none"
                  stroke="url(#resolvedLineGrad)"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                />

                {/* Interactive Hit Targets + Active Dot + Aligned Month Labels */}
                {MONTHS.map((m, idx) => {
                  const pt = openedPts[idx];
                  const active = hoveredMonth === idx;
                  return (
                    <g
                      key={m}
                      onMouseEnter={() => setHoveredMonth(idx)}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
                      {active && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={4.5}
                          fill="#2780C4"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                      )}
                      <text
                        x={pt.x}
                        y={chartH - 6}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={active ? "600" : "400"}
                        fill={active ? "#2780C4" : "rgba(17,17,17,0.6)"}
                      >
                        {m}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Support Channel Distribution */}
          <div className="min-w-0 rounded-[28px] border border-[#EAEEF3] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] lg:col-span-5">
            <h2 className="text-[16px] font-medium text-[#0F2A3F]">
              Support Channel Distribution
            </h2>
            <p className="text-[12px] text-[#8A9AAB]">
              Tickets by origin channel.
            </p>

            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
              <div className="space-y-5">
                <ul className="space-y-3 text-[12px] font-medium text-[#111111]">
                  <li className="flex items-center gap-2.5">
                    <span className="h-3.5 w-3.5 rounded-[4px] bg-[#D8E8F6]" />
                    Field Officer
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-3.5 w-3.5 rounded-[4px] bg-[#85B7DE]" />
                    Agent App
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-3.5 w-3.5 rounded-[4px] bg-[#2780C4]" />
                    User App
                  </li>
                </ul>

                <div className="pt-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[28px] font-semibold leading-none text-[#2780C4]">
                      <CountUp value={15} suffix="%" />
                    </span>
                    <span className="max-w-[90px] text-[11px] font-medium leading-tight text-[#0F2A3F]">
                      Compared to last month
                    </span>
                  </div>
                  <p className="mt-2 max-w-[190px] text-[11px] leading-relaxed text-[#8A9AAB]">
                    Ticket volume reduction driven by automated credit &amp;
                    payment link webhook sync.
                  </p>
                </div>
              </div>

              {/* Donut Ring */}
              <div className="relative flex h-52 w-52 shrink-0 items-center justify-center">
                <svg viewBox="0 0 150 150" className="h-full w-full overflow-visible">
                  <defs>
                    <filter id="sliceLift" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#0F2A3F" floodOpacity="0.16" />
                    </filter>
                    <filter id="centerShadow" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0F2A3F" floodOpacity="0.06" />
                    </filter>
                  </defs>

                  {DONUT_SLICES.map((slice, idx) => {
                    const mid = (slice.start + slice.end) / 2;
                    const labelR = (slice.rInner + slice.rOuter) / 2 + 1;
                    const pos = polarToCartesian(75, 75, labelR, mid);
                    return (
                      <g
                        key={idx}
                        filter={slice.shadow ? "url(#sliceLift)" : undefined}
                      >
                        <path
                          d={donutSlicePath(
                            75,
                            75,
                            slice.rInner,
                            slice.rOuter,
                            slice.start,
                            slice.end
                          )}
                          fill={slice.fill}
                          stroke={slice.fill}
                          strokeWidth="3.5"
                          strokeLinejoin="round"
                        />
                        <text
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="9.5"
                          fontWeight="600"
                          fill={slice.textColor}
                        >
                          {slice.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Center circle with soft green-tinted halo & dotted perimeter */}
                  <circle
                    cx="75"
                    cy="75"
                    r="41"
                    fill="#FFFFFF"
                    filter="url(#centerShadow)"
                  />
                  <circle
                    cx="75"
                    cy="75"
                    r="39.5"
                    fill="none"
                    stroke="#C4D1DE"
                    strokeWidth="1"
                    strokeDasharray="1.5 3"
                  />
                  <circle
                    cx="75"
                    cy="75"
                    r="36"
                    fill="none"
                    stroke="#E8F4EC"
                    strokeWidth="4"
                  />
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[22px] font-semibold text-[#292D30]">
                    <CountUp value={1420} />
                  </span>
                  <span className="text-[11px] text-[#5C7488]">
                    Total Tickets
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Lower Analytics Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Ticket Volume by Time Heatmap */}
          <div className="min-w-0 rounded-[28px] border border-[#EAEEF3] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-medium text-[#0F2A3F]">
                  Ticket Volume by Time
                </h2>
                <p className="text-[12px] text-[#8A9AAB]">
                  Peak windows for shift planning.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#8A9AAB]">
                <span>Less</span>
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <span
                    key={lvl}
                    className={`h-2.5 w-2.5 rounded-full ${HEATMAP_COLORS[lvl]}`}
                  />
                ))}
                <span>More</span>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <div className="w-full min-w-[340px] space-y-1.5">
                {HEATMAP_DAYS.map((day, dIdx) => (
                  <div key={day} className="flex items-center gap-2">
                    <span className="w-8 text-[10px] uppercase tracking-wider text-[#8A9AAB]">
                      {day}
                    </span>
                    <div className="grid flex-1 grid-cols-13 gap-1.5">
                      {HEATMAP_DATA[dIdx].map((val, hIdx) => (
                        <div
                          key={hIdx}
                          title={`${day} ${HEATMAP_HOURS[hIdx]} — Activity level ${val}/5`}
                          className={`aspect-square w-full rounded-[7px] transition-opacity hover:opacity-80 ${HEATMAP_COLORS[val]}`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-2 pt-1">
                  <span className="w-8" />
                  <div className="grid flex-1 grid-cols-13 gap-1.5 text-center text-[10px] text-[#8A9AAB]">
                    {HEATMAP_HOURS.map((hr) => (
                      <span key={hr}>{hr}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#EAEEF3] bg-[#FCFCFD] px-3.5 py-1.5 text-[11px] text-[#8A9AAB]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2780C4]" />
              <span>
                Peaks{" "}
                <strong className="font-medium text-[#0F2A3F]">
                  Mon morning
                </strong>{" "}
                &amp;{" "}
                <strong className="font-medium text-[#0F2A3F]">
                  Fri afternoon
                </strong>{" "}
                · staff accordingly.
              </span>
            </div>
          </div>

          {/* Tickets Solved Bar Chart */}
          <div className="flex min-w-0 flex-col justify-between rounded-[28px] border border-[#EAEEF3] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] lg:col-span-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[16px] font-medium text-[#0F2A3F]">
                  Tickets Solved
                </h2>
                <p className="text-[12px] text-[#8A9AAB]">
                  Total issues resolved.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[28px] font-normal leading-none text-[#2780C4]">
                  <CountUp value={242} />
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EAF3FB] px-2.5 py-1 text-[11px] font-medium text-[#2780C4]">
                  ↗ +12%
                </span>
              </div>
            </div>

            <div className="mt-6 flex min-h-[260px] flex-1 items-stretch gap-4">
              {/* Y-Axis */}
              <div className="flex flex-col justify-between pb-6 text-right text-[11px] text-[#8A9AAB]">
                {[300, 250, 200, 150, 100, 50, 0].map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>

              <div className="flex flex-1 items-stretch gap-0">
                {SOLVED_BARS.map((val, idx) => (
                  <div
                    key={MONTHS[idx]}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="flex w-full flex-1 items-end">
                      <div
                        style={{ height: `${(val / 300) * 100}%` }}
                        title={`${MONTHS[idx]}: ${val} solved`}
                        className="flex w-full flex-col overflow-hidden rounded-t-[4px] bg-gradient-to-b from-[#2780C4]/50 via-[#2780C4]/25 to-transparent transition-all hover:from-[#2780C4]/65"
                      >
                        <span className="h-[7px] w-full shrink-0 rounded-t-[4px] bg-[#2780C4]" />
                      </div>
                    </div>
                    <span className="text-[9px] uppercase text-[#111111]/60">
                      {MONTHS[idx]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Prioritized Action Queue */}
        <section
          className="overflow-hidden rounded-[28px] border border-[#EAEEF3] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          aria-label="Prioritized Action Queue"
        >
          {/* Dark Slate-Navy Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0F2A3F] px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6FB1E0] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#6FB1E0]" />
              </span>
              <h2 className="text-[16px] font-semibold tracking-tight text-white">
                Prioritized Action Queue
              </h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#A9C2D6]">
                {INITIAL_QUEUE.length - resolvedIds.length} active
              </span>
            </div>

            <Link
              href="/tickets"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-white/15"
            >
              <span>View all tickets</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          {/* 3 Spaced Queue Cards */}
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3">
            {INITIAL_QUEUE.map((item) => {
              const Icon = item.icon;
              const isResolved = resolvedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-[20px] border border-[#EAEEF3] bg-[#FCFCFD] p-5 transition-colors hover:border-[#C3C6D7] hover:bg-white"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-xl ${item.iconBg} ${item.iconColor}`}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <span className="font-mono text-[12px] font-semibold text-[#2780C4]">
                          #{item.ticketId}
                        </span>
                      </div>
                      <Badge variant={item.badgeVariant}>{item.badge}</Badge>
                    </div>

                    <h3 className="mt-4 text-[15px] font-semibold leading-snug text-[#0F2A3F]">
                      {item.title}
                    </h3>

                    <div className="mt-3 space-y-1.5 text-[12px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#8A9AAB]">Raised By</span>
                        <span className="font-medium text-[#0F2A3F]">
                          {item.submitter} ·{" "}
                          <span className="text-[#2780C4]">{item.channel}</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#8A9AAB]">Next Step</span>
                        <span className="font-medium text-[#5C7488]">
                          {item.action}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2 pt-3 border-t border-[#EAEEF3]">
                    <Link
                      href={`/tickets/${item.ticketId}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2780C4] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E6BA8]"
                    >
                      <span>View</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleResolve(item.id)}
                      className={`inline-flex h-9 items-center justify-center gap-1 rounded-full border px-3.5 text-[12px] font-medium transition-colors cursor-pointer ${
                        isResolved
                          ? "border-[#2F8F5C] bg-[#E8F4EC] text-[#2F8F5C]"
                          : "border-[#EAEEF3] bg-white text-[#5C7488] hover:bg-[#F6F9FC] hover:text-[#0F2A3F]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{isResolved ? "Done" : "Resolve"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEEF3] pt-4 font-[family-name:var(--font-inter)] text-[11px] text-[#8A9AAB]">
          <span>© 2026 Green Land Capital · Support Console v3.4</span>
          <span className="inline-flex items-center gap-3">
            <span>Updated 2 min ago</span>
            <span className="inline-flex items-center gap-1.5 text-[#2780C4]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2780C4]" />
              All systems nominal
            </span>
          </span>
        </footer>
      </div>
    </AppShell>
  );
}
