// The lie of the land (Dec 23, Robbie: undulation on the fairways and greens, in looks and in play). Every hole on real
// flight gets it, laid over the shapes its own file gives it: long swells and hollows down the fairways and through the
// rough, and soft contours on the greens on top of their tilt and rolls. It dies away to nothing where a hole's own
// shape has to hold: the tee, the water's edge, bridges, rock and paving, walls, the secret tracks and the grounds' edge.
import { exactHeight, inPoly, levelOf, surfaceAt } from './terrain';
import type { Hole, V2 } from './types';

const LAND = 1.45; // ft: how far the swells rise and fall at most (about 3 ft either way as shown)
const GREEN = 0.26; // and the greens' own (0.1 until Dec 26: more to read in every putt)
const CELL = 4;
const FADE = 26; // ft for the swells to come up to their full height away from anything they leave alone

type Mask = { x0: number; y0: number; nx: number; ny: number; land: Float32Array; green: Float32Array; seed: number };
const masks = new WeakMap<Hole, Mask>();
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

function maskOf(h: Hole): Mask {
  let m = masks.get(h);
  if (m) return m;
  const { x0, y0, x1, y1 } = h.bounds;
  const nx = Math.ceil((x1 - x0) / CELL) + 2;
  const ny = Math.ceil((y1 - y0) / CELL) + 2;
  // how far each cell is from the nearest thing the land leaves alone, and how far from a green
  const keep = new Float32Array(nx * ny).fill(1e6);
  const off = new Float32Array(nx * ny).fill(1e6);
  const inGreen = new Uint8Array(nx * ny);
  const still = new Set(['wood', 'stone', 'path', 'rock', 'cinder']);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const p = { x: x0 + i * CELL, y: y0 + j * CELL };
      const k = j * nx + i;
      const s = surfaceAt(h, p);
      if (s === 'green') off[k] = inGreen[k] = 1;
      const z = h.water.length ? exactHeight(h, p.x, p.y) : 0;
      if (
        i < 2 || j < 2 || i > nx - 4 || j > ny - 4 ||
        still.has(s) ||
        Math.hypot(p.x - h.tee.x, p.y - h.tee.y) < 20 ||
        h.water.some((w) => z < levelOf(w) + (w.tide?.amp ?? 0) + 1.2 && inPoly(p, w.poly)) ||
        h.zones.some((q) => inPoly(p, q.poly)) ||
        h.walls.some((w) => near(p, w.a, w.b) < 6)
      )
        keep[k] = 0;
      if (inGreen[k]) off[k] = 0;
    }
  spread(keep, nx, ny);
  spread(off, nx, ny);
  const land = new Float32Array(nx * ny);
  const green = new Float32Array(nx * ny);
  for (let k = 0; k < land.length; k++) {
    land[k] = smooth((keep[k] - 5) / FADE) * smooth((off[k] - 9) / FADE);
    green[k] = smooth(1 - off[k] / 12) * smooth(keep[k] / 8);
  }
  let seed = 7;
  for (const c of h.id) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  masks.set(h, (m = { x0, y0, nx, ny, land, green, seed: seed / 100 }));
  return m;
}

function near(p: V2, a: V2, b: V2) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

// distances out from every zero, in two sweeps
function spread(d: Float32Array, nx: number, ny: number) {
  const diag = CELL * Math.SQRT2;
  const pull = (k: number, i: number, j: number, di: number, dj: number, c: number) => {
    const a = i + di;
    const b = j + dj;
    if (a >= 0 && b >= 0 && a < nx && b < ny && d[b * nx + a] + c < d[k]) d[k] = d[b * nx + a] + c;
  };
  for (const way of [1, -1])
    for (let q = 0; q < nx * ny; q++) {
      const k = way > 0 ? q : nx * ny - 1 - q;
      const i = k % nx;
      const j = (k - i) / nx;
      pull(k, i, j, -way, 0, CELL);
      pull(k, i, j, 0, -way, CELL);
      pull(k, i, j, -way, -way, diag);
      pull(k, i, j, way, -way, diag);
    }
}

// The height the land adds at a point
export function swellAt(h: Hole, x: number, y: number): number {
  const m = maskOf(h);
  const fx = (x - m.x0) / CELL;
  const fy = (y - m.y0) / CELL;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= m.nx - 1 || j >= m.ny - 1) return 0;
  const u = fx - i;
  const v = fy - j;
  const k = j * m.nx + i;
  const at = (a: Float32Array) => (a[k] + (a[k + 1] - a[k]) * u) * (1 - v) + (a[k + m.nx] + (a[k + m.nx + 1] - a[k + m.nx]) * u) * v;
  const land = at(m.land);
  const green = at(m.green);
  const s = m.seed;
  let z = 0;
  if (land > 0) {
    // waves of three lengths, bent by each other so no two hollows match
    const bx = x + 9 * Math.sin(y / 31 + s);
    const by = y + 11 * Math.sin(x / 37 + s * 1.7);
    z += land * LAND * (0.52 * Math.sin(by / 15.5 + bx / 41 + s) + 0.3 * Math.sin(bx / 11.5 - by / 26 + s * 2.3) + 0.18 * Math.sin(bx / 6.3 + by / 7.4 + s * 3.1));
  }
  if (green > 0) z += green * GREEN * (0.6 * Math.sin(x / 4.6 + y / 7.5 + s * 1.3) + 0.4 * Math.sin(y / 3.9 - x / 8.2 + s * 2.9));
  return z;
}

// The hole with the land laid over it
export const contoured = (h: Hole): Hole => ({ ...h, terrain: [...h.terrain, { kind: 'swell', of: h }] });
