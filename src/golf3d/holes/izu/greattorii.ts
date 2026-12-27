// Hole 7, The Great Torii (par 5, 680 yd as shown), the finale. Off the shrine's hill to the shore of the bay, then
// round it to a green on the point, with Fuji across the water. Out in the bay stands the great red gate, and at low
// tide a bar of sand runs through it, straight to the point.
// The play: a driver to the shore, a wood round the left of the bay, a wedge over the lagoon to the point.
// The bold line: straight across. The sandbar is 40 ft wide as shown, and the gate's legs are solid.
// The bail-out: a long iron round the bay. Right of the grass is the bay, and a lotus pond waits on the left.
// The secret: the Sandbar. Walk through the gate: a wood from the shore that finds the hard sand runs all the way to the point.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH } from '../woods';
import { IZU, blackPines, cherries, edgeOf, lava, pinsOn, profile, row, sandRound, shelfGreen } from './common';

const TOP = 72;
const LAND = 9;
const GREEN = { x: 44, y: 846, rx: 19, ry: 16 };
const BOUNDS = { x0: -270, y0: -190, x1: 260, y1: 990 };
const BAR: V2[] = [
  { x: 14, y: 460 },
  { x: 26, y: 600 },
  { x: 36, y: 740 },
  { x: 40, y: 812 },
];
export const GATE = { x: 30, y: 650 };
const FAIRWAY: V2[] = [
  { x: 0, y: 230 },
  { x: -4, y: 390 },
  { x: -40, y: 470 },
  { x: -96, y: 560 },
  { x: -104, y: 680 },
  { x: -74, y: 766 },
  { x: -46, y: 812 },
];
// the bay: inside the curve of the fairway, and open to the sea on the right
// the lagoon across the neck of the point: the last shot carries it
const LAGOON = { x: -11, y: 850, rx: 14, ry: 46 };
const BAY: V2[] = [
  { x: 256, y: 300 },
  { x: 74, y: 340 },
  { x: 46, y: 440 },
  { x: 0, y: 500 },
  { x: -52, y: 580 },
  { x: -58, y: 676 },
  { x: -24, y: 756 },
  { x: 18, y: 806 },
  { x: 74, y: 812 },
  { x: 84, y: 880 },
  { x: 60, y: 986 },
  { x: 256, y: 986 },
];
const land1 = bunker(-42, 372, 7, 15, 3, FAIRWAY_DEPTH, 0.1);
// the lotus pond, tight on the left where the second shot lands
const POND = { x: -154, y: 610, rx: 24, ry: 64 };
const sand = [land1];
const traps = sandRound(GREEN, [[45, 11, 6], [-20, 12, 6], [120, 9, 5], [-150, 7, 4]]);

export const greattorii: Hole = {
  ...IZU,
  id: 'greattorii',
  name: 'The Great Torii',
  par: 5,
  greenFirm: 0.6,
  yards: 680,
  blurb: 'Round the bay to the point, with Fuji over the water. Or straight across, along the sandbar and through the gate.',
  teeTip: 'Driver to the shore. Then left round the bay, or through the gate.',
  tee: { x: 0, y: -96 },
  cup: pinsOn(GREEN, [[-8, -4]])[0],
  pins: pinsOn(GREEN, [[-8, -4], [8, -5], [8, 6], [-7, 6]]),
  aim: -0.01,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  regions: [
    { poly: rect(-14, -110, 14, -82), surface: 'fairway' },
    // the beach round the bay
    { poly: band(BAY.slice(1, 10), 13), surface: 'sand' },
    { poly: band(FAIRWAY, 26), surface: 'fairway' },
    { poly: band(BAR, 9), surface: 'cinder', look: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[...sand, ...traps].map((t) => t.region),
  ],
  water: [
    { poly: BAY, level: 0, look: 'sea', tide: { amp: 0.4, period: 13 } },
    { poly: blob(LAGOON.x, LAGOON.y, LAGOON.rx, LAGOON.ry, 2, 0.08), level: LAND - 2, look: 'lake' },
    { poly: blob(POND.x, POND.y, POND.rx, POND.ry, 5, 0.08), level: LAND - 2, look: 'lake' },
  ],
  drops: [{ x: -4, y: 390 }, { x: -96, y: 570 }, { x: -60, y: 780 }],
  terrain: [
    ...profile(-1000, 1000, [
      [-900, TOP],
      [-72, TOP],
      [170, LAND + 4],
      [300, LAND + 2],
      [420, LAND],
      [1000, LAND],
      [1400, LAND + 20],
    ]),
    { kind: 'disc', x: 0, y: -96, r: 18, h: TOP + 1, edge: 8, op: 'set' },
    // the hills down the left
    { kind: 'hill', x: -260, y: 420, r: 150, h: 40 },
    { kind: 'hill', x: -280, y: 700, r: 150, h: 34 },
    { kind: 'hill', x: -2, y: 330, r: 36, h: 1.8 },
    // the bed of the bay, shelving from the beach
    { kind: 'embankment', pts: [{ x: 420, y: 300 }, { x: 420, y: 1100 }], h: [-9, -9], width: 300, edge: 46 },
    { kind: 'embankment', pts: [{ x: 90, y: 440 }, { x: 40, y: 560 }, { x: 26, y: 640 }, { x: 60, y: 730 }, { x: 160, y: 780 }], h: [-8, -8, -8, -8, -8], width: 52, edge: 30 },
    { kind: 'embankment', pts: [{ x: 700, y: 860 }, { x: 130, y: 990 }], h: [-9, -9], width: 30, edge: 30 },
    ...[-46, -23, 0, 23, 46].map((d) => ({ kind: 'disc' as const, x: POND.x, y: POND.y + d, r: 18, h: LAND - 6, edge: 6, op: 'set' as const })),
    // the point
    { kind: 'embankment', pts: [{ x: -80, y: 850 }, { x: 40, y: 850 }], h: [LAND, LAND], width: 42, edge: 20 },
    ...[-34, -27, -20, -13, -6, 0, 6, 13, 20, 27, 34].map((d) => ({ kind: 'disc' as const, x: LAGOON.x, y: LAGOON.y + d, r: 10, h: LAND - 6, edge: 5, op: 'set' as const })),
    // the sandbar, just out of the water, with a groove down it
    { kind: 'embankment', pts: BAR, h: [LAND - 1, 2.6, 3.4, LAND], width: 9, edge: 8 },
    { kind: 'channel', pts: BAR, width: 9, depth: 0.7, taper: 14 },
    ...shelfGreen(GREEN, LAND + 0.7, [-0.7, -0.7], 1.6, [[0, -42, 42, 42, 0.8]]),
    ...[...sand, ...traps].flatMap((t) => t.pieces),
  ],
  posts: [
    // the great gate's legs, either side of the sandbar
    { x: GATE.x - 19, y: GATE.y + 2, r: 2.4, h: 46, look: 'torii' },
    { x: GATE.x + 19, y: GATE.y - 2, r: 2.4, h: 46, look: 'torii' },
    ...row('sakura', [{ x: -48, y: 110 }, { x: -58, y: 330 }], 36, 'g-l', 1),
    ...blackPines([[52, 170, 28], [64, 240, 30], [-160, 516, 30], [-154, 720, 32], [-120, 790, 28], [-70, 846, 30], [-40, 892, 30], [-34, 930, 28], [-186, 660, 28]]),
    ...cherries([[-100, 470, 22], [-116, 500, 24]]),
    ...lava([[120, 420, 16], [130, 800, 20], [110, 700, 14], [96, 540, 12]]),
  ],
  zones: [{ id: 'sandbar', poly: band(BAR, 9.5) }],
  secret: { name: 'The Sandbar', zone: 'sandbar', hint: 'At low tide a bar of hard sand runs through the great gate, straight to the point. A wood from the shore that finds it runs and runs.' },
  flyover: [
    { x: 0, y: -122 },
    { x: 0, y: 330 },
    { x: 20, y: 560 },
    { x: 36, y: 740 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -96 },
    { kind: 'sign', x: 22, y: -108, rot: 0 },
    { kind: 'pagoda', x: -70, y: -104, rot: 0.6 },
    { kind: 'stonelantern', x: -22, y: -66 },
    { kind: 'stonelantern', x: 22, y: -66 },
    { kind: 'greatgate', x: GATE.x, y: GATE.y, rot: 0.1, scale: 38 },
    { kind: 'shrine', x: -120, y: 880, rot: 0.9 },
    { kind: 'stroll', x: -192, y: 590, rot: 1.571, size: [200, 0, 0] },
    { kind: 'fishingboat', x: 210, y: 560, rot: 1.3, size: [120, 0, 0] },
    { kind: 'fishingboat', x: 480, y: 760, rot: 1.6, size: [420, 0, 0], color: '#2f6fb0' },
    { kind: 'fishingboat', x: 330, y: 420, rot: 1.2, color: '#d8432f' },
    { kind: 'heron', x: 84, y: 690, rot: 1 },
  ],
};
