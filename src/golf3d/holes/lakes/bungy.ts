// Hole 7, Kawarau, the Bungy (par 5, 570 yd as shown), the finale. Off the near rim, straight over a gorge 100 ft deep, the
// river rushing through the bottom and the old suspension bridge just left, with the jumpers dropping off it on
// their ropes. A side gorge runs down the left of the landing and an arm of the lake up its right. Then down the far side,
// where a bay of the lake cuts clean across the line to a green on the point, and they set the New Year's fireworks off.
// The bold line: a full driver over the gorge, then another off the deck, all carry over the bay to the point.
// The safe line: left round the head of the bay: a second short of the bunker or past it, then an iron to the point.
// Short off the tee is the gorge: a penalty, dropped on the far rim.
// The green (Dec 23): three shelves, the front, then up to the back right by the lake, then up again to the back left.
// The secret: the Coach Road. An old road, mown short, cuts down the left round the bay and feeds onto the point.
// From the end of a good drive, a wood held down it runs on toward the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, beeches, pinsOn, profile, shelfGreen, tors } from './common';

const TOP = 60;
const GREEN = { x: 58, y: 776, rx: 24, ry: 20 };
// the gorge, across in front of the tee
const GORGE: V2[] = [
  { x: -300, y: 140 },
  { x: 0, y: 150 },
  { x: 300, y: 164 },
];
// the bay: the lake comes in from the right, clean across the straight line to the green
const BAY = { x0: -10, y0: 586, y1: 720 };
// the coach road, round the left of the bay and down onto the point
const ROAD: V2[] = [
  { x: -62, y: 520 },
  { x: -72, y: 630 },
  { x: -40, y: 720 },
  { x: 38, y: 772 },
];
const traps = [greenside(GREEN, 26, 800, 8, 9, 2, 4, 0), greenside(GREEN, 66, 744, 12, 6, 3, 4, 0)];
// a side gorge, down the left of the landing
const SIDE: V2[] = [
  { x: -90, y: 180 },
  { x: -64, y: 300 },
  { x: -62, y: 400 },
  { x: -96, y: 500 },
];
// and the lake's arm up its right
const ARM: V2[] = [
  { x: 130, y: 470 },
  { x: 78, y: 440 },
  { x: 72, y: 330 },
];
// where a lay-up wants to finish
const lay = bunker(-52, 566, 9, 14, 4, 2.4, 0.2);

export const bungy: Hole = {
  id: 'bungy',
  name: 'Kawarau',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 570,
  blurb: 'The river where bungy began. Over the gorge to a fairway with a side gorge on its left and the lake on its right. Then the lake cuts right across the line to a three-shelf green on the point where the fireworks go off.',
  teeTip: 'Driver over the gorge, and keep it straight. Then a big one over the bay, or left round it in two.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[12, 11]])[0],
  pins: pinsOn(GREEN, [[-9, -12], [9, -12], [-14, 11], [12, 11]]),
  aim: 0,
  bounds: { x0: -260, y0: -80, x1: 240, y1: 960 },
  border: [
    { x: -256, y: -76 },
    { x: 236, y: -76 },
    { x: 236, y: 956 },
    { x: -256, y: 956 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the far side: the landing, 54 ft across, and on down to the bay
    { poly: band([{ x: 0, y: 270 }, { x: 8, y: 420 }, { x: 2, y: 540 }], 27), surface: 'fairway' },
    // the safe way: left round the head of the bay and down to the point
    { poly: band([{ x: -14, y: 530 }, { x: -46, y: 630 }, { x: -20, y: 720 }, { x: 20, y: 760 }], 19), surface: 'fairway' },
    { poly: band(ROAD, 10), surface: 'fairway' },
    // the gorge's bare walls
    { poly: band(GORGE, 72), surface: 'rock' },
    // the lake's stony shore
    { poly: rect(BAY.x0 - 6, BAY.y0 - 6, 236, BAY.y1 + 6), surface: 'sand' },
    { poly: rect(90, 420, 236, 1016), surface: 'sand' },
    { poly: rect(-256, 810, 236, 1016), surface: 'sand' },
    lay.region,
    { poly: band(SIDE, 22), surface: 'rock' },
    { poly: band(ARM, 24), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [
    // the river, at the foot of the gorge
    { poly: band(GORGE, 40), level: -30, look: 'lake' },
    // the lake, round the right and the back of the point
    { poly: rect(95, 420, 236, 1016), level: 0, look: 'sea' },
    { poly: rect(BAY.x0, BAY.y0, 95, BAY.y1), level: 0, look: 'sea' },
    { poly: rect(-256, 816, 95, 1016), level: 0, look: 'sea' },
    { poly: band(SIDE, 18), level: 22, look: 'lake' },
    { poly: band(ARM, 26), level: 35, look: 'lake' },
  ],
  drop: { x: 0, y: 270 },
  terrain: [
    ...profile(-260, 240, [
      [-80, TOP],
      [60, TOP - 2],
      [240, 46],
      [300, 44],
      [480, 41],
      [600, 32],
      [730, 20],
      [840, 16],
      [1020, 14],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the gorge, 100 ft down to the river
    { kind: 'channel', pts: GORGE, width: 72, depth: 92 },
    // the far side leans toward the lake
    { kind: 'hill', x: -300, y: 560, r: 170, h: 18 },
    { kind: 'hill', x: -20, y: 400, r: 26, h: 1.2 },
    ...shelfGreen(GREEN, 17.9, [0.6, -0.8], 1.1, [[-42, -3, 42, 42, 0.65], [-42, 2, -2, 42, 0.55]]),
    ...traps.flatMap((t) => t.pieces),
    ...lay.pieces,
    { kind: 'channel', pts: SIDE, width: 24, depth: 34, taper: 40 },
    { kind: 'channel', pts: ARM, width: 28, depth: 16, taper: 24 },
    // the lake bed off the point
    { kind: 'box', x0: 88, y0: 380, x1: 900, y1: 1400, h: -8, edge: 26, op: 'set' },
    { kind: 'box', x0: BAY.x0 - 4, y0: BAY.y0 - 8, x1: 900, y1: BAY.y1 + 8, h: -8, edge: 22, op: 'set' },
    { kind: 'box', x0: -900, y0: 804, x1: 900, y1: 1400, h: -8, edge: 30, op: 'set' },
  ],
  walls: [],
  posts: [
    ...tors([[-200, 260, 30], [180, 290, 26], [-180, 40, 24]]),
    ...beeches([{ x: -150, y: 300 }, { x: -160, y: 800 }], 28, 'bu-l', 1, 2),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'coachroad', poly: band(ROAD, 10) }],
  secret: { name: 'The Coach Road', zone: 'coachroad', hint: 'An old road, mown short, cuts down the left round the bay. From the end of a good drive, a wood held down it runs on toward the green.' },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 150 },
    { x: 6, y: 460 },
    { x: 20, y: 660 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'nzflag', x: -36, y: 58, rot: 0 },
    { kind: 'rugby', x: -196, y: 420, rot: 1.2 },
    // the old suspension bridge over the gorge, just left, and its jumpers
    { kind: 'bungybridge', x: -110, y: 150, rot: 0, size: [12, 200, 0] },
    { kind: 'fireworks', x: 260, y: 1300 },
    { kind: 'steamer', x: 420, y: 1060, rot: 0 },
    { kind: 'jetty', x: 122, y: 760, rot: 3.1416 },
  ],
};
