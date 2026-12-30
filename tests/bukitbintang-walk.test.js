// The way on foot through the MRT station Bukit Bintang: src/transit/walks/bukitbintang.js. Somebody walks from every Pintu to both
// platforms, back up to the street and from one platform to the other, led by the guide, in the rooms as they are in the game.
// Run: node --test tests/bukitbintang-walk.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { toWorld } from '../shared/station.js';
import station from '../src/stations/bukitbintang.js';
import { Follow } from '../src/life/player.js';
import { SIGNS, hall } from '../src/stations/bukitbintang/concourse.js';
import { COLUMNS, EDGE, ESCALATORS, FLOORS, PLATFORM } from '../src/stations/bukitbintang/plan.js';
import { Planner } from '../src/transit/planner.js';
import { built, terrain } from './built.js';
import { spread } from './spread.js';
import { jumps, legsOf, play } from './walker.js';

const s = built('KG18A', undefined, station), { st, passage, solids } = s, { network } = s.all, planner = new Planner(network);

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
  const { goals } = passage.plan;
  for (const part of passage.parts) assert.ok(part.points.length && part.points.every(Boolean), `nowhere to go from ${part.said ?? part.id}, ${part.runs ? 'an escalator' : 'no escalator'}`);
  for (const goal of Object.keys(goals)) {
    const { seconds } = passage.to(goal), lost = passage.points.filter((p) => seconds[p.i] === Infinity).map((p) => p.id);
    // No way leads past a ticket machine to somewhere else. Whoever stands there is led on by the other points of the hall.
    assert.deepEqual(lost, goal === 'shop' ? [] : goals.shop, goal);
  }
  for (const id of goals.shop) for (const goal of Object.keys(goals)) {
    const { x, y, z } = passage.at.get(id), part = passage.part(x, y + 0.1, z), on = passage.first(part, goal, x, y, z, (p) => solids.clear(x, y + 0.5, z, p.x, p.y + 0.5, p.z) === 1);
    assert.ok(goal === 'shop' ? on.id === id : passage.to(goal).seconds[on.i] < Infinity && solids.clear(x, y + 0.5, z, on.x, on.y + 0.5, on.z) === 1, `from ${id} to ${goal}`);
  }
});

test('no straight way of the guide in the hall leads through a wall as it is drawn', () => {
  const { points, links, frames } = passage.plan, edges = [hall.outline, ...hall.blocks].flatMap((ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]]));
  const at = (id) => { const [f, u, v] = points[id], q = frames[f - 1]; return f ? own({ x: q.x + q.tx * u - q.tz * v, z: q.z + q.tz * u + q.tx * v }) : [u, v]; };
  const side = ([a, b], [c, d], [e, f]) => Math.sign((c - a) * (f - b) - (d - b) * (e - a)), crosses = (p, q, a, b) => side(p, q, a) * side(p, q, b) < 0 && side(a, b, p) * side(a, b, q) < 0;
  const flat = links.flatMap((row) => row.slice(1).map((id, i) => [row[i], id])).filter((pair) => pair.every((id) => Math.abs(points[id][3] - (st.ys[0] + FLOORS.hall)) < 0.01));
  assert.ok(flat.length > 300, `${flat.length} ways`);
  assert.deepEqual(flat.filter(([p, q]) => edges.some(([a, b]) => crosses(at(p), at(q), a, b))).map((pair) => pair.map((id) => `${id} (${at(id).map((n) => n.toFixed(1))})`).join(' to ')), []);
});

test('the rooms it knows have their floors where people stand', () => {
  s.world.underground = true;
  let n = 0;
  for (const part of passage.parts) {
    const f = passage.frames[part.f], bad = [];
    for (let i = 0.5; i < 12; i++) for (let k = 1; k < 6; k++) {
      const u = part.u0 + ((part.u1 - part.u0) * i) / 12, v = part.v0 + ((part.v1 - part.v0) * k) / 6, [x, z] = toWorld(f, u, v), y = passage.floor(part, x, z), stand = solids.floor(x, z, y + 0.9, 0);
      if (passage.part(x, y + 0.1, z) !== part || stand < y - 1.5) continue; // of another room, or beside its walls
      n++;
      if (Math.abs(stand - y) > (part.top ? 0.15 : 0.5)) bad.push(`${u.toFixed(1)}, ${v.toFixed(1)}: ${(stand - y).toFixed(2)}`);
    }
    assert.deepEqual(bad, [], part.id);
  }
  assert.ok(n > 500, `${n} places`);
});

for (const platform of [0, 1]) {
  test(`from every Pintu to platform ${2 - platform}, and out again`, async () => {
    for (const [exit, e] of s.exits.entries()) {
      // From the side of Lot 10 the stair right behind the gates is the shortest way to platform 1, everywhere else an escalator is. On the way out
      // it depends on where one gets off the train.
      const near = platform && 'DEF'.includes(e.name), down = near ? ['steps'] : [`down${platform}`], up = [`up${platform}`, ...(near ? ['steps'] : [])];
      const one = (rooms, ways) => { const used = [...new Set(rooms.filter((r) => /^(up|down|steps|stairs)/.test(r)))]; return used.length === 1 && ways.includes(used[0]); };
      const how = `Pintu ${e.name}, platform ${2 - platform}`;
      try {
        const inn = await led(legsOf(s, exit, platform, false), street(e, 4), ({ travel }) => travel.at?.on && travel.at.platform === platform);
        assert.deepEqual([inn.dark, inn.asked], [0, []], 'it is never dark, and nobody is asked');
        assert.deepEqual(inn.rooms.slice(0, 3), ['street', 'house', 'out'], 'through the glass house and down the stairs');
        assert.ok(one(inn.rooms, down), inn.rooms.join(' '));
        const out = await led(legsOf(s, exit, platform, true), beside(platform, exit * 3 + 1), ({ player, travel }) => !travel.foot.part && Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3);
        assert.deepEqual([out.dark, out.asked], [0, []], 'the same on the way out');
        assert.deepEqual(out.rooms.slice(-2), ['out', 'house'], 'up the stairs and through the glass house');
        assert.ok(one(out.rooms, up), out.rooms.join(' '));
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

test('on the way of the guide through the hall nothing stands that somebody bumps into', () => {
  s.world.underground = true;
  const bad = new Set();
  for (const goal of Object.keys(passage.plan.goals)) for (const p of passage.points) {
    const q = passage.points[passage.to(goal).next[p.i]];
    if (q && Math.abs(p.y - q.y) < 0.1 && solids.sweep(p.x, p.y + 0.9, p.z, q.x, q.y + 0.9, q.z, 0.28) < 1) bad.add(`${p.id} (${where(p)}) to ${q.id} (${where(q)})`);
  }
  assert.deepEqual([...bad], []);
});

// Nobody walks along a line. These sway by some 13 degrees, always in the same way, so the test is the same every time.
test('who does not walk quite straight is not sent back and forth, and arrives', async () => {
  let seed = 3, back = 0, walks = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dt = 1 / 15;
  for (const [exit, e] of s.exits.entries()) for (const platform of [0, 1]) for (const door of [undefined, 1, 8, 14]) {
    const out = door !== undefined, from = out ? beside(platform, door) : street(e, 4), game = play(from, [], city), { guide, player, travel } = game;
    const done = out ? () => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3 : () => travel.at?.on && travel.at.platform === platform;
    s.world.underground = out;
    if (out) travel.room = s;
    travel.update(dt);
    guide.start(legsOf(s, exit, platform, out));
    let sway = 0, last = null, n = 0;
    const shown = new Set();
    for (; n < 200 / dt; n++) {
      travel.update(dt);
      await null;
      await null;
      guide.update(dt);
      if (done()) break;
      const { target } = guide, d = Math.hypot(target.x - player.x, target.z - player.z);
      if (target !== last && passage.points.includes(target)) {
        if (shown.has(target) && passage.points.includes(last)) back++;
        shown.add(target);
      }
      last = target;
      sway += (((random() * 2 - 1) * 0.5) / Math.sqrt(dt) - sway * 0.8) * dt;
      player.walk(dt, { x: 0, y: d > 0.1 ? 0.5 : 0 }, Math.atan2(player.x - target.x, player.z - target.z) + (d > 1 ? sway : 0), { solids, limit: game.limit });
      travel.after();
    }
    assert.ok(n < 200 / dt, `Pintu ${e.name}, platform ${2 - platform}, ${out ? `out from door ${door}` : 'in'}: does not arrive, ${where(player)}: ${guide.text}`);
    walks++;
  }
  assert.ok(back < walks, `${back} times back to an earlier point in ${walks} walks`);
});

// The escalators that come up end in the middle of the hall. Whoever sways along beside them was led on past their handrail until they stood
// between both of them, and there the arrow turned round.
test('nobody on the way to the trains is led into the upper end of an escalator that comes up', async () => {
  const bad = [], dt = 1 / 15;
  for (const [exit, e] of s.exits.entries()) if ('AC'.includes(e.name)) for (const platform of [0, 1]) for (let walk = 1; walk <= 6; walk++) {
    const game = play(street(e, 4), [], city), { guide, player, travel } = game;
    let seed = walk * 7919, sway = 0, n = 0;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    s.world.underground = false;
    travel.update(dt);
    guide.start(legsOf(s, exit, platform, false));
    for (; n < 200 / dt && !(travel.at?.on && travel.at.platform === platform); n++) {
      travel.update(dt);
      await null;
      await null;
      guide.update(dt);
      if (travel.foot.part?.runs > 0) { bad.push(`Pintu ${e.name}, platform ${2 - platform}, walk ${walk}: ${where(player)}`); break; }
      const { target } = guide, d = Math.hypot(target.x - player.x, target.z - player.z);
      sway += (((random() * 2 - 1) * 0.5) / Math.sqrt(dt) - sway * 0.8) * dt;
      player.walk(dt, { x: 0, y: d > 0.1 ? 0.5 : 0 }, Math.atan2(player.x - target.x, player.z - target.z) + (d > 1 ? sway : 0), { solids, limit: game.limit });
      travel.after();
    }
    assert.ok(n < 200 / dt, `Pintu ${e.name}, platform ${2 - platform}, walk ${walk}: does not arrive`);
  }
  assert.ok(bad.length < 3, bad.join('\n')); // of 24 walks. It was 6 when the arrow led around the handrail only after they had walked against it.
});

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

test('to the monorail the guide goes out by an exit that the signs of the hall name for it', () => {
  const named = new Set(SIGNS.flatMap(({ front, back }) => [...front, ...back]).filter(({ at }) => at?.startsWith('Monorail')).map(({ text }) => text.at(-1)));
  assert.deepEqual([...named].sort(), ['C', 'D']);
  const to = planner.platformSpot(network.stations.find(({ codes }) => Object.values(codes).includes('MR6')));
  for (const part of passage.parts) for (const { x, y, z } of part.points) {
    const { name } = st.exits[+passage.exitFor(part, x, y, z, to).slice(1)];
    assert.ok(named.has(name), `from ${where({ x, y, z })} in ${part.id} by Pintu ${name}`);
  }
});

// Somebody walks from point to point with the real camera behind them. see(camera, where it was, part of the way, words for that place, how loud the street is) at every picture.
function filmed(path, below, see) {
  const [from, to] = path, game = play(from, [], city), { player, travel } = game, { camera } = (game.follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100))), { follow } = game, was = new THREE.Vector3();
  s.world.underground = below;
  travel.room = below ? s : null;
  follow.yaw = Math.atan2(from.x - to.x, from.z - to.z);
  let next = 1;
  for (let n = 0; next < path.length; n++) {
    const { x, z } = path[next], d = Math.hypot(x - player.x, z - player.z), here = `${where(player)}, in ${travel.foot.part?.id ?? 'the street'}`;
    assert.ok(n < 1800, `stuck at ${here}`);
    travel.update(1 / 30);
    follow.update(1 / 30, player.x, player.y, player.z, { solids, ...game.view });
    assert.equal(game.dark, 0, `the picture goes dark at ${here}`);
    if (n > 10) see(camera.position, was, travel.foot.part, here, travel.under ? 0 : 1 - travel.inside);
    was.copy(camera.position);
    if (d < 0.6) { next++; continue; }
    // They look where they walk, and turn round slowly.
    const turn = Math.atan2(player.x - x, player.z - z) - follow.yaw, short = Math.atan2(Math.sin(turn), Math.cos(turn));
    follow.yaw += Math.max(-0.09, Math.min(0.09, short));
    player.walk(1 / 30, { x: 0, y: Math.abs(short) > 1 ? 0.05 : 0.55 }, follow.yaw, { solids, limit: game.limit });
    travel.after();
  }
}

// Until 29 December 2026 the picture went dark there, and somebody stood in the other place. The owner: "straight connect together, don't split".
test('from the street into the hall and back one walks without a dark moment, sees and hears both, and the camera comes along', () => {
  const { plan, at } = passage, { world } = s;
  s.exits.forEach((e, i) => {
    const o = `o${i}`, points = (...ids) => ids.map((id) => at.get(id)).filter(Boolean), outside = { x: e.sx + Math.cos(e.out) * 6, z: e.sz + Math.sin(e.out) * 6 }, [door] = plan.goals[o];
    outside.y = terrain.at(outside.x, outside.z);
    const next = plan.links.filter((row) => row.includes(`${o}2`)).flat().find((id) => !id.startsWith(o)), down = [outside, ...points(door, `${o}f`, at.has(`${o}k`) ? `${o}k` : `${o}h`, `${o}2`, next)], up = [...points(next, at.has(`${o}0`) ? `${o}0` : `${o}2`, `${o}h`, `${o}f`, door), outside];
    for (const [how, path] of [['down', down], ['up', up]]) {
      let joined = 0, high = -Infinity, low = Infinity, loud = how === 'up' ? 0 : 1;
      filmed(path, how === 'up', (camera, was, part, here, street) => {
        // One hears the street less and less on the way down, and more and more on the way up. At half as loud it is gone, softly, or comes.
        assert.ok(Math.abs(street - loud) < 0.1 || Math.min(street, loud) === 0 && Math.max(street, loud) < 0.55, `Pintu ${e.name} ${how}: the street is ${street.toFixed(2)} as loud after ${loud.toFixed(2)} at ${here}`);
        loud = street;
        if (part?.top === undefined) return;
        joined++;
        [high, low] = [Math.max(high, camera.y), Math.min(low, camera.y)];
        assert.ok(world.showDeep && world.surface.visible, `Pintu ${e.name} ${how}: the ${world.showDeep ? 'street' : 'hall'} is not drawn at ${here}`);
        // It never stands in the ground: over the street, in the opening, or in one of the rooms below.
        const { x, y, z } = camera, room = [0.3, 1.1, 1.9].some((h) => passage.part(x, y - h, z));
        assert.ok(room || solids.open(x, z) || y > terrain.at(x, z) + 0.2, `Pintu ${e.name} ${how}: the camera is ${(terrain.at(x, z) - y).toFixed(1)} m in the ground at ${here}`);
        // Softly on the stairs. In the glass house it comes closer at once where somebody turns round a corner, as everywhere, but not by much.
        assert.ok(Math.abs(y - was.y) < 0.25 && camera.distanceTo(was) < (part.id === 'house' ? 1 : 0.3), `Pintu ${e.name} ${how}: the camera jumps ${camera.distanceTo(was).toFixed(2)} m, ${(y - was.y).toFixed(2)} m of it up, at ${here}`);
      });
      assert.ok(joined > 100 && high - low > 7, `Pintu ${e.name} ${how}: ${joined} pictures on the way, the camera from ${low.toFixed(1)} to ${high.toFixed(1)} m`);
    }
  });
});

test('from anywhere in the station one gets to both platforms and to every Pintu', async () => {
  let seed = 7, n = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, lost = [], hall = st.y + FLOORS.hall;
  s.world.underground = true;
  const open = spread(s, [0, 0], hall); // not behind the desks, nor in the shop
  for (const part of passage.parts) {
    if (part.id === 'out') continue; // on stairs the straight way down is all there is
    const f = passage.frames[part.f];
    for (let i = 0, tries = 0; i < 5 && tries < 60; tries++) {
      const u = part.u0 + (part.u1 - part.u0) * random(), v = part.v0 + 0.5 + (part.v1 - part.v0 - 1) * random(), [x, z] = toWorld(f, u, v), want = passage.floor(part, x, z);
      s.world.underground = true;
      const y = solids.floor(x, z, want + 0.3, 0.3);
      // Where nobody can stand, or where a wall is right beside them, and not below an escalator.
      if (Math.abs(y - want) > 0.3 || passage.part(x, y + 0.1, z) !== part || solids.push(x, z, 0.4, y + 0.45, y + 1.7).hit || solids.floor(x, z, y + 2.4, 0) > y + 0.7) continue;
      if (part.platform !== undefined && v < EDGE) continue; // closed off between and below the escalators
      if (part.y === hall && !open([u, v])) continue;
      // Inside a column nothing is near, but nobody gets there.
      if (part.platform !== undefined && COLUMNS.platform.some((c) => Math.abs(u - c) < COLUMNS.long / 2 + 0.4) && v > COLUMNS.v - COLUMNS.wide / 2 - 0.4) continue;
      i++;
      const exit = part.exit ?? i % s.exits.length, e = s.exits[exit]; // from a glass house out by its own door
      for (const [how, route, done] of [['platform 2', onto(0), there(0)], ['platform 1', onto(1), there(1)], [`Pintu ${e.name}`, legsOf(s, exit, 0, true), ({ player }) => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && player.y > terrain.at(player.x, player.z) - 0.3 && player.ground]]) {
        n++;
        try {
          const { slow, dark } = await led(route, { x, y, z }, done);
          assert.ok(slow < 1.5 && dark === 0, `${slow.toFixed(1)} s still, ${dark} times dark`);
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
  assert.deepEqual(jumps(passage, 1 / 30, city), []);
});

test('one hears the nearest escalator, and none far away', () => {
  const at = (u, v, level) => { const [x, z] = toWorld(st, u, v); return passage.rolling(x, st.y + FLOORS[level] + 1, z); };
  // Those to the street are at the ends of the hall.
  for (const [u, v] of [[-111, -13], [28, -14], [68.4, 11]]) assert.ok(at(u, v, 'hall').away < 3, `the way up at ${u}`);
  for (const [u, level] of [[-20, 'lower'], [20, 'lower'], [-21, 'upper'], [22, 'upper'], [-17, 'hall'], [18, 'hall']]) {
    const { x, z, away } = at(u, -4, level), [px, pz] = own({ x, z });
    assert.ok(away < 7.5 && Math.abs(px - u) < 8 && pz < EDGE, `${away.toFixed(1)} m from ${u} on the level ${level}`);
  }
  assert.ok(at(-90, 0, 'hall').away > 19);
  assert.equal(at(0, 0, 'hall'), passage.heard, 'nothing new is made for it');
});
