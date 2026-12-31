// Hole 2, the Hippo Pool (par 3, 235 yd as shown): over a pool of hippos to a green on a tongue of land, water in front
// and all down the right.
// The play: a wood at the middle of the green. The right pins hang over the water.
// The bail-out: short and left there's a strip of fairway, dry all the way, for a pitch along the green.
// The secret: Hippo Back. They're dry land while they're up. Skip a low one off a hippo and it kicks on toward the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { BUSH, acacias, edgeOf, hippoAt, koppies, mounds, pinsOn, profile, scrub, shelfGreen, thorns } from './common';

const GREEN = { x: 6, y: 308, rx: 24, ry: 11.5 };
const BASE = 6.2;
const BOUNDS = { x0: -170, y0: -110, x1: 200, y1: 410 };
const POOL: V2[] = [
  { x: -44, y: 70 },
  { x: 30, y: 52 },
  { x: 120, y: 66 },
  { x: 164, y: 150 },
  { x: 156, y: 280 },
  { x: 110, y: 356 },
  { x: 56, y: 350 },
  { x: 36, y: 334 },
  { x: 33, y: 312 },
  { x: 31, y: 298 },
  { x: 12, y: 290 },
  { x: -12, y: 294 },
  { x: -30, y: 278 },
  { x: -50, y: 180 },
];
const traps = [greenside(GREEN, -24, 308, 6, 11, 2, 3.8, 0), greenside(GREEN, 0, 329, 19, 6, 4, 4, 0)];

export const hippopool: Hole = {
  ...BUSH,
  id: 'hippopool',
  name: 'The Hippo Pool',
  par: 3,
  yards: 235,
  blurb: 'All carry over the hippos. Water short and all down the right. There’s dry land short left if you want it.',
  teeTip: 'A full wood. Short is hippos, right is hippos. Left is dry.',
  tee: { x: 0, y: -16 },
  cup: pinsOn(GREEN, [[18, -2]])[0],
  pins: pinsOn(GREEN, [[18, -2], [-17, -3], [-15, 5], [16, 4]]),
  aim: 0.02,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rough',
  regions: [
    { poly: rect(-13, -29, 13, -3), surface: 'fairway' },
    { poly: band([{ x: -78, y: 214 }, { x: -58, y: 262 }, { x: -44, y: 292 }], 15), surface: 'fairway' },
    // mown down to the water, so you can see what you're hitting at, and a short one trickles back in
    { poly: blob(4, 299, 20, 9, 2, 0.05), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 3, GREEN.ry + 3, 3, 0.05), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.05), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: POOL, level: 4, look: 'lake' }],
  drop: { x: -62, y: 238 },
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 34],
      [16, 33],
      [54, 7],
      [270, 7],
      [306, BASE],
      [350, BASE + 3],
      [410, BASE + 12],
    ]),
    { kind: 'disc', x: 0, y: -16, r: 16, h: 34, edge: 8, op: 'set' },
    // the pool's bed
    { kind: 'hill', x: -120, y: 230, r: 70, h: 12 },
    ...shelfGreen(GREEN, BASE, [0.7, -0.7], 2.6, [[-40, -40, -2, 40, 0.8]]),
    { kind: 'pond', poly: POOL, h: -5, edge: 7, op: 'set' },
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...thorns([{ x: -110, y: 120 }, { x: -104, y: 300 }, { x: -24, y: 360 }, { x: 80, y: 372 }], 34, 'hp', 1, 2),
    ...acacias([[-74, 292, 26], [44, 354, 24], [-84, 30, 24]]),
    ...scrub([[-64, 150], [-44, 312], [-92, 196], [-30, 340]]),
    ...koppies([[180, 240, 14], [-60, 60, 11]]),
    ...mounds([[-100, 250, 8]]),
  ],
  movers: [hippoAt('hippo-1', 8, 232, 2.4, 11, 0), hippoAt('hippo-2', 34, 196, 0.5, 11, 9), hippoAt('hippo-3', 72, 254, 3.6, 11, 17), hippoAt('hippo-4', -10, 150, 5.4, 11, 25), hippoAt('hippo-5', 84, 130, 1.4, 11, 31)],
  pushes: [],
  zones: [],
  secret: { name: '', zone: '', hint: '' },
  flyover: [{ x: 0, y: -40 }, { x: 10, y: 90 }, { x: 10, y: 210 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -16 },
    { kind: 'sign', x: 22, y: -28, rot: 0 },
    { kind: 'crossing', x: -20, y: -8, label: 'NO SWIMMING|Hippos' },
    { kind: 'beasts', label: 'crocodile', x: -62, y: 200, rot: 0.5 },
    { kind: 'beasts', label: 'crocodile', x: 60, y: 362, rot: 4 },
    { kind: 'beasts', label: 'elephant', x: 176, y: 330, rot: 3.4, size: [2, 26, 0] },
    { kind: 'beasts', label: 'impala', x: -130, y: 200, rot: 0.2, size: [6, 40, 0] },
  ],
};
