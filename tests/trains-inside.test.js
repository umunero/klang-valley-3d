// The inside of the trains, as somebody sees it who walks along the aisle: no holes, nothing that ends in the air, nothing twice in one place.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { CEIL, DECK, LOOKS, buildCar, familyOf, holdsOf, kindsOf, seatsOf, waysOf } from '../src/transit/cars.js';
import { DOORWAYS, Network } from '../src/transit/network.js';

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
const kinds = new Map(); // every kind of train with one of its lines
for (const line of network.lines) for (const kind of kindsOf((line.family = familyOf(line.id)))) if (!kinds.has(kind)) kinds.set(kind, line);
const cars = [...kinds].flatMap(([kind, line]) => [false, true].map((end) => ({ kind, line, end, look: LOOKS[kind], name: `${kind}, ${end ? 'end' : 'middle'} car` })));
const make = ({ line, end, look }, plain = false) => buildCar({ len: line.carLen, width: line.width, doors: DOORWAYS[line.id], look, end, plain });

// ---------- what an eye sees ----------

const N = 150, NEAR = 0.04; // a picture of N x N, 90 degrees wide

// Draws triangles as somebody at `eye` sees them who looks along `f`, with `r` to the right. what: for every pixel 0: nothing, 1: the front of a surface, 2: its
// back, which is not drawn on the screen, so there one looks through it, 3: a window.
function draw({ pos, idx }, eye, f, r, depth, what, window = false) {
  const cam = (i) => { const x = pos[i * 3] - eye[0], y = pos[i * 3 + 1] - eye[1], z = pos[i * 3 + 2] - eye[2]; return [x * r[0] + z * r[2], y, x * f[0] + z * f[2]]; };
  for (let t = 0; t < idx.length; t += 3) {
    let all = [cam(idx[t]), cam(idx[t + 1]), cam(idx[t + 2])];
    if (all.every((p) => p[2] < NEAR)) continue;
    const [a, b, c] = all, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const front = window || (u[1] * v[2] - u[2] * v[1]) * a[0] + (u[2] * v[0] - u[0] * v[2]) * a[1] + (u[0] * v[1] - u[1] * v[0]) * a[2] > 0; // (r, up, f) is a left hand
    if (all.some((p) => p[2] < NEAR)) {
      const cut = [];
      all.forEach((p, i) => {
        const q = all[(i + 1) % all.length], k = (NEAR - p[2]) / (q[2] - p[2]);
        if (p[2] >= NEAR) cut.push(p);
        if (p[2] >= NEAR !== q[2] >= NEAR) cut.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, NEAR]);
      });
      all = cut;
    }
    const s = all.map(([x, y, z]) => [((x / z + 1) * N) / 2, ((1 - y / z) * N) / 2, 1 / z]);
    for (let k = 1; k + 1 < s.length; k++) {
      const [p, q, w] = [s[0], s[k], s[k + 1]], area = (q[0] - p[0]) * (w[1] - p[1]) - (q[1] - p[1]) * (w[0] - p[0]);
      if (Math.abs(area) < 1e-9) continue;
      const lo = (i) => Math.max(0, Math.ceil(Math.min(p[i], q[i], w[i]) - 0.5)), hi = (i) => Math.min(N - 1, Math.floor(Math.max(p[i], q[i], w[i]) - 0.5));
      const [x0, x1, y0, y1] = [lo(0), hi(0), lo(1), hi(1)];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const e0 = ((q[0] - p[0]) * (y + 0.5 - p[1]) - (q[1] - p[1]) * (x + 0.5 - p[0])) / area, e1 = ((w[0] - q[0]) * (y + 0.5 - q[1]) - (w[1] - q[1]) * (x + 0.5 - q[0])) / area, e2 = 1 - e0 - e1;
        if (e0 < 0 || e1 < 0 || e2 < 0) continue;
        const d = e1 * p[2] + e2 * q[2] + e0 * w[2], i = y * N + x;
        if (d > depth[i] * (1 + 1e-6)) [depth[i], what[i]] = [d, window ? 3 : front ? 1 : 2];
        else if (front && what[i] === 2 && d > depth[i] * (1 - 1e-6)) what[i] = 1; // a band with a front on both sides
      }
    }
  }
}

// Where the world outside or the next car begins: the windows, and a pane over each way into the next car and over the window at the front.
function windows({ line, end, look }, glass) {
  const pos = [...glass.pos], X = line.carLen / 2 - 0.16, { half = 0.68, high = 2 } = look.room.gate, side = line.width / 2 - 0.135;
  const idx = []; // of the glass only what is in the sides of the car
  for (let t = 0; t < glass.idx.length; t += 3) if ([0, 1, 2].every((k) => Math.abs(pos[glass.idx[t + k] * 3 + 2]) > side)) idx.push(glass.idx[t], glass.idx[t + 1], glass.idx[t + 2]);
  const lid = (x, z0, z1, y0, y1) => { const n = pos.length / 3; pos.push(x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  lid(-X - 0.2, -half - 0.05, half + 0.05, DECK - 0.05, DECK + high + 0.05);
  const { cx, cy, w, h } = look.face.open;
  if (end) lid(line.carLen / 2 - look.nose + 0.1, cx - w - 0.05, cx + w + 0.05, cy - h - 0.05, cy + h + 0.05);
  else lid(X + 0.2, -half - 0.05, half + 0.05, DECK - 0.05, DECK + high + 0.05);
  return { pos, idx };
}

const WAYS = [[[1, 0, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, -1]], [[0, 0, 1], [-1, 0, 0]], [[0, 0, -1], [1, 0, 0]]];

// How many of a million pixels show the back of something, and how many nothing at all, from some places in the aisle.
function faults(car, plain) {
  const { solid, glass } = make(car, plain), panes = windows(car, glass), { line, end, look } = car, wall = line.carLen / 2 - (end ? look.nose : 0.16);
  let [backs, holes, all] = [0, 0, 0];
  for (const x of [-line.carLen / 2 + 0.9, -line.carLen / 6 + 0.35, 0.45, wall - 0.75]) for (const y of [DECK + 1.25, DECK + 1.75]) for (const [f, r] of WAYS) {
    const depth = new Float64Array(N * N), what = new Uint8Array(N * N), eye = [x, y, 0.27];
    draw(solid, eye, f, r, depth, what);
    if (depth.some((d) => d > 1 / 0.1)) continue; // right beside something: the eye is in it
    draw(panes, eye, f, r, depth, what, true);
    for (const w of what) { all++; if (w === 2) backs++; if (!w) holes++; }
  }
  return [backs, holes].map((n) => Math.round((n / all) * 1e6));
}

test('from the aisle one sees no holes, and nothing from behind', (t) => {
  for (const car of cars) {
    const [backs, holes] = faults(car, false);
    t.diagnostic(`${car.name}: ${backs} of a million places show the back of something, ${holes} nothing`);
    assert.ok(backs < 300, `${car.name}: ${backs} of a million places show the back of something`);
    assert.equal(holes, 0, car.name);
  }
});

// ---------- what stands and hangs there ----------

// Where the edges of all triangles go through a plane: axis 0 is x, 1 is y. Gives pairs of the two other numbers, [y, z, ...] or [x, z, ...].
function cut({ pos, idx }, axis, at) {
  const out = [], other = [0, 1, 2].filter((k) => k !== axis);
  for (let t = 0; t < idx.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const i = idx[t + e] * 3, j = idx[t + ((e + 1) % 3)] * 3, p = pos[i + axis] - at, q = pos[j + axis] - at;
      if (p > 0 !== q > 0) for (const k of other) out.push(pos[i + k] + ((pos[j + k] - pos[i + k]) * p) / (p - q));
    }
  }
  return out;
}
const near = (list, a, b, r) => { for (let i = 0; i < list.length; i += 2) if (Math.hypot(list[i] - a, list[i + 1] - b) < r) return true; return false; };
const HEIGHTS = [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.45]; // over the floor, up to the head of the avatar, see RATIO in avatar-dress.js

test('nobody walks through anything: in the aisle there is nothing but the poles that the player goes round', () => {
  for (const car of cars) {
    const { line, end, look, name } = car, { solid, glass } = make(car), { side, tight, narrow, poles, clear } = waysOf(line, end, look), body = 0.18, x1 = line.carLen / 2 - (end ? look.nose + 0.45 : 0.7);
    for (const high of HEIGHTS) {
      for (const shape of [solid, glass]) {
        const at = cut(shape, 1, DECK + high);
        for (let i = 0; i < at.length; i += 2) {
          const [x, z] = [at[i], at[i + 1]], free = (narrow.some(([a, b]) => x > a && x < b) ? tight : side) + body;
          if (x < -line.carLen / 2 + 0.7 || x > x1 || Math.abs(z) >= free) continue;
          const pole = poles.find((p) => Math.hypot(x - p, z) < clear - body + 0.02);
          assert.ok(pole !== undefined, `${name}: something ${high} m over the floor at ${x.toFixed(2)}, ${z.toFixed(2)}`);
        }
      }
    }
    // Between a pole and the benches there is room for somebody.
    if (poles.length) assert.ok(side >= clear, `${name}: ${(side - clear).toFixed(2)} m to spare beside a pole`);
  }
});

test('no pole ends in the air or stands beside another, and every strap hangs from a rail', () => {
  for (const car of cars) {
    const { line, end, look, name } = car, { solid } = make(car), { straps, high, rail, poles, middle } = holdsOf(line, end, look);
    const at = Array.from({ length: 21 }, (_, i) => cut(solid, 1, DECK + 0.05 + (i * (CEIL - DECK - 0.1)) / 20));
    for (const x of middle) for (const [i, points] of at.entries()) assert.ok(near(points, x, 0, 0.3), `${name}: the pole in the aisle at ${x.toFixed(2)} has a gap ${(0.05 + (i * (CEIL - DECK - 0.1)) / 20).toFixed(2)} m over the floor`);
    for (let i = 0; i < poles.length; i += 2) {
      for (const [k, points] of at.entries()) if (k >= 7 && k <= 14) assert.ok(near(points, poles[i], poles[i + 1], 0.2), `${name}: the pole at ${poles[i].toFixed(2)}, ${poles[i + 1].toFixed(2)} has a gap at height ${k}`);
      for (let j = 0; j < i; j += 2) assert.ok(Math.hypot(poles[i] - poles[j], poles[i + 1] - poles[j + 1]) > 0.35, `${name}: two poles beside each other at ${poles[i].toFixed(2)}, ${poles[i + 1].toFixed(2)}`);
    }
    straps.forEach((x, i) => {
      const points = cut(solid, 0, x + 0.02); // beside the strap itself
      for (const z of [-rail, rail]) assert.ok(near(points, DECK + 1.87, z, 0.03), `${name}: no rail over the strap at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      if (i) assert.ok(x - straps[i - 1] > 0.25, `${name}: two straps in one place`);
      assert.ok(high > 1.5 && high < 1.75, 'where a hand gets to');
    });
  }
});

test('nobody sits in a pole: between a seat and the next pole there is room for the shoulders', () => {
  for (const { line, end, look, name } of cars) {
    const { poles } = holdsOf(line, end, look);
    for (const seat of seatsOf(line, end, look)) for (let i = 0; i < poles.length; i += 2) assert.ok(Math.hypot(seat.x - poles[i], seat.z - poles[i + 1]) > 0.27, `${name}: the seat at ${seat.x.toFixed(2)}, ${seat.z.toFixed(2)} and the pole at ${poles[i].toFixed(2)}, ${poles[i + 1].toFixed(2)}`);
  }
});

test('nothing sticks out through the walls, the floor or the roof', () => {
  for (const car of cars) {
    const { line, look, name } = car, { solid } = make(car), W = line.width / 2;
    let [wide, tall, deep] = [0, 0, 9];
    for (let i = 0; i < solid.pos.length; i += 3) [wide, tall, deep] = [Math.max(wide, Math.abs(solid.pos[i + 2])), Math.max(tall, solid.pos[i + 1]), Math.min(deep, solid.pos[i + 1])];
    assert.ok(wide <= W + 0.05, `${name}: ${wide.toFixed(3)} m from the middle, the car is ${W} m`);
    assert.ok(tall <= (look.high ?? 3.72) + 0.2 && deep >= (look.low ?? 0.05) - 0.05, `${name}: from ${deep.toFixed(2)} to ${tall.toFixed(2)} m`);
  }
});
