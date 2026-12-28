// The looks of whole lines (src/stations/lines/), and the example in line.js: what each one has to keep to. The other tests of lines
// are in lines.test.js. Run: node --test tests/lines-looks.test.js

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { EXIT, FLOOR, GATES, toWorld } from '../shared/station.js';
import { SITES } from '../shared/stations.js';
import { arrange } from '../src/stations/boards.js';
import { Streets, know, knowLine, ownOf } from '../src/stations/index.js';
import { board } from '../src/stations/parts.js';
import { PART } from '../src/transit/signs.js';
import * as turns from '../src/transit/turns.js';
import { built, hung, painted, terrain } from './built.js';
import example from './line.js';
import { walked } from './walker.js';

const { endsOf, gatesOf, passes, ticketsOf, turnsBetween } = turns, RED = 0xc81e28, GREEN = 0x1fa347;
const count = (s, part = 'inner') => s[part].objects.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
const ends = (points) => [0, 1, 2].map((k) => [Math.min, Math.max].map((f) => f(...points.map((p) => p[k]))));
// The same numbers, but for what the graphics chip gets rounded.
const same = (got, want, name = '') => assert.ok(got.flat().every((n, i) => Math.abs(n - want.flat()[i]) < 0.02), `${name} [${got.flat().map((n) => n.toFixed(2))}] is not [${want.flat().map((n) => n.toFixed(2))}]`);

// Raised with stairs along the walls, with a platform in the middle, with one track; on the ground, and half below it.
const KINDS = ['KJ33', 'KJ31', 'KJ37', 'AG12', 'KJ4'];
// ---------- every file in src/stations/lines/, and the example in line.js ----------

const folder = new URL('../src/stations/lines/', import.meta.url), names = readdirSync(folder).filter((f) => f.endsWith('.js') && f !== 'parts.js');
const looks = [['the example', example], ...(await Promise.all(names.map(async (f) => [f, (await import(new URL(f, folder))).default])))];
const { list, network: { lines, stations } } = built('KJ33').all, triangles = (s) => s.inner.objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);

test('each look is for lines or stations that exist, and for each of them there is only one', () => {
  const taken = new Set();
  for (const [name, { lines: ids = [], codes = [], boards = {} }] of looks) {
    assert.ok(ids.length + codes.length, `${name}: for no line`);
    for (const id of ids) assert.ok(lines.some((l) => l.id === id), `${name}: line ${id}`);
    for (const code of codes) assert.ok(stations.some((st) => Object.values(st.codes).includes(code)), `${name}: station ${code}`);
    for (const id of name === 'the example' ? [] : codes.length ? codes : ids) assert.ok(!taken.has(id) && taken.add(id), `${name}: ${id} has two looks`);
    const { W, H } = arrange(boards);
    assert.ok(W <= 2048 && H <= 2048, `${name}: the boards need a picture of ${W} x ${H} dots`);
  }
});

// One station of each kind that has this look: raised, on the ground or below it, with the hall over or under the platforms, with these
// platforms, that many exits and galleries, and with a wall through its hall or not.
function kindsOf({ lines: ids = [], codes }) {
  const kinds = new Map();
  for (const { st, kind, L, exits, galleries, passage } of list) {
    if (!(codes ? Object.values(st.codes).some((c) => codes.includes(c)) : Object.keys(st.codes).some((id) => ids.includes(id)))) continue;
    if (!passage && SITES.some((s) => s.codes?.some((c) => Object.values(st.codes).includes(c)))) continue; // it has a file of its own, no look comes here
    const key = [kind, L.hall?.y > 0, ...L.platforms.map((p) => p.edges.map((e) => e >= 0)), exits.length, galleries.length, !!passage].join();
    if (!kinds.has(key)) kinds.set(key, Object.values(st.codes)[0]);
  }
  return [...kinds.values()];
}

test('each kind of station a look is for gets tried', () => {
  const kinds = (...ids) => [...new Set(kindsOf({ lines: ids }).map((code) => list.find((s) => Object.values(s.st.codes).includes(code))).map((s) => `${s.kind} ${s.L.platforms.length}${s.passage ? ' with a walk' : ''}`))].sort();
  assert.deepEqual(kinds('MR'), ['high 1', 'high 2']);
  assert.deepEqual(kinds('AG', 'SP'), ['ground 1', 'ground 2', 'high 1', 'high 2', 'high 2 with a walk']);
  assert.deepEqual(kinds('KJ'), ['ground 2', 'high 1', 'high 1 with a walk', 'high 2', 'high 2 with a walk', 'under 1', 'under 1 with a walk']);
});

// The same look, but it notes where its corners are (along the platform, up from the rails, across it), and what people cannot walk into.
function watched(file, seen) {
  const watch = (draw) => (typeof draw !== 'function' ? draw : function* (t, q) {
    const { st } = t, boxes = [], hung = [], drawn = [t.b, t.g, t.signs].map(({ pos }) => [pos, pos.length]);
    yield* draw({ ...t,
      stand(x0, x1, z0, z1, high) { boxes.push([t.at(x0, z0), t.at(x1, z1)]); t.stand(x0, x1, z0, z1, high); },
      sign(what, x, y, z, wide, high) { hung.push(...[-1, 1].flatMap((k) => [y, y + high].flatMap((h) => t.move(x + (k * wide) / 2, h, z)))); t.sign(what, x, y, z, wide, high); },
    }, q);
    for (const [pos, from] of [...drawn, [hung, 0]]) for (let i = from; i < pos.length; i += 3) {
      const [x, y, z] = pos.slice(i, i + 3), u = x * st.tx + z * st.tz, v = z * st.tx - x * st.tz;
      if (!boxes.some(([p, q]) => u > Math.min(p[0], q[0]) - 0.1 && u < Math.max(p[0], q[0]) + 0.1 && v > Math.min(p[1], q[1]) - 0.1 && v < Math.max(p[1], q[1]) + 0.1)) seen.push([u, y, v]);
    }
  });
  const all = (part) => part && Object.fromEntries(Object.entries(part).map(([k, draw]) => [k, watch(draw)]));
  return { ...file, inside: all(file.inside), platform: all(file.platform) };
}

// What every look has to keep to, at one station of each kind it is for. Says how heavy it is there.
function check(file) {
  return kindsOf(file).map((code) => {
    const seen = [], s = built(code, undefined, watched(file, seen)), { st, L } = s, usual = triangles(built(code)), all = triangles(s), less = triangles(built(code, undefined, file, { plain: true }));
    assert.ok(all < usual + 5000 && less < usual + 1500 && less <= all, `${code}: too heavy, ${all} triangles, ${less} on weak devices, usually ${usual}`);
    if (s.kind !== 'under') {
      for (const [u, y, v] of seen) {
        const floor = L.raised === y > (L.raised ? 0 : L.hall.y - 0.5) ? FLOOR : L.hall.y; // the hall is below the platforms, or above them
        if (y < floor + 0.3 || y > floor + 1.6) continue;
        const [x, z] = toWorld(st, u, v), feet = st.y + floor;
        assert.ok(s.solids.push(x, z, 0.32, feet + 0.45, feet + 1.75).hit, `${code}: people walk through what is at ${u.toFixed(1)}, ${v.toFixed(1)}, ${(y - floor).toFixed(1)} above the floor`);
      }
      if (!s.passage) walked(s, code); // Masjid Jamek has its own way through both halls, see jameklines.test.js
    }
    return `${code} (${s.kind}): ${all} triangles, ${less} on weak devices, usually ${usual}`;
  });
}

for (const [name, file] of looks) {
  test(`the look of ${name}: people get in and out, bump into what stands there, and it is not too heavy`, () => {
    for (const line of check(file)) console.log(`${name} at ${line}`);
  });
}

test('every look has its ticket machines before the gates, under a board that says so', () => {
  let tried = 0;
  for (const [name, file] of looks) {
    const code = kindsOf(file).find((c) => list.find((s) => Object.values(s.st.codes).includes(c)).kind !== 'under'), asked = new Map();
    if (!code) continue; // a look for stations below the ground
    const note = (part, draw) => (typeof draw !== 'function' ? draw : function* (t, q) {
      const noted = (tool) => (what, ...at) => { asked.set(what, [...(asked.get(what) ?? []), part]); tool(what, ...at); };
      yield* draw({ ...t, sign: noted(t.sign), hang: noted(t.hang) }, q);
    });
    const s = built(code, undefined, { ...file, inside: Object.fromEntries(Object.entries(file.inside).map(([part, draw]) => [part, note(part, draw)])) });
    assert.deepEqual(asked.get('tickets'), gatesOf(s).map(() => 'tickets'), `${name} at ${code}: one board at each door`);
    if (file.boards.steps) assert.deepEqual(asked.get('steps'), gatesOf(s).map(() => 'tickets'), `${name} at ${code}: how one buys a token stands behind the gates`);
    tried++;
  }
  assert.ok(tried >= 20, `${tried} looks`);
});

test('a file may fill every place it gets, at each kind of station of all lines', () => {
  check({
    lines: lines.map((l) => l.id),
    inside: { *ends({ stand }, { wide, deep }) { stand(-wide / 2, wide / 2, 0, deep, 2); }, *tickets({ stand }, { wide, deep }) { stand(-wide / 2, wide / 2, 0, deep, 2); } },
    platform: { *stands({ stand }, { wide, deep, island }) { stand(-wide / 2, wide / 2, island ? -deep / 2 : 0, island ? deep / 2 : deep, 2); } },
  });
});

test('things people walk through are found: walls, glass and boards', () => {
  const box = (t, what) => (what === 'board' ? t.sign('name', 0, 0.8, 0, 1.6, 0.3) : t[what].use(GREEN).box(-0.4, 0.4, 0, 1.2, -0.4, 0.4));
  for (const where of ['inside', 'platform']) for (const what of ['b', 'g', 'board']) {
    assert.throws(() => check({ codes: ['KJ33'], [where]: { *more(t) { box(t, what); } } }), /people walk through what is at/, `${what} ${where}`);
    check({ codes: ['KJ33'], [where]: { *more(t) { box(t, what); t.stand(-0.9, 0.9, -0.5, 0.5, 1.2); } } });
  }
});
