// Inside a train: air conditioning, wheels on the rails, the motors and the brakes.
// The Kelana Jaya line is pushed by linear motors, which hum and whine smoothly. The other trains
// have inverters that sing in steps while the train gathers speed. The monorail runs on rubber tyres:
// a soft hum, no joints and no squealing wheels.

import { Layer, bake, clamp, filter, gain, glide, level, loop, osc, panner, rand, seeded, shape, shot, step, wander } from './kit.js';

// The tone of an inverter at v metres per second: it climbs, drops back and climbs again.
export function inverterTone(v) {
  if (v < 2.2) return 415;
  if (v < 4.6) return 415 + (v - 2.2) * 235;
  if (v < 7.4) return 554 + (v - 4.6) * 172;
  if (v < 11) return 523 + (v - 7.4) * 130;
  if (v < 16) return 494 + (v - 11) * 78;
  return 440 + (v - 16) * 16;
}

// One wheel over a joint: a dull double knock.
export function knock(ctx) {
  const random = seeded(131);
  return bake(ctx, 0.11, 1, (data, rate) => {
    for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * Math.exp(-i / (rate * 0.012)) * Math.min(1, i / 60);
    shape(data, rate, 'lowpass', 900);
    for (let i = 0; i < data.length; i++) data[i] += Math.sin((2 * Math.PI * 130 * i) / rate) * Math.exp(-i / (rate * 0.018)) * 0.12 * Math.min(1, i / 80);
    for (let i = 0; i < 200; i++) data[data.length - 1 - i] *= i / 200;
    level(data, 0.08);
  });
}

export class RideSound extends Layer {
  constructor(sound, kind) {
    super(sound.ctx, sound.world);
    const { ctx } = this;
    const { pink, brown, white } = sound.made.noise;
    this.sound = sound;
    this.kind = kind; // 'linear', 'inverter', 'express' or 'rubber'
    this.soft = kind === 'rubber' ? 0.45 : 1;
    this.travelled = 0;
    this.nextJoint = 20;
    this.seconds = 0;

    // the room of the car echoes a little, much more in a tunnel
    const room = gain(ctx, 1, this.out);
    this.echo = gain(ctx, 0.1, sound.short);
    room.connect(this.echo);

    // air conditioning
    this.air = gain(ctx, 0.3, room);
    this.hold(loop(ctx, pink, filter(ctx, 'lowpass', 1100, 0.4, this.air)));
    for (const [f, size] of [[100, 0.006], [199, 0.0028], [301, 0.001]]) this.hold(osc(ctx, 'sine', f, gain(ctx, size, room)));

    // wheels: a heavy rumble below and the running noise of steel above it
    this.low = gain(ctx, 0, room);
    this.lowTone = filter(ctx, 'lowpass', 90, 0.6, this.low);
    const bumps = gain(ctx, 1, this.lowTone);
    this.hold(loop(ctx, brown, bumps));
    wander(this, bumps.gain, 0.7, 0.18); // the track is never quite even
    this.mid = gain(ctx, 0, room);
    this.midTone = filter(ctx, 'bandpass', 500, 0.7, this.mid);
    const uneven = gain(ctx, 1, this.midTone);
    this.hold(loop(ctx, pink, uneven, 0.93));
    wander(this, uneven.gain, 0.43, 0.14);
    // the roar of a tunnel
    this.roar = gain(ctx, 0, room);
    this.hold(loop(ctx, pink, filter(ctx, 'bandpass', 290, 0.55, this.roar), 0.71));

    // the motors
    this.motor = gain(ctx, 0, room);
    this.motorTone = filter(ctx, kind === 'linear' ? 'lowpass' : 'bandpass', 400, kind === 'linear' ? 1.6 : 2.4, this.motor);
    this.a = this.hold(osc(ctx, 'sawtooth', 60, this.motorTone));
    this.b = this.hold(osc(ctx, 'sawtooth', 60.7, this.motorTone));
    this.whine = gain(ctx, 0, room);
    this.c = this.hold(osc(ctx, 'sine', 400, this.whine));
    this.d = this.hold(osc(ctx, 'sine', 603, gain(ctx, 0.45, this.whine)));
    this.drone = gain(ctx, 0, room);
    this.e = this.hold(osc(ctx, 'triangle', 90, this.drone));
    this.f = this.hold(osc(ctx, 'triangle', 92.3, this.drone));
    // a second tone very close to the first makes the whine shimmer
    this.shimmer = this.hold(osc(ctx, 'sine', 405, gain(ctx, 0.6, this.whine)));

    // brakes
    this.hiss = gain(ctx, 0, room);
    this.hold(loop(ctx, white, filter(ctx, 'bandpass', 4200, 0.7, this.hiss)));
    this.squeal = gain(ctx, 0, room);
    this.g = this.hold(osc(ctx, 'sine', 2900, this.squeal));
    this.h = this.hold(osc(ctx, 'sine', 3470, gain(ctx, 0.35, this.squeal)));

  }

  // v: speed in m/s, push: change of speed in m/s², tunnel: 0..1, outside: camera is outside
  set(dt, { v, push, tunnel, outside }) {
    const t = this.ctx.currentTime;
    const fast = clamp(v / 24, 0, 1.6);
    const work = step(0.05, 0.55, Math.abs(push)); // how hard the motors pull or brake
    const inside = outside ? 0.35 : 1;
    const closed = 1 + tunnel * 0.75;
    this.seconds += dt;

    glide(this.air.gain, 0.3 * inside, t, 0.4);
    glide(this.lowTone.frequency, 75 + 190 * fast, t, 0.2);
    glide(this.low.gain, 0.66 * fast ** 0.8 * (outside ? 1.25 : 1) * (1 + tunnel * 0.35), t, 0.2);
    glide(this.midTone.frequency, 320 + 720 * fast + tunnel * 120, t, 0.2);
    glide(this.mid.gain, 0.34 * fast ** 1.5 * closed * this.soft, t, 0.2);
    glide(this.roar.gain, 0.55 * tunnel * fast, t, 0.35);
    glide(this.echo.gain, outside ? 0.05 : 0.09 + tunnel * 0.45, t, 0.3);

    const moving = step(0.05, 0.7, v);
    if (this.kind === 'linear') {
      const f = 46 + v * 3.7;
      glide(this.a.frequency, f, t, 0.08);
      glide(this.b.frequency, f * 1.012 + 0.6, t, 0.08);
      glide(this.motorTone.frequency, 230 + v * 22, t, 0.1);
      glide(this.motor.gain, moving * (0.028 + 0.035 * work), t, 0.15);
      glide(this.c.frequency, 320 + v * 34, t, 0.08);
      glide(this.shimmer.frequency, 325 + v * 34, t, 0.08);
      glide(this.d.frequency, (320 + v * 34) * 1.503, t, 0.08);
      glide(this.whine.gain, moving * (0.004 + 0.01 * work) * (1 - fast * 0.25), t, 0.15);
      glide(this.e.frequency, 84 + v * 1.4, t, 0.1);
      glide(this.f.frequency, 87 + v * 1.55, t, 0.1);
      glide(this.drone.gain, moving * (0.012 + 0.04 * work * (1 - fast * 0.5)), t, 0.15);
    } else {
      const speed = this.kind === 'express' ? v * 0.62 : v;
      const tone = inverterTone(speed);
      const fade = 1 - step(13, 24, speed) * 0.75;
      glide(this.a.frequency, tone / 2, t, 0.025);
      glide(this.b.frequency, tone / 2 + 1.6, t, 0.025);
      glide(this.motorTone.frequency, tone * 1.5, t, 0.025);
      glide(this.motor.gain, moving * (0.012 + 0.11 * work) * fade, t, 0.12);
      glide(this.c.frequency, tone, t, 0.025);
      glide(this.shimmer.frequency, tone + 2.3, t, 0.025);
      glide(this.d.frequency, tone * 2.004, t, 0.025);
      glide(this.whine.gain, moving * (0.002 + 0.012 * work) * fade, t, 0.12);
      glide(this.e.frequency, 30 + speed * 10.5, t, 0.08);
      glide(this.f.frequency, 30.8 + speed * 10.6, t, 0.08);
      glide(this.drone.gain, moving * (0.008 + 0.022 * work), t, 0.15);
    }

    // brakes come on below 9 m/s; the last metres squeak a little
    const braking = step(0.1, 0.5, -push) * (1 - step(4, 10, v)) * step(0.05, 0.5, v);
    glide(this.hiss.gain, braking * 0.045, t, 0.12);
    const last = braking * (1 - step(2, 4.5, v));
    glide(this.squeal.gain, (this.soft < 1 ? 0 : last) * 0.0045 * (0.6 + 0.4 * Math.sin(this.seconds * 9)), t, 0.06);
    glide(this.g.frequency, 2820 + Math.sin(this.seconds * 2.3) * 110, t, 0.1);
    glide(this.h.frequency, 3390 + Math.sin(this.seconds * 3.1) * 130, t, 0.1);

    // rail joints: two wheels, then the two of the next bogie
    this.travelled += v * dt;
    if (this.travelled >= this.nextJoint && v > 2 && this.soft === 1) {
      this.nextJoint = this.travelled + rand(14, 46);
      this.joint(v, tunnel);
    }
  }

  joint(v, tunnel) {
    const { ctx, sound } = this;
    const g = gain(ctx, clamp(v / 20, 0.2, 1) * rand(0.35, 0.8) * (1 + tunnel * 0.4));
    const p = panner(ctx, rand(-0.3, 0.3), this.out);
    g.connect(p);
    const at = ctx.currentTime + 0.01;
    let last;
    for (const metres of [0, 1.9, 4.6, 6.5]) last = shot(ctx, sound.made.knock, g, at + metres / v, rand(0.9, 1.1) * (metres > 3 ? 0.88 : 1));
    last.onended = () => {
      g.disconnect();
      p.disconnect();
    };
  }
}

export const motorOf = (line) => (line.id === 'KJ' ? 'linear' : line.type === 'ERL' ? 'express' : line.type === 'Monorail' ? 'rubber' : 'inverter');
