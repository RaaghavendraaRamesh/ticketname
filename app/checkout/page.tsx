import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SwitchPrompt } from "@/components/messages";
import { longDate, rm, serviceFee, time } from "@/lib/format";
import { createClient, getProfile } from "@/lib/supabase/server";
import { PaymentForm } from "./payment-form";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ type?: string; listing?: string }> }) {
  const { type, listing } = await searchParams;
  const profile = await getProfile();
  if (profile?.role !== "fan") return <SwitchPrompt title="Who is buying?" roles={["fan"]} />;

  const item = listing ? await findListing(listing) : type ? await findType(type) : null;
  if (!item) notFound();
  const { event, price } = item;
  const fee = serviceFee(price);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-3xl">Checkout</h1>
      <section className="mt-5 rounded-2xl bg-wash p-5">
        <h2 className="text-xl">{event.title}</h2>
        <p className="mt-1">{longDate(event.starts_at)}, {time(event.starts_at)}</p>
        <p className="text-muted">{event.venue}</p>
        <dl className="mt-4 grid gap-2 border-t border-line pt-4">
          <Row label={`1 × ${item.name}${listing ? " (resale)" : ""}`} value={rm(price)} />
          <Row label="Service fee (5%)" value={rm(fee)} />
          <div className="mt-1 border-t border-line pt-3 text-xl font-extrabold">
            <Row label="Total" value={rm(price + fee)} />
          </div>
        </dl>
      </section>
      <PaymentForm type={type} listing={listing} price={price} total={rm(price + fee)} />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap tabular-nums">{value}</dd>
    </div>
  );
}

async function findType(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("ticket_types").select("name, price_sen, events(*)").eq("id", id).maybeSingle();
  return data && { name: data.name, price: data.price_sen, event: data.events };
}

async function findListing(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select("price_sen, ticket_types(name, events(*))")
    .eq("id", id)
    .eq("status", "open")
    .maybeSingle();
  return data && { name: data.ticket_types.name, price: data.price_sen, event: data.ticket_types.events };
}
