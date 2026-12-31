// Crocodile Island (Dec 31, Robbie: a green "surrounded by hundreds of crocodiles on all sides so if you're off you're in
// the water with a crocodile attack animation"). A pack of them swims slowly round and round the island, nose to tail,
// drawn as one shape many times over. When a ball splashes down, the near ones turn and rush it, and a big one comes up
// from underneath, takes it, rolls and drops back. None of it is in play: the water already has the ball.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { heightAt, inPoly, levelOf, wetIn } from '../terrain';
import type { Decor, Hole, V2 } from '../types';
import { crocodile, snapper, still } from './bushbeasts';

export const BITE = { up: 0.55, snap: 0.92, down: 1.75, over: 2.4 }; // seconds after the splash
// at: where the ball went in. along: the way the camera looks. Returns the water's height there, or null if it missed the water
export type Bite = (at: THREE.Vector3, along: THREE.Vector3) => number | null;

const ease = (k: number) => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};
const LAP = 14; // ft from one nose to the next
const LANE = 8.5; // ft between one ring and the next, at its widest

// what shows of one swimming: the ridge of its back, its snout and its eyes. The rest is under, so it isn't drawn
let swimming: THREE.BufferGeometry | null = null;
function swimmer() {
  if (swimming) return swimming;
  const whole = still('crocodile', crocodile).toNonIndexed();
  const p = whole.attributes.position;
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > 0.42) keep.push(i, i + 1, i + 2);
  const cut = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const a = whole.attributes[name];
    cut.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i)]), 3));
  }
  const eyes = [-1, 1].map((s) => {
    const e = new THREE.OctahedronGeometry(0.17, 0).translate(4.25, 1.2, s * 0.32);
    e.deleteAttribute('uv');
    e.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: e.attributes.position.count }, () => [1, 0.72, 0.12]).flat(), 3));
    return e;
  });
  swimming = mergeGeometries([cut, ...eyes]);
  return swimming;
}

// a lane round the island: a loop of points, and how far along it each one is
type Lane = { pts: V2[]; along: number[]; round: number };
function laneAt(inner: (a: number) => number, outer: (a: number) => number, k: number, c: V2): Lane {
  const n = 96;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = inner(a) + (outer(a) - inner(a)) * k;
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
  });
  const along = [0];
  pts.forEach((p, i) => along.push(along[i] + Math.hypot(pts[(i + 1) % n].x - p.x, pts[(i + 1) % n].y - p.y)));
  return { pts, along, round: along[n] };
}
function onLane(l: Lane, at: number) {
  const n = l.pts.length;
  const d = ((at % l.round) + l.round) % l.round;
  let i = 0;
  let j = n;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (l.along[m] <= d) i = m;
    else j = m;
  }
  const [a, b, e] = [l.pts[i], l.pts[(i + 1) % n], l.pts[(i + 2) % n]];
  const f = (d - l.along[i]) / (l.along[i + 1] - l.along[i] || 1);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx: b.x - a.x + (e.x - 2 * b.x + a.x) * f, dy: b.y - a.y + (e.y - 2 * b.y + a.y) * f };
}

// { kind: 'crocs', x, y: the island's middle, size: [the most of them, the island's half width, its half depth] }
export function crocPack(h: Hole, d: Decor, anim: Anim): THREE.Object3D {
  const g = new THREE.Group();
  g.userData.hd = 'keep';
  const [most, rx, ry] = d.size ?? [200, 30, 24];
  const pool = h.water.find((w) => inPoly(d, w.poly)) ?? h.water[0];
  if (!pool) return g;
  const base = heightAt(h, d.x, d.y);
  const surface = () => levelOf(pool) - base;
  const inner = (a: number) => 1 / Math.hypot(Math.cos(a) / rx, Math.sin(a) / ry);
  const outer = (a: number) => {
    let r = inner(a);
    while (r < 400 && wetIn(h, { x: d.x + Math.cos(a) * (r + 7), y: d.y + Math.sin(a) * (r + 7) })) r += 2;
    return r;
  };
  const far = Array.from({ length: 96 }, (_, i) => outer((i / 96) * Math.PI * 2));
  const edge = (a: number) => far[Math.round((a / (Math.PI * 2)) * 96) % 96];
  const wide = Math.max(...far.map((r, i) => r - inner((i / 96) * Math.PI * 2)));
  const rng = makeRng(`crocs:${h.id}`);
  const lanes = Math.max(2, Math.round(wide / LANE));
  const pack: { lane: Lane; at: number; pace: number; k: number; seed: number }[] = [];
  for (let i = 0; i < lanes; i++) {
    const lane = laneAt(inner, edge, i / (lanes - 1), d);
    const n = Math.floor(lane.round / LAP);
    const pace = 1.5 + (i % 3) * 0.45;
    for (let j = 0; j < n && pack.length < most; j++) pack.push({ lane, at: ((j + rng.next() * 0.35 + i * 0.37) / n) * lane.round, pace, k: 0.66 + rng.next() * 0.3, seed: rng.next() * 9 });
  }
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, color: '#a9b48c' });
  const time = { value: 0 };
  // the tail sweeps from side to side, more toward its tip: done on the graphics chip
  skin.onBeforeCompile = (s) => {
    s.uniforms.uSwim = time;
    s.vertexShader = `uniform float uSwim;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nfloat back = max(0.0, -position.x) / 7.0;\ntransformed.z += sin(uSwim * 3.2 + position.x * 0.75 + float(gl_InstanceID) * 1.7) * back * back * 1.5;',
    );
  };
  skin.customProgramCacheKey = () => 'croc-swim';
  const all = new THREE.InstancedMesh(swimmer(), skin, pack.length);
  all.frustumCulled = false;
  all.userData.hd = 'keep';
  g.add(all);

  // ---------- the attack ----------
  const hero = snapper();
  hero.g.visible = false;
  hero.g.scale.setScalar(1.75);
  hero.g.rotation.order = 'YZX';
  g.add(hero.g);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#f1faf8', transparent: true, opacity: 0.7, depthWrite: false }), 260);
  drops.visible = false;
  drops.frustumCulled = false;
  drops.userData.hd = 'keep';
  g.add(drops);
  // where each drop goes, and with which of the three splashes: the ball's, the jaws', the fall
  const spray = Array.from({ length: 260 }, (_, i) => {
    const wave = i < 40 ? 0 : i < 170 ? 1 : 2;
    const a = rng.next() * Math.PI * 2;
    const out = (wave ? 5 : 3) + rng.next() * (wave ? 11 : 4);
    return { t: [0, BITE.up, BITE.down - 0.12][wave] + rng.next() * 0.1, x: Math.cos(a) * out, z: Math.sin(a) * out, up: (wave === 1 ? 17 : wave ? 13 : 9) + rng.next() * 12, r: wave ? rng.next() * 2.4 : 0.3, k: (wave ? 0.7 : 0.45) + rng.next() * 0.9 };
  });
  const rings = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 36), new THREE.MeshBasicMaterial({ color: '#f2faf6', transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    m.renderOrder = 3;
    m.userData.hd = 'keep';
    g.add(m);
    return { m, t: [0, 0.18, BITE.up, BITE.up + 0.2, BITE.down][i], size: [7, 7, 17, 13, 20][i] };
  });

  let now = 0;
  let hit: { t0: number; x: number; z: number; turn: number } | null = null;
  const bite: Bite = (at, along) => {
    const p = { x: at.x, y: -at.z };
    if (!inPoly(p, pool.poly)) return null;
    // it comes up side on to the camera, and falls away from the island
    const side = { x: -along.z, z: along.x };
    const away = (p.x - d.x) * side.x - (p.y - d.y) * side.z >= 0 ? 1 : -1;
    const dir = { x: side.x * away - along.x * 0.35, z: side.z * away - along.z * 0.35 };
    hit = { t0: now, x: p.x - d.x, z: -(p.y - d.y), turn: Math.atan2(-dir.z, dir.x) };
    return levelOf(pool);
  };
  g.userData.bite = bite;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const size = new THREE.Vector3();
  anim.push((clock) => {
    now = clock;
    time.value = clock;
    const y = surface();
    const t = hit ? clock - hit.t0 : 0;
    // the rush: in toward the splash, and back to their lanes after
    const rush = hit ? ease(t / 0.7) * (1 - ease((t - BITE.over) / 2.4)) : 0;
    pack.forEach((c, i) => {
      const s = onLane(c.lane, c.at + clock * c.pace);
      let x = s.x - d.x;
      let z = -(s.y - d.y);
      let turn = Math.atan2(s.dy, s.dx) + Math.sin(clock * 0.9 + c.seed) * 0.09;
      if (hit && rush > 0) {
        const dx = hit.x - x;
        const dz = hit.z - z;
        const away = Math.hypot(dx, dz) || 1;
        const pull = rush * ease((58 - away) / 40);
        if (pull > 0) {
          // no nearer than nose to the ball, and never up the bank
          const go = Math.max(0, away - 9 - (i % 4) * 5) * pull * 0.75;
          const nx = x + (dx / away) * go;
          const nz = z + (dz / away) * go;
          if (Math.hypot(nx / rx, nz / ry) > 1) [x, z] = [nx, nz];
          const want = Math.atan2(-dz, dx);
          turn += Math.atan2(Math.sin(want - turn), Math.cos(want - turn)) * pull;
        }
      }
      // floating with its back just out
      all.setMatrixAt(i, m.compose(pos.set(x, y - 0.68 * c.k + Math.sin(clock * 0.8 + c.seed * 3) * 0.07, z), q.setFromAxisAngle(up, turn), size.setScalar(c.k)));
    });
    all.instanceMatrix.needsUpdate = true;
    if (!hit) return;
    if (t > BITE.over + 2.6 || t < 0) {
      hit = null;
      hero.g.visible = drops.visible = false;
      for (const r of rings) r.m.visible = false;
      return;
    }
    // up out of the water with its mouth open, shut on the ball, a twist, and over sideways
    const rise = ease((t - BITE.up) / 0.34);
    const fall = ease((t - 1.15) / (BITE.down - 1.15));
    const sink = ease((t - BITE.down) / 0.5);
    hero.g.visible = t > BITE.up && t < BITE.down + 0.55;
    if (hero.g.visible) {
      const pitch = 1.32 - fall * 1.12;
      const reach = 5.2 * 1.75; // from its middle to the ball between its teeth
      const nose = -11 + rise * 13.5 + ease((t - 0.85) / 0.35) * 7 - fall * 8.2 - sink * 6;
      hero.g.position.set(hit.x - Math.cos(hit.turn) * reach * Math.cos(pitch) * (1 - fall), y + nose - Math.sin(pitch) * reach, hit.z + Math.sin(hit.turn) * reach * Math.cos(pitch) * (1 - fall));
      hero.g.rotation.set(ease((t - BITE.snap) / 0.8) * 2.4, hit.turn, pitch);
      hero.open(t < BITE.snap ? ease((t - BITE.up) / 0.2) * (1 - ease((t - BITE.snap + 0.09) / 0.09)) : 0);
      hero.thrash(clock);
    }
    drops.visible = true;
    spray.forEach((s, i) => {
      const a = t - s.t;
      const high = 0.2 + s.up * a - 16 * a * a;
      const live = a > 0 && high > -0.5;
      drops.setMatrixAt(i, m.compose(pos.set(hit!.x + s.x * a + Math.sign(s.x) * s.r, y + high, hit!.z + s.z * a + Math.sign(s.z) * s.r), q.identity(), size.setScalar(live ? s.k : 0)));
    });
    drops.instanceMatrix.needsUpdate = true;
    for (const r of rings) {
      const a = (t - r.t) / 1.1;
      r.m.visible = a > 0 && a < 1;
      if (!r.m.visible) continue;
      r.m.position.set(hit.x, y + 0.14, hit.z);
      r.m.scale.setScalar(1 + r.size * (1 - (1 - a) ** 2));
      (r.m.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - a);
    }
  });
  return g;
}
