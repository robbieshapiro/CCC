// Hole 4, Māra Wāina, Cellar Door (par 4, 420 yd as shown), a dogleg right through the vineyards. Off a terrace above
// the valley, two fairways: the valley, with the vines on its left (out of bounds), and the paddock behind a row of
// Lombardy poplars, with a dam down each side of it. Then over the old miners' water race, hard under the front of a green
// on a bench below the winery. Somewhere out on the left is the cellar door, with a glass poured.
// The bold line: a driver over the poplars to the paddock, 56 ft across between the dams, and a short iron up.
// The safe line: the valley, straight on, between the vines and the first dam, and a lay-up short of the race.
// The green (Dec 23): two shelves, side by side, the left one a step up.
// The secret: the Tractor Lane. A packed gravel lane runs through a gap in the poplars toward the green. Find it off the
// tee and you're left a flick up to the bench.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, beeches, pinsOn, poplars, profile, shelfGreen } from './common';

const TOP = 30;
const FLOOR = 8;
const BENCH = 16;
const GREEN = { x: 170, y: 642, rx: 23, ry: 20 };
// the vines' edge: out of bounds beyond it
const VINES = -46;
// the tractor lane, through the gap in the poplars
const LANE: V2[] = [
  { x: 82, y: 300 },
  { x: 96, y: 350 },
  { x: 136, y: 500 },
];
const traps = [greenside(GREEN, 204, 644, 7, 10, 3, 4.2, 0), greenside(GREEN, 162, 674, 11, 6, 5, 4, 0.2)];
const corner = bunker(-28, 412, 9, 17, 4, 2.4, 0.1);
// the water race: a stone-lined channel the gold miners cut, across the foot of the bench
const RACE: V2[] = [
  { x: 20, y: 640 },
  { x: 96, y: 604 },
  { x: 160, y: 594 },
  { x: 212, y: 604 },
  { x: 300, y: 640 },
];
// the far side of the paddock
// (Dec 24, the Greenkeeper: 12 ft further out, so a full drive at the paddock has room)
const FARDAM: V2[] = [
  { x: 196, y: 330 },
  { x: 190, y: 400 },
  { x: 196, y: 480 },
];
// the vineyard's dam, between the valley and the paddock: miss the paddock short or left and it's wet
const DAM: V2[] = [
  { x: 58, y: 366 },
  { x: 60, y: 420 },
  { x: 66, y: 486 },
];

export const cellardoor: Hole = {
  id: 'cellardoor',
  name: 'Māra Wāina',
  par: 4,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 420,
  blurb: 'The vineyard. Two fairways with the dam between them, then over the old water race to a green in two shelves, right on its edge. The vines on the left are out of bounds.',
  teeTip: 'Driver over the poplars to the paddock for a short iron in, water both sides. The valley is wider, but the race is a long carry from there.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[12, 6]])[0],
  pins: pinsOn(GREEN, [[-14, -5], [-12, 8], [10, -9], [12, 6]]),
  aim: 0.03,
  bounds: { x0: -220, y0: -60, x1: 300, y1: 760 },
  border: [
    { x: VINES, y: -56 },
    { x: 296, y: -56 },
    { x: 296, y: 756 },
    { x: VINES, y: 756 },
  ],
  base: 'rough',
  outside: '#7f8f3c',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the valley: the safe landing, 54 ft across, short of the corner
    { poly: blob(6, 390, 27, 112, 1, 0.05), surface: 'fairway' },
    // the paddock: the bold landing, over the poplars, 56 ft across (46 to Dec 24)
    { poly: blob(137, 410, 28, 70, 2, 0.05), surface: 'fairway' },
    // round the corner and up to the bench
    { poly: band([{ x: 14, y: 480 }, { x: 74, y: 556 }, { x: 128, y: 606 }], 22), surface: 'fairway' },
    { poly: band(RACE, 15), surface: 'rock' },
    // packed gravel, so a drive that finds it runs (Dec 27: balls land softer with real flight)
    { poly: band(LANE, 10), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    corner.region,
    { poly: band(DAM, 19), surface: 'sand' },
    { poly: band(FARDAM, 22), surface: 'sand' },
    ...traps.map((t) => t.region),
  ],
  // the race: a penalty, dropped short of it
  water: [
    { poly: band(RACE, 13), level: 10.5, look: 'lake' },
    { poly: band(DAM, 22), level: 5, look: 'lake' },
    { poly: band(FARDAM, 26), level: 5.5, look: 'lake' },
  ],
  terrain: [
    ...profile(-220, 300, [
      [-60, TOP],
      [20, TOP],
      [120, FLOOR + 3],
      [300, FLOOR],
      [520, FLOOR + 1],
      [600, BENCH],
      [760, BENCH + 6],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    { kind: 'channel', pts: RACE, width: 17, depth: 12 },
    // the valley floor tips gently toward the vines
    { kind: 'hill', x: 300, y: 360, r: 170, h: 12 },
    // rollers in the landing
    { kind: 'hill', x: 16, y: 360, r: 26, h: 1.2 },
    { kind: 'hill', x: -14, y: 440, r: 22, h: 1 },
    ...shelfGreen(GREEN, BENCH + 0.9, [-0.5, -0.8], 1.1, [[-40, -40, -1, 40, 0.85]]),
    ...corner.pieces,
    { kind: 'channel', pts: DAM, width: 23, depth: 11 },
    { kind: 'channel', pts: FARDAM, width: 27, depth: 12 },
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    // the poplars on the corner, with the gap the lane runs through
    ...poplars([{ x: 60, y: 150 }, { x: 92, y: 328 }], 16, 'cd-a', -1),
    ...poplars([{ x: 88, y: 384 }, { x: 100, y: 480 }], 16, 'cd-b', -1),
    ...poplars([{ x: 206, y: 486 }, { x: 262, y: 520 }], 18, 'cd-c', 1),
    ...beeches([{ x: 120, y: 730 }, { x: 280, y: 720 }], 26, 'cd-g', -1),
    ...beeches([{ x: 260, y: 40 }, { x: 270, y: 380 }], 28, 'cd-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'tractorlane', poly: band(LANE, 10) }],
  secret: { name: 'The Tractor Lane', zone: 'tractorlane', hint: 'A gravel lane runs through a gap in the poplars toward the green. Find it off the tee for a flick up to the bench.' },
  // the cellar door, out in the vines on the left: tap it between shots for a glass
  apres: { x: -120, y: 300 },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 380 },
    { x: 90, y: 560 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'kiwisign', x: 30, y: 30, rot: -0.3 },
    { kind: 'vines', x: -150, y: 350, size: [140, 760, 0] },
    { kind: 'cellardoor', x: -120, y: 300, rot: -1.571 },
    { kind: 'winery', x: 200, y: 760, rot: 3.1 },
  ],
};
