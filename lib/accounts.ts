import type { SupabaseClient } from "@supabase/supabase-js";

export type Role = "fan" | "organiser" | "staff";

// The ids match the profiles created by reset_demo() in supabase/migrations.
export const ACCOUNTS = {
  ali: { id: "00000000-0000-4000-8000-000000000001", email: "ali@ticketname.example", name: "Ali", role: "fan", about: "Fan" },
  siti: { id: "00000000-0000-4000-8000-000000000002", email: "siti@ticketname.example", name: "Siti", role: "fan", about: "Fan" },
  organiser: { id: "00000000-0000-4000-8000-000000000003", email: "organiser@ticketname.example", name: "Organiser", role: "organiser", about: "Runs all three events" },
  staff: { id: "00000000-0000-4000-8000-000000000004", email: "staff@ticketname.example", name: "Door Staff", role: "staff", about: "Checks tickets at the door" },
} as const satisfies Record<string, { id: string; email: string; name: string; role: Role; about: string }>;

export type AccountKey = keyof typeof ACCOUNTS;

// Creates a demo login, or repairs it if its email or password has changed. Needs the secret key.
export async function ensureLogin(admin: SupabaseClient, { id, email }: { id: string; email: string }, password: string) {
  const login = { email, password, email_confirm: true };
  let { error } = await admin.auth.admin.updateUserById(id, login);
  if (error?.code === "user_not_found") ({ error } = await admin.auth.admin.createUser({ id, ...login }));
  if (error) throw error;
}
