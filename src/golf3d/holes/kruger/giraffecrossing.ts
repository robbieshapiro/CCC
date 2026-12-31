// Hole 1, Giraffe Crossing (par 4, 360 yd as shown), a sharp dogleg right. Off a lookout 56 ft above the plain, down a
// fairway that snakes to the corner, over a stream and up to a cupcake green.
// The play: a wood or a long iron to the corner, short of the stream, then an iron over it. A driver straight on is wet.
// The bold line: a driver over the koppie and the marsh, right of the trees, to the second fairway. It leaves a wedge.
// The bail-out: lay up on the second fairway for a pitch and a putt.
import { band, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, SIDE, acacias, cupcake, koppies, mounds, pinsOn, profile, scrub, thorns, walker, winding } from './common';

const TOP = 66;
const GREEN = { x: 160, y: 452, rx: 14, ry: 11.5 };
const BASE = 18;
const BOUNDS = { x0: -150, y0: -104, x1: 330, y1: 590 };
const CORNER: V2[] = [
  { x: -20, y: 140 },
  { x: 14, y: 196 },
  { x: -14, y: 254 },
  { x: 2, y: 300 },
  { x: 20, y: 334 },
];
const ON: V2[] = [
  { x: 22, y: 416 },
  { x: 46, y: 452 },
  { x: 86, y: 460 },
  { x: 114, y: 444 },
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
  { x: 256, y: 400 },
  { x: 206, y: 424 },
  { x: 160, y: 425 },
  { x: 122, y: 420 },
  { x: 96, y: 429 },
  { x: 62, y: 422 },
  { x: 44, y: 398 },
];
// a pan of water tucked in by the green, where the giraffes drink
const PAN: V2[] = [
  { x: 185, y: 440 },
  { x: 204, y: 420 },
  { x: 260, y: 416 },
  { x: 268, y: 482 },
  { x: 224, y: 498 },
  { x: 190, y: 474 },
];
const cake = cupcake(GREEN, BASE, 5.5, [0.6, -0.8], 1.2, [[-40, 1, 40, 40, 0.6]], 2);
const traps = [greenside(GREEN, 154, 482, 16, 6, 5, 3.8, 0, SIDE - 2), greenside(GREEN, 128, 446, 5.5, 11, 3, 3.8, 0, SIDE - 2)];
const corner = bunker(-20, 322, 7, 13, 3, 3, -0.3);
const elbow = bunker(38, 300, 7, 13, 5, 3, -0.4);

export const giraffecrossing: Hole = {
  ...BUSH,
  id: 'giraffecrossing',
  name: 'Giraffe Crossing',
  par: 4,
  yards: 362,
  blurb: 'Down off the lookout, wind your way to the corner, then an iron over the stream. The giraffes have right of way.',
  teeTip: 'A long iron or a wood to the corner leaves an iron in. Or go right with everything, over the koppie.',
  tee: { x: 0, y: -14 },
  cup: pinsOn(GREEN, [[-7, 3]])[0],
  pins: pinsOn(GREEN, [[7, -4], [-7, -4], [7, 4], [-4, 6]]),
  aim: 0.01,
  bounds: BOUNDS,
  // the park fence, inside the turn
  border: [{ x: -146, y: -100 }, { x: 76, y: -100 }, { x: 92, y: 230 }, { x: 128, y: 318 }, { x: 264, y: 300 }, { x: 326, y: 360 }, { x: 326, y: 586 }, { x: -146, y: 586 }],
  base: 'rough',
  regions: [
    { poly: rect(-13, -27, 13, -1), surface: 'fairway' },
    { poly: band(winding(CORNER), 14), surface: 'fairway' },
    { poly: band(winding(ON), 13), surface: 'fairway' },
    ...cake.regions,
    corner.region,
    elbow.region,
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(STREAM, 17), level: 5, look: 'lake' }, { poly: VLEI, level: 5, look: 'lake' }, { poly: PAN, level: 9, look: 'lake' }],
  drops: [{ x: 2, y: 318 }, { x: 60, y: 455 }],
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, TOP],
      [18, TOP],
      [70, 46],
      [190, 12],
      [300, 10],
      [420, 12],
      [470, BASE],
      [590, BASE + 6],
    ]),
    { kind: 'disc', x: 0, y: -14, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the koppie, inside the turn, and the ground rising away beyond the elbow
    { kind: 'hill', x: 96, y: 300, r: 74, h: 26 },
    { kind: 'hill', x: -110, y: 380, r: 90, h: 14 },
    { kind: 'hill', x: 10, y: 268, r: 26, h: 1.4 },
    { kind: 'hill', x: 22, y: 346, r: 22, h: 1.2 },
    ...cake.pieces,
    // (dug after the green, so the pan comes right up to it)
    { kind: 'pond', poly: band(STREAM, 17), h: -3, edge: 6, op: 'set' },
    { kind: 'pond', poly: VLEI, h: -3, edge: 9, op: 'set' },
    { kind: 'pond', poly: PAN, h: 2, edge: 7, op: 'set' },
    ...traps.flatMap((t) => t.pieces),
    ...corner.pieces,
    ...elbow.pieces,
  ],
  walls: [],
  posts: [
    ...koppies([[74, 292, 17], [92, 318, 13], [104, 272, 15], [118, 300, 11]]),
    ...thorns([{ x: -46, y: 180 }, { x: -52, y: 330 }, { x: -30, y: 420 }, { x: 30, y: 474 }, { x: 110, y: 500 }], 34, 'gc-l', 1, 2),
    ...thorns([{ x: 40, y: 150 }, { x: 46, y: 240 }], 34, 'gc-r', -1, 2),
    ...acacias([[-52, 236, 26], [216, 540, 28], [130, 520, 25], [70, 330, 21]]),
    ...scrub([[-40, 200], [22, 252], [-34, 340], [22, 430], [70, 480], [150, 516], [196, 512]]),
    ...mounds([[-40, 268, 9], [96, 490, 7], [24, 150, 6]]),
  ],
  movers: [walker('giraffe-1', 'giraffe', 2, 270, 62, 14, 74, 0.1, 0.12), walker('giraffe-2', 'giraffe', 0, 278, 70, 18, 84, 0.18, 0.12), walker('giraffe-3', 'giraffe', 84, 452, 46, 12, 60, 0.55, 0.1, 0.8)],
  pushes: [],
  zones: [],
  secret: { name: '', zone: '', hint: '' },
  flyover: [{ x: 0, y: -38 }, { x: 0, y: 270 }, { x: 80, y: 420 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -14 },
    { kind: 'sign', x: 22, y: -26, rot: 0 },
    { kind: 'crossing', x: -20, y: -4, label: 'SLOW|Giraffes' },
    { kind: 'gamedrive', x: -112, y: 200, rot: 1.45, size: [220, 0, 0] },
    { kind: 'beasts', label: 'giraffe', x: -96, y: 330, rot: 0.6, size: [3, 44, 0] },
    { kind: 'beasts', label: 'zebra', x: 290, y: 420, rot: 2.4, size: [5, 40, 0] },
    { kind: 'beasts', label: 'warthog', x: 60, y: 510, rot: 1.2, size: [3, 12, 0] },
  ],
};
