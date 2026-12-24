// The car or motorbike you drive: engine with five gears, tyres on the road and wind.

import { Layer, clamp, filter, gain, glide, loop, osc, step, wander } from './kit.js';

const GEARS = [0, 5, 10, 16, 23, 60]; // speeds in m/s where the next gear goes in

export class Engine extends Layer {
  constructor(sound) {
    super(sound.ctx, sound.world);
    const { ctx } = this;
    this.rpm = 850;
    this.load = 0;
    this.speed = 0;
    this.body = gain(ctx, 0.05, this.out);
    this.tone = filter(ctx, 'lowpass', 300, 1.1, this.body);
    const rough = gain(ctx, 1, this.tone);
    this.a = this.hold(osc(ctx, 'sawtooth', 28, rough));
    this.b = this.hold(osc(ctx, 'sawtooth', 28.3, rough));
    this.c = this.hold(osc(ctx, 'square', 14, gain(ctx, 0.5, this.tone)));
    this.d = this.hold(osc(ctx, 'triangle', 56, gain(ctx, 0.6, this.tone)));
    wander(this, rough.gain, 13, 0.16); // an engine never runs quite evenly
    this.intake = gain(ctx, 0, this.out);
    this.hold(loop(ctx, sound.made.noise.pink, filter(ctx, 'bandpass', 260, 1.4, this.intake)));
    this.tyres = gain(ctx, 0, this.out);
    this.tyreTone = filter(ctx, 'bandpass', 700, 0.5, this.tyres);
    this.hold(loop(ctx, sound.made.noise.pink, this.tyreTone, 1.03));
    this.road = gain(ctx, 0, this.out);
    this.hold(loop(ctx, sound.made.noise.brown, filter(ctx, 'lowpass', 130, 0.6, this.road)));
    this.wind = gain(ctx, 0, this.out);
    this.hold(loop(ctx, sound.made.noise.white, filter(ctx, 'bandpass', 1100, 0.5, this.wind)));
  }

  // v: speed in m/s, backwards is below zero. A motorbike turns faster, buzzes more, rumbles less.
  set(dt, v, bike = false) {
    const t = this.ctx.currentTime;
    const speed = Math.abs(v);
    const change = dt ? (speed - this.speed) / dt : 0;
    this.speed = speed;
    this.load += (step(0.2, 2.5, change) - this.load) * Math.min(1, dt * 5);
    let g = 1;
    while (speed >= GEARS[g]) g++;
    const part = (speed - GEARS[g - 1]) / (GEARS[g] - GEARS[g - 1]);
    const want = speed < 0.3 ? 850 : (g === 1 ? 900 + part * 2600 : 1900 + part * (g === 5 ? 1600 : 2000));
    this.rpm += (want - this.rpm) * Math.min(1, dt * 7);
    const f = (this.rpm / 30) * (bike ? 1.8 : 1); // four cylinders fire twice per turn
    glide(this.a.frequency, f, t, 0.05);
    glide(this.b.frequency, f * 1.006 + 0.3, t, 0.05);
    glide(this.c.frequency, f / 2, t, 0.05);
    glide(this.d.frequency, f * 2.01, t, 0.05);
    glide(this.tone.frequency, (170 + this.rpm * 0.09 + this.load * 380) * (bike ? 2.3 : 1), t, 0.08);
    glide(this.body.gain, 0.042 + 0.035 * this.load + 0.012 * step(1000, 3600, this.rpm), t, 0.1);
    glide(this.intake.gain, 0.04 + 0.22 * this.load, t, 0.1);
    const fast = clamp(speed / 25, 0, 1.4);
    glide(this.tyreTone.frequency, 450 + 500 * fast, t, 0.2);
    glide(this.tyres.gain, (bike ? 0.2 : 0.45) * fast ** 1.2, t, 0.2);
    glide(this.road.gain, (bike ? 0.15 : 0.55) * fast ** 0.7, t, 0.2);
    glide(this.wind.gain, (bike ? 0.18 : 0.07) * fast * fast, t, 0.3); // a rider has no windows
  }
}
