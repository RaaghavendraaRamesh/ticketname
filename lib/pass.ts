import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "./supabase/server";

// A pass is one code its holder has been given. The ticket itself is null once resold,
// because the seller is no longer allowed to see it.
export async function getPass(id: string) {
  const supabase = await createClient();
  const { data: pass } = await supabase
    .from("ticket_codes")
    .select("*, tickets(status, used_at, face_value_sen, section, seat_row, seat_number), ticket_types(name, events(title, artist, venue, starts_at, poster))")
    .eq("id", id)
    .maybeSingle();
  if (!pass) notFound();
  return { ...pass, status: pass.cancelled_at ? ("cancelled" as const) : pass.tickets!.status };
}
