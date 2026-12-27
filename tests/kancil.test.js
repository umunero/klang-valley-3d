// The Perodua Kancil of 1994 to 1997: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height and wheelbase are those of Perodua. All other places were measured on photos of real cars, see docs/handover/kancil.md.
// Run: node --test tests/kancil.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { LEVELS } from '../src/core/settings.js';
import { MODELS, MODEL_IDS, carShape } from '../src/life/carshapes.js';
import { Fleet, carShapes } from '../src/life/fleet.js';

const DISTANCES = ['near', 'middle', 'far'];
// The surfaces by their numbers in carshapes.js. Paint counts as body only where it takes the colour of the car.
const SURFACE = { 9: 'window', 20: 'paint', 21: 'head lamp', 22: 'red lamp', 23: 'red lamp', 24: 'amber', 25: 'amber', 26: 'plate', 27: 'dark', 28: 'tyre', 29: 'metal', 30: 'black', 31: 'inside' };
const WINDOW = 0x222c34; // the dark colour of a window that one cannot look through
const BRAKE = 23, LEFT = 24, RIGHT = 25, PLATE = 26; // lamps and plates by their numbers
const WHEELS = { rear: 1, front: 2 }, STEERING = 3, DRIVER = 4; // the parts of a shape that move, and the driver

function surface({ info, paint }, i) {
  const what = SURFACE[info[i * 4]] ?? 'other';
  if (what === 'paint' && info[i * 4 + 3] > 0) return 'body';
  if (what === 'dark') return ((paint[i * 4] << 16) | (paint[i * 4 + 1] << 8) | paint[i * 4 + 2]) === WINDOW ? 'window' : 'black';
  return what;
}

const kept = new Map();
// Everything about one shape: its points and its triangles, each with its surface.
function look(lod, id = 'kancil') {
  assert.ok(MODEL_IDS.includes(id), `there is no ${id} among the vehicles`);
  const key = `${id}${lod}`;
  if (!kept.has(key)) {
    const shape = carShape({ id, lod }), points = [], triangles = [];
    for (const list of [shape.solid, shape.glass]) {
      if (!list) continue;
      const from = points.length;
      for (let i = 0; i < list.pos.length / 3; i++) {
        points.push({
          at: list.pos.slice(i * 3, i * 3 + 3), dir: list.dir.slice(i * 4, i * 4 + 3), uv: list.uv.slice(i * 2, i * 2 + 2),
          what: surface(list, i), kind: list.info[i * 4], part: list.more[i * 4 + 3], pivot: list.more.slice(i * 4, i * 4 + 3),
        });
      }
      for (let i = 0; i < list.idx.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => points[from + list.idx[i + k]]), u = b.at.map((v, k) => v - a.at[k]), w = c.at.map((v, k) => v - a.at[k]);
        triangles.push({ a: a.at, u, w, n: cross(u, w), corners: [a, b, c], what: a.what, part: a.part });
      }
    }
    kept.set(key, { points, triangles });
  }
  return kept.get(key);
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const EDGE = 1e-7; // the edge of a triangle belongs to it
const GRID = [0.0613, 0.0457]; // metres between the rays that look for gaps
// The first triangle on the way from a place in a direction. outside: does it look at whoever comes this way? u: its first number for the paint there.
function first({ triangles }, from, way, all = () => true) {
  let best = null, near = Infinity, u = 0;
  for (const t of triangles) {
    const p = cross(way, t.w), det = dot(t.u, p);
    if (Math.abs(det) < 1e-12) continue;
    const s = [from[0] - t.a[0], from[1] - t.a[1], from[2] - t.a[2]], a = dot(s, p) / det;
    if (a < -EDGE || a > 1 + EDGE) continue;
    const q = cross(s, t.u), b = dot(way, q) / det;
    if (b < -EDGE || a + b > 1 + EDGE) continue;
    const d = dot(t.w, q) / det;
    if (d > 1e-6 && d < near && all(t)) [near, best, u] = [d, t, t.corners[0].uv[0] * (1 - a - b) + t.corners[1].uv[0] * a + t.corners[2].uv[0] * b];
  }
  return best && { what: best.what, piece: best, outside: dot(best.n, way) < 0, away: near, u };
}

// Straight at the car from one side. The two numbers are x and y from the sides, z and y from the front and back, x and z from the top.
const FROM = {
  right: (x, y) => [[x, y, 6], [0, 0, -1]], left: (x, y) => [[x, y, -6], [0, 0, 1]],
  front: (z, y) => [[6, y, z], [-1, 0, 0]], back: (z, y) => [[-6, y, z], [1, 0, 0]], top: (x, z) => [[x, 6, z], [0, -1, 0]],
};
const sees = (shape, side, a, b) => first(shape, ...FROM[side](a, b))?.what ?? 'nothing';

function box(points) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const { at } of points) for (let k = 0; k < 3; k++) [low[k], high[k]] = [Math.min(low[k], at[k]), Math.max(high[k], at[k])];
  return { low, high };
}
const close = (is, should, room, what) => assert.ok(Math.abs(is - should) <= room, `${what}: ${is.toFixed(3)}, but it should be ${should} (within ${room})`);

test('it is as long, wide and high as the real one', () => {
  for (const [lod, room] of [[0, 0.006], [1, 0.012], [2, 0.03]]) {
    const { low, high } = box(look(lod).points.filter((p) => p.what === 'body'));
    close(high[0], 3.365 / 2, room, `${DISTANCES[lod]}: the front end`);
    close(low[0], -3.365 / 2, room, `${DISTANCES[lod]}: the back end`);
    close(high[2] - low[2], 1.405, room * 2, `${DISTANCES[lod]}: the width`);
    close(high[1], 1.415, room, `${DISTANCES[lod]}: the height`);
  }
  // What the traffic and the parking believe
  const { length, width, height } = MODELS.kancil;
  assert.deepEqual([length, width], [3.365, 1.405]);
  close(height, 1.415, 0.02, 'the height in the list');
});

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => {
  for (const lod of [0, 1, 2]) {
    const { points } = look(lod), wheels = new Map();
    for (const p of points) {
      if (p.part !== WHEELS.rear && p.part !== WHEELS.front) continue;
      const key = p.pivot.map((v) => v.toFixed(3)).join(' '), r = Math.hypot(p.at[0] - p.pivot[0], p.at[1] - p.pivot[1]);
      if (!wheels.has(key) || wheels.get(key).at(-1) < r) wheels.set(key, [p.part, ...p.pivot, r]);
    }
    assert.equal(wheels.size, 4);
    for (const [part, x, y, z, r] of wheels.values()) {
      close(r, 0.261, 0.012, `${DISTANCES[lod]}: the size of a wheel`);
      close(x, part === WHEELS.front ? 1.07 : -1.21, 0.012, `${DISTANCES[lod]}: a wheel`);
      close(y, 0.261, 0.004, `${DISTANCES[lod]}: the middle of a wheel`); // 155/70 R12
      close(Math.abs(z), 0.6, lod < 2 ? 0.02 : 0.05, `${DISTANCES[lod]}: a wheel from the middle`);
    }
    if (lod === 0) close(Math.min(...points.map((p) => p.at[1])), 0, 0.006, 'the lowest point'); // a wheel has corners
  }
  const { front, rear, wheelbase, radius } = MODELS.kancil;
  assert.deepEqual([front, rear, wheelbase, radius], [1.07, -1.21, 2.28, 0.261]);
});

// Where one looks from, the place, what is there, and the last distance at which it is still drawn: 0 near, 1 middle, 2 far.
// 'side' means both sides. From the front and the back the same is seen left and right of the middle.
const PLACES = [
  // The windows of the doors. The frames have the colour of the car, not black as on newer cars, and the last window leans.
  ['side', 0.1, 1.1, 'window', 2], ['side', 0.4, 0.94, 'window', 1], ['side', -0.15, 0.95, 'window', 1], ['side', -0.6, 1.1, 'window', 2], ['side', -0.4, 0.95, 'window', 1], ['side', -1.05, 0.95, 'window', 0],
  ['side', -0.28, 1.1, 'body', 1], ['side', -0.6, 1.325, 'body', 1], ['side', -1.1, 1.25, 'body', 1], ['side', -1.25, 1, 'body', 2],
  ['side', -0.87, 1.1, 'black', 0], // the thin upright in the last window
  ['side', 0.58, 0.92, 'black', 1], // the corner that carries the mirror
  // Doors, sills and wings, with a black strip along the doors
  ['side', -0.7, 0.8, 'body', 2], ['side', 0.4, 0.7, 'body', 2], ['side', 0.9, 0.81, 'body', 2], ['side', -0.7, 0.47, 'body', 2], ['side', -0.2, 0.275, 'body', 1],
  ['side', -0.7, 0.578, 'black', 1], ['side', 0.3, 0.578, 'black', 1], ['side', -1.0, 0.815, 'black', 0], ['side', -0.11, 0.8, 'black', 0], ['side', 0.9, 0.728, 'amber', 0],
  ['side', 1.55, 0.45, 'body', 2], ['side', -1.6, 0.45, 'body', 2], ['side', 1.07, 0.05, 'tyre', 2], ['side', -1.21, 0.05, 'tyre', 2], ['side', 1.07, 0.57, 'black', 1],
  // The tail lamps go round the corner: amber above, red below
  ['side', -1.47, 0.77, 'amber', 1], ['side', -1.48, 0.65, 'red lamp', 1],
  // The front: a narrow slot with a round badge between the lamps. The amber lamps sit in the bumper, and so does the plate.
  ['front', 0.48, 0.62, 'head lamp', 2], ['front', 0.2, 0.617, 'black', 1], ['front', 0, 0.615, 'metal', 0], ['front', 0.15, 0.568, 'body', 1],
  ['front', 0.515, 0.455, 'amber', 1], ['front', 0.403, 0.455, 'body', 0], ['front', 0.3, 0.45, 'black', 1], ['front', 0, 0.384, 'plate', 1], ['front', 0.5, 0.35, 'body', 2], ['front', 0, 0.285, 'body', 1],
  ['front', 0, 0.8, 'body', 2], ['front', 0, 1.1, 'window', 2], ['front', 0.45, 1, 'window', 1], ['front', 0.585, 1.1, 'body', 1], ['front', 0, 1.385, 'body', 2], ['front', 0.82, 0.955, 'black', 1],
  // The back: a window nearly as wide as the car, slim upright lamps with a clear one in the middle, the plate in the bumper
  ['back', 0, 1.1, 'window', 2], ['back', 0.45, 1, 'window', 1], ['back', 0.36, 1.24, 'window', 0], ['back', 0.545, 1.1, 'body', 1], ['back', 0.3, 0.75, 'body', 2],
  ['back', 0.61, 0.78, 'amber', 1], ['back', 0.53, 0.77, 'amber', 1], ['back', 0.555, 0.7, 'metal', 0], ['back', 0.57, 0.64, 'red lamp', 2], ['back', 0.57, 0.58, 'body', 0],
  ['back', 0.5, 0.45, 'body', 2], ['back', 0, 0.393, 'plate', 1], ['back', 0, 0.285, 'body', 1],
  // From above
  ['top', -0.5, 0, 'body', 2], ['top', -0.5, 0.4, 'body', 2], ['top', 1.2, 0.3, 'body', 2], ['top', 0.5, 0, 'window', 2], ['top', 0.84, 0.2, 'black', 0], ['top', -1.42, 0, 'window', 1],
];

for (const lod of [0, 1, 2]) {
  test(`what one sees at which place, ${DISTANCES[lod]}`, () => {
    const shape = look(lod), wrong = [];
    let looked = 0;
    for (const [side, a, b, what, last] of PLACES) {
      if (last < lod) continue;
      const ways = side === 'side' ? [['right', a, b], ['left', a, b]] : side === 'top' ? [[side, a, b], [side, a, -b]] : [[side, a, b], [side, -a, b]];
      for (const way of ways) {
        looked++;
        const is = sees(shape, ...way);
        if (is !== what) wrong.push(`${way.join(' ')}: ${is}, not ${what}`);
      }
    }
    assert.ok(looked > 30, `${looked} places`);
    assert.deepEqual(wrong, []);
  });
}

test('the wheels have caps with slots at the edge, no open spokes', () => {
  const shape = look(0), round = (r) => Array.from({ length: 48 }, (_, i) => sees(shape, 'right', 1.07 + Math.cos((i / 48) * Math.PI * 2) * r, 0.261 + Math.sin((i / 48) * Math.PI * 2) * r));
  assert.ok(round(0.075).every((w) => w === 'metal'), `inside: ${round(0.075)}`);
  const slots = round(0.125), dark = slots.filter((w) => w === 'black').length;
  assert.ok(dark >= 10 && dark <= 34 && slots.every((w) => w === 'black' || w === 'metal'), `${dark} of 48 at the slots are dark`);
  const holes = slots.filter((w, i) => w === 'black' && slots[(i + 47) % 48] === 'metal').length;
  assert.equal(holes, 8, 'slots');
});

test('each indicator is on its own side', () => {
  for (const lod of [0, 1]) {
    const { points } = look(lod);
    for (const [kind, side] of [[LEFT, -1], [RIGHT, 1]]) {
      const own = points.filter((p) => p.kind === kind);
      assert.ok(own.some((p) => p.at[0] > 1.4) && own.some((p) => p.at[0] < -1.4), `${DISTANCES[lod]}: front and rear`);
      assert.ok(own.every((p) => p.at[2] * side > 0), `${DISTANCES[lod]}: one of them is on the wrong side`);
    }
  }
});

test('a third brake lamp shines behind the rear window', () => {
  const lamp = look(0).points.filter((p) => p.kind === BRAKE);
  assert.ok(lamp.length > 0 && lamp.every(({ at }) => at[0] < -1.4 && at[1] > 0.88 && at[1] < 1 && Math.abs(at[2]) < 0.1), `${lamp.length} points`);
});

test('one can read the number plates from outside', () => {
  for (const lod of [0, 1]) {
    for (const [side, end] of [['front', 1], ['back', -1]]) {
      const [left, middle, right] = [end * 0.2, 0, end * -0.2].map((z) => first(look(lod), ...FROM[side](z, 0.39)));
      assert.ok([left, middle, right].every((hit) => hit?.piece.corners[0].kind === PLATE), `${DISTANCES[lod]}, ${side}: a plate`);
      assert.ok(left.u > 0 && left.u < middle.u && middle.u < right.u && right.u < 1, `${DISTANCES[lod]}, ${side}: the letters run from ${left.u.toFixed(2)} to ${right.u.toFixed(2)}`);
    }
  }
});

test('dark lines run around the doors, the bonnet and the tailgate', () => {
  const wrong = [], line = (side, a, b) => {
    const hit = first(look(0), ...FROM[side](a, b));
    return hit?.what === 'body' && hit.u < 0.0035;
  };
  // Is there a line somewhere on the next 15 cm?
  const crossed = (place) => Array.from({ length: 150 }, (_, i) => line(...place(i * 0.001))).includes(true);
  const doors = [[0.6622, 0.5], [0.657, 0.8], [-0.276, 0.7], [-0.276, 0.4], [-1.139, 0.75], [-0.9, 0.407], [0.2, 0.305], [-0.6, 0.305]];
  const smooth = [['side', 0.3, 0.7], ['side', -0.7, 0.7], ['side', 0.9, 0.8], ['side', -1.3, 0.75], ['side', 0.2, 0.28], ['top', 1.1, 0], ['back', 0, 0.75]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!line(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (line(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    if (!crossed((d) => ['top', 1.1, s * (0.5 + d)])) wrong.push(`no line beside the bonnet, ${side}`);
    for (const y of [1, 1.2]) if (!crossed((d) => [side, -1.22 - d, y])) wrong.push(`no line beside the tailgate at height ${y}, ${side}`);
  }
  if (!crossed((d) => ['front', 0, 0.6 + d])) wrong.push('no line in front of the bonnet');
  assert.deepEqual(wrong, []);
});

test('only the mirrors stand out at the sides, and they are black', () => {
  for (const lod of [0, 1]) {
    const out = look(lod).points.filter((p) => Math.abs(p.at[2]) > 0.72);
    assert.ok(out.length > 0, 'mirrors');
    assert.deepEqual([...new Set(out.map((p) => p.what))], ['black']);
    for (const { at } of out) assert.ok(at[0] > 0.4 && at[0] < 0.7 && at[1] > 0.88 && at[1] < 1.03 && Math.abs(at[2]) < 0.89, `${at}`);
  }
});

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => {
  for (const lod of [0, 1, 2]) {
    const { points, triangles } = look(lod);
    for (const p of points) {
      assert.ok(p.at.every(Number.isFinite), 'a place');
      assert.ok(p.uv.every(Number.isFinite), `${DISTANCES[lod]}: numbers for the paint of ${p.what}`);
      close(Math.hypot(...p.dir) / 127, 1, 0.05, 'a direction');
    }
    for (const t of triangles) {
      if (Math.hypot(...t.n) < 1e-8) continue;
      assert.ok(t.corners.reduce((sum, c) => sum + dot(t.n, c.dir), 0) > 0, `${DISTANCES[lod]}: ${t.what} at ${t.a} looks the wrong way`);
    }
  }
});

// Two things may show their back, because both sides are drawn: the wheels, which are open behind from the middle distance on like those of
// the other cars, and what only lies on the body, such as the glass of the lamps and, further away, the dark windows.
const lies = (shape, { a, u, w, n }, thick) => {
  const size = Math.hypot(...n), body = first(shape, a.map((v, k) => v + (u[k] + w[k]) / 3), n.map((v) => -v / size));
  return body?.outside && body.away < thick;
};
test('it has no gaps: from outside one never looks at the inner side of a wall', () => {
  for (const lod of [0, 1, 2]) {
    const shape = look(lod), gaps = [];
    let looked = 0;
    for (let turn = 0; turn < 12; turn++) {
      for (const up of [0.05, 0.4, 1]) {
        const a = (turn / 12) * Math.PI * 2 + 0.13, way = [-Math.cos(a) * Math.cos(up), -Math.sin(up), -Math.sin(a) * Math.cos(up)], side = [-Math.sin(a), 0, Math.cos(a)], high = cross(side, way);
        // Parallel rays in a grid, and for each of them the triangles that may lie on its way
        const rays = new Map(), range = (list, step) => [Math.ceil(Math.min(...list) / step - 0.01), Math.floor(Math.max(...list) / step + 0.01)];
        for (const t of shape.triangles) {
          const [i0, i1] = range(t.corners.map((c) => dot(c.at, side)), GRID[0]), [j0, j1] = range(t.corners.map((c) => dot(c.at, high)), GRID[1]);
          for (let i = i0; i <= i1; i++) {
            for (let j = j0; j <= j1; j++) {
              if (!rays.has(i * 1000 + j)) rays.set(i * 1000 + j, { i, j, triangles: [] });
              rays.get(i * 1000 + j).triangles.push(t);
            }
          }
        }
        for (const ray of rays.values()) {
          const from = way.map((v, k) => side[k] * ray.i * GRID[0] + high[k] * ray.j * GRID[1] - v * 6), hit = first(ray, from, way);
          if (!hit) continue;
          looked++;
          if (hit.outside || Object.values(WHEELS).includes(hit.piece.part) || lies(shape, hit.piece, lod === 0 ? 0.01 : 0.03)) continue;
          gaps.push(`${hit.what} at ${from.map((v, k) => (v + way[k] * hit.away).toFixed(2))} from ${way.map((v) => v.toFixed(1))}`);
        }
      }
    }
    assert.ok(looked > 10000, `${looked} rays`);
    assert.deepEqual(gaps.slice(0, 12), [], `${DISTANCES[lod]}: ${gaps.length} gaps`);
  }
});

test('from the seat of the driver there is a lining or a window all around', () => {
  const shape = look(0), { x, y, z } = MODELS.kancil.eye, open = [];
  let windows = 0, n = 0;
  for (let i = 0; i < 72; i++) {
    for (let j = -4; j <= 17; j++) {
      const a = (i / 72) * Math.PI * 2, up = (j / 18) * (Math.PI / 2), way = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)];
      const hit = first(shape, [x, y, z], way, (t) => t.part !== DRIVER);
      n++;
      if (hit?.what === 'window') windows++;
      else if (!hit || !hit.outside) open.push(`${hit?.what ?? 'nothing'} towards ${way.map((v) => v.toFixed(2))}`);
    }
  }
  assert.deepEqual(open.slice(0, 12), [], `${open.length} of ${n}`);
  assert.ok(windows > n * 0.2, `${windows} of ${n} are windows`);
});

test('nothing of the inside sticks out of the car', () => {
  const shape = look(0), out = shape.points.filter((p) => p.what === 'inside' && !first(shape, p.at, [0, 1, 0]));
  assert.deepEqual(out.map((p) => [...p.at].map((v) => v.toFixed(3)).join(' ')), [], 'without a roof or a window over it');
});

test('the glass of every window touches its rubber all around', () => {
  const { triangles } = look(0), edges = new Map(), sides = ({ corners }) => corners.map((c, i) => [c.at, corners[(i + 1) % 3].at]);
  const name = (p) => Array.from(p, (v) => Math.round(v * 1e4) || 0).join(), apart = (m, [a, b]) => {
    const w = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, dot(m.map((v, k) => v - a[k]), w) / (dot(w, w) || 1)));
    return Math.hypot(...m.map((v, k) => v - a[k] - w[k] * t));
  };
  for (const t of triangles) if (t.what === 'window') for (const side of sides(t)) edges.set(side.map(name).sort().join(' '), edges.has(side.map(name).sort().join(' ')) ? null : side);
  const rubber = triangles.filter((t) => t.what === 'black').flatMap(sides), rims = [...edges.values()].filter(Boolean);
  assert.ok(rims.length > 40, `${rims.length} edges of glass`);
  const open = rims.map(([a, b]) => Array.from(a, (v, k) => (v + b[k]) / 2)).map((m) => [Math.min(...rubber.map((side) => apart(m, side))), m]).filter(([gap]) => gap > 0.001);
  assert.deepEqual(open.map(([gap, m]) => `${(gap * 1000).toFixed(1)} mm at ${m.map((v) => v.toFixed(2))}`), []);
});

test('the steering wheel stands free in front of the dashboard', () => {
  const shape = look(0), { x, y, z } = MODELS.kancil.eye, wheel = shape.points.filter((p) => p.part === STEERING);
  assert.ok(wheel.length > 0, 'a steering wheel');
  const hidden = wheel.filter(({ at }) => first(shape, [x, y, z], [at[0] - x, at[1] - y, at[2] - z], (t) => t.part !== STEERING && t.part !== DRIVER)?.away < 1);
  assert.equal(hidden.length, 0, `the driver does not see ${hidden.length} of its ${wheel.length} points`);
});

test('it takes no more triangles than the other cars', () => {
  const cars = ['hatch', 'sedan', 'suv', 'mpv', 'pickup', 'taxi'];
  for (const lod of [0, 1, 2]) {
    const most = Math.max(...cars.map((id) => look(lod, id).triangles.length)), own = look(lod).triangles.length;
    assert.ok(own <= most, `${DISTANCES[lod]}: ${own} triangles, the heaviest other car has ${most}`);
  }
});

test('a weak device draws it like the other cars from far away, others draw its own shape', async () => {
  look(2);
  const shapes = await carShapes({ make: async (kind, about, craft) => craft(about) }), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  camera.position.set(300, 1.7, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const drawn = (quality) => {
    const fleet = new Fleet(new THREE.Group(), quality, shapes, 4);
    fleet.add('kancil', 0, 0, 0, 0, 0, { color: 0xffffff });
    fleet.show(camera);
    return fleet.sets.findIndex((set) => set.count > 0);
  };
  const far = (id) => MODEL_IDS.indexOf(id) * 3 + 2, levels = Object.values(LEVELS);
  const weak = levels.find((q) => q.plain), strong = levels.find((q) => !q.plain);
  assert.equal(drawn(weak), far('sedan'));
  assert.equal(drawn(strong), far('kancil'));
});
