// The Southern Lakes: what its holes share. Central Otago, New Zealand, the week after Christmas: midsummer, late on a
// long, clear evening, with the light going gold on the mountains. A glacial lake the colour of turquoise, braided
// rivers in gorges of grey schist, vineyards, Lombardy poplars and red beech. Off the grass is golden tussock: it
// grabs a landing ball and takes a little off the next swing. The fairways run firm and dry; the bunkers are grey
// schist sand. And the nor'wester blows down the lake every day, 10 to 12 mph.
import type { Hole, Piece, Post, V2 } from '../../types';
import { treeLine } from '../woods';

// tussock: a landing ball keeps about a quarter of its pace, a full club gets six tenths out and it can come off the
// face; firm, dry summer fairways; coarse schist sand in the bunkers
export const TUSSOCK_TURF: NonNullable<Hole['turf']> = { roughKeep: 0.25, roughDrag: 1.8, roughLie: 0.6, roughScatter: 0.36, fairwayRoll: 0.86, sandLie: 0.62, sandScatter: 0.4 };

// the nor'wester, eased (Dec 23, Robbie: tighter, not windier): a gale day here never blows more than 12 mph, gusts
// included, so the holes are hard for their shape and not for the weather
export const LAKES_WIND = 12;

// red beech: dark, dense crowns (see treeLine in ../woods)
export const beeches = (pts: V2[], every: number, seed: string, out: 1 | -1, rows = 1): Post[] =>
  treeLine(pts, every, `lakes:${seed}`, 6, rows, out, 13).map((p) => ({ ...p, look: 'beech' as const }));

// Lombardy poplars: tall and slim, in a row along a lane or a vineyard's edge
export const poplars = (pts: V2[], every: number, seed: string, out: 1 | -1): Post[] =>
  treeLine(pts, every, `lakes:${seed}`, 2, 1, out, 10).map((p) => ({ ...p, r: 3, h: 40 + (p.h % 14), soft: true, look: 'poplar' as const }));

// schist tors: solid grey stacks of rock
export const tors = (at: [number, number, number][]): Post[] => at.map(([x, y, h]) => ({ x, y, r: 4, h, look: 'rock' as const }));

export { profile, cliff } from '../powder/common';
export { slope, stoneBridge } from '../atlantic/common';

// The lake bed off a shore: the bank falls `bank` ft from the shore line down to `depth` under the water, and stays
// there out past the grounds. `off` is the way out into the lake, as a unit step ({ x: -1, y: 0 }: the lake is left).
export const lakebed = (shore: V2[], off: V2, depth = -8, bank = 34) => ({
  kind: 'embankment' as const,
  pts: shore.map((p) => ({ x: p.x + off.x * 240, y: p.y + off.y * 240 })),
  h: shore.map(() => depth),
  width: 240 - bank,
  edge: bank,
});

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
