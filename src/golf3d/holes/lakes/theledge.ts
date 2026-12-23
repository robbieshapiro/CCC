// Hole 5, Pounamu, the Schist Ledge (par 3, 170 yd as shown). From a tee on a ledge of grey schist, 85 ft straight down
// to a green on a second ledge, hung over the lake: the ground stops a few steps past its right edge, a chasm is cut in
// across its front right, and the water is another 55 ft below, open all the way to the mountains.
// The green (Dec 23): three shelves, stepping down from the back left toward the cliff.
// The bold line: a short iron with backspin, two clubs less for the drop, over the front bunker at the pin's shelf. There's
// sand along the back too.
// The safe line: the apron short and left, an easy pitch along the green.
// The secret: the Goat Track. A mown track slants down the bank on the left toward the green. Land a ball on it and
// it feeds down onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, beeches, pinsOn, profile, shelfGreen, tors } from './common';

const TOP = 95;
const FLOOR = 10;
const GREEN = { x: -4, y: 238, rx: 24, ry: 20 };
const LAKE = -46;
// the goat track, down the left bank to the green
const TRACK: V2[] = [
  { x: -80, y: 180 },
  { x: -56, y: 212 },
  { x: -38, y: 228 },
];
// the lip of the second cliff, down the right of the green and round its back
const LIP = { x: 25, y: 284 };
// the chasm, cut in from the lake across the front right: short right is gone too
const CHASM = { x: -14, y0: 118, y1: 191 };
// a cliff's edge, wandering in and out: the ground falls to the lake bed within 14 ft of it
const brink = (pts: V2[], width: number) => ({ kind: 'embankment' as const, pts, h: pts.map(() => LAKE - 8), width, edge: 14, wobble: 5 });
const traps = [greenside(GREEN, -4, 210, 18, 6, 2, 4.4, 0), greenside(GREEN, -8, 270, 15, 5.5, 5, 4, 0), greenside(GREEN, -36, 250, 7, 9, 3, 4, 0)];

export const theledge: Hole = {
  id: 'theledge',
  name: 'Pounamu',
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
  blurb: 'Greenstone, the treasure of these mountains. 85 feet down off one ledge onto another, high over the lake. A chasm short right, nothing at all on the right, and a green that steps down toward the edge.',
  teeTip: 'Two clubs less for the drop. Short left is safe; right is the lake.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-14, -10]])[0],
  pins: pinsOn(GREEN, [[-14, -10], [-14, 10], [12, -6], [12, 8]]),
  aim: 0,
  bounds: { x0: -200, y0: -60, x1: 200, y1: 400 },
  border: [
    { x: -196, y: -56 },
    { x: 196, y: -56 },
    { x: 196, y: 396 },
    { x: -196, y: 396 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the bare face below the tee
    { poly: rect(-200, 24, 200, 110), surface: 'rock' },
    // the apron in front of the green
    { poly: blob(-46, 180, 23, 17, 1, 0.06), surface: 'fairway' },
    { poly: band(TRACK, 9), surface: 'fairway' },
    // the bare lip of the cliff and its face
    { poly: rect(LIP.x - 2, 112, 200, 400), surface: 'rock' },
    { poly: rect(-200, LIP.y - 2, 200, 400), surface: 'rock' },
    { poly: rect(CHASM.x - 2, CHASM.y0, 200, CHASM.y1), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  // the lake, at the foot of the cliff: over the edge is a penalty, dropped on the apron
  water: [
    { poly: rect(LIP.x + 4, -60, 200, 400), level: LAKE, look: 'sea' },
    { poly: rect(-200, LIP.y + 4, LIP.x + 4, 400), level: LAKE, look: 'sea' },
    { poly: rect(CHASM.x + 4, CHASM.y0 + 4, LIP.x + 4, CHASM.y1 - 4), level: LAKE, look: 'sea' },
  ],
  drop: { x: -46, y: 182 },
  terrain: [
    // straight down off the ledge to the valley floor
    ...profile(-200, 200, [
      [-60, TOP],
      [24, TOP],
      [110, FLOOR + 4],
      [160, FLOOR],
      [380, FLOOR],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the cliff: down off the right of the green, and off the ledge beyond its back
    brink([{ x: LIP.x + 400, y: 60 }, { x: LIP.x + 400, y: 1200 }], 382),
    brink([{ x: -900, y: LIP.y + 400 }, { x: 900, y: LIP.y + 400 }], 386),
    brink([{ x: CHASM.x + 37, y: (CHASM.y0 + CHASM.y1) / 2 }, { x: 400, y: (CHASM.y0 + CHASM.y1) / 2 }], 23),
    // the left bank, falling to the green: the goat track runs down it
    { kind: 'hill', x: -110, y: 200, r: 70, h: 12 },
    { kind: 'hill', x: -78, y: 206, r: 44, h: 6 },
    ...shelfGreen(GREEN, FLOOR + 0.6, [0.4, -0.9], 1.1, [[-42, -40, 1, 40, 0.8], [-42, -2, 1, 40, 0.8]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...tors([[-40, 10, 16], [-34, -34, 20], [-150, 120, 30], [-24, 118, 18]]),
    ...beeches([{ x: -180, y: 150 }, { x: -176, y: 250 }], 24, 'le-l', 1),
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
    { kind: 'kea', x: 30, y: 16, rot: -0.8 },
    { kind: 'deer', x: -120, y: 232, rot: 2 },
  ],
};
