import type { Database } from "@/lib/database.types";
import { drawLayout, type LayoutKey } from "@/lib/layouts";

export type Section = Database["public"]["Functions"]["section_availability"]["Returns"][number];

export const TIER_COLOURS = ["#1c25b8", "#4a54f4", "#9fa5fa", "#d3d6fd"];

export const seatsLeft = (section: Section) => section.seat_rows * section.row_seats - section.taken;

export function SeatMap({ layout, sections, selected, onSelect }: { layout: LayoutKey; sections: Section[]; selected: string; onSelect: (section: string) => void }) {
  const byName = new Map(sections.map((section) => [section.section, section]));
  return (
    <svg viewBox="0 0 400 430" role="group" aria-label="Seat map" className="block h-auto w-full touch-manipulation select-none">
      <path d="M150 133h100l10 34H140z" fill="#111218" />
      <text x="200" y="155" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Stage</text>
      {drawLayout(layout).map(({ name, path, label }) => {
        const section = byName.get(name);
        const left = section ? seatsLeft(section) : 0;
        const current = name === selected;
        const open = left > 0;
        return (
          <g
            key={name}
            {...(open && {
              role: "button",
              tabIndex: 0,
              "aria-pressed": current,
              "aria-label": `Section ${name}, ${left} seats left`,
              onClick: () => onSelect(name),
              onKeyDown: (event: React.KeyboardEvent) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                onSelect(name);
              },
              className: "cursor-pointer outline-none focus-visible:[&>path]:stroke-ink focus-visible:[&>path]:stroke-3",
            })}
          >
            <path d={path} fill={current ? "#111218" : open ? TIER_COLOURS[section!.tier - 1] : "#eeeef2"} />
            <text
              x={label.x} y={label.y} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700"
              fill={current || (open && section!.tier < 3) ? "#fff" : open ? "#111218" : "#85889a"}
              textDecoration={section && !open ? "line-through" : undefined}
            >
              {section ? name : ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
