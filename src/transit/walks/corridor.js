// A passage from one station to the other: straight pieces, level or as stairs, one behind the other. Each has a frame of its own that
// begins where it begins: u leads along it, v to its right. So it can turn wherever the real one does.

import { RUN } from '../../../shared/station.js';

const STEP = 1.4; // metres from the first and the last step to where people turn
const RAIL = 1.28; // half as wide as an escalator with its sides: on wide stairs there is one along both walls
export const WIDE = 3.6; // from this width on stairs have a handrail in the middle

const degrees = (a) => (a * 180) / Math.PI;

export class Corridor {
  // at: [x, z] in the world, y: the height of the floor there. half: half as wide as the passage is.
  constructor(at, y, half) {
    Object.assign(this, { at, y, half, legs: [] });
  }

  // A level piece up to a place in the world.
  walk(id, [x, z], more = {}) {
    const [x0, z0] = this.at;
    return this.add({ id, dx: x - x0, dz: z - z0, long: Math.hypot(x - x0, z - z0), ...more }, this.y);
  }

  // Stairs towards a place in the world, up to a height. They end where that height is reached.
  climb(id, [x, z], y, more = {}) {
    const [x0, z0] = this.at;
    return this.add({ id, dx: x - x0, dz: z - z0, long: Math.abs(y - this.y) * RUN, stairs: true, ...more }, y);
  }

  add({ dx, dz, long, ...more }, y) {
    const l = Math.hypot(dx, dz), tx = dx / l, tz = dz / l, [x, z] = this.at;
    this.legs.push({ half: this.half, high: 3.1, ...more, long, y: this.y, y2: y, frame: { x, z, tx, tz } });
    this.at = [x + tx * long, z + tz * long];
    this.y = y;
    return this;
  }

  // How much it turns to the right before each piece, in degrees, and what follows from that: bend is by how much one of its edges is
  // longer than the middle there, for each metre to the side. Stairs begin and end straight.
  bends() {
    const { legs } = this;
    legs.forEach((leg, i) => {
      const before = legs[i - 1];
      leg.turn = 0;
      leg.start = leg.end = 0;
      if (!before) return;
      const { tx: a, tz: b } = before.frame, { tx: c, tz: d } = leg.frame, turn = Math.atan2(a * d - b * c, a * c + b * d);
      leg.turn = degrees(turn);
      if (before.stairs && leg.stairs) throw new Error(`Between the stairs ${before.id} and ${leg.id} there has to be a level piece`);
      if ((before.stairs || leg.stairs) && Math.abs(leg.turn) > 12) throw new Error(`The stairs beside ${before.id} and ${leg.id} turn by ${leg.turn.toFixed(0)} degrees`);
      const bend = before.stairs || leg.stairs ? Math.tan(turn) : Math.tan(turn / 2);
      if (!before.stairs) before.end = -bend;
      if (!leg.stairs) leg.start = bend;
    });
    return legs;
  }

  // Where people walk on stairs: beside the handrail, where there is one.
  static lane({ half }) {
    return half * 2 > WIDE ? -(half - RAIL) / 2 : 0;
  }
}

// From a joint to the points before and behind it.
export const APART = STEP;
