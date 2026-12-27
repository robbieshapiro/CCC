// New Zealand's South Island (Dec 27, Robbie: "make the course look more like New Zealand... based on the South Island",
// like the tile on home): the Southern Alps under snow with Aoraki dead ahead, green foothills, lupins and golden
// tussock, mountain beech with a rata in flower here and there, kea, and the places the holes are named for (the church
// at Takapo, the Wanaka tree, Moeraki's boulders, icebergs under Aoraki, Queenstown on its lake).
// Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import type { Hole } from '../types';
import { compose, fuse, instanced, part } from './aotearoa';

const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);

// a mountain, drawn by the realistic look (hd/nature.ts). snow: how far down it comes
function mountain(h: number, r: number, seed: number, snow: number, rock: string, low: string) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.ConeGeometry(r, h, 8, 2), mat(rock), false).translateY(h / 2));
  g.rotation.y = seed * 1.7;
  g.userData.peak = { h, r, seed, rock, low, snow };
  return g;
}

// The Alps right round the lake, biggest up the hole, with green hills standing in front of them
export function alps(h: Hole, level: number) {
  const root = new THREE.Group();
  root.name = 'alps';
  const rng = makeRng(`alps:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const up = Math.atan2(h.cup.y - h.tee.y, h.cup.x - h.tee.x);
  const put = (o: THREE.Object3D, a: number, r: number) => {
    o.position.set(cx + Math.cos(a) * r, level - 6, -(cy + Math.sin(a) * r));
    root.add(o);
  };
  // Aoraki, a little to one side of the flag, so the pin stands clear against the sky beside it
  put(mountain(560, 620, 21, 0.72, '#5f7488', '#7d9560'), up + 0.13, 1750);
  const n = 13;
  for (let i = 1; i < n; i++) {
    const a = up + 0.13 + (i / n) * Math.PI * 2 + (rng.next() - 0.5) * 0.12;
    // (highest up the hole, lower behind the tee, where you only see them on the way round)
    const ahead = (1 + Math.cos(a - up)) / 2;
    put(mountain(280 + ahead * 70 + rng.next() * 110, 430 + rng.next() * 150, i, 0.52 + rng.next() * 0.12, i % 2 ? '#64788a' : '#56697b', '#7f9760'), a, 1620 + rng.next() * 260);
  }
  for (let i = 0; i < 9; i++) {
    const a = up + 0.35 + (i / 9) * Math.PI * 2 + rng.next() * 0.3;
    put(mountain(60 + rng.next() * 60, 250 + rng.next() * 150, i + 30, 0, '#7c9a4e', i % 2 ? '#6fa045' : '#7fa84c'), a, 1240 + rng.next() * 160);
  }
  return root;
}

// mountain beech: a dark trunk and flat, layered shelves of small green leaves
export function beech(seed: number, rata = false) {
  const g = new THREE.Group();
  const rng = makeRng(`beech:${seed}`);
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.95, 12, 7), mat('#4d453c')).translateY(5.6));
  const leaf = rata ? [mat('#b3202a'), mat('#35582f'), mat('#c22c2c')] : [mat('#2f5a2c'), mat('#41702f'), mat('#37632f')];
  for (let i = 0; i < 9; i++) {
    const tier = Math.floor(i / 3);
    const a = i * 2.1 + rng.next() * 0.8;
    const r = i === 8 ? 0 : 5 - tier * 1.3;
    const b = mesh(new THREE.IcosahedronGeometry(4 - tier * 0.4 + rng.next() * 0.8, 0), leaf[i % 3]);
    b.scale.y = 0.55;
    b.position.set(Math.cos(a) * r, 8 + tier * 3.3 + rng.next(), Math.sin(a) * r);
    g.add(b);
  }
  return g;
}

// Russell lupins, the lakeside in December: a clump of tall flower spikes over a tuft of leaves
export function lupin(bloom: string, tip: string) {
  const parts: THREE.BufferGeometry[] = [part(new THREE.IcosahedronGeometry(1.15, 0), '#4f7f38', new THREE.Matrix4().makeScale(1.2, 0.6, 1.2).setPosition(0, 0.5, 0))];
  // each spike is whorls of flowers, one on another, narrowing to a pale tip
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    const r = i ? 0.9 : 0;
    const tall = 2.7 + (i % 3) * 0.45;
    for (let k = 0; k < 3; k++) {
      const u = k / 3;
      parts.push(part(new THREE.ConeGeometry(0.4 - u * 0.24, tall * 0.4, 6, 1, true), k === 2 ? tip : bloom, at(Math.cos(a) * r, tall * (0.45 + u * 0.72), Math.sin(a) * r, 0, k * 0.6, Math.sin(i * 3) * 0.08)));
    }
  }
  return mergeGeometries(parts);
}
export const LUPINS: [string, string][] = [['#7d63bd', '#b7a2e6'], ['#cf6f9f', '#f3bdd4'], ['#6f7fd0', '#aebbf0'], ['#e2cfe0', '#fbf4f8']];

// snow tussock: a fountain of fine golden leaves
export function tussock() {
  const pos: number[] = [];
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const out = 0.7 + (i % 5) * 0.32;
    const tall = 2.5 - (i % 5) * 0.32;
    const w = 0.09;
    const v = (r: number, y: number, side: number) => pos.push(c * r - s * w * side, y, s * r + c * w * side);
    v(0.1, 0, -1), v(0.1, 0, 1), v(out * 0.55, tall, 0);
    v(out * 0.5, tall * 0.92, -1), v(out * 0.5, tall * 0.92, 1), v(out * 1.25, tall * 0.72, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return part(g, '#b89c56');
}

// a kea, the mountain parrot: olive green, a hooked bill, orange under the wing, always up to something
export function kea(anim: Anim, seed = 0) {
  const g = new THREE.Group();
  const bird = new THREE.Group();
  bird.add(mesh(new THREE.CapsuleGeometry(0.62, 1.1, 4, 9), mat('#5d7a3a')).rotateZ(0.9).translateY(1.2));
  for (const z of [-0.55, 0.55]) {
    const wing = mesh(new THREE.SphereGeometry(0.6, 8, 6), mat('#4a662f'));
    wing.scale.set(1.5, 0.75, 0.25);
    wing.position.set(-0.9, 1.05, z);
    wing.rotation.z = 0.7;
    bird.add(wing);
  }
  bird.add(mesh(new THREE.ConeGeometry(0.35, 1.3, 5), mat('#e8712a')).rotateZ(1.9).translateY(1.6));
  const head = new THREE.Group();
  head.position.set(-0.1, 2.35, 0);
  head.add(mesh(new THREE.SphereGeometry(0.48, 9, 7), mat('#6f8a44')));
  head.add(mesh(new THREE.ConeGeometry(0.15, 0.75, 5), mat('#2f2f2c')).translateX(0.5).translateY(-0.12).rotateZ(-2.1));
  fuse(head);
  bird.add(head);
  g.add(bird);
  anim.push((clock) => {
    const t = (clock + seed) % 7;
    bird.position.y = t > 6 ? Math.sin((t - 6) * Math.PI) * 1.1 : 0;
    bird.rotation.y = Math.floor((clock + seed) / 7) * 1.3;
    head.rotation.y = Math.sin(clock * 0.9 + seed) * 0.8;
  });
  return g;
}

// one on the wing: broad, blunt wings, blazing orange underneath as it banks
export function keaFlying() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(0.5, 1.4, 3, 8), mat('#5d7a3a')).rotateZ(Math.PI / 2));
  g.add(mesh(new THREE.SphereGeometry(0.45, 8, 6), mat('#6f8a44')).translateX(1.2));
  fuse(g, false);
  const wings = [-1, 1].map((z) => {
    const w = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(0.8, 0);
    s.lineTo(0.95, 1.9);
    s.lineTo(0.2, 3.2);
    s.lineTo(-0.8, 2.6);
    s.lineTo(-0.8, 0);
    const top = mesh(new THREE.ShapeGeometry(s), mat('#4f6a30'), false);
    const under = mesh(new THREE.ShapeGeometry(s), mat('#e8712a'), false);
    top.rotation.x = under.rotation.x = (z * Math.PI) / 2;
    under.position.y = -0.05;
    w.add(top, under);
    fuse(w, false);
    g.add(w);
    return w;
  });
  g.userData.wings = wings;
  return g;
}

// the Church of the Good Shepherd at Takapo: a little stone church, a slate roof, a bell gable with a cross
export function church(level: number) {
  const g = new THREE.Group();
  const stone = mat('#9b9384');
  g.add(mesh(new THREE.BoxGeometry(17, 9, 30), stone).translateY(4.5));
  const roof = (w: number, d: number, tall: number, y: number, z: number, m: THREE.Material) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(0, tall);
    s.lineTo(w / 2, 0);
    const o = mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m);
    o.position.set(0, y, z - d / 2);
    g.add(o);
  };
  roof(19.5, 32, 11, 8.8, -0.6, mat('#4d5157'));
  // the front: a taller gable, the arched door, and the porch
  g.add(mesh(new THREE.BoxGeometry(18, 10, 2.4), stone).translateY(5).translateZ(15.4));
  roof(18, 2.4, 13, 10, 15.4, stone);
  g.add(mesh(new THREE.BoxGeometry(9, 8, 6), stone).translateY(4).translateZ(18.6));
  roof(10.5, 7, 6, 8, 18.8, mat('#4d5157'));
  g.add(mesh(new THREE.BoxGeometry(3.6, 6.4, 0.4), mat('#4a3020'), false).translateY(3.2).translateZ(21.8));
  g.add(mesh(new THREE.BoxGeometry(0.6, 5, 0.6), mat('#e9e4d6')).translateY(25).translateZ(15.4));
  g.add(mesh(new THREE.BoxGeometry(2.8, 0.6, 0.6), mat('#e9e4d6')).translateY(25.7).translateZ(15.4));
  for (const x of [-8.7, 8.7]) for (const z of [-9, -1, 7]) g.add(mesh(new THREE.BoxGeometry(0.4, 4, 2), mat('#3a4a58', { rough: 0.3 }), false).translateX(x).translateY(5.4).translateZ(z));
  fuse(g);
  // on a grassy point of its own, out in the lake
  g.scale.setScalar(2);
  g.position.y = level + 13;
  const knoll = mesh(new THREE.SphereGeometry(1, 36, 14), mat('#74a046'));
  knoll.scale.set(120, 17, 80);
  knoll.position.y = level - 2;
  const root = new THREE.Group();
  root.add(knoll, g);
  return root;
}

// That Wanaka Tree: a crooked willow on its own, standing in the lake
export function wanakaTree(level: number) {
  const g = new THREE.Group();
  const bark = mat('#54473a');
  const limb = (a: [number, number, number], b: [number, number, number], r0: number, r1: number) => {
    const p = new THREE.Vector3(...a);
    const q = new THREE.Vector3(...b);
    const o = mesh(new THREE.CylinderGeometry(r1, r0, p.distanceTo(q), 7), bark);
    o.position.copy(p.clone().add(q).multiplyScalar(0.5));
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
    g.add(o);
  };
  limb([0, -4, 0], [2.2, 7, 0], 1.5, 1.1);
  limb([2.2, 6.6, 0], [-5, 15, 1], 0.95, 0.5);
  limb([2.2, 6.6, 0], [8.5, 14, -1], 0.95, 0.5);
  limb([2.2, 6.6, 0], [2.6, 18, 1.5], 0.8, 0.4);
  const leaf = [mat('#7fa043'), mat('#92ad4c'), mat('#6d9040')];
  ([[-7, 16, 1, 4], [-2.5, 18.5, 2.5, 3.7], [2.8, 20.5, 1, 4.4], [7.5, 18, -1.5, 4], [11.5, 14.5, -1, 3.4], [-9.5, 13, 0, 2.8]] as const).forEach(([x, y, z, r], i) => {
    const o = mesh(new THREE.IcosahedronGeometry(r, 0), leaf[i % 3]);
    o.scale.y = 0.72;
    o.position.set(x, y, z);
    g.add(o);
  });
  g.position.y = 0;
  const root = new THREE.Group();
  g.scale.setScalar(2);
  g.position.y = level;
  root.add(g);
  return root;
}

// the Moeraki boulders: great round stones sitting in the shallows, one of them split
export function boulders(level: number, seed: number) {
  const g = new THREE.Group();
  const rng = makeRng(`boulders:${seed}`);
  for (let i = 0; i < 11; i++) {
    const r = 3.4 + rng.next() * 3.6;
    const o = mesh(new THREE.SphereGeometry(r, 18, 13), mat(i % 3 ? '#77716a' : '#8b8478'));
    o.position.set((i % 6) * 14 - 36 + rng.next() * 6, level + r * 0.35, (i < 6 ? -8 : 9) + rng.next() * 7);
    g.add(o);
  }
  return g;
}

// icebergs off the glacier at Aoraki's foot, blue-white, turning slowly
export function icebergs(level: number, seed: number, anim: Anim) {
  const g = new THREE.Group();
  const rng = makeRng(`ice:${seed}`);
  for (let i = 0; i < 7; i++) {
    const berg = new THREE.Group();
    const w = 13 + rng.next() * 20;
    for (let k = 0; k < 3; k++) {
      const o = mesh(new THREE.DodecahedronGeometry(w * (0.5 - k * 0.11), 0), mat(k ? '#f2f9fb' : '#a9dbe6', { rough: 0.35 }));
      o.scale.set(1.2, 0.75 + rng.next() * 0.5, 0.9);
      o.position.set((rng.next() - 0.5) * w * 0.8, w * 0.1 + k * w * 0.13, (rng.next() - 0.5) * w * 0.5);
      o.rotation.set(rng.next(), rng.next() * 6, rng.next());
      berg.add(o);
    }
    berg.position.set((i - 3) * 46 + rng.next() * 20, level, (rng.next() - 0.5) * 150);
    g.add(berg);
    anim.push((clock) => {
      berg.rotation.y = i + clock * 0.012;
      berg.position.y = level + Math.sin(clock * 0.5 + i) * 0.3;
    });
  }
  return g;
}

// Queenstown on its lake: chalets and hotels stepped up a green hill, and the gondola climbing it
export function queenstown(level: number, anim: Anim) {
  const g = new THREE.Group();
  const rng = makeRng('queenstown');
  const hill = mesh(new THREE.SphereGeometry(1, 40, 20), mat('#5f8f45'), false);
  hill.scale.set(620, 120, 260);
  hill.position.set(0, level - 6, -120);
  g.add(hill);
  const top = (x: number, z: number) => level - 6 + 120 * Math.sqrt(Math.max(0, 1 - (x / 620) ** 2 - ((z + 120) / 260) ** 2));
  const walls = ['#fffaf0', '#f2e2c2', '#d9b48c', '#eef3f4', '#cfcabd'];
  const roofs = ['#6b7178', '#a8503e', '#7d6650'];
  const town = new THREE.Group();
  for (let i = 0; i < 120; i++) {
    // thickest down by the water
    const x = (rng.next() - 0.5) * 760;
    const z = 260 * Math.sqrt(1 - (x / 620) ** 2) - 126 - rng.next() ** 1.7 * 170 * (1 - Math.abs(x) / 520);
    const y = top(x, z);
    if (y < level + 3) continue;
    const w = 16 + rng.next() * 16;
    const tall = 9 + rng.next() * 13;
    town.add(mesh(new THREE.BoxGeometry(w, tall + 14, 15), mat(walls[i % walls.length])).translateX(x).translateY(y + tall / 2 - 7).translateZ(z));
    const r = mesh(new THREE.CylinderGeometry(0.1, w * 0.78, 7, 4, 1), mat(roofs[i % roofs.length]));
    r.rotation.y = Math.PI / 4;
    r.position.set(x, y + tall + 3.4, z);
    town.add(r);
  }
  g.add(fuse(town));
  const a = new THREE.Vector3(90, top(90, 60) + 16, 60);
  const b = new THREE.Vector3(30, top(30, -110) + 30, -110);
  const line = mesh(new THREE.CylinderGeometry(0.35, 0.35, a.distanceTo(b), 4), mat('#30353a'), false);
  line.position.copy(a.clone().add(b).multiplyScalar(0.5)).y += 8;
  line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.add(line);
  const cars = Array.from({ length: 4 }, () => mesh(new THREE.BoxGeometry(4, 4, 4), mat('#d8262c')));
  g.add(...cars);
  anim.push((clock) => cars.forEach((c, i) => c.position.lerpVectors(a, b, (clock * 0.02 + i / 4) % 1).add(new THREE.Vector3(0, 5, 0))));
  return g;
}

// the pin's flag, as on the tile: a silver fern on black, with the hole's number
export function fernFlag(number: number) {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#141618';
  x.fillRect(0, 0, 192, 128);
  x.strokeStyle = '#ffffff';
  x.lineCap = 'round';
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(14, 112);
  x.quadraticCurveTo(38, 48, 112, 20);
  x.stroke();
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    const px = (1 - t) ** 2 * 14 + 2 * t * (1 - t) * 38 + t * t * 112;
    const py = (1 - t) ** 2 * 112 + 2 * t * (1 - t) * 48 + t * t * 20;
    const l = 30 * (1 - t * 0.75);
    x.lineWidth = 6 - t * 2.5;
    x.beginPath();
    x.moveTo(px - l * 0.35, py - l * 0.95);
    x.lineTo(px, py);
    x.lineTo(px + l, py + l * 0.15);
    x.stroke();
  }
  x.fillStyle = '#ffffff';
  x.font = '600 72px Georgia, serif';
  x.textAlign = 'center';
  x.fillText(String(number), 148, 108);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// drifts of a low plant: `spots` are where the drifts are, each `n` plants over `r` ft; ok says where one may stand
export function drifts(geo: THREE.BufferGeometry, spots: { x: number; y: number }[], n: number, r: number, k: [number, number], ground: (x: number, y: number) => number, ok: (p: { x: number; y: number }) => boolean, rng: { next(): number }) {
  const o = instanced(geo, spots.length * n);
  o.castShadow = false;
  const m = new THREE.Matrix4();
  let c = 0;
  for (const s of spots)
    for (let i = 0; i < n; i++) {
      const a = rng.next() * 6.28;
      const d = Math.sqrt(rng.next()) * r;
      const p = { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d };
      if (!ok(p)) continue;
      o.setMatrixAt(c++, compose(p.x, ground(p.x, p.y) - 0.1, -p.y, rng.next() * 6.28, k[0] + rng.next() * (k[1] - k[0]), m));
    }
  o.count = c;
  return o;
}
