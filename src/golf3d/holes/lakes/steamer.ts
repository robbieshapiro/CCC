// Hole 1, Pewhairangi, the Bay of Islands (par 4, 430 yd as shown, playing shorter off the drop). Off a headland, 28 ft
// down to an island of fairway, over the channel to a smaller one, and over again to the green on the last.
// The bold line: a driver the length of the first island, then a long iron or a wood over both channels to the green.
// The safe line: a wood to the middle, a short hop to the second island, and a pitch: three.
// The green (Dec 23): big, in two shelves, the back one a step up.
// The secret: the Land Bridge. A natural arch still joins the second island to the green, mown along the top and falling
// all the way: a low runner from its start rolls onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, edgeOf, isles, landBridge, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 44;
const GREEN = { x: -50, y: 652, rx: 23, ry: 20 };
const BASE = 9;
const BOUNDS = { x0: -240, y0: -140, x1: 200, y1: 860 };
const LAND = isles(BOUNDS, [
  { pts: [[-22, -84], [0, -58]], w: 40, h: TOP },
  // the first island: the drive's
  { pts: [[4, 250], [8, 336]], w: 62, h: [15, 17] },
  // the second, a step on
  { pts: [[24, 470], [32, 498]], w: 52, h: 17 },
  // the green's
  { pts: [[-34, 640], [-56, 662]], w: 53, h: BASE },
  // off the line, for the sheep
  { pts: [[-150, 330], [-160, 420]], w: 36, h: 26 },
  { pts: [[140, 600], [150, 690]], w: 34, h: 22 },
]);
// the land bridge, from the second island down to the green
const TRACK: V2[] = [
  { x: 36, y: 514 },
  { x: -36, y: 632 },
];
const traps = [greenside(GREEN, -64, 620, 10, 6, 2, 4, 0.2), greenside(GREEN, -56, 690, 11, 6, 5, 4, 0.1)];

export const steamer: Hole = {
  id: 'steamer',
  name: 'Pēwhairangi',
  par: 4,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.44,
  yards: 430,
  blurb: 'Kia ora! The Bay of Islands. Island to island, over the channels, to a green in two shelves on the last one.',
  teeTip: 'Driver the length of the first island for a go at the green. A wood to the middle is safer.',
  tee: { x: 0, y: -40 },
  cup: pinsOn(GREEN, [[-9, 11]])[0],
  pins: pinsOn(GREEN, [[-7, -11], [9, -10], [-9, 11], [8, 12]]),
  aim: 0.02,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    { poly: band([{ x: 4, y: 216 }, { x: 6, y: 300 }, { x: 8, y: 376 }], 43), surface: 'fairway' },
    { poly: blob(28, 484, 37, 46, 2, 0.05), surface: 'fairway' },
    { poly: band(TRACK, 8), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 6, y: 266 }, { x: 30, y: 476 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: -40, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    ...landBridge(TRACK, 8, [17, 9.6]),
    { kind: 'hill', x: -8, y: 310, r: 24, h: 1.2 },
    ...shelfGreen(GREEN, BASE + 0.3, [-0.7, -0.6], 1.1, [[-40, -2, 40, 40, 0.9]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[-32, -72, 24], [56, 226, 24], [-48, 366, 22], [-90, 690, 24], [-24, 698, 22]]),
    ...stacks([[-70, 200, 34], [96, 420, 40], [-110, 560, 30]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'shoretrack', poly: band(TRACK, 8) }],
  secret: { name: 'The Land Bridge', zone: 'shoretrack', hint: 'A natural arch still joins the second island to the green, mown along the top. A low runner from its start rolls all the way down.' },
  flyover: [
    { x: 0, y: -64 },
    { x: 6, y: 340 },
    { x: 20, y: 520 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    { kind: 'nzflag', x: -34, y: -20, rot: 0 },
    { kind: 'steamer', x: -420, y: 560, rot: 1.571 },
    { kind: 'yacht', x: 300, y: 330, rot: 1.4, color: '#e6392f' },
    { kind: 'dolphins', x: -110, y: 250, rot: 1.2 },
    { kind: 'kayak', x: 96, y: 300, rot: 1.4 },
    { kind: 'furseals', x: 84, y: 520, rot: 0.8 },
  ],
};
