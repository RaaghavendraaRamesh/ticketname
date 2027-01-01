"use client";

import { Wallet, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef } from "react";
import { Poster } from "@/components/poster";
import { shortDate, time } from "@/lib/format";

type Props = {
  code: string;
  holder: string;
  typeName: string;
  seat: string | null;
  event: { title: string; artist: string; venue: string; starts_at: string; poster: string };
};

export function WalletPass({ code, holder, typeName, seat, event }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="btn min-h-14 bg-ink text-white hover:bg-black">
        <Wallet size={20} aria-hidden /> Add to Wallet
      </button>
      <dialog
        ref={dialog}
        aria-label="Wallet pass preview"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto w-[min(22rem,calc(100vw-2rem))] bg-transparent"
      >
        <div className="mb-3 flex items-center justify-between gap-3 text-white">
          <p className="font-bold">Demo preview. Not a real wallet pass.</p>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/20">
            <X aria-hidden />
          </button>
        </div>
        <div className="overflow-hidden rounded-2xl bg-accent text-white">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="display">TicketName</span>
            <Field label="Date" value={shortDate(event.starts_at)} right />
          </div>
          <div className="relative h-28">
            <Poster art={event.poster} />
            <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/75 to-transparent px-4 py-3">
              <p className="display text-xl leading-tight">{event.title}</p>
              <p className="text-sm">{event.artist}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 px-4 py-4">
            <Field label="Name" value={holder} />
            <Field label="Starts" value={time(event.starts_at)} right />
            <Field label="Ticket" value={typeName} />
            <Field label="Admits" value="1" right />
            {seat && <div className="col-span-2"><Field label="Seat" value={seat} /></div>}
            <div className="col-span-2"><Field label="Venue" value={event.venue} /></div>
          </div>
          <div className="px-4 pb-5">
            <QRCodeSVG value={code} title="Ticket QR code" marginSize={3} className="mx-auto size-40 rounded-xl" />
          </div>
        </div>
      </dialog>
    </>
  );
}

function Field({ label, value, right }: { label: string; value: string; right?: boolean }) {
  return (
    <div className={right ? "text-right" : ""}>
      <p className="text-xs text-white/80">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
