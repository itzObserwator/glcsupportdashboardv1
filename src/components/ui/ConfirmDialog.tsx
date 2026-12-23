"use client";

import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { Modal } from "./Modal";

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
  inputRequired?: boolean;
};

type Request = {
  options: ConfirmOptions;
  resolve: (value: string | boolean | null) => void;
};

const listeners = new Set<(req: Request | null) => void>();
let current: Request | null = null;

function setRequest(req: Request | null) {
  current = req;
  listeners.forEach((fn) => fn(current));
}

export function confirmAction(
  message: string,
  title = "Confirm action",
  confirmLabel = "Confirm",
  destructive = false,
): Promise<boolean> {
  return new Promise((resolve) => {
    setRequest({
      options: { title, message, confirmLabel, destructive },
      resolve: (v) => resolve(v === true),
    });
  });
}

export function promptAction(
  options: ConfirmOptions,
): Promise<string | null> {
  return new Promise((resolve) => {
    setRequest({
      options: { ...options, inputLabel: options.inputLabel || "Details" },
      resolve: (v) => resolve(typeof v === "string" ? v : null),
    });
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

const serverNull = () => null;
const getCurrent = () => current;
export function ConfirmHost() {
  const req = useSyncExternalStore(
    subscribe,
    getCurrent,
    serverNull,
  );
  if (!req) return null;
  return <DialogBody key={req.options.title + req.options.message} req={req} />;
}

function DialogBody({ req }: { req: Request }) {
  const { options, resolve } = req;
  const [value, setValue] = useState("");
  const isPrompt = options.inputLabel !== undefined;
  const close = (result: string | boolean | null) => {
    setRequest(null);
    resolve(result);
  };
  return (
    <Modal
      open
      title={options.title}
      onClose={() => close(isPrompt ? null : false)}
      maxWidthClass="max-w-[440px]"
    >
      <form
        className="stack p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (isPrompt) {
            if (options.inputRequired && !value.trim()) return;
            close(value.trim());
          } else {
            close(true);
          }
        }}
      >
        <div className="row between">
          <h2 className="section-title">{options.title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => close(isPrompt ? null : false)}
            className="grid size-8 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={16} />
          </button>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#455f76]">
          {options.message}
        </p>
        {isPrompt && (
          <label>
            {options.inputLabel}
            <input
              className="control"
              autoFocus
              required={options.inputRequired}
              placeholder={options.inputPlaceholder}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
        )}
        <div className="row justify-end pt-1">
          <button
            type="button"
            className="secondary"
            onClick={() => close(isPrompt ? null : false)}
          >
            {options.cancelLabel || "Cancel"}
          </button>
          <button
            type="submit"
            className={
              options.destructive
                ? "inline-flex items-center justify-center rounded-full bg-[#b42318] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#912018]"
                : "primary"
            }
            disabled={isPrompt && options.inputRequired && !value.trim()}
          >
            {options.confirmLabel || "Confirm"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
