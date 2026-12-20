// The Cape Peninsula: what its holes share. Cape Town in high summer, the week after New Year: a bright, clear
// afternoon with the southeaster (the Cape Doctor) blowing hard and the tablecloth pouring off Table Mountain. The cold
// Atlantic, white beaches, round granite boulders, umbrella pines, and fynbos on every slope. Off the grass is fynbos:
// low, wiry bush that grabs a landing ball and takes a little off the next swing. The fairways are kikuyu, running
// firm in the summer dry; the bunkers are white beach sand.
import type { Hole, Post, V2 } from '../../types';
import { treeLine } from '../woods';

// fynbos: a landing ball keeps about a fifth of its pace, a full club gets about two thirds out and it can come off the
// face; firm summer fairways; soft white beach sand in the bunkers
export const FYNBOS_TURF: NonNullable<Hole['turf']> = { roughKeep: 0.22, roughDrag: 1.8, roughLie: 0.66, roughScatter: 0.26, fairwayRoll: 0.86, sandLie: 0.7, sandScatter: 0.32 };

// umbrella pines: a tall bare trunk and a flat canopy (see treeLine in ../woods); a ball mostly flies through
export const pines = (pts: V2[], every: number, seed: string, out: 1 | -1, rows = 1): Post[] =>
  treeLine(pts, every, `cape:${seed}`, 6, rows, out, 14).map((p) => ({ ...p, r: 6, h: 28 + (p.h % 12), soft: true, look: 'stonepine' as const }));

// fynbos bushes in flower: low and soft
export const bush = (at: [number, number][]): Post[] => at.map(([x, y], i) => ({ x, y, r: 2.4 + (i % 3) * 0.4, h: 4, soft: true, look: 'fynbos' as const }));

// granite boulders: big, round and solid
export const boulders = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: Math.max(4, h * 0.6), h, look: 'rock' as const }));

export { profile, cliff } from '../powder/common';
export { slope } from '../atlantic/common';

// The sea bed off a shore: the bank falls `bank` ft from the shore line down to `depth` under the water, and stays
// there out past the grounds. `off` is the way out to sea, as a unit step ({ x: 1, y: 0 }: the sea is right).
export const seabed = (shore: V2[], off: V2, depth = -8, bank = 34) => ({
  kind: 'embankment' as const,
  pts: shore.map((p) => ({ x: p.x + off.x * 240, y: p.y + off.y * 240 })),
  h: shore.map(() => depth),
  width: 240 - bank,
  edge: bank,
});
