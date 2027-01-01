// Draws the seating layouts. Section names match public.layout_sections, which
// holds the seat counts. Illustrative only: these are not the venues' own plans.
type Row = { tier: number; hundreds: number; count: number; inner: number; outer: number };
type Layout = {
  name: string;
  venue: string;
  tiers: string[];
  rows: Row[];
} & (
  | { centre: "stage" | "pitch" | "court"; curve: number } // Seats all around. 2 is an oval, higher is closer to a rectangle
  | { centre: null; near: number; far: number; bend: number } // Seats facing a stage: width at the front and back, and depth of the curve
);

const layouts = {
  national_stadium: {
    name: "TM National Stadium", venue: "TM National Stadium, Bukit Jalil", centre: "stage", curve: 2.2,
    tiers: ["Floor", "Level 1", "Level 2", "Level 3"],
    rows: [
      { tier: 2, hundreds: 100, count: 20, inner: 0.47, outer: 0.63 },
      { tier: 3, hundreds: 200, count: 20, inner: 0.65, outer: 0.8 },
      { tier: 4, hundreds: 300, count: 20, inner: 0.82, outer: 1 },
    ],
  },
  unifi_arena: {
    name: "Unifi Arena", venue: "Unifi Arena, Bukit Jalil", centre: "stage", curve: 3.4,
    tiers: ["Floor", "Level 1", "Level 2"],
    rows: [
      { tier: 2, hundreds: 100, count: 16, inner: 0.49, outer: 0.72 },
      { tier: 3, hundreds: 200, count: 20, inner: 0.75, outer: 1 },
    ],
  },
  stadium_merdeka: {
    name: "Stadium Merdeka", venue: "Stadium Merdeka, Kuala Lumpur", centre: "stage", curve: 2,
    tiers: ["Field", "Lower terrace", "Upper terrace"],
    rows: [
      { tier: 2, hundreds: 100, count: 20, inner: 0.56, outer: 0.77 },
      { tier: 3, hundreds: 200, count: 20, inner: 0.79, outer: 1 },
    ],
  },
  stadium_negara: {
    name: "Stadium Negara", venue: "Stadium Negara, Kuala Lumpur", centre: "court", curve: 2,
    tiers: ["Courtside", "Arena stand"],
    rows: [
      { tier: 1, hundreds: 100, count: 12, inner: 0.47, outer: 0.69 },
      { tier: 2, hundreds: 200, count: 16, inner: 0.73, outer: 1 },
    ],
  },
  spice_arena: {
    name: "SPICE Arena", venue: "SPICE Arena, Penang", centre: "stage", curve: 5,
    tiers: ["Arena floor", "Lower bowl", "Upper bowl"],
    rows: [
      { tier: 2, hundreds: 100, count: 16, inner: 0.52, outer: 0.73 },
      { tier: 3, hundreds: 200, count: 20, inner: 0.77, outer: 1 },
    ],
  },
  sultan_ibrahim_stadium: {
    name: "Sultan Ibrahim Stadium", venue: "Sultan Ibrahim Stadium, Iskandar Puteri", centre: "pitch", curve: 3,
    tiers: ["Lower stand", "Middle stand", "Upper stand"],
    rows: [
      { tier: 1, hundreds: 100, count: 20, inner: 0.47, outer: 0.63 },
      { tier: 2, hundreds: 200, count: 20, inner: 0.65, outer: 0.8 },
      { tier: 3, hundreds: 300, count: 20, inner: 0.82, outer: 1 },
    ],
  },
  zepp_kl: {
    name: "Zepp Kuala Lumpur", venue: "Zepp Kuala Lumpur", centre: null, near: 300, far: 330, bend: 0,
    tiers: ["Front hall", "Rear hall", "Balcony"],
    rows: [
      { tier: 1, hundreds: 100, count: 3, inner: 0, outer: 0.34 },
      { tier: 2, hundreds: 200, count: 3, inner: 0.36, outer: 0.7 },
      { tier: 3, hundreds: 300, count: 4, inner: 0.78, outer: 1 },
    ],
  },
  mega_star_arena: {
    name: "Mega Star Arena", venue: "Mega Star Arena, Kuala Lumpur", centre: null, near: 270, far: 390, bend: 24,
    tiers: ["VIP", "Gold", "Silver"],
    rows: [
      { tier: 1, hundreds: 100, count: 4, inner: 0, outer: 0.28 },
      { tier: 2, hundreds: 200, count: 5, inner: 0.31, outer: 0.63 },
      { tier: 3, hundreds: 300, count: 5, inner: 0.66, outer: 1 },
    ],
  },
  istana_budaya: {
    name: "Istana Budaya", venue: "Istana Budaya, Kuala Lumpur", centre: null, near: 230, far: 370, bend: 44,
    tiers: ["Orchestra", "Grand circle", "Upper circle"],
    rows: [
      { tier: 1, hundreds: 100, count: 3, inner: 0, outer: 0.48 },
      { tier: 2, hundreds: 200, count: 3, inner: 0.55, outer: 0.76 },
      { tier: 3, hundreds: 300, count: 3, inner: 0.83, outer: 1 },
    ],
  },
  dewan_filharmonik: {
    name: "Dewan Filharmonik PETRONAS", venue: "Dewan Filharmonik PETRONAS, Kuala Lumpur", centre: null, near: 230, far: 250, bend: 10,
    tiers: ["Main hall", "Terrace", "Gallery"],
    rows: [
      { tier: 1, hundreds: 100, count: 3, inner: 0, outer: 0.55 },
      { tier: 2, hundreds: 200, count: 3, inner: 0.6, outer: 0.82 },
      { tier: 3, hundreds: 300, count: 2, inner: 0.87, outer: 1 },
    ],
  },
  arena_of_stars: {
    name: "Arena of Stars", venue: "Arena of Stars, Genting Highlands", centre: null, near: 190, far: 396, bend: 70,
    tiers: ["Platinum", "Crystal", "Classic"],
    rows: [
      { tier: 1, hundreds: 100, count: 5, inner: 0, outer: 0.28 },
      { tier: 2, hundreds: 200, count: 6, inner: 0.31, outer: 0.62 },
      { tier: 3, hundreds: 300, count: 7, inner: 0.65, outer: 1 },
    ],
  },
} satisfies Record<string, Layout>;

export type LayoutKey = keyof typeof layouts;
export const LAYOUTS: Record<LayoutKey, Layout> = layouts;

const CENTRE = { x: 200, y: 215 };
const RADIUS = { x: 197, y: 212 };
// Rounded so the server and the browser draw the same numbers.
const round = (value: number) => Math.round(value * 10) / 10;

// A point in the seating. Across goes from 0 to 1: clockwise from the top of a bowl,
// or left to right in a hall. Depth goes from 0 to 1, front to back.
function point(layout: Layout, across: number, depth: number) {
  if (layout.centre === null) {
    const side = across * 2 - 1;
    const width = layout.near + (layout.far - layout.near) * depth;
    return { x: round(200 + (side * width) / 2), y: round(66 + depth * (354 - layout.bend) + layout.bend * (1 - side * side)) };
  }
  const angle = across * 2 * Math.PI;
  const [x, y] = [Math.sin(angle), -Math.cos(angle)];
  const length = (Math.abs(x / RADIUS.x) ** layout.curve + Math.abs(y / RADIUS.y) ** layout.curve) ** (-1 / layout.curve) * depth;
  return { x: round(CENTRE.x + x * length), y: round(CENTRE.y + y * length) };
}

export function drawLayout(key: LayoutKey) {
  const layout = LAYOUTS[key];
  const blocks = layout.rows.flatMap((row) =>
    Array.from({ length: row.count }, (_, i) => {
      const middle = (i + (layout.centre === null ? 0.5 : 0)) / row.count;
      const steps = [0, 1, 2, 3, 4].map((step) => middle + ((step / 4 - 0.5) * 0.93) / row.count);
      const edge = [
        ...steps.map((step) => point(layout, step, row.outer)),
        ...steps.reverse().map((step) => point(layout, step, row.inner)),
      ];
      return {
        name: String(row.hundreds + i + 1),
        path: `M${edge.map(({ x, y }) => `${x} ${y}`).join("L")}Z`,
        label: point(layout, middle, (row.inner + row.outer) / 2),
      };
    }),
  );
  if (layout.centre !== "stage") return blocks;
  const floor = [0, 1, 2, 3, 4, 5].map((i) => {
    const [x, y] = [138 + (i % 3) * 42, 175 + Math.floor(i / 3) * 52];
    return { name: `F${i + 1}`, path: `M${x} ${y}h40v50h-40Z`, label: { x: x + 20, y: y + 25 } };
  });
  return [...floor, ...blocks];
}
