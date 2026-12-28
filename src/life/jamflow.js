// How the cars in the jams drive: a small simulation of drivers on the lanes of lanes.js. It knows nothing about the screen, jam.js draws it.
//
// Everybody keeps some distance to the next one in the lane, more of it when driving faster. In a jam one drives and stands in turns: queues that move
// backwards along the road at some 17 km/h, as they do on real motorways. Motorbikes ride between the rows. The lane on the right has the number 0.

import { clamp, random } from '../core/math.js';
import { MODELS, colorFor } from './carshapes.js';

const GAP = 2.2, TIME = 1.4; // metres to the next car where both stand, and seconds that one keeps behind it
const GO = 1.5, STOP = 2.2, HARD = 7; // m/s²: speeding up, braking, braking as hard as one can
const ROOT = 2 * Math.sqrt(GO * STOP);
const LONG = 4.2, WIDE = 1.75; // metres: a car as they are on average
const WAVE = 160, BACK = (LONG + GAP) / TIME; // metres from one standing queue to the next one, and how many metres a second they move backwards
const ROLL = 1.2, CLOSE = 4; // m/s: in a standing queue one still rolls on until the next car is so many metres away
const BESIDE = 1.3; // metres: so much room has to be behind a car that comes over into a lane
const RIDE = 6.5; // m/s: motorbikes between the rows, or a little faster than the cars
const LEAVE = 11; // metres before the end of a lane where one has to be out of it
const ZIP = 45; // metres before the end of a lane, or a place where two roads meet, where everybody lets one in
const RAMP = 24; // metres of road on which one goes down into the ground
const SWERVE = 0.25, BIG = 6; // metres to the side for each metre ahead, half of it for vehicles that are longer than this
const BROAD = 2; // metres: beside something wider than this there is little room for a motorbike
const TURNS = 76; // seconds: where two jammed roads cross the cars go in turns
const HURRY = 6, SLOWLY = 2.5; // m/s: nobody dawdles on a crossing, and nobody drives onto it behind somebody who is slower than this and leaves no room
const QUEUE = 60, FREE = 40; // metres before it where the cars stand because it is red, not because of a jam, and behind it where no queue may stand

// What a road looks like on which a drive takes so many times as long as on an empty one. fast: speed as a share of that on the empty road.
// rest: the share of the road where the cars stand. ease: how much more room they have than they need.
const SLOW = [1, 1.15, 1.3, 1.55, 1.8, 2.3, 2.6];
const FAST = [1, 0.85, 0.6, 0.42, 0.3, 0.22, 0.18], REST = [0, 0, 0, 0.12, 0.35, 0.6, 0.7], EASE = [5, 2.2, 1.35, 1.05, 1, 1, 1];
const EMPTY = [25, 21, 16.7, 14, 12.5, 11]; // m/s on an empty road, by its class
const CRAWL = 3.5; // m/s: nobody drives slower than this if the road ahead is free

const read = (table, slow) => {
  let i = 1;
  while (i < SLOW.length - 1 && slow > SLOW[i]) i++;
  return table[i - 1] + (table[i] - table[i - 1]) * clamp((slow - SLOW[i - 1]) / (SLOW[i] - SLOW[i - 1]), 0, 1);
};

// How the cars drive on a piece of road where a drive takes `slow` times as long as at night.
export function setPace(p, slow) {
  p.go = Math.min(p.most, Math.max(CRAWL, EMPTY[Math.min(p.cls, EMPTY.length - 1)] * read(FAST, slow)));
  p.rest = read(REST, slow);
  p.ease = read(EASE, slow);
  p.space = 1 / (p.rest / (LONG + GAP) + (1 - p.rest) / (LONG + GAP + TIME * p.go * p.ease)); // metres of a lane for each car
}

// How hard to speed up for something that is `gap` metres ahead and drives at `to` m/s, less than 0 is braking.
function keep(v, gap, to) {
  const need = GAP + Math.max(0, v * TIME + (v * (v - to)) / ROOT), r = need / Math.max(gap, 0.4);
  return GO * (1 - r * r);
}

class Car {
  constructor() {
    this.id = 0;
    this.kind = this.piece = this.prev = null;
    this.s = this.v = this.a = 0; // metres from the start of its piece to its nose, m/s, m/s²
    this.lane = 0; // a motorbike rides left of its cars, -1: at the right edge of the road
    this.from = -1; // the lane it is leaving
    this.off = this.slide = 0; // metres left of the middle line, and how fast it moves to the left
    this.end = 0; // the same for its back wheels, which follow the front ones
    this.aside = this.shy = 0; // not everybody drives exactly in the middle, and a motorbike keeps away from a bus beside it
    this.wish = 1; // some like to drive faster
    this.left = false; // where the road forks it goes to the left
    this.gave = 0; // whom it let in
    this.think = 0; // seconds until it looks for a better lane
    this.way = this.color = this.plate = this.brake = this.signal = this.waited = 0;
    // Where it is drawn, see put() in jam.js: the middle, the front and the back axle, and how far it still is beside its lane after a joint
    this.x = this.y = this.z = this.turn = this.slope = this.steer = this.dip = 0;
    this.fx = this.fy = this.fz = this.bx = this.bz = this.jx = this.jy = this.jz = this.jaunt = this.round = 0;
    this.shown = this.heard = 0;
    this.road = null;
  }
}

export class Flow {
  // kinds, bikes: [[id of a model, how common it is]].
  constructor(lanes, { kinds, bikes = [], seed = 1 }) {
    this.lanes = lanes;
    this.random = random(seed);
    this.kinds = kinds;
    this.bikes = bikes;
    this.order = []; // the active pieces, the last one of a road first
    this.count = this.ids = 0;
    this.most = Infinity; // no more cars than this
    this.clock = 0;
    this.spare = [];
    const slots = 16;
    this.rear = new Float64Array(slots); // for the piece at hand: where the last car that was looked at ends, for every lane
    this.fast = new Float64Array(slots);
    this.ends = new Float64Array(slots); // and where it would end if everybody stopped now
    this.ask = new Float64Array(slots);
    this.asker = new Int32Array(slots);
    // For the motorbike at hand: where somebody is in its way, how fast they are, and how far it may be to the right and left of its row
    this.free = this.high = Infinity;
    this.low = -Infinity;
    this.goes = 0;
    this.twin = false; // rides another one right beside it?
  }

  // ---------- which pieces have cars ----------

  // wanted: says of a piece whether there should be cars on it. Gives true if something changed.
  wake(wanted) {
    let changed = false;
    const fresh = new Set();
    for (const p of this.lanes.list) {
      const now = wanted(p);
      if (now === p.active) continue;
      changed = true;
      p.active = now;
      if (now) fresh.add(p);
      else this.empty(p);
    }
    for (const p of this.order) {
      if (this.lanes.tiles.get(p.key)?.includes(p)) continue;
      this.empty(p); // its tile has gone
      p.active = false;
      changed = true;
    }
    if (!changed) return false;
    // The cars look at those in front of them. So these have to be moved first.
    const seen = new Set();
    this.order.length = 0;
    for (const p of this.lanes.list) {
      if (!p.active || seen.has(p)) continue;
      for (const stack = [p]; stack.length; ) {
        const top = stack[stack.length - 1], on = [top.next, top.other].find((n) => n?.active && !seen.has(n) && n !== top);
        seen.add(top);
        if (on) stack.push(on);
        else this.order.push(stack.pop());
      }
    }
    for (const p of this.order) if (fresh.has(p)) this.fill(p);
    return true;
  }

  empty(p) {
    for (const c of p.cars) this.drop(c);
    p.cars.length = 0;
  }

  clear() {
    for (const p of this.order) {
      this.empty(p);
      p.active = false;
    }
    this.order.length = 0;
    this.count = 0;
  }

  drop(c) {
    c.piece = c.prev = null;
    this.spare.push(c);
    this.count--;
  }

  // Puts cars on a piece that had none, as they would stand and drive there now.
  fill(p) {
    this.tails(p, false);
    for (let k = 0; k < p.lanes; k++) {
      if (!p.open(k) || p.goes[k] < LEAVE) continue;
      const start = Math.max(this.behind(p, k, false) + GAP, p.clear);
      let end = Math.min(p.tail[k], p.length + p.space * this.random(), p.goes[k] - LEAVE + GAP, p.stop + GAP); // where the one in front ends
      while (this.count < this.most) {
        // The queue moves on meanwhile, so whether they stand here is asked where the nose will be.
        const stands = this.standing(p, end - GAP, k), kind = this.pick(this.kinds), v = stands ? 0 : p.go;
        const s = end - (stands ? GAP * (0.8 + 0.7 * this.random()) : GAP + TIME * v * p.ease * (0.75 + 0.5 * this.random()));
        if (s < 0 || s - kind.length < start) break;
        end = s - kind.length;
        if (s <= p.length) this.put(p, kind, k, s, v);
      }
      p.due[k] = this.room(p) * this.random() * 2;
    }
    for (let k = 0; k < p.lanes; k++) if (p.open(k) && p.goes[k] >= LEAVE) this.fillBikes(p, k);
    // The next one to be filled is the one before it.
    for (const c of p.cars) if (!c.kind.leans && c.s - c.kind.length < p.tail[c.lane]) [p.tail[c.lane], p.tailV[c.lane]] = [c.s - c.kind.length, c.v];
  }

  fillBikes(p, k) {
    if (!this.bikes.length || !this.rides(p, k)) return;
    const start = this.behind(p, k, true) + GAP;
    let s = Math.min(p.length, p.stop) - this.apart(p) * this.random();
    for (; s - 2 > Math.max(0, start, p.clear) && this.count < this.most; s -= 3 + this.apart(p) * (0.2 + 1.6 * this.random())) {
      if (!this.broad(p, k, s)) this.put(p, this.pick(this.bikes), k, s, p.go);
    }
    p.due[p.lanes + k] = this.random() * this.apart(p) / RIDE;
  }

  broad = (p, k, s) => p.cars.some((c) => c.kind.width > BROAD && (c.lane === k || c.lane === k + 1) && c.s > s - 3 && c.s - c.kind.length < s + 1); // is a bus beside that place?
  rides = (p, k) => p.lanes === 1 || (k < p.lanes - 1 && p.open(k) && p.open(k + 1)); // are there motorbikes left of this lane?
  apart = (p) => 40 + p.space * 2; // metres between two of them
  room = (p) => LONG + GAP + TIME * p.go * p.ease;

  // How far the first car of the pieces before this one reaches into it, less than 0 if it is not there yet.
  behind(p, k, bike) {
    let most = bike ? -Infinity : -200;
    for (const b of p.back) {
      if (!b.active) continue;
      for (const c of b.cars) {
        if (c.kind.leans !== bike || (b.onto(c.lane, c.left) !== k && c.lane - b.skip !== k)) continue;
        most = Math.max(most, c.s - b.length);
        break;
      }
    }
    return most;
  }

  pick(list) {
    let left = this.random() * list.reduce((sum, [, n]) => sum + n, 0);
    for (const [id, n] of list) if ((left -= n) <= 0) return MODELS[id];
    return MODELS[list[0][0]];
  }

  put(p, kind, lane, s, v) {
    const c = this.spare.pop() ?? new Car(), rnd = this.random;
    this.count++;
    Object.assign(c, { id: ++this.ids, kind, piece: p, prev: p.back.find((b) => b.active) ?? p.back[0] ?? null, s, v, a: 0, lane, from: -1, slide: 0, left: this.turnsLeft(p, lane), gave: 0, brake: v < 0.3 ? 1 : 0, signal: 0, waited: 0 });
    c.aside = c.shy = (rnd() - 0.5) * (kind.leans ? 0.2 : 0.4);
    c.wish = 0.92 + 0.16 * rnd();
    c.think = 2 * rnd();
    c.way = rnd() * 10;
    c.color = colorFor(kind.id, rnd());
    c.plate = Math.floor(rnd() * 1e5);
    c.off = c.end = this.goal(p, c);
    const { cars } = p;
    let i = cars.length;
    for (; i > 0 && cars[i - 1].s < s; i--) cars[i] = cars[i - 1];
    cars[i] = c;
    return c;
  }

  goal = (p, c) => (c.kind.leans ? this.row(p, c.lane, c.s) + c.shy : p.mid(c.lane, c.s) + c.aside);

  // Where motorbikes ride left of a lane, s metres from the start of a piece: between two rows, or at one of the edges of the road.
  row = (p, lane, s) => p.mid(lane + 0.5, s) + (lane < 0 ? 0.25 : lane === p.lanes - 1 ? -0.25 : 0);

  turnsLeft(p, lane) {
    if (!p.other || p.onto(lane, true) < 0) return false;
    if (p.onto(lane, false) < 0) return true;
    return this.random() < (p.other.beyond === p.next.beyond ? p.other.lanes / (p.other.lanes + p.next.lanes) : p.other.beyond ? 0.25 : 0.75);
  }

  // ---------- one step ----------

  // Is this place, s metres from the start of a piece, in a standing queue now?
  standing(p, s, lane) {
    if (s > p.stop - QUEUE || s < p.clear + FREE) return false;
    const at = (p.from + s + BACK * this.clock) / WAVE + lane * 0.09;
    return at - Math.floor(at) < p.rest;
  }

  step(dt) {
    this.clock += dt;
    for (let i = 0; i < this.order.length; i++) this.drive(this.order[i], dt);
  }

  // Where the last cars end, seen from the start of a piece: those on it, or those on the next one.
  tails(p, own = true) {
    const { rear, fast, ends, ask, asker } = this;
    for (let k = 0; k < p.lanes; k++) {
      let end = own ? rear[k] : Infinity, v = own ? fast[k] : 0, full = own ? ends[k] : Infinity;
      for (let i = 0; i < 2; i++) {
        const to = i ? p.other : p.next, t = to?.active ? p.onto(k, i > 0) : -1;
        if (t < 0) continue;
        if (p.length + to.tail[t] < end) [end, v] = [p.length + to.tail[t], to.tailV[t]];
        full = Math.min(full, p.length + to.ends[t]);
      }
      if (Math.abs(p.bodyOff - p.mid(k, p.body)) < 1.5 && p.body - 0.6 < end) [end, v] = [p.body - 0.6, 0];
      p.tail[k] = end;
      p.tailV[k] = v;
      p.ends[k] = full;
      p.asks[k] = own ? ask[k] : Infinity;
      p.asker[k] = own ? asker[k] : 0;
    }
  }

  drive(p, dt) {
    const { cars, lanes } = p, { rear, fast, ends, ask, asker } = this;
    const next = p.next?.active ? p.next : null;
    for (let k = 0; k < lanes; k++) {
      rear[k] = ends[k] = ask[k] = Infinity;
      fast[k] = asker[k] = 0;
      const t = next ? p.onto(k, false) : -1;
      if (t < 0) continue;
      ask[k] = p.length + next.asks[t];
      asker[k] = next.asker[t];
    }
    // Who overtakes somebody changes places with them in the list.
    for (let i = 1; i < cars.length; i++) {
      const c = cars[i];
      let j = i;
      for (; j > 0 && cars[j - 1].s < c.s; j--) cars[j] = cars[j - 1];
      cars[j] = c;
    }
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (c.kind.leans) this.ride(p, c, i, dt);
      else this.steer(p, c, i, dt);
    }
    this.tails(p);
    while (cars.length && cars[0].s > p.length) this.pass(p, cars.shift());
    if (!p.back.some((b) => b.active)) this.feed(p, dt);
  }

  // What everybody has to stop for: red, and the player. full: where the last one in front would end if everybody stopped now. Gives how hard to speed up.
  halt(p, c, a, full, dt) {
    if (p.light && c.s < p.stop + 0.5) {
      const t = (this.clock + (p.light - 1) * (TURNS / 2)) % TURNS, green = t < TURNS / 2 - 2 - (p.over - p.stop) / HURRY; // the last ones have to get out of it
      // Nobody drives onto the crossing who would have to stand there.
      if (!green || full < p.over + c.kind.length + GAP) a = Math.min(a, keep(c.v, p.stop - c.s + GAP, 0));
    }
    const near = p.body - 0.6 - c.s;
    if (near > -c.kind.length && Math.abs(p.bodyOff - c.off) < c.kind.width / 2 + 0.6) {
      a = Math.min(a, keep(c.v, near, 0));
      c.waited = c.v < 0.5 ? c.waited + dt : 0;
    } else c.waited = 0;
    return a;
  }

  move(p, c, a, most, dt) {
    const on = c.left ? p.other : p.next;
    if (on?.active && on.go < c.v) most = Math.min(most, Math.sqrt(on.go ** 2 + 1.4 * STOP * Math.max(0, p.length - c.s))); // a bend comes
    const free = most < 0.1 ? (c.v > 0 ? -STOP : 0) : c.v > most ? -Math.min(STOP, GO * ((c.v / most) ** 4 - 1)) : GO * (1 - (c.v / most) ** 4);
    a = clamp(Math.min(a, free), -HARD, GO);
    const v = Math.max(0, c.v + a * dt), step = ((c.v + v) / 2) * dt;
    c.a = a;
    c.v = v;
    const line = c.kind.leans ? c.lane + 0.5 : c.lane;
    c.off += p.shift(line, c.s + step) - p.shift(line, c.s); // the lane itself goes to the side
    c.s += step;
    c.way += step;
    // To the side only while driving.
    const to = this.goal(p, c) - c.off, rate = Math.min(1.5, (c.kind.length > BIG ? SWERVE / 2 : SWERVE) * v) * clamp(Math.abs(to) / 0.7, 0.15, 1), slide = clamp(to, -rate * dt, rate * dt);
    c.off += slide;
    c.end += (c.off - c.end) * Math.min(1, step / c.kind.wheelbase);
    c.slide = slide / dt;
    const brake = a < -0.5 || v < 0.3 ? 1 : 0;
    c.brake += clamp(brake - c.brake, -dt * 4, dt * 8);
  }

  steer(p, c, i, dt) {
    const { rear, fast, ends, ask, asker } = this, k = c.lane, len = c.kind.length;
    // The next one: on this piece, or on one of the pieces that follow
    let ahead = rear[k], v = fast[k];
    const to = c.left ? p.other : p.next, t = to?.active ? p.onto(k, c.left) : -1;
    if (t >= 0 && p.length + to.tail[t] < ahead) [ahead, v] = [p.length + to.tail[t], to.tailV[t]];
    const full = t >= 0 ? Math.min(ends[k], p.length + to.ends[t]) : ends[k];
    let a = Math.min(GO, keep(c.v, ahead - c.s, v));
    if (c.from >= 0) a = this.leaving(p, c, i, a, ahead);
    if (t >= 0) a = Math.min(a, this.meet(p, c));

    // Somebody has to come over into this lane. Everybody lets one in.
    if (ask[k] < Infinity && ask[k] > c.s + BESIDE && (!c.gave || c.gave === asker[k])) {
      c.gave = asker[k];
      a = Math.min(a, Math.max(-STOP, keep(c.v, ask[k] - c.s, 0)));
      ask[k] = Infinity;
    }
    a = this.halt(p, c, a, full, dt);

    const end = p.goes[k] - c.s, side = p.side[k];
    if (c.from >= 0 && Math.abs(p.mid(k, c.s) - c.end) < p.lane - 0.25 - (c.kind.width + WIDE) / 2) {
      c.from = -1;
      c.signal = 0;
    }
    if (side && end < 30 + 6 * c.v + 10 * (c.id % 6)) {
      const ready = c.from < 0 || (c.v < 0.3 && end < LEAVE + 5); // who stands at the end of two lanes goes over both at once
      if (ready && this.canGo(p, c, i, k + side, 0.8)) this.change(c, k + side);
      else {
        a = Math.min(a, keep(c.v, end - LEAVE, 0));
        if (ready && end < ZIP && ahead > p.goes[k] - 1) {
          ask[k + side] = c.s - len; // the first one there asks, the others wait until they are the first
          asker[k + side] = c.id;
        }
      }
    } else if (c.from < 0 && (c.think -= dt) < 0) {
      c.think = 1 + 2 * this.random();
      this.better(p, c, i, ahead);
    }

    let most = p.go * c.wish;
    if ((c.s < p.clear || c.s > p.stop - LONG) && most < HURRY) most = HURRY;
    if (p.rest > 0 && this.standing(p, c.s, k)) most = ahead - c.s > CLOSE ? ROLL : 0;
    const was = c.s;
    this.move(p, c, a, most, dt);
    if (c.s > ahead - 0.5) c.s = Math.max(was, ahead - 0.5); // never into the next one
    rear[c.lane] = c.s - len;
    fast[c.lane] = c.v;
    ends[c.lane] = Math.min(c.v < SLOWLY ? c.s : Infinity, full - GAP) - len;
    if (c.from >= 0) {
      rear[c.from] = Math.min(rear[c.from], c.s - len);
      fast[c.from] = c.v;
    }
  }

  // On the way to another lane: there still is somebody in the old one, and motorbikes ride between the two.
  leaving(p, c, i, a, ahead) {
    const { rear, fast } = this, to = c.left ? p.other : p.next, t = to?.active ? p.onto(c.from, c.left) : -1, line = Math.min(c.from, c.lane);
    if (rear[c.from] < ahead) a = Math.min(a, keep(c.v, rear[c.from] - c.s, fast[c.from]));
    if (t >= 0 && p.length + to.tail[t] < ahead) a = Math.min(a, keep(c.v, p.length + to.tail[t] - c.s, to.tailV[t]));
    a = this.across(c, p.cars, i - 1, line, 0, a);
    return to?.active && p.length - c.s < 14 ? this.across(c, to.cars, to.cars.length - 1, line - (c.left ? p.spare : p.skip), p.length, a) : a;
  }

  // The motorbikes on the line that a car goes over. more: metres from the start of its piece to the start of theirs.
  across(c, cars, last, line, more, a) {
    for (let j = last; j >= 0 && cars[j].s + more < c.s + 14; j--) {
      const o = cars[j], end = o.s + more - o.kind.length;
      if (o.kind.leans && o.lane === line && end > c.s - 1) a = Math.min(a, keep(c.v, end - c.s + 1, o.v));
    }
    return a;
  }

  // Two roads become one: who is nearer to that place drives first.
  meet(p, c) {
    const { rival } = p, left = p.length - c.s, { leans } = c.kind;
    let a = GO;
    if (!rival?.active || c.left || left > ZIP) return a;
    for (let i = 0; i < rival.cars.length; i++) {
      const r = rival.cars[i], its = rival.length - r.s;
      if (its > left || (its === left && r.id > c.id)) break;
      if (r.kind.leans === leans && !r.left && r.lane - rival.skip === c.lane - p.skip) a = keep(c.v, left - its - r.kind.length + (leans ? 1.2 : 0), r.v);
    }
    return a;
  }

  // Is there room beside a car? pay: how many seconds the one behind it there gets.
  canGo(p, c, i, lane, pay) {
    if (!p.open(lane)) return false;
    const end = c.s - c.kind.length, between = Math.min(lane, c.lane), t = p.next?.active ? p.onto(lane, false) : -1;
    if (Math.min(this.rear[lane], t < 0 ? Infinity : p.length + p.next.tail[t]) - c.s < 1 + 0.4 * c.v) return false;
    for (let j = i - 1; j >= 0 && p.cars[j].s < c.s + 4; j--) if (p.cars[j].kind.leans && p.cars[j].lane === between) return false;
    if (Math.abs(p.bodyOff - p.mid(lane, p.body)) < 1.8 && Math.abs(p.body - c.s) < 12) return false;
    // Who comes from behind, on this piece and on those before it?
    const free = (o, s, on) => (o.kind.leans ? on !== between || end - s > 0.3 + 1.4 * o.v : (on !== lane && o.from !== lane) || end - s > BESIDE - 0.1 + pay * Math.max(0, o.v - c.v) + 0.25 * o.v);
    for (let j = i + 1; j < p.cars.length; j++) {
      const o = p.cars[j];
      if (end - o.s > 60) return true;
      if (!free(o, o.s, o.lane)) return false;
    }
    for (const b of p.back) for (const o of b.cars) {
      const s = o.s - b.length;
      if (end - s > 60) break;
      if (!free(o, s, b.next === p ? b.onto(o.lane, false) : b.onto(o.lane, true))) return false;
    }
    return true;
  }

  change(c, lane) {
    c.signal = lane > c.lane ? -1 : 1;
    c.from = c.lane;
    c.lane = lane;
    c.left = this.turnsLeft(c.piece, lane);
  }

  // Goes over to a lane that has more room ahead.
  better(p, c, i, ahead) {
    if (c.v < 0.5 || c.v > 0.75 * p.go || ahead - c.s > 40) return;
    let best = 9, to = -1;
    for (let lane = c.lane - 1; lane <= c.lane + 1; lane += 2) {
      if (!p.open(lane) || p.goes[lane] < Infinity) continue;
      const t = p.next?.active ? p.onto(lane, false) : -1, more = Math.min(this.rear[lane], t < 0 ? 400 : p.length + p.next.tail[t], c.s + 60) - ahead;
      if (more > best && this.canGo(p, c, i, lane, 1.5)) [best, to] = [more, lane];
    }
    if (to >= 0) this.change(c, to);
  }

  // A motorbike between two rows does not care whether they stand, as long as it has room. In its way are those who change from one row to the other,
  // and beside a bus it keeps to the other side or waits.
  ride(p, c, i, dt) {
    const to = c.left ? p.other : p.next;
    this.free = Infinity;
    this.goes = 0;
    this.twin = false;
    this.low = c.lane < 0 ? -0.1 : -Infinity;
    this.high = c.lane === p.lanes - 1 ? 0.1 : Infinity;
    const mine = c.off - this.row(p, c.lane, c.s);
    for (let j = i - 1; j >= 0 && p.cars[j].s < c.s + 28; j--) this.look(c, mine, p.cars[j], p.cars[j].s, p, c.lane);
    for (let j = i + 1; j < p.cars.length && p.cars[j].s > c.s - c.kind.length; j++) if (!p.cars[j].kind.leans) this.look(c, mine, p.cars[j], p.cars[j].s, p, c.lane); // its back wheel is still beside them
    if (to?.active && p.length - c.s < 16) {
      const lane = clamp(c.lane - (c.left ? p.spare : p.skip), -1, to.lanes - 1), beside = mine + this.row(p, c.lane, p.length) - this.row(to, lane, 0); // its row may end here
      for (let j = to.cars.length - 1; j >= 0 && to.cars[j].s < c.s - p.length + 28; j--) this.look(c, beside, to.cars[j], p.length + to.cars[j].s, to, lane);
    }
    c.shy = clamp(c.aside, Math.max(this.low, -0.5), Math.min(this.high, 0.5));
    const ahead = this.free, was = c.s;
    let a = this.halt(p, c, keep(c.v, ahead - c.s + 1.2, this.goes), Infinity, dt);
    a = Math.min(a, this.meet(p, c));
    if (this.twin) a = Math.min(a, -GO);
    this.move(p, c, a, Math.min(p.most, clamp(p.go * 1.3, RIDE, 20)) * c.wish, dt);
    if (c.s > ahead - 0.3) c.s = Math.max(was, ahead - 0.3);
    // On its way to another row it can be in front of a car.
    for (let k = 0; k < p.lanes; k++) if (Math.abs(p.mid(k, c.s) - c.off) < 1.2 && c.s - c.kind.length < this.rear[k]) [this.rear[k], this.fast[k]] = [c.s - c.kind.length, c.v];
  }

  // Is o in the way of the motorbike c? mine: how far that is left of its row. s: where the nose of o is, seen from the piece of c. on, lane: the piece where
  // o is, and the lane of c there.
  look(c, mine, o, s, on, lane) {
    const end = s - o.kind.length, room = (o.kind.width + c.kind.width) / 2 + (o.from < 0 ? 0.02 : 0.3), past = end < c.s - 1.5; // past: it is beside it already
    if (s < c.s - c.kind.length) return;
    if (o.kind.leans && past && Math.abs(o.off - c.off) < 0.6 && s < c.s + 1) return void (this.twin = true);
    const front = o.off - this.row(on, lane, o.s), back = o.end - this.row(on, lane, o.s - o.kind.length), right = Math.min(front, back), left = Math.max(front, back);
    let fits = !o.kind.leans;
    if (fits) {
      const low = right + left < 0 ? Math.max(this.low, left + room) : this.low, high = right + left < 0 ? this.high : Math.min(this.high, right - room);
      if ((fits = low <= high && low < 0.5 && high > -0.5)) [this.low, this.high] = [low, high];
    }
    // Who fits past it has to be on the right side of it only when it comes there.
    if (!past && end < this.free && (!fits || end < c.s + 3) && right - room < mine && left + room > mine) [this.free, this.goes] = [end, o.v];
  }

  // Over the end of a piece onto the next one, or out of the city.
  pass(p, c) {
    const to = c.left ? p.other : p.next;
    if (!to?.active) return this.drop(c);
    const skip = c.left ? p.spare : p.skip, from = c.from < 0 ? -1 : c.from - skip;
    let lane = clamp(c.lane - skip, c.kind.leans ? -1 : 0, to.lanes - 1);
    for (let d = 1; !c.kind.leans && !to.open(lane) && d < to.lanes; d++) lane = to.open(lane - d) ? lane - d : to.open(lane + d) ? lane + d : lane;
    c.s -= p.length;
    c.prev = p;
    c.piece = to;
    c.lane = lane;
    c.from = from >= 0 && from < to.lanes && from !== lane ? from : -1;
    if (c.from < 0) c.signal = 0;
    c.left = this.turnsLeft(to, lane);
    if (to.goes.every((m) => m === Infinity)) c.gave = 0;
    const { cars } = to;
    let i = cars.length;
    for (; i > 0 && cars[i - 1].s < c.s; i--) cars[i] = cars[i - 1];
    cars[i] = c;
    if (!c.kind.leans && c.s - c.kind.length < to.tail[lane]) [to.tail[lane], to.tailV[lane]] = [c.s - c.kind.length, c.v];
  }

  // Where a road comes into the part of the city with cars, new ones arrive.
  feed(p, dt) {
    if (this.count >= this.most) return;
    for (let k = 0; k < p.lanes; k++) {
      if (p.tail[k] > p.due[k] && p.open(k) && p.goes[k] > ZIP) {
        const c = this.put(p, this.pick(this.kinds), k, 0, Math.min(p.go, p.tail[k] < 60 ? p.tailV[k] + 2 : p.go));
        p.tail[k] = -c.kind.length;
        p.due[k] = GAP + (this.room(p) - LONG - GAP) * (0.6 + 0.8 * this.random());
      }
      if (this.bikes.length && this.rides(p, k) && (p.due[p.lanes + k] -= dt) < 0) {
        p.due[p.lanes + k] = (this.apart(p) / Math.max(RIDE, p.go)) * (0.2 + 1.6 * this.random());
        if (!this.broad(p, k, 0) && !p.cars.some((c) => c.kind.leans && c.lane === k && c.s < 5)) this.put(p, this.pick(this.bikes), k, 0, p.go);
      }
    }
  }

  // How deep a place is below the road where the cars go down into the ground or come out of it, 0 to 1. s: metres from the start of the piece.
  static deep = (p, s) => clamp(Math.max(1 - (p.down - s) / RAMP, 1 - (p.up + s) / RAMP), 0, 1);

  // Which way that changes for each metre: less than 0 is down.
  static dive = (p, s) => (p.down - s < p.up + s ? -1 : 1) / RAMP;
}
