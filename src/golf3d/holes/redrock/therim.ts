// Hole 6, The Rim (par 4, 520 yd as shown), a strenuous trail. Along the very edge of the
// canyon: the whole right side is the rim, with a thousand feet of air beyond it and the river far below, and the
// ground leans that way off the rise on the left. Long and narrow, with the wind across it.
// The play: a driver aimed up the left half (it will come back), then a long iron over the side canyon to a green
// set near the lip.
// The bail-out: the scrub on the left. Right of the fairway is bare slickrock that runs off the rim: played again.
// The secret: the Jeep Road. The old road up the left of the hole is packed hard. Land a drive on it and it runs on,
// clear of the scrub, where the fairway's slope would have fed it toward the rim.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { slope } from '../atlantic/common';
import { DESERT_TURF, cliff, hoodoos, junipers, profile } from './common';

const TOP = 30;
const GREEN = { x: 6, y: 690, rx: 25, ry: 21 };
// the rim down the right
const LIP = 64;
// the jeep road up the left
const ROAD: V2[] = [
  { x: -54, y: 310 },
  { x: -62, y: 380 },
  { x: -64, y: 450 },
  { x: -56, y: 530 },
];
// the side canyon: a slot that cuts right across the hole short of the green and falls away to the rim
const GULLY: V2[] = [
  { x: -180, y: 596 },
  { x: -60, y: 604 },
  { x: 20, y: 610 },
  { x: 90, y: 620 },
];
const traps = [greenside(GREEN, -26, 700, 8, 10, 2, 3.2, 0), greenside(GREEN, 2, 658, 12, 6, 3, 3.2, 0.2)];
const fw = bunker(-30, 470, 9, 16, 4, 2.2, 0.1);

export const therim: Hole = {
  id: 'therim',
  name: 'The Rim',
  par: 4,
  theme: 'canyon',
  tour: true,
  turf: DESERT_TURF,
  windByHeight: true,
  gusts: true,
  chipDrop: 0.7,
  greenFirm: 0.46, // a step firmer (Dec 10, the Greenkeeper: members putt 1.17 a hole)
  yards: 520,
  blurb: 'Strenuous trail. Along the edge of the canyon, the right side off the rim, then over a side canyon to the green.',
  teeTip: 'Driver up the left half. It will feed right. Then carry the side canyon.',
  tee: { x: 0, y: -40 },
  cup: { x: 6, y: 693 },
  pins: [{ x: 6, y: 693 }, { x: -8, y: 684 }, { x: 20, y: 698 }, { x: 4, y: 704 }],
  aim: -0.03,
  bounds: { x0: -170, y0: -90, x1: 160, y1: 790 },
  border: [
    { x: -166, y: -86 },
    { x: 50, y: -86 },
    { x: LIP, y: 60 },
    { x: LIP, y: 786 },
    { x: -166, y: 786 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -54, 14, -26), surface: 'fairway' },
    // a ribbon of fairway along the rim: 60 ft across where the drive lands
    { poly: blob(-10, 410, 30, 150, 1, 0.05), surface: 'fairway' },
    { poly: blob(-8, 520, 26, 40, 2, 0.06), surface: 'fairway' },
    // the side canyon's walls: bare rock
    { poly: band(GULLY, 22), surface: 'rock' },
    { poly: band(ROAD, 5), surface: 'path' },
    // bare slickrock between the fairway and the rim: a ball that lands there runs on, toward the edge
    { poly: rect(24, 120, LIP, 650), surface: 'rock' },
    // the lip of the rim: bare rock
    { poly: rect(LIP - 10, 60, LIP + 2, 786), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    fw.region,
    ...traps.map((t) => t.region),
  ],
  // the bottom of the side canyon: a ball down there is gone, dropped short of it
  water: [{ poly: band(GULLY, 9), level: -14, look: 'lake' }],
  drop: { x: -10, y: 560 },
  terrain: [
    ...profile(-170, 160, [
      [-90, TOP],
      [24, TOP],
      [220, 20],
      [790, 6],
    ]),
    { kind: 'disc', x: 0, y: -40, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the rise on the left: the fairway leans toward the rim
    { kind: 'hill', x: -190, y: 420, r: 180, h: 24 },
    { kind: 'channel', pts: ROAD, width: 14, depth: 3 },
    { kind: 'channel', pts: GULLY, width: 20, depth: 26 },
    // rollers along the ribbon
    { kind: 'hill', x: 0, y: 360, r: 26, h: 1.2 },
    { kind: 'hill', x: -16, y: 450, r: 24, h: 1 },
    ...greenComplex(GREEN, 8.5, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.7, -0.7], 2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...fw.pieces,
    ...traps.flatMap((t) => t.pieces),
    // over the rim: a long way down
    cliff([{ x: LIP + 34, y: 40 }, { x: LIP + 34, y: 810 }], -120, 10),
  ],
  walls: [],
  posts: [
    ...hoodoos([[-140, 200, 36], [-150, 480, 42], [-120, 750, 30]]),
    ...junipers([{ x: -110, y: 40 }, { x: -120, y: 720 }], 30, 'ri-l', 1),
    // a few twisted ones clinging to the lip
    { x: LIP - 4, y: 220, r: 2.4, h: 7, soft: true, look: 'cactus' },
    { x: LIP - 4, y: 520, r: 2.4, h: 6, soft: true, look: 'cactus' },
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'jeeproad', poly: band(ROAD.slice(1), 5) }],
  secret: { name: 'The Jeep Road', zone: 'jeeproad', hint: 'The old road up the left is packed hard. Land a drive on it and it runs on, safe from the rim.' },
  flyover: [
    { x: 0, y: -64 },
    { x: 0, y: 380 },
    { x: -6, y: 600 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 22, y: -52, rot: 0 },
    { kind: 'trailsign', x: -20, y: -28, rot: 0, label: 'strenuous' },
    { kind: 'jeep', x: -84, y: 290, rot: 0.1 },
    { kind: 'overlook', x: 60, y: 20, rot: -1.571 },
  ],
};
