// Hole 1, The Steamer (par 4, 430 yd as shown, playing shorter off the drop). Off a high tee above the lake, 28 ft
// down to a fairway along the shore, the water all the way down the left and the old steamer puffing past. The lake
// bites in where the big drives come down, and again as a cove across the front of a small green on the shore.
// The bold line: a driver into the neck, 50 ft of grass between the lake and the crest bunker, then a wood or a long
// iron over the cove.
// The safe line: a wood short of the neck, then round the head of the cove on the right, and a pitch in.
// The secret: the Shore Track. A walking track cuts round the head of the cove, mown short and falling to the green.
// From its start, a low runner rolls all the way down it onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, beeches, lakebed, profile, slope } from './common';

const TOP = 40;
const GREEN = { x: -50, y: 650, rx: 19, ry: 16 };
const BASE = 7.4;
// the lake's edge, down the left
const SHORE: V2[] = [
  { x: -120, y: -120 },
  { x: -108, y: 200 },
  { x: -84, y: 290 },
  { x: -48, y: 360 },
  { x: -48, y: 418 },
  { x: -80, y: 480 },
  { x: -100, y: 540 },
  { x: -94, y: 650 },
  { x: -110, y: 860 },
];
// the cove, cut in from the lake across the front of the green
const COVE: V2[] = [
  { x: -260, y: 556 },
  { x: -90, y: 554 },
  { x: 10, y: 544 },
];
// the shore track, round the head of the cove to the green
const TRACK: V2[] = [
  { x: 60, y: 516 },
  { x: 14, y: 580 },
  { x: -30, y: 638 },
];
const traps = [greenside(GREEN, -64, 620, 10, 6, 2, 4, 0.2), greenside(GREEN, -10, 660, 7, 10, 3, 4, 0), greenside(GREEN, -56, 690, 11, 6, 5, 4, 0.1)];
const crest = bunker(40, 374, 9, 17, 4, 2.4, -0.1);

export const steamer: Hole = {
  id: 'steamer',
  name: 'Whakatipu',
  par: 4,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.44,
  yards: 430,
  blurb: 'Kia ora! Whakatipu Waimāori is the lake, and that is the old steamer on it. Off the high tee to a fairway that pinches between the lake and the sand. Then over the cove to a small green on the shore.',
  teeTip: 'Driver into the neck gets you home in two. A wood short of it is safe, and leaves three.',
  tee: { x: 0, y: -40 },
  cup: { x: -50, y: 651 },
  pins: [{ x: -50, y: 651 }, { x: -61, y: 645 }, { x: -39, y: 655 }, { x: -54, y: 660 }],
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
    // the fairway: 60 ft across where a wood lands, then the neck between the lake and the crest bunker
    { poly: blob(4, 290, 30, 52, 1, 0.04), surface: 'fairway' },
    { poly: band([{ x: 4, y: 310 }, { x: 4, y: 420 }, { x: 34, y: 520 }], 25), surface: 'fairway' },
    // round the head of the cove
    { poly: band([{ x: 34, y: 510 }, { x: 40, y: 580 }, { x: 18, y: 624 }], 22), surface: 'fairway' },
    { poly: band(TRACK, 9), surface: 'fairway' },
    // the stony beach
    { poly: band(SHORE, 14), surface: 'sand' },
    { poly: band(COVE, 34), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    crest.region,
    ...traps.map((t) => t.region),
  ],
  // the lake: wet is a penalty, dropped on the bank
  water: [{ poly: [...SHORE.map((p) => ({ x: p.x - 4, y: p.y })), { x: -236, y: 856 }, { x: -236, y: -96 }], level: 0, look: 'sea' }, { poly: band(COVE, 28), level: 0, look: 'sea' }],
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
    // a roller in the landing
    { kind: 'hill', x: -12, y: 310, r: 24, h: 1.2 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.7, -0.6], 2.6), rolls: [[-1, -8, 10, 0.55], [12, 6, 9, -0.4], [-13, 6, 9, 0.35]] }),
    ...crest.pieces,
    ...traps.flatMap((t) => t.pieces),
    { kind: 'channel', pts: COVE, width: 40, depth: 17, taper: 36 },
    // the lake bed: the bank falls away under the water off the shore
    lakebed(SHORE, { x: -1, y: 0 }),
  ],
  walls: [],
  posts: [
    ...beeches([{ x: 110, y: -40 }, { x: 140, y: 820 }], 30, 's1-r', -1, 2),
    // a few on the bank by the jetty
    { x: -70, y: 760, r: 7, h: 30, soft: true, look: 'beech' },
    { x: 46, y: 790, r: 6, h: 26, soft: true, look: 'beech' },
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'shoretrack', poly: band(TRACK, 9) }],
  secret: { name: 'The Shore Track', zone: 'shoretrack', hint: 'A walking track cuts round the head of the cove, mown short and falling to the green. A low runner from its start rolls on to the putting surface.' },
  flyover: [
    { x: 0, y: -64 },
    { x: 6, y: 380 },
    { x: 0, y: 560 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    { kind: 'nzflag', x: -34, y: 24, rot: 0 },
    { kind: 'jetty', x: -104, y: 750, rot: 0 },
    { kind: 'steamer', x: -420, y: 500, rot: 1.571 },
    { kind: 'kayak', x: -190, y: 320, rot: 1.4 },
  ],
};
