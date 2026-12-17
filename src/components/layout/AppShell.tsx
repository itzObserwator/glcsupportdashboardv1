"use client";

import React, { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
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
    <div
      className={`flex min-h-screen w-full overflow-x-hidden ${pathname === "/" ? "dashboard-shell" : ""} ${bgClass}`}
    >
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <div className="flex h-14 items-center justify-between border-b border-[#EAEEF3] bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg p-2 text-[#0F2A3F] hover:bg-[#F6F9FC]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
            <span className="text-[13px] font-semibold">GLC Support</span>
          </button>
        </div>

        <main key={pathname} className="page-enter-cards w-full flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
