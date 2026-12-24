// Christmas, hole 3: The North Pole (par 5, 530 yd as shown). Off the top of the world: down a long snowy hill to a wide
// fairway, over the open lead in the sea ice to the Pole itself, with the toy train running round the green.
// The bold line: a big drive, then a wood over the water for an eagle putt.
// The safe line: lay up short of the water, a wedge or a short iron over.
// The secret: the Toboggan Run. The elves' sled track comes down the bank on the right of the green. A ball on it rides
// down onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { profile } from '../powder/common';
import { POLE_PLAY, canes, firs, pool, presents } from './common';

const GREEN = { x: 0, y: 722, rx: 22, ry: 18 };
const RUN: V2[] = [{ x: 96, y: 628 }, { x: 70, y: 664 }, { x: 42, y: 698 }, { x: 18, y: 714 }];
const LEAD: V2[] = [{ x: -160, y: 560 }, { x: -60, y: 570 }, { x: 40, y: 560 }, { x: 160, y: 574 }];
const LEAD2 = LEAD.map((p) => ({ x: p.x, y: p.y + 32 }));
const traps = [greenside(GREEN, -8, 690, 11, 6, 1, 3.4, 0), greenside(GREEN, 22, 744, 7, 7, 2, 3.4, 0)];
const pools = [pool(-50, 722, 19, 3), pool(-64, 330, 28, 5), pool(64, 420, 28, 5)];
const gifts = presents([[-46, 758, 9], [-36, 762, 6], [48, 748, 8]]);

export const thepole: Hole = {
  id: 'pole-northpole',
  name: 'The North Pole',
  par: 5,
  ...POLE_PLAY,
  yards: 530,
  blurb: 'The top of the world. Down the long hill, over the open water to the Pole, with the toy train running round the green.',
  teeTip: 'Open water both sides of the landing. Home in two is a brave wood. Laying up is no shame.',
  tee: { x: 0, y: 0 },
  cup: { x: -9, y: 725 },
  aim: 0,
  bounds: { x0: -160, y0: -50, x1: 160, y1: 840 },
  border: [{ x: -156, y: -46 }, { x: 156, y: -46 }, { x: 156, y: 836 }, { x: -156, y: 836 }],
  base: 'rough',
  wallBounce: 0.85,
  regions: [
    { poly: rect(-13, -13, 13, 13), surface: 'fairway' },
    { poly: blob(0, 366, 25, 146, 4, 0.05), surface: 'fairway' },
    { poly: blob(2, 666, 26, 26, 2, 0.05), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.05), surface: 'fringe' },
    { poly: band(RUN, 6), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.05), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: rect(-160, 528, 160, 636), level: 3 }, ...pools.map((p) => p.water)],
  terrain: [
    ...profile(-160, 160, [[-50, 62], [20, 62], [210, 14], [520, 8], [840, 8]]),
    { kind: 'disc', x: 0, y: 0, r: 17, h: 63, edge: 8, op: 'set' },
    { kind: 'hill', x: -150, y: 380, r: 100, h: 16 },
    { kind: 'hill', x: 150, y: 330, r: 100, h: 16 },
    { kind: 'hill', x: 118, y: 640, r: 76, h: 16 },
    { kind: 'channel', pts: LEAD, width: 34, depth: 12 },
    { kind: 'channel', pts: LEAD2, width: 34, depth: 12 },
    ...pools.map((p) => p.piece),
    { kind: 'channel', pts: RUN, width: 9, depth: 0.7 },
    ...greenComplex(GREEN, 8, { lift: 1, edge: 9, tilt: [0.5, 1.3], rolls: [[8, 5, 8, 0.4]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: gifts.walls,
  roofs: gifts.roofs,
  posts: [
    { x: 0, y: 762, r: 2, h: 44, look: 'column' }, // the Pole
    ...canes([[-34, 240], [34, 240], [-32, 320], [32, 320], [-32, 420], [32, 420], [-34, 480], [34, 480], [-36, 652], [36, 656]]),
    ...firs([{ x: -86, y: 60 }, { x: -92, y: 510 }], 34, 'np-l', 1, 2),
    ...firs([{ x: 86, y: 60 }, { x: 92, y: 510 }], 34, 'np-r', -1, 2),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'toboggan', poly: band(RUN, 6) }],
  secret: { name: 'The Toboggan Run', zone: 'toboggan', hint: "The elves' sled track comes down the bank right of the green. A ball on it rides down to the pin." },
  flyover: [{ x: 0, y: -24 }, { x: 0, y: 300 }, { x: 10, y: 580 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -8 },
    ...gifts.decor,
    { kind: 'train', x: GREEN.x, y: GREEN.y + 6, size: [62, 56, 0] },
    { kind: 'sleigh', x: -78, y: 690, rot: 0.9 },
    { kind: 'reindeer', x: -68, y: 672, rot: 0.9 },
    { kind: 'reindeer', x: -60, y: 664, rot: 0.9, label: 'plain' },
    { kind: 'polarbear', x: 84, y: 600, rot: -0.8 },
    { kind: 'littletree', x: -84, y: 752, scale: 30 },
    { kind: 'littletree', x: 86, y: 756, scale: 34 },
    { kind: 'cottage', x: -108, y: 790, rot: 0.5, scale: 1 },
    { kind: 'cottage', x: 104, y: 796, rot: -0.5, scale: 3 },
    { kind: 'elf', x: -68, y: 708, rot: 1.3 },
    { kind: 'elf', x: 72, y: 718, rot: -1.3 },
    { kind: 'snowman', x: -70, y: 480, rot: 0.8 },
    { kind: 'nutcracker', x: -20, y: 14, rot: 0.3 },
    { kind: 'nutcracker', x: 20, y: 14, rot: -0.3 },
  ],
};
