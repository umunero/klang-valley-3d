// Underground stations: the breathing of the ventilation, and the escalators when you are near them.

import { Layer, bake, filter, gain, level, loop, noiseInto, osc, panner, seeded, shape, wander } from './kit.js';

export class Hall extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.world);
    const { ctx } = this;
    const echo = gain(ctx, 0.2, sound.long);
    this.out.connect(echo);
    const low = gain(ctx, 0.3, this.out);
    this.hold(loop(ctx, sound.made.noise.brown, filter(ctx, 'lowpass', 190, 0.7, low), 0.85));
    wander(this, low.gain, 0.083, 0.06);
    for (const side of [-1, 1]) {
      const air = gain(ctx, 0.11, panner(ctx, side * 0.7, this.out));
      this.hold(loop(ctx, sound.made.noise.pink, filter(ctx, 'bandpass', 520 + side * 90, 0.6, air), 1 + side * 0.05));
      wander(this, air.gain, 0.12 + side * 0.03, 0.02);
    }
    for (const [f, size] of [[50, 0.008], [99.6, 0.006], [150.7, 0.0025]]) this.hold(osc(ctx, 'sine', f, gain(ctx, size, this.out)));
  }
}

// Steps of an escalator coming round, and its motor.
export function rattle(ctx) {
  const random = seeded(151);
  return bake(ctx, 2.4, 1, (data, rate) => {
    noiseInto(data, 151);
    // six steps a loop: loud noise that dies away, quiet noise in between
    const gap = Math.floor(rate * 0.4), fall = Math.exp(-1 / (rate * 0.02));
    let e = 0;
    for (let i = 0; i < data.length; i++) {
      if (i % gap === 400) e = 0.8 + random() * 0.4;
      data[i] *= e + 0.05;
      e *= fall;
    }
    shape(data, rate, 'bandpass', 900, 0.8);
    for (let i = 0; i < data.length; i++) data[i] += Math.sin((2 * Math.PI * 70 * i) / rate) * 0.012;
    level(data, 0.09);
  });
}

export class Escalator extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.world);
    const { ctx } = this;
    this.pan = panner(ctx, 0, this.out);
    const echo = gain(ctx, 0.2, sound.long);
    this.pan.connect(echo);
    this.hold(loop(ctx, sound.made.rattle, this.pan));
  }
}
