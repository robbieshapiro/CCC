// Hole 6, Waiheke, the vineyard island (par 5, 605 yd as shown), a double dogleg, all of it on land (Dec 26, Robbie:
// "too many holes are the same, these island fairways; a couple can be just normal holes"). One fairway from a terrace
// down beside the vineyards, which run all along the left (out of bounds), right round a wood at the waterfall, then back
// left round another, up to a green below the winery. Somewhere out on the left is the cellar door, with a glass poured.
// The bold line: a driver tight to the corner on the right, then a wood over the second wood to the green.
// The safe line: down the middle, a second round the corner, and an iron.
// The green (Dec 23): two shelves, side by side, the left one a step up.
// The secret: the Tractor Lane. A packed gravel lane cuts the corner on the right. Find it off the tee and you've a go
// at the green in two.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH, greenside } from '../woods';
import { TUSSOCK_TURF, isles, pinsOn, bush, pohutukawas, poplars, shelfGreen } from './common';

const TOP = 36;
const BENCH = 25;
const GREEN = { x: 116, y: 802, rx: 20, ry: 18 };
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
  { x: 92, y: 390 },
  { x: 122, y: 476 },
];
const FAIRWAY: V2[] = [
  { x: 0, y: 120 },
  { x: 2, y: 330 },
  { x: 34, y: 404 },
  { x: 132, y: 486 },
  { x: 172, y: 560 },
  { x: 166, y: 640 },
  { x: 132, y: 728 },
];
// the falls, dead ahead off the tee, and their pool
const FALLS = { x: 18, y: 566 };
const POOL = { x: 18, y: 540 };
const inside = bunker(47, 338, 8, 16, 6, FAIRWAY_DEPTH, -0.1);
const corner = bunker(60, 472, 15, 8, 3, FAIRWAY_DEPTH, 0.6);
const cross = bunker(204, 520, 8, 15, 4, FAIRWAY_DEPTH, 0.3);
const sand = [inside, corner, cross];
const traps = [greenside(GREEN, 145, 804, 7, 10, 3, 4.2, 0), greenside(GREEN, 88, 796, 7, 9, 5, 4, 0.2)];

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
  blurb: 'The vineyard island. Down beside the vines to the waterfall, right round the wood, then back left and up to a green in two shelves below the winery. The vines are out of bounds.',
  teeTip: 'Driver at the waterfall. Hug the corner on the right and you can go for it in two.',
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
    { poly: rect(FALLS.x - 58, FALLS.y - 2, FALLS.x + 62, FALLS.y + 54), surface: 'rock' },
    // packed gravel, so a drive that finds it runs
    { poly: band(LANE, 9), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[...sand, ...traps].map((t) => t.region),
  ],
  water: [...LAND.sea, { poly: blob(POOL.x, POOL.y, 40, 17, 2, 0.08), level: 17, look: 'lake' }],
  drops: [{ x: 2, y: 310 }, { x: 60, y: 428 }, { x: 170, y: 600 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 26, h: TOP, edge: 16, op: 'set' },
    // rollers down the valley, and a shoulder on the corner
    { kind: 'hill', x: -10, y: 250, r: 44, h: 2.4 },
    { kind: 'hill', x: 178, y: 390, r: 84, h: 9 },
    // the cliff the falls come off, and the pool under them
    { kind: 'box', x0: FALLS.x - 58, y0: FALLS.y - 2, x1: FALLS.x + 62, y1: FALLS.y + 54, h: 74, edge: 12, op: 'set' },
    { kind: 'disc', x: POOL.x, y: POOL.y, r: 46, h: 18, edge: 14, op: 'set' },
    ...[-22, 0, 22].map((x) => ({ kind: 'disc' as const, x: POOL.x + x, y: POOL.y, r: 19, h: 11, edge: 8, op: 'set' as const })),
    ...shelfGreen(GREEN, BENCH + 1, [-0.5, -0.8], 1.6, [[-40, -40, -1, 40, 0.85]]),
    ...[...sand, ...traps].flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    // the poplars along the vines
    ...poplars([{ x: -39, y: 150 }, { x: -39, y: 500 }], 25, 'cd-b', 1),
    ...pohutukawas([[44, 60, 24], [70, 180, 24]]),
    // the woods: inside the first corner, then inside the second, and round the green
    ...bush([[132, 330, 36], [142, 400, 34], [66, 230, 30], [112, 270, 32], [110, 570, 26], [112, 632, 30], [74, 680, 40], [230, 620, 36], [214, 700, 36], [236, 460, 30], [56, 790, 34], [186, 800, 32], [70, 850, 32]], 19, 'waiheke', [{ pts: FAIRWAY, half: 27 }, { pts: LANE, half: 9 }, { pts: [GREEN], half: 34 }, { pts: [{ x: 134, y: 884 }], half: 30 }]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'tractorlane', poly: band(LANE, 9) }],
  secret: { name: 'The Tractor Lane', zone: 'tractorlane', hint: 'A gravel lane cuts the corner on the right. Find it off the tee for a go at the green in two.' },
  // the cellar door, out in the vines on the left: tap it between shots for a glass
  apres: { x: -120, y: 300 },
  flyover: [
    { x: 0, y: -24 },
    { x: 6, y: 300 },
    { x: 120, y: 480 },
    { x: 166, y: 640 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'vines', x: -150, y: 350, size: [120, 620, 0] },
    { kind: 'cellardoor', x: -120, y: 300, rot: -1.571 },
    { kind: 'winery', x: 134, y: 890, rot: 3.1 },
    { kind: 'falls', x: FALLS.x, y: FALLS.y, rot: 0, scale: 96 },
    { kind: 'woolshed', x: 224, y: 350, rot: -0.9 },
    { kind: 'dolphins', x: 330, y: 560, rot: 1.3 },
    { kind: 'yacht', x: 440, y: 380, rot: 1.5, color: '#e6392f' },
  ],
};
