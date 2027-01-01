// The long drive's mountain (Dec 28, Robbie: "make it better graphics to match new courses"): the country round the
// range, whatever the week's course. It was that course's own scenery, made for a hole a few hundred yards long, so the run
// stood in it like a plank (and New Zealand's needed a lake, and crashed). Now the run lies in a valley: a summit
// falling away behind the tee, walls either side, a lake at the far end and big peaks beyond, with yardage boards, a
// gallery where drives land and a gondola. PLACES dresses it as the week's course; a theme not listed gets green hills.
// Scenery only: the run, and so how far a drive goes, is practice/driverange.ts and nothing here touches it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { groundMaterial } from '../hd/ground';
import { cypress, leafyTree, mat, mesh, pine, textTexture } from '../props';
import { heightAt } from '../terrain';
import type { Hole } from '../types';
import { SCALE } from '../clubs';
import { snowFir } from './alpine';
import { compose, instanced } from './aotearoa';
import { stonePine } from './cape';
import { acacia, baobab } from './bushtrees';
import { loose } from './izutrees';
import { beech, lupin, LUPINS, tussock } from './southisland';

const u = (yd: number) => (yd * 3) / SCALE;
const step = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Place = {
  snow: number; // the height snow lies from (the tee is at 900, the valley floor 250); 9999 for none
  rock: string;
  low: string; // the peaks' lower slopes
  white: number; // how far down the peaks the snow comes
  water: string | null;
  tree: ((i: number) => THREE.Object3D)[];
  flowers?: boolean;
  mesa?: boolean;
  fuji?: boolean;
};
const GREEN: Place = { snow: 9999, rock: '#6f7a78', low: '#6d8a4c', white: 0.25, water: '#2f7f9a', tree: [() => pine(1.5), () => leafyTree(1.5)] };
const SNOWY: Place = { snow: -1, rock: '#6a7684', low: '#8fa0a8', white: 0.85, water: '#5f9fb8', tree: [(i) => snowFir(1.5, i), (i) => snowFir(1.9, i + 5)] };
const DRY: Place = { snow: 9999, rock: '#a8593a', low: '#a5805a', white: 0, water: null, tree: [() => cypress(0.8)], mesa: true };
const PLACES: Record<string, Place> = {
  lakes: { snow: 690, rock: '#64788a', low: '#7f9760', white: 0.6, water: '#2fabb8', tree: [(i) => beech(i + 1), (i) => beech(i + 4), (i) => beech(i + 7), () => beech(3, true)], flowers: true },
  cape: { snow: 9999, rock: '#8b867c', low: '#7d8a58', white: 0, water: '#1f7594', tree: [(i) => stonePine(34, i), (i) => stonePine(28, i + 3)] },
  safari: { snow: 9999, rock: '#7f766e', low: '#5f7d48', white: 0, water: '#3f7f86', tree: [(i) => acacia(30, i), (i) => acacia(24, i + 3), () => baobab(34, 1)] },
  izu: { snow: 9999, rock: '#5f6f74', low: '#57784a', white: 0, water: '#2b7f96', tree: [() => loose('sakura', 1), () => loose('sugi', 2), () => loose('sakura', 4), () => loose('matsu', 3)], fuji: true },
  alpine: SNOWY,
  northpole: SNOWY,
  canyon: DRY,
  desert: DRY,
};

// smooth noise, 0 to 1
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [f, g] = [step(0, 1, x - i), step(0, 1, y - j)];
  return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g;
}
const rough = (x: number, y: number) => noise(x / 190, y / 190) * 0.55 + noise(x / 74 + 9, y / 74) * 0.3 + noise(x / 27, y / 27 + 5) * 0.15;

const LAKE = 212;

// a lot of the same tree in a few draws, [x, height, z, size]: every ball of leaves one shape, scaled (as the realistic
// look wants it), and each other piece its own
export function grove(shape: THREE.Object3D, spots: [number, number, number, number][]) {
  const root = new THREE.Group();
  shape.updateMatrixWorld(true);
  const kinds = new Map<string, { geo: THREE.BufferGeometry; m: THREE.Material; at: THREE.Matrix4[] }>();
  shape.traverse((o) => {
    const p = o as THREE.Mesh;
    if (!p.isMesh) return;
    const ball = p.geometry.type === 'IcosahedronGeometry';
    const m = p.material as THREE.Material;
    const key = `${m.uuid}:${ball ? 'ball' : p.geometry.uuid}`;
    const k = kinds.get(key) ?? { geo: ball ? new THREE.IcosahedronGeometry(4, 0) : p.geometry, m, at: [] };
    const s = ball ? (p.geometry as THREE.IcosahedronGeometry).parameters.radius / 4 : 1;
    k.at.push(p.matrixWorld.clone().multiply(new THREE.Matrix4().makeScale(s, s, s)));
    kinds.set(key, k);
  });
  const spot = new THREE.Matrix4();
  const q = new THREE.Matrix4();
  for (const k of kinds.values()) {
    const o = new THREE.InstancedMesh(k.geo, k.m.clone(), spots.length * k.at.length);
    spots.forEach(([x, y, z, size], i) => {
      compose(x, y, z, i * 1.9, size, spot);
      k.at.forEach((m, j) => o.setMatrixAt(i * k.at.length + j, q.copy(spot).multiply(m)));
    });
    // (too far from the sun's shadow, and too many, to throw any)
    o.frustumCulled = false;
    root.add(o);
  }
  return root;
}

export function drivePeak(h: Hole, root: THREE.Group, anim: Anim, grass: string, ground?: Record<string, { value: unknown }>) {
  const place = PLACES[h.theme ?? ''] ?? GREEN;
  const rng = makeRng(`drivepeak:${h.id}`);
  const { x0, x1, y0, y1 } = h.bounds;
  // the run's own height, carried on past its ends: down off the back of the summit, and into the lake
  // (read just inside its edge: right on it there's no ground)
  const at = (y: number) => heightAt(h, x1 - 1, Math.max(y0 + 1, Math.min(y1 - 1, y)));
  const along = (y: number) => at(y) - (y < y0 ? ((y0 - y) / 390) ** 1.4 * 620 : y > y1 ? step(0, 420, y - y1) * 60 : 0);
  const land = (x: number, y: number) => {
    const d = Math.max(0, x > 0 ? x - x1 : x0 - x);
    const base = along(y);
    if (!d) return base;
    const n = rough(x, y);
    // up top the shoulders of the mountain fall away; lower down the valley's walls climb, then drop out of sight
    const valley = step(260, 900, y);
    const wall = (step(10, 780, d) * (1 - step(800, 1000, d)) * (210 + n * 330) + d * 0.04) * (1 - step(y1 - 250, y1 + 380, y));
    const spur = -(d ** 1.45) / 34 + (n - 0.42) * 95 * step(6, 110, d);
    return Math.max(LAKE - 12, base + spur * (1 - valley) + wall * valley + (rough(x * 3, y * 3) - 0.5) * 16 * step(4, 60, d));
  };

  // the mountainside, all round the run and stitched to its edge (a little under it, so no light shows through)
  const span = (a: number, b: number, by: number) => Array.from({ length: Math.ceil((b - a) / by) }, (_, i) => a + ((b - a) * i) / Math.ceil((b - a) / by));
  const xs = [...span(x0 - 1000, x0 - 200, 30), ...span(x0 - 200, x0, 14), x0, x0 + 5, 0, x1 - 5, x1, ...span(x1, x1 + 200, 14).slice(1), ...span(x1 + 200, x1 + 1000, 30), x1 + 1000];
  const ys = [...span(y0 - 440, y0, 24), y0, y0 + 5, ...span(y0 + 5, u(230), 14).slice(1), ...span(u(230), y1 - 5, 26), y1 - 5, y1, ...span(y1, y1 + 460, 26).slice(1), y1 + 460];
  const pos: number[] = [];
  for (const y of ys)
    for (const x of xs) {
      const inside = x > x0 && x < x1 && y > y0 && y < y1;
      pos.push(x, land(x, y) - (inside ? 3 : 0.1), -y);
    }
  const idx: number[] = [];
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < xs.length - 1; i++) {
      if (xs[i] >= x0 + 5 && xs[i + 1] <= x1 - 5 && ys[j] >= y0 + 5 && ys[j + 1] <= y1 - 5) continue;
      const k = j * xs.length + i;
      idx.push(k, k + 1, k + xs.length, k + 1, k + xs.length + 1, k + xs.length);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const turf = new THREE.MeshStandardMaterial({ color: grass, roughness: 1 });
  if (ground) {
    groundMaterial(turf, ground as Parameters<typeof groundMaterial>[1], false);
    // snow up high, on whatever isn't too steep to hold it, ragged at its edge
    const turned = turf.onBeforeCompile;
    turf.onBeforeCompile = (sh, r) => {
      turned.call(turf, sh, r);
      Object.assign(sh.uniforms, { uSnowAt: { value: place.snow }, uCrag: { value: new THREE.Color(place.rock) } });
      sh.fragmentShader = `uniform float uSnowAt; uniform vec3 uCrag;\n${sh.fragmentShader.replace(
        'hdRough = mix(0.93, 0.8, mk.b);',
        `hdRough = mix(0.93, 0.8, mk.b);
        float flat_ = normalize(vWn).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, uCrag * (0.4 + rockH * 0.9), smoothstep(0.78, 0.6, flat_ + (dL.a - 0.5) * 0.2));
        float off_ = smoothstep(4., 60., max(abs(p.x) - ${x1.toFixed(1)}, p.y - ${(-y0).toFixed(1)}));
        float snow_ = smoothstep(uSnowAt - 25., uSnowAt + 90., vWp.y + (dL.r + dM.a - 1.) * 190.) * smoothstep(0.55, 0.78, flat_ + (dM.r - 0.5) * 0.2) * off_;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 0.97), snow_);`,
      )}`;
    };
    turf.customProgramCacheKey = () => `hd-drivepeak-${h.bounds.x1}`;
  }
  const side = new THREE.Mesh(geo, turf);
  side.userData.hd = 'keep';
  side.receiveShadow = true;
  root.add(side);

  // beyond it, the plain out to the haze, and the lake the valley runs down to
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), new THREE.MeshStandardMaterial({ color: place.low, roughness: 1 }));
  plain.rotation.x = -Math.PI / 2;
  plain.position.y = LAKE - 8;
  plain.userData.hd = 'keep';
  root.add(plain);
  if (place.water) {
    const lake = mesh(new THREE.PlaneGeometry(9000, 3400), new THREE.MeshStandardMaterial({ color: place.water, roughness: 0.12, metalness: 0.2 }), false);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(0, LAKE, -(y1 + 60 + 1700));
    lake.userData.openWater = place.water;
    root.add(lake);
  }

  // the peaks: the big one across the water, a little off the line, and a wall of them down each side
  const put = (x: number, y: number, tall: number, r: number, seed: number, more: object = {}) => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.ConeGeometry(r, tall, 8, 2), mat(place.rock), false).translateY(tall / 2));
    g.position.set(x, LAKE - 14, -y);
    g.userData.peak = { h: tall, r, seed, rock: place.rock, low: place.low, snow: place.white, mesa: place.mesa, ...more };
    root.add(g);
  };
  if (place.fuji) put(380, 5400, 1500, 1500, 5, { cone: true, snow: 0.34, rock: '#5a6474' });
  else put(420, 5100, place.mesa ? 900 : 1380, 1150, 21, { snow: place.white && place.white + 0.1 });
  for (let i = 0; i < 12; i++) {
    const s = i % 2 ? 1 : -1;
    const y = 300 + Math.floor(i / 2) * 880 + rng.next() * 260;
    // (they close in on the lake, so there's always something behind the run)
    const x = s * ((y > 3600 ? 1500 : 1950) + rng.next() * 260);
    put(x, y, (place.mesa ? 520 : 700) + rng.next() * 380, 700 + rng.next() * 160, i + 2);
  }
  // low green hills along the far shore, so the big ones don't stand straight up out of the water
  if (place.water) for (let i = 0; i < 9; i++) put(-1700 + i * 430 + rng.next() * 160, 4150 + rng.next() * 240, 90 + rng.next() * 150, 380 + rng.next() * 120, i + 40, { rock: place.low, snow: 0 });
  for (const [x, y] of [[-900, 5700], [1500, 5900], [-700, -1500], [900, -1600]]) put(x, y, 780 + rng.next() * 260, 820, Math.abs(x) % 17);

  // woods on both walls, thickest low down and close to the run, thinning out up the hill
  const woods: [number, number, number, number][][] = place.tree.map(() => []);
  for (let i = 0; i < (place.mesa ? 90 : 420); i++) {
    const s = rng.next() < 0.5 ? -1 : 1;
    const y = u(250) + rng.next() * (y1 - u(250) + 120);
    const x = s * (x1 + 16 + rng.next() ** 1.7 * 430);
    const z = land(x, y);
    if (z > place.snow && place.snow > 0) continue;
    // clumps, with clearings between them
    if (noise(x / 120 + 40, y / 120) < 0.38) continue;
    // (the last kind is the rare one)
    const kind = rng.next() < 0.07 ? woods.length - 1 : Math.floor(rng.next() * Math.max(1, woods.length - 1));
    woods[kind].push([x, z - 0.6, -y, 1.1 + rng.next() * 0.8]);
  }
  place.tree.forEach((make, i) => woods[i].length && root.add(grove(make(i), woods[i])));

  // tussock and lupins round the summit and along the edges
  if (place.flowers) {
    const m = new THREE.Matrix4();
    const drift = (shape: THREE.BufferGeometry, n: number, size: number, at: () => [number, number]) => {
      const o = instanced(shape, n);
      for (let i = 0; i < n; i++) {
        const [x, y] = at();
        o.setMatrixAt(i, compose(x, land(x, y) - 0.2, -y, i, size * (0.8 + rng.next() * 0.5), m));
      }
      o.castShadow = false;
      o.frustumCulled = false;
      root.add(o);
    };
    const edge = (): [number, number] => [(rng.next() < 0.5 ? -1 : 1) * (x1 + 2 + rng.next() ** 2 * 90), u(260) + rng.next() * (y1 - u(260))];
    drift(tussock(), 260, 2, edge);
    LUPINS.forEach(([bloom, tip]) => {
      const beds = Array.from({ length: 5 }, edge);
      drift(lupin(bloom, tip), 60, 1.7, () => {
        const [x, y] = beds[Math.floor(rng.next() * beds.length)];
        return [x + (x > 0 ? 1 : -1) * rng.next() * 26, y + (rng.next() - 0.5) * 50];
      });
    });
  }

  // how far it's gone: a board either side of the run every two hundred yards
  const post = mat('#e9e4d6');
  for (let yd = 400; yd <= 1600; yd += 200) {
    const w = 36;
    const face = new THREE.MeshStandardMaterial({ map: textTexture([{ text: String(yd), font: '700 100px Georgia, serif', color: '#f6ecd2', y: 68 }], 256, 128, '#163b2c'), roughness: 0.8 });
    for (const s of [-1, 1]) {
      const b = new THREE.Group();
      b.add(mesh(new THREE.BoxGeometry(w + 1.6, w / 2 + 1.6, 1), post).translateY(w / 4 + 9));
      b.add(mesh(new THREE.PlaneGeometry(w, w / 2), face, false).translateY(w / 4 + 9).translateZ(0.6));
      for (const x of [-w / 3, w / 3]) b.add(mesh(new THREE.BoxGeometry(1, 10, 1), post).translateX(x).translateY(4.5));
      const x = s * (x1 - 14);
      b.position.set(x, heightAt(h, x, u(yd)), -u(yd));
      // turned in a little toward the middle of the run
      b.rotation.y = -s * 0.22;
      root.add(b);
    }
  }

  // the gallery, both sides where the big ones finish: half of them hopping while the other half stand
  const COATS = ['#d23b3b', '#2b6cd4', '#f2b134', '#2fa36b', '#f2f2f2', '#1f2a44', '#e8712a', '#163b2c'];
  const n = 130;
  for (let half = 0; half < 2; half++) {
    const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.95, 2.6, 3, 7), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.72, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      const x = s * (x1 + 3 + rng.next() * 20);
      const y = u(830 + rng.next() * 330);
      const z = land(x, y);
      body.setMatrixAt(i, m.makeTranslation(x, z + 2.2, -y));
      body.setColorAt(i, c.set(COATS[Math.floor(rng.next() * COATS.length)]));
      head.setMatrixAt(i, m.makeTranslation(x, z + 5, -y));
      head.setColorAt(i, c.set(['#f0c9a5', '#c99a6e', '#8d5a3b', '#f5d6b8'][i % 4]));
    }
    const g = new THREE.Group();
    g.add(body, head);
    for (const o of [body, head]) o.frustumCulled = false;
    root.add(g);
    anim.push((clock) => (g.position.y = Math.max(0, Math.sin(clock * 4 + half * Math.PI)) * 0.8));
  }

  // the gondola, from beside the tee down the right-hand wall
  const top = new THREE.Vector3(x1 + 34, land(x1 + 34, 30) + 26, -30);
  const foot = new THREE.Vector3(x1 + 120, land(x1 + 120, u(1000)) + 26, -u(1000));
  const steel = mat('#8d949a', { metal: 0.4 });
  const line = (k: number, off: number) => new THREE.Vector3().lerpVectors(top, foot, k).add(new THREE.Vector3(off, -Math.sin(k * Math.PI) * 60, 0));
  for (const off of [-7, 7]) root.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => line(i / 12, off))), 48, 0.35, 4), steel, false));
  for (const at of [top, foot]) {
    const hut = new THREE.Group();
    hut.add(mesh(new THREE.BoxGeometry(34, 20, 26), mat('#7d5a3c')).translateY(-16));
    const roof = mesh(new THREE.CylinderGeometry(0.1, 27, 11, 4, 1), mat('#3f464c'));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3;
    hut.add(roof);
    hut.position.copy(at);
    root.add(hut);
  }
  const cars = Array.from({ length: 10 }, (_, i) => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(7, 6, 5), mat(i % 2 ? '#c9302c' : '#f3efe4'), false).translateY(-9));
    g.add(mesh(new THREE.BoxGeometry(7.2, 2.4, 5.2), mat('#22323c', { rough: 0.2 }), false).translateY(-8.4));
    g.add(mesh(new THREE.BoxGeometry(0.5, 6, 0.5), steel, false).translateY(-3));
    root.add(g);
    return g;
  });
  anim.push((clock) =>
    cars.forEach((g, i) => {
      const k = (clock * 0.012 + i / cars.length) % 1;
      g.position.copy(k < 0.5 ? line(k * 2, 7) : line(2 - k * 2, -7));
    }),
  );
}
