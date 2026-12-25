// The looks of the trains: every kind is built at all three distances, stays inside the limits of job 9b, and no two lines look alike.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { buildCar, familyOf, layoutOf, LOOKS, seatsOf } from '../src/transit/cars.js';
import { outlineOf } from '../src/transit/noses.js';
import { DOORWAYS, Network } from '../src/transit/network.js';

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
for (const line of network.lines) line.family = familyOf(line.id);

// One line for every kind, as trainShapes() makes them.
const kinds = new Map();
for (const line of network.lines) if (!kinds.has(line.family)) kinds.set(line.family, line);

const LIMITS = [10000, 1600, 250]; // triangles of one car: near, from some metres away, from far away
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
  const inside = (l) => JSON.stringify([l.seat, l.seat2, l.ends, l.pattern, l.floor, l.wall, l.ceil, l.doorIn, l.pole, l.grip, l.strap, l.yPoles]);
  const list = [...kinds.keys()];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const [a, b] = [LOOKS[list[i]], LOOKS[list[j]]];
      assert.notEqual(outside(a), outside(b), `${list[i]} and ${list[j]} look alike outside`);
      assert.notEqual(inside(a), inside(b), `${list[i]} and ${list[j]} look alike inside`);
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
  for (const [family, line] of kinds) {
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
  for (const [family, line] of kinds) {
    const r = make(line, true, 0), p = r.solid.pos, look = LOOKS[family];
    let [maxX, maxZ, maxY, minY] = [-Infinity, 0, -Infinity, Infinity];
    for (let i = 0; i < p.length; i += 3) { maxX = Math.max(maxX, p[i]); maxY = Math.max(maxY, p[i + 1]); minY = Math.min(minY, p[i + 1]); maxZ = Math.max(maxZ, Math.abs(p[i + 2])); }
    assert.ok(maxX > line.carLen / 2 - 0.3 && maxX < line.carLen / 2 + 0.03, `${family}: the tip of the nose is at the end of the car (${maxX.toFixed(2)} of ${line.carLen / 2})`);
    assert.ok(maxZ < line.width / 2 + 0.06, `${family}: not wider than the car (${maxZ.toFixed(2)})`);
    assert.ok(maxY < look.high + 0.2 && maxY > look.high - 0.2, `${family}: as high as it says (${maxY.toFixed(2)})`);
    assert.ok(minY > -1.2, `${family}: nothing hangs far below the rails (${minY.toFixed(2)})`);
  }
});

test('a nose with a lamp has lamps that shine white in front and red behind (the flag of the lamp is set)', () => {
  for (const [family, line] of kinds) {
    const r = make(line, true, 0);
    assert.ok(r.solid.more, `${family}: the pieces that move or shine are marked`);
    let lamps = 0;
    for (let i = 0; i < r.solid.more.length; i += 4) if (r.solid.more[i + 2] === 1) lamps++;
    assert.ok(lamps > 0, `${family} has head lamps`);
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
