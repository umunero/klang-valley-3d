// The cloth, the mats, the cover of the steering wheel and the rear belts of the first Proton Saga whose parts move: src/life/cabinpaint.js, sagabelts.js, sagacabin.js, sagadash.js. The numbers come from photos of a restored one.
// How cloth and vinyl look, only a picture beside the photo can tell. This says that the weave fits together, that the belts lie on the bench and do not sink into it, and that nothing on the wheel looks like a mark.
// Run: node --test tests/sagacloth.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { C, CABIN_TOP } from '../src/life/cabinpaint.js';
import { BONE, LOOSE, movingShape } from '../src/life/carparts.js';
import { RED, WEBBING as belt } from '../src/life/sagabelts.js';
import { SIZE } from '../src/life/sagalevers.js';
import { close, first, parts } from './carlook.js';

const { triangles } = parts(movingShape({ id: 'saga' })), of = (wanted) => ({ triangles: triangles.filter(wanted) }), corners = (wanted) => triangles.filter(wanted).flatMap((t) => t.corners);
const kind = (t) => t.corners[0].kind, hex = (t) => t.corners[0].hex, WEBBING = belt.hex, SHELL = 0x131314, BUTTON = RED.hex, VELOUR = 0x1f2023, SEAM = 0x6e2420, PLATE = 0x0a1322, FRAME = 0x9fa3a5;
const bench = of((t) => t.part === LOOSE.bench && [C.cloth, C.tweed, C.skin, C.hide, C.strap].includes(kind(t)) && hex(t) !== WEBBING), body = of((t) => t.part === BONE.body);

test('the weave of both cloths fits into its check', () => {
  const two = (name) => CABIN_TOP.match(new RegExp(`${name} = vec2\\(([\\d.]+), ([\\d.]+)\\)`)).slice(1).map(Number), [thread, check] = ['THREAD', 'CHECK'].map(two);
  // 16 threads in each column of the fishbone, 32 from one coloured line to the next: with a broken number the rows would not meet where the side changes
  for (const k of [0, 1]) close(check[k] / thread[k], 32, 0.01, 'threads in one check');
  close(4 / Math.hypot(1 / thread[0], 1 / thread[1]), 0.0025, 0.0001, 'from one row to the next, on the photo 2.5 mm');
  close(check[0], 0.0278, 0.0005, 'from one pale line to the next, on the photo 27.8 mm');
});

test('the rear belts lie on the bench', () => {
  const belts = corners((t) => t.part === LOOSE.bench && hex(t) === WEBBING), away = belts.filter(({ at: [, y] }) => y > 0.56 && y < 0.93).map(({ at }) => { const met = first(bench, [0.2, at[1], at[2]], [-1, 0, 0], (t) => t.a[0] < -0.7); return { at, over: at[0] - (0.2 - met.away) }; });
  assert.ok(away.length > 100, 'there are two belts over the back of the bench');
  const deep = away.filter(({ over }) => over < -0.003), free = away.filter(({ over }) => over > 0.06), show = (list) => list.slice(0, 6).map(({ at, over }) => `${at.map((v) => v.toFixed(3))}: ${(over * 1000).toFixed(1)} mm`);
  assert.deepEqual(show(deep), [], 'webbing in the bench');
  // Over the shoulder of the bench too: whoever looks up from a place in it sees its cloth from behind
  const sunk = belts.filter(({ at }) => at[1] > 0.56).filter(({ at }) => { const met = first(bench, at, [0.6, 0.8, 0]); return met && !met.outside; });
  assert.deepEqual(sunk.slice(0, 5).map(({ at }) => at.map((v) => v.toFixed(3)).join()), [], 'webbing in the shoulder of the bench');
  assert.deepEqual(show(free), [], 'webbing that floats');
});

test('no webbing shows its back through its front where it turns', () => {
  const own = of((t) => t.part === LOOSE.bench && hex(t) === WEBBING && t.a[1] > 0.56), wrong = own.triangles.filter((t) => {
    const long = Math.hypot(...t.n), n = t.n.map((v) => v / long), from = t.a.map((v, k) => v + (t.u[k] + t.w[k]) / 3 + n[k] * 0.004);
    return long > 1e-6 && !first(own, from, n.map((v) => -v))?.outside;
  });
  assert.deepEqual(wrong.slice(0, 5).map((t) => t.a), []);
});

test('three shut buckles with red buttons lie on the cushion', () => {
  const red = corners((t) => t.part === LOOSE.bench && hex(t) === BUTTON).map(({ at }) => at[2]), shells = corners((t) => t.part === LOOSE.bench && hex(t) === SHELL);
  for (const [from, to, name] of [[0.2, 0.26, 'right'], [-0.13, -0.08, 'middle'], [-0.51, -0.44, 'left']]) assert.ok(red.some((z) => z > from && z < to), `the button of the ${name} one`);
  // Whoever looks out from a place in the bench sees its cloth from behind. The buckles press into it a little, as on the photo
  const deep = shells.map(({ at }) => { const met = first(bench, at, [0.8, 0.6, 0]); return { at, in_: met && !met.outside ? met.away : 0 }; }).sort((a, b) => b.in_ - a.in_);
  if (process.env.SHOW) console.log(deep.slice(0, 40).filter((_, i) => i % 6 === 0).map(({ at, in_ }) => `${at.map((v) => v.toFixed(3))}: ${(in_ * 1000).toFixed(1)} mm`));
  assert.ok(deep[0].in_ < 0.014, `the housing at ${deep[0].at} lies ${deep[0].in_} m in the bench`);
});

test('the belts hang at the pillars', () => {
  for (const s of [-1, 1]) {
    const plate = corners((t) => t.part === BONE.body && hex(t) === SHELL && t.a[0] < -1 && t.a[2] * s > 0).map(({ at }) => at), middle = [0, 1, 2].map((k) => plate.reduce((sum, p) => sum + p[k], 0) / plate.length);
    const wall = first({ triangles: body.triangles.filter((t) => hex(t) !== SHELL) }, middle, [-0.115, 0.559, 0.821 * s]);
    assert.ok(wall.away < 0.012, `${wall.away} m from the pillar`);
    for (const [x, y] of plate.filter((_, i) => i % 7 === 0)) assert.notEqual(hex(first(body, [x, y, 1.2 * s], [0, 0, -s]).piece), SHELL, `the plate comes through the pillar at ${x}, ${y}`);
    const end = Math.min(...corners((t) => t.part === LOOSE.bench && hex(t) === WEBBING && t.a[2] * s > 0.5).map(({ at }) => Math.hypot(...at.map((v, k) => v - middle[k]))));
    assert.ok(end < 0.035, `and the webbing begins at the plate, not ${end} m from it`);
  }
});

test('four mats with a hem and a seam that does not flicker', () => {
  const velour = of((t) => hex(t) === VELOUR);
  // In front they go up under the pedals
  for (const [x, z, long] of [[0.5, 0.4, 0.34], [0.5, -0.4, 0.34], [-0.46, 0.335, 0.2], [-0.46, -0.335, 0.2]]) {
    const here = (t) => Math.abs(t.a[0] - x) < long && Math.abs(t.a[2] - z) < 0.26, seam = corners((t) => hex(t) === SEAM && here(t));
    assert.ok(seam.length, `a seam at ${x}, ${z}`);
    for (const { at } of seam) { const met = first(velour, [at[0], at[1] + 0.01, at[2]], [0, -1, 0]); assert.ok(met && met.away - 0.01 > 0.0002, `the seam at ${at} lies on the velour`); }
  }
});

test('the cover on the steering wheel is plain', () => {
  const wheel = triangles.filter((t) => t.part === BONE.steering), plate = wheel.filter((t) => hex(t) === PLATE).flatMap((t) => t.corners), spread = (k) => Math.max(...plate.map(({ at }) => at[k])) - Math.min(...plate.map(({ at }) => at[k]));
  close(spread(2), 0.0248 * SIZE, 0.0005, 'width of the blue plate');
  const light = [...new Set(wheel.map(hex))].filter((h) => ((h >> 16) + ((h >> 8) & 255) + (h & 255)) / 3 > 120);
  assert.deepEqual(light, [FRAME], 'only its frame is light: no strip, no letters, no mark');
});
