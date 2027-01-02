// The Kruger's animals (Jan 3): the big five and their neighbours, each one smooth skin cut from soft shapes, the way the
// golfers are (person/field.ts), with its own markings painted on: a giraffe's patches, a zebra's stripes, a leopard's
// rosettes. Legs swing from the hip, ears flap, trunks curl and tails swish. Every animal faces +x, feet at y 0, in feet,
// and stands as tall beside a golfer as it would. Shapes are built once and shared, so a second giraffe costs nothing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Anim } from '../kits';
import { ball, limbField, profile, smin, surface, type Box, type Field } from '../person/field';

type Paint = (x: number, y: number, z: number) => THREE.Color;
const C = (h: string) => new THREE.Color(h);
const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

// ---------- shapes ----------

const egg = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Field => (x, y, z) => ball(x, y, z, cx, cy, cz, rx, ry, rz);
const rod = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number): Field => limbField(a, b, (t) => r0 + (r1 - r0) * t);
// both sides at once: build the left and it's there on the right too
const both = (f: Field): Field => (x, y, z) => f(x, y, Math.abs(z));
const melt = (k: number, ...fs: Field[]): Field => (x, y, z) => {
  let d = fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) d = smin(d, fs[i](x, y, z), k);
  return d;
};

const shapes = new Map<string, THREE.BufferGeometry>();
let coarse = 1; // a herd far off is cut from bigger cells (still())
function skin(name: string, f: Field, box: Box, size: number, paint: Paint) {
  const id = `${name}@${coarse}`;
  const cell = size * coarse;
  let g = shapes.get(id);
  if (g) return g;
  g = surface(f, box, cell);
  const p = g.attributes.position;
  const c = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const k = c.getX(i);
    const q = paint(p.getX(i), p.getY(i), p.getZ(i));
    c.setXYZ(i, q.r * k, q.g * k, q.b * k);
  }
  g.userData.shared = true;
  shapes.set(id, g);
  return g;
}
const hide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
const HORN = new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 0.6 });
const BOSS = new THREE.MeshStandardMaterial({ color: '#8a7c6a', roughness: 0.7 });
const IVORY = new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: 0.45 });
const EYE = new THREE.MeshStandardMaterial({ color: '#120d0a', roughness: 0.15 });
const piece = (g: THREE.BufferGeometry, m: THREE.Material = hide) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const EYE_GEO = new THREE.SphereGeometry(1, 8, 6);
const eyes = (g: THREE.Object3D, x: number, y: number, z: number, r: number) => {
  for (const s of [-1, 1]) {
    const e = piece(EYE_GEO, EYE);
    e.scale.setScalar(r);
    e.position.set(x, y, z * s);
    g.add(e);
  }
};
// a horn or a tusk: a tapering tube along a bend
function horn(pts: THREE.Vector3[], r0: number, m: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, 12, r0, 7);
  const p = g.attributes.position;
  for (let i = 0; i <= 12; i++) {
    const c = curve.getPointAt(i / 12);
    const k = 1 - (i / 12) * 0.92;
    for (let j = 0; j <= 7; j++) {
      const n = i * 8 + j;
      p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k);
    }
  }
  g.computeVertexNormals();
  return piece(g, m);
}

// ---------- markings ----------

const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
// how far a point is from the middle of its cell, and how much further the next cell's is
function cells(x: number, y: number, z: number) {
  let a = 9;
  let b = 9;
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  for (let u = -1; u < 2; u++)
    for (let w = -1; w < 2; w++)
      for (let t = -1; t < 2; t++) {
        const [p, q, r] = [i + u, j + w, k + t];
        const d = Math.hypot(p + 0.15 + 0.7 * hash(p, q, r) - x, q + 0.15 + 0.7 * hash(q, r, p) - y, r + 0.15 + 0.7 * hash(r, p, q) - z);
        if (d < a) [a, b] = [d, a];
        else if (d < b) b = d;
      }
  return { near: a, gap: b - a };
}
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
// earth on the legs and a paler belly, worked into any coat
const worn = (top: string, under: string, belly: number, spread: number): Paint => {
  const [a, b] = [C(top), C(under)];
  return (x, y, z) => mix(b, a, (y - belly) / spread).multiplyScalar(0.93 + 0.14 * hash(Math.round(x * 3), Math.round(y * 3), Math.round(z * 3)));
};

// ---------- bodies that move ----------

export type Beast = {
  g: THREE.Group;
  neck?: THREE.Object3D; // turns at the shoulders
  tail?: THREE.Object3D;
  // the walk: how fast it goes (ft a second), 0 to stand
  walk: (clock: number, pace: number) => void;
  idle: (clock: number) => void; // ears, trunk, tail
};
type Leg = { geo: THREE.BufferGeometry; at: [number, number, number][]; swing: number };
function assemble(body: THREE.Object3D[], legs: Leg, stride: number, idle: (clock: number) => void, extra: Partial<Beast> = {}): Beast {
  const g = new THREE.Group();
  g.userData.hd = 'keep';
  const torso = new THREE.Group();
  torso.add(...body);
  g.add(torso);
  const hips = legs.at.map(([x, y, z]) => {
    const l = piece(legs.geo);
    l.position.set(x, y, z);
    g.add(l);
    return l;
  });
  return {
    g,
    idle,
    walk(clock, pace) {
      const w = (clock * pace * Math.PI * 2) / stride;
      const k = Math.min(1, pace / 1.2);
      // a walk is four beats: each foot a quarter behind the last
      hips.forEach((l, i) => (l.rotation.z = Math.sin(w + [0, Math.PI, Math.PI * 1.5, Math.PI / 2][i]) * legs.swing * k));
      torso.position.y = Math.sin(w * 2) * 0.05 * k;
      torso.rotation.x = Math.sin(w) * 0.018 * k;
    },
    ...extra,
  };
}
const leg = (id: string, len: number, r: [number, number][], paint: Paint, cell: number, foot = 0) =>
  skin(id, melt(0.3, limbField(v(0, 0.5), v(0, -len + r[r.length - 1][1]), profile(r)), egg(foot * 0.4, -len + 0.35, 0, r[r.length - 1][1] + foot, 0.4, r[r.length - 1][1] + foot * 0.6)), [-1.9, -len - 0.1, -1.9, 1.9, 2.4, 1.9], cell, paint);

// ---------- the elephant ----------

export function elephant(k = 1, seed = 0): Beast {
  const coat = worn('#8d837b', '#77695d', 3, 5);
  const body = piece(
    skin('elephant', both(melt(1.6, egg(0, 7.6, 0, 5, 3.2, 2.7), egg(2.9, 8.4, 0, 2.6, 2.7, 2.2), egg(-3.2, 7.9, 0, 2.5, 3, 2.4), egg(6.1, 9.3, 0, 2, 2.2, 1.6), egg(6.2, 10.7, 0.55, 1.1, 1, 0.8), egg(7.3, 7.9, 0.2, 0.9, 1.1, 0.8))), [-6.4, 3.6, -3.4, 8.8, 12.4, 3.4], 0.42, coat),
  );
  const trunk = piece(skin('trunk', melt(0.5, rod(v(0, 0.5), v(0.9, -2.6), 0.95, 0.66), rod(v(0.9, -2.6), v(0.9, -5.2), 0.66, 0.46), rod(v(0.9, -5.2), v(1.9, -6.8), 0.46, 0.34)), [-1.4, -7.6, -1.3, 2.8, 1.8, 1.3], 0.26, coat));
  trunk.position.set(7.5, 8.5, 0);
  const earGeo = skin('elear', melt(0.4, egg(-1.3, -0.4, 0, 1.75, 2.1, 0.17), egg(-1.1, -2, 0, 0.9, 1.4, 0.15)), [-3.4, -3.7, -0.5, 0.8, 2, 0.5], 0.2, coat);
  const ears = [-1, 1].map((s) => {
    const e = piece(earGeo);
    e.position.set(5.6, 10.1, s * 1.65);
    e.userData.s = s;
    return e;
  });
  const tail = piece(skin('eltail', melt(0.2, rod(v(0, 0), v(-0.5, -3.6), 0.2, 0.09), egg(-0.52, -3.9, 0, 0.16, 0.5, 0.16)), [-0.9, -4.6, -0.4, 0.4, 0.4, 0.4], 0.12, coat));
  tail.position.set(-5.4, 8.6, 0);
  const tusks = [-1, 1].map((s) => horn([v(7.3, 7.7, s * 0.75), v(8.6, 6.4, s * 1), v(10, 6.2, s * 0.95), v(10.9, 7, s * 0.75)], 0.24, IVORY));
  const parts = [body, trunk, ...ears, tail, ...tusks];
  const b = assemble(parts, { geo: leg('elleg', 6.2, [[0, 1.35], [0.5, 1], [1, 0.95]], coat, 0.32, 0.12), at: [[2.9, 6.2, 1.35], [2.9, 6.2, -1.35], [-3.3, 6.2, 1.35], [-3.3, 6.2, -1.35]], swing: 0.28 }, 9, (t) => {
    trunk.rotation.z = Math.sin(t * 0.5 + seed) * 0.16;
    trunk.rotation.x = Math.sin(t * 0.37 + seed) * 0.12;
    tail.rotation.x = Math.sin(t * 1.3 + seed) * 0.3;
    for (const e of ears) e.rotation.y = e.userData.s * (0.42 + Math.max(0, Math.sin(t * 0.9 + seed)) * 0.42);
  });
  eyes(b.g.children[0], 7.35, 9.5, 1.28, 0.14);
  b.g.scale.setScalar(k);
  return b;
}

// ---------- the giraffe ----------

const PATCH = C('#8a4f22');
const PATCH2 = C('#6f3b18');
const NET = C('#ecd3a0');
const patches =
  (s: number): Paint =>
  (x, y, z) => {
    const c = cells(x * s, y * s, z * s);
    return mix(NET, mix(PATCH2, PATCH, c.near * 1.4), (c.gap - 0.1) / 0.09);
  };
export function giraffe(k = 1, seed = 0): Beast {
  const body = piece(
    skin('giraffe', both(melt(1.2, egg(-0.2, 8.9, 0, 2.8, 1.55, 1.15), egg(1.7, 9.4, 0, 1.4, 1.8, 1.05), egg(-2, 8.7, 0, 1.2, 1.4, 1.05), egg(2.4, 10.6, 0, 0.9, 1.2, 0.7))), [-3.6, 6.8, -1.6, 3.8, 12, 1.6], 0.2, patches(0.95)),
  );
  // the neck and head, turning at the shoulders
  const neck = new THREE.Group();
  neck.position.set(2.2, 10.2, 0);
  const cream = C('#e6cc9a');
  const coat = patches(1.25);
  neck.add(
    piece(
      skin('gneck', both(melt(0.5, rod(v(-0.1, 0), v(1.9, 6), 0.85, 0.42), rod(v(1.85, 6.1), v(3.5, 5.45), 0.48, 0.27), egg(3.5, 5.42, 0, 0.42, 0.3, 0.3), rod(v(1.7, 6.4, 0.3), v(1.5, 6.75, 0.95), 0.16, 0.07), rod(v(1.95, 6.4, 0.2), v(1.85, 7.35, 0.26), 0.11, 0.1), egg(1.85, 7.4, 0.26, 0.15, 0.17, 0.15))), [-1.2, -1.1, -1.2, 4.2, 7.8, 1.2], 0.16, (x, y, z) => (y > 7.2 ? C('#2a1a12') : x > 2.5 ? mix(cream, C('#7a5a44'), (x - 3.2) * 2) : x - y * 0.32 < -0.48 && y > 0.4 ? PATCH2 : coat(x, y, z))),
    ),
  );
  eyes(neck, 2.35, 6.2, 0.4, 0.09);
  const tail = piece(skin('gtail', melt(0.1, rod(v(0, 0), v(-0.35, -2.6), 0.11, 0.05), egg(-0.4, -3.3, 0, 0.14, 0.7, 0.14)), [-0.8, -4.2, -0.4, 0.4, 0.4, 0.4], 0.11, (_x, y) => (y < -2.4 ? C('#20150e') : PATCH)));
  tail.position.set(-3.05, 9.2, 0);
  const shin = patches(1.5);
  const b = assemble([body, neck, tail], { geo: leg('gleg', 8.2, [[0, 0.72], [0.28, 0.36], [0.5, 0.3], [0.56, 0.32], [0.7, 0.2], [1, 0.22]], (x, y, z) => (y < -7.8 ? C('#3a2c22') : y < -4.6 ? cream : shin(x, y, z)), 0.16, 0.06), at: [[1.75, 8.2, 0.62], [1.75, 8.2, -0.62], [-2, 8.2, 0.62], [-2, 8.2, -0.62]], swing: 0.3 }, 11, (t) => {
    // looks about; now and then reaches up to browse
    const c = (t * 0.06 + seed * 0.37) % 1;
    const up = c > 0.6 ? Math.sin(((c - 0.6) / 0.4) * Math.PI) : 0;
    neck.rotation.z = Math.sin(t * 0.6 + seed) * 0.05 + up * 0.18;
    neck.rotation.y = Math.sin(t * 0.21 + seed) * 0.3;
    tail.rotation.x = Math.sin(t * 1.9 + seed) * 0.35;
  }, { neck, tail });
  b.g.scale.setScalar(k);
  return b;
}

// ---------- four legs, a neck and a head: zebra, buffalo, wildebeest, impala, warthog ----------

type Build = {
  id: string;
  len: number; // shoulder to rump
  back: number; // height of the back
  deep: number; // how deep the chest is, and wide
  wide: number;
  legR: number;
  neck: [number, number]; // from the shoulders to the poll
  neckR: number;
  head: number; // poll to nose
  headR: number;
  droop: number; // how far the nose hangs, radians
  hump?: number;
  paint: Paint;
  shin?: Paint;
  mane?: { c: string; h: number };
  tuft: string;
  stride: number;
};
function quad(s: Build, seed: number, dress?: (head: THREE.Group) => void): Beast {
  const mid = s.back - s.deep;
  const h = s.len / 2;
  const cell = Math.max(0.11, s.deep * 0.15);
  const body = piece(
    skin(
      s.id,
      both(melt(s.deep * 0.7, egg(0, mid, 0, h * 1.05, s.deep * 0.92, s.wide), egg(h * 0.62, mid + 0.05, 0, h * 0.5, s.deep * 1.02, s.wide * 0.96), egg(-h * 0.7, mid + s.deep * 0.1, 0, h * 0.45, s.deep * 0.9, s.wide * 0.95), ...(s.hump ? [egg(h * 0.5, mid + s.deep * 0.7, 0, h * 0.4, s.hump + s.deep * 0.3, s.wide * 0.5)] : []))),
      [-h - s.deep, mid - s.deep * 1.4, -s.wide * 1.4, h + s.deep, s.back + (s.hump ?? 0) + 0.6, s.wide * 1.4],
      cell,
      s.paint,
    ),
  );
  const neck = new THREE.Group();
  neck.position.set(h * 0.85, mid + s.deep * 0.35, 0);
  const [nx, ny] = s.neck;
  const nose = v(nx + Math.cos(s.droop) * s.head, ny - Math.sin(s.droop) * s.head);
  const dark = C('#241c17');
  neck.add(
    piece(
      skin(
        `${s.id}:neck`,
        both(melt(s.headR * 0.8, rod(v(-0.2, -0.1), v(nx, ny), s.neckR, s.headR * 0.85), rod(v(nx, ny), nose, s.headR, s.headR * 0.62), rod(v(nx - s.headR * 0.4, ny + s.headR * 0.6, s.headR * 0.5), v(nx - s.headR * 1, ny + s.headR * 1.3, s.headR * 1.1), s.headR * 0.28, s.headR * 0.1))),
        [-s.neckR * 1.5, -s.neckR * 1.7, -s.neckR * 1.5, Math.max(nose.x, nx) + s.headR * 1.4, Math.max(ny, 0) + s.headR * 2.4, s.neckR * 1.5],
        Math.max(0.09, cell * 0.7),
        (x, y, z) => (v(x, y, 0).distanceTo(nose) < s.headR * 0.8 ? dark : s.paint(x + h * 0.85, y + mid + s.deep * 0.35, z)),
      ),
    ),
  );
  if (s.mane) {
    const m = s.mane;
    const n = v(-ny, nx).normalize();
    const crest = piece(skin(`${s.id}:mane`, (x, y, z) => ball(x, y, z * 3.2, nx * 0.5 + n.x * s.neckR * 0.75, ny * 0.5 + n.y * s.neckR * 0.75, 0, Math.hypot(nx, ny) * 0.62, m.h, m.h * 0.9), [-3, -2, -0.8, nx + 2, ny + 2.4, 0.8], 0.14, () => C(m.c)));
    crest.geometry.computeVertexNormals();
    // laid along the neck
    if (!crest.geometry.userData.laid) {
      crest.geometry.translate(-(nx * 0.5 + n.x * s.neckR * 0.75), -(ny * 0.5 + n.y * s.neckR * 0.75), 0).rotateZ(Math.atan2(ny, nx)).translate(nx * 0.5 + n.x * s.neckR * 0.75, ny * 0.5 + n.y * s.neckR * 0.75, 0);
      crest.geometry.userData.laid = true;
    }
    neck.add(crest);
  }
  const along = v(Math.cos(s.droop), -Math.sin(s.droop));
  eyes(neck, nx + along.x * s.headR * 0.7 - along.y * s.headR * 0.3, ny + along.y * s.headR * 0.7 + along.x * s.headR * 0.3, s.headR * 0.8, s.headR * 0.14);
  const head = new THREE.Group();
  head.position.set(nx, ny, 0);
  dress?.(head);
  neck.add(head);
  const tail = piece(skin(`${s.id}:tail`, melt(0.1, rod(v(0, 0), v(-0.25, -s.deep * 1.2), 0.09, 0.05), egg(-0.3, -s.deep * 1.5, 0, 0.12, s.deep * 0.4, 0.12)), [-0.7, -s.deep * 2.1, -0.4, 0.3, 0.3, 0.4], 0.1, (_x, y) => (y < -s.deep ? C(s.tuft) : s.paint(-h, mid, 0.5))));
  tail.position.set(-h - s.deep * 0.35, mid + s.deep * 0.5, 0);
  const hip = mid - s.deep * 0.25;
  return assemble([body, neck, tail], { geo: leg(`${s.id}:leg`, hip, [[0, s.legR * 1.9], [0.35, s.legR * 1.15], [0.55, s.legR], [1, s.legR * 0.8]], s.shin ?? ((x, y, z) => s.paint(x, y + hip, z)), Math.max(0.1, s.legR * 0.5), 0.05), at: [[h * 0.72, hip, s.wide * 0.55], [h * 0.72, hip, -s.wide * 0.55], [-h * 0.78, hip, s.wide * 0.55], [-h * 0.78, hip, -s.wide * 0.55]], swing: 0.34 }, s.stride, (t) => {
    tail.rotation.x = Math.sin(t * 2.3 + seed) * 0.45;
    neck.rotation.y = Math.sin(t * 0.4 + seed) * 0.14;
  }, { neck, tail });
}

const INK = C('#1b1716');
const CHALK = C('#f0ebe0');
const stripes: Paint = (x, y, z) => {
  const w = Math.sin(x * 5.4 + Math.sin(y * 1.7) * 1.2 + Math.abs(z) * 0.8);
  return mix(INK, CHALK, (w + 0.12) * 5);
};
export const zebra = (seed = 0) =>
  quad({ id: 'zebra', len: 4.4, back: 4.9, deep: 1.05, wide: 0.9, legR: 0.2, neck: [1.35, 1.55], neckR: 0.62, head: 1.45, headR: 0.42, droop: 0.75, paint: stripes, shin: (_x, y) => mix(INK, CHALK, (Math.sin(y * 9) + 0.2) * 5), mane: { c: '#2a2320', h: 0.36 }, tuft: '#1b1716', stride: 5 }, seed);

export const buffalo = (seed = 0) =>
  quad({ id: 'buffalo', len: 6.4, back: 5.6, deep: 1.75, wide: 1.45, legR: 0.36, neck: [1.7, 0.35], neckR: 1.05, head: 1.7, headR: 0.66, droop: 0.95, hump: 0.4, paint: worn('#3a312c', '#4d4038', 2, 3), tuft: '#17110e', stride: 6.4 }, seed, (head) => {
    // the boss across the brow and the great curling horns
    for (const s of [-1, 1]) head.add(horn([v(0.05, 0.62, 0), v(0, 0.7, s * 0.7), v(-0.05, 0.1, s * 1.7), v(0, 0.35, s * 2.35), v(0.05, 1.15, s * 2.1)], 0.42, BOSS));
  });

export const wildebeest = (seed = 0) =>
  quad({ id: 'gnu', len: 4.8, back: 4.7, deep: 1.05, wide: 0.75, legR: 0.18, neck: [1.35, 0.45], neckR: 0.6, head: 1.6, headR: 0.38, droop: 1.05, hump: 0.35, paint: worn('#5f5a58', '#4c4038', 2.4, 1.6), mane: { c: '#1c1614', h: 0.42 }, tuft: '#1c1614', stride: 5 }, seed, (head) => {
    for (const s of [-1, 1]) head.add(horn([v(0, 0.3, s * 0.1), v(0.1, 0.25, s * 0.75), v(0.1, 0.75, s * 1), v(0, 1.1, s * 0.7)], 0.13, HORN));
  });

export const impala = (seed = 0, ram = seed % 3 === 0) =>
  quad({ id: 'impala', len: 3, back: 3.3, deep: 0.62, wide: 0.48, legR: 0.1, neck: [0.75, 1.25], neckR: 0.32, head: 0.85, headR: 0.24, droop: 0.5, paint: worn('#a87446', '#e8d9c0', 1.9, 0.55), shin: () => C('#a87446'), tuft: '#f3ead8', stride: 3.4 }, seed, (head) => {
    if (ram) for (const s of [-1, 1]) head.add(horn([v(0, 0.2, s * 0.1), v(-0.3, 0.75, s * 0.32), v(-0.75, 1.15, s * 0.42), v(-0.7, 1.8, s * 0.26)], 0.06, HORN));
  });

export const warthog = (seed = 0) => {
  const b = quad({ id: 'warthog', len: 2.8, back: 2.5, deep: 0.72, wide: 0.6, legR: 0.13, neck: [0.6, 0.1], neckR: 0.5, head: 1.05, headR: 0.4, droop: 0.6, paint: worn('#7d6a5c', '#6b564a', 1, 1), mane: { c: '#4a2f20', h: 0.3 }, tuft: '#3a261b', stride: 2.6 }, seed, (head) => {
    for (const s of [-1, 1]) head.add(horn([v(0.7, -0.45, s * 0.28), v(0.8, -0.4, s * 0.55), v(0.72, 0, s * 0.62), v(0.55, 0.15, s * 0.5)], 0.07, IVORY));
  });
  // the tail goes straight up when it trots
  if (b.tail) b.tail.rotation.z = Math.PI * 0.95;
  return b;
};

// ---------- the rhino ----------

export function rhino(seed = 0): Beast {
  const coat = worn('#8f8880', '#75695e', 1.6, 2.6);
  const body = piece(skin('rhino', both(melt(1.1, egg(-0.2, 4, 0, 3.7, 1.95, 1.7), egg(2.2, 4.5, 0, 1.7, 1.75, 1.45), egg(-2.6, 4.2, 0, 1.5, 1.7, 1.5), egg(2.7, 5.6, 0, 1.1, 0.8, 0.7))), [-4.6, 1.6, -2.2, 4.4, 6.9, 2.2], 0.3, coat));
  const neck = new THREE.Group();
  neck.position.set(3.2, 4.6, 0);
  neck.add(piece(skin('rhead', both(melt(0.6, rod(v(-0.2, 0), v(1.3, -0.5), 1.25, 0.95), rod(v(1.3, -0.5), v(3.2, -1.7), 0.85, 0.58), egg(3.4, -1.85, 0, 0.55, 0.5, 0.62), rod(v(0.9, 0.3, 0.45), v(0.75, 1.15, 0.75), 0.24, 0.09))), [-1.8, -2.8, -1.7, 4.3, 1.6, 1.7], 0.22, coat)));
  neck.add(horn([v(3.35, -1.4), v(3.8, -0.6), v(3.9, 0.35), v(3.7, 1.1)], 0.36, HORN), horn([v(2.35, -0.6), v(2.6, 0), v(2.6, 0.55)], 0.28, HORN));
  eyes(neck, 1.95, -0.55, 0.8, 0.09);
  const tail = piece(skin('rtail', rod(v(0, 0), v(-0.3, -1.7), 0.14, 0.09), [-0.6, -2, -0.3, 0.3, 0.3, 0.3], 0.1, coat));
  tail.position.set(-4.05, 4.7, 0);
  return assemble([body, neck, tail], { geo: leg('rleg', 3, [[0, 0.95], [0.5, 0.62], [1, 0.58]], coat, 0.24, 0.1), at: [[2.1, 3, 0.85], [2.1, 3, -0.85], [-2.4, 3, 0.85], [-2.4, 3, -0.85]], swing: 0.3 }, 5.4, (t) => {
    neck.rotation.z = Math.sin(t * 0.33 + seed) * 0.12 - 0.05;
    neck.rotation.y = Math.sin(t * 0.24 + seed) * 0.2;
    tail.rotation.x = Math.sin(t * 1.6 + seed) * 0.4;
  }, { neck, tail });
}

// ---------- the hippo, up to its shoulders in the pool ----------

export function hippo(seed = 0): Beast & { yawn: (k: number) => void } {
  const top = C('#5f5653');
  const pink = C('#8f706a');
  const coat: Paint = (x, y, z) => mix(pink, top, (y - 0.5) / 1.4 + (hash(Math.round(x * 2), Math.round(y * 2), Math.round(z * 2)) - 0.5) * 0.2);
  const body = piece(skin('hippo', both(melt(1.2, egg(-1.2, 0.6, 0, 4.1, 1.9, 1.95), egg(2.3, 0.9, 0, 1.6, 1.5, 1.4))), [-5.8, -1.6, -2.4, 4.4, 2.9, 2.4], 0.32, coat), wet);
  const head = new THREE.Group();
  head.position.set(3.1, 1.3, 0);
  head.add(
    piece(
      skin('hhead', both(melt(0.55, egg(0.6, 0.15, 0, 1.35, 0.85, 1), egg(2.5, 0.05, 0, 1.05, 0.72, 1.15), egg(3, 0.55, 0.5, 0.35, 0.28, 0.28), egg(0.75, 0.95, 0.62, 0.34, 0.32, 0.3), rod(v(-0.15, 0.7, 0.75), v(-0.25, 1.25, 1.05), 0.2, 0.12))), [-1.2, -1.1, -1.6, 3.9, 1.6, 1.6], 0.17, (x, y, z) => (y < -0.35 && x > 0.6 ? C('#d98f86') : coat(x, y + 1.2, z))),
      wet,
    ),
  );
  eyes(head, 0.95, 1.06, 0.82, 0.12);
  // the lower jaw: it drops right open for a yawn, tusks and all
  const jaw = new THREE.Group();
  jaw.position.set(0.5, -0.45, 0);
  jaw.add(piece(skin('hjaw', both(melt(0.4, egg(1, -0.15, 0, 1.4, 0.42, 0.85), egg(1.9, -0.15, 0, 0.75, 0.45, 0.98))), [-0.8, -0.9, -1.3, 3, 0.7, 1.3], 0.17, (x, y, z) => (y > 0.05 ? C('#e09a90') : coat(x, y + 0.9, z))), wet));
  for (const s of [-1, 1]) jaw.add(horn([v(2.15, 0, s * 0.62), v(2.3, 0.5, s * 0.72), v(2.2, 0.85, s * 0.68)], 0.15, IVORY));
  head.add(jaw);
  const g = new THREE.Group();
  g.userData.hd = 'keep';
  g.add(body, head);
  return {
    g,
    walk: () => {},
    idle: (t) => {
      head.rotation.y = Math.sin(t * 0.27 + seed) * 0.2;
      body.rotation.x = Math.sin(t * 0.5 + seed) * 0.03;
    },
    yawn: (k) => {
      jaw.rotation.z = -k * 0.95;
      head.rotation.z = k * 0.5;
    },
  };
}

// ---------- the cats ----------

const TAWNY = worn('#bd9058', '#ead6ad', 1.3, 1);
const rosettes: Paint = (x, y, z) => {
  const c = cells(x * 2.6, y * 2.6, z * 2.6);
  const base = mix(C('#f0e2c2'), C('#d9a556'), (y - 0.4) / 0.9);
  return c.near > 0.2 && c.near < 0.36 && c.gap > 0.1 ? C('#241a12') : c.near <= 0.2 ? mix(base, C('#a86f2e'), 0.6) : base;
};
type Cat = { id: string; paint: Paint; size: number; mane?: boolean };
function catHead(c: Cat, seed: number) {
  const head = new THREE.Group();
  const pale = C('#f1e2c4');
  head.add(piece(skin(`${c.id}:head`, both(melt(0.25, egg(0, 0, 0, 0.72, 0.62, 0.58), egg(0.62, -0.18, 0, 0.42, 0.32, 0.34), egg(0.55, -0.42, 0, 0.32, 0.2, 0.24), egg(-0.12, 0.6, 0.42, 0.16, 0.24, 0.2))), [-1, -0.9, -0.95, 1.3, 1.1, 0.95], 0.1, (x, y, z) => (x > 0.92 && y > -0.22 && Math.abs(z) < 0.17 ? C('#3a241c') : x > 0.45 && y < -0.2 ? pale : c.paint(x, y + 2.4, z)))));
  eyes(head, 0.56, 0.16, 0.3, 0.075);
  if (c.mane) {
    // the mane: a great shaggy ruff, darker toward the chest
    const ruff = both(melt(0.5, egg(-0.45, 0.05, 0, 0.85, 1.25, 1.15), egg(-0.6, -0.9, 0, 0.95, 1, 0.8)));
    head.add(
      piece(
        skin('mane', (x, y, z) => ruff(x, y, z) + 0.075 * Math.sin(Math.atan2(z, y + 0.3) * 26 + Math.sin(x * 4) * 1.5), [-1.9, -2.3, -1.6, 0.8, 1.7, 1.6], 0.12, (x, y) => mix(C('#4a2a14'), C('#a8672a'), (x + 1.1) / 1.2 + y * 0.12)),
      ),
    );
  }
  head.userData.seed = seed;
  return head;
}
function catTail(c: Cat) {
  return piece(skin(`${c.id}:tail`, melt(0.1, rod(v(0, 0), v(-1.3, -1.3), 0.17, 0.11), rod(v(-1.3, -1.3), v(-2.4, -1.1), 0.11, 0.08), egg(-2.55, -1.05, 0, 0.26, 0.17, 0.17)), [-3.1, -1.8, -0.5, 0.4, 0.4, 0.5], 0.09, (x, y, z) => (x < -2.35 ? C('#2a1a10') : c.paint(x, y + 2.4, z))));
}
// on its feet, padding along
function catWalking(c: Cat, seed: number): Beast {
  const body = piece(skin(`${c.id}:walk`, both(melt(0.7, egg(0, 2.55, 0, 2.3, 0.72, 0.62), egg(1.45, 2.65, 0, 0.95, 0.88, 0.62), egg(-1.6, 2.6, 0, 0.95, 0.82, 0.6), rod(v(1.8, 2.9), v(2.6, 3.3), 0.62, 0.48))), [-3, 1.4, -1.1, 3.4, 4, 1.1], 0.17, c.paint));
  const head = catHead(c, seed);
  head.position.set(2.95, 3.35, 0);
  const tail = catTail(c);
  tail.position.set(-2.35, 2.9, 0);
  const b = assemble([body, head, tail], { geo: leg(`${c.id}:leg`, 2.45, [[0, 0.5], [0.4, 0.28], [0.8, 0.2], [1, 0.22]], (x, y, z) => c.paint(x, y + 2.45, z), 0.13, 0.1), at: [[1.45, 2.45, 0.38], [1.45, 2.45, -0.38], [-1.6, 2.45, 0.38], [-1.6, 2.45, -0.38]], swing: 0.42 }, 4.2, (t) => {
    head.rotation.y = Math.sin(t * 0.5 + seed) * 0.35;
    tail.rotation.y = Math.sin(t * 1.1 + seed) * 0.4;
  }, { tail });
  b.g.scale.setScalar(c.size);
  return b;
}
// lying with its head up, front paws out: the king on his rock
function catLying(c: Cat, seed: number): Beast {
  const g = new THREE.Group();
  g.userData.hd = 'keep';
  const body = piece(
    skin(`${c.id}:lie`, both(melt(0.5, egg(-0.2, 0.85, 0, 2.3, 0.82, 0.78), egg(1.3, 1.15, 0, 0.9, 1.05, 0.68), egg(-1.7, 0.85, 0.35, 0.95, 0.8, 0.6), rod(v(1.3, 0.35, 0.45), v(3, 0.22, 0.42), 0.32, 0.22), egg(3.1, 0.2, 0.42, 0.34, 0.2, 0.25), rod(v(-1.4, 0.25, 0.85), v(-0.1, 0.2, 0.95), 0.3, 0.2), rod(v(1.5, 1.6), v(2, 2.3), 0.62, 0.48))), [-3, -0.15, -1.5, 3.7, 3, 1.5], 0.17, (x, y, z) => c.paint(x, y + 1.15, z)),
  );
  const head = catHead(c, seed);
  head.position.set(2.3, 2.5, 0);
  const tail = catTail(c);
  tail.position.set(-2.3, 1, 0);
  tail.rotation.x = 1.2;
  g.add(body, head, tail);
  g.scale.setScalar(c.size);
  return {
    g,
    tail,
    walk: () => {},
    idle: (t) => {
      const look = Math.sin(t * 0.23 + seed * 1.7);
      head.rotation.y = look * 0.7;
      head.rotation.z = Math.sin(t * 0.8 + seed) * 0.03;
      tail.rotation.y = Math.max(0, Math.sin(t * 0.9 + seed)) * 0.5;
    },
  };
}
const LION: Cat = { id: 'lion', paint: TAWNY, size: 1.25, mane: true };
const LIONESS: Cat = { id: 'lioness', paint: TAWNY, size: 1.08 };
const CUB: Cat = { id: 'lioness', paint: TAWNY, size: 0.5 };
const LEOPARD: Cat = { id: 'leopard', paint: rosettes, size: 0.95 };
const cats = { lion: LION, lioness: LIONESS, cub: CUB, leopard: LEOPARD };
export const cat = (kind: keyof typeof cats, lying: boolean, seed = 0): Beast => (lying ? catLying : catWalking)(cats[kind], seed);

// ---------- the crocodile, on the bank ----------

export function crocodile(seed = 0): Beast {
  const top = C('#747a50');
  const under = C('#b5ab82');
  const paint: Paint = (x, y, z) => mix(under, mix(top, C('#565c3c'), Math.sin(x * 4) * 0.6 + Math.abs(z)), (y - 0.25) * 4);
  const g = new THREE.Group();
  g.userData.hd = 'keep';
  const f = both(melt(0.4, egg(0, 0.7, 0, 3, 0.62, 0.95), rod(v(2.4, 0.7), v(4.1, 0.7), 0.6, 0.5), rod(v(4.1, 0.62), v(6.3, 0.48), 0.45, 0.24), egg(4.1, 1.05, 0.28, 0.2, 0.18, 0.16), rod(v(-2.4, 0.65), v(-7, 0.3), 0.72, 0.1), rod(v(1.6, 0.5, 0.8), v(1.9, 0.12, 1.6), 0.26, 0.16), rod(v(-1.7, 0.5, 0.8), v(-1.9, 0.12, 1.6), 0.28, 0.17)));
  // the ridges down its back
  g.add(piece(skin('croc', (x, y, z) => f(x, y, z) - (y > 0.75 && x < 2.6 ? 0.09 * Math.max(0, Math.sin(x * 9)) * Math.max(0, Math.cos(z * 7)) : 0), [-7.4, -0.15, -2, 6.8, 1.6, 2], 0.17, paint), wet));
  eyes(g, 4.2, 1.18, 0.3, 0.08);
  return { g, walk: () => {}, idle: (t) => (g.rotation.z = Math.sin(t * 0.4 + seed) * 0.004) };
}

// the one that takes your ball (looks/crocs.ts): the same animal with a mouth that opens. The jaws meet at x 3.6 to 6.5
export function snapper() {
  const top = C('#6d7348');
  const under = C('#c9bf96');
  const gum = C('#e79a8c');
  const hidePaint: Paint = (x, y, z) => mix(under, mix(top, C('#4f5536'), Math.sin(x * 4) * 0.6 + Math.abs(z)), (y - 0.25) * 4);
  const g = new THREE.Group();
  g.userData.hd = 'keep';
  const trunk = both(melt(0.4, egg(0, 0.7, 0, 3, 0.68, 1.02), rod(v(2.2, 0.7), v(3.7, 0.72), 0.66, 0.6), rod(v(1.6, 0.5, 0.8), v(2.3, 0.05, 1.8), 0.27, 0.16), rod(v(-1.7, 0.5, 0.8), v(-1.9, 0.05, 1.7), 0.29, 0.17)));
  g.add(piece(skin('snap', (x, y, z) => trunk(x, y, z) - (y > 0.75 ? 0.1 * Math.max(0, Math.sin(x * 9)) * Math.max(0, Math.cos(z * 7)) : 0), [-3.5, -0.3, -2.2, 4.6, 1.7, 2.2], 0.17, hidePaint), wet));
  const tail = new THREE.Group();
  tail.position.set(-2.3, 0.65, 0);
  tail.add(piece(skin('snaptail', both(melt(0.3, rod(v(0.3, 0), v(-4.8, -0.35), 0.72, 0.12))), [-5.3, -1, -1, 1.3, 1, 1], 0.17, (x, y, z) => hidePaint(x - 2.3, y + 0.65, z)), wet));
  g.add(tail);
  const jaws = [1, -1].map((s) => {
    const j = new THREE.Group();
    j.position.set(3.5, 0.72, 0);
    const f = s > 0 ? both(melt(0.25, rod(v(0, 0.16), v(2.9, 0.1), 0.52, 0.3), egg(2.8, 0.2, 0, 0.36, 0.22, 0.34), egg(0.7, 0.62, 0.32, 0.24, 0.22, 0.18))) : both(melt(0.25, rod(v(0, -0.14), v(2.8, -0.1), 0.46, 0.25)));
    j.add(piece(skin(`snapjaw${s}`, (x, y, z) => Math.max(f(x, y, z), -s * y), [-0.8, -0.8, -0.8, 3.5, 1.1, 0.8], 0.12, (x, y, z) => (s * y < 0.06 && x > 0.1 ? gum : s > 0 ? hidePaint(x, y + 0.7, z) : under)), wet));
    // teeth, both sides and round the front
    for (let i = 0; i < 9; i++)
      for (const side of [-1, 1]) {
        const t = piece(TOOTH, IVORY);
        const x = 0.75 + i * 0.27;
        t.position.set(x, -s * 0.1, side * (0.44 - x * 0.075));
        t.rotation.x = s > 0 ? Math.PI : 0;
        t.scale.setScalar(i % 3 ? 0.8 : 1.25);
        j.add(t);
      }
    if (s > 0) eyes(j, 0.86, 0.72, 0.42, 0.11);
    g.add(j);
    return j;
  });
  return {
    g,
    open: (k: number) => {
      jaws[0].rotation.z = k * 0.85;
      jaws[1].rotation.z = -k * 0.5;
    },
    thrash: (t: number) => (tail.rotation.y = Math.sin(t * 13) * 0.45),
  };
}
const TOOTH = new THREE.ConeGeometry(0.07, 0.3, 5);

// ---------- a herd, far off: one still shape drawn many times ----------

// one standing off the line of play: cut from bigger cells, a third of the triangles
export function lighter<T>(make: () => T): T {
  coarse = 1.6;
  const b = make();
  coarse = 1;
  return b;
}

const herds = new Map<string, THREE.BufferGeometry>();
export function still(id: string, make: () => Beast) {
  let g = herds.get(id);
  if (g) return g;
  coarse = 2.6;
  const b = make();
  coarse = 1;
  b.g.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  b.g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.material === EYE) return;
    const c = m.geometry.clone().applyMatrix4(m.matrixWorld);
    c.userData = {};
    if (!c.attributes.color) {
      const q = (m.material as THREE.MeshStandardMaterial).color;
      c.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: c.attributes.position.count }, () => [q.r, q.g, q.b]).flat(), 3));
    }
    c.deleteAttribute('uv');
    parts.push(c);
  });
  g = mergeGeometries(parts);
  g.userData.shared = true;
  herds.set(id, g);
  return g;
}
export function herd(id: string, make: () => Beast, at: { x: number; y: number; z: number; rot: number; k: number }[]) {
  const o = new THREE.InstancedMesh(still(id, make), hide, at.length);
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  at.forEach((p, i) => o.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(up, p.rot), new THREE.Vector3(p.k, p.k, p.k))));
  o.userData.hd = 'keep';
  o.receiveShadow = true;
  return o;
}

// An animal was nine or ten draws, and there are dozens. Whatever doesn't move by itself is joined to the part it rides on:
// eyes and horns always, and the legs of one that only ever stands about (`stands`). What moves is found by watching it.
const TRIM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
export function tidy(b: Beast, stands = false): Beast {
  const nodes: THREE.Object3D[] = [];
  b.g.traverse((o) => void nodes.push(o));
  const where = () => nodes.map((o) => (o.updateMatrix(), o.matrix.elements.join()));
  const moves = new Set<THREE.Object3D>([b.g]);
  for (const o of [b.neck, b.tail]) if (o) moves.add(o);
  nodes.forEach((o) => o.updateMatrix());
  if (stands) {
    const first = where();
    for (let i = 1; i < 40; i++) {
      b.idle(i * 5.37);
      where().forEach((m, k) => m !== first[k] && moves.add(nodes[k]));
    }
    b.idle(0);
    nodes.forEach((o) => o.updateMatrix());
  }
  const sets = new Map<string, { to: THREE.Object3D; coat: THREE.Material; list: { m: THREE.Mesh; at: THREE.Matrix4 }[] }>();
  for (const o of nodes) {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.children.length || moves.has(m)) continue;
    const mm = m.material as THREE.MeshStandardMaterial;
    const trim = [EYE, HORN, BOSS, IVORY].includes(mm);
    if (!trim && !(stands && (mm === hide || mm === wet) && m.geometry.attributes.color)) continue;
    const at = m.matrix.clone();
    let to = m.parent!;
    // (walking, only its own joint is known to carry it)
    while (stands && !moves.has(to) && to !== b.g) {
      at.premultiply(to.matrix);
      to = to.parent!;
    }
    const key = `${to.id}|${trim ? 'trim' : mm.id}`;
    const set = sets.get(key) ?? { to, coat: trim ? TRIM : mm, list: [] };
    set.list.push({ m, at });
    sets.set(key, set);
  }
  for (const { to, coat, list } of sets.values()) {
    if (list.length < 2) continue;
    const flat = list.some(({ m }) => !m.geometry.index);
    const geo = mergeGeometries(
      list.map(({ m, at }) => {
        const g = (flat && m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(at);
        g.userData = {};
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.color) {
          const q = (m.material as THREE.MeshStandardMaterial).color;
          g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [q.r, q.g, q.b][i % 3]), 3));
        }
        return g;
      }),
    );
    if (!geo) continue;
    for (const { m } of list) m.removeFromParent();
    to.add(piece(geo, coat));
  }
  return b;
}

// standing about: ears, tails and a slow look round
export const linger = (b: Beast, anim: Anim) => {
  anim.push((clock) => b.idle(clock));
  return tidy(b, true).g;
};
