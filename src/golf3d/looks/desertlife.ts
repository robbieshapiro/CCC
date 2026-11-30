// The canyon's life (the Red Rock Canyons, Dec 13): desert bighorn up on the high rock, a coyote trotting the scrub,
// a jackrabbit or two, ravens wheeling overhead, a lizard on a warm rock, and people about: hikers on a trail along
// the rim, and a jeep crawling a dirt road beyond the grounds. Scenery only, like the sheep on the links: a ball goes
// straight through them, they keep off the tees, fairways, greens and water, and which turn up where is fixed for
// each hole.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import { heightAt } from '../terrain';
import type { Hole, V2 } from '../types';
import { beast, graze, spot } from './mountainlife';

// a desert bighorn ram: sandy brown, a pale rump, heavy curled horns
function bighorn(ram: boolean) {
  const b = beast({ len: 4.4, girth: 2, leg: 2.2, neck: 1.2, head: 1.1, coat: '#a07a52', dark: '#8a6644', legCoat: '#d8c6a6' });
  b.g.add(mesh(new THREE.SphereGeometry(0.8, 8, 6), mat('#efe4cf')).translateX(-2).translateY(3.2));
  if (ram)
    for (const z of [-0.45, 0.45]) {
      const horn = mesh(new THREE.TorusGeometry(0.5, 0.2, 5, 10, Math.PI * 1.4), mat('#c9b58e'));
      horn.position.set(-0.1, 0.3, z);
      horn.rotation.y = z > 0 ? 0.3 : -0.3;
      b.head.add(horn);
    }
  return b;
}

// a coyote: lean and grey-tan, a bushy black-tipped tail carried low
function coyote() {
  const b = beast({ len: 3.4, girth: 1.1, leg: 1.4, neck: 0.6, head: 0.8, coat: '#a8906a', legCoat: '#8a7656' });
  const tail = mesh(new THREE.CapsuleGeometry(0.28, 1.4, 3, 6), mat('#9a8460'));
  tail.rotation.z = 1.9;
  tail.position.set(-2.2, 1.7, 0);
  b.g.add(tail);
  for (const z of [-0.2, 0.2]) b.head.add(mesh(new THREE.ConeGeometry(0.14, 0.4, 4), mat('#8a7656')).translateY(0.45).translateZ(z));
  return b;
}

// a jackrabbit: long ears up, a white scut
function jackrabbit() {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.6, 8, 6), mat('#a89070'));
  body.scale.set(1.4, 0.9, 0.9);
  body.position.y = 0.6;
  g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.32, 8, 6), mat('#a89070')).translateX(0.7).translateY(1));
  for (const z of [-0.12, 0.12]) {
    const ear = mesh(new THREE.BoxGeometry(0.12, 0.9, 0.22), mat('#b8a080'));
    ear.position.set(0.6, 1.6, z);
    ear.rotation.z = 0.25;
    g.add(ear);
  }
  g.add(mesh(new THREE.SphereGeometry(0.18, 6, 4), mat('#f4f0e8')).translateX(-0.85).translateY(0.75));
  return g;
}

// a raven: black, broad wings, wheeling high on the thermals
function raven() {
  const g = new THREE.Group();
  const black = mat('#141418');
  const body = mesh(new THREE.CapsuleGeometry(0.4, 1.4, 3, 6), black, false);
  body.rotation.z = Math.PI / 2;
  g.add(body);
  const wings: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(1.2, 0.08, 3.4), black, false);
    w.position.z = s * 1.8;
    g.add(w);
    wings.push(w);
  }
  return { g, wings };
}

// a collared lizard sunning on a rock: bright green and turquoise, a yellow head
function lizard() {
  const g = new THREE.Group();
  const body = mesh(new THREE.CapsuleGeometry(0.16, 0.7, 3, 6), mat('#3aa07a'));
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.2;
  g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.18, 6, 4), mat('#e8c84a')).translateX(0.55).translateY(0.24));
  const tail = mesh(new THREE.ConeGeometry(0.1, 1, 5), mat('#2f8a8a'));
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-0.85, 0.2, 0);
  g.add(tail);
  return g;
}

// a hiker: a day pack, a sun hat, a pole
export function hiker(shirt: string, pack: string) {
  const g = new THREE.Group();
  for (const z of [-0.25, 0.25]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.18, 2.4, 5), mat('#6b5a44')).translateY(1.2).translateZ(z));
  const body = mesh(new THREE.CapsuleGeometry(0.5, 1.4, 3, 6), mat(shirt));
  body.position.y = 3.2;
  g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.38, 6, 5), mat('#e0b48c')).translateY(4.6));
  g.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 10), mat('#d8c8a0')).translateY(4.85));
  g.add(mesh(new THREE.BoxGeometry(0.7, 1.2, 1), mat(pack)).translateX(-0.6).translateY(3.4));
  const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 4), mat('#9aa3ad'), false);
  pole.position.set(0.6, 2, 0.6);
  pole.rotation.z = -0.2;
  g.add(pole);
  return g;
}

// a jeep: a boxy open-top four-by-four, red dust on it
export function jeep() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(11, 3, 5.6), mat('#d8742f')).translateY(3));
  g.add(mesh(new THREE.BoxGeometry(4, 0.2, 5.4), mat('#2a2d31')).translateX(-1).translateY(6.8));
  for (const x of [-2.6, 1.6]) g.add(mesh(new THREE.BoxGeometry(0.3, 3, 5.4), mat('#2a2d31')).translateX(x).translateY(5.2));
  g.add(mesh(new THREE.BoxGeometry(0.2, 2, 5), mat('#9fd0e6', { rough: 0.2 }), false).translateX(1.7).translateY(5.4));
  for (const x of [-3.6, 3.4])
    for (const z of [-2.9, 2.9]) {
      const w = mesh(new THREE.CylinderGeometry(1.4, 1.4, 1, 10), mat('#1d1d1f'));
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 1.4, z);
      g.add(w);
    }
  const spare = mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.8, 10), mat('#1d1d1f'));
  spare.rotation.z = Math.PI / 2;
  spare.position.set(-6, 3.4, 0);
  g.add(spare);
  return g;
}

export function desertLife(h: Hole, floor: number, anim: Anim) {
  const root = new THREE.Group();
  root.name = 'desertlife';
  const rng = makeRng(`desertlife:${h.id}`);
  const put = (o: THREE.Object3D, p: V2, rot: number) => {
    o.position.set(p.x, Math.max(floor, heightAt(h, p.x, p.y)), -p.y);
    o.rotation.y = rot;
    root.add(o);
  };
  // bighorn up on the highest rough, a ram and his ewes
  if (rng.next() < 0.8) {
    let best: V2 | null = null;
    for (let i = 0; i < 14; i++) {
      const p = spot(h, rng, 10);
      if (p && (!best || heightAt(h, p.x, p.y) > heightAt(h, best.x, best.y))) best = p;
    }
    if (best) {
      const n = 2 + Math.floor(rng.next() * 3);
      for (let i = 0; i < n; i++) {
        const s = bighorn(i === 0);
        put(s.g, { x: best.x + (rng.next() - 0.5) * 16, y: best.y + (rng.next() - 0.5) * 16 }, rng.next() * Math.PI * 2);
        graze(s.neck, anim, rng.next() * 11);
      }
    }
  }
  // a coyote trotting a long loop in the scrub
  if (rng.next() < 0.7) {
    const p = spot(h, rng, 14);
    if (p) {
      const c = coyote();
      root.add(c.g);
      const phase = rng.next() * 60;
      anim.push((clock) => {
        const a = (clock + phase) * 0.12;
        const x = p.x + Math.cos(a) * 12;
        const y = p.y + Math.sin(a) * 8;
        c.g.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
        c.g.rotation.y = a + Math.PI / 2;
        c.legs.forEach((l, i) => (l.rotation.z = Math.sin(clock * 8 + i * 1.6) * 0.35));
      });
    }
  }
  // a jackrabbit or two, hopping now and then
  const hares = rng.next() < 0.5 ? 2 : 1;
  for (let i = 0; i < hares; i++) {
    const p = spot(h, rng, 6);
    if (!p) continue;
    const r = jackrabbit();
    root.add(r);
    const phase = rng.next() * 9;
    const dir = rng.next() * Math.PI * 2;
    anim.push((clock) => {
      const k = (clock + phase) % 9;
      // sits most of the time, then a few quick hops out and back
      const t = k < 6 ? 0 : (k - 6) / 3;
      const out = Math.sin(t * Math.PI) * 10;
      const x = p.x + Math.cos(dir) * out;
      const y = p.y + Math.sin(dir) * out;
      const hop = t > 0 ? Math.abs(Math.sin(t * Math.PI * 6)) * 1.2 : 0;
      r.position.set(x, Math.max(floor, heightAt(h, x, y)) + hop, -y);
      r.rotation.y = t < 0.5 ? -dir : -dir + Math.PI;
    });
  }
  // a lizard on a warm patch of rock, doing push-ups
  if (rng.next() < 0.6) {
    const p = spot(h, rng, 4);
    if (p) {
      const l = lizard();
      put(l, p, rng.next() * Math.PI * 2);
      const base = l.position.y;
      anim.push((clock) => (l.position.y = base + Math.max(0, Math.sin(clock * 3)) * 0.15));
    }
  }
  // ravens wheeling high over the hole
  const { x0, y0, x1, y1 } = h.bounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const top = Math.max(heightAt(h, h.tee.x, h.tee.y), heightAt(h, h.cup.x, h.cup.y));
  for (let i = 0; i < 2; i++) {
    const rv = raven();
    root.add(rv.g);
    const r = 90 + i * 50;
    const phase = rng.next() * 10;
    const hgt = top + 120 + i * 40;
    anim.push((clock) => {
      const a = (clock + phase) * (0.07 + i * 0.02);
      rv.g.position.set(cx + Math.cos(a) * r, hgt + Math.sin(clock * 0.3 + i) * 8, -(cy + Math.sin(a) * r));
      rv.g.rotation.y = -a;
      rv.g.rotation.x = 0.3;
      rv.wings.forEach((w, k) => (w.rotation.x = (k ? 1 : -1) * Math.sin(clock * 1.5 + i) * 0.12));
    });
  }
  return root;
}
