import type { Metadata } from "next";
import { SwitchPrompt } from "@/components/messages";
import { getProfile } from "@/lib/supabase/server";
import { EventForm } from "../event-form";

export const metadata: Metadata = { title: "New event" };

export default async function NewEventPage() {
  const profile = await getProfile();
  if (profile?.role !== "organiser") return <SwitchPrompt title="New event" roles={["organiser"]} />;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-5 text-3xl">New event</h1>
      <EventForm id={null} />
    </div>
  );
}
