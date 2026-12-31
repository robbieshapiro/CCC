// Hole 6, Pride Rock (par 4, 540 yd as shown), the finale: off the top of the escarpment, 72 ft up, over a river gorge to a
// fairway that runs away on the angle, then over the lions' den to a green under Pride Rock, the lodge lit up behind.
// The play: a driver at the left half of the fairway, over the gorge and short of the first pit, and a wood over the second.
// The trouble: the gorge is all carry, and it eats further into the right. The den is a pit of river sand across the front.
// The lionesses walk it.
// The bail-out: a wood down the short left side of the fairway, then a lay-up short of the den: a five, no worse.
// The secret: the Lion's Road. A track falls round the left of the den to the green, for a long one run in.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, acacias, baobab, edgeOf, koppies, mounds, pinsOn, profile, scrub, shelfGreen, thorns, walker } from './common';

const TOP = 96;
const GREEN = { x: 90, y: 730, rx: 21, ry: 13 };
const BASE = 22;
const BOUNDS = { x0: -190, y0: -100, x1: 260, y1: 850 };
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
  { x: -48, y: 300 },
  { x: -30, y: 360 },
  { x: 0, y: 422 },
];
const ROAD: V2[] = [
  { x: -34, y: 440 },
  { x: -44, y: 520 },
  { x: -16, y: 620 },
  { x: 42, y: 712 },
];
// the den, two pits of it: one where a long drive would run to, one across the front of the green
const den = [bunker(2, 470, 24, 15, 2, 4.8, 0.2), bunker(48, 466, 26, 17, 4, 4.8, 0.3), bunker(84, 430, 12, 20, 6, 4.6, -0.5), bunker(70, 692, 18, 11, 2, 5, 0), bunker(104, 696, 15, 11, 6, 5, 0)];
const traps = [greenside(GREEN, 120, 734, 6, 12, 3, 3.8, 0), greenside(GREEN, 88, 754, 18, 5.5, 5, 3.8, 0)];
const wing = bunker(-62, 370, 9, 18, 5, 3, -0.4);

export const priderock: Hole = {
  ...BUSH,
  id: 'priderock',
  name: 'Pride Rock',
  par: 4,
  yards: 540,
  blurb: 'Off the top of the escarpment, over the gorge, then over the lions. The lodge is behind the green. Enjoy the walk.',
  teeTip: 'Driver at the left half. Hit it too well and you’re in with the lions.',
  tee: { x: 0, y: -10 },
  cup: pinsOn(GREEN, [[-14, 5]])[0],
  pins: pinsOn(GREEN, [[-14, -4], [14, -5], [-14, 5], [13, 5]]),
  aim: -0.03,
  maxTime: 30,
  noCart: true,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rough',
  regions: [
    { poly: rect(-13, -23, 13, 3), surface: 'fairway' },
    { poly: band(GORGE, 56), surface: 'rock' },
    { poly: band(LINE, 21), surface: 'fairway' },
    { poly: band([{ x: 26, y: 546 }, { x: 56, y: 634 }], 19), surface: 'fairway' },
    { poly: band(ROAD, 8), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 3, GREEN.ry + 3, 2, 0.05), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 2, 0.05), surface: 'green' },
    wing.region,
    ...den.map((t) => t.region),
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(GORGE, 38), level: 2, look: 'lake' }],
  drop: { x: -40, y: 322 },
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, TOP],
      [20, TOP - 1],
      [44, 76],
      [120, 40],
      [220, 26],
      [330, 24],
      [440, 23],
      [560, 20],
      [728, BASE],
      [760, BASE + 4],
      [850, BASE + 10],
    ]),
    { kind: 'disc', x: 0, y: -10, r: 16, h: TOP, edge: 8, op: 'set' },
    { kind: 'channel', pts: GORGE, width: 52, depth: 32 },
    { kind: 'hill', x: -130, y: 460, r: 110, h: 20 },
    { kind: 'hill', x: -20, y: 370, r: 28, h: 1.6 },
    { kind: 'hill', x: 36, y: 570, r: 26, h: 1.4 },
    ...shelfGreen(GREEN, BASE, [0.4, -0.85], 2.8, [[-40, 0, 40, 40, 0.8]]),
    ...den.flatMap((t) => t.pieces),
    ...traps.flatMap((t) => t.pieces),
    ...wing.pieces,
    { kind: 'embankment', pts: ROAD, h: [25, 30, 25.5, BASE + 0.4], width: 8, edge: 12 },
    { kind: 'channel', pts: ROAD, width: 8, depth: 0.6 },
  ],
  walls: [],
  posts: [
    ...thorns([{ x: -90, y: 330 }, { x: -70, y: 440 }, { x: -44, y: 540 }], 34, 'pr-l', 1, 2),
    ...thorns([{ x: 84, y: 430 }, { x: 130, y: 540 }, { x: 150, y: 660 }], 34, 'pr-r', -1, 2),
    ...acacias([[36, 768, 26], [128, 704, 22], [-60, 640, 26], [104, 474, 22]]),
    ...scrub([[-84, 330], [14, 376], [-34, 480], [84, 520], [4, 560], [124, 640], [18, 700]]),
    ...koppies([[-150, 330, 22], [190, 520, 20], [-60, 60, 18], [70, 40, 20]]),
    ...mounds([[96, 500, 8], [-66, 470, 9]]),
    baobab(-110, 610, 46),
  ],
  movers: [walker('lioness-1', 'lioness', 28, 480, 34, 8, 50, 0.1, 0.2), walker('lioness-2', 'lioness', 86, 694, 26, 5, 42, 0.55, 0), walker('lion-1', 'lion', 30, 516, 46, 9, 74, 0.3, 0.1)],
  pushes: [],
  zones: [{ id: 'lionsroad', poly: band(ROAD, 8) }],
  secret: { name: 'The Lion’s Road', zone: 'lionsroad', hint: 'A track falls round the left of the lions’ den to the green. Run a long one in along it.' },
  flyover: [{ x: 0, y: -34 }, { x: -20, y: 350 }, { x: 40, y: 580 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -10 },
    { kind: 'sign', x: 22, y: -22, rot: 0 },
    { kind: 'crossing', x: -20, y: 0, label: 'STAY IN CAR|Lions' },
    { kind: 'priderock', x: 152, y: 762, rot: 3.5 },
    { kind: 'lodge', x: 40, y: 800, rot: 0.1 },
    { kind: 'beasts', label: 'giraffe', x: -120, y: 520, rot: 0.4, size: [3, 44, 0] },
    { kind: 'beasts', label: 'elephant', x: 190, y: 440, rot: 3, size: [2, 30, 0] },
    { kind: 'beasts', label: 'wildebeest', x: -140, y: 400, rot: 0.8, size: [7, 50, 0] },
    { kind: 'gamedrive', x: -150, y: 640, rot: 1.5, size: [180, 0, 0] },
  ],
};
