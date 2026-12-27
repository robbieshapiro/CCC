// Hole 9, Waitemata, Auckland's harbour (par 5, 635 yd as shown), the finale: a classic three-shot closer (Dec 27, 2026,
// Robbie: "make 9 more classic"; from the rough a wood couldn't reach the second island). One fairway, tee to green, along
// the clifftop with the harbour all the way down the right, bending left and then back right to a green out on the point,
// the Sky Tower and the New Year's fireworks behind it.
// The bold line: down the right, by the edge: it's shorter, and the second can get near the front.
// The safe line: left centre, a wood, and a short iron in.
// The green (Dec 23): three shelves, the front, then up to the back right, then up again to the back left.
// The secret: the Coach Road. The old road runs from the second landing along the cliff's edge to the point, packed hard.
// A low runner from its start rolls on to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH, greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, bush, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 54;
const GREEN = { x: 64, y: 894, rx: 20, ry: 18 };
const POINT = 14;
const BOUNDS = { x0: -420, y0: -140, x1: 300, y1: 1080 };
const LAND = isles(BOUNDS, [
  // the mainland, its cliffs down the right
  { pts: [[-146, 40], [-146, 220], [-146, 620], [-146, 830]], w: 190, h: [46, 32, 25, POINT + 2] },
  // the point
  { pts: [[8, 866], [70, 900]], w: 40, h: POINT },
  // the rugby paddock's, over the water
  { pts: [[190, 560], [196, 640]], w: 36, h: 24 },
]);
// the coach road, along the cliff to the point
const ROAD: V2[] = [
  { x: -14, y: 640 },
  { x: 18, y: 760 },
  { x: 52, y: 866 },
];
const FAIRWAY: V2[] = [
  { x: 0, y: 200 },
  { x: -6, y: 400 },
  { x: -36, y: 520 },
  { x: -44, y: 640 },
  { x: -20, y: 760 },
  { x: 22, y: 846 },
];
const sand = [bunker(-46, 392, 8, 16, 4, FAIRWAY_DEPTH, 0.1), bunker(-86, 610, 9, 15, 6, FAIRWAY_DEPTH, 0), bunker(-60, 764, 13, 8, 3, FAIRWAY_DEPTH, 0.4)];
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
  yards: 635,
  blurb: "Auckland's harbour, down the right all the way home. One long fairway along the clifftop to a three-shelf green on the point, under the Sky Tower.",
  teeTip: 'Driver, left centre. The harbour is right all the way. Then a wood, and a short iron in.',
  tee: { x: 0, y: 30 },
  cup: pinsOn(GREEN, [[10, 9]])[0],
  pins: pinsOn(GREEN, [[-7, -10], [7, -10], [-11, 9], [10, 9]]),
  aim: -0.02,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
    regions: [
    ...LAND.land,
    { poly: rect(-14, 16, 14, 44), surface: 'fairway' },
    { poly: band(FAIRWAY, 27), surface: 'fairway' },
    // the road, packed hard
    { poly: band(ROAD, 7), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[...sand, ...traps].map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: -4, y: 330 }, { x: -44, y: 600 }, { x: -6, y: 786 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 30, r: 22, h: TOP + 1, edge: 8, op: 'set' },
    // rolls in the landings
    { kind: 'hill', x: -14, y: 300, r: 40, h: 2 },
    { kind: 'hill', x: -120, y: 480, r: 70, h: 7 },
    { kind: 'channel', pts: ROAD, width: 8, depth: 0.7 },
    ...shelfGreen(GREEN, POINT + 0.5, [0.6, -0.8], 1.6, [[-42, -3, 42, 42, 0.65], [-42, 2, -2, 42, 0.55]]),
    ...[...sand, ...traps].flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[-40, -4, 24], [-62, 300, 24], [-88, 520, 24], [96, 922, 24]]),
    ...bush([[-90, 330, 44], [-110, 450, 44], [-120, 640, 44], [-90, 720, 36], [-70, 820, 44], [16, 910, 30], [-70, 190, 40]], 34, 'bungy', [{ pts: FAIRWAY, half: 27 }, { pts: ROAD, half: 9 }, { pts: [GREEN], half: 32 }]),
    ...stacks([[110, 330, 44], [120, 480, 40], [104, 760, 40]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'coachroad', poly: band(ROAD, 8) }],
  secret: { name: 'The Coach Road', zone: 'coachroad', hint: 'The old road runs along the cliff from the second landing to the point, packed hard. A low runner from its start rolls on to the green.' },
  flyover: [
    { x: 0, y: 6 },
    { x: -4, y: 330 },
    { x: -44, y: 610 },
    { x: 0, y: 800 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 30 },
    { kind: 'sign', x: -22, y: 18, rot: 0 },
    { kind: 'nzflag', x: -34, y: 32, rot: 0 },
    { kind: 'rugby', x: -170, y: 330, rot: 1.5 },
    { kind: 'woolshed', x: -190, y: 560, rot: 0.9 },
    // the harbour bridge, out on the right, and its jumpers
    { kind: 'bungybridge', x: 170, y: 250, rot: 0, size: [12, 260, 0] },
    { kind: 'skytower', x: 190, y: 1500 },
    { kind: 'fireworks', x: 300, y: 1450 },
    { kind: 'steamer', x: 420, y: 1060, rot: 0 },
    { kind: 'yacht', x: 260, y: 470, rot: 1.4, color: '#e6392f' },
    { kind: 'yacht', x: 380, y: 900, rot: 1.3, color: '#2b6cd4' },
    { kind: 'dolphins', x: 110, y: 400, rot: 1.2 },
    { kind: 'whale', x: 250, y: 800, rot: 0.8 },
  ],
};
