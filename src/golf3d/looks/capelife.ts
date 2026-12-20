// The Cape Peninsula's life (Jan 3): African penguins waddling on the granite by the water, a troop of chacma
// baboons in the fynbos, ostriches strutting the slopes, dassies (rock hyrax) sunning on the boulders, kelp gulls on
// the wind, hikers on the mountain path and a man selling ice creams off a bicycle. Scenery only: a ball goes
// straight through all of it, and it keeps off the tees, fairways, greens and water.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import { heightAt } from '../terrain';
import type { Hole, V2 } from '../types';
import { spot } from './mountainlife';

// a person: a body in a coloured top and a head
export function person(top: string, skin: string) {
  const g = new THREE.Group();
  for (const z of [-0.3, 0.3]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.4, 5), mat('#2f3a44')).translateY(1.2).translateZ(z));
  g.add(mesh(new THREE.CapsuleGeometry(0.55, 1.4, 3, 6), mat(top)).translateY(3.2));
  g.add(mesh(new THREE.SphereGeometry(0.42, 6, 5), mat(skin)).translateY(4.6));
  return g;
}

// an African penguin: black back, white front with a black band, a pink patch over the eye; it waddles
function penguin() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.add(mesh(new THREE.CapsuleGeometry(0.5, 0.9, 3, 7), mat('#1d1f22')).translateY(1));
  const front = mesh(new THREE.CapsuleGeometry(0.42, 0.8, 3, 7), mat('#f4f4f0'));
  front.position.set(0.16, 1, 0);
  body.add(front);
  body.add(mesh(new THREE.TorusGeometry(0.4, 0.05, 4, 10), mat('#1d1f22')).rotateY(Math.PI / 2).translateY(1.45).translateZ(0.12));
  const head = mesh(new THREE.SphereGeometry(0.36, 7, 5), mat('#1d1f22'));
  head.position.y = 2.05;
  body.add(head);
  body.add(mesh(new THREE.SphereGeometry(0.12, 5, 4), mat('#e88a9a')).translateX(0.24).translateY(2.12).translateZ(0.18));
  const beak = mesh(new THREE.ConeGeometry(0.09, 0.4, 4), mat('#2a2a2a'));
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.48, 2, 0);
  body.add(beak);
  for (const z of [-0.5, 0.5]) {
    const f = mesh(new THREE.BoxGeometry(0.2, 0.9, 0.12), mat('#1d1f22'));
    f.position.set(0, 1.1, z);
    f.rotation.x = z * 0.4;
    body.add(f);
  }
  g.add(body);
  g.userData.body = body;
  return g;
}

// a little colony of penguins on the rocks: most standing about, a few waddling to and fro
export function penguins(anim: Anim, seed = 0, n = 9) {
  const g = new THREE.Group();
  const rng = makeRng(`penguins:${seed}`);
  const birds = Array.from({ length: n }, (_, i) => {
    const p = penguin();
    p.position.set((rng.next() - 0.5) * 22, 0, (rng.next() - 0.5) * 14);
    p.rotation.y = rng.next() * Math.PI * 2;
    g.add(p);
    return { p, home: p.position.clone(), walk: i % 3 === 0, phase: rng.next() * 20 };
  });
  anim.push((clock) =>
    birds.forEach(({ p, home, walk, phase }) => {
      const body = p.userData.body as THREE.Object3D;
      body.rotation.x = Math.sin(clock * (walk ? 6 : 0.8) + phase) * (walk ? 0.16 : 0.04);
      if (walk) {
        const t = ((clock + phase) * 0.05) % 2;
        const k = t < 1 ? t : 2 - t;
        p.position.x = home.x + (k - 0.5) * 12;
        p.rotation.y = t < 1 ? 0 : Math.PI;
      }
    }),
  );
  return g;
}

// a chacma baboon: grey-brown, long-limbed, a long dog-like muzzle and a hooked tail; sits and scratches, and now and
// then lopes off a little way on all fours
export function baboon(anim: Anim, seed = 0) {
  const g = new THREE.Group();
  const fur = mat('#6f6252');
  const ape = new THREE.Group();
  const body = mesh(new THREE.CapsuleGeometry(0.9, 1.6, 4, 7), fur);
  body.rotation.z = 0.9;
  body.position.y = 1.9;
  ape.add(body);
  for (const [x, z] of [[0.9, -0.6], [0.9, 0.6], [-0.7, -0.6], [-0.7, 0.6]]) ape.add(mesh(new THREE.CylinderGeometry(0.2, 0.16, 1.8, 5), fur).translateX(x).translateY(0.9).translateZ(z));
  const head = new THREE.Group();
  head.add(mesh(new THREE.SphereGeometry(0.6, 7, 5), fur));
  const snout = mesh(new THREE.BoxGeometry(0.9, 0.42, 0.44), mat('#3b3530'));
  snout.position.set(0.6, -0.12, 0);
  head.add(snout);
  head.position.set(1.4, 2.9, 0);
  ape.add(head);
  const tail = mesh(new THREE.TorusGeometry(0.7, 0.13, 4, 8, Math.PI * 1.2), fur);
  tail.position.set(-1.4, 2.2, 0);
  ape.add(tail);
  g.add(ape);
  anim.push((clock) => {
    const t = (clock + seed) % 16;
    head.rotation.y = Math.sin(clock * 0.7 + seed) * 0.9;
    ape.position.x = t > 12 ? Math.sin(((t - 12) / 4) * Math.PI) * 6 : 0;
    ape.position.y = t > 12 ? Math.abs(Math.sin(clock * 8)) * 0.3 : 0;
  });
  return g;
}

// an ostrich: a big black-and-white body on long pink legs, a long bare neck; it strides and pecks
export function ostrich(anim: Anim, seed = 0) {
  const g = new THREE.Group();
  const bird = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(2, 9, 7), mat(seed % 2 ? '#1f1d1b' : '#7a6a58'));
  body.scale.set(1.3, 0.85, 1);
  body.position.y = 6;
  bird.add(body);
  const tail = mesh(new THREE.SphereGeometry(1.1, 7, 5), mat('#f4f1e8'));
  tail.position.set(-2.4, 6.6, 0);
  bird.add(tail);
  const legs: THREE.Mesh[] = [];
  for (const z of [-0.6, 0.6]) {
    const l = mesh(new THREE.CylinderGeometry(0.22, 0.16, 5, 5), mat('#d9a7a0'));
    l.position.set(0, 2.5, z);
    bird.add(l);
    legs.push(l);
  }
  const neck = new THREE.Group();
  neck.position.set(2, 7, 0);
  const n = mesh(new THREE.CylinderGeometry(0.22, 0.32, 5, 6), mat('#d9b3a8'));
  n.position.y = 2.5;
  neck.add(n);
  const head = mesh(new THREE.SphereGeometry(0.45, 6, 5), mat('#d9b3a8'));
  head.position.set(0.3, 5.1, 0);
  neck.add(head);
  bird.add(neck);
  g.add(bird);
  anim.push((clock) => {
    const t = (clock * 0.3 + seed) % 6;
    neck.rotation.z = t > 4.6 ? -Math.sin(((t - 4.6) / 1.4) * Math.PI) * 1.6 : Math.sin(clock + seed) * 0.08;
    legs.forEach((l, i) => (l.rotation.z = t < 3 ? Math.sin(clock * 3 + i * Math.PI) * 0.35 : 0));
    bird.position.x = (((clock * 0.3 + seed) % 12) < 6 ? 1 : -1) * 0;
  });
  return g;
}

// a dassie: a little round brown rock hyrax, sunning itself on a boulder
function dassie() {
  const g = new THREE.Group();
  const b = mesh(new THREE.SphereGeometry(0.8, 7, 5), mat('#7a5e44'));
  b.scale.set(1.4, 0.8, 0.9);
  b.position.y = 0.6;
  g.add(b);
  g.add(mesh(new THREE.SphereGeometry(0.42, 6, 5), mat('#6a5038')).translateX(1).translateY(0.9));
  return g;
}

// a kelp gull in flight
function gull() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(0.35, 1.1, 3, 6), mat('#f4f4f2')).rotateZ(Math.PI / 2));
  const wings: THREE.Mesh[] = [];
  for (const z of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(0.8, 0.08, 2.4), mat('#2c2f33'));
    w.position.set(0, 0, z * 1.3);
    g.add(w);
    wings.push(w);
  }
  g.userData.wings = wings;
  return g;
}

// the ice cream man, pedalling his cart along the road
function iceCream() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(4, 3, 3), mat('#ffffff')).translateY(3));
  g.add(mesh(new THREE.BoxGeometry(4.2, 0.4, 3.2), mat('#e85d9a')).translateY(4.6));
  for (const x of [-1.6, 2.4]) {
    const w = mesh(new THREE.TorusGeometry(1, 0.15, 4, 10), mat('#1c1c1c'));
    w.position.set(x, 1, 0);
    g.add(w);
  }
  const rider = person('#2f8fd6', '#5a3d2a');
  rider.position.x = 3;
  g.add(rider);
  return g;
}

export function capeLife(h: Hole, floor: number, anim: Anim) {
  const root = new THREE.Group();
  root.name = 'capelife';
  const rng = makeRng(`capelife:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const put = (o: THREE.Object3D, p: V2, rot: number) => {
    o.position.set(p.x, Math.max(floor, heightAt(h, p.x, p.y)), -p.y);
    o.rotation.y = rot;
    root.add(o);
  };
  // a troop of baboons in the fynbos
  const tp = spot(h, rng, 12);
  if (tp) {
    const n = 3 + Math.floor(rng.next() * 3);
    for (let i = 0; i < n; i++) put(baboon(anim, i * 3 + Math.floor(rng.next() * 9)), { x: tp.x + (rng.next() - 0.5) * 24, y: tp.y + (rng.next() - 0.5) * 24 }, rng.next() * Math.PI * 2);
  }
  // a pair of ostriches out on the slopes
  if (rng.next() < 0.75) {
    const op = spot(h, rng, 14);
    if (op) for (let i = 0; i < 2; i++) put(ostrich(anim, i + Math.floor(rng.next() * 5)), { x: op.x + i * 10, y: op.y + i * 6 }, rng.next() * Math.PI * 2);
  }
  // dassies sunning themselves in the rough
  for (let i = 0; i < 4; i++) {
    const p = spot(h, rng, 6);
    if (p) put(dassie(), p, rng.next() * Math.PI * 2);
  }
  // kelp gulls riding the wind overhead
  const birds = [gull(), gull(), gull()];
  birds.forEach((b) => root.add(b));
  const ring = { x: cx + (rng.next() - 0.5) * 200, y: cy + (rng.next() - 0.5) * 300 };
  anim.push((clock) =>
    birds.forEach((b, i) => {
      const a = clock * 0.15 + i * 1.3;
      const x = ring.x + Math.cos(a) * (110 + i * 25);
      const y = ring.y + Math.sin(a) * (110 + i * 25);
      b.position.set(x, Math.max(floor, heightAt(h, x, y)) + 60 + i * 10 + Math.sin(clock * 0.4 + i) * 6, -y);
      b.rotation.set(0, -a, 0.3);
      for (const w of b.userData.wings as THREE.Mesh[]) w.rotation.x = Math.sin(clock * 4 + i) * 0.25;
    }),
  );
  // hikers on the mountain path beyond the grounds, up and back
  const tops = ['#e6392f', '#f2c12e', '#3bb273'];
  const skins = ['#f0c9a5', '#8a5a3a', '#c99a72'];
  const walkers = tops.map((c, i) => {
    const p = person(c, skins[i]);
    p.add(mesh(new THREE.BoxGeometry(1.2, 1.6, 0.8), mat('#3a3a3a')).translateY(3.4).translateZ(0.7));
    root.add(p);
    return p;
  });
  const trackX = rng.next() < 0.5 ? x0 - 40 : x1 + 40;
  anim.push((clock) =>
    walkers.forEach((w, i) => {
      const t = (clock * 0.005 + i * 0.05) % 2;
      const k = t < 1 ? t : 2 - t;
      const y = y0 + (y1 - y0) * k;
      const x = trackX + Math.sin(y * 0.02) * 6;
      w.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
      w.rotation.y = t < 1 ? Math.PI / 2 : -Math.PI / 2;
    }),
  );
  // the ice cream man, along the far end and back
  const cart = iceCream();
  root.add(cart);
  anim.push((clock) => {
    const t = (clock * 0.008) % 2;
    const k = t < 1 ? t : 2 - t;
    const x = x0 - 80 + (x1 - x0 + 160) * k;
    const y = y1 + 70;
    cart.position.set(x, Math.max(floor, heightAt(h, x, y)), -y);
    cart.rotation.y = t < 1 ? 0 : Math.PI;
  });
  return root;
}
