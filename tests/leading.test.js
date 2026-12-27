// The guide leads through the stations that stand on the ground or above it: from anywhere on a platform to every exit, in from
// the street, and from one platform to the other. Somebody who walks straight to each point it shows has to get there.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXIT, toWorld } from '../shared/station.js';
import { built, terrain } from './built.js';
import { led, legsOf, play } from './walker.js';
import { Guide } from '../src/transit/guide.js';
import { lesson, stepAt } from '../src/transit/lesson.js';
import { Planner } from '../src/transit/planner.js';
import { ticketsOf } from '../src/transit/turns.js';
import { Solids } from '../src/world/solids.js';

// One station of each kind: one platform, between the tracks, beside them (with the exits at the ends, in the middle, only one), on
// the ground, and half below it.
const KINDS = ['KJ37', 'KJ31', 'KJ33', 'KJ22', 'KJ18', 'AG18', 'KT5', 'AG12', 'KJ4', 'MR7'];
const stationOf = (code) => (stationOf[code] ??= built(code));

// Where people stand on a platform: beside each track, before, between and behind the stairs, and in the middle between the stairs.
function places({ st, L }, platform) {
  const p = L.platforms[platform], stairs = L.stairs.filter((q) => q.platform === platform), y = (st.stacked ? st.ys[platform] : st.y) + 1.05;
  const at = (u, v) => { const [x, z] = toWorld(st, u, v); return { x, y, z, name: `${u}, ${v.toFixed(1)}` }; };
  const beside = p.edges.flatMap((e, i) => (e < 0 ? [] : [-22, -1, 22].map((u) => at(u, i ? p.b(u) - 1.2 : p.a(u) + 1.2))));
  return [...beside, at(0.5, stairs[0].v)];
}

test('the guide leads out of the train to every exit, without going back and forth', () => {
  for (const code of KINDS) {
    const s = stationOf(code);
    for (const [exit, e] of s.exits.entries()) {
      const outside = ({ player }) => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3;
      for (const platform of s.L.platforms.keys()) {
        for (const from of places(s, platform)) {
          const name = `${code}, exit ${exit}, from ${from.name} on platform ${platform}`;
          try {
            assert.deepEqual(led(s, legsOf(s, exit, platform, true), from, (game) => game.guide.leg.part === 'street' && outside(game)), { legs: 'out', back: 0 });
          } catch (e) {
            assert.fail(`${name}: ${e.message}`);
          }
        }
      }
    }
  }
});

// A goal in the street 60 m behind the foot of some stairs, 40 m to one side: between is the wall of the stairs. And how far beyond that
// foot somebody was when the guide first showed it.
function behind(s, exit, side, from, whole) {
  const e = s.exits[exit], [c, z] = [Math.cos(e.out), Math.sin(e.out)], shop = { x: e.sx - c * 60 - z * side * 40, z: e.sz - z * 60 + c * side * 40, name: 'a shop' };
  const { legs: [out, street], ...route } = legsOf(s, exit, 0, true);
  let beyond = null;
  led(s, { ...route, to: shop, end: shop, legs: [...(whole ? [out] : []), { ...street, to: shop }] }, from, ({ guide: { target, leg }, player }) => {
    if (leg?.part !== 'street' || Math.hypot(target.x - shop.x, target.z - shop.z) > 0.1) return false;
    beyond = (player.x - e.sx) * c + (player.z - e.sz) * z + 1.5;
    return true;
  });
  return beyond;
}

test('down the stairs to the street the guide leads to their foot, also when the goal lies behind them', () => {
  for (const code of KINDS) {
    const s = stationOf(code);
    for (const exit of s.exits.keys()) for (const side of [-1, 1]) {
      const at = behind(s, exit, side, places(s, 0)[1], true);
      assert.ok(at > 0, `${code}, exit ${exit}: sent through the wall ${(-at).toFixed(2)} m before the foot of the stairs`);
    }
  }
});

test('somebody who asks for a way on a bridge or on the stairs of a station is led down to the street first', () => {
  for (const code of KINDS) {
    const s = stationOf(code), { st, L } = s;
    for (const [exit, { shape }] of s.exits.entries()) {
      for (const [name, part] of [['bridge', 0], ['stairs', 0.5], ['lowest step', 0.93]]) {
        if (part && shape.run < 2) continue;
        const [u, v] = part ? [0, 1].map((k) => shape.top[k] + shape.step[k] * shape.run * part) : shape.corner, [x, z] = toWorld(st, u, v), y = st.y + L.hall.y - (part * shape.run) / 1.6;
        for (const side of [-1, 1]) {
          let at;
          try {
            at = behind(s, exit, side, { x, y, z }, false);
          } catch (error) {
            assert.fail(`${code}, exit ${exit}, from the ${name}: ${error.message}`);
          }
          assert.ok(at > 0, `${code}, exit ${exit}, from the ${name}: sent through the wall ${(-at).toFixed(2)} m before the foot of the stairs`);
        }
      }
    }
  }
});

test('the way on from the foot of the stairs is looked for while people still walk down, and leads them around the wall', () => {
  for (const code of KINDS) {
    const s = stationOf(code), [e] = s.exits, [c, z] = [Math.cos(e.out), Math.sin(e.out)];
    if (e.shape.run < 2) continue;
    // Around the end of the wall: a metre out, then back beside the stairs, 6 m to the side.
    const place = (out, side) => ({ x: e.sx + c * (out - 1.5) - z * side, z: e.sz + z * (out - 1.5) + c * side }), [corner, back] = [place(1, 3), place(-8, 6)], shop = { ...place(-60, 40), name: 'a shop' };
    const { legs: [out, street], ...route } = legsOf(s, 0, 0, true);
    // The way finder may know that corner, or show the place behind it at once: then the guide has to see to it.
    for (const [name, way] of [['with the corner', [corner, back]], ['without it', [back]]]) {
      const asked = [], seen = [];
      s.world.findWay = (from) => {
        asked.push(from);
        return { then: (done) => done({ points: Float32Array.from(way.flatMap((q) => [q.x, q.z, terrain.at(q.x, q.z)])), goal: 0, open: true }) };
      };
      try {
        const { back: again } = led(s, { ...route, to: shop, end: shop, legs: [out, { ...street, to: shop }] }, places(s, 0)[1], ({ guide: { target, leg }, player }) => {
          if (leg.part === 'street' && seen.at(-1) !== target) seen.push(target);
          return player.y < terrain.at(player.x, player.z) + 0.3 && Math.hypot(player.x - back.x, player.z - back.z) < 3.5; // near enough to go on from there
        });
        assert.equal(again, 0, `${code}, ${name}: back to an earlier point`);
      } catch (error) {
        assert.fail(`${code}, ${name}: ${error.message}`);
      } finally {
        delete s.world.findWay;
      }
      assert.equal(asked.length, 1, `${code}, ${name}: looked for ${asked.length} times`);
      assert.ok((asked[0].x - e.sx) * c + (asked[0].z - e.sz) * z > -0.1, `${code}, ${name}: the way begins on the stairs`);
      assert.ok(Math.hypot(seen[0].x - corner.x, seen[0].z - corner.z) < 0.5, `${code}, ${name}: first the end of the wall`);
    }
  }
});

test('the guide leads in from the street to every platform, without going back and forth', () => {
  for (const code of KINDS) {
    const s = stationOf(code);
    for (const [exit, e] of s.exits.entries()) {
      for (const platform of s.L.platforms.keys()) {
        // Straight towards the stairs, and from both sides, as far as there is a street.
        for (const turn of [0, 1.2, -1.2]) {
          const x = e.sx + Math.cos(e.out + turn) * 5, z = e.sz + Math.sin(e.out + turn) * 5, v = (z - s.st.z) * s.st.tx - (x - s.st.x) * s.st.tz;
          if (v > s.L.v0 - 1 && v < s.L.v1 + 1) continue;
          try {
            assert.deepEqual(led(s, legsOf(s, exit, platform, false), { x, y: terrain.at(x, z), z }, ({ travel }) => travel.at?.on && travel.at.platform === platform), { legs: 'in', back: 0 });
          } catch (error) {
            assert.fail(`${code}, exit ${exit}, to platform ${platform}, turned ${turn}: ${error.message}`);
          }
        }
      }
    }
  }
});

test('who goes out into the street while waiting for the train is led back up to the platform', () => {
  for (const code of KINDS) {
    const s = stationOf(code);
    for (const [exit, e] of s.exits.entries()) {
      const x = e.sx + Math.cos(e.out) * 5, z = e.sz + Math.sin(e.out) * 5, platform = s.L.platforms.length - 1, route = legsOf(s, exit, platform, false);
      route.legs.shift();
      try {
        assert.deepEqual(led(s, route, { x, y: terrain.at(x, z), z }, ({ travel }) => travel.at?.on && travel.at.platform === platform), { legs: 'wait', back: 0 });
      } catch (error) {
        assert.fail(`${code}, exit ${exit}: ${error.message}`);
      }
    }
  }
});

test('on the stairs between platform and hall people are still in the station', () => {
  for (const code of KINDS) {
    const s = stationOf(code), { st, L } = s;
    for (const q of L.stairs) {
      for (let t = 0; t <= 1; t += 0.05) {
        const [x, z] = toWorld(st, q.u0 + (q.u1 - q.u0) * t, q.v - 0.5), floor = (st.stacked ? st.ys[q.platform] : st.y) + 1.05, y = st.y + L.hall.y + (floor - st.y - L.hall.y) * t;
        assert.ok(s.all.locate(x, y, z)?.s === s, `${code}: ${t.toFixed(2)} of the way up the stairs at ${q.u0}`);
      }
    }
  }
});

test('beside the stairs from the street the guide shows their foot, not their top behind the wall', () => {
  for (const code of KINDS) {
    const s = stationOf(code);
    for (const [exit, e] of s.exits.entries()) {
      const { foot, step: [a, c], run } = e.shape;
      if (run < 2) continue;
      for (const side of [-1, 1]) for (const up of [0.1, 0.5, 0.9]) {
        const beside = side * (EXIT / 2 + 1), [x, z] = toWorld(s.st, foot[0] - a * run * up - c * beside, foot[1] - c * run * up + a * beside);
        const name = `${code}, exit ${exit}, ${(run * up).toFixed(1)} m behind the foot on side ${side}`;
        const inside = ({ guide: { target }, player, travel }) => {
          const [dx, dz] = [Math.cos(e.out), Math.sin(e.out)], off = Math.abs((player.z - e.sz) * dx - (player.x - e.sx) * dz);
          const beyond = target ? (target.x - e.sx) * dx + (target.z - e.sz) * dz + 1.5 : 0;
          if (off > EXIT / 2 && player.y < terrain.at(player.x, player.z) + 1) assert.ok(beyond > 0, `${name}: shown ${(-beyond).toFixed(1)} m behind the foot of the stairs`);
          return !!travel.at?.on;
        };
        assert.equal(led(s, legsOf(s, exit, 0, false), { x, y: terrain.at(x, z), z }, inside).back, 0, name);
      }
    }
  }
});

test('before the stairs of a platform nothing stands in the way', () => {
  for (const code of [...KINDS, 'KJ14', 'MR1']) {
    const s = stationOf(code), { st, L } = s;
    for (const q of L.stairs) for (let d = 0.8; d < 3.2; d += 0.4) for (const side of [-0.9, 0, 0.9]) {
      const k = Math.sign(q.u1), u = L.raised ? q.u1 + k * d : q.u1 + k * (d + 0.4), [x, z] = toWorld(st, u, q.v + side), y = (st.stacked ? st.ys[q.platform] : st.y) + 1.05;
      if (Math.abs(q.v + side - (side < 0 ? L.v0 : L.v1)) < 0.6) continue; // the wall behind the platform
      assert.ok(!s.solids.push(x, z, 0.32, y + 0.3, y + 1.75).hit, `${code}: ${d.toFixed(1)} m before the stairs at ${q.u1.toFixed(1)}, ${side} m beside their middle`);
    }
  }
});

test('the guide leads from the wrong platform to the right one', () => {
  for (const code of ['KJ33', 'KJ18', 'AG12', 'KJ4']) {
    const s = stationOf(code);
    for (const platform of [0, 1]) {
      const { legs, ...route } = legsOf(s, 0, 1 - platform, false);
      for (const from of places(s, platform)) {
        try {
          assert.deepEqual(led(s, { ...route, legs: legs.slice(1) }, from, ({ travel }) => travel.at?.on && travel.at.platform === 1 - platform), { legs: 'wait', back: 0 });
        } catch (error) {
          assert.fail(`${code}, from ${from.name} on platform ${platform}: ${error.message}`);
        }
      }
    }
  }
});

// Where people can stand in a ticket hall: between the railings of a door, beside them or behind the ticket machines there, behind the stairs of a raised station, in the corners and in the middle.
function halls({ st, L, exits, galleries, own }) {
  const wall = (side, d) => (side > 0 ? L.v1 : L.v0) - side * d, U = L.hall.u, out = [];
  for (const { u, side, shape: { gallery: g } } of exits) {
    for (const [a, d] of [[0, 0.6], [0.75, 1.6], [-2.65, 0.8], [2.65, 0.8]]) out.push(g ? [g.u0 - Math.sign(g.u0) * d, g.v + a] : [u + a, wall(side, d)]);
  }
  if (L.raised) for (const q of L.stairs) out.push([q.u1 + Math.sign(q.u1) * 1.2, q.v], [q.u0 + (q.u1 - q.u0) * 0.4, q.v - 0.5, true]);
  // In the corners. Where ticket machines stand there, between them and the wall.
  const shops = ticketsOf({ L, exits, galleries, own }).map(({ box }) => box);
  for (const k of [-1, 1]) for (const side of [-1, 1]) {
    const u = k * (U - 1.6), v = wall(side, 0.9), taken = shops.some(([u0, u1, v0, v1]) => u > u0 - 0.4 && u < u1 + 0.4 && v > v0 && v < v1);
    out.push([taken ? k * (U - 0.6) : u, v]);
  }
  return [...out, [0.5, (L.v0 + L.v1) / 2]].map(([u, v, stairs]) => {
    const [x, z] = toWorld(st, u, v);
    return { x, z, y: stairs ? st.y + L.hall.y + (1.05 - L.hall.y) * 0.4 : st.y + L.hall.y, name: `${u.toFixed(1)}, ${v.toFixed(1)}${stairs ? ' on the stairs' : ''}` };
  });
}

test('from everywhere in a ticket hall the arrow leads around gates and stairs, not through them', () => {
  for (const code of KINDS) {
    const s = stationOf(code), hall = s.st.y + s.L.hall.y;
    for (const from of halls(s)) {
      // To the trains whichever door they were to come in by, and out by each exit.
      const jobs = [...s.L.platforms.keys()].flatMap((to) => [['wait', (r) => r.legs.shift()], ['in', () => {}]].map(([name, change]) => {
        const route = legsOf(s, 0, to, false);
        change(route);
        return [`${name} for platform ${to}`, route, ({ travel }) => travel.at?.on && travel.at.platform === to];
      }));
      for (const exit of s.exits.keys()) jobs.push([`out by exit ${exit}`, legsOf(s, exit, 0, true), ({ travel }) => !travel.at]);
      for (const [name, route, done] of jobs) {
        let wrong = null;
        const seen = (game) => {
          const { player: { x, y, z }, guide: { target } } = game;
          if (!wrong && game.travel.at?.hall && target && Math.abs(y - hall) < 0.3 && Math.abs(target.y - hall) < 0.3 && s.solids.clear(x, y + 0.6, z, target.x, y + 0.6, target.z) < 1) {
            const dx = x - s.st.x, dz = z - s.st.z;
            wrong = `the arrow points through a wall at ${(dx * s.st.tx + dz * s.st.tz).toFixed(1)}, ${(dz * s.st.tx - dx * s.st.tz).toFixed(1)}`;
          }
          return wrong || done(game);
        };
        try {
          if (led(s, route, from, seen).back) wrong ??= 'the arrow goes back to an earlier point';
        } catch (error) {
          wrong = error.message;
        }
        assert.ok(!wrong, `${code}, from ${from.name}, ${name}: ${wrong}`);
      }
    }
  }
});

test('where no way leads to an entrance the arrow does not swing back and forth', () => {
  // A wall stands between the end of the way and the entrance. The way ends 15 m before it.
  const player = { x: 0, y: 0, z: 0 }, goal = { x: 40, y: 0, z: 0 }, end = { x: 25, y: 0, z: 0, near: 3.5, left: 0 };
  const guide = new Guide({ player, world: { findWay: () => new Promise(() => {}), solids: { version: 1 } } }, null), seen = [];
  guide.way = { goal, station: 7, points: [{ x: 0, y: 0, z: 0, left: 25 }, end], i: 1, off: 0, left: 25, real: true, open: false, version: 1 };
  for (; player.x < 38; player.x += 0.5) {
    const to = guide.along(goal, 7);
    if (seen.at(-1) !== to) seen.push(to);
  }
  assert.deepEqual(seen.map((p) => p.x), [25, 40], 'first to the end of the way, then to the entrance');
});

test('at a sharp corner in the street the arrow does not go back to the corner', () => {
  const points = [[0, 0], [30, 0], [5, 8], [5, 40]].map(([x, z]) => ({ x, y: 0, z, near: 3.5, left: 0 })), goal = points.at(-1), player = { ...points[0] }, seen = [];
  const guide = new Guide({ player, world: { findWay: () => new Promise(() => {}), solids: { version: 1, sweep: () => 1, dry: () => 1 } } }, null);
  guide.way = { goal, points, i: 1, off: 0, left: 0, real: true, open: true, version: 1 };
  for (let n = 0; n < 2000 && Math.hypot(player.x - goal.x, player.z - goal.z) > 1; n++) {
    const to = guide.along(goal), d = Math.hypot(to.x - player.x, to.z - player.z);
    if (seen.at(-1) !== to) seen.push(to);
    player.x += ((to.x - player.x) / d) * 0.05;
    player.z += ((to.z - player.z) / d) * 0.05;
  }
  assert.deepEqual(seen.map((p) => points.indexOf(p)), [1, 2, 3]);
  // Whoever really goes back along the street is led to the corner again.
  Object.assign(player, { x: 15, z: 0 });
  guide.way.i = 2;
  assert.equal(guide.along(goal), points[1]);
});

test('before a corner in the street the arrow stays at it while a house stands in the way to the next one, also further on', () => {
  // The front of the house is 7 m behind the street, close to the way around the corner: from 3.5 m before the corner one would walk into it.
  const world = { tiles: new Map(), underground: true, findWay: () => new Promise(() => {}) }, solids = (world.solids = new Solids(world));
  solids.add(20, 10, 15, [[10, 7, 28.6, 7, 0, 9], [28.6, 7, 28.6, 30, 0, 9]].flat());
  const points = [[0, 0], [30, 0], [30, 40], [60, 40]].map(([x, z]) => ({ x, y: 0, z, near: 3.5, left: 0 })), goal = points.at(-1), player = { ...points[0] };
  const guide = new Guide({ player, world }, null);
  guide.way = { goal, points, i: 1, off: 0, left: 0, real: true, open: true, version: solids.version };
  for (let n = 0; n < 4000 && Math.hypot(player.x - goal.x, player.z - goal.z) > 1; n++) {
    const to = guide.along(goal), d = Math.hypot(to.x - player.x, to.z - player.z), x = player.x + ((to.x - player.x) / d) * 0.05, z = player.z + ((to.z - player.z) / d) * 0.05;
    assert.equal(solids.sweep(player.x, 1, player.z, x, 1, z, 0.3), 1, `against the house at ${player.x.toFixed(1)}, ${player.z.toFixed(1)}`);
    Object.assign(player, { x, z });
  }
  assert.ok(Math.hypot(player.x - goal.x, player.z - goal.z) <= 1);
});

// ---------- the ticket gates in the hall ----------

// Somebody who comes from one place into the hall of a station, with the game, and the step the lesson shows there.
function inHall(s, from, trip) {
  const { st, L, world, all: stations } = s, { network } = stations, planner = new Planner(network), game = play(from, [], { world, terrain, stations, network, planner }), { travel, guide, player } = game;
  const [x, z] = toWorld(st, 0.5, (L.v0 + L.v1) / 2), [route] = planner.routes(trip, { station: network.stations.find((o) => o.name === 'Gombak').id }), { steps } = lesson(network, route);
  world.underground = false;
  travel.update(1 / 30);
  guide.start(route, { whole: true });
  player.place(x, st.y + L.hall.y, z);
  travel.update(1 / 30);
  assert.ok(travel.at.hall, `${st.name}: not in the hall`);
  return { ...game, step: () => steps[stepAt(network, steps, route, guide.index, guide.where())].kind };
}

test('in the hall the lesson knows that who comes from a platform has a token already', () => {
  for (const code of KINDS) {
    const s = stationOf(code), { st } = s, { sx: x, sz: z } = s.exits[0];
    for (const platform of s.L.platforms.keys()) {
      const step = inHall(s, places(s, platform)[0], { station: st.id, platform: true }).step();
      assert.ok(['change', 'platform', 'out'].includes(step), `${code}, from platform ${platform}: ${step}`);
    }
    assert.equal(inHall(s, { x, y: terrain.at(x, z), z }, { station: st.id }).step(), 'ticket', `${code}, from the street`);
  }
});

test('who changes to another line by the list is behind its gates, too', async () => {
  const s = stationOf('MR4'), { all: stations } = s, other = stations.list[stations.network.hubs.get(s.st.hub).find((o) => o !== s.st && o.kind !== 'under').id];
  const { travel, guide } = inHall(s, places(s, 0)[0], { station: s.id, platform: true });
  await travel.change(s, other);
  travel.update(1 / 30);
  assert.deepEqual([travel.at.s.name, travel.at.hall, guide.where().gates], [other.name, true, 'behind']);
});

test('a practice trip to a station that one comes to through the street ends in its hall, before the gates', () => {
  for (const code of KINDS) {
    const s = stationOf(code), { st } = s, { sx: x, sz: z } = s.exits[0], mid = { x: st.x, z: st.z, name: st.name, station: st.id }, from = { x, z, name: 'another station', station: -1 };
    const walk = { kind: 'walk', seconds: 60, metres: 60 }, route = { from, to: mid, end: mid, legs: [{ ...walk, kind: 'change', from, to: mid }, { ...walk, part: 'out', from: mid, to: { ...mid, x, z, exit: 0 } }] };
    for (const [start, done] of [[{ x, y: terrain.at(x, z), z }, true], [places(s, 0)[0], false]]) {
      const { guide } = inHall(s, start, { station: st.id });
      guide.start(route, { whole: true });
      guide.update(1 / 30);
      assert.equal(guide.done, done, `${code}, from ${done ? 'the street' : 'a train'}`);
    }
  }
});
