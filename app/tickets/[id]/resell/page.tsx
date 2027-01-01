import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SwitchPrompt } from "@/components/messages";
import { getPass } from "@/lib/pass";
import { getProfile } from "@/lib/supabase/server";
import { ResellForm } from "./resell-form";

export const metadata: Metadata = { title: "Resell ticket" };

export default async function ResellPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getProfile();
  if (profile?.role !== "fan") return <SwitchPrompt title="Resell ticket" roles={["fan"]} />;
  const pass = await getPass((await params).id);
  if (pass.status !== "active") redirect(`/tickets/${pass.id}`);

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl">Resell ticket</h1>
      <p className="mt-2 mb-6 text-lg">{pass.ticket_types.events.title}, {pass.ticket_types.name}</p>
      <ResellForm ticketId={pass.ticket_id} passId={pass.id} faceValueSen={pass.tickets!.face_value_sen} />
    </div>
  );
}
