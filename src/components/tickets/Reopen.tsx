"use client";
import { useState } from "react";
import { act } from "@/lib/deskClient";
import { errorMessage } from "@/lib/desk";
import { stamp } from "@/lib/workspace";

export function Reopen({ id, ticket }: { id: string; ticket?: string }) {
  const [date, setDate] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const followUp = Date.parse(date);
  return (
    <details className="detail">
      <summary className="text-link cursor-pointer">
        Reopen {ticket ? "ticket" : "enquiry"}
      </summary>
      <p>
        The current owner stays assigned. You take ownership only if unassigned. The customer will receive a reopening message.
      </p>
      {ticket && (
        <label>
          Next customer update · local time
          <input
            className="control"
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          {followUp > 0 && stamp(followUp)}
        </label>
      )}
      <button
        className="primary"
        disabled={busy || (!!ticket && !date)}
        onClick={async () => {
          if (ticket && !(followUp > Date.now()))
            return setError("Choose a future time.");
          setBusy(true);
          try {
            await act("reopen", id, { followUp });
          } catch (e) {
            setError(errorMessage(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        Reopen and notify customer
      </button>
      {error && <small role="alert">{error}</small>}
    </details>
  );
}
