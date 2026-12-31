// Hole 3, Elephant River (par 5, 700 yd as shown): the river crosses it twice, and the herd uses the same fairway.
// The play: a driver short of the first crossing, a wood over it to the left of the baobab, and an iron over the second
// to a cupcake green on the far bank. The fairway snakes the whole way. Nobody gets home in two.
// The trouble: the river runs up the right of the drive as well. The second landing pinches between the baobab and the sand.
// The bail-out: the second landing is widest short of the baobab, but that leaves a long iron over the water.
// The secret: the Drift. The elephants' old ford is hard stone just under a skin of water at the second crossing, left of
// the green. A ball run along it goes over dry.
import { band, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, SIDE, acacias, baobab, cupcake, koppies, mounds, pinsOn, profile, scrub, thorns, walker, winding } from './common';

const GREEN = { x: 44, y: 952, rx: 15, ry: 12 };
const BASE = 14;
const LEVEL = 4;
const BOUNDS = { x0: -230, y0: -90, x1: 220, y1: 1070 };
// the river: up the right of the drive, across, down the left, and back across short of the green
const RIVER: V2[] = [
  { x: 280, y: 180 },
  { x: 90, y: 222 },
  { x: 47, y: 300 },
  { x: 32, y: 372 },
  { x: -50, y: 398 },
  { x: -140, y: 440 },
  { x: -176, y: 560 },
  { x: -160, y: 640 },
  { x: -70, y: 698 },
  { x: 24, y: 716 },
  { x: 90, y: 790 },
  { x: 102, y: 900 },
  { x: 104, y: 980 },
  { x: 160, y: 1050 },
  { x: 280, y: 1070 },
];
const DRIFT: V2[] = [
  { x: -62, y: 646 },
  { x: -46, y: 702 },
  { x: -20, y: 766 },
  { x: 4, y: 838 },
];
const cake = cupcake(GREEN, BASE + 2, 4.5, [0.5, -0.9], 1.2, [[-40, 0, 40, 40, 0.6]], 4, true, 1);
const traps = [greenside(GREEN, 16, 950, 6, 11, 5, 3.6, 0, SIDE), greenside(GREEN, 44, 984, 14, 5.5, 4, 3.6, 0, SIDE)];
const pinch = bunker(2, 578, 9, 16, 2, 2.8, 0.1);
const first = bunker(-40, 290, 7, 14, 4, 2.8, 0);

export const elephantriver: Hole = {
  ...BUSH,
  id: 'elephantriver',
  name: 'Elephant River',
  par: 5,
  yards: 700,
  blurb: 'Three shots, two rivers and a herd of elephants. Short of the first, over it past the baobab, then over the second.',
  teeTip: 'A wood is plenty: the river crosses at 250 yards and runs up the right.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[8, -4]])[0],
  pins: pinsOn(GREEN, [[8, -4], [-8, -3], [-4, 6], [8, 4]]),
  aim: -0.02,
  maxTime: 30,
  bounds: BOUNDS,
  // the park fence runs along the far bank of the river, right of the drive
  border: [{ x: -226, y: -86 }, { x: 96, y: -86 }, { x: 98, y: 300 }, { x: 84, y: 440 }, { x: 216, y: 520 }, { x: 216, y: 1066 }, { x: -226, y: 1066 }],
  base: 'rough',
  regions: [
    { poly: rect(-13, -13, 13, 13), surface: 'fairway' },
    { poly: band(winding([{ x: -26, y: 150 }, { x: 8, y: 204 }, { x: -18, y: 262 }, { x: 0, y: 310 }, { x: -16, y: 350 }]), 15), surface: 'fairway' },
    { poly: band(winding([{ x: -66, y: 456 }, { x: -34, y: 510 }, { x: -36, y: 566 }, { x: -26, y: 610 }, { x: -52, y: 652 }]), 17), surface: 'fairway' },
    { poly: band(winding([{ x: -6, y: 780 }, { x: 24, y: 822 }, { x: 4, y: 872 }, { x: 24, y: 908 }]), 13), surface: 'fairway' },
    { poly: band(DRIFT, 8), surface: 'stone' },
    ...cake.regions,
    first.region,
    pinch.region,
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(RIVER, 24), level: LEVEL, look: 'lake' }],
  drops: [{ x: -12, y: 336 }, { x: -48, y: 640 }],
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 44],
      [18, 43],
      [150, 14],
      [280, 11],
      [370, 9],
      [480, 12],
      [580, 16],
      [640, 10],
      [750, 10],
      [950, BASE + 2],
      [1070, BASE + 12],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: 44, edge: 8, op: 'set' },
    { kind: 'hill', x: -150, y: 300, r: 110, h: 18 },
    { kind: 'hill', x: 130, y: 580, r: 110, h: 20 },
    { kind: 'hill', x: -10, y: 260, r: 26, h: 1.4 },
    { kind: 'hill', x: -54, y: 540, r: 28, h: 1.5 },
    ...cake.pieces,
    { kind: 'pond', poly: band(RIVER, 24), h: -3, edge: 9, op: 'set' },
    ...traps.flatMap((t) => t.pieces),
    ...first.pieces,
    ...pinch.pieces,
    // the drift: a flat stone sill a hand's breadth out of the water
    { kind: 'embankment', pts: DRIFT, h: [14, LEVEL + 5, LEVEL + 3.6, LEVEL + 2.6], width: 9, edge: 5 },
    { kind: 'channel', pts: DRIFT, width: 8, depth: 0.5 },
  ],
  walls: [],
  posts: [
    baobab(-66, 584, 40),
    ...thorns([{ x: -54, y: 180 }, { x: -58, y: 270 }, { x: -66, y: 350 }], 34, 'er-l', 1, 2),
    ...thorns([{ x: 34, y: 480 }, { x: 38, y: 580 }, { x: 40, y: 650 }], 34, 'er-r', -1, 2),
    ...acacias([[-108, 500, 27], [-112, 640, 25], [-40, 1010, 27], [-6, 984, 26], [66, 998, 24], [-24, 900, 24]]),
    ...scrub([[-38, 230], [22, 260], [-44, 350], [-98, 560], [20, 540], [-92, 640], [12, 660], [-8, 930]]),
    ...koppies([[-196, 380, 20], [150, 660, 22], [190, 400, 16]]),
    ...mounds([[-46, 226, 8], [16, 650, 9]]),
  ],
  // the herd: the matriarch, her sister, a youngster, coming across to drink
  movers: [walker('elephant-1', 'elephant', -50, 520, 86, 18, 120, 0.05, 0.1), walker('elephant-2', 'elephant', -46, 516, 90, 24, 132, 0.98, 0.1, 0.9), walker('elephant-3', 'elephant', -46, 518, 88, 21, 126, 0.12, 0.1, 0.8)],
  pushes: [],
  zones: [{ id: 'drift', poly: band(DRIFT, 8) }],
  secret: { name: 'The Drift', zone: 'drift', hint: 'The elephants’ old ford is hard stone, left of the green. A ball run along it goes over dry.' },
  flyover: [{ x: 0, y: -24 }, { x: -8, y: 300 }, { x: -50, y: 600 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'crossing', x: -20, y: 10, label: 'GIVE WAY|Elephants' },
    { kind: 'beasts', label: 'elephant', x: 120, y: 490, rot: 2.6, size: [3, 44, 0] },
    { kind: 'beasts', label: 'buffalo', x: -130, y: 330, rot: 5.6, size: [6, 48, 0] },
    { kind: 'beasts', label: 'crocodile', x: 12, y: 420, rot: 2 },
    { kind: 'beasts', label: 'wildebeest', x: 110, y: 720, rot: 1.8, size: [6, 46, 0] },
    { kind: 'gamedrive', x: 176, y: 520, rot: 1.6, size: [180, 0, 0] },
  ],
};
