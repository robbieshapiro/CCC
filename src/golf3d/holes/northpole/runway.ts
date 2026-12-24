// Christmas, hole 1: The Runway (par 4, 370 yd as shown). Santa's landing strip: down off a snowy rise between two rows
// of candy canes, over a frozen river, to a green under the big tree with the presents piled either side.
// The play: a driver down the strip. One that lands short of the river skids over the ice toward the green.
// The bail-out: anywhere on the strip, then a wedge over the ice.
// The secret: the Skid. The river is frozen solid: a runner across it slides all the way to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { profile } from '../powder/common';
import { POLE_PLAY, canes, firs, presents } from './common';

const GREEN = { x: 4, y: 506, rx: 27, ry: 22 };
const RIVER: V2[] = [{ x: -130, y: 412 }, { x: -50, y: 404 }, { x: 20, y: 412 }, { x: 130, y: 398 }];
const traps = [greenside(GREEN, -32, 500, 8, 8, 1, 3, 0)];
const gifts = presents([[42, 496, 8], [50, 508, 6], [-40, 528, 7], [44, 520, 9]]);
const LIGHTS = [60, 110, 160, 210, 260, 310, 360];

export const runway: Hole = {
  id: 'pole-runway',
  name: 'The Runway',
  par: 4,
  ...POLE_PLAY,
  yards: 370,
  blurb: "Santa's landing strip. Down between the candy canes and over the frozen river to a green under the big tree.",
  teeTip: 'Driver, straight down the strip. The river is ice: let it skid.',
  tee: { x: 0, y: 0 },
  cup: { x: 0, y: 508 },
  aim: 0,
  bounds: { x0: -130, y0: -50, x1: 130, y1: 610 },
  border: [{ x: -126, y: -46 }, { x: 126, y: -46 }, { x: 126, y: 606 }, { x: -126, y: 606 }],
  base: 'rough',
  wallBounce: 0.85,
  regions: [
    { poly: rect(-13, -13, 13, 13), surface: 'fairway' },
    { poly: rect(-31, 60, 31, 394), surface: 'fairway' },
    { poly: blob(2, 456, 34, 32, 2, 0.05), surface: 'fairway' },
    { poly: band(RIVER, 13), surface: 'stone' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.05), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.05), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [],
  terrain: [
    ...profile(-130, 130, [[-50, 30], [20, 30], [140, 9], [390, 5], [610, 5]]),
    { kind: 'disc', x: 0, y: 0, r: 17, h: 31, edge: 8, op: 'set' },
    { kind: 'hill', x: -118, y: 250, r: 70, h: 12 },
    { kind: 'hill', x: 118, y: 180, r: 72, h: 13 },
    { kind: 'channel', pts: RIVER, width: 22, depth: 0.7 },
    ...greenComplex(GREEN, 5, { lift: 0.8, edge: 12, tilt: [0.2, 0.8], rolls: [[-10, 6, 9, 0.25], [11, -5, 9, -0.2]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: gifts.walls,
  roofs: gifts.roofs,
  posts: [
    ...canes(LIGHTS.flatMap((y) => [[-38, y], [38, y]] as [number, number][])),
    ...firs([{ x: -70, y: 40 }, { x: -74, y: 380 }], 34, 'rw-l', 1, 2),
    ...firs([{ x: 70, y: 40 }, { x: 74, y: 370 }], 34, 'rw-r', -1, 2),
    { x: 4, y: 566, r: 3, h: 90, look: 'tower' }, // the big tree's trunk
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'theskid', poly: band([RIVER[1], RIVER[2]], 12) }],
  secret: { name: 'The Skid', zone: 'theskid', hint: 'The river is frozen solid. A runner across it slides all the way to the green.' },
  flyover: [{ x: 0, y: -24 }, { x: 0, y: 220 }, { x: 0, y: 420 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -8 },
    { kind: 'swags', x: 0, y: 0, label: LIGHTS.join(','), scale: 38 },
    { kind: 'bigtree', x: 4, y: 566, scale: 90 },
    ...gifts.decor,
    { kind: 'nutcracker', x: -20, y: 14, rot: 0.3 },
    { kind: 'nutcracker', x: 20, y: 14, rot: -0.3 },
    { kind: 'snowman', x: -52, y: 442, rot: 0.6 },
    { kind: 'reindeer', x: 60, y: 440, rot: -0.7 },
    { kind: 'reindeer', x: 70, y: 452, rot: 2.4, label: 'plain' },
    { kind: 'elf', x: -50, y: 486, rot: 1.2 },
    { kind: 'elf', x: 58, y: 484, rot: -1.2 },
    { kind: 'cottage', x: -92, y: 470, rot: 1.1, scale: 1 },
    { kind: 'cottage', x: 98, y: 500, rot: -1.2, scale: 2 },
  ],
};
