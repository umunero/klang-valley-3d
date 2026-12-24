// The sound of the city outside: far traffic, single cars and motorbikes passing, wind and rain.

import { Layer, bake, clamp, filter, gain, glide, level as setLevel, loop, panner, rand, seeded, shape, sweep, wander } from './kit.js';

// How busy the roads are through the day, one number per hour.
const BUSY = [0.28, 0.2, 0.16, 0.16, 0.2, 0.34, 0.62, 0.95, 1, 0.88, 0.76, 0.76, 0.82, 0.82, 0.76, 0.8, 0.9, 1, 1, 0.92, 0.76, 0.66, 0.54, 0.4];

export function busy(hours) {
  const i = Math.floor(hours) % 24, k = hours - Math.floor(hours);
  return BUSY[i] + (BUSY[(i + 1) % 24] - BUSY[i]) * k;
}

// Traffic you cannot see: a low rumble, and tyre noise when a big road is near.
export class Traffic extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.outdoor);
    const { ctx } = this;
    const { brown, pink } = sound.made.noise;
    this.low = [];
    for (const side of [-1, 1]) {
      const g = gain(ctx, 1, panner(ctx, side * 0.65, this.out));
      const f = filter(ctx, 'lowpass', 210 + side * 25, 0.5, g);
      this.hold(loop(ctx, brown, f, 1 + side * 0.04));
      wander(this, g.gain, 0.061 + side * 0.017, 0.2);
      this.low.push(f);
    }
    this.wash = gain(ctx, 0, this.out);
    const soft = gain(ctx, 1, this.wash);
    const top = filter(ctx, 'lowpass', 1700, 0.5, soft);
    this.hold(loop(ctx, pink, filter(ctx, 'bandpass', 620, 0.45, top)));
    wander(this, soft.gain, 0.137, 0.24);
    wander(this, soft.gain, 0.31, 0.1);
  }

  // near: 0 no road, 1 beside a highway
  set(near) {
    const t = this.ctx.currentTime;
    glide(this.low[0].frequency, 170 + near * 150, t, 0.8);
    glide(this.low[1].frequency, 200 + near * 170, t, 0.8);
    glide(this.wash.gain, 0.06 + near * near * 0.72, t, 0.8);
  }
}

const N = 96;

// One vehicle going past: louder and brighter as it comes, lower in tone as it leaves.
export function passBy(sound, { side = 1, away = 14, speed = 12, bike = false, loud = 0.3 } = {}) {
  const { ctx } = sound;
  const at = ctx.currentTime + 0.02;
  const long = clamp((away * 7) / speed, 3.5, 7.5);
  const volume = new Float32Array(N), pan = new Float32Array(N), tone = new Float32Array(N), bright = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) - 0.5) * long * speed;
    const r = Math.hypot(x, away);
    const near = away / r;
    const doppler = 343 / (343 + (speed * x) / r);
    volume[i] = loud * near ** 1.5 * Math.min(1, Math.sin((Math.PI * i) / (N - 1)) * 2.2);
    pan[i] = clamp((x / r) * side * 0.85, -1, 1);
    tone[i] = doppler;
    bright[i] = ((bike ? 2000 : 1100) * (0.3 + 0.7 * near) * doppler) / (1 + away / 45);
  }
  volume[0] = volume[N - 1] = 0;

  const out = gain(ctx, 0);
  const where = panner(ctx, 0, sound.outdoor);
  out.connect(where);
  out.gain.setValueCurveAtTime(volume, at, long);
  where.pan?.setValueCurveAtTime(pan, at, long);
  const air = filter(ctx, 'lowpass', 800, 0.5, out);
  air.frequency.setValueCurveAtTime(bright, at, long);

  // tyres on the road
  const tyres = filter(ctx, 'bandpass', bike ? 1400 : 850, 0.7, gain(ctx, bike ? 0.35 : 1.5, air));
  const hiss = ctx.createBufferSource();
  hiss.buffer = sound.made.noise.pink;
  hiss.loop = true;
  hiss.playbackRate.setValueCurveAtTime(tone, at, long);
  hiss.connect(tyres);
  hiss.start(at, Math.random() * 3);
  hiss.stop(at + long);

  // The engine. It never holds one note: the rider or driver opens up, changes gear and eases off.
  // A motorbike buzzes and rattles; most of a car's engine is buried under its tyres.
  const note = bike ? rand(95, 150) : rand(45, 68);
  const shift = rand(0.25, 0.75), wave = rand(2, 4.5), phase = rand(0, 6);
  const revs = tone.map((d, i) => {
    const t = i / (N - 1);
    const gear = t < shift ? 1 + 0.3 * (t / shift - 0.6) : 0.86 + 0.25 * (t - shift);
    return d * note * gear * (1 + 0.035 * Math.sin(t * wave * 6.28 + phase));
  });
  const level = gain(ctx, bike ? 0.12 : 0.035, air);
  const soft = filter(ctx, 'lowpass', bike ? 850 : 300, 0.5, level);
  const engine = gain(ctx, 0.7, soft);
  const tones = [];
  for (const k of [1, bike ? 1.51 : 1.507]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueCurveAtTime(revs.map((f) => f * k), at, long);
    o.connect(engine);
    o.start(at);
    o.stop(at + long);
    tones.push(o);
  }
  // the separate firing of the cylinders makes it rough
  const shake = gain(ctx, bike ? 0.65 : 0.25, engine.gain);
  const firing = ctx.createOscillator();
  firing.type = 'square';
  firing.frequency.setValueCurveAtTime(revs.map((f) => f * 0.31), at, long);
  firing.connect(shake);
  firing.start(at);
  firing.stop(at + long);
  sweep(hiss, tyres, air, engine, soft, level, shake, firing, out, where, ...tones);
}

// Wind, high up on a bridge or a platform.
export class Wind extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.outdoor);
    const { ctx } = this;
    const body = gain(ctx, 1, this.out);
    this.hold(loop(ctx, sound.made.noise.pink, filter(ctx, 'bandpass', 330, 0.8, body), 0.8));
    wander(this, body.gain, 0.19, 0.45);
    wander(this, body.gain, 0.47, 0.25);
    const edge = gain(ctx, 0.08, this.out);
    this.hold(loop(ctx, sound.made.noise.pink, filter(ctx, 'bandpass', 1500, 2.5, edge), 1.1));
    wander(this, edge.gain, 0.29, 0.07);
  }
}

// Heavy tropical rain: a wide hiss, a roar from below and single drops close by.
export class Rain extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.outdoor);
    const { ctx } = this;
    for (const side of [-1, 1]) {
      const p = panner(ctx, side * 0.7, this.out);
      const top = filter(ctx, 'lowpass', 6500, 0.5, gain(ctx, 0.55, p));
      this.hold(loop(ctx, sound.made.noise.white, filter(ctx, 'highpass', 900, 0.5, top), 1 + side * 0.07));
    }
    this.hold(loop(ctx, sound.made.noise.brown, filter(ctx, 'lowpass', 480, 0.5, gain(ctx, 0.45, this.out)), 1.2));
    this.hold(loop(ctx, drops(sound), gain(ctx, 0.6, this.out)));
  }
}

// Fountains: a soft splashing on one side of you.
export class Water extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.outdoor);
    const { ctx } = this;
    const { pink, white } = sound.made.noise;
    this.where = panner(ctx, 0, this.out);
    const body = gain(ctx, 1, this.where), top = gain(ctx, 0.3, this.where);
    this.hold(loop(ctx, pink, filter(ctx, 'bandpass', 900, 0.4, body), 1.1));
    wander(this, body.gain, 0.23, 0.22);
    this.hold(loop(ctx, white, filter(ctx, 'highpass', 2600, 0.5, filter(ctx, 'lowpass', 7000, 0.5, top)), 0.9));
    wander(this, top.gain, 0.41, 0.1);
  }

  // side: -1 left to 1 right
  set(side) {
    if (this.where.pan) glide(this.where.pan, side, this.ctx.currentTime, 0.3);
  }
}

function drops(sound) {
  if (sound.drops) return sound.drops;
  const random = seeded(91);
  return (sound.drops = bake(sound.ctx, 3.7, 2, (data, rate) => {
    for (let i = 0; i < 130; i++) {
      const from = Math.floor(random() * (data.length - rate * 0.03));
      const f = 900 + random() * 3800, size = random() ** 3;
      for (let k = 0; k < rate * 0.025; k++) data[from + k] += Math.sin((2 * Math.PI * f * k) / rate) * Math.exp(-k / (rate * 0.004)) * size * Math.min(1, k / 40);
    }
    shape(data, rate, 'highpass', 700);
    setLevel(data, 0.07);
  }));
}

// A bus or lorry somewhere lets the air out of its brakes.
export function airBrake(sound, pan = 0, loud = 0.05) {
  const { ctx } = sound;
  const at = ctx.currentTime + 0.02;
  const g = gain(ctx, 0);
  const p = panner(ctx, pan, sound.outdoor);
  g.connect(p);
  const f = filter(ctx, 'highpass', 2200, 0.7, g);
  const s = ctx.createBufferSource();
  s.buffer = sound.made.noise.white;
  s.connect(f);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.03);
  g.gain.setTargetAtTime(0, at + 0.1, 0.16);
  s.start(at, Math.random());
  s.stop(at + 1);
  sweep(s, f, g, p);
}
