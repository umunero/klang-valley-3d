// The way on foot through the MRT station Bukit Bintang: src/transit/walks/bukitbintang.js. Somebody walks from every Pintu to both
// platforms, back up to the street and from one platform to the other, led by the guide, on floors and between walls made from plan.js.
// Run: node --test tests/bukitbintang-walk.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { CEILINGS, COLUMNS, EDGE, ESCALATOR, ESCALATORS, EXITS, FLOORS, GATES, HALL, OPENINGS, PLATFORM, RED, STAIRS } from '../src/stations/bukitbintang/plan.js';
import { escalator, stairs } from '../src/stations/hall/flights.js';
import { open, railing } from '../src/stations/hall/open.js';
import { edges, pieces } from '../src/stations/hall/outline.js';
import { wayUp } from '../src/stations/hall/ways.js';
import { gates } from '../src/stations/parts.js';
import { Passage, passages } from '../src/transit/passage.js';
import { Planner } from '../src/transit/planner.js';
import { BUKIT_BINTANG } from '../src/transit/walks/bukitbintang.js';
import { built, terrain } from './built.js';
import { stage } from './stage.js';
import { jumps, legsOf, play } from './walker.js';

// ---------- the station ----------

const block = (t, u0, u1, v0, v1, lo, hi) => { for (const [a, b, c, d] of [[u0, v0, u1, v0], [u1, v0, u1, v1], [u1, v1, u0, v1], [u0, v1, u0, v0]]) t.wall(a, b, c, d, lo, hi); };

// What people stand on and bump into, in station coordinates.
function* rooms(t) {
  for (const [level, columns] of [['lower', COLUMNS.platform], ['upper', COLUMNS.platform]]) {
    const y = FLOORS[level], { u0, u1, doors } = PLATFORM, holes = OPENINGS[level] ?? [];
    for (const q of pieces([[[u0, RED], [u1, RED], [u1, doors], [u0, doors]], ...holes])) t.floor(q.map(([u, v]) => [u, y, v]));
    block(t, u0, u1, RED, doors + 1, y - 0.5, y + CEILINGS[level]);
    for (const u of columns) block(t, u - COLUMNS.long / 2, u + COLUMNS.long / 2, COLUMNS.v - COLUMNS.wide / 2, COLUMNS.v + COLUMNS.wide / 2, y, y + 3);
    // Round the holes there are railings, but where the stairs arrive and where the escalators from below pass.
    const pass = ESCALATORS.filter((e) => e.low === 'lower').map(({ v, foot, top }) => ({ at: [holes[0]?.[top > foot ? 1 : 0][0], v], half: ESCALATOR.wide / 2 })), [, back] = STAIRS.halves;
    if (holes.length) for (const { a, b } of edges(holes, [...pass, { at: [back.top, back.v], half: back.wide / 2 }])) railing(t, y, a, b);
  }
  for (const { runs, v, low, high, foot, top } of ESCALATORS) yield* escalator(t, { foot: [foot, v], top: [top, v], y0: FLOORS[low], y1: FLOORS[high], wide: ESCALATOR.wide, through: low === 'lower' ? [FLOORS.upper] : [], runs });
  for (const { v, wide, low, high, foot, top, flights, steps } of STAIRS.halves) yield* stairs(t, { foot: [foot, v], top: [top, v], y0: FLOORS[low], y1: FLOORS[high], wide, steps, flights, rest: STAIRS.rest });
  const [u0, u1, v0, v1] = STAIRS.landing, y = FLOORS.middle;
  t.floor([[u0 - 0.3, y, v0], [u1, y, v0], [u1, y, v1], [u0 - 0.3, y, v1]]);
  for (const [a, b, c, d] of [[u0, v1, u1, v1], [u1, v1, u1, v0], [u1, v0, u0, v0]]) t.wall(a, b, c, d, y - 0.3, y + 2.5);
  const hall = { y: FLOORS.hall, high: CEILINGS.hall }, ways = EXITS.map(({ dir, up, down, stairs: steps }) => {
    const all = [[up, 'up'], [down, 'down'], [steps, 'stairs']].filter(([p]) => p), at = [0, 1].map((k) => all.reduce((sum, [p]) => sum + p[k] / all.length, 0));
    const right = ([u, v]) => (v - at[1]) * dir[0] - (u - at[0]) * dir[1];
    return { at, dir, half: all.length > 1 ? 1.85 : 1.4, rise: 3, lanes: all.sort((p, q) => right(p[0]) - right(q[0])).map(([, name]) => name) };
  });
  const heads = ESCALATORS.map(({ foot, top, v }) => ({ at: [top + Math.sign(top - foot) * ESCALATOR.comb, v], half: ESCALATOR.wide / 2 }));
  yield* open(t, { ...hall, outline: HALL, openings: OPENINGS.hall, heads, rim: FLOORS.upper + CEILINGS.upper, gaps: ways.map(({ at, half }) => ({ at, half })), floor: { color: 0 }, ceiling: { color: 0 }, wall: { color: 0 } });
  for (const u of COLUMNS.hall) block(t, u - COLUMNS.long / 2, u + COLUMNS.long / 2, COLUMNS.v - COLUMNS.wide / 2, COLUMNS.v + COLUMNS.wide / 2, hall.y, hall.y + 3);
  for (const gate of GATES) {
    gates(t, hall.y, gate, 1);
    const { office: o, counter: c } = gate;
    if (o) block(t, o.u0, o.u1, o.v0, o.v1, hall.y, hall.y + 3);
    if (c) block(t, c.u - c.r, c.u + c.r, c.v - c.r, c.v + c.r, hall.y, hall.y + 1.2);
  }
  for (const way of ways) yield* wayUp(t, hall, way);
}

const s = built('KG18A', (st, { stations }) => passages(stations).set(st.id, new Passage(BUKIT_BINTANG, stations)));
const { st, passage, solids } = s, { network } = s.all, planner = new Planner(network);
{
  const [{ walls, floors }] = stage(rooms).solids.extras, w = [], f = [];
  for (let i = 0; i < walls.length; i += 6) w.push(...toWorld(st, walls[i], walls[i + 1]), ...toWorld(st, walls[i + 2], walls[i + 3]), st.y + walls[i + 4], st.y + walls[i + 5]);
  for (let i = 0; i < floors.length; i += 3) f.push(...toWorld(st, floors[i], floors[i + 1]), st.y + floors[i + 2]);
  solids.remove(s.inner.entries.at(-1)); // the rooms the station has until these are built. The stairs in the street stay
  solids.add(s.x, s.z, 150, w, f);
  s.lifts = []; // it has its own escalators
}

const own = ({ x, z }) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const where = (p) => `${own(p).map((n) => n.toFixed(1)).join(', ')}, ${(p.y - st.y).toFixed(1)} above the rails`;

// ---------- somebody in it ----------

const city = { world: s.world, terrain, stations: s.all, network, planner };

// Does what the guide says until done(game) holds. Gives the rooms they came through, what the guide said there, and the seconds.
async function led(route, from, done) {
  const game = play(from, [], city), { guide, player, travel } = game, rooms = [], said = [], dt = 1 / 30;
  s.world.underground = from.y < terrain.at(from.x, from.z) - 3;
  if (s.world.underground) travel.room = s;
  travel.update(dt);
  guide.start(route);
  let best = Infinity, still = 0, last = '', slow = 0, seconds = 0;
  for (let n = 0; n < 12000; n++, seconds += dt) {
    travel.update(dt);
    await null;
    await null;
    guide.update(dt);
    if (done(game)) return { rooms, said, seconds, slow, dark: game.dark, asked: game.asked.map((q) => q.title) };
    const part = travel.foot.part?.id ?? 'street', { target } = guide, here = `${where(player)} in ${part}: ${guide.text}`;
    if (rooms.at(-1) !== part) rooms.push(part);
    if (said.at(-1) !== guide.text) said.push(guide.text);
    assert.ok(target, `the guide has no point at ${here}`);
    if (part !== 'street') assert.ok(game.view?.roof > player.y + 2, `the camera has no room at ${here}`);
    const spot = `${target.x.toFixed(1)}, ${target.z.toFixed(1)}`, d = Math.hypot(target.x - player.x, target.z - player.z);
    if (spot !== last || d < best - 0.02) [best, still] = [d, 0];
    else if (++still > 90) assert.fail(`stuck at ${here}, on the way to ${where(target)}`);
    last = spot;
    slow = Math.max(slow, still * dt);
    const before = { ...player };
    player.walk(dt, { x: 0, y: d > 0.1 ? 0.5 : 0 }, Math.atan2(player.x - target.x, player.z - target.z), { solids, limit: game.limit });
    travel.after();
    assert.ok(player.ground, `falls at ${here}`);
    assert.ok(Math.abs(player.y - before.y) < 0.45, `a step of ${(player.y - before.y).toFixed(2)} m at ${here}`);
    // Nobody walks against the steps of an escalator.
    const e = ESCALATORS.find((q) => `${q.runs}${q.low === 'lower' ? 0 : 1}` === part);
    if (e) assert.ok((player.y - before.y) * (e.runs === 'up' ? 1 : -1) > -0.02, `against the steps at ${here}`);
  }
  return assert.fail(`${rooms.join(' ')}, and then no end: ${guide.text}`);
}

// Somebody who has just left a train, by one of its doors.
const beside = (platform, door) => { const [x, z] = toWorld(st, s.edges[platform].doors[door], PLATFORM.doors - 0.8); return { x, z, y: st.ys[platform] + FLOORS.lower }; };
const street = (e, d) => { const p = { x: e.sx + Math.cos(e.out) * d, z: e.sz + Math.sin(e.out) * d }; return { ...p, y: terrain.at(p.x, p.z) }; };

test('every place in the station is reached from every other', () => {
  for (const goal of Object.keys(passage.plan.goals)) {
    const { seconds } = passage.to(goal);
    assert.deepEqual(passage.points.filter((p) => seconds[p.i] === Infinity).map((p) => p.id), [], goal);
  }
});

test('the rooms it knows have their floors where people stand', () => {
  s.world.underground = true;
  let n = 0;
  for (const part of passage.parts) {
    const f = passage.frames[part.f], bad = [];
    for (let i = 0.5; i < 12; i++) for (let k = 1; k < 6; k++) {
      const u = part.u0 + ((part.u1 - part.u0) * i) / 12, v = part.v0 + ((part.v1 - part.v0) * k) / 6, [x, z] = toWorld(f, u, v), y = passage.floor(part, x, z), stand = solids.floor(x, z, y + 0.9, 0);
      if (passage.part(x, y + 0.1, z) !== part || stand < y - 1.5 || (part.id === 'out' && y > part.y + 2.9)) continue; // of another room, or beside its walls, or almost in the street
      n++;
      if (Math.abs(stand - y) > 0.5) bad.push(`${u.toFixed(1)}, ${v.toFixed(1)}: ${(stand - y).toFixed(2)}`);
    }
    assert.deepEqual(bad, [], part.id);
  }
  assert.ok(n > 500, `${n} places`);
});

for (const platform of [0, 1]) {
  test(`from every Pintu to platform ${2 - platform}, and out again`, async () => {
    for (const [exit, e] of s.exits.entries()) {
      const how = `Pintu ${e.name}, platform ${2 - platform}`;
      try {
        const inn = await led(legsOf(s, exit, platform, false), street(e, 4), ({ travel }) => travel.at?.on && travel.at.platform === platform);
        assert.deepEqual([inn.dark, inn.asked], [1, []], 'it is dark only between the street and the hall, and nobody is asked');
        assert.ok(inn.rooms.includes(`down${platform}`) && !inn.rooms.some((r) => /^up|stairs/.test(r)), inn.rooms.join(' '));
        const out = await led(legsOf(s, exit, platform, true), beside(platform, exit * 3 + 1), ({ player }) => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3);
        assert.deepEqual([out.dark, out.asked], [1, []], 'the same on the way out');
        assert.ok(out.rooms.includes(`up${platform}`) && !out.rooms.some((r) => /^down|stairs/.test(r)), out.rooms.join(' '));
        for (const { slow, said } of [inn, out]) {
          assert.ok(slow < 1.5, `they stand still for ${slow.toFixed(1)} s`);
          for (const text of said) assert.ok(text.length < 80, text);
        }
      } catch (error) {
        assert.fail(`${how}: ${error.message}`);
      }
    }
  });
}

// Somebody who is in the station already and wants a train there.
const onto = (platform) => { const { legs, ...rest } = legsOf(s, 0, platform, false); return { ...rest, legs: legs.slice(1) }; };
const there = (platform) => ({ travel, guide }) => travel.at?.on && travel.at.platform === platform && guide.leg.kind === 'wait' && guide.away(guide.target) < 0.5;

test('from one platform to the other the stairs beside the red wall are the shortest way', async () => {
  for (const [from, to, words] of [[0, 1, 'up to platform 1'], [1, 0, 'down to platform 2']]) for (const door of [0, 7, 15]) {
    const { rooms, dark, asked, said, slow } = await led(onto(to), beside(from, door), there(to));
    assert.deepEqual([rooms, dark, asked], [[`platform${from}`, 'stairs', `platform${to}`], 0, []], `${door}`);
    assert.ok(said.some((text) => text.startsWith(`Take the stairs ${words}`)), said.join(' / '));
    assert.ok(slow < 1.5, `they stand still for ${slow.toFixed(1)} s`);
  }
});

test('from anywhere in the station one gets to both platforms and to every Pintu', async () => {
  let seed = 7, n = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, lost = [];
  for (const part of passage.parts) {
    if (part.id === 'out') continue;
    const f = passage.frames[part.f];
    for (let i = 0, tries = 0; i < 5 && tries < 60; tries++) {
      const u = part.u0 + (part.u1 - part.u0) * random(), v = part.v0 + 0.5 + (part.v1 - part.v0 - 1) * random(), [x, z] = toWorld(f, u, v), want = passage.floor(part, x, z);
      s.world.underground = true;
      const y = solids.floor(x, z, want + 0.3, 0.3);
      // Where nobody can stand, or where a wall is right beside them, and not below an escalator.
      if (Math.abs(y - want) > 0.3 || passage.part(x, y + 0.1, z) !== part || solids.push(x, z, 0.4, y + 0.45, y + 1.7).hit || solids.floor(x, z, y + 2.4, 0) > y + 0.7) continue;
      if (part.platform !== undefined && v < EDGE) continue; // closed off between and below the escalators
      if (part.y === st.y + FLOORS.hall && GATES.some(({ office: o }) => o && u > o.u0 && u < o.u1 && v > o.v0)) continue;
      i++;
      const exit = i % s.exits.length, e = s.exits[exit];
      for (const [how, route, done] of [['platform 2', onto(0), there(0)], ['platform 1', onto(1), there(1)], [`Pintu ${e.name}`, legsOf(s, exit, 0, true), ({ player }) => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && player.y > terrain.at(player.x, player.z) - 0.3]]) {
        n++;
        try {
          const { slow, dark } = await led(route, { x, y, z }, done);
          assert.ok(slow < 1.5 && dark === (how[1] === 'i' ? 1 : 0), `${slow.toFixed(1)} s still, ${dark} times dark`);
        } catch (error) {
          lost.push(`${part.id} ${u.toFixed(1)}, ${v.toFixed(1)} to ${how}: ${error.message}`);
        }
      }
    }
  }
  assert.deepEqual(lost, []);
  assert.ok(n > 150, `${n} walks`);
});

test('whoever runs and jumps on the escalators and stairs lands on them', () => {
  // Up to the street the game goes on there from the first metres on.
  assert.deepEqual(jumps(passage, 1 / 30, city).filter((text) => !text.startsWith('out up')), []);
});

test('one hears the nearest escalator, and none far away', () => {
  const at = (u, v, level) => { const [x, z] = toWorld(st, u, v); return passage.rolling(x, st.y + FLOORS[level] + 1, z); };
  for (const [u, level] of [[-20, 'lower'], [20, 'lower'], [-21, 'upper'], [22, 'upper'], [-17, 'hall'], [18, 'hall']]) {
    const { x, z, away } = at(u, -4, level), [px, pz] = own({ x, z });
    assert.ok(away < 7.5 && Math.abs(px - u) < 8 && pz < EDGE, `${away.toFixed(1)} m from ${u} on the level ${level}`);
  }
  assert.ok(at(-110, 0, 'hall').away > 60);
  assert.equal(at(0, 0, 'hall'), passage.heard, 'nothing new is made for it');
});
