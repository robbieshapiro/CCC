// Izu's life (Jan 10): capybaras soaking in the hot spring with yuzu bobbing round them (they really do, every winter),
// a troop of snow monkeys keeping warm, spotted deer at the edge of the woods, herons fishing the rivers, black kites
// circling, tea pickers in straw hats, the dancer from the old story, and people out under parasols to see the
// blossom. Scenery only: a ball goes straight through all of it.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import { heightAt } from '../terrain';
import type { Decor, Hole } from '../types';
import { fuse } from './aotearoa';
import { beast, spot } from './mountainlife';

const ball = (r: number, c: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const o = mesh(new THREE.SphereGeometry(r, 9, 7), mat(c));
  o.scale.set(sx, sy, sz);
  o.position.set(x, y, z);
  return o;
};
const rod = (r0: number, r1: number, len: number, c: string, x: number, y: number, z: number) => {
  const o = mesh(new THREE.CylinderGeometry(r1, r0, len, 7), mat(c));
  o.position.set(x, y, z);
  return o;
};

// a capybara up to its neck: a brown back, a big square head, small ears, eyes shut. One wears a folded towel
function capybara(towel: boolean) {
  const g = new THREE.Group();
  const fur = '#8a5f3c';
  g.add(ball(1.7, fur, -1.2, -0.2, 0, 1.5, 0.8, 1));
  const head = mesh(new THREE.BoxGeometry(2.5, 1.7, 1.6), mat('#95683f'));
  head.position.set(1.7, 1.15, 0);
  g.add(head, ball(0.85, '#6d4a30', 2.9, 1.05, 0, 0.7, 0.95, 0.95));
  for (const z of [-0.6, 0.6]) {
    g.add(ball(0.3, '#6d4a30', 0.7, 2.1, z));
    const lid = mesh(new THREE.BoxGeometry(0.42, 0.09, 0.1), mat('#2a1c12'), false);
    lid.position.set(1.9, 1.55, z * 1.37);
    g.add(lid);
  }
  if (towel) {
    const t = mesh(new THREE.BoxGeometry(1.5, 0.35, 1.3), mat('#f7f5ee'));
    t.position.set(1.5, 2.2, 0);
    g.add(t);
  }
  return fuse(g);
}
// the bath, `size` [across, along]: capybaras round it, yuzu floating
export function bathers(level: number, size: [number, number, number], anim: Anim) {
  const g = new THREE.Group();
  const rng = makeRng('bathers');
  const [w, l] = size;
  const all = Array.from({ length: 7 }, (_, i) => {
    const c = capybara(i % 3 === 0);
    const a = (i / 7) * Math.PI * 2 + 0.4;
    c.position.set(Math.cos(a) * w * 0.3, level, Math.sin(a) * l * 0.36);
    c.rotation.y = -a + Math.PI + (rng.next() - 0.5) * 1.4;
    g.add(c);
    return c;
  });
  const fruit = Array.from({ length: 16 }, () => {
    const y = ball(0.42, '#f5c21f', (rng.next() - 0.5) * w * 0.8, level, (rng.next() - 0.5) * l * 0.8);
    g.add(y);
    return { y, x: y.position.x, z: y.position.z, p: rng.next() * 9 };
  });
  anim.push((clock) => {
    all.forEach((c, i) => {
      c.position.y = level + 0.05 + Math.sin(clock * 0.7 + i * 1.3) * 0.1;
      c.rotation.z = Math.sin(clock * 0.4 + i) * 0.03;
    });
    fruit.forEach(({ y, x, z, p }) => y.position.set(x + Math.sin(clock * 0.2 + p) * 1.4, level + 0.1 + Math.sin(clock * 1.1 + p) * 0.08, z + Math.cos(clock * 0.17 + p) * 1.4));
  });
  return g;
}

// a snow monkey: thick grey-fawn fur, a bare pink face; sitting hunched, looking about, scratching
function monkey(seed: number) {
  const g = new THREE.Group();
  const fur = seed % 2 ? '#a58b62' : '#8f7450';
  const body = new THREE.Group();
  body.add(ball(1.1, fur, 0, 1.2, 0, 0.95, 1.15, 1));
  for (const z of [-0.7, 0.7]) body.add(ball(0.55, fur, 0.6, 0.5, z, 1.3, 0.8, 0.8), rod(0.2, 0.24, 1.5, fur, 0.75, 1.1, z * 0.75));
  g.add(fuse(body));
  const head = new THREE.Group();
  head.add(ball(0.72, fur, 0, 0, 0), ball(0.5, '#e07a68', 0.36, -0.05, 0, 0.75, 1, 0.85));
  for (const z of [-0.18, 0.18]) head.add(ball(0.07, '#1c1512', 0.74, 0.08, z));
  head.position.set(0.25, 2.75, 0);
  g.add(fuse(head));
  g.userData.head = head;
  return g;
}
export function monkeys(anim: Anim, seed: number) {
  const g = new THREE.Group();
  const spots: [number, number, number, number][] = [[0, 0, 0, 1], [3.4, 1.4, 0.5, 0.9], [-2.6, 2.6, -0.6, 0.6], [5.6, -2.8, 2.6, 0.95]];
  spots.forEach(([x, z, turn, k], i) => {
    const m = monkey(seed + i);
    m.position.set(x, 0, z);
    m.rotation.y = -Math.PI / 2 + turn;
    m.scale.setScalar(k * 1.25);
    g.add(m);
    const head = m.userData.head as THREE.Object3D;
    anim.push((clock) => {
      head.rotation.y = Math.sin(clock * 0.5 + i * 2.1) * 0.9;
      head.rotation.z = Math.max(0, Math.sin(clock * 0.31 + i)) * -0.25;
    });
  });
  return g;
}

// sika deer: a small red-brown deer, white rump and spots; a stag and two hinds, heads up and down
export function sika(anim: Anim, seed: number) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = beast({ len: 4.8, girth: 1.8, leg: 2.5, neck: 1.8, head: 1.2, coat: '#9a6238', dark: '#7d4e2e', legCoat: '#6a4630' });
    b.g.add(ball(0.75, '#f2ece0', -2.2, 3.6, 0));
    for (let k = 0; k < 10; k++) b.g.add(ball(0.12, '#efe3cd', -1.4 + (k % 5) * 0.7, 3.75 + (k % 2) * 0.35, k < 5 ? 0.78 : -0.78));
    if (!i)
      for (const z of [-1, 1]) {
        const beam = rod(0.09, 0.05, 2, '#d8c8a6', -0.5, 1.2, z * 0.4);
        beam.rotation.set(z * 0.3, 0, 0.4);
        const tine = rod(0.06, 0.03, 0.8, '#d8c8a6', -0.1, 1.2, z * 0.55);
        tine.rotation.z = -0.7;
        b.head.add(beam, tine);
      }
    b.g.position.set(i * 7 - 7, 0, (i % 2) * 6);
    b.g.rotation.y = seed + i * 1.1;
    b.g.scale.setScalar(i ? 0.9 : 1.05);
    g.add(b.g);
    anim.push((clock) => {
      const t = (clock * 0.12 + i * 0.37 + seed * 0.1) % 1;
      b.neck.rotation.z = -1.25 * Math.max(0, Math.min(1, Math.min(t - 0.3, 0.9 - t) * 9));
    });
  }
  return g;
}

// a grey heron, standing in the shallows on one long leg; now and then it strikes
export function heron(anim: Anim, seed: number) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.add(ball(0.9, '#9aa6b0', 0, 4, 0, 1.6, 0.8, 0.75), rod(0.08, 0.08, 3.6, '#8a7a50', 0.1, 1.8, 0.2), rod(0.08, 0.08, 1.4, '#8a7a50', -0.2, 2.9, -0.2));
  g.add(fuse(body));
  const neck = new THREE.Group();
  neck.position.set(1.1, 4.3, 0);
  const n = rod(0.22, 0.14, 2.8, '#e8ebec', 0.3, 1.2, 0);
  n.rotation.z = -0.22;
  const bill = mesh(new THREE.ConeGeometry(0.13, 1.4, 5), mat('#d9a13a'));
  bill.rotation.z = -Math.PI / 2;
  bill.position.set(1.7, 2.65, 0);
  neck.add(n, ball(0.32, '#e8ebec', 0.75, 2.7, 0, 1.3, 1, 0.9), ball(0.2, '#2c3238', 0.4, 2.85, 0, 1.9, 0.5, 0.8), bill);
  g.add(fuse(neck));
  anim.push((clock) => {
    const t = (clock + seed) % 11;
    neck.rotation.z = t > 9.6 && t < 10.4 ? -1.5 * Math.sin(((t - 9.6) / 0.8) * Math.PI) : Math.sin(clock * 0.3) * 0.06;
  });
  return g;
}

// someone in a kimono: a long robe, a wide sash with its bow, dark hair; hold: a paper parasol, a straw hat, a fan
function kimono(robe: string, sash: string, hold: 'parasol' | 'hat' | 'fan') {
  const g = new THREE.Group();
  g.add(rod(0.85, 0.6, 3.6, robe, 0, 1.9, 0), rod(0.68, 0.66, 0.9, sash, 0, 3.2, 0), ball(0.6, robe, 0, 4, 0, 1, 0.8, 1.15), ball(0.42, '#e8c3a0', 0.05, 5, 0), ball(0.45, '#1d1715', -0.12, 5.2, 0, 1, 0.9, 1));
  const bow = mesh(new THREE.BoxGeometry(0.4, 0.9, 1.1), mat(sash));
  bow.position.set(-0.72, 3.4, 0);
  g.add(bow);
  for (const z of [-0.75, 0.75]) {
    const s = mesh(new THREE.BoxGeometry(1.1, 0.9, 0.3), mat(robe));
    s.position.set(0.45, 3.6, z);
    g.add(s);
  }
  if (hold === 'hat') {
    const hat = mesh(new THREE.ConeGeometry(1.15, 0.7, 12), mat('#dcc182'));
    hat.position.y = 5.6;
    g.add(hat);
  } else if (hold === 'parasol') {
    g.add(rod(0.05, 0.05, 3.6, '#5a3f2c', 0.8, 5.2, 0.5));
    const top = mesh(new THREE.ConeGeometry(2, 0.8, 14), mat(sash));
    top.position.set(0.8, 7, 0.5);
    g.add(top);
  }
  return fuse(g);
}

// a few people strolling a line `size[0]` ft long and back, along local x; up(u): how high the ground is there
export function stroll(d: Decor, anim: Anim, up: (u: number) => number) {
  const g = new THREE.Group();
  const len = d.size?.[0] ?? 150;
  const dress: [string, string][] = [['#3a5a94', '#f2c14e'], ['#c9466b', '#f7e3c0'], ['#2f7d6b', '#e85a3a']];
  const all = dress.map(([a, b], i) => {
    const p = kimono(a, b, i % 2 ? 'fan' : 'parasol');
    g.add(p);
    return p;
  });
  const phase = Math.abs(d.x + d.y) * 0.013;
  anim.push((clock) =>
    all.forEach((p, i) => {
      const t = (clock * (2.2 / len) + phase + (i * 5) / len) % 2;
      const u = t < 1 ? t : 2 - t;
      p.position.set((u - 0.5) * len, up(u) + Math.abs(Math.sin(clock * 3 + i)) * 0.08, (i % 2) * 1.6);
      p.rotation.y = t < 1 ? 0 : Math.PI;
    }),
  );
  return g;
}

// the dancer of the old story, by the bridge at the falls: a slow turn, a fan
export function dancer(anim: Anim) {
  const g = new THREE.Group();
  const p = kimono('#d8371f', '#f3d27a', 'fan');
  const fan = mesh(new THREE.CircleGeometry(0.9, 10, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#f3d27a', side: THREE.DoubleSide }));
  fan.position.set(1.2, 4.2, 0.8);
  p.add(fan);
  g.add(p);
  anim.push((clock) => {
    p.rotation.y = Math.sin(clock * 0.45) * 2.4;
    p.rotation.z = Math.sin(clock * 0.9) * 0.08;
    fan.rotation.z = Math.sin(clock * 1.3) * 0.7;
  });
  return g;
}

// tea pickers in straw hats, baskets on their backs, bent over the rows
export function pickers(anim: Anim) {
  const g = new THREE.Group();
  ['#35507a', '#8a3a4a', '#4a6a3a'].forEach((c, i) => {
    const p = kimono(c, '#f2ead6', 'hat');
    p.add(rod(0.6, 0.8, 1.6, '#b98f52', -1, 3.8, 0));
    p.position.set(i * 9 - 9, 0, (i % 2) * 7);
    p.rotation.y = i * 0.8;
    g.add(p);
    anim.push((clock) => (p.rotation.z = -0.35 - Math.max(0, Math.sin(clock * 0.8 + i * 2)) * 0.25));
  });
  return g;
}

// the pottery tanuki that stands outside every good inn: round belly, straw hat, a flask of sake
export function tanuki() {
  const g = new THREE.Group();
  g.add(ball(1.3, '#6b4a34', 0, 1.5, 0, 1, 1.1, 1), ball(1.05, '#efe2c6', 0, 1.4, 0.45), ball(0.85, '#6b4a34', 0, 3.3, 0), ball(0.5, '#efe2c6', 0, 3.1, 0.5));
  for (const x of [-1, 1]) g.add(ball(0.24, '#2a1c14', x * 0.32, 3.45, 0.68), ball(0.1, '#ffffff', x * 0.32, 3.48, 0.88), ball(0.28, '#6b4a34', x * 0.6, 4, 0), ball(0.4, '#4a3324', x * 0.6, 0.3, 0.4, 1, 0.7, 1.4));
  g.add(ball(0.13, '#1c1512', 0, 3.2, 1), rod(0.4, 0.2, 1.1, '#f4f0e4', 1.35, 1.5, 0.5));
  const hat = mesh(new THREE.ConeGeometry(1.5, 0.8, 12), mat('#d9bd7c'));
  hat.position.set(0, 4.2, -0.15);
  hat.rotation.x = -0.2;
  g.add(hat);
  return fuse(g);
}

// a black kite, wings held flat, a forked tail
function kite() {
  const g = new THREE.Group();
  g.add(ball(0.6, '#4a3526', 0, 0, 0, 2.6, 0.8, 0.9));
  for (const z of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(1.7, 0.1, 5), mat('#5b4230'));
    w.position.set(0.1, 0.1, z * 2.9);
    w.rotation.x = -z * 0.12;
    w.rotation.y = z * 0.14;
    const t = mesh(new THREE.BoxGeometry(2, 0.08, 0.5), mat('#4a3526'));
    t.position.set(-2, 0, z * 0.3);
    t.rotation.y = z * 0.22;
    g.add(w, t);
  }
  return fuse(g, false);
}

export function izuLife(h: Hole, floor: number, anim: Anim) {
  const root = new THREE.Group();
  root.name = 'izulife';
  const rng = makeRng(`izulife:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const put = (o: THREE.Object3D, clear: number) => {
    const p = spot(h, rng, clear);
    if (!p) return;
    o.position.set(p.x, Math.max(floor, heightAt(h, p.x, p.y)), -p.y);
    o.rotation.y = rng.next() * 6.28;
    root.add(o);
  };
  put(sika(anim, 3), 14);
  put(monkeys(anim, 5), 10);
  // kites wheeling over the hole
  const top = Math.max(heightAt(h, h.tee.x, h.tee.y), heightAt(h, h.cup.x, h.cup.y));
  for (let i = 0; i < 3; i++) {
    const k = kite();
    root.add(k);
    const c = { x: x0 + (x1 - x0) * (0.25 + rng.next() * 0.5), y: y0 + (y1 - y0) * (0.35 + rng.next() * 0.5) };
    const r = 60 + rng.next() * 50;
    const phase = rng.next() * 6;
    anim.push((clock) => {
      const a = clock * 0.16 + phase;
      k.position.set(c.x + Math.cos(a) * r, top + 60 + i * 14 + Math.sin(clock * 0.23 + i) * 7, -c.y + Math.sin(a) * r);
      k.rotation.set(0.32, -a - Math.PI / 2, 0, 'YXZ');
    });
  }
  return root;
}
