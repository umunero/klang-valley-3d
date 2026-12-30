// What the tests of the real cars share: a look at the shape of a car from any side, and the checks that every car made of panels has to pass.

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LEVELS } from '../src/core/settings.js';
import { MODELS, MODEL_IDS, carShape } from '../src/life/carshapes.js';
import { Fleet, carShapes } from '../src/life/fleet.js';

export const DISTANCES = ['near', 'middle', 'far'];
// The surfaces by their numbers in carshapes.js. Paint counts as body only where it takes the colour of the car.
const SURFACE = { 9: 'window', 20: 'paint', 21: 'head lamp', 22: 'red lamp', 23: 'red lamp', 24: 'amber', 25: 'amber', 26: 'plate', 27: 'dark', 28: 'tyre', 29: 'metal', 30: 'black', 31: 'inside', 37: 'metal', 38: 'black', 39: 'black', 40: 'metal', 41: 'metal', 42: 'inside', 43: 'inside',
  44: 'inside', 45: 'inside', 46: 'inside', 47: 'inside', 48: 'inside', 49: 'inside', 50: 'inside', 51: 'inside', 52: 'inside', 53: 'inside', 54: 'inside', 55: 'inside' }; // 37: a clear cover without a light, chrome is behind it. 38: a radiator, 39: plastic in the shade of an opening
const WINDOW = 0x222c34; // the dark colour of a window that one cannot look through
export const BRAKE = 23, PLATE = 26; // lamps and plates by their numbers
const LEFT = 24, RIGHT = 25;
const WHEELS = { rear: 1, front: 2 }, STEERING = 3, DRIVER = 4; // the parts of a shape that move, and the driver

function surface({ info, paint }, i) {
  const what = SURFACE[info[i * 4]] ?? 'other';
  if (what === 'paint' && info[i * 4 + 3] > 0) return 'body';
  if (info[i * 4] === 39 && info[i * 4 + 3] > 0) return 'shaded'; // paint that turns into an opening
  if (what === 'dark') return ((paint[i * 4] << 16) | (paint[i * 4 + 1] << 8) | paint[i * 4 + 2]) === WINDOW ? 'window' : 'black';
  if (what === 'metal' && paint[i * 4] > paint[i * 4 + 1] * 3) return 'reflector'; // red, but without a light of its own
  return what;
}

const kept = new Map();
// Everything about one shape: its points and its triangles, each with its surface.
export function look(id, lod) {
  assert.ok(MODEL_IDS.includes(id), `there is no ${id} among the vehicles`);
  const key = `${id}${lod}`;
  if (!kept.has(key)) kept.set(key, parts(carShape({ id, lod })));
  return kept.get(key);
}
export function parts(shape) {
  const points = [], triangles = [];
  for (const list of [shape.solid, shape.glass]) {
    if (!list) continue;
    const from = points.length;
    for (let i = 0; i < list.pos.length / 3; i++) {
      points.push({
        at: list.pos.slice(i * 3, i * 3 + 3), dir: list.dir.slice(i * 4, i * 4 + 3), uv: list.uv.slice(i * 2, i * 2 + 2),
        what: surface(list, i), kind: list.info[i * 4], hex: (list.paint[i * 4] << 16) | (list.paint[i * 4 + 1] << 8) | list.paint[i * 4 + 2], part: Math.floor(list.more[i * 4 + 3] + 0.0005), lever: Math.floor(((list.more[i * 4 + 3] + 0.0005) % 1) * 128), pivot: list.more.slice(i * 4, i * 4 + 3),
      });
    }
    for (let i = 0; i < list.idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => points[from + list.idx[i + k]]), u = b.at.map((v, k) => v - a.at[k]), w = c.at.map((v, k) => v - a.at[k]);
      triangles.push({ a: a.at, u, w, n: cross(u, w), corners: [a, b, c], what: a.what, part: a.part });
    }
  }
  return { points, triangles };
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => Array.from(v, (x) => x / Math.hypot(...v)); // the directions of a shape are whole numbers

const EDGE = 1e-7; // the edge of a triangle belongs to it
const GRID = [0.0613, 0.0457]; // metres between the rays that look for gaps
// The first corner and two sides of each triangle as one list of numbers, made when the first ray is sent: there are millions of them. After
// that nobody may change a triangle.
const numbers = new WeakMap();
function numbersOf(triangles) {
  let list = numbers.get(triangles);
  if (list?.length === triangles.length * 9) return list;
  numbers.set(triangles, (list = new Float64Array(triangles.length * 9)));
  for (let i = 0; i < triangles.length; i++) {
    const { a, u, w } = triangles[i];
    for (let k = 0; k < 3; k++) [list[i * 9 + k], list[i * 9 + k + 3], list[i * 9 + k + 6]] = [a[k], u[k], w[k]];
  }
  return list;
}
// The first triangle on the way from a place in a direction. outside: does it look at whoever comes this way? u: its first number for the paint there.
export function first({ triangles }, from, way, all = () => true) {
  const list = numbersOf(triangles), [x, y, z] = from, [dx, dy, dz] = way;
  let best = null, near = Infinity, share = null;
  for (let i = 0; i < list.length; i += 9) {
    const ux = list[i + 3], uy = list[i + 4], uz = list[i + 5], wx = list[i + 6], wy = list[i + 7], wz = list[i + 8];
    const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz;
    if (Math.abs(det) < 1e-12) continue;
    const sx = x - list[i], sy = y - list[i + 1], sz = z - list[i + 2], a = (sx * px + sy * py + sz * pz) / det;
    if (a < -EDGE || a > 1 + EDGE) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, b = (dx * qx + dy * qy + dz * qz) / det;
    if (b < -EDGE || a + b > 1 + EDGE) continue;
    const d = (wx * qx + wy * qy + wz * qz) / det;
    if (d > 1e-6 && d < near && all(triangles[i / 9])) [near, best, share] = [d, triangles[i / 9], [1 - a - b, a, b]];
  }
  return best && { what: best.what, piece: best, outside: dot(best.n, way) < 0, away: near, share, u: between(best, share, ({ uv }) => uv[0]) };
}
// The same for very many rays through one shape: the space is cut into small boxes, and only what lies in those on the way is tried. It answers which piece comes first and whether it looks at whoever comes this way.
export function caster(triangles, size = 0.03) {
  const list = numbersOf(triangles), boxes = new Map(), box = (v) => Math.floor(v / size) + 512, tried = new Int32Array(triangles.length);
  for (let t = 0; t < triangles.length; t++) {
    const [lo, hi] = [Math.min, Math.max].map((most) => [0, 1, 2].map((k) => { const a = list[t * 9 + k]; return box(most(a, a + list[t * 9 + k + 3], a + list[t * 9 + k + 6])); }));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const key = (x * 1024 + y) * 1024 + z; if (!boxes.has(key)) boxes.set(key, []); boxes.get(key).push(t); }
  }
  let ray = 0;
  return (from, way, far = 6) => {
    const at = from.map(box), step = way.map((v) => (v < 0 ? -1 : 1)), each = way.map((v) => size / Math.max(1e-9, Math.abs(v))), next = way.map((v, k) => (((at[k] - 512 + (v < 0 ? 0 : 1)) * size - from[k]) * step[k]) / Math.max(1e-9, Math.abs(v)));
    let near = Infinity, best = -1, back = false;
    ray++;
    for (let gone = 0; gone < Math.min(near, far);) {
      for (const t of boxes.get((at[0] * 1024 + at[1]) * 1024 + at[2]) ?? []) {
        if (tried[t] === ray) continue;
        tried[t] = ray;
        const i = t * 9, ux = list[i + 3], uy = list[i + 4], uz = list[i + 5], wx = list[i + 6], wy = list[i + 7], wz = list[i + 8], [dx, dy, dz] = way;
        const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-14) continue;
        const sx = from[0] - list[i], sy = from[1] - list[i + 1], sz = from[2] - list[i + 2], a = (sx * px + sy * py + sz * pz) / det;
        if (a < -EDGE || a > 1 + EDGE) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, b = (dx * qx + dy * qy + dz * qz) / det, d = (wx * qx + wy * qy + wz * qz) / det;
        if (b >= -EDGE && a + b <= 1 + EDGE && d > 1e-6 && d < near) [near, best, back] = [d, t, det < 0];
      }
      const k = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
      gone = next[k]; at[k] += step[k]; next[k] += each[k];
    }
    return best < 0 ? null : { piece: triangles[best], outside: !back, away: near };
  };
}
// A number between those of the three corners of a piece
const between = ({ corners }, share, of) => corners.reduce((sum, c, i) => sum + of(c) * share[i], 0);
// Where the surface looks for the light at the place that was met
export const lit = ({ piece, share }) => unit([0, 1, 2].map((k) => between(piece, share, ({ dir }) => dir[k])));

// Straight at the car from one side. The two numbers are x and y from the sides, z and y from the front and back, x and z from the top.
const FROM = {
  right: (x, y) => [[x, y, 6], [0, 0, -1]], left: (x, y) => [[x, y, -6], [0, 0, 1]],
  front: (z, y) => [[6, y, z], [-1, 0, 0]], back: (z, y) => [[-6, y, z], [1, 0, 0]], top: (x, z) => [[x, 6, z], [0, -1, 0]],
};
export const sees = (shape, side, a, b) => first(shape, ...FROM[side](a, b))?.what ?? 'nothing';

// A photo without perspective, 1080 x 760 dots, each of them 5 mm wide: which piece of a list comes first? The middle of the car is in the middle of the
// picture, the road 95 cm above its lower edge. turn: 0 in front of the car, then around it. up: how much from above. Both are angles.
export const DOT = 0.005, NOTHING = -9;
const DOTS = 1080, ROWS = 760, LOW = 0.95;
export const dotAt = (i) => [(i % DOTS) * DOT - (DOTS * DOT) / 2, Math.floor(i / DOTS) * DOT - LOW]; // metres in the picture: to the right, and up
// wanted: is this piece in the photo? It gets the number of its first corner. near: how near the first piece is, in metres. who: where its corners begin in the list.
export function photo({ pos, idx }, wanted, turn, up = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), cu = Math.cos(up), su = Math.sin(up);
  const near = new Float32Array(DOTS * ROWS).fill(NOTHING), who = new Int32Array(DOTS * ROWS).fill(-1), p = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const ahead = pos[i] * c + pos[i + 2] * s;
    p[i] = (pos[i] * s - pos[i + 2] * c) / DOT + DOTS / 2;
    p[i + 1] = (pos[i + 1] * cu - ahead * su + LOW) / DOT;
    p[i + 2] = ahead * cu + pos[i + 1] * su;
  }
  for (let t = 0; t < idx.length; t += 3) {
    if (!wanted(idx[t])) continue;
    const a = idx[t] * 3, b = idx[t + 1] * 3, d = idx[t + 2] * 3, ax = p[a], ay = p[a + 1], ux = p[b] - ax, uy = p[b + 1] - ay, wx = p[d] - ax, wy = p[d + 1] - ay;
    // What reaches out of the picture ends at its edge
    const size = ux * wy - uy * wx, x1 = Math.min(DOTS - 1, Math.max(ax, p[b], p[d])), y1 = Math.min(ROWS - 1, Math.max(ay, p[b + 1], p[d + 1]));
    if (size <= 1e-6) continue; // it looks away
    for (let y = Math.max(0, Math.ceil(Math.min(ay, p[b + 1], p[d + 1]))); y <= y1; y++) {
      for (let x = Math.max(0, Math.ceil(Math.min(ax, p[b], p[d]))); x <= x1; x++) {
        const j = ((x - ax) * wy - (y - ay) * wx) / size, k = (ux * (y - ay) - uy * (x - ax)) / size;
        if (j < 0 || k < 0 || j + k > 1) continue;
        const i = y * DOTS + x, far = p[a + 2] + j * (p[b + 2] - p[a + 2]) + k * (p[d + 2] - p[a + 2]);
        if (far <= near[i]) continue;
        near[i] = far;
        who[i] = t;
      }
    }
  }
  return { near, who };
}

function box(points) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const { at } of points) for (let k = 0; k < 3; k++) [low[k], high[k]] = [Math.min(low[k], at[k]), Math.max(high[k], at[k])];
  return { low, high };
}
export const close = (is, should, room, what) => assert.ok(Math.abs(is - should) <= room, `${what}: ${is.toFixed(3)}, but it should be ${should} (within ${room})`);

// Is it as long, wide and high as the real one? strips: how far the strips on the doors stand out where they do not count as body, because they are
// black or, further away, not drawn. They belong to the width. One number, or one for each distance. The mirrors do not belong to it.
export function asBig(id, { length, width, height, strips = 0 }) {
  for (const [lod, room] of [[0, 0.006], [1, 0.012], [2, 0.03]]) {
    const body = look(id, lod).points.filter((p) => p.what === 'body'), { low, high } = box(body), wide = box(body.filter((p) => p.at[1] < height * 0.6));
    close(high[0], length / 2, room, `${DISTANCES[lod]}: the front end`);
    close(low[0], -length / 2, room, `${DISTANCES[lod]}: the back end`);
    close(wide.high[2] - wide.low[2], width - (Array.isArray(strips) ? strips[lod] : strips) * 2, room * 2, `${DISTANCES[lod]}: the width`);
    close(high[1], height, room, `${DISTANCES[lod]}: the height`);
  }
  // What the traffic and the parking believe
  const model = MODELS[id];
  assert.deepEqual([model.length, model.width], [length, width]);
  close(model.height, height, 0.02, 'the height in the list');
}

// Are its wheels as big and as far apart as the real ones, and do they stand on the road? out: how far their middle is from that of the car, front and rear.
export function wheelsOf(id, { front, rear, radius, out }) {
  for (const lod of [0, 1, 2]) {
    const { points } = look(id, lod), wheels = new Map();
    for (const p of points) {
      if (p.part !== WHEELS.rear && p.part !== WHEELS.front) continue;
      const key = p.pivot.map((v) => v.toFixed(3)).join(' '), r = Math.hypot(p.at[0] - p.pivot[0], p.at[1] - p.pivot[1]);
      if (!wheels.has(key) || wheels.get(key).at(-1) < r) wheels.set(key, [p.part, ...p.pivot, r]);
    }
    assert.equal(wheels.size, 4);
    for (const [part, x, y, z, r] of wheels.values()) {
      close(r, radius, Math.max(0.012, radius * 0.041), `${DISTANCES[lod]}: the size of a wheel`);
      close(x, part === WHEELS.front ? front : rear, 0.012, `${DISTANCES[lod]}: a wheel`);
      close(y, radius, 0.004, `${DISTANCES[lod]}: the middle of a wheel`);
      close(Math.abs(z), out[part === WHEELS.front ? 0 : 1], lod < 2 ? 0.02 : 0.05, `${DISTANCES[lod]}: a wheel from the middle`);
    }
    if (lod === 0) close(Math.min(...points.map((p) => p.at[1])), 0, 0.006, 'the lowest point'); // a wheel has corners
  }
  const model = MODELS[id];
  assert.deepEqual([model.front, model.rear, model.wheelbase, model.radius], [front, rear, Math.round((front - rear) * 100) / 100, radius]);
}

// Does one see the right thing at the right place? A place: where one looks from, two numbers (see FROM), what is there, and the last distance at which
// it is still drawn: 0 near, 1 middle, 2 far. 'side' means both sides. From the front and the back the same is seen left and right of the middle.
export function seesAll(id, lod, places) {
  const shape = look(id, lod), wrong = [];
  let looked = 0;
  for (const [side, a, b, what, last] of places) {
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
}

// Looks for the dark lines of doors and lids. on: is there one exactly here? crossed: is there one somewhere on the next 15 cm?
export function lines(id) {
  const on = (side, a, b) => {
    const hit = first(look(id, 0), ...FROM[side](a, b));
    return hit?.what === 'body' && hit.u < 0.0035;
  };
  return { on, crossed: (place) => Array.from({ length: 150 }, (_, i) => on(...place(i * 0.001))).includes(true) };
}

// A piece of paint shows one line only. Where lines run along two of its edges, one of them would be half as wide as the rest. Nobody sees it on 3 cm. least: so many metres of lines there are.
export function evenLines(id, least) {
  const edges = new Map(), half = [], place = (p) => Array.from(p, (v) => v.toFixed(3)).join(' ');
  for (const { what, corners } of look(id, 0).triangles) {
    if (what !== 'body') continue;
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 3], key = [a, b].map(({ at }) => Array.from(at, (v) => Math.round(v * 4096)).join()).sort().join(' ');
      if (!edges.has(key)) edges.set(key, { long: Math.hypot(...a.at.map((v, k) => v - b.at[k])), name: `${place(a.at)} to ${place(b.at)}`, lined: [] });
      edges.get(key).lined.push(Math.max(...[a, b].map(({ uv }) => Math.abs(uv[0]))) < 1e-3);
    });
  }
  let whole = 0;
  for (const { long, name, lined } of edges.values()) {
    if (lined.length < 2 || !lined.includes(true)) continue;
    if (!lined.includes(false)) whole += long;
    else if (long > 0.03) half.push(`${(long * 1000).toFixed(0)} mm, ${name}`);
  }
  assert.deepEqual(half, [], 'dark on one side only');
  assert.ok(whole > least, `${whole.toFixed(1)} metres of lines`);
}

export function indicatorsOnTheirSide(id, end) {
  for (const lod of [0, 1]) {
    const { points } = look(id, lod);
    for (const [kind, side] of [[LEFT, -1], [RIGHT, 1]]) {
      const own = points.filter((p) => p.kind === kind);
      assert.ok(own.some((p) => p.at[0] > end) && own.some((p) => p.at[0] < -end), `${DISTANCES[lod]}: front and rear`);
      assert.ok(own.every((p) => p.at[2] * side > 0), `${DISTANCES[lod]}: one of them is on the wrong side`);
    }
  }
}

// heights: of the number plates, front and back. That nothing stands on them: tests/carplates.test.js
export function platesFree(id, heights) {
  for (const lod of [0, 1]) {
    for (const [side, y] of [['front', heights[0]], ['back', heights[1]]]) {
      const covered = [];
      for (let z = -0.24; z < 0.25; z += 0.04) for (let up = -0.048; up < 0.05; up += 0.004) if (sees(look(id, lod), side, z, y + up) !== 'plate') covered.push(`${z.toFixed(2)} ${(y + up).toFixed(3)}`);
      assert.deepEqual(covered, [], `${DISTANCES[lod]}, ${side}: no plate, or something lies over it`);
    }
  }
}

// The side of a car is round. A place between two others must not lie deeper than the straight line between them, or the light shows a dent.
// Nobody sees 8 mm in the simpler shapes, which are drawn further away.
export function noDents(id, [x0, x1], [y0, y1]) {
  const dents = [];
  for (const lod of [0, 1, 2]) {
    const shape = look(id, lod), limit = lod === 0 ? 0.004 : 0.008, out = (x, y) => {
      const hit = first(shape, ...FROM.right(x, y));
      return hit?.what === 'body' ? 6 - hit.away : NaN;
    };
    let looked = 0;
    for (let x = x0; x <= x1; x += 0.04) {
      for (let y = y0; y <= y1; y += 0.02) {
        for (const [dx, dy] of [[0.06, 0], [0.12, 0], [0.2, 0], [0, 0.05], [0, 0.08]]) {
          const deep = (out(x - dx, y - dy) + out(x + dx, y + dy)) / 2 - out(x, y);
          if (deep > -1) looked++;
          if (deep > limit) dents.push(`${DISTANCES[lod]}: ${(deep * 1000).toFixed(0)} mm at ${x.toFixed(2)} ${y.toFixed(2)}`);
        }
      }
    }
    assert.ok(looked > 300, `${looked} places`);
  }
  assert.deepEqual(dents, []);
}

// Two wipers lie on the windscreen, one on each half, and do not stand off it.
export function wipersOnTheGlass(id) {
  const shape = look(id, 0), foot = shape.points.filter((p) => p.what === 'window').reduce((a, b) => (b.at[0] > a.at[0] ? b : a)).at;
  const sin = 0.574, cos = 0.819, found = { left: 0, right: 0 }, off = []; // the windscreen leans back by 35 degrees
  for (let z = -0.6; z < 0.61; z += 0.02) {
    const high = [];
    for (let up = -0.1; up < 0.16; up += 0.004) {
      const ray = [[foot[0] - cos * up + sin * 0.3, foot[1] + sin * up + cos * 0.3, z], [-sin, -cos, 0]], hit = first(shape, ...ray);
      const glass = first(shape, ...ray, (t) => t.what === 'window');
      if (hit?.what === 'black' && glass && glass.away - hit.away > 0.012) high.push(glass.away - hit.away);
    }
    if (high.length) found[z < 0 ? 'left' : 'right']++;
    if (Math.max(0, ...high) > 0.045) off.push(`${(Math.max(...high) * 1000).toFixed(0)} mm at ${z.toFixed(2)}`);
  }
  assert.deepEqual(off, [], 'too far from the glass');
  assert.ok(found.left > 15 && found.right > 15, `on ${found.left} and ${found.right} of 30 places`);
}

// The flap for the petrol lies on the paint. places: some on it.
export function flapOnThePaint(id, places, side = 'left') {
  const shape = look(id, 0), own = (t) => t.what === 'body' && t.corners.every((c) => Math.abs(c.uv[1] - 0.8) < 1e-6), gaps = places.map(([x, y]) => {
    const [from, way] = FROM[side](x, y), flap = first(shape, from, way);
    return flap && own(flap.piece) ? first(shape, from, way, (t) => !own(t)).away - flap.away : NaN;
  });
  assert.ok(gaps.every((gap) => gap > 0 && gap < 0.008), `${gaps.map((gap) => (gap * 1000).toFixed(0))} mm`);
}

// Between the wheels the side is smooth in the two simpler shapes: no ledge where one piece ends and the next one begins. strips: the heights between
// which strips in the colour of the car stand out.
export function smoothSides(id, [from, to], strips = [0, 0]) {
  for (const lod of [1, 2]) {
    const steps = [];
    let looked = 0;
    for (let x = from; x < to; x += 0.05) {
      let last = null;
      for (let y = 0.3; y < 0.84; y += 0.002) {
        const hit = first(look(id, lod), ...FROM.right(x, y)), is = hit?.what === 'body' && !(y > strips[0] && y < strips[1]) ? hit.away : null;
        if (last !== null && is !== null && ++looked && Math.abs(is - last) > 0.004) steps.push(`${(Math.abs(is - last) * 1000).toFixed(0)} mm at ${x.toFixed(2)} ${y.toFixed(3)}`);
        last = is;
      }
    }
    assert.ok(looked > 5000, `${looked} places`);
    assert.deepEqual(steps, [], `${DISTANCES[lod]}: steps in the side`);
  }
}

// A side that gets rounder towards the top looks up more and more. Where it looks down again in between, one sees a streak like a dent. In the middle distance the
// few big pieces above the rear wheel made such streaks. x and y: from and to where. most: so many degrees are allowed.
export function noStreaks(id, [x0, x1, y0, y1], most = 3) {
  const wrong = [];
  let looked = 0;
  for (const side of ['right', 'left']) for (let x = x0; x <= x1; x += 0.05) {
    let up = -90;
    for (let y = y0; y <= y1; y += 0.01) {
      const hit = first(look(id, 1), ...FROM[side](x, y));
      if (hit?.what !== 'body') continue;
      const turn = (Math.asin(lit(hit)[1]) * 180) / Math.PI;
      looked++;
      if (up - turn > most) wrong.push(`${(up - turn).toFixed(0)} degrees at ${x.toFixed(2)} ${y.toFixed(2)}, ${side}`);
      up = Math.max(up, turn);
    }
  }
  assert.ok(looked > 100, `${looked} places`);
  assert.deepEqual(wrong, []);
}

// No broken numbers, and every triangle looks where its corners say.
export function sound(id) {
  for (const lod of [0, 1, 2]) {
    const { points, triangles } = look(id, lod);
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
}

// The light runs on from bonnet and boot over the sides. A cut of the side may end in the middle of an edge of the bonnet: its corner has to look where
// the bonnet looks there, or one sees a crease. lods: the shapes where a cut ends like that.
export function lightRunsOn(id, lods = [0, 1]) {
  for (const lod of lods) {
    // Nobody sees a piece thinner than a millimetre
    const wide = ({ n, corners }) => Math.hypot(...n) / Math.max(...corners.map((c, i) => Math.hypot(...c.at.map((v, k) => v - corners[(i + 1) % 3].at[k]))));
    const pieces = look(id, lod).triangles.filter((t) => t.what === 'body' && t.corners.every((c) => c.at[2] > 0.6) && wide(t) > 0.001).map((t) => ({ ...t, n: unit(t.n) })), creases = new Map();
    let looked = 0;
    for (const other of pieces) {
      other.corners.forEach((a, i) => {
        const b = other.corners[(i + 1) % 3], way = b.at.map((v, k) => v - a.at[k]), long = dot(way, way);
        for (const own of pieces) {
          for (const { at, dir } of own.corners) {
            const t = at.reduce((sum, v, k) => sum + (v - a.at[k]) * way[k], 0) / long;
            if (!(t > 0.002 && t < 0.998) || at.some((v, k) => Math.abs(v - a.at[k] - way[k] * t) > 2e-4) || dot(own.n, other.n) < 0.4) continue; // sharp edges stay sharp
            looked++;
            const turn = (Math.acos(Math.min(1, dot(unit(dir), unit([0, 1, 2].map((k) => a.dir[k] * (1 - t) + b.dir[k] * t))))) * 180) / Math.PI;
            if (turn > 3) creases.set(at.map((v) => v.toFixed(3)).join(' '), `${turn.toFixed(0)} degrees`);
          }
        }
      });
    }
    assert.ok(looked > 1, `${DISTANCES[lod]}: ${looked} corners in the middle of an edge`);
    assert.deepEqual(Object.fromEntries(creases), {}, DISTANCES[lod]);
  }
}

// Two things may show their back, because both sides are drawn: the wheels, which are open behind from the middle distance on like those of
// the other cars, and what only lies on the body, such as the glass of the lamps and, further away, the dark windows.
const lies = (shape, { a, u, w, n }, thick) => {
  const size = Math.hypot(...n), body = first(shape, a.map((v, k) => v + (u[k] + w[k]) / 3), n.map((v) => -v / size));
  return body?.outside && body.away < thick;
};
export function noGaps(id) {
  for (const lod of [0, 1, 2]) {
    const shape = look(id, lod), gaps = [];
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
}

export function linedInside(id) {
  const shape = look(id, 0), { x, y, z } = MODELS[id].eye, open = [];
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
}

export function insideStaysInside(id) {
  const shape = look(id, 0), inside = shape.points.filter((p) => p.what === 'inside'), names = (list) => [...new Set(list.map((p) => [...p.at].map((v) => v.toFixed(3)).join(' ')))];
  assert.deepEqual(names(inside.filter((p) => !first(shape, p.at, [0, 1, 0]))), [], 'without a roof or a window over it');
  const wall = (t) => t.what !== 'inside' && !Object.values(WHEELS).includes(t.part);
  assert.deepEqual(names(inside.filter((p) => !first(shape, p.at, [0, 0, Math.sign(p.at[2]) || 1], wall))), [], 'without a wall or a window beside it');
}

export function glassInItsRubber(id) {
  const { triangles } = look(id, 0), edges = new Map(), sides = ({ corners }) => corners.map((c, i) => [c.at, corners[(i + 1) % 3].at]);
  const name = (p) => Array.from(p, (v) => Math.round(v * 1e4) || 0).join(), apart = (m, [a, b]) => {
    const w = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, dot(m.map((v, k) => v - a[k]), w) / (dot(w, w) || 1)));
    return Math.hypot(...m.map((v, k) => v - a[k] - w[k] * t));
  };
  for (const t of triangles) if (t.what === 'window') for (const side of sides(t)) edges.set(side.map(name).sort().join(' '), edges.has(side.map(name).sort().join(' ')) ? null : side);
  const rubber = triangles.filter((t) => t.what === 'black').flatMap(sides), rims = [...edges.values()].filter(Boolean);
  assert.ok(rims.length > 40, `${rims.length} edges of glass`);
  const open = rims.map(([a, b]) => Array.from(a, (v, k) => (v + b[k]) / 2)).map((m) => [Math.min(...rubber.map((side) => apart(m, side))), m]).filter(([gap]) => gap > 0.001);
  assert.deepEqual(open.map(([gap, m]) => `${(gap * 1000).toFixed(1)} mm at ${m.map((v) => v.toFixed(2))}`), []);
}

export function steeringWheelFree(id) {
  const shape = look(id, 0), { x, y, z } = MODELS[id].eye, wheel = shape.points.filter((p) => p.part === STEERING);
  assert.ok(wheel.length > 0, 'a steering wheel');
  const hidden = wheel.filter(({ at }) => first(shape, [x, y, z], [at[0] - x, at[1] - y, at[2] - z], (t) => t.part !== STEERING && t.part !== DRIVER)?.away < 1);
  assert.equal(hidden.length, 0, `the driver does not see ${hidden.length} of its ${wheel.length} points`);
}

// Near by a real car may have up to 10,000 triangles since 28 December 2026: a decision of the owner, as long as weak devices can still draw it.
const MOST_NEAR = 10000;

export function noHeavierThanOthers(id) {
  const cars = ['hatch', 'sedan', 'suv', 'mpv', 'pickup', 'taxi'];
  for (const lod of [0, 1, 2]) {
    const most = lod === 0 ? MOST_NEAR : Math.max(...cars.map((other) => look(other, lod).triangles.length)), own = look(id, lod).triangles.length;
    assert.ok(own <= most, `${DISTANCES[lod]}: ${own} triangles, it may have ${most}`);
  }
}

// A weak device draws it like the other cars from far away, others draw its own shape.
export async function plainOnWeakDevices(id) {
  look(id, 2);
  const shapes = await carShapes({ make: async (kind, about, craft) => craft(about) }), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  camera.position.set(300, 1.7, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const drawn = (quality) => {
    const fleet = new Fleet(new THREE.Group(), quality, shapes, 4);
    fleet.add(id, 0, 0, 0, 0, 0, { color: 0xffffff });
    fleet.show(camera);
    return fleet.sets.findIndex((set) => set.count > 0);
  };
  const far = (other) => MODEL_IDS.indexOf(other) * 3 + 2, levels = Object.values(LEVELS);
  const weak = levels.find((q) => q.plain), strong = levels.find((q) => !q.plain);
  assert.equal(drawn(weak), far('sedan'));
  assert.equal(drawn(strong), far(id));
}
