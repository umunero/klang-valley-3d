// A car that is taken apart: src/life/apart.js. Run: node --test tests/apart.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasEngine, middles, partsOf, takeApart } from '../src/life/apart.js';
import { ALL, BONE, LOOSE, canMove, movingShape } from '../src/life/carparts.js';
import { MODEL_IDS } from '../src/life/carshapes.js';

const IDS = MODEL_IDS.filter(canMove), shapes = new Map(IDS.map((id) => [id, movingShape({ id })])), { driver, prop } = BONE;
const modes = (id) => (hasEngine(id) ? ['car', 'engine'] : ['car']), listOf = (id, mode) => partsOf(id, mode, shapes.get(id)), partsIn = (list) => list.flatMap(({ parts, left }) => [...parts, ...left]);
// How far each part reaches, by its number: [[lowest x, y, z], [highest]], none if it has nothing to show
const boxes = new Map(IDS.map((id) => {
  const box = Array(ALL).fill(null), { solid, glass } = shapes.get(id);
  for (const { pos, more } of [solid, glass]) for (let i = 0; i < pos.length / 3; i++) {
    const at = [...pos.slice(i * 3, i * 3 + 3)], part = Math.floor(more[i * 4 + 3] + 0.0005), b = (box[part] ??= [[...at], [...at]]);
    at.forEach((v, k) => { b[0][k] = Math.min(b[0][k], v); b[1][k] = Math.max(b[1][k], v); });
  }
  return [id, box];
}));
const names = (part) => Object.entries({ ...LOOSE, ...BONE }).find(([, n]) => n === part)?.[0] ?? part;

test('every part of every car has a name, and each name has something to show', () => {
  for (const id of IDS) for (const mode of modes(id)) {
    const list = listOf(id, mode), all = partsIn(list), box = boxes.get(id);
    assert.equal(new Set(all).size, all.length, `${id}, ${mode}: a part goes two ways`);
    assert.equal(new Set(list.map(({ name }) => name)).size, list.length, `${id}, ${mode}: two things with one name`);
    for (const { name, parts, left } of list) assert.ok([...parts, ...left].some((part) => box[part]), `${id}, ${mode}: ${name} is not there`);
    if (mode === 'car') assert.deepEqual(box.flatMap((b, part) => (b && part !== driver && !all.includes(part) ? [names(part)] : [])), [], `${id}: these stay in the air`);
  }
});

test('at the start the car is whole, at the end all is where the list says', () => {
  for (const id of IDS) for (const mode of modes(id)) {
    const list = listOf(id, mode), alone = mode === 'engine', out = new Float32Array(ALL * 4), at = (part) => [...out.slice(part * 4, part * 4 + 4)].map((v) => +v.toFixed(4));
    assert.equal(takeApart(out, list, 0, alone), out);
    for (let part = 0; part < ALL; part++) assert.deepEqual(at(part), [0, 0, 0, alone && !partsIn(list).includes(part) ? 0 : 1], `${id}, ${names(part)}`);
    takeApart(out, list, 1, alone, 3);
    list.forEach(({ parts, left, way }, i) => { for (const part of [...parts, ...left]) {
      const [x, y, z, shown] = at(part), up = alone ? 0.3 : 0;
      assert.deepEqual([x, +(y - up).toFixed(3), z], [way[0], way[1], left.includes(part) ? -way[2] : way[2]].map((v) => +v.toFixed(4) + 0), `${id}, ${names(part)}`);
      assert.equal(shown, i === 3 ? 2 : 1, 'the one that is picked has another colour');
    } });
    assert.equal(at(driver)[3], 0, 'nobody sits in a car without its body');
  }
});

test('on its way no part goes into the ground', () => {
  for (const id of IDS) for (const mode of modes(id)) {
    const list = listOf(id, mode), out = new Float32Array(ALL * 4), box = boxes.get(id);
    for (let far = 0; far <= 1; far += 0.05) {
      takeApart(out, list, far, mode === 'engine');
      for (const part of partsIn(list)) if (box[part]) assert.ok(box[part][0][1] + out[part * 4 + 1] > -0.002, `${id}, ${names(part)} at ${far.toFixed(2)}`);
    }
  }
});

test('all goes one way: nothing comes back while the slider moves on', () => {
  for (const id of ['saga', 'myvi']) for (const mode of modes(id)) {
    const list = listOf(id, mode), out = new Float32Array(ALL * 4), before = new Float32Array(ALL * 4).fill(0);
    for (let far = 0; far <= 1.0001; far += 0.02) {
      takeApart(out, list, far, mode === 'engine');
      for (const part of partsIn(list)) for (const k of mode === 'engine' ? [0, 2] : [0, 1, 2]) assert.ok(Math.abs(out[part * 4 + k]) >= Math.abs(before[part * 4 + k]) - 1e-6, `${id}, ${names(part)}`); // the engine also comes up from the ground as a whole
      before.set(out);
    }
  }
});

test('taken apart, one sees each thing of the engine: none is inside another one', () => {
  const list = listOf('saga', 'engine'), out = takeApart(new Float32Array(ALL * 4), list, 1, true), box = boxes.get('saga'), size = ([low, high]) => (high[0] - low[0]) * (high[1] - low[1]) * (high[2] - low[2]);
  const at = (part) => box[part].map((p) => p.map((v, k) => v + out[part * 4 + k])), wrong = [];
  for (const a of partsIn(list)) for (const b of partsIn(list)) {
    if (a >= b) continue;
    const [p, q] = [at(a), at(b)], shared = [0, 1, 2].map((k) => Math.max(0, Math.min(p[1][k], q[1][k]) - Math.max(p[0][k], q[0][k]))), part = (shared[0] * shared[1] * shared[2]) / Math.min(size(p), size(q));
    if (part > 0.45) wrong.push(`${names(a)} and ${names(b)}: ${(part * 100).toFixed(0)} %`);
  }
  assert.deepEqual(wrong, []);
});

test('the numbers stand on their things', () => {
  for (const id of IDS) for (const mode of modes(id)) {
    const list = listOf(id, mode), found = middles(shapes.get(id), list), box = boxes.get(id);
    found.forEach((p, i) => {
      const [low, high] = box[(list[i].parts.length ? list[i].parts : list[i].left)[0]];
      assert.ok(p.every((v, k) => v >= low[k] - 1e-6 && v <= high[k] + 1e-6), `${id}, ${list[i].name}`);
    });
  }
});
