// The golfer builder: option tabs plus a 3D turntable. Used by the welcome locker room and the Member Card.
import * as THREE from 'three';
import { kitByKey, pickKit } from '../kits';
import { caddieLookOf, CLOTH, DEFAULT_SPEC, EYE_COLOURS, Golfer, HAIR_COLOURS, LOCKED_BOTTOMS, LOCKED_TOPS, PRESTIGE, SKIN_TONES, type GolferSpec } from '../golf3d/golfer';
import { money } from '../purse';
import { GIFTS, ITEMS, itemById, type Kind } from '../shop';
import { esc } from '../ui';

type Opt<T> = { v: T; label: string; lock?: number };
type Field = { key: keyof GolferSpec; label: string; kind: 'swatch' | 'chips' | 'range' | 'toggle'; options?: Opt<string>[]; colors?: string[] };

// 'fade' is a Fade; 'side:Side part' says its own
const chips = (...xs: string[]): Opt<string>[] => xs.map((x) => { const [v, label] = x.split(':'); return { v, label: label ?? v[0].toUpperCase() + v.slice(1) }; });

const tabs: { id: string; label: string; fields: Field[] }[] = [
  {
    id: 'body',
    label: 'Body',
    fields: [
      { key: 'skin', label: 'Skin', kind: 'swatch', colors: SKIN_TONES },
      { key: 'build', label: 'Build', kind: 'chips', options: chips('slim', 'regular', 'athletic', 'curvy', 'broad', 'heavy') },
      { key: 'height', label: 'Height', kind: 'range' },
    ],
  },
  {
    id: 'face',
    label: 'Face',
    fields: [
      { key: 'jaw', label: 'Shape', kind: 'chips', options: chips('oval', 'round', 'square', 'long') },
      { key: 'eyes', label: 'Eyes', kind: 'swatch', colors: EYE_COLOURS },
      { key: 'face', label: 'Facial hair', kind: 'chips', options: chips('none', 'stubble', 'moustache', 'goatee', 'beard') },
    ],
  },
  {
    id: 'hair',
    label: 'Hair',
    fields: [
      { key: 'hair', label: 'Style', kind: 'chips', options: chips('short', 'buzz', 'fade', 'side:Side part', 'slick:Slicked back', 'waves', 'curly', 'afro', 'bob', 'long', 'ponytail', 'braid', 'bun', 'bald') },
      { key: 'hairColor', label: 'Colour', kind: 'swatch', colors: HAIR_COLOURS },
    ],
  },
  {
    id: 'top',
    label: 'Top',
    fields: [
      {
        key: 'top',
        label: 'Style',
        kind: 'chips',
        options: [
          { v: 'polo', label: 'Polo' },
          { v: 'quarterzip', label: 'Quarter-zip' },
          { v: 'vest', label: 'Sweater vest' },
          { v: 'cardigan', label: 'Cardigan' },
          { v: 'cashmere', label: 'Cashmere', lock: LOCKED_TOPS.cashmere },
          { v: 'blazer', label: 'Club blazer', lock: LOCKED_TOPS.blazer },
          { v: 'goldblazer', label: 'Gold-trim blazer', lock: LOCKED_TOPS.goldblazer },
        ],
      },
      { key: 'topColor', label: 'Colour', kind: 'swatch', colors: CLOTH },
      { key: 'accent', label: 'Collar / vest', kind: 'swatch', colors: CLOTH },
    ],
  },
  {
    id: 'bottoms',
    label: 'Bottoms',
    fields: [
      {
        key: 'bottoms',
        label: 'Style',
        kind: 'chips',
        options: [
          { v: 'trousers', label: 'Trousers' },
          { v: 'shorts', label: 'Shorts' },
          { v: 'plusfours', label: 'Plus-fours' },
          { v: 'skirt', label: 'Skort' },
          { v: 'tartan', label: 'Tartan plus-fours', lock: LOCKED_BOTTOMS.tartan },
        ],
      },
      { key: 'bottomsColor', label: 'Colour', kind: 'swatch', colors: CLOTH },
      { key: 'shoes', label: 'Shoes', kind: 'chips', options: [{ v: 'white', label: 'White' }, { v: 'saddle', label: 'Saddle' }, { v: 'black', label: 'Black' }] },
    ],
  },
  {
    id: 'hat',
    label: 'Hat',
    fields: [
      { key: 'hat', label: 'Hat', kind: 'chips', options: [{ v: 'none', label: 'None' }, { v: 'cap', label: 'Cap' }, { v: 'visor', label: 'Visor' }, { v: 'flatcap', label: 'Flat cap' }, { v: 'bucket', label: 'Bucket' }] },
      { key: 'hatColor', label: 'Colour', kind: 'swatch', colors: CLOTH },
    ],
  },
  {
    id: 'gear',
    label: 'Gear',
    fields: [
      { key: 'bag', label: 'Bag', kind: 'swatch', colors: CLOTH },
      { key: 'glove', label: 'Glove', kind: 'toggle' },
      { key: 'hand', label: 'Plays', kind: 'chips', options: [{ v: 'right', label: 'Righty · meter on the left' }, { v: 'left', label: 'Lefty · meter on the right' }] },
    ],
  },
];

// The fall kit row on the gear tab: your school, or a button to pick one.
function kitRow(spec: GolferSpec) {
  const kit = kitByKey(spec.kit);
  return `<div class="pick"><span>Fall kit</span><div class="chips-row">${
    kit
      ? `<button class="chip-btn on" data-kit-pick><span class="kit-dot" style="background:${kit.primary};color:${kit.secondary}">${esc(kit.mono)}</span>${esc(kit.name)} · change</button><button class="chip-btn" data-kit-off>Take it off</button>`
      : `<button class="chip-btn" data-kit-pick>🍂 Pick your school</button>`
  }</div></div>`;
}

// The Pro Shop row on a tab: what you own to wear (tap to put on or take off), then the rest, locked with their price,
// each a link to the shop. One closet: the locker wears everything, the shop sells it.
const SHOP_TABS: Record<string, Kind[]> = { top: ['top', 'outer', 'bottoms', 'shoes'], hat: ['hat', 'eyewear'], gear: ['bling', 'gloves', 'putter', 'driver', 'bag', 'caddie'] };
// (a caddie wears clothes, glasses, gloves and jewellery: the bag, the clubs and the Ice King's crown stay yours)
function shopRow(tab: string, spec: GolferSpec, owned: string[] | undefined, caddie: boolean) {
  const kinds = caddie && tab === 'gear' ? (['bling', 'gloves'] as Kind[]) : SHOP_TABS[tab];
  if (!owned || !kinds) return '';
  const items = [...ITEMS, ...GIFTS.filter((i) => owned.includes(i.id))].filter((i) => kinds.includes(i.kind) && !(caddie && i.id === 'iceking')).sort((a, b) => Number(owned.includes(b.id)) - Number(owned.includes(a.id)) || a.price - b.price);
  return `<div class="pick"><span>Pro Shop</span><div class="chips-row">${items
    .map((i) =>
      owned.includes(i.id)
        ? `<button class="chip-btn shop-chip ${i.worn(spec) ? 'on' : ''}" data-shop="${i.id}">${esc(i.name)}</button>`
        : `<a class="chip-btn shop-chip locked" href="#/clubhouse/shop">🔒 ${esc(i.name)} · ${money(i.price)}</a>`,
    )
    .join('')}</div></div>`;
}

// Builds the option panel. Calls onChange with a fresh spec on every tap. owned: the Pro Shop pieces you own (the
// welcome locker leaves it out). onTab: which tab is open now, and whose, so the stage can move in on them. With a
// caddie on your bag, a switch at the top dresses them from the same racks (spec.caddieLook).
export function lockerPanel(start: GolferSpec, wins: number, onChange: (s: GolferSpec) => void, owned?: string[], onTab?: (tab: string, caddie: boolean) => void): HTMLElement {
  const own: GolferSpec = { ...DEFAULT_SPEC, ...start };
  let spec = own; // who's being dressed: you, or your caddie
  const changed = () => {
    if (spec !== own) own.caddieLook = { ...spec };
    onChange({ ...own });
  };
  const el = document.createElement('div');
  el.className = 'locker-panel';
  let tab = 'body';
  const draw = () => {
    const t = tabs.find((x) => x.id === tab)!;
    const caddie = spec !== own;
    // the caddie's gear is a glove and what the shop sells; the sweater vest is their bib
    const fields = caddie && tab === 'gear' ? t.fields.filter((f) => f.key === 'glove') : t.fields;
    const name = (l: string) => (!caddie ? l : l === 'Sweater vest' ? 'Bib' : l === 'Collar / vest' ? 'Collar / bib' : l);
    const prestige =
      tab === 'gear' && !caddie
        ? `<div class="pick"><span>Title gear</span><div class="chips-row">${PRESTIGE.filter((p) => ['goldputter', 'crestbag'].includes(p.key))
            .map((p) => `<button class="chip-btn ${p.has(spec) ? 'on' : ''}" data-prestige="${p.key}" ${wins >= p.wins ? '' : 'disabled'}>${wins >= p.wins ? '' : '🔒 '}${p.name}${wins >= p.wins ? '' : ` · ${p.wins} ${p.wins === 1 ? 'title' : 'titles'}`}</button>`)
            .join('')}</div></div>${kitRow(spec)}`
        : '';
    el.innerHTML = `
      ${own.caddie ? `<div class="locker-who" role="tablist">${(['you', 'caddie'] as const).map((w) => `<button role="tab" aria-selected="${(w === 'caddie') === caddie}" class="${(w === 'caddie') === caddie ? 'on' : ''}" data-who="${w}">${w === 'you' ? 'You' : 'Your caddie'}</button>`).join('')}</div>` : ''}
      <div class="locker-tabs" role="tablist">${tabs.map((x) => `<button role="tab" class="${x.id === tab ? 'on' : ''}" data-tab="${x.id}">${x.label}</button>`).join('')}</div>
      <div class="locker-fields">
        ${fields
          .map((f) => {
            const val = spec[f.key];
            let body = '';
            if (f.kind === 'swatch') body = `<div class="swatches">${f.colors!.map((c) => `<button class="swatch ${c === val ? 'on' : ''}" data-key="${f.key}" data-val="${c}" style="background:${c}" aria-label="${f.label} ${c}"></button>`).join('')}</div>`;
            else if (f.kind === 'chips')
              body = `<div class="chips-row">${f
                .options!.map((o) => {
                  const locked = (o.lock ?? 0) > wins;
                  return `<button class="chip-btn ${o.v === val ? 'on' : ''}" data-key="${f.key}" data-val="${o.v}" ${locked ? 'disabled' : ''}>${locked ? '🔒 ' : ''}${esc(name(o.label))}${locked ? ` · ${o.lock} ${o.lock === 1 ? 'title' : 'titles'}` : ''}</button>`;
                })
                .join('')}</div>`;
            else if (f.kind === 'range') body = `<input type="range" min="0.92" max="1.08" step="0.02" value="${val}" data-key="${f.key}" aria-label="${f.label}">`;
            else body = `<div class="chips-row"><button class="chip-btn ${val ? 'on' : ''}" data-key="${f.key}" data-val="${!val}">${val ? 'On' : 'Off'}</button></div>`;
            // what you own from the Pro Shop sits right under the tab's first row (the style)
            return `<div class="pick"><span>${name(f.label)}</span>${body}</div>${f === fields[0] ? shopRow(tab, spec, owned, caddie) : ''}`;
          })
          .join('')}
        ${prestige}
      </div>`;
  };
  draw();
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.kitPick !== undefined) {
      void pickKit(spec.kit).then((kit) => {
        if (!kit) return;
        spec.kit = kit.key;
        spec.top = 'quarterzip';
        changed();
        draw();
      });
      return;
    }
    if (b.dataset.kitOff !== undefined) {
      delete spec.kit;
      changed();
      draw();
      return;
    }
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      onTab?.(tab, spec !== own);
    }
    else if (b.dataset.who) {
      spec = b.dataset.who === 'caddie' ? caddieLookOf(own) : own;
      onTab?.(tab, spec !== own);
    }
    else if (b.dataset.prestige) PRESTIGE.find((p) => p.key === b.dataset.prestige)!.apply(spec);
    else if (b.dataset.shop) {
      const item = itemById(b.dataset.shop!)!;
      if (item.worn(spec)) item.off(spec);
      else item.wear(spec);
      changed();
    }
    else if (b.dataset.key) {
      const key = b.dataset.key as keyof GolferSpec;
      const raw = b.dataset.val!;
      (spec as Record<string, unknown>)[key] = raw === 'true' ? true : raw === 'false' ? false : raw;
      changed();
    }
    draw();
    if (b.dataset.prestige) changed();
  });
  el.addEventListener('input', (e) => {
    const i = e.target as HTMLInputElement;
    if (i.dataset.key === 'height') {
      spec.height = Number(i.value);
      changed();
    }
  });
  return el;
}

// A small 3D stage with the golfer on a slowly turning plinth. Drag to spin.
export class GolferStage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private golfer: Golfer | null = null;
  private turn = new THREE.Group();
  private raf = 0;
  private last = performance.now();
  private spin = 0.35;
  private drag: number | null = null;
  private plinth: THREE.Mesh | null = null;
  private ring: THREE.Mesh | null = null;

  constructor(private host: HTMLElement, spec: GolferSpec) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(this.renderer.domElement);
    this.scene.add(new THREE.HemisphereLight('#fff4e0', '#4a3a2a', 1.8));
    const key = new THREE.DirectionalLight('#fff1d6', 2.2);
    key.position.set(3, 8, 6);
    key.castShadow = true;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#cfe0ff', 1);
    rim.position.set(-5, 4, -4);
    this.scene.add(rim);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.3, 40), new THREE.MeshStandardMaterial({ color: '#163b2c', roughness: 0.6 }));
    plinth.position.y = -0.15;
    plinth.receiveShadow = true;
    this.turn.add(plinth);
    this.plinth = plinth;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.04, 6, 60), new THREE.MeshStandardMaterial({ color: '#b8955a', metalness: 0.7, roughness: 0.3 }));
    ring.rotation.x = Math.PI / 2;
    this.turn.add(ring);
    this.ring = ring;
    this.scene.add(this.turn);
    this.set(spec);
    const el = this.renderer.domElement;
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', (e) => (this.drag = e.clientX));
    el.addEventListener('pointermove', (e) => {
      if (this.drag === null) return;
      this.turn.rotation.y += (e.clientX - this.drag) * 0.012;
      this.drag = e.clientX;
    });
    const stop = () => (this.drag = null);
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    this.resize();
    window.addEventListener('resize', this.resize);
    this.loop();
  }

  set(spec: GolferSpec) {
    if (this.golfer) {
      this.turn.remove(this.golfer.group);
      this.golfer.dispose();
    }
    this.golfer = new Golfer(spec);
    this.golfer.holdClub('driver');
    this.golfer.setPose('idle');
    this.golfer.group.position.y = 0;
    // the driver's head rests on the plinth instead of sinking through it
    this.golfer.restClub();
    // a wider plinth when there's a caddie to stand on it too, with the pair centred on it
    const wide = spec.caddie ? 1.75 : 1;
    this.plinth?.scale.set(wide, 1, wide);
    this.ring?.scale.set(wide, wide, 1);
    this.golfer.group.position.x = spec.caddie ? -1.6 * spec.height : 0;
    this.turn.add(this.golfer.group);
  }

  wave() {
    this.golfer?.setPose('wave');
    window.setTimeout(() => this.golfer?.setPose('idle'), 1600);
  }

  private resize = () => {
    const w = this.host.clientWidth || 300;
    const h = this.host.clientHeight || 360;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // close enough to see a face, the hands on the grip and what's on the wrist
    this.frame();
    this.camera.updateProjectionMatrix();
  };

  // Move in on the face for the face, hair and hat tabs, and back out for the rest
  private close = 0;
  private want = 0;
  private who: 'you' | 'caddie' = 'you';
  look(tab: string, caddie = false) {
    this.who = caddie ? 'caddie' : 'you';
    this.want = tab === 'face' || tab === 'hair' || tab === 'hat' ? 1 : 0;
    // face on, to start with
    if (this.want || caddie) this.turn.rotation.y = caddie ? 0.55 : 0.25;
  }
  private frame() {
    const k = this.close * this.close * (3 - 2 * this.close);
    const on = this.who === 'caddie' ? (this.golfer?.mate ?? this.golfer) : this.golfer;
    const face = on && k ? on.faceCenter() : new THREE.Vector3(0, 5.4, 0);
    this.camera.position.set(face.x * k, 3.6 + (face.y + 0.15 - 3.6) * k, 13.5 + (face.z - 8.7) * k);
    this.camera.lookAt(face.x * k, 3.05 + (face.y - 0.16 - 3.05) * k, face.z * k);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    // (up close it only rocks from side to side, so the face stays in view)
    if (this.drag === null) this.turn.rotation.y += this.want ? 0.004 * Math.sin(now / 1500) : dt * this.spin;
    this.golfer?.update(dt);
    if (this.close !== this.want || this.close) {
      this.close = Math.max(0, Math.min(1, this.close + Math.sign(this.want - this.close) * Math.min(dt * 2.2, Math.abs(this.want - this.close))));
      this.frame();
    }
    this.renderer.render(this.scene, this.camera);
  };

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.golfer?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
