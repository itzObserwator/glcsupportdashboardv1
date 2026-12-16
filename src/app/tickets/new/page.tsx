"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  User,
  Wallet,
  ShieldCheck,
  Terminal,
  Check,
  MessageCircle,
  Shield,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";

type CategoryKey = "escrow" | "kyc" | "technical";

export default function CreateManualTicketPage() {
  const router = useRouter();
  const [searchSubmitter, setSearchSubmitter] = useState("");
  const [actingRole, setActingRole] = useState("User");
  const [category, setCategory] = useState<CategoryKey>("kyc");
  const [description, setDescription] = useState("");
  const [createdOpen, setCreatedOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreatedOpen(true);
  };

  return (
    <AppShell bgClass="bg-[#F3F4F6]">
      <div className="mx-auto max-w-[1040px] space-y-6 p-6 lg:p-8">
        {/* Breadcrumbs + Centered Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Breadcrumb">
            <ol className="inline-flex items-center gap-1.5 px-1 text-[13px]">
              <li>
                <Link
                  href="/"
                  className="font-medium text-[#5C7488] transition-colors hover:text-[#2780C4]"
                >
                  Dashboard
                </Link>
              </li>
              <li aria-hidden="true" className="text-[#8A9AAB]">
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </li>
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
                Create Manual Ticket
              </li>
            </ol>
          </nav>

          <div className="text-left sm:text-center sm:flex-1 sm:pr-44">
            <h1 className="text-[20px] font-semibold text-[#1B1C1A]">
              Create Manual Ticket
            </h1>
            <p className="text-[13px] text-[#76786F]">
              Log system issues or client requests
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Submitter Identity */}
          <section className="rounded-[32px] border border-white bg-white/90 p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] sm:p-8">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1B1C1A]">
              <User className="h-4 w-4 text-[#454840]" strokeWidth={1.75} />
              <span>Account Details</span>
            </div>

            <div className="mt-5 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <input
                  type="text"
                  value={searchSubmitter}
                  onChange={(e) => setSearchSubmitter(e.target.value)}
                  placeholder="Search by Name, PAN, Agent ID..."
                  className="h-12 w-full rounded-full border border-[#EAEEF3] bg-[#F6F9FC] px-5 text-[14px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3 md:col-span-4">
                <Avatar initials="AV" size="lg" variant="blue" online />
                <div>
                  <p className="text-[14px] font-semibold text-[#1B1C1A]">
                    Arjun V.
                  </p>
                  <Badge variant="info" className="mt-1">
                    Platinum Member
                  </Badge>
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="mb-1.5 block text-[12px] font-medium text-[#76786F]">
                  Acting Role
                </label>
                <Select
                  value={actingRole}
                  onChange={setActingRole}
                  options={["User", "Agent", "Field Officer"]}
                  ariaLabel="Acting Role"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Issue Classification */}
          <section className="rounded-[32px] border border-white bg-white/85 p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] sm:p-10">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1B1C1A]">
              <Shield className="h-4 w-4 text-[#454840]" strokeWidth={1.75} />
              <span>Issue Classification</span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { key: "escrow" as const, label: "Escrow", icon: Wallet },
                {
                  key: "kyc" as const,
                  label: "KYC / Compliance",
                  icon: ShieldCheck,
                },
                {
                  key: "technical" as const,
                  label: "Technical",
                  icon: Terminal,
                },
              ].map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setCategory(cat.key)}
                    className={`flex h-24 flex-col items-center justify-center gap-2 rounded-2xl border transition-colors cursor-pointer ${
                      active
                        ? "border-[#2780C4] bg-[#2780C4] text-white shadow-[0_6px_16px_-4px_rgba(39,128,196,0.35)]"
                        : "border-[#C6C7BD] bg-white text-[#1B1C1A] hover:bg-[#F6F9FC]"
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                    <span className="text-[13px] font-medium">{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <label
                htmlFor="ticket-desc"
                className="mb-2 block text-[13px] font-medium text-[#76786F]"
              >
                Detailed Description
              </label>
              <textarea
                id="ticket-desc"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter precise details regarding the client request or system anomaly..."
                className="w-full rounded-2xl border border-[#C6C7BD] bg-white p-4 text-[14px] text-[#1B1C1A] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:outline-none focus:ring-2 focus:ring-[#2780C4]/20"
              />
            </div>
          </section>

          {/* Footer Action Dock */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[32px] border border-white bg-white px-6 py-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] sm:px-10">
            <div className="flex flex-wrap items-center gap-6 text-[11px] font-medium uppercase tracking-wider text-[#76786F]">
              <span className="hover:text-[#0F2A3F] cursor-pointer">
                Documentation
              </span>
              <span className="hover:text-[#0F2A3F] cursor-pointer">
                Privacy Policy
              </span>
              <span className="hover:text-[#0F2A3F] cursor-pointer">
                Internal Security
              </span>
            </div>

            <button
              type="submit"
              className="h-12 rounded-[30px] bg-[#2780C4] px-8 text-[14px] font-semibold text-white shadow-[0_6px_16px_-4px_rgba(39,128,196,0.35)] transition-colors hover:bg-[#1E6BA8] cursor-pointer"
            >
              Create Ticket
            </button>
          </div>
        </form>
      </div>

      {/* Ticket Created Confirmation Modal */}
      <Modal
        open={createdOpen}
        onClose={() => setCreatedOpen(false)}
        title="Ticket Successfully Created"
      >
        <div className="flex flex-col items-center px-8 pt-10 pb-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2780C4] text-white shadow-[0_8px_24px_rgba(39,128,196,0.35)]">
            <Check className="h-8 w-8" strokeWidth={2.5} />
          </div>

          <h2 className="mt-6 text-[28px] font-semibold tracking-tight text-[#2D3622]">
            Ticket Successfully Created
          </h2>
          <p className="mt-1.5 text-[14px] text-[#454840]">
            Compliance &amp; KYC queue has received the request.
          </p>

          <div className="mt-8 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2">
            <div className="flex items-center gap-3.5 rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
              <Avatar initials="AV" size="md" variant="dark" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#454840]">
                  Submitted By
                </p>
                <p className="text-[14px] font-semibold text-[#2D3622]">
                  Arjun V.
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#454840]">
                  SLA Fast-Track Started
                </span>
                <span className="text-[15px] font-semibold text-[#2780C4]">
                  4h 00m
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EAEEF3]">
                <div className="h-full w-1/3 rounded-full bg-[#2780C4]" />
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF3FB] text-[#2780C4]">
                <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#454840]">
                  Dispatched To
                </p>
                <p className="text-[14px] font-semibold text-[#2D3622]">
                  Compliance &amp; KYC Team
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#454840]">
                Ticket ID
              </p>
              <p className="mt-1 flex items-center gap-2 text-[18px] font-semibold text-[#2D3622]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2F8F5C]" />
                #TKT-8955
              </p>
            </div>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#EAEEF3] bg-[#FCFCFD] px-4 py-2 text-[12px] font-medium text-[#454840]">
            <MessageCircle className="h-4 w-4 text-[#2F8F5C]" />
            Automated confirmation dispatched to user
            <Check className="h-3.5 w-3.5 text-[#2F8F5C]" />
          </div>
        </div>

        <div className="flex justify-center border-t border-[#EAEEF3] bg-white px-6 py-5">
          <button
            type="button"
            onClick={() => router.push("/tickets")}
            className="rounded-xl border border-[#2780C4] px-6 py-2.5 text-[13px] font-semibold text-[#2780C4] transition-colors hover:bg-[#EAF3FB] cursor-pointer"
          >
            Return to Queue
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
