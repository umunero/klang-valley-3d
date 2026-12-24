// Birds by day and insects by night, as heard in Kuala Lumpur: mynas, sparrows, the koel with its
// rising "ko-el", spotted doves, crickets and the high buzzing of cicadas.

import { Layer, bake, filter, gain, glide, level, loop, panner, rand, seeded, sweep, wander } from './kit.js';

// One bird calls. far: 0 close by, 1 far away.
export function bird(sound, kind, { pan = 0, far = 0.4, loud = 1 } = {}) {
  const { ctx } = sound;
  let at = ctx.currentTime + 0.02;
  const vol = loud * (1 - far * 0.65);
  const where = panner(ctx, pan, sound.outdoor);
  const air = filter(ctx, 'lowpass', 9000 - far * 6500, 0.5, where);
  const out = gain(ctx, 0, air);
  const echo = gain(ctx, far * 0.35, sound.short);
  air.connect(echo);
  // one voice and one tone that shakes it, for rough sounds
  const voice = ctx.createOscillator(), shaker = ctx.createOscillator(), depth = gain(ctx, 0);
  shaker.connect(depth);
  depth.connect(voice.frequency);
  voice.connect(out);

  // One note: from one pitch to another. rough shakes the pitch very fast.
  const note = (from, to, length, peak, rough = 0, rate = 70) => {
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + length);
    shaker.frequency.setValueAtTime(rate, at);
    depth.gain.setValueAtTime(rough, at);
    out.gain.setValueAtTime(0, at);
    out.gain.linearRampToValueAtTime(peak * vol, at + Math.min(0.012, length * 0.3));
    out.gain.linearRampToValueAtTime(peak * vol * 0.7, at + length * 0.7);
    out.gain.linearRampToValueAtTime(0, at + length);
    at += length + 0.004;
  };

  SONGS[kind](note, (seconds) => (at += seconds));
  voice.start(ctx.currentTime);
  shaker.start(ctx.currentTime);
  voice.stop(at + 0.05);
  shaker.stop(at + 0.05);
  sweep(voice, shaker, depth, out, air, where, echo);
}

const SONGS = {
  sparrow(note, rest) {
    const high = rand(3900, 4700);
    for (let i = 2 + Math.floor(rand(0, 5)); i > 0; i--) {
      note(high * rand(0.95, 1.05), high * 1.35, 0.028, 0.05);
      note(high * 1.3, high * 0.8, 0.045, 0.045, 260, 180);
      rest(rand(0.06, 0.24));
    }
  },

  // mynas chatter: whistles, clicks and harsh notes, never the same twice
  myna(note, rest) {
    for (let i = 3 + Math.floor(rand(0, 6)); i > 0; i--) {
      const f = rand(1300, 2900), type = Math.random();
      if (type < 0.35) note(f, f * rand(1.25, 1.8), rand(0.07, 0.16), 0.055);
      else if (type < 0.7) note(f * 1.2, f * 0.85, rand(0.05, 0.12), 0.045, f * rand(0.2, 0.45), rand(90, 240));
      else {
        note(f, f * 1.45, 0.05, 0.05);
        note(f * 1.45, f * 0.9, 0.08, 0.04);
      }
      rest(rand(0.02, 0.14));
    }
  },

  // the koel calls its name again and again, a little higher each time
  koel(note, rest) {
    for (let i = 0; i < 5; i++) {
      const up = 1 + i * 0.055, loud = 0.03 + i * 0.008;
      note(700 * up, 760 * up, 0.2, loud * 0.8, 6, 25);
      rest(0.06);
      note(880 * up, 1180 * up, 0.34, loud, 8, 28);
      rest(0.32);
    }
  },

  // spotted dove: a soft rolling coo
  dove(note, rest) {
    for (const [a, b, l, gap] of [[520, 590, 0.22, 0.08], [560, 540, 0.3, 0.12], [610, 500, 0.5, 0]]) {
      note(a, b, l, 0.05, 28, 22);
      rest(gap);
    }
  },
};

// Which bird is likely to call.
export function pickBird(hours, green) {
  const r = Math.random();
  if (r < 0.42) return 'sparrow';
  if (r < 0.8) return 'myna';
  if (r < 0.9 && hours < 10) return 'koel';
  if (green > 0.2 || r > 0.95) return 'dove';
  return 'myna';
}

// Crickets: each one chirps in short bursts at its own pitch and pace. The loop is made so that
// every cricket fits into it a whole number of times.
export function crickets(ctx) {
  const long = 9.6;
  const random = seeded(61);
  const rate = ctx.sampleRate;
  const each = Array.from({ length: 11 }, (_, i) => {
    const f = 3100 + ((i * 7) % 11) * 230 + random() * 120;
    // one pulse of this cricket, made once and then copied to where it chirps
    const pulse = new Float32Array(Math.floor(rate * (0.012 + random() * 0.012)));
    for (let k = 0; k < pulse.length; k++) {
      const edge = Math.sin((Math.PI * k) / pulse.length) ** 2;
      pulse[k] = Math.sin((2 * Math.PI * f * (1 + (0.02 * k) / pulse.length) * k) / rate) * edge;
    }
    return { pulse, times: 9 + Math.floor(random() * 19), pulses: 2 + Math.floor(random() * 4), rate: 24 + random() * 17, pan: random() * 2 - 1, size: 0.3 + random() * 0.7, start: random() };
  });
  return bake(ctx, long, 2, (data, _, side) => {
    const jitter = seeded(67); // the same for both ears
    for (const c of each) {
      const loud = c.size * Math.sqrt(side ? (1 + c.pan) / 2 : (1 - c.pan) / 2);
      for (let n = 0; n < c.times; n++) {
        const late = (jitter() - 0.5) * 0.05, strength = loud * (0.6 + jitter() * 0.4);
        for (let p = 0; p < c.pulses; p++) {
          const from = Math.floor(((n + c.start) * (long / c.times) + p / c.rate + late + long) * rate);
          for (let k = 0; k < c.pulse.length; k++) data[(from + k) % data.length] += c.pulse[k] * strength;
        }
      }
    }
    level(data, 0.085);
  });
}

// Cicadas: a fine, very high rattle that swells and sinks, different in each ear.
function cicadas(layer, sound, to) {
  const { ctx } = layer;
  for (const side of [-1, 1]) {
    const swell = gain(ctx, 0.6, panner(ctx, side * 0.8, to));
    const rattle = gain(ctx, 0.55, swell);
    const band = filter(ctx, 'bandpass', 6100 + side * 300, 7, rattle);
    layer.hold(loop(ctx, sound.made.noise.white, filter(ctx, 'bandpass', 6100 + side * 300, 3, band), 1 + side * 0.03));
    wander(layer, rattle.gain, 147 + side * 9, 0.45);
    wander(layer, swell.gain, 0.09 + side * 0.02, 0.35);
  }
}

export class Insects extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.outdoor);
    const { ctx } = this;
    this.sound = sound;
    this.chirping = false;
    this.a = gain(ctx, 0, this.out);
    this.b = gain(ctx, 0, this.out);
    cicadas(this, sound, gain(ctx, 1.9, this.b));
  }

  set(cricket, cicada) {
    const t = this.ctx.currentTime;
    if (cricket > 0.01 && !this.chirping) {
      this.chirping = true;
      this.hold(loop(this.ctx, this.sound.made.crickets, this.a));
    }
    glide(this.a.gain, cricket, t, 1.5);
    glide(this.b.gain, cicada, t, 1.5);
  }
}
