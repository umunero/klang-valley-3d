// A station that draws the whole room of its platforms itself: `whole` in its `room`, see src/stations/README.md. The usual code
// only keeps what people stand on, what holds them back, the tunnel and the doors that move with the train.

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { board } from '../src/stations/parts.js';
import { built, hung, painted } from './built.js';

const ROOM = 3.9, TUNNEL = 0x6f7376;
const floorOf = (s, lv) => s.st.ys[lv] - s.st.y + FLOOR;

// Every corner that is drawn, but for the moving doors: [along the platform, up from the rails, across it].
const corners = (s) => s.inner.objects.filter((o) => !o.geometry.isInstancedBufferGeometry).flatMap(({ geometry: { attributes: { position: p } } }) => Array.from({ length: p.count }, (_, i) => {
  const x = p.getX(i), z = p.getZ(i);
  return [x * s.st.tx + z * s.st.tz, p.getY(i), z * s.st.tx - x * s.st.tz];
}));

// Those of them in the room over a platform, but not where the escalators stand.
const inRoom = (s, lv) => {
  const p = s.L.platforms[lv], F = floorOf(s, lv);
  return corners(s).filter(([u, y, v]) => Math.abs(u) < s.L.end - 0.3 && (Math.abs(u) < 6 || Math.abs(u) > 20) && v > p.a(u) + 0.3 && v < p.b(u) - 0.3 && y > F - 0.02 && y < F + ROOM + 0.02);
};

const stand = (s, lv, u, v) => { const [x, z] = toWorld(s.st, u, v); return s.solids.floor(x, z, s.st.y + floorOf(s, lv) + 0.3, 0.6) - s.st.y; };
const middle = (p, u) => (p.a(u) + p.b(u)) / 2;

const usual = built('KG18A', undefined, {}), told = [];
const mine = built('KG18A', undefined, { room: { whole: true, *build(t, info) { told.push([info.level, info.F, info.end]); yield; } } });

test('without the switch the room of a platform is drawn as always', () => {
  for (const lv of [0, 1]) assert.ok(inRoom(usual, lv).length > 500, `${inRoom(usual, lv).length} corners on level ${lv}`);
});

test('with it nothing stands or hangs there, and the station is asked for both levels', () => {
  for (const lv of [0, 1]) assert.equal(inRoom(mine, lv).length, 0, `level ${lv}`);
  assert.deepEqual(told, [0, 1].map((lv) => [lv, floorOf(mine, lv), mine.L.end]));
});

test('people still stand on the platforms and stop at their walls and ends', () => {
  for (const lv of [0, 1]) {
    const p = mine.L.platforms[lv], y = mine.st.y + floorOf(mine, lv) + 1, back = p.edges[0] < 0 ? p.a : p.b, { end } = mine.L;
    for (const u of [-45, -24, 0, 3, 30, 45]) {
      assert.ok(Math.abs(stand(mine, lv, u, middle(p, u)) - floorOf(mine, lv)) < 0.01, `no floor at ${u} on level ${lv}`);
      const [x, z] = toWorld(mine.st, u, middle(p, u)), [a, c] = toWorld(mine.st, u, back(u) + Math.sign(back(u) - middle(p, u)) * 1.5);
      assert.ok(mine.solids.clear(x, y, z, a, y, c) < 1, `through the wall at ${u} on level ${lv}`);
    }
    for (const k of [-1, 1]) {
      const [x, z] = toWorld(mine.st, k * (end - 3), middle(p, k * end)), [a, c] = toWorld(mine.st, k * (end + 2), middle(p, k * end));
      assert.ok(mine.solids.clear(x, y, z, a, y, c) < 1, `over the end of level ${lv}`);
    }
  }
});

test('the tunnel and the doors that move with the train stay', () => {
  assert.equal(painted(mine, TUNNEL).length, painted(usual, TUNNEL).length);
  assert.equal(mine.gates.length, usual.gates.length);
  assert.ok(mine.gates.length >= 2);
});

test('nobody stands in the openings of a floor, where escalators pass through it', () => {
  const p = mine.L.platforms[1], v = middle(p, 30), hole = [[26, v - 1], [38, v - 1], [38, v + 1.1], [26, v + 1.1]];
  const s = built('KG18A', undefined, { room: { whole: true, openings: [[], [hole]], *build() {} } }), F = floorOf(s, 1);
  for (const u of [26.5, 32, 37.5]) assert.ok(!(stand(s, 1, u, v) > F - 1), `a floor in the opening at ${u}`);
  for (const [u, w] of [[24, v], [40, v], [32, v - 1.4], [32, v + 1.5]]) assert.ok(Math.abs(stand(s, 1, u, w) - F) < 0.01, `no floor beside it at ${u}, ${w.toFixed(1)}`);
  assert.ok(Math.abs(stand(s, 0, 32, middle(s.L.platforms[0], 32)) - floorOf(s, 0)) < 0.01, 'the other level has none');
});

test('where a stair of the station leads through the wall behind the platform, nothing is in the way', () => {
  const s = built('KG18A', undefined, { room: { whole: true, ways: [[], [[-40, -33]]], *build() {} } });
  const free = (lv, u) => {
    const p = s.L.platforms[lv], y = s.st.y + floorOf(s, lv) + 1, back = p.edges[0] < 0 ? p.a : p.b;
    return s.solids.clear(...[middle(p, u), back(u) + Math.sign(back(u) - middle(p, u)) * 1.5].map((v) => toWorld(s.st, u, v)).flatMap(([x, z]) => [x, y, z])) === 1;
  };
  for (const u of [-39.5, -36, -33.5]) assert.ok(free(1, u), `a wall at ${u}`);
  for (const [lv, u] of [[1, -40.5], [1, -32.5], [1, 36], [0, -36]]) assert.ok(!free(lv, u), `no wall at ${u} on level ${lv}`);
});

test('it has escalators of its own: the usual ones are not there', () => {
  assert.equal(usual.lifts.length, 4);
  assert.deepEqual(mine.lifts, []);
  // Nothing rises from the platforms: one stands on their floors or not at all.
  for (const lv of [0, 1]) for (let u = -40; u <= 40; u += 0.5) for (const v of [-10.5, -9.5, -8, -6]) {
    const [x, z] = toWorld(mine.st, u, v), up = mine.solids.floor(x, z, mine.st.y + floorOf(mine, lv) + 5.5, 0) - mine.st.y;
    assert.ok(Math.abs(up - floorOf(mine, lv)) < 0.01, `something at ${u}, ${v}, ${(up - floorOf(mine, lv)).toFixed(1)} m above level ${lv}`);
  }
});

test('boards for the rooms below the ground only have a picture of their own', () => {
  const y = 21, plate = { w: 64, h: 32, text: 'x' }, hang = (t, name, F, u) => board(t, name, [[u, F + 2, -5], [u + 1, F + 2, -5], [u + 1, F + 2.5, -5], [u, F + 2.5, -5]]), below = (t) => ({ ...t, signs: t.rooms });
  const room = { whole: true, *build(t, { F }) { hang(below(t), 'below', F, 0); hang(t, 'street', F, 3); }, *above(t) { hang(below(t), 'below', y, 6); } };
  const s = built('KG18A', undefined, { boards: { street: plate }, rooms: { below: plate }, room }), far = (material) => hung(s, material).map(([[u]]) => Math.round(u)).sort();
  assert.deepEqual(far(s.own.below), [0, 0, 6], 'those of `rooms`, one on each platform and one above them');
  assert.deepEqual(far(s.own.lit), [3, 3], 'and those that hang in the street too');
});
