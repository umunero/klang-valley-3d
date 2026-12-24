// Doors sliding, the thud when they meet and the air the brakes let out.

import { clamp, filter, gain } from './kit.js';
import { noiseShot, place } from './tones.js';

// Sliding doors: a rush along the track with a motor under it.
export function doorSlide(sound, opening, { seconds = 2.1, loud = 1, ...where } = {}) {
  const { ctx } = sound;
  const at = ctx.currentTime + 0.01;
  const out = place(sound, { echo: 0.12, length: seconds + 1.5, ...where });
  const rush = gain(ctx, 0, out);
  const band = filter(ctx, 'bandpass', 700, 0.9, rush);
  const s = ctx.createBufferSource();
  s.buffer = sound.made.noise.pink;
  s.loop = true;
  s.connect(band);
  const [from, to] = opening ? [520, 1350] : [1350, 560];
  band.frequency.setValueAtTime(from, at);
  band.frequency.exponentialRampToValueAtTime(to, at + seconds);
  rush.gain.setValueAtTime(0, at);
  rush.gain.linearRampToValueAtTime(0.25 * loud, at + 0.18);
  rush.gain.linearRampToValueAtTime(0.15 * loud, at + seconds - 0.25);
  rush.gain.linearRampToValueAtTime(0, at + seconds);
  const motor = ctx.createOscillator(), hum = gain(ctx, 0, out);
  motor.type = 'sawtooth';
  const soft = filter(ctx, 'lowpass', 480, 0.7, hum);
  motor.connect(soft);
  motor.frequency.setValueAtTime(95, at);
  motor.frequency.linearRampToValueAtTime(155, at + 0.3);
  motor.frequency.setValueAtTime(155, at + seconds - 0.4);
  motor.frequency.linearRampToValueAtTime(70, at + seconds);
  hum.gain.setValueAtTime(0, at);
  hum.gain.linearRampToValueAtTime(0.035 * loud, at + 0.12);
  hum.gain.setValueAtTime(0.035 * loud, at + seconds - 0.3);
  hum.gain.linearRampToValueAtTime(0, at + seconds);
  s.start(at, Math.random() * 3);
  motor.start(at);
  s.stop(at + seconds + 0.05);
  motor.stop(at + seconds + 0.05);
  s.onended = () => {
    for (const n of [s, band, rush, motor, soft, hum]) n.disconnect();
  };
  // the latch lets go, or the two halves meet
  if (opening) noiseShot(sound, out, at, { f: 1700, q: 2, loud: 0.22 * loud, length: 0.04 });
}

export function doorShut(sound, { loud = 1, ...where } = {}) {
  const at = sound.ctx.currentTime + 0.01;
  const out = place(sound, { echo: 0.2, length: 1, ...where });
  noiseShot(sound, out, at, { type: 'lowpass', f: 210, loud: 0.5 * loud, length: 0.13, attack: 0.004 });
  noiseShot(sound, out, at + 0.012, { f: 1500, q: 2.5, loud: 0.2 * loud, length: 0.035 });
}

// "Psshh": the brakes let their air out when the train has stopped.
export function airRelease(sound, { loud = 1, ...where } = {}) {
  const { ctx } = sound;
  const at = ctx.currentTime + 0.02;
  const out = place(sound, { echo: 0.18, length: 2.5, ...where });
  noiseShot(sound, out, at, { type: 'highpass', f: 2400, loud: clamp(0.09 * loud, 0, 0.3), length: 0.9, attack: 0.025 });
  noiseShot(sound, out, at, { f: 900, q: 0.8, loud: clamp(0.07 * loud, 0, 0.3), length: 0.5, attack: 0.02 });
}
