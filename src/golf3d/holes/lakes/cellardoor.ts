// Hole 4, Cellar Door (par 4, 420 yd as shown), a dogleg right through the vineyards. Off a terrace above the valley,
// a fairway between the vines (left, out of bounds) and a row of Lombardy poplars on the right corner, then over
// the old miners' water race and up to a small green on a bench under the winery. Somewhere out on the left is the cellar door, with a glass poured.
// The bold line: a driver over the poplars to the paddock behind them, 46 ft across with a bunker down its far side,
// and a short iron up to the bench.
// The safe line: the valley, straight on, short of the corner bunker, and a lay-up short of the race.
// The secret: the Tractor Lane. A packed gravel lane runs through a gap in the poplars toward the green. Find it off the tee
// and you're left a flick up to the bench.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, beeches, poplars, profile, slope } from './common';

const TOP = 30;
const FLOOR = 8;
const BENCH = 16;
const GREEN = { x: 170, y: 640, rx: 19, ry: 16 };
// the vines' edge: out of bounds beyond it
const VINES = -46;
// the tractor lane, through the gap in the poplars
const LANE: V2[] = [
  { x: 82, y: 300 },
  { x: 96, y: 350 },
  { x: 136, y: 500 },
];
const traps = [greenside(GREEN, 154, 612, 14, 6, 2, 4.2, -0.5), greenside(GREEN, 204, 644, 7, 10, 3, 4.2, 0), greenside(GREEN, 162, 674, 11, 6, 5, 4, 0.2)];
const corner = bunker(-28, 412, 9, 17, 4, 2.4, 0.1);
// the water race: a stone-lined channel the gold miners cut, across the foot of the bench
const RACE: V2[] = [
  { x: 20, y: 640 },
  { x: 90, y: 592 },
  { x: 170, y: 574 },
  { x: 300, y: 580 },
];
// the far side of the paddock
const paddock = bunker(168, 430, 8, 18, 6, 2.4, 0);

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
  blurb: 'The vineyard. Down into the vineyards, past a row of poplars, then over the old water race to a green on the bench. The vines on the left are out of bounds.',
  teeTip: 'Driver over the poplars to the paddock for a short iron in. The valley is wider, but the race is a long carry from there.',
  tee: { x: 0, y: 0 },
  cup: { x: 170, y: 642 },
  pins: [{ x: 170, y: 642 }, { x: 159, y: 635 }, { x: 181, y: 644 }, { x: 168, y: 650 }],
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
    // the paddock: the bold landing, over the poplars, 46 ft across
    { poly: blob(132, 410, 23, 70, 2, 0.05), surface: 'fairway' },
    // round the corner and up to the bench
    { poly: band([{ x: 14, y: 480 }, { x: 74, y: 556 }, { x: 128, y: 606 }], 22), surface: 'fairway' },
    { poly: band(RACE, 13), surface: 'rock' },
    // packed gravel, so a drive that finds it runs (Dec 27: balls land softer with real flight)
    { poly: band(LANE, 10), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    corner.region,
    paddock.region,
    ...traps.map((t) => t.region),
  ],
  // the race: a penalty, dropped short of it
  water: [{ poly: band(RACE, 9), level: 10.5, look: 'lake' }],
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
    { kind: 'channel', pts: RACE, width: 14, depth: 8 },
    // the valley floor tips gently toward the vines
    { kind: 'hill', x: 300, y: 360, r: 170, h: 12 },
    // rollers in the landing
    { kind: 'hill', x: 16, y: 360, r: 26, h: 1.2 },
    { kind: 'hill', x: -14, y: 440, r: 22, h: 1 },
    ...greenComplex(GREEN, BENCH + 0.6, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.5, -0.8], 2.6), rolls: [[1, -7, 10, 0.55], [12, 4, 9, 0.35], [-11, 6, 9, -0.35]] }),
    ...corner.pieces,
    ...paddock.pieces,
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
