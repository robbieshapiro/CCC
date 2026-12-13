// Hole 7, The Bungy (par 5, 660 yd as shown), the finale. Off the near rim, straight over a gorge 100 ft deep, the
// river rushing through the bottom and the old suspension bridge just left, with the jumpers dropping off it on
// their ropes. Then down the far side to a green on a point in the lake, where they set the New Year's fireworks off.
// The play: a driver over the gorge, a wood over the gravel wash, and a pitch down to the point.
// The reward: a full, straight second runs on down the slope to the front of the green.
// The bail-out: a long iron laid up short of the wash. Short off the tee is the gorge: a penalty, dropped on the far
// rim. Right of the green is the lake.
// The secret: the Coach Road. An old road, mown short, cuts down the left round the wash and feeds onto the point.
// From the end of a good drive, a wood held down it runs all the way down to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { TUSSOCK_TURF, beeches, profile, slope, tors } from './common';

const TOP = 60;
const GREEN = { x: 24, y: 880, rx: 24, ry: 20 };
// the gorge, across in front of the tee
const GORGE: V2[] = [
  { x: -300, y: 140 },
  { x: 0, y: 150 },
  { x: 300, y: 164 },
];
// the gravel wash across the fairway
const WASH: V2[] = [
  { x: -24, y: 676 },
  { x: 60, y: 664 },
  { x: 130, y: 670 },
];
// the coach road, round the left of the wash and down onto the point
const ROAD: V2[] = [
  { x: -46, y: 560 },
  { x: -62, y: 680 },
  { x: -40, y: 790 },
  { x: -6, y: 852 },
];
const traps = [greenside(GREEN, -6, 900, 8, 10, 2, 3.2, 0), greenside(GREEN, 36, 912, 12, 6, 3, 3.2, 0.2)];

export const bungy: Hole = {
  id: 'bungy',
  name: 'The Bungy',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.44,
  yards: 660,
  blurb: 'Over the gorge, past the jumpers on the old bridge, and down to a green on the point where the fireworks go off.',
  teeTip: 'Driver over the gorge. Then a wood over the gravel wash, or lay up short of it.',
  tee: { x: 0, y: 0 },
  cup: { x: 24, y: 882 },
  pins: [{ x: 24, y: 882 }, { x: 10, y: 874 }, { x: 38, y: 888 }, { x: 22, y: 894 }],
  aim: 0,
  bounds: { x0: -260, y0: -80, x1: 240, y1: 1020 },
  border: [
    { x: -256, y: -76 },
    { x: 236, y: -76 },
    { x: 236, y: 1016 },
    { x: -256, y: 1016 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the far side: the landing, 66 ft across, and on down to the wash
    { poly: band([{ x: 0, y: 270 }, { x: 4, y: 460 }, { x: 40, y: 640 }], 33), surface: 'fairway' },
    // beyond the wash, down to the point
    { poly: band([{ x: 50, y: 700 }, { x: 34, y: 800 }, { x: 26, y: 850 }], 30), surface: 'fairway' },
    { poly: band(ROAD, 10), surface: 'fairway' },
    // the gorge's bare walls
    { poly: band(GORGE, 72), surface: 'rock' },
    { poly: band(WASH, 22), surface: 'sand' },
    // the lake's stony shore
    { poly: rect(86, 420, 236, 1016), surface: 'sand' },
    { poly: rect(-256, 950, 236, 1016), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [
    // the river, at the foot of the gorge
    { poly: band(GORGE, 40), level: -30, look: 'lake' },
    // the lake, round the right and the back of the point
    { poly: [{ x: 96, y: 420 }, { x: 236, y: 420 }, { x: 236, y: 1016 }, { x: -256, y: 1016 }, { x: -256, y: 962 }, { x: 96, y: 962 }], level: 0, look: 'sea' },
  ],
  drop: { x: 0, y: 270 },
  terrain: [
    ...profile(-260, 240, [
      [-80, TOP],
      [60, TOP - 2],
      [240, 46],
      [300, 44],
      [540, 42],
      [700, 36],
      [820, 24],
      [960, 18],
      [1020, 16],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the gorge, 100 ft down to the river
    { kind: 'channel', pts: GORGE, width: 72, depth: 92 },
    // the gravel wash
    { kind: 'channel', pts: WASH, width: 24, depth: 3 },
    // the far side leans toward the lake
    { kind: 'hill', x: -300, y: 560, r: 170, h: 18 },
    { kind: 'hill', x: -20, y: 400, r: 26, h: 1.2 },
    ...greenComplex(GREEN, 19.4, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.6, -0.8], 2.2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...traps.flatMap((t) => t.pieces),
    // the lake bed off the point
    { kind: 'box', x0: 94, y0: 380, x1: 900, y1: 1400, h: -8, edge: 30, op: 'set' },
    { kind: 'box', x0: -900, y0: 950, x1: 900, y1: 1400, h: -8, edge: 30, op: 'set' },
  ],
  walls: [],
  posts: [
    ...tors([[-200, 260, 30], [180, 290, 26], [-180, 40, 24]]),
    ...beeches([{ x: -150, y: 300 }, { x: -160, y: 900 }], 28, 'bu-l', 1, 2),
    ...beeches([{ x: 64, y: 330 }, { x: 70, y: 420 }], 24, 'bu-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'coachroad', poly: band(ROAD, 10) }],
  secret: { name: 'The Coach Road', zone: 'coachroad', hint: 'An old road, mown short, cuts down the left round the gravel wash. From the end of a good drive, a wood held down it runs on to the green.' },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 150 },
    { x: 10, y: 500 },
    { x: 40, y: 760 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    // the old suspension bridge over the gorge, just left, and its jumpers
    { kind: 'bungybridge', x: -110, y: 150, rot: 0, size: [12, 200, 0] },
    { kind: 'fireworks', x: 260, y: 1300 },
    { kind: 'steamer', x: 420, y: 1060, rot: 0 },
    { kind: 'jetty', x: 116, y: 930, rot: 3.1416 },
  ],
};
