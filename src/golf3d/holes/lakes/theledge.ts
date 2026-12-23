// Hole 5, The Schist Ledge (par 3, 170 yd as shown). From a tee on a ledge of grey schist, 85 ft straight down to a
// green on the valley floor, a bare rock face below the tee and the creek round the back of the green. The breather:
// the green is big and soft, and the drop takes two clubs off.
// The play: a short iron, two clubs less for the drop, at the middle of the green.
// The bail-out: short is the tussock at the foot of the face, an easy chip. Long is the creek.
// The secret: the Goat Track. A mown track slants down the bank on the left toward the green. Land a ball on it and
// it feeds down onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { TUSSOCK_TURF, beeches, profile, slope, tors } from './common';

const TOP = 95;
const FLOOR = 10;
const GREEN = { x: -4, y: 236, rx: 30, ry: 26 };
// the goat track, down the left bank to the green
const TRACK: V2[] = [
  { x: -80, y: 180 },
  { x: -56, y: 212 },
  { x: -38, y: 228 },
];
// the creek round the back of the green
const CREEK: V2[] = [
  { x: -200, y: 350 },
  { x: -60, y: 350 },
  { x: 40, y: 346 },
  { x: 200, y: 330 },
];
const traps = [greenside(GREEN, 36, 228, 6, 8, 2, 3.0, 0)];

export const theledge: Hole = {
  id: 'theledge',
  name: 'The Schist Ledge',
  par: 3,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.36,
  noCart: true,
  yards: 170,
  blurb: 'The breather. Off a ledge of schist, 85 feet down to a big green on the valley floor. The creek runs behind it.',
  teeTip: 'Two clubs less for the drop. Short is fine; long is the creek.',
  tee: { x: 0, y: 0 },
  cup: { x: -4, y: 234 },
  pins: [{ x: -4, y: 234 }, { x: -18, y: 226 }, { x: 12, y: 240 }, { x: -6, y: 248 }],
  aim: 0,
  bounds: { x0: -200, y0: -60, x1: 200, y1: 400 },
  border: [
    { x: -196, y: -56 },
    { x: 196, y: -56 },
    { x: 196, y: 396 },
    { x: -196, y: 396 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the bare face below the tee
    { poly: rect(-200, 24, 200, 110), surface: 'rock' },
    // the apron in front of the green
    { poly: blob(-4, 180, 40, 22, 1, 0.06), surface: 'fairway' },
    { poly: band(TRACK, 9), surface: 'fairway' },
    { poly: band(CREEK, 22), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(CREEK, 14), level: FLOOR - 3, look: 'lake' }],
  drop: { x: -4, y: 176 },
  terrain: [
    // straight down off the ledge to the valley floor
    ...profile(-200, 200, [
      [-60, TOP],
      [24, TOP],
      [110, FLOOR + 4],
      [160, FLOOR],
      [380, FLOOR],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    { kind: 'channel', pts: CREEK, width: 22, depth: 7 },
    // the left bank, falling to the green: the goat track runs down it
    { kind: 'hill', x: -110, y: 200, r: 70, h: 12 },
    { kind: 'hill', x: -78, y: 206, r: 44, h: 6 },
    ...greenComplex(GREEN, FLOOR + 0.4, { lift: 0.2, edge: 14, tilt: slope(GREEN, 14, [0.5, -0.8], 1.2), rolls: [[-10, -6, 10, 0.25], [11, 7, 9, -0.2]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...tors([[-40, 10, 16], [44, -10, 20], [-150, 120, 30], [140, 140, 26]]),
    ...beeches([{ x: -190, y: 384 }, { x: 190, y: 376 }], 24, 'le-b', -1),
    ...beeches([{ x: 120, y: 180 }, { x: 180, y: 300 }], 24, 'le-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'goattrack', poly: band(TRACK, 9) }],
  secret: { name: 'The Goat Track', zone: 'goattrack', hint: 'A mown track slants down the bank on the left toward the green. Land a ball on it and it feeds down onto the putting surface.' },
  flyover: [
    { x: 0, y: -30 },
    { x: 0, y: 100 },
    { x: 0, y: 180 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'kea', x: 30, y: 16, rot: -0.8 },
    { kind: 'deer', x: 150, y: 220, rot: 2 },
  ],
};
