"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  Mail,
  Send,
  X,
  RotateCcw,
  FileText,
  CheckCircle2,
  Clock,
  Check,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import type { ResolutionType } from "@/lib/ticketsStore";

export type EmailTemplateKey = "request_txn" | "credits_approved_close";

interface EmailTemplateModalProps {
  open: boolean;
  onClose: () => void;
  initialTemplate: EmailTemplateKey;
  ticketId: string;
  recipientEmail: string;
  submitterName: string;
  txnId: string;
  credits: number;
  isFieldOfficer?: boolean;
  linkId?: string;
  resolutionType?: ResolutionType;
  payoutAmount?: string;
  canClose?: boolean;
  onSend: (template: EmailTemplateKey, subject: string, body: string) => void;
}

export function buildTemplateContent(
  template: EmailTemplateKey,
  ticketId: string,
  submitterName: string,
  txnId: string,
  credits: number,
  isFieldOfficer = false,
  linkId = "#PAY-7731",
  resolutionType?: ResolutionType,
  payoutAmount = "₹18,500"
) {
  const effectiveType: ResolutionType =
    resolutionType || (isFieldOfficer ? "field_payment" : "subscription_credit");

  if (effectiveType === "field_payment") {
    if (template === "request_txn") {
      return {
        subject: `[#${ticketId}] Share User Payment Transaction ID for ${linkId}`,
        body: `Hi ${submitterName},\n\nWe received your ticket (#${ticketId}) regarding payment link ${linkId} still showing Pending on your Field Officer dashboard.\n\nPlease share the user's UPI / payment Transaction ID so we can verify the capture and sync the Paid status to your dashboard immediately.\n\nWarm regards,\nGLC Support Team`,
      };
    }
    return {
      subject: `[#${ticketId}] Payment Link ${linkId} Synced to Paid — Ticket Closed`,
      body: `Hi ${submitterName},\n\nWe have verified the user's payment (Transaction ID: ${txnId || "Verified"}) for link ${linkId} and updated your Field Officer dashboard status from Pending to Paid.\n\nPlease refresh your dashboard to view the updated collection. We are marking ticket #${ticketId} as Closed.\n\nWarm regards,\nGLC Support Team`,
    };
  }

  if (effectiveType === "agent_payout") {
    if (template === "request_txn") {
      return {
        subject: `[#${ticketId}] Share Withdrawal Reference / Bank Details for ${payoutAmount}`,
        body: `Hi ${submitterName},\n\nWe are checking your bank payout request (#${ticketId}) for ${payoutAmount} from the Agent App.\n\nPlease reply with your Withdrawal Reference ID and bank account last 4 digits so we can verify the IMPS settlement UTR with our banking partner.\n\nWarm regards,\nGLC Support Team`,
      };
    }
    return {
      subject: `[#${ticketId}] Bank Payout ${payoutAmount} Settled (UTR: ${txnId || "Verified"}) — Closed`,
      body: `Hi ${submitterName},\n\nWe have verified the IMPS settlement UTR (${txnId || "Verified"}) for your ${payoutAmount} withdrawal. The payout has been settled to your registered bank account.\n\nPlease check your bank statement. We are marking ticket #${ticketId} as Closed.\n\nWarm regards,\nGLC Support Team`,
    };
  }

  if (effectiveType === "doc_refund") {
    if (template === "request_txn") {
      return {
        subject: `[#${ticketId}] Share Farmland Document / Unlock Reference`,
        body: `Hi ${submitterName},\n\nWe received your ticket (#${ticketId}) regarding credits deducted when unlocking a farmland document.\n\nPlease reply with the Farmland ID or Transaction Reference so we can restore your ${credits} deducted credits and re-enable PDF access.\n\nWarm regards,\nGLC Support Team`,
      };
    }
    return {
      subject: `[#${ticketId}] +${credits} Credits Refunded & Document Unlocked — Closed`,
      body: `Hi ${submitterName},\n\nWe verified the unlock error (Ref: ${txnId || "Verified"}) and refunded +${credits} credits back to your User App wallet, with farmland document access restored.\n\nYou can now refresh the User App to view the PDF. We are marking ticket #${ticketId} as Closed.\n\nWarm regards,\nGLC Support Team`,
    };
  }

  if (effectiveType === "agent_farmland_credits") {
    if (template === "request_txn") {
      return {
        subject: `[#${ticketId}] Share Approved Farmland Plot IDs`,
        body: `Hi ${submitterName},\n\nThank you for reaching out regarding missing farmland approval credits (#${ticketId}).\n\nPlease share the approved Plot / Submission IDs from your Agent App so we can verify the GLC approval log and credit +${credits} points.\n\nWarm regards,\nGLC Support Team`,
      };
    }
    return {
      subject: `[#${ticketId}] +${credits} Farmland Credits Added — Closed`,
      body: `Hi ${submitterName},\n\nWe verified your GLC farmland approval (${txnId || "Verified"}) and credited +${credits} credits to your Agent App wallet.\n\nPlease refresh your Agent App to view your updated balance. We are marking ticket #${ticketId} as Closed.\n\nWarm regards,\nGLC Support Team`,
    };
  }

  if (template === "request_txn") {
    return {
      subject: `[#${ticketId}] Action Required: Share Your Payment Transaction ID`,
      body: `Hi ${submitterName},\n\nThank you for reaching out to Green Land Capital Support regarding your subscription payment (#${ticketId}).\n\nTo verify your payment and add ${credits} credits to your User App wallet immediately, please reply with your Transaction ID / UTR reference number from your payment receipt.\n\nWarm regards,\nGLC Support Team`,
    };
  }
  return {
    subject: `[#${ticketId}] ${credits} Credits Added — Ticket Resolved & Closed`,
    body: `Hi ${submitterName},\n\nGreat news! We have verified your payment (Transaction ID: ${txnId || "Verified"}) and credited +${credits} credits to your User App wallet.\n\nYou can now refresh the User App and unlock your farmland documents. We are marking ticket #${ticketId} as Closed.\n\nWarm regards,\nGLC Support Team`,
  };
}

export function EmailTemplateModal({
  open,
  onClose,
  initialTemplate,
  ticketId,
  recipientEmail,
  submitterName,
  txnId,
  credits,
  isFieldOfficer = false,
  linkId = "#PAY-7731",
  resolutionType,
  payoutAmount = "₹18,500",
  canClose = true,
  onSend,
}: EmailTemplateModalProps) {
  const effectiveInitialTemplate: EmailTemplateKey =
    !canClose && initialTemplate === "credits_approved_close"
      ? "request_txn"
      : initialTemplate;
  const initialContent = buildTemplateContent(
    effectiveInitialTemplate,
    ticketId,
    submitterName,
    txnId,
    credits,
    isFieldOfficer,
    linkId,
    resolutionType,
    payoutAmount
  );
  const [template, setTemplate] = useState<EmailTemplateKey>(
    effectiveInitialTemplate
  );
  const [subject, setSubject] = useState(initialContent.subject);
  const [body, setBody] = useState(initialContent.body);
  const [sent, setSent] = useState(false);

  const badgeRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sent) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;

    const tl = gsap.timeline();
    if (badgeRef.current) {
      tl.fromTo(
        badgeRef.current,
        { scale: 0.4, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.8)" }
      );
    }
    if (textRef.current) {
      tl.fromTo(
        textRef.current,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, ease: "power2.out" },
        "-=0.2"
      );
    }
    return () => {
      tl.kill();
    };
  }, [sent]);

  const switchTemplate = (next: EmailTemplateKey) => {
    setTemplate(next);
    const content = buildTemplateContent(
      next,
      ticketId,
      submitterName,
      txnId,
      credits,
      isFieldOfficer,
      linkId,
      resolutionType,
      payoutAmount
    );
    setSubject(content.subject);
    setBody(content.body);
  };

  const handleReset = () => {
    const content = buildTemplateContent(
      template,
      ticketId,
      submitterName,
      txnId,
      credits,
      isFieldOfficer,
      linkId
    );
    setSubject(content.subject);
    setBody(content.body);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSend(template, subject, body);
    setSent(true);
  };

  if (sent) {
    const isClose = template === "credits_approved_close";
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="Email Sent Confirmation"
        maxWidthClass="max-w-[480px]"
      >
        <div className="flex flex-col items-center px-8 py-10 text-center">
          <div
            ref={badgeRef}
            className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg ${
              isClose
                ? "bg-[#2F8F5C] shadow-[#2F8F5C]/30"
                : "bg-[#2780C4] shadow-[#2780C4]/30"
            }`}
          >
            <Check className="h-8 w-8" strokeWidth={2.5} />
          </div>

          <div ref={textRef} className="mt-6 space-y-2">
            <h2 className="text-[22px] font-semibold tracking-tight text-[#0F2A3F]">
              {isClose
                ? "Closure Email Sent & Ticket Closed"
                : "Email Sent Successfully"}
            </h2>
            <p className="text-[13px] text-[#5C7488]">
              Delivered to{" "}
              <strong className="font-semibold text-[#0F2A3F]">
                {recipientEmail}
              </strong>
            </p>

            <div className="pt-3">
              <Badge variant={isClose ? "success" : "pending"} dot>
                {isClose
                  ? `#${ticketId} • Status: Closed`
                  : `#${ticketId} • Status: Awaiting TXN ID`}
              </Badge>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-8 h-10 rounded-full bg-[#2780C4] px-8 text-[13px] font-semibold text-white shadow-[0_4px_12px_-2px_rgba(39,128,196,0.35)] transition-colors hover:bg-[#1E6BA8] cursor-pointer"
          >
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Email Templates"
      maxWidthClass="max-w-[880px]"
    >
      <form onSubmit={handleSubmit} className="flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAEEF3] px-7 py-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF3FB] text-[#2780C4]">
              <Mail className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-[18px] font-semibold tracking-tight text-[#0F2A3F]">
                Email Templates
              </h2>
              <p className="text-[12px] text-[#5C7488]">
                Select a template, review details, and customize before sending.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C7488] transition-colors hover:bg-[#F6F9FC] hover:text-[#0F2A3F] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 2-Column Split Body */}
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Column: Template Selector + Context */}
          <aside className="flex flex-col justify-between border-b border-[#EAEEF3] bg-[#F6F9FC]/70 p-6 md:col-span-4 md:border-b-0 md:border-r">
            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A9AAB]">
                Templates
              </p>

              <button
                type="button"
                onClick={() => switchTemplate("request_txn")}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  template === "request_txn"
                    ? "border-[#2780C4] bg-white shadow-[0_4px_12px_rgba(39,128,196,0.08)]"
                    : "border-transparent bg-white/60 hover:bg-white"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    template === "request_txn"
                      ? "bg-[#2780C4] text-white"
                      : "bg-[#EAEEF3] text-[#5C7488]"
                  }`}
                >
                  <FileText className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[#0F2A3F]">
                    Request TXN ID
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5C7488]">
                    Ask user for payment UTR or Transaction ID.
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={!canClose}
                onClick={() => switchTemplate("credits_approved_close")}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                  !canClose
                    ? "cursor-not-allowed border-transparent bg-white/40 opacity-50"
                    : template === "credits_approved_close"
                    ? "cursor-pointer border-[#2780C4] bg-white shadow-[0_4px_12px_rgba(39,128,196,0.08)]"
                    : "cursor-pointer border-transparent bg-white/60 hover:bg-white"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    template === "credits_approved_close"
                      ? "bg-[#2F8F5C] text-white"
                      : "bg-[#EAEEF3] text-[#5C7488]"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[#0F2A3F]">
                    Approved &amp; Close
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5C7488]">
                    {!canClose
                      ? "Complete Step 2 verification first."
                      : resolutionType === "agent_payout"
                      ? "Confirm bank payout settled & close."
                      : resolutionType === "doc_refund"
                      ? "Confirm credits refunded & close."
                      : isFieldOfficer
                      ? "Confirm FO dashboard synced & close."
                      : "Confirm credits added and close ticket."}
                  </p>
                </div>
              </button>
            </div>

            {/* Ticket Variables Card */}
            <div className="mt-6 rounded-2xl border border-[#EAEEF3] bg-white p-4 text-[12px]">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#8A9AAB]">
                Ticket Context
              </p>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[#5C7488]">Ticket</span>
                  <span className="font-mono font-semibold text-[#2780C4]">
                    #{ticketId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5C7488]">
                    {isFieldOfficer ? "Link" : "Credits"}
                  </span>
                  <span className="font-semibold text-[#0F2A3F]">
                    {isFieldOfficer ? linkId : `+${credits} Credits`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5C7488]">TXN ID</span>
                  <span className="font-mono text-[11px] font-medium text-[#0F2A3F]">
                    {txnId || "Pending"}
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: Envelope & Message Editor */}
          <div className="flex flex-col justify-between p-6 md:col-span-8">
            <div className="space-y-4">
              {/* Envelope Metadata */}
              <div className="divide-y divide-[#EAEEF3] rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD]">
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <span className="w-16 shrink-0 text-[12px] font-medium text-[#8A9AAB]">
                    To
                  </span>
                  <Badge variant="info">{recipientEmail}</Badge>
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <span className="w-16 shrink-0 text-[12px] font-medium text-[#8A9AAB]">
                    From
                  </span>
                  <span className="text-[12px] font-medium text-[#5C7488]">
                    GLC Support &lt;support@greenlandcapital.in&gt;
                  </span>
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <label
                    htmlFor="email-subject"
                    className="w-16 shrink-0 text-[12px] font-medium text-[#8A9AAB]"
                  >
                    Subject
                  </label>
                  <input
                    id="email-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                    className="flex-1 bg-transparent text-[13px] font-semibold text-[#0F2A3F] focus:outline-none"
                  />
                </div>
              </div>

              {/* Message Body */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="email-body"
                    className="text-[12px] font-medium text-[#5C7488]"
                  >
                    Message Body
                  </label>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C7488] hover:text-[#2780C4] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset template
                  </button>
                </div>
                <textarea
                  id="email-body"
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-[#EAEEF3] bg-white p-4 text-[13px] leading-relaxed text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none focus:ring-2 focus:ring-[#2780C4]/15"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EAEEF3] bg-[#FCFCFD] px-7 py-4">
          <div className="flex items-center gap-2 text-[12px] text-[#5C7488]">
            <Clock className="h-3.5 w-3.5 text-[#2780C4]" />
            <span>
              {template === "credits_approved_close"
                ? "Updates ticket status to Closed"
                : "Updates ticket status to Awaiting TXN ID"}
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-full border border-[#C3C6D7] bg-white px-5 text-[13px] font-medium text-[#0F2A3F] transition-colors hover:bg-[#F6F9FC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`inline-flex h-10 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white transition-colors cursor-pointer ${
                template === "credits_approved_close"
                  ? "bg-[#2F8F5C] hover:bg-[#25764b] shadow-[0_4px_12px_-2px_rgba(47,143,92,0.35)]"
                  : "bg-[#2780C4] hover:bg-[#1E6BA8] shadow-[0_4px_12px_-2px_rgba(39,128,196,0.35)]"
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {template === "credits_approved_close"
                  ? "Send Email & Close Ticket"
                  : "Send Email"}
              </span>
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
