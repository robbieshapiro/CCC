// The North Pole on Christmas Eve (Dec 24 and 25, 2026): deep snow under a starry sky, the northern lights, a village of
// gingerbread cottages, candy canes strung with lights, the big tree, Santa's workshop, a toy train, elves skating on
// the rink, and the sleigh going over. Each thing is one or two meshes, its colours painted on its points, so phones cope.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../seed';
import type { Anim, Kit } from '../kits';
import { mat, mesh, textTexture } from '../props';
import { heightAt } from '../terrain';
import type { Decor, Hole } from '../types';
import { snowFir } from './alpine';

const SNOW = '#f3f7fd';
const RED = '#c9252b';
const WHITE = '#fbfaf6';
const GREEN = '#1f7a45';
const GOLD = '#f2c14e';
const WARM = '#ffcf7a';
const LIGHTS = ['#ff4d4d', '#ffd257', '#57e08a', '#5ab8ff', '#ff8ad4'];

const MATTE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const LIT = new THREE.MeshBasicMaterial({ vertexColors: true });

type Put = { at?: [number, number, number]; rot?: [number, number, number]; scale?: number | [number, number, number] };
// lots of coloured pieces, put together as one mesh (and the ones that glow as another)
class Model {
  private solid: THREE.BufferGeometry[] = [];
  private lit: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, color: string, p: Put = {}, glow = false) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const s = p.scale ?? 1;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot ?? [0, 0, 0]))),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
    );
    g.applyMatrix4(m);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    const c = new THREE.Color(color);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (glow ? this.lit : this.solid).push(g);
    return this;
  }
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, glow = false) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, { at: [x, y, z] }, glow);
  }
  ball(r: number, color: string, x: number, y: number, z: number, scale: Put['scale'] = 1, glow = false) {
    return this.add(new THREE.SphereGeometry(r, 12, 9), color, { at: [x, y, z], scale }, glow);
  }
  cyl(r0: number, r1: number, h: number, color: string, x: number, y: number, z: number, rot?: [number, number, number]) {
    return this.add(new THREE.CylinderGeometry(r0, r1, h, 10), color, { at: [x, y, z], rot });
  }
  cone(r: number, h: number, color: string, x: number, y: number, z: number, rot?: [number, number, number]) {
    return this.add(new THREE.ConeGeometry(r, h, 10), color, { at: [x, y, z], rot });
  }
  build() {
    const g = new THREE.Group();
    if (this.solid.length) g.add(mesh(mergeGeometries(this.solid, false), MATTE));
    if (this.lit.length) g.add(new THREE.Mesh(mergeGeometries(this.lit, false), LIT));
    return g;
  }
}

let soft: THREE.Texture | null = null;
function softTex() {
  if (soft) return soft;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.3, 'rgba(255,255,255,0.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  soft = new THREE.CanvasTexture(c);
  soft.userData.shared = true;
  return soft;
}
// a soft halo round a light
function halo(color: string, size: number, opacity = 0.5) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

// fairy lights: a string of coloured bulbs that twinkle in turn, five sets of one colour each
function fairy(pts: THREE.Vector3[], anim: Anim, size = 0.42) {
  const g = new THREE.Group();
  LIGHTS.forEach((c, k) => {
    const mine = pts.filter((_, i) => i % LIGHTS.length === k);
    if (!mine.length) return;
    const m = new THREE.PointsMaterial({ map: softTex(), color: c, size: size * 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const geo = new THREE.BufferGeometry().setFromPoints(mine);
    g.add(new THREE.Points(geo, m));
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 6, 5), new THREE.MeshBasicMaterial({ color: c }), mine.length);
    const at = new THREE.Matrix4();
    mine.forEach((p, i) => bulbs.setMatrixAt(i, at.makeTranslation(p.x, p.y, p.z)));
    g.add(bulbs);
    anim.push((clock) => (m.opacity = 0.35 + 0.6 * Math.max(0, Math.sin(clock * 2.2 + k * 1.26))));
  });
  return g;
}

// red and white, wound round like a stick of rock
function striped(geo: THREE.BufferGeometry, turns: number, around: number, along: number) {
  const g = geo.toNonIndexed();
  const n = g.attributes.position.count;
  const uv = g.attributes.uv;
  const red = new THREE.Color(RED);
  const white = new THREE.Color(WHITE);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 6) {
    let u = 0;
    let v = 0;
    for (let k = 0; k < 6; k++) {
      u += uv.getX(i + k) / 6;
      v += uv.getY(i + k) / 6;
    }
    const c = (((u * along + v * around) * turns) % 1) < 0.5 ? red : white;
    for (let k = 0; k < 6; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

let caneGeo: THREE.BufferGeometry | null = null;
function cane(turn = 0) {
  if (!caneGeo) {
    const pts = [new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0, 4, 0), new THREE.Vector3(0, 8, 0), new THREE.Vector3(0, 12, 0)];
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * Math.PI * 1.08;
      pts.push(new THREE.Vector3(2 - Math.cos(a) * 2, 12 + Math.sin(a) * 2.6, 0));
    }
    caneGeo = striped(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 0.5, 16), 1, 1, 9);
    caneGeo.userData.shared = true;
  }
  const g = new THREE.Group();
  g.add(mesh(caneGeo, MATTE));
  g.add(mesh(new THREE.SphereGeometry(1.3, 10, 6), mat(SNOW, { rough: 0.8 })).translateY(-0.2));
  g.rotation.y = turn;
  return g;
}

// the Pole itself: striped, gold ball on top, a ring of lights
function thePole(hgt: number, anim: Anim) {
  const g = new THREE.Group();
  g.add(mesh(striped(new THREE.CylinderGeometry(1.7, 1.7, hgt, 20, 60), 1, 6, 2), MATTE).translateY(hgt / 2));
  g.add(mesh(new THREE.SphereGeometry(3.6, 20, 14), mat(GOLD, { rough: 0.22, metal: 0.8, emissive: '#6a4a10' })).translateY(hgt + 2.6));
  const glow = halo(WARM, 34, 0.55);
  glow.position.y = hgt + 2.6;
  g.add(glow);
  anim.push((clock) => (glow.material.opacity = 0.42 + Math.sin(clock * 1.6) * 0.14));
  g.add(mesh(new THREE.CylinderGeometry(4.5, 6, 1.6, 20), mat(SNOW, { rough: 0.8 })).translateY(0.6));
  const tex = textTexture([{ text: 'NORTH POLE', font: '700 32px Georgia, serif', color: '#f7efe0', y: 76 }], 256, 128, '#a51d22');
  const board = new THREE.Mesh(new THREE.BoxGeometry(13, 4.6, 0.5), [mat(WHITE), mat(WHITE), mat(WHITE), mat(WHITE), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.35 }), mat(WHITE)]);
  board.castShadow = true;
  board.position.set(0, 13, 2.1);
  g.add(board);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 * 6;
    pts.push(new THREE.Vector3(Math.cos(a) * 1.95, 18 + (i / 60) * (hgt - 19), Math.sin(a) * 1.95));
  }
  g.add(fairy(pts, anim, 0.26));
  return g;
}

function star(r: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const q = i % 2 ? r * 0.42 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.08, bevelThickness: r * 0.12, bevelSegments: 1 });
  geo.translate(0, 0, -r * 0.15);
  return geo;
}

// a decorated tree: baubles, a garland of lights wound up it, and a star that turns
function christmasTree(hgt: number, anim: Anim, seed: number) {
  const g = new THREE.Group();
  const rng = makeRng(`tree:${seed}`);
  const base = hgt * 0.08;
  const wide = hgt * 0.29;
  g.add(mesh(new THREE.CylinderGeometry(hgt * 0.025, hgt * 0.035, base * 1.6, 8), mat('#4b3626')).translateY(base * 0.8));
  const tiers = hgt > 50 ? 9 : 6;
  const radius = (k: number) => wide * (1 - k) + wide * 0.05;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const r = radius(k);
    const t = (hgt * 1.75) / tiers;
    const c = mesh(new THREE.ConeGeometry(10, 10, 14), mat(i % 2 ? '#1d5434' : '#23623d'));
    c.scale.set(r / 10, t / 10, r / 10);
    c.position.y = base + k * (hgt - base) + t * 0.42;
    c.rotation.y = i * 1.3;
    g.add(c);
  }
  // baubles out on the ends of the boughs, and the garland
  const onTree = (k: number, a: number, out = 1) => new THREE.Vector3(Math.cos(a) * radius(k) * 0.9 * out, base + k * (hgt - base) * 0.96 + hgt * 0.03, Math.sin(a) * radius(k) * 0.9 * out);
  const b = new Model();
  const n = hgt > 50 ? 90 : 34;
  for (let i = 0; i < n; i++) {
    const p = onTree(rng.next() ** 1.4 * 0.86, rng.next() * Math.PI * 2, 1.0);
    b.ball(hgt * 0.013 + rng.next() * hgt * 0.006, [RED, GOLD, '#d8dde6', '#2f6bd0', '#b3246b'][i % 5], p.x, p.y, p.z);
  }
  g.add(b.build());
  const m = hgt > 50 ? 200 : 80;
  g.add(fairy(Array.from({ length: m }, (_, i) => onTree((i / m) * 0.94, (i / m) * Math.PI * 2 * 8, 1.04)), anim, hgt > 50 ? 0.5 : 0.28));
  const top = new THREE.Mesh(star(hgt * 0.055), new THREE.MeshBasicMaterial({ color: '#ffe08a' }));
  top.position.y = hgt * 1.09;
  g.add(top);
  const glow = halo(WARM, hgt * 0.42, 0.6);
  glow.position.copy(top.position);
  g.add(glow);
  anim.push((clock) => {
    top.rotation.y = clock * 0.6;
    glow.material.opacity = 0.5 + Math.sin(clock * 2) * 0.15;
  });
  return g;
}

const WRAPS: [string, string][] = [[RED, GOLD], [GREEN, RED], ['#2a5fb8', WHITE], [WHITE, RED], ['#7a2d8c', GOLD]];
function present(s: number, seed: number) {
  const [paper, ribbon] = WRAPS[Math.abs(Math.round(seed)) % WRAPS.length];
  const h = s * 0.8;
  const m = new Model();
  m.box(s, h, s, paper, 0, h / 2, 0);
  m.box(s * 1.05, h * 0.16, s * 1.05, paper, 0, h * 0.95, 0);
  m.box(s * 0.16, h * 1.06, s * 1.07, ribbon, 0, h * 0.53, 0);
  m.box(s * 1.07, h * 1.06, s * 0.16, ribbon, 0, h * 0.53, 0);
  for (const a of [0.5, -0.5]) m.add(new THREE.TorusGeometry(s * 0.16, s * 0.05, 6, 12), ribbon, { at: [Math.sign(a) * s * 0.16, h * 1.16, 0], rot: [0, 0, a], scale: [1, 0.75, 1.6] });
  m.ball(s * 0.07, ribbon, 0, h * 1.08, 0);
  return m.build();
}

// a steep roof, thick with snow, ridge along x
function roofGeo(w: number, d: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-d / 2, 0);
  s.lineTo(d / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.7, bevelSegments: 2 });
  g.translate(0, 0, -w / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

function smokeFrom(g: THREE.Group, x: number, y: number, z: number, anim: Anim, size = 1) {
  const puffs = Array.from({ length: 5 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: '#c9d3e6', transparent: true, opacity: 0.3, depthWrite: false }));
    g.add(s);
    return s;
  });
  anim.push((clock) =>
    puffs.forEach((p, i) => {
      const k = (clock * 0.12 + i / 5) % 1;
      p.position.set(x + Math.sin(clock * 0.3 + i) * 1.5 * k * size + k * 5 * size, y + k * 20 * size, z);
      p.scale.setScalar((3 + k * 9) * size);
      p.material.opacity = 0.34 * Math.sin(k * Math.PI);
    }),
  );
}

// a gingerbread cottage: iced gables, candy round the door, lights along the eaves
function cottage(seed: number, anim: Anim) {
  const wall = ['#a5653a', '#8f4a2f', '#b5522f', '#7f5236'][Math.abs(Math.round(seed)) % 4];
  const m = new Model();
  m.box(24, 12, 18, wall, 0, 6, 0);
  m.add(roofGeo(27, 22, 13), SNOW, { at: [0, 11.6, 0] });
  m.add(roofGeo(24.4, 17.4, 10.4), wall, { at: [0, 11.6, 0] });
  m.box(5, 8, 0.6, '#6a2320', 0, 4, 9.2);
  m.ball(0.35, GOLD, 1.6, 4, 9.7);
  for (const x of [-7.6, 7.6]) {
    m.box(5.4, 5.4, 0.5, WHITE, x, 6.6, 9.1);
    m.box(4.4, 4.4, 0.7, WARM, x, 6.6, 9.15, true);
    m.box(0.35, 4.4, 0.9, WHITE, x, 6.6, 9.2);
    m.box(4.4, 0.35, 0.9, WHITE, x, 6.6, 9.2);
    m.box(6, 0.8, 1.4, SNOW, x, 3.8, 9.6);
  }
  for (const s of [-1, 1]) m.box(0.5, 4.4, 4.4, WARM, s * 12.1, 6.6, 0, true);
  // a wreath over the door
  m.add(new THREE.TorusGeometry(1.4, 0.45, 6, 14), GREEN, { at: [0, 10.2, 9.3] });
  m.ball(0.45, RED, 0, 8.8, 9.7);
  // gumdrops along the ridge
  for (let i = 0; i < 7; i++) m.ball(0.9, LIGHTS[i % 5], -10 + i * 3.3, 25.4, 0);
  m.box(3.4, 9, 3.4, '#8d4438', 7, 22, -4);
  m.box(4.2, 1.2, 4.2, SNOW, 7, 27, -4);
  const g = m.build();
  g.add(fairy(Array.from({ length: 16 }, (_, i) => new THREE.Vector3(-13 + (i * 26) / 15, 11.2 + (i % 2) * 0.4, 11.6)), anim, 0.3));
  const glow = halo('#ffb75e', 30, 0.22);
  glow.position.set(0, 6, 13);
  g.add(glow);
  smokeFrom(g, 7, 28, -4, anim, 0.7);
  return g;
}

// Santa's workshop: a long timbered hall, its windows lit, the doors open on the workbench, a clock counting down to midnight
function workshopHall(anim: Anim) {
  const m = new Model();
  const [W, H, D] = [74, 20, 34];
  m.box(W, H, D, '#9c3a2c', 0, H / 2, 0);
  m.add(roofGeo(W + 6, D + 7, 21), SNOW, { at: [0, H - 0.6, 0] });
  m.add(roofGeo(W + 0.6, D - 1, 17), '#8a3226', { at: [0, H - 0.6, 0] });
  for (let i = 0; i <= 8; i++) m.box(1, H, 0.8, '#5a3423', -W / 2 + (i * W) / 8, H / 2, D / 2 + 0.2);
  m.box(W, 1, 0.9, '#5a3423', 0, H - 1, D / 2 + 0.2);
  for (const x of [-27.8, -18.5, 18.5, 27.8]) {
    m.box(7.4, 9, 0.6, WHITE, x, 10.5, D / 2 + 0.3);
    m.box(6.2, 7.8, 0.8, WARM, x, 10.5, D / 2 + 0.35, true);
    m.box(0.4, 7.8, 1.1, WHITE, x, 10.5, D / 2 + 0.4);
    m.box(6.2, 0.4, 1.1, WHITE, x, 10.5, D / 2 + 0.4);
    m.box(8, 1, 2, SNOW, x, 6, D / 2 + 1);
    m.box(8, 0.9, 1.4, GREEN, x, 5.3, D / 2 + 1);
  }
  // the big doors
  m.box(17, 15, 0.8, WHITE, 0, 7.5, D / 2 + 0.4);
  m.box(15, 14, 1, '#ffdf9c', 0, 7, D / 2 + 0.5, true);
  for (const s of [-1, 1]) m.box(7, 14, 0.8, GREEN, s * 11.2, 7, D / 2 + 1.6);
  for (const s of [-1, 1]) for (const y of [4, 10]) m.box(4.6, 0.8, 1, GOLD, s * 11.2, y, D / 2 + 1.8);
  // the workbench inside, toys on it
  m.box(12, 1, 1, '#6a4426', 0, 4.4, D / 2 + 1.1);
  for (let i = 0; i < 5; i++) m.box(1.5, 1.5, 0.8, LIGHTS[i], -4.6 + i * 2.3, 5.7, D / 2 + 1.1);
  // a gabled front with the clock
  m.add(roofGeo(3, 26, 15), SNOW, { at: [0, H - 1, D / 2 + 1], rot: [0, Math.PI / 2, 0] });
  m.add(roofGeo(3.4, 21, 12), '#8a3226', { at: [0, H - 1, D / 2 + 1.4], rot: [0, Math.PI / 2, 0] });
  m.add(new THREE.CylinderGeometry(3.4, 3.4, 0.6, 24), GOLD, { at: [0, H + 4.4, D / 2 + 4.2], rot: [Math.PI / 2, 0, 0] });
  m.add(new THREE.CylinderGeometry(2.9, 2.9, 0.7, 24), '#fff4d8', { at: [0, H + 4.4, D / 2 + 4.3], rot: [Math.PI / 2, 0, 0] }, true);
  m.box(0.4, 2.4, 0.4, '#222222', 0, H + 5.5, D / 2 + 4.8);
  for (const s of [-1, 1]) {
    m.box(5, 16, 5, '#8d4438', s * 24, H + 14, -5);
    m.box(6, 1.6, 6, SNOW, s * 24, H + 22, -5);
  }
  const g = m.build();
  const hand = mesh(new THREE.BoxGeometry(0.3, 2.6, 0.3).translate(0, 1.2, 0), mat('#a51d22'), false);
  hand.position.set(0, H + 4.4, D / 2 + 4.9);
  g.add(hand);
  anim.push((clock) => (hand.rotation.z = -clock * 0.4));
  const tex = textTexture([{ text: 'SANTA’S WORKSHOP', font: '700 38px Georgia, serif', color: '#f7dfa0', y: 58 }], 512, 88, '#17452f');
  const board = new THREE.Mesh(new THREE.PlaneGeometry(27, 4.6), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.5, roughness: 0.8 }));
  board.position.set(0, H - 2.4, D / 2 + 3.3);
  g.add(board);
  const eaves: THREE.Vector3[] = [];
  for (let i = 0; i < 44; i++) eaves.push(new THREE.Vector3(-W / 2 - 2 + (i * (W + 4)) / 43, H - 1.2 + (i % 2) * 0.5, D / 2 + 4.6));
  g.add(fairy(eaves, anim, 0.4));
  for (const [x, z, s, o] of [[0, D / 2 + 8, 60, 0.32], [-23, D / 2 + 5, 36, 0.22], [23, D / 2 + 5, 36, 0.22]]) {
    const glow = halo('#ffb75e', s, o);
    glow.position.set(x, 8, z);
    g.add(glow);
  }
  for (const s of [-1, 1]) smokeFrom(g, s * 24, H + 24, -5, anim, 1.2);
  return g;
}

function snowman(seed: number) {
  const m = new Model();
  m.ball(2.4, SNOW, 0, 2, 0);
  m.ball(1.75, SNOW, 0, 5.2, 0);
  m.ball(1.25, SNOW, 0, 7.7, 0);
  m.cone(0.24, 1.4, '#ee7f2d', 0, 7.7, 1.8, [Math.PI / 2, 0, 0]);
  for (const s of [-0.42, 0.42]) m.ball(0.17, '#16181c', s, 8.1, 1.12);
  for (let i = 0; i < 5; i++) m.ball(0.1, '#16181c', -0.5 + i * 0.25, 7.2 - Math.sin((i / 4) * Math.PI) * 0.18, 1.18);
  for (let i = 0; i < 3; i++) m.ball(0.19, '#16181c', 0, 4.5 + i * 0.7, 1.66);
  const c = [RED, GREEN][Math.abs(Math.round(seed)) % 2];
  m.add(new THREE.TorusGeometry(1.2, 0.36, 8, 18), c, { at: [0, 6.6, 0], rot: [Math.PI / 2, 0, 0] });
  m.box(0.7, 2.2, 0.3, c, 0.9, 5.6, 1.4);
  m.cyl(1.7, 1.7, 0.25, '#1d1f24', 0, 8.7, 0);
  m.cyl(1.05, 1.1, 1.9, '#1d1f24', 0, 9.7, 0);
  m.cyl(1.14, 1.14, 0.4, c, 0, 9, 0);
  for (const s of [-1, 1]) m.cyl(0.1, 0.15, 3.4, '#5a3d26', s * 2.8, 6, 0, [0, 0, s]);
  return m.build();
}

// an elf: they wave, and bob on their toes
function elf(seed: number, anim: Anim, skates = false) {
  const coat = seed % 2 ? GREEN : RED;
  const trim = seed % 2 ? RED : GREEN;
  const m = new Model();
  for (const s of [-0.4, 0.4]) {
    m.cyl(0.2, 0.2, 1.3, seed % 3 ? WHITE : RED, s, 0.9, 0);
    m.ball(0.34, '#5b2f1a', s, 0.25, 0.2, [0.9, 0.7, 1.6]);
    if (skates) m.box(0.1, 0.25, 1.4, '#dfe6ee', s, -0.05, 0.1);
  }
  m.cone(1.1, 2.6, coat, 0, 2.6, 0);
  m.cyl(0.72, 0.78, 0.28, '#1d1f24', 0, 2.3, 0);
  m.box(0.34, 0.34, 0.12, GOLD, 0, 2.3, 0.78);
  m.ball(0.72, ['#f3cba8', '#c4936a', '#8b5a3c', '#f5d8bc'][seed % 4], 0, 4.15, 0);
  for (const s of [-1, 1]) m.cone(0.2, 0.8, ['#f3cba8', '#c4936a', '#8b5a3c', '#f5d8bc'][seed % 4], s * 0.9, 4.25, 0, [0, 0, -s * 1.3]);
  for (const s of [-0.24, 0.24]) m.ball(0.09, '#1a1a1a', s, 4.25, 0.67);
  m.add(new THREE.TorusGeometry(0.66, 0.2, 6, 14), WHITE, { at: [0, 4.55, 0], rot: [Math.PI / 2, 0, 0] });
  m.cone(0.68, 1.7, trim, 0, 5.35, 0, [0, 0, -0.18]);
  m.ball(0.24, WHITE, 0.17, 6.25, 0);
  m.cyl(0.17, 0.17, 1.4, coat, -0.95, 2.9, 0.1, [0, 0, -0.7]);
  const g = m.build();
  const arm = new THREE.Group();
  arm.add(new Model().cyl(0.17, 0.17, 1.4, coat, 0, 0.7, 0).ball(0.22, WHITE, 0, 1.45, 0).build());
  arm.position.set(0.6, 3.2, 0);
  g.add(arm);
  const phase = seed * 1.7;
  anim.push((clock) => {
    arm.rotation.z = -0.55 + Math.sin(clock * (skates ? 1.6 : 5) + phase) * 0.4;
  });
  const body = new THREE.Group();
  body.add(g);
  if (!skates) anim.push((clock) => (g.position.y = Math.max(0, Math.sin(clock * 3 + phase)) * 0.35));
  body.scale.setScalar(1.25);
  return body;
}

function reindeer(anim: Anim, red: boolean, legs = true, seed = 0) {
  const fur = '#8a5a38';
  const m = new Model();
  m.ball(1.5, fur, 0, 4.4, 0, [0.85, 0.9, 1.75]);
  m.ball(0.9, '#c9a27c', 0, 4.1, 2.2, [0.9, 1, 0.8]);
  m.cyl(0.5, 0.75, 2.6, fur, 0, 6, 2.3, [0.5, 0, 0]);
  m.ball(0.8, fur, 0, 7.3, 3.1, [0.8, 0.85, 1.35]);
  m.ball(0.26, red ? '#ff3322' : '#2a1a14', 0, 7.2, 4.2, red ? 1.5 : 1, red);
  for (const s of [-1, 1]) {
    m.ball(0.1, '#16110e', s * 0.52, 7.6, 3.6);
    m.cone(0.22, 0.8, fur, s * 0.85, 7.8, 2.6, [0, 0, -s * 1.1]);
    m.cyl(0.1, 0.14, 2.6, '#d8c3a0', s * 0.75, 9, 2.4, [-0.25, 0, -s * 0.45]);
    m.cyl(0.08, 0.1, 1.3, '#d8c3a0', s * 1.25, 9.5, 2.9, [0.7, 0, -s * 0.2]);
    m.cyl(0.08, 0.1, 1.2, '#d8c3a0', s * 1.6, 10, 2.1, [-0.5, 0, -s * 0.9]);
    if (legs) for (const z of [-1.7, 1.6]) m.cyl(0.22, 0.17, 3.6, fur, s * 0.75, 1.8, z).cyl(0.22, 0.24, 0.5, '#2a1a14', s * 0.75, 0.25, z);
    else for (const z of [-2.2, 2]) m.cyl(0.2, 0.15, 2.8, fur, s * 0.6, 3.2, z + Math.sign(z) * 0.7, [Math.sign(z) * 1.1, 0, 0]);
  }
  m.add(new THREE.TorusGeometry(0.82, 0.18, 6, 14), RED, { at: [0, 5.6, 2.1], rot: [Math.PI / 2 + 0.5, 0, 0] });
  m.ball(0.22, GOLD, 0, 4.9, 2.9);
  m.ball(0.42, WHITE, 0, 5, -2.6);
  const g = m.build();
  if (red) {
    const glow = halo('#ff3a2a', 5, 0.7);
    glow.position.set(0, 7.2, 4.4);
    g.add(glow);
    anim.push((clock) => (glow.material.opacity = 0.5 + Math.sin(clock * 3) * 0.3));
  }
  if (legs) anim.push((clock) => (g.rotation.z = Math.sin(clock * 0.7 + seed) * 0.02));
  return g;
}

function polarBear(anim: Anim) {
  const c = '#e9e6da';
  const m = new Model();
  m.ball(3, c, 0, 4.4, 0, [0.9, 0.9, 1.5]);
  for (const s of [-1, 1]) for (const z of [-2.8, 2.6]) m.cyl(0.95, 1.05, 3.6, c, s * 1.5, 1.7, z);
  const g = m.build();
  const head = new Model();
  head.cyl(1.2, 1.8, 2.6, c, 0, 0, 0, [1.2, 0, 0]);
  head.ball(1.5, c, 0, 0.6, 1.9, [0.95, 0.9, 1.1]);
  head.ball(0.75, c, 0, 0.3, 3.3, [0.9, 0.8, 1.2]);
  head.ball(0.3, '#1c1c1e', 0, 0.55, 4.15);
  for (const s of [-1, 1]) head.ball(0.42, c, s * 1, 1.8, 1.4).ball(0.13, '#1c1c1e', s * 0.6, 1.1, 3.05);
  head.add(new THREE.TorusGeometry(1.75, 0.45, 8, 18), RED, { at: [0, -0.2, 0.4], rot: [0.3, 0, 0] });
  const hg = head.build();
  hg.position.set(0, 5.6, 4);
  g.add(hg);
  anim.push((clock) => {
    hg.rotation.y = Math.sin(clock * 0.5) * 0.5;
    hg.rotation.x = Math.sin(clock * 0.33) * 0.12;
  });
  return g;
}

function nutcracker() {
  const m = new Model();
  m.cyl(1.5, 1.6, 0.8, GREEN, 0, 0.4, 0);
  for (const s of [-0.5, 0.5]) m.cyl(0.4, 0.42, 3, '#1d1f24', s, 2.2, 0);
  m.cyl(1.05, 1.1, 3, RED, 0, 5.1, 0);
  m.cyl(1.12, 1.12, 0.35, GOLD, 0, 3.9, 0);
  for (let i = 0; i < 3; i++) m.box(1.3, 0.16, 0.2, GOLD, 0, 4.7 + i * 0.6, 1.02);
  for (const s of [-1, 1]) m.cyl(0.3, 0.32, 2.7, RED, s * 1.4, 5, 0).ball(0.34, WHITE, s * 1.4, 3.5, 0).cyl(0.6, 0.45, 0.4, GOLD, s * 1.3, 6.5, 0);
  m.cyl(0.85, 0.85, 1.7, '#f3cba8', 0, 7.5, 0);
  m.box(0.9, 0.5, 0.3, WHITE, 0, 7, 0.75);
  m.box(1.2, 0.2, 0.3, '#2a1a14', 0, 7.45, 0.8);
  for (const s of [-0.35, 0.35]) m.ball(0.12, '#1a1a1a', s, 7.95, 0.8);
  m.cyl(0.92, 0.88, 2.1, '#1d1f24', 0, 9.3, 0);
  m.cyl(0.95, 0.95, 0.3, GOLD, 0, 8.45, 0);
  m.ball(0.28, GOLD, 0, 9.5, 0.9);
  return m.build();
}

function sleighModel() {
  const m = new Model();
  m.ball(3, RED, 0, 3.6, -0.6, [0.85, 0.75, 1.4]);
  m.box(5, 4.4, 0.8, RED, 0, 5.4, -4);
  m.box(5.3, 0.6, 1.1, GOLD, 0, 7.7, -4);
  for (const s of [-1, 1]) {
    m.box(0.35, 0.35, 10.5, GOLD, s * 2.2, 0.5, 0);
    m.add(new THREE.TorusGeometry(1.3, 0.18, 6, 14, Math.PI), GOLD, { at: [s * 2.2, 1.8, 5.2], rot: [0, Math.PI / 2, Math.PI / 2], scale: 1 });
    for (const z of [-3, 2]) m.cyl(0.14, 0.14, 2, GOLD, s * 2.1, 1.4, z);
  }
  // the sack, spilling over
  m.ball(2.3, '#7a4a2a', 0, 7, -1.9, [1, 1.15, 0.9]);
  for (let i = 0; i < 5; i++) m.box(1.3, 1.2, 1.3, LIGHTS[i], -1.4 + i * 0.7, 8.7 + (i % 2) * 0.8, -1.8 + (i % 3) * 0.4);
  return m;
}
// Santa up front
function withSanta(m: Model) {
  m.ball(1.5, RED, 0, 6.6, 1.2, [1, 1.1, 0.95]);
  m.cyl(1.45, 1.45, 0.35, '#1d1f24', 0, 6.3, 1.2);
  m.ball(0.85, '#f3cba8', 0, 8.6, 1.3);
  m.ball(0.9, WHITE, 0, 8.05, 1.75, [0.95, 1.1, 0.7]);
  m.cyl(0.95, 0.95, 0.35, WHITE, 0, 9.1, 1.25);
  m.cone(0.85, 1.9, RED, 0, 10, 1.1, [-0.35, 0, 0]);
  m.ball(0.32, WHITE, 0, 10.85, 0.75);
  for (const s of [-1, 1]) m.cyl(0.4, 0.4, 2, RED, s * 1.3, 6.8, 2.2, [1.2, 0, 0]);
  return m;
}

// a loop of track laid on the snow with the toy train going round
function train(h: Hole, d: Decor, anim: Anim) {
  const [rx, ry] = d.size ?? [50, 40, 0];
  const base = heightAt(h, d.x, d.y);
  const at = (t: number) => {
    const a = t * Math.PI * 2;
    const [x, y] = [d.x + Math.cos(a) * rx, d.y + Math.sin(a) * ry];
    return new THREE.Vector3(x - d.x, heightAt(h, x, y) - base, -(y - d.y));
  };
  const g = new THREE.Group();
  const m = new Model();
  const N = 130;
  for (let i = 0; i < N; i++) {
    const p = at(i / N);
    const q = at((i + 1) / N);
    const turn = Math.atan2(q.x - p.x, q.z - p.z);
    m.add(new THREE.BoxGeometry(3.4, 0.16, 0.6), '#5a3d28', { at: [p.x, p.y + 0.06, p.z], rot: [0, turn, 0] });
    const len = p.distanceTo(q) + 0.06;
    for (const s of [-1, 1]) {
      const mid = p.clone().lerp(q, 0.5).add(new THREE.Vector3(Math.cos(turn) * s * 1.1, 0.22, -Math.sin(turn) * s * 1.1));
      m.add(new THREE.BoxGeometry(0.2, 0.18, len), '#a9b2bd', { at: [mid.x, mid.y, mid.z], rot: [0, turn, 0] });
    }
  }
  const track = m.build();
  g.add(track);
  const engine = new Model();
  engine.cyl(1.15, 1.15, 4, RED, 0, 2.3, 0.8, [Math.PI / 2, 0, 0]);
  engine.box(2.7, 3.4, 2, GREEN, 0, 2.9, -1.9);
  engine.box(3.1, 0.4, 2.5, SNOW, 0, 4.7, -1.9);
  engine.box(1.8, 1.1, 0.2, WARM, 0, 3.6, -0.85, true);
  engine.cyl(0.55, 0.32, 1.3, '#1d1f24', 0, 3.9, 2);
  engine.ball(0.4, GOLD, 0, 3.6, 0.5);
  engine.ball(0.36, '#fff3c4', 0, 2.5, 2.95, 1, true);
  engine.box(2.4, 0.4, 5.8, '#1d1f24', 0, 1, 0);
  for (const s of [-1, 1]) for (const z of [-1.9, 0, 1.8]) engine.cyl(0.7, 0.7, 0.3, GOLD, s * 1.25, 0.95, z, [0, 0, Math.PI / 2]);
  const cars: THREE.Object3D[] = [engine.build()];
  for (let i = 0; i < 4; i++) {
    const c = new Model();
    c.box(2.6, 1.6, 4.4, ['#2a5fb8', GOLD, GREEN, RED][i], 0, 2, 0);
    for (const s of [-1, 1]) for (const z of [-1.4, 1.4]) c.cyl(0.6, 0.6, 0.3, '#1d1f24', s * 1.2, 0.9, z, [0, 0, Math.PI / 2]);
    for (let k = 0; k < 3; k++) c.box(1.4, 1.3, 1.2, LIGHTS[(i + k * 2) % 5], (k % 2) * 0.5 - 0.25, 3.3 + (k % 2) * 0.3, -1.3 + k * 1.3);
    cars.push(c.build());
  }
  cars.forEach((c) => g.add(c));
  const lamp = halo('#ffe9b0', 9, 0.6);
  lamp.position.set(0, 2.5, 3.4);
  cars[0].add(lamp);
  const steam = new THREE.Group();
  smokeFrom(steam, 0, 4.4, 2, anim, 0.35);
  cars[0].add(steam);
  const round = Math.PI * 2 * Math.sqrt((rx * rx + ry * ry) / 2);
  anim.push((clock) =>
    cars.forEach((c, i) => {
      const t = ((clock * 9 - i * 5.6 - (i ? 0.6 : 0)) / round + 100) % 1;
      const p = at(t);
      const q = at(t + 0.004);
      c.position.copy(p).setY(p.y + 0.15);
      c.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    }),
  );
  return g;
}

function skaters(h: Hole, d: Decor, anim: Anim) {
  const [rx, ry, n] = d.size ?? [40, 30, 5];
  const base = heightAt(h, d.x, d.y);
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const e = elf(i + 1, anim, true);
    g.add(e);
    const k = 0.72 + (i % 3) * 0.14;
    const dir = 1;
    anim.push((clock) => {
      const a = clock * (0.16 + (i % 3) * 0.03) * dir + (i / n) * Math.PI * 2;
      const x = Math.cos(a) * rx * k;
      const y = Math.sin(a) * ry * k;
      e.position.set(x, heightAt(h, d.x + x, d.y + y) - base + 0.2, -y);
      e.rotation.set(0, Math.atan2(-Math.sin(a) * rx, -Math.cos(a) * ry), Math.sin(clock * 1.6 + i) * 0.14);
    });
  }
  return g;
}

function iceSheet(h: Hole, d: Decor) {
  const [rx, ry] = d.size ?? [40, 30, 0];
  const base = heightAt(h, d.x, d.y);
  const geo = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#a8d4f0', roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.4, envMapIntensity: 2, depthWrite: false }));
  m.scale.set(rx * 0.93, 1, ry * 0.86);
  m.position.y = heightAt(h, d.x, d.y + ry * 0.4) - base + 0.1;
  m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  // the marks of a night's skating
  const pts: THREE.Vector3[] = [];
  const rng = makeRng(`ice:${h.id}`);
  for (let i = 0; i < 26; i++) {
    const [cx, cy, r, a0] = [(rng.next() - 0.5) * rx * 1.1, (rng.next() - 0.5) * ry, 6 + rng.next() * 18, rng.next() * 6.3];
    for (let k = 0; k < 10; k++) for (const s of [0, 1]) pts.push(new THREE.Vector3(cx + Math.cos(a0 + (k + s) * 0.12) * r, m.position.y + 0.04, cy + Math.sin(a0 + (k + s) * 0.12) * r));
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 })));
  return g;
}

// strings of lights from cane to cane down both sides. label: how far up the hole each pair stands; scale: how far out
function swags(h: Hole, d: Decor, anim: Anim) {
  const base = heightAt(h, d.x, d.y);
  const ys = (d.label ?? '').split(',').map(Number);
  const w = d.scale ?? 38;
  const pts: THREE.Vector3[] = [];
  for (const s of [-1, 1])
    for (let i = 0; i + 1 < ys.length; i++) {
      const a = heightAt(h, s * w, ys[i]) + 13.6;
      const b = heightAt(h, s * w, ys[i + 1]) + 13.6;
      for (let k = 0; k < 14; k++) {
        const t = k / 14;
        pts.push(new THREE.Vector3(s * w - d.x, a + (b - a) * t - Math.sin(t * Math.PI) * 4 - base, -(ys[i] + (ys[i + 1] - ys[i]) * t - d.y)));
      }
    }
  return fairy(pts, anim, 0.34);
}

// the northern lights: tall curtains of green and violet that ripple along the sky
function aurora(anim: Anim, seed: number, r: number, wide: number, tall: number, y: number) {
  const uT = { value: 0 };
  const m = new THREE.ShaderMaterial({
    uniforms: { uT, uS: { value: seed } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: 'varying vec2 vU; uniform float uT, uS; void main() { vU = uv; vec3 p = position; float w = sin(uv.x * 9. + uT * .16 + uS) * 60. + sin(uv.x * 23. - uT * .11) * 22.; p.xz *= 1. + w / 1500.; p.y += sin(uv.x * 7. + uT * .1 + uS) * 40.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT, uS;
      void main() {
        float x = vU.x * 60. + uS * 9.;
        float ray = .5 + .5 * sin(x + sin(x * .37 + uT * .3) * 2.6 + uT * .22);
        ray = mix(ray, .5 + .5 * sin(x * 2.7 - uT * .5), .35);
        float slow = .45 + .55 * sin(vU.x * 6. + uT * .13 + uS * 2.);
        float v = smoothstep(0., .1, vU.y) * pow(1. - vU.y, 1.7);
        float ends = smoothstep(0., .18, vU.x) * smoothstep(1., .82, vU.x);
        vec3 c = mix(vec3(.16, 1., .55), vec3(.5, .25, .95), smoothstep(.15, .8, vU.y));
        gl_FragColor = vec4(c, (.25 + .75 * ray) * max(slow, .12) * v * ends * .95);
      }`,
  });
  const geo = new THREE.CylinderGeometry(r, r, tall, 90, 1, true, Math.PI - wide / 2, wide);
  const o = new THREE.Mesh(geo, m);
  o.position.y = y;
  o.frustumCulled = false;
  o.renderOrder = 11;
  anim.push((clock) => (uT.value = clock));
  return o;
}

function iceberg(hgt: number, r: number, seed: number) {
  const g = new THREE.Group();
  g.userData.peak = { h: hgt, r, seed, rock: '#7f95b4', low: '#c9d8ea', snow: 0.95 };
  return g;
}

export const northpole: Kit = {
  surface: { green: '#4c9c55', fairway: '#5aa256', fringe: '#528f49', rough: '#dfe8f5', sand: '#cdbf9f', path: '#c3dcee', stone: '#9ccbe8', rock: '#5b6a80' },
  floor: '#d5e0ef',
  lake: '#1f4a6e',
  light: { sky: '#8fa6dc', ground: '#8492b4', hemi: 2.6, sunColor: '#d3e0ff', sun: 1.7, fog: '#3a4c80', near: 420, far: 2000, env: 0.9 },
  skyColors: ['#050a20', '#14245a', '#3a4c80'],
  sun: { color: '#e8efff', at: [-900, 760, 500], size: 30, glow: '#a9bdf0' },
  stars: true,
  rail: true,
  drift: { colors: ['#ffffff', '#eef4ff', '#dfe9fb'], size: 0.5, fall: 2.6, count: 340 },
  post(_h, p, anim) {
    if (p.look === 'snowpine') return snowFir(Math.max(0.8, p.h / 18), Math.round(p.x * 3 + p.y));
    if (p.look === 'post') return cane(p.x < 0 ? 0 : Math.PI);
    if (p.look === 'column') {
      const o = thePole(p.h, anim);
      o.userData.solid = true;
      return o;
    }
    if (p.look === 'tower') {
      // the big tree's trunk: drawn with the tree
      const o = new THREE.Group();
      o.userData.solid = true;
      return o;
    }
    return null;
  },
  decor(h, d, anim) {
    const seed = Math.abs(Math.round(d.x * 7 + d.y));
    switch (d.kind) {
      case 'swags':
        return swags(h, d, anim);
      case 'bigtree': {
        const g = christmasTree(d.scale ?? 90, anim, seed);
        for (let i = 0; i < 9; i++) {
          const a = Math.PI * 0.05 + (i / 8) * Math.PI * 0.9;
          const p = present(4 + (i % 3) * 1.6, i);
          p.position.set(Math.cos(a) * 25, 0, Math.sin(a) * 22);
          p.rotation.y = i * 0.8;
          g.add(p);
        }
        return g;
      }
      case 'littletree':
        return christmasTree(d.scale ?? 20, anim, seed);
      case 'present':
        return present(d.scale ?? 6, seed);
      case 'cottage':
        return cottage(d.scale ?? 1, anim);
      case 'workshop':
        return workshopHall(anim);
      case 'snowman':
        return snowman(seed);
      case 'elf':
        return elf(seed % 12, anim);
      case 'reindeer':
        return reindeer(anim, d.label !== 'plain', true, seed);
      case 'polarbear':
        return polarBear(anim);
      case 'nutcracker': {
        const o = nutcracker();
        o.scale.setScalar(1.2);
        return o;
      }
      case 'sleigh':
        return sleighModel().build();
      case 'train':
        return train(h, d, anim);
      case 'skaters':
        return skaters(h, d, anim);
      case 'icesheet':
        return iceSheet(h, d);
    }
    return null;
  },
  frame(h: Hole, root, anim, floor) {
    const rng = makeRng(`pole:${h.id}`);
    const { x0, y0, x1, y1 } = h.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const put = (o: THREE.Object3D, x: number, y: number, sink = 0.2) => {
      o.position.set(x, Math.max(floor, heightAt(h, Math.min(x1, Math.max(x0, x)), Math.min(y1, Math.max(y0, y)))) - sink, -y);
      // out beyond the grounds: no shadows, half the drawing
      o.traverse((m) => (m.castShadow = false));
      root.add(o);
      return o;
    };
    // firs round the grounds
    for (let i = 0; i < 56; i++) {
      const side = Math.floor(rng.next() * 3);
      const t = rng.next();
      const off = 8 + rng.next() * 80;
      const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 60 + (x1 - x0 + 120) * t;
      const y = side === 2 ? y1 + 70 + off : y0 - 60 + (y1 - y0 + 120) * t;
      put(snowFir(0.9 + rng.next() * 0.8, i), x, y);
    }
    // the village behind the green, its windows lit
    for (let i = 0; i < 7; i++) {
      const c = put(cottage(i, anim), cx - 170 + i * 57 + (rng.next() - 0.5) * 18, y1 + 26 + (i % 2) * 34, 0.4);
      c.rotation.y = (rng.next() - 0.5) * 0.6;
    }
    put(christmasTree(46, anim, 3), x0 - 24, y1 + 10);
    put(christmasTree(52, anim, 5), x1 + 30, y1 + 4);
    // mountains of snow all round
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + rng.next() * 0.25;
      const r = 950 + rng.next() * 450;
      const pk = iceberg(170 + rng.next() * 260, 240 + rng.next() * 190, i);
      pk.position.set(cx + Math.cos(a) * r, floor - 16, -(cy + Math.sin(a) * r));
      root.add(pk);
    }
    // stars, and the northern lights over the green
    const n = 900;
    const at = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rng.next() * Math.PI * 2;
      const u = 0.06 + rng.next() * 0.92;
      const q = Math.sqrt(1 - u * u);
      at.set([cx + Math.cos(a) * q * 1750, u * 1750, -cy + Math.sin(a) * q * 1750], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(at, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#eaf1ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    stars.frustumCulled = false;
    stars.renderOrder = 11;
    root.add(stars);
    const sky = new THREE.Group();
    sky.position.set(cx, 0, -cy);
    sky.add(aurora(anim, 1, 1500, 2.3, 700, 560), aurora(anim, 4, 1620, 1.7, 520, 860));
    root.add(sky);
    // Santa and the reindeer, going over in a wide ring, a trail of gold behind
    const fly = new THREE.Group();
    const santa = withSanta(sleighModel()).build();
    fly.add(santa);
    const team: THREE.Object3D[] = [];
    for (let i = 0; i < 9; i++) {
      const lead = i === 8;
      const r = reindeer(anim, lead, false, i);
      r.position.set(lead ? 0 : i % 2 ? 2 : -2, 0, 12 + Math.floor(i / 2) * 9);
      fly.add(r);
      team.push(r);
    }
    for (const s of [-1, 1]) fly.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 42), mat('#7a2a1c'), false).translateX(s * 0.7).translateY(4.6).translateZ(26));
    const M = 90;
    const trail = new THREE.BufferGeometry();
    const tp = new Float32Array(M * 3);
    trail.setAttribute('position', new THREE.BufferAttribute(tp, 3));
    const dust = new THREE.Points(trail, new THREE.PointsMaterial({ map: softTex(), color: '#ffdc8a', size: 5, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    dust.frustumCulled = false;
    root.add(dust);
    fly.scale.setScalar(1.7);
    root.add(fly);
    // round over the end of the hole, so it crosses in front of you every half minute or so
    const R = 260;
    const spot = (clock: number) => {
      const a = clock * 0.17;
      return new THREE.Vector3(cx + Math.cos(a) * R * 1.25, h.terrain.length ? 150 + Math.sin(a * 2) * 22 : 150, -(h.cup.y + 30 + Math.sin(a) * R * 0.8));
    };
    anim.push((clock) => {
      const p = spot(clock);
      const q = spot(clock + 0.2);
      fly.position.copy(p);
      fly.lookAt(q);
      team.forEach((r, i) => {
        r.position.y = Math.sin(clock * 5 + Math.floor(i / 2) * 0.9) * 0.8;
        r.rotation.x = Math.sin(clock * 5 + Math.floor(i / 2) * 0.9) * 0.08;
      });
      for (let i = 0; i < M; i++) {
        const b = spot(clock - 0.3 - i * 0.045);
        const w = i * 0.05;
        tp[i * 3] = b.x + Math.sin(i * 12.9 + clock * 2) * w;
        tp[i * 3 + 1] = b.y - i * 0.14 + Math.cos(i * 7.3 + clock * 3) * w;
        tp[i * 3 + 2] = b.z + Math.sin(i * 4.7) * w;
      }
      trail.attributes.position.needsUpdate = true;
    });
  },
};
