// The buses, vans and taxis of public transport (src/transit/road/): are they as big as the real ones, closed, light enough, and do they stand on their wheels?
// Run: node --test tests/road-vehicles.test.js, or only the vehicles of one file: ROAD=van node --test tests/road-vehicles.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pen } from '../src/life/carshapes.js';
import { DISTANCES, PLATE, close, dot, first, parts } from './carlook.js';

const file = process.env.ROAD ?? 'index', found = await import(`../src/transit/road/${file}.js`);
const MODELS = found.MODELS ?? Object.fromEntries(Object.values(found).filter((v) => v?.make && v.id).map((v) => [v.id, v]));
const PAINT = 20, TYRE = 28, HEAD = 21, TAIL = 22, STOP = 23, LEFT = 24, RIGHT = 25, GLASS = 9;

const kept = new Map();
function look(id, lod) {
  const key = `${id} ${lod}`;
  if (!kept.has(key)) {
    const pen = new Pen();
    MODELS[id].make(pen, lod);
    kept.set(key, parts({ solid: pen.b.data(), glass: pen.g.idx.length ? pen.g.data() : null }));
  }
  return kept.get(key);
}
// How many triangles a vehicle may have, near, middle and far. A long one has more windows and seats than a short one.
const most = ({ length, height }) => (height > 3.8 ? [13000, 2600, 800] : length > 7 ? [10500, 2000, 700] : [8200, 1800, 550]);
const reach = (points, k) => points.reduce(([a, b], { at }) => [Math.min(a, at[k]), Math.max(b, at[k])], [Infinity, -Infinity]);

for (const [id, model] of Object.entries(MODELS)) {
  const { length, width, height, radius, front, rear, wheelbase, eye } = model;

  test(`${id}: it says all that the fleet has to know`, () => {
    assert.equal(model.id, id);
    assert.ok(model.name.length > 5);
    for (const v of [length, width, height, radius, front, rear, wheelbase, eye.x, eye.y, eye.z]) assert.ok(Number.isFinite(v));
    close(wheelbase, front - rear, 0.006, 'the wheelbase');
    assert.ok(model.colors.length && model.colors.every(([hex, n]) => hex >= 0 && n > 0));
    assert.ok(eye.z > 0.2 && eye.x > 0 && eye.x < length / 2, 'the driver sits on the right, in front');
  });

  test(`${id}: it is as big as the real one`, () => {
    for (const lod of [0, 1, 2]) {
      const { points } = look(id, lod), skin = points.filter((p) => p.kind === PAINT), at = DISTANCES[lod], room = [0.03, 0.05, 0.08][lod];
      const [x0, x1] = reach(skin, 0), [, y1] = reach(points, 1), [z0, z1] = reach(skin.filter((p) => p.at[1] < height * 0.45), 2);
      close(x1, length / 2, room, `${at}: the front end`);
      close(x0, -length / 2, room, `${at}: the rear end`);
      close(z1 - z0, width, room * 2, `${at}: the width`);
      close(y1, height, 0.08, `${at}: the height`);
    }
  });

  test(`${id}: it is light enough for weak devices`, () => {
    const own = [0, 1, 2].map((lod) => look(id, lod).triangles.length);
    most(model).forEach((limit, lod) => assert.ok(own[lod] <= limit, `${DISTANCES[lod]}: ${own[lod]} triangles, more than ${limit}`));
  });

  test(`${id}: it stands on its wheels, and its tyres are closed`, () => {
    for (const lod of [0, 1, 2]) {
      const { points, triangles } = look(id, lod), at = DISTANCES[lod], wheels = new Map();
      close(reach(points, 1)[0], 0, [0.012, 0.012, 0.03][lod], `${at}: the lowest point`);
      const inwards = [];
      for (const { n, corners } of triangles) {
        if (corners[0].kind !== TYRE) continue;
        const { pivot } = corners[0], key = [pivot[0].toFixed(2), Math.sign(pivot[2])].join(' '), long = Math.hypot(...n);
        if (long < 1e-9) continue;
        if (dot(n, [0, 1, 2].map((k) => (corners[0].at[k] + corners[1].at[k] + corners[2].at[k]) / 3 - pivot[k])) < 0) inwards.push(key);
        if (!wheels.has(key)) wheels.set(key, new Set());
        wheels.get(key).add(Math.round(n[2] / long));
        close(pivot[1], radius, 0.005, `${at}: the middle of a wheel`);
      }
      assert.deepEqual(inwards, [], `${at}: tyres that one looks through`);
      assert.ok(wheels.size >= 4, `${at}: ${wheels.size} wheels`);
      for (const x of [front, rear]) for (const s of [-1, 1]) assert.ok(wheels.has(`${x.toFixed(2)} ${s}`), `${at}: no wheel at ${x}, side ${s}`);
      if (lod < 2) for (const [key, sides] of wheels) assert.equal(sides.size, 3, `${at}: the tyre at ${key} is open`);
    }
  });

  if (length > 7) test(`${id}: no floor runs through its rims`, () => {
    // The rims of a bus are deep. A long flat piece at their height would show in the opening as a dark plate.
    for (const { corners } of look(id, 0).triangles) {
      const [xs, ys, zs] = [0, 1, 2].map((k) => corners.map((c) => c.at[k])), [x0, x1] = [Math.min(...xs), Math.max(...xs)], y = ys[0];
      if (x1 - x0 < 1 || Math.max(...ys) - Math.min(...ys) > 0.02 || y < radius * 0.5 || y > radius * 1.5) continue;
      for (const x of [front, rear]) assert.ok(x < x0 || x > x1 || Math.max(...zs.map(Math.abs)) < width / 2 - 0.35, `a flat piece ${y.toFixed(2)} m high, from ${x0.toFixed(2)} to ${x1.toFixed(2)}, reaches ${Math.max(...zs.map(Math.abs)).toFixed(2)} m to the side`);
    }
  });

  test(`${id}: road dust lies low down, on both sides alike`, () => {
    const dust = (y) => Math.min(1, Math.max(0, (0.66 - y) / 0.46));
    for (const lod of [0, 1, 2]) {
      const wrong = look(id, lod).points.filter((p) => p.kind === PAINT && Math.abs(dust(p.at[1]) - dust(p.uv[1])) > 0.05);
      assert.deepEqual([...new Set(wrong.map((p) => Array.from(p.at, (v) => v.toFixed(2)).join(' ')))].slice(0, 9), [], DISTANCES[lod]);
    }
  });

  test(`${id}: it has its lamps, and the indicators blink on their own side`, () => {
    for (const lod of [0, 1]) {
      const { points } = look(id, lod), has = (kind, end) => points.some((p) => p.kind === kind && p.at[0] * end > length * 0.3);
      assert.ok(has(HEAD, 1), `${DISTANCES[lod]}: head lamps`);
      assert.ok(has(TAIL, -1) && has(STOP, -1), `${DISTANCES[lod]}: tail lamps and brake lamps`);
      for (const [kind, side] of [[LEFT, -1], [RIGHT, 1]]) {
        const own = points.filter((p) => p.kind === kind);
        assert.ok(own.some((p) => p.at[0] < 0), `${DISTANCES[lod]}: an indicator at the rear`);
        assert.ok(own.every((p) => p.at[2] * side > 0), `${DISTANCES[lod]}: an indicator on the wrong side`);
      }
    }
  });

  // A wish of the owner for all vehicles, see tests/carplates.test.js. Whoever looks at a plate from in front or from behind sees the plate, and nothing that lies on it.
  test(`${id}: it has number plates, and they are blank`, () => {
    for (const end of [1, -1]) for (const lod of [0, 1]) {
      const all = look(id, lod).triangles.filter((t) => Math.abs(t.n[0]) > 1e-9 && t.corners.some((c) => c.at[0] * end > length / 2 - 0.5)), own = all.filter((t) => t.corners[0].kind === PLATE), covered = [];
      assert.ok(own.length, `${DISTANCES[lod]}: no plate ${end > 0 ? 'in front' : 'behind'}`);
      const corners = own.flatMap((t) => t.corners), [y0, y1] = reach(corners, 1), [z0, z1] = reach(corners, 2);
      for (let y = y0 + 0.012; y < y1 - 0.012; y += 0.007) for (let z = z0 + 0.012; z < z1 - 0.012; z += 0.007) { // without its edge: on the van a bar lies over that
        const ray = [[end * 20, y, z], [-end, 0, 0]], hit = first({ triangles: own }, ...ray) && first({ triangles: all }, ...ray);
        if (hit && hit.piece.corners[0].kind !== PLATE) covered.push(`${y.toFixed(3)} ${z.toFixed(3)} ${hit.what}`);
      }
      assert.deepEqual(covered.slice(0, 6), [], `${DISTANCES[lod]}, ${end > 0 ? 'in front' : 'behind'}: ${covered.length} places`);
    }
  });

  // Rays from all sides: what they meet first has to look at whoever comes this way. Otherwise there is a hole in the skin, or a piece is turned round.
  test(`${id}: one does not look through its skin`, () => {
    const L = length / 2 - 0.25, W = width / 2 - 0.12, ways = {
      right: { from: (a, b) => [a, b, 9], way: [0, 0, -1], a: L, low: 0.5 }, left: { from: (a, b) => [a, b, -9], way: [0, 0, 1], a: L, low: 0.5 },
      front: { from: (a, b) => [20, b, a], way: [-1, 0, 0], a: W, low: 0.5 }, rear: { from: (a, b) => [-20, b, a], way: [1, 0, 0], a: W, low: 0.5 },
    };
    for (const lod of [0, 1, 2]) {
      const shape = look(id, lod), holes = [];
      for (const [side, { from, way, a, low }] of Object.entries(ways)) {
        const across = way[0] === 0 ? 2 : 0, all = shape.triangles.filter((t) => Math.abs(t.n[across]) > 1e-9);
        for (let u = -a; u <= a; u += a > 2 ? 0.173 : 0.061) for (let v = low; v < height - 0.35; v += 0.119) {
          const hit = first({ triangles: all }, from(u, v), way);
          if (hit && !hit.outside && hit.piece.corners[0].kind !== GLASS) holes.push(`${side} ${u.toFixed(2)} ${v.toFixed(2)} ${hit.what}`);
        }
      }
      for (let x = -L; x <= L; x += 0.173) for (let z = -W; z <= W; z += 0.157) {
        const hit = first({ triangles: shape.triangles.filter((t) => Math.abs(t.n[1]) > 1e-9 && Math.min(t.a[0], t.a[0] + t.u[0], t.a[0] + t.w[0]) <= x && Math.max(t.a[0], t.a[0] + t.u[0], t.a[0] + t.w[0]) >= x) }, [x, 9, z], [0, -1, 0]);
        if (!hit && Math.abs(x) > L - 0.2 && Math.abs(z) > W - 0.12) continue; // seen from above the corners of a car are round
        if (!hit || (!hit.outside && hit.piece.corners[0].kind !== GLASS)) holes.push(`top ${x.toFixed(2)} ${z.toFixed(2)} ${hit?.what ?? 'nothing'}`);
      }
      assert.deepEqual(holes.slice(0, 12), [], `${DISTANCES[lod]}: ${holes.length} places`);
    }
  });

  // From the seats: only panes let one look out. Who passes a painted wall from behind, or the plate under the floor, looks through a gap and sees the road there.
  test(`${id}: one does not look out through its walls or its floor`, () => {
    const shape = look(id, 0), long = length > 7, L = length / 2, W = width / 2 - 0.1, side = long ? 0.15 : -0.33, walls = [], floors = [];
    let looks = 0;
    const out = (from, way) => {
      looks++;
      if (first(shape, from, way, (t) => t.corners[0].kind === GLASS || dot(t.n, way) < 0)) return;
      const hit = first(shape, from, way), at = from.map((v, k) => (v + way[k] * (hit?.away ?? 1)).toFixed(2)).join(' ');
      if (!hit || hit.piece.corners[0].kind === PAINT) walls.push(at);
      else if (+at.split(' ')[1] < 0.6 && Math.abs(hit.piece.n[1]) > Math.hypot(...hit.piece.n) * 0.7) floors.push(at);
    };
    for (const y of height > 3.8 ? [1.6, 3.35] : [long ? 1.9 : height * 0.72]) {
      for (const x of long ? [L - 2.9, 1, -1.5, 2.2 - L] : [0.35, -0.55]) {
        for (let i = 0; i < 500; i++) { // in all directions
          const up = 1 - (i * 2 + 1) / 500, flat = Math.sqrt(1 - up * up);
          out([x, y, side], [Math.cos(i * 2.4) * flat, up, Math.sin(i * 2.4) * flat]);
        }
        for (let a = -2.9; a < 3; a += 0.1) for (let z = -W; z <= W; z += 0.26) if (Math.abs(x + a) < L - 0.1) out([x, y, side], [a, 0.3 - y, z - side]); // down to the floor
      }
    }
    assert.deepEqual(floors.slice(0, 12), [], `${floors.length} of ${looks} looks go through the floor`);
    assert.ok(walls.length <= looks / 2000, `${walls.length} of ${looks} looks go through a wall: ${walls.slice(0, 12).join(', ')}`); // a slit that nobody notices may stay
  });
}
