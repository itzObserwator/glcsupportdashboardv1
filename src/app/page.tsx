"use client";

import Link from "next/link";
import { useTickets } from "@/lib/ticketsStore";
import {
  closureEvents,
  due,
  opened,
  useClock,

} from "@/lib/workspace";
import { useDesk } from "@/lib/deskClient";
import {
  demoNow,
  demoTickets,
  demoWaitingTrend,
  type DashboardTicket,
} from "@/lib/dashboardDemo";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  EASE_OUT,
  animateBarsY,
  animateNumber,
  animateStagger,
  prefersReducedMotion,
} from "@/lib/motion";
import { Ticket, Clock, MessageSquare } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { SupportAdmin } from "@/components/admin/SupportAdmin";
import { AppShell } from "@/components/layout/AppShell";
import { MetricValues } from "@/components/MetricValues";
import { ChartMark } from "@/components/ChartMark";
import { TopBar } from "@/components/layout/TopBar";
import { waiting } from "@/lib/desk";
import { stamp } from "@/lib/workspace";

import {
  chartRange,
  localDate,
  periods,
  type Dates,
  type Period,
} from "@/lib/chartRange";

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
    name: "User App",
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
function durationLabel(hours: number) {
  const minutes = Math.round(hours * 60);
  if (minutes === 0 && hours > 0) return "<1 min";
  if (minutes < 60) return minutes + " min";
  const rest = minutes % 60;
  return Math.floor(minutes / 60) + "h" + (rest ? " " + rest + "m" : "");
}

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
  return process.env.NEXT_PUBLIC_GLC_ADMIN === "1" ? (
    <SupportAdmin />
  ) : (
    <ExecutiveDashboard />
  );
}

function ExecutiveDashboard() {
  const allTickets = useTickets(),
    desk = useDesk(),
    clock = useClock();
  const sample = desk.version === -1;
  const snapshotDay = new Date(demoNow).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", timeZone: "Asia/Kolkata",
  });
  const [mine, setMine] = useState(false);
  const actor = sample ? "Demo agent" : desk.agent || "Demo agent";
  const now = sample
    ? demoNow
    : allTickets.reduce(
        (at, t) => Math.max(at, t.opened || 0, t.updated || 0, t.closedAt || 0),
        clock,
      );
  const sourceTickets: DashboardTicket[] = sample
    ? demoTickets
    : allTickets.map((t) => ({
        ...t,
        opened: opened(t),
        deadline: due(t),
      }));
  const tickets = mine
    ? sourceTickets.filter((t) => t.owner === actor)
    : sourceTickets;
  const chats = desk.chats.filter((c) => !mine || c.owner === actor);
  const openAt = (t: DashboardTicket, d: number) =>
    t.opened <= d &&
    (t.closures ?? (t.closedAt ? [t.closedAt] : [])).filter((at) => at <= d)
      .length <= (t.reopens || []).filter((at) => at <= d).length;
  const [heatIndex, focusCell] = useState(0);
  const live = tickets.filter((t) => t.stage !== "closed");
  const closed = tickets.flatMap(closureEvents).filter((x) => !x.rejected);
  const sampleClosures = closed;
  const avg =
    sampleClosures.reduce((n, t) => n + t.hours, 0) /
    (sampleClosures.length || 1);
  const day = 86400000;
  const days = sample
    ? demoWaitingTrend.map((d) => d.at)
    : Array.from({ length: 7 }, (_, i) => now - (6 - i) * day);
  const resolutionDays = days;
  const snapshots = days.map((at) =>
    at === now ? live : tickets.filter((t) => openAt(t, at)),
  );
  const pending = chats.filter(waiting);
  const waitingBars = sample
    ? demoWaitingTrend.map((d) => (mine ? d.mine : d.all))
    : days.map(
        (at) =>
          chats.filter(
            (c) =>
              c.opened <= at &&
              (!c.closed || c.closed > at) &&
              waiting({
                ...c,
                messages: c.messages.filter((m) => (m.at ?? c.opened) <= at),
              }),
          ).length,
      );
  const waitingCount = sample
    ? waitingBars.at(-1) ?? 0
    : pending.length;
  const waitingUnassigned = sample
    ? mine
      ? 0
      : demoWaitingTrend.at(-1)?.unassigned ?? 0
    : pending.filter((c) => !c.owner).length;
  const sampleNote = sample
    ? "Illustrative sample dataset (separate from the local queue)."
    : undefined;
  const KPIS = [
    {
      label: "Open Tickets",
      period: "Current",
      scopeLabel: "",
      note: sampleNote,
      icon: Ticket,
      value: live.length,
      href:
        !sample && live.length
          ? mine
            ? "/tickets?owner=" + encodeURIComponent(actor)
            : "/tickets"
          : undefined,
      trend: live.filter((t) => t.deadline < now).length + " overdue",
      caption: "Open",
      unit: " open",
      decimals: 0,
      bars: snapshots.map((items) => items.length),
    },
    {
      label: "Avg. Resolution Time",
      period: "All time",
      scopeLabel: "",
      note: sampleNote,
      icon: Clock,
      value: sampleClosures.length ? durationLabel(avg) : "—",
      href: undefined,
      trend: sampleClosures.length.toLocaleString("en-IN") + " solved",
      caption: "Mean hours",
      unit: " h",
      decimals: 1,
      barDays: resolutionDays,
      bars: resolutionDays.map((end) => {
        const events = sampleClosures.filter(
          (x) => x.at <= end && x.at > end - day,
        );
        return events.length
          ? events.reduce((sum, x) => sum + x.hours, 0) / events.length
          : -1;
      }),
    },
    {
      label: "Chats needing reply",
      period: "Current",
      scopeLabel: "",
      note: sample
        ? "Illustrative 7-day waiting-chat counts (preview mode)."
        : "Waiting chats by day, grouped by current owner.",
      icon: MessageSquare,
      value: waitingCount,
      href: !sample
        ? "/conversations?queue=Needs%20reply" +
          (mine ? "&owner=" + encodeURIComponent(actor) : "")
        : undefined,
      trend: waitingUnassigned + " unassigned",
      caption: "Waiting chats",
      unit: " waiting",
      decimals: 0,
      bars: waitingBars,
    },
  ];
  const [activeBin, setActiveBin] = useState<number | null>(null);
  const [period, setPeriod] = useState<Period>("Last 7 days");
  const [custom, setCustom] = useState<Dates>();
  const [editing, setEditing] = useState<Dates>();
  const [heatSelection, setHeatSelection] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const ready = !!desk.version && !!clock;
  const rangeKey = `${mine}:${sample}:${period}:${custom?.from || ""}:${custom?.to || ""}`;
  useEffect(() => {
    const root = rootRef.current;
    if (!ready || !root || prefersReducedMotion()) return;
    root.querySelectorAll<HTMLElement>("[data-kpi-num]").forEach((el) => {
      const val = Number(el.dataset.kpiNum);
      const decimals = Number(el.dataset.kpiDecimals || 0);
      const suffix = el.dataset.kpiSuffix || "";
      animateNumber(el, val, { decimals, suffix, duration: 0.45 });
    });
    root.querySelectorAll<HTMLElement>("[data-kpi-minutes]").forEach((el) => {
      const target = Number(el.dataset.kpiMinutes);
      if (!Number.isFinite(target)) return;
      const obj = { value: 0 };
      gsap.to(obj, {
        value: target,
        duration: 0.5,
        ease: EASE_OUT,
        onUpdate: () => {
          el.textContent = durationLabel(obj.value / 60);
        },
      });
    });
  }, [ready, mine]);
  useEffect(() => {
    const root = rootRef.current;
    if (!ready || !root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      animateStagger(root, ".dashboard-kpis .kpi-card", {
        y: 14,
        duration: 0.44,
        stagger: 0.065,
      });
      animateStagger(root, ".dashboard-analytics > article", {
        y: 16,
        duration: 0.48,
        stagger: 0.08,
        delay: 0.12,
      });
      animateStagger(root, ".dashboard-lower > article", {
        y: 16,
        duration: 0.48,
        stagger: 0.08,
        delay: 0.22,
      });
      animateBarsY(root, ".kpi-sparkline span", 0.18);
    }, root);
    const cards = Array.from(
      root.querySelectorAll<HTMLElement>(".kpi-card"),
    );
    const cleanups = cards.map((card) => {
      const enter = () =>
        gsap.to(card, { y: -2, duration: 0.2, ease: EASE_OUT });
      const leave = () =>
        gsap.to(card, {
          y: 0,
          duration: 0.24,
          ease: EASE_OUT,
          clearProps: "transform",
        });
      card.addEventListener("mouseenter", enter);
      card.addEventListener("mouseleave", leave);
      return () => {
        card.removeEventListener("mouseenter", enter);
        card.removeEventListener("mouseleave", leave);
      };
    });
    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, [ready]);
  useEffect(() => {
    const root = rootRef.current;
    if (!ready || !root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const line = root.querySelector<SVGPathElement>("[data-activity-line]");
      if (line) {
        const length = line.getTotalLength();
        gsap.fromTo(
          line,
          { strokeDasharray: length, strokeDashoffset: length },
          {
            strokeDashoffset: 0,
            duration: 0.7,
            ease: EASE_OUT,
            clearProps: "strokeDasharray,strokeDashoffset",
          },
        );
      }
      const areaFill = root.querySelector<SVGElement>("[data-activity-area]");
      if (areaFill)
        gsap.fromTo(
          areaFill,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.55, delay: 0.14, ease: EASE_OUT },
        );
      const resolvedLine = root.querySelector<SVGElement>(
        "[data-activity-resolved]",
      );
      if (resolvedLine)
        gsap.fromTo(
          resolvedLine,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.55, delay: 0.2, ease: EASE_OUT },
        );
      const donut = root.querySelector<SVGGElement>("[data-donut-slices]");
      if (donut)
        gsap.fromTo(
          donut,
          { scale: 0.92, rotation: -16, svgOrigin: "160 160", autoAlpha: 0.4 },
          {
            scale: 1,
            rotation: 0,
            svgOrigin: "160 160",
            autoAlpha: 1,
            duration: 0.62,
            ease: EASE_OUT,
            clearProps: "transform,opacity,visibility",
          },
        );
      const cells = root.querySelectorAll(".heatmap-row button");
      if (cells.length)
        gsap.fromTo(
          cells,
          { autoAlpha: 0, scale: 0.84 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.28,
            stagger: { amount: 0.28, from: "start" },
            ease: EASE_OUT,
            clearProps: "transform,opacity,visibility",
          },
        );
      animateBarsY(root, ".solved-bar:has(i)", 0.1);
    }, root);
    return () => ctx.revert();
  }, [ready, rangeKey]);
  useEffect(() => {
    const tip = tooltipRef.current;
    if (activeBin === null || !tip || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      tip,
      { autoAlpha: 0, y: -4, scale: 0.96 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.18,
        ease: EASE_OUT,
        clearProps: "transform,opacity,visibility",
      },
    );
    return () => {
      tween.kill();
    };
  }, [activeBin]);
  function selectPeriod(value: Period, dates?: Dates) {
    setPeriod(value);
    setCustom(dates);
    setEditing(undefined);
    setActiveBin(null);
    setHeatSelection(null);
  }
  if (!desk.version || !clock)
    return (
      <AppShell>
        <TopBar />
        <div className="dashboard-content" role="status">
          {desk.error || "Loading dashboard…"}
        </div>
      </AppShell>
    );
  const chartTickets=tickets;
  const chartClosures=closed;
  const windowRange=chartRange(now,period,custom);
  const { start, until, indexOf, bins } = windowRange;
  const indices = bins.map((_, i) => i);
  const periodTickets = chartTickets.filter(
    (t) => t.opened && t.opened >= start && t.opened < until,
  );
  const openedCounts = bins.map(() => 0);
  const resolvedCounts = bins.map(() => 0);
  for (const ticket of periodTickets) openedCounts[indexOf(ticket.opened)]++;
  const solvedHours = bins.map(() => 0);
  const durations: number[] = [];
  for (const event of chartClosures) {
    if (event.at < start || event.at >= until) continue;
    const i = indexOf(event.at);
    resolvedCounts[i]++;
    solvedHours[i] += event.hours;
    durations.push(event.hours);
  }
  const solved = durations.length;
  durations.sort((a, b) => a - b);
  const median = solved
    ? (durations[Math.floor((solved - 1) / 2)] +
        durations[Math.floor(solved / 2)]) /
      2
    : 0;
  const solvedStep = Math.ceil(Math.max(1, ...resolvedCounts) / 4);
  const solvedMax = solvedStep * 4;
  const maximum =
    Math.ceil(Math.max(6, ...openedCounts, ...resolvedCounts) / 6) * 6;
  const range = (sample ? "Sample" : "Shared") + " · " + windowRange.label;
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
  const unknown = chartTickets.filter((t) => !t.opened).length;
  const peak = Math.max(1, ...HEATMAP.flat());
  const dayIndex = Math.floor((heatSelection ?? 0) / HOURS.length);
  const hourIndex = (heatSelection ?? 0) % HOURS.length;
  const plottedBin =
    activeBin !== null && activeBin < bins.length ? activeBin : bins.length - 1;
  const xy = (value: number, index: number): Point => ({
    x: 24 + (index / (indices.length - 1)) * 498,
    y: 198 - (value / maximum) * 180,
  });
  const openedPoints = indices.map((m, i) => xy(openedCounts[m], i));
  const resolvedPoints = indices.map((m, i) => xy(resolvedCounts[m], i));
  const selectedPoint = openedPoints[plottedBin];
  const openedPath = smoothPath(openedPoints);

  return (
    <AppShell>
      <TopBar />
      <div className="dashboard-content" ref={rootRef} data-gsap-root="">
        <div className="exec-hero">
          <div>
            <h1>Support overview</h1>
            <span className="exec-hero-meta">
              <i className="exec-hero-dot" aria-hidden="true" />
              {sample ? "Sample metrics" : "Shared workspace"} · Current ownership
            </span>
          </div>
          <div className="exec-segment" role="group" aria-label="Workload view">
            {["All cases", "My workload"].map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={mine === !!i}
                onClick={() => setMine(!!i)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <section
          className="dashboard-kpis"
          aria-label="Key performance indicators"
        >
          {KPIS.map((kpi, i) => {
            const kpiDays = kpi.barDays ?? days;
            const hasBars =
              kpi.bars.some((v) => v >= 0) &&
              (tickets.length > 0 || (i === 2 && chats.length > 0));
            return (
              <MetricValues
                key={kpi.label}
                label={kpi.label}
                note={kpi.note}
                values={
                  hasBars
                    ? kpi.bars.map((v, j) => [
                        stamp(kpiDays[j]),
                        v < 0
                          ? "No data"
                          : i === 1
                            ? durationLabel(v)
                            : v.toFixed(kpi.decimals) + kpi.unit,
                      ])
                    : []
                }
              >
                <Card href={kpi.href}>
                  <div className="kpi-heading">
                    <span>· {String(i + 1).padStart(2, "0")}</span>
                    <span className="kpi-icon">
                      <kpi.icon size={16} strokeWidth={1.5} />
                    </span>
                  </div>
                  <div className="kpi-metric">
                    <h2>
                      {kpi.label} · {kpi.period}
                      {kpi.scopeLabel ? " · " + kpi.scopeLabel : ""}
                    </h2>
                    <div>
                      <strong
                        data-kpi-num={
                          typeof kpi.value === "number"
                            ? kpi.value
                            : undefined}
                        data-kpi-minutes={
                          i === 1 && sampleClosures.length
                            ? Math.round(avg * 60)
                            : undefined
                        }
                        data-kpi-decimals={kpi.decimals}
                        data-kpi-suffix={
                          typeof kpi.value === "number" ? "" : " h"
                        }
                      >
                        {typeof kpi.value === "number"
                          ? kpi.value.toLocaleString("en-IN")
                          : kpi.value}
                      </strong>
                      <span className="dashboard-trend">{kpi.trend}</span>
                    </div>
                  </div>
                  {hasBars ? (
                    <>
                      <div
                        className="kpi-sparkline"
                        role="img"
                        aria-label={kpi.bars
                          .map(
                            (v, j) =>
                              stamp(kpiDays[j]) +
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
                              stamp(kpiDays[j]) +
                              " · " +
                              (height < 0
                                ? "No data"
                                : i === 1
                                  ? durationLabel(height)
                                  : height.toFixed(kpi.decimals) + kpi.unit)
                            }
                            style={{
                              background: height < 0 ? "#e2e8f0" : undefined,
                              height:
                                height < 0
                                  ? 2
                                  : 3 +
                                    (42 * height) / Math.max(1, ...kpi.bars),
                            }}
                          />
                        ))}
                      </div>
                      <div className="kpi-caption">
                        <span>{kpi.caption} · last 7 days</span>
                        <span>{sample ? snapshotDay : "now"}</span>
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
              </MetricValues>
            );
          })}
        </section>

        <div className="exec-filter-bar">
          <div className="exec-filter-note">
            <strong aria-live="polite">
              Chart period · {windowRange.label} IST · {windowRange.grouping}
            </strong>
            <span>
              Cards show the current queue and all-time resolution average. Bars cover the last seven days.
            </span>
          </div>
          <div className="row">
            {period === "Custom range" && !editing && (
              <button
                className="text-link"
                onClick={() => setEditing(windowRange.dates)}
              >
                Edit dates
              </button>
            )}
            <Select
              pill
              ariaLabel="Chart date range"
              className="min-w-[168px]"
              triggerClassName="bg-white border-[#d4e1ed] hover:border-[#6fb1e0] shadow-[0_1px_2px_rgba(15,42,63,0.04)]"
              value={editing ? "Custom range" : period}
              options={[...periods]}
              onChange={(value) => {
                const next = value as Period;
                if (next === "Custom range") setEditing(windowRange.dates);
                else selectPeriod(next);
              }}
            />
          </div>
        </div>
        {editing && (
          <form
            className="row mt-3 justify-end rounded-2xl bg-white p-4 text-sm"
            aria-label="Custom chart dates"
            onSubmit={(e) => {
              e.preventDefault();
              selectPeriod("Custom range", editing);
            }}
          >
            <label>
              From
              <input
                type="date"
                className="control"
                required
                name="from"
                max={windowRange.today}
                value={editing.from}
                onChange={(e) =>
                  setEditing({ ...editing, from: e.target.value })
                }
              />
            </label>
            <label>
              To
              <input
                type="date"
                className="control"
                required
                name="to"
                min={editing.from}
                max={windowRange.today}
                value={editing.to}
                onChange={(e) => setEditing({ ...editing, to: e.target.value })}
              />
            </label>
            <button
              type="button"
              className="secondary"
              onClick={() => setEditing(undefined)}
            >
              Cancel
            </button>
            <button className="primary">Apply dates</button>
          </form>
        )}
        <section className="dashboard-analytics" aria-label="Support analytics">
          <article className="dashboard-panel activity-panel">
            <div className="panel-heading">
              <div>
                <h2>Ticket Activity Overview</h2>
                <p>{range}</p>
              </div>
            </div>
            {!indices.some((i) => openedCounts[i] || resolvedCounts[i]) ? (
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
                  className="activity-chart"
                  onMouseLeave={() => setActiveBin(null)}
                  onBlur={() => setActiveBin(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setActiveBin(null);
                  }}
                >
                  <div
                    ref={tooltipRef}
                    className="activity-tooltip"
                    hidden={activeBin === null}
                    style={{
                      left: `${Math.min(58, Math.max(4, (selectedPoint.x / 540) * 100 - 12))}%`,
                    }}
                  >
                    <b>{bins[plottedBin].title}</b>
                    <span>New Tickets Opened: {openedCounts[plottedBin]}</span>
                    <span>Tickets Resolved: {resolvedCounts[plottedBin]}</span>
                  </div>
                  <svg
                    viewBox="0 0 540 225"
                    role="group"
                    aria-label={`Tickets opened and resolved for ${range}, ${windowRange.grouping} IST`}
                  >
                    <defs>
                      <linearGradient id="activity-blue">
                        <stop stopColor="#6fb1e0" />
                        <stop offset=".25" stopColor="#2780c4" />
                        <stop offset=".8" stopColor="#1e6ba8" />
                        <stop offset="1" stopColor="#6fb1e0" />
                      </linearGradient>
                      <linearGradient id="activity-dark">
                        <stop stopColor="#cbd5e1" />
                        <stop offset=".2" stopColor="#526b81" />
                        <stop offset=".8" stopColor="#0f2a3f" />
                        <stop offset="1" stopColor="#cbd5e1" />
                      </linearGradient>
                      <linearGradient
                        id="activity-fill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop stopColor="#2780c4" stopOpacity=".22" />
                        <stop
                          offset="1"
                          stopColor="#eaf3fb"
                          stopOpacity=".02"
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
                      data-activity-area=""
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
                      data-activity-resolved=""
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
                      data-activity-line=""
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
                          bins.length > 4 && i % 3 !== 0
                            ? "minor-bin"
                            : undefined
                        }
                      >
                        <text
                          x={openedPoints[i].x}
                          y="219"
                          textAnchor="middle"
                          fontSize="10"
                          fill="#777"
                        >
                          {bins[m].label}
                        </text>
                        <rect
                          x={openedPoints[i].x - 20}
                          y="12"
                          width="40"
                          height="190"
                          fill="transparent"
                          tabIndex={0}
                          role="button"
                          aria-label={`${bins[m].title} · ${openedCounts[m]} opened · ${resolvedCounts[m]} resolved`}
                          onFocus={() => setActiveBin(m)}
                          onMouseEnter={() => setActiveBin(m)}
                          onClick={() => setActiveBin(m)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setActiveBin(m);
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
                    {sample || mine || !channel.count ? (
                      <span>
                        {channel.name} · {channel.count}
                      </span>
                    ) : (
                      <Link
                        href={
                          "/tickets?view=All&tier=" +
                          encodeURIComponent(channel.role) +
                          "&from=" +
                          start +
                          "&to=" +
                          (until - 1)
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
                      <stop offset="78%" stopColor="#eaf3fb" />
                      <stop offset="100%" stopColor="#f8fafc" />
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
                        floodColor="#93bfe2"
                        floodOpacity=".25"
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
                  <g data-donut-slices="">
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
                              filter={
                                featured ? "url(#slice-shadow)" : undefined
                              }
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
                  </g>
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
            <small className="md:hidden">Scroll horizontally for later hours →</small>
            <div className="heatmap-scroll" tabIndex={0} aria-label="Hourly volume">
              <div className="heatmap-grid">
                {DAYS.map((day, d) => (
                  <div className="heatmap-row" key={day}>
                    <span className="heatmap-day">{day}</span>
                    {HEATMAP[d].map((level, h) => (
                      <ChartMark
                        key={h}
                        label={day + " · " + HOURS[h] + " IST"}
                        metric="opened"
                        count={level}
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
                  {slots[heatSelection].map((id) =>
                    sample ? (
                      <span
                        className="ml-2 text-xs text-[#5c7488]"
                        key={id}
                      >
                        {id}
                      </span>
                    ) : (
                      <Link
                        className="text-link ml-2"
                        key={id}
                        href={"/tickets/" + id}
                      >
                        {id}
                      </Link>
                    ),
                  )}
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
                {solved.toLocaleString("en-IN")}
              </div>
            </div>
            {solved > 0 && (
              <dl className="solved-summary">
                <div>
                  <dt>Daily average</dt>
                  <dd>{(solved / ((until - start) / day)).toFixed(1)}</dd>
                </div>
                <div>
                  <dt>Avg. resolution</dt>
                  <dd>
                    {durationLabel(
                      solvedHours.reduce((a, b) => a + b, 0) / solved,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Median resolution</dt>
                  <dd>{durationLabel(median)}</dd>
                </div>
              </dl>
            )}
            <div className="solved-chart relative">
              {solved === 0 ? (
                <p className="absolute inset-x-6 top-1/3 text-center text-slate-600">
                  No dated resolutions in this period
                </p>
              ) : (
                <>
                  <div className="solved-axis">
                    {[4, 3, 2, 1, 0]
                      .map((i) => i * solvedStep)
                      .map((tick) => (
                        <span key={tick}>{tick}</span>
                      ))}
                  </div>
                  <div
                    className={
                      "solved-columns " +
                      (bins.length > 7 ? "dense-columns" : "")
                    }
                  >
                    {resolvedCounts.map((value, i) => (
                      <div className="solved-column" key={i}>
                        <div className="solved-track">
                          <ChartMark
                            className="solved-bar"
                            label={bins[i].title}
                            metric="solved"
                            detail={
                              value
                                ? "Avg. resolution · " +
                                  durationLabel(solvedHours[i] / value)
                                : undefined
                            }
                            count={value}
                            style={{ height: `${(value / solvedMax) * 100}%` }}
                          >
                            <span aria-hidden="true">{value}</span>
                            {value > 0 && <i />}
                          </ChartMark>
                        </div>
                        <span>{bins[i].label}</span>
                      </div>
                    ))}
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
