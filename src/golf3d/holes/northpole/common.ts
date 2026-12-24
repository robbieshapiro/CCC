// Christmas at the North Pole (Dec 24 and 25, 2026): what its three holes share. A still, starry night: no wind, one pin
// for both days, so every round is played on the same course. The fairways are cut out of the snow; off them it's
// powder, kinder than the Powder Bowl's. The ice (it plays as stone) skids a ball along.
import type { Hole, Post, V2 } from '../../types';
import { rect } from '../../terrain';
import { treeLine } from '../woods';
import { boxWalls } from '../midway/common';

export const POLE_PLAY: Pick<Hole, 'theme' | 'tour' | 'turf' | 'windCap' | 'noCart' | 'roofsGive'> = {
  theme: 'northpole',
  tour: true,
  windCap: 0,
  noCart: true,
  roofsGive: true,
  turf: { roughKeep: 0.28, roughDrag: 1.8, roughLie: 0.8, roughScatter: 0.12, fairwayRoll: 0.85, sandLie: 0.8, sandScatter: 0.2 },
};

// candy canes, stuck in the snow: a ball bounces off one
export const canes = (pts: [number, number][]): Post[] => pts.map(([x, y]) => ({ x, y, r: 0.5, h: 15, look: 'post' as const }));

// snow-loaded firs
export const firs = (pts: V2[], every: number, seed: string, out: 1 | -1, rows = 1): Post[] =>
  treeLine(pts, every, `pole:${seed}`, 5, rows, out, 13).map((p) => ({ ...p, look: 'snowpine' as const }));

// wrapped presents, in play: lively sides that kick a ball back out. [x, y, size]
export function presents(list: [number, number, number][]) {
  return {
    walls: list.flatMap(([x, y, s]) => boxWalls(x, y, s, s, s * 0.8)),
    // a ball that lands on one tumbles off the side
    roofs: list.map(([x, y, s]) => ({ poly: rect(x - s / 2, y - s / 2, x + s / 2, y + s / 2), h: s * 0.8, top: s * 0.8 + 0.4 })),
    decor: list.map(([x, y, s]) => ({ kind: 'present', x, y, scale: s })),
  };
}
