// Hole 5, Muriwai, the gannet cliffs (par 3, 160 yd as shown; 250 until Dec 26, Robbie: an iron you can spin). From a headland down to a green on an
// island of its own, the sea all round it and very close on the right. The gannets nest on the rock beside it, hundreds
// of them, wheeling about.
// The green (Dec 23): three shelves, stepping down from the back left toward the cliff.
// The bold line: a short iron or an easy long iron with backspin, a club less for the drop, at the pin's shelf. There's sand along the
// back too.
// The safe line: the apron short and left, an easy pitch along the green.
// The secret: the Goat Track. A mown track slants down the bank on the left toward the green. Land a ball on it and
// it feeds down onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, bush, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 74;
const FLOOR = 20;
const GREEN = { x: -4, y: 238, rx: 17, ry: 14 };
const BOUNDS = { x0: -200, y0: -110, x1: 200, y1: 400 };
const LAND = isles(BOUNDS, [
  { pts: [[-110, -15], [6, -3]], w: 44, h: TOP },
  { pts: [[-62, 190], [-34, 222], [-2, 238]], w: 35, h: [FLOOR + 2, FLOOR] },
  // the gannets' rock
  { pts: [[104, 236], [112, 290]], w: 30, h: 44 },
]);
// the goat track, down the left bank to the green
const TRACK: V2[] = [
  { x: -80, y: 180 },
  { x: -56, y: 212 },
  { x: -38, y: 228 },
];
const traps = [greenside(GREEN, 0, 213.5, 11, 4.5, 2, 3.2, 0), greenside(GREEN, -8, 259.5, 10, 4.5, 5, 4, 0)];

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
  chipDrop: 0.7,
  greenFirm: 0.6,
  noCart: true,
  yards: 160,
  blurb: 'The gannet cliffs. A long way down to an island green that steps toward the edge. The sea is right there on the right.',
  teeTip: 'A short iron, or an easy long iron, with backspin. It hops, bites and comes back. Right is the sea.',
  tee: { x: 0, y: 19 },
  cup: pinsOn(GREEN, [[-11, -8]])[0],
  pins: pinsOn(GREEN, [[-11, -8], [-11, 8], [10, -5], [10, 6]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, 5, 14, 33), surface: 'fairway' },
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
    { kind: 'disc', x: 0, y: 19, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the left bank, falling to the green: the goat track runs down it
    { kind: 'hill', x: -84, y: 196, r: 40, h: 8 },
    ...shelfGreen(GREEN, FLOOR + 0.6, [0.4, -0.9], 1.6, [[-42, -40, 1, 40, 0.6], [-42, -2, 1, 40, 0.55]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...bush([[-100, -14, 36], [108, 262, 26], [-56, 206, 30]], 22, 'theledge', [{ pts: TRACK, half: 10 }, { pts: [{ x: 0, y: 19 }, GREEN], half: 24 }], 5),
    ...pohutukawas([[-66, -11, 24], [-104, 14, 24], [-94, 214, 22], [-48, 262, 20]]),
    ...stacks([[74, 180, 46], [70, 330, 40], [-150, 260, 50]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'goattrack', poly: band(TRACK, 9) }],
  secret: { name: 'The Goat Track', zone: 'goattrack', hint: 'A mown track slants down the bank on the left toward the green. Land a ball on it and it feeds down onto the putting surface.' },
  flyover: [
    { x: 0, y: -11 },
    { x: 0, y: 130 },
    { x: 0, y: 180 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'falls', x: -90, y: 450, rot: 0.2, scale: 120 },
    { kind: 'teebox', x: 0, y: 19 },
    { kind: 'sign', x: 22, y: 7, rot: 0 },
    { kind: 'gannets', x: 108, y: 263, rot: 0 },
    { kind: 'furseals', x: -60, y: 130, rot: 0.4 },
    { kind: 'whale', x: 160, y: 560, rot: 0.3 },
    { kind: 'yacht', x: -240, y: 420, rot: 0.1, color: '#2fa36b' },
  ],
};
