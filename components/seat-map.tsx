import type { Database } from "@/lib/database.types";
import { drawLayout, LAYOUTS, type LayoutKey } from "@/lib/layouts";

export type Section = Database["public"]["Functions"]["section_availability"]["Returns"][number];

export const TIER_COLOURS = ["#1c25b8", "#4a54f4", "#9fa5fa", "#d3d6fd"];

export const seatsLeft = (section: Section) => section.seat_rows * section.row_seats - section.taken;

export function SeatMap({ layout, sections, selected, onSelect }: { layout: LayoutKey; sections: Section[]; selected: string; onSelect: (section: string) => void }) {
  const byName = new Map(sections.map((section) => [section.section, section]));
  return (
    <svg viewBox="0 0 400 430" role="group" aria-label="Seat map" className="block h-auto w-full touch-manipulation select-none">
      <Centre kind={LAYOUTS[layout].centre} />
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

// What the seats face.
function Centre({ kind }: { kind: "stage" | "pitch" | "court" | null }) {
  if (kind === "pitch" || kind === "court") {
    return (
      <g fill="none" stroke="#fff" strokeWidth="2">
        <rect x="146" y="145" width="108" height="140" rx="3" fill={kind === "pitch" ? "#1f9d55" : "#0b7a53"} stroke="none" />
        <path d="M152 151h96v128h-96zM152 215h96" />
        {kind === "pitch" ? <path d="M176 151v20h48v-20M176 279v-20h48v20M218 215a18 18 0 1 1-36 0a18 18 0 1 1 36 0" /> : <path d="M162 151v128M238 151v128M152 193h96M152 237h96M200 151v42M200 237v42" />}
      </g>
    );
  }
  const top = kind === "stage" ? 133 : 14;
  return (
    <>
      <path d={kind === "stage" ? "M150 133h100l10 34H140z" : "M110 14h180l14 36H96z"} fill="#111218" />
      <text x="200" y={top + 22} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Stage</text>
    </>
  );
}
