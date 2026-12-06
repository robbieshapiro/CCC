// Hole 4, The Bluffs (par 4, 560 yd as shown, playing a little shorter off the drop), the long one. Off the top of the red clay bluffs over the bay, 30 ft
// down to a terrace along the shore. The whole right side is the lip of the bluff, with the bay far below, and the
// ground leans that way off the high woods on the left. A steephead ravine, a clear spring run at its foot, cuts right
// across the terrace short of the green.
// The play: a driver up the left half onto the upslope (it stops there and leans right), then a long iron over the
// ravine to a green set toward the lip.
// The reward: a full, straight drive carries the crest and runs down the far side, leaving a short iron.
// The bail-out: left, in the pines. Right of the fairway runs off the bluff: played again.
// The secret: the Footbridge. An old plank bridge crosses the ravine on the left, pointing at the green. From the old
// path at the left of the lower fairway, a low runner rolls over it and on up to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { stoneBridge } from '../atlantic/common';
import { GULF_TURF, cliff, oaks, palms, profile, slope } from './common';

const TOP = 50;
const GREEN = { x: 14, y: 800, rx: 22, ry: 19 };
const BASE = 17.6;
// the lip of the bluff, down the right
const LIP = 58;
// the steephead ravine across the terrace
const RAVINE: V2[] = [
  { x: -220, y: 690 },
  { x: -100, y: 696 },
  { x: 0, y: 704 },
  { x: LIP + 40, y: 714 },
];
// the old plank footbridge over it, on the left
const plank = stoneBridge({ x: -58, y: 666 }, { x: -15, y: 721 }, 6, 15);
const bridge = {
  region: { ...plank.region, surface: 'wood' as const },
  piece: plank.piece,
  walls: plank.walls.map((w) => ({ ...w, look: 'wood' as const })),
  decor: { ...plank.decor, kind: 'plankbridge' },
};
// the old path down the left of the lower fairway to the bridge
const RUN: V2[] = [
  { x: -40, y: 580 },
  { x: -92, y: 622 },
  { x: -58, y: 666 },
];
const traps = [greenside(GREEN, -22, 812, 9, 10, 2, 3.2, 0), greenside(GREEN, 14, 768, 12, 6, 3, 3.2, 0.2), greenside(GREEN, 46, 806, 7, 10, 4, 3.2, 0)];
const crest = bunker(-36, 400, 9, 14, 4, 2.2, 0.2);

export const thebluffs: Hole = {
  id: 'thebluffs',
  name: 'The Bluffs',
  par: 4,
  theme: 'florida',
  tour: true,
  turf: GULF_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 560,
  blurb: 'Off the clay bluffs, 30 feet down to a terrace over the bay. Right is off the bluff. A ravine crosses short of the green.',
  teeTip: 'Driver up the left half. It will lean right. Then carry the ravine.',
  tee: { x: 0, y: -40 },
  cup: { x: 14, y: 802 },
  pins: [{ x: 14, y: 802 }, { x: 0, y: 794 }, { x: 26, y: 808 }, { x: 10, y: 814 }],
  aim: -0.03,
  bounds: { x0: -230, y0: -100, x1: 170, y1: 900 },
  border: [
    { x: -226, y: -96 },
    { x: 60, y: -96 },
    { x: LIP, y: 60 },
    { x: LIP, y: 896 },
    { x: -226, y: 896 },
  ],
  base: 'rough',
  outside: '#b5603a',
  regions: [
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    // the fairway: 66 ft across, up the upslope to the crest and down the fall beyond it toward the ravine
    { poly: band([{ x: -6, y: 240 }, { x: -6, y: 440 }, { x: -2, y: 670 }], 31), surface: 'fairway' },
    { poly: band(RUN, 9), surface: 'fairway' },
    // the face of the ravine: bare red clay
    { poly: band(RAVINE, 20), surface: 'rock' },
    // the lip of the bluff: bare clay
    { poly: rect(LIP - 10, 60, LIP + 2, 896), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    { poly: blob(-10, 764, 26, 12, 2, 0.06), surface: 'fairway' },
    bridge.region,
    // off the end of the bridge, a strip of fairway on up to the green
    { poly: band([{ x: -18, y: 718 }, { x: -4, y: 750 }, { x: 4, y: 778 }], 9), surface: 'fairway' },
    crest.region,
    ...traps.map((t) => t.region),
  ],
  // the spring run at the foot of the ravine: a ball down there is gone, dropped short of it
  water: [
    { poly: band(RAVINE, 8), level: 0, look: 'lake' },
    // the bay, far below the bluff (beyond the lip, so out of bounds before it's wet)
    { poly: rect(LIP + 40, -100, 170, 900), level: -44, look: 'sea', tide: { amp: 0.4, period: 12 } },
  ],
  drop: { x: -6, y: 646 },
  terrain: [
    ...profile(-230, 170, [
      [-100, TOP],
      [20, TOP],
      [150, 22],
      [300, 21],
      // the upslope to the crest, then the fall beyond it
      [422, 26],
      [446, 25.5],
      [670, 16],
      [820, 18],
      [900, 20],
    ]),
    { kind: 'disc', x: 0, y: -40, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the high woods on the left: the terrace leans toward the lip
    { kind: 'hill', x: -230, y: 440, r: 190, h: 34 },
    { kind: 'channel', pts: RAVINE, width: 22, depth: 20 },
    bridge.piece,
    // rollers on the terrace
    { kind: 'hill', x: -14, y: 330, r: 24, h: 1.2 },
    { kind: 'hill', x: 4, y: 560, r: 22, h: 1 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.7, -0.7], 2.4), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...crest.pieces,
    ...traps.flatMap((t) => t.pieces),
    // off the bluff: a long way down to the bay
    cliff([{ x: LIP + 34, y: 40 }, { x: LIP + 34, y: 920 }], -60, 10),
  ],
  walls: [...bridge.walls],
  posts: [
    ...palms([{ x: -120, y: 40 }, { x: -130, y: 660 }], 30, 'b-l', 1, 2),
    ...oaks([[-110, 820, 30], [-170, 300, 28], [-60, 860, 24]]),
    // a few wind-bent palms on the lip
    { x: LIP - 4, y: 240, r: 1.6, h: 24, soft: true, look: 'sabal' },
    { x: LIP - 4, y: 520, r: 1.6, h: 22, soft: true, look: 'sabal' },
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'footbridge', poly: bridge.region.poly }],
  secret: { name: 'The Footbridge', zone: 'footbridge', hint: 'An old plank bridge crosses the ravine on the left, pointing at the green. From the path at the left of the lower fairway, a low runner rolls over it and on to the green.' },
  flyover: [
    { x: 0, y: -64 },
    { x: 0, y: 380 },
    { x: 0, y: 670 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    bridge.decor,
    { kind: 'overlook', x: 60, y: 10, rot: -1.571 },
    { kind: 'shrimpboat', x: 360, y: 500, rot: 1.2 },
    { kind: 'sailboat', x: 300, y: 200, rot: 0.4 },
  ],
};
