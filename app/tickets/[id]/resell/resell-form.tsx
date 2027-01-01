"use client";

import { useActionState, useState } from "react";
import { listTicket } from "@/app/actions";
import { FormError } from "@/components/messages";
import { rm } from "@/lib/format";

export function ResellForm({ ticketId, passId, faceValueSen }: { ticketId: string; passId: string; faceValueSen: number }) {
  const [state, action, pending] = useActionState(listTicket, null);
  const [price, setPrice] = useState((faceValueSen / 100).toFixed(2));

  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="ticket" value={ticketId} />
      <input type="hidden" name="pass" value={passId} />
      <div>
        <label htmlFor="price" className="label">Your price (RM)</label>
        <input
          id="price" name="price" type="number" inputMode="decimal" required
          min={1} max={faceValueSen / 100} step="0.01"
          value={price} onChange={(e) => setPrice(e.target.value)}
          aria-describedby="price-help"
          className="field text-2xl font-bold"
        />
        <p id="price-help" className="mt-2 text-muted">Up to face value, {rm(faceValueSen)}.</p>
      </div>
      <p className="rounded-2xl bg-wash p-5">
        While listed, your QR code will not work at the door. You can cancel any time before it sells. Once sold, your code stops working for good.
      </p>
      <FormError state={state} />
      <button disabled={pending} className="btn btn-primary min-h-14 text-lg">
        {pending ? "Listing…" : Number(price) > 0 ? `List for ${rm(Math.round(Number(price) * 100))}` : "List ticket"}
      </button>
    </form>
  );
}
