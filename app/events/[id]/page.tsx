import { CalendarDays, MapPin, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TitledPoster } from "@/components/poster";
import { count, longDate, rm, time } from "@/lib/format";
import { createClient, getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Event" };

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [supabase, profile] = await Promise.all([createClient(), getProfile()]);
  const { data: event } = await supabase
    .from("events")
    .select("*, ticket_types(*, listings(id, ticket_id, price_sen, face_value_sen))")
    .eq("id", id)
    .eq("ticket_types.listings.status", "open")
    .order("price_sen", { referencedTable: "ticket_types", ascending: false })
    .maybeSingle();
  if (!event) notFound();

  const { data: mine } = profile
    ? await supabase.from("tickets").select("id").eq("event_id", id).eq("owner_id", profile.id).eq("status", "listed")
    : { data: null };
  const myListed = new Set(mine?.map((ticket) => ticket.id));

  const onSale = Date.parse(event.starts_at) > Date.now();
  const listings = event.ticket_types
    .flatMap((type) => type.listings.map((listing) => ({ ...listing, typeName: type.name })))
    .sort((a, b) => a.price_sen - b.price_sen);

  return (
    <div className="md:grid md:grid-cols-2 md:gap-10">
      <div>
        <TitledPoster event={event} as="h1" />
        <div className="mt-5 grid gap-3">
          <p className="flex gap-3"><CalendarDays aria-hidden className="shrink-0 text-accent" /><span><b>{longDate(event.starts_at)}</b><br />{time(event.starts_at)}, Malaysia time</span></p>
          <p className="flex gap-3"><MapPin aria-hidden className="shrink-0 text-accent" /><b>{event.venue}</b></p>
        </div>
        <p className="mt-5 leading-relaxed whitespace-pre-line">{event.description}</p>
      </div>

      <div className="mt-8 md:mt-0">
        <h2 className="text-2xl">Tickets</h2>
        {!onSale && <p className="mt-2 font-semibold">Sales have closed for this event.</p>}
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {event.ticket_types.map((type) => {
            const left = type.capacity - type.sold;
            const low = left <= type.capacity / 10;
            return (
              <li key={type.id} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-bold">{type.name}</p>
                  <p className="text-lg">{rm(type.price_sen)}</p>
                  {left > 0 && (
                    <p className={`text-sm ${low ? "font-bold text-warn" : "text-muted"}`}>{low ? "Only " : ""}{count(left)} left</p>
                  )}
                </div>
                {left === 0 ? (
                  <span className="px-2 font-bold text-invalid">Sold out</span>
                ) : (
                  onSale && <Link href={`/checkout?type=${type.id}`} aria-label={`Buy ${type.name}`} className="btn btn-primary">Buy</Link>
                )}
              </li>
            );
          })}
        </ul>

        <section className="mt-9">
          <h2 className="text-2xl">Resale tickets</h2>
          <p className="mt-2 flex gap-2.5 text-muted">
            <ShieldCheck size={22} aria-hidden className="shrink-0 text-accent" />
            Bought on TicketName and never above face value. You get a new QR code and the seller’s stops working.
          </p>
          {listings.length === 0 || !onSale ? (
            <p className="mt-4 rounded-2xl bg-wash p-5 text-muted">No resale tickets right now. They appear here when a fan lists one.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {listings.map((listing) => (
                <li key={listing.id} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="font-bold">{listing.typeName}</p>
                    <p className="text-lg">{rm(listing.price_sen)}</p>
                    <p className="text-sm text-muted">
                      {listing.price_sen < listing.face_value_sen ? `Face value ${rm(listing.face_value_sen)}` : "At face value"}
                    </p>
                  </div>
                  {myListed.has(listing.ticket_id) ? (
                    <span className="font-bold">Your listing</span>
                  ) : (
                    <Link href={`/checkout?listing=${listing.id}`} aria-label={`Buy resale ${listing.typeName}`} className="btn btn-primary">Buy</Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
