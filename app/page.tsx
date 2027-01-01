import { ArrowRight, Flame, MapPin, Rocket, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Carousel } from "@/components/carousel";
import { EventCard, fromPrice, type EventSummary } from "@/components/event-card";
import { EmptyState } from "@/components/messages";
import { Poster } from "@/components/poster";
import { ResetDemo } from "@/components/reset-demo";
import { CATEGORIES } from "@/lib/categories";
import { longDate, shortDate, time } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const { q = "", category } = await searchParams;
  const events = await upcomingEvents();

  if (!events.length) {
    return (
      <EmptyState title="No upcoming events">
        <p className="mb-4">Load the demo events to get started.</p>
        <ResetDemo />
      </EmptyState>
    );
  }

  const browsing = q.trim() !== "" || category !== undefined;
  return (
    <>
      {!browsing && <h1 className="sr-only">Upcoming events</h1>}
      {!browsing && <Featured events={events.toSorted((a, b) => b.capacity - a.capacity).slice(0, 5)} />}
      <form action="/" role="search" className={`flex gap-2 ${browsing ? "" : "mt-6"}`}>
        <label htmlFor="q" className="sr-only">Search events, artists or venues</label>
        <div className="relative grow">
          <Search size={20} aria-hidden className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input key={q} id="q" name="q" type="search" defaultValue={q} placeholder="Event, artist or venue" className="field pl-12" />
        </div>
        <button className="btn btn-primary">Search</button>
      </form>
      <nav aria-label="Categories" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {Object.entries(CATEGORIES).map(([key, { label, Icon }]) => (
          <Link
            key={key}
            href={`/?category=${key}`}
            aria-current={key === category ? "page" : undefined}
            className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-4 font-semibold ${key === category ? "border-accent bg-accent text-white" : "border-line hover:border-ink"}`}
          >
            <Icon size={19} aria-hidden /> {label}
          </Link>
        ))}
      </nav>
      {browsing ? <Results events={events} q={q.trim()} category={category} /> : <Landing events={events} />}
    </>
  );
}

type HomeEvent = Awaited<ReturnType<typeof upcomingEvents>>[number];

async function upcomingEvents() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("*, ticket_types(price_sen, capacity, sold, listings(id))")
    .eq("ticket_types.listings.status", "open")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at")
    .throwOnError();

  return data.map(({ ticket_types: types, ...event }) => {
    const available = types.filter((type) => type.sold < type.capacity);
    const capacity = types.reduce((sum, type) => sum + type.capacity, 0);
    const sold = types.reduce((sum, type) => sum + type.sold, 0);
    const resale = types.reduce((sum, type) => sum + type.listings.length, 0);
    const left = capacity - sold;
    const tag =
      left === 0 ? "Sold out"
      : left <= capacity / 10 ? `Only ${left} left`
      : sold >= capacity / 2 ? "Selling fast"
      : Date.now() - Date.parse(event.created_at) < WEEK ? "Just launched"
      : resale ? `${resale} resale ${resale === 1 ? "ticket" : "tickets"}`
      : null;
    return { ...event, tag, capacity, soldShare: sold / capacity, lowestPrice: available.length ? Math.min(...available.map((type) => type.price_sen)) : null };
  });
}

function Featured({ events }: { events: EventSummary[] }) {
  return (
    <Carousel label="Featured events">
      {events.map((event) => (
        <li key={event.id} className="w-[92%] shrink-0 snap-start md:w-full">
          <Link href={`/events/${event.id}`} className="relative block aspect-5/4 overflow-hidden rounded-3xl sm:aspect-5/2">
            <Poster art={event.poster} />
            <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/85 via-black/45 to-transparent p-5 text-white md:px-14 md:py-8">
              <h2 className="text-3xl leading-none md:text-5xl">{event.title}</h2>
              <p className="mt-2 font-semibold md:text-lg">{event.venue}</p>
              <p className="md:text-lg">{longDate(event.starts_at)}</p>
              <span className="btn mt-4 self-start bg-white text-ink">{fromPrice(event)} <ArrowRight size={18} aria-hidden /></span>
            </div>
          </Link>
        </li>
      ))}
    </Carousel>
  );
}

function Landing({ events }: { events: HomeEvent[] }) {
  const newest = events.toSorted((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  const hottest = events.toSorted((a, b) => b.soldShare - a.soldShare).slice(0, 8);
  const venues = [...new Set(events.map((event) => event.venue))].sort();
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-10">
      <div>
        <EventRow title="New launches" icon={<Rocket aria-hidden className="text-accent" />} events={newest} />
        <EventRow title="Hot right now" icon={<Flame aria-hidden className="text-accent" />} events={hottest} />
      </div>
      <section className="mt-10">
        <h2 className="text-2xl">Coming up</h2>
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {events.slice(0, 7).map((event) => {
            const [weekday, day, month] = shortDate(event.starts_at).replace(",", "").split(" ");
            return (
              <li key={event.id}>
                <Link href={`/events/${event.id}`} className="flex hover:bg-wash">
                  <span className="w-16 shrink-0 bg-wash py-3 text-center text-sm font-semibold">
                    {weekday}<span className="display block text-2xl leading-tight text-accent">{day}</span>{month}
                  </span>
                  <span className="p-3">
                    <span className="block leading-tight font-bold">{event.title}</span>
                    <span className="mt-1 block text-sm text-muted">{event.venue}</span>
                    <span className="block text-sm text-muted">{time(event.starts_at)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/?category=all" className="btn btn-quiet mt-3 w-full">See all {events.length} events</Link>
      </section>
      <section className="mt-10 lg:col-span-2">
        <h2 className="text-2xl">Browse by venue</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {venues.map((venue) => (
            <li key={venue}>
              <Link href={`/?q=${encodeURIComponent(venue)}`} className="flex min-h-11 items-center gap-2 rounded-xl bg-wash px-3 py-2 text-sm font-semibold hover:bg-line">
                <MapPin size={16} aria-hidden className="shrink-0 text-accent" /> {venue}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function EventRow({ title, icon, events }: { title: string; icon: ReactNode; events: HomeEvent[] }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 flex items-center gap-2 text-2xl">{icon} {title}</h2>
      <Carousel label={title}>
        {events.map((event) => <li key={event.id} className="w-64 shrink-0 snap-start"><EventCard event={event} /></li>)}
      </Carousel>
    </section>
  );
}

function Results({ events, q, category }: { events: HomeEvent[]; q: string; category?: string }) {
  const words = q.toLowerCase().split(/\s+/);
  const found = events.filter((event) => {
    const text = `${event.title} ${event.artist} ${event.venue}`.toLowerCase();
    return words.every((word) => text.includes(word)) && (!category || category === "all" || event.category === category);
  });
  const heading = q ? `Results for “${q}”` : (CATEGORIES[category as keyof typeof CATEGORIES]?.label ?? "All events");
  return (
    <>
      <div className="mt-7 mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-3xl">{heading}</h1>
        <Link href="/" className="flex min-h-11 items-center font-bold text-accent">Back to home</Link>
      </div>
      {found.length === 0 ? (
        <EmptyState title="Nothing found">
          <p className="mb-4">Try a shorter search, or look through every event.</p>
          <Link href="/?category=all" className="btn btn-primary">See all events</Link>
        </EmptyState>
      ) : (
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {found.map((event) => <li key={event.id}><EventCard event={event} /></li>)}
        </ul>
      )}
    </>
  );
}
