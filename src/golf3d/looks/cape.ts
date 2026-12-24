// The Cape Peninsula (Jan 3): Cape Town in high summer, the week after New Year. A bright, clear afternoon with the
// southeaster (the Cape Doctor) blowing and the tablecloth of cloud pouring off the top of Table Mountain. The cold
// Atlantic in deep blue-green, white surf on round granite boulders, fynbos on the slopes (grey-green bush with protea
// in flower), umbrella pines, white Cape Dutch gables, a row of bright beach huts, the colourful fishing boats of the
// harbour, and the lighthouse on the point. Its life (penguins, baboons, ostriches, dassies, seals, kitesurfers) is in
// capelife.ts. Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim, Kit } from '../kits';
import { mat, mesh } from '../props';
import { heightAt, inPoly, levelOf } from '../terrain';
import type { Decor, Hole } from '../types';
import { coastalDecor, surf } from '../coastal';
import { openWater } from './gulflife';
import { capeLife, penguins, baboon, ostrich, person } from './capelife';

const GRANITE = ['#a69d90', '#b3aa9c', '#958c80', '#beb5a6'];

// how far the water's surface sits above the ground at a decor's spot (0 on dry land)
function afloat(h: Hole, d: { x: number; y: number }) {
  const w = h.water.find((wt) => inPoly(d, wt.poly));
  return w ? levelOf(w) - heightAt(h, d.x, d.y) : 0;
}

// fynbos: a low, rounded mound of grey-green fine-leaved bush, with a few protea heads in pink and cream on top
export function fynbos(scale = 1, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`fynbos:${seed}`);
  const leaf = [mat('#6f7d4a'), mat('#7f8a55'), mat('#5f6e42')];
  for (let i = 0; i < 4; i++) {
    const a = rng.next() * Math.PI * 2;
    const b = mesh(new THREE.IcosahedronGeometry(1.6 + rng.next() * 1, 0), leaf[i % 3]);
    b.scale.y = 0.7;
    b.position.set(Math.cos(a) * 1.4, 1.2 + rng.next() * 0.6, Math.sin(a) * 1.4);
    g.add(b);
  }
  const bloom = [mat('#e58aa6'), mat('#f2d7c4'), mat('#d9506e')];
  for (let i = 0; i < 2 + Math.floor(rng.next() * 3); i++) {
    const p = mesh(new THREE.ConeGeometry(0.55, 1, 7), bloom[(i + seed) % 3]);
    p.rotation.x = Math.PI;
    p.position.set((rng.next() - 0.5) * 3, 2.8 + rng.next() * 0.5, (rng.next() - 0.5) * 3);
    g.add(p);
  }
  g.scale.setScalar(scale);
  return g;
}

// an umbrella pine: a tall bare trunk, a little bent, carrying a wide flat dark-green canopy
export function stonePine(hgt = 34, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`stonepine:${seed}`);
  const lean = (rng.next() - 0.5) * 0.2;
  const trunk = mesh(new THREE.CylinderGeometry(0.7, 1.1, hgt * 0.8, 7), mat('#6b4f3a'));
  trunk.position.set(lean * hgt * 0.4, hgt * 0.4, 0);
  trunk.rotation.z = -lean;
  g.add(trunk);
  const crown = [mat('#2f4a2c'), mat('#3b5a33')];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rng.next() * 0.5;
    const r = i === 0 ? 0 : 4 + rng.next() * 4;
    const c = mesh(new THREE.IcosahedronGeometry(4.5 + rng.next() * 1.5, 0), crown[i % 2]);
    c.scale.y = 0.38;
    c.position.set(lean * hgt * 0.8 + Math.cos(a) * r, hgt * 0.82 + rng.next() * 1.5, Math.sin(a) * r);
    g.add(c);
  }
  return g;
}

// a granite boulder: big, smooth and rounded, the way they lie along the Cape shore; a few in a heap
export function granite(hgt: number, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`granite:${seed}`);
  const n = 1 + Math.floor(rng.next() * 3);
  for (let i = 0; i < n; i++) {
    const s = hgt * (i === 0 ? 0.6 : 0.35 + rng.next() * 0.2);
    const b = mesh(new THREE.SphereGeometry(1, 9, 7), mat(GRANITE[(i + seed) % GRANITE.length], { rough: 0.85 }));
    b.scale.set(s * (1.1 + rng.next() * 0.4), s * 0.8, s * (0.9 + rng.next() * 0.4));
    b.position.set(i === 0 ? 0 : (rng.next() - 0.5) * s * 2.4, s * 0.55, i === 0 ? 0 : (rng.next() - 0.5) * s * 2.4);
    b.rotation.y = rng.next() * 3;
    g.add(b);
  }
  return g;
}

// a row of beach huts: little gabled boxes, each painted its own bright colour, doors to the sea
function beachHuts(d: Decor) {
  const g = new THREE.Group();
  const n = d.size?.[0] ?? 8;
  const paint = ['#e6392f', '#f2c12e', '#2f8fd6', '#3bb273', '#f27a1d', '#8e44ad', '#ffffff', '#e85d9a'];
  for (let i = 0; i < n; i++) {
    const hut = new THREE.Group();
    const c = paint[(i * 3 + (d.size?.[1] ?? 0)) % paint.length];
    hut.add(mesh(new THREE.BoxGeometry(7, 7, 7), mat(c)).translateY(3.5));
    const roof = mesh(new THREE.CylinderGeometry(4.6, 4.6, 7.4, 3, 1), mat(i % 2 ? '#f4f1e8' : '#d6d2c6'));
    roof.rotation.x = Math.PI / 2;
    roof.rotation.y = Math.PI / 2;
    roof.scale.set(1, 1, 0.5);
    roof.position.y = 8.2;
    hut.add(roof);
    hut.add(mesh(new THREE.BoxGeometry(2.6, 5, 0.2), mat(c === '#ffffff' ? '#2f8fd6' : '#ffffff')).translateY(2.5).translateZ(3.6));
    hut.position.x = (i - (n - 1) / 2) * 10;
    g.add(hut);
  }
  return g;
}

// the fish and chips shack (the apres spot, tapped between shots): a weathered blue hut on the rocks, a hatch open,
// a striped awning, a chalkboard, a cooler and a bench out front, gulls on the roof
function fishShack(anim: Anim) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(16, 9, 11), mat('#3c7fb3')).translateY(4.5));
  g.add(mesh(new THREE.BoxGeometry(17, 0.8, 12.5), mat('#e9e4d6')).translateY(9.4));
  g.add(mesh(new THREE.BoxGeometry(7, 3.4, 0.3), mat('#20262b'), false).translateY(5.4).translateZ(5.6));
  for (let i = 0; i < 6; i++) {
    const s = mesh(new THREE.BoxGeometry(2.4, 0.2, 5), mat(i % 2 ? '#ffffff' : '#e6392f'), false);
    s.position.set(-6 + i * 2.4, 7.6, 8);
    s.rotation.x = 0.35;
    g.add(s);
  }
  g.add(mesh(new THREE.BoxGeometry(2.6, 3.6, 0.3), mat('#1f2a1f')).translateX(9.5).translateY(1.8).translateZ(7));
  g.add(mesh(new THREE.BoxGeometry(3.2, 1.8, 1.8), mat('#e6392f')).translateX(-6).translateY(0.9).translateZ(8));
  g.add(mesh(new THREE.BoxGeometry(3.3, 0.3, 1.9), mat('#ffffff')).translateX(-6).translateY(1.9).translateZ(8));
  g.add(mesh(new THREE.BoxGeometry(8, 0.4, 1.4), mat('#8a6a4a')).translateY(1.6).translateZ(10));
  // gulls on the ridge, now and then looking round
  const gulls: THREE.Object3D[] = [];
  for (const x of [-5, 1, 6]) {
    const b = new THREE.Group();
    b.add(mesh(new THREE.CapsuleGeometry(0.4, 0.9, 3, 6), mat('#f4f4f2')).rotateZ(Math.PI / 2));
    b.add(mesh(new THREE.BoxGeometry(1, 0.2, 1.2), mat('#5d6266')).translateY(0.2));
    b.position.set(x, 10.3, 0);
    g.add(b);
    gulls.push(b);
  }
  anim.push((clock) => gulls.forEach((b, i) => (b.rotation.y = Math.sin(clock * 0.6 + i * 2) * 1.2)));
  return g;
}

// a Cape Dutch homestead: whitewashed walls, a dark thatched roof, and the tall curved gable over the front door
function capeDutch() {
  const g = new THREE.Group();
  const white = mat('#f6f3ea');
  g.add(mesh(new THREE.BoxGeometry(50, 11, 16), white).translateY(5.5));
  const thatch = mesh(new THREE.CylinderGeometry(10, 10, 51, 3, 1), mat('#5b4a36', { rough: 1 }));
  thatch.rotation.z = Math.PI / 2;
  thatch.scale.set(1, 1, 0.62);
  thatch.position.y = 15;
  g.add(thatch);
  // the gable: a stack of shrinking pieces with a round top
  const gable = new THREE.Group();
  [[14, 6], [11, 5], [7, 4]].forEach(([w, hh], i) => gable.add(mesh(new THREE.BoxGeometry(w, hh, 1.4), white).translateY(11 + [3, 8.5, 13][i])));
  const top = mesh(new THREE.CylinderGeometry(3.5, 3.5, 1.4, 14, 1, false, 0, Math.PI), white);
  top.rotation.x = Math.PI / 2;
  top.rotation.z = Math.PI / 2;
  top.position.y = 15;
  top.rotation.set(Math.PI / 2, 0, 0);
  top.position.set(0, 15.2, 0);
  gable.add(top);
  gable.position.z = 8.4;
  g.add(gable);
  for (const x of [-18, -10, 10, 18]) g.add(mesh(new THREE.BoxGeometry(3, 5, 0.3), mat('#3a5a3a'), false).translateX(x).translateY(5.5).translateZ(8.1));
  g.add(mesh(new THREE.BoxGeometry(4, 7.5, 0.3), mat('#5a3a24'), false).translateY(3.75).translateZ(8.1));
  // oaks round it are the kit's pines
  return g;
}

// a fishing boat from the harbour: a stubby wooden hull in bright paint, a wheelhouse, a mast; bobbing at anchor or
// putting slowly along
function fishingBoat(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  const seed = Math.abs(Math.round(d.x + d.y));
  const hulls = ['#e6392f', '#2f8fd6', '#f2c12e', '#3bb273'];
  boat.add(mesh(new THREE.BoxGeometry(22, 4, 8), mat(hulls[seed % 4])).translateY(2));
  boat.add(mesh(new THREE.BoxGeometry(22.2, 1, 8.2), mat('#ffffff')).translateY(4.2));
  const bow = mesh(new THREE.ConeGeometry(4.2, 7, 4), mat(hulls[seed % 4]));
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.scale.set(1, 1, 0.5);
  bow.position.set(14, 2.4, 0);
  boat.add(bow);
  boat.add(mesh(new THREE.BoxGeometry(6, 5, 5), mat('#f4f1e8')).translateX(-4).translateY(7));
  boat.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 14, 5), mat('#5e4a36')).translateX(3).translateY(11));
  boat.position.y = afloat(h, d) + 0.2;
  g.add(boat);
  const move = (d.size?.[0] ?? 0) > 0;
  anim.push((clock) => {
    boat.rotation.z = Math.sin(clock * 0.9 + seed) * 0.04;
    boat.rotation.x = Math.sin(clock * 0.7 + seed) * 0.03;
    if (move) boat.position.x = Math.sin(clock * 0.01 + seed) * (d.size![0] / 2);
  });
  return g;
}

// a yacht running before the southeaster, a big white sail, far out
export function yacht(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  boat.add(mesh(new THREE.BoxGeometry(18, 2.4, 5), mat('#f4f4f2')).translateY(1.2));
  boat.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 26, 5), mat('#cfcfcf')).translateY(14));
  const sail = mesh(new THREE.ConeGeometry(7, 24, 3), mat('#fbfbf8'));
  sail.scale.set(1, 1, 0.08);
  sail.position.set(-3, 14, 0);
  boat.add(sail);
  const jib = mesh(new THREE.ConeGeometry(4, 18, 3), mat(d.color ?? '#e6392f'));
  jib.scale.set(1, 1, 0.08);
  jib.position.set(5, 11, 0);
  boat.add(jib);
  boat.position.y = afloat(h, d) + 0.1;
  g.add(boat);
  const len = d.size?.[0] ?? 600;
  anim.push((clock) => {
    const t = (clock * 0.004 + Math.abs(d.x) * 0.001) % 2;
    const k = t < 1 ? t : 2 - t;
    boat.position.x = (k - 0.5) * len;
    boat.rotation.y = t < 1 ? 0 : Math.PI;
    boat.rotation.x = 0.12 * (t < 1 ? 1 : -1);
  });
  return g;
}

// a kitesurfer: a board skimming along the water under a big curved kite, out and back in the southeaster
function kitesurfer(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const rider = new THREE.Group();
  rider.add(mesh(new THREE.BoxGeometry(4.4, 0.3, 1.3), mat('#f2c12e')));
  const p = person('#1c1c1c', '#a8754e');
  p.rotation.z = 0.35;
  rider.add(p);
  const kite = new THREE.Group();
  const colours = ['#e6392f', '#ffffff', '#2f8fd6'];
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 5) * 1.8;
    const panel = mesh(new THREE.BoxGeometry(2, 0.3, 3.4), mat(colours[(i + Math.abs(Math.round(d.x))) % 3]), false);
    panel.position.set(0, Math.cos(a) * 4, Math.sin(a) * 7);
    panel.rotation.x = -a;
    kite.add(panel);
  }
  kite.position.set(-18, 40, 0);
  rider.add(kite);
  const line = mesh(new THREE.CylinderGeometry(0.03, 0.03, 44, 3), mat('#dddddd'), false);
  line.position.set(-9, 22, 0);
  line.rotation.z = 0.42;
  rider.add(line);
  rider.position.y = afloat(h, d) + 0.3;
  g.add(rider);
  const len = d.size?.[0] ?? 300;
  const phase = Math.abs(d.x * 3 + d.y) % 50;
  anim.push((clock) => {
    const t = ((clock + phase) * 0.03) % 2;
    const k = t < 1 ? t : 2 - t;
    rider.position.x = (k - 0.5) * len;
    rider.rotation.y = t < 1 ? 0 : Math.PI;
    kite.position.y = 40 + Math.sin(clock * 0.8) * 4;
    rider.position.y = afloat(h, d) + 0.3 + Math.max(0, Math.sin(clock * 0.5 + phase)) ** 12 * 10;
  });
  return g;
}

// a trail marker for the mountain's hiking paths: a short post with a painted footprint
function trailPost() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.8, 4.5, 0.8), mat('#6b4f3a')).translateY(2.25));
  g.add(mesh(new THREE.BoxGeometry(0.85, 1.1, 0.85), mat('#f2c12e')).translateY(3.9));
  return g;
}

// Table Mountain from below: the long flat-topped wall of grey sandstone over green slopes, Devil's Peak at one end
// and Lion's Head apart at the other, and the tablecloth, a white cloud pouring over the top edge and melting away
// down the face, never still. The cable car runs up the face.
function tableMountain(anim: Anim) {
  const g = new THREE.Group();
  const rockM = new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 1, flatShading: true });
  const slopeM = new THREE.MeshStandardMaterial({ color: '#6b7448', roughness: 1, flatShading: true });
  // the slopes below the cliffs
  const foot = mesh(new THREE.CylinderGeometry(1100, 1500, 380, 8, 1), slopeM, false);
  foot.scale.z = 0.35;
  foot.position.y = 190;
  foot.userData.peak = { h: 760, r: 1250, seed: 5, rock: '#8b8778', low: '#63703f', snow: 0, mesa: true, base: -190 };
  g.add(foot);
  // the flat top and its sheer cliff band
  const wall = mesh(new THREE.CylinderGeometry(900, 1000, 420, 10, 1), rockM, false);
  wall.scale.z = 0.25;
  wall.position.y = 380 + 210;
  wall.userData.hd = 'drop';
  g.add(wall);
  // Devil's Peak (right) and Lion's Head (left)
  const devil = mesh(new THREE.ConeGeometry(420, 820, 6, 1), rockM, false);
  devil.position.set(1150, 410, 120);
  devil.userData.peak = { h: 860, r: 460, seed: 8, rock: '#87806f', low: '#63703f', snow: 0, base: -410 };
  g.add(devil);
  const lion = mesh(new THREE.ConeGeometry(260, 640, 7, 1), slopeM, false);
  lion.position.set(-1500, 320, 260);
  lion.userData.peak = { h: 690, r: 330, seed: 9, rock: '#8d8571', low: '#66713f', snow: 0, base: -320 };
  g.add(lion);
  const lionTop = mesh(new THREE.CylinderGeometry(70, 150, 160, 7, 1), rockM, false);
  lionTop.position.set(-1500, 590, 260);
  lionTop.userData.hd = 'drop';
  g.add(lionTop);
  // the tablecloth: soft white blobs along the top, spilling over and down, drifting along
  const cloth = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 1, depthWrite: false });
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) {
    const p = mesh(new THREE.SphereGeometry(90, 8, 6), cloth, false);
    p.scale.set(1.6, 0.6, 1);
    puffs.push(p);
    g.add(p);
  }
  // the cable car: a cable up the face and a round cabin going up and down it
  const a = new THREE.Vector3(350, 300, 260);
  const b = new THREE.Vector3(480, 800, 110);
  const cable = mesh(new THREE.CylinderGeometry(1.5, 1.5, a.distanceTo(b), 4), mat('#333333'), false);
  cable.position.copy(a.clone().add(b).multiplyScalar(0.5));
  cable.lookAt(b);
  cable.rotateX(Math.PI / 2);
  g.add(cable);
  const cabin = mesh(new THREE.CylinderGeometry(14, 14, 16, 12), mat('#e6392f'), false);
  g.add(cabin);
  anim.push((clock) => {
    puffs.forEach((p, i) => {
      const s = (clock * 0.02 + i / puffs.length) % 1;
      // along the top, then over the edge and down the face, fading as it falls
      p.position.set(-850 + (i / puffs.length) * 1700 + Math.sin(clock * 0.05 + i) * 40, 810 - s * 320, 250 + s * 90);
      p.scale.set(1.6 * (1 - s * 0.5), 0.6, 1);
      p.visible = s < 0.92;
    });
    const t = (clock * 0.01) % 2;
    const k = t < 1 ? t : 2 - t;
    cabin.position.copy(a.clone().lerp(b, k)).add(new THREE.Vector3(0, -18, 0));
  });
  return g;
}

export const cape: Kit = {
  surface: { green: '#5aa954', fairway: '#72b54e', fringe: '#64a147', rough: '#8c9658', sand: '#f1ead6', path: '#cdbf9e', rock: '#a69d90' },
  floor: '#7d8450',
  lake: '#2f7f99',
  // the cold Atlantic: deep blue-green
  sea: '#1b6b8a',
  light: { sky: '#eef4f6', ground: '#7d7a52', hemi: 1.3, sunColor: '#fff2d6', sun: 3, fog: '#dbe8ee', near: 900, far: 3600, env: 1 },
  skyColors: ['#1f5fb8', '#7fb4e6', '#e6f0f4'],
  sun: { color: '#fffbe8', at: [900, 1100, -500], size: 40, glow: '#fff1c4' },
  clouds: true,
  // fine salt spray and fynbos seed on the southeaster
  drift: { colors: ['#ffffff', '#f4f6f6', '#e9eee8'], size: 0.18, fall: 0.2, count: 110 },
  rail: true,
  post(_h, p) {
    if (p.look === 'fynbos') return fynbos(Math.max(0.7, p.r / 2.4), Math.round(p.x * 3 + p.y));
    if (p.look === 'stonepine') return stonePine(p.h, Math.round(p.x + p.y));
    if (p.look === 'rock') {
      const t = granite(p.h, Math.round(p.x + p.y));
      t.userData.solid = true;
      return t;
    }
    return null;
  },
  decor(h, d, anim) {
    if (d.kind === 'beachhuts') return beachHuts(d);
    if (d.kind === 'fishshack') return fishShack(anim);
    if (d.kind === 'capedutch') return capeDutch();
    if (d.kind === 'fishingboat') return fishingBoat(h, d, anim);
    if (d.kind === 'yacht') return yacht(h, d, anim);
    if (d.kind === 'kitesurfer') return kitesurfer(h, d, anim);
    if (d.kind === 'trailpost') return trailPost();
    if (d.kind === 'penguins') return penguins(anim, Math.round(d.x + d.y), d.size?.[0] ?? 9);
    if (d.kind === 'baboon') return baboon(anim, Math.round(d.x + d.y));
    if (d.kind === 'ostrich') return ostrich(anim, Math.round(d.x + d.y));
    if (d.kind === 'boulder') return granite(d.scale ?? 12, Math.round(d.x + d.y));
    // the lighthouse, ice plant and the seals: the Pacific Bluffs' own
    return coastalDecor(d, anim);
  },
  frame(h: Hole, root, anim, floor) {
    const rng = makeRng(`cape:${h.id}`);
    const { x0, y0, x1, y1 } = h.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    // the Atlantic carries on past the grounds to the horizon, with surf on the shore
    const open = openWater(h);
    for (const p of open.planes) {
      const sea = mesh(new THREE.PlaneGeometry(p.x1 - p.x0, p.y1 - p.y0), new THREE.MeshStandardMaterial({ color: '#1b6b8a', roughness: 0.15, metalness: 0.2 }), false);
      sea.rotation.x = -Math.PI / 2;
      sea.position.set((p.x0 + p.x1) / 2, p.level - 0.08, -(p.y0 + p.y1) / 2);
      sea.receiveShadow = true;
      root.add(sea);
    }
    for (const w of h.water.filter((wt) => wt.look === 'sea')) surf(h, w, root, anim);
    const offshore = (x: number, y: number) => open.planes.some((p) => x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1);
    // umbrella pines and fynbos round the grounds, kept out of the water
    for (let i = 0; i < 70; i++) {
      const side = Math.floor(rng.next() * 4);
      const t = rng.next();
      const off = 12 + rng.next() * 80;
      const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 60 + (x1 - x0 + 120) * t;
      const y = side === 2 ? y0 - off : side === 3 ? y1 + off : y0 - 60 + (y1 - y0 + 120) * t;
      if (h.water.some((w) => inPoly({ x, y }, w.poly)) || offshore(x, y)) continue;
      const o = rng.next() < 0.3 ? stonePine(28 + rng.next() * 12, i) : fynbos(1 + rng.next() * 0.8, i);
      o.position.set(x, Math.max(floor, heightAt(h, x, y)) - 0.2, -y);
      root.add(o);
    }
    // granite boulders strewn round about, and along the shore
    for (let i = 0; i < 18; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.max(x1 - x0, y1 - y0) / 2 + 40 + rng.next() * 220;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const b = granite(10 + rng.next() * 18, i);
      b.position.set(x, offshore(x, y) ? (open.planes[0]?.level ?? floor) - 4 : Math.max(floor, heightAt(h, x, y)) - 1, -y);
      root.add(b);
    }
    // Table Mountain, standing over the peninsula, always on the land side; the tablecloth on top
    const sea = open.off?.dir ?? { x: 1, y: 0 };
    const tm = tableMountain(anim);
    const away = { x: -sea.x * 0.7 - sea.y * 0.3, y: 0.7 - sea.y };
    const n = Math.hypot(away.x, away.y) || 1;
    tm.position.set(cx + (away.x / n) * 1900, floor - 60, -(cy + (away.y / n) * 1900));
    tm.rotation.y = Math.atan2(away.x / n, -away.y / n);
    tm.scale.setScalar(0.55);
    root.add(tm);
    // the ridges of the peninsula, the Twelve Apostles, running away from it
    for (let i = 0; i < 9; i++) {
      const a = Math.atan2(away.y, away.x) + (i - 4) * 0.28 + Math.PI * (i % 2 ? 0.9 : 0);
      const r = 1500 + rng.next() * 400;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (offshore(x, y)) continue;
      const pr = 220 + rng.next() * 120;
      const ph = 260 + rng.next() * 220;
      const pk = mesh(new THREE.ConeGeometry(pr, ph, 6, 1), new THREE.MeshStandardMaterial({ color: i % 2 ? '#7e7a6a' : '#6e7650', roughness: 1, flatShading: true }), false);
      pk.userData.peak = { h: ph * 1.1, r: pr, seed: i + 11, rock: '#847c6a', low: '#6b743f', snow: 0, base: -ph / 2 };
      pk.position.set(x, floor + 60, -y);
      pk.rotation.y = i;
      root.add(pk);
    }
    root.add(capeLife(h, floor, anim));
  },
};
