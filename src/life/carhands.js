// What the driver of a car does with hands and feet, and what its instruments show then: the gears, the pedals, the hand brake, the key and the levers at the wheel, the needles, both counters and the lamps that warn.
// It only reckons: carmotion.js asks for it at every step, and for the Saga of 1990 sagalevers.js turns these numbers into levers. Nothing new is made in step().
//
// In the pose: kmh, revs (1,000 turns a minute), fuel and heat (how far their needles have come, 0 to 1), far and trip (km), gate and push (where the gear stick is: to the right, forward, -1 to 1),
// hand (1: the hand brake holds the car), clutch, stop and gas (how far the pedals are down), stalk (the indicator: -1 left, 1 right), lamps (0 to 2: how far their switch is turned), sweep (the lever of the wipers), key.

// How fast the car goes in each gear when the engine turns 1,000 times a minute, in km/h: from the ratios of the gearbox F5M21 of the Saga 1.5, its last pair of wheels and how far a tyre 175/70 R 13 rolls in one turn. Where these numbers come from: docs/handover/saga.md
const FINAL = 4.02, ROLLS = 1.755, paceWith = (ratio) => (60 * ROLLS) / (ratio * FINAL);
export const PACE = [0, ...[3.363, 1.947, 1.285, 0.939, 0.777].map(paceWith)], BACK = paceWith(3.083);
export const paceOf = (gear) => (gear < 0 ? BACK : PACE[gear]);
const IDLE = 0.8, UP = 2.7, HIGH = 5.6, CHANGE = 0.6; // turns while the car stands, those at which the next gear is due, those of a driver in a hurry (the engine is strongest at 6), and how many seconds a change takes
const LEAST = [0, 0, 0.75, 1.35, 1.4, 1.45], MOST = 4; // below so many turns it is time for the gear before, and more than that the engine should not turn in a gear that somebody has asked for
const STARTS = 0.6, RUNS = 0.85; // seconds: so long the starter turns the engine, and then it runs by itself
const FULL = 0.68, WARM = 0.58; // where the needles for petrol and heat get to
// Where the stick stands in each gear: the first two at the left, the last one and that for going back at the right
const GATE = [0, -1, -1, 0, 0, 1], PUSH = [0, 1, -1, 1, -1, 1];
export const gateOf = (gear) => (gear < 0 ? 1 : GATE[gear]), pushOf = (gear) => (gear < 0 ? -1 : PUSH[gear]);
export const SIGNS = { left: 0, right: 1, door: 2, brake: 3, battery: 4, oil: 5, fuel: 6 }; // the lamps in the instruments: each is one bit in state.signs

export const atRest = () => ({ kmh: 0, revs: 0, fuel: 0, heat: 0, far: 1019, trip: 145.1, gate: 0, push: 0, hand: 1, clutch: 0, stop: 0, gas: 0, stalk: 0, lamps: 0, sweep: 0, key: 0 }); // both counters as on the photo

const towards = (v, to, most) => (v < to ? Math.min(to, v + most) : Math.max(to, v - most));
const ease = (t, from, till) => { const v = Math.max(0, Math.min(1, (t - from) / (till - from))); return v * v * (3 - 2 * v); };

export class CarHands {
  constructor() {
    this.gear = this.next = 0; // the gear that is in and the one that comes, 0 for none, -1 back
    this.t = 1; // how much of this change is done
    this.since = 0; // seconds since the key was turned
  }

  // The gear that somebody would read off the stick
  get now() { return this.t < 0.5 ? this.gear : this.next; }

  // May the car pull away? go: 1 forward, -1 back
  ready(go, pose) { return this.since > RUNS && this.t >= 1 && this.gear === go && pose.hand < 0.05; }

  // Which gear it should be. kmh: how fast the wheels turn. go: where the driver wants to go, wish: a gear that somebody has asked for, up: the turns at which the next one is due
  due(kmh, go, wish, gas, up = UP) {
    const at = this.gear;
    if (go < 0) return -1;
    if (at < 1) return 1;
    if (wish > 0 && at > wish) return kmh < MOST * PACE[at - 1] ? at - 1 : at;
    if (at < (wish > 0 ? wish : 5) && gas > 0 && kmh > up * PACE[at]) return at + 1;
    return kmh < LEAST[at] * PACE[at] && !(wish > 0 && at === wish) ? at - 1 : at;
  }

  // m: the CarMotion to which the hands belong. on: the key is turned. speed: metres per second at the wheels, less than 0 backwards. go: see due(). gas, brake: 0 to 1
  step(dt, m, on, speed, go, gas, brake) {
    const { pose: p, state: s } = m, kmh = Math.abs(speed) * 3.6, moves = kmh > 0.2, soft = 1 - Math.exp(-dt * 13);
    this.since = on ? this.since + dt : 0;

    // A change that has begun is finished first
    if (this.t >= 1) {
      const to = !on || (!moves && !go) ? 0 : this.due(kmh, go, m.wish, gas, m.flat ? HIGH : UP);
      if (to !== this.gear) { this.next = to; this.t = 0; }
    }
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / CHANGE);
      if (this.t >= 1) this.gear = this.next;
    }
    // Out of the one gear, across, into the other
    const { t, gear: a, next: b } = this, changes = t < 1, first = Math.abs(b) === 1;
    p.gate = gateOf(a) + (gateOf(b) - gateOf(a)) * ease(t, 0.3, 0.66);
    p.push = pushOf(a) * (1 - ease(t, 0.06, 0.36)) + pushOf(b) * ease(t, 0.6, 0.9);

    p.clutch += ((changes || (b && kmh < 6 && !gas) ? 1 : first ? Math.max(0, 0.45 - kmh / 20) : 0) - p.clutch) * soft;
    p.gas += ((changes || !on ? 0 : gas * 0.75) - p.gas) * soft;
    p.stop += ((brake > 0.02 ? 0.35 + 0.65 * brake : 0) - p.stop) * soft;
    p.hand = towards(p.hand, moves || (go && this.since > STARTS) ? 0 : m.want.hand, dt * 3);
    p.key = towards(p.key, on ? 1 : 0, dt * 5);
    p.stalk = towards(p.stalk, s.signal, dt * 7);
    p.lamps = towards(p.lamps, s.lights * 2, dt * 6);
    p.sweep = towards(p.sweep, m.wiping ? 1 : 0, dt * 8);

    // With a gear in, the wheels turn the engine; while the car moves off the clutch slips. Right after the start it runs up for a moment
    const pace = b && !changes ? paceOf(b) : 0, idle = this.since < STARTS ? 0.25 : IDLE + 0.7 * Math.max(0, 1 - (this.since - STARTS) / 0.9);
    const to = !on ? 0 : pace && kmh > 1 ? Math.max(kmh / pace, first && gas ? 1.7 - kmh / 20 : 0, IDLE * 0.9) : changes && kmh > 1 && b ? Math.max(IDLE, kmh / paceOf(b)) : idle;
    p.revs = towards(p.revs, to, dt * (to > p.revs ? 5.5 : 3.8));
    p.kmh += (kmh - p.kmh) * soft;
    if (kmh < 0.01 && p.kmh < 0.05) p.kmh = 0;
    p.fuel = towards(p.fuel, on ? FULL : 0, dt * 0.55);
    p.heat = towards(p.heat, on ? WARM : 0, dt * 0.2);
    const way = (Math.abs(speed) * dt) / 1000;
    p.far += way;
    p.trip = (p.trip + way) % 1000;
    // Before the engine runs, the lamps of battery and oil show that they work. The one for a door also burns without a key
    const { doors } = p, open = doors[0] > 0.02 || doors[1] > 0.02 || doors[2] > 0.02 || doors[3] > 0.02;
    s.signs = (s.signal < 0 ? 1 : 0) + (s.signal > 0 ? 2 : 0) + (open ? 4 : 0) + (on && p.hand > 0.3 ? 8 : 0) + (on && this.since < STARTS ? 48 : 0);
  }
}
