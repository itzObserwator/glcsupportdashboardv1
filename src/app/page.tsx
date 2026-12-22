"use client";

import Link from "next/link";
import { useTickets } from "@/lib/ticketsStore";
import {
  closureEvents,
  due,
  opened,
  useClock,
  openSince,
  overSevenDays,
} from "@/lib/workspace";
import { useDesk } from "@/lib/deskClient";
import {
  demoNow,
  demoTickets,
  demoConversations,
  type DashboardTicket,
} from "@/lib/dashboardDemo";
import { useState } from "react";
import { Ticket, Clock, Hourglass } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { ChatMetrics } from "@/components/tickets/ChatMetrics";
import { stamp } from "@/lib/workspace";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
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
const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const HOURS = [
  "8am",
  "9am",
  "10am",
  "11am",
  "12pm",
  "1pm",
  "2pm",
  "3pm",
  "4pm",
  "5pm",
  "6pm",
  "7pm",
  "8pm",
];
const HEAT_COLORS = [
  "#eef3f8",
  "#bedbf0",
  "#b0d2ec",
  "#9fc7e7",
  "#599ed3",
  "#3589ca",
];
const userTypes = [
  {
    name: "Investor App",
    origin: "user",
    role: "User",
    color: "#2780c4",
  },
  {
    name: "Field Officer",
    origin: "field",
    role: "Field Officer",
    color: "#d8e8f4",
  },
  {
    name: "Agent App",
    origin: "agent",
    role: "Agent",
    color: "#93bfe2",
  },
] as const;
type Point = { x: number; y: number };
function smoothPath(points: Point[]) {
  return points.reduce((path, point, i) => {
    if (!i) return `M ${point.x} ${point.y}`;
    const previous = points[i - 1];
    const mid = (previous.x + point.x) / 2;
    return `${path} C ${mid} ${previous.y}, ${mid} ${point.y}, ${point.x} ${point.y}`;
  }, "");
}
function polar(radius: number, angle: number) {
  return {
    x: Number((160 + radius * Math.cos((angle * Math.PI) / 180)).toFixed(4)),
    y: Number((160 + radius * Math.sin((angle * Math.PI) / 180)).toFixed(4)),
  };
}
function ringPath(start: number, end: number, outer: number) {
  const span = end - start;
  const gap = Math.min(0.85, span / 8);
  const radius = Math.min(3.5, span / 3);
  const point = (r: number, angle: number) => {
    const { x, y } = polar(r, angle);
    return [x, y].join(" ");
  };
  const a = start + gap,
    b = end - gap;
  const inset = (radius * 180) / Math.PI;
  const arc = (r: number) => Number(b - a - (2 * inset) / r > 180);
  return [
    `M ${point(outer, a + inset / outer)}`,
    `A ${outer} ${outer} 0 ${arc(outer)} 1 ${point(outer, b - inset / outer)}`,
    `Q ${point(outer, b)} ${point(outer - radius, b)} L ${point(101 + radius, b)}`,
    `Q ${point(101, b)} ${point(101, b - inset / 101)}`,
    `A 101 101 0 ${arc(101)} 0 ${point(101, a + inset / 101)}`,
    `Q ${point(101, a)} ${point(101 + radius, a)} L ${point(outer - radius, a)}`,
    `Q ${point(outer, a)} ${point(outer, a + inset / outer)} Z`,
  ].join(" ");
}

function Card({
  href,
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  const className = "dashboard-panel kpi-card";
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <article className={className}>{children}</article>
  );
}
export default function DashboardPage() {
  const workspace = useTickets(),
    desk = useDesk(),
    clock = useClock();
  const sample = desk.version === -1;
  const now = sample
    ? demoNow
    : workspace.reduce(
        (at, t) => Math.max(at, t.opened || 0, t.updated || 0, t.closedAt || 0),
        clock,
      );
  const tickets: DashboardTicket[] = sample
    ? demoTickets
    : workspace.map((t) => ({ ...t, opened: opened(t), deadline: due(t) }));
  const openAt = (t: DashboardTicket, d: number) =>
    t.opened <= d &&
    (t.closures ?? (t.closedAt ? [t.closedAt] : [])).filter((at) => at <= d)
      .length <= (t.reopens || []).filter((at) => at <= d).length;
  const [heatIndex, focusCell] = useState(0);
  const live = tickets.filter((t) => t.stage !== "closed");
  const closed = tickets.flatMap(closureEvents).filter((x) => !x.rejected);
  const avg = closed.reduce((n, t) => n + t.hours, 0) / (closed.length || 1);
  const day = 86400000;
  const days = Array.from({ length: 7 }, (_, i) => now - (6 - i) * day);
  const snapshots = days.map((at) =>
    at === now ? live : tickets.filter((t) => openAt(t, at)),
  );
  const backlog = snapshots.map(
    (items, i) =>
      items.filter((t) => overSevenDays(openSince(t, days[i]), days[i])).length,
  );
  const aged = backlog.at(-1)!;
  const KPIS = [
    {
      label: "Open Tickets",
      period: "Current",
      icon: Ticket,
      value: live.length,
      href: live.length ? "/tickets" : undefined,
      trend: sample ? "Open" : "Queue",
      caption: "Open",
      unit: " open",
      decimals: 0,
      bars: snapshots.map((items) => items.length),
    },
    {
      label: "Avg. Resolution Time",
      period: "All time",
      icon: Clock,
      value: closed.length ? avg.toFixed(1) + " h" : "—",
      href: closed.length ? "/reports?events=resolved" : undefined,
      trend: closed.length.toLocaleString("en-IN") + " solved",
      caption: "Mean hours",
      unit: " h",
      decimals: 1,
      bars: days.map((end) => {
        const events = closed.filter((x) => x.at <= end && x.at > end - day);
        return events.length
          ? events.reduce((sum, x) => sum + x.hours, 0) / events.length
          : -1;
      }),
    },
    {
      label: "Open over 7 days",
      period: "Current",
      icon: Hourglass,
      value: aged,
      href: aged
        ? "/tickets?view=Over%207%20days&order=Oldest%20first"
        : undefined,
      trend: live.length
        ? "of " + live.length.toLocaleString("en-IN") + " open"
        : "No open tickets",
      caption: "Ticket count",
      unit: " open over 7 days",
      decimals: 0,
      bars: backlog,
    },
  ];
  const [activeMonth, setActiveMonth] = useState<number | null>(null);
  const [period, setPeriod] = useState("Year");
  const [heatSelection, setHeatSelection] = useState<number | null>(null);
  const quarter = period === "Quarter";
  const first = Math.floor(new Date(now + 19800000).getUTCMonth() / 3) * 3;
  const indices = quarter
    ? [first, first + 1, first + 2]
    : MONTHS.map((_, i) => i);
  const localDate = (n: number) => new Date(n + 19800000);
  const year = sample ? 2026 : localDate(now).getUTCFullYear();
  const month = (n: number) =>
    localDate(n).getUTCFullYear() === year ? localDate(n).getUTCMonth() : -1;
  const OPENED = MONTHS.map(
    (_, m) => tickets.filter((t) => month(t.opened) === m).length,
  );
  const RESOLVED = MONTHS.map(
    (_, m) => closed.filter((t) => month(t.at) === m).length,
  );
  const maximum = Math.ceil(Math.max(6, ...OPENED, ...RESOLVED) / 6) * 6;

  const range =
    (sample ? "Sample" : "Shared") +
    " · " +
    MONTHS[indices[0]] +
    " – " +
    MONTHS[indices.at(-1)!] +
    " " +
    year;
  const periodTickets = tickets.filter((t) =>
    indices.includes(month(t.opened)),
  );
  // Chat tickets record the customer's role separately from the support agent who opened them.
  const counts = userTypes.map(
    (c) =>
      periodTickets.filter((t) =>
        t.originType === "chat" ? t.tier === c.role : t.originType === c.origin,
      ).length,
  );
  const total = counts.reduce((n, count) => n + count, 0);
  const distribution = userTypes.map((channel, i) => {
    const start =
      counts.slice(0, i).reduce((n, count) => n + count, 0) / (total || 1);
    const end = start + counts[i] / (total || 1);
    return {
      ...channel,
      count: counts[i],
      start: -16 + 360 * start,
      end: -16 + 360 * end,
      label: Math.round(end * 100) - Math.round(start * 100) + "%",
    };
  });
  const slices = distribution.filter((c) => c.end > c.start);
  const slots = Array.from(
    { length: DAYS.length * HOURS.length },
    (): string[] => [],
  );
  for (const ticket of periodTickets) {
    const time = localDate(ticket.opened);
    const hour = time.getUTCHours() - 8;
    if (hour >= 0 && hour < HOURS.length)
      slots[((time.getUTCDay() + 6) % 7) * HOURS.length + hour].push(ticket.id);
  }
  const HEATMAP = DAYS.map((_, d) =>
    HOURS.map((_, h) => slots[d * HOURS.length + h].length),
  );
  const outside = periodTickets.length - slots.flat().length;
  const unknown = tickets.filter((t) => !t.opened).length;
  const peak = Math.max(1, ...HEATMAP.flat());
  const dayIndex = Math.floor((heatSelection ?? 0) / HOURS.length);
  const hourIndex = (heatSelection ?? 0) % HOURS.length;
  const plottedMonth =
    activeMonth !== null && indices.includes(activeMonth)
      ? activeMonth
      : localDate(now).getUTCMonth();
  const xy = (value: number, index: number): Point => ({
    x: 24 + (index / (indices.length - 1)) * 498,
    y: 198 - (value / maximum) * 180,
  });
  const openedPoints = indices.map((m, i) => xy(OPENED[m], i));
  const resolvedPoints = indices.map((m, i) => xy(RESOLVED[m], i));
  const selectedPoint = openedPoints[indices.indexOf(plottedMonth)];
  const openedPath = smoothPath(openedPoints);

  return (
    <AppShell>
      <TopBar />
      <div className="dashboard-content">
        {sample ? (
          <section className="stack chat-overview">
            <div className="row between">
              <h2 className="section-title">Conversation overview · Sample</h2>
              <Link className="text-link" href="/conversations">
                Separate preview inbox →
              </Link>
            </div>
            <div className="chat-stats">
              {demoConversations.map(([label, value]) => (
                <article key={label} className="panel stack">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <ChatMetrics />
        )}
        <section
          className="dashboard-kpis"
          aria-label="Key performance indicators"
        >
          {KPIS.map((kpi, i) => (
            <Card href={sample ? undefined : kpi.href} key={kpi.label}>
              <div className="kpi-heading">
                <span>· {String(i + 1).padStart(2, "0")}</span>
                <span className="kpi-icon">
                  <kpi.icon size={16} strokeWidth={1.5} />
                </span>
              </div>
              <div className="kpi-metric">
                <h2>
                  {kpi.label} · {kpi.period}
                  {sample ? " · Sample" : ""}
                </h2>
                <div>
                  <strong>
                    {typeof kpi.value === "number"
                      ? kpi.value.toLocaleString("en-IN")
                      : kpi.value}
                  </strong>
                  <span className="dashboard-trend">{kpi.trend}</span>
                </div>
              </div>
              {kpi.bars.some((v) => v >= 0) && tickets.length > 0 ? (
                <>
                  <div
                    className="kpi-sparkline"
                    role="img"
                    aria-label={kpi.bars
                      .map(
                        (v, i) =>
                          stamp(days[i]) +
                          " " +
                          (v < 0
                            ? "No data"
                            : v.toFixed(kpi.decimals) + kpi.unit),
                      )
                      .join(", ")}
                  >
                    {kpi.bars.map((height, j) => (
                      <span
                        key={j}
                        title={
                          stamp(days[j]) +
                          " · " +
                          (height < 0
                            ? "No data"
                            : height.toFixed(kpi.decimals) + kpi.unit)
                        }
                        style={{
                          background: height < 0 ? "#e2e8f0" : undefined,
                          height:
                            height < 0
                              ? 2
                              : 3 + (42 * height) / Math.max(1, ...kpi.bars),
                        }}
                      />
                    ))}
                  </div>
                  <div className="kpi-caption">
                    <span>{kpi.caption} · last 7 days</span>
                    <span>{sample ? "21 Dec" : "now"}</span>
                  </div>
                </>
              ) : (
                <small>
                  {i === 1
                    ? "No successful closures in the last 7 days"
                    : "No tickets yet"}
                </small>
              )}
            </Card>
          ))}
        </section>

        <p className="mt-4 text-xs text-slate-600">
          Ticket age starts when a ticket opens or reopens. Each bar shows the
          count or average for that day.
        </p>
        <label className="row between text-sm text-slate-600">
          Chart period · {range}
          <select
            className="rounded-full border border-blue-300 bg-white px-4 py-2"
            aria-label="Select activity period"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setActiveMonth(null);
              setHeatSelection(null);
            }}
          >
            <option>Year</option>
            <option>Quarter</option>
          </select>
        </label>
        <section className="dashboard-analytics" aria-label="Support analytics">
          <article className="dashboard-panel activity-panel">
            <div className="panel-heading">
              <div>
                <h2>Ticket Activity Overview</h2>
                <p>{range}</p>
              </div>
            </div>
            {!indices.some((i) => OPENED[i] || RESOLVED[i]) ? (
              <p className="empty-chart">No activity during this period.</p>
            ) : (
              <>
                <div className="activity-legend">
                  <span>
                    <i />
                    New Tickets Opened
                  </span>
                  <span>
                    <i />
                    Tickets Resolved
                  </span>
                </div>
                <div
                  className={"activity-chart " + (quarter ? "" : "year-chart")}
                  onMouseLeave={() => setActiveMonth(null)}
                  onBlur={() => setActiveMonth(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setActiveMonth(null);
                  }}
                >
                  <div
                    className="activity-tooltip"
                    hidden={activeMonth === null}
                    style={{
                      left: `${Math.min(65, Math.max(5, (selectedPoint.x / 540) * 100 - 10))}%`,
                    }}
                  >
                    <b>{FULL_MONTHS[plottedMonth]}</b>
                    <span>New Tickets Opened : {OPENED[plottedMonth]}</span>
                    <span>Tickets Resolved : {RESOLVED[plottedMonth]}</span>
                  </div>
                  <svg
                    viewBox="0 0 540 225"
                    role="group"
                    aria-label={`Tickets opened and resolved by month, ${period.toLowerCase()} view`}
                  >
                    <defs>
                      <linearGradient id="activity-blue">
                        <stop stopColor="#c8e8f1" />
                        <stop offset=".25" stopColor="#2389ce" />
                        <stop offset=".8" stopColor="#2389ce" />
                        <stop offset="1" stopColor="#c8e8f1" />
                      </linearGradient>
                      <linearGradient id="activity-dark">
                        <stop stopColor="#ddd" />
                        <stop offset=".2" stopColor="#565c5d" />
                        <stop offset=".8" stopColor="#3c4647" />
                        <stop offset="1" stopColor="#eee" />
                      </linearGradient>
                      <linearGradient
                        id="activity-fill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop stopColor="#b9e5ee" stopOpacity=".3" />
                        <stop
                          offset="1"
                          stopColor="#b9e5ee"
                          stopOpacity=".12"
                        />
                      </linearGradient>
                      <filter
                        id="line-glow"
                        x="-10%"
                        y="-20%"
                        width="120%"
                        height="150%"
                      >
                        <feGaussianBlur stdDeviation="5" />
                      </filter>
                    </defs>
                    {indices.map((_, i) => (
                      <rect
                        key={i}
                        x={openedPoints[i].x - 17}
                        y="18"
                        width="34"
                        height="180"
                        rx="12"
                        fill="#f7f9fc"
                        opacity=".45"
                      />
                    ))}
                    {[6, 5, 4, 3, 2, 1, 0]
                      .map((i) => (i * maximum) / 6)
                      .map((tick) => (
                        <g key={tick}>
                          <text
                            x="2"
                            y={xy(tick, 0).y + 4}
                            fontSize="10"
                            fill="#777"
                          >
                            {tick}
                          </text>
                          <line
                            x1="24"
                            x2="530"
                            y1={xy(tick, 0).y}
                            y2={xy(tick, 0).y}
                            stroke="#d4dce4"
                            strokeDasharray="2 4"
                          />
                        </g>
                      ))}
                    <path
                      d={`${openedPath} L 522 198 L 24 198 Z`}
                      fill="url(#activity-fill)"
                    />
                    <rect
                      x={selectedPoint.x - 15}
                      y={selectedPoint.y - 6}
                      width="30"
                      height={204 - selectedPoint.y}
                      rx="9"
                      fill="#328bca"
                      opacity=".09"
                    />
                    <path
                      d={smoothPath(resolvedPoints)}
                      fill="none"
                      stroke="url(#activity-dark)"
                      strokeDasharray="6 3"
                      strokeWidth="3.3"
                    />
                    <path
                      d={openedPath}
                      fill="none"
                      stroke="#83d6ed"
                      strokeWidth="8"
                      opacity=".4"
                      filter="url(#line-glow)"
                    />
                    <path
                      d={openedPath}
                      fill="none"
                      stroke="url(#activity-blue)"
                      strokeWidth="3.3"
                    />
                    <circle
                      cx={selectedPoint.x}
                      cy={selectedPoint.y}
                      r="6.5"
                      fill="#2787c8"
                      stroke="#e4f3f7"
                      strokeWidth="1.5"
                    />
                    {indices.map((m, i) => (
                      <g
                        key={m}
                        className={
                          !quarter && i % 3 !== 0 ? "minor-month" : undefined
                        }
                      >
                        <text
                          x={openedPoints[i].x}
                          y="219"
                          textAnchor="middle"
                          fontSize="10"
                          fill="#777"
                        >
                          {MONTHS[m]}
                        </text>
                        <rect
                          x={openedPoints[i].x - 20}
                          y="12"
                          width="40"
                          height="190"
                          fill="transparent"
                          tabIndex={0}
                          role="button"
                          aria-label={`${FULL_MONTHS[m]} · ${OPENED[m]} opened · ${RESOLVED[m]} resolved`}
                          onFocus={() => setActiveMonth(m)}
                          onMouseEnter={() => setActiveMonth(m)}
                          onClick={() => setActiveMonth(m)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setActiveMonth(m);
                            }
                          }}
                        />
                      </g>
                    ))}
                  </svg>
                </div>
              </>
            )}
          </article>

          <article className="dashboard-panel channel-panel">
            <div className="panel-heading">
              <div>
                <h2>Ticket Distribution by User Type</h2>
                <p>{range}</p>
              </div>
            </div>
            <div className="channel-body">
              <ul className="channel-legend">
                {distribution.map((channel) => (
                  <li key={channel.name}>
                    <i style={{ background: channel.color }} />
                    {sample || !channel.count ? (
                      <span>
                        {channel.name} · {channel.count}
                      </span>
                    ) : (
                      <Link
                        href={
                          "/tickets?view=All&tier=" +
                          encodeURIComponent(channel.role) +
                          "&from=" +
                          (Date.UTC(year, indices[0], 1) - 19800000) +
                          "&to=" +
                          (Date.UTC(year, indices.at(-1)! + 1, 1) - 19800001)
                        }
                      >
                        {channel.name} · {channel.count} ↗
                      </Link>
                    )}
                    {!!channel.count &&
                      channel.end - channel.start < 20 &&
                      " · " + channel.label}
                  </li>
                ))}
              </ul>
              <div className="channel-comparison">
                <div>
                  <strong>{userTypes.length}</strong>
                  <span>
                    User
                    <br />
                    Types
                  </span>
                </div>
                <p>Raised by support for each customer type.</p>
              </div>
              <div className="channel-donut">
                <svg
                  viewBox="0 0 320 320"
                  role="img"
                  aria-label={
                    total +
                    " tickets · " +
                    distribution.map((c) => c.name + " " + c.label).join(", ")
                  }
                >
                  <defs>
                    <filter
                      id="slice-shadow"
                      x="-40%"
                      y="-40%"
                      width="180%"
                      height="180%"
                    >
                      <feDropShadow
                        dx="-3"
                        dy="-2"
                        stdDeviation="6"
                        floodColor="#153753"
                        floodOpacity=".2"
                      />
                    </filter>
                    <radialGradient id="donut-well">
                      <stop offset="78%" stopColor="#e8f4ed" />
                      <stop offset="100%" stopColor="#f8f8f8" />
                    </radialGradient>
                    <filter
                      id="donut-halo"
                      x="-40%"
                      y="-40%"
                      width="180%"
                      height="180%"
                    >
                      <feDropShadow
                        dx="3"
                        dy="7"
                        stdDeviation="9"
                        floodColor="#84bda3"
                        floodOpacity=".2"
                      />
                    </filter>
                  </defs>
                  {!total && (
                    <circle
                      cx="160"
                      cy="160"
                      r="125"
                      fill="none"
                      stroke="#eff3f6"
                      strokeWidth="48"
                    />
                  )}
                  {slices
                    .slice()
                    .reverse()
                    .map((channel) => {
                      const featured = channel.origin === "user";
                      const pos = polar(
                        featured ? 131 : 125,
                        (channel.start + channel.end) / 2,
                      );
                      return (
                        <g key={channel.name}>
                          <title>
                            {channel.name} · {channel.count} tickets ·{" "}
                            {channel.label}
                          </title>
                          <path
                            d={ringPath(
                              channel.start,
                              channel.end,
                              featured ? 158 : 150,
                            )}
                            fill={channel.color}
                            filter={featured ? "url(#slice-shadow)" : undefined}
                          />
                          {channel.end - channel.start >= 20 && (
                            <text
                              x={pos.x}
                              y={pos.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize="15"
                              fill={featured ? "white" : "#20292e"}
                            >
                              {channel.label}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  <circle
                    cx="160"
                    cy="160"
                    r="98"
                    fill="none"
                    stroke="#a4a8aa"
                    strokeDasharray="1 6"
                  />
                  <circle cx="160" cy="160" r="94" fill="url(#donut-well)" />
                  <circle
                    cx="160"
                    cy="160"
                    r="79"
                    fill="white"
                    filter="url(#donut-halo)"
                  />
                  <text
                    x="160"
                    y="160"
                    textAnchor="middle"
                    fill="#303538"
                    fontWeight="500"
                    fontSize="29"
                  >
                    {total.toLocaleString("en-IN")}
                  </text>
                  <text
                    x="160"
                    y="186"
                    textAnchor="middle"
                    fill="#111"
                    fontSize="16"
                  >
                    Total Tickets
                  </text>
                </svg>
              </div>
            </div>
          </article>
        </section>

        <section
          className="dashboard-lower"
          aria-label="Ticket volume and resolution"
        >
          <article className="dashboard-panel heatmap-panel">
            <div className="panel-heading">
              <div>
                <h2>Ticket Volume by Time</h2>
                <p>
                  08–21 IST · {outside} outside · {unknown} undated
                </p>
              </div>
              <div className="heatmap-legend" aria-label="Tickets per hour">
                <span>0</span>
                {[1, 2, 3, 4, 5].map((level) => (
                  <i
                    key={level}
                    style={{ background: HEAT_COLORS[Math.min(level, 5)] }}
                  />
                ))}
                <span>{Math.max(0, ...HEATMAP.flat())}</span>
              </div>
            </div>
            <div className="heatmap-scroll">
              <div className="heatmap-grid">
                {DAYS.map((day, d) => (
                  <div className="heatmap-row" key={day}>
                    <span className="heatmap-day">{day}</span>
                    {HEATMAP[d].map((level, h) => (
                      <button
                        key={h}
                        tabIndex={heatIndex === d * 13 + h ? 0 : -1}
                        onFocus={() => focusCell(d * 13 + h)}
                        onKeyDown={(e) => {
                          const offset: Record<string, number> = {
                            ArrowUp: -13,
                            ArrowDown: 13,
                            ArrowLeft: -1,
                            ArrowRight: 1,
                          };
                          if (!offset[e.key]) return;
                          e.preventDefault();
                          e.currentTarget
                            .closest(".heatmap-grid")
                            ?.querySelectorAll("button")
                            [d * 13 + h + offset[e.key]]?.focus();
                        }}
                        style={{
                          background:
                            HEAT_COLORS[Math.ceil((level * 5) / peak)],
                        }}
                        title={`${day} ${HOURS[h]} · ${level} opened`}
                        aria-label={`${day} ${HOURS[h]}: ${level} opened`}
                        onClick={() => setHeatSelection(d * HOURS.length + h)}
                      />
                    ))}
                  </div>
                ))}
                <div className="heatmap-row heatmap-hours">
                  <span />
                  {HOURS.map((hour) => (
                    <span key={hour}>{hour}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="heatmap-note" aria-live="polite">
              <i />
              {heatSelection === null ? (
                range + " · Select an hour for counts."
              ) : (
                <>
                  {range} · {DAYS[dayIndex]} at {HOURS[hourIndex]} IST ·{" "}
                  {HEATMAP[dayIndex][hourIndex]} opened
                  {!sample &&
                    slots[heatSelection].map((id) => (
                      <Link
                        className="text-link ml-2"
                        key={id}
                        href={"/tickets/" + id}
                      >
                        {id}
                      </Link>
                    ))}
                </>
              )}
            </div>
          </article>
          <article className="dashboard-panel solved-panel">
            <div className="panel-heading">
              <div>
                <h2>Tickets Solved</h2>
                <p>{range}</p>
              </div>
              <div className="solved-total">
                {indices
                  .reduce((n, m) => n + RESOLVED[m], 0)
                  .toLocaleString("en-IN")}
              </div>
            </div>
            <div className="solved-chart relative">
              {!indices.some((i) => RESOLVED[i]) && (
                <p className="absolute inset-x-6 top-1/3 text-center text-slate-600">
                  No dated resolutions in this period
                </p>
              )}
              {indices.some((i) => RESOLVED[i]) && (
                <>
                  <div className="solved-axis">
                    {[6, 5, 4, 3, 2, 1, 0]
                      .map((i) => (i * maximum) / 6)
                      .map((tick) => (
                        <span key={tick}>{tick}</span>
                      ))}
                  </div>
                  <div
                    className={
                      "solved-columns " + (quarter ? "" : "year-columns")
                    }
                  >
                    {indices
                      .map((i) => RESOLVED[i])
                      .map((value, idx) => {
                        const i = indices[idx];
                        return (
                          <div
                            className="solved-column"
                            role="img"
                            aria-label={
                              FULL_MONTHS[i] + ": " + value + " solved"
                            }
                            key={MONTHS[i]}
                          >
                            <div className="solved-track">
                              <div
                                className="solved-bar overflow-hidden"
                                style={{
                                  height: `${(value / maximum) * 100}%`,
                                }}
                                title={`${FULL_MONTHS[i]}: ${value} tickets solved`}
                              >
                                <i />
                              </div>
                            </div>
                            <span>{MONTHS[i]}</span>
                          </div>
                        );
                      })}
                  </div>
                </>
              )}
            </div>
          </article>
        </section>
      </div>
    </AppShell>
  );
}
