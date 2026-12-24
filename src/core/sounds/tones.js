// Chimes and beeps: door warnings, ticket gates, the car horn and the sounds of the screens.
// The melodies are our own.

import { envelope, filter, gain, panner } from './kit.js';

// A tiny puff of noise, for clicks and knocks.
export function noiseShot(sound, to, at, { type = 'bandpass', f, q = 0.7, loud, length, attack = 0.002 }) {
  const { ctx } = sound;
  const g = gain(ctx, 0, to);
  const band = filter(ctx, type, f, q, g);
  const s = ctx.createBufferSource();
  s.buffer = sound.made.noise.white;
  s.connect(band);
  envelope(g.gain, at, loud, attack, length);
  s.start(at, Math.random() * 2);
  s.stop(at + length + 0.02);
  s.onended = () => {
    s.disconnect();
    band.disconnect();
    g.disconnect();
  };
}

// A soft struck bar: a pure tone with two weaker ones above it that die away sooner.
function bar(ctx, to, f, at, length, loud) {
  for (const [k, size, time] of [[1, 1, 1], [2.003, 0.22, 0.55], [3.01, 0.07, 0.3], [1.0035, 0.4, 0.9]]) {
    const g = gain(ctx, 0, to);
    const o = ctx.createOscillator();
    o.frequency.value = f * k;
    o.connect(g);
    envelope(g.gain, at, loud * size * 0.72, 0.008, length * time);
    o.start(at);
    o.stop(at + length * time + 0.02);
    o.onended = () => g.disconnect();
  }
}

// Where a sound goes: to one side, with some echo of the room.
export function place(sound, { pan = 0, echo = 0, long = false, to = null, length = 3 } = {}) {
  const { ctx } = sound;
  const g = gain(ctx, 1);
  const p = panner(ctx, pan, to ?? sound.world);
  g.connect(p);
  let send = null;
  if (echo) {
    send = gain(ctx, echo, long ? sound.long : sound.short);
    p.connect(send);
  }
  // a silent source that ends when everything is over, to take the nodes apart
  const timer = ctx.createConstantSource();
  timer.offset.value = 0;
  timer.connect(g);
  timer.start();
  timer.stop(ctx.currentTime + length);
  timer.onended = () => {
    timer.disconnect();
    g.disconnect();
    p.disconnect();
    send?.disconnect();
  };
  return g;
}

const MELODY = {
  // three rising notes before the doors open
  open: [[740, 0, 0.55], [988, 0.17, 0.55], [1109, 0.34, 0.9]],
  // three falling notes before they close
  close: [[1109, 0, 0.45], [880, 0.2, 0.45], [740, 0.4, 0.8]],
  // two notes before someone speaks
  speak: [[880, 0, 0.6], [659, 0.24, 0.9]],
  // a warm little run when you get where you were going
  arrive: [[523, 0, 0.7], [659, 0.11, 0.7], [784, 0.22, 0.8], [1047, 0.36, 1.2]],
  // a screen opens
  open_ui: [[587, 0, 0.18], [880, 0.06, 0.26]],
};

export function melody(sound, name, { loud = 0.13, ...where } = {}) {
  const at = sound.ctx.currentTime + 0.02;
  const out = place(sound, where);
  for (const [f, from, length] of MELODY[name]) bar(sound.ctx, out, f, at + from, length, loud);
}

// A clean beep with soft edges.
function beep(ctx, to, f, at, length, loud, type = 'sine') {
  const g = gain(ctx, 0, to);
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = f;
  o.connect(g);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.008);
  g.gain.setValueAtTime(loud, at + length - 0.015);
  g.gain.linearRampToValueAtTime(0, at + length);
  o.start(at);
  o.stop(at + length + 0.01);
  o.onended = () => g.disconnect();
}

// Quick double beeps while the doors are closing.
export function doorBeeps(sound, { seconds = 2.2, loud = 0.07, ...where } = {}) {
  const { ctx } = sound;
  const out = place(sound, { length: seconds + 1, ...where });
  const soft = filter(ctx, 'lowpass', 4200, 0.5, out);
  for (let t = 0; t + 0.2 < seconds; t += 0.46) {
    for (const d of [0, 0.11]) {
      beep(ctx, soft, 1865, ctx.currentTime + 0.02 + t + d, 0.075, loud, 'triangle');
      beep(ctx, soft, 1397, ctx.currentTime + 0.02 + t + d, 0.075, loud * 0.4);
    }
  }
}

// The ticket gate reads your card.
export function gateBeep(sound, where = {}) {
  const at = sound.ctx.currentTime + 0.02;
  const out = place(sound, { echo: 0.2, ...where });
  beep(sound.ctx, out, 2093, at, 0.11, 0.06);
  beep(sound.ctx, out, 2637, at + 0.12, 0.14, 0.05);
}

export function horn(sound, loud = 1) {
  const { ctx } = sound;
  const at = ctx.currentTime + 0.01;
  const out = place(sound, { echo: 0.12 });
  const soft = filter(ctx, 'lowpass', 2300, 0.8, out);
  for (const [f, size] of [[415, 1], [418, 0.7], [521, 0.9], [524, 0.6]]) beep(ctx, soft, f, at, 0.55, 0.055 * size * loud, 'sawtooth');
}

// A button: a tiny wooden click.
export function tap(sound, loud = 1) {
  const at = sound.ctx.currentTime + 0.005;
  const out = place(sound, { to: sound.ui, length: 0.5 });
  bar(sound.ctx, out, 1245, at, 0.07, 0.07 * loud);
  noiseShot(sound, out, at, { f: 2600, q: 1.5, loud: 0.05 * loud, length: 0.02 });
}
