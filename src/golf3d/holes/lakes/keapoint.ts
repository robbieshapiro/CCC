// Hole 2, Motukokako, the Hole in the Rock (par 3, 180 yd as shown). From one island across the channel to a green on
// another, a deep bunker across its front and cliffs all round. The great rock with the hole through it stands behind,
// and the boats go through.
// The green (Dec 23): two shelves, side by side, the right one a step up.
// Tighter since Dec 26 (Robbie: -14 in practice): pins by the edges, sand behind as well as in front.
// The bold line: a full long iron, all carry, onto the pin's shelf.
// The safe line: the islet short right, then a pitch across the green.
// The secret: the Boat Ramp. A mown strip runs from the islet down over the rocks to the front-right of the green. Land
// a low iron on it and it runs on to the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, bush, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 22;
const TURF = 11;
const GREEN = { x: 2, y: 290, rx: 16, ry: 13 };
const BOUNDS = { x0: -200, y0: -76, x1: 200, y1: 400 };
const LAND = isles(BOUNDS, [
  { pts: [[-26, 12], [0, 36]], w: 40, h: TOP },
  { pts: [[-3, 284], [7, 295]], w: 25, h: TURF },
  // the islet short right, for the safe shot
  { pts: [[68, 146], [64, 200]], w: 26, h: 12.5 },
  { pts: [[-140, 150], [-130, 200]], w: 30, h: 24 },
]);
// the boat ramp's strip, off the islet and down to the green
const RAMP: V2[] = [
  { x: 68, y: 132 },
  { x: 60, y: 190 },
  { x: 28, y: 268 },
];
const traps = [greenside(GREEN, -2, 272.5, 11, 4, 3, 4.2, 0.1), greenside(GREEN, -2, 308, 11, 3.5, 5, 3.4, 0.05)];

export const keapoint: Hole = {
  id: 'keapoint',
  name: 'Motukōkako',
  par: 3,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.6,
  noCart: true,
  yards: 180,
  blurb: 'The Hole in the Rock. Over the channel to a green in two shelves on its own island, sand front and back, cliffs all round.',
  teeTip: 'A full long iron at the pin\'s shelf. Or play the islet short right and pitch it close.',
  tee: { x: 0, y: 46 },
  cup: pinsOn(GREEN, [[-10, -5]])[0],
  pins: pinsOn(GREEN, [[-10, -5], [-9, 6], [11, -4], [10, 6]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, 32, 14, 60), surface: 'fairway' },
    { poly: blob(66, 172, 18, 38, 1, 0.06), surface: 'fairway' },
    { poly: band(RAMP, 10), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drop: { x: 64, y: 172 },
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 46, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    { kind: 'embankment', pts: RAMP, h: [12.6, 12.4, 11.6], width: 12, edge: 7 },
    ...shelfGreen(GREEN, TURF + 0.65, [0.3, -0.9], 1.7, [[2, -36, 40, 36, 0.8]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...bush([[-135, 176, 28], [66, 176, 22], [-32, 20, 30]], 20, 'keapoint', [{ pts: RAMP, half: 11 }, { pts: [{ x: 0, y: 46 }, GREEN], half: 22 }], 5),
    ...pohutukawas([[-44, 32, 24], [88, 200, 20], [-27, 302, 18], [28, 306, 18]]),
    ...stacks([[-86, 130, 30], [120, 250, 44], [-90, 320, 38]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'boatramp', poly: band(RAMP, 10) }],
  secret: { name: 'The Boat Ramp', zone: 'boatramp', hint: 'A mown strip runs from the islet on the right down to the front of the green. A low iron landed on it runs on.' },
  flyover: [
    { x: 0, y: 28 },
    { x: 0, y: 150 },
    { x: 4, y: 210 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 46 },
    { kind: 'sign', x: 22, y: 34, rot: 0 },
    { kind: 'kiwisign', x: -30, y: 58, rot: 0.3 },
    { kind: 'holeinrock', x: 40, y: 640, rot: 0, scale: 1 },
    { kind: 'penguins', x: 72, y: 122, rot: 0.6 },
    { kind: 'kayak', x: -90, y: 230, rot: 1.2 },
    { kind: 'dolphins', x: -110, y: 80, rot: 0.4 },
    { kind: 'yacht', x: -260, y: 460, rot: 0.2, color: '#2b6cd4' },
  ],
};
