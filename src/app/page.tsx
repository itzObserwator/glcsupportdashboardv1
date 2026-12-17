"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Ticket,
  Clock,
  ShieldCheck,
  ArrowDownRight,
  ArrowUpRight,
  CircleAlert,
  FileSearch,
  Sparkles,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Select } from "@/components/ui/Select";
import "./dashboard.css";

const KPIS = [
  {
    label: "Open Tickets",
    value: "142",
    trend: "-12%",
    icon: Ticket,
    bars: [38, 36, 33, 31, 28, 25, 22],
  },
  {
    label: "Avg. Resolution Time",
    value: "1.8 Hrs",
    trend: "-15 min",
    icon: Clock,
    bars: [40, 38, 35, 32, 29, 26, 24],
  },
  {
    label: "SLA Compliance",
    value: "96.4%",
    trend: "+2.1%",
    icon: ShieldCheck,
    bars: [30, 32, 34, 37, 40, 43, 45],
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
const OPENED = [3.4, 4.7, 10.9, 10.6, 5.5, 4.5, 5.3, 4.2, 6.1, 2.8, 3.5, 2.3];
const RESOLVED = [5.2, 7.1, 6.5, 4.4, 5.4, 7.2, 7.6, 5.1, 2.6, 3.3, 6.5, 8.3];
const SOLVED = [148, 202, 235, 259, 286, 214, 183, 148, 189, 224, 236, 259];
const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const HOURS = [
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
const HEATMAP = [
  [5, 5, 5, 1, 1, 1, 1, 1, 1, 1, 1, 5, 5],
  [1, 4, 4, 4, 4, 1, 4, 1, 1, 4, 4, 4, 4],
  [1, 4, 4, 4, 4, 1, 4, 1, 1, 4, 4, 4, 4],
  [1, 4, 4, 4, 4, 4, 5, 4, 4, 4, 4, 4, 4],
  [1, 1, 1, 5, 5, 5, 4, 1, 1, 5, 5, 1, 1],
  [3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3],
  [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
];
const HEAT_COLORS = ["", "#bedbf0", "#b0d2ec", "#9fc7e7", "#599ed3", "#3589ca"];
const CHANNELS = [
  {
    name: "WhatsApp Support",
    color: "#f2f2f2",
    start: 152,
    end: 276,
    label: "30%",
  },
  {
    name: "Agent Dashboard",
    color: "#d6e7f5",
    start: 94,
    end: 151,
    label: "15%",
  },
  {
    name: "Direct Email",
    color: "#92bfe3",
    start: 277,
    end: 345,
    label: "25%",
  },
  {
    name: "Investor App Portal",
    color: "#2980c4",
    start: 345,
    end: 464,
    label: "30%",
  },
];
const QUEUE = [
  {
    id: "q1",
    tone: "urgent",
    status: "URGENT",
    category: "PAYMENT FAILURE",
    title: "Escrow Transfer Rejected",
    investor: "Arjun V.",
    action: "Contact Bank",
    icon: CircleAlert,
  },
  {
    id: "q2",
    tone: "pending",
    status: "PENDING",
    category: "DOCUMENT VERIFICATION",
    title: "Pending KYC Approval",
    investor: "Neha K.",
    action: "Review Aadhaar",
    icon: FileSearch,
  },
  {
    id: "q3",
    tone: "handoff",
    status: "HANDOFF",
    category: "HIGH-INTENT LEAD",
    title: "Ready for Wealth Manager",
    investor: "Ravi S.",
    action: "Escalate to Sales",
    icon: Sparkles,
  },
];

type Point = { x: number; y: number };
function smoothPath(points: Point[]) {
  return points.reduce((path, point, i) => {
    if (!i) return `M ${point.x} ${point.y}`;
    const p0 = points[Math.max(0, i - 2)],
      p1 = points[i - 1],
      p3 = points[Math.min(points.length - 1, i + 1)];
    return `${path} C ${p1.x + (point.x - p0.x) / 6} ${p1.y + (point.y - p0.y) / 6}, ${point.x - (p3.x - p1.x) / 6} ${point.y - (p3.y - p1.y) / 6}, ${point.x} ${point.y}`;
  }, "");
}
function polar(radius: number, angle: number) {
  return {
    x: 160 + radius * Math.cos((angle * Math.PI) / 180),
    y: 160 + radius * Math.sin((angle * Math.PI) / 180),
  };
}
function ringPath(start: number, end: number, outer: number) {
  const a = polar(outer, start),
    b = polar(outer, end),
    c = polar(101, end),
    d = polar(101, start);
  return `M ${a.x} ${a.y} A ${outer} ${outer} 0 0 1 ${b.x} ${b.y} L ${c.x} ${c.y} A 101 101 0 0 0 ${d.x} ${d.y} Z`;
}

export default function DashboardPage() {
  const [activeMonth, setActiveMonth] = useState(6);
  const [period, setPeriod] = useState("Year");
  const [search, setSearch] = useState("");
  const [resolved, setResolved] = useState<string[]>([]);
  const [heatSelection, setHeatSelection] = useState("");
  const quarter = period === "Quarter";
  const indices = quarter ? [9, 10, 11] : MONTHS.map((_, i) => i);
  const plottedMonth = indices.includes(activeMonth) ? activeMonth : indices[0];
  const xy = (value: number, index: number): Point => ({
    x: 24 + (index / (indices.length - 1)) * 498,
    y: 198 - (value / 12) * 180,
  });
  const openedPoints = indices.map((m, i) => xy(OPENED[m], i));
  const resolvedPoints = indices.map((m, i) => xy(RESOLVED[m], i));
  const selectedPoint = openedPoints[indices.indexOf(plottedMonth)];
  const openedPath = smoothPath(openedPoints);
  const filteredQueue = QUEUE.filter((item) =>
    `${item.title} ${item.investor} ${item.category} ${item.action}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <AppShell>
      <TopBar
        profileImage="/images/tilak-yadav.png"
        className="dashboard-topbar"
        leftContent={<h1 className="sr-only">Dashboard</h1>}
        searchPlaceholder="Search tickets, investors..."
        searchValue={search}
        onSearchChange={setSearch}
        showShortcut
      />
      <div className="dashboard-content">
        <section
          className="dashboard-kpis"
          aria-label="Key performance indicators"
        >
          {KPIS.map((kpi, i) => (
            <article className="dashboard-panel kpi-card" key={kpi.label}>
              <div className="kpi-heading">
                <span>· {String(i + 1).padStart(2, "0")}</span>
                <span className="kpi-icon">
                  <kpi.icon size={16} strokeWidth={1.5} />
                </span>
              </div>
              <div className="kpi-metric">
                <h2>{kpi.label}</h2>
                <div>
                  <strong>{kpi.value}</strong>
                  <span className="dashboard-trend">
                    {i === 2 ? <ArrowUpRight /> : <ArrowDownRight />}
                    {kpi.trend}
                  </span>
                </div>
              </div>
              <div className="kpi-sparkline" aria-hidden="true">
                {kpi.bars.map((height, j) => (
                  <span key={j} style={{ height }} />
                ))}
              </div>
              <div className="kpi-caption">
                <span>vs. last 7 days</span>
                <span>now</span>
              </div>
            </article>
          ))}
        </section>

        <section className="dashboard-analytics" aria-label="Support analytics">
          <article className="dashboard-panel activity-panel">
            <div className="panel-heading">
              <div>
                <h2>Ticket Activity Overview</h2>
                <p>Volume vs. resolution rate.</p>
              </div>
              <Select
                value={period}
                onChange={setPeriod}
                options={["Year", "Quarter"]}
                pill
                ariaLabel="Select activity period"
                triggerClassName="dashboard-period"
              />
            </div>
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
            <div className="activity-chart">
              <div
                className="activity-tooltip"
                style={{
                  left: `${Math.min(65, Math.max(5, (selectedPoint.x / 540) * 100 - 10))}%`,
                }}
              >
                <b>{FULL_MONTHS[plottedMonth]}</b>
                <span>
                  New Tickets Opened :{" "}
                  {plottedMonth === 6
                    ? 84
                    : Math.round(OPENED[plottedMonth] * 14)}
                </span>
                <span>
                  Tickets Resolved :{" "}
                  {plottedMonth === 6
                    ? 78
                    : Math.round(RESOLVED[plottedMonth] * 10)}
                </span>
              </div>
              <svg
                viewBox="0 0 540 225"
                role="img"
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
                    <stop offset="1" stopColor="#b9e5ee" stopOpacity=".12" />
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
                {Array.from({ length: 12 }, (_, i) => (
                  <rect
                    key={i}
                    x={24 + i * 43}
                    y="18"
                    width="34"
                    height="180"
                    rx="12"
                    fill="#f7f9fc"
                    opacity=".45"
                  />
                ))}
                {[12, 10, 8, 6, 4, 2, 0].map((tick) => (
                  <g key={tick}>
                    <text x="2" y={xy(tick, 0).y + 4} fontSize="10" fill="#777">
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
                  <g key={m}>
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
                      aria-label={`Show ${FULL_MONTHS[m]} ticket activity`}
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
          </article>

          <article className="dashboard-panel channel-panel">
            <div className="panel-heading">
              <div>
                <h2>Support Channel Distribution</h2>
                <p>Tickets by origin channel.</p>
              </div>
            </div>
            <div className="channel-body">
              <ul className="channel-legend">
                {CHANNELS.map((channel) => (
                  <li key={channel.name}>
                    <i style={{ background: channel.color }} />
                    {channel.name}
                  </li>
                ))}
              </ul>
              <div className="channel-comparison">
                <div>
                  <strong>15%</strong>
                  <span>
                    Compared to
                    <br />
                    last month
                  </span>
                </div>
                <p>
                  Ticket volume reduction driven by the new
                  <br className="desktop-break" /> automated KYC verification
                  flow.
                </p>
              </div>
              <div className="channel-donut">
                <svg
                  viewBox="0 0 320 320"
                  role="img"
                  aria-label="1,420 total tickets: WhatsApp Support 30%, Agent Dashboard 15%, Direct Email 25%, Investor App Portal 30%"
                >
                  <defs>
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
                  {CHANNELS.map((channel, i) => {
                    const pos = polar(
                      i === 3 ? 133 : 124,
                      (channel.start + channel.end) / 2,
                    );
                    return (
                      <g key={channel.name}>
                        <path
                          d={ringPath(
                            channel.start,
                            channel.end,
                            i === 3 ? 158 : 150,
                          )}
                          fill={channel.color}
                          stroke="white"
                          strokeWidth="4"
                          strokeLinejoin="round"
                        />
                        <text
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="15"
                          fill={i === 3 ? "white" : "#161d21"}
                        >
                          {channel.label}
                        </text>
                      </g>
                    );
                  })}
                  <circle
                    cx="160"
                    cy="160"
                    r="96"
                    fill="none"
                    stroke="#cbd4d9"
                    strokeDasharray="1 6"
                  />
                  <circle
                    cx="160"
                    cy="160"
                    r="80"
                    fill="white"
                    filter="url(#donut-halo)"
                  />
                  <text
                    x="160"
                    y="160"
                    textAnchor="middle"
                    fill="#303538"
                    fontSize="29"
                  >
                    1,420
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
                <p>Peak windows for shift planning.</p>
              </div>
              <div className="heatmap-legend">
                <span>Less</span>
                {[1, 2, 3, 4, 5].map((level) => (
                  <i key={level} style={{ background: HEAT_COLORS[level] }} />
                ))}
                <span>More</span>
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
                        style={{ background: HEAT_COLORS[level] }}
                        title={`${day} ${HOURS[h]} · Activity level ${level}/5`}
                        aria-label={`${day} ${HOURS[h]}: activity ${level} of 5`}
                        onClick={() =>
                          setHeatSelection(
                            `${day} at ${HOURS[h]} · Activity level ${level}/5`,
                          )
                        }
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
              {heatSelection || (
                <>
                  Peaks&nbsp; <strong>Mon morning</strong>&nbsp; &amp; &nbsp;
                  <strong>Fri afternoon</strong>&nbsp; · staff accordingly.
                </>
              )}
            </div>
          </article>
          <article className="dashboard-panel solved-panel">
            <div className="panel-heading">
              <div>
                <h2>Tickets Solved</h2>
                <p>Total issues resolved.</p>
              </div>
              <div className="solved-total">
                242{" "}
                <span className="dashboard-trend">
                  <ArrowUpRight />
                  +12%
                </span>
              </div>
            </div>
            <div className="solved-chart">
              <div className="solved-axis">
                {[300, 250, 200, 150, 100, 50, 0].map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>
              <div className="solved-columns">
                {SOLVED.map((value, i) => (
                  <div className="solved-column" key={MONTHS[i]}>
                    <div className="solved-track">
                      <div
                        className="solved-bar"
                        style={{ height: `${(value / 300) * 100}%` }}
                        title={`${FULL_MONTHS[i]}: ${value} tickets solved`}
                      >
                        <i />
                      </div>
                    </div>
                    <span>{MONTHS[i].toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </section>

        <section className="action-queue" aria-label="Prioritized action queue">
          <div className="queue-heading">
            <div>
              <span className="queue-eyebrow">· LIVE · QUEUE</span>
              <h2>
                Prioritized <em>Action Queue</em>
              </h2>
            </div>
            <div>
              <span className="queue-status">
                <i />
                {QUEUE.length - resolved.length} items · sorted by urgency
              </span>
              <Link href="/tickets">VIEW ALL</Link>
            </div>
          </div>
          <div className="queue-grid">
            {filteredQueue.map((item) => {
              const Icon = item.icon;
              const done = resolved.includes(item.id);
              return (
                <article
                  className={`queue-card ${item.tone} ${done ? "is-resolved" : ""}`}
                  key={item.id}
                >
                  <div className="queue-card-heading">
                    <span>
                      ⟶ {String(QUEUE.indexOf(item) + 1).padStart(2, "0")}
                    </span>
                    <span className="queue-badge">
                      {done ? "RESOLVED" : item.status}
                    </span>
                  </div>
                  <div className="queue-icon">
                    <Icon size={17} strokeWidth={1.4} />
                  </div>
                  <p className="queue-category">{item.category}</p>
                  <h3>{item.title}</h3>
                  <dl>
                    <div>
                      <dt>Investor</dt>
                      <dd>{item.investor}</dd>
                    </div>
                    <div>
                      <dt>Action</dt>
                      <dd>{item.action}</dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    className="queue-resolve"
                    aria-pressed={done}
                    onClick={() =>
                      setResolved((current) =>
                        done
                          ? current.filter((id) => id !== item.id)
                          : [...current, item.id],
                      )
                    }
                  >
                    <span>{done ? "RESOLVED" : "RESOLVE"}</span>
                    {done ? <Check size={13} /> : <ArrowUpRight size={13} />}
                  </button>
                </article>
              );
            })}
            {!filteredQueue.length && (
              <p className="queue-empty">
                No queue items match “{search}”.{" "}
                <button onClick={() => setSearch("")}>Clear search</button>
              </p>
            )}
          </div>
        </section>
        <footer className="dashboard-footer">
          <span>© 2026 Green Land Capital · Support Console v3.4</span>
          <div>
            <span>Updated 2 min ago</span>
            <span>
              <i />
              All systems nominal
            </span>
          </div>
        </footer>
      </div>
    </AppShell>
  );
}
