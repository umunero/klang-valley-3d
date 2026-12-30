// The stairs of Pintu C at Bukit Bintang, beside its escalators: what one sees of them from inside the gates, and from their foot.
// Run: node --test tests/pintuc.test.js

import './looks.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { CEILINGS, CLIMBS, COLUMNS, FLOORS, GATES, RED, STAIR_C } from '../src/stations/bukitbintang/plan.js';
import { stage } from './stage.js';

const { by } = await import('./place.js'), { look } = await import('./drawn.js'), { built } = await import('./built.js'), { toWorld } = await import('../shared/station.js');
const { concourse, hall } = await import('../src/stations/bukitbintang/concourse.js'), { END, profile, through, under } = await import('../src/stations/bukitbintang/pintuc.js');
const st = by('KG18A'), F = st.ys[0] + FLOORS.hall, { around, seen } = look([st]), glass = look([st], { glass: true }), way = CLIMBS.find((w) => w.name === 'C' && w.landing), { at, first } = profile(way);
const both = CLIMBS.find((w) => w.name === 'C' && !w.landing);
const ray = ([u, y, v], [a, b, c], backs) => { const [x, z] = toWorld(st, u, v), [p, q] = toWorld(st, a, c); around({ x, y: F + y, z }, 40); return seen(x, F + y, z, p, F + b, q, backs); };
const pane = ([u, y, v], [a, b, c]) => { const [x, z] = toWorld(st, u, v), [p, q] = toWorld(st, a, c); glass.around({ x, y: F + y, z }, 40); return glass.seen(x, F + y, z, p, F + b, q); };

test('they begin with a short flight and a landing, as in the film, and then go up to the street', () => {
  assert.equal(at(first + 1), 0);
  assert.ok(Math.abs(at(22.7) - 13 / 6) < 0.01 && Math.abs(at(23.3) - at(22.1)) < 0.01, 'the landing');
  for (let u = 21.5; u > 18; u -= 0.5) assert.ok(at(u - 0.5) - at(u) > 0.2, `it rises at ${u}`);
  assert.deepEqual(way.flights.map((f) => f.shape.flights), [[13, 16], [16, 15]], 'nobody climbs more than 16 steps in one go');
});

test('nothing hangs over their steps, up to where nobody gets', () => {
  const hits = [];
  for (const v of [-9.9, -10.6, -11.4, -12.2]) for (let up = 0.35; up < 2.2; up += 0.15) {
    const line = [first + 2, first, 24, 22, 20, 18.6].map((u) => [u, at(u) + up, v]);
    for (let i = 1; i < line.length; i++) { const hit = ray(line[i - 1], line[i]); if (hit && hit.what !== 'a pane') hits.push(`${hit.what} at ${(line[i - 1][0] + (line[i][0] - line[i - 1][0]) * hit.at).toFixed(1)}, ${v}, ${up.toFixed(2)} m over the steps`); }
  }
  assert.deepEqual(hits, []);
});

test('from inside the gates one looks at their side: steel up to the steps, and over it glass and handrails', () => {
  const eye = GATES[1].v0 + 2;
  for (const u of [26.4, 25, 23.5, 22.9, 21.9]) { // at 21.4 hangs a sign
    const over = Math.min(CEILINGS.hall - 0.2, at(u) + 0.6);
    for (const y of [1.2, at(u) - 0.1].filter((q) => q > 1.15 && q <= at(u) - 0.09)) { const hit = ray([u, y, -8.9], [u, y, -13]); assert.ok(hit && Math.abs(-8.9 - 4.1 * hit.at - STAIR_C.side) < 0.1, `at ${u}, ${y.toFixed(1)} m up: ${hit ? (-8.9 - 4.1 * hit.at).toFixed(2) : 'nothing'}`); }
    const hit = ray([u, over, eye], [u, over, -13]);
    assert.ok(hit && Math.abs(eye - (eye + 13) * hit.at - STAIR_C.side) < 0.12, `over the steps at ${u}: ${hit?.what} at ${(eye - (eye + 13) * (hit?.at ?? 1)).toFixed(2)}`);
  }
});

test('the side of the upper flight is of steel too, from its dark underside up to the steps', () => {
  for (const u of [20.7, 20]) for (const y of [at(u) - 0.1, at(u) - 0.5]) { const hit = ray([u, y, -8.9], [u, y, -13]); assert.ok(hit && Math.abs(-8.9 - 4.1 * hit.at - STAIR_C.side) < 0.1, `at ${u}, ${y.toFixed(1)} m up: ${hit ? (-8.9 - 4.1 * hit.at).toFixed(2) : 'nothing'}`); }
});

test('where they go up through the ceiling nothing stays open: not over their side, not over their black underside, not beside the slats', () => {
  const open = [];
  for (let u = 17.6; u < 20.8; u += 0.1) for (let y = under(u) + 0.03; y < Math.min(CEILINGS.hall, at(u) + 0.15) - 0.01; y += 0.03) {
    const hit = ray([u, y, -9.4], [u, y, -13]), v = hit ? -9.4 - 3.6 * hit.at : null; // from behind the glass that hangs beside them
    if (v === null || Math.abs(v - STAIR_C.side) > 0.1) open.push(`their side at ${u.toFixed(1)}, ${y.toFixed(2)}: ${v?.toFixed(2)}`);
  }
  // Up from the escalators one looks along the end of the ceiling: what one sees there is right at it.
  for (const v of [-11.4, -10.5, -9.8, -9.5, -9.3]) for (const [a, b] of [[14.5, 0.65], [16.5, -0.8]]) for (let u = through(CEILINGS.hall) - 0.06; u < through(CEILINGS.hall) + 0.02; u += 0.004) {
    const f = 1.15, hit = ray([a, b, v], [a + (u - a) * f, b + (CEILINGS.hall - b) * f, v]);
    if (!hit || hit.at * f > 1.06) open.push(`the end of the ceiling at ${u.toFixed(3)}, ${v}`);
  }
  assert.deepEqual(open, []);
});

test('under their upper flight it is dark, down to a wall across', () => {
  for (const u of [19, 20, 20.8]) { const hit = ray([u, 0.8, -10.6], [u, 3.6, -10.6]), y = 0.8 + 2.8 * hit.at; assert.ok(Math.abs(y - under(u)) < 0.02, `at ${u} it hangs ${y.toFixed(2)} m over the floor`); }
  const wall = ray([19.8, 0.8, -10.6], [23, 0.8, -10.6]);
  assert.ok(wall && Math.abs(19.8 + 3.2 * wall.at - END) < 0.02, 'the wall across');
  assert.ok(ray([19, 0.6, -10], [21, 0.6, RED - 0.4]), 'the red wall ends there');
});

test('the escalators stand out into the hall: behind them one sees the white wall, and at their other side a wall of the same kind', () => {
  const eye = [36.47, 1.48, -9.34], ends = both.at[0] - both.foot + 2.75;
  assert.ok(Math.abs(ends - 34) < 0.15 && ends - both.at[0] > 2, `they end at ${ends.toFixed(2)}, their mouth is at ${both.at[0]}`);
  for (const u of [32.2, 33.4]) { const hit = ray(eye, [u, 1.2, -19]); assert.ok(hit && Math.abs(-9.34 - 9.66 * hit.at + 18.4) < 0.05, `towards ${u}: ${hit ? (-9.34 - 9.66 * hit.at).toFixed(2) : 'nothing'}`); }
  for (const u of [28, 29.5, 31]) { const hit = ray([u, 1.6, -13], [u, 1.6, -15]); assert.ok(hit?.what === 'a wall or a ceiling' && Math.abs(-13 - 2 * hit.at + 13.65) < 0.05, `at ${u}: ${hit?.what}`); }
});

test('a white board with a dark frame hangs across the mouth of the stairs, and beside it a pane of glass right over the railing', () => {
  for (const v of [-9.8, -11, -12.3]) {
    const hit = ray([24, 3.3, v], [28, 3.3, v]);
    assert.ok(hit && Math.abs(24 + 4 * hit.at - (STAIR_C.mouth - 0.1)) < 0.1, `at ${v}: ${hit ? (24 + 4 * hit.at).toFixed(2) : 'nothing'}`);
    assert.equal(ray([26, 2.7, v], [30, 2.7, v]), null, 'one walks under it');
  }
  for (const u of [18.4, 22, 26.8]) { const hit = pane([u, 3.1, -8.9], [u, 3.1, -9.5]); assert.ok(hit?.what === 'a pane' && Math.abs(-8.9 - 0.6 * hit.at + 9.25) < 0.06, `at ${u}: ${hit?.what}`); }
});

test('the slim pillar before the railing says to who walks past on the way to the gates which platform is below', () => {
  const { corners } = stage((t) => concourse({ ...t, rooms: t.signs })).boards.find(({ name }) => name === 'pillar2'), [us, ys, vs] = [0, 1, 2].map((i) => corners.map((p) => p[i]));
  assert.ok(Math.max(...vs) - Math.min(...vs) < 1e-6 && Math.abs(vs[0] + 8.61) < 0.05, `its text looks north, across the hall: ${vs}`);
  assert.ok(Math.min(...us) > 22.1 && Math.max(...us) < 22.6 && Math.abs(Math.min(...ys) - F + st.ys[0] - 0.81) < 0.05, `${us}, ${ys}`);
  const back = ray([22.35, 1.8, -9.4], [22.35, 1.8, -8.2]);
  assert.ok(back && -9.4 + 1.2 * back.at > GATES[1].fences[0][0][1] + 0.05, 'the pillar stands before the railing, not in it');
});

test('no lamp hangs where the stairs go up through the ceiling', () => {
  for (const { at: [u, v] } of hall.ceiling.lamps) assert.ok(u < through(CEILINGS.hall) - 0.3 || v > STAIR_C.side + 0.5, `at ${u.toFixed(1)}, ${v}`);
});

test('over the way through the gates runs a field of the ceiling without lamps, and a beam lies over the columns before Pintu C', () => {
  const { lines, beams } = hall.ceiling, [, , v0, v1] = beams.find(([a, b, c, d, deep]) => a < 30 && b > 48 && c > -9 && d < -7 && deep < 0.05), [, , w0, w1] = beams.find(([a, b, c, d, deep]) => a < 30 && b > 48 && c > -7 && d < -6 && deep < 0.05);
  assert.ok(w0 - v1 > 1.2 && w0 - v1 < 1.6 && v1 - v0 < 0.15 && w1 - w0 < 0.15, 'between two thin joints');
  for (const line of lines) if (line.u1 > 24 && line.u0 < 50) assert.ok(line.v1 <= v0 + 0.01 || line.v0 >= w1 - 0.01, `lamps at ${line.v0}…${line.v1}`);
  for (const [u, v] of COLUMNS.hall.filter((c) => Array.isArray(c) && c[1] < -12)) assert.ok(beams.some(([a, b, c, d, deep]) => a < u && b > u && c < v - 0.4 && d > v + 0.4 && deep > 0.1), `the column at ${u}, ${v}`);
});

test('the guide leads up on the escalator, under the sign of Pintu C, and only who is on the stairs already goes on up there', async () => {
  const { passage } = built('KG18A', undefined, (await import('../src/stations/bukitbintang.js')).default), i = st.exits.findIndex((e) => e.name === 'C'), goal = `o${i}`, { next, seconds } = passage.to(goal), { points } = passage.plan;
  const parts = passage.parts.filter((p) => p.id === 'out' && p.exit === i), [stairs, steps] = parts.filter((p) => p.y2 !== undefined && !p.runs);
  assert.deepEqual(parts.map((p) => p.runs ?? 0).sort(), [-1, 0, 0, 0, 1], 'an escalator up and one down, and stairs with a landing');
  const wrong = [], chain = (q) => { const all = [q.id]; while (next[q.i] >= 0) all.push((q = passage.points[next[q.i]]).id); return all; };
  for (let u = 14; u < 70; u += 2) for (let v = -17.5; v < 3.5; v += 1.5) {
    const [x, z] = toWorld(st, u, v), part = passage.part(x, F + 0.1, z);
    if (part?.f !== 0 || !['hall', 'lowyat'].includes(part.id)) continue;
    const way = chain(passage.first(part, goal, x, F, z));
    if (!way.includes(`${goal}h`) || way.some((id) => id.startsWith(`${goal}s`))) wrong.push(`${u}, ${v}: ${way.join(' ')}`);
  }
  assert.deepEqual(wrong, [], 'from there it leads up the stairs');
  const frame = passage.frames[stairs.f];
  for (const part of [stairs, steps]) for (const k of [0.1, 0.5, 0.9]) {
    const [x, z] = toWorld(frame, part.foot + (part.head - part.foot) * k, (part.v0 + part.v1) / 2), y = passage.floor(part, x, z), on = passage.part(x, y + 0.1, z), p = passage.first(on, goal, x, y, z);
    assert.ok(on === part && p.y > y && seconds[p.i] < 45 && points[p.id][0] === stairs.f, `at ${y.toFixed(1)} on the stairs it leads to ${p.id}`);
  }
});
