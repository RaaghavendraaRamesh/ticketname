import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveRefresh } from "@/components/live-refresh";
import { SwitchPrompt } from "@/components/messages";
import { SoldBar, Stats } from "@/components/stats";
import { StatusBadge } from "@/components/status-badge";
import { count, longDate, rm, seatLabel, shortDate, time } from "@/lib/format";
import { createClient, getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Event dashboard" };

const ATTENDEE_LIMIT = 500;

export default async function EventDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getProfile();
  if (profile?.role !== "organiser") return <SwitchPrompt title="Organiser dashboard" roles={["organiser"]} />;

  const { id } = await params;
  const supabase = await createClient();
  const [{ data: event }, { data: stats }, { data: tickets }] = await Promise.all([
    supabase.from("events").select("*, ticket_types(*)").eq("id", id).eq("organiser_id", profile.id)
      .order("price_sen", { referencedTable: "ticket_types", ascending: false }).maybeSingle(),
    supabase.from("event_stats").select("*").eq("event_id", id).maybeSingle(),
    supabase.from("tickets").select("id, status, used_at, created_at, section, seat_row, seat_number, profiles(name), ticket_types(name), listings(id)")
      .eq("event_id", id).eq("listings.status", "sold").order("created_at", { ascending: false }).limit(ATTENDEE_LIMIT),
  ]);
  if (!event || !stats || !tickets) notFound();

  return (
    <>
      <LiveRefresh filter={`event_id=eq.${id}`} showStatus />
      <div className="mt-2 mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl">{event.title}</h1>
          <p className="mt-1 text-muted">{longDate(event.starts_at)}, {time(event.starts_at)}</p>
        </div>
        <Link href={`/dashboard/events/${id}/edit`} className="btn btn-quiet"><Pencil size={18} aria-hidden /> Edit</Link>
      </div>
      <Stats
        revenue={rm(stats.revenue_sen!)}
        items={[
          { label: `Sold of ${count(stats.capacity!)}`, value: count(stats.sold!) },
          { label: "Resold", value: count(stats.resold!) },
          { label: "Checked in", value: count(stats.checked_in!) },
        ]}
      />
      <p className="mt-2 text-sm text-muted">Revenue is ticket sales at face value. It leaves out service fees and money paid between fans.</p>

      <h2 className="mt-8 mb-3 text-2xl">Ticket types</h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {event.ticket_types.map((type) => (
          <li key={type.id}>
            <p className="mb-2 flex justify-between gap-3">
              <span className="font-bold">{type.name}, {rm(type.price_sen)}</span>
              <span className="whitespace-nowrap">{count(type.sold)} of {count(type.capacity)}</span>
            </p>
            <SoldBar sold={type.sold} capacity={type.capacity} />
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-2xl">Attendees</h2>
      {tickets.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-wash p-5 text-muted">No tickets sold yet. Attendees appear here as soon as someone buys.</p>
      ) : (
        <>
          <p className="mt-1 text-muted">Newest sales first{stats.sold! > ATTENDEE_LIMIT && `, showing the latest ${ATTENDEE_LIMIT}`}</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {tickets.map((ticket) => (
              <li key={ticket.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-bold">{ticket.profiles.name}</p>
                  <p className="text-sm text-muted">{ticket.ticket_types.name}{ticket.listings.length > 0 && ", bought on resale"}</p>
                  {ticket.section && <p className="text-sm text-muted">{seatLabel(ticket)}</p>}
                </div>
                <div className="text-right">
                  <StatusBadge status={ticket.status} />
                  <p className="mt-1 text-sm text-muted">
                    {ticket.used_at ? `In at ${time(ticket.used_at)}` : `Sold ${shortDate(ticket.created_at)}`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
