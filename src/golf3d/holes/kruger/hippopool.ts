// Hole 2, the Hippo Pool (par 3, 177 yd as shown): over a pool of hippos to a cupcake green on a tongue of land, water in
// front and all down the right.
// The play: a long iron at the middle of the green. The right pins hang over the water.
// The bail-out: short and left there's a strip of fairway, dry all the way, for a pitch along the green.
// The secret: Hippo Back. They're dry land while they're up. Skip a low one off a hippo and it kicks on toward the green.
import { band, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { BUSH, SIDE, acacias, cupcake, edgeOf, hippoAt, koppies, mounds, pinsOn, profile, scrub, thorns } from './common';

const GREEN = { x: 6, y: 308, rx: 17, ry: 13 };
const BASE = 6.2;
const BOUNDS = { x0: -170, y0: -110, x1: 200, y1: 410 };
const POOL: V2[] = [
  { x: -46, y: 142 },
  { x: 30, y: 126 },
  { x: 120, y: 138 },
  { x: 164, y: 200 },
  { x: 156, y: 280 },
  { x: 110, y: 356 },
  { x: 56, y: 350 },
  { x: 41, y: 336 },
  { x: 37, y: 312 },
  { x: 33, y: 296 },
  { x: 12, y: 286 },
  { x: -14, y: 291 },
  { x: -32, y: 276 },
  { x: -52, y: 200 },
];
const cake = cupcake(GREEN, BASE, 4.4, [0.6, -0.7], 1, [], 3);
const traps = [greenside(GREEN, 0, 343, 17, 6, 4, 3.4, 0, SIDE)];

export const hippopool: Hole = {
  ...BUSH,
  id: 'hippopool',
  name: 'The Hippo Pool',
  par: 3,
  yards: 177,
  blurb: 'All carry over the hippos. Water short and all down the right. There’s dry land short left if you want it.',
  teeTip: 'A long iron. Short is hippos, right is hippos. Left is dry.',
  tee: { x: 0, y: 68 },
  cup: pinsOn(GREEN, [[-11, -4]])[0],
  pins: pinsOn(GREEN, [[11, -4], [-11, -4], [-10, 6], [10, 6]]),
  aim: 0.02,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rough',
  regions: [
    { poly: rect(-13, 55, 13, 81), surface: 'fairway' },
    { poly: band([{ x: -78, y: 214 }, { x: -58, y: 262 }, { x: -44, y: 292 }], 15), surface: 'fairway' },
    ...cake.regions,
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: POOL, level: 4, look: 'lake' }],
  drop: { x: -62, y: 238 },
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 38],
      [98, 33],
      [130, 7],
      [270, 7],
      [306, BASE],
      [350, BASE + 3],
      [410, BASE + 12],
    ]),
    { kind: 'disc', x: 0, y: 68, r: 16, h: 34, edge: 8, op: 'set' },
    // the pool's bed
    { kind: 'hill', x: -120, y: 230, r: 70, h: 12 },
    ...cake.pieces,
    { kind: 'pond', poly: POOL, h: -5, edge: 7, op: 'set' },
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...thorns([{ x: -110, y: 120 }, { x: -104, y: 300 }, { x: -24, y: 360 }, { x: 80, y: 372 }], 34, 'hp', 1, 2),
    ...acacias([[-74, 292, 26], [44, 354, 24], [-84, 100, 24]]),
    ...scrub([[-64, 150], [-44, 312], [-92, 196], [-30, 340]]),
    ...koppies([[180, 240, 14], [-66, 130, 11]]),
    ...mounds([[-100, 250, 8]]),
  ],
  movers: [hippoAt('hippo-1', 8, 232, 2.4, 11, 0), hippoAt('hippo-2', 34, 196, 0.5, 11, 9), hippoAt('hippo-3', 72, 254, 3.6, 11, 17), hippoAt('hippo-4', -24, 190, 5.4, 11, 25), hippoAt('hippo-5', 88, 180, 1.4, 11, 31)],
  pushes: [],
  zones: [],
  secret: { name: '', zone: '', hint: '' },
  flyover: [{ x: 0, y: 40 }, { x: 6, y: 140 }, { x: 8, y: 220 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: 68 },
    { kind: 'sign', x: 22, y: 56, rot: 0 },
    { kind: 'crossing', x: -20, y: 76, label: 'NO SWIMMING|Hippos' },
    { kind: 'beasts', label: 'crocodile', x: -62, y: 200, rot: 0.5 },
    { kind: 'beasts', label: 'crocodile', x: 60, y: 362, rot: 4 },
    { kind: 'beasts', label: 'elephant', x: 176, y: 330, rot: 3.4, size: [2, 26, 0] },
    { kind: 'beasts', label: 'impala', x: -130, y: 200, rot: 0.2, size: [6, 40, 0] },
  ],
};
