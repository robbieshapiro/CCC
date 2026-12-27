// Hole 3, Te Paki, the giant dunes of the far north (par 4, 465 yd as shown, playing far shorter). Dec 26, Robbie: "a
// straight downhill launch driver that can run out far for an easier eagle". Off the top of the world, 260 ft down onto
// the face of a long green dune that falls all the way to the green.
// The bold line: a driver straight down the middle. It lands on the slope and runs, and a pure one runs on.
// The safe line: a wood to the slope and a wedge or a chip.
// The green: big and nearly flat, the reward.
// The secret: the Sandboard Run. The boarders' track slides down the left of the dune. A drive that finds it goes.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, bush, pohutukawas, shelfGreen, stacks } from './common';

const GREEN = { x: 0, y: 633, rx: 23, ry: 19 };
const FOOT = 12;
const BOUNDS = { x0: -240, y0: -120, x1: 240, y1: 760 };
const LAND = isles(BOUNDS, [
  { pts: [[0, -44], [0, -16]], w: 40, h: 122 },
  // the face of the dune, falling all the way, and the foot
  { pts: [[0, 210], [0, 590]], w: 56, h: [62, 14] },
  { pts: [[0, 590], [0, 643]], w: 46, h: [14, FOOT] },
  { pts: [[-160, 260], [-150, 350]], w: 36, h: 40 },
  { pts: [[150, 380], [156, 460]], w: 34, h: 26 },
]);
const RUN: V2[] = [
  { x: -36, y: 300 },
  { x: -32, y: 440 },
  { x: -16, y: 591 },
];
const traps = [greenside(GREEN, 33, 611, 8, 9, 2, 3.6, 0), greenside(GREEN, -37, 637, 7, 10, 5, 3.6, 0)];

export const tepaki: Hole = {
  id: 'tepaki',
  name: 'Te Paki',
  par: 4,
  theme: 'lakes',
  tour: true,
  // dune grass, slick and firm: a ball that lands on the slope keeps going
  turf: { ...TUSSOCK_TURF, fairwayRoll: 0.69 },
  greenFirm: 0.4,
  yards: 465,
  blurb: 'The giant dunes at the top of the country. Two hundred and forty feet straight down, and the whole hill runs to the green.',
  teeTip: 'Launch it. A pure driver down the middle runs and runs, and an eagle putt is waiting.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-9, -5]])[0],
  pins: pinsOn(GREEN, [[-9, -5], [9, -6], [-8, 7], [9, 7]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band([{ x: 0, y: 196 }, { x: 0, y: 360 }, { x: 0, y: 617 }], 25), surface: 'fairway' },
    // packed sand, slick as glass
    { poly: band(RUN, 9), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 0, y: 240 }, { x: 0, y: 440 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: 123, edge: 8, op: 'set' },
    // a shallow valley down the middle, to keep a straight one straight
    { kind: 'channel', pts: [{ x: 0, y: 210 }, { x: 0, y: 601 }], width: 24, depth: 1.1 },
    // a bank behind, so a hot one stays up there
    { kind: 'hill', x: 0, y: 673, r: 34, h: 6 },
    ...shelfGreen(GREEN, FOOT + 0.3, [0.2, -0.9], 1.5, []),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...bush([[0, 250, 52], [0, 360, 52], [0, 470, 52], [-155, 305, 32], [153, 420, 30], [0, 676, 40]], 24, 'tepaki', [{ pts: [{ x: 0, y: 196 }, { x: 0, y: 617 }], half: 32 }, { pts: RUN, half: 10 }, { pts: [GREEN], half: 36 }], 5),
    ...pohutukawas([[-30, -48, 24], [32, -44, 22], [40, 673, 24], [-40, 675, 22]]),
    ...stacks([[-90, 140, 44], [96, 180, 50], [100, 645, 40]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'sandboard', poly: band(RUN, 9) }],
  secret: { name: 'The Sandboard Run', zone: 'sandboard', hint: "The boarders' track slides down the left side of the dune, packed hard. Land a drive on it and hold on." },
  flyover: [
    { x: 0, y: -30 },
    { x: 0, y: 240 },
    { x: 0, y: 440 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'dolphins', x: 110, y: 290, rot: 1.4 },
    { kind: 'whale', x: -330, y: 620, rot: 0.6 },
    { kind: 'yacht', x: 300, y: 560, rot: 1.2, color: '#ffb627' },
    { kind: 'kayak', x: -100, y: 480, rot: 1.1 },
  ],
};
