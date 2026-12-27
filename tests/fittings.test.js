// The things that stand in a ticket hall (src/stations/hall/fittings.js) and their boards (plates.js): one can walk between them and not
// into them, they fit between floor and ceiling, no two of their faces flicker, weak devices get fewer pieces, and what is written fits.
// Run: node --test tests/fittings.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import * as usual from '../src/stations/hall/fittings.js';
import * as more from '../src/stations/hall/wallside.js';
import * as shops from '../src/stations/hall/shops.js';
import { strips } from '../src/stations/hall/strips.js';
import { FITTINGS, list, nearby, notice, plate } from '../src/stations/hall/plates.js';
import { Signs } from '../src/transit/signs.js';
import { Build, KIND } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';
import { flicker } from './flicker.js';

const things = { ...usual, ...more, ...shops };
const F = 10, R = 13.05, QUARTER = Math.PI / 2; // the hall of Bukit Bintang is 3.05 m high
const SKIRTING = 0.012; // so far it stands out of the walls there, 0.25 m high
const BLOCK = { kinds: ['ticket', 'slim', 'panel', 'ticket'], deep: 1.6, left: 0.46, right: 0.76 }; // ticket machines in a white block of their own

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

// How far one sees from a place in a direction (1 long) up to the first piece.
function sight(list, from, way) {
  const by = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], less = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
  let best = Infinity;
  for (const { p, n } of list) {
    const turned = by(n, way), far = turned ? by(n, less(p[0], from)) / turned : 0;
    if (Math.abs(turned) < 1e-9 || far <= 1e-6 || far >= best) continue;
    const at = from.map((v, k) => v + way[k] * far);
    const inside = p.every((a, i) => { const e = less(p[(i + 1) % 3], a), q = less(at, a); return by(n, [e[1] * q[2] - e[2] * q[1], e[2] * q[0] - e[0] * q[2], e[0] * q[1] - e[1] * q[0]]) > -1e-9; });
    if (inside) best = far;
  }
  return best;
}

// Everybody who walks at it from around stops in front of it: not inside it, and not far off. [u, v]: a place in its middle. wall: the v of
// the wall that it stands at, nobody comes from behind it.
function closed(hall, [u, v], { from = 5, gap = 0.3, wall = Infinity } = {}) {
  const list = pieces(hall), PERSON = 0.3;
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.37) / 32) * Math.PI * 2, x = u + Math.cos(a) * from, z = v + Math.sin(a) * from;
    if (z > wall - PERSON) continue;
    const s = hall.solids.sweep(x, F + 1, z, u, F + 1, v, PERSON);
    assert.ok(s < 1, `one can walk into it from ${((a * 180) / Math.PI).toFixed(0)} degrees`);
    const d = near(list, x + (u - x) * s, z + (v - z) * s);
    assert.ok(d > PERSON - 0.06, `who comes from ${((a * 180) / Math.PI).toFixed(0)} degrees stands ${(PERSON - d).toFixed(2)} m inside it`);
    const far = Math.hypot(u - x, v - z), free = sight(list, [x, F + 1, z], [(u - x) / far, 0, (v - z) / far]) - far * s;
    assert.ok(free > PERSON - 0.06, `who comes from ${((a * 180) / Math.PI).toFixed(0)} degrees walks ${(PERSON - free).toFixed(2)} m through its front`);
    assert.ok(d < PERSON + gap, `who comes from ${((a * 180) / Math.PI).toFixed(0)} degrees stops ${(d - PERSON).toFixed(2)} m before it`);
  }
}

// What every thing has to keep: between floor and ceiling, nothing flickers, and weak devices get at most half of it.
function sound(make, { low = F, top = R, most, boards } = {}) {
  const hall = put(make, { boards }), list = pieces(hall), ys = list.flatMap(({ p }) => p.map((c) => c[1]));
  assert.ok(Math.min(...ys) >= low - 1e-6, `it reaches ${(low - Math.min(...ys)).toFixed(3)} m into the floor`);
  assert.ok(Math.max(...ys) <= top + 1e-6, `it reaches ${(Math.max(...ys) - top).toFixed(3)} m into the ceiling`);
  assert.deepEqual(flicker(list).slice(0, 5), []);
  if (most) assert.ok(count(hall) <= most, `${count(hall)} triangles`);
  const weak = put(make, { plain: true, boards });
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

test('a ticket gate is open in its middle, below its arch: one looks through it between two tubes', () => {
  const u = 31.3, { posts } = things.lanesOf(ROWS[1]), list = pieces(put((t) => things.gateRow(t, F, { u, ...ROWS[1] }))).filter((q) => q.what === 'solid'), v = posts[3];
  // From the middle of the lane before it to the one behind it, 1.15 m farther.
  const through = (x, y) => sight(list, [u + x, F + y, v - 0.4], [0, 0, 1]) > 0.8;
  for (const y of [0.3, 0.6, 0.8]) for (const x of [-0.2, 0, 0.2]) assert.ok(through(x, y), `${y} m over the floor, ${x} m from its middle`);
  for (const [x, y] of [[0, 0.94], [0, 0.12], [-0.45, 0.5], [0.45, 0.5], [0.07, 0.5], [-0.07, 0.5]]) assert.ok(!through(x, y), `not ${y} m over the floor, ${x} m from its middle`);
});

test('a row of gates can also stand along the hall: the same row, turned by a quarter', () => {
  const at = 7.4;
  for (const { v0, v1, wide } of ROWS.slice(0, 5)) {
    const across = { u: 0, v0, v1, wide }, along = { v: at, u0: v0, u1: v1, wide: wide?.map((end) => end.replace('v', 'u')) }, { posts, lanes } = things.lanesOf(across);
    for (const plain of [false, true]) {
      const [a, b] = [across, along].map((row) => put((t) => things.gateRow(t, F, row), { plain })), { solids } = b;
      // What lies `m` metres before the row and s metres along it in the first one lies there in the other one too.
      const key = (s, y, m) => [s, y, m].map((n) => (n + 1e-7).toFixed(2)).join(' '), seen = (list) => new Set(list);
      const first = seen(pieces(a).flatMap(({ p }) => p.map(([u, y, v]) => key(v, y, u)))), other = seen(pieces(b).flatMap(({ p }) => p.map(([u, y, v]) => key(u, y, at - v))));
      assert.equal(count(a), count(b));
      assert.deepEqual([...other].filter((k) => !first.has(k)), [], 'it stands elsewhere');
      for (const { v: s } of lanes) for (const k of [-1, 1]) assert.equal(solids.sweep(s, F + 1, at - k * 2.25, s, F + 1, at + k * 2.25, 0.3), 1, `the lane at ${s.toFixed(2)}`);
      for (const s of posts) assert.ok(solids.sweep(s, F + 1, at - 2.25, s, F + 1, at + 2.25, 0.3) < 0.4, `through the machine at ${s.toFixed(2)}`);
      assert.equal(b.pictures.length, a.pictures.length, 'the sign of the wide lane');
    }
  }
});

test('the arch of a ticket gate is round, not made of flat pieces: where two of them meet, both look the same way', () => {
  const { posts } = things.lanesOf(ROWS[1]);
  for (const plain of [false, true]) {
    const { b } = put((t) => things.gateRow(t, F, { u: 31.3, ...ROWS[1] }), { plain }), looks = new Map();
    b.pos.forEach((_, k) => {
      if (k % 3) return;
      const n = k / 3, [x, y, z] = b.pos.slice(k, k + 3), d = b.dir.slice(n * 4, n * 4 + 3).map((v) => v / 127);
      if (b.info[n * 4] !== KIND.steel || y < F + 0.69 || posts.every((v) => Math.abs(z - v) > 0.141) || d[2] || d[0] * (x - 31.3) < -0.01 || d[1] < -0.01) return; // the arch is all steel up there that does not look aside, inwards or down
      const key = [x, y, z].map((v) => v.toFixed(3)).join(' ');
      looks.set(key, [...(looks.get(key) ?? []), d]);
    });
    assert.ok(looks.size > 60);
    for (const [at, all] of looks) for (const d of all) assert.ok(Math.abs(Math.hypot(...d) - 1) < 0.02 && d[0] * all[0][0] + d[1] * all[0][1] > 0.99, `${plain ? 'weak device, ' : ''}${at}: ${all.map((e) => e.map((v) => v.toFixed(2))).join(' and ')}`);
  }
});

test('gates: as high as real ones, no flicker, less of them on weak devices', () => {
  const make = (t) => things.gateRow(t, F, { u: 31.3, ...ROWS[1] });
  const { b, pictures } = sound(make, { top: F + 1.12, most: 3200 });
  assert.ok(Math.max(...b.pos.filter((_, i) => i % 3 === 1)) > F + 1.09, 'the flaps');
  const row = pieces(put(make));
  for (const v of things.lanesOf(ROWS[1]).posts) assert.ok(Math.abs(3 - sight(row, [31.3, F + 3, v], [0, -1, 0]) - 0.99) < 0.02, 'the machines themselves');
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

test('the round desk hides the skirting of its wall', () => {
  const upright = ({ p }) => p.every(([u]) => Math.abs(u - p[0][0]) < 1e-6) && p.some(([, y]) => y < F + 0.25);
  for (const plain of [false, true]) assert.ok(Math.abs(sight(pieces(put(desk({ turn: 0 }), { plain })), [5, F + 1.5, -2], [-1, 0, 0]) - 1.97) < 0.01, 'the room inside has a wall of its own');
  for (const { p } of pieces(put(desk({ turn: 0 }))).filter(upright)) assert.ok(p[0][0] - 3 > SKIRTING + 0.009, `${(p[0][0] - 3).toFixed(3)} m before the wall`);
});

test('the round desk keeps in front of its wall and inside its circle, whichever way it looks', () => {
  for (const [turn, ahead] of [[0, [1, 0]], [QUARTER, [0, 1]], [Math.PI, [-1, 0]], [-QUARTER, [0, -1]]]) {
    for (const { p } of pieces(put(desk({ turn })))) for (const [u, , v] of p) {
      assert.ok((u - 3) * ahead[0] + (v + 2) * ahead[1] > -1e-6, 'behind the wall');
      assert.ok(Math.hypot(u - 3, v + 2) < 2.6 + 0.001, `${Math.hypot(u - 3, v + 2).toFixed(3)} m from its middle`);
    }
  }
});

test('nothing from the room inside comes through the front of the round desk, however small it is', () => {
  for (const r of [1.5, 1.9, 2, 2.6, 2.9]) for (const plain of [false, true]) {
    const list = pieces(put(desk({ turn: 0, r }), { plain })), flat = plain ? 0.96 : 0.99; // its round front has flat parts
    for (let i = -8; i <= 8; i++) for (const y of [0.5, 0.85, 1.8]) {
      const a = (i / 8) * 1.4, way = [-Math.cos(a), 0, -Math.sin(a)], seen = r + 1 - sight(list, [3 + Math.cos(a) * (r + 1), F + y, -2 + Math.sin(a) * (r + 1)], way), front = r - (y > 1 ? 0.36 : 0.2);
      assert.ok(seen > front * flat - 0.03 && seen < front + 0.03, `r ${r}, ${y} m high, ${((a * 180) / Math.PI).toFixed(0)} degrees: seen ${seen.toFixed(2)} m from the middle, the front is at ${front.toFixed(2)}`);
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

test('the round desk reaches up to a low ceiling, but under a high one it has a flat closed roof', () => {
  for (const [high, end] of [[2.75, 2.75], [3.05, 3.05], [3.5, 2.88], [4, 2.88]]) for (const plain of [false, true]) {
    const list = pieces(put((t) => things.counter(t, F, F + high, { u: 0, v: 0, turn: 0 }), { plain })), says = `under ${high} m${plain ? ', weak device' : ''}`;
    const top = Math.max(...list.flatMap(({ p }) => p.map((c) => c[1]))) - F;
    assert.ok(Math.abs(top - end) < 0.02, `${says}: it ends at ${top.toFixed(2)} m`);
    if (end === high) continue;
    // The camera behind the player can look down on it.
    const area = list.filter(({ p }) => p.every((c) => Math.abs(c[1] - F - top) < 0.001)).reduce((sum, { p: [a, c, d] }) => sum + Math.abs((c[0] - a[0]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[0] - a[0])) / 2, 0);
    assert.ok(area > (Math.PI * 2.4 ** 2) / 2 * (plain ? 0.94 : 0.98), `${says}: ${area.toFixed(1)} square metres of roof`);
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

test('one cannot look through a column or a block of ticket machines, on no device', () => {
  const block = { make: (t) => things.machines(t, F, R, { u: 0, v: 0, turn: 0, ...BLOCK }), at: [-0.8, -0.15], half: [0.77, 3.25] }; // without the outermost 2 cm: so deep is the joint that runs around it
  for (const [name, { make, at: [u, v], half }] of Object.entries({ column: { make: column(), at: [11.1, -1.5], half: [0.92, 0.42] }, 'ticket machines': block })) for (const plain of [false, true]) {
    const list = pieces(put(make, { plain }));
    for (const y of [0.3, 1.5, 2.3, 2.9]) for (const k of [0, 1]) {
      let open = 0;
      for (let q = -half[k]; q <= half[k]; q += 0.002) if (sight(list, k ? [u - 5, F + y, v + q] : [u + q, F + y, v - 5], k ? [1, 0, 0] : [0, 0, 1]) > 9) open++;
      assert.equal(open, 0, `${name}${plain ? ', weak device' : ''}: ${open} open slits ${y} m above the floor`);
    }
  }
});

// Seen from its front the left end of a row lies at +v. bay(0) is the middle of the first bay from the left, bay(-0.5) that of the post before it.
const bay = (i, n = 4) => ((n - 1) / 2 - i) * things.PITCH;
test('ticket machines stand in bays of 1.33 m between posts of steel, below a beam and a black gap: large ones, narrow ones, and empty bays with a white panel', () => {
  assert.ok(Math.abs(things.PITCH - 1.33) < 0.01);
  for (const plain of [false, true]) for (const deep of [0, 1.6]) {
    const list = pieces(put((t) => things.machines(t, F, R, { u: 0, v: 0, turn: 0, ...BLOCK, deep }), { plain })), far = (y, v) => 3 - sight(list, [3, F + y, v], [-1, 0, 0]); // the kinds: ticket, slim, panel, ticket
    for (let i = 0; i <= 4; i++) for (const y of [0.3, 1.5, 2.15, 2.4]) assert.ok(Math.abs(far(y, bay(i - 0.5)) - 0.045) < 0.015, `post ${i}, ${y} m up`);
    for (let i = 0; i < 4; i++) {
      assert.ok(Math.abs(far(2.36, bay(i)) - 0.04) < 0.015, `the beam over bay ${i}`);
      assert.ok(far(2.15, bay(i)) < 0.035, `the gap below it, bay ${i}`);
    }
    for (const i of [0, 3]) for (const [y, z] of [[0.3, 0], [1.75, 0], [1, 0.52], [1, -0.52]]) assert.ok(far(y, bay(i) + z) > 0.09, `a large machine fills its bay: ${y} m up, ${z} beside its middle`);
    assert.ok(far(0.3, bay(1)) > 0.09 && far(1.7, bay(1)) > 0.09, 'a narrow machine');
    for (const [y, z] of [[1.9, 0], [1, 0.45], [1, -0.45]]) assert.ok(Math.abs(far(y, bay(1) + z) - 0.024) < 0.007, `white around it: ${y} m up, ${z} beside its middle`);
    for (const y of [0.1, 1, 1.9]) assert.ok(Math.abs(far(y, bay(2)) - 0.024) < 0.007, `an empty bay, ${y} m up`);
    for (const v of [-3, 0, 2.9]) assert.ok(deep ? Math.abs(far(2.8, v)) < 0.013 : far(2.8, v) < 0.013, 'white panels over them, or the wall of the hall');
    if (deep) assert.ok(Math.abs(far(1, 2.95)) < 1e-6 && Math.abs(far(1, -3.2)) < 1e-6 && far(1, 3.2) < -1 && far(1, -3.5) < -1, 'a white end on both sides');
    else assert.ok(far(1, 2.95) < -1 && far(1, -2.95) < -1, 'a row in the wall has no ends of its own');
  }
});

test('a row of ticket machines in the wall of the hall: all of it lies before that wall and its skirting, and people only bump into the machines', () => {
  const make = (t) => things.machines(t, F, R, { u: 0, v: 3.9, turn: -QUARTER, kinds: BLOCK.kinds, signs: true }), hall = sound(make);
  for (const plain of [false, true]) for (const { p } of pieces(put(make, { plain }))) {
    const off = p.map(([, , v]) => 3.9 - v), low = p.some(([, y]) => y < F + 0.25);
    assert.ok(Math.min(...off) > -1e-6 && Math.max(...off) < 0.32, `from ${Math.min(...off).toFixed(3)} to ${Math.max(...off).toFixed(3)} m before the wall`);
    if (Math.max(...off) - Math.min(...off) < 1e-6) assert.ok(off[0] > (low ? SKIRTING : 0) + 0.005, `a face ${off[0].toFixed(3)} m before the wall`);
  }
  for (const i of [0, 1, 3]) assert.ok(hall.solids.sweep(bay(i), F + 1, 1, bay(i), F + 1, 3.9, 0.3) < 0.98, `into the machine in bay ${i}`);
  assert.equal(hall.solids.sweep(bay(2), F + 1, 1, bay(2), F + 1, 3.55, 0.3), 1, 'before the empty bay one walks up to the wall');
});

test('two small signs hang over the ticket machines: one on the white pier at their left, one two and a half bays further', () => {
  const { pictures } = put((t) => things.machines(t, F, R, { u: 0, v: 0, turn: 0, ...BLOCK, signs: true })), small = pictures.filter(({ part }) => part[4] === 'tickets');
  assert.equal(small.length, 2);
  const [a, c] = small.map(({ points }) => points.reduce((s, p) => s + p[2], 0) / 4).sort((p, q) => q - p), edge = bay(-0.5);
  assert.ok(a > edge + 0.1 && a < edge + 0.6, `the one on the pier, ${(a - edge).toFixed(2)} m beside the first post`);
  assert.ok(Math.abs(edge - c - 2.5 * things.PITCH) < 0.05, 'the other one');
  for (const { points } of small) assert.ok(points.every(([x, y]) => x > 0.03 && y > F + 2.52 && y < R), 'over the line of the panels');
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

// The column stands at 11.1, -1.5. far(y, a): how deep below its outermost faces one sees, y over the floor: from the hall beside it at its long side, a
// metres from its middle, or along the hall at its short side.
const deep = (list) => ({
  long: (y, a) => sight(list, [11.1 + a, F + y, -6.5], [0, 0, 1]) - 4.55,
  short: (y, a) => sight(list, [16.1, F + y, -1.5 + a], [-1, 0, 0]) - 4.05,
});

test('round the white panels of a column runs a black gap 5 cm high at 2.5 m, and its red glass goes on through it', () => {
  for (const plain of [false, true]) {
    const { long, short } = deep(pieces(put(column(), { plain })));
    for (const [name, far] of [['long', (y) => long(y, 0.4)], ['short', (y) => short(y, 0.32)]]) {
      for (const y of [2.48, 2.5, 2.52]) assert.ok(far(y) > 0.02 && far(y) < 0.05, `the ${name} side${plain ? ' on weak devices' : ''}, ${y} m up: ${far(y).toFixed(3)} m deep`);
      for (const y of [0.3, 2.46, 2.54, 3]) assert.ok(Math.abs(far(y)) < (plain && name === 'short' ? 0.006 : 1e-6), `the ${name} side${plain ? ' on weak devices' : ''}, ${y} m up: ${far(y).toFixed(3)} m deep`);
    }
    for (const y of [0.3, 2.48, 2.5, 2.52, 3]) assert.ok(Math.abs(short(y, 0.1)) < 1e-6, `the glass, ${y} m up`);
  }
});

test('the panels of a column are folded round its corners: a thin joint 0.3 m from each corner, none in the middle, and its foot stands no deeper than they do', () => {
  const list = pieces(put(column())), { long, short } = deep(list), open = [];
  for (const y of [1, 2.9]) for (let a = -0.93; a <= 0.93; a += 0.002) if (long(y, a) > 1e-6) open.push(a);
  for (const a of open) assert.ok(Math.abs(Math.abs(a) - 0.65) < 0.012, `a joint ${a.toFixed(3)} m from the middle`);
  assert.ok(open.some((a) => a < 0) && open.some((a) => a > 0) && open.length < 40, `${open.length} of 1,860`);
  for (const [far, a] of [[long, 0], [short, 0], [short, 0.4]]) assert.ok(Math.abs(far(0.1, a)) < 1e-6, 'the foot');
  // One hardly sees the joints: grey lies behind them. Behind the gap it is black.
  const { b } = put(column()), behind = (y) => {
    const found = [];
    for (let i = 0; i < b.idx.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => b.idx[i + k]), at = (n, k) => b.pos[n * 3 + k], all = [p, q, r];
      if (!all.every((n) => Math.abs(b.dir[n * 4 + 2] / 127 + 1) < 0.02)) continue; // looks south
      const side = (m, n) => (0.65 + 11.1 - at(m, 0)) * (at(n, 1) - at(m, 1)) - (F + y - at(m, 1)) * (at(n, 0) - at(m, 0)), s = [side(p, q), side(q, r), side(r, p)];
      if (s.every((x) => x > -1e-9) || s.every((x) => x < 1e-9)) found.push([at(p, 2), b.paint[p * 4]]);
    }
    return found.sort(([u], [v]) => u - v)[0][1];
  };
  assert.ok(behind(1) > 110 && behind(1) < 190 && behind(2.9) > 110, `behind the joint: ${behind(1)}`);
  assert.ok(behind(2.5) < 60, `behind the gap: ${behind(2.5)}`);
});

test('the mirror of a hall learns from each face of a column how smooth it is: satin at the corners, smoother between them, and the red glass is even', () => {
  const { b } = put(column()), { corner, panel, glass } = things.SMOOTH, seen = { corner: 0, panel: 0, glass: 0 };
  assert.ok(corner > panel && panel > glass && glass > 0 && corner < 50, 'more than 50 is a joint between the panels of a platform, see mirror.js');
  for (let i = 0; i < b.pos.length / 3; i++) {
    const [red, green] = b.paint.slice(i * 4), a = Math.abs(b.pos[i * 3] - 11.1), mark = b.info[i * 4 + 3];
    if (red > 200) { const part = a > 0.65 ? 'corner' : 'panel'; seen[part]++; assert.equal(mark, things.SMOOTH[part], `${a.toFixed(3)} m from its middle`); } // the joints are there
    else if (red > 60 && red > green * 3) { seen.glass++; assert.equal(mark, glass); }
  }
  assert.ok(Object.values(seen).every((k) => k >= 8), JSON.stringify(seen));
});

// ---------- the other things ----------

// All of these stand on the floor. at: a place inside. boards: those they need, besides their own.
const OWN = Object.fromEntries(['map', 'shop', 'advert', 'out', 'trains'].map((name) => [name, { w: 100, h: 20 }]));
const THINGS = {
  machines: { make: (t) => things.machines(t, F, R, { u: 4, v: 2, turn: Math.PI, ...BLOCK, signs: true }), at: [4.8, 2], most: 1500 },
  'two machines': { make: (t) => things.machines(t, F, R, { u: 4, v: 2, turn: 0, kinds: ['ticket', 'slim'], deep: 1.2 }), at: [3.4, 2] },
  vending: { make: (t) => things.vending(t, F, { u: 0, v: 3.9, turn: -QUARTER, kinds: ['ice', 'blue', 'white', 'red', 'orange', 'photo'] }), at: [0, 3.5], from: 8, wall: 3.9, most: 2600 },
  'one of them': { make: (t) => things.vending(t, F, { u: 0, v: 3.9, turn: -QUARTER, kinds: ['blue'] }), at: [0, 3.5], wall: 3.9 },
  kiosk: { make: (t) => things.kiosk(t, F, R, { u: 0, v: 3.9, turn: -QUARTER }), at: [0, 2.65], from: 6, wall: 3.9, most: 1500 },
  'a kiosk with goods at its sides': { make: (t) => things.kiosk(t, F, R, { u: 0, v: 3.9, turn: -QUARTER, w: 4.4, deep: 2, side: 'advert' }), at: [0, 2.9], from: 6, wall: 3.9, most: 1600 },
  fares: { make: (t) => things.fares(t, F, R, { u: 0, v: 3.9, turn: -QUARTER, rules: 'map' }), at: [0, 3.7], from: 6, wall: 3.9, most: 120 },
  ledge: { make: (t) => things.ledge(t, F, { u: 0, v: 3.9, turn: -QUARTER }), at: [0, 3.75], from: 6, wall: 3.9, most: 200 },
  parcels: { make: (t) => things.parcels(t, F, { u: 0, v: 3.9, turn: -QUARTER }), at: [0, 3.65], wall: 3.9, most: 800 },
  standee: { make: (t) => things.standee(t, F, { u: 0, v: 0, turn: 0.4, name: 'advert' }), at: [0, 0], most: 200 },
  totem: { make: (t) => things.totem(t, F, { u: 0, v: 0, turn: 0.4, name: 'map' }), at: [0, 0], most: 200 },
  'a banner on its foot': { make: (t) => things.banner(t, F, { u: 0, v: 0, turn: 0.4, name: 'advert' }), at: [0, 0], most: 40 },
  cafe: { make: (t) => things.cafe(t, F, R, { u: 0, v: 3.9, turn: -QUARTER }), at: [0, 3.2], from: 6, wall: 3.9, most: 500 },
};

for (const [name, { make, at, from, wall, most }] of Object.entries(THINGS)) {
  test(`${name}: nobody walks into it, it fits, nothing flickers, less of it on weak devices`, () => {
    const boards = { ...FITTINGS, ...OWN };
    sound(make, { most, boards });
    closed(put(make, { boards }), at, { from, wall });
  });
}

test('the sides of a kiosk are not bare: on both hangs a board with goods, the right way round, and over it a lit menu', () => {
  for (const plain of [false, true]) {
    const hall = put((t) => things.kiosk(t, F, R, { u: 0, v: 3.9, turn: -QUARTER, w: 4.4, deep: 2, side: 'advert' }), { boards: { ...FITTINGS, ...OWN }, plain }), shown = hall.pictures.filter((p) => p.part[4] === 'advert');
    assert.deepEqual(shown.map(({ points: [a, c] }) => Math.sign(a[0]) * Math.sign(a[2] - c[2])), [1, 1]);
    assert.deepEqual(shown.map(({ points }) => points.every(([u]) => Math.abs(u) > 2.2 && Math.sign(u) === Math.sign(points[0][0])) && Math.sign(points[0][0])).sort(), [-1, 1]);
    for (const k of [-1, 1]) assert.ok(pieces(hall).some(({ p, n }) => n[0] * k > 0.99 && p.every(([u, y]) => u * k > 2.2 && y > F + 2.25 && y < F + 2.8)), 'the menu over it');
  }
});

test('in a narrow kiosk the till stands beside the machine for the coffee, or there is none', () => {
  for (const w of [2, 2.5, 3, 3.4, 5]) {
    const list = pieces(put((t) => things.kiosk(t, F, R, { u: 0, v: 0, turn: 0, w }))), part = (high) => list.filter(({ p }) => Math.abs(Math.max(...p.map((c) => c[1])) - F - high) < 1e-6 && p.every((c) => c[1] > F + 1.02 && c[0] > 1)).flatMap(({ p }) => p.map((c) => c[2]));
    const machine = part(1.42), till = part(1.34);
    assert.ok(machine.length, `${w} m wide`);
    assert.ok(till.length || w < 2.6, `${w} m wide: a till`);
    if (till.length) assert.ok(Math.min(...till) > Math.max(...machine) + 0.02 && Math.max(...till) < 0.1, `${w} m wide: the till from ${Math.min(...till).toFixed(2)} to ${Math.max(...till).toFixed(2)}, the machine up to ${Math.max(...machine).toFixed(2)}`);
  }
});

test('under a low ceiling the goods and the menus stay below the ceiling of the kiosk', () => {
  for (const high of [2.5, 2.6, 2.75, 3.5]) for (const plain of [false, true]) for (const [name, make, low] of [['kiosk', things.kiosk, 0.52]]) {
    const list = pieces(put((t) => make(t, F, F + high, { u: 0, v: 0, turn: 0 }), { plain })), own = Math.min(2.8, high - 0.08) - low;
    const top = Math.max(...list.filter(({ p }) => p.every((c) => c[0] < 0.36)).flatMap(({ p }) => p.map((c) => c[1]))) - F;
    assert.ok(top < own + 1e-6, `${name} under ${high} m${plain ? ', weak device' : ''}: something at its back reaches up to ${top.toFixed(2)}, its ceiling is at ${own.toFixed(2)}`);
  }
});

const FLAT = {
  frame: { make: (t) => things.frame(t, F, { u: 1, v: 3.9, turn: -QUARTER, name: 'map' }), out: 0.07 },
  'fire box': { make: (t) => things.fireBox(t, F, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.12 },
  doors: { make: (t) => things.doors(t, F, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.15 },
  hatch: { make: (t) => things.hatch(t, F, R, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.06 },
  leaf: { make: (t) => things.leaf(t, F, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.1 },
  sheets: { make: (t) => things.sheets(t, F, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.05 },
  shutter: { make: (t) => things.shutter(t, F, R, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.08 },
  'the lift to the street': { make: (t) => things.streetLift(t, F, R, { u: 1, v: 3.9, turn: -QUARTER, sign: 'map', level: 'map' }), out: 0.2 },
  'a dark window': { make: (t) => things.darkPane(t, F, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.05 },
  'a note': { make: (t) => things.note(t, F, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.03 },
  'a wide door with two plates': { make: (t) => things.leaf(t, F, { u: 1, v: 3.9, turn: -QUARTER, w: 1.86, h: 2.49, n: 2, color: 0xe9e3d2, plates: [[-0.45, 0.5, 1.49, 1.59], [-0.45, 0.32, 1.35, 1.45]] }), out: 0.1 },
  'a door with locks': { make: (t) => things.leaf(t, F, { u: 1, v: 3.9, turn: -QUARTER, w: 1.27, h: 2.49, plates: [[0, 0.6, 1.6, 1.72]], locks: true }), out: 0.1 },
  'two maps': { make: (t) => things.maps(t, F, R, { u: 1, v: 3.9, turn: -QUARTER, names: ['map', 'advert'] }), out: 0.1 },
  'an escape door': { make: (t) => things.escape(t, F, R, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.16 },
  'a red button': { make: (t) => things.gadget(t, F, { u: 1, v: 3.9, turn: -QUARTER, y: 1.3, w: 0.2, h: 0.2, color: 0xc4201a, mark: 0xf4f4f1 }), out: 0.06 },
  'a machine in a steel frame': { make: (t) => things.steelFrame(t, F, R, { u: 1, v: 3.9, turn: -QUARTER, machine: true }), out: 0.14 },
  'doors in a steel frame': { make: (t) => things.steelFrame(t, F, R, { u: 1, v: 3.9, turn: -QUARTER }), out: 0.14 },
  'one door with a board': { make: (t) => things.doors(t, F, { u: 1, v: 3.9, turn: -QUARTER, n: 1, name: 'map' }), out: 0.15 },
};

for (const [name, { make, out }] of Object.entries(FLAT)) {
  test(`${name}: flat on its wall and before the skirting, nothing flickers, less of it on weak devices`, () => {
    const all = { ...FITTINGS, ...OWN }, hall = sound(make, { most: 200, boards: all });
    for (const { p } of [...pieces(hall), ...pieces(put(make, { boards: all, plain: true }))]) {
      const off = p.map(([, , v]) => 3.9 - v), low = p.some(([, y]) => y < F + 0.25);
      assert.ok(Math.min(...off) > -1e-6 && Math.max(...off) < out, `from ${Math.min(...off).toFixed(3)} to ${Math.max(...off).toFixed(3)} m before the wall`);
      if (Math.max(...off) - Math.min(...off) < 1e-6) assert.ok(off[0] > (low ? SKIRTING : 0) + 0.009, `a face ${off[0].toFixed(3)} m before the wall`);
    }
  });
}

test('beside the doors of the fire service the red button is on the side one asks for', () => {
  for (const button of [-1, 1]) {
    const red = pieces(put((t) => things.hatch(t, F, R, { u: 0, v: 0, turn: 0, button }), { boards: FITTINGS })).filter(({ p }) => p.every(([, y]) => y > F + 1.37 && y < F + 1.49) && p.some(([x]) => x > 0.03));
    assert.ok(red.length && red.every(({ p }) => p.every(([, , z]) => z * button > 0.9 && z * button < 1.8)), `button: ${button}`);
  }
});

// The four-cornered pieces of one kind of surface, seen from above.
const plans = ({ b }, kind) => Array.from({ length: b.pos.length / 12 }, (_, i) => [0, 1, 2, 3].map((k) => i * 4 + k)).filter(([i]) => b.info[i * 4] % 128 === kind).map((ids) => ids.map((i) => [b.pos[i * 3], b.pos[i * 3 + 2]]));
const field = (p) => Math.abs(p.reduce((n, [u, v], i) => n + u * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * v, 0) / 2);

test('where a strip turns at a right angle lies a square of dots, flush with its outer edges, and at both ends lies one in its middle', () => {
  const hall = put((t) => strips(t, F, [[[0, 0], [5, 0], [5, 4]]])), dots = plans(hall, KIND.bumps), grooves = plans(hall, KIND.ribs);
  const spans = (list) => { const us = list.flat().map(([u]) => u), vs = list.flat().map(([, v]) => v); return [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)].map((n) => Math.round(n * 1000) / 1000); };
  const at = (u, v) => dots.filter((p) => { const [a, b, c, d] = spans([p]); return u > a && u < b && v > c && v < d; });
  assert.deepEqual(spans(at(5, 0)), [4.73, 5.15, -0.15, 0.27], 'the bend');
  assert.deepEqual(spans(at(0, 0)), [-0.21, 0.21, -0.21, 0.21], 'one end');
  assert.deepEqual(spans(at(5, 4)), [4.79, 5.21, 3.79, 4.21], 'the other end');
  // Along its middle the strip lies between them and reaches a little below them: at the edge of a square one does not see the floor through the step.
  const under = grooves.reduce((n, p) => n + field(p), 0) / 0.3 - (5 + 4 - 0.21 * 2 - 0.27 * 2);
  assert.ok(under > 4 * 0.03 && under < 4 * 0.1, `${under.toFixed(3)} m below four edges`);
});

test('at any other bend a strip is cut so that its two pieces fit, without dots', () => {
  const hall = put((t) => strips(t, F, [[[0, 0], [5, 0], [8, 3], [8.5, 6]]])), grooves = plans(hall, KIND.ribs);
  const near = (p, [u, v]) => p.filter((q) => Math.hypot(q[0] - u, q[1] - v) < 0.3).map((q) => q.map((n) => n.toFixed(3)).join()).sort();
  for (const bend of [[5, 0], [8, 3]]) {
    const ends = grooves.map((p) => near(p, bend)).filter((q) => q.length);
    assert.equal(ends.length, 2, `${bend}: two pieces`);
    assert.deepEqual(ends[0], ends[1], `${bend}: with the same two corners`);
  }
  assert.equal(plans(hall, KIND.bumps).length, 2, 'only at both ends');
});

test('the grooves of a strip run along it, four ribs side by side, whichever way it goes', () => {
  for (const line of [[[0, 0], [5, 0]], [[0, 0], [0, 5]], [[0, 0], [3, 4]]]) {
    const { b } = put((t) => strips(t, F, [line])), n = b.pos.length / 3, l = Math.hypot(...line[1]), d = line[1].map((q) => q / l);
    const own = Array.from({ length: n }, (_, i) => i).filter((i) => b.info[i * 4] % 128 === KIND.ribs);
    assert.ok(own.length >= 4);
    for (const i of own) {
      const [u, v] = [b.pos[i * 3], b.pos[i * 3 + 2]], across = v * d[0] - u * d[1];
      assert.ok(Math.abs(Math.abs(b.uv[i * 2] - 0.6) - Math.abs(across) * 4) < 0.001, `a rib is as wide as a quarter of the strip: ${b.uv[i * 2]} at ${across}`);
    }
  }
});

test('two maps hang in one dark case, from below the hips up to the line of all panels: the first on the left for who looks at them', () => {
  const hall = put((t) => things.maps(t, F, R, { u: 0, v: 0, turn: 0, names: ['map', 'advert'] }), { boards: OWN }), of = (name) => hall.pictures.find(({ part }) => part[4] === name).points;
  assert.ok(Math.min(...of('map').map((p) => p[2])) > Math.max(...of('advert').map((p) => p[2])), 'side by side');
  const ys = pieces(hall).flatMap(({ p }) => p.map((c) => c[1] - F)), vs = pieces(hall).flatMap(({ p }) => p.map((c) => c[2]));
  assert.ok(Math.abs(Math.max(...ys) - 2.49) < 0.02 && Math.min(...ys) > 0.85 && Math.min(...ys) < 1);
  assert.ok(Math.abs(Math.max(...vs) - Math.min(...vs) - 2.3) < 0.1);
});

// What one sees along a level line on the front of a thing, from one side to the other: [how bright, how wide] one after another.
function across({ b }, y, from, to) {
  const runs = [], step = 0.002, corner = (i) => [b.pos[i * 3], b.pos[i * 3 + 1] - F, b.pos[i * 3 + 2]];
  for (let z = from; z < to; z += step) {
    let near = -Infinity, bright = null;
    for (let i = 0; i < b.idx.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => corner(b.idx[i + k])), d = (q[2] - p[2]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[2] - p[2]);
      const m = ((z - p[2]) * (r[1] - p[1]) - (y - p[1]) * (r[2] - p[2])) / d, n = ((q[2] - p[2]) * (y - p[1]) - (q[1] - p[1]) * (z - p[2])) / d;
      if (!(m >= 0 && n >= 0 && m + n <= 1)) continue;
      const x = p[0] + m * (q[0] - p[0]) + n * (r[0] - p[0]), c = b.idx[i] * 4;
      if (x > near) { near = x; bright = Math.round((b.paint[c] + b.paint[c + 1] + b.paint[c + 2]) / 3); }
    }
    if (runs.length && runs.at(-1)[0] === bright) runs.at(-1)[1] += step;
    else runs.push([bright, step]);
  }
  return runs;
}

test('on weak devices the dark lines round flat doors are wide enough for few dots: thin ones break into dashes', () => {
  const at = { u: 0, v: 0, turn: 0 }, all = {
    leaf: (t) => things.leaf(t, F, at), 'two leaves': (t) => things.leaf(t, F, { ...at, w: 1.86, n: 2 }), hatch: (t) => things.hatch(t, F, R, at),
    steelFrame: (t) => things.steelFrame(t, F, R, at), streetLift: (t) => things.streetLift(t, F, R, { ...at, sign: 'map', level: 'map' }),
  };
  for (const [name, make] of Object.entries(all)) for (const plain of [false, true]) {
    const runs = across(put(make, { plain, boards: { ...FITTINGS, map: FITTINGS.hoseReel } }), 1.25, -1.6, 1.6), lines = runs.filter(([bright, wide], i) => i && i < runs.length - 1 && wide < 0.1 && bright !== null && [runs[i - 1], runs[i + 1]].every(([other]) => other === null || other > bright + 40));
    assert.ok(lines.length, `${name}: no line found`);
    const thin = Math.min(...lines.map(([, wide]) => wide));
    assert.ok(plain ? thin > 0.019 : thin < 0.02, `${name}${plain ? ' on weak devices' : ''}: ${(thin * 1000).toFixed(0)} mm`);
  }
});

test('a frame of steel holds two leaves of a door with slits over them, and a white one beside them; it reaches up to the line of all panels', () => {
  const list = pieces(put((t) => things.steelFrame(t, F, R, { u: 0, v: 0, turn: 0 }))), { w } = things.STEEL_FRAME, far = (y, z) => 4 - sight(list, [4, F + y, z], [-1, 0, 0]);
  assert.ok(w > 2.9 && w < 3.4, `${w} m wide`);
  for (const z of [w / 2 - 0.1, -w / 2 + 0.1, 0]) assert.ok(far(1.2, z) > 0.08, `a post at ${z}`);
  assert.ok(far(2.42, 0.8) > 0.08 && far(2.6, 0.8) < 0, 'the frame ends 2.5 m up');
  for (const z of [0.8, -0.8]) assert.ok(far(1, z) > 0 && far(1, z) < 0.06, `it is closed at ${z}`);
});

test('the list of what lies near one exit: a small plate with a dark cap, all names on it, a line below each one', () => {
  for (const places of [['Jalan Bukit Bintang', 'Pavilion KL'], ['Jalan Bukit Bintang', 'Pavilion KL', 'JW Marriott', 'Fahrenheit 88', 'Lot 10', 'The Westin']]) {
    const board = nearby('Pintu D', places), texts = fits(board, 'nearby'), { at } = paint(board);
    assert.deepEqual(texts.map((q) => q.text), ['Pintu D', ...places]);
    assert.ok(texts[0].size > texts[1].size * 1.25 && texts[1].size >= 9, texts.map((q) => q.size).join());
    assert.ok(at(3, board.h / 2)[0] < 0x60 && at(board.w * 0.5, board.h - 4)[0] > 0xb8, 'the cap is on the left');
  }
});

// ---------- the shop with the donuts ----------

const FRONT = 7.8, donuts = (more) => (t) => things.shop(t, F, R, { u: 0, v: 0, turn: 0, w: FRONT, ...more });

test('the shop fits between floor and ceiling, nothing flickers, weak devices get less of it', () => { sound(donuts(), { low: F - 0.1, most: 3600 }); });

test('its front is a white wall as long as asked, with a door, two pictures and one opening; through that one looks at the counter', () => {
  for (const plain of [false, true]) {
    const list = pieces(put(donuts(), { plain })), far = (y, z) => 4 - sight(list, [4, F + y, z], [-1, 0, 0]);
    for (const z of [3.85, 2.9, 2, -2.9, -3.85]) for (const y of [0.6, 1.4, 2.2, 2.9]) assert.ok(Math.abs(far(y, z)) < 0.06, `the wall at ${z}, ${y} m up: ${far(y, z).toFixed(2)}`);
    assert.ok(sight(list, [4, F + 1, FRONT / 2 + 0.01], [-1, 0, 0]) > 9 && sight(list, [4, F + 1, -FRONT / 2 - 0.01], [-1, 0, 0]) > 9, 'not longer');
    const [left, right] = things.SHOP_OPENING;
    for (const z of [left - 0.3, (left + right) / 2, right + 0.3]) assert.ok(far(0.7, z) < -1.2 && far(0.7, z) > -2.4, `the counter at ${z.toFixed(1)}: ${far(0.7, z).toFixed(2)}`);
  }
});

test('one cannot look past the room behind the counter into nothing', () => {
  const [left, right] = things.SHOP_OPENING;
  for (const plain of [false, true]) {
    const list = pieces(put(donuts(), { plain }));
    let open = 0;
    for (const from of [[3, F + 1.7, 4], [3, F + 1.7, -4], [1, F + 1.7, 0], [6, F + 1.6, 0.5]]) for (let z = right + 0.02; z < left; z += 0.05) for (let y = 0.06; y < 2.1; y += 0.05) { // lower down one sees the floor of the hall before it
      const way = [-from[0], F + y - from[1], z - from[2]], l = Math.hypot(...way);
      if (sight(list, from, way.map((k) => k / l)) > 14) open++;
    }
    assert.equal(open, 0, plain ? 'weak device' : '');
  }
});

test('one walks up to the counter of the shop, and not through it or through its walls', () => {
  const hall = put(donuts()), [left, right] = things.SHOP_OPENING, m = (left + right) / 2, PERSON = 0.32;
  const stop = (z) => 3 - 6 * hall.solids.sweep(3, F + 1, z, -3, F + 1, z, PERSON);
  assert.ok(stop(m) < -0.8 && stop(m) > -1.8, `before the counter: ${stop(m).toFixed(2)}`);
  for (const z of [3.4, 2, -2.9, -3.6]) assert.ok(Math.abs(stop(z) - PERSON) < 0.12, `before the wall at ${z}: ${stop(z).toFixed(2)}`);
  for (const k of [-1, 1]) assert.ok(hall.solids.sweep(-0.7, F + 1, m, -0.7, F + 1, m + k * 4, PERSON) < 0.6, 'not through its side walls');
});

test('under the front of a shop one cannot look out: the floor of the hall ends there, and the black foot lies a little behind that', () => {
  for (const [make, [left, right], w] of [[donuts(), things.SHOP_OPENING, FRONT], [tea, things.TEA_OPENING, 6.3]]) for (const plain of [false, true]) {
    const list = pieces(put(make, { plain })), open = [];
    for (let z = 0.05 - w / 2; z < w / 2; z += 0.1) for (const near of [0.33, 1.2, 4]) {
      if (z > right - 0.02 && z < left + 0.02) continue; // there one looks into the shop
      const way = [-near - 0.001, -1.65, 0], l = Math.hypot(...way); // from somebody's eyes to the end of the floor, and just past it
      if (sight(list, [near, F + 1.65, z], way.map((k) => k / l)) > l + 0.12) open.push(`${z.toFixed(2)} from ${near} m`);
    }
    // In its corners neither, aslant past the end of the wall beside it.
    for (const k of [-1, 1]) for (const [near, aside] of [[2, 2], [2, 6], [1, 5]]) {
      const way = [-near - 0.001, -1.65, k * aside], l = Math.hypot(...way);
      if (sight(list, [near, F + 1.65, k * (w / 2 - 0.004 - aside)], way.map((q) => q / l)) > l + 0.2) open.push(`the corner at ${(k * w) / 2} from ${near} m before and ${aside} m beside it`);
    }
    assert.deepEqual(open, [], plain ? 'weak device' : '');
  }
});

test('over the shop stand golden letters that shine, before the wall and as wide as in the film', () => {
  for (const plain of [false, true]) {
    const { b } = put(donuts(), { plain }), all = [];
    for (let i = 0; i < b.pos.length / 3; i++) {
      const [r, g, c, glow] = b.paint.slice(i * 4, i * 4 + 4), [x, y, z] = b.pos.slice(i * 3, i * 3 + 3);
      if (r > 200 && g > 120 && g < 200 && c < 90 && glow > 110 && y > F + 2.1) all.push([x, y, z]);
    }
    const [x, y, z] = [0, 1, 2].map((k) => all.map((p) => p[k])), [left, right] = things.SHOP_OPENING;
    assert.ok(all.length > 40 && Math.min(...x) > 0.02 && Math.max(...x) < 0.25);
    assert.ok(Math.min(...y) > F + 2.12 && Math.max(...y) < F + 2.95 && Math.max(...y) - Math.min(...y) > 0.5, `${Math.min(...y)} to ${Math.max(...y)}`);
    assert.ok(Math.max(...z) - Math.min(...z) > 2.2 && Math.max(...z) - Math.min(...z) < 3 && Math.abs((Math.max(...z) + Math.min(...z) - left - right) / 2) < 0.2);
  }
});

test('every letter that shines is filled up to its edge, and no two pieces of it cover each other', () => {
  const area = (p) => p.reduce((sum, [x, y], i) => { const [a, c] = p[(i + 1) % p.length]; return sum + (x * c - a * y) / 2; }, 0);
  for (const c of 'DONUTSEHIM') for (const n of [2, 4]) {
    const { w, flats, rims } = things.LETTERS[c](n), [outer, ...holes] = rims, all = flats.flat();
    const inside = Math.abs(area(outer)) - holes.reduce((sum, p) => sum + Math.abs(area(p)), 0), filled = flats.reduce((sum, p) => sum + Math.abs(area(p)), 0);
    assert.ok(Math.abs(inside - filled) < 1e-6, `${c}: ${filled.toFixed(3)} of ${inside.toFixed(3)}`);
    assert.ok(all.every(([x, y]) => x > -1e-9 && x < w + 1e-9 && y > -1e-9 && y < 1 + 1e-9), c);
  }
});

// ---------- the shop with the tea ----------

const tea = (t) => things.teaShop(t, F, R, { u: 0, v: 0, turn: 0, w: 6.3 });

test('the tea shop fits between floor and ceiling, nothing flickers, weak devices get less of it', () => { sound(tea, { low: F - 0.1, most: 2400 }); });

test('its front is a white wall with one opening, over it a violet box with white letters that shine', () => {
  const [left, right] = things.TEA_OPENING;
  for (const plain of [false, true]) {
    const hall = put(tea, { plain }), list = pieces(hall), far = (y, z) => 4 - sight(list, [4, F + y, z], [-1, 0, 0]), { b } = hall;
    for (const z of [3.05, left + 0.4, right - 0.4, -3.05]) for (const y of [0.6, 1.4, 2.2]) assert.ok(Math.abs(far(y, z)) < 0.06, `the wall at ${z}, ${y} m up: ${far(y, z).toFixed(2)}`);
    for (const z of [left - 0.3, (left + right) / 2, right + 0.3]) assert.ok(far(0.7, z) < -0.9 && far(0.7, z) > -2, `the counter at ${z.toFixed(1)}: ${far(0.7, z).toFixed(2)}`);
    const shine = (test, y0) => Array.from({ length: b.pos.length / 3 }, (_, i) => [b.paint.slice(i * 4, i * 4 + 4), b.pos.slice(i * 3, i * 3 + 3)]).filter(([c, [x, y]]) => c[3] > 90 && x > 0 && y > F + y0 && test(c)).map(([, p]) => p);
    const white = shine(([r, g, c]) => r > 200 && g > 210 && c > 220, 2.45), box = shine(([r, g, c]) => c > r * 1.6 && c > g * 1.6, 2.4), span = (l, k) => [Math.min(...l.map((p) => p[k])), Math.max(...l.map((p) => p[k]))];
    assert.ok(white.length > 30 && box.length >= 4);
    const [a0, a1] = span(white, 2), [b0, b1] = span(box, 2);
    assert.ok(b0 < a0 && b1 > a1 && a1 - a0 > 2 && b0 <= right + 0.01 && b1 >= left - 0.01, 'the letters stand on the box, and it is as wide as the opening');
  }
});

test('one cannot look past the room of the tea shop into nothing, and walks up to its counter', () => {
  const { solids, ...hall } = put(tea), list = pieces(hall), [left, right] = things.TEA_OPENING;
  for (const z of [left - 0.05, 0.4, -1.2, right + 0.05]) for (let a = -70; a <= 70; a += 10) for (const y of [0.4, 1.6, 2.3]) {
    const k = (a * Math.PI) / 180;
    if (Math.abs(z + Math.tan(k) * 0.4) > 3.1) continue; // past the end of the front
    const d = sight(list, [0.4, F + y, z], [-Math.cos(k), y < 1 ? -0.05 : 0.08, Math.sin(k)]);
    assert.ok(d < 9, `from ${z.toFixed(2)}, ${y} m up, ${a} degrees`);
  }
  assert.ok(!solids.push(-0.5, 0, 0.3, F + 0.3, F + 1.7).hit, 'before the counter there is room');
  for (const [x, z] of [[-1.3, 0], [0.1, left + 0.6], [0.1, right - 0.6]]) assert.ok(solids.push(x, z, 0.3, F + 0.3, F + 1.7).hit, `${x}, ${z}`);
});

test('a frame holds its board where it is asked to, readable for who looks at the wall', () => {
  const { pictures: [q] } = put((t) => things.frame(t, F, { u: 1, v: 3.9, turn: -QUARTER, w: 1.2, h: 0.9, y: 1.1, name: 'map' }), { boards: OWN });
  const [a, c, , d] = q.points;
  assert.ok(Math.abs(Math.abs(c[0] - a[0]) - 1.2) < 0.01 && Math.abs(d[1] - a[1] - 0.9) < 0.01 && Math.abs(a[1] - F - 1.1) < 0.01);
  assert.ok(c[0] < a[0], 'who looks north has the east, where u is lower, on the right');
});

test('a fence is made of frames of square steel with glass in them: where two frames meet, two posts stand side by side', () => {
  const make = (t) => things.fence(t, F, [[0, 0], [2.9, 0]]), hall = sound(make, { most: 130, top: F + 1.1 }), list = pieces(hall), steel = list.filter((q) => q.what === 'solid'), glass = list.filter((q) => q.what === 'glass');
  // Where is steel, for somebody who looks at it at this height? Pieces of the way along it, [from, to].
  const seen = (y, set) => { const out = []; for (let u = -0.0975; u < 3; u += 0.005) if (sight(set, [u, F + y, 2], [0, 0, -1]) < Infinity) { if (u - (out.at(-1)?.[1] ?? -9) < 0.0051) out.at(-1)[1] = u; else out.push([u, u]); } return out; };
  const posts = seen(0.6, steel), panes = seen(0.6, glass);
  assert.equal(posts.length, 4, JSON.stringify(posts));
  for (const [u0, u1] of posts) assert.ok(u1 - u0 > 0.035 && u1 - u0 < 0.075, `a post ${(u1 - u0).toFixed(3)} m wide`);
  assert.ok(posts[2][0] - posts[1][1] < 0.03 && Math.abs((posts[2][0] + posts[1][1]) / 2 - 1.45) < 0.01, 'two of them stand side by side in the middle');
  assert.ok(posts[0][0] < 0.01 && posts[3][1] > 2.89, 'and one at each end');
  assert.equal(panes.length, 2);
  for (const [i, [u0, u1]] of panes.entries()) assert.ok(u0 <= posts[i * 2][1] + 0.0051 && u1 >= posts[i * 2 + 1][0] - 0.0051, 'the glass reaches from post to post');
  assert.equal(seen(1.03, steel).length, 2, 'a rail over each pane');
  assert.ok(sight(list, [0.7, F + 0.03, 2], [0, 0, -1]) === Infinity, 'below the glass one sees through');
});

test('a fence goes around corners, and nobody gets through it', () => {
  const line = [[0, 0], [1.2, 0], [1.2, 1.3], [2.2, 2]], hall = sound((t) => things.fence(t, F, line), { most: 260, top: F + 1.1 });
  for (let k = 0; k < 24; k++) {
    const s = (k + 0.5) / 24 * 3, i = Math.floor(s), [a, c] = [line[i], line[i + 1]], at = [a[0] + (c[0] - a[0]) * (s - i), a[1] + (c[1] - a[1]) * (s - i)], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    for (const side of [1, -1]) assert.ok(hall.solids.sweep(at[0] + n[0] * side, F + 1, at[1] + n[1] * side, at[0] - n[0] * side, F + 1, at[1] - n[1] * side, 0.3) < 1, `through it at ${at}`);
  }
});

test('queue posts have a band from each to the next, and nobody walks through it', () => {
  const points = [[0, 0], [1.5, 0], [1.5, 1.5]], make = (t) => things.posts(t, F, points), hall = sound(make, { most: 300, top: F + 1.1 });
  assert.ok(hall.solids.sweep(0.75, F + 1, -1.5, 0.75, F + 1, 1, 0.3) < 1 && hall.solids.sweep(3, F + 1, 0.75, 0.5, F + 1, 0.75, 0.3) < 1);
  for (const plain of [false, true]) for (const [from, way] of [[[0.75, F + 0.9, -1], [0, 0, 1]], [[2.5, F + 0.9, 0.75], [-1, 0, 0]]]) assert.ok(Math.abs(sight(pieces(put(make, { plain })), from, way) - 1) < 0.01, 'one sees the band');
  assert.equal(hall.solids.sweep(-1, F + 1, 0.8, -1, F + 1, 3, 0.3), 1);
  assert.equal(hall.solids.sweep(0, F + 1, 0.8, 0.9, F + 1, 0.8, 0.3), 1, 'from the third to the first there is none');
});

// ---------- signs that hang from the ceiling ----------

// Hangs a sign with the real Signs, so that it can fade out. low, high: the heights of its lower and upper edge without its rods.
function hang(R, more, boards = { ...FITTINGS, ...OWN }) {
  const hall = empty({ boards }), signs = new Signs();
  hall.t.signs = signs;
  things.hanging(hall.t, F, R, { u: 5, v: -1, turn: 0, w: 2, front: 'out', ...more });
  const [one] = signs.boards, ys = signs.pos.filter((_, i) => i % 3 === 1);
  return { signs, one, count: signs.boards.length, low: one.low - F, high: one.top - F, top: Math.max(...ys) - F, b: hall.b };
}

test('a sign hangs at 2.35 m on two rods, and lower under a low ceiling, but one can always walk below it', () => {
  for (const [ceiling, h, low] of [[3.05, 0.36, 2.35], [4, 0.36, 2.35], [2.7, 0.36, 2.23], [3.05, 0.8, 2.14], [2.55, 0.36, 2.1], [2.7, 0.9, 2.1], [2.6, 0.9, 2.1]]) {
    const s = hang(F + ceiling, { h }), says = `under ${ceiling} m, ${h} high: from ${s.low.toFixed(3)} to ${s.high.toFixed(3)}, rods to ${s.top.toFixed(3)}`;
    assert.ok(Math.abs(s.low - low) < 0.011, says);
    assert.ok(s.high < ceiling - 0.045 && Math.abs(s.top - ceiling) < 1e-4, says); // its rods can be seen
    assert.equal(s.count, 1, 'it is one board that can fade out');
  }
});

test('the rods of a sign stand where the shared test looks for them, and fade out with it', () => {
  const { signs, one } = hang(R), rods = [];
  assert.equal(one.to, signs.pos.length / 3, 'all of it belongs to the board');
  for (let i = one.from; i < one.to; i += 4) {
    const p = [0, 1, 2, 3].map((k) => signs.pos.slice((i + k) * 3, (i + k) * 3 + 3));
    if (Math.max(...p.map((c) => c[1])) > R - 1e-3 && Math.min(...p.map((c) => c[1])) < R - 0.1) rods.push(p.reduce((n, c) => n + c[2], 0) / 4);
  }
  for (const k of [-0.76, 0.76]) assert.ok(rods.some((v) => Math.abs(v - (one.z + k * (one.half - 0.035))) < 0.012), `none at ${k}: ${rods}`);
});

test('a sign is read by those who walk in its direction, and its back by the others', () => {
  const at = (more) => { const hall = put((t) => things.hanging(t, F, R, { u: 5, v: -1, turn: 0, w: 2, ...more }), { boards: { ...FITTINGS, ...OWN } }); return (name) => hall.pictures.filter((p) => p.part[4] === name && p.part[2] - p.part[0] > 0.9).map(({ points: [a, c] }) => [a[0] - 5, c[2] - a[2]]); };
  const both = at({ front: 'out', back: 'trains' });
  // Who walks along u has higher v on the right, and stands where u is lower.
  assert.equal(both('out').length, 1);
  assert.ok(both('out')[0][0] < 0 && both('out')[0][1] > 1.9);
  assert.equal(both('trains').length, 1);
  assert.ok(both('trains')[0][0] > 0 && both('trains')[0][1] < -1.9);
  const one = at({ front: 'out' });
  assert.equal(one('out').length, 1, 'its back is only a plate');
  assert.equal(put((t) => things.hanging(t, F, R, { u: 5, v: -1, turn: 0, w: 2, front: 'out' }), { boards: { ...FITTINGS, ...OWN } }).pictures.filter((p) => p.part[4] === 'blank').length, 1);
});

test('a sign and the board over the gates: nothing flickers, and it stays under the ceiling', () => {
  sound((t) => things.hanging(t, F, R, { u: 5, v: -1, turn: 0.3, w: 2.4, front: 'out', back: 'trains' }), { low: F + 2.1, boards: OWN });
  for (const high of [3.05, 2.7, 4]) {
    const hall = put((t) => things.overGates(t, F, F + high, { u: 5, v0: -7, v1: 3.9, turn: 0 })), list = pieces(hall), ys = list.flatMap(({ p }) => p.map((c) => c[1])), vs = list.flatMap(({ p }) => p.map((c) => c[2]));
    assert.ok(Math.min(...ys) >= F + 2.1 - 1e-6 && Math.max(...ys) <= F + high + 1e-6 && Math.min(...vs) > -7 && Math.max(...vs) < 3.9);
    assert.deepEqual(flicker(list), []);
  }
});

test('the board over the gates is read by those who walk in its direction, two of them fit back to back', () => {
  for (const [turn, k] of [[0, -1], [Math.PI, 1]]) {
    const { pictures } = put((t) => things.overGates(t, F, R, { u: 5, v0: -7, v1: 3.9, turn })), shown = pictures.filter((p) => p.part[2] - p.part[0] > 0.9);
    assert.deepEqual(shown.map((p) => p.part[4]), ['lanes']);
    for (const { points: [a, c] } of shown) assert.ok((a[0] - 5) * k > 0 && (c[2] - a[2]) * -k > 0.3, 'on the side they come from, not mirrored');
    const vs = pictures.flatMap((p) => p.points.map((c) => c[2]));
    assert.ok(Math.abs((Math.min(...vs) + Math.max(...vs)) / 2 + 1.55) < 0.01, 'over the middle of the row');
  }
  const both = put((t) => { for (const [u, turn] of [[4.9, 0], [5.1, Math.PI]]) things.overGates(t, F, R, { u, v0: -7, v1: 3.9, turn }); });
  assert.deepEqual(flicker(pieces(both)), []);
});

test('the board over the gates is one yellow plate with four black signs side by side: an arrow at both ends, two bars between them', () => {
  const { at, W, H } = paint(FITTINGS.lanes), yellow = ([r, g, b]) => r > 200 && g > 140 && b < 90, dark = ([r, g, b]) => r + g + b < 240, step = (W - H * 0.94) / 4;
  for (const [x, y] of [[2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3], [W / 2, H / 2], [W / 2 - step, H / 2], [W / 2 + step, H / 2]]) assert.ok(yellow(at(x, y)), `${x}, ${y}: ${at(x, y)}`);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) for (const y of [-0.24, 0.24]) assert.ok(dark(at(W / 2 + i * step + H * 0.1, H / 2 + y * H)), `sign ${i}`);
});

// ---------- the boards ----------

// How well two colours can be told apart, from 1 to 21, as in the rules for web pages
const bright = (rgb) => rgb.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(bright(a), bright(b)) + 0.05) / (Math.min(bright(a), bright(b)) + 0.05);

// Paints a board on a canvas of its own size. texts: what is written on it, the box around the letters, in dots, and what was there before.
function paint({ w, h, paint: work }, W = w, H = h, font = null) {
  const canvas = createCanvas(W, H), g = canvas.getContext('2d'), texts = [], own = g.fillText.bind(g);
  if (font) { const { get, set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), 'font'); Object.defineProperty(g, 'font', { get() { return get.call(g); }, set(v) { set.call(g, v.replace(/px .*/, `px '${font}'`)); } }); }
  g.textBaseline = 'middle'; // as in boards.js
  g.fillText = (text, x, y) => {
    const m = g.measureText(text), { a, d, e, f } = g.getTransform();
    const { data } = g.getImageData(Math.max(0, Math.round(e + a * (x + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2))), Math.round(f + d * y), 1, 1);
    // How much of the place where the letters go has another colour than its middle: a picture, a line, or another word
    const box = [Math.floor(e + a * (x - m.actualBoundingBoxLeft)) + 1, Math.floor(f + d * (y - m.actualBoundingBoxAscent)) + 1, Math.max(1, Math.ceil(a * (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)) - 2), Math.max(1, Math.ceil(d * (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)) - 2)], { data: all } = g.getImageData(...box);
    let other = 0;
    for (let i = 0; i < all.length; i += 4) if ([0, 1, 2].some((k) => Math.abs(all[i + k] - data[k]) > 12)) other++;
    texts.push({ text, ground: [...data], other: other / (all.length / 4), x0: e + a * (x - m.actualBoundingBoxLeft), x1: e + a * (x + m.actualBoundingBoxRight), y0: f + d * (y - m.actualBoundingBoxAscent), y1: f + d * (y + m.actualBoundingBoxDescent), ink: g.fillStyle, size: parseFloat(/([\d.]+)px/.exec(g.font)[1]) * d });
    own(text, x, y);
  };
  g.save();
  work(g, W, H);
  g.restore();
  const { data } = g.getImageData(0, 0, W, H);
  return { texts, W, H, at: (x, y) => [...data.slice((Math.round(y) * W + Math.round(x)) * 4, (Math.round(y) * W + Math.round(x)) * 4 + 4)] };
}

// All that is written lies on the board, no two texts on each other, and the words stand out from their ground. The letters of a Mac and an iPhone
// are wider and higher than those of Windows: these two fonts are as wide and as high as theirs.
function fits(board, name) {
  for (const font of ['Arial', 'Microsoft Sans Serif']) written(paint(board, board.w, board.h, font), `${name} in ${font}`);
  return written(paint(board), name);
}
function written({ texts, W, H }, name) {
  assert.ok(texts.length, name + ': something is written on it');
  for (const [i, q] of texts.entries()) {
    assert.ok(q.x0 > 0.5 && q.x1 < W - 0.5 && q.y0 > 0.5 && q.y1 < H - 0.5, `${name}: "${q.text}" from ${q.x0.toFixed(1)}, ${q.y0.toFixed(1)} to ${q.x1.toFixed(1)}, ${q.y1.toFixed(1)} on ${W} x ${H}`);
    const clear = contrast([1, 3, 5].map((k) => parseInt(q.ink.slice(k, k + 2), 16)), q.ground);
    if (q.text.length > 2) assert.ok(clear > 3, `${name}: "${q.text}" in ${q.ink} on ${q.ground}: ${clear.toFixed(1)}`);
    assert.ok(q.other < 0.02, `${name}: "${q.text}" is written over something, ${(q.other * 100).toFixed(0)} % of its place`);
    for (const p of texts.slice(i + 1)) assert.ok(q.x1 < p.x0 + 0.5 || p.x1 < q.x0 + 0.5 || q.y1 < p.y0 + 0.5 || p.y1 < q.y0 + 0.5, `${name}: "${q.text}" lies on "${p.text}"`);
  }
  return texts;
}

const OUT = { way: 'up', text: 'Keluar', sub: 'Way Out' }, TRAIN = { way: 'right', text: 'Platform 2', sub: 'Kwasa Damansara', mark: 'KG' };
const PLATES = {
  out: plate([OUT], { w: 264, h: 40 }),
  'out, short': plate([OUT], { w: 130, h: 40 }),
  two: plate([OUT, TRAIN], { w: 300, h: 80 }),
  three: plate([{ way: 'upright', text: 'Pintu D', sub: 'Monorail Bukit Bintang' }, { way: 'up', text: 'Pintu E', sub: 'Jalan Bukit Bintang' }, { way: 'left', text: 'Pintu F', sub: 'Jalan Sultan Ismail' }], { w: 330, h: 120 }),
  long: plate([{ way: 'up', text: 'Pintu A', sub: 'Changkat Bukit Bintang, Jalan Alor' }], { w: 300, h: 40 }),
  toilet: plate([{ way: 'left', icon: 'toilet', text: 'Tandas', sub: 'Toilet' }], { w: 200, h: 40 }),
  lift: plate([{ way: 'down', icon: 'lift', text: 'Lif', sub: 'Lift' }, { way: 'upleft', icon: 'wheelchair', text: 'Laluan OKU' }], { w: 226, h: 76 }),
  'no arrow': plate([{ way: null, text: 'Bukit Bintang', mark: 'KG', icon: null }], { w: 220, h: 40 }),
  place: plate([{ way: 'down', text: 'Platform 1', at: 'Kajang', end: 'train' }], { w: 286, h: 40 }),
  places: plate([{ way: 'upleft', text: 'Platform 2', at: 'Kwasa Damansara', end: 'KG' }, { way: 'up', text: 'Platform 1', at: 'Kajang', end: 'KG' }], { w: 363, h: 79 }),
  'a place and English words': plate([OUT, { way: 'right', text: 'Platform 2', at: 'Kwasa Damansara', end: 'train' }], { w: 352, h: 79 }),
};
const DARK = '#17181b', near3 = (a, b, by = 6) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) <= by);
// As they are painted. In the game they look lighter, see plates.js.
const GROUND = [0xe4, 0xe6, 0xe3], CAP = [0x47, 0x49, 0x4d], GREEN = [0x0e, 0x68, 0x3a], LIGHT = [0x6f, 0x9f, 0x3d], ORANGE = '#ae4c3b';

test('everything that is written on a plate fits on it', () => {
  for (const [name, board] of Object.entries(PLATES)) {
    const said = fits(board, name).map((q) => q.text).join(' ');
    assert.ok(!/[\u2190-\u21ff]/.test(said), 'arrows are drawn, not typed');
  }
  assert.match(fits(PLATES.two, 'two').map((q) => q.text).join(' '), /Keluar.*Way Out.*KG.*Platform 2.*Kwasa Damansara/);
});

// The fonts are those of the computer: on a Mac they are a little wider, so the letters a little smaller.
test('the letters of a plate are large: one can read them from 8 m', () => {
  for (const [name, board] of Object.entries(PLATES)) {
    const rows = Math.round(board.h / 40), H = board.h / rows, texts = fits(board, name).filter((q) => q.text !== 'KG');
    assert.ok(Math.max(...texts.map((q) => q.size)) >= H * 0.45, `${name}: ${texts.map((q) => q.size)} in rows of ${H}`);
    assert.ok(Math.min(...texts.map((q) => q.size)) >= H * 0.27, `${name}: ${texts.map((q) => q.size)} in rows of ${H}`);
  }
});

test('all rows of a plate have letters of one size, and their English words in the same place', () => {
  const to = (n, way, sub) => ({ way, mark: 'KG', text: `Platform ${n}`, sub });
  for (const [name, board] of Object.entries({
    two: PLATES.two, three: PLATES.three, 'one long, one short': plate([to(2, 'upleft', 'Kwasa Damansara'), to(1, 'up', 'Kajang')], { w: 286, h: 79 }),
    'very long': plate([{ way: 'upright', text: 'Pintu A', sub: 'Changkat Bukit Bintang & Jln Alor' }, { way: 'left', text: 'Pintu C', sub: 'Monorail Bukit Bintang' }], { w: 352, h: 79 }),
    'one without': plate([OUT, { way: 'left', text: 'Bukit Bintang' }], { w: 264, h: 80 }),
  })) {
    const texts = fits(board, name).filter((q) => q.text !== 'KG'), main = texts.filter((q) => q.ink === '#17181b'), sub = texts.filter((q) => q.ink !== '#17181b');
    for (const all of [main, sub]) assert.ok(Math.max(...all.map((q) => q.size)) - Math.min(...all.map((q) => q.size)) < 0.51, `${name}: ${all.map((q) => q.size)}`);
    const beside = sub.map((q) => q.x0 > Math.max(...main.map((m) => m.x0)) + 20);
    assert.ok(beside.every((v) => v === beside[0]), name);
  }
});

test('a plate is light grey with a thin dark frame, black letters, and orange ones for the English words', () => {
  const { at, texts, W, H } = paint(PLATES.out), dark = ([r, g, b]) => r + g + b < 200;
  assert.ok(dark(at(0, H / 2)) && dark(at(W / 2, 0)) && dark(at(W - 1, H / 2)) && dark(at(W / 2, H - 1)), 'the frame');
  assert.deepEqual(at(W - 26, H / 2).slice(0, 3), GROUND);
  assert.equal(texts.find((q) => q.text === 'Keluar').ink, '#17181b');
  assert.equal(texts.find((q) => q.text === 'Way Out').ink, ORANGE);
});

test('a dark grey cap covers both ends of a plate, about half a row wide', () => {
  const row = { way: 'up', text: 'Pintu E' };
  for (const [w, h, n] of [[264, 40, 1], [286, 79, 2], [330, 119, 3], [400, 60, 1]]) {
    const { at } = paint(plate(Array(n).fill(row), { w, h })), high = h / n;
    for (let i = 0; i < n; i++) {
      const y = high * (i + 0.5), wide = [0, 0];
      while (!near3(at(wide[0], y), GROUND)) wide[0]++;
      while (!near3(at(w - 1 - wide[1], y), GROUND)) wide[1]++;
      for (const v of wide) assert.ok(v > high * 0.46 && v < high * 0.62, `${w} x ${h}: ${wide} dots at the ends of a row of ${high}`);
      assert.ok(near3(at(Math.round(high * 0.2), y), CAP, 0) && near3(at(w - 1 - Math.round(high * 0.2), y), CAP, 0), 'their colour');
    }
  }
  const { at } = paint(plate([{ icon: 'lift', text: 'Lif', sub: 'Lift' }], { w: 99, h: 33 }));
  assert.ok(near3(at(10, 3), GROUND) && near3(at(88, 3), GROUND), 'a small sign keeps its room');
});

test('a place name is as dark and as large as the words before it, or a third smaller where it is long; it stands behind a thin grey line, all of them below each other', () => {
  const rows = [['upright', 'Pintu D', 'Monorail Bukit Bintang'], ['up', 'Pintu E', 'Jln Bukit Bintang'], ['left', 'Platform 1', 'Kajang']].map(([way, text, at]) => ({ way, text, at }));
  let last = Infinity;
  for (const w of [500, 380, 300, 220]) {
    const board = plate(rows, { w, h: 119 }), says = `${w} wide`, texts = fits(board, says), { at } = paint(board), found = (key) => rows.map((r) => texts.find((q) => q.text === r[key]));
    const first = found('text'), names = found('at'), lines = [];
    assert.ok([...first, ...names].every((q) => q?.ink === DARK), says);
    assert.ok(Math.max(...first.map((q) => q.size)) - Math.min(...first.map((q) => q.size)) < 0.01, `${says}: letters of one size, ${first.map((q) => q.size)}`);
    const parts = names.map((q) => q.size / first[0].size);
    assert.ok(parts.every((k) => k > 0.6 && k < 1.01) && parts[2] > 0.99 && parts[0] <= parts[1] && parts[0] < 0.8, `${says}: ${parts.map((k) => k.toFixed(2))}`);
    for (const [i, q] of names.entries()) assert.ok(Math.abs((q.y0 + q.y1) / 2 - (119 / 3) * (i + 0.5)) < 4, `${says}: in the middle of its row`);
    assert.ok(first[0].size <= last && (w > 380 || first[0].size < last), `${says}: less room, smaller letters`);
    last = first[0].size;
    assert.ok(Math.max(...names.map((q) => q.x0)) - Math.min(...names.map((q) => q.x0)) < 2.5, `${says}: they begin at ${names.map((q) => q.x0.toFixed(1))}`);
    for (const [i, { x1 }] of first.entries()) for (const part of [-0.2, 0, 0.2]) {
      const line = [], y = (119 / 3) * (i + 0.5 + part);
      for (let x = Math.ceil(x1 + 1); x < names[i].x0 - 1.5; x++) if (!near3(at(x, y), GROUND, 24)) line.push([x, at(x, y)]);
      assert.ok(line.length >= 1 && line.length <= 2, `${says}, row ${i}: a line of ${line.length} dots`);
      for (const [, c] of line) assert.ok(Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) < 12 && c[0] > 110 && c[0] < 200, `${says}: it is ${c}`);
      lines.push(line[0][0]);
    }
    assert.equal(new Set(lines).size, 1, `${says}: lines at ${lines}`);
  }
});

test('a row of a plate that has no room for its words only shows its pictures, and the other rows stay readable', () => {
  const texts = fits(plate([OUT, { way: 'left', icon: 'toilet', text: 'Tandas', sub: 'Toilet' }], { w: 98, h: 80 }), 'too narrow'), out = texts.find((q) => q.text === 'Keluar');
  assert.ok(out && out.size > 8 && !texts.some((q) => q.text === 'Tandas'), texts.map((q) => q.text).join());
  fits(plate([OUT, { way: 'left', mark: 'KG18A', icon: 'toilet', text: 'Tandas', at: 'Bukit Bintang', end: 'KG' }], { w: 200, h: 80 }), 'full of pictures');
});

test('without English words a row of a plate stands in the middle of its height', () => {
  const texts = fits(plate([{ way: 'up', text: 'Pintu A', sub: 'Changkat Bukit Bintang & Jln Alor' }, { way: 'left', text: 'Pintu E' }], { w: 300, h: 80 }), 'in two lines');
  const [a, sub, e] = ['Pintu A', 'Changkat Bukit Bintang & Jln Alor', 'Pintu E'].map((text) => texts.find((q) => q.text === text));
  assert.ok(sub.y0 > a.y1 - 6 && Math.abs((e.y0 + e.y1) / 2 - 60) < 3, `from ${e.y0.toFixed(1)} to ${e.y1.toFixed(1)}, its row from 40 to 80`);
});

test('place names only stand below each other where that does not make the letters much smaller', () => {
  const rows = [{ way: 'up', mark: 'KG', text: 'Platform 1 dan 2', at: 'Kajang' }, { way: 'left', text: 'Pintu A', at: 'Changkat Bukit Bintang & Jln Alor' }];
  const texts = fits(plate(rows, { w: 440, h: 79 }), 'long and short'), [one, two] = rows.map((r) => texts.find((q) => q.text === r.at));
  assert.ok(one.x0 > two.x0 + 40, `${one.x0} and ${two.x0}`);
  assert.ok(one.size >= two.size && two.size > 13, `${one.size} and ${two.size}`);
});

test('a row with nothing but the name of a place carries on the row above it, as on the real signs', () => {
  const board = plate([{ way: 'upright', text: 'Pintu A', at: 'Changkat Bukit Bintang' }, { at: 'Jln Alor' }, { way: 'left', text: 'Pintu C', at: 'Monorail Bukit Bintang', end: 'train' }], { w: 390, h: 90 });
  const texts = fits(board, 'two places'), { at } = paint(board), [first, next, last] = ['Changkat Bukit Bintang', 'Jln Alor', 'Monorail Bukit Bintang'].map((text) => texts.find((q) => q.text === text));
  assert.ok(Math.abs(first.x0 - next.x0) < 2.5 && Math.abs(last.x0 - next.x0) < 2.5, `${first.x0}, ${next.x0}, ${last.x0}`);
  assert.ok(next.y0 > 30 && next.y1 < 60, 'in its own row');
  const line = (y) => { const out = []; for (let x = Math.round(first.x0) - 16; x < first.x0 - 1; x++) if (!near3(at(x, y), GROUND, 24)) out.push(x); return out; };
  assert.ok(line(45).length && line(45)[0] === line(15)[0], 'behind the same thin line');
  assert.ok(!Array.from({ length: 60 }, (_, x) => at(x + 24, 45)).some((c) => c[0] < 100), 'no arrow');
});

test('Way Out is as large as Keluar', () => {
  const texts = fits(plate([OUT, {}, {}], { w: 390, h: 90 }), 'three rows, two empty');
  assert.equal(texts.length, 2);
  assert.ok(Math.abs(texts[0].size - texts[1].size) < 0.51 && texts[0].size > 30 * 0.75, `${texts.map((q) => q.size)}`);
});

test('at the end of a row there can be a small mark: the line on a dark green label, or a train in a light green square', () => {
  const rows = [{ way: 'down', text: 'Platform 1', at: 'Kajang', end: 'KG' }, { way: 'down', text: 'Platform 2', at: 'Kwasa Damansara', end: 'train' }, OUT];
  const board = plate(rows, { w: 352, h: 119 }), texts = fits(board, 'with marks'), { at, W, H } = paint(board), high = H / 3;
  const seen = (i, colour) => {
    const xs = [], ys = [];
    for (let x = 0; x < W; x++) for (let y = Math.ceil(high * i) + 2; y < high * (i + 1) - 2; y++) if (near3(at(x, y), colour, 3)) xs.push(x), ys.push(y);
    return xs.length ? { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), n: xs.length } : null;
  };
  const label = seen(0, GREEN), square = seen(1, LIGHT), letters = texts.find((q) => q.text === 'KG');
  assert.ok(label && square && Math.abs(label.x1 - square.x1) <= 1, 'both end at the same place');
  assert.ok(label.x1 < W - high * 0.5 && label.x1 > W - high * 0.9, `the end of the row: ${label.x1} of ${W}`);
  for (const { y0, y1 } of [label, square]) assert.ok(y1 - y0 > high * 0.45 && y1 - y0 < high * 0.7, `${y1 - y0} dots high`);
  assert.ok(Math.abs(square.x1 - square.x0 - square.y1 + square.y0) <= 1, 'a square');
  assert.ok(letters.ink === '#ffffff' && letters.x0 > label.x0 && letters.x1 < label.x1, 'white letters on the label');
  // The train is white and takes a good part of the square, but not its edge.
  let white = 0;
  for (let x = square.x0; x <= square.x1; x++) for (let y = square.y0; y <= square.y1; y++) if (near3(at(x, y), [255, 255, 255], 40)) white++;
  const part = white / (square.x1 - square.x0 + 1) ** 2;
  assert.ok(part > 0.15 && part < 0.5, `${part.toFixed(2)} of the square is white`);
  for (const [text, mark] of [['Kajang', label], ['Kwasa Damansara', square]]) assert.ok(texts.find((q) => q.text === text).x1 < mark.x0 - 4, `"${text}" keeps clear of the mark`);
  assert.ok(!seen(2, GREEN) && !seen(2, LIGHT), 'no mark where none is asked for');
});

test('the arrow of a plate points the right way', () => {
  // The head is wider than the shaft, so most of the ink lies on the side it points to.
  const heavy = (way) => {
    const { at } = paint(plate([{ way, text: '' }], { w: 40, h: 40 }));
    let n = 0, x = 0, y = 0;
    for (let i = 4; i < 36; i++) for (let k = 4; k < 36; k++) if (at(i, k)[0] < 100) { n++; x += i; y += k; }
    let far = [0, 0]; // the tip: the ink that lies farthest in the direction of the arrow is thin
    for (let i = 4; i < 36; i++) for (let k = 4; k < 36; k++) if (at(i, k)[0] < 100) far = [far[0] + (i - x / n) ** 3, far[1] + (k - y / n) ** 3];
    assert.ok(n > 60, `${way}: ${n} dots`);
    return far.map((v) => (Math.abs(v) < Math.max(...far.map(Math.abs)) * 0.3 ? 0 : Math.sign(v)));
  };
  const seen = Object.fromEntries(['up', 'down', 'left', 'right', 'upleft', 'upright'].map((way) => [way, heavy(way)])), flip = (p) => p.map((v) => (v ? -v : 0));
  assert.deepEqual(seen.up, flip(seen.down));
  assert.deepEqual(seen.left, flip(seen.right));
  assert.ok(seen.up[0] === 0 && seen.up[1] && seen.left[0] && seen.left[1] === 0);
  assert.deepEqual(seen.upright, [seen.right[0], seen.up[1]]);
  assert.deepEqual(seen.upleft, [seen.left[0], seen.up[1]]);
  assert.throws(() => paint(plate([{ way: 'back', text: 'x' }], { w: 40, h: 40 })), /way/);

  // "Go on, then turn": a stem goes up, bends at a right angle to the side and ends in a head.
  const drawn = (way) => { const { at } = paint(plate([{ way, text: '' }], { w: 160, h: 160 })); return Array.from({ length: 160 }, (_, y) => Array.from({ length: 160 }, (_, x) => x > 16 && x < 144 && y > 4 && y < 156 && at(x, y)[0] < 100)); };
  const box = (rows) => { const ys = rows.flatMap((r, y) => (r.some(Boolean) ? [y] : [])), xs = rows[0].flatMap((_, x) => (rows.some((r) => r[x]) ? [x] : [])); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  // How many separate strokes a line of dots meets, and how wide the first one is
  const strokes = (list) => list.reduce((n, v, i) => n + (v && !list[i - 1] ? 1 : 0), 0), first = (list) => { const i = list.indexOf(true); return list.indexOf(false, i) - i; };
  const straight = drawn('up'), usual = box(straight), wide = first(straight[usual.y1 - 6]);
  // Their heads are open: a third of their size behind the tip there are two strokes, and the shaft between them.
  assert.equal(strokes(straight[Math.round(usual.y0 + (usual.y1 - usual.y0) * 0.36)]), 3, 'up: an open head');
  for (const [way, k] of [['aheadright', 1], ['aheadleft', -1]]) {
    const rows = drawn(way).map((r) => (k > 0 ? r : [...r].reverse())), b = box(rows), column = (x) => rows.map((r) => r[x]), low = rows[b.y1 - 6];
    const tip = column(b.x1 - 1).indexOf(true), size = Math.max(b.x1 - b.x0, b.y1 - b.y0), as = Math.max(usual.x1 - usual.x0, usual.y1 - usual.y0);
    assert.ok(Math.abs(size / as - 1) < 0.1, `${way}: ${size} dots large, the others ${as}`);
    assert.ok(strokes(low) === 1 && low.indexOf(true) <= b.x0 + 1 && Math.abs(first(low) - wide) <= 1, `${way}: one stem at its outer side, as thick as those of the others`);
    assert.ok(tip < (b.y0 + b.y1) / 2 - 4, `${way}: its tip lies high up on the side it points to`);
    assert.equal(strokes(column(Math.round(b.x1 - size * 0.36))), 3, `${way}: an open head`);
  }

  // "Turn round": up on one side, over the top, and down on the other side, where the head is.
  for (const [way, k] of [['backright', 1], ['backleft', -1]]) {
    const rows = drawn(way).map((r) => (k > 0 ? r : [...r].reverse())), b = box(rows), size = Math.max(b.x1 - b.x0, b.y1 - b.y0), as = Math.max(usual.x1 - usual.x0, usual.y1 - usual.y0), beside = b.x0 + wide + 4;
    const [left, right] = [rows.map((r) => r.slice(0, beside)), rows.map((r) => r.slice(beside))], end = box(right).y1, at = (part) => right[Math.round(end - size * part)], stem = left[b.y1 - 6];
    assert.ok(Math.abs(size / as - 1) < 0.1, `${way}: ${size} dots large, the others ${as}`);
    assert.ok(strokes(stem) === 1 && stem.indexOf(true) <= b.x0 + 1 && Math.abs(first(stem) - wide) <= 1, `${way}: a stem on its first side, as thick as those of the others`);
    assert.deepEqual([strokes(rows[b.y0 + 2]), strokes(rows[Math.round(b.y0 + size * 0.36)])], [1, 2], `${way}: over the top`);
    assert.ok(strokes(at(0.02)) === 1 && first(at(0.02)) <= wide * 1.5 && strokes(at(0.36)) === 3, `${way}: down to an open head`);
  }
});

test('lists of exits and places fit on their boards, however they are given', () => {
  const places = ['Jalan Bukit Bintang', 'Pavilion KL', 'JW Marriott', 'Fahrenheit 88', 'Lot 10', 'The Westin KL Hotel'];
  for (const [name, board, said] of [
    ['one exit', list('Pintu D', places, { w: 150, h: 200 }), places],
    ['all exits', list('Keluar / Way Out', [['A', 'Changkat Bukit Bintang', 'Jalan Alor'], ['C', 'Monorail Bukit Bintang'], ['D', ...places], ['E', 'Jalan Bukit Bintang'], ['F', 'Jalan Sultan Ismail']], { w: 176, h: 220 }), ['A', 'C', 'D', 'E', 'F']],
    ['with names', list('Pintu', [{ mark: 'A', text: 'Changkat Bukit Bintang', sub: 'Jalan Alor' }, { mark: 'C', text: 'Monorail' }], { w: 160, h: 90 }), ['A', 'C']],
  ]) {
    const texts = fits(board, name), all = texts.map((q) => q.text).join(' ');
    for (const word of said) assert.ok(all.includes(word), `${name}: ${word} in "${all}"`);
    for (const place of places) if (all.includes(place)) assert.ok(texts.some((q) => q.text.includes(place)), `${name}: ${place} is cut in two`);
    assert.ok(Math.min(...texts.map((q) => q.size)) > 7, `${name}: ${texts.map((q) => q.size)}`);
  }
});

test('a list does not cut a name because of the comma behind it', () => {
  const texts = fits(list('Pintu', [['D', 'Jalan Bukit Bintang', 'Pavilion KL', 'JW Marriott'], ['E', 'Jalan Sultan Ismail', 'Lot 10']], { w: 260, h: 237 }), 'with commas').map((q) => q.text);
  for (const name of ['Jalan Bukit Bintang,', 'Pavilion KL,', 'JW Marriott', 'Jalan Sultan Ismail,', 'Lot 10']) assert.ok(texts.some((t) => t.includes(name)), `"${name}" in ${texts.join(' / ')}`);
});

test('the letters of a narrow list are not small', () => {
  for (const places of [['Changkat Bukit Bintang', 'Jalan Alor', 'Tengkat Tong Shin'], ['Monorail Bukit Bintang', 'Plaza Low Yat', 'Sungei Wang Plaza', 'Berjaya Times Square'], ['Jalan Bukit Bintang', 'Pavilion KL', 'JW Marriott', 'Fahrenheit 88', 'Lot 10', 'The Westin']]) {
    const sizes = fits(list('Pintu A', places, { w: 99, h: 143 }), places[0]).map((q) => q.size);
    assert.ok(Math.min(...sizes) >= 8.9 && sizes[0] >= 11.5, sizes.join());
  }
});

test('the exits on the map of the surroundings lie as they do in real life', () => {
  for (const [w, h] of [[176, 121], [121, 165], [198, 121]]) {
    const at = Object.fromEntries(fits(notice('area', { w, h }), `${w} x ${h}`).map((q) => [q.text, [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2]])), { A, C, D, E, F, MR } = at;
    assert.ok(A[0] < C[0] && C[0] < F[0] && F[0] < D[0], 'from west to east');
    assert.ok(E[1] < D[1] && D[1] < C[1] && F[1] < C[1] && F[1] < A[1], 'north is up');
    // Real: A is 74 m west and 5 m north of C, F 45 m east and 87 m north of it.
    const metre = (C[0] - A[0]) / 74;
    assert.ok(Math.abs(F[0] - C[0] - 45 * metre) < 2 && Math.abs(C[1] - F[1] - 87 * metre) < 3, 'to one scale');
    assert.ok(MR[0] > F[0] && MR[1] > C[1] - 4, 'the monorail lies in the south-east');
  }
});

test('the maps and the timetable are painted, and their words fit', () => {
  for (const kind of ['lines', 'area', 'times']) {
    const board = notice(kind, { w: 176, h: 121 }), { at } = paint(board), colours = new Set();
    for (let x = 2; x < 176; x += 2) for (let y = 2; y < 121; y += 2) colours.add(at(x, y).slice(0, 3).map((v) => v >> 5).join());
    assert.ok(colours.size >= (kind === 'times' ? 4 : 7), `${kind}: ${colours.size} colours`);
    fits(board, kind);
    fits(notice(kind, { w: 110, h: 160 }), `${kind}, upright`);
    if (kind === 'times') for (const [w, h] of [[110, 121], [88, 121], [64, 128]]) assert.deepEqual(paint(notice(kind, { w, h })).at(w / 2, h - 5).slice(0, 3), [0xfb, 0xfb, 0xf9], 'below its rows is some paper');
  }
  assert.throws(() => notice('weather', { w: 10, h: 10 }), /weather/);
});

test('the boards that the things ask for by themselves are small, and their words fit', () => {
  for (const [name, board] of Object.entries(FITTINGS)) if (['desk', 'ticketLine', 'ticketScreen'].includes(name)) fits(board, name);
  const desk = fits(FITTINGS.desk, 'desk'), ink = (text) => desk.find((q) => q.text === text)?.ink;
  assert.ok(ink('Bukit Bintang') === DARK && ink('Perkhidmatan Pelanggan') === DARK, 'on the desk the name and the Malay words are dark');
  assert.equal(ink('Customer Service'), ORANGE);
  assert.deepEqual(Object.keys(FITTINGS).sort(), ['blank', 'cafe', 'desk', 'donutsLeft', 'donutsRight', 'fares', 'fire', 'hoseReel', 'lanes', 'sticker', 'ticketLine', 'ticketScreen', 'tickets', 'wayOut', 'wheelchair']);
  const dots = Object.values(FITTINGS).reduce((n, b) => n + b.w * b.h, 0);
  assert.ok(dots < 90000, `${dots} dots`);
});

// ---------- signs that stick out of a wall, and the green lamps over the way out ----------

// Of a board on both sides of a thing at `middle`: it looks away from there, and its first corner is the lower left one for who reads it.
function readable(pictures, middle) {
  for (const { points: [a, c, d, e], part } of pictures) {
    const right = c.map((x, k) => x - a[k]), up = e.map((x, k) => x - a[k]), n = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]];
    assert.ok(up[1] > 0.1 && Math.abs(right[1]) < 1e-6 && Math.abs(d[1] - e[1]) < 1e-6, `${part[4]} stands upright`);
    assert.ok(n.reduce((sum, x, k) => sum + x * ((a[k] + d[k]) / 2 - middle[k]), 0) > 0, `${part[4]} looks away from the thing it hangs on`);
  }
}

test('a sign that sticks out of a wall is read from both sides, and people walk below it', () => {
  const boards = { ...FITTINGS, ...OWN }, make = (t) => things.flag(t, F, { u: 1, v: 3.9, turn: -QUARTER, names: ['map', 'advert'], y: 2.7 }), hall = put(make, { boards }), all = pieces(hall).flatMap(({ p }) => p);
  assert.deepEqual(hall.pictures.map(({ part }) => part[4]), ['map', 'advert']);
  readable(hall.pictures, [1, F + 2.86, 3.5]);
  assert.ok(Math.min(...all.map((c) => c[1])) >= F + 2.7 - 1e-6 && Math.max(...all.map((c) => c[2])) < 3.9 + 1e-6 && Math.min(...all.map((c) => c[2])) > 3.1, 'from the wall 0.7 m into the hall');
  // The first one is for who comes along the wall with the wall to the left.
  assert.ok(hall.pictures[0].points.every(([u]) => u > 1) !== hall.pictures[1].points.every(([u]) => u > 1));
  assert.deepEqual(flicker(pieces(hall)), []);
  assert.equal(hall.walls.length, 0);
});

test('the green lamp over a way out hangs at the ceiling and is read from both sides', () => {
  const make = (t) => things.exitLamp(t, F, R, { u: 2, v: 1, turn: 0.3, name: 'wayOut' }), hall = put(make), ys = pieces(hall).flatMap(({ p }) => p.map((c) => c[1]));
  assert.equal(hall.pictures.length, 2);
  readable(hall.pictures, [2, R - 0.2, 1]);
  assert.ok(Math.max(...ys) < R + 1e-6 && Math.max(...ys) > R - 0.01 && Math.min(...ys) > R - 0.35, 'right under the ceiling');
  assert.deepEqual(flicker(pieces(hall)), []);
});
