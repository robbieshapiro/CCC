// What the cart crew and Reginald share: the drinks card, the tray in their hands, and what they say. The card shows
// each drink's glass and what it does in a word or two: what helps in green, what it costs in red (Dec 27, Robbie).
import * as THREE from 'three';
import { drinksOn, type Drink } from './clubs';
import { pour } from './drinks';
import { golferThumb, type GolferSpec } from './golfer';
import { mat, mesh } from './props';
import type { Hole } from './types';

// how the round is going when they turn up: what they say goes by it
export type Mood = 'hot' | 'cold' | 'even';
export const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];

// a drink's effects, short: [what it does, whether it helps]
export function effects(kind: Drink, h: Hole): [string, boolean][] {
  const fx = drinksOn(h.id)[kind];
  const out: [string, boolean][] = [];
  if (fx.swings === 1) out.push(['One swing', true]);
  if (fx.boost > 1) out.push([`${Math.round((fx.boost - 1) * 100)}% longer`, true]);
  if (fx.needle < 1) out.push(['Slower needle', true]);
  if (fx.sweet > 1) out.push([fx.sweet >= 2 ? 'Twice the gold' : 'Wider gold', true]);
  if (fx.clean) out.push(['Clean lies', true]);
  if (fx.wind < 1) out.push(['Less wind', true]);
  if (fx.boost < 1) out.push([`${Math.round((1 - fx.boost) * 100)}% shorter`, false]);
  if (fx.sweet < 1) out.push(['Less gold', false]);
  if (fx.wind > 1) out.push(['More wind', false]);
  if (fx.needle > 1) out.push(['Quicker needle', false]);
  return out;
}

export function serveCard(card: HTMLElement, who: { name: string; role: string; spec: GolferSpec }, line: string, menu: Drink[], h: Hole, chosen: (d: Drink | null) => void) {
  const face = golferThumb(who.spec, 96);
  card.hidden = false;
  card.innerHTML = `
    <div class="cart-card">
      <div class="cart-head">${face ? `<img src="${face}" alt="">` : ''}<div><b>${who.name}</b><small>${who.role}</small></div><button class="cart-pass" data-drink="none">No thanks</button></div>
      <p class="cart-line">${line}</p>
      <div class="cart-drinks">${menu
        .map((k) => {
          const p = pour(k, h);
          return `<button data-drink="${k}"><i class="glass" style="--pour:${p.colour}" aria-hidden="true"></i><b>${p.name}</b><span>${effects(k, h)
            .map(([t, good]) => `<em class="${good ? 'good' : 'cost'}">${t}</em>`)
            .join('')}</span></button>`;
        })
        .join('')}</div>
    </div>`;
  card.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => {
    b.onclick = () => chosen(b.dataset.drink === 'none' ? null : (b.dataset.drink as Drink));
  });
}

// the tray, held at the hands: a glass of everything on offer, each its own colour. take() lifts one off it.
export function tray(menu: Drink[], h: Hole, silver: boolean) {
  const g = new THREE.Group();
  const metal = silver ? mat('#e3e6ea', { rough: 0.3, metal: 0.55 }) : mat('#8a6236', { rough: 0.55 });
  g.add(mesh(new THREE.CylinderGeometry(0.72, 0.68, 0.05, 32), metal));
  const rim = mesh(new THREE.TorusGeometry(0.72, 0.035, 8, 32), metal);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  g.add(rim);
  const glasses = new Map<Drink, THREE.Group>();
  menu.forEach((d, i) => {
    const a = (i / menu.length) * Math.PI * 2 + Math.PI / 4;
    const cup = new THREE.Group();
    const clear = new THREE.MeshStandardMaterial({ color: '#eef6f6', transparent: true, opacity: 0.32, roughness: 0.05 });
    const shot = d === 'fireball';
    const tall = shot ? 0.2 : 0.42;
    cup.add(mesh(new THREE.CylinderGeometry(0.115, 0.095, tall * 0.8, 18), new THREE.MeshStandardMaterial({ color: pour(d, h).colour, roughness: 0.25 })).translateY(tall * 0.42));
    cup.add(mesh(new THREE.CylinderGeometry(0.13, 0.105, tall, 18, 1, true), clear).translateY(tall / 2));
    if (d === 'lager') cup.add(mesh(new THREE.CylinderGeometry(0.12, 0.115, 0.07, 18), mat('#fbf6e6')).translateY(tall * 0.86));
    if (d === 'palmer' || d === 'water') {
      const slice = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.018, 16), mat(d === 'water' ? '#8fc653' : '#f4d13d'));
      slice.rotation.z = Math.PI / 2;
      slice.position.set(0.11, tall, 0);
      cup.add(slice);
    }
    cup.position.set(Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4);
    g.add(cup);
    glasses.set(d, cup);
  });
  g.traverse((o) => (o.castShadow = true));
  return { group: g, take: (d: Drink) => { const c = glasses.get(d); if (c) c.visible = false; } };
}
