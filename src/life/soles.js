// Where the two feet go when the ground under them is not level: on a stair each one finds its own step, at a kerb and on a hill its own height. This runs at
// every picture, so it makes no new lists or objects.

import { clamp, ease, lerp } from '../core/math.js';

const FAR = 0.5; // metres: what is so much higher or lower than the floor under the body is not for this foot
const AHEAD = 0.14; // so far before its tip a foot in the air looks for the next step
const BACK = 0.22; // where the ankle is between heel (0) and tip (1)
const SAG = 0.12; // so much lower than between both feet the body goes, to reach the lower step
const RISE = 30, FALL = 16, BODY = 11; // how fast a foot goes up to a step and down to one, and the body after them

export class Soles {
  constructor() {
    // For the left and the right foot. Metres of the world, but `at` and `body` in those of the man that the rig is made for.
    this.step = new Float64Array(2); // how much higher it is than the floor there, which is a slope on a stair
    this.edge = new Float64Array(2); // how much higher than that floor the edges of the steps are: a foot has to get over them
    this.tilt = new Float64Array(2); // the slope that the sole lies on, as an angle
    this.at = new Float64Array(2); // so high it stands over the floor under the body
    this.reset();
  }

  reset() {
    this.step.fill(0);
    this.edge.fill(0);
    this.tilt.fill(0);
    this.at.fill(0);
    this.body = 0; // how much the body goes up or down
    this.fresh = true; // nothing is known yet: at once to the right height
  }

  // One foot (0 left, 1 right) with its heel and its tip at two places of the world. y: the floor under the body. lifted: how much it is in the air (0 to 1),
  // over: how much of an edge it has to get over. On the way down it only leaves its step.
  feel(i, dt, solids, y, hx, hz, tx, tz, lifted, over, size) {
    let h = solids.floor(hx, hz, y, FAR), t = solids.floor(tx, tz, y, FAR);
    if (!(h > y - FAR)) h = t;
    if (!(t > y - FAR)) t = h;
    if (!(h > y - FAR)) h = t = y; // over the edge of a platform
    const mid = (h + t) / 2, long = Math.hypot(tx - hx, tz - hz) || 1, a = solids.tread(hx, hz, h), b = solids.tread(tx, tz, t), heel = h + a, tip = t + b;
    // On a slope the whole sole lies on the ground. Across the edge of a step it stands on the higher side.
    const flat = clamp((0.1 - Math.abs(tip - heel)) / 0.03, 0, 1), turn = Math.atan2(tip - heel, long) * flat * (1 - lifted);
    let high = lerp(Math.max(heel, tip), lerp(heel, tip, BACK), flat), edge = Math.max(a, b);
    if (lifted > 0.05) {
      const k = AHEAD / long, n = t + (t - h) * k, c = solids.tread(tx + (tx - hx) * k, tz + (tz - hz) * k, n);
      high = Math.max(high, Math.min(n + c, y + FAR));
      edge = Math.max(edge, c);
    }
    this.edge[i] = Math.max(edge, this.edge[i] * Math.exp(-1.5 * dt));
    const want = high - mid + Math.max(0, this.edge[i] + mid - high) * lifted * over;
    this.step[i] = this.fresh ? want : ease(this.step[i], want, want > this.step[i] ? RISE : FALL, dt);
    this.tilt[i] = this.fresh ? turn : ease(this.tilt[i], turn, FALL, dt);
    this.at[i] = (mid - y + this.step[i]) / size;
  }

  // The body goes along between both feet, and lower for as long as a leg does not reach its step. l, r: how much lower each leg can reach, ll, lr: how much
  // that foot is in the air.
  settle(dt, l, r, ll, lr) {
    const { at } = this, mid = (at[0] + at[1]) / 2, want = clamp(Math.min(at[0] + l + ll, at[1] + r + lr), mid - SAG, mid);
    this.body = this.fresh ? want : ease(this.body, want, BODY, dt);
    this.fresh = false;
  }

  // Nothing to feel: in a train, in the air, on a seat.
  forget(dt) {
    this.fresh = false;
    const { at, tilt } = this, k = Math.abs(this.body) + Math.abs(at[0]) + Math.abs(at[1]) < 1e-3 ? 0 : Math.exp(-FALL * dt);
    for (let i = 0; i < 2; i++) {
      this.step[i] = this.edge[i] = 0;
      tilt[i] *= k;
      at[i] *= k;
    }
    this.body *= k;
  }
}
