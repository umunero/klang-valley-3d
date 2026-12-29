// The looks of the trains: every kind is built at all three distances, stays inside the limits of job 9b, and no two lines look alike.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { buildCar, familyOf, SECOND, layoutOf, LOOKS, numberDecals, outline, seatsOf, waysOf } from '../src/transit/cars.js';
import { Build } from '../src/world/build.js';
import { DETAIL, nose, outlineOf, rimOf, skinOf } from '../src/transit/noses.js';
import { DOORWAYS, Network } from '../src/transit/network.js';
import { Ride } from '../src/transit/travel.js';

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
for (const line of network.lines) line.family = familyOf(line.id);

// One line for every kind, as trainShapes() makes them.
const kinds = new Map();
for (const line of network.lines) if (!kinds.has(line.family)) kinds.set(line.family, line);
// And the newer kind of the lines that have two: every car of it is checked like any other.
const every = new Map(kinds);
for (const [family, line] of kinds) if (SECOND[family]) every.set(SECOND[family], { id: line.id, family: SECOND[family], cars: line.cars, carLen: line.carLen, width: line.width });

// Triangles of one car: near, from some metres away, from far away. Near is only the car around the player and those that begin within `seats` metres of the
// camera (settings.js: 3 on the weakest devices, 5, 22, 40), so one to three cars at a time have the whole inside. All others are what counts in a city full of trains.
const LIMITS = [14000, 1600, 250];
const triangles = (r) => (r.solid.idx.length + (r.glass ? r.glass.idx.length : 0)) / 3;
const make = (line, end, level) => buildCar({ len: line.carLen, width: line.width, doors: DOORWAYS[line.id], look: LOOKS[line.family], end, plain: level > 0, far: level > 1 });

test('every line has a kind of train with a look of its own', () => {
  assert.equal(kinds.size, 7, 'Kelana Jaya, Ampang and Sri Petaling, Shah Alam, Kajang, Putrajaya, KLIA Transit, Monorail');
  for (const line of network.lines) assert.ok(LOOKS[line.family], `${line.id} has a look`);
  assert.equal(familyOf('KG'), 'KG');
  assert.equal(familyOf('PY'), 'PY', 'Putrajaya is no longer Kajang');
  assert.equal(familyOf('SP'), familyOf('AG'), 'the two lines of Ampang drive the same train');
});

test('no two kinds look alike: outside and inside', () => {
  const outside = (l) => JSON.stringify([l.body, l.endBody, l.door, l.band, l.lines, l.wedge, l.face?.skin, l.face?.decals?.map((d) => [d.s, d.color])]);
  const list = [...kinds.keys()];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const [a, b] = [LOOKS[list[i]], LOOKS[list[j]]];
      assert.notEqual(outside(a), outside(b), `${list[i]} and ${list[j]} look alike outside`);
      // Inside, most of what one sees first is another one, not only one colour: seats, floor, ceiling, handles, poles, the map over the door.
      const other = ['bench', 'seats', 'floor', 'ceil', 'lamp', 'strap', 'grip', 'post', 'middle', 'board', 'rail'].filter((key) => JSON.stringify(a.room[key]) !== JSON.stringify(b.room[key]));
      assert.ok(other.length >= 5, `${list[i]} and ${list[j]} look alike inside, only ${other} are different`);
      assert.ok(a.face && b.face, 'every kind has a face of its own');
      assert.notEqual(JSON.stringify(a.face), JSON.stringify(b.face), `${list[i]} and ${list[j]} have the same face`);
    }
  }
});

test('the noses keep their length, so doors and seats stay where they were', () => {
  const nose = { KJ: 1.35, AG: 1.0, SA: 1.7, KG: 1.5, PY: 1.5, KT: 2.6, MR: 1.15 };
  for (const [family, length] of Object.entries(nose)) assert.equal(LOOKS[family].nose, length, family);
  for (const line of network.lines) {
    for (const end of [false, true]) {
      const { doors, cuts } = layoutOf(line, end);
      assert.equal(doors.length, DOORWAYS[line.id]);
      assert.ok(Math.abs(cuts.at(-1) - (line.carLen / 2 - (end ? LOOKS[line.family].nose : 0.16))) < 1e-9);
      assert.ok(seatsOf(line, end).length >= 10);
    }
  }
});

test('every kind is built at three distances inside the limits, without broken numbers', (t) => {
  for (const [family, line] of every) {
    for (const end of [true, false]) {
      const counts = [0, 1, 2].map((level) => {
        const r = make(line, end, level), n = triangles(r), verts = r.solid.pos.length / 3;
        assert.ok(n > 50, `${family} is not empty`);
        assert.ok(n <= LIMITS[level], `${family} ${end ? 'end' : 'middle'} car at level ${level} has ${n} triangles, the limit is ${LIMITS[level]}`);
        assert.ok(r.solid.pos.every(Number.isFinite), `${family}: every number is finite`);
        assert.ok(r.solid.idx.every((i) => i < verts), `${family}: every triangle points to a corner`);
        if (level === 2) assert.equal(r.glass, null, 'no glass far away');
        return n;
      });
      t.diagnostic(`${family} ${end ? 'end' : 'middle'}: ${counts.join(' / ')} triangles`);
    }
  }
});

test('an end car stays inside its outline, and the nose does not make the train longer', () => {
  for (const [family, line] of every) {
    const r = make(line, true, 0), p = r.solid.pos, look = LOOKS[family];
    let [maxX, maxZ, maxY, minY] = [-Infinity, 0, -Infinity, Infinity];
    for (let i = 0; i < p.length; i += 3) { maxX = Math.max(maxX, p[i]); maxY = Math.max(maxY, p[i + 1]); minY = Math.min(minY, p[i + 1]); maxZ = Math.max(maxZ, Math.abs(p[i + 2])); }
    assert.ok(maxX > line.carLen / 2 - 0.3 && maxX < line.carLen / 2 + 0.03, `${family}: the tip of the nose is at the end of the car (${maxX.toFixed(2)} of ${line.carLen / 2})`);
    assert.ok(maxZ < line.width / 2 + 0.06, `${family}: not wider than the car (${maxZ.toFixed(2)})`);
    assert.ok(maxY < look.high + 0.2 && maxY > look.high - 0.2, `${family}: as high as it says (${maxY.toFixed(2)})`);
    assert.ok(minY > -1.2, `${family}: nothing hangs far below the rails (${minY.toFixed(2)})`);
  }
});

test('a nose with a lamp has lamps that shine white in front and red behind (the flag of the lamp is set), at every distance', () => {
  for (const [family, line] of every) {
    for (const level of [0, 1, 2]) {
      const r = make(line, true, level);
      assert.ok(r.solid.more, `${family}: the pieces that move or shine are marked`);
      let lamps = 0;
      for (let i = 0; i < r.solid.more.length; i += 4) {
        if (r.solid.more[i + 2] !== 1) continue;
        lamps++;
        const v = i / 4;
        assert.ok([0, 1, 2].every((k) => r.solid.paint[v * 4 + k] >= 160), `${family}: a lamp is a light colour, which the shader shows white in front and red behind`);
      }
      assert.ok(lamps >= 16, `${family} has head lamps at distance ${level} (${lamps} points): a train from far away comes out of the dark without them`);
    }
  }
});

test('every painted area and bulge on a nose is convex, and every bulge stands on the skin', () => {
  for (const [family, look] of Object.entries(LOOKS)) {
    const shapes = [...(look.face.decals ?? []), ...(look.face.bulges ?? [])];
    for (const d of shapes) {
      for (const round of [1, 2, 5]) {
        const loop = outlineOf(d, round), area = loop.reduce((a, [z, y], i) => { const [z2, y2] = loop[(i + 1) % loop.length]; return a + z * y2 - z2 * y; }, 0);
        const turns = loop.map(([az, ay], i) => { const [bz, by] = loop[(i + 1) % loop.length], [cz, cy] = loop[(i + 2) % loop.length]; return Math.sign((bz - az) * (cy - by) - (by - ay) * (cz - bz)) * Math.sign(area); });
        assert.ok(turns.every((t) => t >= 0), `${family}: a ${d.s} is not convex (round ${round})`);
      }
    }
    for (const m of look.face.bulges ?? []) assert.ok(m.out > 0 && m.out < 0.6 && m.c.length === 2, `${family}: a bulge stands out a little`);
  }
});

test('a taper has rows from the top down, and its width stays inside the car', () => {
  for (const [family, look] of Object.entries(LOOKS)) {
    for (const d of [...(look.face.decals ?? []), ...(look.face.bulges ?? [])].filter((x) => x.s === 'taper')) {
      d.rows.forEach(([y, half], i) => { if (i) assert.ok(y < d.rows[i - 1][0], `${family}: rows go down`); assert.ok(half >= 0 && half < 2, `${family}: a sensible width`); });
    }
  }
});

// The end of a car seen from the front is drawn on a grid of cells of 2 cm: every triangle of the nose (skin and painted areas) marks the cells
// it covers. A hole is a cell inside the outline that nothing covers.
function holesOf(family, line, detail) {
  const look = LOOKS[family], W = line.width / 2, rim = rimOf(outline(W, look.high, look.low));
  const S = skinOf(look.face, look.nose, rim), b = new Build();
  nose(b, { f: look.face, xa: 0, L: look.nose, line: outline(W, look.high, look.low), detail });
  const cell = 0.02, nz = Math.ceil((2 * W) / cell), ny = Math.ceil((look.high + 0.1) / cell), seen = new Uint8Array(nz * ny), p = b.pos, idx = b.idx;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, c, d] = [idx[t], idx[t + 1], idx[t + 2]].map((i) => [p[i * 3 + 2], p[i * 3 + 1]]); // [z, y]
    const z0 = Math.max(0, Math.floor((Math.min(a[0], c[0], d[0]) + W) / cell)), z1 = Math.min(nz - 1, Math.ceil((Math.max(a[0], c[0], d[0]) + W) / cell));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], c[1], d[1]) / cell)), y1 = Math.min(ny - 1, Math.ceil(Math.max(a[1], c[1], d[1]) / cell));
    const edge = (u, v, z, y) => (v[0] - u[0]) * (y - u[1]) - (v[1] - u[1]) * (z - u[0]);
    for (let j = y0; j <= y1; j++) {
      for (let i = z0; i <= z1; i++) {
        const z = (i + 0.5) * cell - W, y = (j + 0.5) * cell, e = [edge(a, c, z, y), edge(c, d, z, y), edge(d, a, z, y)];
        if (e.every((v) => v >= -1e-9) || e.every((v) => v <= 1e-9)) seen[j * nz + i] = 1;
      }
    }
  }
  // What the skin has to cover: the corners of its outer ring joined by straight lines, a little smaller (3 %).
  const c = look.face.c, ring = Array.from({ length: DETAIL[detail].segs }, (_, j) => { const a = (j / DETAIL[detail].segs) * Math.PI * 2, r = S.radius(a) * 0.97; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
  const inside = (z, y) => {
    let n = false;
    for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) if (ring[i][1] > y !== ring[k][1] > y && z < ((ring[k][0] - ring[i][0]) * (y - ring[i][1])) / (ring[k][1] - ring[i][1]) + ring[i][0]) n = !n;
    return n;
  };
  const holes = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nz; i++) {
      const z = (i + 0.5) * cell - W, y = (j + 0.5) * cell;
      if (!seen[j * nz + i] && inside(z, y)) holes.push([+z.toFixed(2), +y.toFixed(2)]);
    }
  }
  return holes;
}

test('a nose has no holes: every place inside the outline is covered by the skin or by a painted area', () => {
  for (const [family, line] of every) {
    for (const detail of ['near', 'plain', 'far']) {
      const holes = holesOf(family, line, detail);
      assert.equal(holes.length, 0, `${family} (${detail}) has ${holes.length} cells with a hole, for example at z ${holes[0]?.[0]}, y ${holes[0]?.[1]}`);
    }
  }
});

test('the number above the window of Kelana Jaya is printed bars, not a box, in the order one reads them from the front', () => {
  const bars = numberDecals('167', [0, 3.36], 0.2, 0x1a1d20);
  assert.equal(bars.length, 9, 'a 1 is one bar, a 6 is six, a 7 is two');
  const box = (d) => { const z = d.pts.map((q) => q[0]), y = d.pts.map((q) => q[1]); return [Math.min(...z), Math.max(...z), Math.min(...y), Math.max(...y)]; };
  const boxes = bars.map(box);
  for (const [z0, z1, y0, y1] of boxes) assert.ok(Math.min(z1 - z0, y1 - y0) < 0.04, 'every bar is thin: there is no black box');
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i], boxes[j]];
      assert.ok(a[1] <= b[0] + 1e-9 || b[1] <= a[0] + 1e-9 || a[3] <= b[2] + 1e-9 || b[3] <= a[2] + 1e-9, `bars ${i} and ${j} overlap`);
    }
  }
  const [one, six, seven] = [boxes.slice(0, 1), boxes.slice(1, 7), boxes.slice(7)], lowest = (g) => Math.min(...g.map((q) => q[0])), highest = (g) => Math.max(...g.map((q) => q[1]));
  assert.ok(lowest(one) > highest(six) && lowest(six) > highest(seven), 'the 1 is on the left of the picture, which is the largest z');
  const all = [one, six, seven].flat(), [zLow, zHigh, yLow, yHigh] = [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[1])), Math.min(...all.map((q) => q[2])), Math.max(...all.map((q) => q[3]))];
  assert.ok(Math.abs(yHigh - yLow - 0.2) < 1e-9 && Math.abs((yHigh + yLow) / 2 - 3.36) < 1e-9, 'the number is 0.2 m high, with its middle at 3.36 m');
  assert.ok(zHigh - zLow > 0.3 && zHigh - zLow < 0.4, `the number is about 0.35 m wide (${(zHigh - zLow).toFixed(3)})`);
  const kj = LOOKS.KJ.face.decals;
  assert.ok(!kj.some((d) => d.s === 'rrect' && d.c[1] > 3.2 && d.w > 0.1), 'no black box above the window');
  assert.equal(kj.filter((d) => d.s === 'ellipse' && d.mirror && d.c[1] > 3.2).length, 2, 'a dark ring and a red lens for the small lamps in the upper corners');
});

test('the stripe along the roof edge of KLIA Transit runs the length of every car on the slanted wall and goes on over the shoulder of the nose', () => {
  const line = kinds.get('KT'), look = LOOKS.KT, W = line.width / 2, { color, from, to } = look.roofLine;
  const rgb = [(color >> 16) & 255, (color >> 8) & 255, color & 255], X = line.carLen / 2 - 0.16;
  for (const end of [true, false]) {
    const x1 = X - (end ? look.nose : 0) + (end ? 0.16 : 0);
    for (const level of [0, 1, 2]) {
      const r = make(line, end, level), p = r.solid.pos, c = r.solid.paint, body = [], nose = [];
      for (let i = 0; i < p.length / 3; i++) {
        if (c[i * 4] !== rgb[0] || c[i * 4 + 1] !== rgb[1] || c[i * 4 + 2] !== rgb[2]) continue;
        const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
        if (y < from - 1e-3 || y > to + 1e-3 || Math.abs(z) < W * 0.8) continue; // only the shoulder: not the stripe round the visor, not the seats
        (x <= x1 + 1e-3 ? body : nose).push([x, y, z]);
      }
      const where = `${end ? 'end' : 'middle'} car at level ${level}`;
      assert.equal(body.length, 8, `${where}: one band of four corners on each side`);
      assert.ok(Math.abs(Math.min(...body.map((q) => q[0])) + X) < 1e-3 && Math.abs(Math.max(...body.map((q) => q[0])) - x1) < 1e-3, `${where}: from one end of the car body to the other`);
      assert.ok(body.every(([, y, z]) => Math.abs(y - from) < 1e-3 || Math.abs(y - to) < 1e-3) && body.every(([, , z]) => Math.abs(z) > W * 0.82 && Math.abs(z) < W * 0.95 + 0.02), `${where}: on the slanted wall, between the two heights`);
      if (end) assert.ok(nose.length > 0, `${where}: the stripe goes on over the shoulder of the nose`);
      else assert.equal(nose.length, 0, `${where}: a middle car has no nose`);
    }
  }
});

test('the end cars of the Monorail are white next to the nose, their red goes down over a white skirt in a long curve, and far away it is all red', () => {
  const line = kinds.get('MR'), look = LOOKS.MR, W = line.width / 2, X = line.carLen / 2 - 0.16, x1 = X - look.nose + 0.16, red = [(look.endBody >> 16) & 255, (look.endBody >> 8) & 255, look.endBody & 255];
  const sideRed = (r, ok) => {
    const p = r.solid.pos, c = r.solid.paint, out = [];
    for (let i = 0; i < p.length / 3; i++) {
      if (c[i * 4] !== red[0] || c[i * 4 + 1] !== red[1] || c[i * 4 + 2] !== red[2]) continue;
      const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
      if (Math.abs(z) > W * 0.92 && ok(x, y)) out.push([x, y, z]);
    }
    return out;
  };
  const tris = (r) => r.solid.idx.length / 3;
  const near = make(line, true, 0), plain = make(line, true, 1), far = make(line, true, 2), middle = make(line, false, 0);
  // Next to the nose, between the sill and the roof, there is no red: the panel is white.
  for (const [name, r] of [['near', near], ['plain', plain]]) assert.equal(sideRed(r, (x, y) => x > x1 - look.cabWhite + 0.02 && y > 0.8 && y < 2.8).length, 0, `${name}: the panel next to the nose is not white`);
  // The red goes down below the sill at the cab end (a long way) and stops higher and higher towards the joint.
  for (const [name, r] of [['near', near], ['plain', plain]]) {
    const low = (from, to) => Math.min(...sideRed(r, (x, y) => x > from && x < to && y < 0.8).map(([, y]) => y));
    const atCab = low(x1 - look.cabWhite - 1.2, x1 - look.cabWhite + 0.01), atJoint = low(-X - 0.01, -X + 1.2);
    assert.ok(atCab < 0, `${name}: at the cab end the red reaches down to ${atCab}`);
    assert.ok(atJoint - atCab > 0.5, `${name}: the red must rise towards the joint (${atCab} to ${atJoint})`);
  }
  // Far away it is red all the way down, as before.
  assert.ok(sideRed(far, (x, y) => y < -0.5).length > 0, 'far: red skirt');
  // A middle car has no red below the sill: its wedges stand higher.
  assert.equal(sideRed(middle, (x, y) => y < 0.8).length, 0);
  assert.ok(tris(plain) < tris(near) && tris(far) < tris(plain));
});

test('the blue line of Ampang starts low behind the nose of an end car and climbs in an S, and runs straight everywhere else', () => {
  const line = kinds.get('AG'), look = LOOKS.AG, W = line.width / 2, X = line.carLen / 2 - 0.16, x1 = X - look.nose + 0.16, blue = [0x2e, 0x4f, 0xa3], high = look.lines[0][1];
  const ys = (r, ok) => {
    const p = r.solid.pos, c = r.solid.paint, out = [];
    for (let i = 0; i < p.length / 3; i++) {
      if (c[i * 4] !== blue[0] || c[i * 4 + 1] !== blue[1] || c[i * 4 + 2] !== blue[2]) continue;
      const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
      if (Math.abs(z) > W * 0.9 && y < 1.5 && ok(x)) out.push([x, y]);
    }
    return out;
  };
  for (const level of [0, 1]) {
    const r = make(line, true, level), nosePanel = ys(r, (x) => x > x1 - 1.4), behind = ys(r, (x) => x < x1 - 3);
    assert.ok(nosePanel.length > 8, `level ${level}: the S is drawn next to the nose`);
    const low = Math.min(...nosePanel.map(([, y]) => y)), top = Math.max(...nosePanel.map(([, y]) => y));
    assert.ok(low < high - look.lineRise + 0.02 && top <= high + 0.08 + 1e-6, `level ${level}: it starts ${high - low} m low`);
    // It climbs: the further from the nose, the higher, never down again.
    const lows = [...new Set(nosePanel.map(([x]) => x))].sort((a, b) => a - b).map((x) => Math.min(...nosePanel.filter(([q]) => q === x).map(([, y]) => y)));
    assert.ok(lows.every((y, k) => k === 0 || y <= lows[k - 1] + 1e-9), `level ${level}: the line must only climb towards the rear`);
    assert.ok(behind.every(([, y]) => y >= high - 1e-6 && y <= look.lines[0][2] + 1e-6), `level ${level}: straight behind the first door`);
  }
  for (const [name, r] of [['middle car', make(line, false, 0)], ['far', make(line, true, 2)]]) assert.ok(ys(r, () => true).every(([, y]) => y >= high - 1e-6), `${name}: runs straight`);
});

test('in the first and the last car neither the person nor the camera gets past the wall behind the nose, and the last door can still be used', () => {
  for (const [family, line] of every) {
    const look = LOOKS[family], half = line.carLen / 2, wall = half - look.nose + 0.02, doors = layoutOf(line, true).doors;
    const last = line.cars - 1, real = network.lines.find((l) => l.id === line.id), ways = [false, true].map((end) => waysOf(real, end, look));
    const rider = (more) => Object.assign(Object.create(Ride.prototype), { line, look, ways, camera: 0, past: 0, lz: NaN }, more);
    const far = Ride.prototype.ends.call({ line, look, car: last })[1], start = Ride.prototype.ends.call({ line, look, car: 0 })[0];
    assert.equal(start, -far, `${family}: both ends are alike`);
    assert.ok(far <= wall - 0.3 - 0.1, `${family}: the person stops ${(wall - far).toFixed(2)} m before the wall, the desk in front of it is 0.3 m deep`);
    assert.ok(far >= Math.max(...doors) + 0.3, `${family}: the last door (${Math.max(...doors).toFixed(2)} m) can be reached and used, the limit is ${far.toFixed(2)} m`);
    // The camera, pushed far towards the end of the first and the last car.
    const eye = (car, x) => {
      const c = { x, z: 0 }, game = { follow: { first: false, now: 1, far: 1, pitch: 0, yaw: 0, update() {}, sees: () => true }, player: { x: -50, y: 0, z: 0, sit: 0, visible: true }, terrain: { at: () => 0 }, world: { underground: false }, camera: { position: c }, travel: { inside: 0 } };
      rider({ game, car }).see(0.016, { x: 0, y: 0, z: 0, c: 1, s: 0 });
      return c.x;
    };
    assert.ok(eye(last, 100) <= wall - 0.1 && eye(last, 100) > far, `${family}: the camera stays ${(wall - eye(last, 100)).toFixed(2)} m before the wall, further than the person`);
    assert.ok(-eye(0, -100) <= wall - 0.1, `${family}: the same at the front of the first car`);
    assert.ok(eye(1, 100) > half, `${family}: the cars in between are not limited`);
    // A look without a wall of its own keeps the old limits.
    const open = { ...look, face: undefined };
    assert.equal(Ride.prototype.ends.call({ line, look: open, car: last })[1], half - look.nose * 0.62 - 0.42, `${family}: the old limit of the person`);
    const old = (car, x) => {
      const c = { x, z: 0 }, game = { follow: { first: false, now: 1, far: 1, pitch: 0, yaw: 0, update() {}, sees: () => true }, player: { x: -50, y: 0, z: 0, sit: 0, visible: true }, terrain: { at: () => 0 }, world: { underground: false }, camera: { position: c }, travel: { inside: 0 } };
      rider({ game, car, look: open }).see(0.016, { x: 0, y: 0, z: 0, c: 1, s: 0 });
      return c.x;
    };
    assert.equal(old(last, 100), half - look.nose * 0.5, `${family}: the old limit of the camera`);
  }
});
