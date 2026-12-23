// The Southern Lakes (Dec 27): Central Otago, New Zealand, at midsummer. A long, clear evening with the light going
// gold: a glacial lake the colour of turquoise under jagged mountains with a little snow left on the tops, golden
// tussock, grey schist, dark red beech and tall Lombardy poplars, vineyards on the terraces. Its pieces (the old
// steamer, jet boats, the bungy bridge, a vineyard and the cellar door, the fireworks over the lake) and its life
// (in lakeslife.ts). Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim, Kit } from '../kits';
import { mat, mesh } from '../props';
import { heightAt, inPoly, levelOf } from '../terrain';
import type { Decor, Hole } from '../types';
import { gulfDecor, openWater } from './gulflife';
import { aotearoa, kiwiSign, nzFlag, rugby, woolshed } from './aotearoa';
import { lakesLife, kea, deer, person } from './lakeslife';

const SCHIST = ['#7d7f80', '#8c8d8a', '#6f7273', '#9a9a94'];

// how far the water's surface sits above the ground at a decor's spot (0 on dry land)
function afloat(h: Hole, d: { x: number; y: number }) {
  const w = h.water.find((wt) => inPoly(d, wt.poly));
  return w ? levelOf(w) - heightAt(h, d.x, d.y) : 0;
}

// a red beech: a dark, dense, layered crown on a short grey trunk
export function beech(scale = 1, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`beech:${seed}`);
  g.add(mesh(new THREE.CylinderGeometry(0.7, 1.1, 8, 7), mat('#5e5a52')).translateY(4));
  const leaf = [mat('#2f4a2a'), mat('#3a5630'), mat('#4a3a2a')];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng.next();
    const r = 2 + rng.next() * 3.5;
    const blob = mesh(new THREE.IcosahedronGeometry(3.6 + rng.next() * 2, 0), leaf[i % 3]);
    blob.scale.y = 0.7;
    blob.position.set(Math.cos(a) * r, 10 + rng.next() * 6, Math.sin(a) * r);
    g.add(blob);
  }
  g.add(mesh(new THREE.IcosahedronGeometry(4, 0), leaf[0]).translateY(18));
  g.scale.setScalar(scale);
  return g;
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

// a schist tor: grey slabs stacked and leaning, the way the rock weathers out of the hills
export function tor(hgt: number, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`tor:${seed}`);
  let y = 0;
  const n = Math.max(2, Math.round(hgt / 6));
  for (let i = 0; i < n; i++) {
    const t = hgt / n;
    const w = (7 - i * 0.8) * (0.8 + rng.next() * 0.4);
    const slab = mesh(new THREE.BoxGeometry(w, t, w * (0.6 + rng.next() * 0.4)), mat(SCHIST[(i + Math.abs(seed)) % SCHIST.length]));
    slab.position.set((rng.next() - 0.5) * 1.6, y + t / 2, (rng.next() - 0.5) * 1.6);
    slab.rotation.set((rng.next() - 0.5) * 0.25, rng.next() * 3, (rng.next() - 0.5) * 0.25);
    slab.userData.hd = 'rock';
    g.add(slab);
    y += t;
  }
  return g;
}

// a mountain: grey rock and green-brown lower slopes, a little snow left on the top
function range(hgt: number, r: number, seed: number) {
  const g = new THREE.Group();
  const haze = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true });
  const sides = 5 + (seed % 4);
  const body = mesh(new THREE.ConeGeometry(r, hgt, sides, 2), haze(seed % 2 ? '#6f6a5c' : '#7a735f'), false);
  body.position.y = hgt / 2;
  g.add(body);
  const foot = mesh(new THREE.ConeGeometry(r * 1.15, hgt * 0.35, sides + 2, 1), haze('#8b8a4e'), false);
  foot.position.y = hgt * 0.175;
  g.add(foot);
  const capH = hgt * 0.16;
  const cap = mesh(new THREE.ConeGeometry((r * capH) / hgt + 0.5, capH, sides, 1), haze('#f4f6f8'), false);
  cap.position.y = hgt - capH / 2 + 0.5;
  g.add(cap);
  g.rotation.y = seed * 1.7;
  // (the realistic look draws it with ridges, bush and snow: hd/nature.ts)
  g.userData.peak = { h: hgt, r, seed, rock: seed % 2 ? '#77736a' : '#827c70', low: '#857f45', snow: 0.42 };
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
  const roof = mesh(new THREE.CylinderGeometry(9, 9, 23, 3, 1), mat('#3f4448'));
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(1, 1, 0.6);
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
  const roof = mesh(new THREE.CylinderGeometry(6.4, 6.4, 15, 3, 1), mat('#8a8f92', { metal: 0.4 }));
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(1, 1, 0.55);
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
  surface: { green: '#5fae58', fairway: '#78b752', fringe: '#69a24b', rough: '#b8a25c', sand: '#cfc8b8', path: '#b9b2a4', rock: '#7d7f80' },
  floor: '#a8934e',
  // glacial turquoise
  lake: '#2aa3b5',
  sea: '#1f94ad',
  light: { sky: '#eef0e6', ground: '#8a7c48', hemi: 1.25, sunColor: '#ffd59a', sun: 2.8, fog: '#dfe6e4', near: 800, far: 2800, env: 1 },
  skyColors: ['#2b63b5', '#8dbde8', '#f6dcae'],
  sun: { color: '#fff0c8', at: [-1300, 300, -600], size: 46, glow: '#ffc98a' },
  clouds: true,
  // thistledown on the nor'wester
  drift: { colors: ['#ffffff', '#f6f2e6', '#ece8d8'], size: 0.2, fall: 0.3, count: 120 },
  rail: true,
  post(_h, p) {
    if (p.look === 'beech') return beech(Math.max(0.8, p.h / 22), Math.round(p.x * 3 + p.y));
    if (p.look === 'poplar') return poplar(p.h, Math.round(p.x + p.y));
    if (p.look === 'rock') {
      const t = tor(p.h, Math.round(p.x + p.y));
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
    if (d.kind === 'kea') return kea(anim, Math.round(d.x + d.y));
    if (d.kind === 'deer') return deer(anim, Math.round(d.x + d.y));
    // the miners' plank bridge (the Emerald Coast's)
    if (d.kind === 'plankbridge') return gulfDecor(h, d, anim);
    return null;
  },
  frame(h: Hole, root, anim, floor) {
    const rng = makeRng(`lakes:${h.id}`);
    const { x0, y0, x1, y1 } = h.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    // the lake carries on past the grounds to the mountains
    const open = openWater(h);
    for (const p of open.planes) {
      const lake = mesh(new THREE.PlaneGeometry(p.x1 - p.x0, p.y1 - p.y0), new THREE.MeshStandardMaterial({ color: '#1f94ad', roughness: 0.1, metalness: 0.2 }), false);
      lake.rotation.x = -Math.PI / 2;
      lake.position.set((p.x0 + p.x1) / 2, p.level - 0.08, -(p.y0 + p.y1) / 2);
      lake.receiveShadow = true;
      lake.userData.openWater = '#1f94ad';
      root.add(lake);
    }
    const offshore = (x: number, y: number) => open.planes.some((p) => x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1);
    // beech and poplars round the grounds, kept out of the water
    for (let i = 0; i < 60; i++) {
      const side = Math.floor(rng.next() * 4);
      const t = rng.next();
      const off = 12 + rng.next() * 70;
      const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 60 + (x1 - x0 + 120) * t;
      const y = side === 2 ? y0 - off : side === 3 ? y1 + off : y0 - 60 + (y1 - y0 + 120) * t;
      if (h.water.some((w) => inPoly({ x, y }, w.poly)) || offshore(x, y)) continue;
      const tree = rng.next() < 0.7 ? beech(0.9 + rng.next() * 0.5, i) : poplar(40 + rng.next() * 14, i);
      tree.position.set(x, Math.max(floor, heightAt(h, x, y)) - 0.2, -y);
      root.add(tree);
    }
    // schist tors on the slopes round about
    for (let i = 0; i < 14; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.max(x1 - x0, y1 - y0) / 2 + 60 + rng.next() * 200;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (offshore(x, y)) continue;
      const t = tor(16 + rng.next() * 24, i);
      t.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
      root.add(t);
    }
    // the mountains all round, big and close, as they are on the lake
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rng.next() * 0.2;
      const r = 1200 + rng.next() * 700;
      const pk = range(500 + rng.next() * 600, 380 + rng.next() * 260, i);
      pk.position.set(cx + Math.cos(a) * r, floor - 30, -(cy + Math.sin(a) * r));
      root.add(pk);
    }
    // the lake's and the hills' life, out of play
    root.add(lakesLife(h, floor, anim));
    // and New Zealand: the hills full of sheep, kiwi, the bush and the long white cloud
    root.add(aotearoa(h, floor, anim, (x, y) => offshore(x, y) || h.water.some((w) => inPoly({ x, y }, w.poly))));
  },
};
