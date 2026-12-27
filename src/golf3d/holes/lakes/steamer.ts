// Hole 1, Pewhairangi, the Bay of Islands (par 5, 640 yd as shown). Off a headland, 28 ft
// down to an island of fairway, over the channel to a smaller one, and over again to the green on the last.
// The bold line: a nuked driver to the end of the first island, then another off the deck, over both channels.
// The safe line: a driver, a wood or a long iron to the second island, and an iron in: three.
// The green (Dec 23): big, in two shelves, the back one a step up.
// The secret: the Land Bridge. A natural arch still joins the second island to the green, mown along the top and falling
// all the way: a low runner from its start rolls onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, landBridge, pinsOn, bush, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 44;
const GREEN = { x: -50, y: 805, rx: 20, ry: 17 };
const BASE = 9;
const BOUNDS = { x0: -240, y0: -170, x1: 200, y1: 980 };
const LAND = isles(BOUNDS, [
  { pts: [[-22, -109], [0, -83]], w: 40, h: TOP },
  // the first island: the drive's
  { pts: [[4, 240], [8, 302]], w: 50, h: [15, 17] },
  // the second, a step on: long toward you (Dec 27, Robbie), so a wood out of the first island's rough gets over
  { pts: [[12, 454], [32, 572]], w: 40, h: 28 },
  // the green's
  { pts: [[-34, 793], [-56, 815]], w: 40, h: BASE },
  // off the line, for the sheep
  { pts: [[-150, 330], [-160, 420]], w: 36, h: 26 },
  { pts: [[140, 680], [150, 770]], w: 34, h: 22 },
]);
// the land bridge, from the second island down to the green
const TRACK: V2[] = [
  { x: 34, y: 586 },
  { x: -36, y: 787 },
];
const traps = [greenside(GREEN, -58, 782, 9, 6, 2, 4, 0.2), greenside(GREEN, -54, 833, 10, 6, 5, 4, 0.1)];

export const steamer: Hole = {
  id: 'steamer',
  name: 'Pēwhairangi',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.6,
  yards: 640,
  blurb: 'Kia ora! The Bay of Islands. Island to island, over the channels, to a green in two shelves on the last one.',
  teeTip: 'Driver down the first island, a wood to the second, then an iron in. Only a nuke gets home in two.',
  tee: { x: 0, y: -65 },
  cup: pinsOn(GREEN, [[-7, 9]])[0],
  pins: pinsOn(GREEN, [[-6, -9], [7, -8], [-7, 9], [6, 10]]),
  aim: 0.02,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -79, 14, -51), surface: 'fairway' },
    { poly: band([{ x: 4, y: 216 }, { x: 6, y: 280 }, { x: 8, y: 340 }], 33), surface: 'fairway' },
    { poly: band([{ x: 10, y: 432 }, { x: 18, y: 500 }, { x: 32, y: 594 }], 29), surface: 'fairway' },
    { poly: band(TRACK, 8), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 6, y: 266 }, { x: 22, y: 520 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: -65, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    ...landBridge(TRACK, 8, [28.4, 9.6]),
    { kind: 'hill', x: -8, y: 310, r: 24, h: 1.2 },
    ...shelfGreen(GREEN, BASE + 0.3, [-0.7, -0.6], 1.6, [[-40, -2, 40, 40, 0.9]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...bush([[6, 270, 46], [26, 530, 40], [-46, 806, 38], [-155, 376, 32], [146, 726, 30], [-24, -104, 34]], 26, 'steamer', [{ pts: [{ x: 4, y: 216 }, { x: 8, y: 340 }], half: 34 }, { pts: [{ x: 10, y: 432 }, { x: 32, y: 594 }], half: 30 }, { pts: TRACK, half: 9 }, { pts: [{ x: 0, y: -65 }, { x: 28, y: 554 }], half: 26 }, { pts: [GREEN], half: 30 }], 5),
    ...pohutukawas([[-32, -97, 24], [56, 226, 24], [-40, 326, 22], [-86, 832, 24], [-22, 842, 22]]),
    ...stacks([[-70, 200, 34], [96, 420, 40], [-110, 640, 30]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'shoretrack', poly: band(TRACK, 8) }],
  secret: { name: 'The Land Bridge', zone: 'shoretrack', hint: 'A natural arch still joins the second island to the green, mown along the top. A low runner from its start rolls all the way down.' },
  flyover: [
    { x: 0, y: -89 },
    { x: 6, y: 340 },
    { x: 20, y: 590 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'falls', x: -190, y: 950, rot: 0.25, scale: 130 },
    { kind: 'teebox', x: 0, y: -65 },
    { kind: 'sign', x: 22, y: -77, rot: 0 },
    { kind: 'nzflag', x: -34, y: -45, rot: 0 },
    { kind: 'steamer', x: -420, y: 560, rot: 1.571 },
    { kind: 'yacht', x: 300, y: 330, rot: 1.4, color: '#e6392f' },
    { kind: 'dolphins', x: -110, y: 250, rot: 1.2 },
    { kind: 'kayak', x: 96, y: 300, rot: 1.4 },
    { kind: 'furseals', x: 86, y: 600, rot: 0.8 },
  ],
};
