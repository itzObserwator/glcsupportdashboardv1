"use client";

export function MiniDonutGauge({
  value,
  total,
  caption,
  detail,
  tone = "blue",
}: {
  value: number;
  total: number;
  caption: string;
  detail: string;
  tone?: "blue" | "amber" | "urgent" | "green";
}) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  const r = 20;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  const colorMap = {
    blue: { stroke: "#2780c4", track: "#eaf3fb" },
    amber: { stroke: "#c99016", track: "#fbf3dc" },
    urgent: { stroke: "#d14b4b", track: "#fceded" },
    green: { stroke: "#2f8f5c", track: "#e8f4ec" },
  };
  const colors = colorMap[tone];

  return (
    <span
      className="kpi-visual kpi-donut-row"
      role="img"
      aria-label={`${pct}% (${value} of ${total}) ${caption}`}
    >
      <svg className="kpi-donut-svg" viewBox="0 0 52 52" aria-hidden="true">
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={colors.track}
          strokeWidth="6"
        />
        <circle
          data-mini-ring=""
          data-ring-circ={c.toFixed(2)}
          data-ring-offset={offset.toFixed(2)}
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={colors.stroke}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 26 26)"
        />
        <text
          x="26"
          y="26"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#0f2a3f"
          fontSize="11"
          fontWeight="600"
        >
          {pct}%
        </text>
      </svg>
      <span className="kpi-donut-meta">
        <span className="kpi-donut-title">{caption}</span>
        <span className="kpi-donut-sub">{detail}</span>
      </span>
    </span>
  );
}

const SEG_COLORS = [
  "#2780c4",
  "#5aa0d6",
  "#1a5d93",
  "#8fc0e6",
  "#2f8f5c",
  "#c99016",
  "#b8d6ed",
];

export function MiniSegmentedBar({
  items,
  total,
}: {
  items: { label: string; value: number }[];
  total: number;
}) {
  const nonZero = items
    .map((item, i) => ({ ...item, color: SEG_COLORS[i % SEG_COLORS.length] }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
  const sum = nonZero.reduce((n, x) => n + x.value, 0);
  const denom = Math.max(1, sum);

  return (
    <span className="kpi-visual kpi-segmented">
      <span
        className="kpi-seg-track"
        role="img"
        aria-label={
          nonZero.length
            ? nonZero.map((x) => `${x.label}: ${x.value}`).join(", ")
            : "No cases"
        }
      >
        {nonZero.length > 0 ? (
          nonZero.map((seg) => (
            <span
              key={seg.label}
              data-mini-bar-x=""
              title={`${seg.label} · ${seg.value}`}
              style={{
                width: `${(seg.value / denom) * 100}%`,
                background: seg.color,
              }}
            />
          ))
        ) : (
          <span className="kpi-seg-empty" />
        )}
      </span>
      <span className="kpi-seg-legend">
        {nonZero.length > 0 ? (
          nonZero.slice(0, 2).map((seg) => (
            <span key={seg.label} className="kpi-seg-chip">
              <i style={{ background: seg.color }} />
              {seg.label} · {seg.value}
            </span>
          ))
        ) : (
          <span className="kpi-seg-chip">
            {total > 0 ? "0 waiting of " + total + " open" : "All caught up"}
          </span>
        )}
      </span>
    </span>
  );
}

export function MiniLinearBars({
  items,
  total,
  tone = "urgent",
}: {
  items: { label: string; value: number }[];
  total: number;
  tone?: "urgent" | "blue";
}) {
  const ranked = items
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  const max = Math.max(1, ...ranked.map((x) => x.value));
  const fill = tone === "urgent" ? "#d14b4b" : "#2780c4";
  const track = tone === "urgent" ? "#fceded" : "#eaf3fb";

  return (
    <span
      className="kpi-visual kpi-linear-list"
      role="img"
      aria-label={
        ranked.length
          ? ranked.map((x) => `${x.label}: ${x.value}`).join(", ")
          : "No items"
      }
    >
      {ranked.length > 0 ? (
        ranked.map((item) => (
          <span key={item.label} className="kpi-linear-row">
            <span className="kpi-linear-label">{item.label}</span>
            <span className="kpi-linear-track" style={{ background: track }}>
              <i
                data-mini-bar-x=""
                style={{
                  width: `${(item.value / max) * 100}%`,
                  background: fill,
                }}
              />
            </span>
            <span className="kpi-linear-val">{item.value}</span>
          </span>
        ))
      ) : (
        <span className="kpi-linear-empty">
          <span className="kpi-linear-track" style={{ background: "#e8f4ec" }}>
            <i style={{ width: "100%", background: "#2f8f5c", opacity: 0.45 }} />
          </span>
          <span className="kpi-linear-empty-text">
            {total > 0 ? "All within SLA" : "No overdue tickets"}
          </span>
        </span>
      )}
    </span>
  );
}
