// What one only sees on the first Proton Saga with a door, the bonnet or the boot open: src/life/sagaparts.js, sagaengine.js, sagacabin.js and what that loads. Whether it looks like the real one, only a photo beside it can tell.
// This says that everything looks outwards, that nothing sticks through the bonnet, and that what one looks for is there.
// Run: node --test tests/sagaparts.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { BONE, BONES, LOOSE, movingShape } from '../src/life/carparts.js';
import { MODELS } from '../src/life/carshapes.js';
import { HOLES, xOf } from '../src/life/sagaboot.js';
import { DIALS, dialAt } from '../src/life/sagadash.js';
import { close, dot, first, parts } from './carlook.js';

const shape = movingShape({ id: 'saga' }), { triangles } = parts(shape), of = (wanted) => ({ triangles: triangles.filter(wanted) }), body = of((t) => t.part === BONE.body || t.part >= BONES), NAMES = Object.fromEntries(Object.entries(LOOSE).map(([name, part]) => [part, name])); // body: with all that can be taken out of it
const METAL = 41, BLACK = 42, FELT = 47, PAINTED = 50, ROUGH = 51; // surfaces by their numbers in carshapes.js and cabinpaint.js: metal, vinyl and rubber, felt, paint with a shine, metal as it comes out of the mould

test('every piece looks where its corners say', () => {
  const wrong = triangles.filter((t) => Math.hypot(...t.n) > 1e-8 && t.corners.reduce((sum, c) => sum + dot(t.n, c.dir), 0) <= 0);
  assert.deepEqual(wrong.map((t) => `${t.what} at ${t.a}`), []);
});

test('tyres and windows show their front side to the outside', () => {
  // Seen from behind they look nearly the same, but the sun does not reach them: a tyre lies in its own shade
  const { axles, radius } = shape.joints, wrong = [], look = (what, list, from, way) => { const hit = first(list, from, way); if (!hit?.outside) wrong.push(`${what}: ${hit?.what} at ${from}`); };
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1, x = axles[i >> 1], wheel = of((t) => t.part === BONE.wheel + i);
    for (let a = 0.1; a < 6.2; a += 0.7) for (const r of [0.165, 0.2, 0.25, 0.27]) look(`wheel ${i}`, wheel, [x + Math.cos(a) * r, radius + Math.sin(a) * r, 3 * s], [0, 0, -s]);
    for (const y of [0.1, 0.2, 0.4, 0.5]) for (const to of [1, -1]) look(`the tread of wheel ${i}`, wheel, [x - 3 * to, y, 0.68 * s], [to, 0, 0]);
  }
  for (const s of [1, -1]) for (const [x, y] of [[0.4, 0.95], [0.1, 1], [0, 1.2], [-0.4, 0.95], [-0.5, 1.2], [-0.85, 1], [-0.95, 0.95]]) look('a side window', of((t) => t.corners[0].kind === 9), [x, y, 3 * s], [0, 0, -s]);
  for (const [x, to] of [[3, -1], [-3, 1]]) for (const z of [-0.4, 0, 0.4]) look('a window at one end', of((t) => t.corners[0].kind === 9), [x, 1.1, z], [to, 0, 0]);
  assert.deepEqual(wrong, []);
});

test('the light linings end hidden behind the paint and the seals of the doors', () => {
  // With an open door one looks at these rims. A lining that ends on the same line, or comes through, is a row of light dots there.
  const LIGHT = [0xa79f8e, 0x9f9f9d, 0xaeaeac], SEAL = 0x101113, PAINT = 20, wrong = new Map();
  const look = (what, list, from, way) => {
    const hits = [];
    let gone = 0;
    while (hits.length < 2) {
      const hit = first(list, from.map((v, k) => v + way[k] * gone), way);
      if (!hit) return;
      gone += hit.away + 1e-5;
      hits.push({ gone, light: LIGHT.includes(hit.piece.corners[0].hex), edge: hit.piece.corners[0].hex === SEAL || hit.piece.corners[0].kind === PAINT });
    }
    const [a, b] = hits, room = b.gone - a.gone;
    if ((a.light && b.edge && room < 0.004) || (a.edge && b.light && room < 0.001)) wrong.set(what, (wrong.get(what) ?? 0) + 1);
  };
  const every = (from, to, step, of) => { for (let v = from; v <= to; v += step) of(v); };
  // The openings, without the doors: only what belongs to the right side, seen from there
  const side = of((t) => t.part === BONE.body && t.corners.some(({ at }) => at[2] > 0.3));
  every(0.97, 1.25, 0.04, (y) => {
    every(-1.25, -0.75, 0.0005, (x) => look('behind the rear door', side, [x, y, 3], [0, 0, -1]));
    every(0.2, 0.8, 0.0005, (x) => look('in front of the front door', side, [x, y, 3], [0, 0, -1]));
    every(-0.32, -0.12, 0.0005, (x) => { for (const lean of [-0.6, 0, 0.6]) look('the pillar between the doors', side, [x + lean * 2.4, y, 3], [-lean / Math.hypot(1, lean), 0, -1 / Math.hypot(1, lean)]); });
  });
  for (const x of [-0.6, -0.4, 0, 0.15]) every(1.2, 1.36, 0.0005, (y) => look('above the doors', side, [x, y, 3], [0, 0, -1]));
  // The doors alone, from behind and from the front
  for (const [what, part] of [['the front door', BONE.door], ['the rear door', BONE.door + 2]]) {
    const door = of((t) => t.part === part);
    every(0.97, 1.27, 0.03, (y) => every(0.42, 0.78, 0.0005, (z) => { for (const to of [1, -1]) look(`${what} from ${to > 0 ? 'behind' : 'the front'}`, door, [-3 * to, y, z], [to, 0, 0]); }));
  }
  assert.deepEqual([...wrong].filter(([, n]) => n > 2).map(([what, n]) => `${what}: ${n} places`), []); // two of them are one millimetre: there the round rubber meets a lining
});

test('nothing in the engine bay touches the shut bonnet', () => {
  // From every corner of what lies there straight up to the inner side of the bonnet
  const bonnet = of((t) => t.part === BONE.bonnet), seen = new Set(), tight = [];
  for (const { at: [x, y, z], part } of body.triangles.flatMap((t) => t.corners)) {
    const key = [x, y, z].map((v) => v.toFixed(3)).join(' ');
    if (seen.has(key) || x < 1.045 || x > 1.9 || Math.abs(z) > 0.62 || y < 0.5) continue;
    seen.add(key);
    const over = first(bonnet, [x, 0, z], [0, 1, 0]);
    if (over && over.away - y < 0.01) tight.push(`${NAMES[part] ?? 'body'} ${key}: ${((over.away - y) * 1000).toFixed(1)} mm`);
  }
  assert.ok(seen.size > 2000, `only ${seen.size} places`);
  assert.deepEqual(tight, []);
});

test('with the bonnet and the boot open one finds everything at its place', () => {
  // Seen from above: x, z, and how high it is there. The right of the car is the side of the driver.
  const PLACES = [
    ['the lid of the air filter', 1.169, -0.02, 0.813, BLACK], ['the pipe that brings it air', 1.45, -0.151, 0.78, BLACK], ['the cover of the valves', 1.5, 0.03, 0.737, PAINTED], ['the cap for the oil', 1.467, 0.01, 0.753, BLACK],
    ['the shield over the exhaust', 1.62, -0.13, 0.62, ROUGH], ['the gearbox', 1.475, 0.3, 0.53, ROUGH], ['the battery', 1.33, 0.42, 0.738, BLACK], ['the tank of the radiator', 1.715, 0.14, 0.651, BLACK],
    ['the bottle for the windscreen', 1.63, 0.55, 0.639, BLACK], ['the bottle of the brake', 1.16, 0.265, 0.785, BLACK], ['the oil for the steering', 1.56, -0.5, 0.677, PAINTED], ['the arm that holds the engine', 1.5, -0.42, 0.688, PAINTED],
    ['the motor of the wipers', 1.04, 0.35, 0.85, METAL], ['the spring on the right', 1.19, 0.545, 0.777, BLACK], ['the spring on the left', 1.19, -0.545, 0.777, BLACK],
    ['the felt in the boot', -1.7, 0, 0.46, FELT], ['the eye of the lock', -1.9742, 0, 0.8527, METAL],
  ];
  for (const [what, x, z, y, kind] of PLACES) {
    const hit = first(body, [x, 2, z], [0, -1, 0]);
    assert.equal(hit?.piece.corners[0].kind, kind, what);
    close(2 - hit.away, y, 0.004, what);
  }
});

test('the lid of the boot is a sheet with holes, and between its ribs are mats', () => {
  // Seen from below while it is shut. On the left, because the cable comes out of the last hole on the right
  const lid = of((t) => t.part === BONE.lid), DEEP = 39, up = (z, v) => first(lid, [xOf(z, v), 0.9, z], [0, 1, 0]), kind = (hit) => hit?.piece.corners[0].kind;
  assert.equal(HOLES.reduce((sum, [z]) => sum + (z ? 2 : 1), 0), 34); // 30 long ones and 4 round ones
  for (const [z, v, turn, long, wide] of HOLES) {
    const deep = up(-z, v), across = [1, -1].map((s) => up(-(z - Math.sin(turn) * (wide / 2 + 0.004) * s), v + Math.cos(turn) * (wide / 2 + 0.004) * s)), what = `the hole at ${z} ${v}, ${long} long`;
    assert.equal(kind(deep), DEEP, what);
    for (const sheet of across) { assert.equal(kind(sheet), PAINTED, `beside ${what}`); assert.ok(deep.away - sheet.away > 0.012, what); }
  }
  for (const z of [0.2, -0.2, 0.42, -0.42]) assert.equal(kind(up(z, Math.abs(z) < 0.3 ? 0.22 : 0.38)), BLACK, `the mat at ${z}`);
});

test('the lid of the boot goes up without touching the car', () => {
  // The way of its corners from one step to the next. Only its front edge comes near something: it goes up over the foot of the rear window, and its arms go through the opening.
  // The rubber around the opening is soft. In the first moment the lower edge of the sheet goes up to 9 mm into the rim, below the lid where nobody sees it.
  const { x, y, max } = shape.joints.lid, SOFT = 0x1b1a1a, far = (p) => Math.hypot(p[0] - x, p[1] - y) > 0.036, STEPS = 12;
  const near = of((t) => (t.part === BONE.body || t.part >= BONES) && t.corners[0].hex !== SOFT && t.corners.every(({ at: p }) => p[0] < -1.1 && p[0] > -1.8 && p[1] > 0.68 && far(p)));
  const at = (p, k, back) => { const a = (-max * k) / STEPS, [u, v] = [p[0] - back - x, p[1] - y]; return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), p[2] - Math.sign(p[2]) * back * 0.3]; }; // back: towards the rear, and a little to the middle because the opening gets narrower there
  const corners = new Map(), wrong = [];
  for (const { at: p } of triangles.filter((t) => t.part === BONE.lid).flatMap((t) => t.corners)) if (p[0] > -1.6 && far(p)) corners.set(p.map((v) => v.toFixed(3)).join(' '), p);
  for (const p of [...corners.values()].filter((_, i) => i % 3 === 0)) {
    for (let k = 0; k < STEPS; k++) {
      const back = k < 2 ? 0.009 : 0, [a, b] = [at(p, k, back), at(p, k + 1, back)], way = b.map((v, i) => v - a[i]), hit = first(near, a, way);
      if (hit && hit.away < 1) wrong.push(`step ${k}: ${p.map((v) => v.toFixed(3))} meets ${hit.what} at ${a.map((v, i) => (v + way[i] * hit.away).toFixed(3))}`);
    }
  }
  assert.ok(corners.size > 2000, `only ${corners.size} corners`);
  assert.deepEqual(wrong, []);
});

test('the outside is that of 1990: wheel covers with slots, a strip of rubber in one line, the aerial on the roof', () => {
  // Around each cover: how often silver follows on the dark. 33 slots, and where the band across it ends two ribs are missing
  const { axles, radius } = shape.joints, SILVER = 40;
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1, wheel = of((t) => t.part === BONE.wheel + i), kinds = Array.from({ length: 33 * 14 }, (_, k) => { const a = (k * 2 * Math.PI) / (33 * 14) + 0.001; return first(wheel, [axles[i >> 1] + Math.cos(a) * 0.157, radius + Math.sin(a) * 0.157, s * 2], [0, 0, -s])?.piece.corners[0].kind; });
    assert.equal(kinds.filter((k, j) => k === SILVER && kinds.at(j - 1) !== SILVER).length, 31, `wheel ${i}`);
  }
  // From the rear door to the front wing: the middle of the strip, seen from the side
  const shut = of((t) => t.part !== BONE.driver && t.corners.some(({ at }) => at[2] > 0.6));
  for (const x of [-0.7, -0.4, -0.2, -0.1, 0.3, 0.8, 0.9, 0.95]) {
    const rubber = Array.from({ length: 61 }, (_, k) => 0.49 + k * 0.0015).filter((y) => first(shut, [x, y, 3], [0, 0, -1])?.piece.corners[0].kind === BLACK), middle = (rubber[0] + rubber.at(-1)) / 2;
    close(middle, 0.5505 + ((x + 0.763) * (0.5216 - 0.5505)) / 1.743, 0.004, `the strip at ${x}`);
    close(rubber.at(-1) - rubber[0], 0.038, 0.005, `how high the strip is at ${x}`);
  }
  const top = body.triangles.flatMap((t) => t.corners).reduce((a, b) => (b.at[1] > a.at[1] ? b : a));
  assert.ok(top.at[1] > 1.8 && top.at[2] > 0.1 && top.at[2] < 0.2, `the tip of the aerial at ${top.at}`);
  assert.ok(first(body, [0.128, 3, 0.45], [0, -1, 0]).away < first(body, [0.128, 3, -0.45], [0, -1, 0]).away - 0.01, 'its foot is on the right side only');
});

test('the driver sees all four dials through the steering wheel', () => {
  const { x, y, z } = MODELS.saga.eye, others = of((t) => t.part !== BONE.driver), wrong = [];
  for (const [what, [w, h]] of Object.entries(DIALS)) for (const [u, v] of what === 'fuel' || what === 'heat' ? [[0, 0]] : [[0, 0.03], [0.03, 0.01], [-0.03, 0.01], [0, -0.02]]) {
    const at = dialAt(w + u, h + v), hit = first(others, [x, y, z], [at[0] - x, at[1] - y, at[2] - z]);
    if (!hit || Math.abs(hit.away - 1) > 0.02) wrong.push(`${what} ${u} ${v}: ${hit?.what} after ${hit?.away.toFixed(2)} of the way`);
  }
  assert.deepEqual(wrong, []);
});

test('the city does not load it: only the form whose parts move does', () => {
  const folder = new URL('../src/', import.meta.url), files = fs.readdirSync(folder, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => f.replaceAll('\\', '/'));
  const loads = (name) => files.filter((f) => new RegExp(`(from|import\\()\\s*'[^']*${name}'`).test(fs.readFileSync(new URL(f, folder), 'utf8'))).sort();
  assert.deepEqual(loads('/sagaparts.js'), ['life/carparts.js']);
  assert.deepEqual(loads('/sagacabin.js'), ['life/sagaparts.js']);
  assert.deepEqual(loads('/sagaengine.js'), ['life/sagaparts.js']);
  for (const name of ['/sagaskin.js', '/sagaboot.js']) assert.deepEqual(loads(name), ['life/sagaparts.js']);
  assert.deepEqual(loads('/sagabonnet.js'), ['life/sagaparts.js', 'life/sagaskin.js']);
  assert.deepEqual(loads('/sagabumper.js'), ['life/sagaskin.js', 'life/sagatail.js']);
  assert.deepEqual(loads('/sagalamps.js'), ['life/movingcar.js', 'life/sagaskin.js']);
  assert.deepEqual(loads('/sagatail.js'), ['life/sagalamps.js', 'life/sagaskin.js']);
  assert.deepEqual(loads('/sagasides.js'), ['life/sagaskin.js']);
  for (const name of ['/sagadash.js', '/sagaconsole.js', '/sagadoors.js']) assert.deepEqual(loads(name), ['life/sagacabin.js']);
  assert.deepEqual(loads('/sagaseats.js'), ['life/sagacabin.js', 'life/sagadriver.js', 'life/sagalight.js']);
  for (const name of ['/saga-seat.js', '/saga-bench.js']) assert.deepEqual(loads(name), ['life/sagaseats.js']);
  assert.deepEqual(loads('/sagadriver.js'), ['life/sagacabin.js']);
  assert.deepEqual(loads('/saga-driver.js'), ['life/sagadriver.js']);
  // Their tools, their light and their paint
  const own = ['bonnet', 'boot', 'bumper', 'cabin', 'console', 'dash', 'doors', 'driver', 'engine', 'lamps', 'parts', 'seats', 'sides', 'skin', 'tail'].map((what) => `life/saga${what}.js`), others = (name) => loads(name).filter((f) => !own.includes(f));
  assert.deepEqual(['/shaping.js', '/sagalight.js'].flatMap(others), []);
  assert.deepEqual(others('/cabinpaint.js'), ['life/movingcar.js']);
  assert.deepEqual(loads('/carparts.js'), ['life/apart.js', 'life/carmoves.js', 'life/movingcar.js']);
  assert.deepEqual(['/movingcar.js', '/carmotion.js', '/apart.js'].flatMap(loads), [], 'a Saga whose parts move has 25 times the triangles of the one in the jams: think of weak devices first');
});
