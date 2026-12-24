// Christmas, hole 1: The Runway (par 4, 370 yd as shown). Santa's landing strip: down off a snowy rise between two rows
// of candy canes, over a frozen river, to a green under the big tree with the presents piled either side.
// The play: a driver down the strip. One that lands short of the river skids over the ice toward the green.
// The bail-out: anywhere on the strip, then a wedge over the ice.
// The secret: the Skid. The river is frozen solid: a runner across it slides all the way to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { profile } from '../powder/common';
import { POLE_PLAY, canes, firs, pool, presents } from './common';

const GREEN = { x: 4, y: 506, rx: 20, ry: 17 };
const RIVER: V2[] = [{ x: -130, y: 412 }, { x: -50, y: 404 }, { x: 20, y: 412 }, { x: 130, y: 398 }];
const traps = [greenside(GREEN, -20, 486, 9, 7, 1, 3.4, 0), greenside(GREEN, 24, 532, 9, 7, 2, 3.4, 0), greenside(GREEN, -30, 522, 7, 7, 3, 3.4, 0)];
const pools = [pool(-74, 408, 38, 3.6), pool(72, 406, 36, 3.6), pool(48, 496, 15, 3.6)];
const gifts = presents([[-48, 536, 8], [-40, 544, 6], [44, 534, 8]]);
const LIGHTS = [60, 110, 160, 210, 260, 310, 360];

export const runway: Hole = {
  id: 'pole-runway',
  name: 'The Runway',
  par: 4,
  ...POLE_PLAY,
  yards: 370,
  blurb: "Santa's landing strip. Down between the candy canes and over the river on its ice bridge to a green under the big tree.",
  teeTip: 'Straight down the strip. The river is open either side of the ice bridge.',
  tee: { x: 0, y: 0 },
  cup: { x: 9, y: 503 },
  aim: 0,
  bounds: { x0: -130, y0: -50, x1: 130, y1: 610 },
  border: [{ x: -126, y: -46 }, { x: 126, y: -46 }, { x: 126, y: 606 }, { x: -126, y: 606 }],
  base: 'rough',
  wallBounce: 0.85,
  regions: [
    { poly: rect(-13, -13, 13, 13), surface: 'fairway' },
    { poly: rect(-19, 90, 19, 394), surface: 'fairway' },
    { poly: blob(2, 452, 21, 28, 2, 0.05), surface: 'fairway' },
    { poly: band(RIVER, 13), surface: 'stone' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.05), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.05), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: pools.map((p) => p.water),
  terrain: [
    ...profile(-130, 130, [[-50, 30], [20, 30], [140, 9], [390, 5], [610, 5]]),
    { kind: 'disc', x: 0, y: 0, r: 17, h: 31, edge: 8, op: 'set' },
    { kind: 'hill', x: -118, y: 250, r: 70, h: 12 },
    { kind: 'hill', x: 118, y: 180, r: 72, h: 13 },
    { kind: 'channel', pts: RIVER, width: 22, depth: 0.7 },
    ...pools.map((p) => p.piece),
    ...greenComplex(GREEN, 5, { lift: 1, edge: 9, tilt: [-0.5, 1.3], rolls: [[-8, 5, 8, 0.4], [9, 7, 8, 0.3]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: gifts.walls,
  roofs: gifts.roofs,
  posts: [
    ...canes(LIGHTS.flatMap((y) => [[-26, y], [26, y]] as [number, number][])),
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
    { kind: 'swags', x: 0, y: 0, label: LIGHTS.join(','), scale: 26 },
    { kind: 'bigtree', x: 4, y: 566, scale: 90 },
    ...gifts.decor,
    { kind: 'nutcracker', x: -20, y: 14, rot: 0.3 },
    { kind: 'nutcracker', x: 20, y: 14, rot: -0.3 },
    { kind: 'snowman', x: -48, y: 458, rot: 0.6 },
    { kind: 'reindeer', x: 62, y: 458, rot: -0.7 },
    { kind: 'reindeer', x: 74, y: 460, rot: 2.4, label: 'plain' },
    { kind: 'elf', x: -50, y: 486, rot: 1.2 },
    { kind: 'elf', x: 72, y: 500, rot: -1.2 },
    { kind: 'cottage', x: -92, y: 470, rot: 1.1, scale: 1 },
    { kind: 'cottage', x: 98, y: 500, rot: -1.2, scale: 2 },
  ],
};
