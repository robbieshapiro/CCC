// The Kruger Safari: what its holes share (Dec 31, Robbie: "way more of a South African safari", and hard: the club was
// going 10 under in New Zealand). The lowveld at the end of a summer's day. The course is tuned to the club player in
// check-holes, who had scored New Zealand as the real cards did, so that level par should win the week.
// Reworked the same day (Robbie: "Par 4s too long shouldn't need to go driver driver. Make fairways more narrow windy and
// dog leggy instead, cupcake greens"). The greens are crowned, so they're harder than the club player shows: it putts by
// distance alone, and can't see a slope. `check-holes putts` can.
// And on Jan 1 (Robbie: "Some holes don't make sense length wise, like 3 needing to hit driver from second fairway",
// "Some greens are too hard"): every shot into a green is a long iron or less (`check-holes lengths`), and the greens are
// about a quarter bigger, flatter on top and putt like New Zealand's.
// Off the grass is thatch: gold, knee high and grabby. The fairways bake hard and run; the greens are firm; the bunkers
// are river sand, heavy and red.
import { blob } from '../../terrain';
import type { Hole, Mover, Post, Region, V2 } from '../../types';
import { shelfGreen } from '../lakes/common';
import { treeLine } from '../woods';

type Piece = Hole['terrain'][number];

export const THATCH_TURF: NonNullable<Hole['turf']> = { roughKeep: 0.18, roughDrag: 2, roughLie: 0.6, roughScatter: 0.36, fairwayRoll: 0.82, greenRoll: 0.92, sandLie: 0.6, sandScatter: 0.42 };

// what every hole here has. The cup is cut a touch smaller, and a ball has to be dying to drop: this club chips in a
// third of the time, and holes 92% from inside 10 ft
export const BUSH: Pick<Hole, 'theme' | 'tour' | 'turf' | 'cupcake' | 'windByHeight' | 'chipDrop' | 'greenFirm' | 'cupEase'> = { theme: 'safari', tour: true, cupcake: true, turf: THATCH_TURF, windByHeight: true, chipDrop: 0.7, greenFirm: 0.75, cupEase: 0.92 };

// A cupcake (Dec 31, Robbie: "cupcake greens"): the green sits `lift` ft up on a mound shaved tight all the way round, so a
// ball that misses, or lands too hot, runs off it to the bottom. The top is domed a
// little too (`crown`, ft): past about 1 a 13 ft putt starts to take three. The rest is as shelfGreen: its lean, its shelves.
export const SIDE = 9; // ft of bank
export function cupcake(g: { x: number; y: number; rx: number; ry: number }, base: number, lift: number, lean: [number, number], deg: number, shelves: [number, number, number, number, number][], seed: number, level = true, crown = 0.6): { regions: Region[]; pieces: Piece[] } {
  const grown = (d: number) => blob(g.x, g.y, g.rx + d, g.ry + d, seed, 0.05);
  const [land, ...shape] = shelfGreen(g, base, lean, deg, shelves);
  return {
    regions: [{ poly: grown(SIDE + 8), surface: 'fairway' }, { poly: grown(1.5), surface: 'fringe' }, { poly: grown(0), surface: 'green' }],
    pieces: [...(level && land.kind === 'disc' ? [{ ...land, r: land.r + 8, edge: 18 }] : []), { kind: 'pond', poly: grown(3 + SIDE), h: base + lift, edge: SIDE, op: 'set' }, { kind: 'hill', x: g.x, y: g.y, r: g.rx + 8, h: crown }, ...shape],
  };
}

// A line that winds smoothly through its points, for a fairway
export function winding(pts: V2[], n = 7): V2[] {
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  const out: V2[] = [];
  for (let i = 0; i < pts.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const [a, b, c, d, t] = [at(i - 1), at(i), at(i + 1), at(i + 2), k / n];
      const f = (q: 'x' | 'y') => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push({ x: f('x'), y: f('y') });
    }
  return [...out, pts[pts.length - 1]];
}

// umbrella thorns in a line, or one by one [x, y, ft]: a flat top a ball mostly knocks its way through
export const thorns = (pts: V2[], every: number, seed: string, out: 1 | -1, rows = 1): Post[] => treeLine(pts, every, `kruger:${seed}`, 8, rows, out, 22).map((p) => ({ ...p, r: 9, h: 24 + (p.h % 9), soft: true, look: 'acacia' as const }));
export const acacias = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: h * 0.36, h, soft: true, look: 'acacia' as const }));
// thorn scrub: low and soft
export const scrub = (at: [number, number][]): Post[] => at.map(([x, y], i) => ({ x, y, r: 2.6 + (i % 3) * 0.4, h: 3.4, soft: true, look: 'thornbush' as const }));
// solid things: a baobab's trunk, a koppie's boulders, a termite mound
export const baobab = (x: number, y: number, h = 38): Post => ({ x, y, r: h * 0.18, h: h * 0.62, look: 'baobab' });
export const koppies = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: h * 0.66, h, look: 'rock' as const }));
export const mounds = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: h * 0.34, h, look: 'termite' as const }));

// An animal walking a slow loop: an ellipse round (cx, cy), one lap in `lap` seconds, turned by `turn`. In play: a ball
// that hits it comes off it. r and h: how big it is to a ball.
const SIZE = { giraffe: [1.8, 16], elephant: [4.2, 11], zebra: [1.7, 5.5], rhino: [2.8, 6.5], buffalo: [2.3, 6.5], lion: [1.8, 4.5], lioness: [1.6, 4], warthog: [1.1, 2.8] } as const;
export function walker(id: string, look: keyof typeof SIZE, cx: number, cy: number, rx: number, ry: number, lap: number, phase = 0, turn = 0, k = 1): Mover {
  const [r, h] = SIZE[look];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  // steady on its feet: equal steps round the loop, not equal angles
  const n = 72;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [u, v] = [Math.cos(a) * rx, Math.sin(a) * ry];
    return { x: cx + u * c - v * s, y: cy + u * s + v * c };
  });
  const along = [0];
  pts.forEach((p, i) => along.push(along[i] + Math.hypot(pts[(i + 1) % n].x - p.x, pts[(i + 1) % n].y - p.y)));
  const round = along[n];
  return {
    id,
    look,
    calm: true,
    pace: round / lap,
    at: (t) => {
      const d = ((((t / lap + phase) % 1) + 1) % 1) * round;
      let i = 0;
      let j = n;
      while (j - i > 1) {
        const m = (i + j) >> 1;
        if (along[m] <= d) i = m;
        else j = m;
      }
      const [a, b] = [pts[i], pts[(i + 1) % n]];
      const f = (d - along[i]) / (along[i + 1] - along[i] || 1);
      const pos = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      const e = pts[(i + 2) % n];
      const heading = Math.atan2(b.y - a.y + (e.y - b.y - (b.y - a.y)) * f, b.x - a.x + (e.x - b.x - (b.x - a.x)) * f);
      return { walls: [], posts: [{ ...pos, r: r * k, h: h * k, look: 'post' }], pos, heading };
    },
  };
}

// A hippo in the pool: up for a while, then under, each on its own time. While it's up, its back is dry land to a ball.
// deep: from the bed to the surface.
export const hippoAt = (id: string, x: number, y: number, heading: number, deep: number, phase: number): Mover => ({
  id,
  look: 'hippo',
  calm: true,
  at: (t) => {
    const k = (((t + phase) % 34) + 34) % 34;
    const ease = (v: number) => Math.max(0, Math.min(1, v)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, v)));
    const open = k < 24 ? ease(k / 2.5) : 1 - ease((k - 24) / 2.5);
    const pos = { x: x + Math.sin(t * 0.05 + phase) * 3, y: y + Math.cos(t * 0.04 + phase) * 2 };
    return { walls: [], posts: open > 0.7 ? [{ ...pos, r: 2.8, h: deep + 2, e: 0.75, look: 'post' }] : [], pos, heading: heading + Math.sin(t * 0.06 + phase) * 0.3, open };
  },
});

export { profile, cliff } from '../powder/common';
export { shelfGreen, pinsOn, edgeOf } from '../lakes/common';
