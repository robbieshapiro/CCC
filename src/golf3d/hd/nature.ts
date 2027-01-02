import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../seed';
import { detailTex, sprayTex, tileNoise } from './noise';

// Turns the simple shapes the courses are built from into the real thing, after a hole is built: every leafy ball is a
// crown of leaves, every green cone a spruce bough, every rough stone weathered, every far cone a mountain with ridges.
// Working from the shapes means every course gets it, and none of their files change.

const time = { value: 0 };
export const leafClock = (t: number) => (time.value = t);

const hsl = { h: 0, s: 0, l: 0 };
const isLeafy = (c: THREE.Color) => (c.getHSL(hsl), hsl.s > 0.14);
const isGreen = (c: THREE.Color) => (c.getHSL(hsl), hsl.h > 0.17 && hsl.h < 0.48 && hsl.s > 0.12);

// ---------- crowns ----------

const crowns = new Map<string, THREE.BufferGeometry>();
type Push = (at: THREE.Vector3, out: THREE.Vector3, size: number, roll: number) => void;
function cards(key: string, build: (push: Push, rng: ReturnType<typeof makeRng>) => void) {
  const hit = crowns.get(key);
  if (hit) return hit;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const rng = makeRng(`crown:${key}`);
  const q = new THREE.Quaternion();
  const z = new THREE.Vector3(0, 0, 1);
  const p = new THREE.Vector3();
  build((at, out, size, roll) => {
    // each card faces roughly outward, thrown about so no two line up, and is lit as part of the round crown
    const face = out.clone().add(new THREE.Vector3(rng.next() - 0.5, rng.next() - 0.5, rng.next() - 0.5).multiplyScalar(1.5)).normalize();
    q.setFromUnitVectors(z, face);
    const spin = new THREE.Quaternion().setFromAxisAngle(z, roll);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => p.set((x * size) / 2, (y * size) / 2, 0).applyQuaternion(spin).applyQuaternion(q).add(at).toArray());
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(...c[i]);
      nor.push(out.x, out.y, out.z);
      uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0);
    }
  }, rng);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.userData.shared = true;
  crowns.set(key, g);
  return g;
}

// a round crown (a unit ball), n cards
const ball = (n: number) =>
  cards(`ball${n}`, (push, rng) => {
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const a = i * 2.39996;
      const s = Math.sqrt(1 - y * y);
      const out = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
      const at = out.clone().multiplyScalar(0.62 + rng.next() * 0.34);
      push(at, out.clone().add(new THREE.Vector3(0, 0.35, 0)).normalize(), 0.95 + rng.next() * 0.35, rng.next() * 6.3);
    }
  });
// a tall column (radius 1, height 2 before scaling): a poplar
const column = () =>
  cards('column', (push, rng) => {
    for (let i = 0; i < 90; i++) {
      const y = rng.next() * 2 - 1;
      const a = i * 2.39996;
      const r = Math.cos(y * 1.35) ** 0.6 * (0.6 + rng.next() * 0.3);
      const out = new THREE.Vector3(Math.cos(a), 0.3, Math.sin(a)).normalize();
      push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), out, 0.9, rng.next() * 6.3);
    }
  });
// one tier of a spruce (unit cone, middle at 0): boughs sweeping down and out
const tier = () =>
  cards('tier', (push, rng) => {
    for (let ring = 0; ring < 3; ring++) {
      const n = 13 - ring * 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.5 + rng.next() * 0.3;
        const r = 0.74 - ring * 0.25;
        const out = new THREE.Vector3(Math.cos(a), 0.55, Math.sin(a)).normalize();
        push(new THREE.Vector3(Math.cos(a) * r, -0.36 + ring * 0.33 + rng.next() * 0.08, Math.sin(a) * r), out, 0.72 - ring * 0.1, a);
      }
    }
  });

const leafMats = new Map<string, THREE.MeshStandardMaterial>();
function leafMaterial(color: THREE.Color, kind: 'leaf' | 'needle', own: boolean, painted = false, pale = false) {
  const key = `${color.getHexString()}|${kind}|${painted}|${pale}`;
  const hit = own ? undefined : leafMats.get(key);
  if (hit) return hit;
  // lighter than the painted ball: the texture and the gaps between leaves darken it again
  const c = color.clone();
  c.getHSL(hsl);
  if (!painted && !pale) c.setHSL(hsl.h, Math.min(0.55, hsl.s), Math.min(0.62, hsl.l * 1.25 + 0.09));
  const m = new THREE.MeshStandardMaterial({ color: c, map: sprayTex(kind), alphaTest: 0.4, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.7, vertexColors: painted });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader =
      'uniform float uTime; varying float vLow;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLow = objectNormal.y;\nfloat ph = position.x * 3. + position.z * 2.;\ntransformed += vec3(sin(uTime * 1.6 + ph), sin(uTime * 2.1 + ph) * 0.4, cos(uTime * 1.3 + ph)) * 0.018;');
    sh.fragmentShader =
      'varying float vLow;\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat leafA = diffuseColor.a / max(opacity, 0.001);\ndiffuseColor.rgb *= mix(0.62, 1.18, smoothstep(-0.9, 0.7, vLow));')
        // cut by the leaf's own shape, so a tree fading out of the way still fades
        .replace('#include <alphatest_fragment>', 'if (leafA < 0.4) discard; diffuseColor.a = opacity;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        // sun through the leaves
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * pow(max(dot(-geometryViewDir, directionalLights[0].direction), 0.), 3.) * 0.22;\n#endif');
  };
  m.customProgramCacheKey = () => `hd-leaf-${painted}`;
  if (!own) leafMats.set(key, m);
  return m;
}

// A crown laid out clump by clump (the maples, the cypresses and pines of the coast): leaves on each, in its own colour
type Crown = { clumps: { at: [number, number, number]; w: number; h: number; color: string; pale?: boolean }[]; wood: THREE.BufferGeometry | null };
const grown = new WeakMap<Crown, THREE.BufferGeometry>();
function crown(c: Crown) {
  const hit = grown.get(c);
  if (hit) return hit;
  const parts = c.clumps.map((k) => {
    const g = ball(k.w > 2.4 ? 30 : 20).clone();
    g.userData = {};
    g.rotateY(k.at[0] * 3 + k.at[2]);
    g.scale(k.w * 1.15, k.h * 1.2, k.w * 1.15).translate(...k.at);
    const col = new THREE.Color(k.color);
    col.getHSL(hsl);
    // (pale: blossom, which stays as light as it's painted)
    col.setHSL(hsl.h, Math.min(0.72, hsl.s), k.pale ? hsl.l : Math.min(0.6, hsl.l * 1.12 + 0.06));
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  });
  const g = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  g.userData.shared = true;
  grown.set(c, g);
  return g;
}
const WHITE = new THREE.Color('#ffffff');

// ---------- rock ----------

const n3 = tileNoise('hd-rock', 64);
const bumps = (x: number, y: number, z: number) => n3(x + z * 0.71 + 9, y + z * 0.53 + 5) * 0.6 + n3(x * 2.3 - z + 3, y * 2.3 + z * 1.4) * 0.28 + n3(x * 5 + z * 3, y * 5 - z * 2.6) * 0.12;
const stones: THREE.BufferGeometry[] = [];
function stone(i: number) {
  const k = Math.abs(i) % 6;
  if (stones[k]) return stones[k];
  const g = new THREE.IcosahedronGeometry(1, 5);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let j = 0; j < p.count; j++) {
    v.fromBufferAttribute(p, j).normalize();
    // broad flat faces broken off it, then the weathering
    const face = Math.max(Math.abs(v.x + v.y * 0.4 * (k % 2 ? 1 : -1)), Math.abs(v.y), Math.abs(v.z - v.x * 0.3));
    const r = 0.86 / Math.max(0.72, face) * 0.92 + (bumps(v.x * 1.7 + k * 7, v.y * 1.7, v.z * 1.7) - 0.5) * 0.55;
    p.setXYZ(j, v.x * r, v.y * r, v.z * r);
  }
  // one shared normal where corners meet, so it isn't faceted
  const sum = new Map<string, THREE.Vector3>();
  g.computeVertexNormals();
  const nn = g.attributes.normal;
  const key = (j: number) => `${p.getX(j).toFixed(3)},${p.getY(j).toFixed(3)},${p.getZ(j).toFixed(3)}`;
  for (let j = 0; j < p.count; j++) {
    const s = sum.get(key(j)) ?? new THREE.Vector3();
    s.add(v.fromBufferAttribute(nn, j));
    sum.set(key(j), s);
  }
  for (let j = 0; j < p.count; j++) {
    v.copy(sum.get(key(j))!).normalize();
    nn.setXYZ(j, v.x, v.y, v.z);
  }
  g.userData.shared = true;
  return (stones[k] = g);
}

// Grain on everything solid (stone, timber, plaster), laid by the object's own shape so it stays put as things move
const grained = new WeakSet<THREE.Material>();
export function grain(m: THREE.MeshStandardMaterial, scale: number, amount: number, bump: number) {
  if (grained.has(m)) return m;
  grained.add(m);
  m.flatShading = false;
  m.needsUpdate = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDet = { value: detailTex() };
    sh.vertexShader = 'varying vec3 vOp; varying vec3 vOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position; vOn = objectNormal;\n#ifdef USE_INSTANCING\nvOp = (instanceMatrix * vec4(position, 1.)).xyz;\n#endif');
    sh.fragmentShader =
      'varying vec3 vOp; varying vec3 vOn; uniform sampler2D uDet; float gH;\n' +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 gw = pow(abs(normalize(vOn)), vec3(3.)); gw /= gw.x + gw.y + gw.z;
          vec3 gp = vOp * ${scale.toFixed(4)};
          vec4 gt = texture2D(uDet, gp.zy) * gw.x + texture2D(uDet, gp.xz) * gw.y + texture2D(uDet, gp.xy) * gw.z;
          gH = gt.a * 0.7 + gt.r * 0.3;
          diffuseColor.rgb *= 1. + (gH - 0.5) * ${amount.toFixed(3)};`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          { float hh = gH * ${bump.toFixed(3)} * (1. - smoothstep(60., 320., length(vViewPosition)));
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2)); }`,
        );
  };
  m.customProgramCacheKey = () => `hd-grain-${scale}-${amount}-${bump}`;
  return m;
}

// ---------- mountains ----------

export type Peak = { h: number; r: number; seed: number; rock: string; low: string; snow: number; mesa?: boolean; cone?: boolean; base?: number }; // base: where its foot is, in the shape it stands in for // snow: how far down it comes (0 none, 1 to the foot)
export function peak({ h, r, seed, rock, low, snow, mesa, cone }: Peak) {
  const A = 96;
  const R = 34;
  const pos: number[] = [];
  const o = seed * 13.7;
  const ridged = (x: number, y: number) => 1 - Math.abs(n3(x, y) * 2 - 1);
  for (let j = 0; j <= R; j++)
    for (let i = 0; i <= A; i++) {
      const a = ((i % A) / A) * Math.PI * 2;
      const t = j / R;
      const x = Math.cos(a);
      const z = Math.sin(a);
      const u = x * t * 2.4 + o;
      const v = z * t * 2.4 + o * 0.7;
      const warp = (n3(u * 1.3 + 4, v * 1.3) - 0.5) * 0.9;
      const ridge = ridged(u * 1.25 + warp, v * 1.25 - warp) * 0.55 + ridged(u * 2.9, v * 2.9 + warp) * 0.27 + ridged(u * 6.4, v * 6.4) * 0.12 + n3(u * 13, v * 13) * 0.06;
      const body = cone ? (1 - t) ** 1.7 : (1 - t) ** 1.25;
      // the summit off centre, shoulders and gullies running down from it, all of it sinking away at the foot
      // (a volcano is a clean cone, gullied by its own lava, with the top blown off it)
      const y = cone ? h * Math.min(0.97 + ridge * 0.03, body * 1.16 + (1 - t) * t * ridge * 0.34 - t * t * 0.05) : h * (body * (0.62 + ridge * 0.55) + (1 - t) * t * ridge * 0.95 - t * t * 0.06);
      const out = r * t * 1.25 * (0.85 + n3(x * 1.5 + o, z * 1.5 + 8) * 0.4);
      pos.push(x * out + (cone ? 0 : n3(o, 3) * r * 0.2 * (1 - t)), y, z * out);
    }
  if (mesa) {
    // a butte: flat on top, cliffs broken into buttresses, ledges where the hard beds are, a skirt of scree
    pos.length = 0;
    for (let j = 0; j <= R; j++)
      for (let i = 0; i <= A; i++) {
        const a = ((i % A) / A) * Math.PI * 2;
        const x = Math.cos(a);
        const z = Math.sin(a);
        const t = j / R;
        const cut = ridged(x * 2.6 + o, z * 2.6 + 3) * 0.6 + ridged(x * 6 + o, z * 6) * 0.28 + n3(x * 15 + o, z * 15) * 0.12;
        const wide = r * (0.72 + n3(x * 1.2 + o, z * 1.2 + 4) * 0.5) * (0.84 + cut * 0.3);
        const top = h * (0.94 + n3(x * 2 + o, z * 2) * 0.1);
        let out: number;
        let y: number;
        if (t < 0.2) {
          out = wide * 0.78 * (t / 0.2);
          y = top + n3(x * t * 20 + o, z * t * 20) * h * 0.03;
        } else if (t < 0.76) {
          const k = (t - 0.2) / 0.56;
          const ledge = Math.floor(k * 4) / 4 + Math.min(1, ((k * 4) % 1) * 4) * 0.04;
          out = wide * (0.78 + ledge * 0.2);
          y = top * (1 - k * 0.72);
        } else {
          const k = (t - 0.76) / 0.24;
          out = wide * (0.98 + k * 0.85 * (0.8 + cut * 0.4));
          y = top * 0.28 * (1 - k) ** 1.35 - k * 3;
        }
        pos.push(x * out, y, z * out);
      }
  }
  const idx: number[] = [];
  for (let j = 0; j < R; j++)
    for (let i = 0; i < A; i++) {
      const k = j * (A + 1) + i;
      idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  // the seam, where the ring closes
  for (let j = 0; j <= R; j++) {
    const a = j * (A + 1);
    const b = a + A;
    const s = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, s.x, s.y, s.z);
    n.setXYZ(b, s.x, s.y, s.z);
  }
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMapIntensity: 0.6 });
  const u = { uDet: { value: detailTex() }, uRock: { value: new THREE.Color(rock) }, uLowC: { value: new THREE.Color(low) }, uTopY: { value: h }, uSnow: { value: snow }, uMesa: { value: mesa ? 1 : 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vOp; varying vec3 vOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position; vOn = objectNormal;');
    sh.fragmentShader =
      'varying vec3 vOp; varying vec3 vOn; uniform sampler2D uDet; uniform vec3 uRock, uLowC; uniform float uTopY, uSnow, uMesa; float gH;\n' +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `vec3 nn = normalize(vOn);
          vec4 a = texture2D(uDet, vOp.xz / 420.), b = texture2D(uDet, vOp.xy / 150.), c2 = texture2D(uDet, vOp.zy / 150.);
          float rk = a.a * 0.45 + (b.a * abs(nn.z) + c2.a * abs(nn.x)) * 0.55;
          gH = rk;
          float hi = vOp.y / uTopY;
          // bush and tussock on the lower, flatter ground; bare rock above and wherever it's steep
          float veg = smoothstep(0.52, 0.12, hi + (a.g - 0.5) * 0.35) * smoothstep(0.4, 0.72, nn.y + a.r * 0.15);
          vec3 col = mix(uRock * (0.5 + rk * 0.9), uLowC * (0.6 + a.g * 0.75), veg);
          if (uMesa > 0.5) {
            // beds of red, cream and rust, wavering a little, stained down the face
            float band = texture2D(uDet, vec2(vOp.y / 210. + a.r * 0.02, 0.37)).a, fine = texture2D(uDet, vec2(vOp.y / 60. + a.r * 0.04, 0.71)).r;
            vec3 bed = mix(uRock * 0.72, mix(uRock, vec3(0.8, 0.55, 0.38), 0.65), smoothstep(0.35, 0.75, band * 0.6 + fine * 0.4));
            float stain = texture2D(uDet, vec2(atan(vOp.z, vOp.x) * 1.6, vOp.y / 900.)).g;
            col = mix(bed * (0.62 + rk * 0.6) * (0.8 + stain * 0.4), uLowC * (0.7 + a.g * 0.5), smoothstep(0.34, 0.2, hi));
          }
          float line = 1. - uSnow;
          float sn = smoothstep(line - 0.04, line + 0.1, hi + (rk - 0.5) * 0.3) * smoothstep(0.32, 0.62, nn.y + rk * 0.22) * step(0.001, uSnow);
          diffuseColor.rgb = mix(col, vec3(0.93, 0.95, 0.98), sn);`,
        )
        // gullies and buttresses finer than the mesh, from the slope of the rock's own texture (not from screen
        // derivatives, which show as blocks this far off)
        .replace(
          '#include <normal_fragment_maps>',
          `{ vec2 e = vec2(0.012, 0.); vec2 q = vOp.xz / 260.; vec2 q2 = vec2(vOp.x + vOp.z, vOp.y) / 210.;
            float h0 = texture2D(uDet, q).a, hx = texture2D(uDet, q + e.xy).a, hz = texture2D(uDet, q + e.yx).a;
            float v0 = texture2D(uDet, q2).a, vx = texture2D(uDet, q2 + e.xy).a;
            vec3 push = vec3(h0 - hx, 0., h0 - hz) * 1.6 + vec3(v0 - vx, 0., v0 - vx) * 1.1;
            normal = normalize(normal + (viewMatrix * vec4(push, 0.)).xyz); }`,
        )
        // the haze takes the distance off a mountain without ever hiding it
        .replace('#include <fog_fragment>', '#ifdef USE_FOG\n{ float f = 1. - exp(-vFogDepth * 1.15 / fogFar); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(f, 0.62)); }\n#endif',
        );
  };
  m.customProgramCacheKey = () => 'hd-peak';
  return new THREE.Mesh(g, m);
}

// ---------- the pass ----------

const NOTHING = new THREE.BufferGeometry();
NOTHING.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
export function naturalise(root: THREE.Object3D, fading: Set<THREE.Object3D>) {
  const todo: { m: THREE.Mesh; own: boolean }[] = [];
  const peaks: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D, own: boolean) => {
    if (o.userData.peak) {
      peaks.push(o);
      return;
    }
    if (o.userData.hd === 'keep') return;
    const f = own || fading.has(o);
    if (o.userData.hd === 'drop') {
      o.visible = false;
      return;
    }
    if ((o as THREE.Mesh).isMesh) todo.push({ m: o as THREE.Mesh, own: f });
    o.children.forEach((c) => walk(c, f));
  };
  walk(root, false);
  for (const o of peaks) {
    const p = o.userData.peak as Peak;
    const m = peak(p);
    m.position.y = p.base ?? 0;
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry = NOTHING;
    o.clear();
    o.add(m);
  }
  let k = 0;
  for (const { m, own } of todo) {
    const mat = m.material as THREE.MeshStandardMaterial;
    const c = m.geometry.userData.crown as Crown | undefined;
    if (c) {
      const leaves = new THREE.Mesh(crown(c), leafMaterial(WHITE, 'leaf', own, true));
      leaves.castShadow = leaves.receiveShadow = true;
      m.add(leaves);
      if (c.wood) m.geometry = c.wood;
      else m.geometry = NOTHING;
      continue;
    }
    if (Array.isArray(m.material) || !mat.isMeshStandardMaterial || mat.map) continue;
    k++;
    const geo = m.geometry as THREE.BufferGeometry & { parameters?: Record<string, number> };
    const par = geo.parameters ?? {};
    const solid = !mat.transparent && mat.emissive.getHex() === 0 && !mat.vertexColors;
    const swap = (g: THREE.BufferGeometry, sx: number, sy: number, sz: number, mm: THREE.Material) => {
      m.geometry = g;
      if ((m as THREE.InstancedMesh).isInstancedMesh) {
        if (sx !== 1 || sy !== 1) {
          const g2 = g.clone().scale(sx, sy, sz);
          g2.userData = {};
          m.geometry = g2;
        }
      } else {
        m.scale.x *= sx;
        m.scale.y *= sy;
        m.scale.z *= sz;
      }
      m.material = mm;
    };
    const hint = m.userData.hd as string | undefined;
    if (solid && geo.type === 'IcosahedronGeometry' && (par.radius ?? 1) >= 0.8 && isLeafy(mat.color)) {
      const r = (par.radius ?? 1) * 1.08;
      swap(ball(r > 3 ? 46 : 22), r, r, r, leafMaterial(mat.color, 'leaf', own, false, hint === 'blossom'));
    } else if (solid && geo.type === 'ConeGeometry' && par.radius >= 1.5 && par.radialSegments >= 7 && par.radius < 12 && isGreen(mat.color)) {
      swap(tier(), par.radius * 1.12, par.height, par.radius * 1.12, leafMaterial(mat.color, 'needle', own));
    } else if (solid && geo.type === 'CapsuleGeometry' && par.radius > 2 && isGreen(mat.color)) {
      swap(column(), par.radius * 1.1, par.length / 2 + par.radius, par.radius * 1.1, leafMaterial(mat.color, 'leaf', own));
    } else if (geo.type === 'DodecahedronGeometry' && solid) {
      const r = par.radius ?? 1;
      swap(stone(k), r, r, r, grain(mat, 0.55, 1.1, 0.12));
    } else if (hint === 'rock' && geo.type === 'BoxGeometry') {
      swap(stone(k), par.width * 0.62, par.height * 0.72, par.depth * 0.62, grain(mat, 0.55, 1.1, 0.12));
    } else if (hint === 'leaf' && geo.type === 'BoxGeometry') {
      swap(ball(12), par.width * 0.75, par.height * 0.6, par.depth * 1.1, leafMaterial(mat.color, 'leaf', own));
    } else if (solid) grain(mat, 0.09, 0.32, 0.05);
  }
}

// One tree was ten or a dozen draws: every limb, every clump of leaves. This gathers a thing that never moves into two or
// three that look just the same: clumps of the same leaves as one set of copies, each in its own green, and the plain
// pieces (limbs, stones, boards) as one shape with their colours painted on. `own`: it fades on its own (see fadeOccluders).
const packed = new Map<string, THREE.MeshStandardMaterial>();
export function gather(o: THREE.Object3D, own: boolean) {
  o.updateMatrixWorld(true);
  const home = o.matrixWorld.clone().invert();
  const sets = new Map<string, THREE.Mesh[]>();
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !m.visible || m.children.length || m.name || Array.isArray(m.material)) return;
    for (let p: THREE.Object3D | null = m; p && p !== o.parent; p = p.parent) if (p.userData.hd === 'keep' || !p.visible) return;
    const t = m.material as THREE.MeshStandardMaterial;
    const kind = t.customProgramCacheKey();
    const leaf = kind === 'hd-leaf-false';
    if (!t.isMeshStandardMaterial || t.transparent || t.vertexColors || t.emissive.getHex() !== 0 || (!leaf && (t.map || !kind.startsWith('hd-grain-')))) return;
    const key = leaf ? `leaf|${m.geometry.uuid}|${t.map?.uuid}` : `${kind}|${t.roughness}|${t.metalness}|${t.side}`;
    const k = `${key}|${m.castShadow}|${m.receiveShadow}`;
    sets.set(k, [...(sets.get(k) ?? []), m]);
  });
  for (const [key, list] of sets) {
    if (list.length < 2) continue;
    const first = list[0].material as THREE.MeshStandardMaterial;
    const at = (m: THREE.Mesh) => home.clone().multiply(m.matrixWorld);
    let one: THREE.Mesh;
    if (key.startsWith('leaf')) {
      const all = new THREE.InstancedMesh(list[0].geometry, leafMaterial(WHITE, first.map === sprayTex('needle') ? 'needle' : 'leaf', own, false, true), list.length);
      list.forEach((m, i) => {
        all.setMatrixAt(i, at(m));
        all.setColorAt(i, (m.material as THREE.MeshStandardMaterial).color);
      });
      one = all;
    } else {
      const flat = list.some((m) => !m.geometry.index);
      const parts = list.map((m) => {
        const g = (flat && m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(at(m));
        g.userData = {};
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        const { r, g: gr, b } = (m.material as THREE.MeshStandardMaterial).color;
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [r, gr, b][i % 3]), 3));
        return g;
      });
      const geo = mergeGeometries(parts, false);
      if (!geo) continue;
      const made = () => {
        const [scale, amount, bump] = first.customProgramCacheKey().slice('hd-grain-'.length).split('-').map(Number);
        return grain(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: first.roughness, metalness: first.metalness, side: first.side }), scale, amount, bump);
      };
      const id = key.split('|').slice(0, 4).join('|');
      const shared = own ? undefined : packed.get(id);
      const mm = shared ?? made();
      if (!own) packed.set(id, mm);
      one = new THREE.Mesh(geo, mm);
    }
    one.castShadow = list[0].castShadow;
    one.receiveShadow = list[0].receiveShadow;
    for (const m of list) m.removeFromParent();
    o.add(one);
  }
}

// A hole from before the new look, built after one that had it: the shared materials go back as they were
export function plain(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m || Array.isArray(m) || !grained.has(m)) return;
    grained.delete(m);
    m.onBeforeCompile = () => {};
    m.customProgramCacheKey = () => '';
    m.flatShading = true;
    m.needsUpdate = true;
  });
}
