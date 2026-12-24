import * as THREE from 'three';
import type { Hole, Surface, V2 } from '../types';
import { detailTex } from './noise';
import { hdQuality } from './index';

// the terrain as scene.ts laid it out: nx by ny points, S ft apart, xyz triples
export type Grid = { x0: number; y0: number; S: number; nx: number; ny: number; pos: Float32Array };

// What each surface is made of, for the shader. r: how long the grass is; g: sand; b: rock and hard ground
const MAKE: Record<Surface, [number, number, number]> = {
  green: [0, 0, 0],
  fairway: [0.22, 0, 0],
  fringe: [0.4, 0, 0],
  rough: [1, 0, 0],
  sand: [0, 1, 0],
  path: [0, 0.45, 0.35],
  stone: [0, 0, 0.7],
  rock: [0, 0, 1],
  cinder: [0, 0.3, 0.5],
  wood: [0, 0, 0.25],
};
// countries whose rough isn't grass: snow, bare desert, lava
const BARE: Record<string, [number, number, number]> = { alpine: [0, 0.35, 0], northpole: [0, 0.35, 0], desert: [0.25, 0.6, 0], canyon: [0.25, 0.6, 0], volcanic: [0.55, 0, 0.25], arena: [0, 0, 0.2], carnival: [0.5, 0, 0] };

function maskTexture(h: Hole) {
  const { x0, y0, x1, y1 } = h.bounds;
  const ppf = Math.min(2.5, 2048 / Math.max(x1 - x0, y1 - y0));
  const c = document.createElement('canvas');
  c.width = Math.ceil((x1 - x0) * ppf);
  c.height = Math.ceil((y1 - y0) * ppf);
  const g = c.getContext('2d')!;
  g.setTransform(ppf, 0, 0, -ppf, -x0 * ppf, y1 * ppf);
  const fill = (s: Surface) => {
    const m = (s === 'rough' && BARE[h.theme ?? '']) || (h.theme === 'alpine' && s !== 'green' && s !== 'rock' ? BARE.alpine : MAKE[s]);
    g.fillStyle = `rgb(${m.map((v) => Math.round(v * 255)).join()})`;
  };
  fill('rough');
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const trace = (poly: V2[]) => {
    g.beginPath();
    poly.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
  };
  let cut = false;
  for (const { poly, surface } of [{ poly: h.border, surface: h.base }, ...h.regions]) {
    g.save();
    trace(h.border);
    g.clip();
    // the first cut round the fairways (scene.ts paints it to match)
    if (!cut && surface === 'fairway' && h.base === 'rough' && !BARE[h.theme ?? '']) {
      g.strokeStyle = 'rgb(122,0,0)';
      g.lineWidth = 9;
      g.lineJoin = 'round';
      cut = true;
      for (const r of h.regions) {
        if (r.surface !== 'fairway') continue;
        trace(r.poly);
        g.stroke();
      }
    }
    trace(poly);
    fill(surface);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.userData.ownCanvas = true;
  return t;
}

function heightTexture(g: Grid) {
  const a = new Float32Array(g.nx * g.ny);
  for (let i = 0; i < a.length; i++) a[i] = g.pos[i * 3 + 1];
  const t = new THREE.DataTexture(a, g.nx, g.ny, THREE.RedFormat, THREE.FloatType);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

export type Ground = { uniforms: Record<string, { value: unknown }>; dispose: () => void };

// Reads the ground's height in a shader (the texture holds plain numbers, so it's blended by hand)
export const HEIGHT_GLSL = /* glsl */ `
uniform highp sampler2D uH; uniform vec4 uGrid; uniform vec2 uDim;
float groundH(vec2 xz) {
  vec2 g = clamp(vec2(xz.x - uGrid.x, -xz.y - uGrid.y) / uGrid.z, vec2(0.), uDim - 1.001);
  ivec2 i = ivec2(floor(g)); vec2 f = fract(g);
  float a = texelFetch(uH, i, 0).r, b = texelFetch(uH, i + ivec2(1, 0), 0).r;
  float c = texelFetch(uH, i + ivec2(0, 1), 0).r, d = texelFetch(uH, i + ivec2(1, 1), 0).r;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float groundNear(vec2 xz) { return texelFetch(uH, ivec2(clamp(vec2(xz.x - uGrid.x, -xz.y - uGrid.y) / uGrid.z + 0.5, vec2(0.), uDim - 1.)), 0).r; }
`;

export function groundUniforms(h: Hole, grid: Grid, rock: THREE.Color): Ground {
  const { x0, y0, x1, y1 } = h.bounds;
  const mask = maskTexture(h);
  const height = heightTexture(grid);
  return {
    uniforms: {
      uDet: { value: detailTex() },
      uMask: { value: mask },
      uSize: { value: new THREE.Vector2(x1 - x0, y1 - y0) },
      uRock: { value: rock },
      uH: { value: height },
      uGrid: { value: new THREE.Vector4(grid.x0, grid.y0, grid.S, 0) },
      uDim: { value: new THREE.Vector2(grid.nx, grid.ny) },
      uBounds: { value: new THREE.Vector4(x0, y0, x1, y1) },
    },
    dispose: () => {
      mask.dispose();
      height.dispose();
      (mask.image as HTMLCanvasElement).width = 0;
    },
  };
}

// grass as it really looks: less lurid than the painted colours, and never one flat shade
const GRADE = /* glsl */ `
vec3 turfGrade(vec3 c, float macro, float mid) {
  float g = smoothstep(0.0, 0.12, c.g - max(c.r * 0.98, c.b));
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  vec3 t = mix(vec3(l), c, 0.8) * vec3(0.92, 0.84, 0.72);
  c = mix(c, t, g);
  // straw and dry grass: bleached, not orange
  float st = smoothstep(0.02, 0.2, c.r - c.b) * (1. - g);
  c = mix(c, mix(vec3(l), c, 0.68) * vec3(1.0, 0.99, 0.94), st);
  // long grass was painted near black in places: sunlit grass never is
  c *= mix(1.65, 1., smoothstep(0.02, 0.16, l));
  return c * mix(vec3(0.84, 0.9, 0.82), vec3(1.14, 1.08, 1.0), macro) * mix(0.93, 1.07, mid);
}
`;

// The turf, sand and rock. `masked` is the hole itself; without it, the country beyond the fence, all one surface.
export function groundMaterial(m: THREE.MeshStandardMaterial, u: Ground['uniforms'], masked: boolean, beyond = new THREE.Vector3(1, 0, 0)) {
  m.roughness = 1;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uBeyond: { value: beyond } });
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);\n#include <project_vertex>');
    sh.fragmentShader =
      `varying vec3 vWp; varying vec3 vWn; uniform sampler2D uDet; uniform sampler2D uMask; uniform vec2 uSize; uniform vec3 uRock; uniform vec3 uBeyond;\nfloat hdH; float hdRough;\n${GRADE}` +
      sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          vec2 p = vWp.xz;
          vec4 dF = texture2D(uDet, p / 6.5), dM = texture2D(uDet, p.yx / 23.), dL = texture2D(uDet, p / 170.);
          ${
            masked
              ? `// surfaces meet along a ragged edge, not a ruled line
          vec2 wob = (vec2(dM.r, dF.g) - 0.5) * 1.5 / uSize;
          vec4 base = texture2D(map, vMapUv + wob);
          vec3 mk = texture2D(uMask, vMapUv + wob).rgb;
          diffuseColor.rgb *= base.rgb;`
              : 'vec3 mk = uBeyond;'
          }
          float steep = smoothstep(0.80, 0.62, normalize(vWn).y + (dM.a - 0.5) * 0.12) * step(0.3, mk.r + mk.b);
          mk.b = max(mk.b, steep);
          float turf = mix(dF.r, dM.r, 0.35), tall = mix(dF.g, dM.g, 0.5);
          float sandH = mix(dF.b, dM.b, 0.3), rockH = mix(dF.a, dM.a, 0.6);
          hdH = mix(turf * 0.35, tall * 1.15, mk.r);
          hdH = mix(hdH, sandH * 0.42, mk.g);
          hdH = mix(hdH, rockH * 2.1, mk.b);
          diffuseColor.rgb = turfGrade(diffuseColor.rgb, smoothstep(0.25, 0.75, dL.r * 0.5 + dL.a * 0.5), dM.r);
          // straw through the long grass, damp hollows in it
          diffuseColor.rgb *= mix(vec3(1.), mix(vec3(0.68, 0.72, 0.62), vec3(1.22, 1.16, 1.0), smoothstep(0.25, 0.7, tall)), mk.r);
          diffuseColor.rgb *= mix(0.9 + 0.2 * turf, 1., max(mk.r, max(mk.g, mk.b)));
          diffuseColor.rgb *= mix(1., 0.86 + 0.26 * sandH, mk.g);
          diffuseColor.rgb = mix(diffuseColor.rgb, uRock, steep * 0.9);
          diffuseColor.rgb *= mix(1., 0.45 + 0.95 * rockH, mk.b);
          hdRough = mix(0.93, 0.8, mk.b);`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = hdRough;')
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          { // light catches the grain up close and lets go of it far off, where it would only shimmer
            float fade = 1. - smoothstep(40., 260., length(vViewPosition));
            float hh = hdH * 0.34 * fade;
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1);
            vec3 gr = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2);
            normal = normalize(abs(det) * normal - gr);
          }`,
        );
  };
  m.customProgramCacheKey = () => `hd-ground-${masked}`;
  m.needsUpdate = true;
  return m;
}

// Blades of grass: tufts on a grid that travels with the camera, each one standing on the ground it finds there, as
// long as that turf is. All of it is worked out on the graphics chip.
const CELL = 0.95;
function tuft(blades: number) {
  const pos: number[] = [];
  const tip: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + (i % 2) * 0.7;
    const r = 0.1 + (i % 3) * 0.17;
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    const wx = Math.cos(a + 1.3) * 0.04;
    const wz = Math.sin(a + 1.3) * 0.04;
    const h = 0.72 + ((i * 37) % 10) / 22;
    const lx = Math.cos(a) * 0.28 * h;
    const lz = Math.sin(a) * 0.28 * h;
    pos.push(cx - wx, 0, cz - wz, cx + wx, 0, cz + wz, cx + lx, h, cz + lz);
    tip.push(0, 0, 1);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
  return g;
}

export function grass(h: Hole, u: Ground['uniforms'], map: THREE.Texture) {
  if (h.theme === 'alpine' || h.theme === 'northpole' || h.theme === 'arena') return null;
  const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const side = touch ? 96 : 140;
  const g = tuft(touch ? 7 : 9);
  const cells: [number, number][] = [];
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) cells.push([i - side / 2, j - side / 2]);
  // nearest first, so drawing fewer trims the far edge
  cells.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
  g.setAttribute('cell', new THREE.InstancedBufferAttribute(Float32Array.from(cells.flat()), 2));
  g.instanceCount = cells.length;
  const own = { uTime: { value: 0 }, uAt: { value: new THREE.Vector2() }, uBall: { value: new THREE.Vector3(0, -999, 0) }, uReach: { value: (side / 2) * CELL }, uMap: { value: map }, uWind: { value: new THREE.Vector2(0.3, 0) } };
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, own);
    sh.vertexShader =
      `attribute vec2 cell; attribute float tip; varying vec3 vCol; uniform float uTime, uReach; uniform vec2 uAt, uWind; uniform vec3 uBall; uniform sampler2D uMap, uMask, uDet; uniform vec4 uBounds;\n${HEIGHT_GLSL}${GRADE}
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n` +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        vec2 id = floor(uAt / ${CELL.toFixed(2)}) + cell;
        vec2 rnd = vec2(h21(id * 0.137), h21(id * 0.173 + 7.1));
        vec2 at = (id + rnd) * ${CELL.toFixed(2)};
        vec2 muv = vec2((at.x - uBounds.x) / (uBounds.z - uBounds.x), (-at.y - uBounds.y) / (uBounds.w - uBounds.y));
        vec3 mk = textureLod(uMask, muv, 0.).rgb;
        float inside = step(0.002, muv.x) * step(muv.x, 0.998) * step(0.002, muv.y) * step(muv.y, 0.998);
        float edge = 1. - smoothstep(0.72, 1., length(at - uAt) / uReach);
        float gy = groundH(at);
        float slope = abs(groundNear(at + vec2(1.5, 0.)) - gy) + abs(groundNear(at + vec2(0., 1.5)) - gy);
        // long in the rough, a nap on the fairway, none on the green, the sand or the rock
        float len = smoothstep(0.1, 1., mk.r) * 0.95 + mk.r * 0.22;
        float clump = textureLod(uDet, at / 23., 2.).g;
        len *= (0.45 + rnd.x * 0.6 + clump * 0.5) * edge * inside * step(mk.g + mk.b, 0.3) * step(slope, 1.9);
        // trodden down round the ball, so you can always see it
        float near = smoothstep(0.7, 3.2, length(at - uBall.xz));
        len *= mix(0.3, 1., near);
        float c = cos(rnd.y * 6.283), s = sin(rnd.y * 6.283);
        vec3 bl = position; bl.xz = mat2(c, s, -s, c) * bl.xz; bl.xz *= 0.8 + mk.r * 0.7;
        float sway = sin(uTime * 1.9 + at.x * 0.11 + at.y * 0.07) * 0.5 + sin(uTime * 3.7 + at.x * 0.4) * 0.2 + 0.6;
        vec3 transformed = vec3(at.x + bl.x, gy - 0.03 + bl.y * len, at.y + bl.z);
        transformed.xz += uWind * sway * tip * len;
        if (len < 0.03) transformed = vec3(0., -9999., 0.);
        vec4 dl = textureLod(uDet, at / 170., 0.);
        vCol = turfGrade(textureLod(uMap, muv, 1.).rgb, smoothstep(0.25, 0.75, dl.r * 0.5 + dl.a * 0.5), 0.5);
        vCol *= mix(0.72, 1.16 + rnd.x * 0.22, tip);
        vCol = mix(vCol, vCol * vec3(1.2, 1.08, 0.8), tip * rnd.y * 0.6);`,
      );
    sh.fragmentShader =
      'varying vec3 vCol;\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', 'diffuseColor.rgb = vCol;')
        // lit like the ground they stand on, both sides alike
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', '');
  };
  m.customProgramCacheKey = () => 'hd-grass';
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.name = 'hd-grass';
  return {
    mesh,
    update: (clock: number, eye: THREE.Vector3, dir: THREE.Vector3, ball: THREE.Vector3, wind: { x: number; y: number }) => {
      own.uTime.value = clock;
      const f = Math.hypot(dir.x, dir.z) || 1;
      // the patch sits ahead of the camera, where you're looking
      own.uAt.value.set(eye.x + (dir.x / f) * own.uReach.value * 0.72, eye.z + (dir.z / f) * own.uReach.value * 0.72);
      own.uBall.value.copy(ball);
      own.uWind.value.set(wind.x * 0.05, -wind.y * 0.05);
      g.instanceCount = Math.round(cells.length * [0.3, 0.6, 1][hdQuality.level]);
      own.uReach.value = (side / 2) * CELL * Math.sqrt([0.3, 0.6, 1][hdQuality.level]);
    },
  };
}
