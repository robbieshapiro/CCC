// The Emerald Coast: what its holes share. The Florida Panhandle the week before Christmas, late on a clear, warm
// afternoon: sugar-white quartz dunes, emerald water, bayous and cypress sloughs, sabal palms and live oaks hung with
// moss (and, this week, strung with lights). Off the grass is sandy scrub and sea oats: it grabs a landing ball and
// takes a little off the next swing. The fairways run firm on the sand underneath; the bunkers are soft white sugar.
import type { Hole, Post, V2 } from '../../types';
import { treeLine } from '../woods';

export const GULF_TURF: NonNullable<Hole['turf']> = { roughKeep: 0.26, roughDrag: 1.8, roughLie: 0.72, roughScatter: 0.24, fairwayRoll: 0.86, sandLie: 0.7, sandScatter: 0.32 };

// a line of sabal palms: slim, soft, a ball mostly flies through the fronds
export const palms = (pts: V2[], every: number, seed: string, out: 1 | -1, rows = 1): Post[] =>
  treeLine(pts, every, `emerald:${seed}`, 6, rows, out, 12).map((p) => ({ ...p, r: 1.6, h: 22 + (p.h % 12), soft: true, look: 'sabal' as const }));

// live oaks, hung with moss: low and wide
export const oaks = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: Math.round(h * 0.32), h, soft: true, look: 'oak' as const }));

// bald cypress standing in a slough
export const cypresses = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: 2.4, h, soft: true, look: 'cypress' as const }));

export { profile, cliff } from '../powder/common';
export { slope, dunes } from '../atlantic/common';
