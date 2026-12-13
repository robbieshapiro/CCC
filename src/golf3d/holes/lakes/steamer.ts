// Hole 1, The Steamer (par 4, 460 yd as shown, playing shorter off the drop). Off a high tee above the lake, 28 ft
// down to a fairway along the shore, the water all the way down the left and the old steamer puffing past. The ground
// leans toward the lake off the hill on the right, and the green sits on the shore by the jetty.
// The play: a driver up the right half onto the upslope (it stops there and leans left), then a short iron in.
// The reward: a full, straight drive carries the crest and runs down the far side, leaving a wedge.
// The bail-out: right, on the hill. Left is the lake: a penalty, dropped on the bank.
// The secret: the Shore Track. A walking track runs along the water's edge at the left of the lower fairway, mown
// short and falling to the green. From its start, a low runner rolls all the way down it onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { TUSSOCK_TURF, beeches, lakebed, profile, slope } from './common';

const TOP = 40;
const GREEN = { x: -18, y: 700, rx: 22, ry: 19 };
const BASE = 7.4;
// the lake's edge, down the left
const SHORE: V2[] = [
  { x: -120, y: -120 },
  { x: -108, y: 200 },
  { x: -96, y: 420 },
  { x: -82, y: 560 },
  { x: -80, y: 700 },
  { x: -110, y: 860 },
];
// the shore track, along the water's edge toward the green
const TRACK: V2[] = [
  { x: -58, y: 520 },
  { x: -50, y: 610 },
  { x: -36, y: 674 },
];
const traps = [greenside(GREEN, 18, 708, 9, 11, 2, 3.2, 0), greenside(GREEN, -12, 740, 12, 6, 3, 3.2, 0.2), greenside(GREEN, 10, 672, 8, 6, 5, 3.2, -0.4)];
const crest = bunker(38, 360, 9, 15, 4, 2.2, -0.2);

export const steamer: Hole = {
  id: 'steamer',
  name: 'The Steamer',
  par: 4,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.42,
  yards: 460,
  blurb: 'Off the high tee, down to the lakeshore. The water runs all the way down the left, and the ground leans to it.',
  teeTip: 'Driver up the right half. It will lean left, toward the lake.',
  tee: { x: 0, y: -40 },
  cup: { x: -18, y: 702 },
  pins: [{ x: -18, y: 702 }, { x: -30, y: 694 }, { x: -6, y: 710 }, { x: -20, y: 714 }],
  aim: 0.02,
  bounds: { x0: -240, y0: -100, x1: 200, y1: 860 },
  border: [
    { x: -236, y: -96 },
    { x: 196, y: -96 },
    { x: 196, y: 856 },
    { x: -236, y: 856 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    // the fairway: 64 ft across, up the upslope to the crest and down the fall beyond it toward the green
    { poly: band([{ x: 8, y: 230 }, { x: 8, y: 440 }, { x: -4, y: 640 }], 32), surface: 'fairway' },
    { poly: band(TRACK, 9), surface: 'fairway' },
    // the stony beach
    { poly: band(SHORE, 16), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    crest.region,
    ...traps.map((t) => t.region),
  ],
  // the lake: wet is a penalty, dropped on the bank
  water: [{ poly: [...SHORE.map((p) => ({ x: p.x - 4, y: p.y })), { x: -236, y: 856 }, { x: -236, y: -96 }], level: 0, look: 'sea' }],
  drop: { x: -40, y: 600 },
  terrain: [
    ...profile(-240, 200, [
      [-100, TOP],
      [20, TOP],
      [150, 14],
      [290, 12],
      // the upslope to the crest, then the fall beyond it toward the green
      [366, 15.5],
      [384, 15.2],
      [640, 7],
      [760, 8],
      [860, 12],
    ]),
    { kind: 'disc', x: 0, y: -40, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the hill on the right: the whole hole leans to the lake
    { kind: 'hill', x: 250, y: 420, r: 180, h: 22 },
    // rollers in the landing
    { kind: 'hill', x: -12, y: 330, r: 24, h: 1.2 },
    { kind: 'hill', x: 14, y: 560, r: 22, h: 1 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.7, -0.6], 2.2), rolls: [[-10, -6, 10, 0.3], [11, 7, 9, -0.3]] }),
    ...crest.pieces,
    ...traps.flatMap((t) => t.pieces),
    // the lake bed: the bank falls away under the water off the shore
    lakebed(SHORE, { x: -1, y: 0 }),
  ],
  walls: [],
  posts: [
    ...beeches([{ x: 110, y: -40 }, { x: 140, y: 820 }], 30, 's1-r', -1, 2),
    // a few on the bank by the jetty
    { x: -66, y: 790, r: 7, h: 30, soft: true, look: 'beech' },
    { x: 46, y: 790, r: 6, h: 26, soft: true, look: 'beech' },
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'shoretrack', poly: band(TRACK, 9) }],
  secret: { name: 'The Shore Track', zone: 'shoretrack', hint: 'A walking track runs along the water at the left of the lower fairway, mown short and falling to the green. A low runner from its start rolls on to the putting surface.' },
  flyover: [
    { x: 0, y: -64 },
    { x: 0, y: 380 },
    { x: -6, y: 620 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    { kind: 'jetty', x: -96, y: 760, rot: 0 },
    { kind: 'steamer', x: -420, y: 500, rot: 1.571 },
    { kind: 'kayak', x: -190, y: 320, rot: 1.4 },
  ],
};
