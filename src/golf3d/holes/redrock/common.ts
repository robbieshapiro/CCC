// The Red Rock Canyons: what its holes share. Southern Utah in December, late in a clear afternoon: the fairways and
// greens are watered strips laid over the desert, and everything else is sand, scrub and slickrock. The scrub grabs a
// landing ball (not as dead as the Powder Bowl's snow) and takes a little off the next swing; the fairways run firm.
// Junipers line the rims; hoodoos stand where the rock has worn away.
import type { Hole, Post, V2 } from '../../types';
import { treeLine } from '../woods';

// desert scrub: a landing ball keeps under a third of its pace, a full club gets about 72% out of it and it can come
// off the face; firm, quick fairways; the bunkers are soft red sand
export const DESERT_TURF: NonNullable<Hole['turf']> = { roughKeep: 0.26, roughDrag: 1.8, roughLie: 0.72, roughScatter: 0.24, fairwayRoll: 0.88, sandLie: 0.7, sandScatter: 0.3 };

// a line of junipers along a rim (low and soft; see treeLine in ../woods)
export const junipers = (pts: V2[], every: number, seed: string, out: 1 | -1, rows = 1): Post[] =>
  treeLine(pts, every, `redrock:${seed}`, 6, rows, out, 12).map((p) => ({ ...p, r: 3, h: Math.round(6 + (p.h % 5)), soft: true, look: 'cactus' as const }));

// hoodoos: solid stone spires
export const hoodoos = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: 3.6, h, look: 'hoodoo' as const }));

// a solid leg of rock (the arch's), drawn by its decor: hidden walls round a square
export const leg = (x: number, y: number, r: number, h = 60) => {
  const p = [
    { x: x - r, y: y - r },
    { x: x + r, y: y - r },
    { x: x + r, y: y + r },
    { x: x - r, y: y + r },
  ];
  return p.map((a, i) => ({ a, b: p[(i + 1) % 4], h, look: 'hidden' as const }));
};

export { profile, cliff } from '../powder/common';
