"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: (string | SelectOption)[];
  pill?: boolean;
  ariaLabel?: string;
  className?: string;
  triggerClassName?: string;
}

export function Select({
  id,
  value,
  onChange,
  options,
  pill = false,
  ariaLabel,
  className = "",
  triggerClassName = "",
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const normalized: SelectOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );
  const selected =
    normalized.find((o) => o.value === value) || normalized[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 border px-3.5 text-[13px] font-medium text-[#0F2A3F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2780C4]/25 cursor-pointer ${
          pill ? "h-10 rounded-full" : "h-11 rounded-xl"
        } ${
          open
            ? "border-[#2780C4] bg-white"
            : "border-[#EAEEF3] bg-[#F6F9FC] hover:border-[#C3C6D7] hover:bg-white"
        } ${triggerClassName}`}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5C7488] transition-transform duration-150 ${
            open ? "rotate-180 text-[#2780C4]" : ""
          }`}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-2 min-w-[160px] overflow-hidden rounded-2xl border border-[#EAEEF3] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,42,63,0.12)]"
        >
          {normalized.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#EAF3FB] font-semibold text-[#2780C4]"
                      : "font-medium text-[#0F2A3F] hover:bg-[#F6F9FC]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
