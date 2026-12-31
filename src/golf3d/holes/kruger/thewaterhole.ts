// Hole 5, the Waterhole (par 3, 155 yd as shown): a short iron down to a green that hangs out into the waterhole, where
// everything comes to drink at sundown.
// The play: a long iron at the fat of the green, whatever the pin. It's in two halves, the right one a step up.
// The trouble: water short, left, long and right. One bunker, back right, on the neck.
// The bail-out: there isn't one. The drop is short right, for a pitch over the water.
// Hidden: a sundowner is laid out under the thorn tree right of the tee. Tap it.
import { blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { BUSH, acacias, edgeOf, koppies, mounds, pinsOn, profile, scrub, shelfGreen, thorns, walker } from './common';

const GREEN = { x: 4, y: 204, rx: 25, ry: 11.5 };
const BASE = 10;
const LEVEL = 7;
const BOUNDS = { x0: -190, y0: -104, x1: 190, y1: 340 };
// all round the green but for the neck it hangs from, back right
const POOL: V2[] = [
  { x: -96, y: 124 },
  { x: -30, y: 134 },
  { x: 40, y: 128 },
  { x: 92, y: 146 },
  { x: 104, y: 196 },
  { x: 76, y: 226 },
  { x: 50, y: 226 },
  { x: 34, y: 212 },
  { x: 32, y: 196 },
  { x: 18, y: 188 },
  { x: 4, y: 187 },
  { x: -12, y: 189 },
  { x: -25, y: 197 },
  { x: -26, y: 210 },
  { x: -14, y: 220 },
  { x: 8, y: 226 },
  { x: 10, y: 262 },
  { x: -54, y: 278 },
  { x: -112, y: 254 },
  { x: -132, y: 180 },
];
const traps = [greenside(GREEN, 24, 225, 9, 5, 5, 3.4, 0)];

export const thewaterhole: Hole = {
  ...BUSH,
  id: 'thewaterhole',
  name: 'The Waterhole',
  par: 3,
  yards: 155,
  blurb: 'Down the hill to a green out in the waterhole, with half the park drinking round it.',
  teeTip: 'The middle is always safe. The pins never are.',
  tee: { x: 0, y: -10 },
  cup: pinsOn(GREEN, [[19, -1]])[0],
  pins: pinsOn(GREEN, [[-19, -1], [19, -1], [-15, 5], [16, 5]]),
  aim: 0.04,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  islandGreen: true,
  base: 'rough',
  regions: [
    { poly: rect(-13, -23, 13, 3), surface: 'fairway' },
    { poly: blob(40, 104, 13, 10, 2, 0.06), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 3, GREEN.ry + 3, 1, 0.05), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 1, 0.05), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: POOL, level: LEVEL, look: 'lake' }],
  drop: { x: 40, y: 104 },
  apres: { x: 62, y: 40 },
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 42],
      [18, 41],
      [60, 26],
      [116, 11],
      [204, BASE],
      [250, BASE + 1],
      [340, BASE + 9],
    ]),
    { kind: 'disc', x: 0, y: -10, r: 16, h: 42, edge: 8, op: 'set' },
    { kind: 'disc', x: 62, y: 40, r: 18, h: 33, edge: 12, op: 'set' },
    ...shelfGreen(GREEN, BASE, [-0.8, -0.6], 1.8, [[6, -40, 40, 40, 0.8]]),
    { kind: 'pond', poly: POOL, h: 0, edge: 5, op: 'set' },
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...thorns([{ x: 124, y: 110 }, { x: 128, y: 230 }, { x: 60, y: 300 }], 34, 'wh', -1, 2),
    ...acacias([[80, 26, 28], [-58, 60, 26], [96, 256, 25]]),
    ...scrub([[-34, 110], [68, 106], [60, 250], [34, 262]]),
    ...koppies([[-160, 110, 16], [150, 270, 18]]),
    ...mounds([[86, 246, 8]]),
  ],
  movers: [walker('warthog-1', 'warthog', 14, 106, 46, 8, 26, 0, 0.1), walker('warthog-2', 'warthog', 14, 106, 46, 8, 26, 0.95, 0.1, 0.7)],
  pushes: [],
  zones: [],
  secret: { name: '', zone: '', hint: '' },
  flyover: [{ x: 0, y: -34 }, { x: -10, y: 80 }, { x: 0, y: 130 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -10 },
    { kind: 'sign', x: 22, y: -22, rot: 0 },
    { kind: 'sundowner', x: 62, y: 40, rot: -0.8 },
    { kind: 'beasts', label: 'zebra', x: -40, y: 300, rot: 4.8, size: [6, 34, 0] },
    { kind: 'beasts', label: 'giraffe', x: -128, y: 276, rot: 5.4, size: [2, 24, 0] },
    { kind: 'beasts', label: 'elephant', x: -156, y: 206, rot: 0, size: [2, 26, 0] },
    { kind: 'beasts', label: 'calf', x: -142, y: 236, rot: 5.8 },
    { kind: 'beasts', label: 'rhino', x: -106, y: 104, rot: 1.4 },
    { kind: 'beasts', label: 'impala', x: 118, y: 180, rot: 3.2, size: [5, 26, 0] },
    { kind: 'beasts', label: 'crocodile', x: 18, y: 254, rot: 3.6 },
    { kind: 'baobab', x: -168, y: 300, scale: 44 },
  ],
};
