// Hole 1, The Apostles (par 4, 450 yd as shown, playing shorter off the drop). Off a high tee on the mountain's skirts,
// 30 ft down toward the bay, the Twelve Apostles' buttresses up on the left and the Atlantic all the way down the
// right, beyond a white beach and a line of granite boulders. The ground leans to the sea off the mountain, and the
// green sits by the beach. Kitesurfers out in the southeaster.
// The play: a driver up the left half onto the upslope (it stops there and leans right), then a short iron in.
// The reward: a full, straight drive carries the crest and runs down the far side, leaving a wedge.
// The bail-out: left, on the mountain's skirts. Right is the beach, then the sea: a penalty, dropped on the sand.
// The secret: the Promenade. A mown walk runs along the top of the beach at the right of the lower fairway, falling to
// the green. From its start, a low runner rolls all the way down it onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { FYNBOS_TURF, boulders, bush, pines, profile, seabed, slope } from './common';

const TOP = 42;
const GREEN = { x: 20, y: 696, rx: 23, ry: 20 };
const BASE = 7.4;
// the water's edge, down the right
const SHORE: V2[] = [
  { x: 124, y: -120 },
  { x: 112, y: 200 },
  { x: 100, y: 420 },
  { x: 86, y: 560 },
  { x: 84, y: 700 },
  { x: 112, y: 860 },
];
// the promenade, along the top of the beach toward the green
const WALK: V2[] = [
  { x: 60, y: 520 },
  { x: 52, y: 606 },
  { x: 38, y: 670 },
];
const traps = [greenside(GREEN, -20, 704, 9, 11, 2, 3.2, 0), greenside(GREEN, 14, 738, 12, 6, 3, 3.2, -0.2), greenside(GREEN, -12, 668, 8, 6, 5, 3.2, 0.4)];
const crest = bunker(-40, 362, 9, 15, 4, 2.2, 0.2);

export const apostles: Hole = {
  id: 'apostles',
  name: 'The Apostles',
  par: 4,
  theme: 'cape',
  tour: true,
  turf: FYNBOS_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.42,
  yards: 450,
  blurb: 'Off the mountain toward the bay. The Atlantic runs all the way down the right, and the ground leans to it.',
  teeTip: 'Driver up the left half. It will lean right, toward the sea.',
  tee: { x: 0, y: -40 },
  cup: { x: 20, y: 700 },
  pins: [{ x: 20, y: 700 }, { x: 32, y: 690 }, { x: 8, y: 708 }, { x: 22, y: 714 }],
  aim: -0.02,
  bounds: { x0: -200, y0: -100, x1: 240, y1: 860 },
  border: [
    { x: -196, y: -96 },
    { x: 236, y: -96 },
    { x: 236, y: 856 },
    { x: -196, y: 856 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    // the fairway: 66 ft across, up the upslope to the crest and down the fall beyond it toward the green
    { poly: band([{ x: -8, y: 230 }, { x: -8, y: 440 }, { x: 4, y: 640 }], 33), surface: 'fairway' },
    { poly: band(WALK, 9), surface: 'fairway' },
    // the white beach
    { poly: band(SHORE, 18), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    crest.region,
    ...traps.map((t) => t.region),
  ],
  // the Atlantic: wet is a penalty, dropped on the beach
  water: [{ poly: [...SHORE.map((p) => ({ x: p.x + 4, y: p.y })), { x: 236, y: 856 }, { x: 236, y: -96 }], level: 0, look: 'sea', tide: { amp: 0.5, period: 12 } }],
  drop: { x: 40, y: 600 },
  terrain: [
    ...profile(-200, 240, [
      [-100, TOP],
      [20, TOP],
      [150, 14],
      [290, 12],
      // the upslope to the crest, then the fall beyond it toward the green
      [366, 15.5],
      [384, 15.2],
      [640, 7],
      [760, 8],
      [860, 12],
    ]),
    { kind: 'disc', x: 0, y: -40, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the mountain's skirts on the left: the whole hole leans to the sea
    { kind: 'hill', x: -170, y: 420, r: 180, h: 22 },
    // rollers in the landing
    { kind: 'hill', x: 12, y: 330, r: 24, h: 1.2 },
    { kind: 'hill', x: -14, y: 560, r: 22, h: 1 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.7, -0.6], 2.2), rolls: [[10, -6, 10, 0.3], [-11, 7, 9, -0.3]] }),
    ...crest.pieces,
    ...traps.flatMap((t) => t.pieces),
    // the sea bed: the beach falls away under the water
    seabed(SHORE, { x: 1, y: 0 }),
  ],
  walls: [],
  posts: [
    ...pines([{ x: -110, y: -40 }, { x: -140, y: 820 }], 34, 'ap-l', 1, 2),
    ...bush([[-80, 200], [-96, 300], [-70, 480], [-90, 620], [70, 160], [66, 300]]),
    // granite boulders along the top of the beach
    ...boulders([[112, 120, 14], [100, 330, 12], [118, 470, 16], [126, 790, 18]]),
    { x: -60, y: 790, r: 6, h: 32, soft: true, look: 'stonepine' },
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'promenade', poly: band(WALK, 9) }],
  secret: { name: 'The Promenade', zone: 'promenade', hint: 'A mown walk runs along the top of the beach at the right of the lower fairway, falling to the green. A low runner from its start rolls on to the putting surface.' },
  flyover: [
    { x: 0, y: -64 },
    { x: 0, y: 380 },
    { x: 6, y: 620 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: -22, y: -52, rot: 0 },
    { kind: 'trailpost', x: -40, y: -30 },
    { kind: 'kitesurfer', x: 330, y: 380, rot: 1.571, size: [420, 0, 0] },
    { kind: 'kitesurfer', x: 420, y: 600, rot: 1.571, size: [300, 0, 0] },
    { kind: 'yacht', x: 700, y: 500, rot: 1.571, size: [700, 0, 0] },
    { kind: 'sealions', x: 104, y: 250, rot: -1.571 },
  ],
};
