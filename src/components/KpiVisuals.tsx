import { topics, type Topic } from "@/lib/supportTopics";

type Area = { topic: Topic; value: number };
type Slice = { label: string; value: number };

const shortNames: Record<Topic, string> = {
  general: "Gen",
  field: "Field",
  credits: "Cred",
  maintenance: "Maint",
  land: "Land",
  subscription: "Subs",
  certified: "Cert",
};
const blues = ["#277fc4", "#92bfe0"];

function rankedAreas(areas: Area[]) {
  const sorted = areas
    .filter((a) => a.value > 0)
    .sort((a, b) => b.value - a.value)
    .map(({ topic, value }) => ({ label: topics[topic].label, value }));
  if (sorted.length <= 4) return sorted;
  return [
    ...sorted.slice(0, 3),
    {
      label: "Other areas",
      value: sorted.slice(3).reduce((sum, a) => sum + a.value, 0),
    },
  ];
}

export function CaseColumns({ areas }: { areas: Area[] }) {
  const max = Math.max(1, ...areas.map((a) => a.value));
  return (
    <span
      className="case-plot case-columns"
      role="img"
      aria-label={areas
        .map(({ topic, value }) => `${topics[topic].label}: ${value}`)
        .join(", ")}
    >
      {areas.map(({ topic, value }) => (
        <span className="lead-bin" key={topic}>
          <span
            className="case-column"
            style={{ height: (value / max) * 100 + "%" }}
          >
            <b>{value}</b>
            {value > 0 && <i />}
          </span>
          <span className="case-abbr">{shortNames[topic]}</span>
          <span className="case-tip">
            {topics[topic].label} · {value}
          </span>
        </span>
      ))}
    </span>
  );
}

export function AssignmentDonut({
  unassigned,
  total,
}: {
  unassigned: number;
  total: number;
}) {
  if (!total) return <span className="case-plot">No open cases</span>;
  const slices: Slice[] = [
    { label: "Unassigned", value: unassigned },
    { label: "Assigned", value: total - unassigned },
  ];
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.round((slices[0].value * 100) / total);
  return (
    <span className="case-plot case-round">
      <svg viewBox="0 0 108 108" aria-hidden="true">
        {slices.map(({ label, value }, i) => {
          if (!value) return null;
          const prior = slices.slice(0, i).reduce((n, s) => n + s.value, 0);
          const arc = (circumference * value) / total;
          const gap = value === total ? 0 : Math.min(1.8, arc * 0.08);
          return (
            <circle
              key={label}
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              transform="rotate(-90 54 54)"
              stroke={blues[i]}
              strokeWidth="21"
              strokeDasharray={`${arc - gap} ${circumference - arc + gap}`}
              strokeDashoffset={(-prior * circumference) / total - gap / 2}
            >
              <title>
                {label} · {value} of {total}
              </title>
            </circle>
          );
        })}

        <circle
          cx="54"
          cy="54"
          r="26"
          fill="none"
          stroke="#abc4d7"
          strokeDasharray="1 3"
        />
        <text
          x="54"
          y="54"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#112e43"
          fontSize="14"
          fontWeight="600"
        >
          {pct}%
        </text>
      </svg>
      <span className="case-key">
        {slices.map(({ label, value }, i) => (
          <span
            key={label}
            className="case-key-row"
            title={label + " · " + value + " of " + total}
          >
            <i style={{ background: blues[i] }} />
            <span>{label}</span>
            <b>{value}</b>
          </span>
        ))}
      </span>
    </span>
  );
}

export function ReplyBars({ areas }: { areas: Area[] }) {
  const peak = areas.reduce((best, area) =>
    area.value > best.value ? area : best,
  );
  const tied=areas.filter(a=>a.value===peak.value).length;
  const active = areas.filter((area) => area.value > 0).length;
  return (
    <>
      <span className="reply-bars">
        {areas.map((area) => (
          <span
            key={area.topic}
            className="lead-bin"
            aria-label={topics[area.topic].label + " · " + area.value}
            role="img"
          >
            <i
              className={peak.value && area.value===peak.value ? "reply-peak" : undefined}
              style={{
                height: peak.value ? 3 + (42 * area.value) / peak.value : 3,
              }}
            />
            <span className="case-abbr">{shortNames[area.topic]}</span>
            <span className="case-tip">
              {topics[area.topic].label} · {area.value}
            </span>
          </span>
        ))}
      </span>
      <span className="kpi-caption">
        <span>
          {peak.value
            ? tied>1 ? tied+" tied at "+peak.value : `Peak · ${topics[peak.topic].label} (${peak.value})`
            : "No replies pending"}
        </span>
        <span>
          {active} of {areas.length} areas
        </span>
      </span>
    </>
  );
}

export function OverdueBars({ areas }: { areas: Area[] }) {
  const rows = rankedAreas(areas);
  const max = Math.max(1, ...rows.map((a) => a.value));
  return (
    <span className="case-plot case-bars">
      {rows.length === 0
        ? "No overdue tickets"
        : rows.map(({ label, value }) => (
            <span
              key={label}
              className="case-bar"
              title={label + " · " + value}
            >
              <span>{label}</span>
              <span className="case-track">
                <i
                  data-mini-bar-x=""
                  style={{ width: (100 * value) / max + "%" }}
                />
              </span>
              <b>{value}</b>
            </span>
          ))}
    </span>
  );
}
