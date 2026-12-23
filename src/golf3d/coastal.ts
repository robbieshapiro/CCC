// The Pacific Bluffs: the California coast at golden hour. Sandstone cliffs over a blue-green Pacific, Monterey
// cypress bent by the wind, ice plant in pink flower along the cliff tops, white surf on the rocks below, sea stacks
// offshore and a lighthouse on the last point. The sky and light are in engine.ts; scene.ts calls in here for the
// props, the surf, and for what lies beyond the course.
import * as THREE from 'three';
import { makeRng } from '../seed';
import { mat, mesh } from './props';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, inPoly, levelOf, surfaceAt } from './terrain';
import type { Decor, Hole, Surface, Water } from './types';

export const COASTAL_SURFACE: Partial<Record<Surface, string>> = {
  green: '#58a556',
  fairway: '#74b752', // kikuyu, lush from the sea fog
  fringe: '#62a048',
  rough: '#9db05c', // coastal grass going gold at the tips
  path: '#cdb58f', // decomposed granite
  sand: '#efe2bf', // pale beach sand
  rock: '#a98a66', // sandstone
  wood: '#8a6b4d',
};
// steep cliff faces: warm sandstone, not grey scree
export const SANDSTONE = new THREE.Color('#b39270');
// the sea itself: deep blue-green out past the rocks
export const PACIFIC = '#1d6b86';
export const PACIFIC_BED = new THREE.Color('#2f7f88');

const CYPRESS_DARK = '#2c4a2b';
const CYPRESS_LIGHT = '#3d6237';
const CYPRESS_BARK = new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 0.95 });
const CYPRESS_FOLIAGE = new THREE.MeshStandardMaterial({ color: CYPRESS_DARK, roughness: 0.95, flatShading: true });
const CYPRESS_TOPS = new THREE.MeshStandardMaterial({ color: CYPRESS_LIGHT, roughness: 0.95, flatShading: true });

// Two trees, built the same way: a trunk of tapered pieces joined with knuckles (so the bends don't show seams) and
// foliage of closed, flattened clumps, merged into three meshes (bark, shade, sunlit tops) so a hillside stays cheap.
const UP = new THREE.Vector3(0, 1, 0);
type Parts = { bark: THREE.BufferGeometry[]; shade: THREE.BufferGeometry[]; lit: THREE.BufferGeometry[]; clumps: { at: [number, number, number]; w: number; h: number }[] };
const limbTo = (parts: Parts, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) => {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  parts.bark.push(g);
  // a knuckle at the joint, so a bend reads as one trunk
  parts.bark.push(new THREE.SphereGeometry(r1 * 1.05, 6, 4).translate(b.x, b.y, b.z));
};
// a clump of foliage: an irregular, flattened ball, darker underneath and lit on top
const clump = (parts: Parts, at: THREE.Vector3, w: number, h: number, rng: { next(): number }) => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const k = 0.82 + rng.next() * 0.36;
    pos.setXYZ(i, pos.getX(i) * w * k, pos.getY(i) * h * k, pos.getZ(i) * w * (0.85 + rng.next() * 0.3));
  }
  g.computeVertexNormals();
  parts.clumps.push({ at: [at.x, at.y + h * 0.15, at.z], w, h });
  parts.shade.push(g.clone().translate(at.x, at.y, at.z));
  // the sunlit top: a smaller cap a little higher
  parts.lit.push(g.scale(0.78, 0.7, 0.78).translate(at.x + w * 0.08, at.y + h * 0.42, at.z));
};
const assemble = (parts: Parts, bark: THREE.Material, shade: THREE.Material, lit: THREE.Material) => {
  const g = new THREE.Group();
  for (const [list, m] of [[parts.bark, bark], [parts.shade, shade], [parts.lit, lit]] as const) {
    const geo = mergeGeometries(list.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    list.forEach((p) => p.dispose());
    const out = new THREE.Mesh(geo, m);
    out.castShadow = true;
    out.receiveShadow = true;
    // for the realistic look (hd/nature.ts): where the leaves go, and which piece they replace
    if (list === parts.shade) geo.userData.crown = { clumps: parts.clumps.map((c) => ({ ...c, color: '#' + (lit as THREE.MeshStandardMaterial).color.clone().lerp((shade as THREE.MeshStandardMaterial).color, 0.5).getHexString() })), wood: null };
    if (list === parts.lit) out.userData.hd = 'drop';
    g.add(out);
  }
  return g;
};

// A Monterey cypress: a stout trunk leaning away from the sea, splitting into a few big limbs, and over them a wide,
// flat-topped crown in layered shelves, swept downwind (+x) by the wind off the Pacific.
export function montereyCypress(scale = 1, seed = 0) {
  const rng = makeRng(`cypress:${seed}`);
  const parts: Parts = { bark: [], shade: [], lit: [], clumps: [] };
  const lean = 0.2 + rng.next() * 0.25;
  let at = new THREE.Vector3();
  let r = 0.95;
  for (let i = 0; i < 3; i++) {
    const tilt = lean * (0.7 + i * 0.5);
    const next = at.clone().add(new THREE.Vector3(Math.sin(tilt), Math.cos(tilt), (rng.next() - 0.5) * 0.3).multiplyScalar(2.6 - i * 0.4));
    limbTo(parts, at, next, r, r * 0.82);
    at = next;
    r *= 0.82;
  }
  // big limbs out to the shelves of the crown
  const limbs = 4 + Math.floor(rng.next() * 3);
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * Math.PI * 2 + rng.next() * 0.7;
    const reach = 3 + rng.next() * 4 + Math.max(0, Math.cos(a)) * 3;
    const end = at.clone().add(new THREE.Vector3(Math.cos(a) * reach + 1.5, 0.6 + rng.next() * 2.2, Math.sin(a) * reach * 0.8));
    limbTo(parts, at, end, r * 0.6, r * 0.28);
    clump(parts, end.clone().add(new THREE.Vector3(0, 0.5, 0)), 3 + rng.next() * 1.5, 1.1 + rng.next() * 0.4, rng);
  }
  // the flat top of the crown, and a lower shelf on the downwind side
  clump(parts, at.clone().add(new THREE.Vector3(2.2, 2.4, 0)), 6.2, 1.5, rng);
  clump(parts, at.clone().add(new THREE.Vector3(5, 0.6, (rng.next() - 0.5) * 3)), 4, 1.2, rng);
  const g = assemble(parts, CYPRESS_BARK, CYPRESS_FOLIAGE, CYPRESS_TOPS);
  g.scale.setScalar(scale);
  g.rotation.y = rng.next() * 0.6 - 0.3;
  return g;
}

// A Torrey pine: the rare pine of the San Diego bluffs. A thick, twisting trunk that splits into a few long, crooked
// limbs reaching out sideways, each ending in a dense, rounded tuft of long grey-green needles: an open, irregular
// crown you can see the sky through, never a cone.
const PINE_BARK = new THREE.MeshStandardMaterial({ color: '#6b5444', roughness: 0.95 });
const PINE_NEEDLES = new THREE.MeshStandardMaterial({ color: '#3f5b3e', roughness: 0.9, flatShading: true });
const PINE_TIPS = new THREE.MeshStandardMaterial({ color: '#61805a', roughness: 0.9, flatShading: true });
export function torreyPine(scale = 1, seed = 0) {
  const rng = makeRng(`torrey:${seed}`);
  const parts: Parts = { bark: [], shade: [], lit: [], clumps: [] };
  // the trunk: three bends, leaning with the wind
  const lean = new THREE.Vector3(0.3 + rng.next() * 0.3, 1, (rng.next() - 0.5) * 0.4);
  let at = new THREE.Vector3();
  let r = 1;
  const tall = 0.8 + rng.next() * 0.5;
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Vector3(lean.x * (0.3 + rng.next() * 0.5) * (i % 2 ? -0.5 : 1), 1, lean.z + (rng.next() - 0.5) * 0.4)
      .normalize()
      .multiplyScalar((3 + rng.next() * 1.2) * tall);
    const next = at.clone().add(step);
    limbTo(parts, at, next, r, r * 0.8);
    at = next;
    r *= 0.8;
  }
  // the crown: three to five crooked limbs, each with a tuft at its end and one partway along
  const n = 3 + Math.floor(rng.next() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.next() * 0.9;
    const reach = 4 + rng.next() * 4 + Math.max(0, Math.cos(a)) * 3;
    const out = new THREE.Vector3(Math.cos(a), 0.45 + rng.next() * 0.5, Math.sin(a)).normalize();
    const mid = at.clone().add(out.clone().multiplyScalar(reach * 0.55)).add(new THREE.Vector3(0, -0.4, 0));
    const end = mid.clone().add(out.clone().applyAxisAngle(UP, (rng.next() - 0.5) * 0.8).add(new THREE.Vector3(0, 0.5, 0)).normalize().multiplyScalar(reach * 0.5));
    limbTo(parts, at, mid, r * 0.7, r * 0.45);
    limbTo(parts, mid, end, r * 0.45, r * 0.22);
    clump(parts, end.clone().add(new THREE.Vector3(0, 0.8, 0)), 2.2 + rng.next() * 0.9, 1.4 + rng.next() * 0.4, rng);
    if (rng.next() < 0.6) clump(parts, mid.clone().add(new THREE.Vector3(0, 0.9, 0)), 1.5 + rng.next() * 0.6, 1 + rng.next() * 0.3, rng);
  }
  // a tuft over the top of the trunk
  clump(parts, at.clone().add(new THREE.Vector3(0, 1.4, 0)), 2.6, 1.6, rng);
  const g = assemble(parts, PINE_BARK, PINE_NEEDLES, PINE_TIPS);
  g.scale.setScalar(scale);
  g.rotation.y = rng.next() * Math.PI * 2;
  return g;
}

// Chaparral: the coastal sage scrub that covers the canyon sides, low grey-green and olive clumps, a few in flower.
// All of a hole's scrub is one instanced mesh.
export function chaparral(spots: { x: number; y: number; z: number; s: number }[], seed = 0) {
  const rng = makeRng(`chaparral:${seed}`);
  // sage green and grey-green, with the odd buckwheat gone rusty
  const colors = ['#6f8452', '#7f9160', '#5f7448', '#8c9a6c', '#73865a', '#9c8a5a'];
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1 }), spots.length * 3);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  let i = 0;
  for (const p of spots)
    for (let k = 0; k < 3; k++) {
      const s = p.s * (0.7 + rng.next() * 0.6);
      q.setFromEuler(new THREE.Euler(0, rng.next() * 6, 0));
      m.compose(new THREE.Vector3(p.x + (rng.next() - 0.5) * 2.2 * p.s, p.z + s * 0.35, -(p.y + (rng.next() - 0.5) * 2.2 * p.s)), q, new THREE.Vector3(s * 1.1, s * 0.75, s * 1.05));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(colors[Math.floor(rng.next() * colors.length)]));
      i++;
    }
  mesh.count = i;
  mesh.receiveShadow = true;
  return mesh;
}

// A paraglider riding the updraft along the cliffs: a bright arched wing and a pilot hanging below, circling slowly
export function paraglider(anim: ((clock: number, dt: number) => void)[], centre: THREE.Vector3, radius: number, seed = 0) {
  const g = new THREE.Group();
  const colors = ['#e2543d', '#f2b134', '#2f7fbf', '#7a4bb3', '#2fa37a'];
  const wing = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 2.6, 16, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ color: colors[seed % colors.length], side: THREE.DoubleSide, roughness: 0.6 }));
  wing.rotation.z = Math.PI / 2;
  wing.rotation.y = Math.PI / 2;
  wing.position.y = 9;
  g.add(wing);
  const pilot = mesh(new THREE.CapsuleGeometry(0.35, 1, 3, 6), mat('#2b2b2b'), false);
  pilot.position.y = 0.6;
  g.add(pilot);
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(-5, 8.5, 0), new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(5, 8.5, 0)]),
    new THREE.LineBasicMaterial({ color: '#dddddd', transparent: true, opacity: 0.6 }),
  );
  g.add(lines);
  const phase = seed * 1.7;
  anim.push((clock) => {
    const a = clock * 0.04 + phase;
    g.position.set(centre.x + Math.cos(a) * radius, centre.y + Math.sin(clock * 0.15 + phase) * 6, centre.z + Math.sin(a) * radius);
    g.rotation.y = -a;
    g.rotation.z = 0.18;
  });
  return g;
}

// Ice plant: a low mat of fleshy green, thick with magenta flowers, spilling over the cliff edge
function icePlant(scale = 1, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`iceplant:${seed}`);
  const base = new THREE.Mesh(new THREE.CircleGeometry(4 * scale, 18), new THREE.MeshStandardMaterial({ color: '#5f8a3a', roughness: 0.8 }));
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.12;
  base.receiveShadow = true;
  g.add(base);
  const n = Math.round(46 * scale * scale);
  const bloom = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: '#e0418f', roughness: 0.6 }), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = rng.next() * Math.PI * 2;
    const r = Math.sqrt(rng.next()) * 3.8 * scale;
    m.makeTranslation(Math.cos(a) * r, 0.3, Math.sin(a) * r);
    bloom.setMatrixAt(i, m);
  }
  g.add(bloom);
  return g;
}


// California poppies: a drift of orange cups on grey-green leaves, the state flower on the cliff tops
function poppies(scale = 1, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`poppy:${seed}`);
  const leaves = new THREE.Mesh(new THREE.CircleGeometry(5 * scale, 16), new THREE.MeshStandardMaterial({ color: '#7f9a62', roughness: 0.9 }));
  leaves.rotation.x = -Math.PI / 2;
  leaves.position.y = 0.1;
  leaves.receiveShadow = true;
  g.add(leaves);
  const n = Math.round(60 * scale * scale);
  const bloom = new THREE.InstancedMesh(new THREE.ConeGeometry(0.3, 0.35, 6, 1, true).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#f28a1c', roughness: 0.55, side: THREE.DoubleSide }), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = rng.next() * Math.PI * 2;
    const r = Math.sqrt(rng.next()) * 4.8 * scale;
    m.makeTranslation(Math.cos(a) * r, 0.45 + rng.next() * 0.3, Math.sin(a) * r);
    bloom.setMatrixAt(i, m);
  }
  g.add(bloom);
  return g;
}

// A concrete arch bridge carrying the coast road over a canyon, as on Highway 1 down the Big Sur coast. Along +x.
// size: [span, deck height above the decor's ground, deck width]. Scenery: a ball flies under it.
function archBridge(size: [number, number, number] = [120, 40, 8]) {
  const [span, high, wide] = size;
  const g = new THREE.Group();
  const concrete = mat('#d8d2c4', { rough: 0.8 });
  // the deck and its rails
  g.add(mesh(new THREE.BoxGeometry(span, 1.6, wide), concrete).translateY(high));
  for (const z of [-wide / 2, wide / 2]) g.add(mesh(new THREE.BoxGeometry(span, 1.2, 0.4), concrete).translateY(high + 1.4).translateZ(z));
  // the arch: a curve of short blocks, and the spandrel columns up to the deck
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (t - 0.5) * span * 0.8;
    const y = Math.sin(t * Math.PI) * high * 0.82;
    const b = mesh(new THREE.BoxGeometry((span * 0.8) / n + 1, 2.4, wide * 0.8), concrete);
    b.position.set(x, y, 0);
    // along the curve: its slope there
    b.rotation.z = Math.atan2(high * 0.82 * Math.PI * Math.cos(t * Math.PI), span * 0.8);
    g.add(b);
    if (i % 2 === 0 && i > 0 && i < n) g.add(mesh(new THREE.BoxGeometry(1.2, high - y, wide * 0.7), concrete).translateX(x).translateY((high + y) / 2));
  }
  // the piers at each end, down to the canyon sides
  for (const x of [-span * 0.42, span * 0.42]) g.add(mesh(new THREE.BoxGeometry(4, high, wide * 0.9), concrete).translateX(x).translateY(high / 2));
  // one vintage roadster stopped on the bridge for the view, in Pacific blue
  const car = new THREE.Group();
  car.add(mesh(new THREE.BoxGeometry(5, 1.2, 2.2), mat('#2f6f9a', { rough: 0.4 })).translateY(0.9));
  car.add(mesh(new THREE.BoxGeometry(2.4, 0.9, 2), mat('#e9e4d8', { rough: 0.4 })).translateY(1.9).translateX(-0.4));
  car.position.set(span * 0.2, high + 0.8, -wide / 4);
  g.add(car);
  return g;
}

// The starter's hut: a little Craftsman bungalow in brown shingle, white trim and a low gabled roof with a deep porch
function craftsman() {
  const g = new THREE.Group();
  const shingle = mat('#7a5a3e', { rough: 0.9 });
  const trim = mat('#efe9dc', { rough: 0.6 });
  g.add(mesh(new THREE.BoxGeometry(14, 0.8, 12), mat('#a89a86')).translateY(0.4));
  g.add(mesh(new THREE.BoxGeometry(12, 6, 8), shingle).translateY(3.8).translateZ(-1.5));
  // the porch posts, tapered as Craftsman columns are
  for (const x of [-5.4, -1.8, 1.8, 5.4]) g.add(mesh(new THREE.CylinderGeometry(0.35, 0.55, 5.4, 6), trim).translateX(x).translateY(3.5).translateZ(4.4));
  // the roof: two low slopes with wide eaves
  for (const s of [-1, 1]) {
    const r = mesh(new THREE.BoxGeometry(15.5, 0.5, 8.4), mat('#5b4a3c', { rough: 0.85 }));
    r.position.set(0, 8.1, s * 3.6 - 0.3);
    r.rotation.x = s * 0.32;
    g.add(r);
  }
  // windows, glowing a little in the low sun
  for (const x of [-3.5, 3.5]) g.add(mesh(new THREE.BoxGeometry(2.4, 1.8, 0.2), mat('#f6d39a', { emissive: '#6b4a1a' })).translateX(x).translateY(4.2).translateZ(2.6));
  return g;
}

// The lighthouse: a white tower with a red band, a black gallery and lantern, and a light that turns
export function lighthouse(anim?: ((clock: number, dt: number) => void)[]) {
  const g = new THREE.Group();
  const white = mat('#f4f1ea', { rough: 0.55 });
  g.add(mesh(new THREE.CylinderGeometry(7, 8, 3, 18), mat('#cfc6b6')).translateY(1.5));
  g.add(mesh(new THREE.CylinderGeometry(3.6, 5.2, 40, 18), white).translateY(23));
  g.add(mesh(new THREE.CylinderGeometry(4.15, 4.45, 5, 18), mat('#b5322a', { rough: 0.5 })).translateY(27));
  g.add(mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.7, 18), mat('#22252a')).translateY(43.3));
  // the gallery rail
  const rail = mesh(new THREE.TorusGeometry(4.7, 0.12, 4, 24), mat('#22252a'));
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 45;
  g.add(rail);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 3.6, 12), new THREE.MeshStandardMaterial({ color: '#fff6d2', emissive: '#ffd77a', emissiveIntensity: 1.2, roughness: 0.2 }));
  glass.position.y = 45.6;
  g.add(glass);
  g.add(mesh(new THREE.ConeGeometry(3.3, 3.4, 12), mat('#22252a')).translateY(49.1));
  g.add(mesh(new THREE.SphereGeometry(0.5, 8, 6), mat('#22252a')).translateY(51));
  // the keeper's cottage at the foot
  const cot = new THREE.Group();
  cot.add(mesh(new THREE.BoxGeometry(14, 8, 10), white).translateY(4));
  const roof = mesh(new THREE.ConeGeometry(10.5, 5, 4), mat('#b5322a'));
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.75;
  roof.position.y = 10.5;
  cot.add(roof);
  cot.position.set(13, 0, 4);
  g.add(cot);
  // the beam: two soft cones of light sweeping round
  if (anim) {
    const beamMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });
    const beam = new THREE.Group();
    for (const s of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 80, 16, 1, true), beamMat);
      cone.rotation.z = (s * Math.PI) / 2;
      cone.position.x = s * 40;
      beam.add(cone);
    }
    beam.position.y = 45.6;
    g.add(beam);
    anim.push((clock) => (beam.rotation.y = clock * 0.6));
  }
  return g;
}

// a sailboat far out on the water, a white sail on a dark hull
function sailboat(seed = 0) {
  const g = new THREE.Group();
  const hull = mesh(new THREE.BoxGeometry(3, 1.2, 12), mat('#1f2a36'), false);
  hull.position.y = 0.6;
  g.add(hull);
  const sail = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.2, -4), new THREE.Vector3(0, 16, -0.5), new THREE.Vector3(0, 1.2, 4)]),
    new THREE.MeshBasicMaterial({ color: '#f7f3e8', side: THREE.DoubleSide }),
  );
  g.add(sail);
  g.rotation.y = seed;
  return g;
}

// sea lions hauled out on a rock: sleek brown bodies, heads up, flippers out, one of them barking now and then
function seaLions(anim: ((clock: number, dt: number) => void)[], seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`sealions:${seed}`);
  const skin = [mat('#4a3a2c', { rough: 0.35 }), mat('#5b4634', { rough: 0.35 }), mat('#3b2f26', { rough: 0.35 })];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Group();
    const m = skin[i % 3];
    const body = mesh(new THREE.CapsuleGeometry(0.75, 2.6, 4, 10), m);
    body.rotation.z = Math.PI / 2 - 0.25;
    body.position.set(0, 0.8, 0);
    s.add(body);
    const head = new THREE.Group();
    head.add(mesh(new THREE.SphereGeometry(0.45, 10, 8), m));
    const snout = mesh(new THREE.SphereGeometry(0.24, 8, 6), m);
    snout.position.set(0.42, -0.06, 0);
    head.add(snout);
    head.position.set(1.95, 1.75, 0);
    s.add(head);
    for (const side of [-1, 1]) {
      const flip = mesh(new THREE.BoxGeometry(0.9, 0.08, 0.5), m);
      flip.position.set(0.7, 0.25, side * 0.75);
      flip.rotation.y = side * 0.5;
      s.add(flip);
    }
    s.position.set((i - 1) * 2.6 + rng.next(), 0, (rng.next() - 0.5) * 3);
    s.rotation.y = rng.next() * Math.PI * 2;
    g.add(s);
    const phase = rng.next() * 9;
    anim.push((clock) => {
      const t = (clock + phase) % 9;
      head.rotation.z = t < 1.2 ? Math.sin(t * Math.PI * 4) * 0.25 + 0.3 : 0;
    });
  }
  return g;
}

// the decor a hole can place
export function coastalDecor(d: Decor, anim: ((clock: number, dt: number) => void)[]): THREE.Object3D | null {
  if (d.kind === 'lighthouse') return lighthouse(anim);
  if (d.kind === 'iceplant') return icePlant(d.scale ?? 1, Math.round(d.x * 5 + d.y));
  if (d.kind === 'poppies') return poppies(d.scale ?? 1, Math.round(d.x * 5 + d.y));
  if (d.kind === 'bridge') return archBridge(d.size);
  if (d.kind === 'craftsman') return craftsman();
  if (d.kind === 'sealions') return seaLions(anim, Math.round(d.x + d.y));
  return null;
}

// Surf: where the sea meets the rocks, a band of white water that swells and fades in sets, never quite in time.
export function surf(h: Hole, sea: Water, root: THREE.Group, anim: ((clock: number, dt: number) => void)[]) {
  const C = 3;
  const { x0, y0, x1, y1 } = h.bounds;
  const spots: { x: number; y: number; phase: number }[] = [];
  const rng = makeRng(`surf:${h.id}`);
  for (let x = x0; x < x1; x += C)
    for (let y = y0; y < y1; y += C) {
      const p = { x: x + rng.next() * C, y: y + rng.next() * C };
      if (!inPoly(p, h.border)) continue;
      const g = heightAt(h, p.x, p.y);
      // just above and below the waterline, where it breaks
      if (g < sea.level - 2.2 || g > sea.level + 1.4) continue;
      // only where the shore rises toward land: a neighbour a few feet off is well above the water
      const up = [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([dx, dy]) => heightAt(h, p.x + dx, p.y + dy) > sea.level + 1.5);
      if (!up) continue;
      spots.push({ ...p, phase: (p.x * 0.05 + p.y * 0.03) % (Math.PI * 2) });
    }
  if (!spots.length) return;
  const foam = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#f6fbfb', transparent: true, opacity: 0.78, depthWrite: false }),
    spots.length,
  );
  foam.renderOrder = 1;
  foam.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const v = new THREE.Vector3();
  root.add(foam);
  anim.push((clock) => {
    const level = levelOf(sea, clock);
    for (let i = 0; i < spots.length; i++) {
      const p = spots[i];
      // a set rolls in every eight seconds or so, along the shore
      const k = Math.max(0, Math.sin(clock * 0.8 + p.phase));
      const r = 1.4 + k * 2.6;
      s.set(r, 1, r);
      v.set(p.x, level + 0.12, -p.y);
      m.compose(v, q, s);
      foam.setMatrixAt(i, m);
    }
    foam.instanceMatrix.needsUpdate = true;
  });
}

// The coast beyond the hole: the ground at the edge of the hole carried on outward, so a cliff top runs on into the
// hills and the sea stays the sea. Past the edge the land rolls up into golden hills, gently at first.
function apronHeight(h: Hole, level: number, x: number, y: number) {
  const { x0, y0, x1, y1 } = h.bounds;
  const cx = Math.min(x1, Math.max(x0, x));
  const cy = Math.min(y1, Math.max(y0, y));
  const d = Math.hypot(x - cx, y - cy);
  const edge = heightAt(h, cx, cy);
  if (edge < level + 1) return level - 8;
  const roll = (Math.sin(x * 0.011 + y * 0.004) + Math.sin(y * 0.013 - x * 0.006 + 1.7)) * 0.5;
  return edge + Math.min(1, d / 520) ** 2 * (60 + roll * 40);
}

function apron(h: Hole, level: number) {
  const { x0, y0, x1, y1 } = h.bounds;
  const pad = 700;
  const W = x1 - x0 + pad * 2;
  const D = y1 - y0 + pad * 2;
  const n = 140;
  const geo = new THREE.PlaneGeometry(W, D, n, n).rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, -(y0 + y1) / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  const grass = new THREE.Color('#a59c56');
  const gold = new THREE.Color('#c2a660');
  const scrub = new THREE.Color('#6f7a45');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = -pos.getZ(i);
    const inside = x > x0 + 1 && x < x1 - 1 && y > y0 + 1 && y < y1 - 1;
    // under the hole itself it drops well out of sight
    const z = inside ? level - 30 : apronHeight(h, level, x, y);
    pos.setY(i, z);
    const t = Math.min(1, Math.max(0, (z - level) / 60));
    const c = z < level + 3 ? SANDSTONE.clone() : scrub.clone().lerp(grass, t).lerp(gold, Math.max(0, Math.sin(x * 0.02) * Math.sin(y * 0.017)) * 0.5);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  // steep faces where the cliffs carry on: sandstone
  const nrm = geo.attributes.normal as THREE.BufferAttribute;
  const ca = geo.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) if (nrm.getY(i) < 0.75 && pos.getY(i) > level - 4) ca.setXYZ(i, SANDSTONE.r, SANDSTONE.g, SANDSTONE.b);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  m.receiveShadow = true;
  return m;
}

// Scrub in a hole's rough: on dry, not-too-steep ground, well clear of the fairway, the green and the paths. Scenery
// only: it doesn't touch the ball.
function holeScrub(h: Hole, level: number) {
  const out: { x: number; y: number; z: number; s: number }[] = [];
  const rng = makeRng(`holescrub:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const clear = (x: number, y: number) =>
    [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16], [11, 11], [-11, -11], [11, -11], [-11, 11]].every(([dx, dy]) => {
      const p = { x: x + dx, y: y + dy };
      return !inPoly(p, h.border) || surfaceAt(h, p) === 'rough';
    });
  for (let x = x0 + 4; x < x1 - 4; x += 9)
    for (let y = y0 + 4; y < y1 - 4; y += 9) {
      if (rng.next() > 0.22) continue;
      const p = { x: x + (rng.next() - 0.5) * 8, y: y + (rng.next() - 0.5) * 8 };
      if (!inPoly(p, h.border)) continue;
      const z = heightAt(h, p.x, p.y);
      if (z < level + 2 || !clear(p.x, p.y)) continue;
      if (h.posts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 6)) continue;
      // smaller near the tee, where you look at it close up
      out.push({ ...p, z, s: (0.6 + rng.next() * 0.7) * Math.min(1, 0.5 + Math.hypot(p.x - h.tee.x, p.y - h.tee.y) / 160) });
    }
  return out;
}

// Beyond the course: the Pacific out to the horizon, sea stacks and a sail or two, and behind the course the coast
// running on into hills gone gold, dotted with dark cypress.
export function coastalFrame(h: Hole, root: THREE.Group, anim: ((clock: number, dt: number) => void)[], level: number, seaSide: number) {
  const rng = makeRng(`coastal:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const cy = (y0 + y1) / 2;
  root.add(apron(h, level));
  // Torrey pines (and the odd cypress) along the cliff tops just past the edge of the hole, thickest close in
  for (let i = 0, tries = 0; i < 70 && tries < 900; tries++) {
    const side = Math.floor(rng.next() * 4);
    const off = 14 + rng.next() * 200;
    const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 100 + (x1 - x0 + 200) * rng.next();
    const y = side === 2 ? y0 - off : side === 3 ? y1 + off : y0 - 100 + (y1 - y0 + 200) * rng.next();
    if (x > x0 && x < x1 && y > y0 && y < y1) continue;
    const z = apronHeight(h, level, x, y);
    if (z < level + 4) continue;
    i++;
    const t = rng.next() < 0.78 ? torreyPine(0.9 + rng.next() * 0.6, i * 11 + 3) : montereyCypress(1.1 + rng.next() * 0.7, i * 11 + 3);
    // only the trees close in throw a shadow onto the hole
    if (off > 60) t.traverse((o) => (o.castShadow = false));
    t.position.set(x, z - 0.5, -y);
    root.add(t);
  }
  // coastal sage scrub over the land past the edge, and in the rough on the hole itself away from the short grass
  const scrub: { x: number; y: number; z: number; s: number }[] = [];
  for (let k = 0; k < 900 && scrub.length < 520; k++) {
    const x = x0 - 260 + (x1 - x0 + 520) * rng.next();
    const y = y0 - 260 + (y1 - y0 + 520) * rng.next();
    if (x > x0 && x < x1 && y > y0 && y < y1) continue;
    const z = apronHeight(h, level, x, y);
    if (z > level + 3) scrub.push({ x, y, z, s: 1.2 + rng.next() * 1.4 });
  }
  scrub.push(...holeScrub(h, level));
  if (scrub.length) root.add(chaparral(scrub, scrub.length));
  // paragliders riding the lift off the cliffs
  for (let i = 0; i < 3; i++) {
    const along = y0 + (y1 - y0) * (0.2 + i * 0.3);
    const out = (seaSide > 0 ? x1 : x0) + seaSide * (60 + i * 50);
    root.add(paraglider(anim, new THREE.Vector3(out, level + 80 + i * 25, -along), 70 + i * 30, i));
  }
  // sea stacks: craggy sandstone, each with a ring of white water at its foot
  const stone = new THREE.MeshStandardMaterial({ color: '#a2856a', roughness: 1, flatShading: true });
  for (let i = 0, tries = 0; i < 9 && tries < 200; tries++) {
    const along = y0 - 300 + (y1 - y0 + 900) * rng.next();
    const out = (seaSide > 0 ? x1 : x0) + seaSide * (120 + rng.next() * 760);
    if (apronHeight(h, level, out, along) > level) continue;
    i++;
    const ht = 22 + rng.next() * 46;
    const st = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const r = ht * (0.34 - k * 0.07);
      const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stone);
      lump.scale.set(1, (ht / 3 / r) * 1.25, 0.85 + rng.next() * 0.3);
      lump.position.set((rng.next() - 0.5) * r * 0.4, k * (ht / 3) + r * 0.3, (rng.next() - 0.5) * r * 0.4);
      lump.rotation.y = rng.next() * 3;
      lump.castShadow = true;
      st.add(lump);
    }
    // a scruff of green on the top, where the birds sit
    const top = new THREE.Mesh(new THREE.SphereGeometry(ht * 0.14, 8, 5), mat('#5d6f3a'));
    top.scale.y = 0.35;
    top.position.y = ht * 0.98;
    st.add(top);
    st.position.set(out, level - 3, -along);
    root.add(st);
    const ring = new THREE.Mesh(new THREE.RingGeometry(ht * 0.36, ht * 0.36 + 3, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2f7f6', transparent: true, opacity: 0.5, depthWrite: false }));
    ring.position.set(out, level + 0.2, -along);
    root.add(ring);
    const phase = rng.next() * 6;
    anim.push((clock) => {
      const k = 0.5 + Math.sin(clock * 0.8 + phase) * 0.5;
      ring.scale.setScalar(1 + k * 0.35);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.2 + k * 0.45;
    });
  }
  // kelp beds just off the rocks: dark olive mats of fronds floating on the swell, the sea otters' forest
  const kelpMat = new THREE.MeshStandardMaterial({ color: '#5a5a26', roughness: 0.9, transparent: true, opacity: 0.85, depthWrite: false });
  for (let i = 0, tries = 0; i < 7 && tries < 120; tries++) {
    const along = y0 + (y1 - y0) * rng.next();
    const out = (seaSide > 0 ? x1 : x0) + seaSide * (30 + rng.next() * 160);
    if (apronHeight(h, level, out, along) > level - 2) continue;
    i++;
    const bed = new THREE.Group();
    for (let k = 0; k < 9; k++) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(4 + rng.next() * 7, 7).rotateX(-Math.PI / 2), kelpMat);
      f.scale.set(1, 1, 0.35 + rng.next() * 0.4);
      f.rotation.y = rng.next() * Math.PI;
      f.position.set((rng.next() - 0.5) * 40, 0, (rng.next() - 0.5) * 40);
      bed.add(f);
    }
    bed.position.set(out, level + 0.15, -along);
    root.add(bed);
    const phase = rng.next() * 6;
    anim.push((clock) => (bed.position.y = level + 0.15 + Math.sin(clock * 0.7 + phase) * 0.25));
  }
  // a couple of sails out on the water, drifting
  for (let i = 0; i < 3; i++) {
    const b = sailboat(i * 1.7);
    const along = cy + (rng.next() - 0.5) * 1400;
    const out = (seaSide > 0 ? x1 : x0) + seaSide * (500 + rng.next() * 700);
    b.position.set(out, level, -along);
    root.add(b);
    anim.push((clock) => (b.position.z = -(along + Math.sin(clock * 0.02 + i) * 60)));
  }
}
