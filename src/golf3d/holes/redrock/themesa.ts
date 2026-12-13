// Hole 5, The Mesa (par 3, 175 yd as shown), a strenuous trail made friendlier (Dec 13, Robbie: easier, downhill
// instead of up, a touch shorter, the mesa ringed by the river). From a tee on the canyon rim, 30 ft down onto a lone
// flat-topped mesa with the river looping right round its foot. The top is wide and the green big and soft, so a
// ball that lands on the mesa stays on it; only a miss off the edge finds the river.
// The play: a mid iron, a club less for the drop, at the middle of the mesa.
// The bail-out: anywhere on the mesa top. Short, long or wide is the river.
// The secret: the Kicker. The bare rock on the mesa's left shoulder tilts toward the green. Land one there and it
// kicks down onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { slope } from '../atlantic/common';
import { DESERT_TURF, hoodoos, junipers, profile } from './common';

const RIM = 70; // the tee, up on the canyon rim
const FLOOR = 18; // the canyon floor
const TOP = 40; // the mesa's flat top
const RIVER_LEVEL = FLOOR - 3;
const MESA = { x: 0, y: 222, r: 62 };
const GREEN = { x: 0, y: 224, rx: 30, ry: 25 };
// the kicker: tilted rock on the mesa's left shoulder
const KICK = { x: -42, y: 220, rx: 13, ry: 22 };
// the river, looping round the foot of the mesa
const LOOP: V2[] = [];
for (let k = 0; k <= 36; k++) {
  const a = (k / 36) * Math.PI * 2;
  LOOP.push({ x: MESA.x + Math.cos(a) * (MESA.r + 22), y: MESA.y + Math.sin(a) * (MESA.r + 22) });
}
const traps = [greenside(GREEN, 32, 214, 7, 6, 2, 3.0, 0.4), greenside(GREEN, -6, 252, 10, 5, 3, 3.0, 0)];

export const themesa: Hole = {
  id: 'themesa',
  name: 'The Mesa',
  par: 3,
  theme: 'canyon',
  tour: true,
  turf: DESERT_TURF,
  windByHeight: true,
  gusts: true,
  chipDrop: 0.7,
  greenFirm: 0.1, // softer (Dec 13): a shot onto the green stays there
  noCart: true,
  yards: 175,
  blurb: 'Strenuous trail. Down off the rim onto a lone mesa, the river looping round its foot. Land it on the top and it stays.',
  teeTip: 'A club less for the drop. Anywhere on the mesa is safe; off it is the river.',
  tee: { x: 0, y: 0 },
  cup: { x: 0, y: 226 },
  pins: [{ x: 0, y: 226 }, { x: -12, y: 218 }, { x: 13, y: 232 }, { x: -4, y: 238 }],
  aim: 0,
  bounds: { x0: -170, y0: -50, x1: 150, y1: 380 },
  border: [
    { x: -166, y: -46 },
    { x: 146, y: -46 },
    { x: 146, y: 376 },
    { x: -166, y: 376 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the mesa's flat top: closely mown, the green on it
    { poly: blob(MESA.x, MESA.y, MESA.r - 4, MESA.r - 4, 3, 0.05), surface: 'fairway' },
    { poly: blob(KICK.x, KICK.y, KICK.rx, KICK.ry, 2, 0.08), surface: 'rock' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    // the river's sandy banks
    { poly: band(LOOP, 40), surface: 'sand' },
    ...traps.map((t) => t.region),
  ],
  water: [{ poly: band(LOOP, 26), level: RIVER_LEVEL, look: 'lake' }],
  terrain: [
    // down off the rim to the canyon floor
    ...profile(-170, 150, [
      [-50, RIM],
      [30, RIM],
      [100, FLOOR],
      [380, FLOOR],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: RIM + 1, edge: 8, op: 'set' },
    // the mesa: a flat top with steep sides
    { kind: 'disc', x: MESA.x, y: MESA.y, r: MESA.r, h: TOP, edge: 10, op: 'set' },
    // the river cut round its foot
    { kind: 'channel', pts: LOOP, width: 30, depth: 6 },
    // the kicker rises on the left shoulder, tilted toward the green
    { kind: 'hill', x: KICK.x - 14, y: KICK.y, r: 22, h: 4 },
    ...greenComplex(GREEN, TOP + 0.4, { lift: 0.2, edge: 12, tilt: slope(GREEN, 12, [0.5, -0.9], 1.2), rolls: [[-10, -6, 10, 0.25], [11, 7, 9, -0.2]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...hoodoos([[-130, 230, 40], [-110, 330, 30], [110, 60, 36], [-135, 120, 28], [120, 300, 34]]),
    ...junipers([{ x: -60, y: -30 }, { x: -150, y: 60 }], 22, 'me-t', 1),
    ...junipers([{ x: 30, y: 40 }, { x: 100, y: 120 }], 24, 'me-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'kicker', poly: blob(KICK.x, KICK.y, KICK.rx - 2, KICK.ry - 4, 2, 0.08) }],
  secret: { name: 'The Kicker', zone: 'kicker', hint: 'The bare rock left of the green tilts toward it. Land one there and it kicks down onto the green.' },
  flyover: [
    { x: 0, y: -30 },
    { x: 0, y: 110 },
    { x: 0, y: 174 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'trailsign', x: -20, y: 12, rot: 0, label: 'strenuous' },
    { kind: 'cairn', x: 26, y: 184 },
  ],
};
