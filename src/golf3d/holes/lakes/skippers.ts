// Hole 6, Koura, gold (par 4, 475 yd as shown), the long one, on the Coromandel, where the gold rush was. Three islands
// in a line, each a step up: the drive's, a small one, and the green's under the old miners' hut.
// The bold line: a driver to the end of the first island, then a wood over the lot, up to the green.
// The safe line: a wood off the tee, a hop to the second island, and an iron or a pitch up.
// The green (Dec 23): two shelves, the back one a step up.
// The secret: the Miners' Road. The old cart road still runs from the second island up a natural causeway to the
// green, mown short. A low runner from its foot rides it all the way up.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, edgeOf, isles, landBridge, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 40;
const GREEN = { x: -82, y: 728, rx: 24, ry: 20 };
const SHELF = 26;
const BOUNDS = { x0: -260, y0: -120, x1: 170, y1: 880 };
const LAND = isles(BOUNDS, [
  { pts: [[18, -44], [0, -18]], w: 40, h: TOP },
  // the drive's
  { pts: [[-12, 274], [-18, 400]], w: 54, h: [17, 19] },
  // the second
  { pts: [[-34, 516], [-44, 574]], w: 45, h: [21, 22] },
  // the green's
  { pts: [[-70, 710], [-86, 738]], w: 54, h: SHELF },
  // the miners' hut's, and one for the sheep
  { pts: [[-176, 480], [-186, 560]], w: 36, h: 34 },
  { pts: [[96, 420], [104, 520]], w: 34, h: 26 },
]);
// the miners' road, up the causeway to the green
const ROAD: V2[] = [
  { x: -54, y: 592 },
  { x: -78, y: 708 },
];
const traps = [greenside(GREEN, -50, 744, 7, 9, 3, 4, 0.2), greenside(GREEN, -84, 758, 11, 6, 5, 4, 0)];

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
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.44,
  yards: 475,
  blurb: 'Gold, on the Coromandel. The long one. Three islands in a line, each a step up, to a two-shelf green by the old diggings.',
  teeTip: 'Driver to the end of the first island. Then a wood at the green, or a hop to the next one.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-9, -11]])[0],
  pins: pinsOn(GREEN, [[-9, -11], [8, -11], [-10, 11], [9, 11]]),
  aim: -0.04,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band([{ x: -12, y: 246 }, { x: -14, y: 330 }, { x: -18, y: 434 }], 37), surface: 'fairway' },
    { poly: blob(-39, 548, 31, 58, 2, 0.05), surface: 'fairway' },
    { poly: band(ROAD, 9), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: -12, y: 276 }, { x: -38, y: 532 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    ...landBridge(ROAD, 9, [22.6, SHELF + 0.8]),
    // rollers
    { kind: 'hill', x: -2, y: 330, r: 24, h: 1.2 },
    { kind: 'hill', x: -30, y: 530, r: 22, h: 1 },
    ...shelfGreen(GREEN, SHELF + 0.3, [0.6, -0.8], 1.1, [[-42, -2, 42, 42, 0.9]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[40, -30, 24], [34, 262, 22], [-62, 420, 22], [-128, 752, 24], [-48, 784, 24]]),
    ...stacks([[70, 190, 40], [-104, 340, 48], [40, 640, 44]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'minersroad', poly: band(ROAD, 9) }],
  secret: { name: "The Miners' Road", zone: 'minersroad', hint: 'The old cart road still runs from the second island up a causeway to the green, mown short. A low runner from its foot rides it all the way.' },
  flyover: [
    { x: 0, y: -24 },
    { x: -14, y: 400 },
    { x: -40, y: 600 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'kiwisign', x: -26, y: 16, rot: 0.3 },
    { kind: 'miners', x: -180, y: 520, rot: 1.2 },
    { kind: 'penguins', x: 26, y: 420, rot: 1 },
    { kind: 'dolphins', x: 60, y: 330, rot: 1.6 },
    { kind: 'yacht', x: 260, y: 560, rot: 1.4, color: '#8a3bd2' },
    { kind: 'whale', x: -430, y: 520, rot: 1.5 },
  ],
};
