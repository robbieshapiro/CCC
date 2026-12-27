// New Zealand's islands (Dec 24, Robbie: "more island-y, cliff-y, with broken up fairways, like the volcanic course";
// "more colourful, sunny"): the coast from the Bay of Islands down to Auckland, high summer. Every hole is a string of
// cream-cliffed islands in a turquoise sea: the tee on one, each landing on another, the green on the last (6 and 7 are all on land). Off the grass
// is green island pasture: it grabs a landing ball and takes a little off the next swing. The fairways run firm and dry.
// The sea breeze never blows more than 5 mph. (The files and ids are still called lakes: it began on one, Dec 27.)
import type { Hole, Piece, Post, Region, V2, Water } from '../../types';
import { makeRng } from '../../../seed';
import { treeLine } from '../woods';

// tussock: a landing ball keeps about a quarter of its pace, a full club gets six tenths out and it can come off the
// face; firm, dry summer fairways; coarse schist sand in the bunkers
export const TUSSOCK_TURF: NonNullable<Hole['turf']> = { roughKeep: 0.25, roughDrag: 1.8, roughLie: 0.6, roughScatter: 0.36, fairwayRoll: 0.86, sandLie: 0.62, sandScatter: 0.4 };

// pohutukawa, New Zealand's Christmas tree, on the islands' rims: soft, so a ball flies on through the leaves [x, y, ft]
export const pohutukawas = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: h * 0.24, h, soft: true, look: 'beech' as const }));

// Native trees in play, scattered: pohutukawa, cabbage trees, tree ferns, nikau palms and the odd totara, about `every` ft apart in each circle [x, y, r], never within
// `clear` ft of the lines given (a fairway's or a lane's middle, with its half-width)
export function bush(circles: [number, number, number][], every: number, seed: string, keep: { pts: V2[]; half: number }[], clear = 9): Post[] {
  const rng = makeRng(`bush:${seed}`);
  const out: Post[] = [];
  const near = (p: V2, a: V2, b: V2) => {
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1)));
    return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y));
  };
  for (const [cx, cy, r] of circles)
    for (let t = 0; t < 160; t++) {
      const a = rng.next() * Math.PI * 2;
      const d = Math.sqrt(rng.next()) * r;
      const p = { x: Math.round(cx + Math.cos(a) * d), y: Math.round(cy + Math.sin(a) * d) };
      if (out.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < every)) continue;
      if (keep.some((k) => k.pts.some((q, i) => near(p, q, k.pts[i + 1] ?? q) < k.half + clear))) continue;
      const k = rng.next();
      const look = k < 0.32 ? 'beech' : k < 0.57 ? 'tikouka' : k < 0.77 ? 'ponga' : k < 0.9 ? 'nikau' : 'oak';
      const h = (look === 'oak' ? 26 : look === 'ponga' ? 16 : 20) + Math.round(rng.next() * 7);
      out.push({ ...p, r: h * (look === 'beech' || look === 'oak' ? 0.24 : look === 'ponga' ? 0.3 : 0.16), h, soft: true, look });
    }
  return out;
}

// Lombardy poplars: tall and slim, in a row along a lane or a vineyard's edge
export const poplars = (pts: V2[], every: number, seed: string, out: 1 | -1): Post[] =>
  treeLine(pts, every, `lakes:${seed}`, 2, 1, out, 10).map((p) => ({ ...p, r: 3, h: 40 + (p.h % 14), soft: true, look: 'poplar' as const }));

// sea stacks: solid pillars of rock standing in the water
export const stacks = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: 6, h, look: 'rock' as const }));

// A string of islands. Each is a line down its middle, `w` ft from it to the rim, and how high it stands over the sea
// along it; the sides are cliffs, FACE ft from top to bottom, standing in pale shallows that
// shelve away to deep water. The land regions go first in a hole (over a base of
// rock), the pieces first in its terrain, and the sea is all of the grounds.
export type Isle = { pts: [number, number][]; w: number; h: number | [number, number] | number[] };
const FACE = 9;
const BED = -9;
const SHOAL = -1.6;
const v2 = (pts: [number, number][]) => pts.map(([x, y]) => ({ x, y }));
export function isles(b: Hole['bounds'], list: Isle[]): { land: Region[]; pieces: Piece[]; sea: Water[] } {
  return {
    land: list.map((i) => ({ poly: around(v2(i.pts), i.w - 3), surface: 'rough' as const })),
    pieces: [
      { kind: 'ramp', x0: b.x0 - 900, y0: b.y0 - 900, x1: b.x1 + 900, y1: b.y1 + 900, axis: 'y', h0: BED, h1: BED, op: 'set' },
      ...list.map((i): Piece => ({ kind: 'embankment', pts: v2(i.pts), h: i.pts.map(() => SHOAL), width: i.w + 8, edge: 34, wobble: 9 })),
      ...list.map((i): Piece => {
        const pts = v2(i.pts);
        // one height all over, a height at each end, or one for every point of the line (a long mainland: keep it straight)
        if (typeof i.h !== 'number' && i.h.length === pts.length) return { kind: 'embankment', pts, h: i.h, width: i.w, edge: FACE, wobble: 5 };
        const [h0, h1] = typeof i.h === 'number' ? [i.h, i.h] : i.h;
        return { kind: 'embankment', pts, h: pts.map((_, k) => h0 + ((h1 - h0) * k) / (pts.length - 1)), width: i.w, edge: FACE, wobble: 5 };
      }),
    ],
    sea: [{ poly: [{ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x1, y: b.y1 }, { x: b.x0, y: b.y1 }], level: 0, look: 'sea' }],
  };
}
// the grounds' edge, just inside the bounds
export const edgeOf = (b: Hole['bounds']): V2[] => [{ x: b.x0 + 4, y: b.y0 + 4 }, { x: b.x1 - 4, y: b.y0 + 4 }, { x: b.x1 - 4, y: b.y1 - 4 }, { x: b.x0 + 4, y: b.y1 - 4 }];

// everything within r of a line, its ends rounded
function around(pts: V2[], r: number): V2[] {
  const n = pts.length - 1;
  const way = (a: V2, b: V2) => Math.atan2(b.y - a.y, b.x - a.x);
  const cap = (c: V2, from: number) => Array.from({ length: 13 }, (_, k) => ({ x: c.x + Math.cos(from - (k / 12) * Math.PI) * r, y: c.y + Math.sin(from - (k / 12) * Math.PI) * r }));
  const side = (s: number) =>
    pts.slice(1, n).map((p, k) => {
      const a = (way(pts[k], p) + way(p, pts[k + 2])) / 2 + (s * Math.PI) / 2;
      return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
    });
  return [...cap(pts[n], way(pts[n - 1], pts[n]) + Math.PI / 2), ...side(-1).reverse(), ...cap(pts[0], way(pts[0], pts[1]) - Math.PI / 2), ...side(1)];
}

// A natural land bridge between two islands, mown along the top: a low runner rides it across. half: its half-width
export const landBridge = (pts: V2[], half: number, h: number[]): Piece[] => [
  { kind: 'embankment', pts, h, width: half + 2, edge: 7 },
  // a shallow groove, so a rolling ball stays on
  { kind: 'channel', pts, width: half, depth: 0.7 },
];

// A big green in two or three tiers (Dec 23, Robbie: bigger greens, more slope and shelves; then: the shelves looked
// silly, too sharp). Each tier is under a foot up, over a long curving slope BANK ft wide, about 10% at its steepest,
// like a real tiered green. Hit the pin's tier and it's a real birdie putt; miss it and the next one goes up or down
// the slope. Each tier is a box from the green's middle ([x0, y0, x1, y1, ft up]), its slope centred just inside the
// box's edge; run it past the green on the sides that have none. `lean` is the way the whole green tips, `deg` how much.
export const BANK = 14;
export function shelfGreen(g: { x: number; y: number; rx: number; ry: number }, base: number, lean: [number, number], deg: number, shelves: [number, number, number, number, number][]): Piece[] {
  const r = Math.max(g.rx, g.ry) + 12;
  const k = Math.tan((deg * Math.PI) / 180) / (Math.hypot(lean[0], lean[1]) || 1);
  return [
    { kind: 'disc', x: g.x, y: g.y, r, h: base, edge: 14, op: 'set' },
    { kind: 'lean', x: g.x, y: g.y, r, edge: 10, gx: lean[0] * k, gy: lean[1] * k },
    ...shelves.map(([x0, y0, x1, y1, h]) => ({ kind: 'shelf' as const, x: g.x, y: g.y, r, edge: 10, x0: x0 - 4.5, y0: y0 - 4.5, x1: x1 + 4.5, y1: y1 + 4.5, h, bank: BANK })),
  ];
}
// the pins, from the green's middle
export const pinsOn = (g: V2, at: [number, number][]): V2[] => at.map(([x, y]) => ({ x: g.x + x, y: g.y + y }));
