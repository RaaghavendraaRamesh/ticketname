// Draws the seating layouts. Section names match public.layout_sections, which
// holds the seat counts. Illustrative only: these are not the venues' own plans.
type Ring = { tier: number; hundreds: number; count: number; inner: number; outer: number };

export const LAYOUTS = {
  national_stadium: {
    name: "TM National Stadium",
    venue: "TM National Stadium, Bukit Jalil",
    curve: 2.2, // 2 is an oval, higher is closer to a rectangle
    tiers: ["Floor", "Level 1", "Level 2", "Level 3"],
    rings: [
      { tier: 2, hundreds: 100, count: 20, inner: 0.47, outer: 0.63 },
      { tier: 3, hundreds: 200, count: 20, inner: 0.65, outer: 0.8 },
      { tier: 4, hundreds: 300, count: 20, inner: 0.82, outer: 1 },
    ] as Ring[],
  },
  unifi_arena: {
    name: "Unifi Arena",
    venue: "Unifi Arena, Bukit Jalil",
    curve: 3.4,
    tiers: ["Floor", "Level 1", "Level 2"],
    rings: [
      { tier: 2, hundreds: 100, count: 16, inner: 0.49, outer: 0.72 },
      { tier: 3, hundreds: 200, count: 20, inner: 0.75, outer: 1 },
    ] as Ring[],
  },
};

export type LayoutKey = keyof typeof LAYOUTS;

const CENTRE = { x: 200, y: 215 };
const RADIUS = { x: 197, y: 212 };

// A point on the bowl, clockwise from the stage at the top.
function point(turn: number, scale: number, curve: number) {
  const angle = turn * 2 * Math.PI;
  const [x, y] = [Math.sin(angle), -Math.cos(angle)];
  const length = (Math.abs(x / RADIUS.x) ** curve + Math.abs(y / RADIUS.y) ** curve) ** (-1 / curve) * scale;
  // Rounded so the server and the browser draw the same numbers.
  return { x: Math.round((CENTRE.x + x * length) * 10) / 10, y: Math.round((CENTRE.y + y * length) * 10) / 10 };
}

function block(name: string, turn: number, width: number, ring: Ring, curve: number) {
  const steps = [0, 1, 2, 3, 4].map((i) => turn + width * (i / 4 - 0.5) * 0.93);
  const edge = [
    ...steps.map((step) => point(step, ring.outer, curve)),
    ...steps.reverse().map((step) => point(step, ring.inner, curve)),
  ];
  return { name, path: `M${edge.map(({ x, y }) => `${x} ${y}`).join("L")}Z`, label: point(turn, (ring.inner + ring.outer) / 2, curve) };
}

export function drawLayout(key: LayoutKey) {
  const { curve, rings } = LAYOUTS[key];
  const floor = [0, 1, 2, 3, 4, 5].map((i) => {
    const [x, y] = [138 + (i % 3) * 42, 175 + Math.floor(i / 3) * 52];
    return { name: `F${i + 1}`, path: `M${x} ${y}h40v50h-40Z`, label: { x: x + 20, y: y + 25 } };
  });
  const bowl = rings.flatMap((ring) =>
    Array.from({ length: ring.count }, (_, i) =>
      block(String(ring.hundreds + i + 1), i / ring.count, 1 / ring.count, ring, curve),
    ),
  );
  return [...floor, ...bowl];
}
