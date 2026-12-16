import React from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#2780C4] text-white hover:bg-[#1E6BA8] active:bg-[#00629E] shadow-[0_4px_12px_-2px_rgba(39,128,196,0.3)]",
  secondary:
    "bg-[#EAF3FB] text-[#2780C4] hover:bg-[#dcebfa] active:bg-[#cce2f8]",
  outline:
    "bg-white text-[#0F2A3F] border border-[#C3C6D7] hover:bg-[#F6F9FC] active:bg-[#EAEEF3]",
  ghost:
    "bg-transparent text-[#5C7488] hover:bg-[#EAF3FB]/60 hover:text-[#0F2A3F]",
  destructive:
    "bg-[#F92222]/[0.08] text-[#D14B4B] hover:bg-[#F92222]/[0.14] active:bg-[#F92222]/[0.2]",
};

export type ButtonSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-[12px]",
  md: "h-10 px-5 text-[13px]",
  lg: "h-12 px-6 text-[14px]",
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  pill = true,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2780C4] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer ${
        pill ? "rounded-full" : "rounded-[12px]"
      } ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
