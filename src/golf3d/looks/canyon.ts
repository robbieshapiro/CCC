// Red rock canyon country: banded sandstone, hoodoos and buttes, a slot of a canyon with a green river at the bottom,
// juniper and sage on the rims, and a hard blue sky with the late sun turning the rock to fire.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim, Kit } from '../kits';
import { mat, mesh } from '../props';
import { heightAt, inPoly, levelOf } from '../terrain';
import { desertLife, hiker, jeep } from './desertlife';
import type { Hole } from '../types';

const BANDS = ['#b4532f', '#c4673a', '#a84a2b', '#d4885a', '#9c4127', '#c87048'];

// a hoodoo: a stack of eroded drums, narrower in the middle, a harder cap on top
export function hoodoo(hgt: number, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`hoodoo:${seed}`);
  const n = Math.max(3, Math.round(hgt / 7));
  let y = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const r = 3.4 * (1 - 0.45 * Math.sin(t * Math.PI)) * (0.85 + rng.next() * 0.3);
    const step = hgt / n;
    const drum = mesh(new THREE.CylinderGeometry(r * 0.95, r, step, 9), mat(BANDS[(i + seed) % BANDS.length]));
    drum.position.y = y + step / 2;
    drum.rotation.y = rng.next();
    g.add(drum);
    y += step;
  }
  const cap = mesh(new THREE.CylinderGeometry(4.2, 3.2, 2.2, 9), mat('#8a6a52'));
  cap.position.y = y + 1;
  g.add(cap);
  return g;
}

// a butte on the skyline: a flat-topped block in bands, steep sides, scree at its foot
function butte(hgt: number, w: number, seed: number, snow = false) {
  const g = new THREE.Group();
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const t = i / layers;
    const r = w * (1 - t * 0.35);
    const ring = mesh(new THREE.CylinderGeometry(r * 0.93, r, hgt / layers, 7 + (seed % 3)), mat(BANDS[(i + seed) % BANDS.length]), false);
    ring.position.y = (hgt / layers) * (i + 0.5);
    g.add(ring);
  }
  // December: a dusting of snow on the high tops
  if (snow) {
    const cap = mesh(new THREE.CylinderGeometry(w * 0.66, w * 0.7, 3, 7 + (seed % 3)), mat('#f4f1ec', { rough: 0.8 }), false);
    cap.position.y = hgt + 1;
    g.add(cap);
  }
  const scree = mesh(new THREE.ConeGeometry(w * 1.5, hgt * 0.35, 9), mat('#b8714a'), false);
  scree.position.y = hgt * 0.17;
  g.add(scree);
  g.userData.peak = { h: hgt, r: w, seed, rock: '#b5623c', low: '#c98a5c', snow: 0, mesa: true };
  return g;
}

// a natural arch: two legs and a lintel, for the skyline or the edge of a hole
export function arch(span: number, hgt: number) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const leg = mesh(new THREE.CylinderGeometry(5, 8, hgt, 8), mat(BANDS[s > 0 ? 0 : 2]));
    leg.position.set((s * span) / 2, hgt / 2, 0);
    g.add(leg);
  }
  const top = mesh(new THREE.TorusGeometry(span / 2, 6, 6, 14, Math.PI), mat(BANDS[1]));
  top.position.y = hgt;
  g.add(top);
  return g;
}

// a juniper: twisted, low and dark
function juniper(scale = 1, seed = 0) {
  const g = new THREE.Group();
  const rng = makeRng(`juniper:${seed}`);
  const trunk = mesh(new THREE.CylinderGeometry(0.35, 0.6, 4, 6), mat('#6a5341'));
  trunk.rotation.z = (rng.next() - 0.5) * 0.5;
  trunk.position.y = 2;
  g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const b = mesh(new THREE.IcosahedronGeometry(1.8 + rng.next(), 0), mat(i % 2 ? '#4e5f3c' : '#5b6b45'));
    b.position.set((rng.next() - 0.5) * 3, 4 + rng.next() * 1.5, (rng.next() - 0.5) * 3);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}


const SANDSTONE = ['#b4532f', '#c4673a', '#a84a2b', '#d4885a'];

// the great arch over the Arch's fairway (the Red Rock Canyons): two thick banded legs and a heavy lintel, legs `span`
// apart along x
function bigArch(span: number) {
  const g = new THREE.Group();
  const hgt = span * 0.6;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const seg = mesh(new THREE.CylinderGeometry(9 + i * 0.4, 14 - i * 1.2, hgt / 4, 9), mat(SANDSTONE[(i + (s > 0 ? 1 : 0)) % 4]));
      seg.position.set((s * span) / 2, (hgt / 4) * (i + 0.5), 0);
      g.add(seg);
    }
  }
  const top = mesh(new THREE.TorusGeometry(span / 2, 12, 8, 24, Math.PI), mat(SANDSTONE[1]));
  top.position.y = hgt;
  top.scale.z = 1.4;
  g.add(top);
  // a darker band of desert varnish along the lintel
  const band = mesh(new THREE.TorusGeometry(span / 2 + 6, 4, 6, 24, Math.PI), mat('#7a3a22'), false);
  band.position.y = hgt;
  band.scale.z = 1.6;
  g.add(band);
  return g;
}

// a trail sign on the tee: a routed timber board on two posts, with the trail's rating as one, two or three marks
// (green for easy, gold for moderate, red for strenuous)
function trailBoard(rating: string) {
  const g = new THREE.Group();
  for (const x of [-1.8, 1.8]) g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 6, 6), mat('#6b4a2e')).translateX(x).translateY(3));
  g.add(mesh(new THREE.BoxGeometry(5, 2.6, 0.3), mat('#8a5a33')).translateY(5));
  const n = rating === 'easy' ? 1 : rating === 'moderate' ? 2 : 3;
  const color = rating === 'easy' ? '#3f9a4a' : rating === 'moderate' ? '#e8b23a' : '#c8402c';
  for (let i = 0; i < n; i++)
    for (const z of [0.17, -0.17]) {
      const m = mesh(new THREE.CircleGeometry(0.45, 14), mat(color), false);
      m.position.set((i - (n - 1) / 2) * 1.2, 5, z);
      if (z < 0) m.rotation.y = Math.PI;
      g.add(m);
    }
  return g;
}

// a cairn: a little stack of flat stones marking a trail
function cairn() {
  const g = new THREE.Group();
  let y = 0;
  for (let i = 0; i < 5; i++) {
    const r = 1.4 - i * 0.22;
    const st = mesh(new THREE.CylinderGeometry(r * 0.9, r, 0.6, 7), mat(SANDSTONE[i % 4]));
    st.position.y = y + 0.3;
    st.rotation.y = i * 0.9;
    g.add(st);
    y += 0.6;
  }
  return g;
}

// the trading post behind the 1st tee: adobe, a flat roof with the beams poking through, a shaded porch
function tradingPost() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(34, 12, 20), mat('#c88a5e')).translateY(6));
  g.add(mesh(new THREE.BoxGeometry(35, 1.2, 21), mat('#a86a44')).translateY(12.4));
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 3, 6), mat('#6b4a2e')).rotateX(Math.PI / 2).translateX(-15 + i * 5).translateY(10.5).translateZ(-11));
  // the porch on the front (toward the tee: -z is up the hole)
  g.add(mesh(new THREE.BoxGeometry(30, 0.6, 7), mat('#7a5232')).translateY(9.6).translateZ(-13.5));
  for (const x of [-14, -5, 5, 14]) g.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 9.6, 6), mat('#6b4a2e')).translateX(x).translateY(4.8).translateZ(-16.5));
  g.add(mesh(new THREE.BoxGeometry(4, 7, 0.3), mat('#3a6a6e')).translateY(3.5).translateZ(-10.1));
  for (const x of [-10, 10]) g.add(mesh(new THREE.BoxGeometry(4, 3, 0.3), mat('#2a3e48', { rough: 0.3 }), false).translateX(x).translateY(6).translateZ(-10.1));
  // the sign over the porch, turquoise on red
  g.add(mesh(new THREE.BoxGeometry(16, 2.4, 0.4), mat('#3fc7c2')).translateY(13.8).translateZ(-10.4));
  // a rack of blankets on the porch rail
  ['#c8402c', '#e8b23a', '#2f6f8a', '#f2efe4'].forEach((c, i) => g.add(mesh(new THREE.BoxGeometry(3, 2.6, 0.2), mat(c), false).translateX(-12 + i * 3.4).translateY(2.6).translateZ(-16.4)));
  return g;
}

// a river raft, yellow or red, with four paddlers, drifting a little and bobbing on the water
function raft(h: Hole, d: { x: number; y: number }, anim: Anim, seed: number) {
  const g = new THREE.Group();
  const boat = new THREE.Group();
  const w = h.water.find((wt) => inPoly(d, wt.poly));
  boat.position.y = w ? levelOf(w) - heightAt(h, d.x, d.y) + 0.4 : 0.4;
  const hull = mesh(new THREE.TorusGeometry(3.2, 1, 6, 14), mat(seed % 2 ? '#e8453c' : '#f2b134'));
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.6, 1, 1);
  boat.add(hull);
  const shirts = ['#2b6cd4', '#2fa36b', '#f2f2f2', '#8a3bd2', '#ff7a2a'];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Group();
    p.add(mesh(new THREE.CapsuleGeometry(0.5, 1, 3, 6), mat('#e8453c')).translateY(1.4));
    p.add(mesh(new THREE.SphereGeometry(0.4, 6, 5), mat(shirts[(i + seed) % shirts.length])).translateY(2.6));
    p.position.set(-2.6 + (i % 2) * 5.2 - 2.6 * (i > 1 ? -1 : 1) * 0.4, 0, i > 1 ? 1.8 : -1.8);
    boat.add(p);
  }
  g.add(boat);
  const phase = seed * 3.1;
  anim.push((clock) => {
    boat.position.x = Math.sin((clock + phase) * 0.08) * 14;
    boat.rotation.y = Math.sin((clock + phase) * 0.3) * 0.25;
    boat.rotation.z = Math.sin((clock + phase) * 1.4) * 0.04;
  });
  return g;
}

// the river camp (the apres spot, tapped between shots): a raft pulled up on the sand, a shade canopy, a cooler, camp
// chairs round a fire ring, a guitar
function riverCamp(anim: Anim) {
  const g = new THREE.Group();
  const hull = mesh(new THREE.TorusGeometry(3.2, 1, 6, 14), mat('#f2b134'));
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.6, 1, 1);
  hull.position.set(10, 1, 4);
  g.add(hull);
  // the canopy
  for (const x of [-6, 4]) for (const z of [-4, 4]) g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 5), mat('#9aa3ad')).translateX(x).translateY(3.5).translateZ(z));
  g.add(mesh(new THREE.BoxGeometry(11, 0.2, 9), mat('#3fc7c2')).translateX(-1).translateY(7));
  // the cooler, open, cans inside
  g.add(mesh(new THREE.BoxGeometry(3.4, 2, 2.2), mat('#e8453c')).translateX(-3).translateY(1));
  g.add(mesh(new THREE.BoxGeometry(3.4, 0.3, 2.2), mat('#f2f2f2')).translateX(-3).translateY(2.6).translateZ(-1.4));
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.6, 8), mat('#c9d2da', { metal: 0.6, rough: 0.3 })).translateX(-4 + i).translateY(2.2));
  // chairs round the fire ring
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const c = new THREE.Group();
    c.add(mesh(new THREE.BoxGeometry(1.8, 0.2, 1.8), mat(['#2b6cd4', '#2fa36b', '#8a3bd2', '#ff7a2a'][i])).translateY(1.4));
    c.add(mesh(new THREE.BoxGeometry(1.8, 2, 0.2), mat(['#2b6cd4', '#2fa36b', '#8a3bd2', '#ff7a2a'][i])).translateY(2.4).translateZ(0.9));
    c.position.set(-1 + Math.cos(a) * 6, 0, 10 + Math.sin(a) * 6);
    c.rotation.y = -a - Math.PI / 2;
    g.add(c);
  }
  g.add(mesh(new THREE.CylinderGeometry(1.8, 2, 0.8, 10), mat('#6e5a4a')).translateX(-1).translateY(0.4).translateZ(10));
  const fire = mesh(new THREE.ConeGeometry(1, 2.2, 7), mat('#ff8a2a', { emissive: '#ff6a1a' }), false);
  fire.position.set(-1, 1.8, 10);
  g.add(fire);
  anim.push((clock) => fire.scale.set(1, 0.8 + Math.sin(clock * 9) * 0.15 + Math.sin(clock * 13) * 0.08, 1));
  const guitar = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 10), mat('#a8642e'));
  guitar.rotation.x = 1.2;
  guitar.position.set(4, 1, 12);
  g.add(guitar);
  return g;
}

// an overlook: a stone platform with a rail and a coin viewer, out on the rim
function overlook() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(14, 1, 10), mat('#a86a44')).translateY(0.5));
  g.add(mesh(new THREE.BoxGeometry(14, 0.3, 0.3), mat('#5a6168', { metal: 0.5 })).translateY(4).translateZ(-5));
  for (const x of [-6.8, 0, 6.8]) g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.5, 5), mat('#5a6168', { metal: 0.5 })).translateX(x).translateY(2.6).translateZ(-5));
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.3, 4, 6), mat('#2f6f8a')).translateX(3).translateY(3));
  g.add(mesh(new THREE.BoxGeometry(1.6, 1, 1.2), mat('#2f6f8a')).translateX(3).translateY(5.4));
  return g;
}

// the waterfall off the rim into the plunge pool: a sheet of white water down the wall, drops falling, mist at the foot
function waterfall(hgt: number, anim: Anim) {
  const g = new THREE.Group();
  const sheetMat = new THREE.MeshStandardMaterial({ color: '#e8f6fa', transparent: true, opacity: 0.75, roughness: 0.3 });
  const run = 38;
  const sheet = mesh(new THREE.PlaneGeometry(10, Math.hypot(hgt, run)), sheetMat, false);
  sheet.position.set(0, hgt / 2, -2 - run / 2);
  sheet.rotation.x = -Math.atan(run / hgt);
  g.add(sheet);
  const drops: THREE.Mesh[] = [];
  const dropMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 0.4 });
  for (let i = 0; i < 40; i++) {
    const d = mesh(new THREE.BoxGeometry(0.6, 3, 0.6), dropMat, false);
    g.add(d);
    drops.push(d);
  }
  const mist: THREE.Mesh[] = [];
  const mistMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 1, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const m = mesh(new THREE.SphereGeometry(4 + i, 8, 6), mistMat, false);
    m.position.set((i - 2.5) * 3, 3, -2 + (i % 2) * 3);
    g.add(m);
    mist.push(m);
  }
  anim.push((clock) => {
    drops.forEach((d, i) => {
      const t = (clock * 0.9 + i / drops.length) % 1;
      const y = hgt * (1 - t);
      d.position.set(((i * 7) % 9) - 4.5, y, -2.5 - run * (y / hgt));
    });
    mist.forEach((m, i) => m.scale.setScalar(1 + Math.sin(clock * 1.3 + i) * 0.12));
  });
  return g;
}

export const canyon: Kit = {
  surface: { green: '#5daa55', fairway: '#73ad4e', fringe: '#649c46', rough: '#b98c5c', sand: '#e2b98c', path: '#c98f62', rock: '#b4532f' },
  floor: '#b8704a',
  lake: '#4f8a7a',
  light: { sky: '#e8d6c4', ground: '#9b5a38', hemi: 1.2, sunColor: '#ffc28a', sun: 3.0, fog: '#ecc9a8', near: 700, far: 2400, env: 0.95 },
  skyColors: ['#2c6fc0', '#8dbbe4', '#f2cfa2'],
  sun: { color: '#fff0cc', at: [-1300, 380, 400], size: 46, glow: '#ffbf7a' },
  clouds: false,
  // fine red dust hanging in the low sun
  drift: { colors: ['#e8b48a', '#d99a6c', '#f2d2b0'], size: 0.18, fall: 0.35, count: 140 },
  rail: true,
  post(_h, p) {
    if (p.look === 'hoodoo') {
      const o = hoodoo(p.h, Math.round(p.x + p.y));
      o.userData.solid = true;
      return o;
    }
    if (p.look === 'cactus') return juniper(Math.max(0.8, p.h / 8), Math.round(p.x * 3 + p.y));
    return null;
  },
  decor(h, d, anim) {
    if (d.kind === 'arch') return arch(d.scale ?? 60, (d.scale ?? 60) * 0.8);
    if (d.kind === 'juniper') return juniper(d.scale ?? 1, Math.round(d.x + d.y));
    if (d.kind === 'bigarch') return bigArch(d.scale ?? 150);
    if (d.kind === 'trailsign') return trailBoard(d.label ?? 'easy');
    if (d.kind === 'cairn') return cairn();
    if (d.kind === 'tradingpost') return tradingPost();
    if (d.kind === 'jeep') return jeep();
    if (d.kind === 'raft') return raft(h, d, anim, Math.round(Math.abs(d.x + d.y)));
    if (d.kind === 'rivercamp') return riverCamp(anim);
    if (d.kind === 'overlook') return overlook();
    if (d.kind === 'waterfall') return waterfall(d.scale ?? 80, anim);
    return null;
  },
  frame(h: Hole, root, anim, floor) {
    const rng = makeRng(`canyon:${h.id}`);
    const { x0, y0, x1, y1 } = h.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    // junipers on the rims just past the grounds
    for (let i = 0; i < 40; i++) {
      const side = Math.floor(rng.next() * 4);
      const t = rng.next();
      const off = 10 + rng.next() * 60;
      const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 40 + (x1 - x0 + 80) * t;
      const y = side === 2 ? y0 - off : side === 3 ? y1 + off : y0 - 40 + (y1 - y0 + 80) * t;
      const j = juniper(0.9 + rng.next() * 0.6, i);
      j.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
      root.add(j);
    }
    // buttes and hoodoo fields all round, and one big arch on the skyline
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + rng.next() * 0.3;
      const r = 700 + rng.next() * 700;
      const bh = 120 + rng.next() * 220;
      const b = butte(bh, 90 + rng.next() * 120, i, bh > 230);
      b.position.set(cx + Math.cos(a) * r, floor - 6, -(cy + Math.sin(a) * r));
      root.add(b);
    }
    for (let i = 0; i < 24; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.max(x1 - x0, y1 - y0) / 2 + 90 + rng.next() * 260;
      const ho = hoodoo(30 + rng.next() * 50, i);
      ho.position.set(cx + Math.cos(a) * r, floor, -(cy + Math.sin(a) * r));
      root.add(ho);
    }
    // the canyon's animals, out of play
    root.add(desertLife(h, floor, anim));
    // hikers on a trail along the far side of the grounds, up and back, now and then stopping for the view
    const trailX = x0 - 46;
    const walkers = [hiker('#c8402c', '#2f6f8a'), hiker('#2f6f8a', '#e8b23a'), hiker('#e8b23a', '#3a3a3a')];
    walkers.forEach((w) => root.add(w));
    anim.push((clock) =>
      walkers.forEach((w, i) => {
        const t = (clock * 0.006 + i * 0.04) % 2;
        const k = t < 1 ? t : 2 - t;
        const y = y0 + (y1 - y0) * k;
        const x = trailX + Math.sin(y * 0.02) * 6;
        w.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
        w.rotation.y = t < 1 ? Math.PI / 2 : -Math.PI / 2;
      }),
    );
    // a jeep crawling a dirt road beyond the far side, up and back
    const car = jeep();
    root.add(car);
    anim.push((clock) => {
      const t = (clock * 0.008) % 2;
      const k = t < 1 ? t : 2 - t;
      const y = y0 - 20 + (y1 - y0 + 40) * k;
      const x = x1 + 110;
      car.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
      car.rotation.y = t < 1 ? Math.PI / 2 : -Math.PI / 2;
    });
    const big = arch(240, 190);
    big.position.set(cx - 700, floor, -(cy + 1100));
    root.add(big);
  },
};
