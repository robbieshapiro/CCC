// New Zealand's islands (Dec 24, Robbie: "more island-y, cliff-y", "more colourful, sunny, more wild life"): the coast
// from the Bay of Islands to Auckland, noon at midsummer. Bright turquoise sea, cream cliffs, green pasture on top,
// pohutukawa in red flower round the rims, green islands along the skyline. Its pieces (the Hole in the Rock, Cathedral
// Cove, the ferry, yachts, the bungy bridge, a vineyard and the cellar door, the Sky Tower and the fireworks) and its
// life (in lakeslife.ts). Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim, Kit } from '../kits';
import { mat, mesh } from '../props';
import { heightAt, inPoly, levelOf } from '../terrain';
import type { Decor, Hole } from '../types';
import { coastalDecor } from '../coastal';
import { aotearoa, fuse, kiwiSign, native, nzFlag, pohutukawa, pohutukawaGrove, rugby, totara, woolshed } from './aotearoa';
import { yacht } from './cape';
import { penguins } from './capelife';
import { dolphins, gannets, person, sealRock, seaLife, whale } from './lakeslife';

const CREAM = ['#c4ab76', '#b89f6b', '#a68d5c', '#bda36f'];
const SEA = '#0f9fb4';

// how far the water's surface sits above the ground at a decor's spot (0 on dry land)
function afloat(h: Hole, d: { x: number; y: number }) {
  // (out past the grounds it's all sea too)
  const w = h.water.find((wt) => inPoly(d, wt.poly)) ?? h.water[0];
  return Math.max(0, levelOf(w) - heightAt(h, d.x, d.y));
}

// a Lombardy poplar: a tall, slim column of bright summer green
export function poplar(hgt = 46, seed = 0) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.7, 6, 6), mat('#6a6358')).translateY(3));
  const crown = mesh(new THREE.CapsuleGeometry(3.2, hgt - 12, 4, 8), mat(seed % 3 ? '#6f9a3a' : '#7aa640'));
  crown.position.y = hgt / 2 + 2;
  crown.scale.set(1, 1, 0.9);
  g.add(crown);
  return g;
}

// one weathered piece of cliff: a block the realistic look turns to rock (hd/nature.ts)
function crag(w: number, tall: number, d: number, i: number, stone = CREAM) {
  const o = mesh(new THREE.BoxGeometry(w, tall, d), mat(stone[Math.abs(i) % stone.length]));
  o.userData.hd = 'rock';
  return o;
}
const scrub = (w: number, d: number, i: number) => {
  const o = mesh(new THREE.IcosahedronGeometry(1, 1), mat(i % 4 ? (i % 2 ? '#4f8a3a' : '#5d9a3c') : '#c2222e'));
  o.scale.set(w, Math.min(w, d) * 0.4, d);
  return o;
};

// a sea stack: one tall pillar of cream rock with a broken shoulder, a tuft of green on the top
function stack(hgt: number, seed = 0) {
  const g = new THREE.Group();
  const main = crag(13, hgt * 1.25, 13, seed);
  main.position.y = hgt * 0.42;
  main.rotation.y = seed;
  const side = crag(12, hgt * 0.7, 10, seed + 1);
  side.position.set(4, hgt * 0.16, 2);
  side.rotation.y = seed * 2;
  g.add(main, side, scrub(4.4, 4, seed).translateY(hgt * 0.8));
  return g;
}

// An island on the skyline: green, rounded hills. cone: Rangitoto, the volcano in Auckland's harbour
function island(hgt: number, r: number, seed: number, cone = false) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.ConeGeometry(r, hgt, 9, 2), mat('#5f8f4a'), false).translateY(hgt / 2));
  g.rotation.y = seed * 1.7;
  // (the realistic look draws it: hd/nature.ts)
  g.userData.peak = { h: hgt, r, seed, rock: '#6f8f4c', low: cone ? '#33682c' : seed % 2 ? '#4f8a30' : '#437c2c', snow: 0, cone };
  return g;
}

// A great rock with a hole clean through it (local x across, the hole looking along z): the Hole in the Rock, and
// Cathedral Cove's arch. Two shoulders of cliff, blocks bridging them, green on the top.
// w, tall, deep: its size; hole: the opening's half-width and height
function rockArch(level: number, w: number, tall: number, deep: number, hole: [number, number], seed: number) {
  const g = new THREE.Group();
  const rng = makeRng(`arch:${seed}`);
  const [hw, hh] = hole;
  const block = (x: number, y: number, z: number, bw: number, bh: number, bd: number, i: number, turn = 0.5) => {
    const o = crag(bw, bh, bd, i);
    o.position.set(x, level + y, z);
    o.rotation.y = (rng.next() - 0.5) * turn;
    g.add(o);
  };
  for (const side of [-1, 1]) {
    // the shoulders: a great block by the hole, a lower one outside it, a slab at the water
    const room = w / 2 - hw;
    block(side * (hw + room * 0.42), tall * 0.38, 0, room * 1.25, tall * 1.35, deep * 1.25, seed + side);
    block(side * (hw + room * 0.86), tall * 0.2, deep * 0.1, room * 0.95, tall * 0.92, deep, seed + 2);
    block(side * (hw + room * 1.05), 0, -deep * 0.2, room * 0.9, tall * 0.42, deep * 0.9, seed + 3);
    g.add(scrub(room * 0.4, deep * 0.4, 1).translateX(side * (hw + room * 0.42)).translateY(level + tall * 0.86));
    g.add(scrub(room * 0.3, deep * 0.32, 4).translateX(side * (hw + room * 0.88)).translateY(level + tall * 0.53));
  }
  // over the top, one long lintel, a boss of rock on it, and the roof of the vault curving down to the shoulders
  block(0, (hh + tall) / 2 + 10, 0, hw * 4.2, (tall - hh) * 1.2, deep * 1.2, seed, 0.15);
  for (const side of [-1, 1]) block(side * hw * 1.1, hh * 1.02, 0, hw * 0.9, hh * 0.5, deep * 1.1, seed + 1, 0.3);
  g.add(scrub(hw * 1.5, deep * 0.44, 2).translateY(level + tall * 0.97));
  return g;
}

// the Hole in the Rock, and the tour boat that goes through it and back
function holeInRock(level: number, anim: Anim) {
  const g = rockArch(level, 230, 165, 62, [36, 84], 3);
  const boat = new THREE.Group();
  boat.add(mesh(new THREE.BoxGeometry(34, 5, 11), mat('#ffffff')).translateY(2));
  boat.add(mesh(new THREE.BoxGeometry(34.3, 1.2, 11.3), mat('#1673c8')).translateY(1));
  boat.add(mesh(new THREE.BoxGeometry(20, 5, 9), mat('#eef4f6')).translateY(7).translateX(-3));
  boat.add(mesh(new THREE.BoxGeometry(20.2, 2, 9.2), mat('#24404f', { rough: 0.2 })).translateY(7.4).translateX(-3));
  for (let i = 0; i < 6; i++) boat.add(person(['#ff5a4a', '#ffd23b', '#2fa36b', '#ff7ad9', '#2b6cd4', '#ffffff'][i], '#e0b48c').translateY(9.4).translateX(-11 + i * 3.2));
  g.add(boat);
  anim.push((clock) => {
    const t = (clock * 0.02 + 0.2) % 2;
    const k = t < 1 ? t : 2 - t;
    boat.position.set(0, level + Math.sin(clock * 1.1) * 0.3, (k - 0.5) * 420);
    boat.rotation.y = t < 1 ? -Math.PI / 2 : Math.PI / 2;
  });
  return g;
}

// A waterfall (Dec 26, Robbie), facing local +z: a green-topped cliff with a white river going over its lip, down to a
// ledge and off that into the water, streaks running down it and spray at the foot.
let streaks: HTMLCanvasElement | null = null;
// stone, trees: another country's rock, and the trees along its top (looks/izu.ts)
export function falls(level: number, hgt: number, seed: number, anim: Anim, stone = CREAM, trees = [pohutukawa(1), totara(2)]) {
  const g = new THREE.Group();
  g.position.y = level;
  const root = new THREE.Group();
  root.position.y = level;
  g.add(root);
  const rng = makeRng(`falls:${seed}`);
  const w = hgt * 1.15;
  const ledge = hgt * 0.36;
  // the cliff: columns of rock either side, set back behind the water
  for (let i = -3; i <= 3; i++) {
    const tall = hgt * (i ? 1.06 - Math.abs(i) * 0.1 + rng.next() * 0.08 : 0.97);
    const o = crag(w / 5.4, tall + 14, 34, seed + i + 9, stone);
    o.position.set((i * w) / 7, tall / 2 - 7, -24 - (i ? rng.next() * 6 - Math.abs(i) * -3 : 5));
    o.rotation.y = -i * 0.12;
    root.add(o);
  }
  for (const x of [-1, 1]) {
    const o = crag(w * 0.2, ledge * 1.1, 22, seed + x + 3, stone);
    o.position.set(x * w * 0.2, ledge * 0.4, -6);
    root.add(o);
  }
  const step = crag(w * 0.26, ledge, 20, seed + 5, stone);
  step.position.set(0, ledge / 2 - 3, -8);
  root.add(step);
  // the water
  if (!streaks) {
    streaks = document.createElement('canvas');
    streaks.width = 64;
    streaks.height = 256;
    const x = streaks.getContext('2d')!;
    const r = makeRng('streaks');
    x.fillStyle = 'rgba(214,238,244,0.72)';
    x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = r.next() < 0.7 ? `rgba(255,255,255,${0.35 + r.next() * 0.6})` : 'rgba(120,190,205,0.5)';
      const y = r.next() * 256;
      const l = 30 + r.next() * 90;
      const at = r.next() * 64;
      for (const o of [0, -256]) x.fillRect(at, y + o, 1 + r.next() * 2.5, l);
    }
  }
  const sheets: THREE.Texture[] = [];
  const sheet = (sw: number, y0: number, y1: number, z: number) => {
    const t = new THREE.CanvasTexture(streaks!);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(sw / 14, (y1 - y0) / 60);
    sheets.push(t);
    // bowed out a little, over the lip and down
    const geo = new THREE.PlaneGeometry(sw, y1 - y0, 8, 10);
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) / sw) * 2;
      const v = 0.5 - p.getY(i) / (y1 - y0);
      p.setX(i, p.getX(i) * (0.86 + v * 0.2));
      p.setZ(i, (1 - u * u) * 1.6 + Math.sqrt(Math.max(0, v)) * 5 - (v < 0.02 ? 5 : 0));
    }
    geo.computeVertexNormals();
    const o = mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.12, side: THREE.DoubleSide }), false);
    o.position.set(0, (y0 + y1) / 2, z);
    o.userData.hd = 'keep';
    root.add(o);
  };
  sheet(w * 0.13, ledge - 2, hgt * 0.98, -8);
  sheet(w * 0.2, -1, ledge + 2, 3.5);
  const spray: THREE.Mesh[] = [];
  const mist = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, roughness: 1, depthWrite: false });
  for (let i = 0; i < 7; i++) {
    const low = i < 5;
    const o = mesh(new THREE.SphereGeometry(low ? 5 + (i % 3) * 2 : 4, 10, 8), mist, false);
    o.position.set(low ? (i - 2) * w * 0.055 : (i - 5.5) * 7, low ? 1.5 : ledge + 1, low ? 11 + (i % 2) * 3 : 0);
    o.scale.y = 0.6;
    o.userData.hd = 'keep';
    root.add(o);
    spray.push(o);
  }
  anim.push((clock) => {
    for (const t of sheets) t.offset.y = (clock * 0.55) % 1;
    spray.forEach((o, i) => o.scale.set(1 + Math.sin(clock * 1.7 + i) * 0.14, 0.6 + Math.sin(clock * 2.1 + i * 2) * 0.1, 1));
  });
  // the bush along the top, and hanging off the ledges
  const top = (n: number, keep: number): [number, number, number, number][] =>
    Array.from({ length: n }, (_, i) => {
      const x = ((i + 0.5) / n - 0.5) * w * 0.94;
      return [Math.abs(x) < w * 0.09 ? x + Math.sign(x || 1) * w * 0.08 : x, hgt * (1 - Math.abs(x / w) * 0.45) - 4, -20 - ((i * 7 + keep) % 3) * 8, 1 + rng.next() * 0.5];
    });
  root.add(pohutukawaGrove(top(6, 1), trees[0]), pohutukawaGrove(top(9, 2), trees[1]));
  for (let i = 0; i < 6; i++) root.add(scrub(6 + rng.next() * 3, 5, i % 3 ? 1 : 2).translateX((i < 3 ? -1 : 1) * w * (0.12 + (i % 3) * 0.12)).translateY(hgt * (0.3 + (i % 3) * 0.17)).translateZ(-5));
  g.position.y = 0;
  return g;
}

// Auckland over the harbour: the Sky Tower and the towers round it, on their own green shore
function skyTower(level: number) {
  const g = new THREE.Group();
  const rng = makeRng('auckland');
  const shore = mesh(new THREE.CylinderGeometry(330, 360, 24, 40), mat('#6a9a4c'), false);
  shore.scale.z = 0.4;
  shore.position.y = level + 2;
  g.add(shore);
  const y = level + 13;
  const pale = mat('#e9edee');
  g.add(mesh(new THREE.CylinderGeometry(7, 9, 330, 14), pale).translateY(y + 165));
  g.add(mesh(new THREE.CylinderGeometry(22, 12, 16, 20), pale).translateY(y + 298));
  g.add(mesh(new THREE.CylinderGeometry(23, 23, 14, 20), mat('#3c6f8c', { rough: 0.2, metal: 0.4 })).translateY(y + 313));
  g.add(mesh(new THREE.CylinderGeometry(14, 20, 14, 20), pale).translateY(y + 327));
  g.add(mesh(new THREE.CylinderGeometry(2, 6, 90, 10), pale).translateY(y + 378));
  g.add(mesh(new THREE.CylinderGeometry(0.8, 1.6, 60, 6), mat('#d8352c')).translateY(y + 450));
  const glass = ['#7fa6bb', '#a9bcc6', '#56788c', '#c9d2d4', '#8fb0a6'];
  for (let i = 0; i < 34; i++) {
    const x = (rng.next() - 0.5) * 560;
    if (Math.abs(x) < 26) continue;
    const tall = 50 + rng.next() * 150 * (1 - Math.abs(x) / 380);
    g.add(mesh(new THREE.BoxGeometry(22 + rng.next() * 20, tall, 24), mat(glass[i % glass.length], { rough: 0.35, metal: 0.2 }), false).translateX(x).translateY(y + tall / 2).translateZ((rng.next() - 0.5) * 120));
  }
  return g;
}

// the old steamer: a long white hull with a red waterline, a tall red funnel with a black top, smoke, and two masts.
// It crosses the lake slowly, back and forth.
function steamer(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  boat.add(mesh(new THREE.BoxGeometry(80, 6, 14), mat('#f4f1e8')).translateY(3));
  boat.add(mesh(new THREE.BoxGeometry(80.4, 1.4, 14.4), mat('#a8262a')).translateY(0.4));
  const bow = mesh(new THREE.ConeGeometry(7, 14, 4), mat('#f4f1e8'));
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.scale.set(1, 1, 0.45);
  bow.position.set(46, 3, 0);
  boat.add(bow);
  boat.add(mesh(new THREE.BoxGeometry(44, 5, 11), mat('#fbfaf5')).translateY(8.5));
  for (let i = 0; i < 10; i++) boat.add(mesh(new THREE.BoxGeometry(2, 1.6, 0.2), mat('#2b3a44'), false).translateX(-20 + i * 4.4).translateY(9).translateZ(5.6));
  boat.add(mesh(new THREE.CylinderGeometry(2.4, 2.6, 16, 12), mat('#b52a2a')).translateY(19));
  boat.add(mesh(new THREE.CylinderGeometry(2.5, 2.5, 3, 12), mat('#1c1c1c')).translateY(28));
  for (const x of [-30, 30]) boat.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 26, 5), mat('#6b4a2e')).translateX(x).translateY(18));
  const puffs: THREE.Mesh[] = [];
  const smoke = new THREE.MeshStandardMaterial({ color: '#e9e6e0', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
  for (let i = 0; i < 7; i++) {
    const p = mesh(new THREE.SphereGeometry(2.2, 7, 5), smoke, false);
    boat.add(p);
    puffs.push(p);
  }
  boat.position.y = afloat(h, d) + 0.2;
  g.add(boat);
  const phase = Math.abs(d.x + d.y) % 100;
  anim.push((clock) => {
    const t = ((clock + phase) * 0.004) % 2;
    const k = t < 1 ? t : 2 - t;
    boat.position.x = (k - 0.5) * 900;
    boat.rotation.y = t < 1 ? 0 : Math.PI;
    boat.rotation.z = Math.sin(clock * 0.7) * 0.01;
    puffs.forEach((p, i) => {
      const s = (clock * 0.5 + i / puffs.length) % 1;
      p.position.set(-s * 18, 30 + s * 16, 0);
      p.scale.setScalar(0.6 + s * 1.6);
    });
  });
  return g;
}

// a jet boat: a red hull and a rooster tail of spray, flying up and down a reach of the river and spinning at the ends
function jetboat(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  boat.add(mesh(new THREE.BoxGeometry(14, 2.2, 5.4), mat('#d8262c')).translateY(1.1));
  boat.add(mesh(new THREE.BoxGeometry(6, 1.6, 4.6), mat('#1c2a33')).translateY(2.8).translateX(1));
  const shirts = ['#ffd23b', '#2b6cd4', '#2fa36b', '#ff7a2a'];
  for (let i = 0; i < 6; i++) boat.add(mesh(new THREE.SphereGeometry(0.5, 6, 5), mat(shirts[i % shirts.length])).translateX(-4 + (i % 3) * 2.6).translateY(3.4).translateZ(i < 3 ? -1.2 : 1.2));
  const spray = mesh(new THREE.ConeGeometry(2.6, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 0.5, depthWrite: false }), false);
  spray.rotation.z = -Math.PI / 2.6;
  spray.position.set(-12, 3, 0);
  boat.add(spray);
  boat.position.y = afloat(h, d) + 0.3;
  g.add(boat);
  const len = d.size?.[0] ?? 180;
  const phase = Math.abs(d.x * 3 + d.y) % 40;
  anim.push((clock) => {
    const t = ((clock + phase) * 0.06) % 2;
    const k = t < 1 ? t : 2 - t;
    boat.position.x = (k - 0.5) * len;
    // the 360 at each end
    const end = Math.min(t % 1, 1 - (t % 1));
    boat.rotation.y = (t < 1 ? 0 : Math.PI) + (end < 0.06 ? (1 - end / 0.06) * Math.PI * 2 : 0);
    spray.scale.setScalar(0.8 + Math.sin(clock * 9) * 0.15);
  });
  return g;
}

// a sea kayak, paddled slowly along
function kayak(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  const hull = mesh(new THREE.CapsuleGeometry(0.9, 12, 4, 8), mat('#ffb627'));
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(1, 1, 0.7);
  boat.add(hull);
  boat.add(person('#2b6cd4', '#f0c9a5', true).translateY(0.2));
  const paddle = mesh(new THREE.BoxGeometry(0.2, 0.2, 7), mat('#1c1c1c'), false);
  paddle.position.y = 2.2;
  boat.add(paddle);
  boat.position.y = afloat(h, d) + 0.2;
  g.add(boat);
  anim.push((clock) => {
    boat.position.x = Math.sin(clock * 0.03 + d.x) * 60;
    paddle.rotation.x = Math.sin(clock * 2.4) * 0.5;
  });
  return g;
}

// a timber jetty on piles, running out into the lake
function jetty(h: Hole, d: Decor) {
  const g = new THREE.Group();
  const deck = 3 + Math.max(0, afloat(h, d));
  g.add(mesh(new THREE.BoxGeometry(70, 0.8, 8), mat('#8a6a4a')).translateX(-35).translateY(deck));
  for (let i = 0; i <= 7; i++) for (const z of [-3.6, 3.6]) g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, deck + 10, 6), mat('#5e4a36')).translateX(-i * 10).translateY(deck / 2 - 4).translateZ(z));
  return g;
}

// a boatshed on the shore: weatherboards, a red tin roof, its doors open to the water
function boatshed() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(24, 12, 18), mat('#e9e2d0')).translateY(6));
  const roof = mesh(new THREE.CylinderGeometry(10.5, 10.5, 25, 3, 1), mat('#a8322c'));
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(1, 1, 0.55);
  roof.position.y = 15.4;
  g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(0.3, 9, 12), mat('#2b2420'), false).translateX(12.1).translateY(4.5));
  return g;
}

// the bungy bridge: an old suspension bridge across the gorge, two stone towers at each end, cables in a curve, a
// timber deck, a crowd at the rail, and a jumper dropping off the middle on the rope, bouncing, again and again
function bungyBridge(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const [w, len] = d.size ?? [12, 200];
  // the deck sits level with the near rim, whatever the ground under the middle
  const deck = heightAt(h, d.x, d.y - len / 2) - heightAt(h, d.x, d.y);
  const stone = mat('#8c8d8a');
  // the deck runs up the hole (local -z is up the hole after the at())
  const span = new THREE.Group();
  span.add(mesh(new THREE.BoxGeometry(w, 1, len), mat('#7a5a3a')).translateY(deck));
  for (const end of [-1, 1]) {
    for (const x of [-w / 2 - 1, w / 2 + 1]) span.add(mesh(new THREE.BoxGeometry(3, 26, 3), stone).translateX(x).translateY(deck + 13).translateZ((end * len) / 2));
    span.add(mesh(new THREE.BoxGeometry(w + 5, 3, 3), stone).translateY(deck + 25).translateZ((end * len) / 2));
  }
  // the cables: a sag between the towers, with hangers down to the deck
  for (const x of [-w / 2 - 1, w / 2 + 1]) {
    for (let i = 0; i < 20; i++) {
      const z0 = -len / 2 + (i / 20) * len;
      const z1 = -len / 2 + ((i + 1) / 20) * len;
      const sag = (z: number) => deck + 26 - 22 * (1 - ((2 * z) / len) ** 2);
      const a = new THREE.Vector3(x, sag(z0), z0);
      const b = new THREE.Vector3(x, sag(z1), z1);
      const seg = mesh(new THREE.CylinderGeometry(0.2, 0.2, a.distanceTo(b), 4), mat('#3a3a3a'), false);
      seg.position.copy(a.clone().add(b).multiplyScalar(0.5));
      seg.lookAt(b);
      seg.rotateX(Math.PI / 2);
      span.add(seg);
      const hang = sag(z0) - deck;
      if (hang > 1) span.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, hang, 3), mat('#3a3a3a'), false).translateX(x).translateY(deck + hang / 2).translateZ(z0));
    }
  }
  // the onlookers at the rail
  const tops = ['#d8262c', '#2b6cd4', '#ffd23b', '#2fa36b', '#8a3bd2', '#ff7a2a', '#f2f2f2'];
  for (let i = 0; i < 12; i++) span.add(person(tops[i % tops.length], '#f0c9a5').translateX((i % 2 ? 1 : -1) * (w / 2 - 1)).translateY(deck + 0.5).translateZ(-30 + i * 5));
  // the jumper, on the rope off the middle of the deck: falls, bounces, comes to rest and is winched back
  const rope = mesh(new THREE.CylinderGeometry(0.15, 0.15, 1, 4), mat('#f2b134'), false);
  const jumper = person('#d8262c', '#f0c9a5');
  jumper.rotation.x = Math.PI;
  span.add(rope, jumper);
  const drop = deck + 20;
  anim.push((clock) => {
    const t = clock % 14;
    let fall: number;
    if (t < 2.2) fall = 0.5 * 9 * t * t;
    else if (t < 10) fall = Math.min(drop * 0.8, 0.5 * 9 * 2.2 * 2.2) * (0.72 + 0.28 * Math.cos((t - 2.2) * 2.4) * Math.exp(-(t - 2.2) * 0.45));
    else fall = Math.min(drop * 0.8, 0.5 * 9 * 2.2 * 2.2) * 0.72 * (1 - (t - 10) / 4);
    fall = Math.min(fall, drop * 0.8);
    jumper.position.set(w / 2 + 1, deck - fall, 0);
    rope.scale.y = Math.max(0.1, fall);
    rope.position.set(w / 2 + 1, deck - fall / 2, 0);
  });
  g.add(span);
  return g;
}

// rows of vines on wires along the terraces: a block `size` [across, along], rows running along
function vines(h: Hole, d: Decor) {
  const g = new THREE.Group();
  const [across, along] = d.size ?? [140, 600];
  const leaf = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 3.6, 1), mat('#4f7a2e'), Math.ceil(across / 10) * Math.ceil(along / 8));
  leaf.userData.hd = 'leaf'; // (leaves, not boxes, in the realistic look: hd/nature.ts)
  const m = new THREE.Matrix4();
  let n = 0;
  for (let x = -across / 2; x <= across / 2; x += 10)
    for (let z = -along / 2; z <= along / 2; z += 8) {
      if (n >= leaf.count) break;
      m.makeTranslation(x, 2.4 + heightAt(h, d.x + x, d.y - z) - heightAt(h, d.x, d.y), z);
      leaf.setMatrixAt(n++, m);
    }
  leaf.count = n;
  leaf.castShadow = true;
  g.add(leaf);
  return g;
}

// the cellar door (the apres spot, tapped between shots): a little stone winery hut with a slate roof, barrels out
// front, a long table under a pergola, glasses of pinot on it, and a chalkboard
function cellarDoor() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(22, 11, 14), mat('#a9a497')).translateY(5.5));
  const roof = mesh(new THREE.CylinderGeometry(9, 9, 23, 3, 1, false, Math.PI / 2), mat('#3f4448'));
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(0.6, 1, 1.05);
  roof.position.y = 13.6;
  g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(4, 7, 0.3), mat('#6b3a24')).translateY(3.5).translateZ(-7.1));
  for (const x of [-8, -4.5, 4.5, 8]) {
    const barrel = mesh(new THREE.CylinderGeometry(1.4, 1.4, 3, 10), mat('#7a4a2a'));
    barrel.position.set(x, 1.5, -9);
    g.add(barrel);
  }
  // the pergola and the long table
  for (const x of [-10, 10]) for (const z of [-14, -24]) g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 8, 5), mat('#6b4a2e')).translateX(x).translateY(4).translateZ(z));
  g.add(mesh(new THREE.BoxGeometry(22, 0.4, 12), mat('#5f8a34')).translateY(8.2).translateZ(-19));
  g.add(mesh(new THREE.BoxGeometry(16, 0.4, 3), mat('#8a6a4a')).translateY(3).translateZ(-19));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.25, 0.15, 0.8, 6), mat('#7a1f35', { rough: 0.3 })).translateX(-6 + i * 2.4).translateY(3.6).translateZ(-19));
  g.add(mesh(new THREE.BoxGeometry(3, 4, 0.3), mat('#1f2a1f')).translateX(9).translateY(2).translateZ(-12));
  return g;
}

// the winery on the hill: a long low building of schist and glass with a flat roof
function winery() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(70, 14, 26), mat('#8c8d8a')).translateY(7));
  g.add(mesh(new THREE.BoxGeometry(50, 9, 0.4), mat('#3a5566', { rough: 0.2, metal: 0.3 }), false).translateY(6).translateZ(13.2));
  g.add(mesh(new THREE.BoxGeometry(74, 1.4, 30), mat('#4a4a46')).translateY(14.7));
  return g;
}

// the old miners' hut from the gold rush: a stone cottage with a tin chimney, a sluice box and a gold pan by the door
function miners() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(14, 8, 10), mat('#9a9a94')).translateY(4));
  const roof = mesh(new THREE.CylinderGeometry(6.4, 6.4, 15, 3, 1, false, Math.PI / 2), mat('#8a8f92', { metal: 0.4 }));
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(0.55, 1, 1);
  roof.position.y = 9.6;
  g.add(roof);
  g.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 5, 6), mat('#5a5f62')).translateX(5).translateY(12));
  const sluice = mesh(new THREE.BoxGeometry(12, 1.4, 2), mat('#7a5a3a'));
  sluice.position.set(-12, 1.4, 2);
  sluice.rotation.z = 0.12;
  g.add(sluice);
  g.add(mesh(new THREE.CylinderGeometry(1, 0.6, 0.3, 10), mat('#b08a4a', { metal: 0.5 })).translateX(3).translateY(0.3).translateZ(-6));
  return g;
}

// a lookout on the lip: a timber platform with a rail
function lookout() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(14, 1, 10), mat('#8a6a4a')).translateY(0.5));
  g.add(mesh(new THREE.BoxGeometry(14, 0.3, 0.3), mat('#5e4a36')).translateY(4).translateZ(-5));
  for (const x of [-6.8, 0, 6.8]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.5, 5), mat('#5e4a36')).translateX(x).translateY(2.6).translateZ(-5));
  return g;
}

// New Year's fireworks over the lake: shells rising, bursting into a ring of sparks, fading, one after another
function fireworks(anim: Anim) {
  const g = new THREE.Group();
  const colours = ['#ff3b3b', '#ffd23b', '#3bd16f', '#3b8bff', '#ff7ad9', '#ffffff'];
  const shells = Array.from({ length: 4 }, (_, k) => {
    const s = new THREE.Group();
    const c = colours[k % colours.length];
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, fog: false });
    const sparks: THREE.Mesh[] = [];
    for (let i = 0; i < 26; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1.6, 5, 4), m);
      s.add(p);
      sparks.push(p);
    }
    g.add(s);
    return { s, sparks, m, k };
  });
  anim.push((clock) =>
    shells.forEach(({ s, sparks, m, k }) => {
      const t = (clock * 0.32 + k * 0.27) % 1;
      const seed = Math.floor(clock * 0.32 + k * 0.27);
      const x = ((seed * 97 + k * 131) % 400) - 200;
      const top = 220 + ((seed * 53 + k * 37) % 120);
      s.position.set(x, 0, ((seed * 41 + k * 17) % 200) - 100);
      if (t < 0.3) {
        // rising: one spark climbing
        sparks.forEach((p, i) => (p.visible = i === 0));
        sparks[0].position.set(0, (t / 0.3) * top, 0);
        m.opacity = 1;
      } else {
        const r = Math.min(1, (t - 0.3) / 0.25) * 60;
        sparks.forEach((p, i) => {
          p.visible = true;
          const a = (i / sparks.length) * Math.PI * 2;
          const b = ((i * 7) % sparks.length) / sparks.length - 0.5;
          p.position.set(Math.cos(a) * r, top + Math.sin(a) * r * 0.8 - (t - 0.3) * 40, b * r);
        });
        m.opacity = Math.max(0, 1 - (t - 0.3) / 0.7);
      }
    }),
  );
  return g;
}

export const lakes: Kit = {
  surface: { green: '#3f9f45', fairway: '#4d9f35', fringe: '#418c30', rough: '#3f7426', sand: '#e3d3ab', path: '#bfac82', rock: '#b99f6c' },
  floor: '#b09a68',
  // a warm Pacific turquoise
  lake: SEA,
  sea: SEA,
  light: { sky: '#e6f4ff', ground: '#5c6e42', hemi: 0.95, sunColor: '#ffe8c0', sun: 2.95, fog: '#a9cfe2', near: 1000, far: 3400, env: 0.75 },
  skyColors: ['#0f4fae', '#3f93d8', '#b4d9ec'],
  sun: { color: '#fffbe8', at: [-800, 560, -500], size: 42, glow: '#fff3cf' },
  clouds: true,
  // pohutukawa stamens, red on the breeze
  drift: { colors: ['#e0323c', '#c2222e', '#f05a58'], size: 0.16, fall: 0.35, count: 70 },
  post(_h, p) {
    if (p.look === 'beech') {
      const t = pohutukawa(Math.round(p.x * 3 + p.y));
      t.scale.setScalar(p.h / 17);
      return t;
    }
    if (p.look === 'oak') {
      const t = totara(Math.round(p.x * 3 + p.y));
      t.scale.setScalar(p.h / 22);
      return t;
    }
    if (p.look === 'ponga' || p.look === 'tikouka' || p.look === 'nikau') return native(p.look, p.h, p.x + p.y);
    if (p.look === 'poplar') return poplar(p.h, Math.round(p.x + p.y));
    if (p.look === 'rock') {
      const t = stack(p.h, Math.round(p.x + p.y));
      t.userData.solid = true;
      return t;
    }
    return null;
  },
  decor(h, d, anim) {
    if (d.kind === 'steamer') return steamer(h, d, anim);
    if (d.kind === 'jetboat') return jetboat(h, d, anim);
    if (d.kind === 'kayak') return kayak(h, d, anim);
    if (d.kind === 'jetty') return jetty(h, d);
    if (d.kind === 'boatshed') return boatshed();
    if (d.kind === 'bungybridge') return bungyBridge(h, d, anim);
    if (d.kind === 'vines') return vines(h, d);
    if (d.kind === 'cellardoor') return cellarDoor();
    if (d.kind === 'winery') return winery();
    if (d.kind === 'miners') return miners();
    if (d.kind === 'overlook') return lookout();
    if (d.kind === 'fireworks') return fireworks(anim);
    if (d.kind === 'nzflag') return nzFlag(anim);
    if (d.kind === 'kiwisign') return kiwiSign();
    if (d.kind === 'rugby') return rugby(anim, person);
    if (d.kind === 'woolshed') return woolshed();
    const sea = afloat(h, d);
    const seed = Math.round(d.x + d.y);
    if (d.kind === 'dolphins') return dolphins(anim, sea, seed);
    if (d.kind === 'whale') return whale(anim, sea, seed);
    if (d.kind === 'penguins') {
      const colony = penguins(anim, seed, 10);
      colony.children.forEach((p) => fuse(p.userData.body as THREE.Object3D));
      return colony;
    }
    if (d.kind === 'furseals') return sealRock(sea, coastalDecor({ ...d, kind: 'sealions' }, anim)!);
    if (d.kind === 'gannets') return gannets(h, d, 26, anim);
    if (d.kind === 'holeinrock') return holeInRock(sea, anim);
    if (d.kind === 'falls') return falls(sea, d.scale ?? 110, Math.round(d.x + d.y), anim);
    if (d.kind === 'cove') return rockArch(sea, 260, 128, 70, [44, 72], 8);
    if (d.kind === 'skytower') return skyTower(sea);
    if (d.kind === 'yacht') {
      const g = new THREE.Group();
      g.add(yacht({ ...h, water: [] }, d, anim).translateY(sea));
      return g;
    }
    return null;
  },
  frame(h: Hole, root, anim, floor) {
    const rng = makeRng(`lakes:${h.id}`);
    const { x0, y0, x1, y1 } = h.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    // the sea carries on past the hole's edge (where its own water stops) to the horizon, on all four sides
    const bx = h.border.map((q) => q.x);
    const by = h.border.map((q) => q.y);
    const [ex0, ey0, ex1, ey1] = [Math.min(...bx), Math.min(...by), Math.max(...bx), Math.max(...by)];
    const level = h.water[0]?.level ?? 0;
    const far = 3200;
    for (const [a, b, c, d] of [[x0 - far, y0 - far, ex0, y1 + far], [ex1, y0 - far, x1 + far, y1 + far], [ex0, y0 - far, ex1, ey0], [ex0, ey1, ex1, y1 + far]]) {
      const sea = mesh(new THREE.PlaneGeometry(c - a, d - b), new THREE.MeshStandardMaterial({ color: SEA, roughness: 0.1, metalness: 0.2 }), false);
      sea.rotation.x = -Math.PI / 2;
      sea.position.set((a + c) / 2, level, -(b + d) / 2);
      sea.receiveShadow = true;
      sea.userData.openWater = SEA;
      root.add(sea);
    }
    // green islands along the skyline, with gaps between them, and Rangitoto, the volcano, off to one side
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + rng.next() * 0.25;
      const r = 1500 + rng.next() * 900;
      const o = island(90 + rng.next() * 170, 170 + rng.next() * 230, i);
      o.position.set(cx + Math.cos(a) * r, level - 4, -(cy + Math.sin(a) * r));
      root.add(o);
    }
    const volcano = island(330, 640, 4, true);
    volcano.position.set(cx - 1150, level - 4, -(cy + 1900));
    root.add(volcano);
    root.add(seaLife(h, level, anim));
    root.add(aotearoa(h, floor, anim));
  },
};
