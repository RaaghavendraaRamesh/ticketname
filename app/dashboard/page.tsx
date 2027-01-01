import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/live-refresh";
import { EmptyState, SwitchPrompt } from "@/components/messages";
import { SoldBar, Stats } from "@/components/stats";
import { count, rm, shortDate } from "@/lib/format";
import { createClient, getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const profile = await getProfile();
  if (profile?.role !== "organiser") return <SwitchPrompt title="Organiser dashboard" roles={["organiser"]} />;

  const supabase = await createClient();
  const [{ data: events }, { data: stats }] = await Promise.all([
    supabase.from("events").select("id, title, starts_at").eq("organiser_id", profile.id).order("starts_at").throwOnError(),
    supabase.from("event_stats").select("*").throwOnError(),
  ]);
  const total = (key: "sold" | "resold" | "checked_in" | "revenue_sen") => stats.reduce((sum, row) => sum + row[key]!, 0);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Dashboard</h1>
        <LiveRefresh showStatus />
      </div>
      <Stats
        revenue={rm(total("revenue_sen"))}
        items={[
          { label: "Tickets sold", value: count(total("sold")) },
          { label: "Resold", value: count(total("resold")) },
          { label: "Checked in", value: count(total("checked_in")) },
        ]}
      />
      <div className="mt-8 mb-4 flex items-center justify-between gap-3">
        <h2 className="text-2xl">Your events</h2>
        <Link href="/dashboard/events/new" className="btn btn-primary"><Plus size={20} aria-hidden /> New event</Link>
      </div>
      {events.length === 0 ? (
        <EmptyState title="No events yet">Create your first event to start selling tickets.</EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {events.map((event) => {
            const row = stats.find((stat) => stat.event_id === event.id)!;
            return (
              <li key={event.id}>
                <Link href={`/dashboard/events/${event.id}`} className="block rounded-2xl border border-line p-4 hover:border-ink">
                  <p className="text-lg font-extrabold">{event.title}</p>
                  <p className="text-sm text-muted">{shortDate(event.starts_at)}</p>
                  <p className="mt-3 mb-2 flex justify-between gap-3 font-semibold">
                    <span>{count(row.sold!)} of {count(row.capacity!)} sold</span>
                    <span>{rm(row.revenue_sen!)}</span>
                  </p>
                  <SoldBar sold={row.sold!} capacity={row.capacity!} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
