"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { X } from "lucide-react";
import { EASE_OUT, prefersReducedMotion } from "@/lib/motion";

type ToastItem = { id: number; message: string; tone: "error" | "info" };

const empty: ToastItem[] = [];
let items: ToastItem[] = empty;
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

export function showToast(message: string, tone: "error" | "info" = "error") {
  const id = nextId++;
  items = [...items.slice(-2), { id, message, tone }];
  emit();
  setTimeout(() => dismissToast(id), 7000);
}

function dismissToast(id: number) {
  const next = items.filter((item) => item.id !== id);
  if (next.length !== items.length) {
    items = next;
    emit();
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function ToastCard({ item }: { item: ToastItem }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el,
      { autoAlpha: 0, x: 18, scale: 0.98 },
      {
        autoAlpha: 1,
        x: 0,
        scale: 1,
        duration: 0.26,
        ease: EASE_OUT,
        clearProps: "transform,opacity,visibility",
      },
    );
    return () => {
      tween.kill();
    };
  }, []);
  return (
    <div
      ref={ref}
      role={item.tone === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] shadow-[0_8px_24px_rgba(15,42,63,0.14)] ${
        item.tone === "error"
          ? "border-[#f3c6c6] bg-[#fef2f2] text-[#9b2c2c]"
          : "border-[#cfdeeb] bg-white text-[#112e43]"
      }`}
    >
      <span>{item.message}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => dismissToast(item.id)}
        className="grid size-6 shrink-0 place-items-center rounded-full opacity-70 hover:bg-black/5 hover:opacity-100"
      >
        <X size={14} />
      </button>
    </div>
  );
}

const getItems = () => items;
const getServerEmpty = () => empty;
export function ToastHost() {
  const list = useSyncExternalStore(
    subscribe,
    getItems,
    getServerEmpty,
  );
  if (!list.length) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-[80] flex max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {list.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </div>
  );
}
