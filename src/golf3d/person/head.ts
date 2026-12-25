// The head: one sculpted surface (brow, sockets, nose, lips, jaw and chin all part of it), eyes that turn under real
// lids, ears, and hair with some body to it. Head units: the skull's centre is at HEAD_Y, its radius HEAD_R (body.ts),
// and shapeOf there is still the skull every hat is made to fit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HEAD_R, HEAD_Y, shapeOf, shared } from '../body';
import type { FaceShape, HairStyle } from '../golfer';
import { step } from './field';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const bump = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);

export const EYE = { x: 0.315, y: 0.03, r: 0.185 }; // in skull units
export const MOUTH_Y = -0.5;

// the lower face, by shape
const JAW: Record<FaceShape, { wide: number; long: number; chin: number; cheek: number }> = {
  oval: { wide: 0.05, long: 1, chin: 0, cheek: 0 },
  round: { wide: 0.15, long: 0.95, chin: -0.03, cheek: 0.07 },
  square: { wide: 0.18, long: 1, chin: 0.03, cheek: 0 },
  long: { wide: 0.03, long: 1.09, chin: 0.03, cheek: -0.03 },
};

// the skull with its jaw: what hair and beards lie on
function base(d: THREE.Vector3, shape: FaceShape) {
  const j = JAW[shape];
  const p = shapeOf(d);
  const low = step(0.05, -0.75, p.y);
  // the corner of the jaw, under the ear
  p.x *= 1 + j.wide * low + 0.045 * Math.exp(-(((p.y + 0.52) / 0.24) ** 2));
  if (p.y < -0.1) p.y = -0.1 + (p.y + 0.1) * j.long;
  if (p.z > 0) p.z += j.chin * bump(p.x, p.y, 0, -0.85, 0.3, 0.2) + j.cheek * bump(Math.abs(p.x), p.y, 0.5, -0.3, 0.25, 0.25);
  return p;
}

// and the face on it
function sculpt(d: THREE.Vector3, shape: FaceShape) {
  const p = base(d, shape);
  if (p.z <= 0) return p;
  const f = step(0.05, 0.4, p.z);
  const { x, y } = p;
  const ax = Math.abs(x);
  let z = 0;
  z -= 0.045 * bump(ax, y, EYE.x, EYE.y, 0.2, 0.15);
  z += 0.03 * bump(ax, y, 0.27, 0.28, 0.24, 0.09);
  z += 0.045 * bump(ax, y, 0.44, -0.2, 0.2, 0.16);
  // the nose: a bridge, a rounded tip, the wings, cut away sharply underneath
  z += 0.075 * bump(x, y, 0, 0.06, 0.085, 0.22);
  const under = y < -0.24 ? 0.055 : 0.17;
  z += 0.21 * bump(x, y, 0, -0.24, y < -0.24 ? 0.085 : 0.05 + 0.045 * step(0.1, -0.24, y), under);
  z += 0.075 * bump(ax, y, 0.1, -0.26, 0.042, y < -0.26 ? 0.04 : 0.065);
  // round the mouth, then the lips and the line between them, turned up a touch at the corners
  z += 0.045 * bump(x, y, 0, MOUTH_Y, 0.27, 0.17);
  const line = MOUTH_Y + 0.75 * x * x;
  const wide = step(0.225, 0.13, ax);
  z += wide * (0.045 * Math.exp(-(((y - line - 0.045) / 0.036) ** 2)) + 0.058 * Math.exp(-(((y - line + 0.055) / 0.045) ** 2)));
  z -= 0.034 * step(0.24, 0.18, ax) * Math.exp(-(((y - line) / 0.014) ** 2));
  z -= 0.02 * bump(x, y, 0, -0.4, 0.028, 0.05); // the groove under the nose
  z -= 0.035 * bump(x, y, 0, -0.66, 0.16, 0.045);
  z += 0.05 * bump(x, y, 0, -0.82, 0.17, 0.12);
  p.z += z * f;
  return p;
}

// directions over a sphere, packed tighter where the face is
const RINGS = 92;
const ROUND = 112;
const pack = (t: number, k: number) => t - (k * Math.sin(2 * Math.PI * t)) / (2 * Math.PI); // 0..1, closer together near a half
function dirs(rings: number, round: number, tight: number) {
  const out: THREE.Vector3[] = [];
  for (let j = 0; j <= rings; j++) {
    // up and down: tight across the eyes, nose and mouth (a little below the middle)
    const v = pack(j / rings, -0.0) ;
    const t = v + (tight * 0.07 * Math.sin(2 * Math.PI * (v - 0.08))) * (v > 0 && v < 1 ? Math.min(1, v * 8, (1 - v) * 8) : 0);
    const lat = Math.PI * Math.min(1, Math.max(0, t));
    for (let i = 0; i <= round; i++) {
      const u = i / round;
      const a = (u + (tight * 0.62 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI)) * Math.PI * 2; // 0 at the back
      out.push(V(-Math.sin(a) * Math.sin(lat), Math.cos(lat), -Math.cos(a) * Math.sin(lat)));
    }
  }
  return out;
}
function net(ds: THREE.Vector3[], round: number, at: (d: THREE.Vector3) => THREE.Vector3, tint?: (p: THREE.Vector3) => [number, number, number]) {
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const n = round + 1;
  ds.forEach((d, i) => {
    const p = at(d);
    pos.push(p.x * HEAD_R, p.y * HEAD_R + HEAD_Y, p.z * HEAD_R);
    uv.push((i % n) / round, 1 - Math.floor(i / n) / (ds.length / n - 1));
    col.push(...(tint ? tint(p) : ([1, 1, 1] as const)));
  });
  for (let i = 0; i + n < ds.length; i++) if (i % n < round) idx.push(i, i + n, i + 1, i + 1, i + n, i + n + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the seam up the back, and the poles, light as one surface
  const nn = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < ds.length; i += n) {
    const a = V(nn.getX(i) + nn.getX(i + round), nn.getY(i) + nn.getY(i + round), nn.getZ(i) + nn.getZ(i + round)).normalize();
    nn.setXYZ(i, a.x, a.y, a.z);
    nn.setXYZ(i + round, a.x, a.y, a.z);
  }
  for (let i = 0; i < n; i++) {
    nn.setXYZ(i, 0, 1, 0);
    nn.setXYZ(ds.length - 1 - i, 0, -1, 0);
  }
  return g;
}

// where a beard grows: the jaw and chin, up in front of the ears, clear of the lips
const beardAt = (p: THREE.Vector3) => {
  const ax = Math.abs(p.x);
  const top = -0.36 + 0.62 * step(0.35, 0.8, ax);
  const jaw = step(top + 0.05, top - 0.07, p.y) * step(-0.42, -0.12, p.z);
  const lips = step(1.25, 0.85, Math.hypot(ax / 0.235, (p.y - MOUTH_Y) / 0.125));
  return jaw * (1 - lips * step(0.3, 0.5, p.z));
};

export type Shadow = 'none' | 'stubble' | 'beard';
export const headSkin = (shape: FaceShape, shadow: Shadow, coarse = false) =>
  shared(`head|${shape}|${shadow}|${coarse}`, () => {
    const [r, n] = coarse ? [42, 48] : [RINGS, ROUND];
    return net(dirs(r, n, 1), n, (d) => sculpt(d, shape), (p) => {
      const ax = Math.abs(p.x);
      if (p.z < 0) return [1, 1, 1];
      const line = MOUTH_Y + 0.75 * p.x * p.x;
      const lip = step(1.12, 0.82, Math.hypot(p.x / 0.2, (p.y - line + 0.004) / (p.y > line ? 0.082 : 0.108)));
      const cheek = 0.8 * bump(ax, p.y, 0.45, -0.2, 0.17, 0.14) + 0.6 * bump(p.x, p.y, 0, -0.24, 0.1, 0.08);
      const dark = 0.1 * bump(ax, p.y, EYE.x, EYE.y, 0.24, 0.16) + 0.5 * lip * Math.exp(-(((p.y - line) / 0.018) ** 2));
      const hair = shadow === 'none' ? 0 : beardAt(p) * (shadow === 'beard' ? 0.45 : 0.34);
      const k = 1 - dark - hair;
      return [k * (1 - 0.1 * lip), k * (1 - 0.36 * lip - 0.17 * cheek), k * (1 - 0.33 * lip - 0.17 * cheek)];
    });
  });

// where the face's surface is, front on, at a point (x, y) in head lengths: for glasses, brows, badges on a cap
let surf: THREE.Vector3[] | null = null;
export function faceZ(x: number, y: number) {
  if (!surf) {
    const p = headSkin('oval', 'none').attributes.position;
    surf = [];
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) surf.push(V(p.getX(i), p.getY(i), p.getZ(i)));
  }
  // the nearest few points, by how near they are
  let sum = 0;
  let z = 0;
  for (const v of surf) {
    const d = (v.x - x) ** 2 + (v.y - y) ** 2;
    if (d > 0.0025) continue;
    const w = 1 / (d + 1e-6);
    sum += w;
    z += v.z * w;
  }
  if (sum) return z / sum;
  let best = surf[0];
  for (const v of surf) if ((v.x - x) ** 2 + (v.y - y) ** 2 < (best.x - x) ** 2 + (best.y - y) ** 2) best = v;
  return best.z;
}

// ---------- the eyes ----------

const eyeMats = new Map<string, THREE.MeshStandardMaterial>();
export function eyeMat(iris: string) {
  let hit = eyeMats.get(iris);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  // the front of the eye, square on: white, warmer at the edges, the iris with its darker rim, the pupil, a catchlight
  const w = x.createRadialGradient(64, 64, 20, 64, 64, 66);
  w.addColorStop(0, '#fbf8f3');
  w.addColorStop(0.7, '#f3ece4');
  w.addColorStop(1, '#d9bfb2');
  x.fillStyle = w;
  x.fillRect(0, 0, 128, 128);
  const col = new THREE.Color(iris);
  const hex = (k: number, to: string) => `#${col.clone().lerp(new THREE.Color(to), k).getHexString()}`;
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 33);
  g.addColorStop(0, hex(0.2, '#000000'));
  g.addColorStop(0.5, hex(0.12, '#ffd9a0'));
  g.addColorStop(0.8, hex(0, '#000000'));
  g.addColorStop(1, hex(0.72, '#000000'));
  x.fillStyle = g;
  x.beginPath();
  x.arc(64, 64, 33, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.13)';
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    x.beginPath();
    x.moveTo(64 + Math.cos(a) * 15, 64 + Math.sin(a) * 15);
    x.lineTo(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28);
    x.stroke();
  }
  x.fillStyle = '#0a0807';
  x.beginPath();
  x.arc(64, 64, 14.5, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#ffffff';
  x.beginPath();
  x.arc(73, 52, 5.2, 0, Math.PI * 2);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  hit = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, envMapIntensity: 0.25 });
  eyeMats.set(iris, hit);
  return hit;
}
export const EYE_R = EYE.r * HEAD_R;
export const eyeBall = () =>
  shared('eye2', () => {
    const g = new THREE.SphereGeometry(EYE_R, 22, 16);
    const p = g.attributes.position;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / EYE_R) * 0.5, 0.5 + (p.getY(i) / EYE_R) * 0.5);
    return g;
  });
// a lid: a piece of a slightly bigger ball, its edge an almond's curve. The upper one comes with its lashes.
const lidEdge = (s: number, upper: boolean) => (upper ? -0.06 + 0.42 * (1 - Math.abs(s) ** 2.6) : -0.06 - 0.38 * (1 - Math.abs(s) ** 2.4));
export const lid = (upper: boolean) =>
  shared(`lid2|${upper}`, () => {
    const pos: number[] = [];
    const idx: number[] = [];
    const n = 20;
    const m = 7;
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * 2 - 1;
      const a = s * 1.42;
      const e0 = lidEdge(s, upper);
      const e1 = upper ? 1.5 : -1.4;
      for (let j = 0; j <= m; j++) {
        const e = e0 + ((e1 - e0) * j) / m;
        const r = EYE_R * (j === 0 ? 1.03 : 1.11);
        pos.push(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r);
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const q = i * (m + 1) + j;
        const w = q + m + 1;
        if (upper) idx.push(q, w, q + 1, q + 1, w, w + 1);
        else idx.push(q, q + 1, w, q + 1, w + 1, w);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const c = new Float32Array(pos.length).fill(1);
    for (let i = 0; i <= n; i++) for (let k = 0; k < 3; k++) c[i * (m + 1) * 3 + k] = 0.7;
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  });
export const lashes = () =>
  shared('lashes', () => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const s = (i / 12) * 2 - 1;
      const e = lidEdge(s, true) + 0.03;
      const a = s * 1.36;
      pts.push(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(EYE_R * 1.1));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.0055, 5, false);
  });

// a brow: a tapering strip along the bone, thicker at the nose end
export const brow = (side: number) =>
  shared(`brow|${side}`, () => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      const x = (0.052 + 0.165 * s) * side;
      const y = HEAD_Y + 0.112 + 0.026 * Math.sin(s * 2.4) - 0.012 * s;
      const h = 0.017 * (1 - 0.75 * s ** 2) * step(-0.1, 0.12, s);
      for (const [k, out] of [[-1, 0.001], [0, 0.013], [1, 0.001]] as const) {
        const yy = y + h * k;
        pos.push(x, yy, faceZ(x, yy) + out);
        uv.push(s, (k + 1) / 2);
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++) {
        const q = i * 3 + j;
        if (side > 0) idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4);
        else idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

// an ear: a cupped shell with a rolled rim, a hollow and a lobe
export const ear = (side: number) =>
  shared(`ear|${side}`, () => {
    const R = 11;
    const N = 24;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= R; j++) {
      const r = j / R;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        // egg-shaped: wide at the top, narrow at the lobe
        const y = Math.sin(a) * r * 0.105;
        const z = Math.cos(a) * r * (0.064 + 0.018 * Math.sin(a));
        const lobe = step(-0.05, -0.09, y);
        const up = 0.034 * Math.exp(-(((r - 0.8) / 0.13) ** 2)) * (1 - 0.5 * lobe) + 0.018 * Math.exp(-(((r - 0.45) / 0.12) ** 2)) * step(-0.6, 0.2, -Math.cos(a)) + 0.02 * lobe - 0.012 * step(0.35, 0, r);
        const x = 0.018 + up - 0.05 * step(0.88, 1, r) + 0.02 * -Math.cos(a) * r;
        pos.push(x * side, y, z);
        const c = 1 - 0.35 * step(0.4, 0.05, r) - 0.2 * Math.exp(-(((r - 0.62) / 0.08) ** 2));
        col.push(c, c * 0.94, c * 0.93);
      }
    }
    for (let j = 0; j < R; j++)
      for (let i = 0; i < N; i++) {
        const q = j * (N + 1) + i;
        const w = q + N + 1;
        if (side > 0) idx.push(q, q + 1, w, q + 1, w + 1, w);
        else idx.push(q, w, q + 1, q + 1, w, w + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

// ---------- hair ----------

const wave = (a: number, n: number, k = 0) => Math.sin(a * n + k + 1.3 * Math.sin(a * 3 + k * 2)) * 0.6 + Math.sin(a * n * 1.9 + 2 + k) * 0.4;
// lumps at random, for curls: 0 between them, 1 at the top of one
const cells = new Map<number, THREE.Vector3[]>();
function curls(d: THREE.Vector3, n: number) {
  let c = cells.get(n);
  if (!c) {
    c = Array.from({ length: n }, (_, i) => {
      const y = 1 - ((i + 0.5) / n) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996 + Math.sin(i * 12.9) * 0.25;
      return V(Math.cos(a) * r, y, Math.sin(a) * r);
    });
    cells.set(n, c);
  }
  let best = -1;
  for (const v of c) best = Math.max(best, v.x * d.x + v.y * d.y + v.z * d.z);
  const reach = 2.1 / Math.sqrt(n);
  return Math.sqrt(Math.max(0, 1 - (Math.acos(Math.min(1, best)) / reach) ** 2));
}

type Cap = { top: number; side: number; nape: number; front: number; ears?: boolean };
const CUTS: Partial<Record<HairStyle, Cap>> = {
  short: { top: 0.13, side: 0.06, nape: -0.42, front: 0.62 },
  buzz: { top: 0.035, side: 0.025, nape: -0.38, front: 0.6 },
  fade: { top: 0.17, side: 0.014, nape: -0.2, front: 0.62 },
  side: { top: 0.16, side: 0.06, nape: -0.42, front: 0.66 },
  slick: { top: 0.11, side: 0.05, nape: -0.5, front: 0.7 },
  waves: { top: 0.19, side: 0.15, nape: -0.78, front: 0.5, ears: true },
  curly: { top: 0.2, side: 0.12, nape: -0.45, front: 0.56 },
  afro: { top: 0.42, side: 0.36, nape: -0.5, front: 0.5, ears: true },
  bob: { top: 0.12, side: 0.13, nape: -0.7, front: 0.5, ears: true },
  long: { top: 0.12, side: 0.11, nape: -0.75, front: 0.64, ears: true },
  ponytail: { top: 0.075, side: 0.05, nape: -0.45, front: 0.66 },
  braid: { top: 0.085, side: 0.055, nape: -0.5, front: 0.66 },
  bun: { top: 0.08, side: 0.05, nape: -0.45, front: 0.66 },
};

// The hair on the head. under: how high up it's allowed to stand (a hat's line, in skull units), or none.
export function hairCap(style: HairStyle, hatLine: number | undefined, coarse = false) {
  const c = CUTS[style];
  if (!c) return null;
  return shared(`hair2|${style}|${hatLine ?? 'none'}|${coarse}`, () => {
    const [r, n] = coarse ? [22, 28] : [64, 84];
    return net(
      dirs(r, n, 0),
      n,
      (d) => {
        const p = base(d, 'oval');
        const a = Math.atan2(p.x, p.z);
        // the hairline: across the forehead, in front of the ear, down to the nape, a little uneven
        const back = step(0.45, -0.45, p.z);
        const recess = 0.05 * Math.exp(-(((Math.abs(a) - 0.62) / 0.2) ** 2));
        let hl = c.front - 0.1 * step(0.35, 0.85, Math.abs(p.x)) + recess;
        const burn = step(0.62, 0.78, Math.abs(p.x)) * step(0.42, 0.2, p.z);
        hl += (-0.12 - hl) * burn;
        // (rounded off at the corners of the neck)
        hl += (c.nape + (c.ears ? 0 : 0.24 * step(0.18, 0.6, Math.abs(p.x)) - 0.05) - hl) * back;
        if (!c.ears && Math.abs(p.x) > 0.6 && p.z > -0.34 && p.z < 0.12) hl = Math.max(hl, 0.2);
        hl += 0.022 * wave(a, 17);
        const on = step(hl - 0.035, hl + 0.035, p.y);
        const crown = step(0.15, 0.75, p.y);
        let k = c.side + (c.top - c.side) * crown;
        const g = Math.atan2(p.x, p.z + 0.25); // round from the crown
        if (style === 'short') k += 0.028 * wave(g, 11) * step(0.1, 0.5, p.y) + 0.06 * bump(p.x, p.y, 0.05, 0.75, 0.4, 0.22) * step(0.2, 0.5, p.z);
        else if (style === 'fade') k = c.side + (c.top - c.side) * step(0.42, 0.68, p.y) + 0.02 * wave(g, 13) * crown;
        else if (style === 'side') {
          // parted on one side and swept over to the other
          const part = Math.exp(-(((p.x + 0.4) / 0.045) ** 2)) * step(0.4, 0.6, p.y) * step(-0.5, 0, p.z);
          k += 0.075 * step(-0.38, 0.05, p.x) * step(0.9, 0.3, p.x) * step(0.35, 0.75, p.y) * step(-0.6, 0.4, p.z) - 0.1 * part + 0.016 * Math.sin(p.z * 26 + p.x * 7) * crown;
        } else if (style === 'slick') k += 0.05 * bump(p.x, p.y, 0, 0.72, 0.5, 0.2) * step(0.2, 0.6, p.z) + 0.012 * Math.sin(p.x * 40) * crown;
        else if (style === 'waves') k += 0.045 * Math.sin(p.y * 13 + wave(a, 5) * 1.4) + 0.025 * wave(a, 9);
        else if (style === 'curly') k += 0.12 * (curls(d, 190) - 0.5);
        else if (style === 'afro') k += 0.055 * (curls(d, 420) - 0.5);
        else if (style === 'bob' || style === 'long') k += 0.014 * wave(a, 19) - 0.06 * Math.exp(-((p.x / 0.03) ** 2)) * step(0.45, 0.7, p.y) * step(-0.7, 0, p.z);
        else if (style === 'ponytail' || style === 'bun' || style === 'braid') k += 0.012 * Math.sin(a * 34);
        // it grows out of the hairline, rather than starting at its full depth (a fringe hangs over)
        if (c.front > 0.52) k *= 0.25 + 0.75 * step(hl - 0.02, hl + 0.26, p.y + back);
        // and it's cut in closer down the back of the neck
        if (!c.ears) k *= 1 - 0.8 * back * step(hl + 0.5, hl - 0.02, p.y);
        if (hatLine !== undefined) {
          // squashed flat under the hat, and full again below its edge
          const h = p.y + 0.12 * Math.max(0, -p.z);
          k = k * step(hatLine + 0.02, hatLine - 0.16, h) + 0.02 * step(hatLine - 0.16, hatLine, h);
          if (h > hatLine + 0.06) k = -0.05;
        }
        return p.multiplyScalar(1 + k * on - 0.07 * (1 - on));
      },
      (p) => {
        const l = p.length();
        const s = 0.8 + 0.2 * step(1.0, 1.14, l);
        return [s, s, s];
      },
    );
  });
}

// what hangs from it: a curtain round the back (long hair, a bob), a tail, a plait, a bun
function curtain(span: number, top: number, bottom: number, flare: number, wavy: number) {
  const n = 60;
  const m = 18;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * 2 - 1;
    const a = s * span; // 0 at the back
    for (let j = 0; j <= m; j++) {
      const t = j / m;
      const y = top + (bottom - top + 0.05 * Math.abs(wave(a, 9))) * t;
      const clump = 0.02 * wave(a + t * 0.25, 12) + wavy * Math.sin(t * 13 + wave(a, 4) * 1.2);
      // it leaves the head, then falls straight down behind the shoulders
      const r = 0.395 + 0.05 * step(0, 0.3, t) + flare * t + clump - 0.05 * step(0.8, 1, t);
      const z = -Math.cos(a) * r * (1 - 0.32 * step(0.35, 0.9, t)) - 0.06 * step(0.35, 0.9, t);
      pos.push(Math.sin(a) * r, y, Math.min(z, 0.17));
      uv.push(i / n, 1 - t);
      const c = 0.78 + 0.22 * step(-0.02, 0.02, clump);
      col.push(c, c, c);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = i * (m + 1) + j;
      const w = q + m + 1;
      idx.push(q, q + 1, w, q + 1, w + 1, w);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function rope(pts: [number, number, number][], r: (t: number, a: number) => number, rings = 40, sides = 18) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x, HEAD_Y + y, z)));
  const g = new THREE.TubeGeometry(curve, rings, 1, sides);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = V(0, 0, 0);
  for (let k = 0; k <= rings; k++) {
    const c = curve.getPointAt(k / rings);
    for (let q = 0; q <= sides; q++) {
      const i = k * (sides + 1) + q;
      v.fromBufferAttribute(p, i).sub(c).multiplyScalar(r(k / rings, (q / sides) * Math.PI * 2)).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
  }
  // strands run along it
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.4, uv.getX(i));
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  return g;
}
export function hairTail(style: HairStyle, hat: boolean) {
  if (style === 'long') return shared('tail|long', () => curtain(1.95, HEAD_Y + 0.12, -0.72, 0.03, 0.006));
  if (style === 'bob') return shared('tail|bob', () => curtain(2.05, HEAD_Y + 0.1, HEAD_Y - 0.42, 0.045, 0));
  if (style === 'waves') return shared('tail|waves', () => curtain(1.9, HEAD_Y + 0.05, HEAD_Y - 0.42, 0.05, 0.02));
  const y = hat ? 0.05 : 0.2; // through the back of a cap, or up on the crown
  if (style === 'ponytail')
    return shared(`tail|pony|${hat}`, () => rope([[0, y, -0.4], [0, y + 0.06, -0.55], [0, y - 0.15, -0.68], [0, y - 0.5, -0.66], [0.02, y - 0.85, -0.6]], (t, a) => (0.045 + 0.085 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.86)) * (1 + 0.1 * Math.sin(a * 7 + t * 6))));
  if (style === 'braid')
    return shared('tail|braid', () => rope([[0, -0.12, -0.38], [0, -0.3, -0.5], [0, -0.6, -0.5], [0.02, -1.15, -0.47]], (t, a) => (0.088 - 0.045 * t) * (0.8 + 0.36 * Math.abs(Math.sin(t * 27 + (Math.cos(a) > 0 ? 0 : 1.57)))), 90));
  if (style === 'bun')
    return hat
      ? shared('tail|lowbun', () => bunGeo(-0.02, -0.47, 0.125))
      : shared('tail|bun', () => bunGeo(0.36, -0.3, 0.16));
  return null;
}
function bunGeo(y: number, z: number, r: number) {
  const g = new THREE.SphereGeometry(r, 30, 20);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // wound round and round
    v.multiplyScalar(1 + 0.05 * Math.sin(Math.atan2(v.x, v.z) + v.y * 40));
    p.setXYZ(i, v.x, v.y * 0.9 + HEAD_Y + y, v.z + z);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  return g;
}

// a beard with some depth to it; goatee: the chin and round the mouth only
export const beardGeo = (shape: FaceShape, goatee: boolean) =>
  shared(`beard2|${shape}|${goatee}`, () =>
    net(dirs(64, 84, 0.6), 84, (d) => {
      const p = sculpt(d, shape);
      const on = beardAt(p) * (goatee ? step(0.34, 0.24, Math.abs(p.x)) : 1);
      const a = Math.atan2(p.x, p.z);
      const thick = 0.035 + 0.075 * step(-0.45, -0.85, p.y) + 0.018 * wave(a * 1.4 + p.y, 15);
      return p.multiplyScalar(1 + thick * on - 0.05 * (1 - on));
    }),
  );
export const moustacheGeo = (shape: FaceShape, big: boolean) =>
  shared(`tash|${shape}|${big}`, () => {
    const halves = [-1, 1].map((side) => {
      const y0 = -0.365;
      const at = (x: number, y: number) => V(x * HEAD_R * side, y * HEAD_R + 0, faceZ(x * HEAD_R * side, y * HEAD_R + HEAD_Y));
      const pts = [at(0, y0 + 0.004), at(0.1, y0 - 0.02), at(0.18, y0 - 0.06), at(0.255, y0 - 0.13)].map((v) => [v.x, v.y, v.z + 0.002] as [number, number, number]);
      return rope(pts, (t, a) => (big ? 0.029 : 0.022) * (1 - 0.8 * t ** 2) * (1 + 0.12 * Math.sin(a * 6 + t * 9)), 20, 12);
    });
    return mergeGeometries(halves) as THREE.BufferGeometry;
  });

// a wraparound lens: follows the face from temple to temple, clear of the lashes. y0 to y1 in head lengths.
export const wrapLens = (y0: number, y1: number, out: number, thick = 0) =>
  shared(`lens|${y0}|${y1}|${out}|${thick}`, () => {
    const pos: number[] = [];
    const idx: number[] = [];
    const n = 30;
    const rows = thick ? [[y0, 0], [y0, thick], [y1, thick], [y1, 0]] : [[y0, 0], [(y0 + y1) / 2, 0.012], [y1, 0]];
    for (let i = 0; i <= n; i++) {
      const a = ((i / n) * 2 - 1) * 1.42;
      const s = Math.abs(a) / 1.42;
      for (const [y, o] of rows) {
        // the lower edge is cut up for the nose, and it narrows to the temples
        const nose = y === y0 && !thick ? 0.03 * Math.exp(-((a / 0.13) ** 2)) : 0;
        const yy = y + nose + (y === y0 ? 0.35 : -0.15) * (y1 - y0) * s ** 3 * (thick ? 0.6 : 1);
        pos.push(Math.sin(a) * (0.365 + out + o), yy, Math.cos(a) * (0.41 + out + o) + 0.015);
      }
    }
    const m = rows.length;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m - 1; j++) {
        const q = i * m + j;
        idx.push(q, q + m, q + 1, q + 1, q + m, q + m + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
