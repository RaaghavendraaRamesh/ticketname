import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, SwitchPrompt } from "@/components/messages";
import { Poster } from "@/components/poster";
import { StatusBadge } from "@/components/status-badge";
import { seatLabel, shortDate, time } from "@/lib/format";
import { createClient, getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Tickets" };

export default async function TicketsPage() {
  const profile = await getProfile();
  if (profile?.role !== "fan") return <SwitchPrompt title="My Tickets" roles={["fan"]} />;

  const supabase = await createClient();
  const { data: passes } = await supabase
    .from("ticket_codes")
    .select("id, cancelled_at, tickets(status, section, seat_row, seat_number), ticket_types(name, events(title, venue, starts_at, poster))")
    .order("cancelled_at", { nullsFirst: true })
    .order("created_at", { ascending: false })
    .throwOnError();

  return (
    <>
      <h1 className="mb-5 text-3xl">My Tickets</h1>
      {passes.length === 0 ? (
        <EmptyState title="No tickets yet">
          <p className="mb-4">Tickets you buy appear here with their QR code.</p>
          <Link href="/" className="btn btn-primary">See events</Link>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {passes.map((pass) => {
            const { name, events: event } = pass.ticket_types;
            return (
              <li key={pass.id}>
                <Link href={`/tickets/${pass.id}`} className="flex overflow-hidden rounded-2xl border border-line hover:border-ink">
                  <div className={`w-24 shrink-0 ${pass.cancelled_at ? "grayscale" : ""}`}><Poster art={event.poster} /></div>
                  <div className="grid gap-1 p-4">
                    <p className="text-lg leading-tight font-extrabold">{event.title}</p>
                    <p className="text-sm">{shortDate(event.starts_at)}, {time(event.starts_at)}</p>
                    <p className="text-sm text-muted">{name}</p>
                    {pass.tickets?.section && <p className="text-sm font-semibold">{seatLabel(pass.tickets)}</p>}
                    <p className="mt-1"><StatusBadge status={pass.cancelled_at ? "cancelled" : pass.tickets!.status} /></p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
