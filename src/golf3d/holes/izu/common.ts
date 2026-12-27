// The Izu Springs: what its holes share. The Izu Peninsula, south-west of Tokyo, on a still, clear January morning: hot
// springs steaming in the valleys, the first cherry trees in Japan already in blossom, tea on the hillsides, bamboo,
// black pines on lava cliffs, and Mount Fuji across the bay with snow on it. Off the grass is sasa, knee-high bamboo
// grass: it grabs a landing ball, takes a good bite out of the next swing, and there's no putting through it.
import type { Hole, Post, V2 } from '../../types';
import { greenside, treeLine, type GreenSpec } from '../woods';

// sasa: a landing ball keeps about a fifth of its pace, a full club gets a bit over half out and it can come off the face; firm
// winter fairways; dark volcanic sand in the bunkers
export const SASA_TURF: NonNullable<Hole['turf']> = { roughKeep: 0.2, roughDrag: 3, roughLie: 0.56, roughScatter: 0.36, fairwayRoll: 0.86, sandLie: 0.64, sandScatter: 0.36 };

// how every hole here plays: tour greens, firm ones, and bamboo grass
export const IZU: Pick<Hole, 'theme' | 'tour' | 'turf' | 'chipDrop' | 'walls' | 'movers' | 'pushes' | 'base'> = {
  theme: 'izu',
  tour: true,
  turf: SASA_TURF,
  chipDrop: 0.7,
  walls: [],
  movers: [],
  pushes: [],
  base: 'rough',
};

type At = [number, number, number][]; // [x, y, ft tall]
// every tree here is soft: a ball mostly flies on through the crown
const trees = (at: At, look: Post['look'], wide: number): Post[] => at.map(([x, y, h]) => ({ x, y, r: Math.round(h * wide * 10) / 10, h, soft: true, look }));
export const cherries = (at: At) => trees(at, 'sakura', 0.32);
export const blackPines = (at: At) => trees(at, 'matsu', 0.26);
export const cedars = (at: At) => trees(at, 'sugi', 0.16);

// a line of one kind of tree (see treeLine in ../woods)
export const row = (look: 'sakura' | 'matsu' | 'sugi', pts: V2[], every: number, seed: string, out: 1 | -1, rows = 1): Post[] =>
  treeLine(pts, every, `izu:${seed}`, 4, rows, out, 16).map((p) => {
    const h = look === 'sakura' ? 19 + (p.h % 8) : look === 'matsu' ? 24 + (p.h % 10) : 40 + (p.h % 14);
    return { ...p, h, r: Math.round(h * (look === 'sakura' ? 0.32 : look === 'matsu' ? 0.26 : 0.16) * 10) / 10, soft: true, look };
  });

// a bamboo grove: clumps of tall culms, `every` ft apart in a block of ground, never within `half` ft of the lanes given
export function bamboo(x0: number, y0: number, x1: number, y1: number, every: number, lanes: { pts: V2[]; half: number }[]): Post[] {
  const out: Post[] = [];
  let k = 0;
  for (let y = y0; y <= y1; y += every)
    for (let x = x0 + ((k++ % 2) * every) / 2; x <= x1; x += every) {
      const p = { x: Math.round(x + Math.sin(x * 3.1 + y) * 3), y: Math.round(y + Math.cos(y * 2.3 + x) * 3) };
      if (lanes.some((l) => l.pts.some((a, i) => i < l.pts.length - 1 && segment(p, a, l.pts[i + 1]) < l.half))) continue;
      out.push({ ...p, r: 5, h: 34 + (Math.abs(p.x * 7 + p.y) % 9), soft: true, look: 'bamboo' });
    }
  return out;
}
const segment = (p: V2, a: V2, b: V2) => {
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1)));
  return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y));
};

// dark lava rocks: solid
export const lava = (at: At): Post[] => at.map(([x, y, h]) => ({ x, y, r: Math.max(3, h * 0.5), h, look: 'rock' as const }));

export { profile } from '../powder/common';
export { edgeOf, pinsOn, shelfGreen } from '../lakes/common';

// bunkers close round a green: [degrees round from straight behind it (clockwise), length along the edge, width], half sizes in ft
export const sandRound = (g: GreenSpec, at: [number, number, number][]) =>
  at.map(([deg, rx, ry], i) => {
    const a = (deg * Math.PI) / 180;
    return greenside(g, g.x + Math.sin(a) * 100, g.y + Math.cos(a) * 100, rx, ry, i + 2, 3.6, -a, 0.5);
  });
