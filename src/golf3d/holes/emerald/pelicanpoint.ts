// Hole 3, Pelican Point (par 3, 205 yd as shown). From a tee up on the bluff, 26 ft down and all carry over the bayou
// to a green on a sandy point, with the water short of it and all down the right. Pelicans sit on the old pilings.
// The play: a mid iron at the left half of the green. Short or right is wet.
// The bail-out: left. A strip of beach and grass runs round the head of the bayou, for a chip across.
// The secret: the Shell Bank. Behind the green an old midden of oyster shell rises in a smooth bank. Take one more
// club, fly it onto the shell, and it runs back down to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { GULF_TURF, oaks, palms, profile, slope } from './common';

const BLUFF = 30;
const POINT = 6;
const GREEN = { x: 2, y: 262, rx: 22, ry: 19 };
// the shell bank behind the green
const SHELL = { x: 2, y: 312, rx: 28, ry: 14 };
// the beach round the head of the bayou, on the left
const BEACH: V2[] = [
  { x: -40, y: 40 },
  { x: -100, y: 100 },
  { x: -104, y: 170 },
  { x: -66, y: 226 },
];
const traps = [greenside(GREEN, -30, 246, 8, 7, 1, 3.2, 0.4), greenside(GREEN, 12, 292, 9, 6, 2, 3.2, 0)];

export const pelicanpoint: Hole = {
  id: 'pelicanpoint',
  name: 'Pelican Point',
  par: 3,
  theme: 'florida',
  tour: true,
  turf: GULF_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  noCart: true,
  yards: 205,
  blurb: 'Off the bluff and all carry over the bayou to a green on the point. Water short and all down the right.',
  teeTip: 'A mid iron at the left half. Short or right is wet.',
  tee: { x: 0, y: -26 },
  cup: { x: 12, y: 254 },
  // the middle pin moved front right toward the bayou (Dec 17, the Greenkeeper)
  pins: [{ x: 12, y: 254 }, { x: -12, y: 256 }, { x: 14, y: 268 }, { x: 0, y: 276 }],
  aim: -0.01,
  bounds: { x0: -170, y0: -80, x1: 150, y1: 370 },
  border: [
    { x: -166, y: -76 },
    { x: 146, y: -76 },
    { x: 146, y: 366 },
    { x: -166, y: 366 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -40, 14, -12), surface: 'fairway' },
    { poly: band(BEACH, 14), surface: 'sand' },
    { poly: band(BEACH.slice(2), 12), surface: 'fairway' },
    { poly: blob(SHELL.x, SHELL.y, SHELL.rx, SHELL.ry, 4, 0.06), surface: 'fairway', look: 'path' }, // runs a ball back like cut turf (on real flight, path holds it),
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 4, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 4, 0.06), surface: 'green' },
    { poly: blob(-6, 228, 30, 10, 2, 0.06), surface: 'fairway' },
    ...traps.map((t) => t.region),
  ],
  // the bayou: across the front and all down the right of the point
  water: [
    { poly: rect(-60, 30, 146, 206), level: 0, look: 'sea', tide: { amp: 0.3, period: 11 } },
    { poly: rect(34, 200, 146, 366), level: 0, look: 'sea', tide: { amp: 0.3, period: 11 } },
  ],
  // a ball in the bayou is dropped at the end of the beach, short left of the green
  drop: { x: -62, y: 220 },
  terrain: [
    ...profile(-170, 150, [
      [-80, BLUFF],
      [20, BLUFF],
      [44, -6],
      [196, -6],
      [222, POINT],
      [370, POINT + 1],
    ]),
    { kind: 'disc', x: 0, y: -26, r: 16, h: BLUFF + 1, edge: 8, op: 'set' },
    // the beach round the head of the bayou
    { kind: 'embankment', pts: BEACH, h: [BLUFF - 22, 4, 4, POINT - 1], width: 16, edge: 14, wobble: 5 },
    // the point falls off into the bayou on the right
    { kind: 'box', x0: 40, y0: 196, x1: 150, y1: 370, h: -8, edge: 12, op: 'add' },
    // the shell bank rises behind the green
    { kind: 'hill', x: SHELL.x, y: SHELL.y + 12, r: 34, h: 9 },
    ...greenComplex(GREEN, POINT + 0.6, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.4, -0.9], 2.4), rolls: [[-9, -6, 9, 0.3], [10, 6, 8, -0.3]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...palms([{ x: 40, y: -60 }, { x: 130, y: -50 }], 22, 'p-t', -1),
    ...palms([{ x: -140, y: 240 }, { x: -130, y: 350 }], 24, 'p-g', 1),
    ...oaks([[-70, 340, 24], [-120, -40, 26]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'shellbank', poly: blob(SHELL.x, SHELL.y + 2, SHELL.rx - 2, SHELL.ry - 3, 4, 0.06) }],
  secret: { name: 'The Shell Bank', zone: 'shellbank', hint: 'Behind the green an old bank of oyster shell rises smooth. Take one more club, fly it onto the shell, and it runs back to the green.' },
  flyover: [
    { x: 10, y: -56 },
    { x: 20, y: 110 },
    { x: 0, y: 210 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -26 },
    { kind: 'sign', x: 22, y: -38, rot: 0 },
    // old pilings out in the bayou, a pelican on most of them
    { kind: 'piling', x: 30, y: 80 },
    { kind: 'piling', x: 60, y: 110, label: 'pelican' },
    { kind: 'piling', x: 90, y: 140, label: 'pelican' },
    { kind: 'piling', x: 110, y: 170 },
    { kind: 'piling', x: 100, y: 240, label: 'pelican' },
    { kind: 'piling', x: 96, y: 290, label: 'pelican' },
    { kind: 'skiff', x: 80, y: 60, rot: 0.6 },
    { kind: 'egret', x: -60, y: 60, rot: 0.6 },
  ],
};
