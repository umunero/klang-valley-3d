// What one only sees on the first Proton Saga with a door, the bonnet or the boot open: src/life/sagaparts.js, sagaengine.js, sagacabin.js and what that loads. Whether it looks like the real one, only a photo beside it can tell.
// This says that everything looks outwards, that nothing sticks through the bonnet, and that what one looks for is there.
// Run: node --test tests/sagaparts.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { BONE, BONES, LOOSE, movingShape } from '../src/life/carparts.js';
import { MODELS } from '../src/life/carshapes.js';
import { DIALS, dialAt } from '../src/life/sagadash.js';
import { close, dot, first, parts } from './carlook.js';

const { triangles } = parts(movingShape({ id: 'saga' })), of = (wanted) => ({ triangles: triangles.filter(wanted) }), body = of((t) => t.part === BONE.body || t.part >= BONES), NAMES = Object.fromEntries(Object.entries(LOOSE).map(([name, part]) => [part, name])); // body: with all that can be taken out of it
const METAL = 41, BLACK = 42, CLOTH = 43, PAINTED = 50, ROUGH = 51; // surfaces by their numbers in carshapes.js and cabinpaint.js: metal, vinyl and rubber, cloth and carpet, paint with a shine, metal as it comes out of the mould

test('every piece looks where its corners say', () => {
  const wrong = triangles.filter((t) => Math.hypot(...t.n) > 1e-8 && t.corners.reduce((sum, c) => sum + dot(t.n, c.dir), 0) <= 0);
  assert.deepEqual(wrong.map((t) => `${t.what} at ${t.a}`), []);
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
    ['the mat in the boot', -1.7, 0, 0.46, CLOTH], ['the eye of the lock', -1.985, 0, 0.858, METAL],
  ];
  for (const [what, x, z, y, kind] of PLACES) {
    const hit = first(body, [x, 2, z], [0, -1, 0]);
    assert.equal(hit?.piece.corners[0].kind, kind, what);
    close(2 - hit.away, y, 0.004, what);
  }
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
  assert.deepEqual(loads('/sagaskin.js'), ['life/sagaparts.js']);
  for (const name of ['/sagadash.js', '/sagaconsole.js', '/sagadoors.js']) assert.deepEqual(loads(name), ['life/sagacabin.js']);
  assert.deepEqual(loads('/sagaseats.js'), ['life/sagacabin.js', 'life/sagalight.js']);
  for (const name of ['/saga-seat.js', '/saga-bench.js']) assert.deepEqual(loads(name), ['life/sagaseats.js']);
  // Their tools, their light and their paint
  const own = ['cabin', 'console', 'dash', 'doors', 'engine', 'parts', 'seats', 'skin'].map((what) => `life/saga${what}.js`), others = (name) => loads(name).filter((f) => !own.includes(f));
  assert.deepEqual(['/shaping.js', '/sagalight.js'].flatMap(others), []);
  assert.deepEqual(others('/cabinpaint.js'), ['life/movingcar.js']);
  assert.deepEqual(loads('/carparts.js'), ['life/apart.js', 'life/carmoves.js', 'life/movingcar.js']);
  assert.deepEqual(['/movingcar.js', '/carmotion.js', '/apart.js'].flatMap(loads), [], 'a Saga whose parts move has 25 times the triangles of the one in the jams: think of weak devices first');
});
