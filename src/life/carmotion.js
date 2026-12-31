// How a car moves in time: doors that swing and fall shut, windows that wind down, wipers, and driving with all that belongs to it. It only reckons,
// movingcar.js draws. Nothing new is made in update(), it runs at every picture.
//
//   const motion = new CarMotion('kancil');
//   motion.want.doors[0] = 1; motion.want.bonnet = 1; motion.wiping = true; ...
//   motion.gas = 1; motion.steer = 0.3;
//   motion.engine = true; motion.go = 1;   the driver starts the engine and puts the first gear in; motion.set: may the car pull away?
//   motion.wish = 3;   it stays where it is, on rollers, and its wheels turn in the third gear
//   motion.flat = true;   the pedal is on the floor: every gear is used up, and with wish = 5 the wheels get as fast as the car can go
//   motion.update(seconds);  then motion.pose, motion.state and motion.x, z, turn

import { clamp } from '../core/math.js';
import { CarHands, paceOf } from './carhands.js';
import { restPose } from './carmoves.js';
import { MODELS } from './carshapes.js';

const PULL = 3.2, STOP = 7.5, LOCK = 0.58; // metres per second squared; radians
// What limits a car. top: metres per second. power: what comes to the road, kilowatts for a car of a ton with its driver. air, tyres: what holds it back, metres per second squared, the air with the square of its speed.
// The Saga 1.5 of 1990 gets to 100 km/h in about 13 seconds and does 166 km/h, see docs/handover/saga.md. The others only drive around the yard
export const LIMITS = { saga: { top: 166 / 3.6, power: 50, air: 0.00045, tyres: 0.13 } };
const SLOW = { top: 14, power: 0, air: 0, tyres: 0 };
const WIPE = 1.25; // seconds there and back
const CRUISE = 2.45, SPIN = [0, 3.4, 3, 2.6, 2.2, 1.9]; // on rollers: 1,000 turns a minute that the engine keeps in the gear that was asked for, and how fast each gear gets the wheels going
const swing = { stiff: 24, damp: 7.2 };

// room: how far the body may sink above a wheel before the tyre meets the wing, metres
export class CarMotion {
  constructor(id, room = 0.045) {
    const m = MODELS[id];
    this.room = room;
    this.base = m.wheelbase;
    this.limits = LIMITS[id] ?? SLOW;
    this.radius = m.radius;
    this.pose = restPose();
    // What it should be. The pose follows as fast as the real thing can.
    this.want = { doors: [0, 0, 0, 0], windows: [0, 0, 0, 0], bonnet: 0, lid: 0, mirrors: 0, flap: 0, hand: 1 };
    this.fast = { doors: [0, 0, 0, 0], windows: [0, 0, 0, 0], bonnet: 0, lid: 0, mirrors: 0, flap: 0, steer: 0, lean: 0, dip: 0, lift: 0 };
    this.state = { brake: 0, signal: 0, lights: 0, back: 0, signs: 0 };
    this.hands = new CarHands();
    this.wiping = false;
    this.engine = false;
    this.signal = 0; // -1, 0, 1: what the driver has set. While driving it also follows the wheel.
    this.flat = false;
    this.go = this.wish = this.wheels = 0; // which way the driver wants to go, the gear that somebody has asked for, and how fast the front wheels turn on the rollers, metres per second
    this.x = this.z = this.turn = this.speed = this.gas = this.brake = this.steer = this.gone = this.over = this.time = this.wiped = 0;
  }

  get open() {
    const { doors, bonnet, lid } = this.pose;
    return Math.max(doors[0], doors[1], doors[2], doors[3], bonnet, lid);
  }

  // The engine runs, the gear is in and the hand brake is down
  get set() { return this.hands.ready(this.go, this.pose); }
  // How fast the wheels turn, on the road or on rollers
  get pace() { return this.speed || this.wheels; }

  // Shuts everything that must not be open on the road. True when it may drive.
  ready() {
    const w = this.want;
    w.doors.fill(0);
    w.bonnet = w.lid = w.flap = w.mirrors = this.wish = 0;
    this.flat = false;
    return this.open < 0.001 && this.pose.mirrors < 0.02 && !this.wheels;
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    for (let left = dt; left > 1e-6; left -= 1 / 120) this.step(Math.min(left, 1 / 120));
  }

  // A door or a lid: pushed open it goes a little too far and comes back, let go it falls into its lock and the car trembles.
  flung(p, k, want, heavy, dt) {
    const v = this.fast[k], at = p[k];
    if (want > 0.5) {
      const far = clamp(1 - at, 0, 0.45); // the push is even at first
      this.fast[k] = v + (swing.stiff * (far + Math.min(0, 1 - at)) - swing.damp * v) * heavy * dt;
    } else if (at > 0) this.fast[k] = Math.max(-1.5 * heavy, v - 4.2 * heavy * dt);
    return this.fit(p, k, dt);
  }

  fit(p, k, dt, fast = this.fast) {
    p[k] += fast[k] * dt;
    if (p[k] <= 0 && fast[k] < 0) {
      const hit = -fast[k];
      p[k] = fast[k] = 0;
      return hit;
    }
    return 0;
  }

  step(dt) {
    const { pose: p, want: w, fast: f } = this;
    for (let i = 0; i < 4; i++) {
      // The doors are lists, so they get their own lines
      const at = p.doors[i], v = f.doors[i];
      if (w.doors[i] > 0.5) f.doors[i] = v + (swing.stiff * Math.min(0.45, 1 - at) - swing.damp * v) * dt;
      else if (at > 0) f.doors[i] = Math.max(-1.9, v - 4.6 * dt);
      const hit = this.fit(p.doors, i, dt, f.doors);
      if (hit > 0) {
        f.lean += (i % 2 ? 1 : -1) * hit * 0.03;
        f.lift -= hit * 0.012;
      }
      this.wind(p.windows, i, w.windows[i], 0.42, dt, f.windows);
    }
    const hood = this.flung(p, 'bonnet', w.bonnet, 0.55, dt), lid = this.flung(p, 'lid', w.lid, 0.5, dt);
    if (hood) f.dip += hood * 0.05;
    if (lid) f.dip -= lid * 0.05;
    this.wind(p, 'mirrors', w.mirrors, 0.8, dt);
    this.wind(p, 'flap', w.flap, 1.8, dt);

    // The wipers always finish their way back
    if (this.wiping || this.wiped > 0) {
      this.wiped += dt / WIPE;
      if (this.wiped >= 1) this.wiped = this.wiping ? this.wiped - 1 : 0;
    }
    p.wipe = 0.5 - 0.5 * Math.cos(this.wiped * Math.PI * 2);
    const gas = this.wish || this.wheels ? this.rollers(dt) : Math.max(0, this.gas);
    this.road(dt);
    const back = this.speed < -0.05 || (this.speed <= 0.05 && this.gas < 0) || this.wheels < 0 || this.wish < 0, moving = Math.abs(this.speed) > 0.05;
    this.hands.step(dt, this, this.engine, this.pace, back || (this.go < 0 && !moving) ? -1 : this.go > 0 || moving || this.wheels > 0 || this.gas > 0 || this.wish > 0 ? 1 : 0, back ? Math.max(0, -this.gas, gas) : gas, this.wheels && !this.wish ? 0.5 : this.gas < 0 && !back ? -this.gas : this.brake);
  }

  // The car stands on rollers, as for an inspection: the driver goes up through the gears to the one that was asked for. What it gives back is how far the pedal is down.
  rollers(dt) {
    if (this.speed) return 0; // first it has to stand
    const { hands, pose, wish } = this, to = !wish ? 0 : this.flat ? this.limits.top : (Math.sign(wish) * CRUISE * paceOf(wish)) / 3.6, left = to - this.wheels, pulls = Math.sign(to) === Math.sign(left) && wish !== 0;
    const may = pulls ? hands.t >= 1 && hands.gear * wish > 0 && pose.hand < 0.05 && hands.since > 0.9 : true, rate = pulls ? SPIN[Math.max(1, hands.gear)] : wish ? 3 + Math.abs(left) * 0.25 : 9;
    if (may) this.wheels += Math.sign(left) * Math.min(Math.abs(left), rate * Math.min(1, 0.15 + Math.abs(left) * 0.5) * dt);
    if (!wish && Math.abs(this.wheels) < 0.01) this.wheels = 0;
    const by = (this.wheels * dt) / this.radius;
    pose.slip += by;
    this.over += by;
    return this.flat ? (may ? 1 : 0) : !pulls || !may ? 0 : Math.min(1, 0.25 + Math.abs(left) * 0.4);
  }

  // Even speed, soft at both ends.
  wind(p, k, want, rate, dt, fast = this.fast) {
    const to = clamp((want - p[k]) * 6, -rate, rate), v = fast[k];
    fast[k] = v + clamp(to - v, -rate * 6 * dt, rate * 6 * dt);
    p[k] = clamp(p[k] + fast[k] * dt, 0, 1);
  }

  road(dt) {
    const { pose: p, fast: f, state: s } = this, before = this.speed, back = this.gas < 0 && this.speed <= 0.05;
    const { top, power, air, tyres } = this.limits, ahead = Math.max(0, this.speed);
    let pull = this.gas > 0 ? this.gas * (power ? Math.min(PULL, power / Math.max(1, ahead)) : PULL * (1 - ahead / top)) : back ? this.gas * PULL * 0.6 * (1 + this.speed / 3) : 0;
    const slow = this.brake * STOP + (this.gas < 0 && !back ? -this.gas * STOP : 0) + (this.gas ? tyres : 0.5) + air * this.speed * this.speed;
    pull -= Math.sign(this.speed) * slow;
    this.speed += pull * dt;
    if (slow > 0 && before * this.speed < 0) this.speed = 0;
    // The wheels turn as fast as arms can, and less far the faster it goes
    const to = this.steer * LOCK / (1 + (this.speed / 8) ** 2), rate = 1.5;
    p.steer += clamp((to - p.steer) * 8, -rate, rate) * dt;
    const bend = Math.tan(p.steer) / this.base, way = this.speed * dt;
    // The place is the middle of the car, close enough to the rear axle for the eye
    this.turn += bend * way;
    this.x += Math.cos(this.turn) * way;
    this.z += Math.sin(this.turn) * way;
    this.gone += way;
    p.roll = (this.gone / this.radius) % (Math.PI * 2) + this.over; // over: what the front wheels alone have turned on the rollers

    // The body on its springs: out of the bend, nose down when it brakes, up when it pulls away
    const push = (this.speed - before) / dt, side = this.speed * this.speed * bend;
    // Above each wheel sits a stop of rubber: the harder somebody brakes in a bend, the less the body follows, and no tyre comes through the wing.
    const lean = -clamp(side, -9, 9) * 0.0085, dip = -clamp(push, -9, 5) * 0.0055, down = (Math.abs(lean) * 0.7 + (Math.abs(dip) * this.base) / 2) / this.room, soft = 1 / Math.sqrt(Math.sqrt(1 + down * down * down * down));
    this.spring('lean', lean * soft, 95, 11, dt);
    this.spring('dip', dip * soft, 80, 9, dt);
    const rough = Math.min(1, Math.abs(this.speed) / 8) * 0.0025 * (Math.sin(this.gone * 1.9) + Math.sin(this.gone * 3.1 + 1)), idle = this.engine ? 0.0005 * Math.sin(this.time * 70) : 0;
    this.spring('lift', rough, 160, 14, dt);
    p.lift += idle * dt * 20;

    s.brake = this.brake > 0.05 || (this.gas < 0 && !back) ? 1 : 0;
    s.back = back || this.speed < -0.05 ? 1 : 0;
    const bent = Math.abs(p.steer) > 0.12 && Math.abs(this.speed) > 0.5 ? Math.sign(p.steer) : 0;
    s.signal = this.signal || bent;
  }

  spring(k, to, stiff, damp, dt) {
    this.fast[k] += ((to - this.pose[k]) * stiff - this.fast[k] * damp) * dt;
    this.pose[k] += this.fast[k] * dt;
  }
}
