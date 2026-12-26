// Hole 6, Waiheke, the vineyard island (par 5, 605 yd as shown), a dogleg right, all of it on land (Dec 26, Robbie:
// "too many holes are the same, these island fairways; a couple can be just normal holes"). One fairway from a terrace
// down through the vineyards, which run all along the left (out of bounds), round a corner of pohutukawas and sand, and
// up to a green below the winery. Somewhere out on the left is the cellar door, with a glass poured.
// The bold line: a driver tight to the corner on the right, then a wood over the last bunkers to the green.
// The safe line: down the middle, a second round the corner, and a wedge.
// The green (Dec 23): two shelves, side by side, the left one a step up.
// The secret: the Tractor Lane. A packed gravel lane cuts the corner on the right. Find it off the tee and you've a go
// at the green in two.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH, greenside } from '../woods';
import { TUSSOCK_TURF, isles, pinsOn, pohutukawas, poplars, shelfGreen } from './common';

const TOP = 36;
const BENCH = 25;
const GREEN = { x: 196, y: 802, rx: 20, ry: 18 };
// the vines' edge: out of bounds beyond it
const VINES = -46;
const BOUNDS = { x0: -300, y0: -140, x1: 380, y1: 1040 };
const LAND = isles(BOUNDS, [
  // the island: the terrace, down to the valley floor, and up again to the winery
  { pts: [[40, 90], [40, 240], [40, 560], [40, 760]], w: 228, h: [30, 17, 17, BENCH] },
]);
// the tractor lane, across the corner
const LANE: V2[] = [
  { x: 72, y: 278 },
  { x: 92, y: 400 },
  { x: 140, y: 560 },
];
const FAIRWAY: V2[] = [
  { x: 0, y: 120 },
  { x: 4, y: 300 },
  { x: 24, y: 440 },
  { x: 92, y: 590 },
  { x: 162, y: 726 },
];
const inside = bunker(50, 372, 8, 17, 6, FAIRWAY_DEPTH, -0.1);
const corner = bunker(18, 556, 9, 15, 3, FAIRWAY_DEPTH, -0.45);
const cross = bunker(170, 672, 13, 8, 4, FAIRWAY_DEPTH, 0.3);
const sand = [inside, corner, cross];
const traps = [greenside(GREEN, 225, 804, 7, 10, 3, 4.2, 0), greenside(GREEN, 190, 829, 10, 6, 5, 4, 0.2)];

export const cellardoor: Hole = {
  id: 'cellardoor',
  name: 'Waiheke',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.6,
  yards: 605,
  blurb: 'The vineyard island, and dry land for once. Down through the vines, round the corner, and up to a green in two shelves below the winery. The vines on the left are out of bounds.',
  teeTip: 'Driver down the middle. Hug the corner on the right and you can go for it in two.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[10, 5]])[0],
  pins: pinsOn(GREEN, [[-11, -4], [-10, 6], [8, -7], [10, 5]]),
  aim: 0.03,
  bounds: BOUNDS,
  border: [
    { x: VINES, y: -136 },
    { x: 376, y: -136 },
    { x: 376, y: 940 },
    { x: VINES, y: 940 },
  ],
  base: 'rock',
  outside: '#7fae4a',
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band(FAIRWAY, 27), surface: 'fairway' },
    // packed gravel, so a drive that finds it runs
    { poly: band(LANE, 9), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[...sand, ...traps].map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 4, y: 300 }, { x: 92, y: 590 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 26, h: TOP, edge: 16, op: 'set' },
    // rollers down the valley, and a shoulder on the corner
    { kind: 'hill', x: -10, y: 250, r: 44, h: 2.4 },
    { kind: 'hill', x: 34, y: 470, r: 40, h: 2 },
    { kind: 'hill', x: 176, y: 470, r: 90, h: 9 },
    ...shelfGreen(GREEN, BENCH + 1, [-0.5, -0.8], 1.6, [[-40, -40, -1, 40, 0.85]]),
    ...[...sand, ...traps].flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    // the poplars along the vines
    ...poplars([{ x: -39, y: 150 }, { x: -39, y: 500 }], 25, 'cd-b', 1),
    // the corner's trees
    ...pohutukawas([[116, 330, 24], [134, 396, 28], [112, 446, 24], [156, 470, 28], [168, 536, 26], [130, 500, 22], [186, 604, 26], [34, 640, 26], [66, 704, 24], [92, 756, 26], [156, 850, 26], [246, 836, 24], [44, 60, 24], [70, 180, 24]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'tractorlane', poly: band(LANE, 9) }],
  secret: { name: 'The Tractor Lane', zone: 'tractorlane', hint: 'A gravel lane cuts the corner on the right. Find it off the tee for a go at the green in two.' },
  // the cellar door, out in the vines on the left: tap it between shots for a glass
  apres: { x: -120, y: 300 },
  flyover: [
    { x: 0, y: -24 },
    { x: 6, y: 340 },
    { x: 80, y: 570 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'vines', x: -150, y: 350, size: [120, 620, 0] },
    { kind: 'cellardoor', x: -120, y: 300, rot: -1.571 },
    { kind: 'winery', x: 214, y: 890, rot: 3.1 },
    { kind: 'woolshed', x: 214, y: 330, rot: -0.9 },
    { kind: 'dolphins', x: 330, y: 560, rot: 1.3 },
    { kind: 'yacht', x: 440, y: 380, rot: 1.5, color: '#e6392f' },
  ],
};
