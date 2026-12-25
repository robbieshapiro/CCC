// A golfer's body and the clothes on it: one continuous skin over a skeleton, so shoulders, elbows and knees bend
// instead of hinging. Lengths are the golfer's own (about 6 to the top of the head); the origin is the middle of the
// hips, facing +z. The body is modelled with the arms held out a little; rig.ts then puts it in a pose.
import * as THREE from 'three';
import { shared } from '../body';
import type { Bottoms, Build } from '../golfer';
import { ball, limbField, profile, smax, smin, step, surface, wrapUv, type Box, type Field } from './field';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// how each build differs: shoulders, chest, waist, hips, limbs, and how far the belly and the bust come forward
type Shape = { sh: number; chest: number; waist: number; hip: number; limb: number; belly: number; bust: number };
export const SHAPE: Record<Build, Shape> = {
  slim: { sh: 0.92, chest: 0.88, waist: 0.86, hip: 0.92, limb: 0.9, belly: 0, bust: 0 },
  regular: { sh: 1, chest: 1, waist: 1, hip: 1, limb: 1, belly: 0, bust: 0 },
  athletic: { sh: 1.12, chest: 1.12, waist: 0.94, hip: 0.98, limb: 1.12, belly: 0, bust: 0.02 },
  curvy: { sh: 0.9, chest: 0.9, waist: 0.82, hip: 1.1, limb: 0.94, belly: 0, bust: 0.1 },
  broad: { sh: 1.13, chest: 1.16, waist: 1.16, hip: 1.08, limb: 1.12, belly: 0.05, bust: 0 },
  heavy: { sh: 1.1, chest: 1.18, waist: 1.36, hip: 1.18, limb: 1.18, belly: 0.17, bust: 0.02 },
};

// the skeleton's lengths, and where its joints are as modelled
export const ARM = { upper: 1.12, fore: 1.06 };
export const LEG = { thigh: 1.42, shin: 1.4 };
export const HIP_Y = 3.05;
export const HEAD_AT = 1.93; // the head's pivot above the hips
export const SHOULDER_Y = 1.55;
export const shoulderX = (b: Build) => 0.55 * SHAPE[b].sh;
export const hipX = (b: Build) => 0.25 * SHAPE[b].hip;
const LEAN = 0.72; // how far out the arms are held as modelled
export const armDir = (side: number) => V(Math.sin(LEAN) * side, -Math.cos(LEAN), 0);

export const BONES = ['hips', 'spine', 'head', 'shoulder-', 'upper-', 'fore-', 'shoulder+', 'upper+', 'fore+', 'thigh-', 'shin-', 'thigh+', 'shin+'] as const;
export function jointsOf(b: Build): THREE.Vector3[] {
  const out: THREE.Vector3[] = [V(0, 0, 0), V(0, 0, 0), V(0, HEAD_AT, 0)];
  for (const side of [-1, 1]) {
    const s = V(shoulderX(b) * side, SHOULDER_Y, 0);
    out.push(s, s, s.clone().addScaledVector(armDir(side), ARM.upper));
  }
  for (const side of [-1, 1]) {
    const h = V(hipX(b) * side, 0, 0);
    out.push(h, h.clone().add(V(0, -LEG.thigh, 0)));
  }
  return out;
}

// ---------- the body ----------

function torsoField(b: Build): Field {
  const s = SHAPE[b];
  const sx = shoulderX(b);
  const belt = limbField(V(-sx * 0.72, SHOULDER_Y - 0.02, -0.02), V(sx * 0.72, SHOULDER_Y - 0.02, -0.02), () => 0.185 * s.chest);
  const neck = limbField(V(0, 1.55, -0.04), V(0, 2.2, 0), () => 0.165);
  return (x, y, z) => {
    const ax = Math.abs(x);
    // the pelvis, the waist, the ribs, the shoulders, the slope up to the neck
    let d = ball(ax, y, z, 0, 0.0, -0.02, 0.45 * s.hip, 0.36, 0.31 * s.hip);
    d = smin(d, ball(ax, y, z, 0.17 * s.hip, -0.1, -0.13, 0.22 * s.hip, 0.24, 0.21 * s.hip), 0.14);
    d = smin(d, ball(ax, y, z, 0, 0.55, 0, 0.39 * s.waist, 0.62, 0.27 * s.waist), 0.2);
    d = smin(d, ball(ax, y, z, 0, 1.14, 0, 0.47 * s.chest, 0.6, 0.32 * s.chest), 0.2);
    if (s.belly) d = smin(d, ball(ax, y, z, 0, 0.5, 0.1 + s.belly * 0.5, 0.36 * s.waist, 0.42, 0.24 + s.belly), 0.24);
    if (s.bust) d = smin(d, ball(ax, y, z, 0.18, 1.2, 0.17 + s.bust, 0.17, 0.18, 0.13 + s.bust * 0.5), 0.14);
    d = smin(d, belt(x, y, z), 0.2);
    d = smin(d, ball(ax, y, z, 0.2 * s.sh, 1.68, -0.05, 0.24 * s.sh, 0.16, 0.16), 0.14);
    return smin(d, neck(x, y, z), 0.12);
  };
}

// the arms, both at once; ease: how much bigger than the arm (a sleeve)
function armsField(b: Build, fat = 1, ease = 0): Field {
  const s = SHAPE[b];
  const k = s.limb * fat;
  const make = (side: number) => {
    const a = V(shoulderX(b) * side, SHOULDER_Y, 0);
    const e = a.clone().addScaledVector(armDir(side), ARM.upper);
    const w = e.clone().addScaledVector(armDir(side), ARM.fore + 0.04);
    const up = limbField(a, e, (t) => profile([[0, 0.178 * k], [0.35, 0.158 * k], [0.75, 0.124 * k], [1, 0.112 * k]])(t) + ease);
    const lo = limbField(e, w, (t) => profile([[0, 0.112 * k], [0.25, 0.124 * k], [0.75, 0.082], [1, 0.068]])(t) + ease * (1 - 0.6 * step(0.35, 1, t)), 0.9);
    return [up, lo];
  };
  const [lu, ll] = make(-1);
  const [ru, rl] = make(1);
  return (x, y, z) => (x < 0 ? smin(lu(x, y, z), ll(x, y, z), 0.06) : smin(ru(x, y, z), rl(x, y, z), 0.06));
}

function legsField(b: Build, r: (t: number) => number, back = 0): Field {
  const hx = hipX(b);
  const a = V(0, 0.02, 0);
  const e = V(0, -LEG.thigh - LEG.shin, 0);
  const leg = limbField(a, e, r);
  // back: the calf sits behind the shin bone
  return (x, y, z) => leg(Math.abs(x) - hx, y, z + back * step(-1.5, -1.85, y) * (1 - step(-2.1, -2.7, y)));
}

const armShare = (b: Build, x: number, y: number) => {
  const side = x < 0 ? -1 : 1;
  const d = armDir(side);
  return ((x - shoulderX(b) * side) * d.x + (y - SHOULDER_Y) * d.y) / ARM.upper;
};

// ---------- which bones move which part ----------

function skin(g: THREE.BufferGeometry, b: Build, torso: Field) {
  const p = g.attributes.position;
  const arms = armsField(b);
  const ix = new Uint16Array(p.count * 4);
  const wt = new Float32Array(p.count * 4);
  const w = new Float32Array(BONES.length);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    w.fill(0);
    // up the middle: hips, spine, head
    const spine = step(0.02, 0.5, y);
    const head = step(1.86, 2.1, y);
    // the arm's share: where the arm's surface is nearer than the body's
    const t = armShare(b, x, y);
    const toArm = arms(x, y, z);
    const near = step(0.13, -0.13, toArm - torso(x, y, z)) * step(-0.16, 0.16, t);
    const arm = Math.max(near, step(0.3, 0.5, t) * step(-0.02, 0.1, torso(x, y, z)) * (Math.abs(x) > shoulderX(b) ? 1 : 0) * step(0.26, 0.14, toArm));
    const o = x < 0 ? 3 : 6;
    const fore = step(0.86, 1.14, t);
    const up = step(0.02, 0.42, t);
    w[o] = arm * (1 - fore) * (1 - up);
    w[o + 1] = arm * (1 - fore) * up;
    w[o + 2] = arm * fore;
    // the leg's share, each side its own, meeting in the middle at the seat
    const leg = (1 - arm) * step(0.06, -0.42, y);
    const right = step(-0.07, 0.07, x);
    const shin = step(-LEG.thigh + 0.17, -LEG.thigh - 0.17, y);
    w[9] = leg * (1 - right) * (1 - shin);
    w[10] = leg * (1 - right) * shin;
    w[11] = leg * right * (1 - shin);
    w[12] = leg * right * shin;
    const body = (1 - arm) * (1 - leg / Math.max(1e-4, 1 - arm));
    w[0] = body * (1 - spine);
    w[1] = body * spine * (1 - head);
    w[2] = body * spine * head;
    // the four that matter most
    const best = [...w.keys()].sort((m, n) => w[n] - w[m]).slice(0, 4);
    const sum = best.reduce((q, m) => q + w[m], 0) || 1;
    best.forEach((m, c) => {
      ix[i * 4 + c] = m;
      wt[i * 4 + c] = w[m] / sum;
    });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
  return g;
}

// ---------- the clothes ----------

export type Sleeve = 'short' | 'long' | 'none';
// how a top sits: how loose, tucked in at the belt or hanging over it, how far up the neck, how creased
export type Cut = { ease: number; sleeve: Sleeve; tucked: boolean; puff?: number; neck?: 'open' | 'high'; hem?: number; crease?: number };

const cell = (coarse: boolean) => (coarse ? 0.115 : 0.056);
const reach = (b: Build): Box => {
  const x = shoulderX(b) + (ARM.upper + ARM.fore) * Math.sin(LEAN) + 0.35;
  return [-x, -0.35, -0.75, x, 2.15, 0.95];
};
const topBox = (b: Build, c: Cut): Box => {
  const box = reach(b);
  box[1] = Math.min(box[1], (c.hem ?? 0) - 0.14);
  return box;
};

// creases, as cloth hangs: across the waist where it's tucked in, up from the hip to the armpit, round the elbow
function creases(b: Build, x: number, y: number, z: number, amt: number) {
  const ax = Math.abs(x);
  const t = armShare(b, x, y);
  const onArm = step(0.1, 0.3, t) * step(shoulderX(b) * 0.95, shoulderX(b) * 1.15, ax);
  const body = 1 - onArm;
  const waist = step(0.95, 0.35, y) * step(-0.1, 0.12, y);
  // never level rings: each side pulls its own way, and they come and go round the body
  const wob = Math.sin(x * 5.1 + 0.7) * 0.9 + Math.sin(z * 6.3 + x * 2) * 0.9;
  let d = body * waist * 0.011 * Math.sin(y * 19 + wob * 2.2 + ax * 9) * (0.55 + 0.45 * Math.sin(x * 7 + z * 5 + y * 3));
  // drawn up toward the armpit
  d += body * step(0.75, 1.15, y) * step(1.5, 1.2, y) * step(0.16, 0.36, ax) * 0.013 * Math.sin((ax * 0.8 - y * 0.75) * 24 + z * 5);
  const elbow = Math.exp(-(((t - 1) / 0.24) ** 2));
  d += onArm * (elbow * 0.014 * Math.sin(t * 27 + z * 14) * (0.6 + 0.4 * Math.sin(z * 11 + 1)) + 0.004 * Math.sin(t * 19 + z * 9));
  return d * amt;
}

const topCache = new Map<string, Field>();
// the outside of a top, as a field: what badges, ties and zips are laid on
export function topField(b: Build, c: Cut): Field {
  const key = `${b}|${JSON.stringify(c)}`;
  const hit = topCache.get(key);
  if (hit) return hit;
  const torso = torsoField(b);
  const arms = armsField(b, 1, c.ease * 0.75 + (c.sleeve === 'short' ? 0.034 : 0.022));
  const hem = c.hem ?? (c.tucked ? 0.1 : -0.12);
  const hangX = 0.5 * SHAPE[b].hip + c.ease;
  const hangZ = 0.35 * SHAPE[b].hip + c.ease;
  const f: Field = (x, y, z) => {
    // tucked in, it blouses a little over the belt; loose, it hangs off the chest
    const ease = c.ease + (c.tucked ? 0.045 * step(0.08, 0.26, y) * step(0.8, 0.3, y) : 0.035 * step(1.1, 0.2, y));
    let body = torso(x, y, z) - ease;
    // a jacket hangs straight from the hips rather than clinging to them
    if (hem < -0.3) body = smin(body, smax((Math.hypot(x / hangX, (z + 0.02) / hangZ) - 1) * hangZ, y - 0.3, 0.3), 0.16);
    let d = smax(body, hem - y, 0.03);
    if (c.sleeve !== 'none') {
      const t = armShare(b, x, y);
      let a = arms(x, y, z);
      a = c.sleeve === 'short' ? smax(a - 0.012 * step(0.3, 0.62, t), (t - 0.64) * ARM.upper, 0.055) : smax(a, t * ARM.upper - ARM.upper - ARM.fore * 0.97, 0.02);
      d = smin(d, a, 0.13);
    } else d = smax(d, Math.abs(x) - shoulderX(b) * 0.93, 0.06);
    if (c.puff) d -= c.puff * Math.abs(Math.sin(y * 9.4)) ** 0.7;
    d -= creases(b, x, y, z, c.crease ?? 1);
    // open round the neck, or up it
    if (c.neck === 'high') d = smax(d, y - 2.06, 0.03);
    else d = smax(d, -ball(x, y, z, 0, 2.02, 0.03, 0.205, 0.27, 0.2), 0.04);
    d = smax(d, y - (c.neck === 'high' ? 2.07 : 1.86), 0.03);
    return d;
  };
  topCache.set(key, f);
  return f;
}

const around = (b: Build) => (x: number, y: number, z: number): [number, number] => {
  const side = x < 0 ? -1 : 1;
  const t = armShare(b, x, y);
  if (t > 0.12 && Math.abs(x) > shoulderX(b) * 1.02) {
    // round the arm, and down it
    const d = armDir(side);
    const px = x - shoulderX(b) * side;
    const py = y - SHOULDER_Y;
    const across = px * d.y - py * d.x;
    return [(Math.atan2(across, z) / (Math.PI * 2) + 1) % 1, 1 - t * 0.55];
  }
  return [(Math.atan2(x, -z) / (Math.PI * 2) + 1) % 1, (y + 0.1) / 2];
};

export const topGeo = (b: Build, c: Cut, coarse = false) =>
  shared(`top|${b}|${JSON.stringify(c)}|${coarse}`, () => {
    const g = surface(topField(b, c), topBox(b, c), cell(coarse), (x, y, z) => 1 + Math.min(0, creases(b, x, y, z, c.crease ?? 1)) * 9);
    return skin(wrapUv(g, around(b)), b, torsoField(b));
  });

// A band round the body, a hair outside a top: a stripe across the chest, a belt, a ribbed hem
export const bandGeo = (b: Build, c: Cut, from: number, to: number, out: number, coarse = false) =>
  shared(`band|${b}|${JSON.stringify(c)}|${from}|${to}|${out}|${coarse}`, () => {
    const top = topField(b, { ...c, sleeve: 'none', hem: -1 });
    const seg = coarse ? 30 : 72;
    const rows: [number, number][] = [[0, -0.03], [0.05, 1], [0.35, 1.15], [0.65, 1.15], [0.95, 1], [1, -0.03]];
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const sx = Math.sin(a);
      const sz = -Math.cos(a);
      rows.forEach(([t, k]) => {
        const y = from + (to - from) * t;
        let lo = 0;
        let hi = 1.1;
        for (let it = 0; it < 14; it++) {
          const mid = (lo + hi) / 2;
          if (top(sx * mid, y, sz * mid) > 0) hi = mid;
          else lo = mid;
        }
        const r = hi + (k < 0 ? k : out * k);
        pos.push(sx * r, y, sz * r);
        uv.push(i / seg, t);
      });
    }
    const n = rows.length;
    for (let i = 0; i < seg; i++)
      for (let j = 0; j < n - 1; j++) {
        const q = i * n + j;
        idx.push(q, q + 1, q + n, q + 1, q + n + 1, q + n);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return skin(g, b, torsoField(b));
  });

// how each pair of bottoms runs down the leg: [share of the way to the ankle, radius]
const LEGS: Partial<Record<Bottoms, [number, number][]>> & { trousers: [number, number][] } = {
  trousers: [[0, 0.245], [0.2, 0.23], [0.48, 0.186], [0.75, 0.178], [1, 0.176]],
  slimtour: [[0, 0.24], [0.2, 0.222], [0.48, 0.166], [0.7, 0.16], [1, 0.14]],
  joggers: [[0, 0.25], [0.2, 0.235], [0.5, 0.182], [0.85, 0.155], [0.93, 0.15], [1, 0.118]],
  shorts: [[0, 0.245], [0.2, 0.236], [0.34, 0.245], [1, 0.245]],
  skirt: [[0, 0.2], [0.2, 0.18], [1, 0.17]], // the shorts under a skort
  plusfours: [[0, 0.265], [0.25, 0.28], [0.52, 0.315], [0.6, 0.27], [0.66, 0.17], [1, 0.17]],
};

export function bottomGeo(b: Build, kind: Bottoms, coarse = false) {
  const cut = kind === 'tartan' ? 'plusfours' : LEGS[kind] ? kind : 'trousers';
  return shared(`bottom|${b}|${cut}|${coarse}`, () => {
    const s = SHAPE[b];
    const r = profile(LEGS[cut]!);
    const L = LEG.thigh + LEG.shin;
    const k = Math.sqrt(s.limb * s.hip);
    const legs = legsField(b, (t) => r(t) * (1 + (k - 1) * (1 - t * 0.6)), cut === 'slimtour' ? 0.02 : 0);
    const torso = torsoField(b);
    const end = cut === 'skirt' ? -0.72 : cut === 'shorts' ? -1.12 : cut === 'plusfours' ? -1.86 : -L - 0.05;
    const full = cut === 'trousers' || cut === 'slimtour' || cut === 'joggers';
    const f: Field = (x, y, z) => {
      // (the seat ends where the legs take over, so it's a plain seam between them)
      const seat = smax(torso(x, y, z) - (cut === 'skirt' ? 0.01 : 0.03), -0.16 - 0.14 * step(0.02, -0.12, z) - y, 0.1);
      let d = smin(seat, legs(x, y, z), 0.06);
      // two legs, with daylight between them, from the inseam down
      d = smax(d, -Math.max(Math.abs(x) - 0.024, y + 0.36), 0.05);
      const ax = Math.abs(x) - hipX(b);
      // creases behind the knee and in the lap, and a break over the shoe
      const knee = Math.exp(-(((y + LEG.thigh) / 0.3) ** 2));
      const w = Math.sin(ax * 7 + z * 4);
      d -= 0.008 * knee * Math.sin(y * 21 + w * 2.2 + z * 9) * (0.5 + 0.5 * step(0.1, -0.15, z)) + 0.007 * step(-0.05, -0.3, y) * step(-0.75, -0.35, y) * Math.sin(y * 20 + ax * 20 + z * 3);
      if (full) d -= (cut === 'slimtour' ? 0.004 : 0.01) * step(-2.25, -2.7, y) * Math.sin(y * 27 + w * 2.4);
      // pressed down the front
      if (cut === 'trousers' || cut === 'slimtour') d -= 0.016 * Math.exp(-((ax / 0.035) ** 2)) * step(-0.25, -0.6, y) * (z > 0 ? 1 : 0.5);
      d = smax(d, y - 0.17, 0.02);
      return smax(d, end - y, 0.03);
    };
    const down = (x: number, y: number, z: number): [number, number] => [(Math.atan2(y > -0.15 ? x : Math.abs(x) - hipX(b), -z) / (Math.PI * 2) + 1) % 1, -y / 2.4];
    const g = surface(f, [-cell(coarse) * Math.ceil(0.95 / cell(coarse)), end - 0.12, -0.8, 0.95, 0.3, 0.85], cell(coarse), (_x, y) => (y < end + 0.05 ? 0.8 : 1));
    return skin(
      cut === 'plusfours' ? finer(wrapUv(g, down)) : wrapUv(g, down),
      b,
      torso,
    );
  });
}

// (a tartan's sett is woven small)
function finer(g: THREE.BufferGeometry) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3.5);
  return g;
}

// a pleated skort, swinging a little with the hips
export const skirtGeo = (b: Build) =>
  shared(`skirt|${b}`, () => {
    const body = torsoField(b);
    const thighs = legsField(b, () => 0.225 * SHAPE[b].limb * SHAPE[b].hip);
    const torso: Field = (x, y, z) => Math.min(body(x, y, z), thighs(x, y, z));
    const rows = 16;
    const seg = 120;
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const y = 0.17 - t * 1.22;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const cx = Math.sin(a);
        const cz = Math.cos(a);
        // out from the middle to the hips, then falling straight and flaring
        let r = 0.2;
        for (let it = 0; it < 14; it++) r += Math.max(-0.05, 0.035 - torso(cx * r, Math.max(y, -0.4), cz * r)) * 0.8;
        const pleat = Math.abs(((i / seg) * 20) % 1 - 0.5) * 2;
        r += step(0.2, 1, t) * 0.12 + (pleat - 0.5) * 0.06 * step(0.12, 0.6, t);
        pos.push(cx * r, y, cz * r);
        uv.push(i / seg, 1 - t);
        const c = 0.72 + 0.28 * (1 - step(0.12, 0.6, t) * (1 - pleat));
        col.push(c, c, c);
      }
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i;
        idx.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

// the skin that shows: neck and arms always, legs in shorts or a skort (and a sock's length of them to the ankle)
export const skinGeo = (b: Build, legs: boolean, coarse = false) =>
  shared(`skin|${b}|${legs}|${coarse}`, () => {
    const torso = torsoField(b);
    const arms = armsField(b);
    const k = Math.sqrt(SHAPE[b].limb);
    const leg = legsField(b, (t) => profile([[0, 0.235], [0.2, 0.215], [0.44, 0.15], [0.5, 0.146], [0.66, 0.163], [0.86, 0.105], [1, 0.09]])(t) * k, 0.035);
    // (the body's own chest shows at an open collar; the rest is under the clothes, so it isn't drawn)
    const f: Field = (x, y, z) => {
      let d = smax(torso(x, y, z), 1.62 - y, 0.05);
      d = Math.min(d, smax(arms(x, y, z), 0.3 * ARM.upper - armShare(b, x, y) * ARM.upper, 0.04));
      if (legs) d = Math.min(d, smax(leg(x, y, z), y + 0.55, 0.04));
      return d;
    };
    const box = reach(b);
    const top = surface(f, [box[0], -0.3, -0.5, box[3], 2.4, 0.6], coarse ? 0.1 : 0.048);
    if (!legs) return skin(top, b, torso);
    const low = surface(f, [-0.7, -LEG.thigh - LEG.shin - 0.12, -0.45, 0.7, -0.45, 0.45], coarse ? 0.1 : 0.048);
    return skin(join(top, low), b, torso);
  });

// the socks under shorts, or a plus-four's long ones
export const sockGeo = (b: Build, from: number, coarse = false) =>
  shared(`sock|${b}|${from}|${coarse}`, () => {
    const k = Math.sqrt(SHAPE[b].limb);
    const leg = legsField(b, (t) => profile([[0, 0.26], [0.5, 0.16], [0.66, 0.176], [0.86, 0.12], [1, 0.108]])(t) * k, 0.035);
    const end = -LEG.thigh - LEG.shin - 0.06;
    const f: Field = (x, y, z) => smax(leg(x, y, z) - 0.012 * step(from - 0.12, from - 0.06, y), Math.max(y - from, end - y), 0.02);
    const g = surface(f, [-0.7, end - 0.1, -0.45, 0.7, from + 0.1, 0.45], coarse ? 0.09 : 0.046);
    return skin(wrapUv(g, (x, y, z) => [(Math.atan2(Math.abs(x) - hipX(b), -z) / (Math.PI * 2) + 1) % 1, -y]), b, torsoField(b));
  });

function join(a: THREE.BufferGeometry, b: THREE.BufferGeometry) {
  const g = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'color']) {
    const x = a.attributes[n].array as Float32Array;
    const y = b.attributes[n].array as Float32Array;
    const all = new Float32Array(x.length + y.length);
    all.set(x);
    all.set(y, x.length);
    g.setAttribute(n, new THREE.BufferAttribute(all, 3));
  }
  const n = a.attributes.position.count;
  g.setIndex([...a.index!.array, ...Array.from(b.index!.array, (i) => i + n)]);
  return g;
}

// A shirt collar: a stand up the neck, folded over, open at the throat with a point either side. spread: how far the
// points sit apart; long: how far they reach.
export const collarGeo = (b: Build, c: Cut, long = 1) =>
  shared(`collar|${b}|${JSON.stringify(c)}|${long}`, () => {
    const f = topField(b, c);
    const n = 48;
    const pos: number[] = [];
    const idx: number[] = [];
    const open = 2.72;
    for (let i = 0; i <= n; i++) {
      const a = -open + (2 * open * i) / n; // 0 at the back of the neck
      const front = step(1.5, open, Math.abs(a));
      const sx = Math.sin(a);
      const sz = -Math.cos(a);
      const drop = 0.13 * (1 - Math.cos(a)) * 0.5;
      const point = step(2.0, open - 0.12, Math.abs(a)) * 0.085 * long;
      const rows: [number, number][] = [[0.192, 1.76], [0.195, 1.95 - drop], [0.215, 1.968 - drop], [0.245, 1.95 - drop], [0.262 + front * 0.012, 1.9 - drop - point * 0.45], [0.282 + front * 0.02, 1.845 - drop - point]];
      for (const [r, y] of rows) {
        let px = sx * r * 1.04;
        let py = y;
        let pz = sz * r - 0.01;
        // it lies on the shirt, never in it
        for (let it = 0; it < 4; it++) {
          const d = f(px, py, pz);
          if (r < 0.24 || d > 0.014) break;
          const e = 0.02;
          const gx = f(px + e, py, pz) - f(px - e, py, pz);
          const gy = f(px, py + e, pz) - f(px, py - e, pz);
          const gz = f(px, py, pz + e) - f(px, py, pz - e);
          const l = Math.hypot(gx, gy, gz) || 1;
          px += (gx / l) * (0.016 - d);
          py += (gy / l) * (0.016 - d);
          pz += (gz / l) * (0.016 - d);
        }
        pos.push(px, py, pz);
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 5; j++) {
        const q = i * 6 + j;
        idx.push(q, q + 6, q + 1, q + 1, q + 6, q + 7);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

// a hood let down: thick folds round the back of the neck, thinning to the throat
export const hoodGeo = () =>
  shared('hood2', () =>
    surface(
      (x, y, z) => {
        const a = Math.atan2(x, -(z + 0.02)); // 0 at the back
        const back = (1 + Math.cos(a)) / 2;
        const R = 0.225 + 0.06 * back;
        const q = Math.hypot(x, z + 0.02) - R;
        const drop = 1.84 + 0.05 * back;
        const roll = Math.hypot(q / 1.15, y - drop) - (0.04 + 0.075 * back + 0.008 * Math.sin(a * 6 + y * 14));
        // the point of it, hanging down between the shoulders
        return smin(roll, ball(x, y, z, 0, 1.7, -0.33, 0.2, 0.2, 0.09), 0.12);
      },
      [-0.5, 1.4, -0.6, 0.5, 2.1, 0.45],
      0.045,
    ),
  );

// The skirt of a coat or a robe, below its waist: falls from the hips clear of the legs, in soft folds, open a little
// down the front. from, to: heights; ease: how loose at the top; flare: how much wider at the hem.
export const coatSkirt = (b: Build, c: Cut, from: number, to: number, flare: number, folds = 0.02) =>
  shared(`coatskirt|${b}|${JSON.stringify(c)}|${from}|${to}|${flare}|${folds}`, () => {
    const top = topField(b, { ...c, sleeve: 'none', hem: -1 });
    const r0 = (a: number) => {
      let lo = 0;
      let hi = 1.2;
      for (let i = 0; i < 14; i++) {
        const m = (lo + hi) / 2;
        if (top(Math.sin(a) * m, Math.max(from, -0.4), Math.cos(a) * m) > 0) hi = m;
        else lo = m;
      }
      return hi;
    };
    return sheet(90, 18, (u, t) => {
      const a = (u - 0.5) * 2 * (Math.PI - 0.02 - 0.1 * t) + Math.PI; // the opening is at the front
      const r = r0(a) + 0.006 + flare * t ** 0.9 + folds * Math.sin(a * 9 + 1) * step(0.05, 0.6, t);
      return [Math.sin(a) * r, from + (to - from) * t, Math.cos(a) * r];
    });
  });

// A cloak: over the shoulders from the neck and down the back in folds
export const cloakGeo = (b: Build, to: number) =>
  shared(`cloak|${b}|${to}`, () => {
    const sx = shoulderX(b) + 0.27;
    return sheet(80, 30, (u, t) => {
      const a = (u - 0.5) * 2 * 1.62; // 0 down the middle of the back
      const over = step(0, 0.24, t);
      const fall = Math.max(0, (t - 0.16) / 0.84);
      const wide = 1 + 0.3 * fall;
      const fold = 0.045 * Math.sin(a * 11 + 0.6 * Math.sin(a * 3)) * step(0.1, 0.6, fall);
      const rx = 0.24 + (sx * wide - 0.24) * over + fold;
      const rz = 0.22 + (0.4 * wide - 0.22 + 0.1 * fall) * over + fold;
      const y = 1.92 - 0.2 * over - 0.12 * step(0.5, 1.6, Math.abs(a)) * over - (1.72 - to) * fall;
      return [Math.sin(a) * rx, y, -Math.cos(a) * rz - 0.02];
    });
  });
function sheet(n: number, m: number, f: (u: number, t: number) => [number, number, number]) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      pos.push(...f(i / n, j / m));
      uv.push((i / n) * 2, 1 - j / m);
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
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
