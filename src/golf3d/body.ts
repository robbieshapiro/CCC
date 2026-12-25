// The golfer's anatomy: a sculpted head and face, a shaped torso and limbs, gripping hands and proper shoes. All
// built in code from deformed primitives (no model files), sized so the same golfer reads in the locker, the shop's
// fitting room, on the tee and in the stands. golfer.ts dresses and rigs it.
import * as THREE from 'three';
import { ball, limbField, smax, smin, surface } from './person/field';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------- the head ----------

// The head is a unit sphere pushed into shape: taller than wide, a rounded jaw and chin, a fuller back, a flatter
// face with eye sockets and a brow. Head-local units: the skull's centre is at HEAD_Y, its radius HEAD_R.
export const HEAD_R = 0.42;
export const HEAD_Y = 0.5;

export function shapeOf(v: THREE.Vector3) {
  let { x, y, z } = v;
  x *= 0.88;
  y *= 1.02;
  z *= 0.97;
  // the jaw: the lower face narrows to the chin, and the back of the lower head tucks in to the neck
  if (y < 0) {
    const k = Math.min(1, -y / 1.02);
    x *= 1 - 0.22 * k * k;
    z *= z > 0 ? 1 - 0.1 * k : 1 - 0.42 * k;
  }
  // the chin, a little forward
  if (z > 0) z += 0.07 * smooth(0.55, 0.95, -y) * smooth(0.2, 0.8, z);
  // a fuller crown at the back
  if (z < 0) z *= 1 + 0.07 * smooth(-0.75, 0.1, y);
  // a flatter face
  if (z > 0.62) z = 0.62 + (z - 0.62) * 0.7;
  // eye sockets, and the brow above them
  for (const s of [-1, 1]) {
    const d = Math.hypot(x - 0.3 * s, y - 0.08);
    if (z > 0.3 && d < 0.22) z -= 0.055 * (1 - d / 0.22) ** 2;
  }
  if (z > 0.4) z += 0.03 * smooth(0.16, 0.24, y) * (1 - smooth(0.3, 0.42, y)) * (1 - smooth(0.4, 0.6, Math.abs(x)));
  // cheekbones
  x *= 1 + 0.035 * Math.exp(-(((y + 0.15) / 0.16) ** 2)) * smooth(0.05, 0.5, z);
  return V(x, y, z);
}

function shaped(g: THREE.BufferGeometry, scale = 1, keep?: (p: THREE.Vector3) => number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const out = shapeOf(v);
    // keep: how much of a layer (hair, a beard) stays out at its full size here, from 0 (tucked inside the skull) to 1
    const k = keep ? keep(out) : 1;
    out.multiplyScalar(HEAD_R * (1 + (scale - 1) * k - (keep ? (1 - k) * 0.06 : 0)));
    p.setXYZ(i, out.x, out.y + HEAD_Y, out.z);
  }
  g.computeVertexNormals();
  return g;
}

// Shapes every golfer shares (the head, a hairstyle, a hand) are built once and reused: shared marks them so nobody
// disposes of them while other golfers still use them.
const cache = new Map<string, THREE.BufferGeometry>();
export function shared(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key);
  if (!g) {
    g = make();
    g.userData.shared = true;
    cache.set(key, g);
  }
  return g;
}
export const disposeGeo = (g: THREE.BufferGeometry) => void (g.userData.shared || g.dispose());

// A layer over the head (hair, a beard, a cap's crown): the head's own shape, a little bigger, shown only where keep
// says (smoothly, so the edge is soft rather than stepped).
export const headLayer = (key: string, scale: number, keep: (p: THREE.Vector3) => number, seg = 28) => shared(`layer|${key}`, () => shaped(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), scale, keep));

// ---------- shaped limbs ----------

// A limb from a to b with a profile of [share of the way, radius] pairs: a bicep's swell, a calf, a tapered wrist.
// flat squashes it front to back (a forearm is flatter than it is wide).
export function lathe(a: THREE.Vector3, b: THREE.Vector3, profile: [number, number][], seg = 14, flat = 1) {
  const len = a.distanceTo(b);
  const pts = profile.map(([t, r]) => new THREE.Vector2(Math.max(0.001, r), t * len));
  // close the ends so nothing shows through
  pts.unshift(new THREE.Vector2(0.001, profile[0][0] * len));
  pts.push(new THREE.Vector2(0.001, profile[profile.length - 1][0] * len));
  const g = new THREE.LatheGeometry(pts, seg);
  g.scale(1, 1, flat);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

// ---------- hands ----------

// A hand gripping a shaft that runs along y through the origin: fingers wrapped round the grip, the back of the
// hand facing out (+x for the lead hand, the way it faces the target), the thumb down the front of the shaft.
// side: -1 lead hand, 1 trail hand. Returns geometry in the shaft's frame.
// (far: from fewer points, for someone in the crowd)
export const gripHand = (side: number, far = false) =>
  shared(`grip|${side}|${far}`, () => {
    const out = -side; // the back of the hand
    const fingers = [0, 1, 2, 3].map((i) => ({ y: -0.045 - i * 0.052, r: 0.075 - Math.abs(i - 1.3) * 0.003, t: 0.031 - i * 0.0018 }));
    const thumb = limbField(V(0.035 * out, -0.01, 0.045), V(0.012 * out, -0.15, 0.092), (t) => 0.036 - 0.008 * t);
    const wrist = limbField(V(0.045 * out, -0.05, -0.03), V(0.07 * side, 0.1, -0.05), (t) => 0.06 + 0.008 * t);
    return surface(
      (x, y, z) => {
        let d = ball(x, y, z, 0.062 * out, -0.1, -0.012, 0.055, 0.135, 0.095);
        d = smin(d, wrist(x, y, z), 0.07);
        d = smin(d, ball(x, y, z, 0.02 * out, 0.015, -0.03, 0.065, 0.06, 0.07), 0.05);
        // the fingers wrapped round the grip, each its own ring, a knuckle where it leaves the hand
        let f = 1;
        for (const g of fingers) {
          f = Math.min(f, Math.hypot(Math.hypot(x, z) - g.r, y - g.y) - g.t);
          f = Math.min(f, Math.hypot(x - 0.085 * out, y - g.y, z - 0.03) - 0.029);
        }
        d = smin(d, f, 0.018);
        return smin(d, thumb(x, y, z), 0.022);
      },
      [-0.17, -0.27, -0.17, 0.17, 0.2, 0.17],
      far ? 0.028 : 0.0145,
    );
  });

// An open hand from the wrist down, relaxed: palm in, fingers together and a little curled.
export function openHand(side: number, far = false) {
  const fingers = [0, 1, 2, 3].map((i) => {
    const z = 0.062 - i * 0.041;
    const len = [0.15, 0.175, 0.165, 0.125][i];
    const mid = V(-0.012 * side, -0.2 - len * 0.5, z * 1.06);
    return [limbField(V(0, -0.17, z), mid, () => 0.0245), limbField(mid, V(-0.045 * side, -0.2 - len, z * 1.08), (t) => 0.0245 - 0.005 * t)];
  }).flat();
  const thumb = limbField(V(0, -0.07, 0.05), V(-0.035 * side, -0.2, 0.125), (t) => 0.036 - 0.011 * t);
  const wrist = limbField(V(0, 0.05, 0), V(0, -0.05, 0), () => 0.066);
  return surface(
    (x, y, z) => {
      let d = ball(x, y, z, 0, -0.12, 0, 0.046, 0.125, 0.092);
      d = smin(d, wrist(x, y, z), 0.06);
      let f = 1;
      for (const g of fingers) f = Math.min(f, g(x, y, z));
      d = smin(d, f, 0.02);
      return smin(d, thumb(x, y, z), 0.035);
    },
    [-0.13, -0.42, -0.14, 0.13, 0.13, 0.19],
    far ? 0.028 : 0.0145,
  );
}

// ---------- shoes ----------

// A golf shoe: a shaped upper with a padded collar, a sole with a heel, laces and a tongue. Origin at the ankle; the
// toe points +z.
export function shoe(upper: THREE.Material, sole: THREE.Material, trim?: THREE.Material, laced = true, far = false) {
  const k = far ? 2 : 1;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(shared(`shoe3|${far}`, () => surface(shoeField, [-0.24, -0.16, -0.34, 0.24, 0.24, 0.6], 0.026 * k)), upper));
  g.add(new THREE.Mesh(shared(`sole3|${far}`, () => surface((x, y, z) => smax(shoeField(x, Math.max(y, -0.07), z) - 0.018, Math.max(y + 0.062, -0.122 - y), 0.012), [-0.24, -0.17, -0.34, 0.24, 0.02, 0.6], 0.024 * k)), sole));
  if (trim) g.add(new THREE.Mesh(shared(`saddle3|${far}`, () => surface((x, y, z) => smax(shoeField(x, y, z) - 0.008, Math.max(Math.abs(z - 0.09 + y * 0.35) - 0.085, -0.05 - y), 0.012), [-0.24, -0.1, -0.12, 0.24, 0.2, 0.32], 0.024 * k)), trim));
  if (laced && !far)
    for (let i = 0; i < 4; i++) {
      const z = 0.12 + i * 0.055;
      const pts = [-1, -0.5, 0, 0.5, 1].map((k) => {
        const x = k * 0.06;
        let y = 0.2;
        while (y > -0.05 && shoeField(x, y, z) > 0.004) y -= 0.004;
        return V(x, y, z);
      });
      g.add(new THREE.Mesh(shared(`lace|${i}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.0085, 5, false)), sole));
    }
  return g;
}
function shoeField(x: number, y: number, z: number) {
  // the toe box, the instep rising to the ankle, the heel; flat underneath, and narrower at the waist of the foot
  let d = ball(x - 0.0, y, z, 0, -0.045, 0.33, 0.158, 0.098, 0.2);
  d = smin(d, ball(x, y, z, 0, -0.035, 0.08, 0.128, 0.115, 0.27), 0.1);
  d = smin(d, ball(x, y, z, 0, -0.02, -0.12, 0.122, 0.13, 0.135), 0.1);
  d = smin(d, ball(x, y, z, 0, 0.06, -0.04, 0.115, 0.13, 0.14), 0.08);
  d = smax(d, -0.085 - y, 0.03);
  return smax(d, y - 0.15 + z * 0.12, 0.03);
}

// ---------- merging ----------

// Bake each direct child mesh's transform into its geometry and merge the ones that share a material, so a golfer is
// a handful of draw calls rather than a hundred. Only static pieces (meshes that are direct children of `parent`) are
// merged; groups (the rig) are left alone and merged in turn.
export function mergeStatic(parent: THREE.Object3D) {
  const byMat = new Map<THREE.Material, THREE.Mesh[]>();
  for (const c of parent.children) {
    const mesh = c as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || c.name) continue;
    const list = byMat.get(mesh.material) ?? [];
    list.push(mesh);
    byMat.set(mesh.material, list);
  }
  for (const [mat, list] of byMat) {
    if (list.length < 2) continue;
    const geos = list.map((m) => {
      m.updateMatrix();
      const g = (m.geometry.index ? m.geometry : m.geometry).clone();
      g.applyMatrix4(m.matrix);
      return g;
    });
    const merged = merge(geos);
    if (!merged) continue;
    for (const m of list) {
      parent.remove(m);
      disposeGeo(m.geometry);
    }
    const one = new THREE.Mesh(merged, mat);
    one.castShadow = true;
    parent.add(one);
  }
  for (const c of [...parent.children]) if (!(c as THREE.Mesh).isMesh) mergeStatic(c);
}

// mergeGeometries needs the same attributes on every piece: keep position, normal and uv, all indexed
function merge(geos: THREE.BufferGeometry[]) {
  const clean = geos.map((g) => {
    const x = g.index ? g : g.toNonIndexed();
    for (const k of Object.keys(x.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') x.deleteAttribute(k);
    // (a piece with no shading of its own is plain white where others have some)
    if (geos.some((o) => o.attributes.color) && !x.attributes.color) x.setAttribute('color', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 3).fill(1), 3));
    if (!x.attributes.uv) x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((x.attributes.position.count) * 2), 2));
    if (!x.attributes.normal) x.computeVertexNormals();
    return x.index ? x : indexed(x);
  });
  return mergeGeometries(clean, false) as THREE.BufferGeometry;
}

function indexed(g: THREE.BufferGeometry) {
  const n = g.attributes.position.count;
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}
