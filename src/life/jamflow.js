// How the cars in the jams drive: a small simulation of drivers on the lanes of lanes.js. It knows nothing about the screen, jam.js draws it.
//
// Everybody keeps some distance to the next one in the lane, more of it when driving faster. In a jam one drives and stands in turns: queues that move
// backwards along the road at some 17 km/h, as they do on real motorways. Motorbikes ride between the rows. The lane on the right has the number 0.

import { clamp, random } from '../core/math.js';
import { ZIP } from '../roads/streets.js';
import { MODELS, colorFor } from './carshapes.js';

const GAP = 2.2, TIME = 1.4; // metres to the next car where both stand, and seconds that one keeps behind it
const GO = 1.5, STOP = 2.2, HARD = 7; // m/s²: speeding up, braking, braking as hard as one can
const ROOT = 2 * Math.sqrt(GO * STOP);
const LONG = 4.2, WIDE = 1.75; // metres: a car as they are on average
const WAVE = 160, BACK = (LONG + GAP) / TIME; // metres from one standing queue to the next one, and how many metres a second they move backwards
const ROLL = 1.2, CLOSE = 4; // m/s: in a standing queue one still rolls on until the next car is so many metres away
const BESIDE = 1.3; // metres: so much room has to be behind a car that comes over into a lane
const AROUND = 12; // metres: around a bend the distance to something nearer than this is measured exactly
const ACROSS = 0.8; // metres: in a sharp bend the cars stand across to each other, so they need so much more room
const CORNER = 15; // metres before a sharp bend: from there on a bus keeps the lanes beside it free
const TAIL = 13; // metres: longer than the longest bus
const TURN = 40; // seconds: who has been standing so much longer than those in front of it gets its turn before them
const PATIENCE = 20; // seconds: who stands so long for somebody that it lets in, although that one has room to go, drives on
const TIP = 1.5; // metres: a motorbike whose nose is further than this beside a car rides past it, before that it waits behind it
const NEAR = 0.05; // metres: it is on its way to a place, but nobody gets there exactly
const CROSS = 11; // metres that a motorbike rides while it is in the way in the lane that it goes over
const RIDE = 6.5; // m/s: motorbikes between the rows, or a little faster than the cars
const LEAVE = 11; // metres before the end of a lane where one stops who is not out of it yet, long vehicles twice as far
const RAMP = 24; // metres of road on which one goes down into the ground
const SWERVE = 0.4, BIG = 6, ASIDE = 1.5; // metres to the side for each metre ahead, half of it for vehicles that are longer than this, and m/s to the side at most
const OVER = 0.6; // metres: who is so near to the middle of the new lane is out of the old one
const BROAD = 2; // metres: beside something wider than this there is little room for a motorbike
const TURNS = 76; // seconds: where two jammed roads cross the cars go in turns
const HURRY = 6, SLOWLY = 2.5; // m/s: nobody dawdles on a crossing, and nobody drives onto it behind somebody who is slower than this and leaves no room
const GAPS = 60; // metres of road without cars between two parts that have some, at least
const FORKS = 26; // metres before a fork: from there on one keeps to the lane for the way that one goes, long vehicles from twice as far
const QUEUE = 60, FREE = 40; // metres before it where the cars stand because it is red, not because of a jam, and behind it where no queue may stand

// What a road looks like on which a drive takes so many times as long as on an empty one. fast: speed as a share of that on the empty road.
// rest: the share of the road where the cars stand. ease: how much more room they have than they need.
const SLOW = [1, 1.15, 1.3, 1.55, 1.8, 2.3, 2.6];
const FAST = [1, 0.85, 0.6, 0.42, 0.3, 0.22, 0.18], REST = [0, 0, 0, 0.12, 0.35, 0.6, 0.7], EASE = [5, 2.2, 1.35, 1.05, 1, 1, 1];
const EMPTY = [25, 21, 16.7, 14, 12.5, 11]; // m/s on an empty road, by its class
const CRAWL = 3.5; // m/s: nobody drives slower than this if the road ahead is free

const slowTo = (metres) => Math.sqrt(2 * STOP * Math.max(0, metres)); // m/s: who drives like that can stop in so many metres

const within = (c, lane) => c.lane === lane || (c.from >= 0 && (c.from - lane) * (c.lane - lane) <= 0); // is it in this lane, or not yet out of it?

const driven = (p) => p.active; // are there cars on this piece?

const over = (row, from, to) => row >= Math.min(from, to) && row < Math.max(from, to); // does one get over this row of motorbikes on the way from lane to lane?

// c wants to go over from one lane to another: is o far enough behind it? gap: metres between them, skip: how many lanes more there are to the right on the piece of o.
function lenient(c, o, gap, skip, from, to, pay) {
  const lane = o.lane - skip, was = o.from < 0 ? lane : o.from - skip;
  if (o.kind.leans) return !over(lane, from, to) || gap > (o.v < 0.1 ? -TIP : 0.2 + 1.4 * o.v); // its nose may be beside the tail if it stands
  return (to - lane) * (to - was) > 0 || gap > BESIDE - 0.1 + pay * Math.max(0, o.v - c.v) + 0.25 * o.v;
}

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
    this.long = 0; // so many metres of its lane it covers, see stretch()
    this.lane = 0; // a motorbike rides left of its cars, -1: at the right edge of the road
    this.from = -1; // the lane it is leaving
    this.off = this.slide = 0; // metres left of the middle line, and how fast it moves to the left
    this.end = 0; // the same for its back wheels, which follow the front ones
    this.aside = this.shy = 0; // not everybody drives exactly in the middle, and a motorbike keeps away from a bus beside it
    this.wish = 1; // some like to drive faster
    this.left = false; // where the road forks it goes to the left
    this.gave = 0; // whom it let in, and for how many seconds it still waits for that one
    this.waits = 0;
    this.stood = 0; // seconds that it has been standing at the end of its lane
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
    this.ask = new Float64Array(slots * 2);
    this.asker = new Int32Array(slots * 2);
    this.asksLeft = new Uint8Array(slots * 2); // does that one stand on the left part of a fork?
    this.since = new Float64Array(slots * 2); // for how many seconds
    this.cross = new Float64Array(slots); // the same for the motorbikes left of a lane: where a car ends that has to get over their row
    this.crosser = new Int32Array(slots);
    // For the motorbike at hand: where somebody is in its way, how fast they are, and how far it may be to the right and left of its row
    this.free = this.high = Infinity;
    this.low = -Infinity;
    this.goes = 0;
    this.twin = false; // is somebody right beside it, so that it has to fall back?
    this.pace = Infinity; // see slips()
    this.nose = { x: 0, y: 0, z: 0 };
    this.back = { x: 0, y: 0, z: 0 };
    this.hold = false; // for the car at hand: is a motorbike right beside it, so that it cannot go to the side?
  }

  // ---------- which pieces have cars ----------

  // wanted: says of a piece whether there should be cars on it. Gives true if something changed.
  wake(wanted) {
    let changed = false;
    const fresh = new Set(), on = new Set(this.lanes.list.filter(wanted));
    const gap = (p, left) => p && (on.has(p) || (left > p.length && gap(p.next, left - p.length) && !!on.add(p)));
    for (const p of on) {
      // Nobody comes out of nothing on a crossing, so the road before it belongs to it. And nobody goes and comes where only a short piece is missing.
      if (p.clear > 0) for (const b of p.back) on.add(b);
      gap(p.next, GAPS);
      gap(p.other, GAPS);
    }
    for (const p of this.lanes.list) {
      const now = on.has(p);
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
      const start = Math.max(this.behind(p, k, false) + GAP, p.clear, p.begin[k]);
      let end = Math.min(p.tail[k], p.length + p.space * this.random(), p.goes[k] - LEAVE + GAP, p.stop + GAP); // where the one in front ends
      while (this.count < this.most) {
        // The queue moves on meanwhile, so whether they stand here is asked where the nose will be.
        const stands = this.standing(p, end - GAP, k), kind = this.pick(this.kinds), v = stands ? 0 : p.go;
        const s = end - (stands ? GAP * (0.8 + 0.7 * this.random()) : GAP + TIME * v * p.ease * (0.75 + 0.5 * this.random()));
        if (s < 0 || s - kind.length < start) break;
        const his = this.taken(p, k, s, kind.length);
        end = his < Infinity ? his : s - kind.length;
        if (s <= p.length && his === Infinity) this.put(p, kind, k, s, s < p.stop ? Math.min(v, slowTo(p.stop - s)) : v);
      }
      p.due[k] = this.room(p) * this.random() * 2;
    }
    for (let k = 0; k < p.lanes; k++) if (p.open(k) && p.goes[k] >= LEAVE) this.fillBikes(p, k);
    // The next one to be filled is the one before it.
    for (const c of p.cars) if (!c.kind.leans && c.s - c.long < p.tail[c.lane]) [p.tail[c.lane], p.tailV[c.lane]] = [c.s - c.long, c.v];
  }

  // Where two roads become one, or right behind a fork, somebody of the other one may stand in this place. Gives where they end, or Infinity.
  taken(p, k, s, long) {
    const { rival, twin } = p;
    if (rival?.active && p.length - s < ZIP) for (const r of rival.cars) {
      const nose = p.length - rival.length + r.s, end = nose - r.long;
      if (!r.kind.leans && r.lane - rival.skip === k - p.skip && end < s + GAP * 0.8 && nose > s - long - GAP * 0.8) return end;
    }
    if (twin?.active && k === p.mine && s - long < p.until) for (const r of twin.cars) {
      const end = r.s - r.long;
      if (!r.kind.leans && within(r, p.its) && end < Math.min(p.until, s + GAP * 0.8) && r.s > s - long - GAP * 0.8) return end;
    }
    return Infinity;
  }

  fillBikes(p, k) {
    if (!this.bikes.length || !this.rides(p, k)) return;
    const start = this.behind(p, k, true) + GAP;
    let s = Math.min(p.length, p.stop) - this.apart(p) * this.random();
    for (; s - 2 > Math.max(0, start, p.clear) && this.count < this.most; s -= 3 + this.apart(p) * (0.2 + 1.6 * this.random())) {
      if (!this.broad(p, k, s)) this.put(p, this.pick(this.bikes), k, s, Math.min(p.go, slowTo(p.stop - s)));
    }
    p.due[p.lanes + k] = this.random() * this.apart(p) / RIDE;
  }

  broad = (p, k, s) => p.cars.some((c) => c.kind.width > BROAD && (c.lane === k || c.lane === k + 1) && c.s > s - 3 && c.s - c.long < s + 1); // is a bus beside that place?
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
    Object.assign(c, { id: ++this.ids, kind, long: kind.length, piece: p, prev: p.back.find(driven) ?? p.back[0] ?? null, s, v, a: 0, lane, from: -1, slide: 0, left: this.turnsLeft(p, lane, kind.leans), gave: 0, brake: v < 0.3 ? 1 : 0, signal: 0, waited: 0, waits: PATIENCE, stood: 0 });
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
  row = (p, lane, s) => (lane < 0 ? p.mid(0, s) - p.median : lane === p.lanes - 1 ? p.mid(lane, s) + p.kerb : p.mid(lane + 0.5, s));

  turnsLeft(p, lane, leans) {
    if (!p.other || p.onto(lane, true) < 0) return false;
    if (p.onto(lane, false) < 0) return true;
    if (leans || lane !== p.both) return leans ? lane >= p.both : lane > p.both;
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
    }
    for (let n = 0; n < p.lanes * 2; n++) {
      p.asks[n] = own ? ask[n] : Infinity;
      p.asker[n] = own ? asker[n] : 0;
    }
  }

  drive(p, dt) {
    const { cars, lanes } = p, { rear, fast, ends, ask, asker, asksLeft } = this;
    for (let k = 0; k < lanes; k++) {
      rear[k] = ends[k] = this.cross[k] = ask[k * 2] = ask[k * 2 + 1] = Infinity;
      fast[k] = this.since[k * 2] = this.since[k * 2 + 1] = 0;
      for (let left = 0; left < 2; left++) {
        const to = left ? p.other : p.next, t = to?.active ? p.onto(k, left > 0) : -1;
        for (let side = 0; t >= 0 && side < 2; side++) {
          const n = k * 2 + side, m = t * 2 + side;
          if (p.length + to.asks[m] >= ask[n]) continue;
          ask[n] = p.length + to.asks[m];
          asker[n] = to.asker[m];
          asksLeft[n] = left;
        }
      }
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
    if (!p.back.some(driven)) this.feed(p, dt);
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
    const line = c.kind.leans ? clamp(c.lane + 0.5, 0, p.lanes - 1) : c.lane;
    c.off += p.shift(line, c.s + step) - p.shift(line, c.s); // the lane itself goes to the side
    c.s += step;
    c.way += step;
    // To the side only while driving.
    const to = this.goal(p, c) - c.off, rate = Math.min(ASIDE, (c.kind.length > BIG ? SWERVE / 2 : SWERVE) * v) * clamp(Math.abs(to) / 0.7, 0.15, 1), slide = this.hold ? 0 : clamp(to, -rate * dt, rate * dt);
    c.off += slide;
    c.end += (c.off - c.end) * Math.min(1, step / c.kind.wheelbase);
    c.slide = slide / dt;
    const brake = a < -0.5 || v < 0.3 ? 1 : 0;
    c.brake += clamp(brake - c.brake, -dt * 4, dt * 8);
  }

  steer(p, c, i, dt) {
    const { rear, fast, ends, ask, asker } = this, k = c.lane, big = c.kind.length > BIG;
    if (p.turns || (c.s < c.long && c.prev?.turns)) this.stretch(p, c);
    const len = c.long, cuts = big && this.cuts(p, c);
    // The next one: on this piece, or on one of the pieces that follow
    let ahead = rear[k], v = fast[k];
    const to = c.left ? p.other : p.next, t = to?.active ? p.onto(k, c.left) : -1;
    if (t >= 0 && p.length + to.tail[t] < ahead) [ahead, v] = [p.length + to.tail[t], to.tailV[t]];
    if (cuts) for (let on = Math.max(0, k - 1); on < p.lanes && on < k + 2; on++) {
      const m = to?.active ? p.onto(on, c.left) : -1;
      if (!p.open(on) || p.goes[on] < Infinity) continue; // who has to come over from there waits for it, not the other way round
      if (rear[on] < ahead) [ahead, v] = [rear[on], fast[on]];
      if (m >= 0 && p.length + to.tail[m] < ahead) [ahead, v] = [p.length + to.tail[m], to.tailV[m]];
    }
    ahead = this.really(p, c, ahead, c.left);
    const full = t >= 0 ? Math.min(ends[k], p.length + to.ends[t]) : ends[k];
    // Who goes the other way at a fork still is in front for a while.
    if (k === p.both) {
      const away = c.left ? p.next : p.other, end = away.active ? away.tail[p.onto(k, !c.left)] : Infinity;
      if (end < away.until) {
        const its = this.really(p, c, p.length + end, !c.left);
        if (its < ahead) [ahead, v] = [its, away.tailV[p.onto(k, !c.left)]];
      }
    } else if (k === p.mine && c.s < p.until && p.twin.active) for (const o of p.twin.cars) {
      const end = o.s - o.long;
      if (!o.kind.leans && within(o, p.its) && (o.s > c.s || (o.s === c.s && o.id < c.id)) && end < Math.min(p.until, ahead)) [ahead, v] = [end, o.v];
    }
    let a = Math.min(GO, keep(c.v, ahead - c.s, v));
    if (c.from >= 0) a = this.leaving(p, c, i, a, ahead);
    // Something wide has no room beside a motorbike.
    if (c.kind.width > BROAD) for (let j = i - 1, aside = c.off - p.mid(k, c.s), wide = c.kind.width / 2 + Math.min(1, p.bend * c.kind.wheelbase ** 2); j >= 0 && p.cars[j].s < c.s + 14; j--) {
      const o = p.cars[j], end = o.s - o.kind.length;
      if (o.kind.leans && end > c.s - 1 && Math.abs(o.off - p.mid(k, o.s) - aside) < wide + o.kind.width / 2) a = Math.min(a, keep(c.v, end - c.s + 1, o.v));
    }
    if (t >= 0) a = Math.min(a, this.meet(p, c, i));

    a = this.halt(p, c, this.lets(p, c, a, ahead, dt), full, dt);

    const end = p.goes[k] - c.s, side = p.side[k], leave = big ? LEAVE * 2 : LEAVE;
    if (c.from >= 0) this.arrive(p, c);
    if (side && end < 30 + 6 * c.v + 10 * (c.id % 6)) {
      const ready = c.from < 0 || (c.v < 0.3 && end < leave + 5); // who stands at the end of two lanes goes over both at once, and so blocks both
      if (ready && this.canGo(p, c, i, k + side, 0.8)) this.change(c, k + side);
      else {
        a = Math.min(a, keep(c.v, end - leave, 0));
        if (c.v < 0.1 && end < leave + 5) c.stood += dt;
        // The first one of the lane asks, the others wait until they are the first. A bus waits further away from the end, so there may be some in front of it.
        const n = (k + side) * 2 + (side < 0 ? 1 : 0);
        if (ready && end < ZIP && (ahead > p.goes[k] - 1 || (big && end < leave + 5)) && (ask[n] > p.length - len || c.stood > this.since[n] + TURN)) {
          ask[n] = c.s - len;
          asker[n] = c.id;
          this.since[n] = c.stood;
          this.crosses(c, k + side);
        }
      }
    } else if (c.from < 0 && (c.think -= dt) < 0) {
      c.think = 1 + 2 * this.random();
      this.better(p, c, i, ahead);
    }

    let most = p.go * c.wish;
    if ((c.s < p.clear || c.s > p.stop - LONG) && most < HURRY) most = HURRY;
    if (p.rest > 0 && this.standing(p, c.s, k)) most = ahead - c.s > CLOSE ? ROLL : 0;
    // It has to be over before the lane ends that it leaves.
    if (c.from >= 0 && p.goes[c.from] < Infinity) most = Math.min(most, Math.max(ROLL, (ASIDE * (p.goes[c.from] - c.s)) / Math.max(0.1, Math.abs(this.goal(p, c) - c.off) - OVER)));
    if (c.from >= 0) this.crosses(c, c.lane);
    this.hold = this.beside(p, c, i);
    if (this.hold && c.from >= 0 && Math.abs(this.goal(p, c) - c.off) > OVER) a = Math.min(a, keep(c.v, p.goes[c.from] - LEAVE / 2 - c.s, 0)); // and the lane that it leaves may end
    const was = c.s;
    this.move(p, c, a, most, dt);
    this.hold = false;
    if (c.s > ahead - 0.5) c.s = Math.max(was, ahead - 0.5); // never into the next one
    rear[c.lane] = c.s - len;
    fast[c.lane] = c.v;
    ends[c.lane] = Math.min(c.v < SLOWLY ? c.s : Infinity, full - GAP) - len;
    // Whoever comes behind it in the other lanes that it needs has to wait as well.
    if (c.from >= 0 || cuts) for (let on = Math.max(0, Math.min(c.lane, c.from < 0 ? c.lane : c.from) - (cuts ? 1 : 0)), last = Math.max(c.lane, c.from) + (cuts ? 1 : 0); on <= last && on < p.lanes; on++) {
      if (rear[on] > c.s - len && (c.from >= 0 || p.goes[on] === Infinity)) [rear[on], fast[on]] = [c.s - len, c.v];
    }
  }

  // The way around a bend is shorter in the inner lanes than in the middle of the road. So what is near there is measured from place to place. ahead: metres from
  // the start of p, left: that is on the left part behind a fork, k: in this lane.
  really(p, c, ahead, left, k = c.lane) {
    const gap = ahead - c.s, to = ahead > p.length ? (left ? p.other : p.next) : null;
    if (!p.turns || gap <= 0 || gap > AROUND) return ahead;
    const { leans } = c.kind, on = to ?? p, s = to ? ahead - p.length : ahead;
    const lane = to ? clamp(k - (left ? p.spare : p.skip), leans ? -1 : 0, to.lanes - 1) : k;
    on.at(s, leans ? this.row(on, lane, s) : on.mid(lane, s), this.back);
    return c.s + this.direct(p, c, gap);
  }

  // The same for a place that this.back says. gap: how far it is there along the road.
  direct(p, c, gap) {
    const { nose, back } = this;
    p.at(c.s, c.off, nose);
    const real = Math.min(gap, Math.hypot(nose.x - back.x, nose.z - back.z)); // where the road jumps to the side it is no longer for that
    return real - (p.tight ? ACROSS : 0) + (gap - real) * clamp((gap / AROUND) * 3 - 2, 0, 1);
  }

  // In a bend the body of a car is the short way from its nose to its end, so it covers more of the lane than it is long.
  stretch(p, c) {
    const { nose, back } = this, { length } = c.kind;
    this.spot(p, c, c.s, nose);
    this.spot(p, c, c.s - c.long, back);
    c.long = clamp(c.long + length - Math.hypot(nose.x - back.x, nose.z - back.z), length, length * 1.5);
  }

  // Where the road turns sharply, its back wheels cut the corner. Does it need the lanes beside it as well? Not in a lane that ends before that.
  cuts(p, c) {
    const to = c.left ? p.other : p.next;
    if (p.goes[c.lane] < Infinity) return false;
    return p.tight || (c.s < c.long && !!c.prev?.tight) || (p.length - c.s < CORNER && !!to?.tight);
  }

  // The place of something of a car, s metres from the start of its piece: less than 0 is on the one before. Gives the piece where it is.
  spot(p, c, s, out) {
    const on = s < 0 && c.prev ? c.prev : p;
    on.at(on === p ? s : s + on.length, c.off, out);
    return on;
  }

  // Somebody has to come over into its lane, from the right or from the left: everybody lets one in, the one who ends nearer to it. ahead: where the next one
  // in the lane ends.
  lets(p, c, a, ahead, dt) {
    const { ask, asker } = this, right = c.lane * 2, r = this.asks(p, c, right), l = this.asks(p, c, right + 1), n = l && (!r || ask[right + 1] < ask[right]) ? right + 1 : right;
    if (!(r || l) || c.waits <= 0) return a;
    c.gave = asker[n];
    if (c.v < 0.1 && ahead > ask[n] + TAIL) c.waits -= dt;
    a = Math.min(a, Math.max(-STOP, keep(c.v, ask[n] - c.s, 0)));
    ask[n] = Infinity;
    return a;
  }

  // Does somebody ask there whom this one could let in? n: the lane and the side from which that one comes.
  asks(p, c, n) {
    const { ask, asker, asksLeft } = this;
    return ask[n] < Infinity && ask[n] > c.s + BESIDE && (!c.gave || c.gave === asker[n]) && (ask[n] < p.length || c.left === asksLeft[n] > 0);
  }

  // On the way to another lane: there still is somebody in the old one, and motorbikes ride between the two.
  leaving(p, c, i, a, ahead) {
    const { rear, fast } = this, to = c.left ? p.other : p.next, on = to?.active, by = Math.sign(c.lane - c.from);
    for (let k = c.from; k !== c.lane; k += by) {
      const t = on ? p.onto(k, c.left) : -1, line = Math.min(k, k + by);
      if (rear[k] < ahead) a = Math.min(a, keep(c.v, this.really(p, c, rear[k], c.left, k) - c.s, fast[k]));
      if (t >= 0 && p.length + to.tail[t] < ahead) a = Math.min(a, keep(c.v, this.really(p, c, p.length + to.tail[t], c.left, k) - c.s, to.tailV[t]));
      a = this.across(c, p.cars, i - 1, line, 0, a);
      if (on && p.length - c.s < 14) a = this.across(c, to.cars, to.cars.length - 1, line - (c.left ? p.spare : p.skip), p.length, a);
    }
    return a;
  }

  // On its way to a lane it has to get over the rows of the motorbikes. Those behind it let it do that.
  crosses(c, lane) {
    const from = c.from < 0 ? c.lane : c.from;
    for (let row = Math.min(from, lane); row < Math.max(from, lane); row++) {
      this.cross[row] = c.s - c.long;
      this.crosser[row] = c.id;
    }
  }

  // Is a motorbike right beside this car, on the side to which it goes?
  beside(p, c, i) {
    const to = this.goal(p, c) - c.off;
    if (Math.abs(to) < 0.3) return false;
    for (let j = i - 1; j >= 0 && p.cars[j].s < c.s + 3; j--) if (p.cars[j].s - p.cars[j].long < c.s + 0.3 && this.close(c, p.cars[j], to)) return true;
    for (let j = i + 1; j < p.cars.length && p.cars[j].s > c.s - c.long + TIP; j++) if (this.close(c, p.cars[j], to)) return true;
    return false;
  }

  close(c, o, to) {
    const away = (o.off - c.off) * Math.sign(to);
    return o.kind.leans && away > 0 && away < (o.kind.width + c.kind.width) / 2 + 0.5;
  }

  // Is it out of the lane that it came from?
  arrive(p, c) {
    const by = Math.sign(c.lane - c.from), clear = Math.min(0.4 + (c.kind.width + WIDE) / 2, p.lane - 0.25);
    while (c.from !== c.lane && Math.abs(p.mid(c.from, c.s) - c.end) > clear) c.from += by;
    if (c.from === c.lane) c.from = -1;
    if (c.from < 0) c.signal = 0;
  }

  // The motorbikes on the line that a car goes over. more: metres from the start of its piece to the start of theirs.
  across(c, cars, last, line, more, a) {
    for (let j = last; j >= 0 && cars[j].s + more < c.s + 14; j--) {
      const o = cars[j], end = o.s + more - o.long;
      if (o.kind.leans && o.lane === line && end > c.s - 1) a = Math.min(a, keep(c.v, end - c.s + 1, o.v));
    }
    return a;
  }

  // Two roads become one: who is nearer to that place drives first. A motorbike on the road that narrows goes together with the car beside it. i: its place.
  meet(p, c, i) {
    const { on, more, skip } = p.join, left = p.length - c.s + more, { leans } = c.kind;
    let a = GO, first = left;
    if (!on?.rival.active || c.left || left > ZIP) return a;
    const { rival, narrow, next: { cars } } = on, near = leans ? 1.2 - 2.2 * on.across : 0; // a motorbike comes closer, but not from the side
    if (leans && narrow >= 0) for (let j = i - 1; j >= 0 && p.cars[j].s - p.cars[j].long < c.s + 1; j--) {
      if (!p.cars[j].kind.leans && within(p.cars[j], narrow + skip)) first = left + c.s - p.cars[j].s;
    }
    for (let q = rival, far = 0; q?.active && q.join.on === rival && far < left; far += q.length, q = q.back[0]) for (let j = 0; j < q.cars.length; j++) {
      const r = q.cars[j], its = far + q.length - r.s, lane = r.lane - q.join.skip;
      if (its > left || (its === left && r.id > c.id)) break;
      if (!r.left && (its <= first || lane !== narrow) && this.meets(on, c, c.lane - skip, r, lane)) a = Math.min(a, keep(c.v, this.joint(p, c, q, r, left - its - r.long) + near, r.v));
    }
    // And who has passed that place still has its tail on the other road.
    for (let j = cars.length - 1; j >= 0 && cars[j].s < TAIL; j--) {
      const r = cars[j];
      if (r.prev === rival && r.s < r.long && this.meets(on, c, c.lane - skip, r, r.lane)) a = Math.min(a, keep(c.v, this.joint(p, c, on.next, r, left + r.s - r.long) + near, r.v));
    }
    return a;
  }

  // How far it is to the end of somebody on the other road, on a piece q of it. gap: along the two roads.
  joint(p, c, q, r, gap) {
    if (!p.turns || gap <= 0 || gap > AROUND) return gap;
    this.spot(q, r, r.s - r.long, this.back);
    return this.direct(p, c, gap);
  }

  // Do two on different roads come to the same place, or does one of them have to get over the way of the other? a, b: their lanes where the roads are one.
  meets(on, c, a, o, b) {
    if (c.kind.leans) a += 0.5; // a motorbike rides left of its lane
    if (o.kind.leans) b += 0.5;
    return on.left ? a <= b : a >= b;
  }

  // Is there room beside a car? pay: how many seconds the one behind it there gets.
  canGo(p, c, i, lane, pay) {
    const end = c.s - c.long, from = c.from < 0 ? c.lane : c.from;
    if (p.other && p.length - c.s < (c.kind.length > BIG ? 2 : 1) * FORKS && p.onto(lane, c.left) < 0) return false;
    if (!p.open(lane) || (p.begin[lane] && end < p.begin[lane]) || this.taken(p, lane, c.s, c.long) < Infinity) return false;
    let ahead = this.rear[lane], v = this.fast[lane];
    for (let side = 0; side < 2; side++) {
      const to = side ? p.other : p.next, t = to?.active ? p.onto(lane, side > 0) : -1;
      if (t >= 0 && p.length + to.tail[t] < ahead) [ahead, v] = [p.length + to.tail[t], to.tailV[t]];
    }
    if (ahead - c.s < 1 + 0.4 * c.v + Math.max(0, c.v * c.v - v * v) / (2 * STOP)) return false;
    for (let j = i - 1; j >= 0 && p.cars[j].s < c.s + 4; j--) if (p.cars[j].kind.leans && over(p.cars[j].lane, from, lane)) return false;
    if (Math.abs(p.bodyOff - p.mid(lane, p.body)) < 1.8 && Math.abs(p.body - c.s) < 12) return false;
    // Who comes from behind, on this piece and on those before it?
    for (let j = i + 1; j < p.cars.length; j++) {
      const o = p.cars[j];
      if (end - o.s > 60) return true;
      if (!lenient(c, o, end - o.s, 0, from, lane, pay)) return false;
    }
    for (const b of p.back) for (const o of b.cars) {
      const s = o.s - b.length;
      if (end - s > 60) break;
      if (b.other && o.left !== (b.other === p)) continue;
      if (!lenient(c, o, end - s, b.next === p ? b.skip : b.spare, from, lane, pay)) return false;
    }
    return true;
  }

  change(c, lane) {
    c.signal = lane > c.lane ? -1 : 1;
    if (c.from < 0 || (lane - c.lane) * (c.lane - c.from) < 0) c.from = c.lane; // or it still is in the one before that
    c.lane = lane;
    c.stood = 0;
    if (c.piece.onto(lane, c.left) < 0) c.left = this.turnsLeft(c.piece, lane, false);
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
    // It belongs between two lanes with cars. From the right edge of the road it goes there as soon as there is a gap, and out of a closed lane at any time.
    const side = c.lane > p.last ? -1 : c.lane < p.first && c.lane + 1 < p.last ? 1 : p.narrow >= 0 && c.lane > p.narrow + p.skip && !p.open(c.lane) ? -1 : 0;
    let most = Math.min(p.most, clamp(p.go * 1.3, RIDE, 20)) * c.wish;
    if (side && this.slips(p, c, i, side)) {
      c.lane += side;
      if (p.other) c.left = this.turnsLeft(p, c.lane, true);
    } else if (side > 0 && this.pace > 2) most = Math.min(most, this.pace + 1); // as fast as the cars beside it, then there will be a gap soon
    this.free = Infinity;
    this.goes = 0;
    this.twin = false;
    this.low = c.lane < 0 ? -0.1 : -Infinity;
    this.high = c.lane === p.lanes - 1 ? 0.1 : Infinity;
    const mine = c.off - this.row(p, c.lane, c.s), far = c.s + TAIL + 12 + 1.5 * c.v;
    for (let j = i - 1; j >= 0 && p.cars[j].s < far; j--) this.look(c, mine, p.cars[j], p.cars[j].s, p, c.lane);
    for (let j = i + 1; j < p.cars.length && p.cars[j].s > c.s - c.kind.length; j++) if (!p.cars[j].kind.leans) this.look(c, mine, p.cars[j], p.cars[j].s, p, c.lane); // its back wheel is still beside them
    // And on the pieces that follow. A bus on one of them may still have its tail here.
    for (let b = p, on = c.left ? p.other : p.next, way = p.length, lane = c.lane, beside = mine; on?.active && way < far; way += on.length, b = on, on = on.other ? null : on.next) {
      const end = this.row(b, lane, b.length);
      lane = clamp(lane - (b === p && c.left ? p.spare : b.skip), -1, on.lanes - 1); // its row may end here
      beside += end - this.row(on, lane, 0);
      for (let j = on.cars.length - 1; j >= 0 && way + on.cars[j].s < far; j--) this.look(c, beside, on.cars[j], way + on.cars[j].s, on, lane);
    }
    c.shy = clamp(c.aside, Math.max(this.low, -0.5), Math.min(this.high, 0.5));
    if (p.turns || (c.s < c.long && c.prev?.turns)) this.stretch(p, c);
    const ahead = this.really(p, c, this.free, c.left), was = c.s;
    let a = this.halt(p, c, keep(c.v, ahead - c.s + 1.2, this.goes), Infinity, dt);
    a = Math.min(a, this.meet(p, c, i));
    if (this.twin) a = Math.min(a, -GO);
    // It lets a car over to the next lane as well, or that would never get there while they stand one behind the other.
    const { cross, crosser } = this, row = Math.max(c.lane, 0);
    if (c.lane >= 0 && cross[row] < Infinity && cross[row] > c.s + 0.4 && c.waits > 0 && (!c.gave || c.gave === crosser[row])) {
      c.gave = crosser[row];
      if (c.v < 0.1) c.waits -= dt;
      a = Math.min(a, Math.max(-STOP, keep(c.v, cross[row] - c.s + 1.2, 0)));
      cross[row] = Infinity;
    }
    this.move(p, c, a, most, dt);
    if (c.s > ahead - 0.3) c.s = Math.max(was, ahead - 0.3);
    // On its way to another row it can be in front of a car.
    for (let k = 0; k < p.lanes; k++) if (Math.abs(p.mid(k, c.s) - c.off) < 1.2 && c.s - c.kind.length < this.rear[k]) [this.rear[k], this.fast[k]] = [c.s - c.kind.length, c.v];
  }

  // Is there a gap in the lane between, so that a motorbike can go over to the next row? For that it has to ride some metres, and the others move on meanwhile.
  // pace: how fast these are.
  slips(p, c, i, side) {
    this.pace = Infinity;
    const row = c.lane + side, lane = Math.max(c.lane, row), open = p.open(lane); // in a closed one nobody drives
    if (open && (c.s < CROSS || p.length - c.s < CROSS)) return false;
    let gap = c.v > 1.5 || !open;
    for (let j = 0; j < p.cars.length; j++) {
      const o = p.cars[j], end = o.s - o.long, faster = 1 - o.v / Math.max(c.v, 1);
      if (j === i || (o.kind.leans ? o.lane !== row : !within(o, lane))) continue;
      if (end < c.s + CROSS && o.s > c.s - CROSS) this.pace = Math.min(this.pace, o.v);
      if (end < c.s + 1 + CROSS * Math.max(0, faster) && o.s > c.s - c.kind.length - 1 - CROSS * Math.max(0, -faster)) gap = false;
    }
    return gap;
  }

  // Is o in the way of the motorbike c? mine: how far that is left of its row. s: where the nose of o is, seen from the piece of c. on, lane: the piece where
  // o is, and the lane of c there.
  look(c, mine, o, s, on, lane) {
    const end = s - o.long, past = end < c.s - TIP; // past: it is beside it already
    const room = (o.kind.width + c.kind.width) / 2 + (o.from < 0 ? 0.02 : 0.3) + on.bend * o.kind.wheelbase ** 2;
    if (s < c.s - c.kind.length) return;
    if (o.kind.leans && past && Math.abs(o.off - c.off) < 0.6 && s < c.s + 1) return void (this.twin = true);
    const front = o.off - this.row(on, lane, o.s), back = o.end - this.row(on, lane, o.s - o.kind.length), right = Math.min(front, back), left = Math.max(front, back);
    let fits = !o.kind.leans;
    // Nobody rides past somebody who is about to come over their row.
    if (!past && o.v > 0.3 && o.from >= 0 && over(lane, o.from, o.lane) && (o.from - o.lane) * (right + left) > 0) fits = false;
    if (fits) {
      const low = right + left < 0 ? Math.max(this.low, left + room) : this.low, high = right + left < 0 ? this.high : Math.min(this.high, right - room);
      if ((fits = low <= high && low < 0.5 && high > -0.5)) [this.low, this.high] = [low, high];
      else if (past && o.v > 1 && c.s < s - o.kind.length / 2 && right - room < mine && left + room > mine) this.twin = true; // beside a bus where the road gets narrow
    }
    // Who fits past it has to be on the right side of it only when it comes there. Another motorbike in the row is in the way also before c is in this row.
    const far = o.kind.leans ? Math.max(mine, 0) : mine, near = o.kind.leans ? Math.min(mine, 0) : mine;
    if (!past && end < this.free && (!fits || end < c.s + 3) && right - room < far - NEAR && left + room > near + NEAR) [this.free, this.goes] = [end, o.v];
  }

  // Over the end of a piece onto the next one, or out of the city.
  pass(p, c) {
    const to = c.left ? p.other : p.next;
    if (!to?.active) return this.drop(c);
    const skip = c.left ? p.spare : p.skip, from = c.from < 0 ? -1 : clamp(c.from - skip, 0, to.lanes - 1);
    let lane = clamp(c.lane - skip, c.kind.leans ? -1 : 0, to.lanes - 1);
    for (let d = 1; !c.kind.leans && !to.open(lane) && d < to.lanes; d++) lane = to.open(lane - d) ? lane - d : to.open(lane + d) ? lane + d : lane;
    c.s -= p.length;
    c.prev = p;
    c.piece = to;
    c.lane = lane;
    c.from = from !== lane ? from : -1;
    if (c.from < 0) c.signal = 0;
    c.left = this.turnsLeft(to, lane, c.kind.leans);
    if (c.gave && to.goes.every((m) => m === Infinity)) [c.gave, c.waits] = [0, PATIENCE];
    const { cars } = to;
    let i = cars.length;
    for (; i > 0 && cars[i - 1].s < c.s; i--) cars[i] = cars[i - 1];
    cars[i] = c;
    if (!c.kind.leans && c.s - c.long < to.tail[lane]) [to.tail[lane], to.tailV[lane]] = [c.s - c.long, c.v];
  }

  // Where a road comes into the part of the city with cars, new ones arrive.
  feed(p, dt) {
    if (this.count >= this.most) return;
    for (let k = 0; k < p.lanes; k++) {
      if (p.tail[k] > p.due[k] && p.open(k) && p.goes[k] > ZIP) {
        const c = this.put(p, this.pick(this.kinds), k, 0, Math.min(p.go, slowTo(p.stop), p.tail[k] < 60 ? p.tailV[k] + 2 : p.go));
        p.tail[k] = -c.kind.length;
        p.due[k] = GAP + (this.room(p) - LONG - GAP) * (0.6 + 0.8 * this.random());
      }
      if (this.bikes.length && this.rides(p, k) && (p.due[p.lanes + k] -= dt) < 0) {
        p.due[p.lanes + k] = (this.apart(p) / Math.max(RIDE, p.go)) * (0.2 + 1.6 * this.random());
        if (!this.broad(p, k, 0) && !p.cars.some((c) => c.kind.leans && c.lane === k && c.s < 5)) this.put(p, this.pick(this.bikes), k, 0, Math.min(p.go, slowTo(p.stop)));
      }
    }
  }

  // How deep a place is below the road where the cars go down into the ground or come out of it, 0 to 1. s: metres from the start of the piece.
  static deep = (p, s) => clamp(Math.max(1 - (p.down - s) / RAMP, 1 - (p.up + s) / RAMP), 0, 1);

  // Which way that changes for each metre: less than 0 is down.
  static dive = (p, s) => (p.down - s < p.up + s ? -1 : 1) / RAMP;
}
