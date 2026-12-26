// Hole 6, Waiheke, the vineyard island (par 5, 605 yd as shown), a dogleg right. Off a terrace, two islands: the valley,
// straight on, with the vineyards over a narrow channel on its left (out of bounds), and the paddock out right over the
// water, the poplars on its near edge. Then over the channel to a green on a bench below the winery. Somewhere out on
// the left is the cellar door, with a glass poured.
// The bold line: a driver over the water to the paddock, then a nuke off the deck up to the bench.
// The safe line: the valley or the paddock, a second to the islet, and an iron.
// The green (Dec 23): two shelves, side by side, the left one a step up.
// The secret: the Tractor Lane. A packed gravel lane runs down the paddock toward the green. Find it off the tee and
// you've a go at the green in two.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, isles, pinsOn, pohutukawas, poplars, shelfGreen, stacks } from './common';

const TOP = 32;
const FLOOR = 12;
const BENCH = 17;
const GREEN = { x: 196, y: 802, rx: 20, ry: 18 };
// the vines' edge: out of bounds beyond it
const VINES = -46;
const BOUNDS = { x0: -260, y0: -100, x1: 300, y1: 1040 };
const LAND = isles(BOUNDS, [
  { pts: [[16, -44], [0, -18]], w: 40, h: TOP },
  // the valley: the safe landing
  { pts: [[12, 304], [14, 434]], w: 46, h: FLOOR },
  // the paddock: the bold one, over the water
  { pts: [[152, 340], [160, 468]], w: 50, h: [FLOOR + 4, FLOOR - 2] },
  // the islet round the corner
  { pts: [[104, 616], [130, 634]], w: 35, h: [13, 14] },
  // the green's bench, and the winery behind it
  { pts: [[188, 792], [204, 810]], w: 41, h: BENCH },
  { pts: [[170, 956], [270, 956]], w: 56, h: 24 },
  // the vineyards, all down the left
  { pts: [[-152, 40], [-152, 740]], w: 78, h: 18 },
]);
// the tractor lane, down the paddock
const LANE: V2[] = [
  { x: 106, y: 336 },
  { x: 116, y: 400 },
  { x: 152, y: 514 },
];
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
  blurb: 'The vineyard island. Two landings with the sea between them, then over the channel to a green in two shelves below the winery. The vines on the left are out of bounds.',
  teeTip: 'Driver over the water to the paddock, the islet, then an iron in. A nuke from the paddock can get home in two.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[10, 5]])[0],
  pins: pinsOn(GREEN, [[-11, -4], [-10, 6], [8, -7], [10, 5]]),
  aim: 0.03,
  bounds: BOUNDS,
  border: [
    { x: VINES, y: -56 },
    { x: 296, y: -56 },
    { x: 296, y: 920 },
    { x: VINES, y: 920 },
  ],
  base: 'rock',
  islandGreen: true,
  outside: '#7fae4a',
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: blob(13, 368, 31, 102, 1, 0.05), surface: 'fairway' },
    { poly: blob(157, 392, 27, 84, 2, 0.05), surface: 'fairway' },
    { poly: blob(117, 625, 27, 21, 5, 0.05), surface: 'fairway' },
    // packed gravel, so a drive that finds it runs
    { poly: band(LANE, 10), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 14, y: 304 }, { x: 150, y: 352 }, { x: 117, y: 625 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // rollers in the landing
    { kind: 'hill', x: 24, y: 360, r: 26, h: 1.2 },
    { kind: 'hill', x: 0, y: 420, r: 22, h: 1 },
    ...shelfGreen(GREEN, BENCH + 0.9, [-0.5, -0.8], 1.6, [[-40, -40, -1, 40, 0.85]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    // the poplars along the near edge of the paddock, off the end of the lane
    ...poplars([{ x: 100, y: 410 }, { x: 108, y: 474 }], 16, 'cd-b', -1),
    ...pohutukawas([[56, 470, 22], [190, 330, 22], [156, 836, 24], [244, 826, 22]]),
    ...stacks([[70, 210, 36], [240, 430, 42], [40, 700, 34]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'tractorlane', poly: band(LANE, 10) }],
  secret: { name: 'The Tractor Lane', zone: 'tractorlane', hint: 'A gravel lane runs down the near side of the paddock toward the green. Find it off the tee for a go at the green in two.' },
  // the cellar door, out in the vines on the left: tap it between shots for a glass
  apres: { x: -120, y: 300 },
  flyover: [
    { x: 0, y: -24 },
    { x: 20, y: 380 },
    { x: 110, y: 620 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'vines', x: -150, y: 350, size: [120, 620, 0] },
    { kind: 'cellardoor', x: -120, y: 300, rot: -1.571 },
    { kind: 'winery', x: 220, y: 952, rot: 3.1 },
    { kind: 'dolphins', x: 82, y: 290, rot: 1.3 },
    { kind: 'yacht', x: 400, y: 380, rot: 1.5, color: '#e6392f' },
    { kind: 'kayak', x: 80, y: 540, rot: 1.1 },
  ],
};
