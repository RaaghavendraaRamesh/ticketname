import type { Metadata } from "next";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { LiveRefresh } from "@/components/live-refresh";
import { SwitchPrompt } from "@/components/messages";
import { StatusBadge } from "@/components/status-badge";
import { longDate, rm, seatLabel, shortDate, time } from "@/lib/format";
import { getPass } from "@/lib/pass";
import { createClient, getProfile } from "@/lib/supabase/server";
import { CancelListing } from "./cancel-listing";
import { CopyCode } from "./copy-code";
import { WalletPass } from "./wallet-pass";

export const metadata: Metadata = { title: "Ticket" };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getProfile();
  if (profile?.role !== "fan") return <SwitchPrompt title="My Tickets" roles={["fan"]} />;
  const pass = await getPass((await params).id);
  const { name: typeName, events: event } = pass.ticket_types;

  return (
    <div className="mx-auto max-w-md">
      <LiveRefresh filter={`id=eq.${pass.ticket_id}`} />
      <h1 className="text-3xl">{event.title}</h1>
      <p className="mt-1 font-semibold">{typeName}</p>
      {pass.tickets?.section && <p className="text-lg font-bold">{seatLabel(pass.tickets)}</p>}
      <p className="mt-2">{longDate(event.starts_at)}, {time(event.starts_at)}</p>
      <p className="text-muted">{event.venue}</p>

      <div className="mt-5 rounded-3xl border-2 border-line">
        <div className="p-5">
          <StatusBadge status={pass.status} />
          <div className="mt-2 font-semibold">
            {pass.status === "active" && <p>Show this code at the door. It works once.</p>}
            {pass.status === "listed" && <p>This code cannot be used at the door until you cancel the listing.</p>}
            {pass.status === "used" && <p>Checked in {shortDate(pass.tickets!.used_at!)}, {time(pass.tickets!.used_at!)}.</p>}
            {pass.status === "cancelled" && <p>{pass.cancelled_at ? "This ticket was resold. The code below no longer works." : "This ticket was cancelled."}</p>}
          </div>
        </div>
        {/* The tear line, with a notch cut from each side */}
        <div className="relative border-t-2 border-dashed border-line before:absolute before:-top-3 before:-left-3.5 before:size-6 before:rounded-full before:border-2 before:border-line before:bg-white before:[clip-path:inset(0_0_0_50%)] after:absolute after:-top-3 after:-right-3.5 after:size-6 after:rounded-full after:border-2 after:border-line after:bg-white after:[clip-path:inset(0_50%_0_0)]" />
        <div className="p-5 text-center">
          <QRCodeSVG value={pass.code} title="Ticket QR code" marginSize={4} level="M" className="mx-auto h-auto w-full max-w-72" />
          <CopyCode code={pass.code} />
        </div>
      </div>

      {pass.status === "active" && (
        <div className="mt-5 grid gap-3">
          <WalletPass code={pass.code} holder={profile.name} typeName={typeName} seat={seatLabel(pass.tickets)} event={event} />
          <Link href={`/tickets/${pass.id}/resell`} className="btn btn-quiet">Resell</Link>
        </div>
      )}
      {pass.status === "listed" && <Listing ticketId={pass.ticket_id} passId={pass.id} />}
    </div>
  );
}

async function Listing({ ticketId, passId }: { ticketId: string; passId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("listings").select("price_sen").eq("ticket_id", ticketId).eq("status", "open").maybeSingle();
  return (
    <div className="mt-5 grid gap-3">
      {data && <p className="text-lg">Listed for <b>{rm(data.price_sen)}</b></p>}
      <CancelListing ticketId={ticketId} passId={passId} />
    </div>
  );
}
