// Hole 3, Elephant River (par 5, 580 yd as shown): the river crosses it twice, and the herd uses the same fairway.
// The play: a driver short of the first crossing, a long iron or a wood over it, and a short iron over the second
// to a cupcake green on the far bank. The fairway snakes the whole way. Home in two is two of the best
// shots of your life, over both.
// The trouble: the river runs up the right of the drive as well. The second landing pinches between the baobab and the sand.
// The bail-out: the second landing is widest short of the baobab, but that leaves a longer iron over the water.
// The secret: the Drift. The elephants' old ford is hard stone just under a skin of water at the second crossing, left of
// the green. A ball run along it goes over dry.
import { band, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, SIDE, acacias, baobab, cupcake, koppies, mounds, pinsOn, profile, scrub, thorns, walker, winding } from './common';

const GREEN = { x: 44, y: 800, rx: 16.5, ry: 13 };
const BASE = 14;
const LEVEL = 4;
const BOUNDS = { x0: -230, y0: -90, x1: 220, y1: 950 };
// the river: up the right of the drive, across, down the left, and back across short of the green
const RIVER: V2[] = [
  { x: 300, y: 262 },
  { x: 104, y: 300 },
  { x: 62, y: 366 },
  { x: 42, y: 450 },
  { x: -50, y: 476 },
  { x: -138, y: 508 },
  { x: -174, y: 590 },
  { x: -150, y: 672 },
  { x: -70, y: 716 },
  { x: 24, y: 734 },
  { x: 88, y: 780 },
  { x: 106, y: 840 },
  { x: 116, y: 890 },
  { x: 176, y: 936 },
  { x: 300, y: 950 },
];
const DRIFT: V2[] = [
  { x: -62, y: 676 },
  { x: -46, y: 722 },
  { x: -24, y: 772 },
  { x: -12, y: 786 },
];
const cake = cupcake(GREEN, BASE + 2, 4, [0.5, -0.9], 0.6, [], 4);
const traps = [greenside(GREEN, 12, 802, 6, 11, 5, 3.6, 0, SIDE), greenside(GREEN, 44, 836, 14, 5.5, 4, 3.6, 0, SIDE)];
const pinch = bunker(4, 596, 9, 17, 2, 2.8, 0.1);
const first = bunker(-44, 356, 8, 16, 4, 2.8, 0);

export const elephantriver: Hole = {
  ...BUSH,
  id: 'elephantriver',
  name: 'Elephant River',
  par: 5,
  yards: 580,
  blurb: 'Three shots, two rivers and a herd of elephants. Short of the first, over it past the baobab, then over the second.',
  teeTip: 'Driver. The river runs up the right and crosses at 320 yards.',
  tee: { x: 0, y: 10 },
  cup: pinsOn(GREEN, [[-10, -4]])[0],
  pins: pinsOn(GREEN, [[10, -4], [-10, -4], [-6, 7], [9, 6]]),
  aim: -0.02,
  maxTime: 30,
  bounds: BOUNDS,
  // the park fence runs along the far bank of the river, right of the drive
  border: [{ x: -226, y: -86 }, { x: 96, y: -86 }, { x: 104, y: 372 }, { x: 88, y: 520 }, { x: 216, y: 590 }, { x: 216, y: 946 }, { x: -226, y: 946 }],
  base: 'rough',
  regions: [
    { poly: rect(-13, -3, 13, 23), surface: 'fairway' },
    { poly: band(winding([{ x: -26, y: 150 }, { x: 8, y: 212 }, { x: -18, y: 280 }, { x: 4, y: 350 }, { x: -6, y: 432 }]), 19), surface: 'fairway' },
    { poly: band(winding([{ x: -62, y: 524 }, { x: -32, y: 566 }, { x: -40, y: 612 }, { x: -22, y: 650 }, { x: -50, y: 684 }]), 18), surface: 'fairway' },
    { poly: band(winding([{ x: -18, y: 776 }, { x: 4, y: 784 }]), 10), surface: 'fairway' },
    { poly: band(DRIFT, 8), surface: 'stone' },
    ...cake.regions,
    first.region,
    pinch.region,
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(RIVER, 24), level: LEVEL, look: 'lake' }],
  drops: [{ x: -10, y: 420 }, { x: -46, y: 678 }],
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 44],
      [28, 43],
      [150, 14],
      [280, 11],
      [440, 9],
      [550, 12],
      [620, 15],
      [680, 10],
      [764, 10],
      [800, BASE + 2],
      [950, BASE + 10],
    ]),
    { kind: 'disc', x: 0, y: 10, r: 16, h: 44, edge: 8, op: 'set' },
    { kind: 'hill', x: -150, y: 300, r: 110, h: 18 },
    { kind: 'hill', x: 136, y: 640, r: 100, h: 20 },
    { kind: 'hill', x: -10, y: 260, r: 26, h: 1.4 },
    { kind: 'hill', x: -44, y: 580, r: 28, h: 1.5 },
    ...cake.pieces,
    { kind: 'pond', poly: band(RIVER, 24), h: -3, edge: 9, op: 'set' },
    ...traps.flatMap((t) => t.pieces),
    ...first.pieces,
    ...pinch.pieces,
    // the drift: a flat stone sill a hand's breadth out of the water
    { kind: 'embankment', pts: DRIFT, h: [11.4, LEVEL + 4, LEVEL + 3.8, 10.6], width: 9, edge: 5 },
    { kind: 'channel', pts: DRIFT, width: 8, depth: 0.5 },
  ],
  walls: [],
  posts: [
    baobab(-72, 632, 40),
    ...thorns([{ x: -54, y: 180 }, { x: -60, y: 280 }, { x: -66, y: 410 }], 34, 'er-l', 1, 2),
    ...thorns([{ x: 32, y: 540 }, { x: 40, y: 620 }, { x: 40, y: 684 }], 34, 'er-r', -1, 2),
    ...acacias([[-112, 560, 27], [-112, 650, 25], [-40, 890, 27], [-4, 872, 26], [74, 886, 24], [-40, 826, 24]]),
    ...scrub([[-38, 230], [22, 260], [-42, 410], [-98, 590], [16, 560], [-92, 680], [12, 680], [-14, 850]]),
    ...koppies([[-196, 380, 20], [150, 690, 22], [190, 420, 16]]),
    ...mounds([[-46, 226, 8], [20, 664, 9]]),
  ],
  // the herd: the matriarch, her sister, a youngster, coming across to drink
  movers: [walker('elephant-1', 'elephant', -50, 560, 86, 18, 120, 0.05, 0.1), walker('elephant-2', 'elephant', -46, 556, 90, 24, 132, 0.98, 0.1, 0.9), walker('elephant-3', 'elephant', -46, 558, 88, 21, 126, 0.12, 0.1, 0.8)],
  pushes: [],
  zones: [{ id: 'drift', poly: band(DRIFT, 8) }],
  secret: { name: 'The Drift', zone: 'drift', hint: 'The elephants’ old ford is hard stone, left of the green. A ball run along it goes over dry.' },
  flyover: [{ x: 0, y: -24 }, { x: -8, y: 300 }, { x: -46, y: 620 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: 10 },
    { kind: 'sign', x: 22, y: -2, rot: 0 },
    { kind: 'crossing', x: -20, y: 20, label: 'GIVE WAY|Elephants' },
    { kind: 'beasts', label: 'elephant', x: 130, y: 560, rot: 2.6, size: [3, 44, 0] },
    { kind: 'beasts', label: 'buffalo', x: -130, y: 330, rot: 5.6, size: [6, 48, 0] },
    { kind: 'beasts', label: 'crocodile', x: 8, y: 502, rot: 2 },
    { kind: 'beasts', label: 'wildebeest', x: 140, y: 740, rot: 1.8, size: [6, 46, 0] },
    { kind: 'gamedrive', x: 176, y: 520, rot: 1.6, size: [180, 0, 0] },
  ],
};
