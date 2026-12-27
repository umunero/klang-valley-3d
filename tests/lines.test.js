// The looks of whole lines (src/stations/lines/), and what a file can change inside a ticket hall above the ground and on the platform
// over it. The files of single stations have the same keys. Run: node --test tests/lines.test.js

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

// ---------- which look a station gets ----------

test('a station without a file of its own has the look of its line', () => {
  const all = { lines: ['T1'] }, some = { lines: ['T1'], codes: ['T1-7'] }, second = { lines: ['T2'] };
  for (const file of [second, all, some]) knowLine(file);
  assert.equal(ownOf({ codes: { T1: 'T1-2' } }).file, all);
  assert.equal(ownOf({ codes: { T1: 'T1-7' } }).file, some, 'one for some stations goes before that for the line');
  assert.equal(ownOf({ codes: { T1: 'T1-3', T2: 'T2-3' } }).file, all, 'where two lines share a station the first one counts');
  assert.equal(ownOf({ codes: { T3: 'T3-1' } }), null);
  know({ id: 'mine' }, { codes: ['T1-2'] });
  assert.equal(ownOf({ codes: { T1: 'T1-2' } }).file.id, 'mine', 'its own file goes before all looks');
});

test('an exit with a board of its own keeps the usual sign when only the line has a look', () => {
  const exits = [{ name: 'A', u: 0, side: 1, out: 3, dir: 1, board: 'exitA' }];
  assert.ok(built('KJ37', (st) => (st.exits = exits), { boards: { other: { text: 'x' } }, inside: {} }).inner.objects.length);
});

// ---------- the ticket hall ----------

for (const code of KINDS) {
  test(`each part of the ticket hall of ${code} can have another colour, be drawn by the file, or be left out`, () => {
    const usual = built(code), all = count(usual);
    for (const part of ['floor', 'ceiling', 'walls', 'gates', 'tickets', 'ends']) {
      const none = count(built(code, undefined, { inside: { [part]: false } }));
      assert.ok(none < all, `${part}: nothing is left out`);
      // On the ground the ceiling belongs to the deck.
      if (part !== 'ceiling' || usual.L.raised) {
        const other = built(code, undefined, { inside: { [part]: RED } });
        assert.ok(painted(other, RED).length > 0, `${part}: no other colour`);
        assert.equal(count(other), all, `${part}: only the colour changes`);
      }
      let times = 0;
      const mine = built(code, undefined, { inside: { *[part]({ b }) { times++; b.use(GREEN).box(-0.1, 0.1, 1, 1.2, 0, 0.1); yield; } } });
      assert.ok(times > 0, part);
      assert.equal(count(mine), none + times * 24, part);
      assert.equal(painted(mine, GREEN).length, times * 24, part);
    }
    const more = built(code, undefined, { inside: { *more({ b }, { x1, z0 }) { b.use(GREEN).box(0, x1, 0, 1, z0, 0); yield; } } }), { hall, v0 } = usual.L;
    assert.equal(count(more), all + 24, 'more comes on top');
    same(ends(painted(more, GREEN)), [[0, hall.u], [hall.y, hall.y + 1], [v0, 0]]);
  });
}

test('a file can add to a part and keep the usual one, also in another colour', () => {
  for (const [code, parts] of [['KJ33', { inside: ['floor', 'ceiling', 'walls', 'gates', 'tickets'], platform: ['back'] }], ['AG12', { inside: ['floor', 'ceiling', 'walls', 'gates', 'tickets'], platform: ['back'] }]]) {
    const all = count(built(code));
    for (const [where, names] of Object.entries(parts)) for (const name of names) {
      const usual = built(code, undefined, { [where]: { [name]: 0x818283 } }), spots = JSON.stringify(painted(usual, 0x818283));
      let times = 0;
      const more = built(code, undefined, { [where]: { *[name](t) { times++; yield* t.usual(0x818283); t.b.use(GREEN).box(-0.1, 0.1, 1, 1.2, 0, 0.1); } } });
      assert.equal(count(more), all + times * 24, `${code}: ${name}`);
      assert.equal(JSON.stringify(painted(more, 0x818283)), spots, `${code}: the usual ${name} stands somewhere else`);
      // What the file adds is in its own place afterwards, not in that of the usual one.
      const plain = built(code, undefined, { [where]: { *[name](t) { t.b.use(GREEN).box(-0.1, 0.1, 1, 1.2, 0, 0.1); } } });
      assert.equal(JSON.stringify(painted(more, GREEN)), JSON.stringify(painted(plain, GREEN)), `${code}: ${name}`);
    }
  }
});

test('a file that draws every part as usual changes nothing, also not what is drawn after it', () => {
  const same = function* ({ usual }) { yield* usual(); }, nothing = function* () { yield; };
  for (const code of ['KJ33', 'AG12']) {
    const usual = built(code), s = built(code, undefined, { inside: { floor: same, ceiling: same, walls: same, gates: same, tickets: same, more: nothing }, platform: { back: same, more: nothing } });
    for (const part of ['inner', 'outer']) s[part].objects.forEach(({ geometry: { attributes: { position } } }, i) => {
      const was = usual[part].objects[i].geometry.attributes.position.array, at = position.array.findIndex((n, k) => n !== was[k]);
      assert.ok(at < 0 && was.length === position.array.length, `${code}: ${part} ${i}, corner ${Math.floor(at / 3)}`);
    });
  }
});

// What a file draws at x (to the right), y (up) and z (towards whoever looks at it) has to be there, and not turned inside out.
function placed(s, hex = GREEN) {
  const { tx, tz } = s.st, out = [];
  for (const { geometry: { attributes: { position: p, normal: n, aPaint: c } } } of s.inner.objects) {
    for (let i = 0; c && i < c.count; i += 4) {
      if ([16, 8, 0].some((k, j) => c.array[i * c.itemSize + j] !== ((hex >> k) & 255))) continue;
      const at = (a, j) => [a.getX(j) * tx + a.getZ(j) * tz, a.getY(j), a.getZ(j) * tx - a.getX(j) * tz];
      out.push({ corners: [0, 1, 2, 3].map((k) => at(p, i + k)), looks: at(n, i) });
    }
  }
  return out;
}
// A plate that looks at whoever looks at it: its left end lower than its right one.
const plate = ({ b }, z = 0.5) => b.use(GREEN).face([[-0.5, 1, z], [0.5, 1, z], [0.5, 1.6, z], [-0.5, 1.3, z]]);

for (const code of ['KJ33', 'KJ19', 'AG12']) {
  test(`gates drawn by a file stand behind every door of ${code}, and look into the hall`, () => {
    const s = built(code, (st) => { if (code === 'KJ19') st.exits = [{ name: 'A', u: 59, side: -1, out: 1.5, dir: 1 }, { name: 'B', u: 0, side: 1, out: 2, dir: 1 }]; }, { inside: { *gates(t) { plate(t, GATES); } } });
    const gates = gatesOf(s), seen = placed(s);
    assert.equal(seen.length, gates.length);
    for (const { at } of gates) {
      const [u, v] = at(0, GATES), [u0, v0] = at(0, 0), into = [(u - u0) / GATES, 0, (v - v0) / GATES];
      const q = seen.find(({ corners }) => Math.hypot(...[0, 2].map((k) => corners.reduce((n, c) => n + c[k] / 4, 0) - [u, 0, v][k])) < 0.01);
      assert.ok(q, `none at ${u.toFixed(1)}, ${v.toFixed(1)}`);
      same(q.looks, into, 'it looks to');
      // Whoever stands in the hall and looks at the door sees its higher end on the right.
      const [left, right] = [q.corners.toSorted((a, b) => b[1] - a[1])[1], q.corners.toSorted((a, b) => b[1] - a[1])[0]];
      assert.ok((right[0] - left[0]) * into[2] - (right[2] - left[2]) * into[0] > 0.9);
    }
  });
}

// KG09 has doors in its end walls, at MR5 the stairs leave no room on the usual side.
for (const code of ['KJ33', 'KG09', 'AG12', 'MR5']) {
  test(`ticket machines drawn by a file stand before the gates of every door of ${code}, beside the lanes, and look at who comes in`, () => {
    const facts = [], s = built(code, undefined, { inside: { *tickets(t, q) { facts.push(q); plate(t, q.deep); } } }), seen = placed(s), doors = gatesOf(s);
    assert.equal(seen.length, doors.length);
    for (const { at } of doors) {
      // On one of the two sides, the front a little before the railing.
      const [k, q] = [1, -1].map((k) => [k, seen.find(({ corners }) => { const [u, v] = at(k * 1.58, 0.86); return Math.hypot(...[u, v].map((n, i) => corners.reduce((m, c) => m + c[i * 2] / 4, 0) - n)) < 0.02; })]).find(([, q]) => q) ?? [];
      assert.ok(q, `none at ${at(0, 0.86).map((n) => n.toFixed(1))}`);
      const [u, v] = at(k, 0), [u0, v0] = at(0, 0);
      same(q.looks, [u0 - u, 0, v0 - v], 'it looks to');
    }
    for (const { wide, deep } of facts) assert.ok(Math.abs(wide - 1.28) < 1e-9 && Math.abs(deep - 0.57) < 1e-9, `${wide} by ${deep} m`);
  });
}

test('what stands at the end walls of a hall gets free places there, the widest one first', () => {
  for (const code of KINDS) {
    const got = [], s = built(code, undefined, { inside: { *ends(t, q) { got.push(q); plate(t); } } }), { hall, v0, v1 } = s.L;
    assert.ok(got.length >= 1, code);
    got.forEach((q, i) => {
      assert.equal(q.n, i);
      assert.ok(q.wide >= 1.2 && q.wide < v1 - v0 && q.deep >= 1 && (!i || q.wide <= got[i - 1].wide), `${code}: ${JSON.stringify(q)}`);
    });
    for (const { corners, looks } of placed(s)) {
      const u = corners[0][0], k = Math.sign(u);
      assert.ok(Math.abs(Math.abs(u) - (hall.u - 0.62)) < 0.02, `${code}: 0.5 m before the wall, not at ${u}`);
      same(looks, [-k, 0, 0], 'it looks to');
    }
  }
});

test('nowhere the places at the end walls lie before a door, some gates, their ticket machines or the stairs', () => {
  const list = built('KJ33').all.list.filter((s) => s.kind !== 'under');
  let none = 0;
  for (const s of list) {
    const { hall, stairs, raised } = s.L, places = endsOf(s);
    if (!places.length) none++;
    for (const { k, from, to, deep } of places) {
      const hits = (u, v, r) => u * k > hall.u - deep - r && v > from - r && v < to + r;
      for (const { at } of gatesOf(s)) for (const a of [-1.65, -0.8, 0, 0.8, 1.65]) for (let d = 0; d < 4.2; d += 0.2) assert.ok(!hits(...at(a, d), 0.05), `${s.name}: gates`);
      for (const { box: [u0, u1, v0, v1] } of ticketsOf(s)) for (const u of [u0, u1]) for (const v of [v0, v1]) assert.ok(!hits(u, v, 1.29), `${s.name}: no room to pass the ticket machines`);
      if (!raised) for (const q of stairs) assert.ok(!hits(q.u0, q.v, 1.4), `${s.name}: stairs`);
      assert.ok(raised === undefined || stairs.every((q) => !raised || Math.abs(q.u1) < hall.u - deep - 1.5), s.name);
    }
  }
  assert.ok(none < 6, `${none} of ${list.length} stations have no place`);
});

test('nothing of the usual hall stands in the places at its end walls', () => {
  // At Masjid Jamek a wall divides the hall.
  for (const code of [...KINDS, 'KJ14', 'AG7']) {
    const s = built(code, undefined, { inside: { ends: false } }), { hall } = s.L, y = s.st.y + hall.y + 0.5;
    const free = (...ends) => s.solids.clear(...ends.flatMap(([u, v]) => { const [x, z] = toWorld(s.st, u, v); return [x, y, z]; })) === 1;
    for (const { k, from, to, deep } of endsOf(s)) for (let d = 0.2; d < deep; d += 0.4) {
      assert.ok(free([k * (hall.u - d), from + 0.02], [k * (hall.u - d), to - 0.02]), `${code}: from ${from.toFixed(1)} to ${to.toFixed(1)}, ${d.toFixed(1)} m before the wall`);
    }
  }
});

test('people bump into what a file puts into the hall, and the arrow leads around it', () => {
  const s = built('KJ33', undefined, { inside: { *more({ stand }) { stand(6, 8, -3, 3, 1.2); yield; } } }), { st, L, solids, all } = s, y = st.y + L.hall.y;
  const at = (u, v) => toWorld(st, u, v);
  assert.ok(solids.push(...at(6.2, 0), 0.32, y + 0.45, y + 1.75).hit);
  assert.ok(solids.clear(...[at(3, 0), at(11, 0)].flatMap(([x, z]) => [x, y + 0.6, z])) < 1);
  const way = [[3, 0], ...all.around(s, { u: 3, v: 0 }, [11, 0]).slice(1).map((p) => [(p.x - st.x) * st.tx + (p.z - st.z) * st.tz, (p.z - st.z) * st.tx - (p.x - st.x) * st.tz]), [11, 0]];
  assert.ok(way.length >= 4, 'two corners to turn at');
  for (let i = 1; i < way.length; i++) assert.equal(solids.clear(...[at(...way[i - 1]), at(...way[i])].flatMap(([x, z]) => [x, y + 0.6, z])), 1, `from ${way[i - 1]} to ${way[i]}`);
});

test('whatever stands in a hall, the arrow leads people around it on their way to the trains and to the street', () => {
  walked(built('KJ33', undefined, { inside: { *more({ stand }) { stand(-11, -9, 3, 8.6, 2.2); } } }), 'KJ33, a box between gates and stairs');
  // As deep as they may be, the things at the end walls of a hall on the ground reach up to where people walk.
  for (const code of ['AG11', 'AG12', 'KJ4']) walked(built(code, undefined, { inside: { *ends({ stand }, { wide, deep }) { stand(-wide / 2, wide / 2, 0, deep, 2); } } }), `${code}, full end walls`);
  // In the middle of the longest part of the usual way through the hall, also in through a gallery and from one platform to the other.
  for (const code of ['KJ31', 'KJ22', 'KJ14', 'AG12', 'MR2']) {
    const { st, L, all, exits } = built(code), way = all.way(all.list[st.id], exits.length - 1, 0).filter((p) => Math.abs(p.y - st.y - L.hall.y) < 0.01).map((p) => [(p.x - st.x) * st.tx + (p.z - st.z) * st.tz, (p.z - st.z) * st.tx - (p.x - st.x) * st.tz]).filter(([u, v]) => Math.abs(u) < L.hall.u - 1 && v > L.v0 + 3.5 && v < L.v1 - 3.5);
    const far = (i) => Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]), i = way.slice(1).reduce((best, _, k) => (far(k + 1) > far(best) ? k + 1 : best), 1), [u, v] = [0, 1].map((k) => (way[i][k] + way[i - 1][k]) / 2);
    assert.ok(far(i) > 2, `${code}: only ${far(i).toFixed(1)} m`);
    walked(built(code, undefined, { inside: { *more({ stand }) { stand(u - 0.5, u + 0.5, v - 0.5, v + 0.5, 2); } } }), `${code}, a box at ${u.toFixed(1)}, ${v.toFixed(1)}`);
  }
});

test('the usual way is taken where nothing stands on it, there and back', () => {
  // To the right, then up. People turn 1.5 m before the corner: on the way there they cut it above, on the way back on the left.
  const way = [[0, 0, 0.3], [5, 0, 1.5], [5, 5, 0.3]], box = (u, v) => [[u - 0.1, u + 0.1, v - 0.1, v + 0.1]];
  assert.ok(passes([], way) && passes(box(2, 3), way) && passes(box(5.9, 0), way), 'beside the way, or in the corner nobody walks to');
  for (const [u, v, name] of [[2, 0, 'there'], [5, 3, 'there and back'], [3, 0.9, 'back'], [4.2, 1.9, 'there, after the corner']]) assert.ok(!passes(box(u, v), way), name);
});

test('the arrow leads away from right beside a thing, and from before the lowest step', () => {
  const s = built('KJ33', undefined, { inside: { *more({ stand }) { stand(6, 8, -3, 3, 1.2); } } }), { st, L, solids } = s, y = st.y + L.hall.y + 0.6;
  const { u0, u1, v } = L.stairs[0], k = Math.sign(u1 - u0);
  for (const [name, from, to] of [['beside a thing', [5.68, 0], [11, 0]], ['before the lowest step', [u0 - k * 0.35, v], [u1 + k * 2, v]]]) {
    const way = [from, ...turnsBetween(s, from, to), to].map(([a, c]) => toWorld(st, a, c));
    assert.ok(way.length >= 4, `${name}: straight through`);
    for (let i = 1; i < way.length; i++) assert.equal(solids.clear(way[i - 1][0], y, way[i - 1][1], way[i][0], y, way[i][1]), 1, `${name}: part ${i}`);
  }
});

test('the arrow knows what a file puts there after it has looked for a way', () => {
  // A hall is built in pieces, while people may be on their way to it.
  const s = built('KJ33', undefined, { inside: { *more({ s: hall, stand }) { turnsBetween(hall, [3, 0], [11, 0]); stand(6, 8, -3, 3, 1.2); } } });
  assert.ok(turnsBetween(s, [3, 0], [11, 0]).length >= 2);
});

test('from the foot of the stairs nobody is led back into their railing', () => {
  // A counter through the whole hall. The gap in it lies beside the stairs, 4 m behind their foot.
  for (const code of ['KJ25', 'KJ33']) {
    const { L } = built(code), { u0, u1, v } = L.stairs.find((q) => q.v > (L.v0 + L.v1) / 2), gap = u0 + Math.sign(u1 - u0) * 2.8, mid = (L.v0 + L.v1) / 2, end = L.hall.u - 1.4;
    walked(built(code, undefined, { inside: { *more({ stand }) { for (const [a, c] of [[-end, gap - 1], [gap + 1, end]]) stand(a, c, mid - 0.4, mid + 0.4); } } }), `${code}, a counter with a gap beside the stairs at ${u0}, ${v.toFixed(1)}`);
  }
});

test('the walls a file draws leave the doors open, and people cannot walk through them', () => {
  for (const code of KINDS) {
    const got = [], s = built(code, undefined, { inside: { *walls({ at }, q) { got.push({ ...q, at: at(0, 0) }); } } }), usual = built(code);
    assert.equal(got.filter((q) => q.door).length, gatesOf(s).length + (s.L.raised ? 0 : s.L.stairs.length), `${code}: doors`);
    for (const q of got) assert.ok(q.wide > 0.05 && q.high > 3 && (!q.door || (q.door > 2.4 && q.door < 3)), JSON.stringify(q));
    // All around the hall they are where the usual ones are.
    const { hall, v0, v1 } = s.L, y = s.st.y + hall.y;
    for (const [u, v, a, c] of [...[-1, 1].flatMap((k) => [-0.9, -0.5, -0.2, 0, 0.2, 0.5, 0.9].map((f) => [f * hall.u, k > 0 ? v1 : v0, 0, k])), ...[-1, 1].flatMap((k) => [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => [k * hall.u, v0 + (v1 - v0) * f, k, 0]))]) {
      const [p, q] = [toWorld(s.st, u - a * 0.5, v - c * 0.5), toWorld(s.st, u + a * 0.5, v + c * 0.5)], open = (o) => o.solids.clear(p[0], y + 0.4, p[1], q[0], y + 0.4, q[1]) === 1;
      assert.equal(open(s), open(usual), `${code} at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  }
});

test('a file can hang its own boards, the names of the station and the adverts of the game in the hall', () => {
  const s = built('KJ33', undefined, { boards: { map: { text: 'Map' } }, inside: { *ends({ sign }, { n }) {
    if (n) return;
    sign('map', -2, 1, 0.1, 1, 0.5);
    sign('name', 0, 1, 0.1, 2, 0.4);
    sign(3, 2, 1, 0.1, 0.9, 1.8);
  } } });
  const near = (material, wide) => hung(s, material).filter((q) => Math.abs(Math.max(...q.map((c) => c[2])) - Math.min(...q.map((c) => c[2])) - wide) < 0.01 && Math.abs(Math.abs(q[0][0]) - s.L.hall.u + 0.22) < 0.02);
  assert.equal(near(s.own.material, 1).length, 1);
  assert.equal(near(s.inner.material, 2).length, 1);
  assert.equal(near(s.all.poster, 0.9).length, 1);
});

// ---------- the platform above it ----------

test('the floor of a platform, its edge and the line on it can have other colours', () => {
  for (const code of KINDS) {
    const usual = built(code), s = built(code, undefined, { platform: { floor: RED, edge: GREEN, line: 0x1234fe } });
    for (const hex of [RED, GREEN, 0x1234fe]) {
      const all = painted(s, hex, 'outer');
      assert.ok(all.length > 0 && all.every((p) => Math.abs(p[1] - FLOOR) < 0.01), code);
      assert.equal(painted(usual, hex, 'outer').length, 0);
    }
    assert.equal(count(s, 'outer'), count(usual, 'outer'));
  }
});

test('the floor of a platform, its edge and the line on it can be left out', () => {
  for (const code of KINDS) {
    const all = count(built(code), 'outer');
    for (const [k, part] of ['floor', 'edge', 'line'].entries()) {
      const colors = [RED, GREEN, 0x1234fe], s = built(code, undefined, { platform: { floor: RED, edge: GREEN, line: 0x1234fe, [part]: false } });
      assert.deepEqual(colors.map((hex) => painted(s, hex, 'outer').length > 0), [0, 1, 2].map((i) => i !== k), `${code} without ${part}`);
      assert.equal(painted(s, 0, 'outer').length, 0, `${code}: ${part} is black`);
      assert.ok(count(s, 'outer') < all);
    }
  }
});

test('the wall behind a platform can have another colour, be drawn by the file, or be left out', () => {
  const usual = built('KJ33'), { L: { long, v0, v1 } } = usual, all = count(usual);
  const none = built('KJ33', undefined, { platform: { back: false } });
  assert.ok(count(none) < all);
  assert.equal(count(built('KJ33', undefined, { platform: { back: RED } })), all);
  const mine = built('KJ33', undefined, { platform: { *back({ b }, { wide }) { b.use(GREEN).box(-wide / 2, wide / 2, 0, 2, 0, 0.1); } } });
  assert.equal(count(mine), count(none) + 48);
  same(ends(painted(mine, GREEN)), [[-long, long], [FLOOR, FLOOR + 2], [v0, v1]]);
  // Nobody falls down there, whatever is drawn.
  const [x, z] = toWorld(none.st, 0, v0 + 0.1), y = none.st.y + FLOOR;
  assert.ok(none.solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit);
});

test('what stands on a platform can be drawn by the file, and keeps away from the stairs', () => {
  for (const code of [...KINDS, 'KJ14', 'MR7', 'KT5']) {
    const got = [], s = built(code, undefined, { platform: { *stands(t, q) { got.push(q); t.stand(-q.wide / 2, q.wide / 2, q.island ? -q.deep / 2 : 0, q.island ? q.deep / 2 : q.deep, 2); plate(t, 0.3); } } }), { st, L } = s;
    assert.ok(got.length >= 4, `${code}: ${got.length} places`);
    assert.equal(got.every((q, i) => q.n === i && q.island === !!st.island), true);
    for (const q of L.stairs) for (let d = 0.8; d < 3.4; d += 0.4) for (const side of [-0.9, 0, 0.9]) {
      const u = q.u1 + Math.sign(q.u1) * (L.raised ? d : d + 0.4), [x, z] = toWorld(st, u, q.v + side), y = st.y + FLOOR;
      if (Math.abs(q.v + side - (side < 0 ? L.v0 : L.v1)) < 0.6) continue; // the wall behind the platform
      assert.ok(!s.solids.push(x, z, 0.32, y + 0.3, y + 1.75).hit, `${code}: ${d.toFixed(1)} m before the stairs at ${q.u1.toFixed(1)}`);
    }
    // Between it and the train there is room to pass.
    for (const p of L.platforms) for (let u = -L.long + 2; u < L.long - 2; u += 1) for (const [e, f] of [[0, p.a], [1, p.b]]) {
      if (p.edges[e] < 0) continue;
      const [x, z] = toWorld(st, u, f(u) + (e ? -1 : 1) * 0.85), y = st.y + FLOOR;
      assert.ok(!s.solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit, `${code}: beside the track at ${u}`);
    }
  }
  assert.ok(count(built('KJ33', undefined, { platform: { stands: false } })) < count(built('KJ33')));
});

test('what stands on a platform keeps clear of the posts of the roof, also of a roof the file draws at the same places', () => {
  const STEEL = 0xb4bbc0;
  for (const code of [...KINDS, 'KJ14', 'KT5', 'SP20']) {
    const got = [], s = built(code, undefined, { platform: { *stands({ at }, { wide, deep, island }) { got.push(at(-wide / 2 - 0.3, island ? -deep / 2 : 0), at(wide / 2 + 0.3, deep)); } } });
    const posts = painted(s, STEEL, 'outer').filter(([, y]) => Math.abs(y - FLOOR) < 0.01);
    assert.ok(posts.length > 30 && got.length >= 8, code);
    for (let i = 0; i < got.length; i += 2) {
      const [p, q] = got.slice(i, i + 2), hit = posts.find(([u, , v]) => u > Math.min(p[0], q[0]) && u < Math.max(p[0], q[0]) && Math.abs(v - (p[1] + q[1]) / 2) < 1.5);
      assert.ok(!hit, `${code}: a post at ${hit?.map((n) => n.toFixed(1))}`);
    }
    let told = null;
    built(code, undefined, { shell: { *roof({ posts }) { told = posts; } } });
    // The usual roof moves a post that would stand over the opening of a stair to the floor beside it, see footing().
    // And one right before the head of the stairs between two tracks to 4.15 m from them, see pastHead().
    const { L } = s, before = (u) => s.st.island && L.stairs.some((q) => (u - q.u1) * Math.sign(q.u1) > 0 && (u - q.u1) * Math.sign(q.u1) < 4.5);
    const open = (u) => before(u) || L.raised && L.stairs.some((q) => u > Math.min(q.u0, q.u1) - 0.5 && u < Math.max(q.u0, q.u1) + 0.5); // 0.35 to its middle
    for (const u of told) assert.ok(open(u) || posts.some((q) => Math.abs(q[0] - u) < 0.3), `${code}: no post at ${u}`);
    for (const [u] of posts) assert.ok(open(u) || told.some((q) => Math.abs(q - u) < 0.3), `${code}: it is not told of the post at ${u}`);
  }
});

test('what stands on a platform is not in the way in the hall below it', () => {
  assert.deepEqual(built('KJ33', undefined, { platform: { *stands({ stand }) { stand(-1, 1, 0, 0.5); } } }).stands, []);
});

test('more things on the platform stand along it, across it and up from its floor', () => {
  const s = built('KJ31', undefined, { platform: { *more({ b }, { p, end, level }) { assert.equal(level, 0); b.use(GREEN).box(0, end, 0, 1, p.a(0), p.b(0)); yield; } } }), p = s.L.platforms[0];
  same(ends(painted(s, GREEN)), [[0, s.L.long], [FLOOR, FLOOR + 1], [p.a(0), p.b(0)]]);
});

// ---------- signs and entrances ----------

test('the boards of a station can have the colours of its line', () => {
  const dot = (s, x, y) => [...s.inner.map.image.getContext('2d').getImageData(x, y, 1, 1).data].slice(0, 3);
  // Right under the name, and on the board for a direction.
  for (const y of [100, 134]) {
    assert.deepEqual(dot(built('KJ33'), 1000, y), [0x15, 0x18, 0x1d]);
    assert.deepEqual(dot(built('KJ33', undefined, { signs: { back: '#14387f', ink: '#ffee00' } }), 1000, y), [0x14, 0x38, 0x7f]);
  }
  const dots = (s, ...want) => {
    const { image } = s.inner.map, { data } = image.getContext('2d').getImageData(0, 0, image.width, image.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (want.every((v, k) => data[i + k] === v)) n++;
    return n;
  };
  const s = built('KJ33', undefined, { signs: { ink: '#ffee00', soft: '#00ee11' } }), usual = built('KJ33');
  for (const color of [[0xff, 0xee, 0], [0, 0xee, 0x11]]) assert.ok(dots(s, ...color) > 50 && !dots(usual, ...color), `words in ${color}`);
});

test('no bench stands where people come up the stairs to a platform', () => {
  for (const code of ['KJ15', 'KJ4', 'KJ34', 'KG14', 'SA5']) {
    const s = built(code), bad = [];
    for (const e of s.outer.entries) e.thin = e.thin.subarray(0, 0); // without the posts at the wall, see leading.test.js for those
    for (const { platform, v, u0, u1 } of s.L.stairs) {
      for (const d of [0.4, 0.9, 1.4, 1.9]) for (const aside of [-0.9, -0.5, 0, 0.5, 0.9]) {
        const u = u1 + Math.sign(u1 - u0) * d, y = s.st.y + FLOOR;
        if (s.solids.push(...toWorld(s.st, u, v + aside), 0.25, y + 0.3, y + 1.6).hit) bad.push(`platform ${platform} at ${u.toFixed(1)}, ${(v + aside).toFixed(1)}`);
      }
    }
    assert.deepEqual(bad, [], code);
  }
});

test('the walls around the stairs can have the colour of the line', () => {
  for (const code of ['KJ33', 'KJ31', 'AG12']) {
    const usual = built(code), s = built(code, undefined, { inside: { stairs: RED } });
    assert.ok(painted(s, RED, 'outer').length > 0 && !painted(usual, RED, 'outer').length && count(s, 'outer') === count(usual, 'outer'), code);
  }
});

// Under a roof the light of the day is not blue, see richMaterial in materials.js.
test('what is inside a station, and the floor of its platforms, is marked as under a roof', () => {
  const marks = (s, part) => s[part].objects.map((o) => o.geometry.attributes.aInfo).filter(Boolean).map(({ array }) => {
    let roofed = 0;
    for (let i = 0; i < array.length; i += 4) if (array[i] > 127) roofed++;
    return roofed / (array.length / 4);
  });
  for (const code of ['KJ33', 'AG12']) {
    const s = built(code);
    assert.ok(marks(s, 'inner')[0] === 1, `${code}: everything inside`);
    const outside = marks(s, 'outer')[0];
    assert.ok(outside > 0 && outside < 0.7, `${code}: outside only the floors and the walls of the stairs, ${outside}`);
  }
  assert.ok(marks(built('KJ12'), 'inner').every((share) => share === 0), 'below the ground there is no light of the day');
});

test('the usual benches can have the colour of the line', () => {
  for (const code of ['KJ33', 'KJ31', 'KJ9']) {
    const usual = built(code), s = built(code, undefined, { seat: RED });
    assert.ok(painted(s, RED).length > 0 && !painted(usual, RED).length && count(s) === count(usual), code);
  }
});

test('on weak devices the boards of a line are painted smaller, like those of a station', () => {
  const sizes = [false, true].map((plain) => {
    const id = `T${plain ? 5 : 4}`;
    knowLine({ lines: [id], boards: { a: { text: 'x' } } });
    new Streets({ world: { terrain, keepClear() {} }, quality: { plain } });
    return ownOf({ codes: { [id]: id } }).material.map.image.width;
  });
  assert.equal(sizes[1], sizes[0] / 2);
});

test('one entrance can be for every exit of a station below ground', () => {
  const names = [], s = built('KJ9', undefined, { entrances: { stone: RED, all: { w: 2.2, build(t) { names.push(t.exit); t.b.use(GREEN).box(0, 1, 1, 2, 0, 1); } } } });
  assert.deepEqual(names, s.exits.map((e) => e.name));
  assert.equal(painted(s, GREEN).length, 24 * names.length);
});

test('the entrances of a line can be the usual ones with walls in another colour, or its own ones with the usual walls', () => {
  for (const code of ['KJ9', 'KG16']) {
    const usual = built(code), all = count(usual), stone = built(code, undefined, { entrances: { stone: RED } }), own = built(code, undefined, { entrances: { all: { build() {} } } });
    assert.ok(painted(stone, RED).length > 0 && count(stone) === all, `${code}: only the colour of the walls changes`);
    assert.equal(painted(own, 0).length, 0, `${code}: the walls are black`);
    const some = built(code, undefined, { entrances: { stone: RED, A: { build() {} } } });
    assert.ok(count(some) < all && count(some) > count(own), `${code}: the other exits have the usual one`);
    // Beside the stairs of an own one runs an escalator.
    const moving = (entrances) => painted(built(code, undefined, { escalator: GREEN, entrances }), GREEN).length;
    assert.ok(moving({ stone: RED }) === moving(undefined) && moving({ A: { build() {} } }) > moving(undefined), `${code}: escalators`);
  }
});

test('an entrance of a line shows the name of each station and the letter of each exit', () => {
  const build = (t) => { for (const [what, y] of [['front', 1], ['exit', 2]]) board({ ...t, ...t.station }, what, [[0, y, -1], [0, y, 1], [0, y + 0.5, 1], [0, y + 0.5, -1]]); };
  const s = built('KJ9', undefined, { entrances: { stone: RED, all: { build } } }), parts = [];
  const mesh = s.inner.objects.find((o) => o.material === s.inner.material && o.geometry.attributes.uv.count === s.exits.length * 8), { uv } = mesh.geometry.attributes;
  for (let i = 0; i < uv.count; i += 4) parts.push([Math.min, Math.max].flatMap((f) => [0, 1].map((k) => f(...[0, 1, 2, 3].map((j) => (k ? 1 - uv.getY(i + j) : uv.getX(i + j)))))));
  s.exits.forEach((e, i) => [PART.front, PART[`exit${Math.min(3, i)}`]].forEach((part, k) => same(parts[i * 2 + k], part, `exit ${e.name}`)));
});

test('for a ceiling of its own a file learns where it stays open for the stairs', () => {
  for (const code of KINDS) {
    let room = null;
    const s = built(code, undefined, { inside: { *ceiling(t, q) { room = q; } } }), { hall, stairs, raised, v0, v1 } = s.L;
    assert.deepEqual([room.x0, room.x1, room.z0, room.z1, room.holes.length, room.split], [-hall.u, hall.u, v0, v1, raised ? stairs.length : 0, false]);
    for (let z = v0 + 0.1; z < v1; z += 0.35) for (let x = -hall.u + 0.1; x < hall.u; x += 0.35) {
      const open = room.holes.some(([a, c, d, e]) => x > a && x < c && z > d && z < e), shut = room.clear(z - 0.05, z + 0.05).some(([a, c]) => x > a && x < c);
      const close = room.holes.some(([, , d, e]) => Math.abs(z - d) < 0.06 || Math.abs(z - e) < 0.06);
      if (!close) assert.equal(shut, !open, `${code} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

test('the usual gates and those of a file have the same lanes', () => {
  let lanes = null;
  built('KJ33', undefined, { inside: { *gates(t, q) { lanes = q; } } });
  assert.deepEqual(lanes, { wide: EXIT + 0.1, lanes: [-0.75, 0.75], from: GATES - 0.75, to: GATES + 0.75 });
});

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
