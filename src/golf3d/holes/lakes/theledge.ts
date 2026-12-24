// Hole 5, Muriwai, the gannet cliffs (par 3, 170 yd as shown). From a headland 85 ft straight down to a green on an
// island of its own, the sea all round it and very close on the right. The gannets nest on the rock beside it, hundreds
// of them, wheeling about.
// The green (Dec 23): three shelves, stepping down from the back left toward the cliff.
// The bold line: a short iron with backspin, two clubs less for the drop, at the pin's shelf. There's sand along the
// back too.
// The safe line: the apron short and left, an easy pitch along the green.
// The secret: the Goat Track. A mown track slants down the bank on the left toward the green. Land a ball on it and
// it feeds down onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, edgeOf, isles, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 105;
const FLOOR = 20;
const GREEN = { x: -4, y: 238, rx: 24, ry: 20 };
const BOUNDS = { x0: -200, y0: -100, x1: 200, y1: 400 };
const LAND = isles(BOUNDS, [
  { pts: [[-110, -34], [6, -22]], w: 44, h: TOP },
  { pts: [[-62, 190], [-34, 222], [-2, 244]], w: 44, h: [FLOOR + 2, FLOOR] },
  // the gannets' rock
  { pts: [[104, 236], [112, 290]], w: 30, h: 44 },
]);
// the goat track, down the left bank to the green
const TRACK: V2[] = [
  { x: -80, y: 180 },
  { x: -56, y: 212 },
  { x: -38, y: 228 },
];
const traps = [greenside(GREEN, 4, 210, 13, 6, 2, 4.4, 0), greenside(GREEN, -14, 268, 11, 6, 5, 4, 0)];

export const theledge: Hole = {
  id: 'theledge',
  name: 'Muriwai',
  par: 3,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.44,
  noCart: true,
  yards: 170,
  blurb: 'The gannet cliffs. 85 feet down to an island green that steps toward the edge. The sea is right there on the right.',
  teeTip: 'Two clubs less for the drop. Short left is safe; right is the sea.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-14, -10]])[0],
  pins: pinsOn(GREEN, [[-14, -10], [-14, 10], [12, -6], [12, 8]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the apron in front of the green
    { poly: blob(-46, 184, 23, 17, 1, 0.06), surface: 'fairway' },
    { poly: band(TRACK, 9), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drop: { x: -46, y: 186 },
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the left bank, falling to the green: the goat track runs down it
    { kind: 'hill', x: -84, y: 196, r: 40, h: 8 },
    ...shelfGreen(GREEN, FLOOR + 0.6, [0.4, -0.9], 1.1, [[-42, -40, 1, 40, 0.6], [-42, -2, 1, 40, 0.55]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[-66, -30, 24], [-104, 8, 24], [-94, 214, 22], [-48, 262, 20]]),
    ...stacks([[74, 180, 46], [70, 330, 40], [-150, 260, 50]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'goattrack', poly: band(TRACK, 9) }],
  secret: { name: 'The Goat Track', zone: 'goattrack', hint: 'A mown track slants down the bank on the left toward the green. Land a ball on it and it feeds down onto the putting surface.' },
  flyover: [
    { x: 0, y: -30 },
    { x: 0, y: 100 },
    { x: 0, y: 180 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'gannets', x: 108, y: 263, rot: 0 },
    { kind: 'furseals', x: -60, y: 130, rot: 0.4 },
    { kind: 'whale', x: 160, y: 560, rot: 0.3 },
    { kind: 'yacht', x: -240, y: 420, rot: 0.1, color: '#2fa36b' },
  ],
};
