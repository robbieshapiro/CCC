// New Zealand's paddocks and bush (Dec 23, Robbie: "more NZ, more kiwi, sheep, like hundreds more"): sheep on the grass,
// kiwi poking about by the tees, silver ferns, cabbage trees, flax, beech, lupins and golden tussock; a kiwi
// crossing sign, a woolshed, a rugby paddock, the flag, and a long white cloud on the horizon.
// Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import { heightAt, inPoly, surfaceAt } from '../terrain';
import type { Hole, V2 } from '../types';
import { grazing } from './livestock';
import { beech, drifts, LUPINS, lupin, tussock } from './southisland';

type Rng = { next(): number };
type Ground = (x: number, y: number) => number;

// one coloured piece of a merged shape
export function part(geo: THREE.BufferGeometry, color: string, m?: THREE.Matrix4) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (m) g.applyMatrix4(m);
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
const painted = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });

// Everything standing in a group made into one mesh, so an animal of ten pieces is a single draw. shiny: wet skin
export function fuse<T extends THREE.Object3D>(g: T, shadow = true, shiny = false) {
  const parts: THREE.BufferGeometry[] = [];
  g.updateMatrixWorld(true);
  const back = g.matrixWorld.clone().invert();
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    parts.push(part(m.geometry.clone(), `#${(m.material as THREE.MeshStandardMaterial).color.getHexString()}`, back.clone().multiply(m.matrixWorld)));
  });
  g.clear();
  const one = mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: shiny ? 0.32 : 1, side: THREE.DoubleSide }), shadow);
  g.add(one);
  return g;
}

// a whole sheep as one shape, so three hundred of them are a couple of draws
export function sheepShape() {
  const dark = '#26221f';
  return mergeGeometries([
    part(new THREE.IcosahedronGeometry(1.4, 1), '#ece6d8', new THREE.Matrix4().makeScale(1.4, 1, 1).setPosition(0, 1.9, 0)),
    part(new THREE.BoxGeometry(0.9, 0.9, 0.8), dark, at(1.9, 1.9, 0)),
    ...[-1, 1].flatMap((x) => [-0.5, 0.5].map((z) => part(new THREE.BoxGeometry(0.22, 1.2, 0.22), dark, at(x, 0.6, z)))),
  ]);
}

export function instanced(geo: THREE.BufferGeometry, n: number) {
  const o = new THREE.InstancedMesh(geo, painted(), n);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

const UP = new THREE.Vector3(0, 1, 0);
export const merge = (g: THREE.BufferGeometry[]) => mergeGeometries(g);
export const compose = (x: number, y: number, z: number, rot: number, k: number, out: THREE.Matrix4) => out.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), new THREE.Vector3(k, k, k));

// The paddocks either side of the hole, where you see them all the way round: big mobs in the tussock off the line
function paddocks(h: Hole, rng: Rng, ground: Ground, count: number) {
  const o = instanced(sheepShape(), count);
  const m = new THREE.Matrix4();
  const len = Math.hypot(h.cup.x - h.tee.x, h.cup.y - h.tee.y) || 1;
  const dir = { x: (h.cup.x - h.tee.x) / len, y: (h.cup.y - h.tee.y) / len };
  let n = 0;
  for (let t = 0; n < count && t < 260; t++) {
    // the first few mobs stand in front of the tee
    const d = t < 60 ? 60 + rng.next() * 150 : 40 + rng.next() * (len + 40);
    const side = (rng.next() < 0.5 ? -1 : 1) * (46 + rng.next() * (t < 60 ? 70 : 150));
    const c = { x: h.tee.x + dir.x * d - dir.y * side, y: h.tee.y + dir.y * d + dir.x * side };
    if (!grazing(h, c)) continue;
    const mob = 10 + Math.floor(rng.next() * 16);
    const way = rng.next() * Math.PI * 2;
    for (let i = 0; i < mob && n < count; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.sqrt(rng.next()) * (9 + mob * 0.8);
      const p = { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
      if (!grazing(h, p) || h.decor.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 22)) continue;
      o.setMatrixAt(n++, compose(p.x, ground(p.x, p.y), -p.y, way + (rng.next() - 0.5) * 1.8, rng.next() < 0.25 ? 0.62 : 0.9 + rng.next() * 0.2, m));
    }
  }
  o.count = n;
  return o;
}

// A kiwi: a round brown bird with no wings to speak of, strong legs, and a long bill it's always poking in the ground
export function kiwi(anim: Anim, seed = 0) {
  const g = new THREE.Group();
  const bird = new THREE.Group();
  const coat = mat('#6b4a2f');
  const body = mesh(new THREE.SphereGeometry(1, 12, 9), coat);
  body.scale.set(1.25, 1, 0.95);
  body.position.y = 1.75;
  bird.add(body);
  const pale = mat('#c9a878');
  for (const z of [-0.4, 0.4]) {
    bird.add(mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.1, 5), pale).translateY(0.55).translateZ(z));
    bird.add(mesh(new THREE.BoxGeometry(0.6, 0.1, 0.34), pale).translateY(0.06).translateX(0.18).translateZ(z));
  }
  const neck = new THREE.Group();
  neck.position.set(0.95, 2.1, 0);
  neck.add(mesh(new THREE.SphereGeometry(0.5, 10, 7), mat('#7a5638')).translateX(0.35).translateY(0.3));
  const bill = mesh(new THREE.CylinderGeometry(0.03, 0.09, 1.7, 5), mat('#e6d3ae'));
  bill.rotation.z = -Math.PI / 2 - 0.45;
  bill.position.set(1.4, -0.05, 0);
  neck.add(bill);
  for (const z of [-0.4, 0.4]) neck.add(mesh(new THREE.SphereGeometry(0.08, 5, 4), mat('#111111'), false).translateX(0.6).translateY(0.42).translateZ(z));
  bird.add(neck);
  g.add(bird);
  anim.push((clock) => {
    const t = (clock + seed * 1.7) % 12;
    // a few steps one way, a good poke about, a few steps back
    const walk = t < 3 ? t / 3 : t < 6 ? 1 : t < 9 ? 1 - (t - 6) / 3 : 0;
    const going = t < 3 || (t >= 6 && t < 9);
    bird.position.x = (walk - 0.5) * 7;
    bird.position.y = going ? Math.abs(Math.sin(clock * 9)) * 0.18 : 0;
    bird.rotation.y = t < 6 ? 0 : Math.PI;
    neck.rotation.z = going ? 0 : -0.55 + Math.sin(clock * 5) * 0.22;
  });
  return g;
}

// a drooping leaf: a tapered strip bending over under its own weight
function blade(len: number, wide: number, lift: number, droop: number, turn: number, y: number, segs = 5) {
  const pos: number[] = [];
  const p = (i: number) => {
    const t = i / segs;
    return { r: len * t * (1 - droop * 0.25 * t), h: y + lift * t - droop * len * 0.55 * t * t, w: wide * Math.sin(Math.PI * Math.min(0.96, 0.14 + t * 0.86)) };
  };
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const v = (q: { r: number; h: number; w: number }, side: number) => [q.r * c - q.w * side * s, q.h, q.r * s + q.w * side * c];
  for (let i = 0; i < segs; i++) {
    const a = p(i);
    const b = p(i + 1);
    pos.push(...v(a, -1), ...v(b, -1), ...v(b, 1), ...v(a, -1), ...v(b, 1), ...v(a, 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

// ponga, the silver fern: a dark shaggy trunk and an umbrella of fronds, silver where the undersides show
function ponga() {
  const parts = [part(new THREE.CylinderGeometry(0.5, 0.8, 13, 7), '#3b2c20', at(0, 6.5, 0))];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const low = i % 2;
    parts.push(part(blade(9.5 - low, 1.1, low ? 1.6 : 4, low ? 1 : 0.85, a, 13, 6), low ? '#a9bfae' : i % 4 ? '#4c7a38' : '#5c8c42'));
  }
  return mergeGeometries(parts);
}

// ti kouka, the cabbage tree: a bare forked trunk with a burst of sword leaves on each branch
function tikouka() {
  const parts = [part(new THREE.CylinderGeometry(0.5, 0.75, 13, 6), '#8a7a62', at(0, 6.5, 0))];
  const heads: [number, number, number][] = [[0, 19, 0], [3.4, 17, 1.4], [-3, 17.6, -1.8], [0.6, 16.4, -3.4]];
  heads.forEach(([x, y, z], k) => {
    const from = new THREE.Vector3(0, 12.6, 0);
    const to = new THREE.Vector3(x, y, z);
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const m = new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize()), new THREE.Vector3(1, 1, 1));
    parts.push(part(new THREE.CylinderGeometry(0.3, 0.42, from.distanceTo(to), 5), '#8a7a62', m));
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4 + k;
      const lift = 3.6 - (i % 5) * 1.5;
      parts.push(part(blade(4.6, 0.3, lift, 0.35, a, 0, 2), i % 3 ? '#6d8f45' : '#87a656', at(x, y, z)));
    }
  });
  return mergeGeometries(parts);
}

// one tree on its own, in play: a tree fern or a cabbage tree
const NATIVE = { ponga: { make: ponga, h: 17 }, tikouka: { make: tikouka, h: 22 } };
const cut = new Map<string, THREE.BufferGeometry>();
export function native(kind: keyof typeof NATIVE, hgt: number, seed: number) {
  // the shape is worked out once; each tree has its own copy, which goes when the hole does
  const geo = cut.get(kind) ?? NATIVE[kind].make();
  cut.set(kind, geo);
  const g = new THREE.Group();
  const o = mesh(geo.clone(), painted());
  o.rotation.y = seed;
  o.scale.setScalar(hgt / NATIVE[kind].h);
  g.add(o);
  return g;
}

// harakeke, the flax: a clump of tall strap leaves, a couple of dark flower stalks
function flax() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 18; i++) parts.push(part(blade(3.4 + (i % 3), 0.34, 6.4 - (i % 4), 0.5, i * 2.4, 0, 3), i % 3 ? '#5f7f3c' : '#7c9a4c'));
  for (const x of [-0.6, 0.7]) parts.push(part(new THREE.CylinderGeometry(0.07, 0.1, 9, 4), '#5a2a20', at(x, 4.5, x * 0.6, 0, 0, x * 0.12)));
  return mergeGeometries(parts);
}

// a pohutukawa, the Christmas tree: a spreading dark crown thick with red flowers
export function pohutukawa(seed: number) {
  const g = new THREE.Group();
  const rng = makeRng(`pohutukawa:${seed}`);
  for (const lean of [-0.35, 0.1, 0.4]) {
    const limb = mesh(new THREE.CylinderGeometry(0.5, 0.9, 10, 6), mat('#6a5a4a'));
    limb.position.set(Math.sin(-lean) * 4, 4.6, lean * 3);
    limb.rotation.z = lean;
    g.add(limb);
  }
  const leaf = mat('#3a5a30');
  const bloom = mat('#96040c');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rng.next() * 0.6;
    const r = i < 3 ? 2 : 6 + rng.next() * 2.5;
    const b = mesh(new THREE.IcosahedronGeometry(3.6 + rng.next() * 1.4, 0), i % 5 < 3 ? bloom : leaf);
    b.scale.y = 0.7;
    b.position.set(Math.cos(a) * r, 11 + rng.next() * 2 + (i < 3 ? 2 : 0), Math.sin(a) * r);
    g.add(b);
  }
  return g;
}

// a totara, the bush's big evergreen: a straight trunk and a tall, deep green crown in three tiers
export function totara(seed: number) {
  const g = new THREE.Group();
  const rng = makeRng(`totara:${seed}`);
  g.add(mesh(new THREE.CylinderGeometry(0.6, 1, 11, 7), mat('#5d4a3a')).translateY(5));
  const leaf = [mat('#2f5a2a'), mat('#3f6f30')];
  for (let i = 0; i < 9; i++) {
    const tier = Math.floor(i / 4);
    const a = i * 1.7 + rng.next();
    const r = i === 8 ? 0 : 4.6 - tier * 2;
    const b = mesh(new THREE.IcosahedronGeometry(4.3 - tier * 0.6 + rng.next() * 0.5, 0), leaf[i % 2]);
    b.position.set(Math.cos(a) * r, 9.5 + tier * 4.6 + rng.next(), Math.sin(a) * r);
    g.add(b);
  }
  return g;
}

// a lot of the same tree at once, [x, height, z, size]: three draws for all of them
export function pohutukawaGrove(at: [number, number, number, number][], shape = pohutukawa(1)) {
  const root = new THREE.Group();
  shape.updateMatrixWorld(true);
  const kinds = new Map<string, THREE.Mesh[]>();
  shape.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const k = (m.material as THREE.MeshStandardMaterial).uuid;
    kinds.set(k, [...(kinds.get(k) ?? []), m]);
  });
  const spot = new THREE.Matrix4();
  const q = new THREE.Matrix4();
  for (const ms of kinds.values()) {
    // (every piece of a kind is a ball or a limb of the same shape, scaled)
    const ball = ms[0].geometry.type === 'IcosahedronGeometry';
    const o = new THREE.InstancedMesh(ball ? new THREE.IcosahedronGeometry(4.3, 0) : ms[0].geometry, (ms[0].material as THREE.Material).clone(), at.length * ms.length);
    at.forEach(([x, y, z, k], i) => {
      compose(x, y, z, i * 1.9, k, spot);
      ms.forEach((m, j) => o.setMatrixAt(i * ms.length + j, q.copy(spot).multiply(m.matrixWorld)));
    });
    o.castShadow = true;
    o.receiveShadow = true;
    root.add(o);
  }
  return root;
}

// a picture drawn on a canvas, for the flag and the signs
function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// the New Zealand flag on a pole: blue, the Union Jack in the corner, the four red stars of the Southern Cross
export function nzFlag(anim: Anim) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.26, 26, 6), mat('#f4f4f0')).translateY(13));
  const tex = picture(480, 240, (x) => {
    x.fillStyle = '#012169';
    x.fillRect(0, 0, 480, 240);
    x.save();
    x.beginPath();
    x.rect(0, 0, 240, 120);
    x.clip();
    const line = (a: number[], w: number, c: string) => {
      x.strokeStyle = c;
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(a[0], a[1]);
      x.lineTo(a[2], a[3]);
      x.stroke();
    };
    for (const [w, c] of [[24, '#ffffff'], [8, '#c8102e']] as [number, string][]) {
      line([0, 0, 240, 120], w, c);
      line([240, 0, 0, 120], w, c);
    }
    for (const [w, c] of [[40, '#ffffff'], [24, '#c8102e']] as [number, string][]) {
      line([120, 0, 120, 120], w, c);
      line([0, 60, 240, 60], w, c);
    }
    x.restore();
    const star = (cx: number, cy: number, r: number, c: string) => {
      x.fillStyle = c;
      x.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const q = i % 2 ? r * 0.382 : r;
        x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
      }
      x.fill();
    };
    for (const [cx, cy, r] of [[360, 48, 15], [408, 92, 13], [312, 104, 15], [360, 196, 17]]) {
      star(cx, cy, r + 6, '#ffffff');
      star(cx, cy, r, '#c8102e');
    }
  });
  const geo = new THREE.PlaneGeometry(11, 5.5, 14, 4);
  geo.translate(5.5, 0, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }));
  cloth.position.set(0.2, 23, 0);
  cloth.castShadow = true;
  g.add(cloth);
  const pos = geo.getAttribute('position');
  const flat = Float32Array.from(pos.array);
  anim.push((clock) => {
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(clock * 4 - flat[i * 3] * 0.8) * flat[i * 3] * 0.07);
    pos.needsUpdate = true;
  });
  return g;
}

// the road sign everyone photographs: a yellow diamond, a black kiwi, "next 5 km"
export function kiwiSign() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 8, 5), mat('#8d9396')).translateY(4));
  const tex = picture(256, 256, (x) => {
    x.fillStyle = '#ffc61a';
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#141414';
    x.lineWidth = 10;
    x.strokeRect(12, 12, 232, 232);
    // the panel hangs on its corner, so the bird is drawn turned back upright
    x.translate(128, 128);
    x.rotate(Math.PI / 4);
    x.fillStyle = '#141414';
    x.beginPath();
    x.ellipse(-12, -6, 48, 38, 0, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.arc(42, -34, 19, 0, Math.PI * 2);
    x.fill();
    x.lineCap = 'round';
    x.strokeStyle = '#141414';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(54, -30);
    x.lineTo(96, 14);
    x.moveTo(-20, 28);
    x.lineTo(-20, 60);
    x.lineTo(-6, 60);
    x.moveTo(6, 28);
    x.lineTo(6, 60);
    x.lineTo(20, 60);
    x.stroke();
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.6 }));
  face.rotation.z = Math.PI / 4;
  face.position.set(0, 8.4, 0.2);
  face.castShadow = true;
  g.add(face);
  return g;
}

// a rugby paddock: white posts with padded feet, a flag at each corner, and a few mates throwing a ball about
export function rugby(anim: Anim, person: (top: string, skin: string) => THREE.Group) {
  const g = new THREE.Group();
  const white = mat('#ffffff');
  for (const x of [-7, 7]) {
    g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 34, 6), white).translateX(x).translateY(17));
    g.add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 6, 8), mat('#141414')).translateX(x).translateY(3));
  }
  g.add(mesh(new THREE.BoxGeometry(14, 0.5, 0.5), white).translateY(11));
  const mates = [[-16, 14], [0, 26], [15, 12]].map(([x, z]) => {
    const p = person('#141414', '#c99a72');
    p.position.set(x, 0, z);
    g.add(p);
    return p;
  });
  const ball = mesh(new THREE.SphereGeometry(0.6, 8, 6), mat('#f2efe6'));
  ball.scale.set(1.5, 1, 1);
  g.add(ball);
  anim.push((clock) => {
    const t = clock * 0.55;
    const i = Math.floor(t) % 3;
    const k = t % 1;
    const a = mates[i].position;
    const b = mates[(i + 1) % 3].position;
    ball.position.set(a.x + (b.x - a.x) * k, 3.6 + Math.sin(k * Math.PI) * 4, a.z + (b.z - a.z) * k);
    ball.rotation.y = clock * 5;
  });
  return g;
}

// the woolshed: long, red, rusty-roofed, on piles, with a ramp, rails, and fleeces on the landing
export function woolshed() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(46, 12, 22), mat('#9c3326')).translateY(9));
  for (const x of [-20, -7, 7, 20]) for (const z of [-9, 9]) g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 3, 5), mat('#5e4a36')).translateX(x).translateY(1.5).translateZ(z));
  const roof = mesh(new THREE.CylinderGeometry(13, 13, 48, 3, 1, false, Math.PI / 2), mat('#8f8578', { metal: 0.3 }));
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(0.5, 1, 1);
  roof.position.y = 18;
  g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(8, 8, 0.4), mat('#2b2420'), false).translateY(7).translateZ(11.1));
  const ramp = mesh(new THREE.BoxGeometry(8, 0.5, 12), mat('#8a6a4a'));
  ramp.position.set(0, 1.6, 16.6);
  ramp.rotation.x = 0.26;
  g.add(ramp);
  for (const x of [-10, -7, 9]) {
    const bale = mesh(new THREE.BoxGeometry(3, 3, 3), mat('#efe9da'));
    bale.position.set(x, 1.5, 14);
    g.add(bale);
  }
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 3.4),
    new THREE.MeshStandardMaterial({
      roughness: 0.9,
      map: picture(512, 110, (x) => {
        x.fillStyle = '#f3ecd8';
        x.fillRect(0, 0, 512, 110);
        x.fillStyle = '#2b2420';
        x.textAlign = 'center';
        x.font = '700 62px Georgia, serif';
        x.fillText('WOOLSHED', 256, 76);
      }),
    }),
  );
  sign.position.set(-13, 11.4, 11.2);
  g.add(sign);
  return g;
}

// Aotearoa, the land of the long white cloud: one long soft band lying along the mountains
function longWhiteCloud(cx: number, cy: number, floor: number) {
  const g = new THREE.Group();
  const tex = picture(512, 128, (x) => {
    const rng = makeRng('longwhitecloud');
    for (let i = 0; i < 90; i++) {
      const u = rng.next();
      const edge = Math.sin(u * Math.PI);
      const r = 12 + rng.next() * 30 * edge;
      const px = 34 + u * 444;
      const py = 68 + (rng.next() - 0.5) * 34 * edge;
      const f = x.createRadialGradient(px, py, 0, px, py, r);
      f.addColorStop(0, 'rgba(255,255,255,0.32)');
      f.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = f;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
  });
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: 0.85 });
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(900, 120), m);
    o.position.set(cx + Math.cos(a) * 1080, floor + 285 + (i % 3) * 16, -cy + Math.sin(a) * 1080);
    o.lookAt(cx, o.position.y, -cy);
    g.add(o);
  }
  return g;
}

export function aotearoa(h: Hole, floor: number, anim: Anim) {
  const root = new THREE.Group();
  root.name = 'aotearoa';
  const rng = makeRng(`aotearoa:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const ground: Ground = (x, y) => Math.max(floor, heightAt(h, x, y));
  root.add(paddocks(h, rng, ground, 150));
  // the bush on the islands' rims and off the line, never where it hides a shot: `clear` ft from anything mown
  const mown = (p: V2) => !['rough', 'rock'].includes(surfaceAt(h, p));
  const dirx = h.cup.x - h.tee.x;
  const diry = h.cup.y - h.tee.y;
  const len2 = dirx * dirx + diry * diry || 1;
  // ...and off every line of play, doglegs too (Dec 27, Robbie: palms dead ahead on the 4th): nothing tall within 90 ft
  // off the end of a fairway, or short of a fairway or the green
  const ahead = (p: V2) => {
    const to = Math.atan2(h.cup.y - p.y, h.cup.x - p.x);
    for (const back of [0, Math.PI])
      for (const off of [-0.3, -0.15, 0, 0.15, 0.3])
        for (let d = 6; d <= 90; d += 6) if (mown({ x: p.x + Math.cos(to + back + off) * d, y: p.y + Math.sin(to + back + off) * d })) return true;
    return false;
  };
  const plant = (geo: THREE.BufferGeometry, count: number, clear: number, k0: number, k1: number, far = 0) => {
    const o = instanced(geo, count);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let t = 0; n < count && t < 2600; t++) {
      const p = { x: x0 + (x1 - x0) * rng.next(), y: y0 + (y1 - y0) * rng.next() };
      if (surfaceAt(h, p) !== 'rough' || heightAt(h, p.x, p.y) < 5) continue;
      if (Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).some((a) => mown({ x: p.x + Math.cos(a) * clear, y: p.y + Math.sin(a) * clear }))) continue;
      if (h.posts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 6) || h.decor.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 20)) continue;
      // the tall ones stay off the line from the tee to the pin
      const u = Math.max(0, Math.min(1, ((p.x - h.tee.x) * dirx + (p.y - h.tee.y) * diry) / len2));
      if (Math.hypot(p.x - h.tee.x - dirx * u, p.y - h.tee.y - diry * u) < far || (far > 40 && ahead(p))) continue;
      o.setMatrixAt(n++, compose(p.x, ground(p.x, p.y) - 0.2, -p.y, rng.next() * 6.28, k0 + rng.next() * (k1 - k0), m));
    }
    o.count = n;
    root.add(o);
  };
  plant(ponga(), 30, 10, 0.7, 1.1, 44);
  plant(tikouka(), 22, 10, 0.7, 1.1, 44);
  // the big trees, one here and one there, on every hole alike (Dec 27, Robbie: too heavy on 6 and 7, scatter them)
  const big: [number, number, number, number][][] = [[], []];
  for (let t = 0; big[0].length + big[1].length < 22 && t < 900; t++) {
    const c = { x: x0 + (x1 - x0) * rng.next(), y: y0 + (y1 - y0) * rng.next() };
    if (surfaceAt(h, c) !== 'rough' || heightAt(h, c.x, c.y) < 5) continue;
    for (let i = 0; i < 2; i++) {
      const p = { x: c.x + (rng.next() - 0.5) * 40, y: c.y + (rng.next() - 0.5) * 40 };
      if (surfaceAt(h, p) !== 'rough' || heightAt(h, p.x, p.y) < 5 || !inPoly(p, h.border)) continue;
      if ([20, 10].some((r) => Array.from({ length: 10 }, (_, k) => (k * Math.PI) / 5).some((a) => mown({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r })))) continue;
      if (Math.hypot(p.x - h.tee.x, p.y - h.tee.y) < 45 || h.posts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 13) || h.decor.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < (d.kind === 'falls' ? 70 : 26))) continue;
      if (big.some((l) => l.some((q) => Math.hypot(q[0] - p.x, -q[2] - p.y) < 11))) continue;
      const u = Math.max(0, Math.min(1, ((p.x - h.tee.x) * dirx + (p.y - h.tee.y) * diry) / len2));
      if (Math.hypot(p.x - h.tee.x - dirx * u, p.y - h.tee.y - diry * u) < 46 || ahead(p)) continue;
      big[rng.next() < 0.7 ? 0 : 1].push([p.x, ground(p.x, p.y) - 0.4, -p.y, 1.1 + rng.next() * 0.6]);
    }
  }
  if (big[0].length) root.add(pohutukawaGrove(big[0], beech(1)));
  if (big[1].length) root.add(pohutukawaGrove(big[1], totara(1)));
  plant(flax(), 26, 7, 0.45, 0.75, 30);
  // lupins in drifts of purple, pink and blue, thickest by the tee, and golden tussock all over the rough
  // (never in front of the ball off the tee: they stand either side of the line)
  const inView = (p: V2) => {
    const [ax, ay] = [Math.sin(h.aim), Math.cos(h.aim)];
    const along = (p.x - h.tee.x) * ax + (p.y - h.tee.y) * ay;
    return along > -30 && along < 170 && Math.abs((p.x - h.tee.x) * ay - (p.y - h.tee.y) * ax) < 9 + Math.max(0, along) * 0.07;
  };
  const wild = (clear: number) => (p: V2) =>
    !inView(p) &&
    surfaceAt(h, p) === 'rough' && heightAt(h, p.x, p.y) > 5 && !Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3).some((a) => mown({ x: p.x + Math.cos(a) * clear, y: p.y + Math.sin(a) * clear }));
  const spots = (n: number, clear: number, near: number) => {
    const out: V2[] = [];
    for (let t = 0; out.length < n && t < 1500; t++) {
      const p = out.length < near ? { x: h.tee.x + (rng.next() - 0.5) * 110, y: h.tee.y + 12 + rng.next() * 90 } : { x: x0 + (x1 - x0) * rng.next(), y: y0 + (y1 - y0) * rng.next() };
      if (t > 500 && out.length < near) near = out.length;
      if (wild(clear)(p)) out.push(p);
    }
    return out;
  };
  for (const [bloom, tip] of LUPINS) root.add(drifts(lupin(bloom, tip), spots(9, 5, 5), 15, 8, [0.5, 0.85], ground, wild(4), rng));
  root.add(drifts(tussock(), spots(38, 5, 6), 13, 15, [0.6, 1.05], ground, wild(4), rng));
  // kiwi in the grass, near the tee and up by the green
  for (const [c, r] of [[h.tee, 60], [h.tee, 80], [h.cup, 70], [h.cup, 60], [h.cup, 90]] as [V2, number][]) {
    for (let t = 0; t < 60; t++) {
      const a = rng.next() * 6.28;
      const d = 24 + rng.next() * (r - 24);
      const p = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d };
      if (surfaceAt(h, p) !== 'rough' || heightAt(h, p.x, p.y) < 5 || (c === h.tee && p.y < c.y)) continue;
      const k = kiwi(anim, Math.round(p.x + p.y));
      k.position.set(p.x, ground(p.x, p.y), -p.y);
      k.rotation.y = rng.next() * 6.28;
      root.add(k);
      break;
    }
  }
  root.add(longWhiteCloud((x0 + x1) / 2, (y0 + y1) / 2, floor));
  return root;
}
