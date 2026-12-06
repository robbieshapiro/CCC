// Hole 1, Sugar Sand (par 4, 475 yd as shown), the opener. Off a tee on top of a big white dune, 18 ft down into a
// green swale between the dunes, with a coastal dune lake out left behind a waste area of sugar sand. The dune on the
// right is tall and the ground leans off it, so a drive feeds left, toward the sand and the lake.
// The play: a driver down the right half (it comes back), then a short iron to a broad green.
// The bail-out: right, on the slope of the dune. The sea oats are kinder than the waste and the lake.
// The secret: the Blowout. The wind has scoured a smooth sandy chute down the face of the big dune on the right, all
// the way to the front of the green. From the end of the fairway, a low runner into it follows it home.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { GULF_TURF, oaks, palms, profile, slope } from './common';

const TOP = 18;
const BASE = 12.4;
const GREEN = { x: 12, y: 610, rx: 22, ry: 19 };
// the blowout: down the face of the dune on the right to the front of the green
const CHUTE: V2[] = [
  { x: 112, y: 428 },
  { x: 98, y: 470 },
  { x: 78, y: 512 },
  { x: 56, y: 548 },
  { x: 36, y: 576 },
  { x: 24, y: 590 },
];
const WASTE: V2[] = [
  { x: -50, y: 150 },
  { x: -52, y: 300 },
  { x: -52, y: 450 },
  { x: -44, y: 580 },
];
const traps = [greenside(GREEN, -24, 622, 9, 8, 2, 3.2, 0.3), greenside(GREEN, 22, 646, 11, 6, 3, 3.2, 0)];
const right = bunker(42, 400, 9, 18, 6, 2.2, -0.1);
const left = bunker(-32, 370, 8, 14, 3, 2.2, 0.1);

export const sugarsand: Hole = {
  id: 'sugarsand',
  name: 'Sugar Sand',
  par: 4,
  theme: 'florida',
  tour: true,
  turf: GULF_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 475,
  blurb: 'Off the big dune, down into the swale. The ground feeds left toward the sugar sand and the lake.',
  teeTip: 'Driver down the right half. It will come back. Then a short iron.',
  tee: { x: 0, y: -40 },
  cup: { x: 12, y: 612 },
  pins: [{ x: 12, y: 612 }, { x: -2, y: 602 }, { x: 26, y: 620 }, { x: 8, y: 624 }],
  aim: 0.02,
  bounds: { x0: -220, y0: -100, x1: 180, y1: 740 },
  border: [
    { x: -216, y: -96 },
    { x: 176, y: -96 },
    { x: 176, y: 736 },
    { x: -216, y: 736 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    // the landing: about 70 ft across, in the swale
    { poly: blob(-2, 410, 36, 140, 1, 0.05), surface: 'fairway' },
    { poly: blob(10, 548, 30, 36, 2, 0.06), surface: 'fairway' },
    // the waste area down the left: white sugar sand, firm and flat (it plays as sand)
    { poly: band(WASTE, 9), surface: 'sand' },
    { poly: band(CHUTE, 3.5), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    { poly: band([{ x: 60, y: -30 }, { x: 140, y: 80 }, { x: 150, y: 560 }, { x: 80, y: 690 }], 2.5), surface: 'path' },
    right.region,
    left.region,
    ...traps.map((t) => t.region),
  ],
  // the dune lake out left: a ball in it is dropped where it went in
  water: [{ poly: blob(-100, 400, 40, 200, 4, 0.1), level: 2, look: 'lake' }],
  terrain: [
    ...profile(-220, 180, [
      [-100, TOP],
      [20, TOP],
      [140, 8],
      [260, 5],
      // the swale rises gently: the drive lands on the upslope
      [400, 9],
      [520, 12],
      [640, 12.5],
      [740, 14],
    ]),
    { kind: 'disc', x: 0, y: -40, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the big dune on the right: the swale tips left off it
    { kind: 'hill', x: 200, y: 430, r: 170, h: 18 },
    // smaller dunes out left between the waste and the lake, and behind the green
    { kind: 'hill', x: -150, y: 170, r: 40, h: 8 },
    { kind: 'hill', x: -100, y: 620, r: 46, h: 9 },
    { kind: 'hill', x: 20, y: 720, r: 60, h: 10 },
    // the lake, dug out
    { kind: 'disc', x: -104, y: 260, r: 44, h: -8, edge: 10, op: 'add' },
    { kind: 'disc', x: -104, y: 400, r: 44, h: -9, edge: 10, op: 'add' },
    { kind: 'disc', x: -104, y: 540, r: 44, h: -9, edge: 10, op: 'add' },
    { kind: 'channel', pts: CHUTE, width: 9, depth: 1.2 },
    // rollers in the swale
    { kind: 'hill', x: -10, y: 380, r: 24, h: 1.1 },
    { kind: 'hill', x: 14, y: 470, r: 22, h: 0.9 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.5, -0.9], 2.4), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...right.pieces,
    ...left.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...palms([{ x: 130, y: 120 }, { x: 150, y: 680 }], 40, 's-r', -1),
    ...palms([{ x: -40, y: -60 }, { x: -110, y: 40 }], 26, 's-t', 1),
    ...oaks([[-90, 700, 26], [80, 720, 24]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'blowout', poly: band(CHUTE.slice(1), 3.5) }],
  secret: { name: 'The Blowout', zone: 'blowout', hint: 'The wind has scoured a smooth sandy chute down the big dune on the right, all the way to the green. Get a low one rolling in it.' },
  flyover: [
    { x: 0, y: -74 },
    { x: 0, y: 420 },
    { x: 10, y: 540 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    // a sandman on the tee in a Santa hat, and a row of beach cottages on stilts behind it
    { kind: 'sandman', x: -24, y: -30, rot: 0.4 },
    { kind: 'cottage', x: -70, y: -70, rot: 0.1, color: '#7fd1c7' },
    { kind: 'cottage', x: 70, y: -74, rot: -0.1, color: '#f6a5b5' },
    { kind: 'cottage', x: 120, y: -60, rot: -0.2, color: '#f7d774' },
    { kind: 'xmaspalm', x: 36, y: -30 },
    { kind: 'gator', x: -62, y: 330, rot: 1.2 },
    { kind: 'egret', x: -66, y: 500, rot: 0.6 },
  ],
};
