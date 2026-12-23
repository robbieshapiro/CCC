// Hole 2, Boulders (par 3, 180 yd as shown). From a granite outcrop, over a little cove crowded with great round
// boulders and a colony of penguins, to a green on a point, the sea round its right and its back. Left is dry: fynbos
// and the old boardwalk.
// The play: a mid iron at the middle of the green.
// The bail-out: left, on the fynbos by the boardwalk. Short is the cove; right and long are the sea. A ball that
// clips a boulder goes anywhere.
// The secret: the Boardwalk. The penguin boardwalk runs down the left to the front of the green, its old planks
// running fast. A low iron landed on it runs on to the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { FYNBOS_TURF, boulders, bush, pines, profile, slope } from './common';

const TOP = 24;
const LAND = 8;
const GREEN = { x: -4, y: 258, rx: 21, ry: 18 };
// the cove, between the tee and the point
const COVE: V2[] = [
  { x: 260, y: 120 },
  { x: 120, y: 124 },
  { x: 20, y: 132 },
  { x: -26, y: 140 },
];
// the point's shore: round its right and its back
const SHORE: V2[] = [
  { x: 260, y: 196 },
  { x: 40, y: 204 },
  { x: 36, y: 300 },
  { x: 0, y: 320 },
  { x: -90, y: 328 },
  { x: -220, y: 338 },
];
// the boardwalk, down the left to the green
const BOARDWALK: V2[] = [
  { x: -66, y: 120 },
  { x: -56, y: 180 },
  { x: -34, y: 226 },
  { x: -14, y: 250 },
];
const traps = [greenside(GREEN, -40, 276, 7, 10, 2, 3.0, 0), greenside(GREEN, 16, 238, 10, 6, 3, 3.0, 0.5), greenside(GREEN, -30, 232, 9, 6, 4, 3.0, -0.4)];

export const bouldersbeach: Hole = {
  id: 'boulders',
  name: 'Boulders',
  par: 3,
  theme: 'cape',
  tour: true,
  turf: FYNBOS_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  noCart: true,
  yards: 200,
  blurb: 'Over the cove and the penguins to a green out on a granite point, the sea round its right and back. Left is dry.',
  teeTip: 'A mid iron at the middle. Short is the cove; right and long are the sea.',
  tee: { x: 0, y: -50 },
  cup: { x: -4, y: 260 },
  pins: [{ x: -4, y: 260 }, { x: 10, y: 252 }, { x: -16, y: 266 }, { x: 0, y: 272 }],
  aim: 0,
  bounds: { x0: -200, y0: -140, x1: 200, y1: 400 },
  border: [
    { x: -196, y: -136 },
    { x: 196, y: -136 },
    { x: 196, y: 396 },
    { x: -196, y: 396 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -64, 14, -36), surface: 'fairway' },
    // the shore on the left where the point joins it, and the boardwalk's strip
    { poly: blob(-70, 150, 30, 40, 1, 0.06), surface: 'fairway' },
    // weathered planks: a ball runs on them (and rolls true, where bare wood kicked it off)
    { poly: band(BOARDWALK, 10), surface: 'cinder' },
    { poly: band(COVE, 40), surface: 'sand' },
    { poly: band(SHORE, 12), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [
    { poly: band(COVE, 32), level: 0, look: 'sea' },
    {
      poly: [{ x: 196, y: 150 }, { x: 40, y: 150 }, ...SHORE.slice(2).map((p) => ({ x: p.x, y: p.y + 2 })), { x: -196, y: 396 }, { x: 196, y: 396 }],
      level: 0,
      look: 'sea',
      tide: { amp: 0.4, period: 12 },
    },
  ],
  drop: { x: -60, y: 170 },
  terrain: [
    ...profile(-200, 200, [
      [-140, TOP],
      [30, TOP],
      [86, LAND],
      [400, LAND],
    ]),
    { kind: 'disc', x: 0, y: -50, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the cove, cut in from the sea on the right and running out to nothing at the shore on the left
    { kind: 'channel', pts: COVE, width: 46, depth: 16, taper: 40 },
    ...greenComplex(GREEN, LAND + 0.4, { lift: 0.25, edge: 16, tilt: slope(GREEN, 16, [-0.6, -0.8], 1.8), rolls: [[9, -6, 10, 0.3], [-12, 6, 9, -0.25]] }),
    ...traps.flatMap((t) => t.pieces),
    // the sea bed round the point
    { kind: 'box', x0: 40, y0: 168, x1: 700, y1: 900, h: -8, edge: 30, op: 'set' },
    { kind: 'box', x0: -700, y0: 324, x1: 700, y1: 900, h: -8, edge: 30, op: 'set' },
  ],
  walls: [],
  posts: [
    // the great boulders: in the cove, and along the right of the point
    ...boulders([[60, 128, 14], [120, 136, 18], [-10, 112, 10], [52, 236, 14], [46, 286, 16], [30, 318, 12], [-150, 30, 18], [70, 0, 14]]),
    ...bush([[-100, 120], [-110, 200], [-90, 250], [-120, 60]]),
    ...pines([{ x: -130, y: -60 }, { x: -170, y: 240 }], 30, 'bo-l', 1, 2),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'boardwalk', poly: band(BOARDWALK, 10) }],
  secret: { name: 'The Boardwalk', zone: 'boardwalk', hint: 'The penguin boardwalk runs down the left to the front of the green, running fast. A low iron landed on it runs on.' },
  flyover: [
    { x: 0, y: -68 },
    { x: 0, y: 120 },
    { x: -4, y: 210 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -50 },
    { kind: 'sign', x: -22, y: -62, rot: 0 },
    // the colony, on the beach in the cove and on the sand behind the green
    { kind: 'penguins', x: 90, y: 150, size: [12, 0, 0] },
    { kind: 'penguins', x: -120, y: 300, size: [9, 0, 0] },
    { kind: 'penguins', x: 150, y: 88, size: [7, 0, 0] },
    { kind: 'boulder', x: 160, y: 150, scale: 22 },
    { kind: 'boulder', x: -60, y: 360, scale: 18 },
    { kind: 'yacht', x: 300, y: 700, rot: 0, size: [600, 0, 0] },
  ],
};
