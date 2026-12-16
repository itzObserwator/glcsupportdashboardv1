import React from "react";

interface AvatarProps {
  initials: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "blue" | "slate" | "dark";
  online?: boolean;
  rounded?: "full" | "square";
  className?: string;
}

const SIZE_MAP = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-[12px]",
  lg: "h-11 w-11 text-[14px]",
  xl: "h-16 w-16 text-[20px]",
};

const BG_MAP = {
  blue: "bg-gradient-to-br from-[#2780C4] to-[#00629E] text-white",
  slate: "bg-[#EAEEF3] text-[#5C7488]",
  dark: "bg-[#2D3622] text-white",
};

export function Avatar({
  initials,
  size = "md",
  variant = "blue",
  online = false,
  rounded = "full",
  className = "",
}: AvatarProps) {
  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`flex items-center justify-center font-semibold tracking-tight select-none ${
          rounded === "full" ? "rounded-full" : "rounded-[14px]"
        } ${SIZE_MAP[size]} ${BG_MAP[variant]}`}
        aria-label={initials}
      >
        {initials}
      </div>
      {online && (
        <span
          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#2F8F5C]"
          aria-label="Online"
        />
      )}
    </div>
  );
}
