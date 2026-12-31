import { swellAt } from './contour';
import type { Hole, Piece, Surface, V2, Water } from './types';

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

function segDist(p: V2, a: V2, b: V2) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (abx * abx + aby * aby || 1)));
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
}

// value + weight for one piece at (x, y)
function piece(p: Piece, x: number, y: number): [number, number] {
  switch (p.kind) {
    case 'swell':
      return [swellAt(p.of, x, y), 1];
    case 'tilt':
      return [p.gx * x + p.gy * y, 1];
    case 'lean':
      return [(p.gx * (x - p.x) + p.gy * (y - p.y)) * smooth((p.r - Math.hypot(x - p.x, y - p.y)) / p.edge), 1];
    case 'shelf': {
      const u = x - p.x;
      const v = y - p.y;
      // the edge wanders like a mown tier, never a ruled line, and multiplying the two ways rounds the corners
      const a = u + 2.6 * Math.sin(v * 0.15 + p.x);
      const b = v + 2.6 * Math.sin(u * 0.13 + p.y);
      const up = smooth(Math.min(a - p.x0, p.x1 - a) / p.bank) * smooth(Math.min(b - p.y0, p.y1 - b) / p.bank);
      return [p.h * up * smooth((p.r - Math.hypot(u, v)) / p.edge), 1];
    }
    case 'hill': {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d >= p.r) return [0, 0];
      const w = 0.5 * (1 + Math.cos((Math.PI * d) / p.r));
      return p.op === 'set' ? [p.h, w] : [p.h * w, 1];
    }
    case 'box': {
      const inside = Math.min(x - p.x0, p.x1 - x, y - p.y0, p.y1 - y);
      const w = smooth(inside / p.edge);
      return p.op === 'set' ? [p.h, w] : [p.h * w, 1];
    }
    case 'disc': {
      const w = smooth((p.r - Math.hypot(x - p.x, y - p.y)) / p.edge);
      return p.op === 'set' ? [p.h, w] : [p.h * w, 1];
    }
    case 'ramp': {
      // half-open, so a ramp that starts where another ends never counts twice on the line between them
      if (x < p.x0 || x >= p.x1 || y < p.y0 || y >= p.y1) return [0, 0];
      let t = p.axis === 'y' ? (y - p.y0) / (p.y1 - p.y0) : (x - p.x0) / (p.x1 - p.x0);
      if (p.steps) {
        // stairs: flat treads with short steep risers
        const s = t * p.steps;
        const i = Math.floor(s);
        t = (i + smooth((s - i - 0.8) / 0.2)) / p.steps;
      }
      const v = p.h0 + (p.h1 - p.h0) * t;
      return [v, 1];
    }
    case 'embankment': {
      let best = Infinity;
      let at = 0;
      for (let i = 0; i < p.pts.length - 1; i++) {
        const a = p.pts[i];
        const b = p.pts[i + 1];
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / (abx * abx + aby * aby || 1)));
        const d = Math.hypot(x - (a.x + abx * t), y - (a.y + aby * t));
        if (d < best) {
          best = d;
          at = p.h[i] + (p.h[i + 1] - p.h[i]) * t;
        }
      }
      const wide = p.width + (p.wobble ? (p.wobble * (Math.sin(x * 0.071 + y * 0.023) + Math.sin(y * 0.093 - x * 0.031 + 1.3))) / 2 : 0);
      const w = smooth((wide + p.edge - best) / p.edge);
      return [at, w];
    }
    case 'pond': {
      if (!inPoly({ x, y }, p.poly)) return [0, 0];
      let d = Infinity;
      for (let i = 0; i < p.poly.length; i++) d = Math.min(d, segDist({ x, y }, p.poly[i], p.poly[(i + 1) % p.poly.length]));
      return [p.h, smooth(Math.min(1, d / p.edge))];
    }
    case 'channel': {
      let d = Infinity;
      let along = 0; // how far along the line the nearest point is
      let run = 0;
      for (let i = 0; i < p.pts.length - 1; i++) {
        const a = p.pts[i];
        const b = p.pts[i + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const di = segDist({ x, y }, a, b);
        if (di < d) {
          d = di;
          const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (len * len || 1)));
          along = run + t * len;
        }
        run += len;
      }
      if (d >= p.width) return [0, 0];
      const k = d / p.width;
      // a tapered groove runs out to nothing at its far end, so a ball rolls straight out of it
      const fade = p.taper ? Math.min(1, (run - along) / p.taper) : 1;
      return [-p.depth * (1 - k * k) * fade, 1];
    }
  }
}

// A baked copy of a hole's heightfield, for the headless checks: bilinear on a fine grid, many times quicker
// than summing the pieces. The game never bakes, so it always plays on the exact surface.
type Baked = { x0: number; y0: number; cell: number; nx: number; ny: number; z: Float32Array };
const baked = new WeakMap<Piece[], Baked>();

export function bake(h: Hole, cell = 0.5) {
  if (baked.has(h.terrain)) return;
  const { x0, y0, x1, y1 } = h.bounds;
  const nx = Math.ceil((x1 - x0) / cell) + 2;
  const ny = Math.ceil((y1 - y0) / cell) + 2;
  const z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = exactHeight(h, x0 + i * cell, y0 + j * cell);
  baked.set(h.terrain, { x0, y0, cell, nx, ny, z });
}

export function heightAt(h: Hole, x: number, y: number): number {
  const b = baked.get(h.terrain);
  if (b) {
    const fx = (x - b.x0) / b.cell;
    const fy = (y - b.y0) / b.cell;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    if (i >= 0 && j >= 0 && i < b.nx - 1 && j < b.ny - 1) {
      const u = fx - i;
      const v = fy - j;
      const k = j * b.nx + i;
      const top = b.z[k] + (b.z[k + 1] - b.z[k]) * u;
      const bot = b.z[k + b.nx] + (b.z[k + b.nx + 1] - b.z[k + b.nx]) * u;
      return top + (bot - top) * v;
    }
  }
  return exactHeight(h, x, y);
}

// Which pieces can touch a point (Dec 27: a hole can have a hundred, and only a few are ever near the ball). The ground
// is cut into squares, each with its own short list, in the hole's own order. A piece that isn't on the list would have
// added nothing there, so heights come out exactly the same, many times quicker.
type Index = { n: number; x0: number; y0: number; nx: number; ny: number; cells: Piece[][]; open: Piece[] };
const SQUARE = 24;
const indexed = new WeakMap<Piece[], Index>();
function reachOf(p: Piece): [number, number, number, number] | null {
  switch (p.kind) {
    case 'swell':
    case 'tilt':
      return null; // everywhere
    case 'lean':
    case 'shelf':
    case 'hill':
    case 'disc':
      return [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r];
    case 'box':
    case 'ramp':
      return [p.x0, p.y0, p.x1, p.y1];
    case 'pond':
      return [Math.min(...p.poly.map((q) => q.x)), Math.min(...p.poly.map((q) => q.y)), Math.max(...p.poly.map((q) => q.x)), Math.max(...p.poly.map((q) => q.y))];
    case 'embankment':
    case 'channel': {
      const w = p.kind === 'channel' ? p.width : p.width + Math.abs(p.wobble ?? 0) + p.edge;
      const xs = p.pts.map((q) => q.x);
      const ys = p.pts.map((q) => q.y);
      return [Math.min(...xs) - w, Math.min(...ys) - w, Math.max(...xs) + w, Math.max(...ys) + w];
    }
  }
}
function indexOf(t: Piece[]): Index {
  const had = indexed.get(t);
  if (had && had.n === t.length) return had;
  const reach = t.map((p) => {
    const r = reachOf(p);
    return r && ([r[0] - 1, r[1] - 1, r[2] + 1, r[3] + 1] as const);
  });
  const some = reach.filter((r) => r !== null);
  const x0 = Math.min(0, ...some.map((r) => r[0]));
  const y0 = Math.min(0, ...some.map((r) => r[1]));
  const nx = Math.floor((Math.max(1, ...some.map((r) => r[2])) - x0) / SQUARE) + 1;
  const ny = Math.floor((Math.max(1, ...some.map((r) => r[3])) - y0) / SQUARE) + 1;
  const cells: Piece[][] = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const cx = x0 + i * SQUARE;
      const cy = y0 + j * SQUARE;
      cells.push(t.filter((_, k) => { const r = reach[k]; return !r || (r[0] <= cx + SQUARE && r[2] >= cx && r[1] <= cy + SQUARE && r[3] >= cy); }));
    }
  const made = { n: t.length, x0, y0, nx, ny, cells, open: t.filter((_, k) => !reach[k]) };
  indexed.set(t, made);
  return made;
}

export function exactHeight(h: Hole, x: number, y: number): number {
  const at = indexOf(h.terrain);
  const i = Math.floor((x - at.x0) / SQUARE);
  const j = Math.floor((y - at.y0) / SQUARE);
  const near = i >= 0 && j >= 0 && i < at.nx && j < at.ny ? at.cells[j * at.nx + i] : at.open;
  let z = 0;
  for (const p of near) {
    const [v, w] = piece(p, x, y);
    if (!w) continue;
    if (p.kind === 'embankment' || (p.kind !== 'tilt' && p.kind !== 'swell' && p.kind !== 'channel' && p.op === 'set')) z += (v - z) * w;
    else z += v;
  }
  return z;
}

export function gradAt(h: Hole, x: number, y: number): V2 {
  const e = 0.15;
  return { x: (heightAt(h, x + e, y) - heightAt(h, x - e, y)) / (2 * e), y: (heightAt(h, x, y + e) - heightAt(h, x, y - e)) / (2 * e) };
}

// a shape's outer box, kept, so a point well outside it costs one look instead of a walk round every corner
type Box = { n: number; x0: number; y0: number; x1: number; y1: number };
const boxes = new WeakMap<V2[], Box>();
function boxOf(poly: V2[]): Box {
  const b: Box = { n: poly.length, x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const q of poly) {
    b.x0 = Math.min(b.x0, q.x - 1e-3);
    b.y0 = Math.min(b.y0, q.y - 1e-3);
    b.x1 = Math.max(b.x1, q.x + 1e-3);
    b.y1 = Math.max(b.y1, q.y + 1e-3);
  }
  boxes.set(poly, b);
  return b;
}
export function inPoly(p: V2, poly: V2[]): boolean {
  if (poly.length > 8) {
    let b = boxes.get(poly);
    if (!b || b.n !== poly.length) b = boxOf(poly);
    if (p.x < b.x0 || p.x > b.x1 || p.y < b.y0 || p.y > b.y1) return false;
  }
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

// Where a lake's surface sits at time t on the hole clock: tides come in and out, lava swells and settles.
export const levelOf = (w: Water, t = 0) => (w.tide ? w.level + w.tide.amp * Math.sin((2 * Math.PI * t) / w.tide.period) : w.level);

// Wet means under the surface you can see: islands, banks and bridges are dry by their height, not by a list.
export function isWater(h: Hole, p: V2, t = 0): boolean {
  return !!wetIn(h, p, t);
}

// The lake (or sea, or lava) a point is under, if any.
export function wetIn(h: Hole, p: V2, t = 0): Water | undefined {
  if (!h.water.length) return undefined;
  return wetUnder(h, p, heightAt(h, p.x, p.y), t);
}
// the same, with the ground's height already in hand
export function wetUnder(h: Hole, p: V2, g: number, t = 0): Water | undefined {
  return h.water.find((w) => g < levelOf(w, t) - 0.25 && inPoly(p, w.poly));
}

export function surfaceAt(h: Hole, p: V2): Surface {
  for (let i = h.regions.length - 1; i >= 0; i--) if (inPoly(p, h.regions[i].poly)) return h.regions[i].surface;
  return h.base;
}

// shape helpers for hole files
export const rect = (x0: number, y0: number, x1: number, y1: number): V2[] => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];
export const circle = (cx: number, cy: number, r: number, n = 24): V2[] =>
  Array.from({ length: n }, (_, i) => ({ x: cx + Math.cos((i / n) * Math.PI * 2) * r, y: cy + Math.sin((i / n) * Math.PI * 2) * r }));
export const band = (pts: V2[], width: number): V2[] => {
  // polygon around a polyline, for paths
  const left: V2[] = [];
  const right: V2[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    left.push({ x: p.x - (dy / l) * width, y: p.y + (dx / l) * width });
    right.push({ x: p.x + (dy / l) * width, y: p.y - (dx / l) * width });
  });
  return [...left, ...right.reverse()];
};
// a lumpy oval, for greens, fairways and islands that shouldn't look drawn with a compass
export const blob = (cx: number, cy: number, rx: number, ry: number, seed = 0, wobble = 0.1, n = 40): V2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wobble * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2.3) * 0.4);
    return { x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k };
  });
