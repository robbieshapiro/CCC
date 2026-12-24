// Christmas, hole 2: The Workshop (par 3, 185 yd as shown). Over the skating rink to a green in the yard of Santa's
// workshop. Nothing on the way is wet: a ball that comes up short lands on the ice and slides.
// The play: a short iron, or a long one with backspin, onto the green.
// The bail-out: the ice itself. It gives a low one a ride.
// The secret: the Ice Rink. A putter or a low runner off the tee slides right across the rink and up to the green.
import { blob, circle, rect } from '../../terrain';
import type { Hole } from '../../types';
import { greenComplex, greenside } from '../woods';
import { profile } from '../powder/common';
import { boxWalls } from '../midway/common';
import { POLE_PLAY, canes, firs, pool, presents } from './common';

const GREEN = { x: 2, y: 212, rx: 14, ry: 13 };
const RINK = { x: 0, y: 116, rx: 74, ry: 56 };
const traps = [greenside(GREEN, -16, 194, 7, 6, 1, 3.4, 0), greenside(GREEN, 2, 236, 15, 5, 2, 3.4, 0)];
const pools = [pool(-32, 212, 14, 2.6), pool(38, 212, 18, 2.6), pool(31, 183, 9, 2.6)];
const gifts = presents([[-34, 242, 7], [-26, 247, 5], [38, 242, 8]]);

export const workshop: Hole = {
  id: 'pole-workshop',
  name: "Santa's Workshop",
  par: 3,
  ...POLE_PLAY,
  yards: 185,
  blurb: "A long one over the skating rink to a green in the workshop's yard. Water left and right, ice in front.",
  teeTip: 'Miss short. The ice slides, and both sides are open water.',
  tee: { x: 0, y: -40 },
  cup: { x: 7, y: 210 },
  aim: 0,
  bounds: { x0: -140, y0: -90, x1: 140, y1: 320 },
  border: [{ x: -136, y: -86 }, { x: 136, y: -86 }, { x: 136, y: 316 }, { x: -136, y: 316 }],
  base: 'rough',
  wallBounce: 0.85,
  regions: [
    { poly: blob(0, 6, 15, 60, 1, 0.03), surface: 'fairway' },
    { poly: blob(RINK.x, RINK.y, RINK.rx, RINK.ry, 5, 0.04), surface: 'stone' },
    { poly: blob(-2, 184, 13, 14, 2, 0.05), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.05), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.05), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: pools.map((p) => p.water),
  terrain: [
    ...profile(-140, 140, [[-90, 9], [14, 9], [64, 4], [320, 4]]),
    { kind: 'hill', x: -130, y: 210, r: 70, h: 11 },
    { kind: 'hill', x: 134, y: 170, r: 70, h: 12 },
    ...pools.map((p) => p.piece),
    ...greenComplex(GREEN, 4, { lift: 0.8, edge: 8, tilt: [-0.6, 1.5], rolls: [[-8, 3, 7, 0.4]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [...gifts.walls, ...boxWalls(0, 274, 74, 34, 20)],
  roofs: [...gifts.roofs, { poly: rect(-37, 257, 37, 291), h: 20, top: 40, foot: { x: 0, y: 250 } }],
  posts: [
    ...canes([[-24, 172], [17, 170], [-20, -34], [20, -34]]),
    ...firs([{ x: -96, y: 20 }, { x: -96, y: 190 }], 30, 'ws-l', 1, 2),
    ...firs([{ x: 96, y: 20 }, { x: 96, y: 190 }], 30, 'ws-r', -1, 2),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'icerink', poly: circle(0, 120, 34) }],
  secret: { name: 'The Ice Rink', zone: 'icerink', hint: 'Keep it low. A runner off the tee slides right across the rink and up to the green.' },
  flyover: [{ x: 0, y: -64 }, { x: 20, y: 90 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 26, y: -50 },
    { kind: 'icesheet', x: RINK.x, y: RINK.y, size: [RINK.rx, RINK.ry, 5] },
    { kind: 'skaters', x: RINK.x, y: RINK.y, size: [RINK.rx * 0.8, RINK.ry * 0.78, 6] },
    { kind: 'workshop', x: 0, y: 274 },
    ...gifts.decor,
    { kind: 'cottage', x: -92, y: 250, rot: 0.6, scale: 3 },
    { kind: 'cottage', x: 96, y: 246, rot: -0.7, scale: 4 },
    { kind: 'littletree', x: -52, y: 240, scale: 20 },
    { kind: 'littletree', x: 56, y: 244, scale: 22 },
    { kind: 'elf', x: -62, y: 206, rot: 1.4 },
    { kind: 'elf', x: 72, y: 214, rot: -1.4 },
    { kind: 'polarbear', x: -72, y: 184, rot: 1.2 },
    { kind: 'snowman', x: 82, y: 196, rot: -0.7 },
  ],
};
