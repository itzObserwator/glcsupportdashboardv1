"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Paperclip,
  Smile,
  Send,
  ArrowRight,
  ChevronRight,
  MessageSquarePlus,
  Mail,
  MessageSquare,
  FileText,
  ChevronUp,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import {
  EmailTemplateModal,
  buildTemplateContent,
  type EmailTemplateKey,
} from "@/components/tickets/EmailTemplateModal";
import {
  useTickets,
  addTicketMessage,
  requestTxnIdAction,
  approveAndCreditAction,
  verifyAndSyncFieldPaymentAction,
  verifyAgentPayoutAction,
  refundDocCreditsAction,
  closeTicketWithEmailAction,
  reopenTicketAction,
  sendEmailReplyAction,
} from "@/lib/ticketsStore";

function TicketDetailContent() {
  const params = useParams<{ id: string }>();
  const ticketId = params?.id || "TKT-8901";
  const tickets = useTickets();
  const detail = tickets.find((t) => t.id === ticketId) || tickets[0];

  const [draft, setDraft] = useState("");
  const [activeChannel, setActiveChannel] = useState<"chat" | "email">("chat");
  const [emailReplySubject, setEmailReplySubject] = useState("");
  const [emailReplyBody, setEmailReplyBody] = useState("");
  const [inlineTemplateUsed, setInlineTemplateUsed] =
    useState<EmailTemplateKey | null>(null);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [txnInput, setTxnInput] = useState(detail.txnId || "");
  const [creditsInput, setCreditsInput] = useState(
    String(detail.creditsToGrant || 50)
  );
  const [txnError, setTxnError] = useState("");
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailTemplate, setEmailTemplate] =
    useState<EmailTemplateKey>("request_txn");

  const isClosed = detail.stage === "closed";
  const isFieldOfficer = detail.originType === "field";
  const resolutionType =
    detail.resolutionType ||
    (isFieldOfficer ? "field_payment" : "subscription_credit");
  const isAgentPayout = resolutionType === "agent_payout";
  const isDocRefund = resolutionType === "doc_refund";
  const canClose = detail.stage === "credited";
  const emailList = detail.emailThread || [];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isClosed) return;
    addTicketMessage(detail.id, draft.trim());
    setDraft("");
  };

  const handleSendEmailReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailReplyBody.trim() || isClosed) return;
    const defaultSubject =
      emailReplySubject.trim() ||
      (emailList[0]?.subject
        ? emailList[0].subject.startsWith("Re:")
          ? emailList[0].subject
          : `Re: ${emailList[0].subject}`
        : `Re: Ticket #${detail.id} — ${detail.issue}`);
    if (inlineTemplateUsed === "request_txn") {
      requestTxnIdAction(detail.id, defaultSubject, emailReplyBody.trim());
    } else if (inlineTemplateUsed === "credits_approved_close" && canClose) {
      closeTicketWithEmailAction(
        detail.id,
        defaultSubject,
        emailReplyBody.trim()
      );
    } else {
      sendEmailReplyAction(detail.id, defaultSubject, emailReplyBody.trim());
    }
    setEmailReplySubject("");
    setEmailReplyBody("");
    setInlineTemplateUsed(null);
    setTemplateMenuOpen(false);
  };

  const handleSelectInlineTemplate = (tplKey: EmailTemplateKey) => {
    if (tplKey === "credits_approved_close" && !canClose) return;
    const content = buildTemplateContent(
      tplKey,
      detail.id,
      detail.submitter,
      txnInput || detail.txnId,
      Number(creditsInput) || detail.creditsToGrant || 50,
      isFieldOfficer,
      detail.metric1Value,
      resolutionType,
      detail.payoutAmount
    );
    setEmailReplySubject(content.subject);
    setEmailReplyBody(content.body);
    setInlineTemplateUsed(tplKey);
    setTemplateMenuOpen(false);
  };

  const openEmailModal = (tpl: EmailTemplateKey) => {
    setEmailTemplate(tpl);
    setEmailModalOpen(true);
  };

  const handleEmailSend = (
    tpl: EmailTemplateKey,
    subject: string,
    body: string
  ) => {
    if (tpl === "request_txn") {
      requestTxnIdAction(detail.id, subject, body);
    } else {
      closeTicketWithEmailAction(detail.id, subject, body);
    }
  };

  const handleApproveAndCredit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTxn = txnInput.trim();
    if (!cleanedTxn) {
      setTxnError("Enter or paste a Transaction ID first.");
      return;
    }
    setTxnError("");
    if (isFieldOfficer) {
      verifyAndSyncFieldPaymentAction(detail.id, cleanedTxn);
    } else if (isAgentPayout) {
      verifyAgentPayoutAction(detail.id, cleanedTxn);
    } else if (isDocRefund) {
      const amt = Math.max(0, Number(creditsInput) || 0);
      refundDocCreditsAction(detail.id, cleanedTxn, amt);
    } else {
      const amt = Math.max(0, Number(creditsInput) || 0);
      approveAndCreditAction(detail.id, cleanedTxn, amt);
    }
  };

  return (
    <AppShell bgClass="bg-[#F4F5F7]">
      <TopBar
        hideSearch
        leftContent={
          <nav aria-label="Breadcrumb">
            <ol className="inline-flex items-center gap-1.5 text-[14px]">
              <li>
                <Link
                  href="/tickets"
                  className="font-medium text-[#5C7488] transition-colors hover:text-[#2780C4]"
                >
                  Tickets
                </Link>
              </li>
              <li aria-hidden="true" className="text-[#8A9AAB]">
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </li>
              <li aria-current="page" className="font-semibold text-[#0F2A3F]">
                #{detail.id}
              </li>
            </ol>
          </nav>
        }
      />

      <div className="flex w-full flex-col gap-4 p-4 lg:p-5 xl:h-[calc(100vh-72px)] xl:overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col gap-5 xl:flex-row-reverse">
          {/* Center Thread Workspace Outer Card */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] border border-[#EAEEF3] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.03)] xl:h-full">
            {/* Top AppBar */}
            <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#C3C6D7]/60 bg-white px-5 lg:px-6">
              <div className="flex items-center gap-3">
                <h1 className="text-[18px] font-semibold text-[#141B2B]">
                  {detail.submitter}
                </h1>
                <Badge variant={detail.statusVariant}>
                  {detail.status.toUpperCase()}
                </Badge>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="inline-flex items-center rounded-full border border-[#EAEEF3] bg-[#F6F9FC] p-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveChannel("chat")}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors cursor-pointer ${
                      activeChannel === "chat"
                        ? "bg-white text-[#0F2A3F] shadow-sm"
                        : "text-[#5C7488] hover:text-[#0F2A3F]"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>App Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveChannel("email")}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors cursor-pointer ${
                      activeChannel === "email"
                        ? "bg-white text-[#2780C4] shadow-sm"
                        : "text-[#5C7488] hover:text-[#0F2A3F]"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Email ({emailList.length})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openEmailModal(
                      detail.stage === "credited"
                        ? "credits_approved_close"
                        : "request_txn"
                    )
                  }
                  disabled={isClosed}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-[#EAEEF3] bg-[#F6F9FC] px-4 text-[12px] font-semibold text-[#2780C4] transition-colors hover:bg-[#EAF3FB] disabled:opacity-50 cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Email Templates
                </button>
              </div>
            </header>

            {activeChannel === "chat" ? (
              <>
                {/* Conversation Thread Canvas with GLC Logo Pattern */}
                <div className="relative min-h-0 flex-1 bg-[#F4F5F7]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden select-none opacity-[0.045] grayscale"
                  >
                    <div className="grid grid-cols-6 gap-x-10 gap-y-10 p-6 sm:grid-cols-8">
                      {Array.from({ length: 48 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-center ${
                            Math.floor(idx / 8) % 2 === 1 ? "translate-x-5" : ""
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/images/glc-logo.png"
                            alt=""
                            className={`h-8 w-8 object-contain ${
                              idx % 2 === 0 ? "-rotate-12" : "rotate-12"
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="relative z-10 h-full space-y-4 overflow-y-auto p-5 lg:p-6">
              <div className="flex items-center gap-4 py-1">
                <div className="h-px flex-1 bg-[#E5E2DE]" />
                <span className="text-[11px] font-medium text-[#8A9AAB]">
                  {detail.createdAt || "15 Dec 2026"}
                </span>
                <div className="h-px flex-1 bg-[#E5E2DE]" />
              </div>

              <div className="space-y-4">
                {detail.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === "agent" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[520px] whitespace-pre-line rounded-[18px] px-4 py-3 text-[13.5px] leading-relaxed ${
                        msg.sender === "agent"
                          ? "bg-[#2780C4] text-white shadow-[0_2px_10px_rgba(39,128,196,0.22)]"
                          : "border border-[#EAEEF3] bg-white text-[#0F2A3F] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1 px-2 text-[11px] text-[#8A9AAB]">
                      {msg.time} • {msg.author}
                    </span>
                  </div>
                ))}

                {/* Suggested Answers aligned to the support (right) side */}
                {!isClosed && (
                  <div className="flex flex-col items-end pt-2">
                    <span className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#8A9AAB]">
                      <MessageSquarePlus className="h-3.5 w-3.5 text-[#2780C4]" />
                      Suggested Answers
                    </span>
                    <div className="flex w-full max-w-[440px] flex-col items-end gap-2">
                      {detail.suggestedReplies.map((replyText, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setDraft(replyText)}
                          className="group w-full rounded-[16px] border border-[#2780C4]/20 bg-[#EAF3FB] p-3.5 text-left shadow-[0_2px_8px_rgba(39,128,196,0.06)] transition-all duration-150 hover:border-[#2780C4]/50 hover:bg-[#dfeefb] hover:shadow-[0_6px_16px_rgba(39,128,196,0.12)] cursor-pointer"
                        >
                          <p className="text-[12.5px] leading-relaxed text-[#0F2A3F]">
                            {replyText}
                          </p>
                          <div className="mt-2 flex items-center justify-end gap-1 text-[11px] font-semibold text-[#2780C4] opacity-80 transition-opacity group-hover:opacity-100">
                            <span>Use reply</span>
                            <ArrowRight
                              className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                              strokeWidth={2}
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

            {/* Chat Input Footer */}
            {isClosed ? (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#EAEEF3] bg-[#E8F4EC]/50 px-6 py-4 text-[13px] font-semibold text-[#2F8F5C]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    This ticket is closed. Confirmation email has been sent to{" "}
                    {detail.submitter}.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => reopenTicketAction(detail.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#2780C4]/30 bg-white px-3.5 text-[12px] font-semibold text-[#2780C4] transition-colors hover:bg-[#EAF3FB] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reopen Ticket
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSend}
                className="shrink-0 border-t border-[#C3C6D7]/30 bg-white p-4"
              >
                <div className="flex items-center gap-3 rounded-[22px] bg-[#F1F3FF] px-3.5 py-2">
                  <button
                    type="button"
                    className="rounded-full p-2 text-[#5C7488] hover:bg-white/80"
                    aria-label="Attach file"
                  >
                    <Paperclip className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type your response to the user..."
                    className="flex-1 bg-transparent text-[14px] text-[#141B2B] placeholder:text-[#8A9AAB] focus:outline-none"
                  />
                  <button
                    type="button"
                    className="rounded-full p-2 text-[#5C7488] hover:bg-white/80"
                    aria-label="Insert emoji"
                  >
                    <Smile className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#2780C4] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#1E6BA8] cursor-pointer"
                  >
                    <span>Send</span>
                    <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </form>
            )}
              </>
            ) : (
              <>
                {/* Email Conversation Canvas */}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#F4F5F7] p-5 lg:p-6">
                  <div className="flex items-center justify-between rounded-2xl border border-[#EAEEF3] bg-white px-4 py-2.5 text-[12px]">
                    <div className="flex items-center gap-2 text-[#5C7488]">
                      <Mail className="h-3.5 w-3.5 text-[#2780C4]" />
                      <span>
                        Gmail Thread with{" "}
                        <strong className="font-semibold text-[#0F2A3F]">
                          {detail.submitterEmail}
                        </strong>
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#8A9AAB]">
                      {emailList.length}{" "}
                      {emailList.length === 1 ? "email" : "emails"}
                    </span>
                  </div>

                  {emailList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#C3C6D7] bg-white/80 px-6 py-12 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF3FB] text-[#2780C4]">
                        <Mail className="h-5 w-5" />
                      </div>
                      <p className="mt-3 text-[14px] font-semibold text-[#0F2A3F]">
                        No email messages yet
                      </p>
                      <p className="mt-1 max-w-sm text-[12px] text-[#5C7488]">
                        Send an email using a template or compose a direct reply
                        below to start the thread with {detail.submitterEmail}.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {emailList.map((em) => {
                        const isOutbound = em.direction === "outbound";
                        return (
                          <article
                            key={em.id}
                            className={`rounded-[20px] border p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)] ${
                              isOutbound
                                ? "border-[#2780C4]/25 bg-[#F4F9FE]"
                                : "border-[#EAEEF3] bg-white"
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EAEEF3]/80 pb-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-[13px] font-semibold text-[#0F2A3F]">
                                    {em.fromName}
                                  </span>
                                  <span className="text-[11px] text-[#8A9AAB]">
                                    &lt;{em.fromEmail}&gt;
                                  </span>
                                  <Badge
                                    variant={isOutbound ? "info" : "neutral"}
                                  >
                                    {isOutbound ? "Sent" : "Received"}
                                  </Badge>
                                </div>
                                <p className="mt-0.5 text-[11px] text-[#8A9AAB]">
                                  To: {em.toEmail}
                                </p>
                              </div>
                              <span className="text-[11px] font-medium text-[#8A9AAB]">
                                {em.time}
                              </span>
                            </div>
                            <p className="mt-3 text-[13px] font-semibold text-[#0F2A3F]">
                              {em.subject}
                            </p>
                            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[#475569]">
                              {em.body}
                            </p>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Email Reply Composer */}
                {isClosed ? (
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#EAEEF3] bg-[#E8F4EC]/50 px-6 py-4 text-[13px] font-semibold text-[#2F8F5C]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        This ticket is closed. Confirmation email has been sent to{" "}
                        {detail.submitterEmail}.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => reopenTicketAction(detail.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#2780C4]/30 bg-white px-3.5 text-[12px] font-semibold text-[#2780C4] transition-colors hover:bg-[#EAF3FB] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reopen Ticket
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendEmailReply}
                    className="relative shrink-0 border-t border-[#C3C6D7]/30 bg-white p-4"
                  >
                    {/* Inline Template Picker Popover */}
                    {templateMenuOpen && (
                      <div className="absolute bottom-full left-4 z-30 mb-2 w-80 overflow-hidden rounded-2xl border border-[#EAEEF3] bg-white p-1.5 shadow-[0_14px_32px_rgba(15,42,63,0.14)]">
                        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#8A9AAB]">
                          Select Email Template
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectInlineTemplate("request_txn")}
                          className="flex w-full flex-col rounded-xl px-3 py-2 text-left transition-colors hover:bg-[#EAF3FB] cursor-pointer"
                        >
                          <span className="text-[12.5px] font-semibold text-[#0F2A3F]">
                            Request TXN ID
                          </span>
                          <span className="text-[11px] text-[#5C7488]">
                            {isFieldOfficer
                              ? "Ask Field Officer for user's UPI TXN ID"
                              : "Ask user to share payment UTR / TXN ID"}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={!canClose}
                          onClick={() =>
                            handleSelectInlineTemplate("credits_approved_close")
                          }
                          className={`mt-0.5 flex w-full flex-col rounded-xl px-3 py-2 text-left transition-colors ${
                            !canClose
                              ? "cursor-not-allowed opacity-50"
                              : "cursor-pointer hover:bg-[#EAF3FB]"
                          }`}
                        >
                          <span className="text-[12.5px] font-semibold text-[#0F2A3F]">
                            {isAgentPayout
                              ? "Bank Payout Settled & Close"
                              : isDocRefund
                              ? "Credits Refunded & Close"
                              : isFieldOfficer
                              ? "Payment Synced & Close"
                              : "Credits Approved & Close"}
                          </span>
                          <span className="text-[11px] text-[#5C7488]">
                            {!canClose
                              ? "Complete Step 2 verification first"
                              : isAgentPayout
                              ? "Confirm IMPS payout settled & close"
                              : isDocRefund
                              ? "Confirm credits refunded & close"
                              : isFieldOfficer
                              ? "Confirm FO dashboard synced to Paid"
                              : "Confirm credits added & ticket resolved"}
                          </span>
                        </button>
                      </div>
                    )}

                    <div className="flex items-end gap-2.5 rounded-[22px] bg-[#F1F3FF] px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setTemplateMenuOpen((prev) => !prev)}
                        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors cursor-pointer ${
                          templateMenuOpen
                            ? "border-[#2780C4] bg-[#EAF3FB] text-[#2780C4]"
                            : "border-[#EAEEF3] bg-white text-[#0F2A3F] hover:border-[#2780C4]/40 hover:text-[#2780C4]"
                        }`}
                      >
                        <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Templates</span>
                        <ChevronUp
                          className={`h-3 w-3 transition-transform ${
                            templateMenuOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <textarea
                        rows={emailReplyBody.includes("\n") ? 3 : 1}
                        value={emailReplyBody}
                        onChange={(e) => setEmailReplyBody(e.target.value)}
                        placeholder={`Reply by email to ${detail.submitterEmail}...`}
                        className="max-h-28 flex-1 resize-none bg-transparent py-1.5 text-[13.5px] text-[#141B2B] placeholder:text-[#8A9AAB] focus:outline-none"
                      />

                      <button
                        type="submit"
                        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-[#2780C4] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E6BA8] cursor-pointer"
                      >
                        <span>Send Email</span>
                        <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>

          {/* Right Intelligence Drawer (384px on xl) */}
          <aside className="w-full shrink-0 rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] backdrop-blur-xl xl:max-h-full xl:w-[376px] xl:self-start xl:overflow-y-auto xl:p-5">
            <div>
              <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#1C1917]">
                Ticket Resolution &amp; Context
              </h2>
              <p className="text-[12px] text-[#78716C]">
                {isFieldOfficer
                  ? "Verify Payment Link TXN & Sync FO Dashboard"
                  : "Verify Transaction ID & Credit Wallet"}
              </p>
            </div>

            {/* Submitter Context Card */}
            <div className="mt-4 rounded-[24px] border border-[#EAEEF3] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
              <div className="flex items-center gap-3.5">
                <Avatar
                  initials={detail.submitterInitials}
                  size="lg"
                  variant="dark"
                  rounded="square"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[16px] font-semibold text-[#1C1917]">
                    {detail.submitter}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-block rounded-md bg-[#F6F9FC] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C7488]">
                      {detail.submitterId}
                    </span>
                    <Badge variant="info">{detail.roleLabel}</Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveChannel("email")}
                    className="mt-1.5 flex w-full items-center gap-1.5 truncate text-left text-[12px] font-medium text-[#2780C4] hover:underline cursor-pointer"
                    title="View email conversation"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{detail.submitterEmail}</span>
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#EAEEF3] pt-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                    {detail.metric1Label}
                  </p>
                  <p className="mt-1 text-[15px] font-bold text-[#1C1917]">
                    {detail.metric1Value}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                    {isFieldOfficer ? "FO DASHBOARD STATUS" : "CREDIT BALANCE"}
                  </p>
                  <p
                    className={`mt-1 text-[15px] font-bold ${
                      isFieldOfficer
                        ? detail.linkStatus === "Paid / Synced"
                          ? "text-[#2F8F5C]"
                          : "text-[#C99016]"
                        : "text-[#2780C4]"
                    }`}
                  >
                    {isFieldOfficer
                      ? detail.linkStatus || "Pending"
                      : `${detail.creditsBalance} Credits`}
                  </p>
                </div>
              </div>
            </div>

            {/* 3-Step Verification & Email Flow */}
            <form
              onSubmit={handleApproveAndCredit}
              className="mt-4 space-y-3 rounded-[24px] border border-[#EAEEF3] bg-[#FCFCFD] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#0F2A3F]">
                  {isAgentPayout
                    ? "Payout Settlement"
                    : isDocRefund
                    ? "Unlock & Credit Refund"
                    : "Payment Verification"}
                </span>
                {detail.txnId && (
                  <Badge variant="success">{detail.txnId}</Badge>
                )}
              </div>

              <button
                type="button"
                onClick={() => openEmailModal("request_txn")}
                disabled={isClosed}
                className="flex h-10 w-full items-center justify-between rounded-xl border border-[#EAEEF3] bg-white px-3.5 text-[12px] font-semibold text-[#0F2A3F] transition-colors hover:bg-[#EAF3FB] hover:text-[#2780C4] disabled:opacity-50 cursor-pointer"
              >
                <span>
                  {isAgentPayout
                    ? "1. Send “Request Withdrawal Ref” Email"
                    : isDocRefund
                    ? "1. Send “Request Unlock Ref” Email"
                    : "1. Send “Request TXN ID” Email"}
                </span>
                <Mail className="h-3.5 w-3.5 text-[#2780C4]" />
              </button>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="col-span-2">
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                    {isAgentPayout
                      ? "IMPS UTR / Bank Ref"
                      : isDocRefund
                      ? "Unlock Ref / TXN ID"
                      : "Transaction ID / UTR"}
                  </label>
                  <input
                    type="text"
                    value={txnInput}
                    onChange={(e) => {
                      setTxnInput(e.target.value);
                      setTxnError("");
                    }}
                    disabled={isClosed}
                    placeholder={
                      isAgentPayout ? "e.g. UTR-8849201" : "e.g. TXN-98421"
                    }
                    className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-white px-3 font-mono text-[12px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:outline-none disabled:opacity-60"
                  />
                </div>
                {isFieldOfficer || isAgentPayout ? (
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                      Amount
                    </label>
                    <div className="flex h-10 items-center rounded-xl border border-[#EAEEF3] bg-[#F6F9FC] px-3 text-[12px] font-semibold text-[#0F2A3F]">
                      {isAgentPayout
                        ? detail.payoutAmount || "₹18,500"
                        : detail.paymentAmount || "₹12,000"}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                      {isDocRefund ? "Refund" : "Credits"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={creditsInput}
                      onChange={(e) => setCreditsInput(e.target.value)}
                      disabled={isClosed}
                      className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-white px-3 text-[12px] font-semibold text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                )}
              </div>

              {txnError && (
                <p className="text-[11px] font-medium text-[#D14B4B]">
                  {txnError}
                </p>
              )}

              <button
                type="submit"
                disabled={isClosed || detail.stage === "credited"}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#2780C4] text-[12px] font-semibold text-white transition-colors hover:bg-[#1E6BA8] disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {detail.stage === "credited" || isClosed
                    ? isFieldOfficer
                      ? "2. Synced on FO Dashboard ✓"
                      : isAgentPayout
                      ? "2. Bank Payout Settled ✓"
                      : isDocRefund
                      ? "2. Credits Refunded ✓"
                      : "2. Approved & Credited ✓"
                    : isFieldOfficer
                    ? "2. Verify TXN & Sync FO Dashboard"
                    : isAgentPayout
                    ? "2. Verify UTR & Settle Payout"
                    : isDocRefund
                    ? "2. Refund Credits & Unlock"
                    : "2. Approve & Credit Wallet"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openEmailModal("credits_approved_close")}
                disabled={isClosed || !canClose}
                title={
                  !canClose
                    ? "Complete Step 2 verification before closing"
                    : undefined
                }
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#2F8F5C] bg-[#E8F4EC] text-[12px] font-semibold text-[#2F8F5C] transition-colors hover:bg-[#d7eee0] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {isClosed
                    ? "3. Ticket Closed ✓"
                    : "3. Send Closure Email & Close"}
                </span>
              </button>

              {!canClose && !isClosed && (
                <p className="text-center text-[11px] text-[#8A9AAB]">
                  Complete Step 2 verification before closing this ticket.
                </p>
              )}

              {isClosed && (
                <button
                  type="button"
                  onClick={() => reopenTicketAction(detail.id)}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-[#EAEEF3] bg-white text-[12px] font-semibold text-[#2780C4] transition-colors hover:bg-[#EAF3FB] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reopen Ticket</span>
                </button>
              )}
            </form>

            {/* Activity Log */}
            <div className="mt-4 rounded-[24px] border border-[#EAEEF3] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#1C1917]">
                  Activity Log
                </h3>
                <span className="text-[10px] font-medium text-[#8A9AAB]">
                  {detail.activityLog.length} events
                </span>
              </div>
              <ul className="mt-4">
                {detail.activityLog.map((entry, index) => {
                  const isLast = index === detail.activityLog.length - 1;
                  return (
                    <li key={entry.id} className="flex items-stretch gap-3">
                      <div className="flex w-3.5 shrink-0 flex-col items-center">
                        <span
                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                            entry.active
                              ? "border-2 border-[#2780C4] bg-white ring-4 ring-[#EAF3FB]"
                              : "bg-[#CBD5E1]"
                          }`}
                        />
                        {!isLast && (
                          <span className="my-1 w-[1.5px] flex-1 bg-[#E2E8F0]" />
                        )}
                      </div>
                      <div className={isLast ? "pb-0" : "pb-4"}>
                        <p className="text-[13px] font-semibold leading-snug text-[#1C1917]">
                          {entry.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#78716C]">
                          {entry.meta}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      <EmailTemplateModal
        key={`${emailTemplate}-${emailModalOpen}`}
        open={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        initialTemplate={emailTemplate}
        ticketId={detail.id}
        recipientEmail={detail.submitterEmail}
        submitterName={detail.submitter}
        txnId={txnInput || detail.txnId}
        credits={Number(creditsInput) || detail.creditsToGrant || 50}
        isFieldOfficer={isFieldOfficer}
        linkId={detail.metric1Value}
        resolutionType={resolutionType}
        payoutAmount={detail.payoutAmount}
        canClose={canClose}
        onSend={handleEmailSend}
      />
    </AppShell>
  );
}

export default function TicketDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F5F7] text-[13px] font-medium text-[#5C7488]">
          Loading ticket details...
        </div>
      }
    >
      <TicketDetailContent />
    </Suspense>
  );
}
