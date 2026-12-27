// The way on foot between the MRT station Muzium Negara and the raised LRT station KL Sentral: under the towers, over the walkway and
// through the main hall. It is outside the gates: one goes out through those of one station and in through those of the other.
// Run: node --test tests/klsentral-walk.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { by, line, network, planner, stop, world } from './place.js';
import { picture, settled } from './walker.js';
import { walkTests } from './walks.js';

const over = ['way to KL Sentral', 'corridor', 'walkway', 'main hall', 'gates'], mrt = ['way to KL Sentral', 'hall'];
const { low, high, passage, Walk, signs } = walkTests('KG15', 'KJ15', {
  trips: [
    { from: 'KG08', to: 'KJ25', id: 'KJ', d: 1, over },
    { from: 'KG10', to: 'KJ28', id: 'KJ', d: 1, over },
    { from: 'KJ25', to: 'KG08', id: 'KG', d: 0, over },
    { from: 'KJ17', to: 'KG12', id: 'KG', d: 0, over },
  ],
  numbers: [{ Kajang: 1, 'Kwasa Damansara': 2 }, { Gombak: 1, 'Putra Heights': 2 }],
  metres: [380, 560], seconds: [280, 520],
  into: ['main hall'],
});

// The rows of ticket gates on a way: where something as high as a hand is close by on both sides, and free above it.
function rows(ids) {
  const found = [], { underground } = world;
  let last = false;
  for (let i = 1; i < ids.length; i++) {
    const [a, b] = [passage.at.get(ids[i - 1]), passage.at.get(ids[i])], l = Math.hypot(b.x - a.x, b.z - a.z);
    if (Math.abs(a.y - b.y) > 0.1 || l < 0.1) continue; // on stairs
    const part = passage.parts.find((p) => p.at.includes(a.id) && p.at.includes(b.id)), n = Math.ceil(l * 4), s = [-(b.z - a.z) / l, (b.x - a.x) / l];
    world.underground = !!part?.deep;
    for (let k = 0; k < n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n, near = (h) => [-1, 1].every((d) => world.solids.clear(x, a.y + h, z, x + s[0] * d * 1.2, a.y + h, z + s[1] * d * 1.2) < 1);
      const gate = near(0.6) && ![-1, 1].some((d) => world.solids.clear(x, a.y + 1.6, z, x + s[0] * d * 1.2, a.y + 1.6, z + s[1] * d * 1.2) < 1);
      if (gate && !last) found.push(passage.part(x, a.y, z)?.id);
      last = gate;
    }
  }
  world.underground = underground;
  return found;
}

test('from the MRT to the LRT one goes out through one row of gates and in through another, and back the same way', () => {
  for (const [from, goal, ...want] of [['w1', 'high1', mrt, ['gates']], ['a0', 'low0', ['gates'], mrt]]) {
    const found = rows(passage.chain(from, goal).map((p) => p.id));
    assert.ok(found.length === 2 && want.every((parts, i) => parts.includes(found[i])), `${from} to ${goal}: ${found}`);
  }
});

test('the guide says at which gates one goes out, and at which one goes in', () => {
  const mrtStop = stop('KG', 0, low), lrtStop = stop('KJ', 1, high);
  for (const [from, to, way] of [
    [mrtStop, lrtStop, [/^Go up the escalator/, /^Go out through the gates/, /walkway/, /main hall/, /^Go through the gates to the LRT/, /platform 2: the train/]],
    [lrtStop, mrtStop, [/^Go out through the gates/, /main hall/, /walkway/, /^Go through the gates to the MRT/, /^Go down to the platform: the train/]],
  ]) {
    const all = passage.tell(from, to, 'the train');
    let at = -1;
    for (const what of way) {
      const next = all.findIndex((s, i) => i > at && what.test(s));
      assert.ok(next > at, `${what} after "${all[at] ?? 'the start'}": ${all.join(' | ')}`);
      at = next;
    }
    for (const what of [/^Go out through the gates/, /^Go through the gates/]) assert.equal(all.filter((s) => what.test(s)).length, 1, all.join(' | '));
  }
});

// ---------- the lines without a way of their own ----------

test('KL Sentral: the signs alone lead from the trains of both stations to the lines 7 and 8, as the lesson tells people to walk', () => {
  const { boards } = passage.plan, lost = [];
  assert.deepEqual(boards.others?.lines.map((no) => network.lines.find((l) => l.no === no).name), ['KLIA Transit', 'KL Monorail']);
  for (const [st, u, v] of [[low, -30, 3.4], [low, 5, -3.4], [low, 26, -3.4], [high, 26, 4.6], [high, 5, -4.6], [high, -26, -4.6]]) {
    const walk = new Walk(st, u, v, st.y + 1.05);
    try { walk.bySigns(['others'], 'main hall'); } catch (error) { lost.push(`from ${st.name} ${u}: ${error.message}`); }
  }
  assert.deepEqual(lost, []);
  const trains = passage.parts.filter((p) => p.platform !== undefined).flatMap((p) => p.at.slice(0, 2));
  assert.deepEqual(signs.corners(trains.map((id) => [id, 'others', ['others']])), []);
  // In the hall itself they show to the counters of the KLIA Transit: on the right for people from the walkway, on the left for people from the LRT.
  const hall = passage.signs.filter((s) => s.part === 'main hall').flatMap((s) => s.rows.filter((r) => r.goal === 'others').map((r) => `${s.face[0]} ${r.arrow}`));
  assert.deepEqual(hall.sort(), ['-1 left', '1 right']);
});

test('KL Sentral: who changes to the airport train or the monorail is led into the main hall, and changes there', async () => {
  for (const [code, id, name, to] of [['KT1', 'KT', 'KLIA Transit', 'KT2'], ['MR1', 'MR', 'KL Monorail', 'MR2']]) {
    const goal = by(code), q = [0, 1].map((d) => stop(id, d, goal)).find((s) => s && s.i < line(id).stops[s.d].length - 1), train = { line: q.line.index, d: q.d, towards: q.line.ends[q.d] };
    for (const [st, u, v, over] of [[low, -30, 3.4, ['corridor', 'walkway']], [low, 26, -3.4, ['lobby', 'entrance']], [high, 26, 4.6, ['gates', 'arcade']]]) {
      const route = { legs: [planner.changeLeg(st, goal), { ...train, kind: 'wait', station: goal.id, seconds: 60 }, { ...train, kind: 'ride', stations: [goal.id, by(to).id], seconds: 600 }], to: { station: by(to).id }, end: { name: by(to).name }, total: 1000 };
      const walk = new Walk(st, u, v, st.y + 1.05), { guide, travel, game } = walk, said = new Set(), how = `from ${st.name} to the ${name}`, change = { ...route, legs: route.legs.slice(0, 1) };
      guide.start(change);
      const { left } = guide;
      guide.start(route);
      for (;;) {
        guide.update(1 / 30);
        said.add(guide.text);
        if (travel.foot.part.id === 'main hall' && guide.away(guide.target) < 0.5) break;
        assert.ok(walk.seconds < 400 && guide.target, `${how}: stuck at ${walk.place}, ${guide.text}`);
        walk.step(guide.target.x, guide.target.z);
        walk.bright();
      }
      guide.start(change);
      assert.ok(left > 90 && guide.left < 3, `${how}: ${left.toFixed(0)} s at the start, and still ${guide.left.toFixed(0)} s where one changes`);
      for (const part of over) assert.ok(walk.parts.includes(part), `${how}: not over ${part}: ${walk.parts.join(', ')}`);
      for (const text of said) assert.doesNotMatch(text, /LRT|MRT|number/, how);
      assert.deepEqual(game.hints.map((h) => h.text), [`Change to ${name}`], how);
      game.hints[0].run();
      await settled();
      await picture(game);
      assert.deepEqual([travel.station.st.name, travel.station.id, game.dark, game.asked], [goal.name, goal.id, 1, []], how);
    }
  }
});

// ---------- what stands on the walkway ----------

test('three travelators run along the walkway: people walk over them and beside them, but not through their handrails', async () => {
  const { TRAVELATORS } = await import('../src/stations/klsentral/link.js');
  assert.equal(TRAVELATORS.length, 3);
  for (const { leg: id, u0, u1, v0, v1 } of TRAVELATORS) {
    const { frame, y } = passage.plan.legs.find((l) => l.id === id), v = (v0 + v1) / 2;
    assert.ok(id === 'walkway' && u1 - u0 >= 20 && v1 - v0 >= 1, 'long enough, and wide enough for somebody to stand on it');
    assert.ok(v0 * v1 > 0 && Math.min(Math.abs(v0), Math.abs(v1)) >= 1.15, 'the middle of the walkway stays free');
    const free = (a, c) => { const [x0, z0] = toWorld(frame, ...a), [x1, z1] = toWorld(frame, ...c); return world.solids.sweep(x0, y + 0.9, z0, x1, y + 0.9, z1, 0.3) === 1; };
    assert.ok(free([u0 - 2, v], [u1 + 2, v]), 'along it, from before its beginning to behind its end');
    assert.ok(free([u0 - 2, 0], [u1 + 2, 0]), 'beside it');
    for (let u = u0 + 1; u < u1 - 1; u += 3) assert.ok(!free([u, v], [u, 0]), `through its handrail at ${u.toFixed(0)}`);
  }
});

test('KL Sentral: columns, counters and kiosks leave the middle of the way free', () => {
  for (const id of ['corridor', 'lobby', 'walkway', 'main hall', 'arcade', 'way to the trains', 'end']) {
    const { frame, long, y } = passage.plan.legs.find((l) => l.id === id);
    for (const v of [-1.15, 0, 1.15]) {
      const [x0, z0] = toWorld(frame, 1.5, v), [x1, z1] = toWorld(frame, long - 1.5, v);
      assert.ok(world.solids.sweep(x0, y + 0.9, z0, x1, y + 0.9, z1, 0.02) === 1, `${id}: something stands at ${v} m`);
    }
  }
});

test('KL Sentral: the look of the way is not heavy, and weak devices draw a third of its pieces or fewer', async () => {
  const [{ walk, boards, deepBoards }, { Build }, { terrain }] = await Promise.all(['../src/stations/klsentral/link.js', '../src/world/build.js', './place.js'].map((p) => import(p)));
  const drawn = (plain) => {
    let triangles = 0;
    for (const leg of passage.plan.legs) {
      const q = walk.legs[leg.id], b = new Build(), g = new Build(), move = (x, y, z) => [x, y, z];
      b.move = g.move = move;
      const t = { b, g, plain, move, signs: { add: () => (triangles += 2) }, part: (name) => (assert.ok(name in boards || name in deepBoards, name), [0, 0, 1, 1]), wall() {}, lintel() {}, floor() {}, usual: function* () {} };
      for (const run of [q?.inside?.(t, leg, {}), q?.shell?.(t, leg, terrain)]) while (run && !run.next().done);
      triangles += (b.idx.length + g.idx.length) / 3;
    }
    return triangles;
  };
  const [full, plain] = [drawn(false), drawn(true)];
  assert.ok(full < 9000 && plain <= full / 3, `${plain} of ${full} triangles`);
});
