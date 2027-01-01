"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { takenSeats } from "@/app/actions";
import { SeatMap, seatsLeft, type Section } from "@/components/seat-map";
import { rm } from "@/lib/format";
import type { LayoutKey } from "@/lib/layouts";

type Props = {
  eventId: string;
  layout: LayoutKey;
  sections: Section[];
  types: { id: string; tier: number | null; name: string; price_sen: number }[];
};

const numbers = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

export function SeatPicker({ eventId, layout, sections, types }: Props) {
  const [name, setName] = useState("");
  const [taken, setTaken] = useState<Set<string>>();
  const [seat, setSeat] = useState<{ row: number; number: number }>();
  const [failed, setFailed] = useState(false);
  const [loading, startTransition] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  const section = sections.find((s) => s.section === name);
  const type = types.find((t) => t.tier === section?.tier);

  const choose = (next: string) => {
    setName(next);
    setSeat(undefined);
    setTaken(undefined);
    setFailed(false);
    startTransition(async () => {
      try {
        setTaken(new Set(await takenSeats(eventId, next)));
      } catch {
        setFailed(true);
      }
    });
  };

  // Brings the seats into view, centred on the block.
  useEffect(() => {
    if (!taken || !grid.current) return;
    grid.current.scrollLeft = (grid.current.scrollWidth - grid.current.clientWidth) / 2;
    panel.current?.scrollIntoView({ block: "start" });
  }, [taken]);

  return (
    <div className="mt-5">
      <SeatMap layout={layout} sections={sections} selected={name} onSelect={choose} />
      <p className="mt-2 text-sm text-muted">Illustrative layout for this demo, not the venue’s official seating plan. Grey sections are sold out or behind the stage.</p>

      <label htmlFor="section" className="label mt-5">Section</label>
      <select id="section" value={name} onChange={(e) => choose(e.target.value)} className="field font-semibold">
        <option value="" disabled>Tap the map or choose here</option>
        {types.toSorted((a, b) => a.tier! - b.tier!).map(({ id, tier, name: tierName, price_sen }) => (
          <optgroup key={id} label={`${tierName}, ${rm(price_sen)}`}>
            {sections.filter((s) => s.tier === tier).map((s) => (
              <option key={s.section} value={s.section} disabled={seatsLeft(s) === 0}>
                {s.section}, {seatsLeft(s) === 0 ? "sold out" : `${seatsLeft(s)} left`}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {section && type && (
        <div ref={panel} className="mt-5 scroll-mt-20">
          <h3 className="display text-xl">Section {name}</h3>
          <p className="text-muted">{type.name}, {rm(type.price_sen)}. Row 1 is the front row.</p>
          {loading && <p role="status" className="mt-4 flex items-center gap-2 font-semibold"><LoaderCircle className="animate-spin" aria-hidden /> Loading seats…</p>}
          {failed && (
            <div role="alert" className="mt-4">
              <p className="mb-3 font-semibold text-invalid">Seats did not load. Check your connection.</p>
              <button type="button" onClick={() => choose(name)} className="btn btn-quiet">Try again</button>
            </div>
          )}
          {taken && (
            <>
              <div ref={grid} className="mt-3 max-h-96 overflow-auto rounded-2xl border border-line py-3 pr-3">
                {numbers(section.seat_rows).map((row) => (
                  <div key={row} className="flex w-max items-center">
                    <span className="sticky left-0 z-1 flex h-11 w-11 items-center border-r border-line bg-white pl-3 text-sm font-bold text-muted">{row}</span>
                    {numbers(section.row_seats).map((number) => {
                      const gone = taken.has(`${row}-${number}`);
                      const current = seat?.row === row && seat.number === number;
                      return (
                        <button
                          key={number}
                          type="button"
                          disabled={gone}
                          aria-pressed={current}
                          aria-label={`Row ${row}, Seat ${number}${gone ? ", taken" : ""}`}
                          onClick={() => setSeat({ row, number })}
                          className="group grid size-11 shrink-0 place-items-center"
                        >
                          <span className={`grid size-9 place-items-center rounded-lg text-sm font-bold ${gone ? "bg-wash text-[#85889a]" : current ? "bg-accent text-white" : "border-2 border-accent text-accent group-hover:bg-wash"}`}>
                            {gone ? "×" : number}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted">Swipe to see every seat. × means taken.</p>
              <div className="mt-4" aria-live="polite">
                {seat ? (
                  <>
                    <p className="text-lg font-bold">Section {name}, Row {seat.row}, Seat {seat.number}</p>
                    <Link href={`/checkout?type=${type.id}&section=${name}&row=${seat.row}&seat=${seat.number}`} className="btn btn-primary mt-3 min-h-14 w-full text-lg">
                      Buy this seat, {rm(type.price_sen)}
                    </Link>
                  </>
                ) : (
                  <p className="font-semibold">Choose a seat to continue.</p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
