// New Zealand on the lakes course (Dec 23, Robbie: "more NZ, more kiwi, sheep, like hundreds more"): sheep by the
// hundred on the hills round every hole and a mob on the move with the farmer behind it; kiwi poking about in the
// tussock by the tees; silver ferns, cabbage trees and pohutukawa in their Christmas red; and the things you'd drive
// past: a kiwi crossing sign, a woolshed, a rugby paddock, the flag, and a long white cloud along the mountains.
// Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import { heightAt, inPoly, surfaceAt } from '../terrain';
import type { Hole, V2 } from '../types';
import { grazing } from './livestock';
import { spot } from './mountainlife';

type Rng = { next(): number };
type Ground = (x: number, y: number) => number;

// one coloured piece of a merged shape
function part(geo: THREE.BufferGeometry, color: string, m?: THREE.Matrix4) {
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

// a whole sheep as one shape, so three hundred of them are a couple of draws
function sheepShape() {
  const dark = '#26221f';
  return mergeGeometries([
    part(new THREE.IcosahedronGeometry(1.4, 1), '#ece6d8', new THREE.Matrix4().makeScale(1.4, 1, 1).setPosition(0, 1.9, 0)),
    part(new THREE.BoxGeometry(0.9, 0.9, 0.8), dark, at(1.9, 1.9, 0)),
    ...[-1, 1].flatMap((x) => [-0.5, 0.5].map((z) => part(new THREE.BoxGeometry(0.22, 1.2, 0.22), dark, at(x, 0.6, z)))),
  ]);
}

function instanced(geo: THREE.BufferGeometry, n: number) {
  const o = new THREE.InstancedMesh(geo, painted(), n);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

const UP = new THREE.Vector3(0, 1, 0);
const compose = (x: number, y: number, z: number, rot: number, k: number, out: THREE.Matrix4) => out.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), new THREE.Vector3(k, k, k));

// The hills round the hole, white with sheep: mobs of ten to thirty, out past the edges
function hillFlock(h: Hole, rng: Rng, ground: Ground, wet: (x: number, y: number) => boolean, count: number) {
  const { x0, y0, x1, y1 } = h.bounds;
  const o = instanced(sheepShape(), count);
  const m = new THREE.Matrix4();
  let n = 0;
  for (let tries = 0; n < count && tries < 200; tries++) {
    const side = Math.floor(rng.next() * 5);
    const off = 24 + rng.next() * 170;
    const t = rng.next();
    // two in five go beyond the far end, where you look
    const c = side === 0 ? { x: x0 - off, y: y0 + (y1 - y0) * t } : side === 1 ? { x: x1 + off, y: y0 + (y1 - y0) * t } : { x: x0 - 80 + (x1 - x0 + 160) * t, y: side === 2 ? y0 - off : y1 + off };
    if (wet(c.x, c.y)) continue;
    const mob = 10 + Math.floor(rng.next() * 21);
    const way = rng.next() * Math.PI * 2;
    for (let i = 0; i < mob && n < count; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.sqrt(rng.next()) * (14 + mob);
      const x = c.x + Math.cos(a) * r;
      const y = c.y + Math.sin(a) * r;
      if (wet(x, y) || (x > x0 && x < x1 && y > y0 && y < y1)) continue;
      o.setMatrixAt(n++, compose(x, ground(x, y), -y, way + (rng.next() - 0.5) * 1.8, rng.next() < 0.25 ? 0.62 : 0.9 + rng.next() * 0.2, m));
    }
  }
  o.count = n;
  return o;
}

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
      if (!grazing(h, p)) continue;
      o.setMatrixAt(n++, compose(p.x, ground(p.x, p.y), -p.y, way + (rng.next() - 0.5) * 1.8, rng.next() < 0.25 ? 0.62 : 0.9 + rng.next() * 0.2, m));
    }
  }
  o.count = n;
  return o;
}

// A mob being moved: sixty sheep strung out along the far end, jogging, the way the farmer on the quad bike is going
export function movingMob(rng: Rng, ground: Ground, anim: Anim, path: (clock: number) => { x: number; y: number; dir: 1 | -1 }) {
  const n = 60;
  const o = instanced(sheepShape(), n);
  o.frustumCulled = false;
  const place = Array.from({ length: n }, () => ({ along: 16 + rng.next() * 62, side: (rng.next() - 0.5) * 30, beat: rng.next() * 6, k: rng.next() < 0.2 ? 0.65 : 0.95 }));
  const m = new THREE.Matrix4();
  anim.push((clock) => {
    const p = path(clock);
    place.forEach((s, i) => {
      const x = p.x + p.dir * (s.along + Math.sin(clock * 0.4 + s.beat) * 3);
      const y = p.y + s.side + Math.sin(clock * 0.3 + s.beat * 2) * 2;
      compose(x, ground(x, y) + Math.abs(Math.sin(clock * 6 + s.beat)) * 0.35, -y, (p.dir > 0 ? 0 : Math.PI) + Math.sin(clock + s.beat) * 0.2, s.k, m);
      o.setMatrixAt(i, m);
    });
    o.instanceMatrix.needsUpdate = true;
  });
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

// harakeke, the flax: a clump of tall strap leaves, a couple of dark flower stalks
function flax() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 18; i++) parts.push(part(blade(3.4 + (i % 3), 0.34, 6.4 - (i % 4), 0.5, i * 2.4, 0, 3), i % 3 ? '#5f7f3c' : '#7c9a4c'));
  for (const x of [-0.6, 0.7]) parts.push(part(new THREE.CylinderGeometry(0.07, 0.1, 9, 4), '#5a2a20', at(x, 4.5, x * 0.6, 0, 0, x * 0.12)));
  return mergeGeometries(parts);
}

// a pohutukawa, the Christmas tree: a spreading dark crown thick with red flowers
function pohutukawa(seed: number) {
  const g = new THREE.Group();
  const rng = makeRng(`pohutukawa:${seed}`);
  for (const lean of [-0.35, 0.1, 0.4]) {
    const limb = mesh(new THREE.CylinderGeometry(0.5, 0.9, 10, 6), mat('#6a5a4a'));
    limb.position.set(Math.sin(-lean) * 4, 4.6, lean * 3);
    limb.rotation.z = lean;
    g.add(limb);
  }
  const leaf = mat('#3a5a30');
  const bloom = mat('#b8202c');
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
  const roof = mesh(new THREE.CylinderGeometry(13, 13, 48, 3, 1), mat('#8f8578', { metal: 0.3 }));
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(1, 1, 0.5);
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

export function aotearoa(h: Hole, floor: number, anim: Anim, wet: (x: number, y: number) => boolean) {
  const root = new THREE.Group();
  root.name = 'aotearoa';
  const rng = makeRng(`aotearoa:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const ground: Ground = (x, y) => Math.max(floor, heightAt(h, x, y));
  root.add(hillFlock(h, rng, ground, wet, 170));
  root.add(paddocks(h, rng, ground, 150));
  // the native bush round the edges
  const plant = (geo: THREE.BufferGeometry, count: number, near: number, far: number, k0: number, k1: number) => {
    const o = instanced(geo, count);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let t = 0; n < count && t < count * 5; t++) {
      const side = Math.floor(rng.next() * 4);
      const u = rng.next();
      const off = near + rng.next() * (far - near);
      const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 30 + (x1 - x0 + 60) * u;
      const y = side === 2 ? y0 - off : side === 3 ? y1 + off : y0 + (y1 - y0) * u;
      if (wet(x, y)) continue;
      o.setMatrixAt(n++, compose(x, ground(x, y) - 0.2, -y, rng.next() * 6.28, k0 + rng.next() * (k1 - k0), m));
    }
    o.count = n;
    root.add(o);
  };
  plant(ponga(), 34, 4, 50, 0.8, 1.35);
  plant(tikouka(), 22, 4, 60, 0.9, 1.4);
  plant(flax(), 40, 2, 40, 0.8, 1.3);
  // and a few framing the tee, off to the sides where they never stand in a shot
  const frame = (geo: THREE.BufferGeometry, spots: [number, number, number][]) => {
    const o = instanced(geo, spots.length);
    const m = new THREE.Matrix4();
    let n = 0;
    for (const [dx, dy, k] of spots) {
      const x = h.tee.x + dx;
      const y = h.tee.y + dy;
      const z = ground(x, y);
      if (wet(x, y) || !inPoly({ x, y }, h.border) || surfaceAt(h, { x, y }) !== 'rough' || z < heightAt(h, h.tee.x, h.tee.y) - 14) continue;
      o.setMatrixAt(n++, compose(x, z - 0.2, -y, dx + dy, k, m));
    }
    o.count = n;
    root.add(o);
  };
  frame(ponga(), [[-40, 34, 0.9], [-49, 46, 1.15], [47, 58, 1], [-58, 36, 0.8]]);
  frame(tikouka(), [[42, 40, 0.8], [53, 47, 1]]);
  frame(flax(), [[-33, 28, 0.8], [36, 33, 0.8], [40, 62, 1], [-44, 56, 1]]);
  for (let i = 0, t = 0; i < 7 && t < 40; t++) {
    const left = rng.next() < 0.5;
    const x = left ? x0 - 14 - rng.next() * 30 : x1 + 14 + rng.next() * 30;
    const y = y0 + (y1 - y0) * rng.next();
    if (wet(x, y)) continue;
    const p = pohutukawa(i + Math.round(x));
    p.position.set(x, ground(x, y), -y);
    root.add(p);
    i++;
  }
  // kiwi in the tussock, near the tee and up by the green
  const near = (c: V2, r: number) => (p: V2) => Math.hypot(p.x - c.x, p.y - c.y) < r;
  for (const [c, r] of [[h.tee, 150], [h.tee, 190], [h.cup, 130], [h.cup, 170]] as [V2, number][]) {
    const p = spot(h, rng, 5, near(c, r));
    if (!p) continue;
    const k = kiwi(anim, Math.round(p.x + p.y));
    k.position.set(p.x, ground(p.x, p.y), -p.y);
    k.rotation.y = rng.next() * 6.28;
    root.add(k);
  }
  root.add(longWhiteCloud((x0 + x1) / 2, (y0 + y1) / 2, floor));
  return root;
}
