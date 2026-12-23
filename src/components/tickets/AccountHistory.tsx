"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { History, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { type Account } from "@/lib/accounts";
import { stateOf, ticketStatus, type Chat } from "@/lib/desk";
import { canRestore } from "@/lib/creditRestoration";
import {checkRef,errorMessage} from "@/lib/desk";
import { act, useDesk } from "@/lib/deskClient";
import { topics } from "@/lib/supportTopics";
import { useTickets, type ThreadMsg } from "@/lib/ticketsStore";
import {
  transactionTime, fulfillment,
  useAccountRecords,
  useTransactions,
} from "@/lib/transactionsStore";
import { accountId, opened, stamp, useClock } from "@/lib/workspace";
import { MaintenanceSummary, Payment } from "./AccountContext";
import { RestoreCredits } from "./RestoreCredits";

function Messages({ messages }: { messages: ThreadMsg[] }) {
  return (
    <details>
      <summary className="text-link cursor-pointer">
        Messages ({messages.length})
      </summary>
      {messages.map((m) => (
        <div key={m.id} className="mt-2 rounded-xl bg-white p-3">
          <small>
            {m.author} · {m.at ? stamp(m.at) : m.time}
          </small>
          <p className="whitespace-pre-wrap">{m.text}</p>
          {m.attachment && (
            <div className="mt-1 stack gap-1">
              {m.attachment.url.startsWith("data:image/") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.attachment.url}
                  alt={m.attachment.originalName || m.attachment.name}
                  className="max-h-36 max-w-full rounded-lg border border-[#e6edf4] object-contain"
                />
              )}
              {m.attachment.url.startsWith("data:application/pdf") && (
                <details>
                  <summary className="text-link cursor-pointer">
                    Preview PDF
                  </summary>
                  <iframe
                    src={m.attachment.url}
                    title={m.attachment.originalName || m.attachment.name}
                    className="mt-1 h-64 w-full rounded-lg border border-[#e6edf4] bg-white"
                  />
                </details>
              )}
              <a
                className="text-link"
                download={m.attachment.originalName || m.attachment.name}
                href={m.attachment.url}
              >
                Download · {m.attachment.originalName || m.attachment.name}
              </a>
            </div>
          )}
        </div>
      ))}
    </details>
  );
}

export function AccountHistory({
  account,
  current,caseId,
}: {
  account: Account;
  current?: Chat;caseId?:string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="text-link inline-flex items-center gap-1"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <History size={15} aria-hidden /> View history
      </button>
      {open && (
        <HistoryDialog
          account={account}
          current={current} caseId={caseId}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function HistoryDialog({
  account,
  current,
  caseId,
  close,
}: {
  account: Account;
  current?: Chat;
  caseId?: string;
  close: () => void;
}) {
  const desk = useDesk(),
    now = useClock();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const backUrl = encodeURIComponent(
    pathname + (searchParams.toString() ? "?" + searchParams.toString() : ""),
  );
  const [query,search]=useState(""),[period,periodSet]=useState(""),[from,setFrom]=useState(""),[to,setTo]=useState(""),[message,status]=useState("");
  const match=(...values:unknown[])=>values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const within=(at:number)=>period==="custom"?(!from||at>=Date.parse(from+"T00:00:00+05:30"))&&(!to||at<=Date.parse(to+"T23:59:59+05:30")):!period||at>=now-Number(period)*86400000;
  const chats = desk.chats
    .filter((c) => c.account === account.id)
    .sort(
      (a, b) =>
        (b.messages.at(-1)?.at || b.opened) -
        (a.messages.at(-1)?.at || a.opened),
    );
  const allTickets = useTickets()
    .filter((t) => accountId(t) === account.id)
    .sort((a, b) => (b.updated || opened(b)) - (a.updated || opened(a)));
  const tickets=allTickets.filter(t=>within(t.updated||opened(t))&&match(t.issue,t.id,t.reference,t.status,t.outcome,t.investigation,t.txnId));
  const ledger=useTransactions().filter(t=>t.userId===account.id);
  const transactions=ledger.filter(t=>within(t.restoration?.at||transactionTime(t))&&match(t.txnId,t.utr,t.notes,t.creditsAmount,t.type,t.restoration?.reference,t.restoration?.reason));
  const threads=chats.filter(c=>within(c.messages.at(-1)?.at||c.opened)&&match(c.id,c.reference,topics[c.topic].label,...c.messages.map(m=>m.text)));
  const timeline=[
    ...threads.map(c=>({at:c.opened,title:"Chat · "+topics[c.topic].label,detail:c.messages[0]?.text,href:"/conversations?id="+encodeURIComponent(c.id)})),
    ...tickets.map(t=>({at:t.updated||opened(t),title:t.id+" · "+t.status,detail:t.issue,href:"/tickets/"+encodeURIComponent(t.id)+"?back="+backUrl})),
    ...transactions.map(t=>({at:transactionTime(t),title:t.txnId+" · "+t.amount,detail:t.type+" · "+t.status,href:"/transactions/"+encodeURIComponent(t.txnId)+"?back="+backUrl})),
    ...transactions.flatMap(t=>t.restoration?[{at:t.restoration.at,title:t.txnId+" · Credits restored",detail:t.restoration.reason,href:"/transactions/"+encodeURIComponent(t.txnId)+"?back="+backUrl}]:[])
  ].filter(x=>within(x.at)).sort((a,b)=>b.at-a.at);
  function linkEvidence(reference:string){
    if(!current||current.closed||allTickets.some(t=>t.chatId===current.id)||checkRef(account.id,current.topic,reference,desk.version===-1))return null;
    return <button type="button" className="text-link text-left" disabled={current.reference===reference} onClick={async()=>{
      try{await act("attach",current.id,{reference});status(reference+" linked to the chat.")}catch(e){status(errorMessage(e))}
    }}>{current.reference===reference?"Linked to chat":"Link to current chat"}</button>
  }
  const credits = transactions.filter((t) => t.creditsStatus !== "N/A");
  const accountRecords=useAccountRecords().filter(r=>r.account===account.id);
const records=accountRecords.filter(r=>match(r.title,r.id,...r.details,...(r.refs||[]))).sort((a,b)=>a.topic.localeCompare(b.topic));
  const invoices = accountRecords.filter(r=>r.payment&&transactions.some(t=>t.txnId===r.id));
  const tabs = {
    Chats: threads.length, Timeline:timeline.length,
    Tickets: tickets.length,
    Credits: credits.length,
    Payments: transactions.length,
    Records: records.length,
  };
  const [tab, select] = useState<keyof typeof tabs>(
    current?.topic === "credits" ? "Credits" : "Chats",
  );
  return (
    <Modal
      open
      title="Account history"
      onClose={close}
      maxWidthClass="max-w-[700px]"
    >
      <div className="flex max-h-[90dvh] flex-col max-sm:overflow-y-auto text-sm [overflow-wrap:anywhere]">
        <header className="grid gap-3 border-b border-[#e6edf4] p-5">
          <div className="row between">
            <h2>Account history</h2>
            <button
              className="secondary"
              type="button"
              onClick={close}
              aria-label="Close history"
            >
              <X size={17} />
            </button>
          </div>
          <div>
            <strong>
              {account.name} · {account.role}
            </strong>
            <p>{allTickets.filter(t=>t.stage!=="closed").length} open tickets · {ledger.filter(canRestore).length} eligible grants{chats[0]&&" · Last contact "+stamp(chats[0].messages.at(-1)?.at||chats[0].opened)}</p>
            <p className="muted">
              {account.id} · KYC {account.kyc}
            </p>
          </div>
          <div className="row" role="group" aria-label="History sections">
            {(Object.keys(tabs) as (keyof typeof tabs)[]).map((label) => (
              <button
                type="button"
                key={label}
                className={
                  (tab === label ? "primary" : "secondary") + " btn-compact"
                }
                aria-pressed={tab === label}
                onClick={() => select(label)}
              >
                {label} ({tabs[label]})
              </button>
            ))}
          </div>
        </header>
        <section
          className="stack overflow-y-auto p-5"
          key={tab}
          aria-label={tab}
        >
          <div className="row"><input className="control" aria-label="Search account history" placeholder="Search messages, tickets or references" value={query} onChange={e=>search(e.target.value)}/>
          {tab!=="Records" && <select className="control" aria-label="History period" value={period} onChange={e=>periodSet(e.target.value)}><option value="">All dates</option>{[7,30,90].map(n=><option key={n} value={n}>Last {n} days</option>)}<option value="custom">Custom range</option></select>}
          {period==="custom"&&tab!=="Records"&&<><label>From<input type="date" className="control" max={to} value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" className="control" min={from} value={to} onChange={e=>setTo(e.target.value)}/></label></>}</div>
          {message&&<p role="status">{message}</p>}
          {tab==="Timeline" && timeline.map((x,i)=>(
            <Link href={x.href} className="detail detail-link" key={i}>
              <small>{stamp(x.at)}</small>
              <strong>{x.title} ↗</strong>
              <span>{x.detail}</span>
            </Link>
          ))}
          {desk.error && <p role="alert">{desk.error}</p>}
          <small>
            {desk.version === -1
              ? "Sample history · changes stay in this tab"
              : "Account records and wallet entries use sample data"}
          </small>
          {!tabs[tab] && (
            <p>No {tab.toLowerCase()} match this view.</p>
          )}
          {tab === "Chats" &&
            threads.map((c) => {
              const ticket = tickets.find((t) => t.chatId === c.id);
              return (
                <article className="detail" key={c.id}>
                  <div className="row between">
                    <strong>{topics[c.topic].label}</strong>
                    <span className="tag">{stateOf(c, ticket)}</span>
                  </div>
                  <small>
                    {stamp(c.opened)} · {c.owner || "Unassigned"} ·{" "}
                    {c.id === current?.id ? "Current chat" : c.id}
                  </small>
                  <p>{c.messages[0]?.text}</p>
                  {c.history?.map((h, i) => (
                    <p key={i}>
                      {stamp(h.closed)} · {h.agent} ·{" "}
                      {h.resolution || h.outcome}
                    </p>
                  ))}
                  {c.outcome && <p>{c.outcome}</p>}
                  <Messages messages={c.messages} />
                  {c.id !== current?.id && (
                    <Link
                      className="text-link"
                      href={"/conversations?id=" + encodeURIComponent(c.id)}
                    >
                      Open chat ↗
                    </Link>
                  )}
                </article>
              );
            })}
          {tab === "Tickets" &&
            tickets.map((t) => (
              <article className="detail" key={t.id}>
                <div className="row between">
                  <Link
                    className="text-link"
                    href={"/tickets/" + t.id + "?back=" + backUrl}
                  >
                    {t.id} ↗
                  </Link>
                  <span className="tag">
                    {ticketStatus(
                      t,
                      chats.find((c) => c.id === t.chatId),
                    )}
                  </span>
                </div>
                <strong>{t.issue}</strong>
                <small>
                  {t.opened ? stamp(t.opened) : t.createdAt} ·{" "}
                  {t.owner || "Unassigned"}
                </small>
                {t.reference && <p>Reference · {t.reference}</p>}
                {t.investigation && <p>{t.investigation}</p>}
                {t.outcome && <p>{t.outcome}</p>}
                {t.messages.length > 0 && <Messages messages={t.messages} />}
              </article>
            ))}
          {tab === "Credits" && (
            <>
              <small className="text-[#5c7488]">
                Live wallet balance is not integrated — showing sample credit
                events only.
              </small>
              {credits.map((t) => (
                <article key={t.txnId} className="detail">
                  <div className="row between">
                    <strong>
                      {t.creditsAmount} credits · {t.type}
                    </strong>
                    <span className="tag">{fulfillment(t, now)}</span>
                  </div>
                  <small>
                    {t.timestamp} · Payment {t.status.toLowerCase()}
                  </small>
                  <Link
                    className="text-link"
                    href={"/transactions/" + t.txnId + "?back=" + backUrl}
                  >
                    {t.txnId} ↗
                  </Link>
                  <p>{t.notes}</p>
                  {linkEvidence(t.txnId)}
                  <RestoreCredits t={t} compact caseId={caseId || current?.id} />
                </article>
              ))}
            </>
          )}
          {tab === "Payments" && (
            <>
              {invoices.map((r) => (
                <MaintenanceSummary key={r.id} record={r} />
              ))}
              {transactions.filter(t=>t.type!=="Maintenance payment").map((t) => (
                <div key={t.txnId}><Payment t={t}/>{linkEvidence(t.txnId)}</div>
              ))}
            </>
          )}
          {tab === "Records" &&
            Array.from(new Set(records.map((r) => r.topic))).map((topic) => (
              <details key={topic} open className="detail">
                <summary className="cursor-pointer font-semibold">
                  {topics[topic].label} (
                  {records.filter((r) => r.topic === topic).length})
                </summary>
                <div className="stack mt-2 gap-2">
                  {records
                    .filter((r) => r.topic === topic)
                    .map((r) => (
                      <article
                        className="rounded-xl bg-white p-3 stack gap-1"
                        key={r.id}
                      >
                        <small>{r.id}</small>
                        <strong>{r.title}</strong>
                        {linkEvidence(r.id)}
                        {r.details.map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                        {r.refs?.map((ref) => (
                          <small key={ref}>{ref}</small>
                        ))}
                      </article>
                    ))}
                </div>
              </details>
            ))}
        </section>
      </div>
    </Modal>
  );
}
