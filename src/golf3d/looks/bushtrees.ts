// The bushveld's trees and rock (Jan 3): umbrella thorns with their flat tops, baobabs, thorn scrub, red termite mounds
// and the round granite of the koppies. Leaves are simple balls: the realistic look (hd/nature.ts) makes them foliage.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import { mat, mesh } from '../props';

const LIMB = '#6e5a48';
// (radius 4, so the realistic look gives each clump its full head of leaves; clump() sizes it in feet)
const LEAVES = new THREE.IcosahedronGeometry(4, 0);
const clump = (o: THREE.Object3D, x: number, y: number, z: number) => o.scale.set(x / 4, y / 4, z / 4);
const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, c = LIMB) => {
  const o = mesh(new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 7), mat(c));
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return o;
};

// an umbrella thorn: a leaning trunk that forks low into bare arms, under a wide flat top
export function acacia(hgt = 28, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`acacia:${seed}`);
  const lean = (rng.next() - 0.5) * 0.22 * hgt;
  const fork = new THREE.Vector3(lean * 0.5, hgt * (0.34 + rng.next() * 0.12), (rng.next() - 0.5) * 2);
  g.add(limb(new THREE.Vector3(0, -0.4, 0), fork, hgt * 0.036, hgt * 0.026));
  const leaf = [mat('#6f7f36'), mat('#7f8c40'), mat('#62742f')];
  const wide = hgt * (0.4 + rng.next() * 0.1);
  const arms = 4 + (seed % 2);
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2 + rng.next() * 0.7;
    const r = wide * (0.5 + rng.next() * 0.3);
    const top = new THREE.Vector3(fork.x + Math.cos(a) * r, hgt * (0.84 + rng.next() * 0.08), fork.z + Math.sin(a) * r);
    g.add(limb(fork, top, hgt * 0.018, hgt * 0.008));
    const c = mesh(LEAVES, leaf[i % 3]);
    clump(c, wide * 0.58, hgt * 0.075, wide * 0.52);
    c.position.copy(top).add(new THREE.Vector3(0, hgt * 0.03, 0));
    c.rotation.y = a;
    g.add(c);
  }
  const mid = mesh(LEAVES, leaf[seed % 3]);
  clump(mid, wide * 0.62, hgt * 0.08, wide * 0.6);
  mid.position.set(fork.x, hgt * 0.94, fork.z);
  g.add(mid);
  return g;
}

// a baobab: the upside-down tree, a vast swollen trunk and a crown like roots, with little tufts of leaf
export function baobab(hgt = 36, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`baobab:${seed}`);
  const bark = '#9b8878';
  const r = hgt * 0.17;
  const pts = [[1.25, 0], [1.08, 0.06], [1, 0.2], [1.02, 0.38], [0.86, 0.54], [0.6, 0.64], [0.2, 0.68]].map(([k, y]) => new THREE.Vector2(r * k, hgt * y));
  const trunk = mesh(new THREE.LatheGeometry(pts, 18), mat(bark));
  // folds down the bark
  const p = trunk.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + Math.sin(a * 5 + seed) * 0.07 + Math.sin(a * 9 + seed * 2) * 0.04;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  trunk.geometry.computeVertexNormals();
  g.add(trunk);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rng.next() * 0.5;
    const from = new THREE.Vector3(Math.cos(a) * r * 0.5, hgt * 0.58, Math.sin(a) * r * 0.5);
    const elbow = new THREE.Vector3(Math.cos(a) * r * (1.5 + rng.next() * 0.5), hgt * (0.72 + rng.next() * 0.08), Math.sin(a) * r * (1.5 + rng.next() * 0.5));
    g.add(limb(from, elbow, r * 0.3, r * 0.15, bark));
    for (const t of [-0.5, 0.45]) {
      const end = new THREE.Vector3(elbow.x + Math.cos(a + t) * r * 0.9, elbow.y + hgt * (0.1 + rng.next() * 0.09), elbow.z + Math.sin(a + t) * r * 0.9);
      g.add(limb(elbow, end, r * 0.14, r * 0.05, bark));
      const c = mesh(LEAVES, mat(i % 2 ? '#7c8c42' : '#6c7c38'));
      clump(c, hgt * 0.075, hgt * 0.045, hgt * 0.075);
      c.position.copy(end);
      g.add(c);
    }
  }
  return g;
}

// thorn scrub: a low grey-green tangle
export function thornbush(k = 1, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`thorn:${seed}`);
  const leaf = [mat('#8a8a4c'), mat('#7a7c40'), mat('#9a9458')];
  for (let i = 0; i < 3; i++) {
    const c = mesh(LEAVES, leaf[(i + seed) % 3]);
    clump(c, (1.5 + rng.next() * 0.7) * k, (1 + rng.next() * 0.5) * k, (1.5 + rng.next() * 0.7) * k);
    c.position.set((rng.next() - 0.5) * 2.4 * k, 1.1 * k, (rng.next() - 0.5) * 2.4 * k);
    g.add(c);
  }
  return g;
}

// a termite mound: a lumpy spire of baked red earth
export function termite(hgt = 8, seed = 0) {
  const pts = [[0.42, 0], [0.33, 0.14], [0.27, 0.34], [0.2, 0.6], [0.13, 0.82], [0.02, 1]].map(([r, y]) => new THREE.Vector2(r * hgt, y * hgt));
  const o = mesh(new THREE.LatheGeometry(pts, 12), mat('#a8593a', { rough: 1 }));
  const p = o.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + Math.sin(a * 3 + seed + p.getY(i)) * 0.16 + Math.sin(a * 7 + p.getY(i) * 1.7) * 0.07;
    p.setXYZ(i, p.getX(i) * k + p.getY(i) * 0.05 * Math.sin(seed), p.getY(i), p.getZ(i) * k);
  }
  o.geometry.computeVertexNormals();
  const g = new THREE.Group();
  g.add(o);
  return g;
}

const GRANITE = ['#a88a6e', '#b3957a', '#987c64', '#bda287'];
// a koppie's boulders: round weathered granite in a heap
export function koppie(hgt: number, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`koppie:${seed}`);
  const n = 2 + Math.floor(rng.next() * 3);
  for (let i = 0; i < n; i++) {
    const s = hgt * (i === 0 ? 0.62 : 0.26 + rng.next() * 0.18);
    const b = mesh(new THREE.DodecahedronGeometry(1, 0), mat(GRANITE[(i + seed + 40) % 4]));
    b.scale.set(s * (1.05 + rng.next() * 0.3), s * 0.86, s * (0.95 + rng.next() * 0.3));
    const a = rng.next() * Math.PI * 2;
    b.position.set(i ? Math.cos(a) * hgt * 0.62 : 0, s * 0.6, i ? Math.sin(a) * hgt * 0.62 : 0);
    b.rotation.y = rng.next() * 6;
    g.add(b);
  }
  return g;
}
