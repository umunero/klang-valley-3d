// The cars in the jams: they stand and crawl on the 22 roads that are jammed most, and only there. How bad it is at this minute says the simulated
// day of src/roads/day.js, the same as on the map in the tab "Traffic". This file decides where there are cars, and draws them. How they drive stands
// in jamflow.js, on which lanes in lanes.js.

import { TILE } from '../../shared/geo.js';
import { clamp, smooth } from '../core/math.js';
import { extra, placeOf, slowness, weightOf } from '../roads/day.js';
import { ROADS } from '../roads/lists.js';
import { tilesNear } from '../roads/streets.js';
import { MODEL_IDS, carShape } from './carshapes.js';
import { Fleet } from './fleet.js';
import { Flow, setPace } from './jamflow.js';
import { Lanes } from './lanes.js';

// What drives there, the most important first: weak devices only draw the first ones. The number says how common it is. Mostly Perodua and Proton, as on
// the real roads, but the numbers are a guess.
const KINDS = [
  ['myvi', 14], ['saga', 9], ['axia', 9], ['suv', 10], ['bezza', 8], ['lorry', 1.2], ['sedan', 8], ['mpv', 6], ['pickup', 5], ['bus', 1.5], ['viva', 4], ['wira', 3],
  ['hatch', 5], ['waja', 2.5], ['kancil', 2], ['gen2', 1.5], ['inspira', 1.5], ['kenari', 1.5], ['taxi', 1.5], ['savvy', 1], ['neo', 1], ['rusa', 0.8], ['arena', 0.5],
];
const BIKES = [['bike', 7], ['delivery', 3]];
const SHARE = 0.45; // cars in a jam are many: so much of the distance of settings.js they have all their details
const NEAREST = 70; // metres: so far there are always cars, however many that are
const EDGE = 32; // metres at the end of the reach where the cars come out of the road, or go down into it
const MORE = 1.3; // for a moment there may be so many times as many cars as wanted
export const FETCH = 160; // metres further than that the lanes of the roads are kept ready
const LOOK = 0.4; // seconds between two looks at which pieces of road are near
const AFTER = 0.55; // behind the end of a road of our list the jam is so much weaker
const HONK = 2.5, QUIET = 12; // seconds that somebody waits for the player before honking, and until the next one does

const drawn = (quality) => KINDS.slice(0, quality.jamKinds).concat(BIKES.slice(0, quality.plain ? 1 : 2));

// The shapes that a Jam needs, made by a shop, see src/workshop/cars.js. From far away many kinds look the same on weak devices, see fleet.js.
export function jamShapes(shop, quality) {
  const kinds = new Set(drawn(quality).map(([id]) => id)), far = new Set([...kinds].map((id) => MODEL_IDS[Fleet.looks(id, quality.plain)]));
  const wanted = (id, lod) => (lod === 2 ? far.has(id) : kinds.has(id) && (lod === 1 || !quality.plain));
  return Promise.all(MODEL_IDS.flatMap((id) => [0, 1, 2].map((lod) => (wanted(id, lod) ? shop.make('car', { id, lod }, carShape) : {}))));
}

export class Jam {
  // streets: see readStreets() in src/roads/streets.js. shapes: see jamShapes().
  constructor(game, { streets, shapes, seed = 1 }) {
    const { quality } = game, kinds = drawn(quality);
    this.game = game;
    this.streets = streets;
    this.roads = streets.roads.map(({ id, long }) => {
      const road = ROADS.find((r) => r.id === id);
      return { road, long, weight: weightOf(road) };
    });
    this.lanes = new Lanes((key) => !streets.tiles.has(key) || this.lanes.tiles.has(key));
    this.flow = new Flow(this.lanes, { kinds: kinds.filter(([id]) => !BIKES.some((b) => b[0] === id)), bikes: kinds.filter(([id]) => BIKES.some((b) => b[0] === id)), seed });
    this.max = Math.ceil(quality.jam * MORE) + 8;
    const near = { shadows: quality.shadows, plain: quality.plain, inside: quality.plain ? 0 : quality.inside * SHARE, shape: quality.shape * SHARE };
    this.fleet = new Fleet(game.world.surface, near, shapes, this.max);
    this.fleet.group.visible = false;
    this.asked = new Set(); // tiles whose lanes are being worked out
    this.reach = 0; // metres around the player with cars
    this.fresh = false; // are there new lanes since the last look?
    this.bins = new Float32Array(Math.ceil(quality.jamFar / 20));
    this.past = Infinity; // seconds since the last look around
    this.loud = 0; // how much of them one hears, 0 to 1
    this.passing = { side: 1, away: 0, speed: 0 }; // see coming()
    this.at = { x: NaN, z: NaN, time: NaN }; // where and when that was
    this.sinceHonk = 0;
    this.opt = { color: 0, plate: 0, steer: 0, roll: 0, brake: 0, signal: 0, lights: 0, bank: 0, dip: 0, driver: true };
    this.front = { x: 0, y: 0, z: 0 };
    this.back = { x: 0, y: 0, z: 0 };
    this.found = { s: 0, off: 0, y: 0 };
    this.away = (p) => p.away < this.reach + (p.active ? 60 : 30);
  }

  // How many of them there are on the road.
  get count() {
    return this.flow.count;
  }

  update(dt) {
    const { game, flow } = this, { player, world, quality } = game, { x, z } = player, { at } = this;
    this.past += dt;
    this.sinceHonk += dt;
    if (world.underground || !quality.jam) {
      if (flow.count) flow.clear();
      this.past = Infinity;
      this.loud = 0;
      return;
    }
    if (game.ui?.covers) return; // nobody sees them
    // Somebody was brought to another place, or the clock was changed: there everything is as if the cars had been there for long.
    const jumped = Math.hypot(x - at.x, z - at.z) > 150, late = Math.abs(((game.time - at.time + 2160) % 1440) - 720) > 10;
    if (jumped || late) flow.clear();
    if (jumped || late || this.past > LOOK || Math.hypot(x - at.x, z - at.z) > 12) this.look();
    at.time = game.time;
    if (!flow.order.length) return;
    this.stand();
    for (let left = Math.min(dt, 0.2); left > 0.001; ) {
      const step = left > 0.07 ? Math.min(0.05, left) : left;
      flow.step(step);
      left -= step;
    }
    this.honk();
  }

  // Which pieces of road are near, how bad the jam is there now, and how far there can be cars.
  look() {
    const { game, lanes, flow, bins } = this, { player: { x, z }, quality, time } = game, more = extra(time);
    this.at.x = x;
    this.at.z = z;
    this.past = 0;
    this.fetch(x, z);
    bins.fill(0);
    let on = 0;
    for (const p of lanes.list) {
      p.away = Math.max(0, Math.hypot(p.x - x, p.z - z) - p.r);
      if (p.away > quality.jamFar + 60) continue;
      const { road, long, weight } = this.roads[p.road];
      if (!p.place) p.place = placeOf(road, long, p.x, p.z) * (p.beyond ? AFTER : 1);
      setPace(p, slowness(time, weight, p.place, more));
      for (let k = on = 0; k < p.lanes; k++) on += p.open(k);
      bins[Math.min(bins.length - 1, Math.floor((p.away + p.r * 0.7) / 20))] += (p.length * on) / p.space;
    }
    let far = 0, sum = 0;
    for (const { cars, away, active } of lanes.list) if (active) sum += (cars.length * 0.16) / (1 + (away / 28) ** 2);
    this.loud = 1 - Math.exp(-0.62 * sum);
    for (let i = 0, cars = 0; i < bins.length && (cars += bins[i]) <= quality.jam; i++) far = (i + 1) * 20;
    const goal = clamp(far, NEAREST, quality.jamFar);
    this.reach = flow.count && !this.fresh ? this.reach + clamp(goal - this.reach, -25, 12) : goal; // while somebody looks it changes slowly
    this.fresh = false;
    flow.most = Math.min(this.max, quality.jam * MORE);
    flow.wake(this.away);
  }

  // Asks for the lanes of the tiles around. Cars without a street under them would look strange, so only where there is one by now.
  fetch(x, z) {
    const { lanes, streets, asked, game: { world, quality } } = this, far = quality.jamFar + FETCH;
    for (const [key, tx, tz] of tilesNear(streets, x, z, far)) {
      if (asked.has(key) || lanes.tiles.has(key) || !world.tiles.has(key)) continue;
      asked.add(key);
      world.jamPieces(tx, tz, streets.tiles.get(key)).then((jams) => {
        asked.delete(key);
        if (jams === undefined) return;
        lanes.add(key, jams);
        this.fresh = true;
        this.past = Infinity;
      });
    }
    for (const key of lanes.tiles.keys()) {
      const [tx, tz] = key.split('_').map(Number);
      if (Math.hypot((tx + 0.5) * TILE - x, (tz + 0.5) * TILE - z) > far + TILE * 1.6) lanes.remove(key);
    }
  }

  // Where the player stands on the road: there the cars stop.
  stand() {
    const { found, flow: { order }, game: { player, mode } } = this;
    for (let i = 0; i < order.length; i++) {
      const p = order[i];
      const here = !mode && Math.abs(player.x - p.x) < p.r + 1 && Math.abs(player.z - p.z) < p.r + 1 && p.find(player.x, player.z, found) && Math.abs(found.y - player.y) < 2.5;
      p.body = here ? found.s : NaN;
      p.bodyOff = here ? found.off : 0;
    }
  }

  // Somebody waits for the player: now and then a short honk.
  honk() {
    if (this.sinceHonk < QUIET) return;
    const { order } = this.flow;
    for (let i = 0; i < order.length; i++) {
      if (Number.isNaN(order[i].body)) continue;
      for (const c of order[i].cars) {
        if (c.waited < HONK) continue;
        this.game.sound?.play('horn', 0.4);
        this.sinceHonk = 0;
        return;
      }
    }
  }

  // A motorbike that rides past the player in a moment, each of them once. For its sound. Gives null if there is none.
  coming(yaw) {
    const { passing, flow: { order }, game: { player } } = this;
    for (let i = 0; i < order.length; i++) {
      if (order[i].away > 25) continue;
      for (const c of order[i].cars) {
        if (!c.kind.leans || c.heard === c.id || c.v < 3 || Math.abs(c.y - player.y) > 8) continue;
        const dx = player.x - c.x, dz = player.z - c.z, cos = Math.cos(c.turn), sin = Math.sin(c.turn), ahead = dx * cos + dz * sin, away = Math.abs(dz * cos - dx * sin);
        if (ahead < 0 || ahead > c.v * 2.2 || away > 25) continue;
        c.heard = c.id;
        passing.away = Math.max(away, 7);
        passing.speed = c.v;
        passing.side = cos * Math.cos(yaw) - sin * Math.sin(yaw) < 0 ? -1 : 1; // to which side it leaves
        return passing;
      }
    }
    return null;
  }

  // Keeps somebody out of the cars. x, z: where they want to go, r: how wide they are, y: how high they stand.
  push(x, z, r, y) {
    const { order } = this.flow;
    let hit = false;
    for (let i = 0; i < order.length; i++) {
      const p = order[i];
      if (Math.abs(x - p.x) > p.r + 8 || Math.abs(z - p.z) > p.r + 8) continue;
      for (let j = 0; j < p.cars.length; j++) {
        const c = p.cars[j], dx = x - c.x, dz = z - c.z;
        if (Math.abs(dx) > 8 || Math.abs(dz) > 8 || Math.abs(c.y - y) > 1.8) continue;
        const cos = Math.cos(c.turn), sin = Math.sin(c.turn), a = c.kind.length / 2 + r, b = c.kind.width / 2 + r;
        let u = dx * cos + dz * sin, v = dz * cos - dx * sin;
        if (Math.abs(u) >= a || Math.abs(v) >= b) continue;
        // Out on the closest side.
        if (a - Math.abs(u) < b - Math.abs(v)) u = a * (Math.sign(u) || 1);
        else v = b * (Math.sign(v) || 1);
        x = c.x + u * cos - v * sin;
        z = c.z + u * sin + v * cos;
        hit = true;
      }
    }
    return { x, z, hit };
  }

  // Once for every picture, when it is known where the camera is.
  draw(dt) {
    const { fleet, flow: { order }, opt, game } = this, h = game.hours;
    if (game.ui?.covers) return;
    if (!order.length) return void (fleet.group.visible = false);
    fleet.group.visible = true;
    opt.lights = clamp(h < 12 ? (7.2 - h) * 3 : (h - 18.8) * 3, 0, 1);
    for (let i = 0; i < order.length; i++) {
      const p = order[i];
      for (let j = 0; j < p.cars.length; j++) this.put(p, p.cars[j], dt);
    }
    fleet.show(game.camera);
  }

  // The place of an axle, s metres from the start of a piece: less than 0 is on the one before. Gives the piece where it is.
  spot(p, c, s, out) {
    const on = s < 0 && c.prev ? c.prev : p;
    on.at(on === p ? s : s + on.length, c.off, out);
    return on;
  }

  // The front wheels follow the lane, and the back ones follow the front ones.
  put(p, c, dt) {
    const { front, back, opt, game: { player } } = this, { kind } = c, { wheelbase } = kind, s = c.s - kind.length / 2 + kind.front;
    const on = this.spot(p, c, s, front);
    let left = 0; // of the step at the last joint
    this.spot(p, c, s - wheelbase, back);
    if (c.shown !== c.id) {
      const l = Math.hypot(front.x - back.x, front.z - back.z) / wheelbase || 1;
      c.shown = c.id;
      c.fx = front.x;
      c.fz = front.z;
      c.bx = front.x - (front.x - back.x) / l;
      c.bz = front.z - (front.z - back.z) / l;
      c.jx = c.jy = c.jz = c.steer = c.dip = 0;
      c.jaunt = c.round = 1;
      c.road = on;
      c.slope = Math.atan2(front.y - back.y, wheelbase);
    } else {
      const step = c.v * dt;
      // Where two pieces of road meet at an angle, the lanes do not fit exactly. So the way from one to the other is made round.
      if (c.road !== on) {
        c.road = on;
        const l = Math.hypot(front.x - back.x, front.z - back.z) || 1;
        c.jx = c.fx + ((front.x - back.x) / l) * step - front.x;
        c.jz = c.fz + ((front.z - back.z) / l) * step - front.z;
        c.jy = c.fy - front.y;
        if (Math.abs(c.jx) + Math.abs(c.jz) > 9) c.jx = c.jy = c.jz = 0;
        c.jaunt = 0;
        c.round = 5 + 5 * Math.hypot(c.jx, c.jz);
      }
      c.jaunt += step;
      left = 1 - smooth(0, c.round, c.jaunt);
      front.x += c.jx * left;
      front.z += c.jz * left;
      const mx = front.x - c.fx, mz = front.z - c.fz;
      c.fx = front.x;
      c.fz = front.z;
      const dx = c.fx - c.bx, dz = c.fz - c.bz, l = Math.hypot(dx, dz) || 1;
      c.bx = c.fx - (dx / l) * wheelbase;
      c.bz = c.fz - (dz / l) * wheelbase;
      if (step > 0.004) {
        const turn = Math.atan2(dz, dx), to = Math.atan2(mz, mx) - turn;
        c.steer += (clamp(Math.atan2(Math.sin(to), Math.cos(to)), -0.6, 0.6) - c.steer) * Math.min(1, step * 1.2);
      }
      c.dip += (clamp(c.a * -0.008, -0.012, 0.022) - c.dip) * Math.min(1, dt * 5);
      c.slope += (Math.atan2(front.y - back.y, wheelbase) - c.slope) * Math.min(1, step * 0.8);
    }
    c.fy = front.y + c.jy * left;
    const dx = (c.fx - c.bx) / wheelbase, dz = (c.fz - c.bz) / wheelbase, mid = -kind.rear;
    c.x = c.bx + dx * mid;
    c.y = (front.y + back.y) / 2 + c.jy * left + c.slope * (mid - wheelbase / 2);
    c.z = c.bz + dz * mid;
    c.turn = Math.atan2(dz, dx);
    const far = Math.hypot(c.x - player.x, c.z - player.z) - this.reach + EDGE, deep = Flow.deep(p, c.s - kind.length / 2), low = Math.max(far / EDGE, deep * deep);
    if (low >= 1) return;
    const under = kind.height + 0.15;
    opt.color = c.color;
    opt.plate = c.plate;
    opt.steer = c.steer;
    opt.roll = c.way / kind.radius;
    opt.brake = c.brake;
    opt.signal = c.signal;
    opt.dip = c.dip;
    opt.bank = kind.leans ? clamp(c.slide * -0.12, -0.2, 0.2) : 0;
    this.fleet.add(kind.id, c.x, low > 0 ? c.y - low * under : c.y, c.z, c.turn, c.slope + (deep > 0 ? Flow.dive(p, c.s) * 2 * deep * under : 0), opt);
  }

  dispose() {
    this.flow.clear();
    this.fleet.dispose();
  }
}
