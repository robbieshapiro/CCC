// Reginald with the tray: now and then the club secretary walks out to the tee himself, a silver tray of drinks held
// before him, and offers what suits the hole (see menuFor in cartgirl.ts). The same deal as the cart: a drink, or
// "No thanks", and he goes back the way he came.
import * as THREE from 'three';
import { sfx } from '../fx/sound';
import type { Drink } from './clubs';
import { framed, menuFor, needOf, type Order, type Visitor } from './cartgirl';
import { Golfer, REGINALD_SPEC } from './golfer';
import { w3 } from './scene';
import { pick, serveCard, tray, type Mood } from './service';
import { heightAt } from './terrain';
import type { Hole, V2 } from './types';

const LINES: Record<Mood, string[]> = {
  hot: ['Under par. The Committee has noticed. Try not to look pleased.', 'I came to see it for myself. Carry on exactly as you are.', 'Splendid golf. I have told nobody, for your sake.'],
  cold: ['I saw the last hole. We need not discuss it.', 'The card is only paper. The drink is real.', 'I have known members recover from worse. One, at least.'],
  even: ['I happened to be passing.', 'Compliments of the Committee.', 'One does like to see how the members are getting on.', 'The cart was occupied. I thought I had better come myself.', 'Do not tell the others.'],
};
const HOLE = { touch: 'A delicate one, this.', mid: 'Something to help it along?', long: 'It is rather a long way.' };
const TOOK = ['An excellent choice.', 'Do bring back the glass.', 'Very good. Mind the bunker.', 'I shall put it on nobody’s account.'];
const PASSED = ['Quite right. A clear head.', 'As you wish. More for the Committee.', 'Admirable restraint.'];

export class ReginaldTray implements Visitor {
  visited = false;
  private reg = new Golfer(REGINALD_SPEC);
  private menu: Drink[];
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();
  private tee = new THREE.Vector3();
  private t = 0;
  private phase: 'idle' | 'in' | 'stop' | 'out' = 'idle';
  private serving = false;
  private waved = false;
  private tray: ReturnType<typeof tray>;
  private fill = new THREE.PointLight('#fff1e2', 0, 26, 1.4);
  private timer = 0;

  constructor(private scene: THREE.Scene, private hole: Hole, private onOrder: Order, private mood: Mood = 'even') {
    this.menu = menuFor(hole, false);
    this.reg.holdClub(null);
    this.reg.showBag(false);
    this.reg.setPose('tray');
    this.tray = tray(this.menu, hole, true);
    // resting on his hands, at about the waist
    this.tray.group.position.set(0, 2.62, 0.95);
    this.reg.group.add(this.tray.group);
    this.reg.group.visible = false;
    scene.add(this.reg.group, this.fill);
  }

  focus() {
    return this.reg.group.position.clone();
  }

  closeUp(aspect: number): { pos: THREE.Vector3; look: THREE.Vector3 } | null {
    return this.serving ? framed(this.reg.group.position.clone(), this.tee, aspect) : null;
  }

  arrive(at: V2, aim: number, card: HTMLElement) {
    const side = new THREE.Vector3(Math.cos(aim), 0, Math.sin(aim));
    const fwd = new THREE.Vector3(Math.sin(aim), 0, -Math.cos(aim));
    this.tee = w3(at.x, at.y, heightAt(this.hole, at.x, at.y));
    // he stops a few paces off the tee, to the side, and walks out from behind the players
    this.to.copy(this.tee).addScaledVector(side, -7).addScaledVector(fwd, 3);
    this.from.copy(this.to).addScaledVector(fwd, -20).addScaledVector(side, -8);
    this.reg.group.position.copy(this.from);
    this.reg.group.visible = true;
    this.phase = 'in';
    this.t = 0;
    this.waved = false;
    serveCard(card, { name: 'Reginald', role: 'Club secretary, with the tray', spec: REGINALD_SPEC }, `${pick(LINES[this.mood])} ${HOLE[needOf(this.hole)]}`, this.menu, this.hole, (d) => {
      if (this.waved) return;
      this.waved = true;
      card.hidden = true;
      card.innerHTML = '';
      if (!d) sfx('tick');
      if (d) this.tray.take(d);
      // a small bow of the head, and he's off
      this.timer = window.setTimeout(() => this.leave(), 900);
      this.onOrder(d, `Reginald: ${pick(d ? TOOK : PASSED)}`);
    });
  }

  private leave() {
    if (this.phase === 'out' || this.phase === 'idle') return;
    this.visited = true;
    this.serving = false;
    this.fill.intensity = 0;
    this.from.copy(this.reg.group.position);
    this.to.copy(this.from).addScaledVector(this.from.clone().sub(this.tee).setY(0).normalize(), 24);
    this.phase = 'out';
    this.t = 0;
  }

  get moving() {
    return this.phase === 'in' || this.phase === 'out';
  }
  update(dt: number) {
    if (this.phase !== 'idle' && this.phase !== 'stop') {
      this.t += dt;
      const k = Math.min(1, this.t / 3);
      // a measured, upright walk that slows as he gets there
      const e = this.phase === 'in' ? 1 - (1 - k) ** 1.6 : k;
      const p = this.from.clone().lerp(this.to, e);
      p.y = heightAt(this.hole, p.x, -p.z);
      const dir = this.to.clone().sub(this.from);
      this.reg.stride = (e * dir.length()) / 0.9;
      this.reg.group.position.copy(p);
      this.reg.group.rotation.y = Math.atan2(dir.x, dir.z);
      if (k >= 1) {
        this.reg.stride = null;
        if (this.phase === 'in') {
          this.phase = 'stop';
          // turn square to the player, tray out
          const face = this.tee.clone().sub(this.reg.group.position);
          this.reg.group.rotation.y = Math.atan2(face.x, face.z);
          this.serving = !this.waved;
          this.fill.position.copy(this.reg.group.position).addScaledVector(face.setY(0).normalize(), 7).add(new THREE.Vector3(0, 7, 0));
          this.fill.intensity = this.serving ? 18 : 0;
          if (this.waved) this.leave();
        } else {
          this.phase = 'idle';
          this.reg.group.visible = false;
        }
      }
    }
    this.reg.update(dt);
  }

  dispose() {
    window.clearTimeout(this.timer);
    this.scene.remove(this.reg.group, this.fill);
    this.fill.dispose();
    this.reg.dispose();
  }
}
