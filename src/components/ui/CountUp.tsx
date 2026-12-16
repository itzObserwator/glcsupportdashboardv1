"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

interface CountUpProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  separator?: boolean;
  className?: string;
}

export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1.1,
  separator = true,
  className = "",
}: CountUpProps) {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const format = (num: number) => {
      const fixed = num.toFixed(decimals);
      if (!separator) return `${prefix}${fixed}${suffix}`;
      const [intPart, decPart] = fixed.split(".");
      const formattedInt = Number(intPart).toLocaleString("en-US");
      return `${prefix}${decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt}${suffix}`;
    };

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      el.textContent = format(value);
      return;
    }

    const counter = { val: 0 };
    el.textContent = format(0);

    const tween = gsap.to(counter, {
      val: value,
      duration,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = format(counter.val);
      },
    });

    return () => {
      tween.kill();
    };
  }, [value, decimals, prefix, suffix, duration, separator]);

  return (
    <span ref={spanRef} className={className}>
      {`${prefix}${value.toFixed(decimals)}${suffix}`}
    </span>
  );
}
