import { Armchair } from "lucide-react";
import Link from "next/link";
import { rm, shortDate } from "@/lib/format";
import { Poster } from "./poster";

export type EventSummary = {
  id: string;
  title: string;
  artist: string;
  venue: string;
  poster: string;
  starts_at: string;
  layout: string | null;
  lowestPrice: number | null; // null when sold out
  tag: string | null;
};

export const fromPrice = (event: EventSummary) => (event.lowestPrice === null ? "Sold out" : `From ${rm(event.lowestPrice)}`);

export function EventCard({ event }: { event: EventSummary }) {
  return (
    <Link href={`/events/${event.id}`} className="group block rounded-2xl">
      <div className="relative aspect-8/5 overflow-hidden rounded-2xl">
        <Poster art={event.poster} />
        {event.tag && <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-sm font-bold text-accent">{event.tag}</span>}
      </div>
      <h3 className="mt-3 text-lg leading-tight font-extrabold group-hover:text-accent">{event.title}</h3>
      <p className="mt-1 text-sm text-muted">{event.venue}</p>
      <p className="mt-1 text-sm font-semibold">{shortDate(event.starts_at)} · {fromPrice(event)}</p>
      {event.layout && <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-accent"><Armchair size={16} aria-hidden /> Choose your seat</p>}
    </Link>
  );
}
