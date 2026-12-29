// What one only sees on the first Proton Saga with a door, the bonnet or the boot open: src/life/sagaparts.js. Nobody measured the real ones, so this cannot say whether it looks like them.
// It says that everything looks outwards, that nothing sticks through the bonnet, and that what one looks for is there.
// Run: node --test tests/sagaparts.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { BONE, movingShape } from '../src/life/carparts.js';
import { MODELS } from '../src/life/carshapes.js';
import { close, dot, first, parts } from './carlook.js';

const { triangles } = parts(movingShape({ id: 'saga' })), of = (wanted) => ({ triangles: triangles.filter(wanted) }), body = of((t) => t.part === BONE.body);
const METAL = 41, BLACK = 42, CLOTH = 43, PAINTED = 39; // surfaces by their numbers in carshapes.js: metal, vinyl and rubber, cloth and carpet, painted sheet without a shine

test('every piece looks where its corners say', () => {
  const wrong = triangles.filter((t) => Math.hypot(...t.n) > 1e-8 && t.corners.reduce((sum, c) => sum + dot(t.n, c.dir), 0) <= 0);
  assert.deepEqual(wrong.map((t) => `${t.what} at ${t.a}`), []);
});

test('the light linings end hidden behind the paint and the seals of the doors', () => {
  // With an open door one looks at these rims. A lining that ends on the same line, or comes through, is a row of light dots there.
  const LIGHT = [0xa79f8e, 0xb9b1a0], SEAL = 0x101113, PAINT = 20, wrong = new Map();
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
  assert.deepEqual([...wrong].map(([what, n]) => `${what}: ${n} places`), []);
});

test('nothing in the engine bay touches the shut bonnet', () => {
  // From every corner of what lies there straight up to the inner side of the bonnet
  const bonnet = of((t) => t.part === BONE.bonnet), seen = new Set(), tight = [];
  for (const { at: [x, y, z] } of body.triangles.flatMap((t) => t.corners)) {
    const key = [x, y, z].map((v) => v.toFixed(3)).join(' ');
    if (seen.has(key) || x < 1.045 || x > 1.9 || Math.abs(z) > 0.62 || y < 0.5) continue;
    seen.add(key);
    const over = first(bonnet, [x, 0, z], [0, 1, 0]);
    if (over && over.away - y < 0.01) tight.push(`${key}: ${((over.away - y) * 1000).toFixed(1)} mm`);
  }
  assert.ok(seen.size > 2000, `only ${seen.size} places`);
  assert.deepEqual(tight, []);
});

test('with the bonnet and the boot open one finds everything at its place', () => {
  // Seen from above: x, z, and how high it is there. The right of the car is the side of the driver.
  const PLACES = [
    ['the round air cleaner', 1.158, 0.17, 0.788, METAL], ['the cover of the valves', 1.34, 0.05, 0.738, METAL], ['the cap for the oil', 1.348, 0.232, 0.761, BLACK], ['the distributor', 1.335, -0.22, 0.697, BLACK],
    ['the shield over the exhaust', 1.52, 0, 0.616, METAL], ['the alternator', 1.545, 0.26, 0.581, METAL], ['the gearbox', 1.33, -0.3, 0.534, METAL], ['the coil', 1.05, -0.53, 0.749, METAL],
    ['the battery', 1.7, -0.36, 0.652, BLACK], ['the cap of the radiator', 1.87, 0.17, 0.673, METAL], ['the bottle for the windscreen', 1.685, 0.375, 0.636, BLACK], ['the bottle of the brake', 1.06, 0.375, 0.776, BLACK],
    ['the spring on the right', 1.262, 0.58, 0.742, PAINTED], ['the spring on the left', 1.262, -0.58, 0.742, PAINTED], ['the mat in the boot', -1.7, 0, 0.46, CLOTH], ['the eye of the lock', -1.985, 0, 0.858, METAL],
  ];
  for (const [what, x, z, y, kind] of PLACES) {
    const hit = first(body, [x, 2, z], [0, -1, 0]);
    assert.equal(hit?.piece.corners[0].kind, kind, what);
    close(2 - hit.away, y, 0.004, what);
  }
});

test('the driver sees both dials through the steering wheel', () => {
  const { x, y, z } = MODELS.saga.eye, others = of((t) => t.part !== BONE.driver), wrong = [];
  for (const side of [-1, 1]) for (const [u, v] of [[0, 0.03], [0.03, 0.01], [-0.03, 0.01], [0, -0.02]]) {
    const at = [0.6175 - v * 0.11, 0.845 + v, z + side * 0.079 + u], hit = first(others, [x, y, z], [at[0] - x, at[1] - y, at[2] - z]);
    if (Math.abs(hit.away - 1) > 0.02) wrong.push(`${side < 0 ? 'left' : 'right'} ${u} ${v}: ${hit.what} after ${hit.away.toFixed(2)} of the way`);
  }
  assert.deepEqual(wrong, []);
});

test('the city does not load it: only the form whose parts move does', () => {
  const folder = new URL('../src/', import.meta.url), files = fs.readdirSync(folder, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => f.replaceAll('\\', '/'));
  const loads = (name) => files.filter((f) => new RegExp(`(from|import\\()\\s*'[^']*${name}'`).test(fs.readFileSync(new URL(f, folder), 'utf8'))).sort();
  assert.deepEqual(loads('/sagaparts.js'), ['life/carparts.js']);
  assert.deepEqual(loads('/carparts.js'), ['life/carmoves.js', 'life/movingcar.js']);
  assert.deepEqual([...loads('/movingcar.js'), ...loads('/carmotion.js')], [], 'a Saga whose parts move has more than twice the triangles of the one in the jams: think of weak devices first');
});
