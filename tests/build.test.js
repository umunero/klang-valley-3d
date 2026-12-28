// The builder of solid things, src/world/build.js: how it divides a thing that gets several surfaces.
// Run: node --test tests/build.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Build, KIND } from '../src/world/build.js';
import { geometryOf } from '../src/world/built.js';

// What one gets: for every group its triangles, each as three corners [x, y, z, u, v].
function divided(b, y, which) {
  for (const step = b.divide(y, which); !step.next().done;);
  const g = geometryOf(b), { position: p, aUv, aInfo } = g.attributes, corner = (n) => [p.getX(n), p.getY(n), p.getZ(n), aUv.getX(n), aUv.getY(n)];
  assert.equal(g.groups.reduce((sum, q) => sum + q.count, 0), g.index.count, 'every triangle is in a group');
  return g.groups.map(({ start, count }) => Array.from({ length: count / 3 }, (_, i) => {
    const ids = [0, 1, 2].map((k) => g.index.getX(start + i * 3 + k));
    return { p: ids.map(corner), kind: aInfo.array[ids[0] * 4] };
  }));
}
const cross = ({ p: [a, b, c] }) => { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
const area = (list) => list.reduce((sum, t) => sum + Math.hypot(...cross(t)) / 2, 0);

test('a thing that gets several surfaces is cut at a height, and nothing of it gets lost or turns round', () => {
  // A wall from -1 to 2, in triangles that lie to it in every way: with one corner above, with two, and with one exactly at the height of the cut
  const rings = [
    [[0, -1, 0], [1, -1, 0], [1, 2, 0]], [[1, 2, 0], [0, 2, 0], [0, -1, 0]], [[1, -1, 0], [2, 0, 0], [1, 2, 0]], [[1, 2, 0], [1, -1, 0], [2, 0, 0]],
    [[2, 0, 0], [1, 2, 0], [1, -1, 0]], [[0, 0, 0], [1, 0, 0], [0.5, 2, 0]], [[0, 0, 0], [0.5, -1, 0], [1, 0, 0]], [[0, -2, 0], [1, -2, 0], [1, 5, 0], [0, 5, 0]],
  ];
  for (const ring of rings) for (const way of [ring, [...ring].reverse()]) {
    const b = new Build().face(way), whole = Math.abs(way.reduce((s, [x, y], i) => { const [p, q] = way[(i + 1) % way.length]; return s + (x * q - p * y) / 2; }, 0));
    const [low = [], high = []] = divided(b, 0, (kind, above) => (above ? 1 : 0)), all = [...low, ...high], up = way === ring ? 1 : -1;
    assert.ok(low.every(({ p }) => p.every((c) => c[1] <= 0)) && high.every(({ p }) => p.every((c) => c[1] >= 0)), 'each lies on one side');
    assert.ok(Math.abs(area(all) - whole) < 1e-6, `${area(all)} instead of ${whole} square metres`);
    assert.ok(all.every((t) => cross(t)[2] * up > 0), 'they look the same way as before');
    assert.ok(all.every(({ p }) => p.every(([x, y, , u, v]) => Math.abs(u - x) < 1e-6 && Math.abs(v - y) < 1e-6)), 'the picture on them has not moved');
  }
});

test('the parts come in the order one asks for, also when one of them is empty', () => {
  const b = new Build();
  b.use(0x808080, KIND.steel).face([[0, -2, 0], [1, -2, 0], [1, -1, 0]]).use(0x808080, KIND.tile).face([[0, 1, 0], [1, 1, 0], [1, 2, 0]]).face([[0, -2, 0], [1, -2, 0], [1, 2, 0], [0, 2, 0]]);
  const groups = divided(b, 0, (kind, above) => (above ? 0 : kind === KIND.steel ? 3 : 1));
  assert.deepEqual(groups.map((l) => l.length), [4, 3, 0, 1]);
  assert.deepEqual(groups.map((l) => [...new Set(l.map(({ kind }) => kind))]), [[KIND.tile], [KIND.tile], [], [KIND.steel]]);
  assert.deepEqual(geometryOf(new Build().face([[0, 0, 0], [1, 0, 0], [1, 1, 0]])).groups, [], 'whoever does not ask has no groups');
});

test('the usual surfaces leave the numbers from 20 to 99 to the landmarks', () => {
  // A landmark paints its own surfaces after the usual program has run. If both know the same number, a tower of glass gets the plaster of an old house first.
  const read = (path) => fs.readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
  const usual = [...read('world/materials.js').matchAll(/\bkind == (\d+)/g)].map(([, n]) => Number(n)), taken = usual.filter((n) => n > 19 && n < 100);
  assert.ok(usual.includes(KIND.stone) && usual.includes(KIND.brick));
  assert.deepEqual(taken, []);
  let own = 0;
  for (const file of fs.readdirSync(new URL('../src/landmarks/', import.meta.url)).filter((f) => f.endsWith('.js'))) {
    const [list] = read(`landmarks/${file}`).match(/^const [A-Z]+ = 20,[^;]*;/m) ?? [];
    if (list) own++;
    for (const [, n] of list?.matchAll(/= (\d+)/g) ?? []) assert.ok(n > 19 && n < 100, `${file}: ${n}`);
  }
  assert.ok(own > 10, `${own} landmarks with surfaces of their own`);
});
