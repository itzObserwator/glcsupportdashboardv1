"use client";
import { useState, type ReactNode } from "react";
import { Modal } from "./ui/Modal";

export function MetricValues({
  label,
  values,
  note,
  children,
}: {
  label: string;
  values: [string, string][];
  note?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="metric-values">
      {children}
      {values.length > 0 && (
        <button
          type="button"
          className="metric-trigger"
          aria-label={"Values for " + label}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          Values
        </button>
      )}
      <Modal
        title={label}
        open={open}
        onClose={() => setOpen(false)}
        maxWidthClass="max-w-[420px]"
      >
        <div className="stack p-6">
          <div className="row between">
            <h2>{label}</h2>
            <button className="text-link" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <dl>
            {values.map(([key, value]) => (
              <div className="row between py-2 text-sm" key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {note && <small className="text-[#5c7488]">{note}</small>}
        </div>
      </Modal>
    </div>
  );
}
