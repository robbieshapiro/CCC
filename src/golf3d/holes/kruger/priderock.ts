// Hole 6, Pride Rock (par 4, 425 yd as shown), the finale: off the top of the escarpment, 72 ft up, over a river gorge to a
// fairway that snakes away left, then right over the lions' den to a cupcake green under Pride Rock, the lodge lit behind.
// The play: a driver or a wood at the left half of the fairway, over the gorge and short of the first pit, then an iron.
// The trouble: the gorge is all carry, and it eats further into the right. The den is a pit of river sand across the front.
// The lionesses walk it.
// The bail-out: round the left of the first pit, then a pitch over the den: a five, no worse.
// The secret: the Lion's Road. A track falls round the left of the den to the green, for a long one run in.
import { band, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, SIDE, acacias, baobab, cupcake, edgeOf, koppies, mounds, pinsOn, profile, scrub, thorns, walker, winding } from './common';

const TOP = 96;
const GREEN = { x: 96, y: 560, rx: 16, ry: 12.5 };
const BASE = 22;
const BOUNDS = { x0: -190, y0: -100, x1: 260, y1: 690 };
const GORGE: V2[] = [
  { x: -240, y: 178 },
  { x: -80, y: 206 },
  { x: 20, y: 236 },
  { x: 100, y: 300 },
  { x: 136, y: 370 },
  { x: 172, y: 440 },
  { x: 330, y: 480 },
];
const LINE: V2[] = [
  { x: -56, y: 280 },
  { x: -66, y: 318 },
  { x: -36, y: 356 },
  { x: -42, y: 398 },
  { x: -14, y: 426 },
  { x: -26, y: 466 },
  { x: 6, y: 494 },
  { x: 40, y: 500 },
];
const ROAD: V2[] = [
  { x: -62, y: 420 },
  { x: -64, y: 480 },
  { x: -26, y: 532 },
  { x: 26, y: 556 },
  { x: 71, y: 562 },
];
// the den, two pits of it: where a long drive would run to, one across the front of the green
const den = [bunker(16, 442, 17, 13, 2, 4.8, 0.2), bunker(64, 446, 24, 14, 4, 4.8, 0.2), bunker(52, 408, 22, 13, 3, 4.6, 0.4), bunker(96, 420, 12, 17, 6, 4.6, -0.5), bunker(74, 523, 18, 9, 2, 5, 0), bunker(112, 523, 16, 9, 6, 5, 0)];
const cake = cupcake(GREEN, BASE, 4.6, [0.4, -0.85], 1, [[-40, 0, 40, 40, 0.4]], 2);
const traps = [greenside(GREEN, 98, 594, 18, 6, 5, 3.8, 0, SIDE - 2), greenside(GREEN, 135, 562, 6, 12, 3, 3.8, 0, SIDE - 2)];
const wing = bunker(-66, 398, 8, 17, 5, 3.4, -0.1);

export const priderock: Hole = {
  ...BUSH,
  id: 'priderock',
  name: 'Pride Rock',
  par: 4,
  yards: 424,
  blurb: 'Off the top of the escarpment, over the gorge, then over the lions. The lodge is behind the green. Enjoy the walk.',
  teeTip: 'A driver or a wood at the left half leaves an iron. Hit it too well and you’re in with the lions.',
  tee: { x: 0, y: -10 },
  cup: pinsOn(GREEN, [[-10, 4]])[0],
  pins: pinsOn(GREEN, [[-10, -4], [10, -4], [-10, 5], [9, 6]]),
  aim: -0.09,
  maxTime: 30,
  noCart: true,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rough',
  regions: [
    { poly: rect(-13, -23, 13, 3), surface: 'fairway' },
    { poly: band(GORGE, 56), surface: 'rock' },
    { poly: band(winding(LINE), 14), surface: 'fairway' },
    cake.regions[0],
    { poly: band(ROAD, 8), surface: 'path' },
    ...cake.regions.slice(1),
    wing.region,
    ...den.map((t) => t.region),
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(GORGE, 38), level: 2, look: 'lake' }],
  drop: { x: -60, y: 312 },
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, TOP],
      [20, TOP - 1],
      [44, 76],
      [120, 40],
      [220, 26],
      [330, 24],
      [440, 23],
      [500, 21],
      [560, BASE],
      [600, BASE + 4],
      [690, BASE + 10],
    ]),
    { kind: 'disc', x: 0, y: -10, r: 16, h: TOP, edge: 8, op: 'set' },
    { kind: 'channel', pts: GORGE, width: 52, depth: 32 },
    { kind: 'hill', x: -130, y: 460, r: 110, h: 20 },
    { kind: 'hill', x: -44, y: 376, r: 26, h: 1.6 },
    ...cake.pieces,
    ...den.flatMap((t) => t.pieces),
    ...traps.flatMap((t) => t.pieces),
    ...wing.pieces,
    { kind: 'embankment', pts: ROAD, h: [25, 30, 27.5, 26, BASE + 6], width: 8, edge: 12 },
    { kind: 'channel', pts: ROAD, width: 8, depth: 0.6 },
  ],
  walls: [],
  posts: [
    ...thorns([{ x: -96, y: 300 }, { x: -86, y: 420 }, { x: -72, y: 530 }], 34, 'pr-l', 1, 2),
    ...thorns([{ x: 136, y: 440 }, { x: 156, y: 540 }], 34, 'pr-r', -1, 2),
    ...acacias([[48, 604, 26], [10, 380, 21], [-76, 560, 26], [104, 474, 22]]),
    ...scrub([[-92, 330], [-6, 372], [-46, 450], [40, 476], [0, 520], [146, 500], [20, 580]]),
    ...koppies([[-150, 330, 22], [200, 520, 20], [-60, 60, 18], [70, 40, 20]]),
    ...mounds([[34, 420, 7], [-84, 450, 9]]),
    baobab(-120, 540, 46),
  ],
  movers: [walker('lioness-1', 'lioness', 44, 474, 36, 8, 52, 0.1, 0.1), walker('lioness-2', 'lioness', 92, 519, 26, 4, 42, 0.55, 0), walker('lion-1', 'lion', 4, 480, 40, 9, 66, 0.3, 0.4)],
  pushes: [],
  zones: [{ id: 'lionsroad', poly: band(ROAD, 8) }],
  secret: { name: 'The Lion’s Road', zone: 'lionsroad', hint: 'A track falls round the left of the lions’ den to the green. Run a long one in along it.' },
  flyover: [{ x: 0, y: -34 }, { x: -20, y: 350 }, { x: -10, y: 450 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -10 },
    { kind: 'sign', x: 22, y: -22, rot: 0 },
    { kind: 'crossing', x: -20, y: 0, label: 'STAY IN CAR|Lions' },
    { kind: 'priderock', x: 160, y: 594, rot: 3.5 },
    { kind: 'lodge', x: 40, y: 642, rot: 0.1 },
    { kind: 'beasts', label: 'giraffe', x: -130, y: 480, rot: 0.4, size: [3, 44, 0] },
    { kind: 'beasts', label: 'elephant', x: 190, y: 440, rot: 3, size: [2, 30, 0] },
    { kind: 'beasts', label: 'wildebeest', x: -140, y: 400, rot: 0.8, size: [7, 50, 0] },
    { kind: 'gamedrive', x: -150, y: 560, rot: 1.5, size: [180, 0, 0] },
  ],
};
