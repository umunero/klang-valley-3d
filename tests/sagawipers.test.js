// The wipers of the Saga whose parts move, as they lie on photos of a real one, and their whole way over the bowed windscreen.

import assert from 'node:assert/strict';
import test from 'node:test';
import { bonesOf, restPose } from '../src/life/carmoves.js';
import { BONE, LOOSE, canMove, movingShape } from '../src/life/carparts.js';
import { MODEL_IDS, add, dot, sub, unit } from '../src/life/carshapes.js';
import { first, parts } from './carlook.js';

const shape = movingShape({ id: 'saga' }), { joints } = shape, { triangles } = parts(shape), rest = bonesOf(joints, restPose()), AWAY = [...joints.screen, 0], SKIP = [BONE.wiper, BONE.wiper + 1, BONE.blade, BONE.blade + 1, BONE.driver, BONE.steering, BONE.mirror, BONE.mirror + 1];
const corners = (part) => [...new Map(triangles.filter((t) => t.part === part).flatMap((t) => t.corners).map(({ at }) => [at.map((v) => v.toFixed(4)).join(), at])).values()];
const pane = { triangles: triangles.filter((t) => t.part === LOOSE.windscreen) }, car = { triangles: triangles.filter((t) => !SKIP.includes(t.part) && t.corners.some(({ at }) => at[0] > 0.2 && at[1] > 0.7)) };
const moved = (m, part, [x, y, z]) => { const o = part * 16, d = [0, 1, 2].map((r) => m[o + r] * x + m[o + 4 + r] * y + m[o + 8 + r] * z + m[o + 12 + r] - rest[12 + r]); return [0, 1, 2].map((c) => dot(d, [rest[c * 4], rest[c * 4 + 1], rest[c * 4 + 2]])); }; // where it is then, in the places of the standing car
const over = (p, what) => { const hit = first(what, add(p, AWAY, 0.6), AWAY.map((v) => -v)); return hit ? hit.away - 0.6 : null; }; // how high it is over that, along the axle of the wipers
const arms = [0, 1].map((i) => corners(BONE.wiper + i)), blades = [0, 1].map((i) => corners(BONE.blade + i));
// The edge of the rubber: the lowest place at nine points along each blade
const edges = blades.map((list) => { const line = [...list].sort((a, b) => b[2] - a[2]), long = line[0][2] - line.at(-1)[2]; return Array.from({ length: 9 }, (_, k) => list.filter((p) => Math.abs((line[0][2] - p[2]) / long - k / 8) < 0.006).reduce((a, b) => ((over(b, pane) ?? 9) < (over(a, pane) ?? 9) ? b : a))); });

test('the arms are long and strong, the blades lie low and nearly flat', () => {
  for (const i of [0, 1]) {
    const line = edges[i].sort((a, b) => b[2] - a[2]), [inner, tip] = [line[0], line.at(-1)], way = unit(sub(tip, inner)), { pin } = joints.wiping[i], slope = (Math.asin(way[1] / Math.hypot(way[1], way[2])) * 180) / Math.PI;
    assert.ok(Math.abs(Math.hypot(...sub(tip, inner)) - 0.49) < 0.012, `blade ${i}: ${Math.hypot(...sub(tip, inner))}`);
    assert.ok(slope > 0 && slope < 7, `blade ${i} rises by ${slope} degrees`);
    assert.ok(tip[1] < 0.975 && inner[1] < 0.95, `blade ${i} is too high on the glass`);
    const long = Math.hypot(...sub(pin, joints.wipers[i])), far = arms[i].map((p) => Math.hypot(...sub(p, joints.wipers[i])));
    assert.ok(long > 0.38 && long < 0.48 && Math.abs(Math.max(...far) - long) < 0.03, `arm ${i}: ${long}`);
    const root = arms[i].filter((p) => { const d = Math.hypot(...sub(p, joints.wipers[i])); return d > 0.1 && d < 0.13; }).map((p) => dot(sub(p, joints.wipers[i]), joints.wiping[i].across));
    assert.ok(Math.max(...root) - Math.min(...root) > 0.017, `the root of arm ${i} is thin`);
  }
});

test('the rubber stays on the bowed glass all the way, and nothing cuts into the car or into the other wiper', () => {
  for (const wipe of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
    const m = bonesOf(joints, { ...restPose(), wipe }), now = [0, 1].map((i) => ({ arm: arms[i].map((p) => moved(m, BONE.wiper + i, p)), blade: blades[i].map((p) => moved(m, BONE.blade + i, p)), edge: edges[i].map((p) => moved(m, BONE.blade + i, p)) }));
    now.forEach(({ arm, blade, edge }, i) => {
      const high = edge.map((p) => over(p, pane));
      assert.ok(!high.includes(null), `wiper ${i} at ${wipe}: it leaves the glass at the side`);
      assert.ok(Math.min(...high) > -0.0065 && Math.max(...high) < 0.003, `wiper ${i} at ${wipe}: ${Math.min(...high)} to ${Math.max(...high)}`);
      for (const p of blade) { const h = over(p, car); assert.ok(h === null || h > -0.0065, `blade ${i} at ${wipe} cuts into the car at ${p}`); }
      for (const p of arm) if (Math.hypot(...sub(p, joints.wipers[i])) > 0.045) { const h = over(p, car); assert.ok(h === null || h > 0.002, `arm ${i} at ${wipe} cuts into the car at ${p}: ${h}`); }
    });
    const [a, b] = now.map(({ arm, blade }) => [...arm, ...blade]);
    assert.ok(Math.min(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))))) > 0.06, `the wipers meet at ${wipe}`);
  }
});

test('the wipers of the other cars turn as before, in one piece', () => {
  for (const id of MODEL_IDS.filter((k) => canMove(k) && k !== 'saga')) {
    const other = movingShape({ id }), m = bonesOf(other.joints, { ...restPose(), wipe: 1 }), still = bonesOf(other.joints, restPose());
    assert.equal(other.joints.wiping, undefined);
    for (const i of [0, 1]) { const o = (BONE.wiper + i) * 16, turn = Math.acos((m[o] * still[0] + m[o + 1] * still[1] + m[o + 2] * still[2] + m[o + 4] * still[4] + m[o + 5] * still[5] + m[o + 6] * still[6] + m[o + 8] * still[8] + m[o + 9] * still[9] + m[o + 10] * still[10] - 1) / 2); assert.ok(Math.abs(turn - 1.55) < 1e-4, `${id}: ${turn}`); }
    assert.ok(!other.solid.more.some((v, k) => k % 4 === 3 && (v === BONE.blade || v === BONE.blade + 1)), id);
  }
});
