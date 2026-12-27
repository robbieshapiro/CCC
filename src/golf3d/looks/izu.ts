// The Izu Springs (Jan 10): the Izu Peninsula in Japan on a still, clear January morning. Low gold light, a little mist, the
// first cherry blossom of the year drifting down, steam off the hot springs, tea in clipped rows, dark lava rock, a
// steel-blue sea, and Mount Fuji white over everything. Its trees are in izutrees.ts and its life (capybaras in the
// bath, monkeys, deer, herons, kites, people out for a walk) in izulife.ts. Scenery only: a ball goes straight through it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim, Kit } from '../kits';
import { mat, mesh } from '../props';
import { heightAt, inPoly, levelOf, surfaceAt } from '../terrain';
import type { Decor, Hole, V2 } from '../types';
import { fuse } from './aotearoa';
import { openWater } from './gulflife';
import { falls } from './lakes';
import { bathers, dancer, heron, izuLife, monkeys, pickers, sika, stroll, tanuki } from './izulife';
import { loose, tree, wood, type Kind } from './izutrees';

const SEA = '#1f6f93';
const LAVA = ['#4a4744', '#3f3d3c', '#565250', '#46423e'];
const RED = '#d8371f'; // vermilion
const INK = '#262220';
const TILE = '#3d4348';
const TIMBER = '#5a3f2c';
const PLASTER = '#f1ebdc';

// how far the water's surface sits above the ground at a decor's spot (0 on dry land)
function afloat(h: Hole, d: V2) {
  const w = h.water.find((wt) => inPoly(d, wt.poly)) ?? (inPoly(d, h.border) ? undefined : h.water.find((wt) => wt.look === 'sea'));
  return w ? Math.max(0, levelOf(w) - heightAt(h, d.x, d.y)) : 0;
}
const box = (w: number, t: number, d: number, c: string, x = 0, y = 0, z = 0) => {
  const o = mesh(new THREE.BoxGeometry(w, t, d), mat(c));
  o.position.set(x, y, z);
  return o;
};
const rod = (r: number, len: number, c: string, x = 0, y = 0, z = 0, r2 = r) => {
  const o = mesh(new THREE.CylinderGeometry(r2, r, len, 10), mat(c));
  o.position.set(x, y, z);
  return o;
};

// A Japanese roof: hipped, sweeping out and turning up at the corners, dark tile with a ridge along the top. Its eaves
// are at y = 0. w, d: how far the eaves reach; rise: up to the ridge; ridge: how long that is (0: it comes to a point)
function roof(w: number, d: number, rise: number, ridge: number, color = TILE) {
  const N = 8; // along each side
  const K = 5; // eaves to ridge
  const ring = (t: number) => {
    // pulled in quickly at first, then steeper: the sweep
    const hx = w / 2 + (ridge / 2 - w / 2) * t;
    const hz = (d / 2) * (1 - t);
    const y = rise * t ** 1.55;
    const out: number[][] = [];
    const corners = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]];
    for (let s = 0; s < 4; s++)
      for (let i = 0; i < N; i++) {
        const u = i / N;
        const [a, b] = [corners[s], corners[(s + 1) % 4]];
        const lift = (2 * Math.abs(u - 0.5)) ** 4 * rise * 0.2 * (1 - t);
        out.push([a[0] + (b[0] - a[0]) * u, y + lift, a[1] + (b[1] - a[1]) * u]);
      }
    return out;
  };
  const pos: number[] = [];
  for (let k = 0; k < K; k++) {
    const lo = ring(k / K);
    const hi = ring((k + 1) / K);
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      pos.push(...lo[i], ...lo[j], ...hi[j], ...lo[i], ...hi[j], ...hi[i]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(mesh(geo, mat(color)));
  g.add(box(w * 0.94, 0.5, d * 0.94, TIMBER, 0, 0.1, 0));
  if (ridge) g.add(box(ridge + 1.6, 0.9, 1, INK, 0, rise + 0.2, 0));
  return g;
}

// a room: plaster walls between dark posts, paper screens along the front, a veranda
function room(w: number, t: number, d: number, glow = false) {
  const g = new THREE.Group();
  g.add(box(w + 3, 1.2, d + 3, TIMBER, 0, 0.6, 0), box(w, t, d, PLASTER, 0, 1.2 + t / 2, 0));
  const n = Math.max(3, Math.round(w / 5));
  for (let i = 0; i <= n; i++) for (const z of [-1, 1]) g.add(box(0.5, t, 0.5, INK, -w / 2 + (i * w) / n, 1.2 + t / 2, (z * d) / 2));
  for (const z of [-1, 1]) g.add(box(w, 0.4, 0.4, INK, 0, 1.2 + t * 0.68, (z * d) / 2 + z * 0.1));
  for (let i = 0; i < n; i++) if (i % 3 !== 1) g.add(box(w / n - 1, t * 0.58, 0.2, glow ? '#ffdf9e' : '#fbf6e6', -w / 2 + ((i + 0.5) * w) / n, 1.4 + t * 0.32, d / 2 + 0.1));
  return g;
}

// the tea house: one low room under a big sweeping roof, a red parasol and a bench out front
function teahouse() {
  const g = new THREE.Group();
  g.add(room(24, 8, 15), roof(34, 25, 9, 14).translateY(9.4));
  g.add(rod(0.15, 9, TIMBER, 11, 4.5, 14));
  const shade = mesh(new THREE.ConeGeometry(5, 1.8, 14), mat(RED));
  shade.position.set(11, 9.2, 14);
  g.add(shade, box(6, 0.4, 2.6, '#b3261e', 11, 1.8, 15), box(5, 1.6, 1.8, TIMBER, 11, 0.8, 15));
  return fuse(g);
}

// the old inn: two storeys, long, lamps lit behind the paper, a gatehouse at one end
function ryokan() {
  const g = new THREE.Group();
  g.add(room(66, 9, 20, true), roof(76, 30, 6, 58).translateY(10.4));
  g.add(room(44, 8, 15, true).translateY(14), roof(56, 26, 9, 34).translateY(23.4));
  g.add(room(16, 9, 14).translateX(42).translateZ(8), roof(24, 22, 7, 8).translateX(42).translateY(10.4).translateZ(8));
  return fuse(g);
}

// a temple hall: stone steps, red posts, a great roof
function temple() {
  const g = new THREE.Group();
  g.add(box(40, 3, 30, '#a8a49a', 0, 1.5, 0), box(14, 1.6, 6, '#a8a49a', 0, 0.8, 17));
  g.add(box(26, 11, 17, PLASTER, 0, 8.5, 0));
  for (const x of [-15, -9, -3, 3, 9, 15]) for (const z of [-11, 11]) g.add(rod(0.7, 11, RED, x, 8.5, z));
  g.add(box(8, 8, 0.4, INK, 0, 7, 8.8), box(33, 1.4, 24, RED, 0, 14.4, 0), roof(46, 36, 14, 20).translateY(15));
  return fuse(g);
}

// a five-storey pagoda: smaller and smaller roofs, a bronze spire on the top
function pagoda() {
  const g = new THREE.Group();
  g.add(box(24, 3, 24, '#a8a49a', 0, 1.5, 0));
  let y = 3;
  for (let i = 0; i < 5; i++) {
    const w = 15 - i * 1.7;
    g.add(box(w, 7, w, PLASTER, 0, y + 3.5, 0), box(w + 3, 0.6, w + 3, RED, 0, y + 0.5, 0), box(w + 2.4, 1, w + 2.4, RED, 0, y + 7.2, 0));
    for (const x of [-1, 0, 1]) for (const z of [-1, 1]) g.add(rod(0.4, 7, RED, (x * w) / 2, y + 3.5, (z * w) / 2 + z * 0.1), rod(0.4, 7, RED, (z * w) / 2, y + 3.5, (x * w) / 2));
    g.add(roof(w + 13, w + 13, i === 4 ? 6 : 4, 0).translateY(y + 7.6));
    y += 10.4;
  }
  g.add(rod(0.3, 15, '#7b6a3a', 0, y + 8, 0, 0.12));
  for (let i = 0; i < 6; i++) g.add(rod(1.3 - i * 0.12, 0.35, '#7b6a3a', 0, y + 4.4 + i * 1.4, 0));
  return fuse(g);
}

// A torii `tall` ft high: two leaning posts, the great curved lintel with a black cap, a tie beam and its tablet. legs: braced
// by smaller posts fore and aft, as the ones that stand in the sea are
function torii(tall: number, legs = false) {
  const g = new THREE.Group();
  const s = tall / 38;
  const half = 19 * s;
  const y = tall * 0.95;
  for (const x of [-1, 1]) {
    const post = rod(2.4 * s, tall + 10 * s, RED, x * half, tall / 2 - 5 * s, 0, 1.9 * s);
    g.add(post, rod(2.8 * s, 1.6 * s, INK, x * half, legs ? 6 * s : 0.8 * s, 0));
    if (legs)
      for (const z of [-1, 1]) {
        g.add(rod(1.2 * s, 30 * s, RED, x * half, 8 * s, z * 9 * s, 1));
        g.add(box(1 * s, 1.4 * s, 18 * s, RED, x * half, 18 * s, 0), box(3.4 * s, 0.9 * s, 3.4 * s, INK, x * half, 23.4 * s, z * 9 * s));
      }
  }
  // the lintel, turned up at the ends
  const n = 11;
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1;
    const x = u * half * 1.55;
    const up = Math.abs(u) ** 2.6 * 3.4 * s;
    const piece = box((half * 3.1) / (n - 1) + 0.4, 2.6 * s, 3.4 * s, RED, x, y + up, 0);
    const cap = box((half * 3.1) / (n - 1) + 0.6, 1.1 * s, 4.6 * s, INK, x, y + 1.8 * s + up, 0);
    piece.rotation.z = cap.rotation.z = Math.sign(u) * Math.abs(u) ** 1.6 * 0.3;
    g.add(piece, cap);
  }
  g.add(box(half * 2.6, 2.2 * s, 2 * s, RED, 0, y - 7.5 * s, 0), box(3.4 * s, 5 * s, 1 * s, INK, 0, y - 3.6 * s, 0.9 * s), box(2.4 * s, 4 * s, 1.1 * s, '#d9b04a', 0, y - 3.6 * s, 1 * s));
  return fuse(g);
}

// a stone lantern, a little light in it
function lantern() {
  const g = new THREE.Group();
  const stone = '#9a978d';
  g.add(rod(1.3, 0.8, stone, 0, 0.4, 0), rod(0.5, 3.4, stone, 0, 2.4, 0), rod(1.1, 0.7, stone, 0, 4.3, 0), box(1.5, 1.5, 1.5, stone, 0, 5.4, 0));
  const top = mesh(new THREE.ConeGeometry(1.9, 1.3, 6), mat(stone));
  top.position.y = 6.8;
  g.add(top);
  fuse(g);
  const lit = mesh(new THREE.BoxGeometry(1.55, 0.8, 0.8), mat('#ffd98a', { emissive: '#ffb84a' }), false);
  lit.position.y = 5.4;
  const lit2 = lit.clone();
  lit2.rotation.y = Math.PI / 2;
  g.add(lit, lit2);
  return g;
}

// a red drum bridge `len` ft long, arched, over whatever is under it; along x
function redBridge(len: number, color = RED, arch = 5) {
  const g = new THREE.Group();
  const n = 14;
  const at = (i: number) => ({ x: (i / n - 0.5) * len, y: Math.sin((i / n) * Math.PI) * arch });
  for (let i = 0; i < n; i++) {
    const a = at(i);
    const b = at(i + 1);
    const l = Math.hypot(b.x - a.x, b.y - a.y) + 0.15;
    const tilt = Math.atan2(b.y - a.y, b.x - a.x);
    for (const z of [-8.6, 8.6]) {
      const beam = box(l, 1.4, 0.8, color, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.4, z);
      const rail = box(l, 0.5, 0.6, color, (a.x + b.x) / 2, (a.y + b.y) / 2 + 4.2, z);
      beam.rotation.z = rail.rotation.z = tilt;
      g.add(beam, rail);
      if (i % 2 === 0) g.add(rod(0.36, 4.4, color, a.x, a.y + 2.4, z), rod(0.5, 0.8, '#c9a03c', a.x, a.y + 4.9, z));
    }
  }
  return fuse(g);
}

// clipped tea in long rows, following the ground, over a block `size` [across, along]; none of it on anything mown
function teaRows(h: Hole, d: Decor) {
  const [across, along] = d.size ?? [160, 160];
  const at: [number, number][] = [];
  for (let x = -across / 2; x <= across / 2; x += 9)
    for (let y = -along / 2; y <= along / 2; y += 5) {
      // the rows bend with the hill
      const p = { x: d.x + x + Math.sin(y / 34) * 9, y: d.y + y };
      if (((x / 2) ** 2 + (y / 2) ** 2) * 4 > (across / 2) ** 2) continue;
      if (![0, 8, -8].every((o) => surfaceAt(h, { x: p.x + o, y: p.y }) === 'rough')) continue;
      if (h.decor.some((o) => o !== d && Math.hypot(o.x - p.x, o.y - p.y) < 14)) continue;
      at.push([p.x, p.y]);
    }
  const o = new THREE.InstancedMesh(new THREE.BoxGeometry(5.4, 3.4, 5.6), mat('#4f8a34'), Math.max(1, at.length));
  const m = new THREE.Matrix4();
  const base = heightAt(h, d.x, d.y);
  at.forEach(([x, y], i) => o.setMatrixAt(i, m.makeTranslation(x - d.x, heightAt(h, x, y) - base + 1, -(y - d.y))));
  o.count = at.length;
  o.castShadow = o.receiveShadow = true;
  o.userData.hd = 'leaf';
  const g = new THREE.Group();
  g.add(o);
  return g;
}

// steam lying on hot water and rising off it, over `size` [across, along]
let puff: THREE.Texture | null = null;
function steam(h: Hole, d: Decor, anim: Anim) {
  if (!puff) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    const f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, 'rgba(255,255,255,0.55)');
    f.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = f;
    x.fillRect(0, 0, 64, 64);
    puff = new THREE.CanvasTexture(c);
  }
  const g = new THREE.Group();
  const [w, l] = d.size ?? [30, 30];
  const y = afloat(h, d);
  const rng = makeRng(`steam:${d.x}:${d.y}`);
  const all = Array.from({ length: 9 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff!, transparent: true, depthWrite: false, opacity: 0.5 }));
    g.add(s);
    return { s, x: (rng.next() - 0.5) * w, z: (rng.next() - 0.5) * l, at: i / 9 + rng.next() * 0.1, k: 12 + rng.next() * 8 };
  });
  anim.push((clock) =>
    all.forEach(({ s, x, z, at, k }) => {
      const t = (clock * 0.07 + at) % 1;
      s.position.set(x + Math.sin(clock * 0.3 + at * 9) * 2 + t * 4, y + 1 + t * 20, z);
      s.scale.setScalar(k * (0.6 + t));
      s.material.opacity = 0.5 * Math.sin(Math.PI * t);
    }),
  );
  return g;
}

// the bath house (the apres spot, tapped between shots): a cedar hut with a blue curtain over the door, a warming
// kettle, little cups on a tray, sake barrels stacked by the wall
function bathhouse() {
  const g = new THREE.Group();
  g.add(room(18, 8, 13), roof(26, 21, 7, 9).translateY(9.4));
  for (const x of [-1.9, 0, 1.9]) g.add(box(1.7, 3, 0.2, '#24509a', x, 7, 7.2));
  g.add(rod(0.6, 0.3, '#ffffff', 0, 7.2, 7.4));
  for (const [x, y] of [[-7, 1.4], [-10, 1.4], [-8.5, 4]]) g.add(rod(1.5, 2.6, '#e9ddc0', x, y, 9), rod(1.55, 0.5, RED, x, y, 9));
  g.add(box(5, 1.6, 2.6, TIMBER, 7, 0.8, 10), box(3, 0.2, 1.8, INK, 7, 1.7, 10));
  for (const x of [6, 7, 8]) g.add(rod(0.22, 0.5, '#f7f4ea', x, 2, 10.3));
  g.add(rod(0.4, 1.1, '#f7f4ea', 7, 2.3, 9.6, 0.22));
  return fuse(g);
}

// the footbridge over the gash, along x for `len` ft: planks on cables, sagging, swaying a little, two walkers crossing
function hangingBridge(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const len = d.scale ?? 110;
  const turn = d.rot ?? 0;
  // from the ground at one end to the ground at the other
  const end = (s: number) => heightAt(h, d.x + (Math.cos(turn) * s * len) / 2, d.y + (Math.sin(turn) * s * len) / 2) - heightAt(h, d.x, d.y);
  const [y0, y1] = [end(-1) + 1, end(1) + 1];
  const deck = (u: number) => y0 + (y1 - y0) * u - 4 * u * (1 - u) * 7;
  const top = (u: number) => y0 + (y1 - y0) * u + 17 - 4 * u * (1 - u) * 19;
  const sway = new THREE.Group();
  const n = 34;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const x = (u - 0.5) * len;
    sway.add(box(len / n - 0.35, 0.4, 5.4, '#8a6a4a', x, deck(u), 0));
    for (const z of [-2.8, 2.8]) {
      const rail = box(len / n + 0.4, 0.22, 0.22, '#d9d4c6', x, deck(u) + 3.6, z);
      const cable = box(len / n + 1.4, 0.3, 0.3, '#4a4a4c', x, top(u), z);
      cable.rotation.z = Math.atan2(top(u + 0.01) - top(u - 0.01), 0.02 * len);
      sway.add(rail, cable);
      if (i % 2) sway.add(rod(0.07, top(u) - deck(u), '#d9d4c6', x, (top(u) + deck(u)) / 2, z));
    }
  }
  fuse(sway);
  g.add(sway);
  for (const [s, y] of [[-1, y0], [1, y1]] as const) for (const z of [-3.4, 3.4]) g.add(rod(0.8, 24, '#b8b2a2', (s * len) / 2, y + 7, z));
  const pair = stroll({ ...d, size: [len * 0.9, 0, 0] }, anim, (u) => deck(u) + 0.2);
  g.add(pair);
  anim.push((clock) => (sway.rotation.x = Math.sin(clock * 0.8) * 0.02));
  return g;
}

// the white lighthouse on the lava coast
function lighthouse(anim: Anim) {
  const g = new THREE.Group();
  g.add(rod(7, 34, '#f6f5ef', 0, 17, 0, 5), rod(6.4, 1.2, '#f6f5ef', 0, 34.4, 0), rod(3.4, 6, '#3a5566', 0, 38, 0), rod(4, 0.6, '#f6f5ef', 0, 41, 0));
  g.add(mesh(new THREE.SphereGeometry(3.4, 12, 6, 0, 6.3, 0, 1.6), mat('#d9dcd8')).translateY(41.2));
  fuse(g);
  const lamp = mesh(new THREE.BoxGeometry(7.2, 2, 1), mat('#fff0b8', { emissive: '#ffdf80' }), false);
  lamp.position.y = 38;
  g.add(lamp);
  anim.push((clock) => (lamp.rotation.y = clock * 0.8));
  return g;
}

// a little wooden fishing boat, its lamps strung along the side for the night's squid; at anchor, or working along
function fishingBoat(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  const seed = Math.abs(d.x + d.y);
  const hull = mesh(new THREE.CylinderGeometry(5, 2.6, 5, 4, 1), mat('#f4f2ea'));
  hull.rotation.y = Math.PI / 4;
  const stretch = new THREE.Group();
  stretch.scale.set(3.6, 1, 1);
  stretch.add(hull);
  boat.add(stretch.translateY(1.6), box(25.6, 0.8, 7.4, d.color ?? '#2f8f7a', 0, 3.9, 0), box(6, 5.4, 4.6, '#f4f2ea', -5, 6.8, 0), box(6.1, 1.6, 4.7, '#2b3a44', -5, 7.8, 0));
  boat.add(rod(0.2, 13, '#6a5a48', 4, 10, 0), rod(0.12, 20, '#6a5a48', 0, 13, 0).rotateZ(Math.PI / 2));
  for (let i = 0; i < 6; i++) boat.add(rod(0.5, 1, '#fff4c8', -7 + i * 2.9, 12, 0, 0.4));
  fuse(boat);
  g.add(boat);
  const len = d.size?.[0] ?? 0;
  const y = afloat(h, d);
  anim.push((clock) => {
    boat.position.y = y + Math.sin(clock * 0.8 + seed) * 0.25;
    boat.rotation.z = Math.sin(clock * 0.9 + seed) * 0.035;
    if (!len) return;
    const t = (clock * 0.008 + seed) % 2;
    boat.position.x = ((t < 1 ? t : 2 - t) - 0.5) * len;
    boat.rotation.y = t < 1 ? 0 : Math.PI;
  });
  return g;
}

// the little coast train, blue and cream, running past beyond the trees every half minute or so
function train(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const cars = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const x = i * 37;
    cars.add(box(35, 9, 8.4, '#f3efe2', x, 6.4, 0), box(35.1, 2.4, 8.6, '#1f7fa8', x, 3.4, 0), box(34, 0.8, 7.6, '#9aa0a2', x, 11.2, 0));
    for (let k = 0; k < 6; k++) cars.add(box(3.8, 3, 8.7, '#27343c', x - 13.5 + k * 5.4, 7.8, 0));
  }
  fuse(cars);
  g.add(cars);
  const len = d.size?.[0] ?? 900;
  const base = heightAt(h, d.x, d.y);
  const c = Math.cos(d.rot ?? 0);
  const s = Math.sin(d.rot ?? 0);
  anim.push((clock) => {
    const t = ((clock + 6) % 34) / 14;
    cars.visible = t < 1;
    if (t >= 1) return;
    const x = (t - 0.5) * len;
    cars.position.set(x, Math.max(0, heightAt(h, d.x + c * x, d.y + s * x) - base), 0);
  });
  return g;
}

// lava rock: dark, broken, solid
function lavaRock(hgt: number, seed: number) {
  const g = new THREE.Group();
  const rng = makeRng(`lava:${seed}`);
  for (let i = 0; i < 3; i++) {
    const k = i ? 0.45 + rng.next() * 0.2 : 0.8;
    const o = mesh(new THREE.DodecahedronGeometry(1, 0), mat(LAVA[(seed + i) % LAVA.length < 0 ? 0 : (seed + i) % LAVA.length]));
    o.scale.set(hgt * k * 0.62, hgt * k * 0.66, hgt * k * 0.62);
    o.position.set(i ? (rng.next() - 0.5) * hgt * 0.8 : 0, hgt * k * 0.4, i ? (rng.next() - 0.5) * hgt * 0.8 : 0);
    o.rotation.y = seed + i * 2;
    g.add(o);
  }
  return g;
}

// Mount Fuji, a long way off and enormous, white to the shoulders
function fuji() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.ConeGeometry(1050, 720, 24, 1), mat('#6b7f9c'), false).translateY(360));
  g.add(mesh(new THREE.ConeGeometry(420, 290, 24, 1), mat('#f7f9fc'), false).translateY(578));
  g.userData.peak = { h: 760, r: 1000, seed: 4, rock: '#66789a', low: '#4f6f6a', snow: 0.5, cone: true };
  return g;
}

const TREES = new Set(['sakura', 'matsu', 'sugi', 'bamboo']);

export const izu: Kit = {
  surface: { green: '#57a550', fairway: '#69a943', fringe: '#5a9a3d', rough: '#7f8f45', sand: '#b9ab92', path: '#b7ab98', rock: '#55504b', cinder: '#c9bb9d' },
  floor: '#6d7f41',
  lake: '#3f8f8c',
  sea: SEA,
  light: { sky: '#eaf2fb', ground: '#6f7a4e', hemi: 1.05, sunColor: '#ffe6c2', sun: 2.9, fog: '#c9dbea', near: 900, far: 3300, env: 0.85 },
  skyColors: ['#2a68b8', '#86b8e2', '#f3dfd8'],
  sun: { color: '#fff4dc', at: [-900, 520, 300], size: 42, glow: '#ffe2c0' },
  clouds: true,
  // blossom, coming down slowly
  drift: { colors: ['#f6c3d2', '#fbdde6', '#eea4bb', '#ffffff'], size: 0.24, fall: 0.55, count: 150 },
  rail: true,
  post(_h, p) {
    const seed = Math.round(p.x * 3 + p.y);
    if (p.look && TREES.has(p.look)) return tree(p.look as Kind, p.h, seed);
    // (the great gate is one piece, drawn by its decor)
    if (p.look === 'torii') return new THREE.Group();
    if (p.look === 'rock') {
      const t = lavaRock(p.h, Math.abs(seed));
      t.userData.solid = true;
      return t;
    }
    return null;
  },
  decor(h, d, anim) {
    const seed = Math.round(d.x + d.y);
    if (d.kind === 'teahouse') return teahouse();
    if (d.kind === 'ryokan') return ryokan();
    if (d.kind === 'temple' || d.kind === 'shrine') return temple();
    if (d.kind === 'pagoda') return pagoda();
    if (d.kind === 'torii') return torii(d.scale ?? 14);
    if (d.kind === 'greatgate') return torii(d.scale ?? 38, true);
    if (d.kind === 'stonelantern') return lantern();
    if (d.kind === 'redbridge') return redBridge(d.scale ?? 50, RED, 1.2);
    if (d.kind === 'stonebridge') return redBridge(d.scale ?? 50, '#9a978d', 1);
    if (d.kind === 'tearows') return teaRows(h, d);
    if (d.kind === 'steam') return steam(h, d, anim);
    if (d.kind === 'bathhouse') return bathhouse();
    if (d.kind === 'hangingbridge') return hangingBridge(h, d, anim);
    if (d.kind === 'izulighthouse') return lighthouse(anim);
    if (d.kind === 'fishingboat') return fishingBoat(h, d, anim);
    if (d.kind === 'train') return train(h, d, anim);
    if (d.kind === 'falls' || d.kind === 'smallfalls') return falls(afloat(h, d), d.scale ?? 100, seed, anim, LAVA, [loose('matsu', 1), loose('sugi', 2)]);
    if (d.kind === 'capybaras') return bathers(afloat(h, d), d.size ?? [20, 40, 0], anim);
    if (d.kind === 'monkeys') return monkeys(anim, seed);
    if (d.kind === 'pickers') return pickers(anim);
    if (d.kind === 'tanuki') return tanuki();
    if (d.kind === 'deer') return sika(anim, seed);
    if (d.kind === 'heron') return heron(anim, seed);
    if (d.kind === 'dancer') return dancer(anim);
    if (d.kind === 'stroll') {
      const base = heightAt(h, d.x, d.y);
      const c = Math.cos(d.rot ?? 0);
      const s = Math.sin(d.rot ?? 0);
      const len = d.size?.[0] ?? 150;
      return stroll(d, anim, (u) => heightAt(h, d.x + c * (u - 0.5) * len, d.y + s * (u - 0.5) * len) - base);
    }
    return null;
  },
  frame(h: Hole, root, anim, floor) {
    const rng = makeRng(`izu:${h.id}`);
    const { x0, y0, x1, y1 } = h.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const open = openWater(h);
    for (const p of open.planes) {
      const sea = mesh(new THREE.PlaneGeometry(p.x1 - p.x0, p.y1 - p.y0), new THREE.MeshStandardMaterial({ color: SEA, roughness: 0.15, metalness: 0.2 }), false);
      sea.rotation.x = -Math.PI / 2;
      sea.position.set((p.x0 + p.x1) / 2, p.level - 0.1, -(p.y0 + p.y1) / 2);
      sea.userData.openWater = SEA;
      root.add(sea);
    }
    const wet = (x: number, y: number) => open.planes.some((p) => x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) || h.water.some((w) => inPoly({ x, y }, w.poly));
    // woods all round the grounds: cedars and pines, cherry trees among them
    const woods: Record<Kind, [number, number, number, number][]> = { sakura: [], matsu: [], sugi: [], bamboo: [] };
    for (let i = 0; i < 210; i++) {
      const side = Math.floor(rng.next() * 4);
      const t = rng.next();
      const off = 14 + rng.next() ** 1.4 * 150;
      const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 120 + (x1 - x0 + 240) * t;
      const y = side === 2 ? y0 - off : side === 3 ? y1 + off : y0 - 120 + (y1 - y0 + 240) * t;
      if (wet(x, y) || h.decor.some((d) => Math.hypot(d.x - x, d.y - y) < (d.kind === 'train' ? 12 : 48) || (d.kind === 'train' && Math.abs(d.x - x) < 16))) continue;
      const k = rng.next();
      const kind: Kind = k < 0.44 ? 'sugi' : k < 0.66 ? 'matsu' : k < 0.88 ? 'sakura' : 'bamboo';
      woods[kind].push([x, Math.max(floor, heightAt(h, x, y)) - 0.4, -y, 0.85 + rng.next() * 0.45]);
    }
    for (const [kind, at] of Object.entries(woods) as [Kind, [number, number, number, number][]][]) if (at.length) root.add(wood(kind, at, 1));
    // the hills of the peninsula, wooded and blue with distance, on the land side only
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rng.next() * 0.2;
      const r = 1000 + rng.next() * 500;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (wet(x, y)) continue;
      const tall = 120 + rng.next() * 150;
      const wide = 260 + rng.next() * 170;
      const o = mesh(new THREE.ConeGeometry(wide, tall, 8, 1), mat('#5b7a58'), false);
      o.position.set(x, floor + tall / 2 - 20, -y);
      o.userData.peak = { h: tall, r: wide, seed: i + 3, rock: '#56705a', low: '#4a6a3c', snow: 0, base: -tall / 2 };
      root.add(o);
    }
    // and Fuji, over the green, a little to the left of the flag
    const way = Math.atan2(h.cup.x - h.tee.x, h.cup.y - h.tee.y) - 0.2;
    const f = fuji();
    f.position.set(cx + Math.sin(way) * 1750, floor - 40, -(cy + Math.cos(way) * 1750));
    root.add(f);
    root.add(izuLife(h, floor, anim));
  },
};
