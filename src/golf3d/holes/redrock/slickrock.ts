// Hole 1, Slickrock (par 4, 455 yd as shown), the easy trail: the opener. Off a tee on the lip of the mesa, 50 ft
// down to a fairway laid along the canyon floor, with bare slickrock and its hoodoos out left and a dry wash cutting
// across short of the landing. The ground rises on the right, so a drive feeds left, toward the rock.
// The play: a driver down the middle (the upslope stops it), then a short iron to a broad green.
// The bail-out: right. The scrub there is kinder than the rock and the bunker on the left.
// The secret: the Wash. A little dry wash comes down off the bench right of the fairway and runs, worn smooth, all the
// way to the front of the green. From the end of the fairway, a low runner into it follows it home.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { slope } from '../atlantic/common';
import { DESERT_TURF, hoodoos, junipers, profile } from './common';

const TOP = 60;
const BASE = 15.3;
// 22 by 19 (Dec 3, the Greenkeeper): was 25 by 22; members one-putt most greens
const GREEN = { x: 14, y: 620, rx: 22, ry: 19 };
// the wash: off the bench on the right, down to the front of the green
const WASH: V2[] = [
  { x: 112, y: 428 },
  { x: 98, y: 468 },
  { x: 80, y: 508 },
  { x: 60, y: 546 },
  { x: 40, y: 578 },
  { x: 26, y: 598 },
];
const traps = [greenside(GREEN, -22, 630, 9, 7, 2, 3.2, 0.3), greenside(GREEN, 20, 656, 11, 6, 3, 3.2, 0)];
const left = bunker(-44, 450, 10, 22, 5, 2.2, 0.1);
const right = bunker(40, 500, 9, 18, 6, 2.2, -0.1);

export const slickrock: Hole = {
  id: 'slickrock',
  name: 'Slickrock',
  par: 4,
  theme: 'canyon',
  tour: true,
  turf: DESERT_TURF,
  windByHeight: true,
  gusts: true,
  chipDrop: 0.7,
  greenFirm: 0.46, // a step firmer (Dec 10, the Greenkeeper: members putt 1.17 a hole)
  yards: 455,
  blurb: 'Easy trail. Off the mesa, 50 feet down to the canyon floor. The ground feeds left toward the slickrock.',
  teeTip: 'Driver down the middle, a touch right. Then a short iron.',
  tee: { x: 0, y: -50 },
  cup: { x: 14, y: 622 },
  pins: [{ x: 14, y: 622 }, { x: 0, y: 612 }, { x: 28, y: 630 }, { x: 10, y: 634 }],
  aim: 0.0,
  bounds: { x0: -160, y0: -100, x1: 180, y1: 760 },
  border: [
    { x: -156, y: -96 },
    { x: 176, y: -96 },
    { x: 176, y: 756 },
    { x: -156, y: 756 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -64, 14, -36), surface: 'fairway' },
    // bare slickrock out left, all the way down
    { poly: blob(-120, 360, 40, 300, 2, 0.12), surface: 'rock' },
    // the landing: 70 ft across, on the upslope
    { poly: blob(-2, 460, 35, 100, 1, 0.05), surface: 'fairway' },
    { poly: blob(10, 556, 30, 34, 2, 0.06), surface: 'fairway' },
    // the dry wash across the front of the landing: soft red sand
    { poly: band([{ x: -150, y: 190 }, { x: -40, y: 176 }, { x: 60, y: 196 }, { x: 170, y: 184 }], 9), surface: 'sand' },
    { poly: band(WASH, 3.5), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    left.region,
    right.region,
    ...traps.map((t) => t.region),
  ],
  water: [],
  terrain: [
    ...profile(-160, 180, [
      [-100, TOP],
      [24, TOP],
      [130, 12],
      [250, 6],
      // the upslope the drive lands on
      [380, 10],
      [520, 15],
      [660, 15.6],
      [760, 17],
    ]),
    { kind: 'disc', x: 0, y: -50, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the bench on the right: the ground rises off it, so the fairway tips left
    { kind: 'hill', x: 190, y: 440, r: 170, h: 16 },
    // the wash, worn a little into the ground
    { kind: 'channel', pts: WASH, width: 9, depth: 1.4 },
    { kind: 'channel', pts: [{ x: -150, y: 190 }, { x: -40, y: 176 }, { x: 60, y: 196 }, { x: 170, y: 184 }], width: 20, depth: 2 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.5, -0.9], 2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...left.pieces,
    ...right.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...hoodoos([[-96, 220, 34], [-110, 300, 42], [-84, 500, 30], [-120, 600, 46], [-70, 700, 28], [120, 700, 32]]),
    ...junipers([{ x: 110, y: 60 }, { x: 140, y: 660 }], 34, 's-r', -1),
    ...junipers([{ x: -40, y: -30 }, { x: -140, y: 20 }], 24, 's-t', 1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'wash', poly: band(WASH.slice(1), 3.5) }],
  secret: { name: 'The Wash', zone: 'wash', hint: 'A little dry wash runs off the bench on the right all the way to the front of the green. Get a low one rolling in it.' },
  flyover: [
    { x: 0, y: -74 },
    { x: 0, y: 420 },
    { x: 10, y: 550 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -50 },
    { kind: 'sign', x: 22, y: -62, rot: 0 },
    { kind: 'trailsign', x: -20, y: -38, rot: 0, label: 'easy' },
    // the trading post behind the tee, its jeep out front
    { kind: 'tradingpost', x: 70, y: -34, rot: 0.2 },
    { kind: 'jeep', x: 110, y: -10, rot: 1.2 },
    { kind: 'cairn', x: 124, y: 420 },
    { kind: 'rock', x: -60, y: 260, scale: 4 },
  ],
};
