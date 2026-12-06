// The Emerald Coast (Dec 20): the Florida Panhandle the week before Christmas. The kit's pieces (beach cottages on
// stilts, a sandman in a Santa hat, palms strung with lights, pilings with pelicans, a fishing pier lit for the
// holidays, a beach bar, the oyster shack) and its life: dolphins rolling in the Gulf, brown pelicans gliding in a
// line along the shore, gators and egrets on the banks (in florida.ts), a shrimp boat and a sailboat offshore, people
// walking the beach, a fisherman on the pier, and Santa on a jet ski. Scenery only: a ball goes straight through
// all of it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh, palm } from '../props';
import { heightAt, inPoly, levelOf } from '../terrain';
import type { Decor, Hole, V2 } from '../types';

const BULBS = ['#ff3b3b', '#3bd16f', '#ffd23b', '#3b8bff', '#ff7ad9'];

// the water a point is over, and how far its surface sits above the ground there (0 on dry land)
function above(h: Hole, p: V2) {
  const w = h.water.find((wt) => inPoly(p, wt.poly));
  return w ? Math.max(0, levelOf(w) - heightAt(h, p.x, p.y)) : 0;
}

// a string of little lights, twinkling: n bulbs at the points given
function lights(pts: THREE.Vector3[], anim: Anim, seed: number) {
  const g = new THREE.Group();
  const mats = BULBS.map((c) => mat(c, { emissive: c }));
  const bulbs: THREE.Mesh[] = [];
  pts.forEach((p, i) => {
    const b = mesh(new THREE.SphereGeometry(0.28, 6, 4), mats[(i + seed) % mats.length], false);
    b.position.copy(p);
    g.add(b);
    bulbs.push(b);
  });
  anim.push((clock) => bulbs.forEach((b, i) => b.scale.setScalar(0.75 + 0.35 * Math.max(0, Math.sin(clock * 2.2 + i * 1.7 + seed)))));
  return g;
}

// a sabal palm wound with Christmas lights, trunk to crown
function xmasPalm(anim: Anim, seed: number) {
  const g = new THREE.Group();
  const p = palm(1.1, seed);
  g.add(p);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    const a = t * Math.PI * 12;
    pts.push(new THREE.Vector3(Math.sin(t * 1.2) * 0.2 * 14 * 1.1 + Math.cos(a) * 0.7, 1 + t * 21, Math.sin(a) * 0.7));
  }
  g.add(lights(pts, anim, seed));
  return g;
}

// a sandman: three balls of packed white sand, shell buttons, a Santa hat, sunglasses
function sandman() {
  const g = new THREE.Group();
  const sand = mat('#f1e6cc', { rough: 1 });
  [[1.6, 1.4], [1.15, 3.7], [0.8, 5.4]].forEach(([r, y]) => g.add(mesh(new THREE.SphereGeometry(r, 12, 9), sand).translateY(y)));
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.14, 6, 4), mat('#e8a2a0')).translateY(3.2 + i * 0.5).translateZ(1.12 - i * 0.04));
  g.add(mesh(new THREE.BoxGeometry(1.2, 0.22, 0.1), mat('#141414')).translateY(5.6).translateZ(0.74));
  const hat = mesh(new THREE.ConeGeometry(0.75, 1.8, 10), mat('#d4202a'));
  hat.position.set(0, 6.7, 0);
  hat.rotation.z = 0.25;
  g.add(hat);
  g.add(mesh(new THREE.TorusGeometry(0.75, 0.18, 6, 14), mat('#ffffff')).rotateX(Math.PI / 2).translateZ(-5.95));
  g.add(mesh(new THREE.SphereGeometry(0.26, 6, 4), mat('#ffffff')).translateX(-0.4).translateY(7.5));
  // stick arms of driftwood
  for (const s of [-1, 1]) {
    const arm = mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 4), mat('#9a8466'));
    arm.position.set(s * 1.9, 4, 0);
    arm.rotation.z = s * 1.1;
    g.add(arm);
  }
  return g;
}

// a beach cottage up on stilts: a bright clapboard box, a tin roof, a porch and a wreath on the door
function cottage(color: string, anim: Anim, seed: number) {
  const g = new THREE.Group();
  for (const x of [-9, 9]) for (const z of [-7, 7]) g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 8, 6), mat('#d9d2c4')).translateX(x).translateY(4).translateZ(z));
  g.add(mesh(new THREE.BoxGeometry(20, 12, 16), mat(color)).translateY(14));
  const roof = mesh(new THREE.ConeGeometry(15, 7, 4), mat('#b9c2c8', { metal: 0.5, rough: 0.4 }));
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.8;
  roof.position.y = 23.5;
  g.add(roof);
  // the porch along the front (toward the hole: -z)
  g.add(mesh(new THREE.BoxGeometry(20, 0.6, 5), mat('#f4f1ea')).translateY(8).translateZ(-10.5));
  g.add(mesh(new THREE.BoxGeometry(20, 2.4, 0.3), mat('#ffffff')).translateY(9.4).translateZ(-12.8));
  g.add(mesh(new THREE.BoxGeometry(3.4, 6, 0.3), mat('#ffffff')).translateY(11.2).translateZ(-8.1));
  const wreath = mesh(new THREE.TorusGeometry(0.9, 0.35, 6, 12), mat('#2f7a3a'), false);
  wreath.position.set(0, 12.6, -8.4);
  g.add(wreath);
  g.add(mesh(new THREE.SphereGeometry(0.25, 6, 4), mat('#d4202a')).translateY(11.8).translateZ(-8.5));
  for (const x of [-6.5, 6.5]) g.add(mesh(new THREE.BoxGeometry(3.4, 3, 0.3), mat('#2a3e48', { rough: 0.3 }), false).translateX(x).translateY(13).translateZ(-8.1));
  // lights along the eaves
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) pts.push(new THREE.Vector3(-10 + i, 20 - Math.abs(Math.sin(i * 0.8)) * 0.4, -8.3));
  g.add(lights(pts, anim, seed));
  return g;
}

// an old piling out in the water, a brown pelican sat on top if it says so
function piling(h: Hole, d: Decor) {
  const g = new THREE.Group();
  const wet = above(h, d);
  const top = wet + 4;
  g.add(mesh(new THREE.CylinderGeometry(0.7, 0.8, top + 4, 7), mat('#6b5a48')).translateY(top / 2 - 2));
  if (d.label === 'pelican') {
    const p = pelican();
    p.position.y = top;
    p.rotation.y = (d.x * 7 + d.y) % 6;
    g.add(p);
  }
  return g;
}

// a brown pelican: a grey-brown body, a white head, the long bill and its pouch
function pelican(wings = false) {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.9, 8, 6), mat('#7a6e62'));
  body.scale.set(1.5, 0.85, 0.85);
  body.position.y = 1.1;
  g.add(body);
  const neck = mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.4, 6), mat('#e9e2d2'));
  neck.position.set(1, 1.9, 0);
  neck.rotation.z = -0.3;
  g.add(neck);
  g.add(mesh(new THREE.SphereGeometry(0.32, 6, 5), mat('#f2ead8')).translateX(1.25).translateY(2.6));
  const bill = mesh(new THREE.ConeGeometry(0.18, 2, 5), mat('#c9a45a'));
  bill.rotation.z = -Math.PI / 2 - 0.5;
  bill.position.set(2.1, 2.1, 0);
  g.add(bill);
  if (wings)
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.BoxGeometry(1.4, 0.1, 3.6), mat('#5e544a'), false);
      w.name = 'wing';
      w.position.set(0, 1.2, s * 2.2);
      g.add(w);
    }
  else for (const z of [-0.2, 0.2]) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 4), mat('#3a3a3a')).translateY(0.3).translateZ(z));
  return g;
}

// a flat-bottomed skiff, an outboard on the stern, bobbing
function skiff(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  boat.position.y = above(h, d) + 0.3;
  boat.add(mesh(new THREE.BoxGeometry(14, 1.6, 5), mat('#e9eef0')).translateY(0.6));
  boat.add(mesh(new THREE.BoxGeometry(13.6, 0.3, 4.6), mat('#3a7d8c')).translateY(1.5));
  boat.add(mesh(new THREE.BoxGeometry(1.4, 2.6, 1.2), mat('#2a2d31')).translateX(-7.4).translateY(1.2));
  g.add(boat);
  const k = d.x * 0.3 + d.y * 0.1;
  anim.push((clock) => {
    boat.rotation.z = Math.sin(clock * 1.1 + k) * 0.04;
    boat.rotation.x = Math.sin(clock * 0.8 + k) * 0.03;
  });
  return g;
}

// the old plank footbridge over the ravine (The Bluffs): a deck of grey boards on posts, a rope rail
function plankBridge(d: Decor) {
  const g = new THREE.Group();
  const [len, half] = d.size ?? [40, 4];
  const base = new THREE.Group();
  base.add(mesh(new THREE.BoxGeometry(len + 6, 0.5, half * 2 + 0.6), mat('#8d8478')).translateY(0.1));
  for (let i = 0; i <= 4; i++)
    for (const s of [-1, 1]) {
      const x = -len / 2 + (len * i) / 4;
      base.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 24, 6), mat('#6b5a48')).translateX(x).translateY(-12).translateZ(s * half));
      base.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 3, 5), mat('#6b5a48')).translateX(x).translateY(1.5).translateZ(s * (half + 0.9)));
    }
  for (const s of [-1, 1]) {
    const rope = mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 4), mat('#c9b48a'));
    rope.rotation.z = Math.PI / 2;
    rope.position.set(0, 2.8, s * (half + 0.9));
    base.add(rope);
  }
  g.add(base);
  return g;
}

// a weathered overlook on the bluff: a deck, a rail, a bench
function overlook() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(14, 0.8, 10), mat('#9a8f80')).translateY(1));
  g.add(mesh(new THREE.BoxGeometry(14, 0.3, 0.3), mat('#8a7a64')).translateY(4.2).translateZ(-5));
  for (const x of [-6.8, 0, 6.8]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.5, 5), mat('#8a7a64')).translateX(x).translateY(2.6).translateZ(-5));
  g.add(mesh(new THREE.BoxGeometry(6, 0.4, 1.6), mat('#7a6a54')).translateY(2.6).translateZ(2));
  return g;
}

// a shrimp boat on the Gulf: a white hull, a wheelhouse, the outriggers up and the nets hung, rocking
function shrimpBoat(anim: Anim, seed: number) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  boat.add(mesh(new THREE.BoxGeometry(44, 7, 14), mat('#f2f2ee')).translateY(1.5));
  boat.add(mesh(new THREE.BoxGeometry(44.4, 1.2, 14.4), mat('#2a5a8a')).translateY(-1.4));
  boat.add(mesh(new THREE.BoxGeometry(12, 9, 10), mat('#ffffff')).translateX(10).translateY(9.5));
  boat.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 30, 6), mat('#8a8a86')).translateY(20));
  for (const s of [-1, 1]) {
    const boom = mesh(new THREE.CylinderGeometry(0.35, 0.35, 34, 6), mat('#8a8a86'));
    boom.position.set(0, 22, s * 12);
    boom.rotation.x = s * 0.9;
    boat.add(boom);
    const net = mesh(new THREE.ConeGeometry(3, 10, 6, 1, true), mat('#4a5a4a'), false);
    net.position.set(0, 18, s * 22);
    boat.add(net);
  }
  // a string of lights up the mast for the holidays
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 16; i++) pts.push(new THREE.Vector3(-20 + (i / 15) * 20, 4 + (i / 15) * 30, 0));
  for (let i = 0; i < 16; i++) pts.push(new THREE.Vector3((i / 15) * 20, 34 - (i / 15) * 30, 0));
  boat.add(lights(pts, anim, seed));
  g.add(boat);
  anim.push((clock) => {
    boat.rotation.x = Math.sin(clock * 0.6 + seed) * 0.03;
    boat.rotation.z = Math.sin(clock * 0.45 + seed) * 0.02;
  });
  return g;
}

// a sailboat: a white hull, a tall sail, heeling a little in the breeze
function sailboat(anim: Anim, seed: number) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  boat.add(mesh(new THREE.BoxGeometry(22, 3, 7), mat('#ffffff')).translateY(1));
  boat.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 30, 6), mat('#cccccc')).translateY(17));
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 3, 0, 0, 31, 0, -11, 3, 0], 3));
  sail.computeVertexNormals();
  const s = new THREE.Mesh(sail, new THREE.MeshStandardMaterial({ color: '#fbfaf6', side: THREE.DoubleSide, roughness: 0.8 }));
  boat.add(s);
  g.add(boat);
  anim.push((clock) => (boat.rotation.x = 0.12 + Math.sin(clock * 0.7 + seed) * 0.04));
  return g;
}

// a lifeguard stand on the beach, off season: a white tower, a red cross, a wreath for Christmas
function lifeguard() {
  const g = new THREE.Group();
  for (const x of [-3, 3]) for (const z of [-3, 3]) g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 9, 5), mat('#f4f1ea')).translateX(x).translateY(4.5).translateZ(z));
  g.add(mesh(new THREE.BoxGeometry(8, 6, 8), mat('#f4f1ea')).translateY(12));
  const roof = mesh(new THREE.ConeGeometry(6.4, 3, 4), mat('#d4202a'));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 16.5;
  g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(2.4, 0.6, 0.1), mat('#d4202a')).translateY(12).translateZ(-4.1));
  g.add(mesh(new THREE.BoxGeometry(0.6, 2.4, 0.1), mat('#d4202a')).translateY(12).translateZ(-4.1));
  const wreath = mesh(new THREE.TorusGeometry(0.9, 0.35, 6, 12), mat('#2f7a3a'), false);
  wreath.position.set(0, 14.4, -4.2);
  g.add(wreath);
  return g;
}

// the fishing pier: a long deck on pilings out into the Gulf from the beach, lamp posts down it, lights along the
// rails, and a fisherman near the end with his rod out
function pier(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const len = d.scale ?? 300;
  const ground = heightAt(h, d.x, d.y);
  const deckY = Math.max(9, ground + 3) - ground;
  g.add(mesh(new THREE.BoxGeometry(len, 0.8, 12), mat('#a39684')).translateX(len / 2).translateY(deckY));
  const post = mat('#6b5a48');
  for (let x = 0; x <= len; x += 20)
    for (const z of [-5.5, 5.5]) {
      const deep = deckY - (heightAt(h, d.x + x, d.y) - ground) + 4;
      g.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, deep, 6), post).translateX(x).translateY(deckY - deep / 2).translateZ(z));
    }
  const pts: THREE.Vector3[] = [];
  for (let x = 0; x <= len; x += 3) for (const z of [-6, 6]) pts.push(new THREE.Vector3(x, deckY + 3 + Math.sin(x * 0.2) * 0.3, z));
  for (const z of [-6, 6]) {
    const rail = mesh(new THREE.BoxGeometry(len, 0.3, 0.3), mat('#8a7a64'));
    rail.position.set(len / 2, deckY + 3, z);
    g.add(rail);
  }
  g.add(lights(pts, anim, 3));
  for (let x = 30; x < len; x += 60) {
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 10, 5), mat('#3a3a3a')).translateX(x).translateY(deckY + 5).translateZ(-6));
    g.add(mesh(new THREE.SphereGeometry(0.8, 8, 6), mat('#fff2c4', { emissive: '#ffd890' }), false).translateX(x).translateY(deckY + 10.2).translateZ(-6));
  }
  // a big lit tree at the end of the pier
  const tree = new THREE.Group();
  for (let i = 0; i < 4; i++) tree.add(mesh(new THREE.ConeGeometry(6 - i * 1.3, 6, 10), mat('#2f6a36')).translateY(3 + i * 4));
  const tp: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    const a = t * Math.PI * 10;
    const r = 6 * (1 - t) + 0.4;
    tp.push(new THREE.Vector3(Math.cos(a) * r, 1 + t * 17, Math.sin(a) * r));
  }
  tree.add(lights(tp, anim, 7));
  tree.add(mesh(new THREE.OctahedronGeometry(1.2), mat('#ffd23b', { emissive: '#ffd23b' }), false).translateY(19.5));
  tree.position.set(len - 8, deckY, 0);
  g.add(tree);
  // the fisherman, casting now and then
  const man = person('#2f6f8a', '#e0b48c');
  man.position.set(len - 30, deckY, 5);
  man.rotation.y = -Math.PI / 2;
  g.add(man);
  const rod = mesh(new THREE.CylinderGeometry(0.05, 0.08, 9, 4), mat('#2a2a2a'), false);
  rod.position.set(len - 28, deckY + 5, 8);
  g.add(rod);
  anim.push((clock) => {
    const k = (clock % 14) / 14;
    rod.rotation.x = k < 0.1 ? -1.4 + k * 14 : -0.4;
  });
  return g;
}

// a person in shorts: a shirt, skin, a cap
function person(shirt: string, skin: string) {
  const g = new THREE.Group();
  for (const z of [-0.25, 0.25]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.18, 2.4, 5), mat(skin)).translateY(1.2).translateZ(z));
  g.add(mesh(new THREE.CylinderGeometry(0.55, 0.5, 1, 6), mat('#e8dcc0')).translateY(2.6));
  const body = mesh(new THREE.CapsuleGeometry(0.5, 1.2, 3, 6), mat(shirt));
  body.position.y = 3.6;
  g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.38, 6, 5), mat(skin)).translateY(4.9));
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 8), mat(shirt)).translateY(5.2));
  return g;
}

// the beach bar behind the 18th... the 6th: a thatched tiki hut, a bar, stools, a wreath, lights along the thatch
function beachBar(anim: Anim) {
  const g = new THREE.Group();
  for (const x of [-12, 12]) for (const z of [-8, 8]) g.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 12, 6), mat('#8a6a44')).translateX(x).translateY(6).translateZ(z));
  const thatch = mesh(new THREE.ConeGeometry(20, 8, 4), mat('#c9a86a', { rough: 1 }));
  thatch.rotation.y = Math.PI / 4;
  thatch.scale.z = 0.7;
  thatch.position.y = 15;
  g.add(thatch);
  g.add(mesh(new THREE.BoxGeometry(22, 4, 3), mat('#7a5a3a')).translateY(2).translateZ(-6));
  g.add(mesh(new THREE.BoxGeometry(23, 0.5, 4), mat('#5a3e28')).translateY(4.2).translateZ(-6));
  for (let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(0.7, 0.4, 3, 8), mat(BULBS[i])).translateX(-9 + i * 4.5).translateY(1.5).translateZ(-9.5));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    pts.push(new THREE.Vector3(-14 + t * 28, 11 - Math.sin(t * Math.PI * 4) * 0.6, -9.5));
  }
  g.add(lights(pts, anim, 1));
  const wreath = mesh(new THREE.TorusGeometry(1.6, 0.6, 6, 14), mat('#2f7a3a'), false);
  wreath.position.set(0, 13, -9.8);
  g.add(wreath);
  // the bartender, in a Santa hat
  const b = person('#d4202a', '#c9926a');
  b.position.set(0, 0, -3);
  g.add(b);
  g.add(mesh(new THREE.ConeGeometry(0.45, 1, 8), mat('#d4202a')).translateY(5.9).translateZ(-3));
  return g;
}

// the oyster shack (the apres spot on Shell Mound, tapped between shots): a weathered hut on a little dock, a counter
// with a bucket of oysters on ice, a cooler of cold ones, a hand-lettered sign, and lights along the roof
function oysterShack(anim: Anim) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(26, 0.8, 18), mat('#9a8f80')).translateY(1));
  for (const x of [-12, 12]) for (const z of [-8, 8]) g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 8, 6), mat('#6b5a48')).translateX(x).translateY(-2).translateZ(z));
  g.add(mesh(new THREE.BoxGeometry(14, 9, 10), mat('#8fa9a8')).translateX(-4).translateY(5.9).translateZ(2));
  const roof = mesh(new THREE.BoxGeometry(16, 0.6, 12), mat('#b9c2c8', { metal: 0.5, rough: 0.4 }));
  roof.position.set(-4, 10.6, 2);
  roof.rotation.x = 0.12;
  g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(12, 2.2, 0.4), mat('#f4f1ea')).translateX(-4).translateY(12.2).translateZ(-4));
  g.add(mesh(new THREE.BoxGeometry(10, 3.6, 2), mat('#6b5a48')).translateX(-4).translateY(2.8).translateZ(-4.5));
  g.add(mesh(new THREE.CylinderGeometry(1.1, 0.9, 1.4, 10), mat('#9aa3ad', { metal: 0.5 })).translateX(-6).translateY(5.3).translateZ(-4.5));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.SphereGeometry(0.35, 6, 4), mat('#8a8070')).translateX(-6.6 + (i % 3) * 0.5).translateY(6.1).translateZ(-4.8 + Math.floor(i / 3) * 0.5));
  g.add(mesh(new THREE.BoxGeometry(4, 2.4, 2.4), mat('#3a8bd4')).translateX(6).translateY(2.6).translateZ(-3));
  g.add(mesh(new THREE.BoxGeometry(4, 0.4, 2.4), mat('#ffffff')).translateX(6).translateY(4).translateZ(-3));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) pts.push(new THREE.Vector3(-12 + i, 10.2, -4.2));
  g.add(lights(pts, anim, 4));
  // a stack of oyster shells by the door
  g.add(mesh(new THREE.ConeGeometry(2.4, 2, 8), mat('#d9d2c4')).translateX(8).translateY(2.4).translateZ(5));
  return g;
}

// a gator warning sign: yellow diamond on a post
function gatorSign() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 5), mat('#8a8a86')).translateY(3));
  const s = mesh(new THREE.BoxGeometry(2.6, 2.6, 0.12), mat('#f2c230'));
  s.rotation.z = Math.PI / 4;
  s.position.y = 6;
  g.add(s);
  g.add(mesh(new THREE.BoxGeometry(1.8, 0.3, 0.14), mat('#1a1a1a')).translateY(6));
  return g;
}

// a raised boardwalk through the cypress, along x for `scale` ft
function boardwalk(d: Decor) {
  const g = new THREE.Group();
  const len = d.scale ?? 120;
  g.add(mesh(new THREE.BoxGeometry(len, 0.6, 6), mat('#9a8f80')).translateY(4));
  for (let x = -len / 2; x <= len / 2; x += 12)
    for (const z of [-3, 3]) {
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 10, 5), mat('#6b5a48')).translateX(x).translateY(-1).translateZ(z));
      g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 4), mat('#6b5a48')).translateX(x).translateY(5.5).translateZ(z));
    }
  for (const z of [-3, 3]) {
    const rail = mesh(new THREE.BoxGeometry(len, 0.2, 0.2), mat('#8a7a64'));
    rail.position.set(0, 7, z);
    g.add(rail);
  }
  return g;
}

export function gulfDecor(h: Hole, d: Decor, anim: Anim): THREE.Object3D | null {
  const seed = Math.round(Math.abs(d.x * 3 + d.y));
  if (d.kind === 'xmaspalm') return xmasPalm(anim, seed);
  if (d.kind === 'sandman') return sandman();
  if (d.kind === 'cottage') return cottage(d.color ?? '#7fd1c7', anim, seed);
  if (d.kind === 'piling') return piling(h, d);
  if (d.kind === 'skiff') return skiff(h, d, anim);
  if (d.kind === 'plankbridge') {
    // laid along its own line (the scene turns it by rot), at the deck's height
    const b = plankBridge(d);
    b.position.y = (d.size?.[2] ?? heightAt(h, d.x, d.y)) - heightAt(h, d.x, d.y);
    return b;
  }
  if (d.kind === 'overlook') return overlook();
  if (d.kind === 'shrimpboat') return shrimpBoat(anim, seed);
  if (d.kind === 'sailboat') return sailboat(anim, seed);
  if (d.kind === 'lifeguard') return lifeguard();
  if (d.kind === 'pier') return pier(h, d, anim);
  if (d.kind === 'beachbar') return beachBar(anim);
  if (d.kind === 'oystershack') return oysterShack(anim);
  if (d.kind === 'gatorsign') return gatorSign();
  if (d.kind === 'boardwalk') return boardwalk(d);
  return null;
}

// The open water beyond a hole's sea: each sea that runs to the edge of the grounds carries on out past it, so the Gulf
// (or the bay) reaches the horizon. Returns the planes, and which way is offshore with a point out there.
export function openWater(h: Hole) {
  const { x0, y0, x1, y1 } = h.bounds;
  const far = 2500;
  const planes: { x0: number; y0: number; x1: number; y1: number; level: number }[] = [];
  let off: { dir: V2; at: V2 } | null = null;
  for (const w of h.water.filter((wt) => wt.look === 'sea')) {
    const xs = w.poly.map((q) => q.x);
    const ys = w.poly.map((q) => q.y);
    const b = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    const right = b.x1 > x1 - 14;
    const left = b.x0 < x0 + 14;
    const top = b.y1 > y1 - 14;
    if (!right && !left && !top) continue;
    planes.push({ x0: left ? b.x0 - far : b.x0, y0: b.y0 < y0 + 14 ? b.y0 - far : b.y0, x1: right ? b.x1 + far : b.x1, y1: top ? b.y1 + far : b.y1, level: w.level });
    if (!off) off = right ? { dir: { x: 1, y: 0 }, at: { x: x1, y: (b.y0 + b.y1) / 2 } } : left ? { dir: { x: -1, y: 0 }, at: { x: x0, y: (b.y0 + b.y1) / 2 } } : { dir: { x: 0, y: 1 }, at: { x: (b.x0 + b.x1) / 2, y: y1 } };
  }
  return { planes, off };
}

// the Gulf's life, round a hole with sea on it: dolphins rolling offshore, pelicans gliding along the shore in a line,
// people walking the water's edge, and Santa on a jet ski, doing laps
export function gulfLife(h: Hole, floor: number, anim: Anim) {
  const root = new THREE.Group();
  root.name = 'gulflife';
  const rng = makeRng(`gulflife:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const sea = h.water.find((w) => w.look === 'sea');
  const { off } = openWater(h);
  // where a point d feet offshore and a feet along the shore is, in hole coordinates
  const out = (d: number, a: number): V2 => (off ? { x: off.at.x + off.dir.x * d - off.dir.y * a, y: off.at.y + off.dir.y * d + off.dir.x * a } : { x: x1 + d, y: (y0 + y1) / 2 + a });
  // pelicans in a line, gliding along the shore and back, high over everything
  const top = Math.max(heightAt(h, h.tee.x, h.tee.y), heightAt(h, h.cup.x, h.cup.y));
  const flock = Array.from({ length: 5 }, () => pelican(true));
  flock.forEach((p) => root.add(p));
  const span = Math.max(x1 - x0, y1 - y0) + 400;
  const phase = rng.next() * 40;
  anim.push((clock) =>
    flock.forEach((p, i) => {
      const t = ((clock + phase) * 0.012) % 2;
      const k = t < 1 ? t : 2 - t;
      const q = out(30 + i * 5, -span / 2 + span * k - i * 12 * (t < 1 ? 1 : -1));
      p.position.set(q.x, top + 60 + Math.sin(clock * 0.5 + i) * 2, -q.y);
      p.rotation.y = Math.atan2(-(off ? off.dir.x : 1) * (t < 1 ? 1 : -1), 0) + (off && off.dir.y ? Math.PI / 2 : 0);
      p.children.filter((c) => c.name === 'wing').forEach((w, k2) => (w.rotation.x = (k2 ? 1 : -1) * Math.sin(clock * 1.2 + i) * 0.1));
    }),
  );
  if (!sea || !off) return root;
  const level = sea.level;
  // dolphins: a pod of three, rolling up out of the water and back under, cruising along offshore
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Group();
    const body = mesh(new THREE.CapsuleGeometry(1.1, 5, 4, 8), mat('#7d8c96'));
    body.rotation.z = Math.PI / 2;
    d.add(body);
    const fin = mesh(new THREE.ConeGeometry(0.6, 1.6, 4), mat('#6a7a84'));
    fin.position.set(0, 1.4, 0);
    d.add(fin);
    root.add(d);
    const ph = rng.next() * 10 + i * 0.6;
    const lane = 90 + i * 8 + rng.next() * 30;
    anim.push((clock) => {
      const k = ((clock + ph) % 6) / 6;
      const q = out(lane, -300 + (((clock + ph) * 6) % 600));
      d.position.set(q.x, level - 1.5 + Math.sin(k * Math.PI * 2) * 2.4, -q.y);
      d.rotation.z = Math.cos(k * Math.PI * 2) * 0.6;
      d.rotation.y = off.dir.x ? Math.PI / 2 : 0;
    });
  }
  // Santa on a jet ski, doing big laps offshore
  const santa = new THREE.Group();
  santa.add(mesh(new THREE.BoxGeometry(8, 1.6, 3), mat('#d4202a')).translateY(0.6));
  santa.add(mesh(new THREE.CapsuleGeometry(0.9, 1.2, 3, 6), mat('#d4202a')).translateY(2.8));
  santa.add(mesh(new THREE.SphereGeometry(0.9, 8, 6), mat('#ffffff')).translateY(2.6).translateX(0.6));
  santa.add(mesh(new THREE.SphereGeometry(0.5, 6, 5), mat('#e0b48c')).translateY(4.3));
  santa.add(mesh(new THREE.ConeGeometry(0.55, 1.4, 8), mat('#d4202a')).translateY(5.2));
  santa.add(mesh(new THREE.BoxGeometry(2, 1.4, 1.6), mat('#7a4a2a')).translateY(2.2).translateX(-2.2));
  const wake = mesh(new THREE.PlaneGeometry(14, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }), false);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-10, 0.1, 0);
  santa.add(wake);
  root.add(santa);
  anim.push((clock) => {
    const a = clock * 0.18;
    const q = out(200 + Math.cos(a) * 80, Math.sin(a) * 200);
    santa.position.set(q.x, level + 0.3 + Math.sin(clock * 3) * 0.2, -q.y);
    const q2 = out(200 + Math.cos(a + 0.05) * 80, Math.sin(a + 0.05) * 200);
    santa.rotation.y = Math.atan2(-(q2.y - q.y), q2.x - q.x);
  });
  // people walking the water's edge, up and back, where the grounds run down to the sea
  const ys = sea.poly.map((q) => q.y);
  if (off.dir.x && Math.min(...ys) < y0 + 14 && Math.max(...ys) > y1 - 14) {
    const walkers = [person('#ff7ad9', '#e0b48c'), person('#3b8bff', '#8a5a3a'), person('#ffd23b', '#e8c4a0')];
    walkers.forEach((w) => root.add(w));
    const xs = sea.poly.map((q) => q.x);
    const edge = off.dir.x > 0 ? Math.min(...xs) - 8 : Math.max(...xs) + 8;
    anim.push((clock) =>
      walkers.forEach((w, i) => {
        const t = (clock * 0.005 + i * 0.3) % 2;
        const k = t < 1 ? t : 2 - t;
        const y = y0 + 40 + (y1 - y0 - 80) * k;
        const x = edge - off.dir.x * i * 3;
        w.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
        w.rotation.y = t < 1 ? Math.PI / 2 : -Math.PI / 2;
      }),
    );
  }
  return root;
}
