import { CalendarDays, MapPin } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/messages";
import { TitledPoster } from "@/components/poster";
import { ResetDemo } from "@/components/reset-demo";
import { rm, shortDate, time } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export default async function HomePage() {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("*, ticket_types(id, price_sen, capacity, sold, listings(id))")
    .eq("ticket_types.listings.status", "open")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at")
    .throwOnError();

  if (!events.length) {
    return (
      <EmptyState title="No upcoming events">
        <p className="mb-4">Load the demo events to get started.</p>
        <ResetDemo />
      </EmptyState>
    );
  }

  return (
    <>
      <h1 className="mb-5 text-3xl">Upcoming events</h1>
      <ul className="grid gap-8 md:grid-cols-2">
        {events.map((event) => {
          const types = event.ticket_types;
          const available = types.filter((type) => type.sold < type.capacity);
          const left = available.reduce((sum, type) => sum + type.capacity - type.sold, 0);
          const capacity = types.reduce((sum, type) => sum + type.capacity, 0);
          const resale = types.reduce((sum, type) => sum + type.listings.length, 0);
          const tag =
            left === 0 ? "Sold out"
            : left <= capacity / 10 ? `Only ${left} left`
            : resale ? `${resale} resale ${resale === 1 ? "ticket" : "tickets"}`
            : Date.now() - Date.parse(event.created_at) < WEEK ? "Just launched"
            : null;
          return (
            <li key={event.id}>
              <Link href={`/events/${event.id}`} className="group block rounded-2xl">
                <TitledPoster event={event} as="h2" />
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="text-muted">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <CalendarDays size={17} aria-hidden /> {shortDate(event.starts_at)}, {time(event.starts_at)}
                    </p>
                    <p className="mt-1 flex items-center gap-2"><MapPin size={17} aria-hidden className="shrink-0" /> {event.venue}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold">
                      {available.length ? `From ${rm(Math.min(...available.map((type) => type.price_sen)))}` : "Sold out"}
                    </p>
                    {tag && available.length > 0 && <p className="mt-1 text-sm font-bold text-accent">{tag}</p>}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
