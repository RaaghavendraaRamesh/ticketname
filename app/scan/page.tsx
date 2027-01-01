import type { Metadata } from "next";
import { EmptyState, SwitchPrompt } from "@/components/messages";
import { shortDate } from "@/lib/format";
import { createClient, getProfile } from "@/lib/supabase/server";
import { Scanner } from "./scanner";

export const metadata: Metadata = { title: "Scanner" };

export default async function ScanPage() {
  const profile = await getProfile();
  if (!profile || profile.role === "fan") return <SwitchPrompt title="Who is scanning?" roles={["staff", "organiser"]} />;

  const supabase = await createClient();
  // Door staff scan for the organiser they work for. check_in() enforces the same rule.
  const { data: events } = await supabase
    .from("events")
    .select("id, title, starts_at")
    .eq("organiser_id", profile.organiser_id ?? profile.id)
    .order("starts_at")
    .throwOnError();
  if (!events.length) return <EmptyState title="No events to scan">Events you can check tickets for appear here.</EmptyState>;

  return <Scanner events={events.map(({ id, title, starts_at }) => ({ id, label: `${title}, ${shortDate(starts_at)}` }))} />;
}
