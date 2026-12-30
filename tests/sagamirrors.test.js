// The mirrors at the front doors of the Saga whose parts move: square boxes in the colour of the car, as measured on photos of a real one, what the driver sees in them, and how they fold.

import assert from 'node:assert/strict';
import test from 'node:test';
import { bonesOf, restPose } from '../src/life/carmoves.js';
import { BONE, movingShape } from '../src/life/carparts.js';
import { MODELS, cross, dot, sub, unit } from '../src/life/carshapes.js';
import { BEHIND, viewOf } from '../src/life/cabinpaint.js';
import { first, parts } from './carlook.js';

const PAINT = 20, VIEW = viewOf(0).kind, shape = movingShape({ id: 'saga' }), { joints } = shape, { triangles } = parts(shape), eye = [MODELS.saga.eye.x, MODELS.saga.eye.y, MODELS.saga.eye.z], rest = bonesOf(joints, restPose());
const mirrors = [1, -1].map((s, i) => { const all = triangles.filter((t) => t.part === BONE.mirror + i), of = (kind) => all.filter((t) => t.corners[0].kind === kind).flatMap((t) => t.corners.map(({ at }) => at)); return { s, all, box: of(PAINT), glass: of(VIEW) }; });
const span = (list, k) => [Math.min(...list.map((p) => p[k])), Math.max(...list.map((p) => p[k]))], near = (value, want, off, what) => assert.ok(Math.abs(value - want) <= off, `${what}: ${value.toFixed(4)}, measured ${want}`);

test('painted boxes, as large and as far out as on the photos', () => {
  for (const { s, box } of mirrors) {
    const z = span(box.map(([x, y, q]) => [x, y, q * s]), 2), y = span(box, 1), x = span(box, 0);
    near(Math.max(...box.filter((p) => p[0] < x[0] + 0.004).map((p) => p[2] * s)), 0.893, 0.005, 'the outer edge of the opening'); assert.ok(z[1] < 0.901, `the box ends at ${z[1]}`); near(y[0], 0.868, 0.004, 'the lower edge'); near(y[1], 0.985, 0.004, 'the upper edge'); near(x[0], s > 0 ? 0.612 : 0.577, 0.008, 'the edge nearest to the driver');
  }
});

test('the driver sees the road behind in both, and nothing of the box lies before the glass', () => {
  for (const { s, all, glass } of mirrors) {
    const c = glass.reduce((v, p) => v.map((q, k) => q + p[k] / glass.length), [0, 0, 0]), [a, b] = [glass.reduce((m, p) => (p[2] * s > m[2] * s ? p : m)), glass.reduce((m, p) => (p[1] > m[1] ? p : m))], n = unit(cross(sub(a, c), sub(b, c))), look = unit(sub(c, eye)), thrown = sub(look, n.map((v) => v * 2 * dot(look, n)));
    assert.ok(dot(thrown, unit(s > 0 ? BEHIND.right : BEHIND.left)) > 0.9995, `thrown to ${thrown}`);
    const what = { triangles: all }, spots = new Map(glass.map((p) => [p.map((v) => v.toFixed(3)).join(), p.map((v, k) => v + (c[k] - v) * 0.05)]));
    for (const p of spots.values()) assert.equal(first(what, eye, unit(sub(p, eye)))?.piece.corners[0].kind, VIEW, `something hides the glass at ${p}`);
  }
});

test('they fold back along the windows and never cut into the door', () => {
  const door = { triangles: triangles.filter((t) => t.corners.some(({ at }) => at[0] > 0.3 && at[0] < 0.9 && at[1] > 0.7) && (t.part < BONE.mirror || t.part > BONE.mirror + 1) && t.part !== BONE.driver) };
  mirrors.forEach(({ s, box }, i) => {
    const places = [...new Map(box.map((p) => [p.map((v) => v.toFixed(3)).join(), p])).values()], out = [];
    for (const folded of [0, 0.25, 0.5, 0.75, 1]) {
      const m = bonesOf(joints, { ...restPose(), mirrors: folded }), o = (BONE.mirror + i) * 16;
      const now = places.map(([x, y, z]) => { const d = [0, 1, 2].map((r) => m[o + r] * x + m[o + 4 + r] * y + m[o + 8 + r] * z + m[o + 12 + r] - rest[12 + r]); return [0, 1, 2].map((c) => dot(d, [rest[c * 4], rest[c * 4 + 1], rest[c * 4 + 2]])); });
      for (const p of now) { const hit = first(door, [p[0], p[1], 3 * s], [0, 0, -s]); if (hit) assert.ok(p[2] * s > 3 - hit.away - 0.0005, `mirror ${i}, folded ${folded}: it cuts into the door at ${p}, by ${(3 - hit.away - p[2] * s).toFixed(4)}`); }
      out.push(Math.max(...now.map((p) => p[2] * s)));
    }
    assert.ok(out[0] - out.at(-1) > 0.09, `it only comes in by ${out[0] - out.at(-1)}`);
  });
});
