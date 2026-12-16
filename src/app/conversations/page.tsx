"use client";

import React, { useState } from "react";
import {
  Phone,
  MoreVertical,
  Paperclip,
  Smile,
  Send,
  AlertTriangle,
  Clock,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopBar } from "@/components/layout/TopBar";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { CreateManualTicketModal } from "@/components/tickets/CreateManualTicketModal";

interface QueueChat {
  id: string;
  name: string;
  fullName: string;
  initials: string;
  preview: string;
  time: string;
  waiting?: boolean;
  tier: string;
  joined: string;
  kyc: string;
  escrow: string;
  subjectCode: string;
  subjectMeta: string;
  blocker: string;
}

const QUEUE_CHATS: QueueChat[] = [
  {
    id: "arjun",
    name: "Arjun V.",
    fullName: "Arjun Viswanathan",
    initials: "AV",
    preview: "Reviewing the Q3 yield d...",
    time: "2m ago",
    tier: "Tier 1 User",
    joined: "Joined 2021",
    kyc: "VERIFIED",
    escrow: "₹0.00",
    subjectCode: "GLC-SOS-12",
    subjectMeta: "Medchal Zone • 2 Acres",
    blocker: "Pending Initial Fee Collection",
  },
  {
    id: "samantha",
    name: "Samantha L.",
    fullName: "Samantha Luthra",
    initials: "SL",
    preview: "Need assistance with tax...",
    time: "Waiting",
    waiting: true,
    tier: "Platinum Fractional",
    joined: "Joined 2022",
    kyc: "VERIFIED",
    escrow: "₹12.5 L",
    subjectCode: "GLC-SOS-19",
    subjectMeta: "Vikarabad • 4 Acres",
    blocker: "TDS Certificate Requested",
  },
  {
    id: "david",
    name: "David W.",
    fullName: "David Wilson",
    initials: "DW",
    preview: "Thanks for the update.",
    time: "1h ago",
    tier: "Silver Tier",
    joined: "Joined 2024",
    kyc: "VERIFIED",
    escrow: "₹5.0 L",
    subjectCode: "GLC-SOS-07",
    subjectMeta: "Shadnagar • 1.5 Acres",
    blocker: "No Active Blockers",
  },
];

interface ChatMsg {
  id: string;
  sender: "agent" | "user";
  author: string;
  time: string;
  text: string;
}

const INITIAL_THREAD: ChatMsg[] = [
  {
    id: "c1",
    sender: "agent",
    author: "You",
    time: "10:43 AM",
    text: "Hello Arjun, I noticed you were looking at the Q3 yield documents for the Central Valley plot. How can I assist you today?",
  },
  {
    id: "c2",
    sender: "user",
    author: "Arjun",
    time: "10:45 AM",
    text: "Hi. Yes, I'm reviewing the water rights section. The projected allocation seems lower than what we discussed last quarter. Is there a drought contingency plan documented here?",
  },
  {
    id: "c3",
    sender: "agent",
    author: "You",
    time: "10:48 AM",
    text: "Excellent question. The baseline allocation has been adjusted per the new state regulations, but we do have a robust contingency plan. I'm pulling up the specific addendum for you now.",
  },
];

export default function ConversationsPage() {
  const [selectedId, setSelectedId] = useState("arjun");
  const [messages, setMessages] = useState<ChatMsg[]>(INITIAL_THREAD);
  const [reply, setReply] = useState("");
  const [resolved, setResolved] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const activeChat =
    QUEUE_CHATS.find((c) => c.id === selectedId) || QUEUE_CHATS[0];

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        sender: "agent",
        author: "You",
        time: "Just now",
        text: reply.trim(),
      },
    ]);
    setReply("");
  };

  return (
    <AppShell bgClass="bg-[#F3F4F6]">
      <TopBar
        title="Conversations"
        actions={
          <div className="hidden items-center gap-4 text-[12px] text-[#58624B] xl:flex">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#EAEEF3] bg-[#F6F9FC] px-3.5 py-1.5 font-medium text-[#2D3622]">
              <span className="h-2 w-2 rounded-full bg-[#2780C4]" />
              Available for Live Routing
            </span>
            <span>
              Queue: <strong className="text-[#1F2937]">8 Waiting</strong>
            </span>
            <span>
              Avg TAT: <strong className="text-[#1F2937]">1m 45s</strong>
            </span>
          </div>
        }
      />
      <div className="flex w-full flex-col gap-6 p-6 lg:p-8">

        {/* 3-Pane Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Pane 1: Active Queue */}
          <aside className="flex flex-col rounded-[32px] border border-white bg-white/80 p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] backdrop-blur-xl lg:col-span-4 xl:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#1F2937]">
                Active Queue
              </h2>
            </div>

            <div className="mt-5 space-y-2.5">
              {QUEUE_CHATS.map((chat) => {
                const active = chat.id === selectedId;
                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(chat.id);
                      setResolved(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[#EAF3FB] ring-1 ring-[#2780C4]/25"
                        : "hover:bg-white"
                    }`}
                  >
                    <Avatar
                      initials={chat.initials}
                      size="md"
                      variant={active ? "blue" : "slate"}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold text-[#1F2937]">
                          {chat.name}
                        </span>
                        <span
                          className={`shrink-0 text-[11px] font-medium ${
                            chat.waiting
                              ? "text-[#D14B4B]"
                              : active
                              ? "text-[#2780C4]"
                              : "text-[#64748B]"
                          }`}
                        >
                          {chat.waiting ? "• Waiting" : chat.time}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[12px] text-[#64748B]">
                        {chat.preview}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Pane 2: Center Chat Workspace */}
          <section className="flex min-h-[640px] flex-col overflow-hidden rounded-[32px] border border-[#E5E2DE] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.03)] lg:col-span-8 xl:col-span-6">
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-[#E5E2DE] px-6 py-5">
              <div className="flex items-center gap-3">
                <Avatar initials={activeChat.initials} size="lg" variant="blue" />
                <div>
                  <h2 className="text-[16px] font-semibold text-[#1F2937]">
                    {activeChat.fullName}
                  </h2>
                  <p className="text-[12px] text-[#64748B]">
                    {activeChat.tier} • {activeChat.joined}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E2DE] text-[#454840] hover:bg-[#FAFAFA]"
                  aria-label="Call user"
                >
                  <Phone className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E2DE] text-[#454840] hover:bg-[#FAFAFA]"
                  aria-label="More options"
                >
                  <MoreVertical className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-5 overflow-y-auto bg-[#FAFAFA] p-6">
              <div className="flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAEEF3] px-3.5 py-1 text-[11px] font-medium text-[#5C7488]">
                  <Clock className="h-3 w-3" />
                  Chat started at 10:42 AM PST
                </span>
              </div>

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.sender === "agent" ? "items-end" : "items-start"
                  }`}
                >
                  <span className="mb-1 px-2 text-[11px] text-[#64748B]">
                    {m.author} • {m.time}
                  </span>
                  <div
                    className={`flex items-end gap-2.5 ${
                      m.sender === "agent" ? "flex-row" : "flex-row-reverse"
                    }`}
                  >
                    <div
                      className={`max-w-[340px] rounded-[20px] px-4 py-3 text-[13px] leading-relaxed ${
                        m.sender === "agent"
                          ? "border border-[#E5E2DE] bg-[#F0EDEA] text-[#1F2937]"
                          : "bg-[#00629E] text-white"
                      }`}
                    >
                      {m.text}
                    </div>
                    <Avatar
                      initials={m.sender === "agent" ? "RM" : activeChat.initials}
                      size="sm"
                      variant={m.sender === "agent" ? "dark" : "blue"}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={sendMessage}
              className="flex items-center gap-3 border-t border-[#E5E2DE] bg-white p-5"
            >
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F0EDEA] text-[#454840] hover:bg-[#E5E2DE]"
                aria-label="Attach file"
              >
                <Paperclip className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <div className="flex flex-1 items-center rounded-2xl bg-[#F0EDEA] px-4 py-2.5">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Type your response..."
                  className="flex-1 bg-transparent text-[13px] text-[#1F2937] placeholder:text-[#76786F] focus:outline-none"
                />
                <Smile className="h-4 w-4 text-[#58624B]" />
              </div>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#00629E] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#2780C4] cursor-pointer"
              >
                <span>Send</span>
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </form>
          </section>

          {/* Pane 3: Live Investor Context */}
          <aside className="flex flex-col justify-between rounded-[32px] border border-black/5 bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] lg:col-span-12 xl:col-span-3">
            <div>
              <h2 className="border-b border-black/5 pb-4 text-[15px] font-semibold text-[#1F2937]">
                Live User Context
              </h2>

              <div className="mt-5 space-y-4 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Tier</span>
                  <span className="font-semibold text-[#1F2937]">
                    {activeChat.tier}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">KYC</span>
                  <Badge variant="success" dot>
                    {activeChat.kyc}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Escrow</span>
                  <span className="font-semibold text-[#1F2937]">
                    {activeChat.escrow}
                  </span>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Context Subject
                </p>
                <div className="mt-2 rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
                  <p className="text-[14px] font-semibold text-[#1F2937]">
                    {activeChat.subjectCode}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {activeChat.subjectMeta}
                  </p>

                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FCEDED] p-3 text-[#D14B4B]">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                    />
                    <div className="text-[11px] leading-snug">
                      <p className="font-semibold">Blocker</p>
                      <p>{activeChat.blocker}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="flex h-11 w-full items-center justify-center rounded-full bg-[#2780C4] text-[13px] font-semibold text-white transition-colors hover:bg-[#1E6BA8] cursor-pointer"
              >
                Convert to Ticket
              </button>
              <button
                type="button"
                className="flex h-11 w-full items-center justify-center rounded-full border border-[#EAEEF3] bg-white text-[13px] font-medium text-[#1F2937] hover:bg-[#F6F9FC] cursor-pointer"
              >
                Escalate
              </button>
              <button
                type="button"
                onClick={() => setResolved(true)}
                className="flex h-9 w-full items-center justify-center gap-1.5 text-[12px] font-semibold text-[#5C7488] hover:text-[#2F8F5C] cursor-pointer"
              >
                {resolved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2F8F5C]" />
                    <span className="text-[#2F8F5C]">Marked Resolved</span>
                  </>
                ) : (
                  "Mark Resolved"
                )}
              </button>
            </div>
          </aside>
        </div>
      </div>
      <CreateManualTicketModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </AppShell>
  );
}
