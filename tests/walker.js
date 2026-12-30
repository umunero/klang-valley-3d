// Somebody who walks through two joined stations with the real walls, floors and stairs: led by the guide, or by nothing but the
// signs. walkerOf(place) makes one for a place from joined() in place.js, the names at the end are those of Masjid Jamek.

import assert from 'node:assert/strict';
import { FLOOR, toWorld } from '../shared/station.js';
import { Game } from '../src/game.js';
import { Marker } from '../src/life/marker.js';
import { Player } from '../src/life/player.js';
import { Guide } from '../src/transit/guide.js';
import { Planner } from '../src/transit/planner.js';
import { Trains } from '../src/transit/trains.js';
import { Travel } from '../src/transit/travel.js';
import * as jamek from './jamek.js';
import { by, line, network, planner, stations, stop, terrain, world } from './place.js';

// Is a train with open doors at a platform edge?
export const standing = (edge) => {
  for (const q of edge.stops) {
    for (let k = 0; k < q.line.count; k++) {
      const t = network.train(q.line, k, {});
      if (t.stop === q && t.doors > 0.6) return { line: q.line, stop: q, k, doors: t.doors };
    }
  }
  return null;
};

// Is that a place in the rooms below the street, on a way on foot between two stations?
function isBelow({ passages }, x, y, z) {
  for (const passage of new Set(passages.values())) {
    const part = passage.part(x, y, z);
    if (part) return y < (part.top ?? (part.deep ? Infinity : -Infinity));
  }
  return false;
}

// The real Travel with a player and a guide, but without pictures. dark: how often the screen went dark, asked: the
// menus that came up, answers: what is chosen there, one after the other. Without an answer nothing is chosen.
// city: another one than that of place.js.
export function play({ x, y, z }, answers = [], { planner: plan, ...city } = PLACE) {
  const player = Object.create(Player.prototype);
  Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  player.place(x, y, z);
  const game = {
    player, ...city, dark: 0, asked: [], hints: [], busy: false, mode: null,
    follow: { now: 2, first: false }, sky: { dome: {} }, peopleMaterials: { light: { value: 0 } },
    trains: { standing, near: () => false, car: Trains.prototype.car }, hint: Game.prototype.hint,
    fade(change) { this.dark++; change(); return Promise.resolve(); },
    choose(title, options) { this.asked.push({ title, options }); return Promise.resolve(answers.shift() ?? -1); },
  };
  game.travel = new Travel(game);
  game.guide = new Guide(game, plan);
  // As they come out of a train, in the light of that place.
  const under = isBelow(city.stations, x, y, z);
  city.world.underground = under;
  game.travel.inside = under ? 1 : 0;
  return game;
}

// The parts of a route that lead out of a station, or in to a train at one of its platforms.
export function legsOf(s, exit, platform, out) {
  const { st } = s, e = s.exits[exit], stop = s.edges.find((q) => q.platform === platform && q.stops.length)?.stops[0];
  const mid = { x: st.x, z: st.z, name: st.name, station: st.id }, spot = { ...mid, x: e.sx, z: e.sz, exit };
  const shop = { x: e.sx + Math.cos(e.out) * 40, z: e.sz + Math.sin(e.out) * 40, name: 'a shop' }, walk = { kind: 'walk', seconds: 60, metres: 60 };
  if (out) return { from: mid, to: shop, end: shop, legs: [{ ...walk, part: 'out', from: mid, to: spot }, { ...walk, part: 'street', from: spot, to: shop }] };
  const train = { line: stop.line.index, d: stop.d, towards: '' };
  return { from: shop, to: mid, end: mid, legs: [{ ...walk, part: 'in', from: spot, to: mid }, { ...train, kind: 'wait', seconds: 60, station: st.id }, { ...train, kind: 'ride', seconds: 60, stations: [st.id, st.id] }] };
}

// Somebody who does what the guide says in a station made by built.js, until done(game) holds: straight to each point it shows.
// They only step aside for what is as small as a bench or a board. Gives the parts of the route they came through, and how often the guide went back to an earlier point.
// more: what else the game has from the beginning.
export function led(s, route, from, done, more = {}) {
  const { network } = s.all, game = play(from, [], { world: s.world, terrain, stations: s.all, network, planner: new Planner(network), ...more }), { guide, player, travel } = game, legs = [];
  s.world.underground = false;
  travel.update(1 / 30); // the game knows where they are
  guide.start(route);
  const shown = new Set();
  let best = Infinity, still = 0, back = 0, last = null, aside = null, step = null;
  for (let n = 0; n < 9000; n++) {
    // In the order of the game: where they are, their step, then the guide.
    travel.update(1 / 30);
    step?.();
    guide.update(1 / 30);
    if (done(game)) return { legs: legs.join(' '), back };
    const { target, leg } = guide, name = leg?.part ?? leg?.kind;
    const dx = player.x - s.st.x, dz = player.z - s.st.z, where = `${(dx * s.st.tx + dz * s.st.tz).toFixed(1)}, ${(dz * s.st.tx - dx * s.st.tz).toFixed(1)}, ${(player.y - s.st.y).toFixed(1)} above the rails: ${guide.text}`;
    if (legs.at(-1) !== name) legs.push(name);
    assert.ok(target, `the guide has no point at ${where}`);
    const spot = `${leg.kind} ${target.x.toFixed(1)}, ${target.z.toFixed(1)}`;
    if (spot !== last && shown.has(spot) && ++back > 20) assert.fail(`the guide goes back and forth at ${where}`);
    if (spot !== last) best = Infinity;
    shown.add(last = spot);
    const d = Math.hypot(target.x - player.x, target.z - player.z);
    if (d < best - 0.02 || d > best + 1) [best, still] = [d, 0];
    else if (++still > 120) assert.fail(`stuck at ${where}`);
    if (still === 15) {
      const { x, y, z } = player, [fx, fz] = [(target.x - x) / d, (target.z - z) / d], free = (x0, z0, x1, z1) => s.solids.clear(x0, y + 0.4, z0, x1, y + 0.4, z1) === 1;
      const to = [1, -1].map((k) => [x - fz * k * 0.9, z + fx * k * 0.9]).find(([a, b]) => free(x, z, a, b) && free(a, b, a + fx * 1.2, b + fz * 1.2));
      aside = to && { x: to[0], z: to[1], left: 60 };
    }
    if (aside && (--aside.left < 0 || Math.hypot(aside.x - player.x, aside.z - player.z) < 0.15)) aside = null;
    const to = aside ?? target;
    step = () => {
      player.walk(1 / 30, { x: 0, y: d > 0.1 ? 0.5 : 0 }, Math.atan2(player.x - to.x, player.z - to.z), { solids: s.solids, limit: game.limit });
      assert.ok(player.ground, `falls at ${where}`);
    };
  }
  return assert.fail(`${legs.join(' ')}, and then no end: ${guide.text}`);
}

// As the guide leads: out by every exit from beside a train, and in from the street to every platform.
export function walked(s, name) {
  const { st, L, exits } = s;
  for (const [exit, e] of exits.entries()) for (const [platform, p] of L.platforms.entries()) {
    if (!s.edges.some((q) => q.platform === platform && q.stops.length)) continue; // the second platform at the end of some lines
    const [x, z] = toWorld(st, 0.5, p.edges[1] < 0 ? p.a(0.5) + 1 : p.b(0.5) - 1), out = [Math.cos(e.out), Math.sin(e.out)], street = { x: e.sx + out[0] * 4, z: e.sz + out[1] * 4 };
    const gone = ({ player }) => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3;
    for (const [how, from, there] of [['out', { x, y: (st.stacked ? st.ys[platform] : st.y) + FLOOR, z }, gone], ['in', { ...street, y: terrain.at(street.x, street.z) }, ({ travel }) => travel.at?.on && travel.at.platform === platform]]) {
      try {
        assert.equal(led(s, legsOf(s, exit, platform, how === 'out'), from, there).back, 0, 'back to an earlier point');
      } catch (error) {
        assert.fail(`${name}: ${how} by exit ${e.name ?? exit}, platform ${platform}: ${error.message}`);
      }
    }
  }
}

// Until all that was waiting for something has gone on.
export const settled = () => new Promise((r) => setImmediate(r));

// One picture of the game: Travel looks after the player, then they walk on towards a point.
export async function picture(game, to = null) {
  const { player, travel } = game;
  game.hints.length = 0;
  travel.update(1 / 30);
  await settled();
  if (to) player.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(player.x - to.x, player.z - to.z), { solids: world.solids, limit: game.limit });
}

export const below = () => world.underground && world.showDeep, above = () => !world.underground && world.surface.visible;
export const partOf = (game) => game.travel.foot?.part?.id;

// The city of place.js.
const PLACE = { world, terrain, stations, network, planner };

// Runs down and up all stairs of a passage, and jumps from every place on them. Gives the jumps after which somebody is in no room or
// does not stand on its floor. city: another one than that of place.js.
export function jumps(passage, dt = 1 / 30, city = PLACE) {
  const { world } = city, game = play(passage.points[0], [], city), { player, travel } = game, { solids } = world, bad = [];
  for (const part of passage.parts.filter((p) => p.y2 !== undefined)) {
    const st = passage.frames[part.f], long = part.along === 'v', wide = long ? [part.u0, part.u1] : [part.v0, part.v1], [from, to] = [Math.min(part.foot, part.head), Math.max(part.foot, part.head)];
    for (const side of wide[1] - wide[0] > 3 ? [0.27, 0.73] : [0.5]) for (const down of [true, false]) for (const [speed, y, run] of [[1.7, 0.5, false], [3.7, 1, false], [7.6, 1, true]]) {
      const k = Math.sign(part.head - part.foot) * (down ? -1 : 1), aside = wide[0] + (wide[1] - wide[0]) * side, [ax, az] = long ? [-st.tz * k, st.tx * k] : [st.tx * k, st.tz * k];
      for (let s = from + 0.4; s < to - 0.4; s += 0.4) {
        const [x, z] = toWorld(st, ...(long ? [aside, s] : [s, aside])), floor = passage.floor(part, x, z);
        world.underground = floor < (part.top ?? (part.deep ? Infinity : -Infinity));
        if (Math.abs(solids.floor(x, z, floor + 0.2) - floor) > 0.35) continue; // here it is not open, for example under the hall
        player.place(x, solids.floor(x, z, floor + 0.2), z, Math.atan2(az, ax));
        travel.update(dt);
        Object.assign(player, { vx: ax * speed, vz: az * speed });
        let why = null, high = 0;
        for (let n = 0; n < 3 / dt && !why && !(n > 2 && player.ground); n++) {
          player.walk(dt, { x: 0, y }, Math.atan2(-ax, -az), { run, jump: !n, solids, limit: game.limit });
          travel.after();
          travel.update(dt);
          // From the last steps up to the street one lands before the door of the entrance.
          const out = part.top !== undefined && !world.underground && player.y > city.terrain.at(player.x, player.z) - 0.1;
          if (!travel.foot.part) why = out ? null : `in no room, ${(player.y - floor).toFixed(1)} m up`;
          else if (player.ground && Math.abs(player.y - passage.floor(travel.foot.part, player.x, player.z)) > 0.4) why = `lands ${(player.y - passage.floor(travel.foot.part, player.x, player.z)).toFixed(1)} m above ${travel.foot.part.id}`;
          high = Math.max(high, player.y - floor);
        }
        if (!why && !player.ground) why = 'still falls';
        if (why) bad.push(`${part.id} ${down ? 'down' : 'up'} at ${speed} m/s from ${s.toFixed(1)}: ${why}`);
      }
    }
  }
  return bad;
}

// Has the small arrows of the guide laid while somebody walks, and gives those that do not lie on the floor or along the steps.
export function arrows(walk, passage) {
  const marker = new Marker({ add() {} }), { look } = walk, at = marker.steps.instanceMatrix.array, off = [];
  let n = 0;
  walk.arrows = 0;
  walk.look = function (dt) {
    look.call(this, dt);
    if (!this.guide.route || n++ % 10) return;
    marker.lay(this.guide, 0);
    for (let i = 0; marker.steps.visible && i < marker.steps.count; i++) {
      const [x, y, z] = at.subarray(i * 16 + 12), part = passage.part(x, y + 0.9, z), over = part && y - passage.floor(part, x, z);
      this.arrows++;
      if (!part) continue;
      if (over < 0.05 || over > 0.3) off.push(`${over.toFixed(2)} m above ${part.id}`);
      // Its two ends are equally high above the floor.
      const [dx, dy, dz] = at.subarray(i * 16), k = 0.3 / Math.hypot(dx, dy, dz), end = (s) => y + dy * s - passage.floor(part, x + dx * s, z + dz * s), tilt = end(k) - end(-k);
      if (Math.abs(tilt) > 0.03) off.push(`${tilt.toFixed(2)} m tilted in ${part.id}`);
    }
  };
  return off;
}

// Where the way of a passage is too narrow for somebody as wide as people are, or leads through a wall or a railing.
export function tight(passage, wide = 0.3) {
  const found = new Set(), { underground } = world;
  passage.links.forEach((list, i) => {
    for (const { to } of list) {
      const a = passage.points[i], b = passage.points[to], part = passage.part((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      world.underground = a.y < (part?.top ?? (part?.deep ? Infinity : -Infinity));
      if ([0.5, 1.5].some((h) => world.solids.sweep(a.x, a.y + h, a.z, b.x, b.y + h, b.z, wide) < 1)) found.add([a.id, b.id].sort().join(' and '));
    }
  });
  world.underground = underground;
  return [...found].map((s) => `between ${s}`);
}

export function walkerOf({ low, high, passage, sight, looksInto }) {
  // Somebody who walks through the station, led by the guide or by the signs.
  class Walk {
    constructor(st, u, v, y) {
      const [x, z] = toWorld(st, u, v);
      this.game = play({ x, y, z });
      Object.assign(this, { player: this.game.player, travel: this.game.travel, guide: this.game.guide, under: world.underground });
      this.said = [];
      this.parts = [];
      this.seconds = 0;
      this.metres = 0;
      this.look();
    }

    look(dt = 1 / 30) {
      const { travel, player, game } = this;
      game.hints.length = 0;
      travel.update(dt);
      const { part } = travel.foot ?? {};
      assert.ok(part, `off the way at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, ${player.z.toFixed(1)}`);
      assert.ok(passage.stations.includes(travel.station?.st), `${part.id} belongs to ${travel.station?.name}`);
      assert.ok(world.showDeep || world.surface.visible, `nothing to see in ${part.id}`);
      assert.equal(game.sky.dome.visible, world.surface.visible, `the sky in ${part.id}`);
      assert.ok(game.view?.roof > player.y + 2, `the camera has no room in ${part.id}`);
      // Between the street and the rooms below it changes where both are drawn, so nobody sees it.
      if (world.underground !== this.under) assert.ok(world.showDeep && world.surface.visible, `something disappears in ${part.id}`);
      this.under = world.underground;
      if (this.parts.at(-1) !== part.id) this.parts.push(part.id);
    }

    // From train to train nobody is left in the dark or asked where to go.
    bright() {
      const { dark, asked, busy } = this.game, where = this.parts.at(-1);
      assert.equal(dark, 0, `the screen goes dark in ${where}`);
      assert.deepEqual(asked.map((q) => q.title), [], `a menu comes up in ${where}`);
      assert.ok(!busy, `the game stops in ${where}`);
    }

    // Where the player is, in the coordinates of the part they are in.
    get place() {
      const { player } = this, { part } = this.travel.foot, st = passage.frames[part.f], dx = player.x - st.x, dz = player.z - st.z;
      return `${part.id} ${(dx * st.tx + dz * st.tz).toFixed(1)}, ${(-dx * st.tz + dz * st.tx).toFixed(1)}`;
    }

    step(x, z, dt = 1 / 30) {
      const { player, game } = this, dx = x - player.x, dz = z - player.z, l = Math.hypot(dx, dz);
      const from = { ...player };
      player.walk(dt, l > 0.12 ? { x: 0, y: 0.5 } : { x: 0, y: 0 }, Math.atan2(-dx, -dz), { solids: world.solids, limit: game.limit });
      assert.ok(player.ground, `falls at ${this.parts.at(-1)}`);
      assert.ok(Math.hypot(player.x - from.x, player.y - from.y, player.z - from.z) < 0.6, `jumps at ${this.parts.at(-1)}`);
      this.metres += Math.hypot(player.x - from.x, player.z - from.z);
      this.seconds += dt;
      network.clock += dt;
      this.look(dt);
    }

    // Follows the guide until it says to take the train at the platform, or that they have arrived. whole: as on a practice trip,
    // until(): ends it sooner
    led(route, { whole = false, until = null } = {}) {
      const { guide } = this;
      guide.start(route, { whole });
      while (this.seconds < 400) {
        guide.update(1 / 30);
        if (this.said.at(-1) !== guide.text) this.said.push(guide.text);
        const { target, leg } = guide;
        if (guide.done || until?.() || (leg.kind === 'wait' && this.travel.at?.on && guide.away(target) < 0.5)) return;
        if (target) this.step(target.x, target.z);
        this.bright();
      }
      assert.fail(`stuck at ${this.place} after ${this.parts.slice(-12).join(', ')}: ${guide.text}`);
    }

    // Follows the signs that show one of the goals, like somebody who looks around: to the next sign, then the way its
    // arrow shows, until another one can be read. An arrow to the side counts where a way opens to that side: from a
    // hanging sign on, or in the last metres before a sign on a wall of the same room. Under a sign over a door they walk through.
    bySigns(goals, end, way = null) {
      const { player } = this, read = new Set();
      let sign = null, turn = null;
      while (this.seconds < 300) {
        if (this.travel.foot.part.id === end) return;
        if (turn && this.opens(turn)) [way, turn] = [turn, null];
        if (!turn) sign = this.see(goals, way, read) ?? sign;
        if (sign && Math.hypot(sign.at[0] - player.x, sign.at[1] - player.z) < (sign.flat && !sign.strip && sign.part === this.travel.foot.part.id ? 6.5 : 0.5)) {
          const st = passage.frames[sign.f], { arrow } = sign.rows.find((r) => goals.includes(r.goal)), [a, b] = sign.face;
          const world = ([u, v]) => [st.tx * u - st.tz * v, st.tz * u + st.tx * v];
          way = world(arrow === 'back' ? [-a, -b] : [a, b]);
          turn = arrow === 'left' ? world([b, -a]) : arrow === 'right' ? world([-b, a]) : null;
          read.add(sign);
          this.read = [...(this.read ?? []), `${sign.part} ${arrow} (${sign.u.toFixed(0)}, ${sign.v.toFixed(0)})`];
          sign = null;
          continue;
        }
        this.step(...(sign ? sign.at : [player.x + way[0], player.z + way[1]]));
        this.bright();
      }
      assert.fail(`lost at ${this.place} after ${this.parts.join(', ')} by ${this.read?.join(', ')}`);
    }

    // Does a way open there, and not the one they come from?
    opens([dx, dz]) {
      const { x, y, z } = this.player, here = this.travel.foot.part, at = (d) => passage.part(x + dx * d, y + 0.8, z + dz * d);
      let d = 2.5;
      if (here.leg !== undefined) while (d < here.v1 * 2 && at(d) === here) d += 0.5; // to the side of a wide passage there is only its wall
      const part = at(d);
      return part && (part === here ? part.y2 === undefined : !this.parts.includes(part.id)) && world.solids.sweep(x, y + 0.8, z, x + dx * d, y + 0.8, z + dz * d, 0.3) === 1;
    }

    see(goals, way, read) {
      const { x, y, z } = this.player;
      let best = null, near = 32;
      for (const s of passage.signs) {
        if (read.has(s) || !s.rows.some((r) => goals.includes(r.goal)) || !looksInto(this.travel.foot.part, s.part)) continue;
        const st = passage.frames[s.f];
        s.at ??= toWorld(st, s.u, s.v);
        const dx = s.at[0] - x, dz = s.at[1] - z, l = Math.hypot(dx, dz) || 1, up = s.floor + 2.6 - y - 1.6;
        if (l >= near || Math.abs(up) > 2 + l * 0.7) continue;
        const fx = st.tx * s.face[0] - st.tz * s.face[1], fz = st.tz * s.face[0] + st.tx * s.face[1];
        if ((dx * fx + dz * fz) / l < 0.5 || (way && (dx * way[0] + dz * way[1]) / l < 0.1)) continue;
        const [ax, az] = [s.at[0] - (dx / l) * 0.2, s.at[1] - (dz / l) * 0.2];
        // It can be read, and nothing is in the way there: below its middle, or beside that where it hangs over two escalators.
        const free = (k) => world.solids.clear(x, y + 0.8, z, ax - fz * k, s.floor + 0.8, az + fx * k) === 1;
        if (!sight(x, y + 1.6, z, ax, (s.low + s.top) / 2, az) || !(free(0) || free(0.55) || free(-0.55))) continue;
        [best, near] = [s, l];
      }
      return best;
    }
  }

  // The route of somebody who changes here to a train: its direction and line, and a station it goes to.
  function onto(d, id, to) {
    const here = low.codes[id] ? low : high, q = stop(id, d, here);
    const wait = { kind: 'wait', station: here.id, line: q.line.index, d, towards: q.line.ends[d], seconds: 60 };
    const ride = { kind: 'ride', line: q.line.index, d, stations: q.line.stops[d].slice(q.i).map((o) => o.station.id), seconds: 600 };
    const change = { kind: 'change', seconds: 120, metres: 100, from: planner.platformSpot(here === low ? high : low), to: planner.platformSpot(here) };
    return { legs: [change, wait, ride], to: { station: by(to).id }, end: { name: by(to).name }, total: 1000 };
  }

  // Walks with the guide from places in every part of the way to every platform: how many there were, and what went wrong.
  // ends: the trains to take there, as [direction, line, station they go to]. closed: where nobody can stand.
  function fromAnywhere(ends, closed = () => false) {
    let seed = 7, walks = 0;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lost = [];
    for (const part of passage.parts) {
      if (part.exit !== undefined || part.id === 'out') continue; // nobody is led there
      const st = passage.frames[part.f];
      for (let n = 0; n < 5; n++) {
        const u = part.u0 + 0.6 + random() * (part.u1 - part.u0 - 1.2), v = part.v0 + 0.6 + random() * (part.v1 - part.v0 - 1.2), [x, z] = toWorld(st, u, v);
        world.underground = !!part.deep;
        const y = world.solids.floor(x, z, (part.y2 === undefined ? part.y : Math.max(part.y, part.y2)) + 0.2, 0.1);
        if (closed(part, u, v) || (part.deep && part.platform !== undefined && Math.abs(v) < 1.6 && Math.abs(u) > 8 && Math.abs(u) < 17.7)) continue; // closed off below the escalators
        if (y === -Infinity || passage.part(x, y, z) !== part || world.solids.floor(x, z, y, part.side === undefined ? 1.6 : 6.4) > y + 0.7 || world.solids.push(x, z, 0.35, y + 0.45, y + 1.7).hit) continue;
        for (const [d, id, to] of ends) {
          const walk = new Walk(st, u, v, y), spot = `${part.id} ${u.toFixed(1)}, ${v.toFixed(1)} to ${to}`;
          try {
            walk.led(onto(d, id, to));
            assert.ok(walk.travel.at.edges.some((e) => e.track === stop(id, d, low.codes[id] ? low : high).track), 'wrong platform');
          } catch (err) {
            lost.push(`${spot}: ${err.message}`);
          }
          walks++;
        }
      }
    }
    return { walks, lost };
  }

  // A route with a change at that place, from the moment the first train has stopped there. Where two places are about as good, it
  // depends on the next trains which one is best: people wait up to ten minutes until it is this one.
  function change(from, to, id, d) {
    const rides = (r) => r.legs.filter((g) => g.kind === 'ride'), wanted = (r) => rides(r).length === 2 && (rides(r)[1].any ?? [rides(r)[1]]).some((c) => line(id).index === c.line && c.d === d);
    let elsewhere = 'nowhere';
    for (let later = 0; later <= 600; later += 60) {
      const route = planner.routes({ station: by(from).id }, { station: by(to).id }, { max: 5 }).find(wanted), at = route?.legs.findIndex((g) => g.kind === 'change');
      if (route && [low.id, high.id].includes(route.legs[at].from.station)) return { ...route, legs: route.legs.slice(at) };
      if (route) elsewhere = network.stations[route.legs[at].from.station].name;
      network.clock += 60;
    }
    return assert.fail(`${from} to ${to} changes at ${elsewhere}`);
  }

  return { Walk, fromAnywhere, change, onto };
}

// Masjid Jamek
const { Walk, change, fromAnywhere: anywhere } = walkerOf({ ...jamek, low: jamek.KJ, high: jamek.AG });
export { Walk, change };
// Behind the small shops of the plaza nobody can stand.
export const fromAnywhere = () => anywhere([[0, 'AG', 'AG18'], [1, 'AG', 'AG1'], [0, 'KJ', 'KJ1']], (part, u) => part.id === 'plaza' && u < part.u0 + 2.6);
export const low = jamek.KJ.y + 1.05, high = jamek.AG.y + 1.05;
