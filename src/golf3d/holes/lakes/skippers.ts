// Hole 6, Kōura, Skippers (par 4, 500 yd as shown), the long one: named for the old gold-rush road cut into the gorge.
// Along the lip of the gorge with the river far below on the right, the ground leaning that way off the hills on the left,
// a band of bare schist across the fairway where the drives come down, then a ravine with a creek in it and a climb to
// a green on a shelf under the bluff. A side gully turns up the right of the green, so the shelf drops away on two sides.
// The bold line: a driver up the left half, then a wood over the ravine and up the hill to the green.
// The safe line: lay up short of the ravine, and an iron up to the shelf. Left is tussock under the bluff; right is over
// the edge of the gorge: out of bounds.
// The green (Dec 23): two shelves, the back one a step up.
// The secret: the Miners' Road. An old cart road, mown short, climbs the left side under the bluff, over the ravine on
// the miners' plank bridge, and swings onto the shelf. From its foot, a low runner rides it all the way up onto the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, beeches, cliff, pinsOn, profile, shelfGreen, stoneBridge, tors } from './common';

const TOP = 34;
const GREEN = { x: -82, y: 728, rx: 24, ry: 20 };
const SHELF = 29.6;
// the lip of the gorge, down the right
const LIP = 48;
// the miners' road, over the shoulder of the bluff
const ROAD: V2[] = [
  { x: -128, y: 600 },
  { x: -127, y: 684 },
  { x: -104, y: 716 },
];
// the band of bare schist across the landing
const BAND: V2[] = [
  { x: -70, y: 408 },
  { x: 40, y: 396 },
];
// the ravine across the approach, a creek in its bottom
const RAVINE: V2[] = [
  { x: -260, y: 636 },
  { x: -120, y: 646 },
  { x: 0, y: 656 },
  { x: LIP + 20, y: 664 },
];
// and its side gully, up the right of the green
const GULLY: V2[] = [
  { x: 14, y: 656 },
  { x: -14, y: 706 },
  { x: -22, y: 790 },
];
// the miners' old plank bridge over it, where the road crosses
const plank = stoneBridge({ x: -129, y: 616 }, { x: -127, y: 678 }, 6, 25.4);
const bridge = {
  region: { ...plank.region, surface: 'wood' as const },
  // the deck climbs with the road, so a ball runs straight on across it
  piece: { ...plank.piece, h: [22.4, 26.8] },
  walls: plank.walls.map((w) => ({ ...w, look: 'wood' as const })),
  decor: { ...plank.decor, kind: 'plankbridge' },
};
const traps = [greenside(GREEN, -74, 692, 11, 6, 3, 4, 0.2), greenside(GREEN, -84, 758, 11, 6, 5, 4, 0)];
const pot = bunker(-36, 528, 9, 13, 4, 2.2, 0.3);

export const skippers: Hole = {
  id: 'skippers',
  name: 'Kōura',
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
  yards: 500,
  blurb: 'Gold, and the rush that cut this road. The long one. Along the lip of the gorge, a schist band across the landing, then over a ravine to a two-shelf green with a gully up its right. Right is over the edge.',
  teeTip: 'Driver up the left half. Then a wood over the ravine, or lay up short of it.',
  tee: { x: 0, y: -40 },
  cup: pinsOn(GREEN, [[-9, -11]])[0],
  pins: pinsOn(GREEN, [[-9, -11], [8, -11], [-10, 11], [9, 11]]),
  aim: -0.03,
  bounds: { x0: -260, y0: -100, x1: 170, y1: 880 },
  border: [
    { x: -256, y: -96 },
    { x: 60, y: -96 },
    { x: LIP, y: 40 },
    { x: LIP, y: 620 },
    { x: 20, y: 876 },
    { x: -256, y: 876 },
  ],
  base: 'rough',
  outside: '#6e7072',
  regions: [
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    // the fairway: 56 ft across, up to the schist band and on beyond it
    { poly: band([{ x: -14, y: 220 }, { x: -16, y: 400 }, { x: -28, y: 580 }], 28), surface: 'fairway' },
    // round the bluff and up to the shelf
    { poly: band([{ x: -46, y: 684 }, { x: -64, y: 700 }], 22), surface: 'fairway' },
    // the ravine's bare schist faces
    { poly: band(RAVINE, 22), surface: 'rock' },
    { poly: band(GULLY, 19), surface: 'rock' },
    { poly: band(BAND, 12), surface: 'rock' },
    { poly: band(ROAD, 11), surface: 'fairway' },
    bridge.region,
    // the lip of the gorge: bare rock
    { poly: rect(LIP - 10, 40, LIP + 2, 620), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    pot.region,
    ...traps.map((t) => t.region),
  ],
  water: [
    // the river far down in the gorge (beyond the lip, so out of bounds before it's wet)
    { poly: rect(LIP + 50, -100, 170, 880), level: -50, look: 'lake' },
    // the creek in the ravine: a ball down there is gone, dropped short of it
    { poly: band(RAVINE, 8), level: 9, look: 'lake' },
    { poly: band(GULLY, 14), level: 15, look: 'lake' },
  ],
  drop: { x: -40, y: 600 },
  terrain: [
    ...profile(-260, 170, [
      [-100, TOP],
      [20, TOP],
      [140, 16],
      [360, 14],
      [420, 16],
      [560, 19],
      [700, 28],
      [800, 32],
      [880, 34],
    ]),
    { kind: 'disc', x: 0, y: -40, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the hills on the left: everything leans toward the gorge
    { kind: 'hill', x: -280, y: 380, r: 200, h: 60 },
    // the bluff the hole bends round, and the shoulder the miners' road crosses
    { kind: 'hill', x: -210, y: 610, r: 64, h: 24 },
    // the shoulder of the road falls away hard to the lip: a miss right runs on over the edge
    { kind: 'ramp', x0: 16, y0: 60, x1: LIP + 1, y1: 640, axis: 'x', h0: 0, h1: -16, op: 'add' },
    // the schist band stands up a little across the landing
    { kind: 'embankment', pts: BAND, h: [17.4, 16.6], width: 8, edge: 6 },
    { kind: 'channel', pts: RAVINE, width: 24, depth: 18 },
    { kind: 'channel', pts: GULLY, width: 21, depth: 20, taper: 24 },
    bridge.piece,
    // rollers
    { kind: 'hill', x: 14, y: 300, r: 24, h: 1.2 },
    { kind: 'hill', x: -20, y: 480, r: 22, h: 1 },
    ...shelfGreen(GREEN, SHELF + 0.3, [0.6, -0.8], 1.1, [[-42, -2, 42, 42, 1.3]]),
    ...pot.pieces,
    ...traps.flatMap((t) => t.pieces),
    // off the lip: a long way down to the river
    cliff([{ x: LIP + 36, y: -120 }, { x: LIP + 36, y: 900 }], -60, 10),
  ],
  walls: [...bridge.walls],
  posts: [
    ...beeches([{ x: -200, y: -60 }, { x: -230, y: 300 }], 28, 'sk-l', 1, 2),
    ...beeches([{ x: -20, y: 860 }, { x: -240, y: 860 }], 26, 'sk-g', -1),
    ...tors([[-210, 600, 28], [-180, 690, 22], [LIP - 6, 200, 14], [LIP - 6, 480, 18]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'minersroad', poly: band(ROAD, 11) }],
  secret: { name: "The Miners' Road", zone: 'minersroad', hint: 'An old cart road, mown short, climbs the left side and crosses the ravine on a plank bridge. From its foot, a low runner rides it up onto the green.' },
  flyover: [
    { x: 0, y: -64 },
    { x: 0, y: 400 },
    { x: -40, y: 640 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    { kind: 'kiwisign', x: -30, y: -8, rot: 0.3 },
    { kind: 'miners', x: -200, y: 500, rot: 1.2 },
    bridge.decor,
    { kind: 'overlook', x: LIP - 4, y: 10, rot: -1.571 },
  ],
};
