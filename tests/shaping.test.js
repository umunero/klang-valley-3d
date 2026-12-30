// The tools for flat pieces in src/life/shaping.js: outlines with hollows, painted lines, letters and numbers.
// A piece that turns its back is drawn all the same, but it lies in its own shadow, and nobody finds it in a picture. So each one is asked here.
// Run: node --test tests/shaping.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arcs, ears, filled, pebble, stroke, write } from '../src/life/shaping.js';
import { close } from './carlook.js';

const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const areaOf = (ring) => ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// A pen that only keeps what it is given, on a flat sheet
const sheet = Object.assign((u, v) => [0, v, u], { out: [1, 0, 0] });
const kept = () => { const list = []; return { list, look(mat, pts) { list.push(pts.map(([, v, u]) => [u, v])); } }; };
// A piece is drawn as a fan from its first corner
const fan = (ring) => ring.slice(2).map((p, i) => turn(ring[0], ring[i + 1], p) / 2);

const STAR = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, r = i % 2 ? 0.4 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
const COMB = [[0, 0], [7, 0], [7, 3], [6, 3], [6, 1], [5, 1], [5, 3], [4, 3], [4, 1], [3, 1], [3, 3], [2, 3], [2, 1], [1, 1], [1, 3], [0, 3]];

test('an outline with hollows is cut into triangles that cover just that', () => {
  for (const [name, ring] of Object.entries({ STAR, COMB })) {
    const list = ears(ring, turn);
    assert.equal(list.length, ring.length - 2, name);
    for (const one of list) assert.ok(turn(...one) > 0, `${name}: ${JSON.stringify(one)} goes around the wrong way`);
    close(list.reduce((sum, one) => sum + turn(...one) / 2, 0), areaOf(ring), 1e-9, name);
    // It does not matter which way around somebody gives it
    for (const given of [ring, [...ring].reverse()]) { const pen = kept(); filled(pen, {}, given.map(([u, v]) => sheet(u, v)), sheet.out); close(pen.list.reduce((sum, one) => sum + Math.abs(areaOf(one)), 0), areaOf(ring), 1e-9, name); }
  }
});

test('no piece of a letter or a number turns its back, thin or thick', () => {
  for (const sign of '0123456789ACEFGHIKLMNOPRTUWhikmnrx+()/') for (const wide of [0.6, 0.84, 1.2, 1.5]) for (const step of [Infinity, 1.3]) {
    const pen = kept();
    write(pen, {}, sheet, 0, 0, 0, 6, sign, wide, { step });
    assert.ok(pen.list.length, sign);
    for (const ring of pen.list) {
      const parts = fan(ring), all = parts.reduce((a, b) => a + b, 0);
      assert.ok(parts.every((part) => part * all > -1e-9), `${sign}, ${wide} wide: ${JSON.stringify(ring.map((p) => p.map((v) => +v.toFixed(3))))}`);
    }
  }
});

test('a painted line is as wide as it should be, also around corners', () => {
  const ring = arcs([[0, 0, 1], [6, 0, 1], [6, 4, 1], [0, 4, 1]], 4), pen = kept();
  stroke(pen, {}, sheet, 0, ring, 0.4, true);
  assert.equal(pen.list.length, ring.length);
  const long = ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
  close(pen.list.reduce((sum, one) => sum + Math.abs(areaOf(one)), 0), long * 0.4, 0.05, 'area');
  // Each piece begins where the one before it ends
  pen.list.forEach((one, i) => { const next = pen.list[(i + 1) % pen.list.length], shared = one.filter((p) => next.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9)); assert.equal(shared.length, 2, `piece ${i}`); });
});

test('a moulded piece looks where its profile says: a button outwards and up, the wall of a hole to its middle', () => {
  const block = Object.assign((u, v, c = 0) => [c, v, u], { out: [1, 0, 0] });
  const faces = (profile, how) => { const list = []; pebble({ face: (mat, pts, ns) => list.push([pts, ns]) }, {}, block, arcs([[-3, -2], [3, -2], [3, 2], [-3, 2]].map(([u, v]) => [u, v, 1]), 3), profile, how); return list; };
  const middle = (pts) => [0, 1, 2].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length);
  for (const [pts, ns] of faces([[0, 0], [0, 0.4], [0.2, 0.6]])) { const [far, v, u] = middle(pts); for (const [up, y, z] of ns) assert.ok(up > 0.2 || (up > -1e-9 && y * v + z * u > 0), `the button at ${[u, v, far]} looks ${[z, y, up]}`); }
  // A frame around a deep hole: most of it is the wall inside. That looks to the middle, the edge outside away from it, and the top up
  const frame = faces([[0, 0], [0, 0.3], [0.2, 0.5], [0.4, 0.5], [0.6, 0.3], [0.6, -6]], { lid: false });
  for (const [pts, ns] of frame) {
    const deep = pts.some(([far]) => far < -1), outside = pts.every(([far]) => far < 0.31) && !deep, [, v, u] = middle(pts), side = ns.reduce((sum, [, y, z]) => sum + y * v + z * u, 0);
    assert.ok(deep ? side < 0 : outside ? side > 0 : ns.every(([up]) => up > 0), `${deep ? 'the hole' : outside ? 'the edge' : 'the top'} looks ${ns[0]}`);
  }
  assert.ok(frame.some(([pts]) => pts.some(([far]) => far < -1)));
});
