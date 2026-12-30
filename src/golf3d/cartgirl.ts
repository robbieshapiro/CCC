// The beverage cart: drives up to the tee, one of the crew steps off with a tray of drinks, and drives on. Who's on the
// cart is luck of the draw (CREW), and each has their own way of talking. Late in a long round the tray has Fireball on
// it too. (Dec 27: the crew are the same figures as the golfers now, and walk over on their own two feet.)
import * as THREE from 'three';
import { sfx } from '../fx/sound';
import { SCALE, type Drink } from './clubs';
import { DEFAULT_SPEC, Golfer, type GolferSpec } from './golfer';
import * as props from './props';
import { w3 } from './scene';
import { pick, serveCard, tray, type Mood } from './service';
import { heightAt } from './terrain';
import type { Hole, V2 } from './types';

// Whoever brings the drinks out to the tee: the cart, or Reginald with his tray (reginaldtray.ts)
export interface Visitor {
  visited: boolean;
  focus(): THREE.Vector3;
  closeUp(aspect: number): { pos: THREE.Vector3; look: THREE.Vector3 } | null;
  arrive(at: V2, aim: number, card: HTMLElement): void;
  update(dt: number): void;
  readonly moving: boolean; // driving or walking up, or away again
  dispose(): void;
}
// what you had, and a word from them as you take it
export type Order = (d: Drink | null, said: string) => void;

// what the hole asks for: a short one wants steady hands, a long one wants distance
type Need = 'touch' | 'mid' | 'long';
export function needOf(h: Hole): Need {
  const yd = h.yards ?? (Math.hypot(h.cup.x - h.tee.x, h.cup.y - h.tee.y) * SCALE) / 3;
  if (h.par <= 3 || yd < 200) return 'touch';
  if (h.par >= 5 || yd >= 430) return 'long';
  return 'mid';
}

// The drinks on offer, matched to the hole, with sparkling water always there. The late cart (shots) brings Fireball
// for the long ones only: on a short hole it's the steady drinks again.
export function menuFor(h: Hole, shots: boolean): Drink[] {
  const need = needOf(h);
  const list: Drink[] =
    need === 'touch' ? ['palmer', 'transfusion', 'espresso'] : need === 'long' ? (shots ? ['fireball', 'lager', 'espresso'] : ['lager', 'espresso', 'palmer']) : shots ? ['fireball', 'palmer', 'transfusion'] : ['palmer', 'lager', 'transfusion'];
  return [...list, 'water'];
}

type Crew = { name: string; spec: GolferSpec; says: Record<Mood, string[]>; hole: Record<Need, string>; took: string[]; passed: string };
const look = (s: Partial<GolferSpec>): GolferSpec => ({ ...DEFAULT_SPEC, build: 'slim', height: 0.96, glove: false, shoes: 'white', hat: 'none', face: 'none', ...s });
export const CREW: Crew[] = [
  {
    name: 'Daisy',
    spec: look({ skin: '#e8bf9c', hair: 'long', hairColor: '#5b3a22', eyes: '#6b7a3e', top: 'polo', topColor: '#f4efe3', accent: '#163b2c', bottoms: 'skirt', bottomsColor: '#163b2c', hat: 'visor', hatColor: '#163b2c' }),
    says: { hot: ['Look at you! Word is you’re under par.', 'Everyone’s talking about your round.'], cold: ['Forget that last one. Fresh hole.', 'Rough day? I’ve got just the thing.'], even: ['Hey you. Thirsty?', 'Perfect timing. I just restocked the ice.'] },
    hole: { touch: 'This one’s all about soft hands.', mid: 'Something to help it along?', long: 'It’s a long one. Want a little extra?' },
    took: ['Good pick. Go get it!', 'Knock it close!'],
    passed: 'All good. Go get it!',
  },
  {
    name: 'Jules',
    spec: look({ skin: '#c68e62', hair: 'ponytail', hairColor: '#1e1611', eyes: '#4a2f1e', top: 'stripepolo', topColor: '#1f2d4a', accent: '#f6f3ec', bottoms: 'shorts', bottomsColor: '#f6f3ec', hat: 'cap', hatColor: '#1f2d4a' }),
    says: { hot: ['Don’t change a thing. Except your drink.', 'You’re making this look easy.'], cold: ['Shake it off. I’ve seen worse today. Barely.', 'Deep breath. Cold drink.'], even: ['Cart’s here. Make it quick, I’ve got a schedule.', 'Last one before the turn. Probably.'] },
    hole: { touch: 'Short hole. Don’t get greedy.', mid: 'What are we having?', long: 'You’ll want some distance here.' },
    took: ['Don’t waste it.', 'Now hit the fairway.'],
    passed: 'Suit yourself. Hit it straight.',
  },
  {
    name: 'Sam',
    spec: look({ skin: '#f2d2b8', hair: 'waves', hairColor: '#c9a66b', eyes: '#3f6f8f', build: 'regular', height: 1, top: 'polo', topColor: '#7a1f2b', accent: '#e9e2d0', bottoms: 'shorts', bottomsColor: '#e9e2d0', hat: 'bucket', hatColor: '#e9e2d0' }),
    says: { hot: ['Whoa, someone’s feeling it!', 'I heard the cheer from two holes back.'], cold: ['Golf’s hard. Drinks are easy.', 'Hey, the view’s still good.'], even: ['Hop over, it’s ice cold.', 'You look like you’ve earned one.'] },
    hole: { touch: 'Easy does it on this one.', mid: 'What’ll it be?', long: 'Big hole. Big drink?' },
    took: ['Cheers! Send it.', 'Have a good one!'],
    passed: 'No worries. Play well!',
  },
  {
    name: 'Priya',
    spec: look({ skin: '#a8704a', hair: 'bob', hairColor: '#1a1210', eyes: '#3b2416', top: 'quarterzip', topColor: '#2f6f5a', accent: '#f6f3ec', bottoms: 'slimtour', bottomsColor: '#e9e2d0' }),
    says: { hot: ['You’re under par. Stay hydrated.', 'Good tempo today. Keep it.'], cold: ['One hole at a time. I mean it.', 'Reset. You’ve got plenty of golf left.'], even: ['I checked the wind for you. You’re welcome.', 'Quick stop. Then back to work.'] },
    hole: { touch: 'Precision over power here.', mid: 'Pick your edge.', long: 'The extra yards matter here.' },
    took: ['Smart choice.', 'That’s the one I’d have.'],
    passed: 'Confident. I like it.',
  },
  {
    name: 'Lucia',
    spec: look({ skin: '#d9a77e', hair: 'braid', hairColor: '#7b3a1f', eyes: '#5a3a22', top: 'polo', topColor: '#d9a441', accent: '#1f2d4a', bottoms: 'skirt', bottomsColor: '#1f2d4a', hat: 'straw', hatColor: '#e6d3a3' }),
    says: { hot: ['The star of the day! What are you drinking?', 'Don’t let me slow you down.'], cold: ['That hole was rude to you.', 'Chin up. This one’s yours.'], even: ['There you are! I saved you a cold one.', 'Beautiful day for it.'] },
    hole: { touch: 'A gentle touch now.', mid: 'Tell me what you need.', long: 'Give this one everything.' },
    took: ['For luck!', 'Make me proud!'],
    passed: 'Next time, then. Good luck!',
  },
];

const WALK = 1.5; // seconds from the cart to the tee

export class CartGirl implements Visitor {
  visited = false;
  private cart = props.cart();
  private who = pick(CREW);
  private crew: Golfer;
  private menu: Drink[];
  private tray: ReturnType<typeof tray>;
  private group = new THREE.Group();
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();
  private tee = new THREE.Vector3();
  private t = 0;
  private phase: 'idle' | 'in' | 'stop' | 'out' = 'idle';
  private serving = false;
  private waved = false; // sent on with a "no thanks" before the cart had stopped
  private fill = new THREE.PointLight('#fff1e2', 0, 26, 1.4);
  // on foot: from one spot to another, then turned to face you
  private step: { from: THREE.Vector3; to: THREE.Vector3; face: number; t: number; then?: () => void } | null = null;
  private timers: number[] = [];

  // shots: the late visit, with Fireball on the tray as well
  constructor(private scene: THREE.Scene, private hole: Hole, private onOrder: Order, shots = false, private mood: Mood = 'even') {
    this.crew = new Golfer(this.who.spec);
    this.crew.holdClub(null);
    this.crew.showBag(false);
    this.menu = menuFor(hole, shots);
    this.tray = tray(this.menu, hole, false);
    this.tray.group.position.set(0, 2.62, 0.95);
    this.tray.group.visible = false;
    this.crew.group.add(this.tray.group);
    this.group.add(this.cart, this.crew.group);
    this.aboard();
    this.group.visible = false;
    scene.add(this.group, this.fill);
  }

  // on the running board, a hand up as the cart pulls in
  private aboard() {
    this.crew.stride = null;
    this.crew.group.position.set(2.75, 0.75, -0.6);
    this.crew.group.rotation.y = Math.PI;
    this.crew.setPose('wave');
  }

  focus() {
    return this.group.position.clone();
  }

  // While the drinks are on offer, a close-up of whoever's serving, framed above the card.
  closeUp(aspect: number): { pos: THREE.Vector3; look: THREE.Vector3 } | null {
    if (!this.serving) return null;
    return framed(this.crew.group.getWorldPosition(new THREE.Vector3()), this.tee, aspect);
  }

  // Drive in beside the tee, step off, offer the drinks in `card`.
  arrive(at: V2, aim: number, card: HTMLElement) {
    const side = new THREE.Vector3(Math.cos(aim), 0, Math.sin(aim));
    const fwd = new THREE.Vector3(Math.sin(aim), 0, -Math.cos(aim));
    this.tee = w3(at.x, at.y, heightAt(this.hole, at.x, at.y));
    this.to.copy(this.tee).addScaledVector(side, 12).addScaledVector(fwd, 8);
    this.from.copy(this.to).addScaledVector(fwd, 90).addScaledVector(side, 30);
    this.group.position.copy(this.from);
    this.group.visible = true;
    this.phase = 'in';
    this.t = 0;
    this.waved = false;
    sfx('hum');
    const { name, spec, says, hole, took, passed } = this.who;
    // the drinks are there from the start: pick one, or wave the cart on
    serveCard(card, { name, role: 'The beverage cart', spec }, `${pick(says[this.mood])} ${hole[needOf(this.hole)]}`, this.menu, this.hole, (d) => {
      if (this.waved) return;
      this.waved = true;
      card.hidden = true;
      card.innerHTML = '';
      if (!d) sfx('tick');
      if (d) this.tray.take(d);
      if (this.serving) {
        this.tray.group.visible = false;
        this.crew.setPose('wave');
        this.after(900, () => this.walkBack());
      } else this.leave();
      this.onOrder(d, `${name}: ${d ? pick(took) : passed}`);
    });
  }

  private after(ms: number, then: () => void) {
    this.timers.push(window.setTimeout(then, ms));
  }

  // Off the cart on the side facing the tee, over to a spot by it, then square to you with the tray out
  private stepOff() {
    if (this.waved) return;
    this.serving = true;
    this.group.updateMatrixWorld(true);
    const sx = this.group.worldToLocal(this.tee.clone()).x >= 0 ? 1 : -1;
    const from = new THREE.Vector3(3 * sx, 0, 0.6);
    const to = new THREE.Vector3(4.8 * sx, 0, -2.6);
    const there = this.group.localToWorld(to.clone());
    const face = this.tee.clone().sub(there);
    this.crew.setPose('tray');
    this.tray.group.visible = true;
    this.step = { from, to, face: Math.atan2(face.x, face.z) - this.group.rotation.y, t: 0 };
    // a soft fill from over your shoulder so the face isn't in shadow
    this.fill.position.copy(there).addScaledVector(face.setY(0).normalize(), 7).add(new THREE.Vector3(0, 7, 0));
    this.fill.intensity = 18;
  }

  private walkBack() {
    this.serving = false;
    this.fill.intensity = 0;
    const from = this.crew.group.position.clone();
    this.crew.setPose('idle');
    this.step = { from, to: new THREE.Vector3(3 * Math.sign(from.x || 1), 0, 0.2), face: Math.PI, t: 0, then: () => this.leave() };
  }

  private leave() {
    this.visited = true;
    this.step = null;
    this.serving = false;
    this.fill.intensity = 0;
    this.tray.group.visible = false;
    this.aboard();
    this.from.copy(this.group.position);
    this.to.copy(this.from).add(new THREE.Vector3(80, 0, 40));
    this.phase = 'out';
    this.t = 0;
  }

  get moving() {
    return this.phase === 'in' || this.phase === 'out' || !!this.step;
  }
  update(dt: number) {
    if (this.step) {
      const st = this.step;
      st.t += dt;
      const k = Math.min(1, st.t / WALK);
      const p = this.crew.group.position.lerpVectors(st.from, st.to, k);
      // the ground under their feet, which isn't always level with the cart's
      const at = this.group.localToWorld(p.clone());
      p.y += heightAt(this.hole, at.x, -at.z) - this.group.position.y;
      const dir = st.to.clone().sub(st.from);
      const heading = Math.atan2(dir.x, dir.z);
      const turn = Math.max(0, Math.min(1, (st.t - WALK + 0.25) / 0.5));
      const by = Math.atan2(Math.sin(st.face - heading), Math.cos(st.face - heading));
      this.crew.group.rotation.y = heading + by * turn;
      this.crew.stride = k < 1 ? st.t * 7.5 : null;
      if (st.t >= WALK + 0.25) {
        this.step = null;
        st.then?.();
      }
    }
    this.crew.update(dt);
    if (this.phase === 'idle' || this.phase === 'stop') return;
    this.t += dt;
    const k = Math.min(1, this.t / (this.phase === 'in' ? 2.4 : 3));
    const e = this.phase === 'in' ? 1 - (1 - k) ** 3 : k * k;
    const p = this.from.clone().lerp(this.to, e);
    p.y = heightAt(this.hole, p.x, -p.z);
    const dir = this.to.clone().sub(this.from);
    this.group.position.copy(p);
    // the cart's nose is -z
    this.group.rotation.y = Math.atan2(-dir.x, -dir.z);
    if (k >= 1) {
      if (this.phase === 'in') {
        this.phase = 'stop';
        this.after(250, () => this.stepOff());
      } else {
        this.phase = 'idle';
        this.group.visible = false;
      }
    }
  }

  dispose() {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.scene.remove(this.group, this.fill);
    this.fill.dispose();
    this.crew.dispose();
  }
}

// Whoever's serving, head to tray, in the part of the screen the card leaves free
export function framed(at: THREE.Vector3, tee: THREE.Vector3, aspect: number) {
  const toTee = tee.clone().sub(at).setY(0).normalize();
  const portrait = aspect < 1;
  return {
    pos: at.clone().addScaledVector(toTee, portrait ? 8.6 : 8.5).add(new THREE.Vector3(0, 5.2, 0)),
    look: at.clone().add(new THREE.Vector3(0, portrait ? 2.1 : 4.2, 0)),
  };
}
