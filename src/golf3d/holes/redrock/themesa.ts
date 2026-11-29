// Hole 5, The Mesa (par 3, 200 yd as shown), a strenuous trail and the hard par 3. Up onto a lone mesa: the green
// sits on its flat top, 20 ft above the tee, open to the wind, and the mesa falls away off a cliff to the right and
// behind. Short is the rock face, and a ball that comes up short runs back down it.
// The play: a long iron to the middle, enough to carry the face, with the gusts in mind.
// The bail-out: left. The slickrock there slopes back toward the green.
// The secret: the Kicker. The bare rock left of the green is tilted toward it. Land one there and it kicks down onto
// the putting surface.
import { blob, rect } from '../../terrain';
import type { Hole } from '../../types';
import { greenComplex, greenside } from '../woods';
import { slope } from '../atlantic/common';
import { DESERT_TURF, cliff, hoodoos, junipers, profile } from './common';

const LOW = 20;
const TOP = 40;
const GREEN = { x: 0, y: 272, rx: 26, ry: 21 };
// the kicker: the tilted rock left of the green
const KICK = { x: -60, y: 270, rx: 22, ry: 30 };
// the cliff lips, right and behind
const RIGHT = 50;
const BACK = 316;
const traps = [greenside(GREEN, 30, 250, 8, 7, 2, 3.2, 0.4), greenside(GREEN, -6, 300, 12, 6, 3, 3.2, 0), greenside(GREEN, -8, 244, 10, 5, 4, 3.4, 0)];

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
  greenFirm: 0.45,
  noCart: true,
  yards: 200,
  blurb: 'Strenuous trail. Up onto a lone mesa in the wind. Short runs back down the face; right and long are off the cliff.',
  teeTip: 'A full iron, maybe more into the wind. Miss it left, never right.',
  tee: { x: 0, y: 0 },
  cup: { x: 0, y: 274 },
  pins: [{ x: 0, y: 274 }, { x: -14, y: 266 }, { x: 14, y: 280 }, { x: -4, y: 286 }],
  aim: 0,
  bounds: { x0: -170, y0: -50, x1: 130, y1: 400 },
  border: [
    { x: -166, y: -46 },
    { x: 126, y: -46 },
    { x: 126, y: 150 },
    { x: RIGHT, y: 196 },
    { x: RIGHT, y: BACK },
    { x: -166, y: BACK },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the face of the mesa: bare rock
    { poly: rect(-166, 160, RIGHT, 218), surface: 'rock' },
    { poly: blob(KICK.x, KICK.y, KICK.rx, KICK.ry, 2, 0.08), surface: 'rock' },
    // the lips of the cliffs
    { poly: rect(RIGHT - 8, 196, RIGHT + 2, BACK), surface: 'rock' },
    { poly: rect(-166, BACK - 8, RIGHT, BACK + 2), surface: 'rock' },
    // a little apron below the face, for the short miss
    { poly: blob(0, 130, 34, 24, 3, 0.08), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [],
  terrain: [
    ...profile(-170, 130, [
      [-50, LOW],
      [140, LOW - 4],
      // the face
      [214, TOP],
      [400, TOP + 1],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: LOW + 1, edge: 8, op: 'set' },
    // the kicker rises left of the green
    { kind: 'hill', x: KICK.x - 18, y: KICK.y, r: 40, h: 9 },
    ...greenComplex(GREEN, TOP + 0.6, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.5, -0.9], 1.9), rolls: [[-10, -6, 10, 0.35], [11, 7, 9, -0.3]] }),
    ...traps.flatMap((t) => t.pieces),
    // the cliffs off the right and the back of the mesa
    cliff([{ x: RIGHT + 34, y: 150 }, { x: RIGHT + 34, y: BACK + 80 }], -40),
    cliff([{ x: -180, y: BACK + 34 }, { x: RIGHT + 60, y: BACK + 34 }], -40),
  ],
  walls: [],
  posts: [
    ...hoodoos([[-120, 230, 40], [-100, 320, 30], [96, 60, 36], [-130, 120, 28]]),
    ...junipers([{ x: -60, y: -30 }, { x: -150, y: 60 }], 22, 'me-t', 1),
    ...junipers([{ x: 30, y: 40 }, { x: 100, y: 120 }], 24, 'me-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'kicker', poly: blob(KICK.x, KICK.y, KICK.rx - 2, KICK.ry - 4, 2, 0.08) }],
  secret: { name: 'The Kicker', zone: 'kicker', hint: 'The bare rock left of the green tilts toward it. Land one there and it kicks down onto the green.' },
  flyover: [
    { x: 0, y: -30 },
    { x: 0, y: 120 },
    { x: 0, y: 220 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'trailsign', x: -20, y: 12, rot: 0, label: 'strenuous' },
    { kind: 'cairn', x: -40, y: 236 },
  ],
};
