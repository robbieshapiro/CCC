// New Zealand's lake life (Dec 27: the South Island): dolphins in the fiord, fur seals on the rocks, kea and gulls overhead,
// sheep on every farm island offshore, and a paraglider. Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import { heightAt } from '../terrain';
import type { Hole } from '../types';
import { compose, fuse, instanced, pohutukawaGrove, sheepShape } from './aotearoa';
import { beech, keaFlying } from './southisland';

// a person: a body in a coloured top and a head. sitting: legs out in front (in a kayak)
export function person(top: string, skin: string, sitting = false) {
  const g = new THREE.Group();
  if (!sitting) for (const z of [-0.3, 0.3]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.4, 5), mat('#2f3a44')).translateY(1.2).translateZ(z));
  g.add(mesh(new THREE.CapsuleGeometry(0.55, 1.4, 3, 6), mat(top)).translateY(sitting ? 1.2 : 3.2));
  g.add(mesh(new THREE.SphereGeometry(0.42, 6, 5), mat(skin)).translateY(sitting ? 2.6 : 4.6));
  return g;
}

// A swimmer, nose along +x: a body turned from an outline (how thick it is along its length), a pale belly, a fin on
// its back, two flippers and a tail. len in ft.
function swimmer(o: { len: number; back: string; belly: string; fin: number; beak?: boolean; patch?: boolean; flipper?: number }) {
  const g = new THREE.Group();
  const L = o.len;
  const skin = mat(o.back, { rough: 0.3 });
  const pale = mat(o.belly, { rough: 0.35 });
  const shape = (k: number) => Array.from({ length: 13 }, (_, i) => new THREE.Vector2(Math.max(0.001, Math.sin(Math.pow(i / 12, 0.72) * Math.PI) ** 0.8 * L * 0.115 * k + (i > 1 && i < 12 ? L * 0.008 : 0)), (0.5 - i / 12) * L));
  const body = mesh(new THREE.LatheGeometry(shape(1), 14), skin);
  body.rotation.z = -Math.PI / 2;
  g.add(body);
  const under = mesh(new THREE.LatheGeometry(shape(0.93), 14), pale);
  under.rotation.z = -Math.PI / 2;
  under.scale.set(1, 0.9, 1);
  under.position.set(L * 0.03, -L * 0.022, 0);
  g.add(under);
  if (o.beak) g.add(mesh(new THREE.CapsuleGeometry(L * 0.018, L * 0.09, 3, 6), skin).rotateZ(Math.PI / 2).translateY(-L * 0.52));
  // a swept-back fin
  const sail = (w: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(w * 0.5, 0);
    s.quadraticCurveTo(w * 0.1, h * 0.7, -w * 0.65, h);
    s.quadraticCurveTo(-w * 0.35, h * 0.4, -w * 0.5, 0);
    return new THREE.ExtrudeGeometry(s, { depth: L * 0.012, bevelEnabled: false });
  };
  if (o.fin) {
    const fin = mesh(sail(L * 0.13, L * o.fin), skin);
    fin.position.set(-L * 0.04, L * 0.1, -L * 0.006);
    g.add(fin);
  }
  for (const z of [-1, 1]) {
    const f = mesh(sail(L * 0.09, L * (o.flipper ?? 0.15)), skin);
    f.position.set(L * 0.2, -L * 0.04, z * L * 0.08);
    f.rotation.x = z * 1.9;
    g.add(f);
    const fluke = mesh(sail(L * 0.1, L * 0.14), skin);
    fluke.position.set(-L * 0.46, 0, 0);
    fluke.rotation.x = (z * Math.PI) / 2;
    g.add(fluke);
    if (o.patch) g.add(mesh(new THREE.SphereGeometry(L * 0.028, 8, 6), pale, false).translateX(L * 0.33).translateY(L * 0.035).translateZ(z * L * 0.066));
  }
  return fuse(g, false, true);
}
const dolphin = () => swimmer({ len: 8.5, back: '#44606f', belly: '#dfe8e8', fin: 0.12, beak: true });

// a burst of white water, 0 to 1 through its life
function splash(size: number) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 1, depthWrite: false });
  const n = 12;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 5, 4), m, n);
  drops.frustumCulled = false;
  g.add(drops);
  const q = new THREE.Matrix4();
  g.userData.at = (k: number) => {
    g.visible = k > 0 && k < 1;
    if (!g.visible) return;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const r = size * (0.2 + k * (0.5 + (i % 4) * 0.15));
      const s = 0.1 + (i % 3) * 0.05;
      drops.setMatrixAt(i, q.makeScale(s, s, s).setPosition(Math.cos(a) * r, size * (0.6 + (i % 3) * 0.35) * 4 * k * (1 - k), Math.sin(a) * r));
    }
    drops.instanceMatrix.needsUpdate = true;
    m.opacity = 0.85 * (1 - k);
  };
  return g;
}

// a pod of dolphins on their way down a channel, jumping one after another. They swim along local x and back.
export function dolphins(anim: Anim, level: number, seed = 0, n = 5) {
  const g = new THREE.Group();
  const pod = Array.from({ length: n }, (_, i) => {
    const d = dolphin();
    const s = splash(2.6);
    g.add(d, s);
    return { d, s, lane: ((i % 3) - 1) * 7 + i, at: i * 7, beat: i * 0.55 };
  });
  anim.push((clock) => {
    const t = ((clock + (Math.abs(seed) % 60)) * 0.035) % 2;
    const way = t < 1 ? 1 : -1;
    const along = ((t < 1 ? t : 2 - t) - 0.5) * 110;
    pod.forEach(({ d, s, lane, at, beat }) => {
      // up and over for a third of the time, under for the rest
      const k = ((clock * 0.42 + beat) % 1) / 0.42;
      const x = along - way * at;
      const up = k < 1 ? Math.sin(k * Math.PI) : -0.5;
      d.position.set(x, level - 1.6 + up * 6.5, lane);
      d.rotation.set(0, way > 0 ? 0 : Math.PI, k < 1 ? Math.cos(k * Math.PI) * 0.9 : -0.3);
      s.position.set(x, level, lane);
      (s.userData.at as (k: number) => void)((k - 0.86) / 0.7);
    });
  });
  return g;
}

// fur seals hauled out on a flat rock, one with its nose in the air
export function sealRock(level: number, seals: THREE.Object3D) {
  const g = new THREE.Group();
  for (const [x, z, w, d, hgt] of [[0, 0, 22, 15, 8], [9, 6, 12, 10, 6.6], [-10, -4, 11, 9, 6]] as const) {
    const r = mesh(new THREE.BoxGeometry(w, hgt, d), mat('#7d8183'));
    r.position.set(x, level - 3.4 + hgt / 2 - 0.6, z);
    r.rotation.y = x * 0.1;
    r.userData.hd = 'rock';
    g.add(r);
  }
  seals.position.y = level + 3.6;
  seals.scale.setScalar(1.25);
  g.add(seals);
  return g;
}

// a white seabird in flight, wings out: gull (short) or albatross (very long)
function seabird(span: number, tips: string, head = '#f6f6f2') {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(0.4, 1.5, 3, 8), mat('#f6f6f2')).rotateZ(Math.PI / 2));
  g.add(mesh(new THREE.SphereGeometry(0.4, 8, 6), mat(head)).translateX(1.1).translateY(0.15));
  g.add(mesh(new THREE.ConeGeometry(0.12, 0.7, 5), mat('#c9b27a')).translateX(1.7).translateY(0.1).rotateZ(-Math.PI / 2));
  fuse(g, false);
  const wings: THREE.Object3D[] = [];
  for (const z of [-1, 1]) {
    const w = new THREE.Group();
    const half = span / 2;
    const s = new THREE.Shape();
    s.moveTo(0.6, 0);
    s.lineTo(0.75, half * 0.5);
    s.lineTo(-0.3, half);
    s.lineTo(-0.35, half * 0.5);
    s.lineTo(-0.55, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: '#f6f6f2', roughness: 1, side: THREE.DoubleSide }));
    m.rotation.x = (z * Math.PI) / 2;
    w.add(m);
    const tip = new THREE.Shape();
    tip.moveTo(0.35, half * 0.72);
    tip.lineTo(-0.3, half * 1.02);
    tip.lineTo(-0.38, half * 0.72);
    const t = new THREE.Mesh(new THREE.ShapeGeometry(tip), new THREE.MeshStandardMaterial({ color: tips, roughness: 1, side: THREE.DoubleSide }));
    t.rotation.x = (z * Math.PI) / 2;
    t.position.y = 0.03;
    w.add(t);
    fuse(w, false);
    g.add(w);
    wings.push(w);
  }
  g.userData.wings = wings;
  return g;
}
const beat = (b: THREE.Object3D, up: number) => (b.userData.wings as THREE.Object3D[]).forEach((w, i) => (w.rotation.x = (i ? -1 : 1) * up));

// A farm island offshore: schist cliffs, a green dome on top, sheep all over it and beech round the rim.
// Returns the island and how high its grass is at a spot.
function farmIsland(r: number, tall: number, seed: number) {
  const rng = makeRng(`farmisland:${seed}`);
  const lobes = Array.from({ length: 4 }, (_, i) => ({ f: i + 2, a: rng.next() * 6.28, k: 0.12 / (i + 1) }));
  const rim = (a: number) => r * lobes.reduce((s, l) => s + Math.sin(a * l.f + l.a) * l.k, 1);
  const top = (x: number, z: number) => {
    const k = Math.min(1, Math.hypot(x, z) / rim(Math.atan2(z, x)));
    return tall * (0.62 + 0.38 * (1 - k * k)) + Math.sin(x * 0.07 + seed) * Math.cos(z * 0.08) * tall * 0.05;
  };
  const pos: number[] = [];
  const col: number[] = [];
  const A = 72;
  const grassy = new THREE.Color('#78a848');
  const light = new THREE.Color('#999c9a');
  const dark = new THREE.Color('#6c7072');
  const rings = [0, 0.3, 0.6, 0.85, 0.97, 1, 1.02, 1.05, 1.07, 1.1, 1.14];
  rings.forEach((k, j) => {
    for (let i = 0; i <= A; i++) {
      const a = ((i % A) / A) * Math.PI * 2;
      const down = Math.max(0, j - 5) / 5;
      const cut = down ? 1 + (Math.sin(a * 23 + j * 1.7 + seed) * 0.5 + Math.sin(a * 41 + j) * 0.5) * 0.025 : 1;
      const x = Math.cos(a) * rim(a) * k * cut;
      const z = Math.sin(a) * rim(a) * k * cut;
      const edge = top(Math.cos(a) * rim(a), Math.sin(a) * rim(a));
      pos.push(x, down ? edge * (1 - down) - down * 8 : top(x, z), z);
      const c = j < 5 ? grassy.clone().multiplyScalar(0.9 + 0.2 * Math.sin(i * 0.9 + j * 2) ** 2) : light.clone().lerp(dark, (j * 3 + i) % 4 === 0 ? 0.7 : (j % 2) * 0.35);
      col.push(c.r, c.g, c.b);
    }
  });
  const idx: number[] = [];
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < A; i++) {
      const k = j * (A + 1) + i;
      idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const o = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  o.receiveShadow = true;
  o.userData.hd = 'keep';
  return { o, rim, top };
}

// The life round a hole: the farm islands offshore, orca, the birds and the paraglider
export function lakeLife(h: Hole, level: number, anim: Anim) {
  const root = new THREE.Group();
  root.name = 'lakelife';
  const rng = makeRng(`lakelife:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  // farm islands both sides and one past the end off the line, a flock on each: three hundred sheep
  const flock = instanced(sheepShape(), 330);
  const m = new THREE.Matrix4();
  let n = 0;
  const len = y1 - y0;
  const grove: [number, number, number, number][] = [];
  for (const [side, y, i] of [[-1, y0 + len * 0.36, 0], [1, y0 + len * 0.55, 1], [-1, y0 + len * 0.8, 2], [1, y0 + len * 0.95, 3], [-1, y1 + 230, 4], [1, y0 + len * 0.18, 5]] as const) {
    const r = 58 + rng.next() * 44;
    const isle = farmIsland(r, 26 + rng.next() * 26, i * 7 + Math.round(cx));
    const x = side < 0 ? x0 - r * 1.3 - 30 - rng.next() * 110 : x1 + r * 1.3 + 30 + rng.next() * 110;
    isle.o.position.set(x, level, -y);
    root.add(isle.o);
    for (let s = 0; s < 55; s++) {
      const a = rng.next() * 6.28;
      const d = Math.sqrt(rng.next()) * 0.86 * isle.rim(a);
      const sx = Math.cos(a) * d;
      const sz = Math.sin(a) * d;
      flock.setMatrixAt(n++, compose(x + sx, level + isle.top(sx, sz) - 0.1, -y + sz, rng.next() * 6.28, rng.next() < 0.25 ? 0.7 : 1 + rng.next() * 0.2, m));
    }
    for (let k = 0; k < 4; k++) {
      const a = rng.next() * 6.28;
      const d = isle.rim(a) * 0.84;
      grove.push([x + Math.cos(a) * d, level + isle.top(Math.cos(a) * d, Math.sin(a) * d) - 0.4, -y + Math.sin(a) * d, 1 + rng.next() * 0.6]);
    }
  }
  root.add(pohutukawaGrove(grove, beech(3)));
  flock.count = n;
  root.add(flock);
  // gulls about the tee and the green, 
  for (let i = 0; i < 12; i++) {
    const b = seabird(5, '#3a3d40');
    root.add(b);
    const c = i % 2 ? h.cup : { x: h.tee.x, y: h.tee.y + 170 };
    const R = 60 + rng.next() * 90;
    const up = Math.max(level, heightAt(h, c.x, c.y)) + 34 + rng.next() * 40;
    const a0 = rng.next() * 6.28;
    const sp = (0.14 + rng.next() * 0.12) * (i % 3 ? 1 : -1);
    anim.push((clock) => {
      const a = a0 + clock * sp;
      b.position.set(c.x + Math.cos(a) * R, up + Math.sin(clock * 0.5 + i) * 5, -c.y + Math.sin(a) * R);
      b.rotation.set(sp > 0 ? 0.3 : -0.3, -a - (sp > 0 ? 1 : -1) * (Math.PI / 2), 0, 'YXZ');
      beat(b, 0.12 + Math.max(0, Math.sin(clock * 0.6 + i)) * Math.sin(clock * 8 + i) * 0.45);
    });
  }
  // kea off the tops, three of them, flapping and gliding round the hole
  for (let i = 0; i < 3; i++) {
    const b = keaFlying();
    b.scale.setScalar(1.3);
    root.add(b);
    const a0 = rng.next() * 6.28;
    const R = 70 + i * 40;
    const c = i ? h.cup : { x: h.tee.x, y: h.tee.y + 190 };
    const up = Math.max(level, heightAt(h, c.x, c.y)) + 30 + i * 12;
    anim.push((clock) => {
      const a = a0 + clock * 0.2;
      b.position.set(c.x + Math.cos(a) * R, up + Math.sin(clock * 0.45 + i) * 6, -c.y + Math.sin(a) * R);
      b.rotation.set(0.45, -a - Math.PI / 2, 0, 'YXZ');
      const flap = 0.15 + Math.max(0, Math.sin(clock * 0.8 + i * 2)) * Math.sin(clock * 11 + i) * 0.5;
      (b.userData.wings as THREE.Object3D[]).forEach((w, k) => (w.rotation.x = (k ? -1 : 1) * flap));
    });
  }
  // a paraglider off the hills, drifting down on a long slow spiral
  const glider = fuse(paraglider(Math.floor(rng.next() * 5)), false);
  root.add(glider);
  const side = rng.next() < 0.5 ? x0 - 220 : x1 + 220;
  anim.push((clock) => {
    const t = (clock * 0.008) % 1;
    const a = clock * 0.06;
    glider.position.set(side + Math.cos(a) * 80, level + 380 - t * 340, -(cy + Math.sin(a) * 120));
    glider.rotation.y = -a;
  });
  return root;
}
// a paraglider: a long curved wing in bright panels, lines, and a pilot hanging under it
function paraglider(seed: number) {
  const g = new THREE.Group();
  const colours = ['#ff3b3b', '#ffd23b', '#2b6cd4', '#ffffff', '#ff7a2a'];
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 7) * 1.6;
    const panel = mesh(new THREE.BoxGeometry(3, 0.4, 2.2), mat(colours[(i + seed) % colours.length]), false);
    panel.position.set(0, 14 + Math.cos(a) * 3, Math.sin(a) * 9);
    panel.rotation.x = -a;
    g.add(panel);
  }
  for (const z of [-6, 0, 6]) {
    const line = mesh(new THREE.CylinderGeometry(0.03, 0.03, 13, 3), mat('#dddddd'), false);
    line.position.set(0, 7.5, z / 2);
    line.rotation.x = z * 0.04;
    g.add(line);
  }
  g.add(person('#1f2a44', '#f0c9a5', true));
  return g;
}
