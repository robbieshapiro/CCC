// Hole 9, Waitemata, Auckland's harbour (par 5, 680 yd as shown), the finale. Off the heights, over the harbour with the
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
import { TUSSOCK_TURF, edgeOf, isles, landBridge, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 60;
const GREEN = { x: 64, y: 894, rx: 20, ry: 18 };
const POINT = 14;
const BOUNDS = { x0: -260, y0: -150, x1: 240, y1: 1040 };
const LAND = isles(BOUNDS, [
  { pts: [[-122, -44], [0, -48]], w: 42, h: TOP },
  // the first: the drive's
  { pts: [[4, 284], [6, 380]], w: 41, h: [32, 30] },
  // the middle one
  { pts: [[-24, 556], [-32, 598]], w: 32, h: [38, 38] },
  // the point
  { pts: [[52, 882], [70, 900]], w: 38, h: POINT },
  // the rugby paddock's
  { pts: [[-130, 306], [-160, 430]], w: 44, h: [58, 38] },
  { pts: [[150, 520], [156, 600]], w: 36, h: 24 },
]);
// the coach road, down the causeway to the point
const ROAD: V2[] = [
  { x: -28, y: 618 },
  { x: 44, y: 864 },
];
const traps = [greenside(GREEN, 41, 911, 7, 9, 2, 4, 0), greenside(GREEN, 85, 876, 8, 7, 3, 4, 0)];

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
  chipDrop: 0.7,
  greenFirm: 0.6,
  yards: 680,
  blurb: "Auckland's harbour, and the bungy off the bridge. Down through the islands to a three-shelf green on the point, under the Sky Tower.",
  teeTip: 'Driver down the first island. Then a big one at the point, or the middle island and an iron.',
  tee: { x: 0, y: -30 },
  cup: pinsOn(GREEN, [[10, 9]])[0],
  pins: pinsOn(GREEN, [[-7, -10], [7, -10], [-11, 9], [10, 9]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -44, 14, -16), surface: 'fairway' },
    { poly: band([{ x: 4, y: 264 }, { x: 6, y: 340 }, { x: 6, y: 412 }], 28), surface: 'fairway' },
    { poly: blob(-29, 578, 23, 46, 2, 0.05), surface: 'fairway' },
    { poly: band(ROAD, 9), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 4, y: 296 }, { x: -28, y: 568 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: -30, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    ...landBridge(ROAD, 9, [38.4, POINT + 0.8]),
    { kind: 'hill', x: -8, y: 380, r: 26, h: 1.2 },
    ...shelfGreen(GREEN, POINT + 0.5, [0.6, -0.8], 1.6, [[-42, -3, 42, 42, 0.65], [-42, 2, -2, 42, 0.55]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[30, -56, 24], [52, 290, 22], [-34, 400, 22], [-56, 616, 22], [30, 916, 22], [94, 922, 24]]),
    ...stacks([[90, 210, 44], [96, 480, 40], [-120, 712, 46], [130, 774, 36]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'coachroad', poly: band(ROAD, 9) }],
  secret: { name: 'The Coach Road', zone: 'coachroad', hint: 'An old road runs from the middle island down a causeway to the point, mown short. A low runner from its start rolls on to the green.' },
  flyover: [
    { x: 0, y: -54 },
    { x: 0, y: 150 },
    { x: 6, y: 460 },
    { x: 0, y: 720 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'falls', x: -250, y: 760, rot: 0.55, scale: 150 },
    { kind: 'teebox', x: 0, y: -30 },
    { kind: 'sign', x: 22, y: -42, rot: 0 },
    { kind: 'nzflag', x: -34, y: -28, rot: 0 },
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
