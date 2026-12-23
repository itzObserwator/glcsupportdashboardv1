import type { TicketItem } from "./ticketsStore";
import type { Topic } from "./supportTopics";

export const demoNow = Date.parse("2026-12-21T20:59:00+05:30");
export type DashboardTicket = Pick<
  TicketItem,
  | "id"
  | "tier"
  | "originType"
  | "closures"
  | "deadlines"
  | "outcomes"
  | "outcome"
  | "closedAt"
  | "reopens"
  | "resolvedOnTime"
  | "stage"
  | "topic"
  | "owner"
> & { opened: number; deadline: number; followUp?: number };

export type DemoWaitingDay = {
  at: number;
  all: number;
  mine: number;
  unassigned: number;
};

// Deterministic, read-only snapshot. No demo IDs are written to the support desk.
function buildDemo(): DashboardTicket[] {
  const tickets: DashboardTicket[] = [];
  const monthlyClosed = [
    76, 95, 119, 140, 108, 89, 112, 128, 87, 102, 116, 106,
  ];
  const investorAreas: Topic[] = [
    "maintenance",
    "land",
    "subscription",
    "certified",
    "subscription",
    "maintenance",
  ];
  const agentAreas: Topic[] = [
    "credits",
    "land",
    "credits",
    "certified",
    "credits",
  ];
  function add(month: number, day: number, open: boolean) {
    const i = tickets.length;
    const tier = ["User", "User", "Field Officer", "Agent", "Agent"][i % 5];
    const areas = tier === "Agent" ? agentAreas : investorAreas;
    const hour = [8, 9, 9, 10, 10, 11, 12, 13, 14, 14, 15, 16, 17, 18, 19, 20][
      (i * 7 + day) % 16
    ];
    // Leave room for the longest resolution before the preview snapshot.
    const startHour = !open && month === 11 && day === 21 ? Math.min(hour, 14) : hour;
    const opened = Date.UTC(2026, month, day, startHour, (i * 37) % 60) - 19800000;
    const late = i % 28 === 0;
    const duration = late ? 320 : 38 + ((i * 43) % 125);
    const urgent = late || i % 11 === 0;
    const ownerPool = [
      "Demo agent",
      "Asha Rao",
      "Kiran Shah",
      "Demo agent",
      "Meera Patel",
      "",
    ];
    tickets.push({
      id: "DEMO-" + String(i + 1).padStart(4, "0"),
      tier,
      originType: "chat",
      topic: areas[Math.floor(i / 5) % areas.length],
      owner: ownerPool[i % ownerPool.length],
      stage: open ? "open" : "closed",
      opened,
      deadline: opened + (urgent ? 4 : 24) * 3600000,
      closedAt: open ? undefined : opened + duration * 60000,
      followUp: open
        ? day < 21 && i % 2 === 0
          ? demoNow - 1800000
          : demoNow + 3600000 + (i % 10) * 600000
        : undefined,
    });
  }
  monthlyClosed.forEach((count, month) => {
    const days =
      month === 11
        ? 21
        : new Date(Date.UTC(2026, month + 1, 0)).getUTCDate() - 1;
    for (let i = 0; i < count; i++)
      add(month, 1 + ((i * 13 + Math.floor(i / days)) % days), false);
  });
  for (let i = 0; i < 142; i++)
    add(
      i < 100 ? (i * 7 + Math.floor(i / 12)) % 12 : 11,
      i < 100 ? 1 + (i % 18) : i < 118 ? 15 + (i % 6) : 21,
      true,
    );
  return tickets;
}
export const demoTickets = buildDemo();

// Deterministic 7-day waiting-chat counts anchored to demoNow for Executive preview cards.
export const demoWaitingTrend: DemoWaitingDay[] = [
  { all: 11, mine: 4, unassigned: 3 },
  { all: 14, mine: 5, unassigned: 4 },
  { all: 9, mine: 3, unassigned: 2 },
  { all: 16, mine: 6, unassigned: 5 },
  { all: 13, mine: 5, unassigned: 3 },
  { all: 10, mine: 4, unassigned: 2 },
  { all: 12, mine: 5, unassigned: 3 },
].map((row, i) => ({
  ...row,
  at: demoNow - (6 - i) * 86400000,
}));
