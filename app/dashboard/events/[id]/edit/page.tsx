import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SwitchPrompt } from "@/components/messages";
import { toDateInput } from "@/lib/format";
import { createClient, getProfile } from "@/lib/supabase/server";
import { EventForm } from "../../event-form";

export const metadata: Metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getProfile();
  if (profile?.role !== "organiser") return <SwitchPrompt title="Edit event" roles={["organiser"]} />;

  const { id } = await params;
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("*, ticket_types(*)")
    .eq("id", id)
    .eq("organiser_id", profile.id)
    .order("price_sen", { referencedTable: "ticket_types", ascending: false })
    .maybeSingle();
  if (!event) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-5 text-3xl">Edit event</h1>
      <EventForm
        id={id}
        initial={{
          title: event.title,
          artist: event.artist,
          venue: event.venue,
          description: event.description,
          poster: event.poster,
          category: event.category,
          layout: event.layout,
          startsAt: toDateInput(event.starts_at),
          types: event.ticket_types.map((type) => ({
            key: type.id,
            id: type.id,
            tier: type.tier ?? undefined,
            name: type.name,
            price: (type.price_sen / 100).toFixed(2),
            capacity: String(type.capacity),
            sold: type.sold,
          })),
        }}
      />
    </div>
  );
}
