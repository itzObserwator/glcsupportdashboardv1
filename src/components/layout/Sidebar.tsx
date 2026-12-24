"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { EASE_OUT, prefersReducedMotion } from "@/lib/motion";
import { signOut } from "./Session";
import { useDesk } from "@/lib/deskClient";
import { waiting } from "@/lib/desk";
import { useTickets } from "@/lib/ticketsStore";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Settings,
  Ticket,
  MessageSquare,
  Users,
  BarChart2,
  ReceiptText,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const adminHost = process.env.NEXT_PUBLIC_GLC_ADMIN === "1";
const NAV_ITEMS = [
  { label: adminHost ? "Overview" : "Dashboard", href: "/", icon: LayoutGrid },
  {
    label: "Conversations",
    href: "/conversations",
    icon: MessageSquare,
    badge: true,
  },
  { label: "Tickets", href: "/tickets", icon: Ticket, badge: true },
  ...(adminHost ? [{ label: "Users", href: "/investors", icon: Users }] : []),
  { label: "Transactions", href: "/transactions", icon: ReceiptText },
  ...(adminHost ? [{ label: "Reports", href: "/reports", icon: BarChart2 }] : []),
  {
    label: adminHost ? "Team & access" : "Account",
    href: "/admin",
    icon: Settings,
    badge: false,
  },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  open = false,
  onClose,
  collapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const desk = useDesk();
  const queue = desk.agent ? desk.chats.filter(waiting).length : 0;
  const count = useTickets().filter(
    (t) => desk.agent && t.stage !== "closed",
  ).length;
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const [tip, setTip] = useState<{
    label: string;
    top: number;
    left: number;
  } | null>(null);
  function showTip(el: HTMLElement, label: string) {
    if (!collapsed || typeof window === "undefined" || window.innerWidth < 1024)
      return;
    const rect = el.getBoundingClientRect();
    setTip({ label, top: rect.top + rect.height / 2, left: rect.right + 10 });
  }
  function hideTip() {
    setTip(null);
  }
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || prefersReducedMotion()) return;
    const activeIcon = nav.querySelector<SVGElement>(
      'a[aria-current="page"] svg',
    );
    if (!activeIcon) return;
    const tween = gsap.fromTo(
      activeIcon,
      { scale: 0.82 },
      {
        scale: 1,
        duration: 0.24,
        ease: EASE_OUT,
        clearProps: "transform",
      },
    );
    return () => {
      tween.kill();
    };
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-[#0F2A3F]/30 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        data-collapsed={collapsed ? "true" : "false"}
        className={`group/sidebar fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col justify-between border-r border-[#E4ECF4] bg-white/95 py-6 backdrop-blur-md transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          open ? "translate-x-0 shadow-[0_20px_50px_rgba(15,42,63,0.16)]" : "invisible -translate-x-full lg:visible"
        } ${collapsed ? "w-[244px] px-4 lg:w-[78px] lg:px-3" : "w-[244px] px-4"}`}
        id="workspace-nav"
        role={open ? "dialog" : undefined}
        aria-modal={open || undefined}
        aria-label="Primary Navigation"
      >
        <div>
          {/* Brand Logo + Hover Collapse/Expand Arrow */}
          <div
            className={`relative mb-10 flex items-center ${
              collapsed
                ? "justify-between lg:justify-center"
                : "justify-between px-3"
            }`}
          >
            <Link
              href="/"
              className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2780C4]"
              title="Green Land Capital"
            >
              <Image
                src="/images/glc-logo.png"
                alt="Green Land Capital — Soul of Soil"
                width={121}
                height={58}
                priority
                className={`h-auto w-[121px] object-contain ${
                  collapsed ? "lg:hidden" : ""
                }`}
              />
              {collapsed && (
                <svg
                  viewBox="0 0 10 10"
                  className="hidden h-8 w-8 lg:block"
                  aria-label="Green Land Capital"
                  role="img"
                >
                  {/* Row 0 */}
                  <rect x="4" y="0" width="1" height="1" fill="#A4C61A" />
                  <rect x="5" y="0" width="1" height="1" fill="#1576BB" />
                  {/* Row 1 */}
                  <rect x="2" y="1" width="2" height="1" fill="#A4C61A" />
                  <rect x="4" y="1" width="4" height="1" fill="#1576BB" />
                  {/* Row 2 */}
                  <rect x="1" y="2" width="3" height="1" fill="#A4C61A" />
                  <rect x="4" y="2" width="4" height="1" fill="#1576BB" />
                  <rect x="8" y="2" width="1" height="1" fill="#A4C61A" />
                  {/* Row 3 */}
                  <rect x="1" y="3" width="2" height="1" fill="#A4C61A" />
                  <rect x="3" y="3" width="4" height="1" fill="#1576BB" />
                  <rect x="7" y="3" width="2" height="1" fill="#A4C61A" />
                  {/* Row 4 */}
                  <rect x="0" y="4" width="1" height="1" fill="#1576BB" />
                  <rect x="1" y="4" width="4" height="1" fill="#A4C61A" />
                  <rect x="5" y="4" width="1" height="1" fill="#1576BB" />
                  <rect x="6" y="4" width="4" height="1" fill="#A4C61A" />
                  {/* Row 5 */}
                  <rect x="0" y="5" width="1" height="1" fill="#1576BB" />
                  <rect x="1" y="5" width="4" height="1" fill="#A4C61A" />
                  <rect x="5" y="5" width="2" height="1" fill="#1576BB" />
                  <rect x="7" y="5" width="3" height="1" fill="#A4C61A" />
                  {/* Row 6 */}
                  <rect x="1" y="6" width="2" height="1" fill="#1576BB" />
                  <rect x="3" y="6" width="1" height="1" fill="#A4C61A" />
                  <rect x="4" y="6" width="4" height="1" fill="#1576BB" />
                  <rect x="8" y="6" width="1" height="1" fill="#A4C61A" />
                  {/* Row 7 */}
                  <rect x="1" y="7" width="2" height="1" fill="#1576BB" />
                  <rect x="3" y="7" width="1" height="1" fill="#A4C61A" />
                  <rect x="4" y="7" width="4" height="1" fill="#1576BB" />
                  <rect x="8" y="7" width="1" height="1" fill="#A4C61A" />
                  {/* Row 8 */}
                  <rect x="2" y="8" width="2" height="1" fill="#1576BB" />
                  <rect x="4" y="8" width="1" height="1" fill="#A4C61A" />
                  <rect x="5" y="8" width="3" height="1" fill="#1576BB" />
                  {/* Row 9 */}
                  <rect x="4" y="9" width="2" height="1" fill="#1576BB" />
                </svg>
              )}
            </Link>

            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!collapsed}
                className={`hidden h-8 w-8 items-center justify-center rounded-full border border-[#EAEEF3] bg-white/95 text-[#5C7488] shadow-[0_2px_8px_rgba(0,0,0,0.08)] backdrop-blur-xs transition-all duration-150 hover:bg-[#EAF3FB] hover:text-[#1165a7] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2780C4] lg:flex cursor-pointer group-hover/sidebar:opacity-100 ${
                  collapsed
                    ? "absolute inset-0 m-auto opacity-0"
                    : "opacity-50 hover:opacity-100"
                }`}
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" strokeWidth={2} />
                ) : (
                  <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                )}
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#5C7488] hover:bg-[#F6F9FC] lg:hidden"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            )}
          </div>

          {/* Overline */}
          <div
            className={`mb-1.5 px-3 transition-opacity duration-150 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <span className="font-[family-name:var(--font-inter)] text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6d859c]">
              {adminHost ? "Support admin" : "Workspace"}
            </span>
          </div>

          {/* Nav Links */}
          <nav ref={navRef} className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={onClose}
                  onMouseEnter={(e) => showTip(e.currentTarget, item.label)}
                  onMouseLeave={hideTip}
                  onFocus={(e) => showTip(e.currentTarget, item.label)}
                  onBlur={hideTip}
                  aria-label={collapsed ? item.label : undefined}
                  className={`group relative flex h-[41px] items-center rounded-[12px] font-[family-name:var(--font-inter)] text-[13px] font-medium tracking-[-0.008em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2780C4] ${
                    collapsed
                      ? "justify-between px-3 lg:justify-center lg:px-0"
                      : "justify-between px-3"
                  } ${
                    active
                      ? "bg-gradient-to-b from-[#F0F7FD] to-[#E4F0FA] text-[#0E5E9B] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(39,128,196,0.08)] ring-1 ring-[#C9E0F2]"
                      : "text-[#5C7488] hover:bg-[#F3F7FB] hover:text-[#0F2A3F]"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#2780C4] ${
                        collapsed ? "lg:hidden" : ""
                      }`}
                    />
                  )}
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        active
                          ? "text-[#2780C4]"
                          : "text-[#6D859C] group-hover:text-[#0F2A3F]"
                      }`}
                      strokeWidth={active ? 1.9 : 1.6}
                    />
                    <span className={collapsed ? "lg:hidden" : ""}>
                      {item.label}
                    </span>
                  </span>

                  {item.badge && !!desk.agent && (
                    <>
                      <span
                        className={`nav-count rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          active
                            ? "bg-white text-[#1165a7] ring-1 ring-[#CFE3F4] shadow-[0_1px_2px_rgba(15,42,63,0.05)]"
                            : "bg-[#F1F6FB] text-[#4C6881] ring-1 ring-[#E2EAF2]"
                        } ${collapsed ? "lg:hidden" : ""}`}
                      >
                        {item.href === "/tickets" ? count : queue}
                      </span>
                      {collapsed &&
                        (item.href === "/tickets" ? count : queue) > 0 && (
                          <span
                            className="nav-dot absolute right-2.5 top-2 hidden h-1.5 w-1.5 rounded-full bg-[#2780C4] lg:block"
                            aria-hidden="true"
                          />
                        )}
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility */}
        <div className="pt-4">
          <button
            type="button"
            onClick={signOut}
            onMouseEnter={(e) => showTip(e.currentTarget, "Sign out")}
            onMouseLeave={hideTip}
            onFocus={(e) => showTip(e.currentTarget, "Sign out")}
            onBlur={hideTip}
            aria-label={collapsed ? "Sign out" : undefined}
            className={`flex h-[39.5px] w-full items-center gap-3 rounded-[10px] font-[family-name:var(--font-inter)] text-[13px] font-medium text-[#5C7488] transition-colors duration-150 hover:bg-[#FCEDED] hover:text-[#D14B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2780C4] ${
              collapsed ? "px-3 lg:justify-center lg:px-0" : "px-3"
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span className={collapsed ? "lg:hidden" : ""}>Sign out</span>
          </button>
        </div>
      </aside>
      {collapsed &&
        tip &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: tip.top, left: tip.left }}
            className="pointer-events-none fixed z-[80] hidden -translate-y-1/2 rounded-lg bg-[#112e43] px-2.5 py-1.5 text-[11px] font-medium text-white shadow-[0_4px_12px_rgba(15,42,63,0.2)] lg:block"
          >
            {tip.label}
          </div>,
          document.body,
        )}
    </>
  );
}
