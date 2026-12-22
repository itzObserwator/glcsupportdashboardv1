"use client";

import React, { useEffect } from "react";
import gsap from "gsap";
import { EASE_OUT, prefersReducedMotion } from "@/lib/motion";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  maxWidthClass = "max-w-[768px]",
  children,
}: ModalProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    if (!prefersReducedMotion()) {
      gsap.fromTo(
        dialog,
        { autoAlpha: 0, y: 12, scale: 0.97 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.24,
          ease: EASE_OUT,
          clearProps: "transform,opacity,visibility",
        },
      );
    }
    return () => {
      gsap.killTweensOf(dialog);
      dialog.close();
    };
  }, [open]);
  return open ? (
    <dialog
      ref={ref}
      aria-label={title}
      className={maxWidthClass}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  ) : null;
}
