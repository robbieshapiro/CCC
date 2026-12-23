// Hole 2, Kea Point (par 3, 190 yd as shown). From a rock above the lake, across an inlet to a green out on a point,
// the lake round its left and its back. Kea, the mountain parrots, sit on the rock by the tee and watch.
// The play: a mid iron at the middle of the green, all carry over the inlet.
// The bail-out: right, where the point joins the shore: a chip back down the green.
// The secret: the Boat Ramp. A strip of mown grass runs from the shore on the right down the old boat ramp to the
// front-right of the green. Land a low iron on it and it runs on to the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { TUSSOCK_TURF, beeches, profile, slope, tors } from './common';

const TOP = 26;
const LAND = 8;
const GREEN = { x: 4, y: 262, rx: 21, ry: 18 };
// the inlet, between the tee and the point
const INLET: V2[] = [
  { x: -260, y: 120 },
  { x: -120, y: 124 },
  { x: -20, y: 132 },
  { x: 26, y: 140 },
];
// the point's shore: round its left and its back
const SHORE: V2[] = [
  { x: -260, y: 196 },
  { x: -54, y: 204 },
  { x: -46, y: 300 },
  { x: 0, y: 324 },
  { x: 90, y: 330 },
  { x: 220, y: 340 },
];
// the boat ramp's strip, down the right to the green
const RAMP: V2[] = [
  { x: 66, y: 120 },
  { x: 60, y: 190 },
  { x: 36, y: 236 },
];
const traps = [greenside(GREEN, 40, 280, 7, 10, 2, 3.0, 0), greenside(GREEN, -20, 240, 10, 6, 3, 3.0, -0.5)];

export const keapoint: Hole = {
  id: 'keapoint',
  name: 'Kea Point',
  par: 3,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  noCart: true,
  yards: 190,
  blurb: 'Across the inlet to a green out on the point, the lake round its left and back. Right is dry.',
  teeTip: 'A mid iron at the middle. Short is wet, and so is long.',
  tee: { x: 0, y: 14 },
  cup: { x: 4, y: 264 },
  pins: [{ x: 4, y: 264 }, { x: -10, y: 256 }, { x: 16, y: 270 }, { x: 0, y: 276 }],
  aim: 0,
  bounds: { x0: -200, y0: -80, x1: 200, y1: 400 },
  border: [
    { x: -196, y: -76 },
    { x: 196, y: -76 },
    { x: 196, y: 396 },
    { x: -196, y: 396 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, 0, 14, 28), surface: 'fairway' },
    // the shore on the right where the point joins it, and the boat ramp's strip
    { poly: blob(70, 150, 30, 40, 1, 0.06), surface: 'fairway' },
    { poly: band(RAMP, 10), surface: 'fairway' },
    { poly: band(INLET, 40), surface: 'sand' },
    { poly: band(SHORE, 12), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [
    { poly: band(INLET, 32), level: 0, look: 'sea' },
    {
      poly: [{ x: -196, y: 150 }, { x: -50, y: 150 }, ...SHORE.slice(2).map((p) => ({ x: p.x, y: p.y + 2 })), { x: 196, y: 396 }, { x: -196, y: 396 }],
      level: 0,
      look: 'sea',
    },
  ],
  drop: { x: 60, y: 170 },
  terrain: [
    ...profile(-200, 200, [
      [-80, TOP],
      [30, TOP],
      [86, LAND],
      [400, LAND],
    ]),
    { kind: 'disc', x: 0, y: 14, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the inlet, cut in from the lake on the left and running out to nothing at the shore on the right
    { kind: 'channel', pts: INLET, width: 46, depth: 16, taper: 40 },
    ...greenComplex(GREEN, LAND + 0.4, { lift: 0.25, edge: 16, tilt: slope(GREEN, 16, [0.6, -0.8], 1.8), rolls: [[-9, -6, 10, 0.3], [12, 6, 9, -0.25]] }),
    ...traps.flatMap((t) => t.pieces),
    // the lake bed round the point
    { kind: 'box', x0: -700, y0: 168, x1: -50, y1: 900, h: -8, edge: 30, op: 'set' },
    { kind: 'box', x0: -700, y0: 326, x1: 700, y1: 900, h: -8, edge: 30, op: 'set' },
  ],
  walls: [],
  posts: [
    ...tors([[-60, 16, 18], [64, -10, 14], [-150, 40, 22]]),
    ...beeches([{ x: 120, y: -60 }, { x: 160, y: 200 }], 26, 'k-r', -1, 2),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'boatramp', poly: band(RAMP, 10) }],
  secret: { name: 'The Boat Ramp', zone: 'boatramp', hint: 'A strip of mown grass runs down the old boat ramp on the right to the front of the green. A low iron landed on it runs on.' },
  flyover: [
    { x: 0, y: -4 },
    { x: 0, y: 120 },
    { x: 4, y: 210 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 14 },
    { kind: 'sign', x: 22, y: 2, rot: 0 },
    { kind: 'kea', x: -56, y: 20, rot: 0.6 },
    { kind: 'kea', x: -62, y: 10, rot: -0.4 },
    { kind: 'boatshed', x: 120, y: 160, rot: -1.571 },
    { kind: 'kayak', x: -120, y: 260, rot: 1.2 },
    { kind: 'steamer', x: -300, y: 620, rot: 0 },
  ],
};
