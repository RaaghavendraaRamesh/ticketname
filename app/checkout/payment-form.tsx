"use client";

import { CreditCard, Landmark, LoaderCircle, Wallet } from "lucide-react";
import { useActionState } from "react";
import { pay, type FormState } from "@/app/actions";
import { FormError } from "@/components/messages";

const METHODS = [
  { value: "fpx", label: "FPX online banking", Icon: Landmark },
  { value: "card", label: "Credit or debit card", Icon: CreditCard },
  { value: "ewallet", label: "E-wallet", Icon: Wallet },
];

// Stands in for the time a real payment provider takes.
async function simulatePayment(state: FormState, form: FormData) {
  await new Promise((done) => setTimeout(done, 900));
  return pay(state, form);
}

export function PaymentForm({ type, listing, seat, price, total }: { type?: string; listing?: string; seat: Record<string, string | undefined>; price: number; total: string }) {
  const [state, action, pending] = useActionState(simulatePayment, null);

  return (
    <form action={action} className="mt-7 grid gap-4">
      {listing ? <input type="hidden" name="listing" value={listing} /> : <input type="hidden" name="type" value={type} />}
      {Object.entries(seat).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
      <input type="hidden" name="price" value={price} />
      <fieldset className="grid gap-2">
        <legend className="display mb-1 text-xl">Pay with</legend>
        <p className="mb-2 text-muted">Payment is simulated. No money moves, and no card or bank details are asked for.</p>
        {METHODS.map(({ value, label, Icon }, i) => (
          <label key={value} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-line px-4 font-semibold has-checked:border-accent">
            <Icon size={22} aria-hidden />
            <span className="grow">{label}</span>
            <input type="radio" name="method" value={value} defaultChecked={i === 0} className="size-5 accent-accent" />
          </label>
        ))}
      </fieldset>
      <FormError state={state} />
      <button disabled={pending} className="btn btn-primary min-h-14 text-lg">
        {pending ? <><LoaderCircle className="animate-spin" aria-hidden /> Processing payment…</> : `Pay ${total}`}
      </button>
    </form>
  );
}
