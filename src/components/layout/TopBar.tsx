"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  Bell,
  AlertCircle,
  FileCheck2,
  MessageSquare,
  Download,
  CheckCheck,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";

interface NotificationItem {
  id: string;
  title: string;
  meta: string;
  href: string;
  unread: boolean;
  tone: "urgent" | "pending" | "info" | "success";
  icon: typeof AlertCircle;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Escrow Transfer Rejected (#TKT-8901)",
    meta: "Arjun V. • 2m ago",
    href: "/tickets/TKT-8901",
    unread: true,
    tone: "urgent",
    icon: AlertCircle,
  },
  {
    id: "n2",
    title: "Aadhaar mismatch (#TKT-8904)",
    meta: "Neha K. • 14m ago",
    href: "/tickets/TKT-8904",
    unread: true,
    tone: "pending",
    icon: FileCheck2,
  },
  {
    id: "n3",
    title: "Samantha L. waiting in Live Inbox",
    meta: "Conversations • 22m ago",
    href: "/conversations",
    unread: true,
    tone: "info",
    icon: MessageSquare,
  },
  {
    id: "n4",
    title: "Weekly Escrow Clearances ready",
    meta: "Reports • 1h ago",
    href: "/reports",
    unread: false,
    tone: "success",
    icon: Download,
  },
];

const TONE_CLASSES: Record<NotificationItem["tone"], string> = {
  urgent: "bg-[#FCEDED] text-[#D14B4B]",
  pending: "bg-[#FBF3DC] text-[#C99016]",
  info: "bg-[#EAF3FB] text-[#2780C4]",
  success: "bg-[#E8F4EC] text-[#2F8F5C]",
};

interface TopBarProps {
  className?: string;
  profileImage?: string;
  title?: string;
  leftContent?: React.ReactNode;
  hideSearch?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  showShortcut?: boolean;
  actions?: React.ReactNode;
}

export function TopBar({
  className = "",
  profileImage,
  title,
  leftContent,
  hideSearch = false,
  searchPlaceholder = "Search tickets, users...",
  searchValue,
  onSearchChange,
  showShortcut = false,
  actions,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS,
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [notifOpen]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const markOneRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    );
    setNotifOpen(false);
  };

  return (
    <header
      className={`${className} relative z-30 flex flex-wrap items-center justify-between gap-4 border-b border-[#EAEEF3] bg-white px-6 py-4 lg:px-8`}
    >
      <div className="flex items-center gap-4">
        {leftContent ?? (
          <h1 className="text-[20px] font-semibold tracking-tight text-[#0F2A3F]">
            {title}
          </h1>
        )}
      </div>

      <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
        {actions}

        {!hideSearch && (
          <div className="topbar-search relative w-full max-w-[300px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9AAB]"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchValue}
              onChange={
                onSearchChange
                  ? (e) => onSearchChange(e.target.value)
                  : undefined
              }
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-full border border-[#EAEEF3] bg-[#F6F9FC] pl-10 pr-12 text-[13px] text-[#0F2A3F] placeholder:text-[#8A9AAB] focus:border-[#2780C4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2780C4]/20"
            />
            {showShortcut && (
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-[#EAEEF3] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#8A9AAB]">
                ⌘K
              </kbd>
            )}
          </div>
        )}

        {/* Notifications Bell + Popover */}
        <div ref={containerRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-expanded={notifOpen}
            aria-haspopup="true"
            aria-label="Notifications"
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
              notifOpen
                ? "border-[#2780C4] bg-[#EAF3FB] text-[#2780C4]"
                : "border-[#EAEEF3] bg-white text-[#5C7488] hover:bg-[#F6F9FC] hover:text-[#0F2A3F]"
            }`}
          >
            <Bell className="h-4 w-4" strokeWidth={1.5} />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#2780C4] ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <div
              className="absolute right-0 mt-3 w-[340px] overflow-hidden rounded-[24px] border border-[#EAEEF3] bg-white shadow-[0_12px_32px_rgba(15,42,63,0.12)] sm:w-[360px]"
              role="region"
              aria-label="Notifications"
            >
              <div className="flex items-center justify-between border-b border-[#EAEEF3] px-5 py-4">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold text-[#0F2A3F]">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#EAF3FB] px-2 py-0.5 text-[10px] font-semibold text-[#2780C4]">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2780C4] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <ul className="divide-y divide-[#EAEEF3] max-h-[340px] overflow-y-auto">
                {notifications.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => markOneRead(item.id)}
                        className={`flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-[#F6F9FC] ${
                          item.unread ? "bg-[#F6F9FC]/60" : ""
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${TONE_CLASSES[item.tone]}`}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-medium text-[#0F2A3F]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#8A9AAB]">
                            {item.meta}
                          </p>
                        </div>
                        {item.unread && (
                          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#2780C4]" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-[#EAEEF3] bg-[#FCFCFD] px-5 py-3 text-center">
                <Link
                  href="/tickets"
                  onClick={() => setNotifOpen(false)}
                  className="text-[12px] font-semibold text-[#2780C4] hover:underline"
                >
                  View all ticket activity
                </Link>
              </div>
            </div>
          )}
        </div>

        <Link
          href="/admin"
          className="topbar-profile flex shrink-0 items-center gap-2.5 rounded-full border border-[#EAEEF3] bg-white py-1 pl-1 pr-3.5 transition-colors hover:bg-[#F6F9FC]"
        >
          {profileImage ? (
            <Image
              src={profileImage}
              alt="Tilak Yadav"
              width={30}
              height={30}
              className="rounded-full"
            />
          ) : (
            <Avatar initials="TY" size="sm" variant="blue" />
          )}
          <span className="hidden text-[13px] font-medium text-[#0F2A3F] sm:inline">
            Tilak Yadav
          </span>
        </Link>
      </div>
    </header>
  );
}
