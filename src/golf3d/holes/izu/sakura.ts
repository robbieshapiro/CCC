// Hole 1, Sakura Road (par 4, 460 yd as shown). Down from the tea house through the early cherry trees. The Kawazu
// runs along the right, then swings across in front of the green under a red bridge.
// The play: a driver down the left half of the trees, then an iron over the river.
// The bail-out: short of the river. Anything right off the tee, or short with the second, is wet.
// The green: two shelves, the back one a step up.
// The secret: the Red Bridge. The path over the footbridge is packed hard and runs on to the green. From the end of a good
// drive on the left, a low runner goes over the river and all the way.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, FAIRWAY_DEPTH } from '../woods';
import { IZU, cedars, edgeOf, pinsOn, profile, row, sandRound, shelfGreen } from './common';

const TOP = 46;
const LAND = 16;
const GREEN = { x: 34, y: 596, rx: 18, ry: 15 };
const BOUNDS = { x0: -190, y0: -150, x1: 210, y1: 740 };
const RIVER: V2[] = [
  { x: 74, y: 60 },
  { x: 62, y: 250 },
  { x: 60, y: 400 },
  { x: 42, y: 474 },
  { x: -30, y: 508 },
  { x: -190, y: 520 },
];
const PATH: V2[] = [
  { x: -30, y: 436 },
  { x: -24, y: 510 },
  { x: 4, y: 560 },
  { x: 24, y: 584 },
];
const FAIRWAY: V2[] = [
  { x: 0, y: 200 },
  { x: -4, y: 340 },
  { x: -14, y: 440 },
];
const side = bunker(-42, 372, 7, 15, 3, FAIRWAY_DEPTH, 0.1);
const traps = sandRound(GREEN, [[75, 11, 6], [-75, 11, 6], [5, 12, 6], [145, 9, 5]]);

export const sakura: Hole = {
  ...IZU,
  id: 'sakura',
  name: 'Sakura Road',
  par: 4,
  greenFirm: 0.6,
  yards: 460,
  blurb: 'Down through the cherry blossom. The river runs along the right, then cuts across in front of the green.',
  teeTip: 'Driver, left half. Then an iron over the river. The red bridge is there for a reason.',
  tee: { x: 0, y: -30 },
  cup: pinsOn(GREEN, [[7, -7]])[0],
  pins: pinsOn(GREEN, [[7, -7], [-8, -6], [-8, 8], [8, 7]]),
  aim: -0.01,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  regions: [
    { poly: rect(-14, -44, 14, -16), surface: 'fairway' },
    { poly: band(FAIRWAY, 27), surface: 'fairway' },
    { poly: blob(26, 552, 24, 12, 2, 0.06), surface: 'fairway' },
    { poly: band(PATH, 8), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...[side, ...traps].map((t) => t.region),
  ],
  water: [{ poly: band(RIVER, 28), level: LAND - 5, look: 'lake' }],
  drops: [{ x: -14, y: 430 }, { x: 0, y: 250 }],
  terrain: [
    ...profile(-900, 900, [
      [-900, TOP],
      [-8, TOP],
      [60, 32],
      [150, LAND + 2],
      [300, LAND],
      [560, LAND],
      [760, LAND + 14],
      [1500, LAND + 60],
    ]),
    { kind: 'disc', x: 0, y: -30, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the hillside on the left, feeding toward the river
    { kind: 'hill', x: -170, y: 330, r: 130, h: 18 },
    { kind: 'hill', x: 0, y: 300, r: 30, h: 1.4 },
    { kind: 'channel', pts: RIVER, width: 31, depth: 11 },
    ...shelfGreen(GREEN, LAND + 1, [-0.4, -0.9], 1.6, [[-42, 0, 42, 42, 0.8]]),
    ...[side, ...traps].flatMap((t) => t.pieces),
    // the bridge over the river, and a groove along the path so a rolling ball stays on
    { kind: 'embankment', pts: [{ x: -30, y: 462 }, { x: -24, y: 510 }, { x: -3, y: 548 }], h: [LAND, LAND, LAND], width: 9, edge: 5 },
    { kind: 'channel', pts: PATH, width: 9, depth: 0.7, taper: 14 },
  ],
  posts: [
    ...row('sakura', [{ x: -46, y: 70 }, { x: -52, y: 330 }], 34, 's-l', 1, 2),
    ...row('sakura', [{ x: 108, y: 420 }, { x: 104, y: 60 }], 38, 's-r', 1),
    ...row('sakura', [{ x: -70, y: 560 }, { x: -40, y: 640 }], 34, 's-g', 1),
    ...cedars([[96, 640, 46], [112, 610, 50], [-10, 668, 48], [70, 674, 52]]),
  ],
  zones: [{ id: 'redbridge', poly: band(PATH, 9) }],
  secret: { name: 'The Red Bridge', zone: 'redbridge', hint: 'The path over the red footbridge is packed hard. A low runner from the end of the fairway crosses the river and rolls on to the green.' },
  flyover: [
    { x: 0, y: -54 },
    { x: -4, y: 260 },
    { x: -8, y: 440 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -30 },
    { kind: 'sign', x: 22, y: -42, rot: 0 },
    { kind: 'teahouse', x: -52, y: -50, rot: 1.2 },
    { kind: 'redbridge', x: -25, y: 507, rot: 1.45, scale: 66 },
    { kind: 'stonelantern', x: -46, y: 440 },
    { kind: 'stonelantern', x: -14, y: 566 },
    { kind: 'heron', x: 52, y: 330, rot: 2 },
    { kind: 'stroll', x: 130, y: 260, rot: 1.571, size: [200, 0, 0] },
    { kind: 'train', x: 250, y: 320, rot: 1.571, size: [900, 0, 0] },
  ],
};
