import React from "react";

export type BadgeVariant =
  | "urgent"
  | "pending"
  | "success"
  | "info"
  | "neutral";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  urgent: "bg-[#FCEDED] text-[#D14B4B]",
  pending: "bg-[#FBF3DC] text-[#C99016]",
  success: "bg-[#E8F4EC] text-[#2F8F5C]",
  info: "bg-[#EAF3FB] text-[#2780C4]",
  neutral: "bg-[#EAEEF3] text-[#5C7488]",
};

interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Badge({
  variant = "neutral",
  dot = false,
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-current"
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
