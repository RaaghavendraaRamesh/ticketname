"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { ACCOUNTS, ensureLogin, type AccountKey } from "@/lib/accounts";
import type { Database } from "@/lib/database.types";
import { fromDateInput } from "@/lib/format";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export type FormState = { error: string } | null;

const CONSTRAINT_MESSAGES: Record<string, string> = {
  price_within_face_value: "The price cannot be above face value.",
  listings_price_sen_check: "The lowest price is RM 1.00.",
  ticket_types_price_sen_check: "Ticket prices must be between RM 1 and RM 100,000.",
  ticket_types_capacity_check: "Capacity must be between 1 and 100,000.",
  sold_within_capacity: "Capacity cannot be lower than the number of tickets already sold.",
};

// P0001 errors are written for users in the database functions.
function message(error: PostgrestError) {
  if (error.code === "P0001") return error.message;
  const constraint = Object.keys(CONSTRAINT_MESSAGES).find((name) => error.message.includes(name));
  if (constraint) return CONSTRAINT_MESSAGES[constraint];
  console.error(error);
  return "Something went wrong. Nothing was changed, so you can try again.";
}

export async function switchAccount(key: AccountKey): Promise<FormState> {
  const supabase = await createClient();
  const password = process.env.DEMO_PASSWORD!;
  const signIn = () => supabase.auth.signInWithPassword({ email: ACCOUNTS[key].email, password });
  try {
    let { error } = await signIn();
    if (error?.code === "invalid_credentials") {
      await ensureLogin(createAdminClient(), ACCOUNTS[key], password);
      ({ error } = await signIn());
    }
    if (error) throw error;
    return null;
  } catch (error) {
    console.error(error);
    return { error: "Could not switch account. Wait a minute and try again." };
  }
}

export async function resetDemo(): Promise<FormState> {
  const { error } = await createAdminClient().rpc("reset_demo");
  if (!error) return null;
  console.error(error);
  return { error: "Could not reset the demo. Check the Supabase settings and try again." };
}

export async function pay(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const method = form.get("method") as Database["public"]["Enums"]["payment_method"];
  const listing = form.get("listing");
  const { data, error } = listing
    ? await supabase.rpc("buy_listing", { p_listing_id: String(listing), p_payment_method: method })
    : await supabase.rpc("buy_ticket", {
        p_ticket_type_id: String(form.get("type")),
        p_price_sen: Number(form.get("price")),
        p_payment_method: method,
        ...(form.get("section") && {
          p_section: String(form.get("section")),
          p_row: Number(form.get("row")),
          p_seat: Number(form.get("seat")),
        }),
      });
  if (error) return { error: message(error) };
  redirect(`/orders/${data}`);
}

// Seats already sold in one section, as "row-seat".
export async function takenSeats(eventId: string, section: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("taken_seats", { p_event_id: eventId, p_section: section }).throwOnError();
  return data.map((seat) => `${seat.seat_row}-${seat.seat_number}`);
}

export async function listTicket(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("list_ticket", {
    p_ticket_id: String(form.get("ticket")),
    p_price_sen: Math.round(Number(form.get("price")) * 100),
  });
  if (error) return { error: message(error) };
  redirect(`/tickets/${form.get("pass")}`);
}

export async function cancelListing(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_listing", { p_ticket_id: String(form.get("ticket")) });
  if (error) return { error: message(error) };
  redirect(`/tickets/${form.get("pass")}`);
}

export type ScanResult = {
  result: "valid" | "used" | "listed" | "resold" | "cancelled" | "wrong_event" | "not_found" | "error";
  used_at?: string;
  name?: string;
  ticket_type?: string;
  section?: string;
  seat_row?: number;
  seat_number?: number;
  error?: string;
};

export async function checkIn(eventId: string, code: string): Promise<ScanResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_in", { p_event_id: eventId, p_code: code });
  return error ? { result: "error", error: message(error) } : (data as ScanResult);
}

export type EventInput = {
  title: string;
  artist: string;
  venue: string;
  description: string;
  poster: string;
  category: string;
  startsAt: string;
  layout: string | null; // fixed once the event exists
  types: { id?: string; tier?: number; name: string; price: string; capacity: string }[];
};

export async function saveEvent(id: string | null, { startsAt, types, ...event }: EventInput): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_event", {
    p_event_id: id as string, // null creates a new event
    p_event: { ...event, starts_at: fromDateInput(startsAt) },
    p_types: types.map((type) => ({
      id: type.id,
      tier: type.tier,
      name: type.name,
      price_sen: Math.round(Number(type.price) * 100),
      capacity: Number(type.capacity),
    })),
  });
  if (error) return { error: message(error) };
  redirect(`/dashboard/events/${data}`);
}
