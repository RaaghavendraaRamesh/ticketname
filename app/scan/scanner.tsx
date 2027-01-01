"use client";

import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import type QrScanner from "qr-scanner";
import { useCallback, useEffect, useRef, useState } from "react";
import { checkIn, type ScanResult } from "@/app/actions";
import { DemoLabel } from "@/components/demo-menu";
import { shortDate, timeWithSeconds } from "@/lib/format";

const REASONS: Record<Exclude<ScanResult["result"], "valid">, string> = {
  used: "Already used",
  listed: "Listed for resale. The owner must cancel the listing before using it.",
  resold: "Cancelled: this ticket was resold",
  cancelled: "Cancelled ticket",
  wrong_event: "This ticket is for a different event",
  not_found: "Not a TicketName code",
  error: "Do not admit yet. Check your connection and scan again.",
};

const REMEMBERED_EVENT = "scanner-event";

export function Scanner({ events }: { events: { id: string; label: string }[] }) {
  const video = useRef<HTMLVideoElement>(null);
  const camera = useRef<QrScanner>(null);
  const busy = useRef(false);
  const [eventId, setEventId] = useState("");
  const [cameraState, setCameraState] = useState<"starting" | "on" | "unavailable">("starting");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<ScanResult>();

  // Remembers the event on this phone, so staff choose it once.
  useEffect(() => {
    const remembered = localStorage.getItem(REMEMBERED_EVENT);
    if (events.some(({ id }) => id === remembered)) setEventId(remembered!);
  }, [events]);

  const chooseEvent = (id: string) => {
    localStorage.setItem(REMEMBERED_EVENT, id);
    setEventId(id);
  };

  const check = useCallback(async (code: string) => {
    if (busy.current || !code.trim()) return;
    busy.current = true;
    setChecking(true);
    setResult(await checkIn(eventId, code).catch((): ScanResult => ({ result: "error" })));
    setChecking(false);
  }, [eventId]);

  // The camera keeps running while the event changes, so it calls the latest check.
  const latestCheck = useRef(check);
  useEffect(() => {
    latestCheck.current = check;
  }, [check]);

  const ready = eventId !== "";
  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    import("qr-scanner").then(async ({ default: QrScanner }) => {
      if (stopped || !video.current) return;
      const scanner = new QrScanner(video.current, ({ data }) => latestCheck.current(data), {
        preferredCamera: "environment",
        highlightScanRegion: true,
        maxScansPerSecond: 8,
      });
      camera.current = scanner;
      try {
        await scanner.start();
        if (!stopped) setCameraState("on");
      } catch {
        if (!stopped) setCameraState("unavailable");
      }
    });
    return () => {
      stopped = true;
      camera.current?.destroy();
      camera.current = null;
    };
  }, [ready]);

  const next = () => {
    setResult(undefined);
    busy.current = false;
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-3xl">Scanner</h1>
      <label htmlFor="event" className="label">Checking tickets for</label>
      <select id="event" value={eventId} onChange={(e) => chooseEvent(e.target.value)} className="field font-semibold">
        <option value="" disabled>Choose an event</option>
        {events.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>

      <div className="relative mt-4 aspect-square overflow-hidden rounded-3xl bg-ink">
        <video ref={video} muted playsInline aria-label="Camera view" className="size-full object-cover" />
        {(cameraState !== "on" || checking) && (
          <p role="status" className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-ink/80 p-6 text-center font-semibold text-white">
            {checking ? <><LoaderCircle size={40} className="animate-spin" aria-hidden /> Checking…</>
              : !ready ? "Choose an event to start scanning."
              : cameraState === "starting" ? "Starting camera. Allow access if your phone asks."
              : "Camera not available. Allow camera access in your browser settings, or type the code below."}
          </p>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          check(String(new FormData(form).get("code"))).then(() => form.reset());
        }}
        className="mt-5"
      >
        <label htmlFor="code" className="label">Or enter the code</label>
        <div className="flex gap-2">
          <input id="code" name="code" required autoComplete="off" autoCapitalize="none" spellCheck={false} className="field min-w-0 font-mono" />
          <button disabled={checking || !ready} className="btn btn-primary">Check</button>
        </div>
      </form>

      {result && <Result result={result} onNext={next} />}
    </div>
  );
}

function Result({ result, onNext }: { result: ScanResult; onNext: () => void }) {
  const valid = result.result === "valid";
  const Icon = valid ? CircleCheck : CircleX;
  return (
    <div
      role="alertdialog"
      aria-modal
      aria-labelledby="result"
      aria-describedby="reason"
      className={`fixed inset-0 z-20 flex flex-col p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-white ${valid ? "bg-valid" : "bg-invalid"}`}
    >
      <div><DemoLabel /></div>
      <div className="flex grow flex-col items-center justify-center gap-4">
        <Icon size={128} strokeWidth={2.25} aria-hidden />
        <h2 id="result" className="text-6xl">{valid ? "Valid" : result.result === "error" ? "Not checked" : "Not valid"}</h2>
        <div id="reason" className="max-w-sm text-2xl font-bold">
          {result.result === "valid" ? (
            <p>{result.name}<br />{result.ticket_type}{result.section && <><br />Section {result.section}, Row {result.seat_row}, Seat {result.seat_number}</>}</p>
          ) : (
            <p>{result.error ?? REASONS[result.result]}</p>
          )}
          {result.used_at && <p className="mt-2 font-semibold">First scanned {shortDate(result.used_at)}, {timeWithSeconds(result.used_at)}</p>}
        </div>
      </div>
      <button type="button" autoFocus onClick={onNext} className="btn min-h-16 w-full bg-white text-xl text-ink">Scan next ticket</button>
    </div>
  );
}
