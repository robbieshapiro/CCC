// Synthesized sound effects (no audio files). Muted by default; the choice is remembered per device.
import { store } from '../storage';

const KEY = 'dt-sound';
let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

export const soundOn = () => store.get(KEY) === 'on';

export function setSound(on: boolean) {
  store.set(KEY, on ? 'on' : 'off');
  if (on) audio();
}

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noise(a: AudioContext): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

type Env = { at?: number; attack?: number; dur: number; peak: number };

function gainEnv(a: AudioContext, { at = 0, attack = 0.005, dur, peak }: Env): GainNode {
  const g = a.createGain();
  const t = a.currentTime + at;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(a.destination);
  return g;
}

function tone(type: OscillatorType, f0: number, f1: number, env: Env) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const t = a.currentTime + (env.at ?? 0);
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + env.dur);
  o.connect(gainEnv(a, env));
  o.start(t);
  o.stop(t + env.dur + 0.05);
}

function hiss(filter: BiquadFilterType, freq: number, q: number, env: Env, sweepTo?: number) {
  const a = audio();
  if (!a) return;
  const src = a.createBufferSource();
  src.buffer = noise(a);
  const f = a.createBiquadFilter();
  const t = a.currentTime + (env.at ?? 0);
  f.type = filter;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + env.dur);
  f.Q.value = q;
  src.connect(f).connect(gainEnv(a, env));
  src.start(t, Math.random());
  src.stop(t + env.dur + 0.05);
}

// Party Night's band (src/party/music.ts): one note, `at` seconds from now
export function note(type: OscillatorType, freq: number, at: number, dur: number, peak: number) {
  if (soundOn()) tone(type, freq, freq, { at, dur, attack: 0.012, peak });
}
export function drum(kind: 'kick' | 'snare' | 'hat', at: number, peak = 1) {
  if (!soundOn()) return;
  if (kind === 'kick') tone('sine', 130, 42, { at, dur: 0.16, peak: 0.34 * peak });
  else if (kind === 'snare') hiss('bandpass', 1900, 0.7, { at, dur: 0.12, peak: 0.16 * peak });
  else hiss('highpass', 7500, 0.8, { at, dur: 0.04, peak: 0.05 * peak });
}

const SFX = {
  // Party Night: china going, wood going, a powder keg, the wheel's peg, a fanfare, and Reginald's mutter
  smash: () => {
    hiss('highpass', 4200, 0.8, { dur: 0.3, peak: 0.4 }, 6500);
    for (let i = 0; i < 6; i++) tone('sine', 2300 + Math.random() * 3200, 2000 + Math.random() * 2600, { at: Math.random() * 0.22, dur: 0.14, attack: 0.002, peak: 0.07 });
  },
  splinter: () => {
    hiss('bandpass', 750, 0.9, { dur: 0.16, peak: 0.55 }, 380);
    tone('triangle', 190, 90, { dur: 0.12, peak: 0.22 });
  },
  boom: () => {
    tone('sine', 95, 26, { dur: 1.1, peak: 0.75 });
    hiss('lowpass', 1100, 0.6, { dur: 0.9, attack: 0.004, peak: 0.7 }, 90);
  },
  peg: () => tone('triangle', 980, 700, { dur: 0.045, peak: 0.16 }),
  fanfare: () => {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => {
      tone('sawtooth', f, f, { at: [0, 0.13, 0.26, 0.39, 0.62, 0.75][i], dur: i === 5 ? 0.9 : 0.2, attack: 0.012, peak: 0.08 });
      tone('square', f / 2, f / 2, { at: [0, 0.13, 0.26, 0.39, 0.62, 0.75][i], dur: i === 5 ? 0.9 : 0.2, attack: 0.012, peak: 0.035 });
    });
  },
  mutter: () => tone('sawtooth', 150 + Math.random() * 60, 120 + Math.random() * 50, { dur: 0.06, attack: 0.012, peak: 0.035 }),
  piano: () => [98, 104, 147, 155, 220, 233, 311].forEach((f) => tone('triangle', f, f * 0.99, { dur: 1.9, attack: 0.004, peak: 0.1 })),
  thump: () => {
    tone('sine', 140, 45, { dur: 0.18, peak: 0.6 });
    hiss('lowpass', 900, 0.7, { dur: 0.06, peak: 0.25 });
  },
  doink: () => {
    tone('sine', 1250, 1180, { dur: 0.9, peak: 0.25 });
    tone('sine', 1870, 1800, { dur: 0.6, peak: 0.12 });
    tone('triangle', 620, 600, { dur: 0.5, peak: 0.1 });
  },
  swish: () => hiss('bandpass', 3000, 1.2, { dur: 0.35, attack: 0.04, peak: 0.25 }, 1200),
  crack: () => {
    hiss('highpass', 2500, 0.8, { dur: 0.08, peak: 0.7 });
    tone('square', 900, 300, { dur: 0.05, peak: 0.2 });
  },
  // a bomb off the tee: a big crack, a low boom under it, the ball tearing away, and the gallery
  bomb: () => {
    hiss('highpass', 2200, 0.8, { dur: 0.12, peak: 0.9 });
    tone('square', 1100, 260, { dur: 0.07, peak: 0.25 });
    tone('sine', 80, 38, { dur: 0.7, peak: 0.55 });
    hiss('bandpass', 900, 0.9, { at: 0.08, dur: 1.2, attack: 0.05, peak: 0.3 }, 3800);
    hiss('bandpass', 500, 4, { at: 0.5, dur: 1.4, attack: 0.3, peak: 0.25 }, 330);
    hiss('bandpass', 900, 5, { at: 0.5, dur: 1.3, attack: 0.3, peak: 0.15 }, 600);
  },
  pop: () => hiss('lowpass', 600, 1, { dur: 0.09, peak: 0.6 }),
  whoosh: () => hiss('bandpass', 600, 0.8, { dur: 0.4, attack: 0.15, peak: 0.18 }, 2400),
  ooh: () => {
    hiss('bandpass', 500, 4, { dur: 1.1, attack: 0.25, peak: 0.22 }, 330);
    hiss('bandpass', 900, 5, { dur: 1.0, attack: 0.25, peak: 0.12 }, 600);
  },
  cheer: () => {
    for (let i = 0; i < 4; i++) hiss('bandpass', 1200 + i * 500, 1.5, { at: i * 0.05, dur: 1.4, attack: 0.1, peak: 0.12 }, 900);
    tone('sawtooth', 520, 780, { at: 0.05, dur: 0.25, peak: 0.05 });
  },
  // a soft round of applause from a small gallery: for a hole in one, the only fanfare left on the course
  clap: () => {
    for (let i = 0; i < 14; i++) hiss('bandpass', 1800 + (i % 3) * 400, 2, { at: i * 0.07 + (i % 2) * 0.02, dur: 0.06, attack: 0.005, peak: 0.07 }, 1400);
  },
  buzzer: () => {
    tone('square', 110, 105, { dur: 0.55, peak: 0.18 });
    tone('square', 116, 110, { dur: 0.55, peak: 0.12 });
  },
  hum: () => {
    tone('sawtooth', 60, 60, { dur: 0.7, attack: 0.05, peak: 0.08 });
    tone('sine', 120, 120, { dur: 0.5, peak: 0.06 });
  },
  clank: () => {
    tone('triangle', 520, 470, { dur: 0.35, peak: 0.18 });
    tone('sine', 1040, 990, { dur: 0.25, peak: 0.08 });
  },
  // a ball off the flagstick
  pin: () => {
    tone('triangle', 1500, 1420, { dur: 0.22, peak: 0.16 });
    tone('sine', 640, 600, { dur: 0.3, peak: 0.12 });
    tone('square', 2600, 2500, { dur: 0.03, peak: 0.05 });
  },
  board: () => {
    tone('sine', 110, 70, { dur: 0.18, peak: 0.4 });
    hiss('lowpass', 1200, 0.7, { dur: 0.05, peak: 0.2 });
  },
  bounce: () => tone('sine', 90, 50, { dur: 0.12, peak: 0.35 }),
  net: () => hiss('bandpass', 2600, 1.4, { dur: 0.3, attack: 0.02, peak: 0.3 }, 1500),
  tick: () => tone('square', 1800, 1700, { dur: 0.03, peak: 0.05 }),
  fire: () => {
    hiss('lowpass', 400, 0.5, { dur: 0.8, attack: 0.2, peak: 0.3 }, 1600);
    tone('sawtooth', 220, 440, { dur: 0.4, peak: 0.06 });
  },
  // a witch's cackle, for a hole in one at Hollow Hills: four falling, wobbling "ha"s
  cackle: () => {
    for (let i = 0; i < 4; i++) tone('sawtooth', 760 - i * 70, 520 - i * 60, { at: i * 0.16, dur: 0.13, attack: 0.01, peak: 0.12 });
    tone('sine', 1400, 300, { at: 0.66, dur: 0.5, attack: 0.02, peak: 0.08 });
  },
  // sleigh bells, for a hole in one at the North Pole
  bells: () => {
    for (let i = 0; i < 12; i++) {
      tone('triangle', 2600 + (i % 3) * 240, 2500 + (i % 3) * 240, { at: i * 0.13, dur: 0.12, attack: 0.004, peak: i % 2 ? 0.05 : 0.09 });
      hiss('highpass', 6000, 1, { at: i * 0.13, dur: 0.07, attack: 0.004, peak: 0.05 }, 7000);
    }
  },
  // thunder: a sharp crack overhead, then a long low rumble rolling away
  thunder: () => {
    hiss('highpass', 1800, 0.6, { dur: 0.35, attack: 0.005, peak: 0.35 }, 600);
    hiss('lowpass', 260, 0.8, { at: 0.08, dur: 3.2, attack: 0.3, peak: 0.6 }, 60);
    tone('sine', 55, 32, { at: 0.1, dur: 2.6, attack: 0.25, peak: 0.25 });
  },
  sad: () => {
    tone('triangle', 392, 370, { dur: 0.25, peak: 0.12 });
    tone('triangle', 370, 349, { at: 0.25, dur: 0.25, peak: 0.12 });
    tone('triangle', 349, 262, { at: 0.5, dur: 0.6, peak: 0.12 });
  },
};

export type SfxName = keyof typeof SFX;

export function sfx(name: SfxName) {
  if (!soundOn()) return;
  try {
    SFX[name]();
  } catch {
    /* audio is best-effort */
  }
}
