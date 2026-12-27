// Hole 4, The Bamboo Path (par 4, 465 yd as shown). A sharp dogleg left round a grove of bamboo forty feet tall.
// The bold line: a driver high over the near corner of the grove, for a wedge in.
// The safe line: a driver to the corner, and a mid iron over the carp pond.
// The bail-out: there isn't one but the fairway. The stream runs down the right, round behind the corner and past the green.
// The secret: the Bamboo Path. The stone path runs straight through the grove. From its mouth, just off the tee, a low
// runner goes all the way to the far side.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH } from '../woods';
import { IZU, bamboo, cedars, cherries, edgeOf, pinsOn, profile, sandRound, shelfGreen } from './common';

const LAND = 16;
const GREEN = { x: -236, y: 448, rx: 17, ry: 15 };
const BOUNDS = { x0: -340, y0: -140, x1: 170, y1: 590 };
const FAIRWAY: V2[] = [
  { x: 0, y: 120 },
  { x: 2, y: 290 },
  { x: -26, y: 356 },
  { x: -90, y: 404 },
  { x: -138, y: 424 },
];
const PATH: V2[] = [
  { x: -30, y: 128 },
  { x: -92, y: 236 },
  { x: -160, y: 320 },
  { x: -216, y: 398 },
  { x: -226, y: 428 },
];
const STREAM: V2[] = [
  { x: 128, y: 40 },
  { x: 76, y: 130 },
  { x: 72, y: 270 },
  { x: 52, y: 364 },
  { x: 6, y: 412 },
  { x: -60, y: 460 },
  { x: -130, y: 494 },
  { x: -230, y: 510 },
  { x: -340, y: 504 },
];
// the carp pond, between the fairway and the green
const POND = { x: -187, y: 440, rx: 18, ry: 32 };
const corner = bunker(36, 300, 8, 18, 3, FAIRWAY_DEPTH, 0.1);
const inner = bunker(-78, 370, 13, 7, 4, FAIRWAY_DEPTH, 0.6);
const traps = sandRound(GREEN, [[140, 7, 5], [-85, 11, 6], [35, 12, 6]]);

export const bamboopath: Hole = {
  ...IZU,
  id: 'bamboopath',
  name: 'The Bamboo Path',
  par: 4,
  greenFirm: 0.6,
  yards: 465,
  blurb: 'Hard left round the bamboo, a stream down the right, a carp pond in front of the green. Or straight through, on the path.',
  teeTip: 'Driver to the corner. Everything after it is over water.',
  tee: { x: 0, y: -40 },
  cup: pinsOn(GREEN, [[-7, 6]])[0],
  pins: pinsOn(GREEN, [[-7, 6], [7, 6], [7, -6], [-7, -6]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  regions: [
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    { poly: band(FAIRWAY, 25), surface: 'fairway' },
    { poly: band(PATH, 8), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[corner, inner, ...traps].map((t) => t.region),
  ],
  water: [
    { poly: band(STREAM, 18), level: LAND - 4, look: 'lake' },
    { poly: blob(POND.x, POND.y, POND.rx, POND.ry, 5, 0.08), level: LAND - 2, look: 'lake' },
  ],
  drops: [{ x: 0, y: 270 }, { x: -126, y: 418 }],
  terrain: [
    ...profile(-1100, 900, [
      [-900, 40],
      [-18, 40],
      [130, 20],
      [300, LAND],
      [520, LAND],
      [660, LAND + 20],
      [1200, LAND + 80],
    ]),
    { kind: 'disc', x: 0, y: -40, r: 16, h: 41, edge: 8, op: 'set' },
    { kind: 'hill', x: 170, y: 210, r: 76, h: 14 },
    { kind: 'hill', x: -240, y: 250, r: 110, h: 16 },
    ...[-20, -7, 7, 20].map((d) => ({ kind: 'disc' as const, x: POND.x, y: POND.y + d, r: 13, h: LAND - 6, edge: 6, op: 'set' as const })),
    { kind: 'channel', pts: STREAM, width: 20, depth: 9 },
    ...shelfGreen(GREEN, LAND + 0.7, [0.8, -0.6], 1.7, [[-42, -42, 0, 42, 0.8]]),
    ...[corner, inner, ...traps].flatMap((t) => t.pieces),
    { kind: 'channel', pts: PATH, width: 9, depth: 0.9 },
  ],
  posts: [
    ...bamboo(-170, 100, -40, 372, 17, [{ pts: PATH, half: 14 }, { pts: FAIRWAY, half: 36 }]),
    ...cherries([[112, 120, 22], [106, 190, 23], [104, 250, 21], [84, 372, 22], [-286, 520, 22], [-168, 516, 21]]),
    ...cedars([[110, 420, 48], [78, 446, 52], [-20, 516, 50], [-90, 540, 54], [-306, 420, 50], [-310, 456, 46]]),
  ],
  zones: [{ id: 'bamboopath', poly: band(PATH, 9) }],
  secret: { name: 'The Bamboo Path', zone: 'bamboopath', hint: 'The stone path runs straight through the grove. From its mouth on the left, a low runner comes out the far side by the green, round the pond.' },
  flyover: [
    { x: 0, y: -66 },
    { x: 0, y: 240 },
    { x: -40, y: 366 },
    { x: -140, y: 424 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    { kind: 'torii', x: -26, y: 122, rot: -0.5, scale: 14 },
    { kind: 'stonelantern', x: -50, y: 122 },
    { kind: 'stonelantern', x: -192, y: 392 },
    { kind: 'temple', x: -236, y: 566, rot: 0.3 },
    { kind: 'stroll', x: -120, y: 556, rot: 0, size: [160, 0, 0] },
    { kind: 'deer', x: 110, y: 270, rot: 2 },
  ],
};
