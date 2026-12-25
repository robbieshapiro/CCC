// Caps: a crown in six stitched panels, a brim with a curve to it, and the rope across a rope cap.
import * as THREE from 'three';
import { HEAD_R, HEAD_Y, shapeOf, shared } from '../body';
import { ball, smax, smin, step, surface } from './field';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// where a cap's edge runs round the head: across the brow in front, lower at the back
const edge = (a: number) => 0.3 - 0.14 * (1 - Math.cos(a)) * 0.5;
const at = (a: number, up: number, tall: boolean) => {
  // up: 0 at the edge, 1 at the button. The skull, a little bigger, with the front panels standing up off it.
  const y0 = edge(a);
  const lat = Math.asin(Math.min(1, y0)) + (Math.PI / 2 - Math.asin(Math.min(1, y0))) * up;
  const d = shapeOf(V(Math.sin(a) * Math.cos(lat), Math.sin(lat), Math.cos(a) * Math.cos(lat)));
  const front = step(-0.2, 0.7, Math.cos(a));
  d.multiplyScalar(1.13 + (tall ? 0.05 : 0.02) * front * Math.sin(up * Math.PI));
  d.y += (tall ? 0.16 : 0.075) * Math.sin(Math.min(1, up * 1.15) * Math.PI * 0.5);
  if (d.z > 0) d.z += (tall ? 0.1 : 0.045) * front * Math.sin(Math.min(1, up * 1.6) * Math.PI) * 0.8;
  return d;
};
export const capTop = (tall: boolean) => at(0, 1, tall).y * HEAD_R + HEAD_Y;
export const capCrown = (tall: boolean) =>
  shared(`capcrown|${tall}`, () => {
    const n = 96;
    const m = 18;
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const a = (i / n) * Math.PI * 2;
        const up = j / m;
        const p = at(a, up, tall);
        // a seam up between the panels, and a band stitched round the edge
        const seam = Math.exp(-(((Math.abs((((i / n) * 6) % 1) - 0.5) - 0.5) / 0.035) ** 2)) * step(1, 0.7, up);
        const hem = j === 0 ? 0.965 : 1;
        p.multiplyScalar((1 - 0.008 * seam) * hem);
        pos.push(p.x * HEAD_R, p.y * HEAD_R + HEAD_Y, p.z * HEAD_R);
        uv.push((i / n) * 2, up);
        const c = (1 - 0.3 * seam) * (j < 2 ? 0.86 : 1);
        col.push(c, c, c);
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const q = i * (m + 1) + j;
        idx.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

export const capBrim = (flat: boolean, visor: boolean) =>
  shared(`capbrim|${flat}|${visor}`, () => {
    const n = 40;
    const m = 8;
    const wide = 1.08;
    const pos: number[] = [];
    const idx: number[] = [];
    for (const side of [0, 1])
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const a = ((i / n) * 2 - 1) * wide;
          const t = j / m;
          const p = at(a, 0.02, flat).multiplyScalar(HEAD_R * (visor ? 0.965 : 0.985));
          // out from the brow: longest in the middle, nothing at the ends, rounded at the front
          const s = a / wide;
          const out = 0.36 * (1 - Math.abs(s) ** 3.2) * t;
          const x = p.x * (1 + 0.1 * t * (1 - s * s));
          const bow = flat ? 0.02 : 0.62;
          pos.push(x, p.y + HEAD_Y - 0.005 - bow * x * x * (0.35 + 0.65 * t) - (flat ? 0.04 : 0.1) * out + (side ? -0.014 : 0.004) * (1 - 0.5 * t), p.z + out);
        }
    const k = (n + 1) * (m + 1);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const q = i * (m + 1) + j;
        const w = q + m + 1;
        idx.push(q, q + 1, w, q + 1, w + 1, w, k + q, k + w, k + q + 1, k + q + 1, k + w, k + w + 1);
        if (j === m - 1) idx.push(q + 1, k + q + 1, w + 1, w + 1, k + q + 1, k + w + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

export const capRope = () =>
  shared('caprope', () => {
    const pts = Array.from({ length: 13 }, (_, i) => {
      const p = at(((i / 12) * 2 - 1) * 1.05, 0.05, false).multiplyScalar(HEAD_R * 1.02);
      return V(p.x, p.y + HEAD_Y, p.z);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.015, 7, false);
  });

// a visor's band: round the head where a cap's edge would be, sitting over the hair
export const visorBand = () =>
  shared('visorband', () => {
    const n = 72;
    const rows: [number, number][] = [[0, 1], [0, 1.045], [0.16, 1.055], [0.16, 1]];
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const back = step(0.2, -0.8, Math.cos(a));
      for (const [up, k] of rows) {
        const p = at(a, up * (1 - 0.45 * back), false).multiplyScalar(HEAD_R * k);
        pos.push(p.x, p.y + HEAD_Y, p.z);
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) {
        const q = i * 4 + j;
        idx.push(q, q + 4, q + 1, q + 1, q + 4, q + 5);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

// set a badge on the front of a cap, square to it
export function capFront(o: THREE.Object3D, tall: boolean) {
  const p = at(0, 0.34, tall);
  const q = at(0, 0.4, tall);
  o.position.set(0, p.y * HEAD_R + HEAD_Y, p.z * HEAD_R + 0.004);
  o.rotation.x = -Math.atan2(p.z - q.z, q.y - p.y);
  return o;
}

// ---------- hats with a brim all the way round ----------

type Kind = 'cowboy' | 'straw' | 'panama' | 'fedora' | 'homburg' | 'tophat' | 'bucket' | 'tourbucket' | 'wizard';
// tall: the crown's height; top: how wide it still is up there; square: how flat its top is; crease: the dent along it;
// pinch: nipped at the front; brim: how wide; curl: turned up at the sides; dip: down in front and behind; drop: all round
type Block = { tall: number; top: number; square: number; crease: number; pinch: number; brim: number; curl: number; dip: number; drop: number };
const BLOCKS: Record<Kind, Block> = {
  cowboy: { tall: 0.5, top: 0.84, square: 5, crease: 0.13, pinch: 0.42, brim: 0.4, curl: 0.24, dip: 0.07, drop: 0 },
  straw: { tall: 0.36, top: 0.86, square: 5, crease: 0.07, pinch: 0.3, brim: 0.25, curl: 0.02, dip: 0.04, drop: 0.01 },
  panama: { tall: 0.38, top: 0.86, square: 5, crease: 0.08, pinch: 0.34, brim: 0.25, curl: 0.03, dip: 0.05, drop: 0.01 },
  fedora: { tall: 0.4, top: 0.84, square: 5, crease: 0.1, pinch: 0.42, brim: 0.19, curl: 0.04, dip: 0.05, drop: 0 },
  homburg: { tall: 0.4, top: 0.88, square: 6, crease: 0.11, pinch: 0.12, brim: 0.17, curl: 0.06, dip: 0, drop: -0.03 },
  tophat: { tall: 0.82, top: 0.95, square: 16, crease: 0, pinch: 0, brim: 0.18, curl: 0.06, dip: 0.02, drop: 0 },
  bucket: { tall: 0.36, top: 0.84, square: 5, crease: 0, pinch: 0, brim: 0.2, curl: 0, dip: 0, drop: 0.13 },
  tourbucket: { tall: 0.35, top: 0.86, square: 4, crease: 0, pinch: 0, brim: 0.15, curl: 0, dip: 0, drop: 0.1 },
  wizard: { tall: 0.1, top: 1, square: 2, crease: 0, pinch: 0, brim: 0.36, curl: 0.05, dip: 0.09, drop: 0.02 },
};
const RX = 0.388;
const RZ = 0.436;
// where a hat sits: low on the brow, a little lower behind
const sit = (z: number) => HEAD_Y + 0.135 + 0.07 * z;
const onCrown = (b: Block, a: number, f: number) => {
  const h = Math.sin(f) ** (2 / b.square);
  const r = Math.max(0, Math.cos(f)) ** (2 / b.square) * (1 - (1 - b.top) * h);
  let x = Math.sin(a) * r * RX;
  const z = Math.cos(a) * r * RZ;
  let y = h * b.tall;
  y -= b.crease * step(0.75, 1, h) * Math.exp(-((x / 0.11) ** 2)) * (1 - 0.4 * step(0.1, 0.4, -z));
  x *= 1 - b.pinch * step(0.35, 1, h) * step(0.0, 0.36, z);
  return V(x, y + sit(z), z - 0.008);
};
function grid(n: number, m: number, f: (i: number, j: number) => THREE.Vector3, g = { pos: [] as number[], uv: [] as number[], idx: [] as number[] }, flip = false) {
  const o = g.pos.length / 3;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const p = f(i / n, j / m);
      g.pos.push(p.x, p.y, p.z);
      g.uv.push((i / n) * 3, j / m);
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = o + i * (m + 1) + j;
      const w = q + m + 1;
      if (flip) g.idx.push(q, q + 1, w, q + 1, w + 1, w);
      else g.idx.push(q, w, q + 1, q + 1, w, w + 1);
    }
  return g;
}
function done(g: { pos: number[]; uv: number[]; idx: number[] }) {
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
  out.setIndex(g.idx);
  out.computeVertexNormals();
  return out;
}
export const brimmed = (kind: Kind) =>
  shared(`brimmed|${kind}`, () => {
    const b = BLOCKS[kind];
    const g = grid(64, 20, (u, t) => onCrown(b, u * Math.PI * 2, (t * Math.PI) / 2));
    const thick = 0.016;
    const brim = (u: number, t: number, under: number) => {
      const a = u * Math.PI * 2;
      const side = Math.sin(a) ** 2;
      const out = b.brim * t;
      const x = Math.sin(a) * (RX * 0.99 + out);
      const z = Math.cos(a) * (RZ * 0.99 + out * (1 - 0.18 * (b.curl > 0.2 ? 1 : 0)));
      const y = b.curl * side * t ** 2.2 - b.dip * (1 - side) * t ** 1.5 - b.drop * t + (kind === 'wizard' ? 0.03 * t * Math.sin(a * 3 + 1) : 0);
      return V(x, y + sit(Math.cos(a) * RZ) + 0.006 - under * thick, z - 0.008);
    };
    grid(72, 8, (u, t) => brim(u, 1 - t, 0), g);
    grid(72, 8, (u, t) => brim(u, t, 1), g);
    grid(72, 1, (u, t) => brim(u, 1, 1 - t), g);
    return done(g);
  });
export const hatBand = (kind: Kind, wide: number) =>
  shared(`hatband|${kind}|${wide}`, () => {
    const b = BLOCKS[kind];
    return done(
      grid(56, 3, (u, t) => {
        const a = u * Math.PI * 2;
        const k = (t === 0 || t === 1 ? 1.002 : 1.022) * (1 - (1 - b.top) * ((wide * t) / b.tall) * (kind === 'wizard' ? 0 : 1)) * (kind === 'wizard' ? 1.0 - 0.05 * t : 1);
        const z = Math.cos(a) * RZ;
        return V(Math.sin(a) * RX * k, sit(z) + 0.004 + wide * t, z * k - 0.008);
      }),
    );
  });
// the pointed hat: slumped folds, and the tip fallen over behind
export const wizardCone = () =>
  shared('wizardcone', () =>
    done(
      grid(48, 36, (u, t) => {
        const a = u * Math.PI * 2;
        const fold = 1 + 0.07 * Math.sin(t * 19 + 1.4 * Math.sin(a + t * 3)) * step(0.12, 0.35, t);
        const r = (1 - t) ** 0.92 * fold;
        const over = step(0.55, 1, t);
        return V(Math.sin(a) * RX * r + 0.1 * over, sit(Math.cos(a) * RZ * r) + 1.18 * t - 0.2 * over * over, Math.cos(a) * RZ * r - 0.42 * over * t - 0.008);
      }),
    ),
  );
// a flat cap: full over the crown, pulled down to a short stiff peak
export const flatCap = () =>
  shared('flatcap', () => {
    const g = surface(
      (x, y, z) => {
        const h = y - HEAD_Y;
        const top = ball(x, h + 0.1 * z, z, 0, 0.2, 0.035, 0.455, 0.27, 0.53);
        const d = smax(top, 0.125 + 0.05 * z - h, 0.05);
        const peak = smax(ball(x, h + 0.35 * (z - 0.4) + 0.9 * x * x, z, 0, 0.15, 0.36, 0.37, 0.06, 0.27), 0.2 - z, 0.03);
        return smin(d, peak, 0.03) - 0.006 * Math.sin(Math.atan2(x, z) * 8) * step(0.3, 0.42, h);
      },
      [-0.55, HEAD_Y - 0.08, -0.58, 0.55, HEAD_Y + 0.58, 0.72],
      0.027,
    );
    const p = g.attributes.position;
    const uv: number[] = [];
    for (let i = 0; i < p.count; i++) uv.push(p.getX(i) * 1.6, p.getZ(i) * 1.6);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  });
