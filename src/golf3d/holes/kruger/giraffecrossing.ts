// Hole 1, Giraffe Crossing (par 4, 450 yd as shown), a dogleg right. Off a lookout 56 ft above the plain, over a stream
// at the turn and round a koppie to a small green on a rise.
// The play: a long iron or a held wood to the corner, short of the stream, then a wood over it to the green. A driver
// straight on is wet.
// The bold line: a driver over the koppie, right of the trees, to the start of the second fairway. It leaves an iron.
// The bail-out: lay up on the second fairway for a pitch and a putt.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, acacias, koppies, mounds, pinsOn, profile, scrub, shelfGreen, thorns, walker } from './common';

const TOP = 66;
const GREEN = { x: 206, y: 564, rx: 20, ry: 13.5 };
const BASE = 18;
const BOUNDS = { x0: -150, y0: -104, x1: 330, y1: 680 };
const CORNER: V2[] = [
  { x: -4, y: 206 },
  { x: 0, y: 262 },
  { x: 4, y: 324 },
];
const ON: V2[] = [
  { x: 84, y: 424 },
  { x: 118, y: 466 },
  { x: 164, y: 520 },
];
const STREAM: V2[] = [
  { x: -190, y: 404 },
  { x: -50, y: 378 },
  { x: 40, y: 376 },
  { x: 112, y: 362 },
  { x: 190, y: 318 },
  { x: 370, y: 280 },
];
// the vlei, a marsh inside the turn: what a drive cut over the koppie has to clear
const VLEI: V2[] = [
  { x: 74, y: 352 },
  { x: 110, y: 330 },
  { x: 210, y: 296 },
  { x: 262, y: 330 },
  { x: 246, y: 408 },
  { x: 196, y: 436 },
  { x: 150, y: 422 },
  { x: 104, y: 398 },
];
// a pan of water tucked in by the green, where the giraffes drink
const PAN: V2[] = [
  { x: 216, y: 533 },
  { x: 252, y: 526 },
  { x: 290, y: 548 },
  { x: 286, y: 596 },
  { x: 250, y: 606 },
  { x: 231, y: 584 },
  { x: 230, y: 556 },
];
const traps = [greenside(GREEN, 177, 566, 6, 11, 2, 3.8, 0), greenside(GREEN, 212, 587, 17, 5.5, 5, 3.8, 0), greenside(GREEN, 198, 543, 11, 5.5, 3, 3.8, 0)];
const inner = bunker(150, 470, 9, 12, 6, 2.6, -0.6);
const corner = bunker(-34, 292, 7, 12, 3, 2.6, 0);

export const giraffecrossing: Hole = {
  ...BUSH,
  id: 'giraffecrossing',
  name: 'Giraffe Crossing',
  par: 4,
  yards: 450,
  blurb: 'Down off the lookout, over the stream and round the koppie. The giraffes have right of way.',
  teeTip: 'Lay up short of the stream, or go right with everything you have, over the koppie.',
  tee: { x: 0, y: -14 },
  cup: pinsOn(GREEN, [[-13, 5]])[0],
  pins: pinsOn(GREEN, [[14, -4], [-13, -5], [14, 5], [2, 8]]),
  aim: 0.01,
  bounds: BOUNDS,
  // the park fence, inside the turn
  border: [{ x: -146, y: -100 }, { x: 76, y: -100 }, { x: 92, y: 230 }, { x: 128, y: 318 }, { x: 264, y: 300 }, { x: 326, y: 360 }, { x: 326, y: 676 }, { x: -146, y: 676 }],
  base: 'rough',
  regions: [
    { poly: rect(-13, -27, 13, -1), surface: 'fairway' },
    { poly: band(CORNER, 23), surface: 'fairway' },
    { poly: band(ON, 21), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 3, GREEN.ry + 3, 2, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 2, 0.06), surface: 'green' },
    inner.region,
    corner.region,
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(STREAM, 17), level: 5, look: 'lake' }, { poly: VLEI, level: 5, look: 'lake' }, { poly: PAN, level: BASE - 2.4, look: 'lake' }],
  drops: [{ x: 2, y: 318 }, { x: 96, y: 432 }],
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, TOP],
      [18, TOP],
      [70, 46],
      [190, 12],
      [300, 10],
      [420, 12],
      [500, 14],
      [566, BASE],
      [680, BASE + 6],
    ]),
    { kind: 'disc', x: 0, y: -14, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the koppie, inside the turn, and the ground rising away beyond the elbow
    { kind: 'hill', x: 96, y: 300, r: 74, h: 26 },
    { kind: 'hill', x: -110, y: 380, r: 90, h: 14 },
    { kind: 'hill', x: 10, y: 268, r: 26, h: 1.4 },
    { kind: 'hill', x: 22, y: 346, r: 22, h: 1.2 },
    ...shelfGreen(GREEN, BASE, [0.6, -0.8], 2.8, [[-40, 1, 40, 40, 0.8]]),
    // (dug after the green, so the pan comes right up to it)
    { kind: 'pond', poly: band(STREAM, 17), h: -3, edge: 6, op: 'set' },
    { kind: 'pond', poly: VLEI, h: -3, edge: 9, op: 'set' },
    { kind: 'pond', poly: PAN, h: BASE - 8, edge: 5, op: 'set' },
    ...traps.flatMap((t) => t.pieces),
    ...corner.pieces,
    ...inner.pieces,
  ],
  walls: [],
  posts: [
    ...koppies([[74, 292, 17], [92, 318, 13], [104, 272, 15], [118, 300, 11]]),
    ...thorns([{ x: -46, y: 180 }, { x: -52, y: 330 }, { x: -20, y: 430 }, { x: 70, y: 500 }], 34, 'gc-l', 1, 2),
    ...thorns([{ x: 214, y: 448 }, { x: 240, y: 500 }], 34, 'gc-r', -1, 2),
    ...acacias([[52, 226, 26], [250, 600, 28], [160, 612, 25], [70, 330, 21]]),
    ...scrub([[-34, 240], [36, 246], [-34, 340], [44, 440], [84, 484], [172, 588], [120, 540]]),
    ...mounds([[-44, 262, 9], [176, 470, 8], [96, 510, 6]]),
  ],
  movers: [walker('giraffe-1', 'giraffe', 2, 270, 62, 14, 74, 0.1, 0.12), walker('giraffe-2', 'giraffe', 0, 278, 70, 18, 84, 0.18, 0.12), walker('giraffe-3', 'giraffe', 118, 462, 58, 10, 66, 0.55, -0.6, 0.8)],
  pushes: [],
  zones: [],
  secret: { name: '', zone: '', hint: '' },
  flyover: [{ x: 0, y: -38 }, { x: 0, y: 270 }, { x: 110, y: 450 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -14 },
    { kind: 'sign', x: 22, y: -26, rot: 0 },
    { kind: 'crossing', x: -20, y: -4, label: 'SLOW|Giraffes' },
    { kind: 'gamedrive', x: -112, y: 200, rot: 1.45, size: [220, 0, 0] },
    { kind: 'beasts', label: 'giraffe', x: -96, y: 330, rot: 0.6, size: [3, 44, 0] },
    { kind: 'beasts', label: 'zebra', x: 256, y: 440, rot: 2.4, size: [5, 40, 0] },
    { kind: 'beasts', label: 'warthog', x: 90, y: 560, rot: 1.2, size: [3, 12, 0] },
  ],
};
