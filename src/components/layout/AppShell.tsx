"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { animateStagger, prefersReducedMotion } from "@/lib/motion";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { ConfirmHost } from "@/components/ui/ConfirmDialog";
import { ToastHost } from "@/components/ui/Toast";
import { Sidebar } from "./Sidebar";

const STORAGE_KEY = "glc-sidebar-collapsed";
const CHANGE_EVENT = "glc-sidebar-change";

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  return window.localStorage.getItem(STORAGE_KEY) === "true";
}

function getServerSnapshot() {
  return false;
}

interface AppShellProps {
  children: React.ReactNode;
  bgClass?: string;
}

export function AppShell({
  children,
  bgClass = "bg-[#F6F9FC]",
}: AppShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const main = mainRef.current;
    if (!main || prefersReducedMotion() || main.querySelector("[data-gsap-root]"))
      return;
    const ctx = gsap.context(() => {
      animateStagger(main, ".workspace > .panel, .split > .panel", {
        y: 12,
        duration: 0.36,
        stagger: 0.055,
      });
    }, main);
    return () => ctx.revert();
  }, [pathname]);
  React.useEffect(() => {
    if (!sidebarOpen) return;
    const menu = document.getElementById("workspace-nav");
    const button = trigger.current;
    if (!menu) return;
    const desktop = window.matchMedia("(min-width:1024px)");
    const close = () => setSidebarOpen(false);
    const frame = requestAnimationFrame(() =>
      menu
        .querySelector<HTMLButtonElement>(
          '[aria-label="Close navigation menu"]',
        )
        ?.focus({ preventScroll: true }),
    );
    function keyboard(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(
        menu!.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)"),
      ).filter((el) => el.getClientRects().length);
      const first = items[0],
        last = items.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    desktop.addEventListener("change", close);
    document.addEventListener("keydown", keyboard);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", keyboard);
      desktop.removeEventListener("change", close);
      button?.focus();
    };
  }, [sidebarOpen]);
  const collapsed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const toggleCollapse = () => {
    const next = !collapsed;
    window.localStorage.setItem(STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return (
    <div className={`flex min-h-screen w-full dashboard-shell ${bgClass}`}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div inert={sidebarOpen} className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <div className="mobile-nav sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#EAEEF3] bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg p-2 text-[#0F2A3F] hover:bg-[#F6F9FC]"
            ref={trigger}
            aria-controls="workspace-nav"
            aria-expanded={sidebarOpen}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
            <span className="text-[13px] font-semibold">GLC Support</span>
          </button>
        </div>

        <main ref={mainRef} key={pathname} data-subpage-gsap="" className="page-enter-cards w-full flex-1 min-w-0">
          {children}
        </main>
        <footer className="border-t border-[#EAEEF3] px-8 py-4 text-[11px] text-[#5c7488]">
          © 2026 Green Land Capital · Support Console v3.4 ·{" "}
          {process.env.NEXT_PUBLIC_GLC_ADMIN === "1"
            ? "Support Admin"
            : "Support Executive"}
        </footer>
      </div>
      <ConfirmHost />
      <ToastHost />
    </div>
  );
}
