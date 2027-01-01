import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { longDate, rm, seatLabel, time } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Payment successful" };

const METHOD_NAMES = { fpx: "FPX", card: "card", ewallet: "e-wallet" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("*, ticket_codes(id, tickets(section, seat_row, seat_number), ticket_types(name, events(title, starts_at, venue)))")
    .eq("id", id)
    .maybeSingle();
  if (!order?.ticket_codes) notFound();
  const { ticket_types: type, tickets: ticket, id: passId } = order.ticket_codes;

  return (
    <div className="mx-auto max-w-lg">
      <CircleCheck size={64} aria-hidden className="text-valid" />
      <h1 className="mt-4 text-3xl">Payment successful</h1>
      <p className="mt-2 text-lg">
        You paid {rm(order.total_sen)} by {METHOD_NAMES[order.payment_method]} (simulated). Your ticket is ready.
      </p>
      <div className="mt-6 rounded-2xl bg-wash p-5">
        <h2 className="text-xl">{type.events.title}</h2>
        <p className="mt-1 font-semibold">{type.name}{order.listing_id && " (resale)"}</p>
        {ticket?.section && <p className="font-semibold">{seatLabel(ticket)}</p>}
        <p className="mt-1">{longDate(type.events.starts_at)}, {time(type.events.starts_at)}</p>
        <p className="text-muted">{type.events.venue}</p>
      </div>
      {order.listing_id && <p className="mt-4">You have a new QR code. The seller’s old one no longer works.</p>}
      <Link href={`/tickets/${passId}`} className="btn btn-primary mt-6 min-h-14 w-full text-lg">View my ticket</Link>
    </div>
  );
}
