// Hole 7, Koura, gold (par 4, 460 yd as shown), on the Coromandel, where the gold rush was. Three islands
// in a line, each a step up: the drive's, a small one, and the green's under the old miners' hut.
// The bold line: a driver to the end of the first island, then a wood over the lot, up to the green.
// The safe line: a wood off the tee, a hop to the second island, and an iron or a pitch up.
// The green (Dec 23): two shelves, the back one a step up.
// The secret: the Miners' Road. The old cart road still runs from the second island up a natural causeway to the
// green, mown short. A low runner from its foot rides it all the way up.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, landBridge, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 40;
const GREEN = { x: -88, y: 608, rx: 20, ry: 18 };
const SHELF = 26;
const BOUNDS = { x0: -260, y0: -150, x1: 170, y1: 780 };
const LAND = isles(BOUNDS, [
  { pts: [[18, -69], [0, -43]], w: 40, h: TOP },
  // the drive's
  { pts: [[-12, 262], [-16, 340]], w: 47, h: [17, 19] },
  // the second
  { pts: [[8, 446], [4, 474]], w: 30, h: [21, 22] },
  // the green's
  { pts: [[-76, 590], [-90, 618]], w: 43, h: SHELF },
  // the miners' hut's, and one for the sheep
  { pts: [[-186, 420], [-196, 500]], w: 36, h: 34 },
  { pts: [[106, 420], [114, 520]], w: 34, h: 26 },
]);
// the miners' road, up the causeway to the green
const ROAD: V2[] = [
  { x: -14, y: 492 },
  { x: -71, y: 588 },
];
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
  blurb: 'Gold, on the Coromandel. Three islands, each a step up, to a two-shelf green by the old diggings.',
  teeTip: 'Driver to the end of the first island. Then a wood or a long iron over the channel, or a hop to the little one.',
  tee: { x: 0, y: -25 },
  cup: pinsOn(GREEN, [[-7, -9]])[0],
  pins: pinsOn(GREEN, [[-7, -9], [6, -9], [-8, 9], [7, 9]]),
  aim: -0.04,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -39, 14, -11), surface: 'fairway' },
    { poly: band([{ x: -12, y: 236 }, { x: -14, y: 310 }, { x: -16, y: 374 }], 31), surface: 'fairway' },
    { poly: blob(6, 461, 20, 34, 2, 0.05), surface: 'fairway' },
    { poly: band(ROAD, 9), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: -12, y: 276 }, { x: 6, y: 456 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: -25, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    ...landBridge(ROAD, 9, [22.6, SHELF + 0.8]),
    // rollers
    { kind: 'hill', x: -2, y: 330, r: 24, h: 1.2 },
        ...shelfGreen(GREEN, SHELF + 0.3, [0.6, -0.8], 1.6, [[-42, -2, 42, 42, 0.9]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[40, -50, 24], [34, 262, 22], [-58, 352, 22], [-126, 630, 24], [-60, 656, 24]]),
    ...stacks([[70, 190, 40], [-104, 340, 48], [40, 600, 44]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'minersroad', poly: band(ROAD, 9) }],
  secret: { name: "The Miners' Road", zone: 'minersroad', hint: 'The old cart road still runs from the second island up a causeway to the green, mown short. A low runner from its foot rides it all the way.' },
  flyover: [
    { x: 0, y: -49 },
    { x: -14, y: 400 },
    { x: -30, y: 480 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -25 },
    { kind: 'sign', x: 22, y: -37, rot: 0 },
    { kind: 'kiwisign', x: -26, y: 16, rot: 0.3 },
    { kind: 'miners', x: -190, y: 460, rot: 1.2 },
    { kind: 'penguins', x: 24, y: 350, rot: 1 },
    { kind: 'dolphins', x: 60, y: 330, rot: 1.6 },
    { kind: 'yacht', x: 260, y: 560, rot: 1.4, color: '#8a3bd2' },
    { kind: 'whale', x: -430, y: 520, rot: 1.5 },
  ],
};
