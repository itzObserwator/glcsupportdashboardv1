const day = 86_400_000;
const ist = 330 * 60_000;
export const localDate = (at: number) => new Date(at + ist);
const dateKey = (at: number) => localDate(at).toISOString().slice(0, 10);
const monthName = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  timeZone: "Asia/Kolkata",
});
const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kolkata",
});
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

export const periods = [
  "Today",
  "Yesterday",
  "Last 7 days",
  "Last 30 days",
  "Last 90 days",
  "This month",
  "Last month",
  "Year to date",
  "Custom range",
] as const;
export type Period = (typeof periods)[number];
export type Dates = { from: string; to: string };

export function chartRange(now: number, period: Period, custom?: Dates) {
  const today = Math.floor((now + ist) / day) * day - ist;
  const date = localDate(today);
  const month = (offset: number) =>
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1) - ist;
  let start = today;
  let end = today;
  switch (period) {
    case "Yesterday":
      start = end = today - day;
      break;
    case "Last 7 days":
      start -= 6 * day;
      break;
    case "Last 30 days":
      start -= 29 * day;
      break;
    case "Last 90 days":
      start -= 89 * day;
      break;
    case "This month":
      start = month(0);
      break;
    case "Last month":
      start = month(-1);
      end = month(0) - day;
      break;
    case "Year to date":
      start = Date.UTC(date.getUTCFullYear(), 0, 1) - ist;
      break;
    case "Custom range":
      if (custom) {
        start = Date.parse(custom.from) - ist;
        end = Date.parse(custom.to) - ist;
      }
  }
  // Input dates are inclusive. Internally each interval ends at the next midnight.
  const until = end + day;
  const days = (until - start) / day;
  const step = days === 1 ? day / 8 : Math.ceil(days / 10) * day;
  const monthly = period === "Year to date" && date.getUTCMonth() > 0;
  const bins = Array.from(
    {
      length: monthly
        ? date.getUTCMonth() + 1
        : Math.ceil((until - start) / step),
    },
    (_, i) => {
      if (monthly) {
        const first = month(i - date.getUTCMonth());
        return {
          label: monthName.format(first),
          title:
            shortDate.format(first) +
            " – " +
            fullDate.format(
              Math.min(end, month(i + 1 - date.getUTCMonth()) - day),
            ),
        };
      }
      const at = start + i * step;
      const last = Math.min(until, at + step) - 1;
      if (days === 1) {
        const label = String(i * 3).padStart(2, "0") + ":00";
        return {
          label,
          title: label + " – " + String(i * 3 + 2).padStart(2, "0") + ":59 IST",
        };
      }
      const label = shortDate.format(at);
      return {
        label,
        title:
          dateKey(at) === dateKey(last)
            ? fullDate.format(at)
            : label + " – " + fullDate.format(last),
      };
    },
  );
  return {
    start,
    until,
    bins,
    indexOf: (at: number) =>
      monthly ? localDate(at).getUTCMonth() : Math.floor((at - start) / step),
    today: dateKey(today),
    dates: { from: dateKey(start), to: dateKey(end) },
    label:
      days === 1
        ? fullDate.format(start)
        : shortDate.format(start) +
          (localDate(start).getUTCFullYear() !== localDate(end).getUTCFullYear()
            ? " " + localDate(start).getUTCFullYear()
            : "") +
          " – " +
          fullDate.format(end),
    grouping: monthly
      ? "Monthly"
      : days === 1
        ? "3-hour intervals"
        : step === day
          ? "Daily"
          : step / day + "-day intervals",
  };
}
