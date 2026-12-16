"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Search,
  Wallet,
  ShieldCheck,
  Terminal,
  Check,
  MessageCircle,
  Ticket,
  Clock,
  PenLine,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { addManualTicketAction } from "@/lib/ticketsStore";

type CategoryKey = "escrow" | "kyc" | "technical" | "custom";
type RoleType = "User" | "Agent" | "Field Officer";

interface SubmitterDirectoryEntry {
  id: string;
  name: string;
  initials: string;
  role: RoleType;
  channel: string;
  badgeText: string;
  metaText: string;
}

const SUBMITTER_DIRECTORY: SubmitterDirectoryEntry[] = [
  {
    id: "GLC-USR-1092",
    name: "Arjun V.",
    initials: "AV",
    role: "User",
    channel: "User App",
    badgeText: "Pro Plan",
    metaText: "User App • 0 Credits",
  },
  {
    id: "GLC-USR-2041",
    name: "Neha K.",
    initials: "NK",
    role: "User",
    channel: "User App",
    badgeText: "Starter Plan",
    metaText: "User App • 10 Credits",
  },
  {
    id: "GLC-USR-3018",
    name: "Meera N.",
    initials: "MN",
    role: "User",
    channel: "User App",
    badgeText: "Pro Plan",
    metaText: "User App • 25 Credits",
  },
  {
    id: "GLC-AGT-318",
    name: "Ravi Kumar",
    initials: "RK",
    role: "Agent",
    channel: "Agent App",
    badgeText: "14 Plots Approved",
    metaText: "Agent App • 370 Credits",
  },
  {
    id: "GLC-AGT-512",
    name: "Suresh M.",
    initials: "SM",
    role: "Agent",
    channel: "Agent App",
    badgeText: "6 Plots Approved",
    metaText: "Agent App • 120 Credits",
  },
  {
    id: "GLC-FO-084",
    name: "Cody Fisher",
    initials: "CF",
    role: "Field Officer",
    channel: "Field Officer",
    badgeText: "Medchal Zone",
    metaText: "Field Officer • Link #PAY-7731",
  },
  {
    id: "GLC-FO-119",
    name: "Vikram R.",
    initials: "VR",
    role: "Field Officer",
    channel: "Field Officer",
    badgeText: "Gachibowli Zone",
    metaText: "Field Officer • Link #PAY-8104",
  },
];

const CATEGORIES: {
  key: CategoryKey;
  label: string;
  desc: string;
  queue: string;
  icon: typeof Wallet;
}[] = [
  {
    key: "escrow",
    label: "Subscription & Credits",
    desc: "Payment succeeded, credits not added",
    queue: "Credits & Billing Team",
    icon: Wallet,
  },
  {
    key: "kyc",
    label: "Agent Payout & Farmland",
    desc: "Bank withdrawal or approval credits",
    queue: "Agent Payouts & GLC Approval",
    icon: ShieldCheck,
  },
  {
    key: "technical",
    label: "Field Payment Link",
    desc: "Link paid, FO dashboard not synced",
    queue: "Field Collection Tech Team",
    icon: Terminal,
  },
  {
    key: "custom",
    label: "Custom Issue",
    desc: "Enter a custom issue title & category",
    queue: "General Support Queue",
    icon: PenLine,
  },
];

interface CreateManualTicketModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateManualTicketModal({
  open,
  onClose,
}: CreateManualTicketModalProps) {
  const [searchSubmitter, setSearchSubmitter] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [selectedSubmitter, setSelectedSubmitter] =
    useState<SubmitterDirectoryEntry | null>(null);
  const [actingRole, setActingRole] = useState<RoleType>("User");
  const [category, setCategory] = useState<CategoryKey>("escrow");
  const [customIssue, setCustomIssue] = useState("");
  const [description, setDescription] = useState("");
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);

  const selectedCategory =
    CATEGORIES.find((c) => c.key === category) || CATEGORIES[0];

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const matchingSubmitters = useMemo(() => {
    const roleFiltered = SUBMITTER_DIRECTORY.filter(
      (item) => item.role === actingRole
    );
    const q = searchSubmitter.trim().toLowerCase();
    if (!q) return roleFiltered;
    return roleFiltered.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.badgeText.toLowerCase().includes(q) ||
        item.metaText.toLowerCase().includes(q)
    );
  }, [actingRole, searchSubmitter]);

  const handleClose = () => {
    setCreatedTicketId(null);
    setSearchSubmitter("");
    setIsSearchOpen(false);
    setSelectedSubmitter(null);
    setCustomIssue("");
    setDescription("");
    onClose();
  };

  const handleSelectSubmitter = (entry: SubmitterDirectoryEntry) => {
    setSelectedSubmitter(entry);
    setActingRole(entry.role);
    setSearchSubmitter("");
    setIsSearchOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = selectedSubmitter || SUBMITTER_DIRECTORY[0];
    const resolvedCategoryLabel =
      category === "custom"
        ? customIssue.trim() || "Custom Support Issue"
        : selectedCategory.label;
    const id = addManualTicketAction({
      submitter: target.name,
      submitterInitials: target.initials,
      submitterId: target.id,
      role: actingRole,
      categoryLabel: resolvedCategoryLabel,
      description,
    });
    setCreatedTicketId(id);
  };

  if (createdTicketId) {
    const displayUser = selectedSubmitter?.name || "Arjun V.";
    const displayInitials = selectedSubmitter?.initials || "AV";
    return (
      <Modal
        open={open}
        onClose={handleClose}
        title="Ticket Successfully Created"
        maxWidthClass="max-w-[720px]"
      >
        <div className="relative flex flex-col items-center px-8 pt-10 pb-8 text-center">
          <button
            type="button"
            onClick={handleClose}
            className="absolute right-6 top-6 flex h-8 w-8 items-center justify-center rounded-full text-[#5C7488] hover:bg-[#F6F9FC] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2780C4] text-white shadow-[0_8px_24px_rgba(39,128,196,0.35)]">
            <Check className="h-8 w-8" strokeWidth={2.5} />
          </div>

          <h2 className="mt-6 text-[26px] font-semibold tracking-tight text-[#0F2A3F]">
            Ticket Successfully Created
          </h2>
          <p className="mt-1.5 text-[14px] text-[#5C7488]">
            {selectedCategory.queue} has received the request.
          </p>

          <div className="mt-8 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2">
            <div className="flex items-center gap-3.5 rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
              <Avatar initials={displayInitials} size="md" variant="dark" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A9AAB]">
                  Submitted By
                </p>
                <p className="text-[14px] font-semibold text-[#0F2A3F]">
                  {displayUser} ({actingRole})
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A9AAB]">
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
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A9AAB]">
                  Dispatched To
                </p>
                <p className="text-[14px] font-semibold text-[#0F2A3F]">
                  {selectedCategory.queue}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A9AAB]">
                Ticket ID
              </p>
              <p className="mt-1 flex items-center gap-2 text-[18px] font-semibold text-[#0F2A3F]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2F8F5C]" />
                #{createdTicketId}
              </p>
            </div>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#EAEEF3] bg-[#FCFCFD] px-4 py-2 text-[12px] font-medium text-[#5C7488]">
            <MessageCircle className="h-4 w-4 text-[#2F8F5C]" />
            Automated confirmation dispatched to {actingRole.toLowerCase()}
            <Check className="h-3.5 w-3.5 text-[#2F8F5C]" />
          </div>
        </div>

        <div className="flex justify-center border-t border-[#EAEEF3] bg-white px-6 py-5">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full border border-[#2780C4] px-7 py-2.5 text-[13px] font-semibold text-[#2780C4] transition-colors hover:bg-[#EAF3FB] cursor-pointer"
          >
            Return to Queue
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create Manual Ticket"
      maxWidthClass="max-w-[740px]"
    >
      <form onSubmit={handleSubmit} className="max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAEEF3] px-7 py-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF3FB] text-[#2780C4]">
              <Ticket className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-[18px] font-semibold tracking-tight text-[#0F2A3F]">
                Create Manual Ticket
              </h2>
              <p className="text-[12px] text-[#5C7488]">
                Log a new support request or system anomaly into the queue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C7488] transition-colors hover:bg-[#F6F9FC] hover:text-[#0F2A3F] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-6 px-7 py-6">
          {/* Step 01: Account Identity */}
          <section className="relative z-30 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="rounded-md bg-[#EAF3FB] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2780C4]">
                01
              </span>
              <h3 className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#0F2A3F]">
                Account Details
              </h3>
              <div className="h-px flex-1 bg-[#EAEEF3]" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div ref={searchContainerRef} className="relative z-40 sm:col-span-8">
                <label
                  htmlFor="account-search"
                  className="mb-1.5 block text-[12px] font-medium text-[#5C7488]"
                >
                  Find Account
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9AAB]"
                    strokeWidth={1.5}
                  />
                  <input
                    id="account-search"
                    type="text"
                    autoComplete="off"
                    value={searchSubmitter}
                    onFocus={() => setIsSearchOpen(true)}
                    onChange={(e) => {
                      setSearchSubmitter(e.target.value);
                      setIsSearchOpen(true);
                    }}
                    placeholder={`Search ${actingRole} by Name or ID...`}
                    className="h-11 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F9FC] pl-10 pr-4 text-[13px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2780C4]/15"
                  />
                </div>

                {/* Search Suggestions Dropdown */}
                {isSearchOpen && (
                  <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[#EAEEF3] bg-white shadow-[0_16px_36px_rgba(15,42,63,0.16)]">
                    <div className="border-b border-[#EAEEF3] bg-[#F6F9FC]/70 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A9AAB]">
                      {searchSubmitter.trim()
                        ? `Matching ${actingRole} Accounts (${matchingSubmitters.length})`
                        : `Suggested ${actingRole} Accounts`}
                    </div>
                    {matchingSubmitters.length > 0 ? (
                      <ul className="max-h-60 overflow-y-auto p-1.5">
                        {matchingSubmitters.map((entry) => (
                          <li key={entry.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectSubmitter(entry)}
                              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#EAF3FB]/70 cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5">
                                <Avatar
                                  initials={entry.initials}
                                  size="sm"
                                  variant="blue"
                                />
                                <div>
                                  <p className="text-[13px] font-semibold text-[#0F2A3F]">
                                    {entry.name}
                                  </p>
                                  <p className="text-[11px] text-[#8A9AAB]">
                                    {entry.id} • {entry.metaText}
                                  </p>
                                </div>
                              </div>
                              <Badge variant="info">{entry.role}</Badge>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="px-4 py-4 text-center text-[12px] text-[#8A9AAB]">
                        No account found matching &ldquo;{searchSubmitter}&rdquo;.
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="acting-role"
                  className="mb-1.5 block text-[12px] font-medium text-[#5C7488]"
                >
                  Acting Role
                </label>
                <Select
                  id="acting-role"
                  value={actingRole}
                  onChange={(val) => {
                    const nextRole = val as RoleType;
                    setActingRole(nextRole);
                    if (selectedSubmitter && selectedSubmitter.role !== nextRole) {
                      setSelectedSubmitter(null);
                    }
                  }}
                  options={["User", "Agent", "Field Officer"]}
                  ariaLabel="Acting Role"
                />
              </div>
            </div>

            {/* Selected Submitter Card — only shown once selected */}
            {selectedSubmitter && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAEEF3] bg-[#FCFCFD] px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    initials={selectedSubmitter.initials}
                    size="md"
                    variant="blue"
                    online
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#0F2A3F]">
                        {selectedSubmitter.name}
                      </span>
                      <Badge variant="info">{selectedSubmitter.badgeText}</Badge>
                    </div>
                    <p className="text-[11px] text-[#8A9AAB]">
                      {selectedSubmitter.id} • {selectedSubmitter.metaText}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSubmitter(null)}
                  className="rounded-full p-1.5 text-[#8A9AAB] hover:bg-[#EAEEF3] hover:text-[#0F2A3F] cursor-pointer"
                  aria-label="Clear selected account"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </section>

          {/* Step 02: Issue Classification & Description */}
          <section className="relative z-10 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="rounded-md bg-[#EAF3FB] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2780C4]">
                02
              </span>
              <h3 className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#0F2A3F]">
                Issue Classification &amp; Details
              </h3>
              <div className="h-px flex-1 bg-[#EAEEF3]" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setCategory(cat.key)}
                    className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#2780C4] bg-[#EAF3FB]/60 ring-1 ring-[#2780C4]/25"
                        : "border-[#EAEEF3] bg-white hover:border-[#C3C6D7] hover:bg-[#F6F9FC]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          active
                            ? "bg-[#2780C4] text-white"
                            : "bg-[#F6F9FC] text-[#5C7488]"
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      {active && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2780C4] text-white">
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </span>
                      )}
                    </div>
                    <span className="mt-3 text-[13px] font-semibold text-[#0F2A3F]">
                      {cat.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#5C7488]">
                      {cat.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            {category === "custom" && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="custom-issue-title"
                    className="text-[12px] font-medium text-[#5C7488]"
                  >
                    Custom Issue Title
                  </label>
                  <span className="text-[11px] text-[#8A9AAB]">
                    Required for custom tickets
                  </span>
                </div>
                <input
                  id="custom-issue-title"
                  type="text"
                  required
                  value={customIssue}
                  onChange={(e) => setCustomIssue(e.target.value)}
                  placeholder="e.g. Farmland document PDF failing to open after unlock"
                  className="h-11 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F9FC] px-4 text-[13px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2780C4]/15"
                />
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="modal-ticket-desc"
                  className="text-[12px] font-medium text-[#5C7488]"
                >
                  Detailed Description
                </label>
                <span className="text-[11px] text-[#8A9AAB]">
                  Include amounts, IDs, or error codes
                </span>
              </div>
              <textarea
                id="modal-ticket-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter precise details regarding the request or system anomaly..."
                className="w-full rounded-2xl border border-[#EAEEF3] bg-[#F6F9FC] p-3.5 text-[13px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2780C4]/15"
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EAEEF3] bg-[#FCFCFD] px-7 py-4">
          <div className="flex items-center gap-2 text-[12px] text-[#5C7488]">
            <Clock className="h-3.5 w-3.5 text-[#2780C4]" />
            <span>
              Auto-routes to{" "}
              <strong className="font-semibold text-[#0F2A3F]">
                {selectedCategory.queue}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={handleClose}
              className="h-10 rounded-full border border-[#C3C6D7] bg-white px-5 text-[13px] font-medium text-[#0F2A3F] transition-colors hover:bg-[#F6F9FC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-full bg-[#2780C4] px-6 text-[13px] font-semibold text-white shadow-[0_4px_12px_-2px_rgba(39,128,196,0.35)] transition-colors hover:bg-[#1E6BA8] cursor-pointer"
            >
              Create Ticket
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
