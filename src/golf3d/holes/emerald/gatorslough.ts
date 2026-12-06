// Hole 2, Gator Slough (par 5, 670 yd as shown), the hard one and a dogleg left. Off a tee on an old oak ridge, down
// to a fairway that runs up the right of a cypress slough, then turns left round the head of it to a green tucked in
// the live oaks beyond. The ground leans off the pine flats on the right, toward the black water.
// The play: a driver down the right half, a wood round the corner along the top of the slough, and a wedge in.
// The bail-out: right, always. Left is the slough and its gators.
// The secret: the Tram Road. An old logging tram once crossed the slough on a raised bed; the bed is still there, packed
// hard, from the landing straight across the water toward the green. Land a second shot on it and it runs on, dry,
// for a short iron in.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { GULF_TURF, cypresses, oaks, palms, profile, slope } from './common';

const TOP = 14;
const FLOOR = 8;
const GREEN = { x: -240, y: 836, rx: 22, ry: 19 };
// the tram road's bed, across the slough from the landing toward the green
const TRAM: V2[] = [
  { x: -34, y: 470 },
  { x: -90, y: 560 },
  { x: -150, y: 650 },
  { x: -196, y: 724 },
];
// the second fairway, round the head of the slough
const BEND: V2[] = [
  { x: 14, y: 520 },
  { x: 0, y: 640 },
  { x: -60, y: 724 },
  { x: -150, y: 776 },
];
const traps = [greenside(GREEN, -276, 846, 8, 10, 2, 3.2, 0), greenside(GREEN, -228, 870, 12, 6, 3, 3.2, 0.2), greenside(GREEN, -214, 806, 9, 6, 5, 3.2, -0.5)];
const fw = bunker(52, 430, 9, 18, 4, 2.2, 0.1);
const bend = bunker(40, 690, 12, 10, 7, 2.4, 0.6);

export const gatorslough: Hole = {
  id: 'gatorslough',
  name: 'Gator Slough',
  par: 5,
  theme: 'florida',
  tour: true,
  turf: GULF_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 670,
  blurb: 'The hard one. A dogleg left round a cypress slough. Everything leans toward the black water, and the gators know it.',
  teeTip: 'Driver down the right half. Then a wood round the corner, not over it.',
  tee: { x: 0, y: 0 },
  cup: { x: -240, y: 838 },
  pins: [{ x: -240, y: 838 }, { x: -254, y: 830 }, { x: -226, y: 844 }, { x: -244, y: 850 }],
  aim: -0.02,
  bounds: { x0: -340, y0: -60, x1: 170, y1: 940 },
  border: [
    { x: -336, y: -56 },
    { x: 166, y: -56 },
    { x: 166, y: 936 },
    { x: -336, y: 936 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the landing: 70 ft across, up the right of the slough
    { poly: blob(4, 400, 34, 150, 1, 0.05), surface: 'fairway' },
    { poly: band(BEND, 30), surface: 'fairway' },
    { poly: band(TRAM, 6), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    fw.region,
    bend.region,
    ...traps.map((t) => t.region),
  ],
  // the slough: black water in the cypress, inside the dogleg
  water: [
    { poly: blob(-142, 560, 94, 150, 5, 0.12), level: 5, look: 'lake' },
    { poly: blob(-250, 420, 60, 110, 6, 0.12), level: 5, look: 'lake' },
    // and an arm of it creeps round in front of the green
    { poly: blob(-196, 792, 28, 20, 7, 0.12), level: 5, look: 'lake' },
  ],
  terrain: [
    ...profile(-340, 170, [
      [-60, TOP],
      [30, TOP],
      [150, FLOOR],
      [940, FLOOR + 2],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the pine flats rise on the right: the fairway leans toward the slough
    { kind: 'hill', x: 210, y: 420, r: 170, h: 16 },
    // the slough, dug out
    { kind: 'disc', x: -142, y: 480, r: 84, h: -7, edge: 26, op: 'add' },
    { kind: 'disc', x: -142, y: 620, r: 84, h: -7, edge: 26, op: 'add' },
    { kind: 'disc', x: -250, y: 420, r: 60, h: -7, edge: 24, op: 'add' },
    { kind: 'disc', x: -196, y: 792, r: 30, h: -7, edge: 12, op: 'add' },
    // the tram road's bed, raised across the water
    { kind: 'embankment', pts: TRAM, h: [FLOOR + 0.4, FLOOR + 0.2, FLOOR + 0.2, FLOOR + 0.8], width: 7, edge: 6 },
    // rollers in the fairway
    { kind: 'hill', x: 10, y: 340, r: 24, h: 1.1 },
    { kind: 'hill', x: 24, y: 450, r: 22, h: 1 },
    { kind: 'hill', x: -40, y: 700, r: 26, h: 1.2 },
    ...greenComplex(GREEN, FLOOR + 2, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.6, -0.8], 2.4), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...fw.pieces,
    ...bend.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    // bald cypress standing in the slough
    ...cypresses([[-200, 470, 44], [-130, 430, 38], [-220, 600, 46], [-110, 640, 36], [-170, 700, 40], [-270, 380, 42], [-240, 500, 40]]),
    ...oaks([[-300, 880, 28], [-190, 900, 26], [-310, 760, 30], [120, 120, 26]]),
    ...palms([{ x: 110, y: 200 }, { x: 120, y: 860 }], 36, 'g-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'tram', poly: band(TRAM, 6) }],
  secret: { name: 'The Tram Road', zone: 'tram', hint: 'An old logging tram bed still crosses the slough, packed hard. Land your second on it and it runs on, dry, toward the green.' },
  flyover: [
    { x: 0, y: -24 },
    { x: 10, y: 420 },
    { x: -60, y: 700 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'gatorsign', x: -24, y: 14, rot: 0 },
    { kind: 'gator', x: -86, y: 420, rot: 1.6 },
    { kind: 'gator', x: -120, y: 700, rot: -0.6 },
    { kind: 'gator', x: -232, y: 560, rot: 2.6 },
    { kind: 'egret', x: -100, y: 500, rot: 0.6 },
    { kind: 'egret', x: -210, y: 660, rot: 2.2 },
    { kind: 'boardwalk', x: -290, y: 520, rot: 1.571, scale: 140 },
  ],
};
