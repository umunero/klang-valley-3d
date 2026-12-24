// Footsteps. A few steps for every kind of floor are made once; each step then plays one of them
// a little faster or slower, so no two sound the same. floor: 'street', 'tile', 'grass' or 'train'.

import { bake, gain, panner, rand, seeded, shape, shot } from './kit.js';

// One part of a step: a short burst of noise through a filter.
function burst(out, rate, random, { at = 0, length, attack = 0.002, type, f, q = 0.7, size }) {
  const n = Math.floor(rate * length);
  const part = new Float32Array(n);
  for (let i = 0; i < n; i++) part[i] = random() * 2 - 1;
  shape(part, rate, type, f, q);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    part[i] *= Math.min(1, t / attack) * Math.exp((-5 * t) / length) * Math.min(1, (length - t) / 0.004);
    peak = Math.max(peak, Math.abs(part[i]));
  }
  const from = Math.floor(rate * at), k = size / (peak || 1);
  for (let i = 0; i < n && from + i < out.length; i++) out[from + i] += part[i] * k;
}

export const FLOORS = {
  // pavement: a dull heel, some grit, then the sole
  street(out, rate, random, r) {
    burst(out, rate, random, { length: 0.07, type: 'lowpass', f: 190 * r(0.8, 1.3), size: 0.85, attack: 0.004 });
    burst(out, rate, random, { at: 0.004, length: 0.035, type: 'bandpass', f: 2300 * r(0.7, 1.3), size: 0.2 });
    burst(out, rate, random, { at: r(0.055, 0.095), length: 0.06, type: 'bandpass', f: 1400 * r(0.7, 1.4), size: 0.17, attack: 0.012 });
  },
  // the hard floor of a station: a clear tap
  tile(out, rate, random, r) {
    burst(out, rate, random, { length: 0.018, type: 'bandpass', f: 2700 * r(0.85, 1.2), q: 1.6, size: 0.6, attack: 0.001 });
    burst(out, rate, random, { length: 0.055, type: 'bandpass', f: 320 * r(0.8, 1.2), q: 1.8, size: 0.8 });
    burst(out, rate, random, { at: r(0.065, 0.1), length: 0.03, type: 'bandpass', f: 1900 * r(0.8, 1.2), q: 1.2, size: 0.26 });
  },
  // grass: a soft rustle of many small blades
  grass(out, rate, random, r) {
    burst(out, rate, random, { length: 0.08, type: 'lowpass', f: 150, size: 0.4, attack: 0.012 });
    for (let i = 0; i < 9; i++) burst(out, rate, random, { at: r(0, 0.11), length: r(0.018, 0.05), type: 'bandpass', f: r(2500, 6000), q: 0.9, size: r(0.06, 0.2), attack: 0.008 });
  },
  // the rubber floor inside a train
  train(out, rate, random, r) {
    burst(out, rate, random, { length: 0.075, type: 'lowpass', f: 260 * r(0.8, 1.2), size: 0.8, attack: 0.004 });
    burst(out, rate, random, { at: 0.003, length: 0.028, type: 'bandpass', f: 1100 * r(0.8, 1.2), q: 1, size: 0.18 });
    burst(out, rate, random, { at: r(0.07, 0.1), length: 0.05, type: 'lowpass', f: 600, size: 0.2, attack: 0.008 });
  },
};

// Six different steps on one kind of floor.
export function steps(ctx, name) {
  let seed = 101 + Object.keys(FLOORS).indexOf(name) * 6;
  return Array.from({ length: 6 }, () => {
    const random = seeded(seed++);
    const r = (a, b) => a + random() * (b - a);
    return bake(ctx, 0.19, 1, (data, rate) => {
      FLOORS[name](data, rate, random, r);
      shape(data, rate, 'lowpass', 7000); // a shoe does not hiss
    });
  });
}

const LOUD = { street: 0.2, tile: 0.23, grass: 0.22, train: 0.16 };

// hard: running or landing. echo: how much the room answers.
export function footstep(sound, floor, { hard = false, loud = 1, side = 1, echo = 0, long = false, when = 0 } = {}) {
  const { ctx } = sound;
  const list = sound.made.steps[floor];
  const at = ctx.currentTime + 0.005 + when;
  const g = gain(ctx, LOUD[floor] * loud * (hard ? 1.7 : 1) * rand(0.8, 1.15));
  const p = panner(ctx, side * 0.07, sound.world);
  g.connect(p);
  let send = null;
  if (echo) {
    send = gain(ctx, echo, long ? sound.long : sound.short);
    g.connect(send);
  }
  const s = shot(ctx, list[Math.floor(Math.random() * list.length)], g, at, rand(0.92, 1.08) * (hard ? 1.12 : 1));
  s.onended = () => {
    s.disconnect();
    g.disconnect();
    p.disconnect();
    send?.disconnect();
  };
}
