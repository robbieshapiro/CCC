// Hole 7, Waitemata, Auckland's harbour (par 5, 570 yd as shown), the finale. Off the heights, over the harbour with the
// jumpers dropping off the bridge just left on their ropes, down through the islands to a green on the last one, the
// Sky Tower and the New Year's fireworks behind it.
// The bold line: a full driver down the first island, then another off the deck, all carry, to the point.
// The safe line: a second to the middle island, then an iron over.
// The green (Dec 23): three shelves, the front, then up to the back right, then up again to the back left.
// The secret: the Coach Road. An old road runs from the middle island down a causeway onto the point, mown short. A low
// runner from its start rolls on to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, edgeOf, isles, landBridge, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 60;
const GREEN = { x: 58, y: 776, rx: 24, ry: 20 };
const POINT = 14;
const BOUNDS = { x0: -260, y0: -120, x1: 240, y1: 960 };
const LAND = isles(BOUNDS, [
  { pts: [[-122, -14], [0, -18]], w: 42, h: TOP },
  // the first: the drive's
  { pts: [[4, 292], [6, 420]], w: 55, h: [32, 30] },
  // the middle one
  { pts: [[-26, 552], [-38, 602]], w: 46, h: [27, 26] },
  // the point
  { pts: [[46, 764], [64, 782]], w: 54, h: POINT },
  // the rugby paddock's
  { pts: [[-130, 306], [-160, 430]], w: 44, h: [58, 38] },
  { pts: [[150, 520], [156, 600]], w: 36, h: 24 },
]);
// the coach road, down the causeway to the point
const ROAD: V2[] = [
  { x: -30, y: 620 },
  { x: 38, y: 746 },
];
const traps = [greenside(GREEN, 26, 800, 8, 9, 2, 4, 0), greenside(GREEN, 84, 752, 9, 7, 3, 4, 0)];

export const bungy: Hole = {
  id: 'bungy',
  name: 'Waitematā',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 570,
  blurb: "Auckland's harbour, and the bungy off the bridge. Down through the islands to a three-shelf green on the point, under the Sky Tower.",
  teeTip: 'Driver down the first island. Then a big one at the point, or the middle island and an iron.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[12, 11]])[0],
  pins: pinsOn(GREEN, [[-9, -12], [9, -12], [-14, 11], [12, 11]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band([{ x: 4, y: 264 }, { x: 6, y: 360 }, { x: 6, y: 456 }], 38), surface: 'fairway' },
    { poly: blob(-32, 578, 32, 56, 2, 0.05), surface: 'fairway' },
    { poly: band(ROAD, 9), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 4, y: 296 }, { x: -32, y: 564 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    ...landBridge(ROAD, 9, [26.4, POINT + 0.8]),
    { kind: 'hill', x: -8, y: 380, r: 26, h: 1.2 },
    ...shelfGreen(GREEN, POINT + 0.5, [0.6, -0.8], 1.1, [[-42, -3, 42, 42, 0.65], [-42, 2, -2, 42, 0.55]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[36, -26, 24], [52, 290, 22], [-42, 436, 22], [-72, 622, 22], [14, 800, 22], [96, 812, 24]]),
    ...stacks([[90, 210, 44], [96, 480, 40], [-120, 660, 46], [130, 700, 36]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'coachroad', poly: band(ROAD, 9) }],
  secret: { name: 'The Coach Road', zone: 'coachroad', hint: 'An old road runs from the middle island down a causeway to the point, mown short. A low runner from its start rolls on to the green.' },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 150 },
    { x: 6, y: 460 },
    { x: 0, y: 660 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'nzflag', x: -34, y: 2, rot: 0 },
    { kind: 'rugby', x: -156, y: 412, rot: 1.5 },
    // the harbour bridge, just left, and its jumpers
    { kind: 'bungybridge', x: -110, y: 150, rot: 0, size: [12, 260, 0] },
    { kind: 'skytower', x: 190, y: 1500 },
    { kind: 'fireworks', x: 300, y: 1450 },
    { kind: 'steamer', x: 420, y: 1060, rot: 0 },
    { kind: 'yacht', x: 340, y: 420, rot: 1.4, color: '#e6392f' },
    { kind: 'yacht', x: 380, y: 900, rot: 1.3, color: '#2b6cd4' },
    { kind: 'dolphins', x: -70, y: 500, rot: 1.2 },
    { kind: 'whale', x: -360, y: 800, rot: 0.8 },
  ],
};
