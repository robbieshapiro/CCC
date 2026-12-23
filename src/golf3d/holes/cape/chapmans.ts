// Hole 3, Chapman's Peak (par 5, 640 yd as shown), the hard one. Along the cliff road, high above the Atlantic: the
// left edge of the hole is the lip of a sheer drop to the sea, and the mountain leans everything toward it off the
// right. A dogleg left round a granite headland, then over a rocky ravine to a green on a shelf at the cliff's edge.
// The play: a driver up the right half onto the upslope, a wood or long iron short of the ravine, and a pitch over it.
// The reward: a big second carried over the ravine reaches the green's apron for a chip and a putt.
// The bail-out: right, on the mountain's skirts. Left, over the lip, is out of bounds: played again. The ravine is a
// penalty, dropped short of it.
// The secret: the Toll Road. The old road runs along the cliff top round the left of the ravine, where it narrows to
// nothing, mown short and falling to the green. From the end of a good drive, a wood held down it runs to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { FYNBOS_TURF, boulders, bush, pines, profile, slope } from './common';

const TOP = 72;
const GREEN = { x: -86, y: 872, rx: 21, ry: 18 };
const BASE = 24;
// the cliff's lip, down the left, closing in at the landing: over it is out of bounds
const LIP: V2[] = [
  { x: -150, y: -80 },
  { x: -120, y: 300 },
  { x: -102, y: 520 },
  { x: -128, y: 700 },
  { x: -130, y: 900 },
  { x: -150, y: 1040 },
];
// the ravine, across from the right, stopping short of the cliff road
const RAVINE: V2[] = [
  { x: 260, y: 744 },
  { x: 100, y: 756 },
  { x: -30, y: 772 },
];
// the toll road, along the cliff top round the head of the ravine and down onto the shelf
const ROAD: V2[] = [
  { x: -70, y: 560 },
  { x: -102, y: 680 },
  { x: -106, y: 780 },
  { x: -98, y: 840 },
];
const traps = [greenside(GREEN, -50, 884, 8, 10, 2, 3.2, 0), greenside(GREEN, -80, 912, 12, 6, 3, 3.2, 0.2)];
const corner = bunker(-56, 470, 10, 15, 4, 2.2, 0.3);
const right = bunker(70, 560, 9, 14, 6, 2.2, -0.2);

export const chapmans: Hole = {
  id: 'chapmans',
  name: "Chapman's Peak",
  par: 5,
  theme: 'cape',
  tour: true,
  turf: FYNBOS_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 680,
  blurb: 'The hard one. Along the cliff road high over the sea, round the headland and over a ravine. Over the lip is out.',
  teeTip: 'Driver up the right half. The mountain leans everything left, toward the edge.',
  tee: { x: 0, y: -120 },
  cup: { x: -86, y: 874 },
  pins: [{ x: -86, y: 874 }, { x: -100, y: 866 }, { x: -72, y: 882 }, { x: -88, y: 888 }],
  aim: -0.03,
  maxTime: 30,
  bounds: { x0: -420, y0: -200, x1: 260, y1: 1040 },
  // the lip of the cliff: past it is out of bounds
  border: [...LIP.map((p) => ({ x: p.x, y: p.y })).slice(1, -1), { x: -150, y: 1036 }, { x: 256, y: 1036 }, { x: 256, y: -196 }, { x: -150, y: -196 }],
  base: 'rough',
  regions: [
    { poly: rect(-14, -134, 14, -106), surface: 'fairway' },
    // the landing, 66 ft across, up the upslope to the crest; then round the headland toward the ravine
    { poly: band([{ x: 14, y: 250 }, { x: 10, y: 440 }, { x: -20, y: 560 }, { x: -24, y: 650 }], 30), surface: 'fairway' },
    // beyond the ravine, up onto the shelf
    { poly: band([{ x: -56, y: 828 }, { x: -72, y: 846 }], 22), surface: 'fairway' },
    { poly: band(ROAD, 9), surface: 'path' },
    // the ravine's bare rock
    { poly: band(RAVINE, 54), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    corner.region,
    right.region,
    ...traps.map((t) => t.region),
  ],
  water: [
    // the stream at the bottom of the ravine
    { poly: band(RAVINE, 40), level: BASE - 18, look: 'lake' },
    // the Atlantic, far below the cliff
    { poly: [{ x: -416, y: -196 }, ...LIP.map((p) => ({ x: p.x - 14, y: Math.max(-196, Math.min(1036, p.y)) })), { x: -416, y: 1036 }], level: 0, look: 'sea', tide: { amp: 0.5, period: 12 } },
  ],
  drop: { x: -20, y: 650 },
  terrain: [
    ...profile(-420, 260, [
      [-200, TOP],
      [40, TOP],
      [200, 42],
      [320, 37],
      // the upslope to the crest, then on round the headland, falling gently
      [420, 40],
      [440, 39.6],
      [620, 31],
      [760, 27],
      [900, BASE],
      [1040, BASE + 4],
    ]),
    { kind: 'disc', x: 0, y: -120, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the mountain on the right: the whole hole leans toward the cliff
    { kind: 'hill', x: 150, y: 470, r: 180, h: 20 },
    { kind: 'hill', x: 300, y: 120, r: 150, h: 18 },
    // the ravine, falling away to the right
    { kind: 'channel', pts: RAVINE, width: 62, depth: 20, taper: 30 },
    // rollers
    { kind: 'hill', x: 20, y: 360, r: 24, h: 1.2 },
    { kind: 'hill', x: -10, y: 520, r: 22, h: 1 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.6, -0.8], 2.2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...traps.flatMap((t) => t.pieces),
    ...corner.pieces,
    ...right.pieces,
    // the cliff: over the lip the ground falls to the sea
    { kind: 'embankment', pts: LIP.map((p) => ({ x: p.x - 150, y: p.y })), h: LIP.map(() => -10), width: 140, edge: 10 },
  ],
  walls: [],
  posts: [
    // the headland's granite, inside the dogleg
    ...boulders([[-110, 420, 20], [-96, 470, 14], [-120, 530, 22]]),
    ...bush([[-100, 200], [-110, 320], [80, 300], [96, 420], [60, 650], [10, 840], [40, 860]]),
    ...pines([{ x: 120, y: -160 }, { x: 140, y: 400 }], 34, 'ch-r', -1, 2),
    ...pines([{ x: 40, y: 900 }, { x: 160, y: 960 }], 28, 'ch-g', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'tollroad', poly: band(ROAD, 9) }],
  secret: { name: 'The Toll Road', zone: 'tollroad', hint: 'The old road runs along the cliff top round the left of the ravine, falling to the green. From the end of a good drive, a wood held down it runs on.' },
  flyover: [
    { x: 0, y: -144 },
    { x: 10, y: 380 },
    { x: -20, y: 640 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -120 },
    { kind: 'sign', x: 22, y: -132, rot: 0 },
    { kind: 'trailpost', x: 30, y: -110 },
    { kind: 'baboon', x: 120, y: 260, rot: 2.2 },
    { kind: 'baboon', x: 130, y: 280, rot: 1.6 },
    { kind: 'baboon', x: 112, y: 300, rot: 3 },
    { kind: 'fishingboat', x: -600, y: 500, rot: 1.571, size: [400, 0, 0] },
    { kind: 'yacht', x: -900, y: 300, rot: 1.571, size: [800, 0, 0], color: '#2f8fd6' },
  ],
};
