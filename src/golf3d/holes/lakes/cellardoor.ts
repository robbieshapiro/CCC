// Hole 4, Cellar Door (par 4, 420 yd as shown), a dogleg right through the vineyards. Off a terrace above the valley,
// down to a fairway between the vines (left, out of bounds) and a row of Lombardy poplars on the right corner, then up
// to a green on a bench under the winery. Somewhere out on the left is the cellar door, with a glass poured.
// The play: a driver to the corner, short of the poplars, then a short iron up to the bench.
// The reward: a drive carried over the end of the poplars leaves a wedge.
// The bail-out: the middle of the valley, straight on. Left of the posts is the vines: out of bounds.
// The secret: the Tractor Lane. A packed gravel lane runs through a gap in the poplars toward the green. Find it off the tee
// and you're left a flick up to the bench.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { TUSSOCK_TURF, beeches, poplars, profile, slope } from './common';

const TOP = 30;
const FLOOR = 8;
const BENCH = 16;
const GREEN = { x: 170, y: 640, rx: 23, ry: 19 };
// the vines' edge: out of bounds beyond it
const VINES = -56;
// the tractor lane, through the gap in the poplars
const LANE: V2[] = [
  { x: 82, y: 300 },
  { x: 96, y: 350 },
  { x: 136, y: 500 },
];
const traps = [greenside(GREEN, 140, 612, 10, 6, 2, 3.2, -0.6), greenside(GREEN, 204, 650, 7, 10, 3, 3.2, 0), greenside(GREEN, 162, 674, 11, 6, 5, 3.2, 0.2)];
const corner = bunker(-30, 430, 10, 15, 4, 2.2, 0.2);

export const cellardoor: Hole = {
  id: 'cellardoor',
  name: 'Cellar Door',
  par: 4,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.42,
  yards: 420,
  blurb: 'Down into the vineyards and round the poplars to a green under the winery. The vines on the left are out of bounds.',
  teeTip: 'Driver to the corner, short of the poplars. Or over the end of them.',
  tee: { x: 0, y: 0 },
  cup: { x: 170, y: 642 },
  pins: [{ x: 170, y: 642 }, { x: 156, y: 634 }, { x: 184, y: 648 }, { x: 172, y: 654 }],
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
    // the valley: the landing, 70 ft across, short of the corner
    { poly: blob(0, 400, 35, 110, 1, 0.05), surface: 'fairway' },
    // round the corner and up to the bench
    { poly: band([{ x: 20, y: 500 }, { x: 80, y: 560 }, { x: 130, y: 610 }], 28), surface: 'fairway' },
    // packed gravel, so a drive that finds it runs (Dec 27: balls land softer with real flight)
    { poly: band(LANE, 10), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    corner.region,
    ...traps.map((t) => t.region),
  ],
  water: [],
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
    // the valley floor tips gently toward the vines
    { kind: 'hill', x: 300, y: 360, r: 170, h: 12 },
    // rollers in the landing
    { kind: 'hill', x: 16, y: 360, r: 26, h: 1.2 },
    { kind: 'hill', x: -14, y: 440, r: 22, h: 1 },
    ...greenComplex(GREEN, BENCH + 0.6, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.5, -0.8], 2.2), rolls: [[-10, -6, 10, 0.3], [11, 7, 9, -0.3]] }),
    ...corner.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    // the poplars on the corner, with the gap the lane runs through
    ...poplars([{ x: 60, y: 150 }, { x: 92, y: 328 }], 16, 'cd-a', -1),
    ...poplars([{ x: 88, y: 384 }, { x: 100, y: 480 }], 16, 'cd-b', -1),
    ...poplars([{ x: 150, y: 470 }, { x: 240, y: 520 }], 18, 'cd-c', 1),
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
    { kind: 'vines', x: -150, y: 350, size: [140, 760, 0] },
    { kind: 'cellardoor', x: -120, y: 300, rot: -1.571 },
    { kind: 'winery', x: 200, y: 760, rot: 3.1 },
  ],
};
