// Hole 5, Seven Falls (par 4, 525 yd as shown, playing shorter off the cliff), the hard one. Off a cliff, ninety feet down over the river into its
// valley: water all the way down the left, a hot pool on the right, and the river again in front of a green under the falls.
// The play: everything you have at the middle of the valley floor, then a long iron over the river at the falls.
// The bail-out: a wood short of the hot pool on the right, and three shots to the green. No shame in it.
// The secret: the Dancer's Road. The old road from the story runs down under the right-hand wall and over a stone bridge to the
// green. A drive that finds it runs on and on.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH } from '../woods';
import { IZU, blackPines, cedars, edgeOf, lava, pinsOn, profile, sandRound, shelfGreen } from './common';

const TOP = 104;
const LAND = 14;
const GREEN = { x: -14, y: 596, rx: 18, ry: 15 };
const BOUNDS = { x0: -220, y0: -200, x1: 220, y1: 820 };
const RIVER: V2[] = [
  { x: 220, y: 172 },
  { x: 60, y: 180 },
  { x: -20, y: 206 },
  { x: -50, y: 262 },
  { x: -48, y: 400 },
  { x: -42, y: 500 },
  { x: 8, y: 541 },
  { x: 90, y: 536 },
  { x: 220, y: 520 },
];
// the river above the bend, from the pool under the falls round the left of the green
const HEAD: V2[] = [
  { x: -20, y: 668 },
  { x: -60, y: 640 },
  { x: -62, y: 560 },
  { x: -44, y: 502 },
];
const ROAD: V2[] = [
  { x: 50, y: 392 },
  { x: 54, y: 450 },
  { x: 48, y: 540 },
  { x: 24, y: 574 },
  { x: 2, y: 588 },
];
const FAIRWAY: V2[] = [
  { x: 4, y: 246 },
  { x: 2, y: 380 },
  { x: 8, y: 482 },
];
// a hot pool under the right-hand wall, where a pushed drive comes down
const HOT = { x: 66, y: 312, rx: 21, ry: 72 };
const FALLS = { x: -20, y: 706 };
const mid = bunker(28, 396, 6, 14, 3, FAIRWAY_DEPTH, 0);
const traps = sandRound(GREEN, [[65, 10, 5], [-15, 12, 6], [-150, 7, 4]]);

export const sevenfalls: Hole = {
  ...IZU,
  id: 'sevenfalls',
  name: 'Seven Falls',
  par: 4,
  greenFirm: 0.56,
  noCart: true,
  yards: 525,
  blurb: 'The hard one. Off the cliff into the valley, the river down the left, a hot pool on the right, and the river again in front of a green under the falls.',
  teeTip: 'Driver at the falls. Both sides are wet. A bogey here is a good score.',
  tee: { x: 0, y: -124 },
  cup: pinsOn(GREEN, [[0, -6]])[0],
  pins: pinsOn(GREEN, [[0, -6], [8, 4], [-8, 3], [0, 7]]),
  aim: 0.01,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  regions: [
    { poly: rect(-14, -138, 14, -110), surface: 'fairway' },
    { poly: band(FAIRWAY, 25), surface: 'fairway' },
    { poly: band(ROAD, 8), surface: 'path' },
    // the cliff under the tee, and the one the falls come over
    { poly: rect(-216, -66, 216, 44), surface: 'rock' },
    { poly: rect(FALLS.x - 80, FALLS.y - 4, FALLS.x + 80, FALLS.y + 70), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[mid, ...traps].map((t) => t.region),
  ],
  water: [
    { poly: band(RIVER, 24), level: LAND - 4, look: 'lake' },
    { poly: band(HEAD, 18), level: LAND - 4, look: 'lake' },
    { poly: blob(HOT.x, HOT.y, HOT.rx, HOT.ry, 4, 0.08), level: LAND - 2, look: 'lake' },
    { poly: blob(FALLS.x, 676, 40, 17, 2, 0.08), level: LAND - 4, look: 'lake' },
  ],
  drops: [{ x: 6, y: 460 }, { x: 4, y: 300 }],
  terrain: [
    ...profile(-900, 900, [
      [-900, TOP],
      [-100, TOP],
      [40, 34],
      [140, LAND + 1],
      [300, LAND],
      [900, LAND],
      [1000, LAND + 40],
    ]),
    { kind: 'disc', x: 0, y: -124, r: 18, h: TOP + 1, edge: 8, op: 'set' },
    // the valley's walls
    { kind: 'embankment', pts: [{ x: 230, y: 60 }, { x: 226, y: 900 }], h: [86, 86], width: 60, edge: 84 },
    { kind: 'embankment', pts: [{ x: -260, y: 60 }, { x: -256, y: 900 }], h: [90, 90], width: 60, edge: 96 },
    { kind: 'hill', x: 0, y: 330, r: 34, h: 1.6 },
    { kind: 'box', x0: FALLS.x - 80, y0: FALLS.y, x1: FALLS.x + 80, y1: FALLS.y + 70, h: 96, edge: 12, op: 'set' },
    { kind: 'channel', pts: RIVER, width: 27, depth: 10 },
    { kind: 'channel', pts: HEAD, width: 20, depth: 10 },
    ...[-54, -36, -18, 0, 18, 36, 54].map((d) => ({ kind: 'disc' as const, x: HOT.x, y: HOT.y + d, r: 15, h: LAND - 6, edge: 7, op: 'set' as const })),
    ...[-22, 0, 22].map((x) => ({ kind: 'disc' as const, x: FALLS.x + x, y: 676, r: 18, h: LAND - 9, edge: 6, op: 'set' as const })),
    ...shelfGreen(GREEN, LAND + 0.6, [0.3, -0.9], 1.5, [[-42, 0, 42, 42, 0.6]]),
    ...[mid, ...traps].flatMap((t) => t.pieces),
    // the stone bridge, and a groove down the road
    { kind: 'embankment', pts: [{ x: 51, y: 494 }, { x: 48, y: 540 }, { x: 30, y: 568 }], h: [LAND, LAND, LAND], width: 9, edge: 5 },
    { kind: 'channel', pts: ROAD, width: 9, depth: 0.7, taper: 14 },
  ],
  posts: [
    ...lava([[-96, 300, 14], [-92, 440, 12], [86, 356, 13], [92, 470, 16], [-96, 600, 14], [60, 640, 12], [-56, 700, 12]]),
    ...blackPines([[88, 250, 28], [98, 420, 30], [-100, 520, 28], [74, 600, 30]]),
    ...cedars([[-104, 220, 50], [-110, 370, 54], [112, 310, 52], [116, 560, 54], [96, 660, 50], [-116, 660, 52]]),
  ],
  zones: [{ id: 'dancersroad', poly: band(ROAD, 9) }],
  secret: { name: "The Dancer's Road", zone: 'dancersroad', hint: 'The old road runs down under the right-hand wall and over a stone bridge to the green. A ball that finds it keeps going.' },
  flyover: [
    { x: 0, y: -150 },
    { x: 2, y: 260 },
    { x: 4, y: 460 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -124 },
    { kind: 'sign', x: 22, y: -136, rot: 0 },
    { kind: 'falls', x: FALLS.x, y: FALLS.y, rot: 0, scale: 100 },
    { kind: 'smallfalls', x: -164, y: 340, rot: 1.571, scale: 66 },
    { kind: 'smallfalls', x: 140, y: 440, rot: -1.571, scale: 60 },
    { kind: 'stonebridge', x: 49, y: 531, rot: 1.6, scale: 58 },
    { kind: 'steam', x: HOT.x, y: HOT.y, size: [30, 100, 0] },
    { kind: 'stonelantern', x: 70, y: 500 },
    { kind: 'dancer', x: 74, y: 566, rot: -1 },
    { kind: 'monkeys', x: 92, y: 520, rot: -1.4 },
    { kind: 'heron', x: -74, y: 340, rot: 1 },
  ],
};
