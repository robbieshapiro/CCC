// The Southern Lakes' life (Dec 27): merino sheep on the tussock, red deer grazing in the open, kea (the mountain
// parrots) wheeling overhead and sitting about the tees, a paraglider drifting down off the mountain, trampers on the
// track beyond the grounds, and a farmer on a quad bike with his dog. Scenery only: a ball goes straight through
// all of it, and it keeps off the tees, fairways, greens and water.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim } from '../kits';
import { mat, mesh } from '../props';
import { heightAt } from '../terrain';
import type { Hole, V2 } from '../types';
import { flock } from './livestock';
import { movingMob } from './aotearoa';
import { beast, graze, spot } from './mountainlife';

// a person: a body in a coloured top and a head. sitting: legs out in front (in a kayak)
export function person(top: string, skin: string, sitting = false) {
  const g = new THREE.Group();
  if (!sitting) for (const z of [-0.3, 0.3]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.4, 5), mat('#2f3a44')).translateY(1.2).translateZ(z));
  g.add(mesh(new THREE.CapsuleGeometry(0.55, 1.4, 3, 6), mat(top)).translateY(sitting ? 1.2 : 3.2));
  g.add(mesh(new THREE.SphereGeometry(0.42, 6, 5), mat(skin)).translateY(sitting ? 2.6 : 4.6));
  return g;
}

// a kea: an olive-green mountain parrot with a hooked bill and a flash of orange under the wings. It sits and looks
// about; one now and then hops.
export function kea(anim: Anim, seed = 0) {
  const g = new THREE.Group();
  const bird = new THREE.Group();
  const body = mesh(new THREE.CapsuleGeometry(0.42, 0.8, 3, 6), mat('#5d7a3a'));
  body.rotation.z = 0.9;
  body.position.y = 1.1;
  bird.add(body);
  const head = mesh(new THREE.SphereGeometry(0.34, 6, 5), mat('#6a843f'));
  head.position.set(0.55, 1.65, 0);
  bird.add(head);
  const bill = mesh(new THREE.ConeGeometry(0.1, 0.4, 4), mat('#3a3a36'));
  bill.rotation.z = -2.2;
  bill.position.set(0.85, 1.55, 0);
  bird.add(bill);
  for (const z of [-0.36, 0.36]) {
    const wing = mesh(new THREE.BoxGeometry(0.9, 0.12, 0.3), mat('#e8712a'));
    wing.position.set(-0.05, 1.1, z);
    wing.rotation.z = 0.8;
    bird.add(wing);
  }
  g.add(bird);
  anim.push((clock) => {
    const t = (clock + seed) % 7;
    bird.position.y = t > 6 ? Math.sin((t - 6) * Math.PI) * 0.8 : 0;
    head.rotation.y = Math.sin(clock * 0.9 + seed) * 0.8;
  });
  return g;
}

// a kea in flight: spread wings, the orange showing as it banks
function keaFlying() {
  const g = new THREE.Group();
  const body = mesh(new THREE.CapsuleGeometry(0.42, 0.9, 3, 6), mat('#5d7a3a'));
  body.rotation.z = Math.PI / 2;
  g.add(body);
  const wings: THREE.Mesh[] = [];
  for (const z of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(0.9, 0.1, 2.4), mat(z < 0 ? '#e8712a' : '#4f6a30'));
    w.position.set(0, 0, z * 1.4);
    g.add(w);
    wings.push(w);
  }
  g.userData.wings = wings;
  return g;
}

// a red deer: russet, a pale rump; the stag with branching antlers. Grazes.
function redDeer(stag: boolean) {
  const b = beast({ len: 6.4, girth: 2.4, leg: 3.4, neck: 1.9, head: 1.6, coat: '#8a4a2a', dark: '#6e3a22', legCoat: '#5a3a26' });
  b.g.add(mesh(new THREE.SphereGeometry(0.9, 6, 5), mat('#d9c09a')).translateX(-3).translateY(4.6));
  if (stag)
    for (const z of [-1, 1]) {
      const beam = mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 4), mat('#c8b48a'));
      beam.position.set(-0.3, 1.3, z * 0.5);
      beam.rotation.x = z * 0.4;
      b.head.add(beam);
      for (let i = 0; i < 3; i++) {
        const tine = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 3), mat('#c8b48a'));
        tine.position.set(0.2, 0.7 + i * 0.55, z * (0.6 + i * 0.25));
        tine.rotation.z = -0.8;
        b.head.add(tine);
      }
    }
  return b;
}

// a deer placed by a hole's decor, grazing
export function deer(anim: Anim, seed = 0) {
  const d = redDeer(seed % 2 === 0);
  graze(d.neck, anim, seed % 11);
  return d.g;
}

// a paraglider: a long curved wing in bright panels, lines, and a pilot hanging under it
function paraglider(seed: number) {
  const g = new THREE.Group();
  const colours = ['#ff3b3b', '#ffd23b', '#2b6cd4', '#ffffff', '#ff7a2a'];
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 7) * 1.6;
    const panel = mesh(new THREE.BoxGeometry(3, 0.4, 2.2), mat(colours[(i + seed) % colours.length]), false);
    panel.position.set(0, 14 + Math.cos(a) * 3, Math.sin(a) * 9);
    panel.rotation.x = -a;
    g.add(panel);
  }
  for (const z of [-6, 0, 6]) {
    const line = mesh(new THREE.CylinderGeometry(0.03, 0.03, 13, 3), mat('#dddddd'), false);
    line.position.set(0, 7.5, z / 2);
    line.rotation.x = z * 0.04;
    g.add(line);
  }
  g.add(person('#1f2a44', '#f0c9a5', true));
  return g;
}

// a quad bike with a farmer and a dog riding on the back
function quad() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(5, 1.6, 3), mat('#c8262c')).translateY(2));
  for (const x of [-1.8, 1.8]) for (const z of [-1.6, 1.6]) {
    const w = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.8, 10), mat('#1c1c1c'));
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.9, z);
    g.add(w);
  }
  g.add(person('#2f4a2a', '#e0b090', true).translateY(2));
  const dog = new THREE.Group();
  dog.add(mesh(new THREE.CapsuleGeometry(0.4, 1.2, 3, 6), mat('#1c1c1c')).rotateZ(Math.PI / 2).translateY(0));
  dog.add(mesh(new THREE.SphereGeometry(0.35, 6, 5), mat('#f2f2f2')).translateX(0.9).translateY(0.3));
  dog.position.set(-2.2, 3.4, 0);
  g.add(dog);
  return g;
}

export function lakesLife(h: Hole, floor: number, anim: Anim) {
  const root = new THREE.Group();
  root.name = 'lakeslife';
  const rng = makeRng(`lakeslife:${h.id}`);
  const { x0, y0, x1, y1 } = h.bounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const put = (o: THREE.Object3D, p: V2, rot: number) => {
    o.position.set(p.x, Math.max(floor, heightAt(h, p.x, p.y)), -p.y);
    o.rotation.y = rot;
    root.add(o);
  };
  // merino on the tussock
  root.add(flock(h, floor, 80 + Math.floor(rng.next() * 14)));
  // a few red deer in the open, a stag and his hinds
  if (rng.next() < 0.7) {
    const p = spot(h, rng, 14);
    if (p) {
      const n = 2 + Math.floor(rng.next() * 3);
      for (let i = 0; i < n; i++) {
        const d = redDeer(i === 0);
        put(d.g, { x: p.x + (rng.next() - 0.5) * 20, y: p.y + (rng.next() - 0.5) * 20 }, rng.next() * Math.PI * 2);
        graze(d.neck, anim, rng.next() * 11);
      }
    }
  }
  // kea wheeling overhead in a loose pair
  const birds = [keaFlying(), keaFlying()];
  birds.forEach((b) => root.add(b));
  const ring = { x: cx + (rng.next() - 0.5) * 200, y: cy + (rng.next() - 0.5) * 300 };
  anim.push((clock) =>
    birds.forEach((b, i) => {
      const a = clock * 0.18 + i * 0.9;
      const x = ring.x + Math.cos(a) * (90 + i * 20);
      const y = ring.y + Math.sin(a) * (90 + i * 20);
      b.position.set(x, Math.max(floor, heightAt(h, x, y)) + 70 + i * 8 + Math.sin(clock * 0.5 + i) * 6, -y);
      b.rotation.set(0, -a, 0.35);
      for (const w of b.userData.wings as THREE.Mesh[]) w.rotation.x = Math.sin(clock * 6 + i) * 0.3;
    }),
  );
  // a paraglider drifting down off the mountain on a long slow spiral, far off the grounds
  const glider = paraglider(Math.floor(rng.next() * 5));
  root.add(glider);
  const gside = rng.next() < 0.5 ? -1 : 1;
  anim.push((clock) => {
    const t = (clock * 0.008) % 1;
    const a = clock * 0.06;
    const x = (gside < 0 ? x0 - 260 : x1 + 260) + Math.cos(a) * 80;
    const y = cy + Math.sin(a) * 120;
    glider.position.set(x, floor + 420 - t * 360, -y);
    glider.rotation.y = -a;
  });
  // trampers on the track beyond the grounds, up and back
  const tops = ['#2b6cd4', '#ff7a2a', '#2fa36b'];
  const walkers = tops.map((c) => {
    const p = person(c, '#f0c9a5');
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
  // the farmer on the quad bike, across the far end and back
  const bike = quad();
  root.add(bike);
  const round = (clock: number) => {
    const t = (clock * 0.01) % 2;
    const k = t < 1 ? t : 2 - t;
    return { x: x0 - 80 + (x1 - x0 + 160) * k, y: y1 + 70, dir: (t < 1 ? 1 : -1) as 1 | -1 };
  };
  anim.push((clock) => {
    const p = round(clock);
    bike.position.set(p.x, Math.max(floor, heightAt(h, p.x, p.y)), -p.y);
    bike.rotation.y = p.dir > 0 ? 0 : Math.PI;
  });
  // the mob he's moving, unless that end is lake
  if (!h.water.some((w) => w.poly.some((q) => q.y > y1 - 10))) root.add(movingMob(rng, (x, y) => Math.max(floor, heightAt(h, x, y)), anim, round));
  return root;
}
