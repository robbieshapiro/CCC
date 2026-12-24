// Hole 3, Kimiākau, the Shotover (par 5, 570 yd as shown), a dogleg left down a braided river. Off the rim of the gorge,
// 60 ft down to the river flats: one braid crosses in front of the tee, two channels split the landing into strips with
// water down both sides of each, and the main river runs tight down the right, swings across the hole short of the green
// and sends an arm up its right side. The jet boats spin past on it.
// The bold line: a driver left over the channel to the far bar, 54 ft of grass with a channel either side. From its end
// the green is one big shot away, over the bend.
// The safe line: the flats on the right, a second laid up at the bend, and an iron over the river: three shots.
// The green (Dec 23): three shelves, the front, then up to the back left, then up again to the back right by the river.
// The secret: the Island. Where the river splits at the bend, a strip of mown grass sits on a gravel island between
// the braids, pointing at the green. Land your second on it and you have a short pitch in.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, beeches, pinsOn, profile, shelfGreen, tors } from './common';

const TOP = 70;
const FLOOR = 10;
const RIVER = 5;
const GREEN = { x: -128, y: 770, rx: 23, ry: 20 };
// the first braid, across in front of the tee
const BRAID1: V2[] = [
  { x: -260, y: 100 },
  { x: -80, y: 128 },
  { x: 80, y: 150 },
  { x: 260, y: 170 },
];
// the second, down the right and across short of the green
const BRAID2: V2[] = [
  { x: 260, y: 170 },
  { x: 96, y: 330 },
  { x: 88, y: 480 },
  { x: 40, y: 630 },
  { x: -80, y: 676 },
  { x: -280, y: 700 },
];
// the far channel: it leaves the first braid and runs up between the flats and the far bar
const CHANNEL: V2[] = [
  { x: -70, y: 130 },
  { x: -54, y: 260 },
  { x: -56, y: 420 },
  { x: -84, y: 540 },
  { x: -96, y: 590 },
];
// the island between the braids, at the bend (the second braid splits round it)
const SPLIT: V2[] = [
  { x: 84, y: 520 },
  { x: 30, y: 554 },
  { x: -60, y: 572 },
  { x: -280, y: 592 },
];
const ISLAND: V2[] = [
  { x: 40, y: 592 },
  { x: -20, y: 614 },
  { x: -100, y: 632 },
];
// the river's far arm, down the left of the far bar: the bar is an island of grass between two channels
const FARARM: V2[] = [
  { x: -214, y: 110 },
  { x: -176, y: 300 },
  { x: -170, y: 470 },
  { x: -184, y: 590 },
];
// and a last arm, round the right of the green
const LASTARM: V2[] = [
  { x: 0, y: 648 },
  { x: -64, y: 716 },
  { x: -76, y: 790 },
  { x: -72, y: 920 },
];
const traps = [greenside(GREEN, -136, 804, 12, 6, 3, 4, 0.1), greenside(GREEN, -160, 752, 7, 8, 5, 4, 0)];
const mid = bunker(46, 448, 9, 16, 4, 2.4, 0.2);

export const shotover: Hole = {
  id: 'shotover',
  name: 'Kimiākau',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.44,
  yards: 570,
  blurb: 'The Shotover River. Off the gorge rim to fairways cut up by a braided river, water down both sides of each. The far bar on the left brings the green in reach. Three shelves up there.',
  teeTip: 'Left over the channel to go for it in two. Straight at the flats if not, and mind the river on the right.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-11, 10]])[0],
  pins: pinsOn(GREEN, [[-8, -12], [8, -12], [-11, 10], [14, 11]]),
  aim: -0.04,
  bounds: { x0: -280, y0: -60, x1: 240, y1: 920 },
  border: [
    { x: -276, y: -56 },
    { x: 236, y: -56 },
    { x: 236, y: 916 },
    { x: -276, y: 916 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the flats: the safe landing, 60 ft across, and on to the bend
    { poly: blob(14, 396, 30, 118, 1, 0.05), surface: 'fairway' },
    { poly: band([{ x: 10, y: 480 }, { x: -6, y: 520 }], 24), surface: 'fairway' },
    // the far bar: a second fairway over the channel, 54 ft across (46 to Dec 24), with the green in reach from its end
    { poly: blob(-110, 418, 27, 92, 2, 0.05), surface: 'fairway' },
    // the far bank, up to the green
    { poly: band([{ x: -112, y: 726 }, { x: -122, y: 746 }], 20), surface: 'fairway' },
    // the gravel bars along the braids
    { poly: band(BRAID1, 40), surface: 'sand' },
    { poly: band(BRAID2, 31), surface: 'sand' },
    { poly: band(SPLIT, 18), surface: 'sand' },
    { poly: band(CHANNEL, 17), surface: 'sand' },
    { poly: band(FARARM, 14), surface: 'sand' },
    { poly: band(LASTARM, 12), surface: 'sand' },
    { poly: band(ISLAND, 11), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    mid.region,
    ...traps.map((t) => t.region),
  ],
  water: [
    { poly: band(BRAID1, 24), level: RIVER, look: 'lake' },
    { poly: band(BRAID2, 24), level: RIVER, look: 'lake' },
    { poly: band(SPLIT, 14), level: RIVER, look: 'lake' },
    { poly: band(CHANNEL, 11), level: RIVER, look: 'lake' },
    { poly: band(FARARM, 16), level: RIVER, look: 'lake' },
    { poly: band(LASTARM, 16), level: RIVER, look: 'lake' },
  ],
  drop: { x: -20, y: 230 },
  terrain: [
    ...profile(-280, 240, [
      [-60, TOP],
      [20, TOP],
      [90, FLOOR + 4],
      [300, FLOOR + 2],
      [960, FLOOR + 3],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the braids' beds
    { kind: 'channel', pts: BRAID1, width: 32, depth: 10 },
    { kind: 'channel', pts: BRAID2, width: 32, depth: 10 },
    { kind: 'channel', pts: SPLIT, width: 20, depth: 9 },
    { kind: 'channel', pts: CHANNEL, width: 16, depth: 9 },
    { kind: 'channel', pts: FARARM, width: 24, depth: 11 },
    { kind: 'channel', pts: LASTARM, width: 20, depth: 13 },
    // the gorge wall rising on the right, leaning the flats toward the river, and the terrace on the left
    { kind: 'hill', x: 330, y: 500, r: 170, h: 26 },
    { kind: 'hill', x: -330, y: 420, r: 170, h: 24 },
    // rollers in the landing
    { kind: 'hill', x: 18, y: 380, r: 28, h: 1.2 },
    { kind: 'hill', x: 0, y: 470, r: 24, h: 1 },
    ...shelfGreen(GREEN, FLOOR + 3.7, [0.6, -0.8], 1, [[-40, -3, 40, 40, 0.65], [3, 2, 40, 40, 0.55]]),
    ...mid.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...tors([[180, 40, 30], [-220, 60, 26], [200, 720, 34], [-250, 540, 28]]),
    ...beeches([{ x: -240, y: 240 }, { x: -250, y: 520 }], 28, 'sh-l', 1),
    ...beeches([{ x: -112, y: 856 }, { x: -260, y: 850 }], 26, 'sh-g', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'island', poly: band(ISLAND, 11) }],
  secret: { name: 'The Island', zone: 'island', hint: 'Where the river splits at the bend, a strip of mown grass sits on a gravel island pointing at the green. Land your second there.' },
  flyover: [
    { x: 0, y: -24 },
    { x: -40, y: 400 },
    { x: -80, y: 600 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'woolshed', x: 190, y: 340, rot: -0.9 },
    // jet boats flying up and down the braids
    { kind: 'jetboat', x: 92, y: 405, rot: 1.624, size: [130, 0, 0] },
    { kind: 'jetboat', x: -120, y: 122, rot: 0.137, size: [200, 0, 0] },
  ],
};
