"use client";

import { useState } from "react";
import { confirmAction, promptAction } from "@/components/ui/ConfirmDialog";
import { act, useDesk } from "@/lib/deskClient";
import { errorMessage, supportAdmin, type Chat } from "@/lib/desk";
import { updateTicket, type TicketItem } from "@/lib/ticketsStore";
import { log } from "@/lib/workspace";

export function TransferToAdmin({
  chat,
  ticket,
  disabled,
}: {
  chat?: Chat;
  ticket?: TicketItem;
  disabled?: boolean;
}) {
  const desk = useDesk();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const preview = desk.version === -1;
  const owner = chat?.owner ?? ticket?.owner ?? "";

  if (
    process.env.NEXT_PUBLIC_GLC_ADMIN === "1" ||
    desk.lead ||
    (!desk.agent && !preview) ||
    chat?.closed ||
    ticket?.stage === "closed" ||
    (!chat && !(preview && ticket && !ticket.creator))
  )
    return null;

  if (owner === supportAdmin)
    return (
      <small role="status" className="tag">
        {preview ? "Sample · " : ""}Assigned to Support Admin
      </small>
    );

  async function transfer() {
    const subject = ticket
      ? "ticket " + ticket.id + (chat ? " and its linked chat" : "")
      : "this chat";
    const reason=await promptAction({title:"Transfer summary",message:"Record the reason and what you’ve checked. Only support staff see this note.",inputLabel:"Reason and investigation",inputRequired:true,confirmLabel:"Review transfer"});
    if(!reason?.trim())return;
    const confirmed = await confirmAction(
      "Transfer " +
        subject +
        " to Support Admin (Support lead)?" +
        (owner ? " Current owner · " + owner + "." : "") +
        (preview ? " This sample change stays in this browser." : ""),
      "Transfer to admin",
      "Transfer",
    );
    if (!confirmed) return;
    setBusy(true);
    setError("");
    try {
      if (chat) {
        await act("assign", chat.id, {
          owner: supportAdmin,
          reason,
          previousOwner: owner,
        });
        setBusy(false);
        if (
          await confirmAction(
            "Notify the customer in chat that a support admin is now reviewing this enquiry?",
            "Update customer",
            "Send update",
          )
        ) {
          try {
            await act("reply", chat.id, {
              previousOwner: supportAdmin,
              text: "Your enquiry has been escalated to our support lead for further review. We’ll update you here shortly.",
            });
          } catch (replyErr) {
            setError(
              "Transferred to Support Admin, but customer update failed: " +
                errorMessage(replyErr),
            );
          }
        }
      } else if (preview && ticket) {
        const saved = updateTicket(ticket.id, (current) => {
          if ((current.owner || "") !== owner || current.stage === "closed")
            throw Error("Ticket changed. Check the current owner and status.");
          return {
            ...current,
            owner: supportAdmin,
            activityLog: log(current, "Assigned", supportAdmin+" · "+reason),
          };
        });
        if (!saved) throw Error("Unable to save sample transfer.");
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="secondary"
        disabled={busy || disabled || !!desk.error}
        onClick={transfer}
      >
        {busy ? "Transferring…" : "Transfer to admin"}
      </button>
      {error && <small role="alert">{error}</small>}
    </>
  );
}
