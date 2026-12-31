// Shapes from Blender (models/README.md): made from the newest source, sound, not too heavy, lighter for weak devices, and they
// can be put anywhere and turned.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { printOf, sources } from '../scripts/models.mjs';
import { Build, KIND, cross } from '../src/world/build.js';
import { model, modelSteps } from '../src/world/model.js';

const list = sources(fileURLToPath(new URL('..', import.meta.url)));
const shapes = await Promise.all(list.map(async (s) => ({ ...s, shape: s.made && (await import(`../src/models/${s.name}.js`)).default })));

function made(shape, { plain = false, ...at } = {}) {
  const t = { b: new Build(), g: new Build(), plain };
  model(t, shape, at);
  return { ...t, triangles: (t.b.idx.length + t.g.idx.length) / 3 };
}
const near = (a, b, far = 0.002) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= far), `${a} is not ${b}`);
const sizeOf = ({ b, g }) => [0, 1, 2].map((k) => { const v = [...b.pos, ...g.pos].filter((_, i) => i % 3 === k); return Math.max(...v) - Math.min(...v); });

test('every model was made from the newest version of its source', () => {
  for (const s of list) assert.equal(s.made, printOf(s.file), `${s.file} is new or has changed: run "npm run models"`);
  const left = fs.readdirSync(new URL('../src/models/', import.meta.url)).filter((f) => !list.some((s) => f === `${s.name}.js`));
  assert.deepEqual(left, [], 'these have no source in models/');
});

test('the models are sound', () => {
  const kinds = new Set(Object.values(KIND));
  for (const { name, shape } of shapes) for (const plain of [false, true]) {
    const { b, g, triangles } = made(shape, { plain }), form = (plain && shape.weak) || shape.full;
    assert.equal(triangles, shape.triangles[plain ? 1 : 0], name);
    for (const [hex, kind] of form.paints) assert.ok(hex >= 0 && hex <= 0xffffff && (kinds.has(kind) || kind >= 20), `${name}: surface ${kind}`);
    for (const q of [b, g]) {
      const at = (i) => q.pos.slice(i * 3, i * 3 + 3);
      assert.ok(q.pos.every(Number.isFinite) && q.idx.every((i) => i >= 0 && i < q.pos.length / 3), name);
      for (let i = 0; i < q.idx.length; i += 3) {
        const [p, r, s] = [at(q.idx[i]), at(q.idx[i + 1]), at(q.idx[i + 2])], look = cross(r.map((v, k) => v - p[k]), s.map((v, k) => v - p[k])), long = Math.hypot(...look);
        if (long < 1e-6) continue; // too thin to be seen
        for (const c of [0, 1, 2]) {
          const d = q.dir.slice(q.idx[i + c] * 4, q.idx[i + c] * 4 + 3);
          assert.ok(Math.abs(Math.hypot(...d) / 127 - 1) < 0.03, `${name}: a direction of ${d}`);
          assert.ok(d.reduce((sum, v, k) => sum + v * look[k], 0) > 0, `${name}: the light falls on the wrong side of a face`);
        }
      }
    }
  }
});

test('they are not too heavy, and lighter for weak devices', () => {
  let all = 0;
  for (const { name, file, result, shape } of shapes) {
    const [full, weak] = shape.triangles, size = fs.statSync(result).size;
    all += size;
    console.log(`${name}: ${full} triangles, ${weak} on weak devices, ${Math.ceil(size / 1024)} KB`);
    assert.ok(full <= 10000, `${name} has ${full} triangles, at most 10,000`);
    assert.ok(weak <= Math.max(400, full * 0.65), `${name} has ${weak} triangles on weak devices, at most ${Math.round(Math.max(400, full * 0.65))}: put more into details()`);
    assert.ok(size < 250000 && fs.statSync(file).size < 5e6, `${name} is too large`);
  }
  assert.ok(all < 1e6, `all models together have ${Math.round(all / 1024)} KB. Everybody has to load them before the city stands there`);
});

// A roof of two faces, flat and round, and a pane: small enough to know every number.
const text = (List, numbers) => Buffer.from(new List(numbers).buffer).toString('base64');
const roof = {
  full: {
    low: [0, 0, -1], step: 0.5, paints: [[0x112233, KIND.steel, { night: 1 }], [0xa9c8d0, KIND.glass]], parts: [[0, 2, 0], [1, 1, 1]],
    points: text(Uint16Array, [0, 2, 4, 4, 2, 4, 4, 2, 0, 0, 2, 0, 8, 2, 4]), counts: text(Uint8Array, [4, 3 | 128, 3]), corners: text(Uint16Array, [0, 1, 2, 3, 1, 4, 2, 0, 1, 2]),
    dirs: text(Int8Array, [0, 127, 0, 90, 90, 0, 0, 127, 0]),
  },
  weak: { low: [0, 0, 0], step: 1, paints: [[0x445566, KIND.plain]], parts: [[0, 1, 0]], points: text(Uint16Array, [0, 1, 1, 1, 1, 1, 1, 1, 0]), counts: text(Uint8Array, [3]), corners: text(Uint16Array, [0, 1, 2]), dirs: '' },
};

test('a shape stands where it should, turned like the other pieces', () => {
  const { b, g } = made(roof);
  near(b.pos.slice(0, 12), [0, 1, 1, 2, 1, 1, 2, 1, -1, 0, 1, -1]);
  near(b.paint.slice(0, 4), [0x11, 0x22, 0x33, 0]);
  near(b.info.slice(0, 4), [KIND.steel, 255, 0, 0]);
  near(b.dir.slice(0, 3), [0, 127, 0]);
  near(b.dir.slice(20, 23), [90, 90, 0], 1); // the second corner of the round face
  assert.equal(g.idx.length, 3);
  // Turned by a quarter, what was ahead (x) lies to the south (z), and directions turn as well.
  const turned = made(roof, { x: 10, y: 5, z: 20, turn: Math.PI / 2 }).b;
  near(turned.pos.slice(0, 6), [9, 6, 20, 9, 6, 22]);
  near(turned.dir.slice(20, 23), [0, 90, 90], 1);
  // The builder of a station moves everything once more, but does not turn the light with it.
  const t = { b: new Build(), g: new Build() }, move = (x, y, z) => [x - 100, y, z - 100];
  t.b.move = t.g.move = move;
  model(t, roof, { x: 100, z: 100 });
  near(t.b.pos.slice(0, 3), [0, 1, 1]);
  near(t.b.dir.slice(20, 23), [90, 90, 0], 1);
  assert.ok(t.b.move === move && t.g.move === move);
});

test('a cloth says for each of its places where that lay before it was sewn', () => {
  // The first four points have such a place, in quarters of a step: only faces between them are of cloth.
  const cloth = { full: { ...roof.full, flat: text(Int16Array, [0, 0, 8, 0, 8, -4, 0, -4]), corners: text(Uint16Array, [0, 1, 2, 3, 1, 4, 2, 0, 1, 2]) } }, seen = [];
  model({ b: { use() {}, move: null, face: (pts, looks, laid) => seen.push(laid) }, g: { use() {}, move: null, face: (pts, looks, laid) => seen.push(laid) } }, cloth);
  assert.deepEqual(seen[0], [[0, 0], [1, 0], [1, -0.5], [0, -0.5]]);
  const without = [];
  model({ b: { use() {}, move: null, face: (pts, looks, laid) => without.push(laid) }, g: { use() {}, move: null, face: (pts, looks, laid) => without.push(laid) } }, roof);
  assert.ok(without.length === 3 && without.every((laid) => laid === null));
});

test('on a skin all faces that meet in a point look the same way there, in fine steps', () => {
  // Two round faces that share two of their points. Each point has one direction, in steps of an eight thousandth: with those of a corner (1/127) a shiny cushion shows its facets
  const slant = [0.6, 0.8, 0], fine = (v) => v.map((x) => Math.round(x * 8191) * 4);
  const skin = { full: { ...roof.full, dirs: undefined, parts: [[0, 2, 0]], counts: text(Uint8Array, [4 | 128, 3 | 128]), corners: text(Uint16Array, [0, 1, 2, 3, 1, 4, 2]), ways: text(Int16Array, [[0, 1, 0], slant, slant, [0, 1, 0], [1, 0, 0]].flatMap(fine)) } }, looks = [];
  model({ b: { use() {}, move: null, face: (pts, ways) => looks.push(ways) }, g: null }, skin);
  assert.deepEqual([looks[0][1], looks[0][2]], [looks[1][0], looks[1][2]]);
  near(looks[1][0], slant, 1 / 8000);
  near(looks[1][1], [1, 0, 0], 1 / 8000);
  // What is round everywhere is such a skin, and no form says it twice
  const skins = shapes.filter(({ shape }) => shape.full.ways);
  assert.ok(skins.length > 0 && skins.every(({ shape }) => !shape.full.dirs), skins.map(({ name }) => name).join());
});

test('weak devices get the light form, and large shapes are put up in pieces', () => {
  assert.equal(made(roof).triangles, 4);
  assert.equal(made(roof, { plain: true }).triangles, 1);
  const { shape } = shapes.find((s) => s.name === 'shelter'), steps = modelSteps({ b: new Build(), g: new Build() }, shape);
  let breaks = 0;
  while (!steps.next().done) breaks++;
  assert.ok(breaks >= 2);
  near(sizeOf(made(shape)), shape.size, 0.02);
  const [x, y, z] = shape.size;
  near(sizeOf(made(shape, { turn: Math.PI / 2 })), [z, y, x], 0.02);
});
