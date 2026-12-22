"use client";

import gsap from "gsap";

export const EASE_OUT = "power3.out";
export const EASE_CRISP = "power2.out";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Staggers a crisp fade + rise entrance on matching elements inside a container.
 */
export function animateStagger(
  container: Element,
  selector: string,
  options: {
    y?: number;
    duration?: number;
    stagger?: number | gsap.StaggerVars;
    delay?: number;
    scale?: number;
  } = {},
) {
  const targets = container.querySelectorAll(selector);
  if (!targets.length) return;
  gsap.fromTo(
    targets,
    {
      autoAlpha: 0,
      y: options.y ?? 12,
      ...(options.scale !== undefined ? { scale: options.scale } : {}),
    },
    {
      autoAlpha: 1,
      y: 0,
      ...(options.scale !== undefined ? { scale: 1 } : {}),
      duration: options.duration ?? 0.42,
      delay: options.delay ?? 0,
      stagger: options.stagger ?? 0.055,
      ease: EASE_OUT,
      clearProps: "transform,opacity,visibility",
    },
  );
}

/**
 * Animates vertical bars growing upward from their baseline.
 */
export function animateBarsY(
  container: Element,
  selector: string,
  delay = 0.08,
) {
  const bars = container.querySelectorAll(selector);
  if (!bars.length) return;
  gsap.fromTo(
    bars,
    { scaleY: 0, transformOrigin: "bottom center" },
    {
      scaleY: 1,
      duration: 0.48,
      delay,
      stagger: { amount: 0.22, from: "start" },
      ease: EASE_OUT,
      clearProps: "transform",
    },
  );
}

/**
 * Animates horizontal bars growing outward from their left edge.
 */
export function animateBarsX(
  container: Element,
  selector: string,
  delay = 0.12,
) {
  const bars = container.querySelectorAll(selector);
  if (!bars.length) return;
  gsap.fromTo(
    bars,
    { scaleX: 0, transformOrigin: "left center" },
    {
      scaleX: 1,
      duration: 0.52,
      delay,
      stagger: { amount: 0.2, from: "start" },
      ease: EASE_OUT,
      clearProps: "transform",
    },
  );
}

/**
 * Smoothly counts a numeric DOM node up to its target value with en-IN formatting.
 */
export function animateNumber(
  el: HTMLElement | null,
  target: number,
  options: { decimals?: number; suffix?: string; duration?: number } = {},
) {
  if (!el || !Number.isFinite(target)) return;
  const { decimals = 0, suffix = "", duration = 0.65 } = options;
  const format = (v: number) =>
    decimals > 0
      ? v.toFixed(decimals) + suffix
      : Math.round(v).toLocaleString("en-IN") + suffix;
  if (prefersReducedMotion()) {
    el.textContent = format(target);
    return;
  }
  const proxy = { value: 0 };
  gsap.to(proxy, {
    value: target,
    duration,
    ease: EASE_CRISP,
    onUpdate: () => {
      el.textContent = format(proxy.value);
    },
    onComplete: () => {
      el.textContent = format(target);
    },
  });
}
