"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { EASE_OUT, prefersReducedMotion } from "@/lib/motion";

type Props = ComponentPropsWithoutRef<"button"> & {
  label: string;
  metric: "opened" | "solved";
  count: number;
  detail?: string;
};

export function ChartMark({
  label,
  metric,
  count,
  detail,
  onFocus,
  ...props
}: Props) {
  const cell = useRef<HTMLButtonElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const [visible, show] = useState(false);
  const tickets =
    count === 1 ? "1 ticket" : count.toLocaleString("en-IN") + " tickets";

  useLayoutEffect(() => {
    const button = cell.current;
    const popup = tooltip.current;
    if (!visible || !button || !popup) return;
    const panel = button.closest(".heatmap-scroll");
    const position = () => {
      const box = button.getBoundingClientRect();
      const bounds = panel?.getBoundingClientRect();
      const center = box.left + box.width / 2;
      const tip = popup;
      if (
        (bounds && (center < bounds.left || center > bounds.right)) ||
        box.bottom < 0 ||
        box.top > window.innerHeight
      ) {
        show(false);
        return;
      }
      const left = Math.min(
        window.innerWidth - tip.offsetWidth - 8,
        Math.max(8, center - tip.offsetWidth / 2),
      );
      const below = box.top < tip.offsetHeight + 88;
      tip.style.left = left + "px";
      tip.style.top =
        (below ? box.bottom + 8 : box.top - tip.offsetHeight - 8) + "px";
      tip.style.setProperty("--arrow", center - left + "px");
      tip.dataset.side = below ? "bottom" : "top";
    };
    position();
    const tween = prefersReducedMotion()
      ? null
      : gsap.fromTo(
          popup,
          { autoAlpha: 0, scale: 0.94, y: popup.dataset.side === "bottom" ? -4 : 4 },
          {
            autoAlpha: 1,
            scale: 1,
            y: 0,
            duration: 0.16,
            ease: EASE_OUT,
            clearProps: "transform,opacity,visibility",
          },
        );
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") show(false);
    };
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    window.addEventListener("keydown", dismiss);
    return () => {
      tween?.kill();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("keydown", dismiss);
    };
  }, [visible, label, count, detail]);

  return (
    <>
      <button
        {...props}
        ref={cell}
        aria-label={
          label +
          " · " +
          tickets +
          " " +
          metric +
          (detail ? " · " + detail : "")
        }
        type="button"
        onClick={props.onClick ?? (() => show(true))}
        onMouseEnter={() => show(true)}
        onMouseLeave={() => show(false)}
        onFocus={(event) => {
          onFocus?.(event);
          if (event.currentTarget.matches(":focus-visible")) show(true);
        }}
        onBlur={() => show(false)}
      />
      {visible &&
        createPortal(
          <div ref={tooltip} className="chart-tooltip" role="tooltip">
            <span>{label}</span>
            <strong>
              {tickets} {metric}
            </strong>
            {detail && <span>{detail}</span>}
          </div>,
          document.body,
        )}
    </>
  );
}
