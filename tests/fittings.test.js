// The things that stand in a ticket hall (src/stations/hall/fittings.js) and their boards (plates.js): one can walk between them and not
// into them, they fit between floor and ceiling, no two of their faces flicker, weak devices get fewer pieces, and what is written fits.
// Run: node --test tests/fittings.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as things from '../src/stations/hall/fittings.js';
import { FITTINGS } from '../src/stations/hall/plates.js';
import { Build } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';

const F = 10, R = 13.05, QUARTER = Math.PI / 2; // the hall of Bukit Bintang is 3.05 m high

// An empty hall to put one thing into: what is drawn, what people bump into, and the boards.
function empty({ plain = false, boards = FITTINGS } = {}) {
  const b = new Build(), g = new Build(), walls = [], pictures = [];
  b.always = g.always = 0.6; // as below the ground
  const t = {
    b, g, plain, move: (x, y, z) => [x, y, z], wall: (...w) => walls.push(...w), floor() {},
    signs: { add: (points, part) => pictures.push({ points, part }) },
    part(name) { assert.ok(boards[name], `there is no board "${name}"`); return [0, 0, 1, 1, name]; },
  };
  return { t, b, g, walls, pictures };
}

// make(t): puts the thing into the hall. Some draw in pieces.
function put(make, options) {
  const hall = empty(options), work = make(hall.t);
  if (work?.next) for (const _ of work);
  const solids = new Solids({ tiles: new Map(), terrain: { at: () => -100 } });
  solids.add(0, 0, 60, hall.walls);
  return { ...hall, solids };
}

// All that is drawn, as flat triangles: { p: three corners, n, what }.
function pieces({ b, g, pictures }) {
  const out = [];
  const add = (p, what) => {
    const [a, c, d] = p, e = c.map((v, k) => v - a[k]), f = d.map((v, k) => v - a[k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
    if (l > 1e-9) out.push({ p, n: n.map((v) => v / l), what });
  };
  for (const [build, what] of [[b, 'solid'], [g, 'glass']]) {
    for (let i = 0; i < build.idx.length; i += 3) add([0, 1, 2].map((k) => build.pos.slice(build.idx[i + k] * 3, build.idx[i + k] * 3 + 3)), what);
  }
  for (const { points: [a, c, d, e] } of pictures) { add([a, c, d], 'picture'); add([a, d, e], 'picture'); }
  return out;
}

const count = ({ b, g }) => (b.idx.length + g.idx.length) / 3;

// Pairs of pieces that lie in one plane, or nearly, and cover each other: they flicker. A picture needs more room than paint.
function flicker(list) {
  const found = [], shown = (q) => `${q.what} ${q.p.map((c) => c.map((v) => v.toFixed(3)).join(' ')).join(', ')}`;
  const planes = list.map(({ p, n, what }) => {
    const k = n.findIndex((v) => Math.abs(v) > 0.01), s = Math.sign(n[k]), m = n.map((v) => v * s);
    const big = m.map(Math.abs).indexOf(Math.max(...m.map(Math.abs))), flat = p.map((c) => c.filter((_, i) => i !== big));
    return { m, d: m[0] * p[0][0] + m[1] * p[0][1] + m[2] * p[0][2], big, flat, what, lo: [0, 1].map((i) => Math.min(...flat.map((c) => c[i]))), hi: [0, 1].map((i) => Math.max(...flat.map((c) => c[i]))) };
  });
  const apart = (a, c) => { // is there a line between the two triangles? What only touches lies side by side.
    for (const [q, r] of [[a, c], [c, a]]) for (let i = 0; i < 3; i++) {
      const [x, y] = q[i], [x1, y1] = q[(i + 1) % 3], nx = y1 - y, ny = x - x1, l = Math.hypot(nx, ny) || 1, far = (o) => o.map(([px, py]) => ((px - x) * nx + (py - y) * ny) / l), mine = far(q), other = far(r);
      if (Math.max(...mine) < Math.min(...other) + 1e-3 || Math.max(...other) < Math.min(...mine) + 1e-3) return true;
    }
    return false;
  };
  for (let i = 0; i < planes.length; i++) {
    const a = planes[i];
    for (let k = i + 1; k < planes.length; k++) {
      const c = planes[k], room = a.what === 'picture' || c.what === 'picture' ? 0.0075 : 0.003;
      if (a.big !== c.big || Math.abs(a.m[0] * c.m[0] + a.m[1] * c.m[1] + a.m[2] * c.m[2]) < 0.9995) continue;
      if (a.lo[0] > c.hi[0] || a.hi[0] < c.lo[0] || a.lo[1] > c.hi[1] || a.hi[1] < c.lo[1]) continue;
      const x = list[k].p[0], off = Math.abs(a.m[0] * x[0] + a.m[1] * x[1] + a.m[2] * x[2] - a.d);
      if (off < room && !apart(a.flat, c.flat)) found.push(`${off.toFixed(4)} m apart: ${shown(list[i])} | ${shown(list[k])}`);
    }
  }
  return found;
}

// How far a place is from what is drawn between the knees and the head of a person, seen from above.
function near(list, u, v) {
  let best = Infinity;
  for (const { p } of list) {
    if (Math.max(...p.map((c) => c[1])) < F + 0.45 || Math.min(...p.map((c) => c[1])) > F + 1.75) continue;
    for (let i = 0; i < 3; i++) {
      const [x, , z] = p[i], [x1, , z1] = p[(i + 1) % 3], dx = x1 - x, dz = z1 - z, l = dx * dx + dz * dz, s = l ? Math.max(0, Math.min(1, ((u - x) * dx + (v - z) * dz) / l)) : 0;
      best = Math.min(best, Math.hypot(u - x - dx * s, v - z - dz * s));
    }
  }
  return best;
}

// Everybody who walks at it from around stops in front of it: not inside it, and not far off. [u, v]: a place in its middle.
function closed(hall, [u, v], { from = 5, gap = 0.3 } = {}) {
  const list = pieces(hall), PERSON = 0.3;
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.37) / 32) * Math.PI * 2, x = u + Math.cos(a) * from, z = v + Math.sin(a) * from, s = hall.solids.sweep(x, F + 1, z, u, F + 1, v, PERSON);
    assert.ok(s < 1, `one can walk into it from ${((a * 180) / Math.PI).toFixed(0)} degrees`);
    const d = near(list, x + (u - x) * s, z + (v - z) * s);
    assert.ok(d > PERSON - 0.06, `who comes from ${((a * 180) / Math.PI).toFixed(0)} degrees stands ${(PERSON - d).toFixed(2)} m inside it`);
    assert.ok(d < PERSON + gap, `who comes from ${((a * 180) / Math.PI).toFixed(0)} degrees stops ${(d - PERSON).toFixed(2)} m before it`);
  }
}

// What every thing has to keep: between floor and ceiling, nothing flickers, and weak devices get at most half of it.
function sound(make, { low = F, top = R, most } = {}) {
  const hall = put(make), list = pieces(hall), ys = list.flatMap(({ p }) => p.map((c) => c[1]));
  assert.ok(Math.min(...ys) >= low - 1e-6, `it reaches ${(low - Math.min(...ys)).toFixed(3)} m into the floor`);
  assert.ok(Math.max(...ys) <= top + 1e-6, `it reaches ${(Math.max(...ys) - top).toFixed(3)} m into the ceiling`);
  assert.deepEqual(flicker(list).slice(0, 5), []);
  if (most) assert.ok(count(hall) <= most, `${count(hall)} triangles`);
  const weak = put(make, { plain: true });
  assert.ok(count(weak) <= count(hall) / 2, `${count(weak)} triangles on weak devices, ${count(hall)} on others`);
  assert.deepEqual(flicker(pieces(weak)).slice(0, 5), [], 'on weak devices');
  assert.deepEqual(weak.walls, hall.walls, 'people bump into the same things on all devices');
  return hall;
}

test('the check for flicker finds two faces in one plane, and leaves alone what lies side by side', () => {
  const two = (x, z) => flicker(pieces(put(({ b }) => { b.box(0, 1, F, F + 1, 0, 1, 'X').box(0, 1 + x, F, F + 1, z, z + 1, 'X'); }))).length;
  assert.ok(two(0, 0.5) > 0 && two(0.002, 0.5) > 0);
  assert.equal(two(0.01, 0.5), 0);
  assert.equal(two(0, 1), 0);
});

// ---------- ticket gates ----------

const ROWS = [
  { v0: -8, v1: 8 }, { v0: -7.3, v1: 3.9, wide: ['v1'] }, { v0: -4.1, v1: 5.3, wide: ['v0'] }, { v0: 0, v1: 12.37, wide: ['v0', 'v1'] }, { v0: 1, v1: 2.86, wide: ['v0'] }, { v0: -1, v1: 1 },
];

test('the lanes of a row of gates fill it from one end to the other, with a machine at both ends', () => {
  for (const row of ROWS) {
    const { posts, lanes } = things.lanesOf(row), says = JSON.stringify(row);
    assert.equal(posts.length, lanes.length + 1, says);
    assert.ok(Math.abs(posts[0] - 0.14 - row.v0) < 1e-9 && Math.abs(posts[posts.length - 1] + 0.14 - row.v1) < 1e-9, says);
    lanes.forEach(({ v, half }, i) => {
      assert.ok(Math.abs(posts[i] + 0.14 - (v - half)) < 1e-9 && Math.abs(posts[i + 1] - 0.14 - (v + half)) < 1e-9, `${says}: lane ${i} lies between its machines`);
    });
  }
});

test('normal lanes are 0.87 m wide or a little more, those for wheelchairs 1.3 m and at the end that asks for one', () => {
  for (const row of ROWS.slice(0, 4)) {
    const { lanes } = things.lanesOf(row), normal = lanes.filter((l) => !l.wide), says = JSON.stringify(row);
    assert.deepEqual(lanes.map((l) => l.wide), lanes.map((_, i) => (i === 0 && !!row.wide?.includes('v0')) || (i === lanes.length - 1 && !!row.wide?.includes('v1'))), says);
    for (const l of lanes) if (l.wide) assert.ok(Math.abs(l.half - 0.65) < 1e-9, says);
    for (const l of normal) assert.ok(l.half * 2 >= 0.87 - 1e-9 && l.half * 2 < 0.87 + 1.15 / normal.length, `${says}: ${l.half * 2}`);
    for (const l of normal) assert.ok(Math.abs(l.half - normal[0].half) < 1e-9, 'all alike');
  }
  assert.equal(things.lanesOf({ v0: 0, v1: 0.28 + 9 * 1.15 }).lanes.length, 9);
});

test('people walk through every lane of the gates, and nowhere else', () => {
  for (const row of ROWS.slice(0, 5)) {
    const u = 31.3, { solids } = put((t) => things.gateRow(t, F, { u, ...row })), { posts, lanes } = things.lanesOf(row);
    for (const { v } of lanes) for (const k of [-1, 1]) assert.equal(solids.sweep(u - k * 2.25, F + 1, v, u + k * 2.25, F + 1, v, 0.3), 1, `the lane at ${v.toFixed(2)}`);
    for (const v of posts) for (const k of [-1, 1]) assert.ok(solids.sweep(u - k * 2.25, F + 1, v, u + k * 2.25, F + 1, v, 0.3) < 0.4, `through the machine at ${v.toFixed(2)}`);
    for (const v of posts.slice(1)) assert.ok(solids.sweep(u, F + 1, v - 0.6, u, F + 1, v + 0.6, 0.1) < 1, 'from one lane into the next');
  }
});

test('nothing of the gates stands in a lane: the flaps are open', () => {
  const u = 31.3, row = ROWS[1], hall = put((t) => things.gateRow(t, F, { u, ...row })), { lanes } = things.lanesOf(row);
  for (const { v, half } of lanes) {
    for (let x = -1; x <= 1; x += 0.1) {
      const d = near(pieces(hall), u + x, v);
      assert.ok(d > half - 0.1, `${(half - d).toFixed(2)} m of the lane at ${v.toFixed(2)} are taken`);
    }
  }
});

test('gates: as high as real ones, no flicker, less of them on weak devices', () => {
  const make = (t) => things.gateRow(t, F, { u: 31.3, ...ROWS[1] });
  const { b, pictures } = sound(make, { top: F + 1.12, most: 3200 });
  assert.ok(Math.max(...b.pos.filter((_, i) => i % 3 === 1)) > F + 0.95);
  assert.ok(pictures.length >= 2 && pictures.every((p) => p.part[4] === 'wheelchair'), 'the wide lane has its sign, on both sides');
  assert.equal(put((t) => things.gateRow(t, F, { u: 0, ...ROWS[0] })).pictures.length, 0, 'no sign without a wide lane');
});

// ---------- the round desk ----------

const desk = (more) => (t) => things.counter(t, F, R, { u: 3, v: -2, turn: -QUARTER, ...more });

test('the round desk: nobody walks into it, nothing of it flickers, less of it on weak devices', () => {
  closed(put(desk()), [3, -3]);
  sound(desk(), { most: 2600 });
  sound(desk({ r: 2 }));
});

test('the round desk keeps in front of its wall and inside its circle, whichever way it looks', () => {
  for (const [turn, ahead] of [[0, [1, 0]], [QUARTER, [0, 1]], [Math.PI, [-1, 0]], [-QUARTER, [0, -1]]]) {
    for (const { p } of pieces(put(desk({ turn })))) for (const [u, , v] of p) {
      assert.ok((u - 3) * ahead[0] + (v + 2) * ahead[1] > -1e-6, 'behind the wall');
      assert.ok(Math.hypot(u - 3, v + 2) < 2.6 + 0.001, `${Math.hypot(u - 3, v + 2).toFixed(3)} m from its middle`);
    }
  }
});

test('the name on the band of the round desk can be read from left to right, and fits a lower ceiling', () => {
  for (const high of [3.05, 2.75, 4]) {
    const { pictures } = put((t) => things.counter(t, F, F + high, { u: 0, v: 0, turn: 0 })), mine = pictures.filter((p) => p.part[4] === 'desk' && p.part[2] > p.part[0]); // the band itself has only one colour of it
    assert.ok(mine.length >= 3, 'the board bends around the band');
    let last = mine[0].part[0];
    assert.ok(last < 0.01, 'from its beginning');
    for (const { points: [a, c, , d], part } of mine) {
      assert.ok(a[2] > c[2], 'who looks at it has its beginning on the left'); // it looks along u, so left is north
      assert.ok(Math.abs(part[0] - last) < 1e-9 && part[2] > part[0], 'one piece after the other');
      last = part[2];
      assert.ok(a[1] > F + 2 && d[1] < F + high, `from ${a[1] - F} to ${d[1] - F}`);
    }
    assert.ok(last > 0.99, 'to its end');
  }
});

// ---------- columns ----------

const column = (more) => (t) => things.column(t, F, R, { u: 11.1, v: -1.5, ...more });

test('a column stands from the floor to the ceiling, and nobody walks into it', () => {
  const hall = sound(column(), { most: 200 }), ys = hall.b.pos.filter((_, i) => i % 3 === 1);
  assert.ok(Math.abs(Math.min(...ys) - F) < 1e-6 && Math.abs(Math.max(...ys) - R) < 1e-6);
  closed(hall, [11.1, -1.5]);
  const us = hall.b.pos.filter((_, i) => i % 3 === 0), vs = hall.b.pos.filter((_, i) => i % 3 === 2);
  assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - 1.9) < 0.03 && Math.abs(Math.max(...vs) - Math.min(...vs) - 0.9) < 0.03, 'long along the hall');
});

test('a column has a dark red stripe on its two short sides, from the foot to the ceiling', () => {
  const { b } = put(column()), red = [[], []];
  for (let i = 0; i < b.pos.length / 3; i++) {
    const [r, g, c] = b.paint.slice(i * 4, i * 4 + 3), [u, y, v] = b.pos.slice(i * 3, i * 3 + 3);
    if (r > 60 && r > g * 3 && r > c * 3) red[u > 11.1 ? 1 : 0].push([u, y, v]);
  }
  for (const [k, side] of red.entries()) {
    const us = side.map((p) => p[0]), ys = side.map((p) => p[1]), vs = side.map((p) => p[2]);
    assert.ok(Math.max(...us) - Math.min(...us) < 0.02 && Math.abs(Math.abs(us[0] - 11.1) - 0.95) < 0.02, `side ${k} looks along the hall`);
    assert.ok(Math.abs(Math.max(...vs) - Math.min(...vs) - 0.45) < 0.03 && Math.abs((Math.max(...vs) + Math.min(...vs)) / 2 + 1.5) < 0.01, `side ${k}: in the middle, 0.45 wide`);
    assert.ok(Math.min(...ys) < F + 0.25 && Math.max(...ys) > R - 0.01, `side ${k}: from the foot to the ceiling`);
  }
});
