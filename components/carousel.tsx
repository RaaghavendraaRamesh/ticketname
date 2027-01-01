"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

// A row people swipe on a phone. Larger screens also get arrow buttons.
export function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const move = (direction: number) => row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.9, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-1 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-line bg-white shadow-md hover:bg-wash md:grid";
  return (
    <div className="relative">
      <ul ref={row} aria-label={label} className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {children}
      </ul>
      <button type="button" aria-label={`${label}: back`} onClick={() => move(-1)} className={`${arrow} -left-5`}><ChevronLeft aria-hidden /></button>
      <button type="button" aria-label={`${label}: more`} onClick={() => move(1)} className={`${arrow} -right-5`}><ChevronRight aria-hidden /></button>
    </div>
  );
}
