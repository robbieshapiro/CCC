// Izu's trees (Jan 10): cherry trees in early blossom, black pines bent by the wind, tall cedars, and bamboo. Each kind is
// a trunk and a few clumps of leaves, worked out once in a handful of shapes. In play a tree is one mesh (its clumps
// become leaves in the realistic look: hd/nature.ts); a wood of them beyond the grounds is two or three draws in all.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../seed';
import { mat, mesh } from '../props';
import { part, pohutukawaGrove } from './aotearoa';

export type Kind = 'sakura' | 'matsu' | 'sugi' | 'bamboo';
type Clump = { at: [number, number, number]; w: number; h: number; color: string; pale?: boolean };
type Shape = { tall: number; wood: THREE.BufferGeometry; clumps: Clump[] };

const BARK: Record<Kind, string> = { sakura: '#4a3632', matsu: '#4d3c30', sugi: '#6a4433', bamboo: '#7fa046' };
const UP = new THREE.Vector3(0, 1, 0);
// a limb from one point to another
function limb(a: [number, number, number], b: [number, number, number], r0: number, r1: number, color: string) {
  const p = new THREE.Vector3(...a);
  const q = new THREE.Vector3(...b);
  const m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, q.clone().sub(p).normalize()), new THREE.Vector3(1, 1, 1));
  return part(new THREE.CylinderGeometry(r1, r0, p.distanceTo(q), 6), color, m);
}

function make(kind: Kind, v: number): Shape {
  const rng = makeRng(`izu:${kind}:${v}`);
  const bark = BARK[kind];
  const wood: THREE.BufferGeometry[] = [];
  const clumps: Clump[] = [];
  if (kind === 'sakura') {
    // a short dark trunk, arms held out wide, and a low cloud of pink
    const pink = ['#f0b3c6', '#f5c6d4', '#e99db6', '#f8d6df'];
    wood.push(limb([0, -0.5, 0], [0.4, 7, 0.2], 1, 0.7, bark));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rng.next() * 0.6;
      const out = 5 + rng.next() * 1.6;
      const y = 11.5 + rng.next() * 2.4;
      wood.push(limb([0.4, 6.4, 0.2], [Math.cos(a) * out, y, Math.sin(a) * out], 0.5, 0.18, bark));
      clumps.push({ at: [Math.cos(a) * out, y + 1, Math.sin(a) * out], w: 3 + rng.next() * 0.9, h: 2.2, color: pink[(i + v) % 4], pale: true });
      clumps.push({ at: [Math.cos(a + 0.6) * out * 0.55, y + 3, Math.sin(a + 0.6) * out * 0.55], w: 3, h: 2.2, color: pink[(i + v + 1) % 4], pale: true });
    }
    return { tall: 19, wood: mergeGeometries(wood), clumps };
  }
  if (kind === 'matsu') {
    // a leaning, crooked trunk, and flat pads of needles stepping up it
    const green = ['#2f4d2c', '#3a5c33', '#284427'];
    const lean = 2 + rng.next() * 2.5;
    const mid: [number, number, number] = [lean, 9, rng.next() * 2 - 1];
    const top: [number, number, number] = [lean * 0.3, 21, rng.next() * 3 - 1.5];
    wood.push(limb([0, -0.5, 0], mid, 1.1, 0.8, bark), limb(mid, top, 0.8, 0.3, bark));
    const pads: [number, number, number, number][] = [[-5.5, 12, 1.5, 3.6], [6.5, 14, -1, 3.8], [-3, 17, -4, 3.4], [3.5, 18.5, 3, 3.2], [0.5, 22, 0, 3.6]];
    pads.forEach(([x, y, z, w], i) => {
      wood.push(limb([lean * 0.6, y - 2, 0], [x, y - 0.6, z], 0.35, 0.15, bark));
      for (const d of [-1.7, 1.7]) clumps.push({ at: [x + d, y + rng.next() * 0.6, z + d * 0.5], w, h: 1.3, color: green[(i + v) % 3] });
    });
    return { tall: 24, wood: mergeGeometries(wood), clumps };
  }
  if (kind === 'sugi') {
    // a straight red trunk going up for ever, and a narrow dark spire
    const green = ['#2c4a30', '#365639', '#26402b'];
    wood.push(limb([0, -0.5, 0], [0, 44, 0], 1.2, 0.3, bark));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const w = 5 - i * 0.42;
      clumps.push({ at: [Math.cos(a) * w * 0.35, 15 + i * 3.8, Math.sin(a) * w * 0.35], w, h: 3.2, color: green[(i + v) % 3] });
    }
    return { tall: 49, wood: mergeGeometries(wood), clumps };
  }
  // bamboo: a clump of slim culms, ringed and leaning a little apart, feathery at the top
  const green = ['#8fb04e', '#a3bf5c', '#7c9c42'];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + rng.next();
    const r = 1 + rng.next() * 3.4;
    const foot: [number, number, number] = [Math.cos(a) * r, -0.5, Math.sin(a) * r];
    const tip: [number, number, number] = [Math.cos(a) * r * 1.5, 34 + rng.next() * 4, Math.sin(a) * r * 1.5];
    const c = ['#86a84a', '#97b557', '#6f8f3c'][i % 3];
    wood.push(limb(foot, tip, 0.3, 0.16, c));
    for (let k = 1; k < 7; k++) {
      const t = k / 7;
      wood.push(part(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 6), '#d5dfae', new THREE.Matrix4().makeTranslation(foot[0] + (tip[0] - foot[0]) * t, 34 * t, foot[2] + (tip[2] - foot[2]) * t)));
    }
    clumps.push({ at: [tip[0], 31 + rng.next() * 3, tip[2]], w: 2.6, h: 3.4, color: green[i % 3] });
    clumps.push({ at: [tip[0] * 0.9, 23 + rng.next() * 4, tip[2] * 0.9], w: 2, h: 2.6, color: green[(i + 1) % 3] });
  }
  return { tall: 37, wood: mergeGeometries(wood), clumps };
}

const SHAPES = 5;
const shapes = new Map<string, { s: Shape; geo: THREE.BufferGeometry }>();
function shapeOf(kind: Kind, seed: number) {
  const v = Math.abs(Math.round(seed)) % SHAPES;
  const key = `${kind}${v}`;
  let hit = shapes.get(key);
  if (!hit) {
    const s = make(kind, v);
    // as drawn without the realistic look: plain balls for the clumps, painted on with the wood
    const balls = s.clumps.map((c) => part(new THREE.IcosahedronGeometry(1, 1), c.color, new THREE.Matrix4().makeScale(c.w, c.h, c.w).setPosition(...c.at)));
    const geo = mergeGeometries([s.wood.clone(), ...balls]);
    geo.userData.crown = { clumps: s.clumps, wood: s.wood };
    shapes.set(key, (hit = { s, geo }));
  }
  return hit;
}
const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });

// one tree, `hgt` ft tall
export function tree(kind: Kind, hgt: number, seed: number) {
  const { s, geo } = shapeOf(kind, seed);
  const g = new THREE.Group();
  const o = mesh(geo, PAINT);
  o.scale.setScalar(hgt / s.tall);
  o.rotation.y = seed;
  g.add(o);
  return g;
}

// the same tree as loose pieces, for a wood (pohutukawaGrove wants one trunk and balls of one size, scaled)
export function loose(kind: Kind, seed = 0) {
  const { s } = shapeOf(kind, seed);
  const g = new THREE.Group();
  const bark = mat(BARK[kind]);
  if (kind === 'bamboo') for (let i = 0; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.25, 0.4, 34, 5), bark).translateX(Math.cos(i * 1.7) * 3).translateY(17).translateZ(Math.sin(i * 1.7) * 3));
  else g.add(mesh(new THREE.CylinderGeometry(0.4, 1, s.tall * 0.75, 6), bark).translateY(s.tall * 0.36));
  for (const c of s.clumps) {
    const b = mesh(new THREE.IcosahedronGeometry(4.3, 0), mat(c.color));
    b.scale.set(c.w / 4.3, c.h / 4.3, c.w / 4.3).multiplyScalar(1.12);
    b.position.set(...c.at);
    g.add(b);
  }
  return g;
}

// a wood of one kind: [x, height, z, size]
export function wood(kind: Kind, at: [number, number, number, number][], seed = 0) {
  const g = pohutukawaGrove(at, loose(kind, seed));
  if (kind === 'sakura') g.children.forEach((o) => (o as THREE.Mesh).geometry.type === 'IcosahedronGeometry' && (o.userData.hd = 'blossom'));
  return g;
}
