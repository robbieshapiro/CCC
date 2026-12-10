// Hole 4, The Hoodoo Garden (par 4, 440 yd as shown), a strenuous trail and a dogleg right. From a tee on a red
// bench, down to an upper fairway that climbs to a crest; on the right a whole garden of hoodoos stands on bare
// rock in the corner, and the hole turns round it and falls to a green on a shelf beyond.
// The play: a driver up the left onto the upper fairway (the climb stops it), then a mid iron round the hoodoos.
// The reward: cut the corner. A full drive over the garden lands on the lower fairway beyond it and runs on toward the
// green, for a wedge. Short of that it's on the rock among the spires, and anything can happen.
// The bail-out: left. Long left of the green is the dry wash.
// The secret: the Window. Beyond the garden, the lower fairway is a strip of grass behind the spires. Find it from
// the tee and you are a wedge away.
import { band, blob, rect } from '../../terrain';
import type { Hole, Post, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { slope } from '../atlantic/common';
import { DESERT_TURF, hoodoos, junipers, profile } from './common';

const TOP = 34;
const SHELF = 12;
const GREEN = { x: 150, y: 560, rx: 25, ry: 21 };
const CREST = 470;
// the lower fairway behind the garden
const WINDOW: V2[] = [
  { x: 70, y: 430 },
  { x: 100, y: 470 },
  { x: 124, y: 510 },
];
// the garden: a field of spires on bare rock in the corner, close set and irregular
const GARDEN: Post[] = [];
for (let y = 190, row = 0; y <= 400; y += 22, row++)
  for (let x = 44 + (row % 2 ? 11 : 0); x <= 150; x += 22) {
    const k = (x * 7 + y * 3) % 23;
    if (k < 4) continue;
    GARDEN.push(...hoodoos([[x + (k % 5) - 2, y + (k % 7) - 3, 22 + k * 1.4]]));
  }
const traps = [greenside(GREEN, 120, 540, 8, 8, 2, 3.2, 0.3), greenside(GREEN, 170, 592, 10, 6, 3, 3.2, 0), greenside(GREEN, 184, 548, 6, 9, 4, 3.2, 0)];
const fw = bunker(-56, 420, 9, 18, 5, 2.2, 0);

export const hoodoogarden: Hole = {
  id: 'hoodoogarden',
  name: 'The Hoodoo Garden',
  par: 4,
  theme: 'canyon',
  tour: true,
  turf: DESERT_TURF,
  windByHeight: true,
  gusts: true,
  chipDrop: 0.7,
  greenFirm: 0.36, // a step firmer (Dec 10, the Greenkeeper: members putt 1.17 a hole)
  yards: 440,
  blurb: 'Strenuous trail. A dogleg right round a garden of hoodoos. Up the left, or carry the spires.',
  teeTip: 'Driver up the left onto the climb. A full one can carry the hoodoos on the right.',
  tee: { x: 0, y: 0 },
  cup: { x: 150, y: 563 },
  pins: [{ x: 150, y: 563 }, { x: 136, y: 552 }, { x: 164, y: 566 }, { x: 148, y: 574 }],
  aim: -0.03,
  bounds: { x0: -150, y0: -50, x1: 250, y1: 680 },
  border: [
    { x: -146, y: -46 },
    { x: 246, y: -46 },
    { x: 246, y: 676 },
    { x: -146, y: 676 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the garden's floor: bare rock
    { poly: blob(100, 300, 70, 130, 3, 0.1), surface: 'rock' },
    // the upper fairway, climbing to the crest: 66 ft across
    { poly: blob(-18, 400, 33, 90, 1, 0.05), surface: 'fairway' },
    { poly: band(WINDOW, 24), surface: 'fairway' },
    { poly: band([{ x: 20, y: 492 }, { x: 70, y: 530 }, { x: 116, y: 556 }], 20), surface: 'fairway' },
    // the dry wash long and left of the green
    { poly: band([{ x: 40, y: 640 }, { x: 140, y: 620 }, { x: 240, y: 640 }], 9), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    fw.region,
    ...traps.map((t) => t.region),
  ],
  water: [],
  terrain: [
    ...profile(-150, 250, [
      [-50, TOP],
      [24, TOP],
      [180, 10],
      [300, 8],
      // the climb to the crest
      [CREST, 22],
      // and down to the green's shelf
      [540, SHELF + 1],
      [680, SHELF],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the rock rises on the left, so the upper fairway tips right, toward the garden
    { kind: 'hill', x: -170, y: 380, r: 160, h: 20 },
    { kind: 'channel', pts: [{ x: 40, y: 640 }, { x: 140, y: 620 }, { x: 240, y: 640 }], width: 20, depth: 2 },
    ...greenComplex(GREEN, SHELF + 0.5, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.6, -0.8], 2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...fw.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [...GARDEN, ...hoodoos([[-110, 260, 40], [-120, 520, 36], [220, 420, 44]]), ...junipers([{ x: -90, y: 40 }, { x: -110, y: 600 }], 30, 'hg-l', 1)],
  movers: [],
  pushes: [],
  zones: [{ id: 'window', poly: band(WINDOW, 24) }],
  secret: { name: 'The Window', zone: 'window', hint: 'Behind the hoodoos a strip of fairway runs down to the green. A full drive over the spires finds it.' },
  flyover: [
    { x: 0, y: -24 },
    { x: -10, y: 380 },
    { x: 80, y: 500 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'trailsign', x: -20, y: 12, rot: 0, label: 'strenuous' },
    { kind: 'cairn', x: -60, y: 300 },
    { kind: 'cairn', x: 200, y: 480 },
  ],
};
