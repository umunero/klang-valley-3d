// Cars on the roads around the player: moving ones that follow their lanes, keep their distance,
// wait at junctions and lights and brake for people, and standing ones along the small streets.
// Traffic drives on the left.
//
// Every car drives along its own path: a list of points in the middle of its lane, made longer
// piece by piece as it goes. Junctions on the path have a gate, which a car may only pass when
// nobody is crossing its way inside the junction.

import { LINK, ROAD } from '../../shared/kinds.js';
import { Chores } from '../core/chores.js';
import { clamp } from '../core/math.js';
import { MODELS, colorFor } from './carshapes.js';
import { Drive } from './drive.js';
import { Fleet } from './fleet.js';
import { RoadNet, SPEED, angle } from './roadnet.js';
import { Signals, mayCross, mayGo } from './signals.js';

export { carShapes } from './fleet.js'; // what a Traffic needs, see city.js

const POINTS = 420; // path points per car
const AHEAD = 115; // metres of path kept ready in front
const GATES = 8;
const SAMPLES = 48;
const STEP = 1.6; // metres between the places looked at in front of a car
const FAR = 450; // further than this from the player a car is taken away
const PARKED_SEEN = 230;

// Model, share in percent, lowest road class it drives on.
const MIX = [['hatch', 45, 6], ['sedan', 18, 6], ['suv', 12, 6], ['mpv', 7, 6], ['bike', 10, 6], ['delivery', 3, 6], ['pickup', 1.5, 6], ['taxi', 1.5, 5], ['bus', 1, 3], ['lorry', 1, 4]];
const PARKED = [['hatch', 50], ['sedan', 22], ['suv', 14], ['mpv', 10], ['pickup', 4]];
// How hard each kind speeds up and brakes, and the seconds it keeps behind the one in front.
const STYLE = {
  car: { a: 2.2, b: 3, t: 1.25 }, bus: { a: 1.2, b: 2.2, t: 1.6 }, lorry: { a: 1.1, b: 2.2, t: 1.6 }, bike: { a: 2.8, b: 3.5, t: 0.9 },
};
// Share of the cars that are out, by the hour.
const DAY = [[0, 0.15], [5.5, 0.15], [7, 1], [9.5, 1], [10.5, 0.8], [16.5, 0.8], [17.25, 1], [19.5, 1], [20.5, 0.75], [22, 0.55], [23, 0.35], [24, 0.15]];

export function density(hours) {
  const h = ((hours % 24) + 24) % 24;
  let i = 1;
  while (i < DAY.length - 1 && DAY[i][0] < h) i++;
  const [a, va] = DAY[i - 1], [b, vb] = DAY[i];
  return va + ((vb - va) * (h - a)) / (b - a);
}

const spot = () => ({ x: 0, y: 0, z: 0 });

// Random numbers that are the same every run, with a long period: a game may draw many of them.
function numbers(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Gate {
  constructor() {
    this.car = null;
    this.j = null;
    this.node = null;
    this.held = false;
    this.s0 = this.s1 = this.turn = this.rank = this.heading = this.step = 0;
    this.from = this.n = 0;
    this.xs = new Float64Array(SAMPLES);
    this.zs = new Float64Array(SAMPLES);
    this.ys = new Float64Array(SAMPLES);
  }
}

class Car {
  constructor() {
    this.px = new Float64Array(POINTS);
    this.pz = new Float64Array(POINTS);
    this.py = new Float64Array(POINTS);
    this.ps = new Float64Array(POINTS); // metres along the path
    this.pv = new Float32Array(POINTS); // fastest there
    this.gates = Array.from({ length: GATES }, () => new Gate());
    this.tail = { e: null, d: 1 };
    // Every field is made here, one by one: V8 reads objects that are filled later much more slowly.
    this.id = this.plate = this.color = 0;
    this.model = '';
    this.style = null;
    this.length = this.width = this.radius = this.wheelbase = this.r = this.half = this.factor = 0;
    this.bike = this.heavy = this.parked = this.taken = this.alive = false;
    this.n = this.s = this.cursor = this.lane = this.ng = this.g0 = this.bend = 0;
    this.leg = null;
    this.x = this.y = this.z = this.turn = this.slope = this.sn = 0;
    this.c = 1;
    this.v = this.acc = this.roll = this.steer = this.bank = this.dip = this.signal = this.brake = 0;
    this.blocker = null;
    this.gap = Infinity;
    this.blockV = this.still = this.red = this.waited = this.creep = this.hit = this.honk = 0;
  }

  reset(id, model, color, factor) {
    const m = MODELS[model];
    Object.assign(this, {
      id, model, color, factor, plate: (id * 7919) % 100000, length: m.length, width: m.width, radius: m.radius,
      wheelbase: m.wheelbase, r: m.width / 2, half: Math.max(0, m.length / 2 - m.width / 2), bike: m.leans,
      heavy: model === 'bus' || model === 'lorry', style: STYLE[model] ?? (m.leans ? STYLE.bike : STYLE.car),
      parked: false, taken: false, alive: true, n: 0, s: 0, cursor: 0, leg: null, lane: 0, ng: 0, g0: 0, bend: 0,
      x: 0, y: 0, z: 0, turn: 0, slope: 0, c: 1, sn: 0, v: 0, acc: 0, roll: 0, steer: 0, bank: 0, dip: 0, signal: 0, brake: 0,
      blocker: null, gap: Infinity, blockV: 0, still: 0, red: 0, waited: 0, creep: 0, hit: 0, honk: 0,
    });
    return this;
  }
}

export class Traffic {
  // shapes: of the cars, see fleet.js. fleet: only given by tests, otherwise the cars are drawn into the scene.
  constructor(game, { shapes, fleet, seed = 7 } = {}) {
    this.game = game;
    this.net = new RoadNet(game.terrain);
    this.parkedMax = Math.round((game.quality?.cars ?? 34) * 2.5);
    const parent = game.world?.surface ?? game.scene;
    this.fleet = fleet ?? (parent ? new Fleet(parent, game.quality, shapes, game.quality.cars + this.parkedMax + 12) : null);
    this.posts = parent ? new Signals(parent, game.quality) : null;
    this.rand = numbers(seed);
    this.cars = []; // moving
    this.spare = [];
    this.left = []; // cars the player got out of
    this.driven = null; // the car the player drives
    this.slots = new Map(); // parked cars by 20 m square
    this.byTile = new Map();
    this.takenSlots = new Set();
    this.shown = []; // parked cars close enough to draw
    this.shownAt = null;
    this.bodies = [];
    this.me = { x: 0, y: 0, z: 0, turn: 0, v: 0, r: 0.35, half: 0, c: 1, sn: 0, id: -1, person: true, blocker: null };
    this.walkers = []; // other people, borrowed one at a time
    this.sx = new Float64Array(80);
    this.sz = new Float64Array(80);
    this.sy = new Float64Array(80);
    this.close = []; // scratch for look()
    this.probe = spot();
    this.front = spot();
    this.back = spot();
    this.scratch = [];
    this.opt = { color: 0, steer: 0, roll: 0, brake: 0, signal: 0, lights: 0, driver: true, bank: 0, dip: 0, plate: 0 };
    this.clock = 0;
    this.nextId = 1;
    this.sinceSync = 1;
    this.sinceHonk = 10;
    this.filled = false; // the first cars are there
    this.known = false; // and the roads they need
    this.chores = game.world?.chores ?? new Chores();
    this.job = null;
    this.waitingFor = null;
    this.offered = null;
    this.takeOffered = () => this.offered && this.take(this.offered);
    this.last = null;
    this.around = null; // where the list of roads for new cars was made
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    if (!(dt > 0)) return;
    this.clock += dt;
    this.sinceHonk += dt;
    const { player } = this.game;
    // Brought somewhere else at once: start over there.
    if (this.last && Math.hypot(player.x - this.last.x, player.z - this.last.z) > 150) {
      this.clear();
      this.sinceSync = 1;
    }
    this.last ??= spot();
    this.last.x = player.x;
    this.last.z = player.z;
    this.sync(dt);
    this.populate();
    this.step(dt);
    this.offer();
    this.draw(dt);
  }

  clear() {
    while (this.cars.length) this.remove(this.cars[0]);
    this.filled = this.known = false;
    this.shownAt = null;
  }

  // ---------- roads that come and go ----------

  sync(dt) {
    this.sinceSync += dt;
    if ((this.job && !this.job.over) || this.sinceSync < (this.known ? 0.4 : 0)) return;
    this.sinceSync = 0;
    const { net } = this;
    const tiles = this.game.world.nearTiles().filter((t) => t.graph);
    const gone = [...net.tiles.keys()].filter((key) => !tiles.some((t) => t.key === key));
    const come = tiles.filter((t) => !net.has(t.key));
    if (gone.length || come.length) this.job = this.chores.add(this.renew(gone, come), { rank: this.known ? 3 : 1 });
    else this.known = tiles.length > 0;
  }

  // Forgets the roads of some tiles and learns those of others.
  *renew(gone, come) {
    for (const key of gone) {
      this.net.remove(key);
      this.unpark(key);
      yield;
    }
    for (const t of come) {
      const list = yield* this.net.add(t.key, t.graph, t.names);
      yield* this.park(t.key, list);
    }
    yield* this.net.update();
    this.rebuild();
    this.posts?.renew(this.net, this.game.world.solids);
    this.known = true;
  }

  // Every car is told about the new junctions.
  rebuild() {
    this.around = null;
    this.shownAt = null;
    for (const car of this.cars) {
      const leg = car.leg;
      if (leg && (!leg.e.alive || leg.hops.some((h) => !h.e.alive))) car.leg = null;
      let kept = 0;
      for (let k = 0; k < car.ng; k++) {
        const g = car.gates[(car.g0 + k) % GATES];
        g.j = g.node?.junction ?? null;
        if (!g.j) {
          g.held = false;
          continue;
        }
        (g.held ? g.j.holders : g.j.coming).push(g);
        kept++;
      }
      // A gate whose junction has gone is done with.
      if (kept < car.ng) this.compact(car);
    }
  }

  compact(car) {
    const live = [];
    for (let k = 0; k < car.ng; k++) {
      const g = car.gates[(car.g0 + k) % GATES];
      if (g.j) live.push(g);
    }
    const rest = car.gates.filter((g) => !live.includes(g));
    car.gates = [...live, ...rest];
    car.g0 = 0;
    car.ng = live.length;
  }

  *park(key, list) {
    const solids = this.game.world.solids;
    const free = (x, y, z) => !solids?.push(x, z, 1.1, y + 0.4, y + 1.4).hit;
    const added = [];
    for (const q of yield* this.net.park(list, numbers, free)) {
      let left = q.kind * 100, model = PARKED[0][0];
      for (const [id, share] of PARKED) {
        if ((left -= share) <= 0) {
          model = id;
          break;
        }
      }
      const m = MODELS[model];
      const car = {
        x: q.x, y: q.y, z: q.z, turn: q.turn, slope: 0, model, color: colorFor(model, q.tone), plate: (Math.abs(Math.round(q.x * 13 + q.z * 7))) % 100000,
        length: m.length, width: m.width, r: m.width / 2, half: m.length / 2 - m.width / 2, v: 0, parked: true, owner: this, key: q.key, c: Math.cos(q.turn), sn: Math.sin(q.turn), away: 0,
      };
      if (this.takenSlots.has(car.key)) continue;
      const cell = cellOf(car.x, car.z);
      if (!this.slots.has(cell)) this.slots.set(cell, []);
      this.slots.get(cell).push(car);
      added.push(car);
    }
    this.byTile.set(key, added);
  }

  unpark(key) {
    for (const car of this.byTile.get(key) ?? []) this.dropSlot(car);
    this.byTile.delete(key);
  }

  dropSlot(car) {
    const cell = cellOf(car.x, car.z);
    const list = this.slots.get(cell);
    const at = list?.indexOf(car) ?? -1;
    if (at >= 0) list.splice(at, 1);
    if (list && !list.length) this.slots.delete(cell);
  }

  // ---------- appearing and vanishing ----------

  goal() {
    const all = this.game.quality?.cars ?? 34;
    // In the countryside there is not enough road for a full load.
    return Math.min(Math.round(all * density(this.game.hours)), Math.floor(this.net.room / 60));
  }

  // Can the player see this place well enough to notice a car appearing or vanishing?
  seen(x, z) {
    const eye = this.game.camera?.position ?? this.game.player;
    const dx = x - eye.x, dz = z - eye.z;
    const d = Math.hypot(dx, dz);
    if (d > 160) return false;
    if (d < 12) return true;
    const yaw = this.game.follow?.yaw ?? 0;
    return (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d > 0.2;
  }

  populate() {
    if (!this.known) return;
    const { player } = this.game;
    if (!this.around || Math.hypot(player.x - this.around.x, player.z - this.around.z) > 40) {
      this.around ??= spot();
      this.around.x = player.x;
      this.around.z = player.z;
      this.net.focus(player.x, player.z, 440);
    }
    if (!this.net.spawn.length) return;
    const goal = this.goal();
    const first = !this.filled;
    for (let tries = first ? 3000 : 5; this.cars.length < goal && tries > 0; tries--) this.trySpawn(first);
    this.filled = true;
    if (this.cars.length > goal) {
      const car = this.cars.find((c) => !this.seen(c.x, c.z) && Math.hypot(c.x - player.x, c.z - player.z) > 80);
      if (car) this.remove(car);
    }
  }

  chooseModel(cls) {
    let sum = 0;
    for (const m of MIX) if (cls <= m[2]) sum += m[1];
    let left = this.rand() * sum;
    for (const m of MIX) if (cls <= m[2] && (left -= m[1]) <= 0) return m[0];
    return MIX[0][0];
  }

  // Puts a new car on a random piece of road, if the place will do. first: the city is being filled.
  trySpawn(first) {
    const { net, rand } = this;
    const { player } = this.game;
    const e = net.pick(rand());
    if (!e.alive) return false;
    const d = e.oneway || rand() < 0.5 ? 1 : -1;
    const model = this.chooseModel(e.cls);
    const length = MODELS[model].length;
    const from = (d > 0 ? e.stopA : e.stopB) + length / 2 + 1, to = e.length - (d > 0 ? e.stopB : e.stopA) - length - 3;
    if (to <= from) return false;
    const at = from + rand() * (to - from);
    const along = d > 0 ? at : e.length - at;
    let k = 1;
    while (k < e.n - 1 && e.s[k] < along) k++;
    const t = (along - e.s[k - 1]) / (e.s[k] - e.s[k - 1] || 1);
    const x = e.pts[k * 3 - 3] + (e.pts[k * 3] - e.pts[k * 3 - 3]) * t, z = e.pts[k * 3 - 2] + (e.pts[k * 3 + 1] - e.pts[k * 3 - 2]) * t;
    const away = Math.hypot(x - player.x, z - player.z);
    if (away > 420 || away < (first ? 25 : 40)) return false;
    if (!first && this.seen(x, z)) return false;
    // More of them near the player, where they are looked at.
    if (rand() > (away < 160 ? 1 : away < 280 ? 0.5 : 0.3)) return false;
    for (const o of this.cars) if (Math.abs(o.x - x) < 18 && Math.abs(o.z - z) < 18) return false;
    for (const o of this.left) if (Math.abs(o.x - x) < 14 && Math.abs(o.z - z) < 14) return false;
    if (this.driven && Math.hypot(this.driven.x - x, this.driven.z - z) < 30) return false;

    const car = (this.spare.pop() ?? new Car()).reset(this.nextId++, model, colorFor(model, rand()), 0.88 + rand() * 0.22);
    car.leg = this.choose(car, net.legs(e, d), e, d);
    car.lane = this.laneFor(car, e, d, car.leg, Math.floor(rand() * net.laneCount(e, d)));
    car.tail.e = e;
    car.tail.d = d;
    this.append(car, e, d, car.lane);
    car.s = clamp((at / e.length) * car.ps[car.n - 1], 0, car.ps[car.n - 1]);
    this.extend(car);
    car.v = Math.min(SPEED[e.cls] * 0.6, 10);
    this.place(car, 0);
    // The lane can be a little to the side of the road's middle, where it was checked above.
    if (!first && this.seen(car.x, car.z)) {
      this.remove(car);
      return false;
    }
    this.cars.push(car);
    return true;
  }

  remove(car) {
    while (car.ng) this.release(car);
    const at = this.cars.indexOf(car);
    if (at >= 0) {
      this.cars[at] = this.cars[this.cars.length - 1];
      this.cars.pop();
    }
    car.alive = false;
    car.blocker = null;
    if (this.waitingFor === car) this.waitingFor = null;
    for (const o of this.cars) if (o.blocker === car) o.blocker = null;
    this.spare.push(car);
  }

  // ---------- paths ----------

  choose(car, legs, e, d) {
    let pool = legs;
    if (car.heavy) {
      const big = car.model === 'bus' ? ROAD.secondary : ROAD.tertiary;
      const fit = legs.filter((g) => g.e.cls <= big);
      if (fit.length) pool = fit;
    }
    if (!pool.length) {
      // The end of a two-way street: turn around.
      const end = d > 0 ? e.b : e.a;
      return !e.oneway && end.edges.length === 1 ? { e, d: -d, hops: [], junction: null, turn: Math.PI, weight: 1 } : null;
    }
    let sum = 0;
    for (const g of pool) sum += g.weight;
    let left = this.rand() * sum;
    for (const g of pool) if ((left -= g.weight) <= 0) return g;
    return pool[pool.length - 1];
  }

  // Left lane before a left turn, right lane before a right turn. Slow and small ones keep left.
  laneFor(car, e, d, next, keep) {
    const n = this.net.laneCount(e, d);
    if (n === 1 || car.bike || car.heavy) return 0;
    if (next && next.turn < -0.5 && next.turn > -2.7) return 0;
    if (next && next.turn > 0.5 && next.turn < 2.7) return n - 1;
    return Math.min(keep, n - 1);
  }

  extend(car) {
    const { net } = this;
    this.trimBack(car);
    for (let guard = 0; guard < 40 && car.ps[car.n - 1] - car.s < AHEAD && car.n < POINTS - 120; guard++) {
      if (!car.tail.e.alive) return;
      const leg = (car.leg ??= this.choose(car, net.legs(car.tail.e, car.tail.d), car.tail.e, car.tail.d));
      if (!leg) return;
      const next = this.choose(car, net.legs(leg.e, leg.d), leg.e, leg.d);
      const lane = this.laneFor(car, leg.e, leg.d, next, car.lane);
      const before = car.tail.e, bd = car.tail.d;
      const sIn = car.ps[car.n - 1];
      for (const hop of leg.hops) this.append(car, hop.e, hop.d, lane);
      const sNode = this.append(car, leg.e, leg.d, lane);
      if (leg.junction) this.addGate(car, leg, before, bd, car.lane, sIn, sNode);
      car.tail.e = leg.e;
      car.tail.d = leg.d;
      car.lane = lane;
      car.leg = next;
    }
  }

  // Points well behind the car are not needed any more.
  trimBack(car) {
    const drop = car.cursor - 12;
    if (drop < 40 && car.n < POINTS - 160) return;
    if (drop <= 0) return;
    for (const a of [car.px, car.pz, car.py, car.ps, car.pv]) a.copyWithin(0, drop, car.n);
    car.n -= drop;
    car.cursor -= drop;
  }

  push1(car, x, z, lift, v) {
    let n = car.n;
    if (n) {
      const dx = x - car.px[n - 1], dz = z - car.pz[n - 1];
      const d = Math.hypot(dx, dz);
      if (d < 0.3) return;
      // Extra points on long straights, so that the car follows the ground.
      const parts = Math.ceil(d / 7);
      if (parts > 1) {
        const x0 = car.px[n - 1], z0 = car.pz[n - 1], l0 = car.py[n - 1] - this.net.terrain.at(x0, z0);
        for (let k = 1; k < parts && car.n < POINTS; k++) {
          const t = k / parts, px = x0 + dx * t, pz = z0 + dz * t;
          this.add(car, px, pz, Math.max(0, l0 + (lift - l0) * t), v);
        }
      }
    }
    if (car.n < POINTS) this.add(car, x, z, lift, v);
  }

  add(car, x, z, lift, v) {
    const n = car.n++;
    car.px[n] = x;
    car.pz[n] = z;
    car.py[n] = this.net.terrain.at(x, z) + (lift > 0.05 ? lift : 0);
    car.ps[n] = n ? car.ps[n - 1] + Math.hypot(x - car.px[n - 1], z - car.pz[n - 1]) : 0;
    car.pv[n] = v;
  }

  // Adds one piece of road to the path, with a round corner from the one before.
  // Gives the place on the path where the piece begins; car.bend is where its corner ends.
  append(car, e, d, lane) {
    const pts = this.net.lanePoints(e, d, this.net.offset(e, d, lane, car.bike), this.scratch);
    const v = SPEED[e.cls] * (e.flags & LINK ? 0.65 : 1);
    const first = Math.max(1, car.n - 5);
    let start = 0;
    let k = 0;
    if (car.n > 1) {
      let n = car.n;
      let b = n - 2;
      while (b > 0 && car.ps[n - 1] - car.ps[b] < 2.5) b--;
      let ax = car.px[n - 1] - car.px[b], az = car.pz[n - 1] - car.pz[b];
      let al = Math.hypot(ax, az) || 1;
      ax /= al;
      az /= al;
      let j = 3;
      while (j < pts.length - 3 && Math.hypot(pts[j] - pts[0], pts[j + 1] - pts[1]) < 2.5) j += 3;
      let bx = pts[j] - pts[0], bz = pts[j + 1] - pts[1];
      let bl = Math.hypot(bx, bz) || 1;
      bx /= bl;
      bz /= bl;
      const turn = angle(Math.atan2(az, ax), Math.atan2(bz, bx));
      const side = Math.abs(ax * (pts[1] - car.pz[n - 1]) - az * (pts[0] - car.px[n - 1]));
      const uturn = Math.abs(turn) > 2.6;
      let length = 0;
      for (let i = 3; i < pts.length; i += 3) length += Math.hypot(pts[i] - pts[i - 3], pts[i + 1] - pts[i - 2]);
      let t = uturn ? 6 : Math.abs(turn) > 0.1 ? (turn < 0 ? 6.5 : 9) * Math.tan(Math.min(Math.abs(turn), 2.2) / 2) : 0;
      if (!uturn) t = Math.max(t, side * 3.2, 1);
      t = Math.max(0, Math.min(t, 15, car.tail.e.length * 0.48, length * 0.48, car.ps[n - 1] - car.s - car.length / 2 - 0.5));

      // Cut the end of the path back by t.
      if (t > 0.05) {
        const target = car.ps[n - 1] - t;
        let i = n - 2;
        while (i > 0 && car.ps[i] > target) i--;
        const u = (target - car.ps[i]) / (car.ps[i + 1] - car.ps[i] || 1);
        const x = car.px[i] + (car.px[i + 1] - car.px[i]) * u, z = car.pz[i] + (car.pz[i + 1] - car.pz[i]) * u;
        const y = car.py[i] + (car.py[i + 1] - car.py[i]) * u;
        ax = car.px[i + 1] - car.px[i];
        az = car.pz[i + 1] - car.pz[i];
        al = Math.hypot(ax, az) || 1;
        ax /= al;
        az /= al;
        car.px[i + 1] = x;
        car.pz[i + 1] = z;
        car.py[i + 1] = y;
        car.ps[i + 1] = target;
        car.n = n = i + 2;
      }
      // The point t metres along the new piece.
      let left = t, lift = pts[2], qx = pts[0], qz = pts[1];
      for (k = 3; k < pts.length; k += 3) {
        const l = Math.hypot(pts[k] - pts[k - 3], pts[k + 1] - pts[k - 2]);
        if (l >= left && l > 0) {
          const u = left / l;
          qx = pts[k - 3] + (pts[k] - pts[k - 3]) * u;
          qz = pts[k - 2] + (pts[k + 1] - pts[k - 2]) * u;
          lift = pts[k - 1] + (pts[k + 2] - pts[k - 1]) * u;
          bx = (pts[k] - pts[k - 3]) / l;
          bz = (pts[k + 1] - pts[k - 2]) / l;
          break;
        }
        left -= l;
      }
      const x0 = car.px[n - 1], z0 = car.pz[n - 1];
      const l0 = car.py[n - 1] - this.net.terrain.at(x0, z0);
      const chord = Math.hypot(qx - x0, qz - z0);
      const reach = uturn ? Math.max(5, chord * 0.9) : chord * 0.39;
      const steps = Math.max(1, Math.ceil(Math.max(chord, uturn ? 12 : 0) / 1.6));
      const corner = Math.min(v, car.pv[n - 1], uturn ? 3 : v);
      for (let i = 1; i <= steps && car.n < POINTS; i++) {
        const u = i / steps, w = 1 - u;
        const x = w * w * w * x0 + 3 * w * w * u * (x0 + ax * reach) + 3 * w * u * u * (qx - bx * reach) + u * u * u * qx;
        const z = w * w * w * z0 + 3 * w * w * u * (z0 + az * reach) + 3 * w * u * u * (qz - bz * reach) + u * u * u * qz;
        this.push1(car, x, z, Math.max(0, l0 + (lift - l0) * u), corner);
      }
      start = car.ps[car.n - 1] - t;
      car.bend = car.ps[car.n - 1];
    } else this.push1(car, pts[0], pts[1], pts[2], v);
    for (k = Math.max(k, 3); k < pts.length; k += 3) this.push1(car, pts[k], pts[k + 1], pts[k + 2], v);
    this.curves(car, first);
    return start;
  }

  // Slower in bends: the sideways pull may not get too strong.
  curves(car, from) {
    const { px, pz, ps, pv, n } = car;
    for (let i = from; i < n - 1; i++) {
      let a = i - 1, b = i + 1;
      while (a > 0 && ps[i] - ps[a] < 3.5) a--;
      while (b < n - 1 && ps[b] - ps[i] < 3.5) b++;
      const turn = Math.abs(angle(Math.atan2(pz[i] - pz[a], px[i] - px[a]), Math.atan2(pz[b] - pz[i], px[b] - px[i])));
      if (turn < 0.05) continue;
      const bend = turn / Math.max(2, (ps[b] - ps[a]) / 2);
      pv[i] = Math.min(pv[i], Math.max(2.8, Math.sqrt(2.4 / bend)));
    }
  }

  // Where on the path is s? Fills out and returns the number of the point before.
  at(car, s, out, from = car.cursor) {
    const { ps, n } = car;
    let i = Math.min(from, n - 2);
    while (i < n - 2 && ps[i + 1] < s) i++;
    while (i > 0 && ps[i] > s) i--;
    const t = clamp((s - ps[i]) / (ps[i + 1] - ps[i] || 1), -1.5, 1);
    out.x = car.px[i] + (car.px[i + 1] - car.px[i]) * t;
    out.z = car.pz[i] + (car.pz[i + 1] - car.pz[i]) * t;
    out.y = car.py[i] + (car.py[i + 1] - car.py[i]) * clamp(t, 0, 1);
    return i;
  }

  // Sets the car's place and direction from its two axles on the path.
  place(car, ds) {
    const half = Math.max(0.6, car.wheelbase / 2);
    const { front, back } = this;
    car.cursor = this.at(car, car.s, front);
    this.at(car, car.s + half, front);
    this.at(car, car.s - half, back);
    const dx = front.x - back.x, dz = front.z - back.z;
    const turn = dx || dz ? Math.atan2(dz, dx) : car.turn;
    if (ds > 0.02) {
      const bend = angle(car.turn, turn) / ds;
      car.steer += (clamp(Math.atan(car.wheelbase * bend), -0.6, 0.6) - car.steer) * 0.35;
    }
    const pull = (Math.tan(car.steer) / car.wheelbase) * car.v * car.v; // sideways, positive to the right
    car.bank += ((car.bike ? clamp(Math.atan(pull / 9.8), -0.5, 0.5) : clamp(-pull * 0.006, -0.05, 0.05)) - car.bank) * 0.2;
    car.turn = turn;
    car.c = Math.cos(turn);
    car.sn = Math.sin(turn);
    car.x = (front.x + back.x) / 2;
    car.z = (front.z + back.z) / 2;
    car.y = (front.y + back.y) / 2;
    car.slope = Math.atan2(front.y - back.y, Math.hypot(dx, dz) || 1);
  }

  // ---------- gates at junctions ----------

  addGate(car, leg, before, bd, lane, sIn, sNode) {
    if (car.ng >= GATES) return;
    const node = bd > 0 ? before.b : before.a;
    if (!node.junction) return;
    const g = car.gates[(car.g0 + car.ng) % GATES];
    car.ng++;
    const end = car.ps[car.n - 1];
    g.car = car;
    g.node = node;
    g.j = node.junction;
    g.held = false;
    g.s0 = sIn - (bd > 0 ? before.stopB : before.stopA);
    // The gate also covers the corner, where lanes run together.
    g.s1 = Math.min(end - 0.5, Math.max(sNode + (leg.d > 0 ? leg.e.stopA : leg.e.stopB), car.bend + 1));
    if (g.s1 < g.s0 + 4) g.s1 = g.s0 + 4;
    g.from = before.id * 16 + lane + (bd > 0 ? 8 : 0);
    g.turn = leg.turn;
    g.rank = before.cls + (leg.turn > 0.6 ? 0.5 : 0) + (before.flags & LINK ? 0.3 : 0);
    g.n = 0;
    g.heading = 0;
    g.j.coming.push(g);
  }

  // The path through the junction, as points to compare with others.
  sample(car, g) {
    if (g.n) return;
    const step = Math.max(2, (g.s1 - g.s0) / (SAMPLES - 1));
    const p = this.probe;
    let i = car.cursor;
    for (let s = g.s0; g.n < SAMPLES; s += step) {
      i = this.at(car, Math.min(s, g.s1), p, i);
      g.xs[g.n] = p.x;
      g.zs[g.n] = p.z;
      g.ys[g.n] = p.y;
      g.n++;
      if (s >= g.s1) break;
    }
    g.step = step;
    g.heading = Math.atan2(g.zs[Math.min(2, g.n - 1)] - g.zs[0], g.xs[Math.min(2, g.n - 1)] - g.xs[0]);
  }

  // Do two ways through a junction touch? Parts the other car has left behind do not count.
  conflict(a, b) {
    if (a.from === b.from) return false; // one behind the other in the same lane
    this.sample(a.car, a);
    this.sample(b.car, b);
    const need = a.car.r + b.car.r + 0.3;
    const near = need * need;
    const done = Math.max(0, Math.floor((b.car.s - b.car.length - b.s0) / b.step));
    for (let j = done; j < b.n; j++) {
      const x = b.xs[j], z = b.zs[j], y = b.ys[j];
      for (let i = 0; i < a.n; i++) {
        const dx = a.xs[i] - x, dz = a.zs[i] - z;
        if (dx * dx + dz * dz < near && Math.abs(a.ys[i] - y) < 2.5) return true;
      }
    }
    return false;
  }

  green(j, g) {
    this.sample(g.car, g);
    return mayGo(j, g.heading, this.clock);
  }

  // For people on foot: the lights at a place where they want to cross, and whether they may, see roadnet.js.
  lightsAt(x, z, y) {
    return this.net.lightsAt(x, z, y);
  }

  mayCross(lights, need) {
    return mayCross(lights.j, lights.a, this.clock, need);
  }

  mayGo(car, g) {
    const j = g.j;
    const before = g.s0 - car.s - car.length / 2;
    // At a red light stop, unless it is too late to.
    if (j.signal && !this.green(j, g) && before > (car.v * car.v) / 9 - 0.5) return false;
    // Do not drive in when there is no room to drive out again.
    if (car.blocker && car.blockV < 1.5 && !car.blocker.person && car.gap < g.s1 - car.s + car.length / 2 + 0.5) return false;
    // One that is allowed in but stands there because this car is in its way cannot be waited for.
    const stuck = (h) => h.car.v < 0.3 && h.car.blocker === car;
    for (const h of j.holders) if (h.car !== car && !stuck(h) && this.conflict(g, h)) return false;
    // Somebody who has waited long goes before newcomers.
    const first = j.first;
    if (first && first.car !== car && !stuck(first) && first.car.waited > car.waited && this.conflict(g, first)) return false;
    if (car.waited > 8) return true;
    // Give way to cars that are about to come on a bigger road, and turning right to those coming the other way.
    for (const o of j.coming) {
      const other = o.car;
      if (other === car || o.held || other.gates[other.g0] !== o || other.v < 1.5 || o.rank >= g.rank) continue;
      if ((o.s0 - other.s - other.length / 2) / other.v > 3.2) continue;
      if (j.signal && !this.green(j, o)) continue;
      if (this.conflict(g, o)) return false;
    }
    return true;
  }

  grant(car, g) {
    g.held = true;
    const at = g.j.coming.indexOf(g);
    if (at >= 0) g.j.coming.splice(at, 1);
    g.j.holders.push(g);
    if (g.j.first?.car === car) g.j.first = null;
  }

  release(car) {
    const g = car.gates[car.g0];
    if (g.j) {
      const list = g.held ? g.j.holders : g.j.coming;
      const at = list.indexOf(g);
      if (at >= 0) list.splice(at, 1);
      if (g.j.first === g) g.j.first = null;
    }
    g.held = false;
    car.g0 = (car.g0 + 1) % GATES;
    car.ng--;
  }

  // Asks for the next junction. Gives the metres to the line to stop at, or Infinity.
  gate(car, dt) {
    while (car.ng && car.s - car.length / 2 > car.gates[car.g0].s1) this.release(car);
    if (!car.ng) return Infinity;
    // Junctions so close that the car would stick out into the one before are taken together.
    let g = car.gates[car.g0], k = 0;
    while (g.held && k + 1 < car.ng) {
      const next = car.gates[(car.g0 + k + 1) % GATES];
      if (next.s0 - g.s1 >= car.length + 3) return Infinity;
      g = next;
      k++;
    }
    if (g.held) return Infinity;
    const before = g.s0 - car.s - car.length / 2;
    if (before > (car.v * car.v) / 4.5 + 9) return Infinity;
    let chain = 1;
    while (k + chain < car.ng) {
      const a = car.gates[(car.g0 + k + chain - 1) % GATES], b = car.gates[(car.g0 + k + chain) % GATES];
      if (b.s0 - a.s1 >= car.length + 3 || b.s1 > car.ps[car.n - 1]) break;
      chain++;
    }
    let ok = car.creep > 0;
    if (!ok) {
      ok = true;
      for (let i = 0; i < chain && ok; i++) ok = this.mayGo(car, car.gates[(car.g0 + k + i) % GATES]);
    }
    if (ok) {
      for (let i = 0; i < chain; i++) this.grant(car, car.gates[(car.g0 + k + i) % GATES]);
      car.waited = 0;
      return Infinity;
    }
    if (car.v < 0.5 && before < 3) {
      car.waited += dt;
      if (car.waited > 6 && (!g.j.first || g.j.first.car.waited < car.waited) && (!g.j.signal || this.green(g.j, g))) g.j.first = g;
    }
    return Math.max(0, before);
  }

  // ---------- what is in the way ----------

  gather() {
    const { bodies, me } = this;
    const { player, passersby } = this.game;
    bodies.length = 0;
    for (const car of this.cars) bodies.push(car);
    for (const car of this.left) bodies.push(car);
    if (this.driven) bodies.push(this.driven);
    if (!this.game.mode) {
      me.x = player.x;
      me.y = player.y;
      me.z = player.z;
      bodies.push(me);
    }
    // People out walking, if the game has them: { x, y, z }.
    const others = passersby?.walkers;
    if (others) {
      for (let i = 0; i < others.length; i++) {
        const w = (this.walkers[i] ??= { r: 0.3, half: 0, v: 0, c: 1, sn: 0, turn: 0, id: -2 - i, person: true, blocker: null });
        w.x = others[i].x;
        w.y = others[i].y;
        w.z = others[i].z;
        bodies.push(w);
      }
    }
  }

  // Looks along the path for the first thing that would be hit.
  look(car) {
    let reach = clamp((car.v * car.v) / 5 + 16, 22, 90);
    if (car.ng) {
      const g = car.gates[car.g0];
      if (!g.held && g.s0 - car.s < (car.v * car.v) / 4.5 + 12) reach = clamp(g.s1 - car.s + car.length + 3, reach, 100);
    }
    car.blocker = null;
    car.gap = Infinity;
    car.blockV = 0;
    // Who is near enough to matter at all?
    const { bodies, close } = this;
    let count = 0;
    for (let b = 0; b < bodies.length; b++) {
      const o = bodies[b];
      const ox = o.x - car.x, oz = o.z - car.z;
      const limit = reach + o.half + 4;
      if (ox > limit || ox < -limit || oz > limit || oz < -limit || o === car) continue;
      // Behind the car.
      if (ox * car.c + oz * car.sn < -o.half - 0.5) continue;
      // Two that are both in each other's way: the older one goes.
      if (o.blocker === car && car.id < o.id) continue;
      if (car.creep > 0 && !o.person) continue;
      close[count++] = o;
    }
    if (!count) return;

    const { sx, sz, sy } = this;
    const start = Math.max(0, car.length / 2 - car.r);
    let first = Math.min(sx.length, Math.ceil((reach - start) / STEP) + 1);
    const p = this.probe;
    let i = car.cursor, made = 0;
    for (let b = 0; b < count; b++) {
      const o = close[b];
      // At an angle the corners of the two stick out, so a little more room is needed.
      const need = car.r + o.r + (o.person ? 0.35 : 0.12 + 0.35 * Math.min(1, 3 * Math.abs(o.sn * car.c - o.c * car.sn)));
      const near = need * need;
      // Side by side and coming closer, as where two roads run together: the one behind waits.
      const same = o.c * car.c + o.sn * car.sn;
      if (same > 0.7 && same < 0.997 && !o.parked) {
        const u = (o.x - car.x) * car.c + (o.z - car.z) * car.sn, v = (o.z - car.z) * car.c - (o.x - car.x) * car.sn;
        const closing = (o.sn * car.c - o.c * car.sn) * v < 0 || (car.sn * o.c - car.c * o.sn) * -v < 0;
        if (closing && u > 0.3 && u < (car.length + o.length) / 2 + 1 && Math.abs(v) < need + 0.5) {
          first = 0;
          car.blocker = o;
          car.gap = Math.max(0, u - (car.length + o.length) / 2);
          car.blockV = o.v;
          continue;
        }
      }
      const hx = o.c * o.half, hz = o.sn * o.half, len2 = 4 * (hx * hx + hz * hz);
      const far = Math.hypot(o.x - car.x, o.z - car.z) - o.half - need - start;
      for (let k = Math.max(0, Math.floor(far / STEP)); k < first; k++) {
        // The places along the path are worked out only as far as they are needed.
        for (; made <= k; made++) {
          i = this.at(car, car.s + start + made * STEP, p, i);
          sx[made] = p.x;
          sz[made] = p.z;
          sy[made] = p.y;
        }
        const ax = sx[k] - (o.x - hx), az = sz[k] - (o.z - hz);
        const t = len2 ? clamp((ax * 2 * hx + az * 2 * hz) / len2, 0, 1) : 0;
        const dx = ax - 2 * hx * t, dz = az - 2 * hz * t;
        if (dx * dx + dz * dz >= near || Math.abs(o.y - sy[k]) > 2.5) continue;
        // Right at the start only what is in front counts, not what stands alongside.
        if (k === 0 && (o.x - car.x) * car.c + (o.z - car.z) * car.sn < 0) continue;
        first = k;
        car.blocker = o;
        car.gap = k * STEP;
        car.blockV = o.v * Math.max(0, o.c * car.c + o.sn * car.sn);
        break;
      }
    }
  }

  // ---------- driving ----------

  // The speed to aim for: the road's, less before bends.
  wish(car) {
    const { ps, pv, n } = car;
    let best = pv[car.cursor] * pv[car.cursor];
    for (let i = car.cursor + 1; i < n; i++) {
      const d = ps[i] - car.s;
      if (d > 75) break;
      const v = pv[i] * pv[i] + 4 * Math.max(0, d - car.length / 2);
      if (v < best) best = v;
    }
    return Math.sqrt(best) * car.factor * (car.heavy ? 0.88 : 1);
  }

  step(dt) {
    this.gather();
    const { player, camera } = this.game;
    const eye = camera?.position ?? player;
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const car = this.cars[i];
      this.extend(car);
      this.look(car);
      const stop = this.gate(car, dt);
      const end = car.ps[car.n - 1] - car.s - car.length / 2;
      const { a, b, t } = car.style;
      const want = Math.max(1, this.wish(car));
      const share = car.v / want;
      let acc = Math.max(-3.5, a * (1 - share * share * share * share));
      // The car in front, and lines to stop at (the Intelligent Driver Model).
      let back = 0;
      if (car.gap < Infinity) {
        const s = 1.8 + Math.max(0, car.v * t + (car.v * (car.v - car.blockV)) / (2 * Math.sqrt(a * b)));
        back = Math.min(back, -a * (s / Math.max(0.3, car.gap)) ** 2);
      }
      const line = Math.min(stop, end);
      if (line < Infinity) {
        const s = 0.7 + Math.max(0, car.v * 0.4 + (car.v * car.v) / (2 * Math.sqrt(a * b)));
        back = Math.min(back, -a * (s / Math.max(0.3, line + 0.3)) ** 2);
      }
      acc = Math.max(-9, acc + back);
      if (car.taken) acc = -14;
      if (car.hit > 0) {
        car.hit -= dt;
        acc = -9;
      }
      let v = Math.max(0, car.v + acc * dt);
      let ds = v * dt;
      if (car.gap < Infinity) ds = Math.min(ds, Math.max(0, car.gap - 0.35));
      if (line < Infinity) ds = Math.min(ds, Math.max(0, line));
      if (ds < v * dt) v = ds / dt;
      car.acc = acc;
      car.v = v;
      car.s += ds;
      car.roll += ds / car.radius;
      if (car.creep > 0) {
        car.creep -= dt;
        car.v = Math.min(car.v, 2.5);
      }
      this.place(car, ds);
      this.signals(car, dt);
      this.stuck(car, dt, stop, eye);
    }
  }

  signals(car, dt) {
    let signal = 0;
    for (let k = 0; k < car.ng; k++) {
      const g = car.gates[(car.g0 + k) % GATES];
      if (car.s < g.s0 - 40) break;
      if (Math.abs(g.turn) > 0.6 && car.s < g.s1) {
        signal = g.turn > 0 ? 1 : -1;
        break;
      }
    }
    car.signal = signal;
    car.brake = car.acc < -1.1 || car.v < 0.4 ? 1 : 0;
    car.dip += (clamp(-car.acc * 0.004, -0.012, 0.03) * (car.bike || car.v < 0.1 ? 0 : 1) - car.dip) * Math.min(1, dt * 6);
  }

  // Takes away cars that are far or lost, and gets jams moving.
  stuck(car, dt, stop, eye) {
    const { player } = this.game;
    if (car.v < 0.4) {
      const g = stop < 4 ? car.gates[car.g0] : null;
      if (g?.j?.signal && !this.green(g.j, g)) car.red += dt;
      else car.still += dt;
    } else car.still = car.red = 0;

    // Waiting for the player: now and then a short honk.
    car.honk = car.blocker === this.me && car.v < 0.5 ? car.honk + dt : 0;
    if (car.honk > 2.5 && this.sinceHonk > 12 && Math.hypot(car.x - player.x, car.z - player.z) < 25) {
      this.game.sound?.play('horn', 0.4);
      this.sinceHonk = 0;
      car.honk = -6;
    }

    const far = Math.hypot(car.x - player.x, car.z - player.z) > FAR;
    const ended = car.ps[car.n - 1] - car.s - car.length / 2 < 1 && car.v < 0.5;
    if (car === this.waitingFor) return;
    if (car.taken) car.taken = false;
    if (far || ((ended || car.still > 12) && !this.seen(car.x, car.z)) || (ended && car.still > 6) || car.still > 55) return this.remove(car);
    // Stuck in full view: squeeze past after a while, slowly.
    if (car.still > 30 && car.creep <= 0 && !car.blocker?.person) {
      car.creep = 5;
      car.still = 20;
    }
  }

  // ---------- the player ----------

  // Every car near a point, moving or standing: fn(car).
  each(x, z, r, fn) {
    for (const car of this.cars) if (Math.abs(car.x - x) < r + 7 && Math.abs(car.z - z) < r + 7) fn(car);
    for (const car of this.left) if (Math.abs(car.x - x) < r + 7 && Math.abs(car.z - z) < r + 7) fn(car);
    const i1 = Math.floor((x + r + 7) / 20), j1 = Math.floor((z + r + 7) / 20);
    for (let i = Math.floor((x - r - 7) / 20); i <= i1; i++) {
      for (let j = Math.floor((z - r - 7) / 20); j <= j1; j++) {
        const list = this.slots.get(i * 100003 + j);
        if (list) for (const car of list) fn(car);
      }
    }
  }

  // The closest car whose body is within r of the point, or null.
  near(x, z, r, y = null) {
    let best = null, least = r;
    this.each(x, z, r, (car) => {
      if (y !== null && Math.abs(car.y - y) > 2) return;
      const dx = x - car.x, dz = z - car.z;
      const u = Math.max(0, Math.abs(dx * car.c + dz * car.sn) - car.length / 2);
      const v = Math.max(0, Math.abs(dz * car.c - dx * car.sn) - car.width / 2);
      const d = Math.hypot(u, v);
      if (d <= least) {
        least = d;
        best = car;
      }
    });
    return best;
  }

  // Moves a person (a circle of radius r) out of all cars. Gives { x, z, hit }.
  push(x, z, r, y = null) {
    let hit = false;
    this.each(x, z, r, (car) => {
      if (y !== null && Math.abs(car.y - y) > 1.8) return;
      const dx = x - car.x, dz = z - car.z;
      let u = dx * car.c + dz * car.sn, v = dz * car.c - dx * car.sn;
      const a = car.length / 2 + r, b = car.width / 2 + r;
      if (Math.abs(u) >= a || Math.abs(v) >= b) return;
      // Out on the closest side.
      if (a - Math.abs(u) < b - Math.abs(v)) u = a * (Math.sign(u) || 1);
      else v = b * (Math.sign(v) || 1);
      x = car.x + u * car.c - v * car.sn;
      z = car.z + u * car.sn + v * car.c;
      hit = true;
    });
    return { x, z, hit };
  }

  offer() {
    const { game } = this;
    const { player } = game;
    const wait = this.waitingFor;
    if (wait && wait.v < 0.3) {
      this.waitingFor = null;
      if (!game.mode) this.enter(wait);
    }
    if (game.mode || game.busy || game.world.underground || this.waitingFor) return;
    this.offered = this.near(player.x, player.z, 4, player.y);
    if (this.offered) game.hint?.('car', 'Drive', this.takeOffered);
  }

  // Get into a car. A moving one first stops.
  take(car) {
    if (this.game.mode) return;
    if (car.parked || car.v < 0.6) return this.enter(car);
    car.taken = true;
    this.waitingFor = car;
  }

  enter(car) {
    car.owner = this;
    this.game.mode = new Drive(this.game, car);
  }

  // The player has got in: the car no longer belongs to the traffic.
  claim(car) {
    const at = this.left.indexOf(car);
    if (at >= 0) this.left.splice(at, 1);
    else if (car.parked) {
      this.takenSlots.add(car.key);
      this.dropSlot(car);
      this.shownAt = null;
    } else this.remove(car);
  }

  // The player has got out: the car stays where it is.
  leftCar({ x, y, z, turn, slope, model, color, plate }) {
    const m = MODELS[model];
    this.left.push({
      x, y, z, turn, slope, model, color, plate, length: m.length, width: m.width, r: m.width / 2, half: Math.max(0, m.length / 2 - m.width / 2),
      v: 0, c: Math.cos(turn), sn: Math.sin(turn), parked: true, owner: this, id: -1000 - this.nextId++, blocker: null,
    });
    if (this.left.length > 6) this.left.shift();
  }

  // ---------- drawing ----------

  // Which of the parked cars are close enough to be drawn. Looked up again after a few metres.
  findShown() {
    const { player } = this.game;
    if (this.shownAt && Math.hypot(player.x - this.shownAt.x, player.z - this.shownAt.z) < 8) return;
    this.shownAt = { x: player.x, z: player.z };
    this.shown.length = 0;
    this.each(player.x, player.z, PARKED_SEEN, (car) => {
      if (!car.key) return;
      car.away = Math.hypot(car.x - player.x, car.z - player.z);
      if (car.away < PARKED_SEEN) this.shown.push(car);
    });
    this.shown.sort((a, b) => a.away - b.away);
    if (this.shown.length > this.parkedMax) this.shown.length = this.parkedMax;
  }

  draw() {
    const { fleet, opt, game } = this;
    if (!fleet) return;
    this.findShown();
    this.posts?.update(game.player.x, game.player.z, this.clock);
    fleet.group && (fleet.group.visible = !game.world.underground);
    const h = game.hours;
    const lights = clamp(h < 12 ? (7.2 - h) * 3 : (h - 18.8) * 3, 0, 1);
    opt.lights = lights;
    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      opt.color = car.color;
      opt.steer = car.steer;
      opt.roll = car.roll;
      opt.brake = car.brake;
      opt.signal = car.signal;
      opt.bank = car.bank;
      opt.dip = car.dip;
      opt.plate = car.plate;
      opt.driver = true;
      fleet.add(car.model, car.x, car.y, car.z, car.turn, car.slope, opt);
    }
    opt.steer = opt.roll = opt.brake = opt.signal = opt.bank = opt.dip = opt.lights = 0;
    opt.driver = false;
    this.driven?.draw(fleet, lights);
    opt.steer = opt.roll = opt.brake = opt.signal = opt.bank = opt.dip = opt.lights = 0;
    opt.driver = false;
    for (let i = 0; i < this.left.length; i++) this.standing(this.left[i]);
    for (let i = 0; i < this.shown.length; i++) this.standing(this.shown[i]);
    fleet.show(game.camera);
  }

  standing(car) {
    const { opt } = this;
    opt.color = car.color;
    opt.plate = car.plate;
    this.fleet.add(car.model, car.x, car.y, car.z, car.turn, car.slope, opt);
  }
}

const cellOf = (x, z) => Math.floor(x / 20) * 100003 + Math.floor(z / 20);
