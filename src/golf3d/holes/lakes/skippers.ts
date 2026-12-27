// Hole 7, Koura, gold (par 4, 460 yd as shown), on the Coromandel, where the gold rush was. On land from tee to green
// (Dec 26, Robbie: "a couple can be just normal holes"): off a rise, up a valley to a waterfall in
// a cliff, and there it turns hard left through the bush, climbing to a green under the old miners' hut.
// The bold line: a driver over the trees on the corner, for a wedge in.
// The safe line: a wood or a driver to the corner, straight at the falls, and an iron up the hill.
// The green (Dec 23): two shelves, the back one a step up.
// The secret: the Miners' Road. The old cart road still climbs from the corner of the fairway to the green, packed
// hard. A low runner from its foot rides it all the way up.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH, greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, bush, pohutukawas, shelfGreen } from './common';

const TOP = 38;
const GREEN = { x: -178, y: 500, rx: 20, ry: 18 };
const SHELF = 29;
const BOUNDS = { x0: -400, y0: -200, x1: 260, y1: 800 };
const LAND = isles(BOUNDS, [
  { pts: [[-64, 40], [-64, 200], [-64, 330], [-64, 450]], w: 218, h: [32, 18, 20, SHELF] },
]);
// the miners' road, up to the green
const ROAD: V2[] = [
  { x: -58, y: 356 },
  { x: -96, y: 398 },
  { x: -158, y: 482 },
];
const FAIRWAY: V2[] = [
  { x: 0, y: 110 },
  { x: 4, y: 290 },
  { x: -12, y: 344 },
  { x: -56, y: 392 },
  { x: -126, y: 458 },
];
// the falls, dead ahead off the tee: a cliff across the end of the valley, and their pool
const FALLS = { x: 22, y: 500 };
const POOL = { x: 22, y: 474 };
const sand = [bunker(-34, 296, 7, 14, 3, FAIRWAY_DEPTH, 0.1), bunker(6, 398, 14, 8, 6, FAIRWAY_DEPTH, -0.6)];
const traps = [greenside(GREEN, -154, 506, 7, 9, 3, 4, 0.2), greenside(GREEN, -186, 524, 10, 6, 5, 4, 0)];

export const skippers: Hole = {
  id: 'skippers',
  name: 'Kōura',
  par: 4,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.6,
  yards: 460,
  blurb: 'Gold, on the Coromandel. Up the valley at the waterfall, then hard left through the bush to a two-shelf green by the old diggings.',
  teeTip: 'Driver straight at the falls, then an iron up the hill on the left. Or take on the trees at the corner.',
  tee: { x: 0, y: -25 },
  cup: pinsOn(GREEN, [[-7, -9]])[0],
  pins: pinsOn(GREEN, [[-7, -9], [6, -9], [-8, 9], [7, 9]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  regions: [
    ...LAND.land,
    { poly: rect(-14, -39, 14, -11), surface: 'fairway' },
    { poly: band(FAIRWAY, 25), surface: 'fairway' },
    { poly: band(ROAD, 7), surface: 'path' },
    { poly: rect(FALLS.x - 66, FALLS.y - 2, FALLS.x + 66, FALLS.y + 54), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[...sand, ...traps].map((t) => t.region),
  ],
  water: [...LAND.sea, { poly: blob(POOL.x, POOL.y, 40, 17, 2, 0.08), level: 20, look: 'lake' }],
  drops: [{ x: 4, y: 280 }, { x: -56, y: 392 }, { x: 0, y: 344 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: -25, r: 26, h: TOP, edge: 16, op: 'set' },
    // the ridges down both sides, and a roll in the landing
    ...[[-112, 150, 66, 14], [-104, 240, 62, 15], [-190, 320, 70, 12], [92, 190, 60, 14], [100, 300, 64, 18], [94, 400, 50, 14]].map(([x, y, r, h]) => ({ kind: 'hill' as const, x, y, r, h })),
    { kind: 'hill', x: 6, y: 240, r: 34, h: 1.8 },
    // the cliff the falls come off, and the pool under them
    { kind: 'box', x0: FALLS.x - 66, y0: FALLS.y - 2, x1: FALLS.x + 66, y1: FALLS.y + 54, h: 74, edge: 12, op: 'set' },
    { kind: 'disc', x: POOL.x, y: POOL.y, r: 46, h: 21, edge: 14, op: 'set' },
    ...[-22, 0, 22].map((x) => ({ kind: 'disc' as const, x: POOL.x + x, y: POOL.y, r: 19, h: 14, edge: 8, op: 'set' as const })),
    ...shelfGreen(GREEN, SHELF + 0.6, [0.6, -0.8], 1.6, [[-42, -2, 42, 42, 0.9]]),
    // a groove for the road, so a rolling ball stays on
    { kind: 'channel', pts: ROAD, width: 8, depth: 0.7 },
    ...[...sand, ...traps].flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[38, -10, 24], [-40, 20, 24]]),
    // the bush: the corner on the left, both sides of the valley, and round the green
    ...bush([[-74, 270, 46], [-104, 336, 44], [-66, 180, 34], [66, 200, 34], [72, 300, 36], [70, 390, 30], [-60, 470, 36], [-230, 470, 34], [-196, 556, 34], [-130, 540, 34], [-170, 410, 34]], 19, 'koura', [{ pts: FAIRWAY, half: 25 }, { pts: ROAD, half: 7 }, { pts: [GREEN], half: 34 }, { pts: [{ x: -30, y: 470 }, { x: 74, y: 470 }], half: 12 }]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'minersroad', poly: band(ROAD, 9) }],
  secret: { name: "The Miners' Road", zone: 'minersroad', hint: 'The old cart road still climbs from the corner of the fairway to the green, packed hard. A low runner from its foot rides it all the way.' },
  flyover: [
    { x: 0, y: -49 },
    { x: 0, y: 220 },
    { x: -30, y: 366 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -25 },
    { kind: 'sign', x: 22, y: -37, rot: 0 },
    { kind: 'kiwisign', x: -30, y: 60, rot: 0.3 },
    { kind: 'miners', x: -236, y: 520, rot: 1.2 },
    { kind: 'falls', x: FALLS.x, y: FALLS.y, rot: 0, scale: 96 },
    { kind: 'dolphins', x: 220, y: 330, rot: 1.6 },
    { kind: 'yacht', x: 340, y: 560, rot: 1.4, color: '#8a3bd2' },
    { kind: 'whale', x: -430, y: 520, rot: 1.5 },
  ],
};
