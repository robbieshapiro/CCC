// Hole 7, Koura, gold (par 4, 460 yd as shown), on the Coromandel, where the gold rush was. On land from tee to green
// (Dec 26, Robbie: "a couple can be just normal holes"): off a rise into a valley between two bushy ridges, bending left
// and climbing to a green under the old miners' hut.
// The bold line: a driver up the right, past the sand, and a short iron at the pin's shelf.
// The safe line: a wood short of the bunkers and a longer iron up the hill.
// The green (Dec 23): two shelves, the back one a step up.
// The secret: the Miners' Road. The old cart road still climbs from the right edge of the fairway to the green, packed
// hard. A low runner from its foot rides it all the way up.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH, greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, pohutukawas, shelfGreen } from './common';

const TOP = 38;
const GREEN = { x: -88, y: 608, rx: 20, ry: 18 };
const SHELF = 29;
const BOUNDS = { x0: -300, y0: -180, x1: 260, y1: 800 };
const LAND = isles(BOUNDS, [
  { pts: [[-30, 40], [-30, 210], [-30, 420], [-30, 580]], w: 172, h: [32, 18, 21, SHELF] },
]);
// the miners' road, up to the green
const ROAD: V2[] = [
  { x: 6, y: 470 },
  { x: -22, y: 530 },
  { x: -72, y: 594 },
];
const FAIRWAY: V2[] = [
  { x: 0, y: 110 },
  { x: 0, y: 290 },
  { x: -18, y: 400 },
  { x: -62, y: 540 },
];
const sand = [bunker(-34, 322, 8, 16, 3, FAIRWAY_DEPTH, 0.1), bunker(30, 372, 8, 14, 6, FAIRWAY_DEPTH, 0.2)];
const traps = [greenside(GREEN, -65, 617, 7, 9, 3, 4, 0.2), greenside(GREEN, -89, 631, 10, 6, 5, 4, 0)];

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
  blurb: 'Gold, on the Coromandel. Up a valley between the ridges, bending left, to a two-shelf green by the old diggings.',
  teeTip: 'Driver between the bunkers, right of middle for the best angle. Then an iron up the hill.',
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
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[...sand, ...traps].map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 0, y: 290 }, { x: -40, y: 470 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: -25, r: 26, h: TOP, edge: 16, op: 'set' },
    // the ridges down both sides, and a roll in the landing
    ...[[-104, 190, 62, 15], [-112, 290, 66, 19], [-120, 400, 62, 17], [88, 210, 58, 13], [92, 310, 64, 18], [80, 420, 60, 16], [62, 520, 56, 13]].map(([x, y, r, h]) => ({ kind: 'hill' as const, x, y, r, h })),
    { kind: 'hill', x: 6, y: 250, r: 34, h: 1.8 },
    ...shelfGreen(GREEN, SHELF + 0.6, [0.6, -0.8], 1.6, [[-42, -2, 42, 42, 0.9]]),
    // a groove for the road, so a rolling ball stays on
    { kind: 'channel', pts: ROAD, width: 8, depth: 0.7 },
    ...[...sand, ...traps].flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[-60, 170, 26], [-74, 236, 28], [-62, 296, 24], [-84, 350, 28], [-72, 420, 26], [-104, 470, 28], [-118, 540, 24], [54, 160, 24], [62, 230, 28], [54, 300, 24], [70, 356, 28], [44, 440, 24], [38, 510, 26], [4, 572, 24], [-130, 630, 26], [-60, 660, 26], [-104, 670, 24], [38, -10, 24], [-40, 20, 24]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'minersroad', poly: band(ROAD, 9) }],
  secret: { name: "The Miners' Road", zone: 'minersroad', hint: 'The old cart road still climbs from the right edge of the fairway to the green, packed hard. A low runner from its foot rides it all the way.' },
  flyover: [
    { x: 0, y: -49 },
    { x: 0, y: 260 },
    { x: -30, y: 440 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -25 },
    { kind: 'sign', x: 22, y: -37, rot: 0 },
    { kind: 'kiwisign', x: -30, y: 60, rot: 0.3 },
    { kind: 'miners', x: -146, y: 582, rot: 1.2 },
    { kind: 'dolphins', x: 220, y: 330, rot: 1.6 },
    { kind: 'yacht', x: 340, y: 560, rot: 1.4, color: '#8a3bd2' },
    { kind: 'whale', x: -430, y: 520, rot: 1.5 },
  ],
};
