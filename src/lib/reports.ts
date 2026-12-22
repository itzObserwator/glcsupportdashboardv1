"use client";
import { useDesk } from "./deskClient";
import { useEffect } from "react";
import { useTickets, type TicketItem } from "./ticketsStore";
import {
  opened,
  closureEvents,
  due,
  atRisk,
  stamp,
  csv,
  useClock,
  useRecord,
  save,
} from "./workspace";
import { ticketTopic, topics } from "./supportTopics";
export type Options = {
  group: string;
  days: string;
  owner: string;
  origin: string;
  area: string;
};
export type Schedule = Options & {
  id?: string;
  last?: string;
  error?: string;
  interval: number;
  next: number;
};
export type Job = {
  run?: string;
  schedule?: string;
  name: string;
  created: number;
  data: string;
  rows: number;
};
export function report(
  all: TicketItem[],
  now: number,
  { days, group, owner, origin, area }: Options,
) {
  const from = now - Number(days) * 86400000;
  const list = all.filter(
    (t) =>
      opened(t) <= now &&
      opened(t) >= from &&
      (!area || ticketTopic(t) === area) &&
      (!owner || (t.owner || "Unassigned") === owner) &&
      (!origin || origin === t.origin),
  );
  const closed = list.filter((t) => t.stage === "closed"),
    rejected = closed.filter((t) => t.outcome === "Unverified / rejected"),
    resolved = closed.filter((t) => !rejected.includes(t)),
    timed = list
      .flatMap((t) =>
        closureEvents({ ...t, opened: opened(t), deadline: due(t) }),
      )
      .filter((x) => !x.rejected);
  const hours = (t: TicketItem) =>
    closureEvents({ ...t, opened: opened(t), deadline: due(t) }).at(-1)
      ?.hours ?? 0;
  const metrics = [
    ["Created", list.length],
    ["Closed", closed.length],
    ["Resolved", resolved.length],
    ["Rejected", rejected.length],
    ["Successful cycles", timed.length],
    ["At risk", list.filter((t) => atRisk(t, now)).length],
    [
      "Average resolution",
      timed.length
        ? (timed.reduce((n, t) => n + t.hours, 0) / timed.length).toFixed(1) +
          " h"
        : "—",
    ],
  ];
  const key = (t: TicketItem) =>
    group === "Owner"
      ? t.owner || "Unassigned"
      : group === "Origin"
        ? t.origin
        : topics[ticketTopic(t) || "general"].label;
  const groups = Array.from(new Set(list.map(key))).map((label) => {
    const subset = list.filter((t) => key(t) === label);
    return [
      label,
      subset.length,
      subset.filter((t) => t.stage === "closed").length,
      subset.filter((t) => atRisk(t, now)).length,
    ] as const;
  });
  const description = [
    days + " days",
    area || "All areas",
    owner || "All owners",
    origin || "All channels",
  ].join(" · ");
  const data = csv([
    ["Filters", description, stamp(from), stamp(now)],
    [
      "Mean resolution hours from opening or reopening (excludes rejected and open cycles)",
      metrics.at(-1)![1],
      "Successful cycles",
      timed.length,
    ],
    [group, "Created", "Closed", "At risk"],
    ...groups.map((row) => [...row]),
    [],
    [
      "Ticket",
      "Support area",
      "Owner",
      "Channel",
      "Opened",
      "Status",
      "Outcome",
      "Resolved by",
      "Deadline",
      "Closed",
      "Latest closure hours",
    ],
    ...list.map((t) => [
      t.id,
      topics[ticketTopic(t) || "general"].label,
      t.owner || "Unassigned",
      t.origin,
      stamp(opened(t)),
      t.status,
      t.outcome || "",
      t.resolvedBy || "",
      stamp(due(t)),
      t.closedAt ? stamp(t.closedAt) : "",
      t.closedAt ? hours(t).toFixed(2) : "",
    ]),
  ]);
  const created = now;
  const job = {
    name: "Support by " + group + " · " + description,
    data,
    created,
    rows: list.length,
  };

  return { list, from, metrics, groups, job, cycles: timed.length };
}
export function useScheduledReport() {
  const now = useClock(),
    all = useTickets();
  const desk = useDesk(),
    scope = desk.agent || "preview";
  const [schedule] = useRecord<Schedule | null>("schedule:" + scope, null);
  const [jobs] = useRecord<Job[]>("exports:" + scope, []);
  useEffect(() => {
    if (
      !desk.version ||
      desk.error ||
      !schedule ||
      schedule.error ||
      now < schedule.next
    )
      return;
    const { job } = report(all, now, schedule);
    const run = schedule.id + "-" + schedule.next;
    if (
      jobs.some((j) => j.run === run) ||
      save("exports:" + scope, [
        { ...job, run, schedule: schedule.id },
        ...jobs,
      ])
    ) {
      save("schedule:" + scope, {
        ...schedule,
        last: run + " · " + stamp(now) + " · " + job.rows + " tickets",
        next: now + schedule.interval * 86400000,
      });
    } else
      save("schedule:" + scope, {
        ...schedule,
        error: "Could not save " + run + ". Free browser storage and retry.",
      });
  }, [now, all, schedule, jobs, desk.version, desk.error, scope]);
}
