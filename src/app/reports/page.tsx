"use client";
import { useSearchParams } from "next/navigation";
import { closureEvents, due, opened } from "@/lib/workspace";
import { useState } from "react";
import Link from "next/link";
import { TopBar } from "@/components/layout/TopBar";
import { AppShell } from "@/components/layout/AppShell";
import { useDesk } from "@/lib/deskClient";
import { teams } from "@/lib/desk";
import { useTickets } from "@/lib/ticketsStore";
import { useClock, useRecord, stamp, download } from "@/lib/workspace";
import { topics, topicKeys } from "@/lib/supportTopics";
import { ChatMetrics } from "@/components/tickets/ChatMetrics";
import { report, type Job } from "@/lib/reports";
export default function Reports() {
  const desk = useDesk(),
    scope = desk.agent || "preview";
  const all = useTickets(),
    clock = useClock(),
    now = Math.max(clock, ...all.map((t) => t.updated || t.opened || 0));
  const params=useSearchParams(), events=params.get("events");
  const [section,showSection]=useState(params.get("section")==="team"?"Team":"Tickets");
  const today=new Date(now+19800000).toISOString().slice(0,10);
  const [startDate,changeStart]=useState(""),[endDate,changeEnd]=useState("");
  const [days, set] = useState("7"),
    [area, filter] = useState(""),
    [owner, select] = useState(params.get("owner")||""),
    [group, groupBy] = useState("Support area"),
    [origin, channel] = useState("");
  const history = events
    ? all.filter(t=>!owner||t.owner===owner)
        .flatMap((t) =>
          closureEvents({ ...t, opened: opened(t), deadline: due(t) }),
        )
        .filter((e) => events === "sla" || !e.rejected)
        .sort((a, b) => b.at - a.at)
    : [];
  const [jobs, store] = useRecord<Job[]>("exports:" + scope, []);
  const [error, fail] = useState("");
  const custom=days==="Custom";
  const start=custom?Date.parse((startDate||today)+"T00:00:00+05:30"):Math.floor((now+19800000)/86400000)*86400000-19800000-(Number(days)-1)*86400000;
  const end=custom?Math.min(now,Date.parse((endDate||today)+"T23:59:59+05:30")):now;
  const options = {
    days,
    group,
    owner,
    origin,
    area,
    start,
    end: custom ? end : undefined,
  };
  const { from, list, metrics, groups, cycles } = report(all, now, options);
  function generate(created: number) {
    const { job } = report(all, now, options);
    fail(
      store([{ ...job, created, run: "Manual-" + created }, ...jobs])
        ? ""
        : "Could not save. Delete an old export and retry.",
    );
  }
  if (process.env.NEXT_PUBLIC_GLC_ADMIN !== "1") {
    return (
      <AppShell>
        <TopBar title="Reports" />
        <div className="workspace">
          <section className="panel stack">
            <h2>Reports are available in Support Admin</h2>
            <p className="muted">
              Open the Support Admin dashboard to view team performance and
              reporting.
            </p>
            <Link href="/" className="secondary self-start">
              ← Back to Dashboard
            </Link>
          </section>
        </div>
      </AppShell>
    );
  }
  return (
    <AppShell>
      <TopBar title="Reports" />
      <div className="workspace">
        {events && (
          <section className="panel stack">
            <Link href="/" className="text-link">
              ← Dashboard
            </Link>
            <h2>
              {events === "sla"
                ? "SLA · all closures"
                : "Successful resolutions"}{" "}
              · All time ({history.length})
            </h2>
            <p>
              {events === "sla"
                ? history.filter((e) => e.onTime).length +
                  " on time · includes rejected claims"
                : "Duration starts when the ticket opens or reopens."}
            </p>
            <div className="stack max-h-96 overflow-auto">
              {history.map((e) => (
                <Link
                  key={e.id + e.at}
                  href={"/tickets/" + e.id}
                  className="detail"
                >
                  {e.id} · {stamp(e.at)} ·{" "}
                  {e.rejected ? "Rejected" : "Resolved"} · {e.hours.toFixed(2)}{" "}
                  h · {e.onTime ? "On time" : "Late"}
                </Link>
              ))}
            </div>
            <Link href="/reports" className="text-link">
              View filtered reports →
            </Link>
          </section>
        )}
        <section className="panel stack">
          <div className="row between">
            <h2>Support performance</h2>
            <Link
              className="text-link"
              href={
                "/tickets?" +
                new URLSearchParams({
                  area,
                  origin,
                  owner,
                  from: String(from),
                  to: String(end),
                  view: "All",
                })
              }
            >
              Open matching tickets ({list.length}) →
            </Link>
          </div>
          <div className="row report-filters">
            <select
              aria-label="Report date range"
              className="control"
              value={days}
              onChange={(e) => set(e.target.value)}
            >
              <option value="Custom">Custom range</option>
              {[7, 30, 90, 365].map((n) => (
                <option key={n} value={n}>
                  Last {n} days
                </option>
              ))}
            </select>
            {custom&&<><label>From · IST<input className="control" type="date" max={endDate||today} value={startDate||today} onChange={e=>changeStart(e.target.value)}/></label>
            <label>To · IST<input className="control" type="date" min={startDate} max={today} value={endDate||today} onChange={e=>changeEnd(e.target.value)}/></label>{start>end&&<span role="alert">Choose a valid date range.</span>}</>}
            <select
              className="control"
              aria-label="Support area"
              value={area}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All areas</option>
              {topicKeys.map((k) => (
                <option key={k} value={k}>
                  {topics[k].label}
                </option>
              ))}
            </select>
            <select
              className="control"
              aria-label="Owner"
              value={owner}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">All current owners</option>
              {Array.from(
                new Set(
                  [...desk.agents, ...teams, ...all.map((t) => t.owner || "Unassigned"), ...desk.chats.map((t) => t.owner || "Unassigned")]
                    .filter(Boolean)
                    .concat(owner ? [owner] : []),
                ),
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              className="control"
              aria-label="Origin"
              value={origin}
              onChange={(e) => channel(e.target.value)}
            >
              <option value="">All channels</option>
              {Array.from(new Set(all.map((t) => t.origin))).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div className="row">{["Tickets","Conversations","Team"].map(x=><button className={section===x?"primary":"secondary"} key={x} aria-pressed={section===x} onClick={()=>showSection(x)}>{x}</button>)}</div>
          <small>Reporting period · {stamp(start)} – {stamp(end)} · IST</small>
          {section==="Tickets"&&<>
          <small>
            {scope === "preview" ? "Local samples" : "Shared tickets only"} ·
            Tickets opened from {stamp(from)} to {stamp(end)} · resolution time
            averages successful closure cycles from creation or reopening.
            Status counts use the current ticket state.
          </small>
          <div className="cards">
            {metrics.map(([label, value]) => (
              <div className="detail" key={label}>
                {label}
                <strong className="text-2xl">{value}</strong>
                {label === "Average resolution" && (
                  <small>
                    {cycles} successful cycles from opening or reopening ·
                    excludes rejected and open cycles
                  </small>
                )}
              </div>
            ))}
          </div>
          <div className="row between">
            <h2>Breakdown</h2>
            <select
              className="control max-w-xs"
              aria-label="Group by"
              value={group}
              onChange={(e) => groupBy(e.target.value)}
            >
              <option>Support area</option>
              <option>Owner</option>
              <option>Origin</option>
            </select>
          </div>
          {groups.map(([label, total, done, risk]) => {
            const pct = list.length ? Math.round((total / list.length) * 100) : 0;
            return (
              <div key={label}>
                <div className="row between">
                  <strong>{label}</strong>
                  <small>
                    {total} created ({pct}%) · {done} closed · {risk} overdue / due soon (1h)
                  </small>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#2780C4]"
                    style={{ width: pct + "%" }}
                  />
                </div>
              </div>
            );
          })}
          {!list.length && (
            <p className="detail text-[#5c7488]">
              No tickets match this period and filters.
            </p>
          )}
          <button
            className="primary self-start"
            disabled={!list.length||start>end} onClick={() => generate(Date.now())}
          >
            {error ? "Retry export" : "Generate CSV report"}
          </button>
          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42318]">
              {error}
            </p>
          )}
        </>}
        </section>
        {section!=="Tickets"&&<ChatMetrics options={options} team={section==="Team"}/>}
        <section className="panel stack">
          <h2>Saved exports</h2>
          {!jobs.length && (
            <p className="detail text-[#5c7488]">No local reports yet.</p>
          )}
          {jobs.map((j) => (
            <div className="row between" key={j.created}>
              <div>
                <strong>{j.name}</strong>
                <small className="block">
                  {j.run} · {stamp(j.created)} · {j.rows} tickets · Ready
                </small>
              </div>
              <div className="row">
                <button
                  className="secondary"
                  onClick={() => download("GLC-" + j.created, j.data)}
                >
                  Download CSV
                </button>
                <button
                  className="text-link"
                  onClick={() => store(jobs.filter((x) => x !== j))}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </AppShell>
  );
}
