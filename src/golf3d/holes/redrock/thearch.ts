// Hole 7, The Arch (par 5, 640 yd as shown), a strenuous trail: the grand finale. Off the highest tee on the
// course, 100 ft down off the rim to the canyon floor; up a climb to a crest, then on through a great natural arch
// that stands astride the fairway, to a green at the foot of the canyon wall beside a plunge pool, where a waterfall
// comes down off the rim, and the pool's creek runs across the front.
// The play: a driver down onto the climb (it stops there), a wood through the arch, a wedge over the creek.
// The reward: a full drive over the crest runs down the far side toward the arch, and the green is in reach in two.
// The bail-out: right of the arch. Left of the green is the pool.
// The secret: the Chute. A smooth slickrock chute runs from the left of the crest down toward the arch. Land a big
// drive in it and it shoots on down.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { slope } from '../atlantic/common';
import { DESERT_TURF, hoodoos, junipers, leg, profile } from './common';

const TOP = 110;
const FLOOR = 12;
// 23 by 19 (Dec 3, the Greenkeeper): was 26 by 22; members one-putt most greens
const GREEN = { x: 14, y: 860, rx: 23, ry: 19 };
const CREST = 560;
// the arch: two legs astride the fairway
const ARCH_Y = 660;
const ARCH_SPAN = 150;
// the plunge pool, left of the green under the falls
const POOL = blob(-62, 900, 30, 26, 5, 0.1);
const POOL_LEVEL = FLOOR + 3;
// the creek out of the pool, across the front of the green
const CREEK: V2[] = [
  { x: -50, y: 878 },
  { x: -40, y: 820 },
  { x: 0, y: 788 },
  { x: 80, y: 776 },
  { x: 170, y: 770 },
];
// the chute: smooth rock from the left of the crest, down toward the arch
const CHUTE: V2[] = [
  { x: -60, y: 520 },
  { x: -54, y: 580 },
  { x: -40, y: 640 },
  { x: -24, y: 700 },
  { x: -12, y: 750 },
];
const traps = [greenside(GREEN, 48, 846, 8, 10, 2, 3.2, 0), greenside(GREEN, 20, 900, 12, 6, 3, 3.2, 0)];
const fw = bunker(46, 500, 10, 18, 4, 2.2, -0.1);

export const thearch: Hole = {
  id: 'thearch',
  name: 'The Arch',
  par: 5,
  theme: 'canyon',
  tour: true,
  turf: DESERT_TURF,
  windByHeight: true,
  gusts: true,
  chipDrop: 0.7,
  greenFirm: 0.46, // a step firmer (Dec 10, the Greenkeeper: members putt 1.17 a hole)
  yards: 640,
  blurb: 'Strenuous trail, the finale. 100 feet off the rim, through the great arch, over the creek to a green under the falls.',
  teeTip: 'Driver down onto the climb. Then a wood through the arch.',
  tee: { x: 0, y: 0 },
  cup: { x: 14, y: 863 },
  pins: [{ x: 14, y: 863 }, { x: 0, y: 852 }, { x: 28, y: 866 }, { x: 10, y: 874 }],
  aim: 0,
  bounds: { x0: -170, y0: -50, x1: 170, y1: 980 },
  border: [
    { x: -166, y: -46 },
    { x: 166, y: -46 },
    { x: 166, y: 940 },
    { x: -166, y: 940 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the face of the rim below the tee: bare rock
    { poly: rect(-166, 40, 166, 190), surface: 'rock' },
    // the climb to the crest, where the drive stops: 72 ft across
    { poly: blob(0, 525, 36, 95, 1, 0.05), surface: 'fairway' },
    // over the crest, down and through the arch
    { poly: blob(0, 660, 36, 80, 2, 0.05), surface: 'fairway' },
    { poly: blob(8, 736, 30, 24, 3, 0.06), surface: 'fairway' },
    { poly: band(CHUTE, 10), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    fw.region,
    ...traps.map((t) => t.region),
  ],
  water: [
    { poly: POOL, level: POOL_LEVEL, look: 'lake' },
    { poly: band(CREEK, 8), level: POOL_LEVEL, look: 'lake' },
  ],
  terrain: [
    ...profile(-170, 170, [
      [-50, TOP],
      [30, TOP],
      [200, FLOOR + 2],
      [360, FLOOR],
      // the climb to the crest
      [CREST, FLOOR + 14],
      // down toward the arch and on to the green
      [700, FLOOR + 6],
      [940, FLOOR + 4],
      // the canyon wall behind the green
      [980, FLOOR + 90],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the chute, worn into the rock
    { kind: 'channel', pts: CHUTE, width: 16, depth: 3.5 },
    // rollers on the far side of the crest
    { kind: 'hill', x: -10, y: 620, r: 26, h: 1.2 },
    { kind: 'hill', x: 20, y: 720, r: 24, h: 1 },
    { kind: 'disc', x: -62, y: 900, r: 34, h: -9, edge: 10, op: 'add' },
    { kind: 'channel', pts: CREEK, width: 14, depth: 5 },
    ...greenComplex(GREEN, FLOOR + 4.8, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.4, -0.9], 2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...fw.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  // the arch's legs are solid rock
  walls: [...leg(-ARCH_SPAN / 2, ARCH_Y, 8, 120), ...leg(ARCH_SPAN / 2, ARCH_Y, 8, 120)],
  posts: [
    ...hoodoos([[-130, 420, 40], [130, 380, 36], [-120, 760, 44], [130, 800, 34]]),
    ...junipers([{ x: -40, y: -30 }, { x: -150, y: 30 }], 22, 'ar-t', 1),
    ...junipers([{ x: 120, y: 240 }, { x: 140, y: 600 }], 30, 'ar-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'chute', poly: band(CHUTE.slice(1), 10) }],
  secret: { name: 'The Chute', zone: 'chute', hint: 'A smooth slickrock chute runs from the left of the crest down toward the arch. Land a big drive in it and it shoots on down.' },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 460 },
    { x: 0, y: 700 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'trailsign', x: -20, y: 12, rot: 0, label: 'strenuous' },
    { kind: 'bigarch', x: 0, y: ARCH_Y, scale: ARCH_SPAN },
    { kind: 'waterfall', x: -62, y: 930, scale: 90 },
    { kind: 'overlook', x: 60, y: 24, rot: 0.3 },
    { kind: 'cairn', x: 60, y: 600 },
  ],
};
