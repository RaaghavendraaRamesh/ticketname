"use client";

import { useActionState } from "react";
import { cancelListing } from "@/app/actions";
import { FormError } from "@/components/messages";

export function CancelListing({ ticketId, passId }: { ticketId: string; passId: string }) {
  const [state, action, pending] = useActionState(cancelListing, null);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="ticket" value={ticketId} />
      <input type="hidden" name="pass" value={passId} />
      <FormError state={state} />
      <button disabled={pending} className="btn btn-quiet">{pending ? "Cancelling…" : "Cancel listing"}</button>
    </form>
  );
}
