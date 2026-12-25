// The ticket hall of the MRT station Bukit Bintang, with its escalators, stairs, gates and signs: src/stations/bukitbintang/concourse.js.
// Everything of the station is built, the platforms too. Whole ways through it are walked in bukitbintang-walk.test.js.
// Run: node --test tests/concourse.test.js

import './looks.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { ROWS, SIGNS, WAYS } from '../src/stations/bukitbintang/concourse.js';
import { ESCALATOR, ESCALATORS, FLOORS, GATES, STAIRS, stepsAt } from '../src/stations/bukitbintang/plan.js';
import { lanesOf } from '../src/stations/hall/fittings.js';
import { Passage } from '../src/transit/passage.js';
import { BUKIT_BINTANG } from '../src/transit/walks/bukitbintang.js';
import { built } from './built.js';

const s = built('KG18A'), { st, solids } = s, HALL = FLOORS.hall;
s.world.underground = true;
const stand = (u, v, y, up = 0.3) => { const [x, z] = toWorld(st, u, v); return solids.floor(x, z, st.y + y + up, 0) - st.y; };

test('one stands on the escalators as high as the plan says, all the way', () => {
  for (const e of ESCALATORS) {
    const k = Math.sign(e.top - e.foot), bad = [];
    for (let u = e.foot - k * ESCALATOR.comb; (e.top + k * ESCALATOR.comb - u) * k > 0; u += k * 0.4) for (const q of [-0.4, 0, 0.4]) {
      const y = stepsAt(e, u), got = stand(u, e.v + q, y);
      if (Math.abs(got - y) > 0.3) bad.push(`${u.toFixed(1)}: ${got.toFixed(2)}, not ${y.toFixed(2)}`);
    }
    assert.deepEqual(bad, [], e.name);
  }
});

test('the stairs between the platforms begin and end on their floors, and turn round on the landing', () => {
  for (const { foot, top, v, low, high } of STAIRS.halves) for (const [u, away, level] of [[foot, -1, low], [top, 1, high]]) {
    const k = Math.sign(top - foot) * away;
    assert.ok(Math.abs(stand(u + k * 0.8, v, FLOORS[level]) - FLOORS[level]) < 0.02, `the floor at ${u}, ${v}`);
    assert.ok(Math.abs(stand(u - k * 0.3, v, FLOORS[level], 0.5) - FLOORS[level]) < 0.4, `the first step at ${u}, ${v}`);
  }
});

test('the plan knows the lanes between the ticket gates', () => {
  for (const { name, aisles } of GATES) {
    const lanes = ROWS.filter((r) => r.of === name).flatMap((r) => lanesOf(r).lanes.map((l) => l.v)).sort((a, b) => a - b);
    assert.equal(aisles?.length, lanes.length, name);
    aisles.forEach((v, i) => assert.ok(Math.abs(v - lanes[i]) < 0.02, `${name}: ${v} is not ${lanes[i].toFixed(2)}`));
  }
});

// Where somebody gets to on the floor of the hall, on a grid. shut: whether the lanes of the gates are closed.
const STEP = 0.25, cell = (n) => Math.round(n / STEP);
function reached(from, shut) {
  const seen = new Set(), key = (i, k) => i * 1000 + k, list = [from.map(cell)], y = st.y + HALL;
  while (list.length) {
    const [i, k] = list.pop(), u = i * STEP, v = k * STEP, id = key(i, k);
    if (seen.has(id) || (shut && GATES.some((g) => Math.abs(u - g.u) < 0.3))) continue;
    const [x, z] = toWorld(st, u, v);
    if (Math.abs(solids.floor(x, z, y + 0.3, 0) - y) > 0.05 || solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit) continue;
    seen.add(id);
    list.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]);
  }
  return ([u, v]) => seen.has(key(cell(u), cell(v)));
}
const doorsteps = WAYS.map(({ name, at, dir }) => [name, [at[0] - dir[0] * 1.4, at[1] - dir[1] * 1.4]]);

test('through the gates one gets to every way up, and past them to none', () => {
  const open = reached([0, 0], false), shut = reached([0, 0], true);
  for (const [name, p] of doorsteps) {
    assert.ok(open(p), `the way to Pintu ${name}`);
    assert.ok(!shut(p), `past the gates to Pintu ${name}`);
  }
  // Also not from one side of the gates to the other through the gap at a wall or a column.
  for (const p of [[48, 0], [-50, 0]]) assert.deepEqual([open(p), shut(p)], [true, false], `${p}`);
});

// Where somebody under a sign goes on: the first point of the guide's way that is some metres off, from there.
const passage = new Passage(BUKIT_BINTANG, s.all.network.stations);
function onwards([u, v], goal) {
  const [x, z] = toWorld(st, u, v), y = st.y + HALL, { next } = passage.to(goal), clear = (p) => solids.clear(x, y + 1, z, p.x, p.y + 1, p.z) === 1;
  let p = passage.first(passage.part(x, y + 0.1, z), goal, x, y, z, clear);
  while (next[p.i] >= 0 && Math.hypot(p.x - x, p.z - z) < 4) p = passage.points[next[p.i]];
  return [(p.x - x) * st.tx + (p.z - z) * st.tz, (p.z - z) * st.tx - (p.x - x) * st.tz];
}

test('every arrow on a sign points to where the way really goes', () => {
  const goals = { 'Platform 1': 'low1', 'Platform 2': 'low0', ...Object.fromEntries(st.exits.map(({ name }, i) => [`Pintu ${name}`, `o${i}`])) };
  const TURNS = { up: 0, down: 0, upright: 45, aheadright: 45, right: 90, upleft: -45, aheadleft: -45, left: -90 }, wrong = [];
  let n = 0;
  for (const { at, walks, front, back } of SIGNS) for (const [rows, turn] of [[front, walks], [back, walks + Math.PI]]) for (const { text, way } of rows) {
    if (!goals[text]) continue;
    const [du, dv] = onwards(at, goals[text]), lies = (Math.atan2(dv * Math.cos(turn) - du * Math.sin(turn), du * Math.cos(turn) + dv * Math.sin(turn)) * 180) / Math.PI;
    n++;
    if (Math.abs(((lies - TURNS[way] + 540) % 360) - 180) > 50) wrong.push(`${text} at ${at}: the arrow points ${way}, but the way goes ${Math.round(lies)} degrees to the right`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(n > 30, `${n} rows`);
});
