// Behind the steering wheel of the first Proton Saga whose parts move: the cover of its column with both levers and the lock, src/life/sagacolumn.js. The numbers come from photos of a car of 1990.
// This says that the wheel turns without touching what stands behind it, that the levers stay in their slots on all their ways, and that nothing of the dashboard runs through the cover.
// Run: node --test tests/sagacolumn.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BONE, LOOSE, movingShape } from '../src/life/carparts.js';
import { AXES, HUB, LEVER, LEVERS, LOCK, PIVOTS, SIZE, STALK, TILT, WIPE, behind, leversOf } from '../src/life/sagalevers.js';
import { close, dot, first, parts } from './carlook.js';

const { triangles } = parts(movingShape({ id: 'saga' })), leverOf = (t) => t.corners[0].lever, hex = (t) => t.corners[0].hex;
const COVER = new Set([0x434140, 0x363331]), cover = triangles.filter((t) => t.part === LOOSE.dash && COVER.has(hex(t)) && !leverOf(t)), ofLever = (lever) => triangles.filter((t) => leverOf(t) === lever), places = (list) => list.flatMap((t) => t.corners.map((c) => c.at));
// A place told from the middle of the rim: behind it, to the right, up. The cover, the lock and the levers have their own numbers, see behind()
const UP = [Math.sin(TILT), Math.cos(TILT), 0], told = (p, from = HUB) => { const q = p.map((v, k) => v - from[k]); return [dot(q, AXES.column) / SIZE, q[2] / SIZE, dot(q, UP) / SIZE]; }, own = (p) => told(p, behind(0, 0, 0));
const REST = { kmh: 0, revs: 0, fuel: 0, heat: 0, far: 0, trip: 0, push: 0, gate: 0, hand: 1, clutch: 0, stop: 0, gas: 0, stalk: 0, sweep: 0, key: 0, lamps: 0 };
const turned = (change, lever, p, pivot) => { const [x, y, z, w] = leversOf({ ...REST, ...change }, new Float64Array(LEVERS * 4)).subarray(lever * 4 - 4, lever * 4), v = p.map((q, k) => q - pivot[k]), c = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]]; return [y * c[2] - z * c[1], z * c[0] - x * c[2], x * c[1] - y * c[0]].map((q, k) => pivot[k] + v[k] + 2 * q); };

test('the wheel turns, and nothing behind it touches it', () => {
  // How far back the wheel comes at each distance from its middle, whichever way it is turned
  const STEP = 0.004, back = [];
  for (const p of places(triangles.filter((t) => t.part === BONE.steering))) { const [far, u, v] = told(p), i = Math.floor(Math.hypot(u, v) / STEP); back[i] = Math.max(back[i] ?? -1, far); }
  const ways = [[cover, [[]], null], ...[[LEVER.stalk, [{}, { stalk: 1 }, { stalk: -1 }], PIVOTS.stalk], [LEVER.lamps, [{}, { stalk: 1, lamps: 2 }, { stalk: -1 }], PIVOTS.stalk], [LEVER.wiper, [{}, { sweep: 1 }], PIVOTS.wiper]].map(([lever, list, at]) => [ofLever(lever), list, at, lever])];
  for (const [list, changes, at, lever] of ways) {
    assert.ok(list.length > 100, `${list.length} pieces of ${lever ?? 'the cover'}`);
    for (const p of places(list)) for (const change of changes) {
      const [far, u, v] = told(lever ? turned(change, lever, p, at) : p), i = Math.floor(Math.hypot(u, v) / STEP);
      if (!lever && Math.hypot(u, v) < 0.057) continue; // the hub of the wheel goes into the collar
      const wheel = Math.max(back[i - 1] ?? -1, back[i] ?? -1, back[i + 1] ?? -1);
      assert.ok(far - wheel > 0.004, `${lever ? `lever ${lever}` : 'the cover'} comes to ${((far - wheel) * 1000).toFixed(1)} mm from the wheel at ${[u, v].map((q) => q.toFixed(3))}`);
    }
  }
});

test('both levers come out of the cover through their slots, on all their ways', () => {
  // The slots as they are on the photos: 9 to 11 cm behind the rim, 28 mm high
  for (const [lever, s, line, changes] of [[LEVER.stalk, 1, STALK, [{}, { stalk: 1 }, { stalk: -1 }]], [LEVER.wiper, -1, WIPE, [{}, { sweep: 1 }]]]) {
    const pivot = s > 0 ? PIVOTS.stalk : PIVOTS.wiper, tip = own(line.at(-1)), side = Math.max(...places(cover).map((p) => own(p)).filter(([far, , v]) => far > 0.087 && far < 0.108 && v > -0.02 && v < 0.016).map(([, u]) => u * s));
    assert.ok(tip[1] * s > side + 0.08, `lever ${lever} ends ${tip[1]} beside the middle, the cover at ${side}`);
    let seen = 0;
    for (const t of ofLever(lever)) for (let i = 0; i < 3; i++) for (const change of changes) {
      // Where an edge of the lever goes through the side of the cover
      const [a, b] = [t.corners[i].at, t.corners[(i + 1) % 3].at].map((p) => own(turned(change, lever, p, pivot))), [x, y] = [a[1] * s - side, b[1] * s - side];
      if (x > 0 === y > 0) continue;
      const k = x / (x - y), [far, , v] = a.map((q, j) => q + (b[j] - q) * k);
      seen++;
      assert.ok(far > 0.0868 && far < 0.1086 && v > -0.0164 && v < 0.0124, `lever ${lever} meets the cover at ${[far, v].map((q) => q.toFixed(4))}`);
    }
    assert.ok(seen > 20, `${seen} places of lever ${lever} in the slot`);
  }
});

test('the lock looks at the driver, and the cover ends in the dark below the instruments', () => {
  const [far, u, v] = own(LOCK);
  [far, u, v].forEach((q, i) => close(q, [0.1625, 0.0897, -0.0316][i], 1e-9, 'place of the lock'));
  assert.ok(AXES.key[0] < -0.7 && AXES.key[2] > 0.3, 'to the back and to the right');
  // From a finger in front of the lock one meets the key first
  const eye = LOCK.map((q, k) => q + AXES.key[k] * 0.12), met = first({ triangles: triangles.filter((t) => t.part !== BONE.driver) }, eye, AXES.key.map((q) => -q));
  assert.equal(leverOf(met.piece), LEVER.key);
  // Nothing of the padding or of the panels stands in the cover: seen from its line outwards, the cover itself comes first
  const others = { triangles: triangles.filter((t) => t.part === LOOSE.dash && !COVER.has(hex(t)) && !leverOf(t)) }, shells = { triangles: cover };
  let asked = 0;
  for (const d of [0.05, 0.07, 0.12, 0.15, 0.18]) for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2, way = [UP[0] * Math.sin(t), UP[1] * Math.sin(t), Math.cos(t)], from = behind(d, 0, 0), shell = first(shells, from, way), other = first(others, from, way);
    if (!shell || shell.away > 0.12) continue;
    asked++;
    if (other && other.away < shell.away - 0.004) assert.ok(d < 0.13 && Math.abs(Math.cos(t)) > 0.8, `something at ${(other.away * 1000).toFixed(0)} mm, the cover at ${(shell.away * 1000).toFixed(0)} mm: ${d} behind the rim, ${(t * 57.3).toFixed(0)} degrees, hex ${hex(other.piece).toString(16)}`); // the dark of the slots
  }
  assert.ok(asked > 80, `${asked} ways out`);
});
