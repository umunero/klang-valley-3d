// The hooks on the pillars of the first Proton Saga from 1990, the locks in its doors, and its hinges: src/life/sagahinges.js.
// The owner had asked about the hook: it hung in the air, looked to the side, and the open door hid it. Whether it looks like the photos, only an eye can tell. This says that it sits on the sheet, looks ahead, goes into the lock, and that nothing sticks out of a door.
// Run: node --test tests/sagahinges.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { C, LACQUER } from '../src/life/cabinpaint.js';
import { bonesOf, restPose } from '../src/life/carmoves.js';
import { BONE, movingShape } from '../src/life/carparts.js';
import { HOOKS } from '../src/life/sagahinges.js';
import { caster, dot, first, parts } from './carlook.js';

const shape = movingShape({ id: 'saga' }), { triangles } = parts(shape), SOOT = 0x131415;
const add = (a, b, by) => a.map((v, k) => v + b[k] * by), unit = (v) => v.map((q) => q / Math.hypot(...v)), mm = (v) => `${(v * 1000).toFixed(1)} mm`;
const sides = HOOKS.flatMap(({ o, look: [a, b], out }, i) => [1, -1].map((s) => ({ name: `${i ? 'rear' : 'front'} ${s > 0 ? 'right' : 'left'}`, i, s, part: BONE.door + i * 2 + (s > 0 ? 0 : 1), o: [o[0], o[1], o[2] * s], way: unit([a, b, out * s]), along: [-b, a, 0], ahead: i ? [a, b, 0] : [1, 0, 0] })));
const near = (t, o, r) => t.corners.some(({ at }) => Math.hypot(at[0] - o[0], at[1] - o[1], at[2] - o[2]) < r);
const loopOf = ({ o }) => triangles.filter((t) => t.part === BONE.body && t.corners[0].hex === SOOT && near(t, o, 0.045)).flatMap((t) => t.corners).filter(({ at }) => at[0] > o[0]);

// Where a place of the car lies seen from a door that is so far open, as if that were still shut. turn: for a direction
const seenFrom = (part, t) => {
  const doors = [0, 0, 0, 0]; doors[part - BONE.door] = t;
  const bones = bonesOf(shape.joints, { ...restPose(), doors }), [body, own] = [BONE.body, part].map((b) => bones.subarray(b * 16, b * 16 + 16));
  const there = ([x, y, z]) => { const p = [0, 1, 2].map((k) => own[k] * x + own[k + 4] * y + own[k + 8] * z + own[k + 12] - body[k + 12]); return [0, 1, 2].map((k) => body[k * 4] * p[0] + body[k * 4 + 1] * p[1] + body[k * 4 + 2] * p[2]); };
  const from = there([0, 0, 0]), axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => add(there(v), from, -1)), turn = (v) => axes.map((a) => dot(a, v));
  return { turn, place: (p) => turn(add(p, from, -1)) };
};

test('both hooks sit on the sheet of their pillar, and the loops point ahead', () => {
  for (const { name, o, way, along, ahead } of sides) {
    const sheet = { triangles: triangles.filter((t) => t.part === BONE.body && t.corners[0].kind === LACQUER && near(t, o, 0.12)) }, across = [along[1] * way[2] - along[2] * way[1], along[2] * way[0] - along[0] * way[2], along[0] * way[1] - along[1] * way[0]];
    for (const [u, v] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.55, 0.55], [-0.55, 0.55], [0.55, -0.55], [-0.55, -0.55]]) {
      const hit = first(sheet, add(add(add(o, across, u * 0.018), along, v * 0.032), way, 0.02), way.map((q) => -q));
      assert.ok(hit && Math.abs(hit.away - 0.02) < 0.0022, `${name}: at ${u}, ${v} the sheet is ${hit ? mm(hit.away - 0.02) : 'nowhere'} behind the plate`);
    }
    const far = loopOf({ o }).map(({ at }) => dot(add(at, o, -1), ahead));
    assert.ok(Math.max(...far) > 0.028 && Math.max(...far) < 0.036, `${name}: the loop stands out ${mm(Math.max(...far))}`);
    assert.ok(ahead[0] > 0.8, name);
  }
});

test('the loop of each hook goes into the lock of its door, and touches nothing on its way', () => {
  for (const { name, o, part, i, s } of sides) {
    const door = { triangles: triangles.filter((t) => t.part === part && near(t, o, 0.16)) }, loop = loopOf({ o });
    assert.ok(loop.length > 200, `${name}: ${loop.length} places`);
    for (const t of [0, 0.01, 0.02, 0.03, 0.04, 0.06]) {
      const { place, turn } = seenFrom(part, t);
      for (const { at, dir } of loop) { const hit = first(door, place(at), turn(unit(Array.from(dir, (v) => -v)))); assert.ok(!hit || hit.away > 0.0052, `${name}, ${t * 100} % open: something of the door is ${mm(hit?.away)} deep in the loop at ${Array.from(at, (v) => v.toFixed(3))}`); }
    }
    // Shut, the jaws of the lock are right above and below it
    const tip = loop.reduce((a, b) => (b.at[0] > a.at[0] ? b : a)).at, mid = [tip[0] - 0.008, i ? tip[1] - 0.006 : tip[1], o[2] + 0.002 * s];
    for (const up of [1, -1]) { const hit = first(door, mid, [0, up, 0], (t) => t.corners[0].kind === C.hard); assert.ok(hit && hit.away < 0.016, `${name}: ${up > 0 ? 'above' : 'below'} the loop the lock is ${hit ? mm(hit.away) : 'nowhere'}`); }
  }
});

test('nothing that is inside a door, and nothing of its hinges, sticks out of its paint', () => {
  for (const { name, part, s, i } of sides) {
    const skin = caster(triangles.filter((t) => t.part === part && t.what === 'body')), pin = shape.joints.doors[i], out = [];
    const look = (p, what) => { const hit = skin([p[0], p[1], s * 1.4], [0, 0, -s]); if (hit && 1.4 - hit.away < s * p[2] - 0.0012) out.push(`${what} ${mm(s * p[2] - 1.4 + hit.away)} at ${Array.from(p, (v) => v.toFixed(3))}`); };
    for (const t of triangles) if (t.part === part && [C.hard, C.hide, LACQUER].includes(t.corners[0].kind)) look(t.corners[0].at, 'inside');
    const arms = triangles.filter((t) => t.part === BONE.body && t.corners[0].kind === LACQUER && t.corners.every(({ at }) => Math.hypot(at[0] - pin.x, at[2] - pin.z) < 0.022 && at[1] > 0.4 && at[1] < 0.82));
    assert.ok(arms.length > 40, `${name}: ${arms.length} pieces at the pin`);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) { const { place } = seenFrom(part, t); for (const arm of arms) look(place(arm.corners[0].at), `${t * 100} % open, arm`); }
    assert.deepEqual(out.slice(0, 5), [], `${name}, ${out.length} places, door ${i}`);
  }
});

test('behind the open rear door one sees the hook', () => {
  for (const { name, o, way, part, s } of sides.filter(({ i }) => i)) {
    const eye = [-0.591, 0.979, 1.168 * s], to = add(o, way, 0.01), { place, turn } = seenFrom(part, 1), door = { triangles: triangles.filter((t) => t.part === part) };
    const hidden = first(door, place(eye), turn(add(to, eye, -1))), seen = first({ triangles: triangles.filter((t) => t.part === BONE.body) }, eye, add(to, eye, -1));
    assert.ok(!hidden || hidden.away > 1, `${name}: the door is in front of it`);
    assert.ok(seen.away > 0.93, `${name}: ${seen.what} is in front of it`);
  }
});
