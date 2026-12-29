// What lies on the body of a car is seen whole: its lamps and plates, and the reflectors behind the glass. Looked at as in a photo, dot by dot.
// Run: node --test tests/carskin.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KNOWN, carShape } from '../src/life/carshapes.js';
import { DISTANCES, DOT, PLATE, dotAt, photo } from './carlook.js';

const IDS = Object.keys(KNOWN), PAINT = 20, HEAD = 21, CLEAR = 37, SEEN = [HEAD, 22, 23, 24, 25, PLATE, CLEAR]; // surfaces by their numbers in carshapes.js
const kind = (layer, i) => layer.info[i * 4];

// Where the body is folded, a flat lamp that lies over the fold would go into it. drawing() in carshapes.js cuts it there.
test('lamps and plates are seen whole, near and far', () => {
  const hidden = [];
  for (const id of IDS) {
    for (const lod of [0, 1, 2]) {
      const { solid } = carShape({ id, lod });
      for (const [turn, end] of [[0, 'front'], [Math.PI, 'back']]) {
        const [skin, own] = [[PAINT], SEEN].map((kinds) => photo(solid, (i) => kinds.includes(kind(solid, i)), turn).near);
        let dots = 0;
        for (let i = 0; i < own.length; i++) if (skin[i] - own[i] > 0.0005 && skin[i] - own[i] < 0.05) dots++; // deeper than that are the lamps at the other end of the car
        if (dots > 4) hidden.push(`${id}, ${DISTANCES[lod]}, ${end}: ${(dots * DOT * DOT * 1e4).toFixed(1)} square centimetres under the paint`);
      }
    }
  }
  assert.deepEqual(hidden, []);
});

// A round lens may be cut into parts at a fold. One without the reflector would look like the ribbed cover around it.
test('all parts of a round lens show the same reflector', () => {
  const wrong = [];
  for (const id of IDS) {
    const { solid } = carShape({ id, lod: 0 }), { more, uv, idx } = solid, { who } = photo(solid, () => true, 0), bowls = new Map();
    const lamp = (i) => [HEAD, CLEAR].includes(kind(solid, i)), has = (i) => more[i * 4] !== 0;
    for (const i of idx) if (lamp(i) && has(i)) bowls.set([...more.slice(i * 4, i * 4 + 3)].join(), [more[i * 4 + 1], more[i * 4 + 2], uv[i * 2] % 1, uv[i * 2 + 1]]);
    let without = 0;
    who.forEach((t, i) => {
      if (t < 0 || !lamp(idx[t]) || has(idx[t])) return;
      const [left, high] = dotAt(i); // seen from in front the right side of the car is on the left
      if ([...bowls.values()].some(([y, z, w, h]) => Math.hypot((-left - z) / w, (high - y) / h) < 0.9)) without++;
    });
    assert.ok(bowls.size > 1, id);
    if (without > 4) wrong.push(`${id}: ${without} dots`);
  }
  assert.deepEqual(wrong, []);
});

// The light at a corner comes from the pieces around it. If those left and right of an edge do not agree on it, one sees an upright line in the shine, where the bumper itself is smooth.
test('the shine of a front bumper has no upright edge', () => {
  const lines = [], degrees = (a, b) => Math.acos(Math.min(1, a.reduce((sum, v, i) => sum + v * b[i], 0) / Math.hypot(...a) / Math.hypot(...b))) * (180 / Math.PI);
  for (const id of IDS) {
    const { solid } = carShape({ id, lod: 0 }), { pos, dir, idx } = solid, edges = new Map();
    const at = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], way = (i) => [dir[i * 4], dir[i * 4 + 1], dir[i * 4 + 2]];
    for (let k = 0; k < idx.length; k += 3) {
      const own = [idx[k], idx[k + 1], idx[k + 2]], [a, b, c] = own.map(at), [u, v] = [b, c].map((p) => p.map((n, i) => n - a[i])), flat = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (kind(solid, own[0]) !== PAINT || Math.hypot(...flat) < 2e-5) continue;
      own.forEach((i, n) => {
        const [low, high] = [i, own[(n + 1) % 3]].sort((p, q) => pos[p * 3 + 1] - pos[q * 3 + 1]), [p, q] = [low, high].map(at);
        if (Math.min(p[0], q[0]) < 1.2 || q[1] > 0.62 || q[1] - p[1] < 0.007 || Math.abs(q[2] - p[2]) > 0.011) return;
        const key = [...p, ...q].map((n2) => Math.round(n2 * 5000)).join();
        edges.set(key, [...(edges.get(key) ?? []), { flat, ways: [low, high].map(way), p }]);
      });
    }
    for (const [one, two] of edges.values()) {
      if (!two || degrees(one.flat, two.flat) > 25) continue; // there it really has an edge
      const most = Math.max(...one.ways.map((w, i) => degrees(w, two.ways[i])));
      if (most > 20) lines.push(`${id}: ${most.toFixed(0)} degrees at ${one.p.map((n) => n.toFixed(2)).join('/')}`);
    }
  }
  assert.deepEqual(lines, []);
});
