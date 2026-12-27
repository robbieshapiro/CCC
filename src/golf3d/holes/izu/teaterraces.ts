// Hole 2, Tea Terraces (par 5, 625 yd as shown). A long dogleg right round a hillside of clipped tea, climbing to a
// green on a shelf with Fuji standing behind it.
// The bold line: a driver over the corner of the tea, then a wood up the hill at the green.
// The safe line: the middle of the bend, a long iron round it, a wedge up.
// The bail-out: short of the bend. Through it is the pond the tea is watered from, and there's another hard by the green
// on the right. The tea itself is terraces: thick, and never level.
// The secret: the Picker's Track. The little track the tea is carried down on is packed hard through the terraces, and cuts the
// corner. Find it with a drive and the green is one shot away.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH } from '../woods';
import { IZU, blackPines, cedars, cherries, edgeOf, pinsOn, profile, row, sandRound, shelfGreen } from './common';

const GREEN = { x: 196, y: 772, rx: 19, ry: 16 };
const BENCH = 46;
const BOUNDS = { x0: -190, y0: -120, x1: 380, y1: 920 };
const FAIRWAY: V2[] = [
  { x: 0, y: 150 },
  { x: -4, y: 330 },
  { x: 34, y: 430 },
  { x: 116, y: 510 },
  { x: 168, y: 590 },
  { x: 186, y: 706 },
];
const TRACK: V2[] = [
  { x: 60, y: 262 },
  { x: 96, y: 350 },
  { x: 148, y: 470 },
];
// the ponds that water the tea: one outside the bend, one tight on the right of the green
const POND = { x: -26, y: 424, rx: 22, ry: 46 };
const UPPER = { x: 236, y: 752, rx: 16, ry: 40 };
const cross = bunker(84, 540, 14, 8, 4, FAIRWAY_DEPTH, 0.7);
const inside = bunker(210, 610, 7, 15, 6, FAIRWAY_DEPTH, 0.1);
const sand = [cross, inside];
const traps = sandRound(GREEN, [[-70, 12, 6], [10, 12, 6], [-140, 9, 5]]);

export const teaterraces: Hole = {
  ...IZU,
  id: 'teaterraces',
  name: 'Tea Terraces',
  par: 5,
  greenFirm: 0.6,
  yards: 625,
  blurb: 'Right, round a hillside of clipped tea, and up to a green on a shelf with Fuji behind it.',
  teeTip: 'Driver, right half. The pond is waiting outside the bend.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-8, 6]])[0],
  pins: pinsOn(GREEN, [[-8, 6], [8, 6], [8, -6], [-7, -7]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band(FAIRWAY, 26), surface: 'fairway' },
    { poly: band(TRACK, 10), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[...sand, ...traps].map((t) => t.region),
  ],
  water: [
    { poly: blob(POND.x, POND.y, POND.rx, POND.ry, 4, 0.08), level: 14, look: 'lake' },
    { poly: blob(UPPER.x, UPPER.y, UPPER.rx, UPPER.ry, 6, 0.08), level: BENCH - 3, look: 'lake' },
  ],
  drops: [{ x: 0, y: 320 }, { x: 60, y: 450 }, { x: 182, y: 690 }],
  terrain: [
    ...profile(-900, 1100, [
      [-900, 30],
      [20, 30],
      [80, 22],
      [140, 15],
      [330, 17],
      [520, 25],
      [610, 34],
      [660, 34],
      [726, BENCH],
      [900, BENCH + 4],
      [1500, BENCH + 70],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: 31, edge: 8, op: 'set' },
    // the tea hill inside the bend, cut in steps
    { kind: 'disc', x: 216, y: 380, r: 96, h: 5, edge: 6, op: 'add' },
    { kind: 'disc', x: 226, y: 384, r: 70, h: 6, edge: 6, op: 'add' },
    { kind: 'disc', x: 236, y: 388, r: 44, h: 6, edge: 6, op: 'add' },
    // the bank outside it, holding a drive that runs through
    { kind: 'hill', x: -110, y: 440, r: 100, h: 14 },
    { kind: 'hill', x: 0, y: 282, r: 34, h: 1.8 },
    ...shelfGreen(GREEN, BENCH + 0.8, [0.3, -0.9], 1.7, [[-42, -1, 42, 42, 0.85]]),
    ...[...sand, ...traps].flatMap((t) => t.pieces),
    ...[-28, -9, 9, 28].map((d) => ({ kind: 'disc' as const, x: POND.x, y: POND.y + d, r: 16, h: 10, edge: 7, op: 'set' as const })),
    ...[-27, -18, -9, 0, 9, 18, 27].map((d) => ({ kind: 'disc' as const, x: UPPER.x, y: UPPER.y + d, r: 12, h: BENCH - 7, edge: 6, op: 'set' as const })),
    { kind: 'channel', pts: TRACK, width: 11, depth: 0.7 },
  ],
  posts: [
    ...row('sugi', [{ x: -60, y: 110 }, { x: -72, y: 340 }], 34, 't-l', 1, 2),
    ...cherries([[52, 80, 22], [74, 120, 24], [58, 560, 22], [40, 590, 24], [262, 690, 22], [140, 716, 23]]),
    ...blackPines([[104, 408, 26], [140, 790, 30], [262, 806, 32], [206, 838, 34], [160, 832, 30]]),
    ...cedars([[270, 640, 48], [290, 600, 50], [276, 560, 44]]),
  ],
  zones: [{ id: 'pickerstrack', poly: band(TRACK, 11) }],
  secret: { name: "The Picker's Track", zone: 'pickerstrack', hint: 'The track the tea comes down on is packed hard through the terraces, and cuts the corner on the right.' },
  flyover: [
    { x: 0, y: -26 },
    { x: 0, y: 300 },
    { x: 100, y: 490 },
    { x: 180, y: 640 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'tearows', x: 226, y: 384, size: [190, 170, 0] },
    { kind: 'pickers', x: 176, y: 330, rot: 0.4 },
    { kind: 'teahouse', x: 300, y: 250, rot: -0.9 },
    { kind: 'tanuki', x: -26, y: 22, rot: 0.5 },
    { kind: 'deer', x: -120, y: 560, rot: 1 },
  ],
};
