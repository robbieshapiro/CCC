// Where Party Night's golf games are played. Longest Putt and Chip Roulette share one big party green; Knockout and the
// Speed Hole are the Daily Shot's own hole builder, on a date nobody will ever play, so they're new every night and never
// that day's holes.
import { dailyHoles } from '../dailyholes';
import { SCALE } from '../golf3d/clubs';
import { conditionsFor, type Conditions } from '../golf3d/conditions';
import { toughGreen } from '../golf3d/flight';
import { blob, surfaceAt } from '../golf3d/terrain';
import type { Hole, Post, V2 } from '../golf3d/types';
import { makeRng } from '../seed';
import { PUTTS } from './night';

const FLOOR = 10;
const MID = { x: 0, y: 112 };
export const PARTY_CUP: V2 = { x: 0, y: 137 };

const TREES: Post[] = [[-52, 96], [-60, 140], [-46, 176], [50, 92], [60, 132], [48, 178], [-70, 60], [72, 58], [0, 206], [-26, 200], [28, 202]].map(([x, y], i) => ({ x, y, r: 1.3, h: 26 + (i % 3) * 5, e: 0.4, look: 'pine' as const }));

export function partyGreen(day: string): Hole {
  const rng = makeRng(`party:${day}:green`);
  const r = () => rng.next();
  // a few soft swells, somewhere else every night
  const swells = Array.from({ length: 4 }, () => ({ kind: 'hill' as const, x: MID.x + (r() - 0.5) * 34, y: MID.y - 22 + r() * 44, r: 11 + r() * 8, h: (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.35) }));
  return toughGreen({
    id: `party-green-${day}`,
    name: 'The Party Green',
    par: 0,
    theme: 'highland',
    flight: 'real',
    tour: true,
    greenFirm: 0.4,
    flag: 'PN',
    tee: { x: 0, y: 137 - PUTTS[0] / SCALE },
    cup: PARTY_CUP,
    aim: 0,
    bounds: { x0: -100, y0: 0, x1: 100, y1: 230 },
    border: [{ x: -96, y: 4 }, { x: 96, y: 4 }, { x: 96, y: 226 }, { x: -96, y: 226 }],
    base: 'rough',
    regions: [
      { poly: blob(0, 48, 34, 34, 2, 0.08), surface: 'fairway' },
      { poly: blob(MID.x, MID.y, 33, 45, 3, 0.05), surface: 'fringe' },
      { poly: blob(MID.x, MID.y, 28, 40, 3, 0.05), surface: 'green' },
      { poly: blob(-37, 140, 7, 10, 4, 0.12), surface: 'sand' },
      { poly: blob(36, 118, 7, 9, 5, 0.12), surface: 'sand' },
      { poly: [{ x: 64, y: 8 }, { x: 70, y: 8 }, { x: 50, y: 222 }, { x: 44, y: 222 }], surface: 'path' },
    ],
    water: [],
    terrain: [
      { kind: 'ramp', x0: -100, y0: 0, x1: 100, y1: 230, axis: 'y', h0: FLOOR, h1: FLOOR + 1.5, op: 'set' },
      { kind: 'hill', x: 0, y: 330, r: 150, h: 34 },
      { kind: 'disc', x: MID.x, y: MID.y, r: 46, h: FLOOR + 1.5, edge: 16, op: 'set' },
      ...swells,
      { kind: 'disc', x: -37, y: 140, r: 7, h: -1.8, edge: 4, op: 'add' },
      { kind: 'disc', x: 36, y: 118, r: 7, h: -1.8, edge: 4, op: 'add' },
    ],
    walls: [],
    posts: TREES,
    movers: [],
    pushes: [],
    zones: [],
    secret: { name: '', zone: '', hint: '' },
    flyover: [{ x: 0, y: 40 }, { x: 0, y: 137 }],
    decor: [{ kind: 'bench', x: -44, y: 74, rot: 0.4 }],
  });
}

// back from the pin toward the front of the green, a little either side of straight, the same line for everyone
export function puttFrom(day: string, i: number): V2 {
  const d = PUTTS[i] / SCALE;
  const rng = makeRng(`party:${day}:putt${i}`);
  // fans out close in; the long ones have only the length of the green to stand on
  const a = (rng.next() - 0.5) * Math.min(1.5, 14 / d);
  return { x: PARTY_CUP.x + Math.sin(a) * d, y: PARTY_CUP.y - Math.cos(a) * d };
}

export type Spot = { name: string; icon: string; at: V2 };
const SPOTS: Spot[] = [
  { name: 'The left bunker', icon: '🏖️', at: { x: -37, y: 141 } },
  { name: 'The right bunker', icon: '🏝️', at: { x: 36, y: 117 } },
  { name: 'The cart path', icon: '🛞', at: { x: 54, y: 148 } },
  { name: 'The back rough', icon: '🌾', at: { x: 12, y: 178 } },
  { name: 'Behind a pine', icon: '🌲', at: { x: -57, y: 90 } },
  { name: 'Sixty yards out', icon: '📏', at: { x: 8, y: 58 } },
  { name: 'The deep stuff', icon: '🥬', at: { x: -58, y: 116 } },
  { name: 'Over the back', icon: '🙈', at: { x: -22, y: 174 } },
];
export function chipSpots(day: string): Spot[] {
  const rng = makeRng(`party:${day}:chips`);
  const pool = [...SPOTS];
  return [0, 1, 2].map(() => pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
}
export const REEL = SPOTS.map((s) => s.icon);

// a hundred years on: a date the Daily Shot will never reach, which keeps its newest rules
const never = (day: string) => `21${day.slice(2)}`;
export function knockHole(day: string): { hole: Hole; wind: Conditions; from: V2[]; yards: number[] } {
  const d = dailyHoles(never(day)).holes[2];
  const { tee, cup } = d.hole;
  const on = (k: number): V2 => ({ x: cup.x + (tee.x - cup.x) * k, y: cup.y + (tee.y - cup.y) * k });
  // closest in first; off the water and out of the sand, wherever that puts it
  const from = [0.58, 0.78, 1].map((k) => {
    for (const dk of [0, 0.03, -0.03, 0.06, -0.06, 0.1]) {
      const s = surfaceAt(d.hole, on(k + dk));
      if (k === 1 || s === 'fairway' || s === 'rough') return on(k === 1 ? 1 : k + dk);
    }
    return tee;
  });
  return { hole: d.hole, wind: d.wind, from, yards: from.map((p) => Math.round((Math.hypot(p.x - cup.x, p.y - cup.y) * SCALE) / 3)) };
}
export function speedHole(day: string): Hole {
  const d = dailyHoles(never(day)).holes[0];
  return { ...d.hole, id: `party-speed-${day}`, name: d.spec.name, blurb: undefined };
}
export const greenWind = (h: Hole, day: string): Conditions => ({ ...conditionsFor(h, day), pin: h.cup, mph: 0, accel: { x: 0, y: 0 } });
