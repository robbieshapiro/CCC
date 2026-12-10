// Hole 2, The Slot (par 3, 195 yd as shown), a moderate trail. From a tee on the near rim, all carry over a slot
// canyon with the river running green at the bottom, 70 ft down, to a green on the far rim between two hoodoos.
// The play: a mid iron at the middle. Short is in the river; the hoodoos take anything wide.
// The bail-out: the ledge. A shelf of rock swings round the left of the slot to the far rim, for a chip across.
// The secret: the Pour-off. Behind the green the slickrock rises in a smooth bowl where the rain pours off the mesa.
// Fly one onto it and it runs back down to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { slope } from '../atlantic/common';
import { DESERT_TURF, hoodoos, junipers, profile } from './common';

const RIM = 40;
const FAR = 36;
const GREEN = { x: 4, y: 252, rx: 24, ry: 20 };
// the pour-off: the bowl of bare rock behind the green
const POUR = { x: 4, y: 300, rx: 26, ry: 14 };
const LEDGE: V2[] = [
  { x: -30, y: 24 },
  { x: -92, y: 80 },
  { x: -100, y: 150 },
  { x: -74, y: 206 },
];
const traps = [greenside(GREEN, -30, 238, 8, 7, 1, 3.2, 0.4), greenside(GREEN, 34, 246, 7, 9, 2, 3.2, 0), greenside(GREEN, 8, 220, 10, 5, 3, 3.4, 0)];

export const theslot: Hole = {
  id: 'theslot',
  name: 'The Slot',
  par: 3,
  theme: 'canyon',
  tour: true,
  turf: DESERT_TURF,
  windByHeight: true,
  gusts: true,
  chipDrop: 0.7,
  greenFirm: 0.46, // a step firmer (Dec 10, the Greenkeeper: members putt 1.17 a hole)
  noCart: true,
  yards: 195,
  blurb: 'Moderate trail. All carry over the slot canyon, the river 70 feet down. A ledge swings round the left.',
  teeTip: 'A full iron at the middle. Short is in the river.',
  tee: { x: 0, y: -26 },
  cup: { x: 4, y: 254 },
  pins: [{ x: 4, y: 254 }, { x: -10, y: 246 }, { x: 18, y: 258 }, { x: 0, y: 264 }],
  aim: 0.016,
  bounds: { x0: -150, y0: -80, x1: 140, y1: 360 },
  border: [
    { x: -146, y: -76 },
    { x: 136, y: -76 },
    { x: 136, y: 356 },
    { x: -146, y: 356 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -40, 14, -12), surface: 'fairway' },
    // the walls of the slot and the ledge are bare rock
    { poly: rect(-146, 34, 136, 196), surface: 'rock' },
    { poly: band(LEDGE.slice(1), 14), surface: 'fairway' },
    { poly: blob(POUR.x, POUR.y, POUR.rx, POUR.ry, 4, 0.06), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 4, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 4, 0.06), surface: 'green' },
    { poly: blob(4, 214, 30, 10, 2, 0.06), surface: 'fairway' },
    ...traps.map((t) => t.region),
  ],
  // the river at the bottom of the slot: a ball down there is gone
  water: [{ poly: rect(-146, 40, 136, 180), level: -26, look: 'lake' }],
  // a ball in the river is dropped at the end of the ledge, short left of the green
  drop: { x: -70, y: 204 },
  terrain: [
    ...profile(-150, 140, [
      [-80, RIM],
      [34, RIM],
      [56, -30],
      [160, -30],
      [186, FAR],
      [360, FAR + 2],
    ]),
    { kind: 'disc', x: 0, y: -26, r: 16, h: RIM + 1, edge: 8, op: 'set' },
    { kind: 'embankment', pts: LEDGE, h: [RIM - 1, RIM - 2, RIM - 3, FAR - 1], width: 16, edge: 14, wobble: 5 },
    // the pour-off rises behind the green
    { kind: 'hill', x: POUR.x, y: POUR.y + 12, r: 34, h: 10 },
    ...greenComplex(GREEN, FAR + 0.6, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.4, -0.9], 2), rolls: [[-9, -6, 9, 0.3], [10, 6, 8, -0.3]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...hoodoos([[-40, 262, 44], [48, 276, 36], [90, 220, 30], [100, 300, 38], [-110, 290, 32], [-60, 330, 26]]),
    ...junipers([{ x: 30, y: -60 }, { x: 120, y: -50 }], 22, 'sl-t', -1),
    ...junipers([{ x: -120, y: 230 }, { x: -130, y: 340 }], 24, 'sl-g', 1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'pouroff', poly: blob(POUR.x, POUR.y + 2, POUR.rx - 2, POUR.ry - 3, 4, 0.06) }],
  secret: { name: 'The Pour-off', zone: 'pouroff', hint: 'Behind the green the slickrock rises in a smooth bowl. Take one more club, fly it onto the rock, and it runs back down to the green.' },
  flyover: [
    { x: 10, y: -56 },
    { x: 20, y: 100 },
    { x: 10, y: 200 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -26 },
    { kind: 'sign', x: 22, y: -38, rot: 0 },
    { kind: 'trailsign', x: -20, y: -14, rot: 0, label: 'moderate' },
    // rafters drifting down the river at the bottom of the slot
    { kind: 'raft', x: -40, y: 110, rot: 0, scale: 1 },
    { kind: 'raft', x: 70, y: 120, rot: 0, scale: 0.9 },
  ],
};
