// Hole 3, River Bend (par 5, 640 yd as shown), a moderate trail and a dogleg left. Down off a bench to the canyon
// floor, with the Colorado running green down the left; at the end of the drive the river swings right across the
// hole, and the green sits on the far bank, up the left.
// The play: a driver down the right bank, a wood over the river at the bend (the old stone bridge crosses there), and
// a wedge in.
// The reward: cut the corner. A big drive carried over the river onto the far bank's strip of fairway leaves a long
// iron to the green, for an eagle.
// The bail-out: right of the bend, where the river is narrowest. A layup short of it leaves a long third.
// The secret: the Sandbar Line. The far bank's strip runs straight up the river to the green; land a drive on it and
// you have a clear shot in.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { slope, stoneBridge } from '../atlantic/common';
import { DESERT_TURF, hoodoos, junipers, profile } from './common';

const TOP = 64;
const FLOOR = 8;
const RIVER_LEVEL = 4;
// 22 by 19 (Dec 3, the Greenkeeper): was 25 by 22; members one-putt most greens
const GREEN = { x: -166, y: 850, rx: 22, ry: 19 };
// the river: down the left, then across the hole at the bend
const RIVER: V2[] = [
  { x: -96, y: -60 },
  { x: -92, y: 200 },
  { x: -86, y: 420 },
  { x: -60, y: 560 },
  { x: 0, y: 612 },
  { x: 90, y: 636 },
  { x: 220, y: 650 },
];
// the far bank's strip of fairway, up the river to the green
const BANK: V2[] = [
  { x: -150, y: 420 },
  { x: -144, y: 560 },
  { x: -138, y: 680 },
];
const bridge = stoneBridge({ x: 40, y: 592 }, { x: 34, y: 664 }, 6, FLOOR + 1);
const traps = [greenside(GREEN, -132, 856, 8, 9, 2, 3.2, 0), greenside(GREEN, -176, 890, 11, 6, 3, 3.2, 0.2), greenside(GREEN, -150, 818, 10, 6, 5, 3.2, -0.5)];
const mid = bunker(-74, 704, 9, 14, 4, 2.2, 0.4);

export const riverbend: Hole = {
  id: 'riverbend',
  name: 'River Bend',
  par: 5,
  theme: 'canyon',
  tour: true,
  turf: DESERT_TURF,
  windByHeight: true,
  gusts: true,
  chipDrop: 0.7,
  greenFirm: 0.46, // a step firmer (Dec 10, the Greenkeeper: members putt 1.17 a hole)
  yards: 640,
  blurb: 'Moderate trail. A dogleg left along the Colorado. The river swings across at the bend; the green is on the far bank.',
  teeTip: 'Driver down the right bank. A big one can carry the river onto the far bank.',
  tee: { x: 0, y: 0 },
  cup: { x: -166, y: 853 },
  pins: [{ x: -166, y: 853 }, { x: -180, y: 846 }, { x: -152, y: 858 }, { x: -168, y: 864 }],
  aim: 0.02,
  bounds: { x0: -240, y0: -50, x1: 200, y1: 960 },
  border: [
    { x: -236, y: -46 },
    { x: 196, y: -46 },
    { x: 196, y: 956 },
    { x: -236, y: 956 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the right bank: the landing, 70 ft across
    { poly: blob(4, 470, 35, 100, 1, 0.05), surface: 'fairway' },
    // the far bank's strip, up the river
    { poly: band(BANK, 22), surface: 'fairway' },
    // over the bend and up the left to the green
    { poly: band([{ x: 10, y: 690 }, { x: -60, y: 730 }, { x: -120, y: 790 }], 24), surface: 'fairway' },
    // the river's sandy beaches
    { poly: band(RIVER, 34), surface: 'sand' },
    bridge.region,
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    mid.region,
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(RIVER, 22), level: RIVER_LEVEL, look: 'lake' }],
  terrain: [
    ...profile(-240, 200, [
      [-50, TOP],
      [24, TOP],
      [140, FLOOR + 4],
      [300, FLOOR],
      [960, FLOOR + 2],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the river's bed, and the canyon wall rising on the right
    { kind: 'channel', pts: RIVER, width: 30, depth: 8 },
    { kind: 'hill', x: 230, y: 400, r: 170, h: 18 },
    // rollers in the landing
    { kind: 'hill', x: 20, y: 430, r: 30, h: 1.2 },
    { kind: 'hill', x: -14, y: 500, r: 26, h: 1 },
    bridge.piece,
    ...greenComplex(GREEN, FLOOR + 1.8, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.6, -0.8], 2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...mid.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [...bridge.walls],
  posts: [
    ...hoodoos([[120, 300, 40], [140, 520, 34], [-210, 600, 44], [-60, 930, 30], [60, 860, 36]]),
    // cottonwoods would be bare in December: junipers and tamarisk scrub along the banks
    ...junipers([{ x: 90, y: 80 }, { x: 120, y: 560 }], 30, 'rb-r', -1),
    ...junipers([{ x: -200, y: 700 }, { x: -214, y: 930 }], 26, 'rb-g', 1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'sandbar', poly: band(BANK, 22) }],
  secret: { name: 'The Sandbar Line', zone: 'sandbar', hint: 'Across the river a strip of fairway runs straight up the far bank to the green. Carry the water and you are home in two.' },
  // the river camp on the far bank: tap it between shots for a cold one
  apres: { x: -196, y: 300 },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 440 },
    { x: -60, y: 680 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'trailsign', x: -20, y: 12, rot: 0, label: 'moderate' },
    bridge.decor,
    { kind: 'rivercamp', x: -196, y: 300, rot: 1.4 },
    { kind: 'raft', x: -92, y: 140, rot: 0, scale: 1 },
    { kind: 'raft', x: 120, y: 642, rot: 0, scale: 1.1 },
  ],
};
