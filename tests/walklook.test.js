// What the file of a station may change about the looks of a way on foot: `walk`, see src/stations/README.md.
// Run: node --test tests/walklook.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { KIND } from '../src/world/build.js';
import { boardAcross } from '../src/stations/parts.js';
import { joined, stations, world } from './place.js';

const { low, high } = joined('KG16', 'KJ14'), lists = [low, high].map((st) => stations.list[st.id]);
lists.forEach((s) => stations.need(s));

// Builds both stations anew with other looks, and gives what `check` finds there.
function withLook(walk, check) {
  const { file } = lists[0].own, before = file.walk;
  const again = () => lists.forEach((s) => { for (const part of ['inner', 'outer']) if (s[part]) stations.drop(s, part); stations.need(s); });
  file.walk = walk;
  try {
    again();
    return check();
  } finally {
    file.walk = before;
    again();
  }
}
const meshes = (s, part, material) => s[part].objects.filter((o) => o.material === material).reduce((n, o) => n + o.geometry.index.count, 0);

test('a file draws the outside of a piece itself, with glass, boards and walls', () => {
  const s = lists[1], glass = meshes(s, 'outer', stations.glass), boards = meshes(s, 'outer', s.own.material);
  withLook({ legs: { bridge: { outline: false, *shell(t, { y, high: h }) {
    t.b.use(0x336699, KIND.paint).box(0, 1, y, y + h, 0, 1);
    t.g.use(0xa9c8d0, KIND.glass).face([[0, y, 5], [1, y, 5], [1, y + 1, 5], [0, y + 1, 5]]);
    boardAcross(t, 'pintuC', 3, y + 1, 0, 2, 0.5, 1);
    t.wall(12, -9, 12, 9, y - 2, y + 40);
  } } } }, () => {
    assert.equal(meshes(s, 'outer', stations.glass), glass + 6, 'one pane');
    assert.equal(meshes(s, 'outer', s.own.material), boards + 6, 'one board');
    const { frame, y } = s.passage.plan.legs.find((l) => l.id === 'bridge'), at = (u, v) => [frame.x + u * frame.tx - v * frame.tz, frame.z + u * frame.tz + v * frame.tx];
    const [x0, z0] = at(11, 8), [x1, z1] = at(13, 8);
    assert.ok(world.solids.clear(x0, y + 30, z0, x1, y + 30, z1) < 1, 'its wall');
  });
});

test('a file puts things into a piece, with its own boards, below and above the ground', () => {
  const [a, c] = lists, before = [meshes(a, 'inner', a.own.lit), meshes(c, 'inner', c.own.material)], from = [];
  const inside = function* (t, leg, part) { from.push([leg.id, part.from, part.to]); boardAcross(t, 'pintuC', 1, leg.y + 1, 0, 1, 0.3, 1); };
  withLook({ legs: { up: { inside }, bridge: { inside } } }, () => {
    assert.deepEqual([meshes(a, 'inner', a.own.lit), meshes(c, 'inner', c.own.material)], [before[0] + 6, before[1] + 12]);
    assert.deepEqual(from, [['up', -Infinity, 36.5], ['up', 36.5, Infinity], ['bridge', -Infinity, Infinity]]);
  });
});
