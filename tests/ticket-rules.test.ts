// Runs against the local Supabase started by `npm run db:start`.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { ACCOUNTS, ensureLogin } from "@/lib/accounts";
import { drawLayout, LAYOUTS, type LayoutKey } from "@/lib/layouts";

process.loadEnvFile(".env.local");
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const PASSWORD = process.env.DEMO_PASSWORD!;
if (!/127\.0\.0\.1|localhost/.test(URL)) throw new Error("These tests wipe the database, so they only run locally.");

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL, process.env.SUPABASE_SECRET_KEY!, noSession);
const anon = createClient(URL, PUBLISHABLE_KEY, noSession);

const RIVAL = { id: "00000000-0000-4000-8000-0000000000f1", email: "rival@ticketname.example" };
const LORONG = "00000000-0000-4000-8000-0000000000a1";
const WAU = "00000000-0000-4000-8000-0000000000a3";

let ali: SupabaseClient, siti: SupabaseClient, organiser: SupabaseClient, staff: SupabaseClient, rival: SupabaseClient;

async function signIn(email: string) {
  const client = createClient(URL, PUBLISHABLE_KEY, noSession);
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  return client;
}

async function must<T>(query: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

const typeNamed = (name: string) =>
  must(admin.from("ticket_types").select("*").eq("name", name).single());

async function buy(client: SupabaseClient, typeName = "Stalls") {
  const type = await typeNamed(typeName);
  const order = await must(
    client.rpc("buy_ticket", { p_ticket_type_id: type.id, p_price_sen: type.price_sen, p_payment_method: "fpx" }),
  );
  return pass(client, order);
}

const pass = (client: SupabaseClient, order: string) =>
  must(client.from("ticket_codes").select("id, code, ticket_id").eq("order_id", order).single());
const list = (client: SupabaseClient, ticket: string, sen: number) =>
  client.rpc("list_ticket", { p_ticket_id: ticket, p_price_sen: sen });
const buyListing = (client: SupabaseClient, listing: string) =>
  client.rpc("buy_listing", { p_listing_id: listing, p_payment_method: "card" });
const checkIn = (client: SupabaseClient, code: string, event = WAU) =>
  must(client.rpc("check_in", { p_event_id: event, p_code: code }));
const statusOf = async (ticket: string) =>
  (await must(admin.from("tickets").select("status").eq("id", ticket).single())).status;

beforeAll(async () => {
  [ali, siti, organiser, staff, rival] = await Promise.all(
    [ACCOUNTS.ali, ACCOUNTS.siti, ACCOUNTS.organiser, ACCOUNTS.staff, RIVAL].map(async (account) => {
      await ensureLogin(admin, account, PASSWORD);
      return signIn(account.email);
    }),
  );
});

beforeEach(async () => {
  const { error } = await admin.rpc("reset_demo");
  if (error) throw error;
  await must(admin.from("profiles").insert({ id: RIVAL.id, name: "Rival Organiser", role: "organiser" }).select());
});

describe("buying", () => {
  test("issues an active ticket with a random code and a 5% fee", async () => {
    const type = await typeNamed("Stalls");
    const orderId = await must(
      ali.rpc("buy_ticket", { p_ticket_type_id: type.id, p_price_sen: type.price_sen, p_payment_method: "fpx" }),
    );
    const order = await must(ali.from("orders").select("*").eq("id", orderId).single());
    expect(order).toMatchObject({ subtotal_sen: 9500, fee_sen: 475, total_sen: 9975 });
    const { code, ticket_id } = await pass(ali, orderId);
    expect(code).toMatch(/^[0-9a-f]{32}$/);
    expect(await statusOf(ticket_id)).toBe("active");
  });

  test("simultaneous buyers can never exceed capacity", async () => {
    const type = await typeNamed("Floor standing"); // 96 of 100 sold
    const args = { p_ticket_type_id: type.id, p_price_sen: type.price_sen, p_payment_method: "fpx" };
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? ali : siti).rpc("buy_ticket", args)));

    expect(results.filter((r) => !r.error)).toHaveLength(4);
    for (const r of results) if (r.error) expect(r.error.message).toContain("Sold out");
    expect((await typeNamed("Floor standing")).sold).toBe(100);
    const { count } = await admin.from("tickets").select("*", { count: "exact", head: true }).eq("ticket_type_id", type.id);
    expect(count).toBe(100);
  });

  test("capacity holds even against a direct write with full access", async () => {
    const { error } = await admin.from("ticket_types").update({ sold: 101 }).eq("name", "Floor standing");
    expect(error?.message).toContain("sold_within_capacity");
  });

  test("a changed price is refused instead of charged", async () => {
    const type = await typeNamed("Stalls");
    const { error } = await ali.rpc("buy_ticket", { p_ticket_type_id: type.id, p_price_sen: 100, p_payment_method: "fpx" });
    expect(error?.message).toContain("price has changed");
  });

  test("nothing can be bought or listed once the event has started", async () => {
    const { ticket_id } = await buy(ali);
    await must(admin.from("events").update({ starts_at: new Date(0).toISOString() }).eq("id", WAU).select());
    await expect(buy(siti)).rejects.toThrow("Sales have closed");
    expect((await list(ali, ticket_id, 9500)).error?.message).toContain("Sales have closed");
  });
});

describe("reselling", () => {
  test("above face value is rejected by the database", async () => {
    const { ticket_id } = await buy(ali);
    expect((await list(ali, ticket_id, 9501)).error?.message).toContain("price_within_face_value");
    expect(await statusOf(ticket_id)).toBe("active");

    // A forged face value fails too, even with full access.
    const ticket = await must(admin.from("tickets").select("*").eq("id", ticket_id).single());
    const { error } = await admin.from("listings").insert({
      ticket_id, ticket_type_id: ticket.ticket_type_id, seller_id: ACCOUNTS.ali.id, face_value_sen: 99900, price_sen: 99900,
    });
    expect(error?.code).toBe("23503");
  });

  test("resale swaps owner and code and closes the listing", async () => {
    const old = await buy(ali);
    const listing = await must(list(ali, old.ticket_id, 9500));
    expect(await statusOf(old.ticket_id)).toBe("listed");

    const fresh = await pass(siti, await must(buyListing(siti, listing)));
    expect(fresh.ticket_id).toBe(old.ticket_id);
    expect(fresh.code).not.toBe(old.code);

    const ticket = await must(admin.from("tickets").select("owner_id, status").eq("id", old.ticket_id).single());
    expect(ticket).toEqual({ owner_id: ACCOUNTS.siti.id, status: "active" });
    expect((await must(admin.from("listings").select("status").eq("id", listing).single())).status).toBe("sold");
    expect((await typeNamed("Stalls")).sold).toBe(1); // resale does not use extra capacity
  });

  test("two people buying one listing at once: exactly one succeeds", async () => {
    await must(admin.from("profiles").update({ role: "fan" }).eq("id", RIVAL.id).select());
    for (let round = 0; round < 10; round++) {
      const { ticket_id } = await buy(ali);
      const listing = await must(list(ali, ticket_id, 9000));
      const results = await Promise.all([siti, rival, siti, rival].map((c) => buyListing(c, listing)));

      expect(results.filter((r) => !r.error)).toHaveLength(1);
      for (const r of results) if (r.error) expect(r.error.message).toContain("no longer available");
      const { data: live } = await admin.from("ticket_codes").select("id").eq("ticket_id", ticket_id).is("cancelled_at", null);
      expect(live).toHaveLength(1);
    }
  });

  test("cancelling while someone buys: exactly one side wins", async () => {
    for (let round = 0; round < 10; round++) {
      const { ticket_id } = await buy(ali);
      const listing = await must(list(ali, ticket_id, 9000));
      const [bought, cancelled] = await Promise.all([
        buyListing(siti, listing),
        ali.rpc("cancel_listing", { p_ticket_id: ticket_id }),
      ]);
      expect([bought.error, cancelled.error].filter(Boolean)).toHaveLength(1);
      expect(await statusOf(ticket_id)).toBe("active");
    }
  });

  test("only the owner can list, and only once", async () => {
    const { ticket_id } = await buy(ali);
    expect((await list(siti, ticket_id, 9000)).error?.message).toContain("not yours");
    await must(list(ali, ticket_id, 9000));
    expect((await list(ali, ticket_id, 9000)).error?.message).toContain("Only an active ticket");
    expect((await siti.rpc("cancel_listing", { p_ticket_id: ticket_id })).error).not.toBeNull();
  });

  test("a seller cannot buy their own listing", async () => {
    const { ticket_id } = await buy(ali);
    const listing = await must(list(ali, ticket_id, 9000));
    expect((await buyListing(ali, listing)).error?.message).toContain("your own listing");
  });

  test("a used ticket cannot be listed", async () => {
    const { ticket_id, code } = await buy(ali);
    await checkIn(staff, code);
    expect((await list(ali, ticket_id, 9000)).error?.message).toContain("Only an active ticket");
  });
});

describe("check-in", () => {
  test("valid once, then already used with the first scan time", async () => {
    const { code } = await buy(ali);
    expect(await checkIn(staff, code)).toEqual({ result: "valid", name: "Ali", ticket_type: "Stalls" });
    const second = await checkIn(staff, code);
    expect(second.result).toBe("used");
    expect(Math.abs(Date.now() - Date.parse(second.used_at))).toBeLessThan(10_000);
    expect((await checkIn(organiser, code)).used_at).toBe(second.used_at);
  });

  test("ten simultaneous scans of one code let one person in", async () => {
    const { code } = await buy(ali);
    const results = await Promise.all(Array.from({ length: 10 }, () => checkIn(staff, code)));
    expect(results.filter((r) => r.result === "valid")).toHaveLength(1);
    expect(results.filter((r) => r.result === "used")).toHaveLength(9);
  });

  test("a listed ticket is refused until the listing is cancelled", async () => {
    const { code, ticket_id } = await buy(ali);
    await must(list(ali, ticket_id, 9500));
    expect((await checkIn(staff, code)).result).toBe("listed");
    expect((await ali.rpc("cancel_listing", { p_ticket_id: ticket_id })).error).toBeNull();
    expect((await checkIn(staff, code)).result).toBe("valid");
  });

  test("after resale the old code is refused and the new one works", async () => {
    const old = await buy(ali);
    const fresh = await pass(siti, await must(buyListing(siti, await must(list(ali, old.ticket_id, 9500)))));
    expect((await checkIn(staff, old.code)).result).toBe("resold");
    expect((await checkIn(staff, fresh.code)).result).toBe("valid");
    expect((await checkIn(staff, old.code)).result).toBe("resold");
  });

  test("unknown, wrong-event and cancelled tickets are refused", async () => {
    const { code, ticket_id } = await buy(ali);
    expect((await checkIn(staff, "not-a-code")).result).toBe("not_found");
    expect((await checkIn(staff, code, LORONG)).result).toBe("wrong_event");
    await must(admin.from("tickets").update({ status: "cancelled" }).eq("id", ticket_id).select());
    expect((await checkIn(staff, code)).result).toBe("cancelled");
  });

  test("typed codes may contain capitals, spaces and dashes", async () => {
    const { code } = await buy(ali);
    const typed = ` ${code.toUpperCase().replace(/(.{4})/g, "$1-")} `;
    expect((await checkIn(staff, typed)).result).toBe("valid");
  });

  test("fans, other organisers and signed-out visitors cannot check in", async () => {
    const { code } = await buy(ali);
    for (const client of [ali, rival, anon]) await expect(checkIn(client, code)).rejects.toThrow();
    expect((await checkIn(organiser, code)).result).toBe("valid");
  });
});

describe("access", () => {
  test("fans see only their own tickets, codes and orders", async () => {
    await buy(ali);
    for (const table of ["tickets", "ticket_codes", "orders"]) {
      expect(await must(ali.from(table).select("id")), table).toHaveLength(1);
      expect(await must(siti.from(table).select("id")), table).toHaveLength(0);
      expect((await anon.from(table).select("id")).error, table).not.toBeNull();
    }
    expect(await must(siti.from("profiles").select("name"))).toEqual([{ name: "Siti" }]);
  });

  test("a seller loses sight of the ticket but keeps their cancelled code", async () => {
    const old = await buy(ali);
    await must(buyListing(siti, await must(list(ali, old.ticket_id, 9500))));
    expect(await must(ali.from("tickets").select("id"))).toHaveLength(0);
    const codes = await must(ali.from("ticket_codes").select("code, cancelled_at"));
    expect(codes).toEqual([{ code: old.code, cancelled_at: expect.any(String) }]);
  });

  test("organisers never see codes, and door staff cannot browse tickets", async () => {
    expect(await must(organiser.from("ticket_codes").select("id"))).toHaveLength(0);
    expect(await must(staff.from("tickets").select("id"))).toHaveLength(0);
    expect(await must(staff.from("ticket_codes").select("id"))).toHaveLength(0);
  });

  test("nobody can write tickets, codes, listings or orders directly", async () => {
    const { ticket_id } = await buy(ali);
    for (const client of [ali, organiser, staff]) {
      expect((await client.from("tickets").update({ status: "active" }).eq("id", ticket_id)).error?.code).toBe("42501");
      expect((await client.from("ticket_codes").delete().eq("ticket_id", ticket_id)).error?.code).toBe("42501");
      expect((await client.from("listings").insert({ ticket_id })).error?.code).toBe("42501");
      expect((await client.from("orders").update({ fee_sen: 0 }).eq("buyer_id", ACCOUNTS.ali.id)).error?.code).toBe("42501");
      expect((await client.from("profiles").update({ role: "organiser" }).eq("id", ACCOUNTS.ali.id)).error?.code).toBe("42501");
      expect((await client.rpc("reset_demo")).error?.code).toBe("42501");
    }
  });

  test("the seller is not revealed to other fans", async () => {
    expect((await siti.from("listings").select("seller_id")).error?.code).toBe("42501");
    expect(await must(siti.from("listings").select("id"))).toHaveLength(5);
  });

  test("only fans can buy", async () => {
    await expect(buy(organiser)).rejects.toThrow("fan account");
    await expect(buy(staff)).rejects.toThrow("fan account");
  });
});

describe("organisers", () => {
  const event = { title: "Test Night", artist: "Someone", venue: "Dewan Ujian", description: "", poster: "pulse", starts_at: "2099-01-01T20:00:00+08:00" };
  const types = [{ name: "General", price_sen: 5000, capacity: 10 }];
  const save = (client: SupabaseClient, id: string | null, e: object = event, t: object[] = types) =>
    client.rpc("save_event", { p_event_id: id, p_event: e, p_types: t });

  test("create and edit their own events only", async () => {
    const id = await must(save(organiser, null));
    const [type] = await must(organiser.from("ticket_types").select("id").eq("event_id", id));
    expect((await save(organiser, id, { ...event, title: "Renamed" }, [{ ...types[0], ...type, capacity: 20 }])).error).toBeNull();
    expect((await save(rival, id)).error?.message).toContain("your own events");
    expect((await rival.from("ticket_types").insert({ event_id: id, ...types[0] })).error?.code).toBe("42501");
    expect((await save(ali, null)).error?.code).toBe("42501");
    const saved = await must(admin.from("events").select("title, ticket_types(name, capacity)").eq("id", id).single());
    expect(saved).toEqual({ title: "Renamed", ticket_types: [{ name: "General", capacity: 20 }] });
  });

  test("cannot set capacity below tickets sold, or change the sold count", async () => {
    const type = await typeNamed("Floor standing");
    const result = await save(organiser, LORONG, event, [{ id: type.id, name: type.name, price_sen: type.price_sen, capacity: 95 }]);
    expect(result.error?.message).toContain("sold_within_capacity");
    expect((await organiser.from("ticket_types").update({ sold: 0 }).eq("id", type.id)).error?.code).toBe("42501");
  });

  test("dashboard totals follow a sale, a resale and a check-in", async () => {
    const stats = () => must(organiser.from("event_stats").select("*").eq("event_id", WAU).single());
    expect(await stats()).toMatchObject({ capacity: 450, sold: 0, resold: 0, checked_in: 0, revenue_sen: 0 });
    const old = await buy(ali);
    const fresh = await pass(siti, await must(buyListing(siti, await must(list(ali, old.ticket_id, 8000)))));
    await checkIn(staff, fresh.code);
    expect(await stats()).toMatchObject({ sold: 1, resold: 1, checked_in: 1, revenue_sen: 9500 });
    expect(await must(rival.from("event_stats").select("*"))).toHaveLength(0);
    expect(await must(rival.from("tickets").select("id"))).toHaveLength(0);
  });
});

describe("numbered seats", () => {
  const STADIUM = "00000000-0000-4000-8000-0000000000a4";
  const tier = (n: number) => must(admin.from("ticket_types").select("*").eq("event_id", STADIUM).eq("tier", n).single());
  const buySeat = (client: SupabaseClient, type: { id: string; price_sen: number }, section?: string, row?: number, seat?: number) =>
    client.rpc("buy_ticket", {
      p_ticket_type_id: type.id, p_price_sen: type.price_sen, p_payment_method: "fpx", p_section: section, p_row: row, p_seat: seat,
    });
  // Seats in section 110 that the demo data left free.
  const freeSeats = async () => {
    const taken = new Set((await must(anon.rpc("taken_seats", { p_event_id: STADIUM, p_section: "110" }))).map((s: { seat_row: number; seat_number: number }) => `${s.seat_row}-${s.seat_number}`));
    return Array.from({ length: 600 }, (_, i) => [1 + Math.floor(i / 30), 1 + (i % 30)]).filter(([r, n]) => !taken.has(`${r}-${n}`));
  };

  test("two people buying one seat at once: exactly one succeeds", async () => {
    const level1 = await tier(2);
    const seats = (await freeSeats()).slice(0, 10);
    for (const [row, seat] of seats) {
      const results = await Promise.all([ali, siti, ali, siti].map((c) => buySeat(c, level1, "110", row, seat)));
      expect(results.filter((r) => !r.error)).toHaveLength(1);
      for (const r of results) if (r.error) expect(r.error.message).toContain("Someone just took that seat");
    }
    expect((await tier(2)).sold).toBe(level1.sold + 10); // failed attempts use no capacity
  });

  test("the seat must exist and belong to the price paid", async () => {
    const level3 = await tier(4);
    for (const [section, row, seat] of [[undefined, undefined, undefined], ["F1", 1, 1], ["301", 1, 1], ["310", 25, 1], ["310", 1, 37], ["310", 0, 1]] as const) {
      expect((await buySeat(ali, level3, section, row, seat)).error?.message, String(section)).toContain("Choose a seat");
    }
    expect((await buySeat(ali, await typeNamed("Stalls"), "110", 1, 1)).error?.message).toContain("does not have numbered seats");
  });

  test("the seat follows the ticket through resale and check-in", async () => {
    const [[row, number]] = await freeSeats();
    const seat = { section: "110", seat_row: row, seat_number: number };
    const old = await pass(ali, await must(buySeat(ali, await tier(2), "110", row, number)));
    const listing = await must(list(ali, old.ticket_id, 48800));
    expect(await must(anon.from("listings").select("section, seat_row, seat_number").eq("id", listing).single())).toEqual(seat);
    const fresh = await pass(siti, await must(buyListing(siti, listing)));
    expect((await checkIn(staff, old.code, STADIUM)).result).toBe("resold");
    expect(await checkIn(staff, fresh.code, STADIUM)).toEqual({ result: "valid", name: "Siti", ticket_type: "Level 1", ...seat });
  });

  test("the drawn maps and the database have the same sections", async () => {
    for (const layout of Object.keys(LAYOUTS) as LayoutKey[]) {
      const rows = await must(admin.from("layout_sections").select("section, tier").eq("layout", layout));
      const drawn = new Set(drawLayout(layout).map((block) => block.name));
      expect(rows.filter((row) => !drawn.has(row.section))).toEqual([]);
      expect(Math.max(...rows.map((row) => row.tier))).toBe(LAYOUTS[layout].tiers.length);
    }
  });

  test("organisers create seated events, and seats set the capacity", async () => {
    const event = { title: "Seated", artist: "Someone", venue: "Arena", description: "", poster: "arena", starts_at: "2099-01-01T20:00:00+08:00", layout: "unifi_arena" };
    const types = LAYOUTS.unifi_arena.tiers.map((name, i) => ({ name, tier: i + 1, price_sen: 10000, capacity: 99999 }));
    const id = await must(organiser.rpc("save_event", { p_event_id: null, p_event: event, p_types: types }));
    const saved = await must(organiser.from("ticket_types").select("id, name, price_sen, capacity").eq("event_id", id).order("tier"));
    expect(saved.map((type) => type.capacity)).toEqual([1440, 4004, 6528]);
    const edited = await organiser.rpc("save_event", { p_event_id: id, p_event: event, p_types: saved.map((type) => ({ ...type, capacity: 1 })) });
    expect(edited.error).toBeNull();
    expect((await must(organiser.from("ticket_types").select("capacity").eq("event_id", id).order("tier")))[0].capacity).toBe(1440);
  });
});
