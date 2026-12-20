// Hole 4, Constantia (par 4, 420 yd as shown), a dogleg left through the old wine farm. Off a terrace under the
// mountain, down into the valley, round a stand of umbrella pines on the left corner, and up to a green on a bench
// under the white gables of the homestead, with the farm dam just right of it. The estate wall down the right is out
// of bounds. Ostriches in the paddock.
// The play: a driver to the corner, short of the pines, then a short iron up to the bench, away from the dam.
// The reward: a drive carried over the end of the pines leaves a wedge.
// The bail-out: the middle of the valley, straight on. Right of the white stakes is out of bounds; right of the
// green is the dam.
// The secret: the Avenue. A mown avenue runs through a gap in the pines toward the green. Find it off the tee and
// you're left a flick up to the bench.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { FYNBOS_TURF, bush, pines, profile, slope } from './common';

const TOP = 30;
const FLOOR = 8;
const BENCH = 16;
const GREEN = { x: -170, y: 640, rx: 20, ry: 17 };
// the estate wall: out of bounds beyond it
const WALL = 50;
// the avenue, through the gap in the pines
const AVENUE: V2[] = [
  { x: -72, y: 250 },
  { x: -82, y: 300 },
  { x: -96, y: 350 },
  { x: -136, y: 500 },
  { x: -158, y: 566 },
];
// the farm dam, right of the green
const DAM = { x: -104, y: 672, rx: 32, ry: 26 };
const traps = [greenside(GREEN, -140, 612, 10, 6, 2, 3.2, 0.6), greenside(GREEN, -204, 650, 7, 10, 3, 3.2, 0), greenside(GREEN, -162, 674, 11, 6, 5, 3.2, -0.2)];
const corner = bunker(30, 430, 10, 15, 4, 2.2, -0.2);

export const constantia: Hole = {
  id: 'constantia',
  name: 'Constantia',
  par: 4,
  theme: 'cape',
  tour: true,
  turf: FYNBOS_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.5,
  yards: 420,
  blurb: 'Down into the old wine farm and round the pines to a green under the homestead. The wall on the right is out.',
  teeTip: 'Driver to the corner, short of the pines. Or over the end of them.',
  tee: { x: 0, y: 0 },
  cup: { x: -170, y: 642 },
  pins: [{ x: -170, y: 642 }, { x: -156, y: 634 }, { x: -184, y: 648 }, { x: -172, y: 654 }],
  aim: -0.03,
  bounds: { x0: -300, y0: -120, x1: 220, y1: 760 },
  border: [
    { x: -296, y: -116 },
    { x: WALL, y: -116 },
    { x: WALL, y: 756 },
    { x: -296, y: 756 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the valley: the landing, 70 ft across, short of the corner
    { poly: blob(0, 400, 35, 110, 1, 0.05), surface: 'fairway' },
    // round the corner and up to the bench
    { poly: band([{ x: -20, y: 500 }, { x: -80, y: 560 }, { x: -130, y: 610 }], 28), surface: 'fairway' },
    { poly: band(AVENUE, 10), surface: 'fairway' },
    { poly: blob(DAM.x, DAM.y, DAM.rx + 6, DAM.ry + 6, 5, 0.08), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    corner.region,
    ...traps.map((t) => t.region),
  ],
  // the farm dam: wet is a penalty, dropped short of it
  water: [{ poly: blob(DAM.x, DAM.y, DAM.rx, DAM.ry, 5, 0.08), level: BENCH - 2, look: 'lake' }],
  drop: { x: -60, y: 600 },
  terrain: [
    ...profile(-300, 220, [
      [-60, TOP],
      [20, TOP],
      [120, FLOOR + 3],
      [300, FLOOR],
      [520, FLOOR + 1],
      [600, BENCH],
      [760, BENCH + 6],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the valley floor tips gently toward the wall
    { kind: 'hill', x: -300, y: 360, r: 170, h: 12 },
    // rollers in the landing
    { kind: 'hill', x: -16, y: 360, r: 26, h: 1.2 },
    { kind: 'hill', x: 14, y: 440, r: 22, h: 1 },
    // the dam, dug into the bench
    { kind: 'disc', x: DAM.x, y: DAM.y, r: DAM.rx, h: BENCH - 7, edge: 10, op: 'set' },
    ...greenComplex(GREEN, BENCH + 0.6, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.5, -0.8], 2.2), rolls: [[10, -6, 10, 0.3], [-11, 7, 9, -0.3]] }),
    ...corner.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    // the umbrella pines on the corner, with the gap the avenue runs through
    ...pines([{ x: -60, y: 150 }, { x: -92, y: 328 }], 18, 'co-a', 1),
    ...pines([{ x: -88, y: 384 }, { x: -100, y: 480 }], 18, 'co-b', 1),
    ...pines([{ x: -150, y: 470 }, { x: -240, y: 520 }], 20, 'co-c', -1),
    ...pines([{ x: -280, y: 720 }, { x: -120, y: 740 }], 28, 'co-g', 1),
    ...bush([[40, 120], [44, 260], [-40, 80], [-50, 230]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'avenue', poly: band(AVENUE, 10) }],
  secret: { name: 'The Avenue', zone: 'avenue', hint: 'A mown avenue runs through a gap in the pines toward the green. Find it off the tee for a flick up to the bench.' },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 380 },
    { x: -90, y: 560 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: -22, y: -12, rot: 0 },
    { kind: 'capedutch', x: -210, y: 790, rot: 3.1416 },
    { kind: 'ostrich', x: 140, y: 300, rot: 1.2 },
    { kind: 'ostrich', x: 160, y: 330, rot: 2.4 },
    { kind: 'ostrich', x: 130, y: 500, rot: 0.4 },
  ],
};
