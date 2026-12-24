// Trains heard from outside: the two that sound loudest where you stand. Each has wheel noise,
// a motor tone and the knocking of its bogies, all dulled and turned down by the distance.

import { Layer, bake, clamp, filter, gain, glide, level, loop, osc, panner, seeded, shape, step } from './kit.js';
import { inverterTone } from './ride.js';

export const REACH = 250; // metres

// Bogies knocking over joints, as a loop that runs faster with the train.
export function clatter(ctx) {
  const random = seeded(141);
  return bake(ctx, 1.6, 1, (data, rate) => {
    for (const at of [0.04, 0.16, 0.33, 0.45, 0.86, 0.98, 1.15, 1.27]) {
      const from = Math.floor(at * rate), size = 0.5 + random() * 0.5;
      for (let i = 0; i < rate * 0.09; i++) data[from + i] += (random() * 2 - 1) * Math.exp(-i / (rate * 0.012)) * Math.min(1, i / 50) * size;
    }
    shape(data, rate, 'bandpass', 600, 0.6);
    level(data, 0.08);
  });
}

export class TrainVoice extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.world);
    const { ctx } = this;
    this.pan = panner(ctx, 0, this.out);
    this.air = filter(ctx, 'lowpass', 2000, 0.4, this.pan); // far sounds lose their top
    this.echo = gain(ctx, 0, sound.long);
    this.pan.connect(this.echo);
    this.rumble = gain(ctx, 0, this.air);
    this.hold(loop(ctx, sound.made.noise.brown, filter(ctx, 'lowpass', 230, 0.6, this.rumble), 1.1));
    this.roll = gain(ctx, 0, this.air);
    this.rollTone = filter(ctx, 'bandpass', 700, 0.6, this.roll);
    this.hold(loop(ctx, sound.made.noise.pink, this.rollTone, 1.07));
    this.beat = gain(ctx, 0, this.air);
    this.clack = this.hold(loop(ctx, sound.made.clatter, this.beat));
    this.motor = gain(ctx, 0, this.air);
    this.motorTone = filter(ctx, 'lowpass', 900, 1.2, this.motor);
    this.a = this.hold(osc(ctx, 'sawtooth', 100, this.motorTone));
    const thin = gain(ctx, 0.45, this.motorTone);
    this.b = this.hold(osc(ctx, 'sine', 400, thin));
    this.c = this.hold(osc(ctx, 'sine', 403, thin)); // beats against b, so it never sounds like a test tone
    // the air conditioning of a train waiting at a platform
    this.waiting = gain(ctx, 0, this.air);
    this.hold(loop(ctx, sound.made.noise.pink, filter(ctx, 'bandpass', 420, 0.7, this.waiting), 0.9));
    this.hum = this.hold(osc(ctx, 'sine', 100, gain(ctx, 0.03, this.waiting)));
    this.id = -1;
  }

  // what: { distance, v, push, pan, doppler, linear, rubber, echo, hush }
  set(what) {
    const t = this.ctx.currentTime;
    const { distance, v, push, doppler } = what;
    const fast = clamp(v / 22, 0, 1.5);
    const moving = step(0.1, 1.2, v);
    this.level((what.hush * 1.4 * (1 - step(REACH * 0.7, REACH, distance))) / (1 + (distance / 26) ** 2), 0.15);
    if (this.pan.pan) glide(this.pan.pan, clamp(what.pan, -0.9, 0.9), t, 0.15);
    glide(this.air.frequency, 500 + 5200 / (1 + distance / 30), t, 0.2);
    glide(this.echo.gain, what.echo, t, 0.3);
    glide(this.rumble.gain, 0.85 * fast ** 0.7, t, 0.15);
    glide(this.rollTone.frequency, (420 + 800 * fast) * doppler, t, 0.15);
    glide(this.roll.gain, (what.rubber ? 0.3 : 0.5) * fast ** 1.3, t, 0.15);
    glide(this.clack.playbackRate, clamp(v / 14, 0.25, 2.2) * doppler, t, 0.2);
    glide(this.beat.gain, what.rubber ? 0 : 0.45 * fast * moving, t, 0.15);
    const tone = what.linear ? 210 + v * 34 : inverterTone(v);
    glide(this.a.frequency, (tone / 4) * doppler, t, 0.08);
    glide(this.b.frequency, tone * doppler, t, 0.08);
    glide(this.c.frequency, tone * doppler * 1.007 + 2, t, 0.08);
    glide(this.motorTone.frequency, 300 + tone * 1.3, t, 0.1);
    glide(this.motor.gain, moving * (0.008 + 0.024 * step(0.05, 0.5, Math.abs(push))), t, 0.15);
    glide(this.waiting.gain, 0.16 * (1 - moving), t, 0.6);
  }
}
