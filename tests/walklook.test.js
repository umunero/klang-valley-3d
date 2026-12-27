// What the file of a station may change about the looks of a way on foot: `walk`, see src/stations/README.md.
// Run: node --test tests/walklook.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { KIND } from '../src/world/build.js';
import { boardAcross } from '../src/stations/parts.js';
import { look } from './drawn.js';
import { joined, stations, terrain, world } from './place.js';

const { low, high } = joined('KG16', 'KJ14'), lists = [low, high].map((st) => stations.list[st.id]);
lists[0].own.file.walk = undefined; // what is counted here is compared with a way that has no looks of its own
lists.forEach((s) => { for (const part of ['inner', 'outer']) if (s[part]) stations.drop(s, part); stations.need(s); });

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
const legs = lists[1].passage.plan.legs, leg = (id) => legs.find((l) => l.id === id);
// A place in the world, from one along a piece and across it
const spot = ({ frame }, u, v) => [frame.x + u * frame.tx - v * frame.tz, frame.z + u * frame.tz + v * frame.tx];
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
    const { y } = leg('bridge'), [x0, z0] = spot(leg('bridge'), 11, 8), [x1, z1] = spot(leg('bridge'), 13, 8);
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

test('a file draws the whole inside of a level piece itself, and closes it where the next one is narrower', () => {
  const [, s] = lists, { y, long, half, high: h } = leg('bridge'), usual = meshes(s, 'inner', stations.room), more = [];
  const room = function* (t, l) {
    more.push([l.id, typeof t.signs.item]);
    t.b.use(0x336699, KIND.paint).face([[0, y, -half], [0, y, half], [long, y, half], [long, y, -half]]);
    t.wall(1, -half, 1, half, y, y + h);
  };
  const empty = withLook({ legs: { bridge: { *room() {} } } }, () => meshes(s, 'inner', stations.room));
  assert.ok(empty < usual - 60, `nothing of the usual room is left: ${usual / 3} triangles, then ${empty / 3}`);
  withLook({ legs: { bridge: { room } } }, () => {
    assert.equal(meshes(s, 'inner', stations.room), empty + 6, 'only what the file draws');
    assert.equal(more[0][0], 'bridge');
    const [x0, z0] = spot(leg('bridge'), 0.5, 0), [x1, z1] = spot(leg('bridge'), 1.5, 0);
    assert.ok(world.solids.clear(x0, y + 1, z0, x1, y + 1, z1) < 1, 'its wall');
  });
});

test('what a file draws outside can come on top of the usual one', () => {
  const s = lists[1], usual = meshes(s, 'outer', stations.solid);
  const more = function* (t, { y }) { yield* t.usual(); t.b.use(0x336699, KIND.paint).face([[0, y, 5], [1, y, 5], [1, y + 1, 5], [0, y + 1, 5]]); };
  withLook({ legs: { up: { shell: more } } }, () => assert.equal(meshes(s, 'outer', stations.solid), usual + 6));
});

// Looks from the middle of a piece to the side at the height of the eyes: what comes first, and what behind the panes.
function sideways(id, u, k) {
  const l = leg(id), [x, z] = spot(l, u, 0), [x1, z1] = spot(l, u, k * 4), y = l.y + ((l.y2 - l.y) * u) / l.long + 1.7, there = [];
  for (const glass of [true, false]) {
    const { around, seen } = look([low, high], { glass });
    around({ x, y, z }, 6);
    there.push(seen(x, y, z, x1, y, z1)?.what ?? null);
  }
  return there;
}

test('on stairs one looks out of windows, as soon as they are above the ground', () => {
  const up = leg('up'), out = [], closed = [];
  for (let u = 1; u < up.long - 0.5; u += 0.7) {
    const floor = up.y + ((up.y2 - up.y) * u) / up.long, free = [-1, 1].every((k) => floor + 0.6 > terrain.at(...spot(up, u, k * 2.6)));
    for (const k of [-1, 1]) (free ? out : closed).push([u.toFixed(1), k, ...sideways('up', u, k)].join(' '));
  }
  assert.ok(out.length > 6 && closed.length > 20, `${out.length} and ${closed.length} places`);
  // Where a post stands between two panes, one looks out right beside it.
  const blind = out.filter((s) => !s.endsWith('a pane ')).filter((s) => { const [u, k] = s.split(' '); return sideways('up', +u + 0.15, +k).join(' ') !== 'a pane '; });
  assert.deepEqual(blind, []);
  assert.deepEqual(closed.filter((s) => !s.endsWith('a wall or a ceiling a wall or a ceiling')), []);
});

// Looks at a piece from outside, from its side k, at the height of its windows: what comes first?
function fromOutside(id, u, k) {
  const l = leg(id), [x, z] = spot(l, u, k * 7), [x1, z1] = spot(l, u, 0), y = l.y + 1.7, { around, seen } = look([low, high], { glass: true });
  around({ x, y, z }, 9);
  return seen(x, y, z, x1, y, z1)?.what ?? null;
}

test('windows on one side only: there one looks out, on the other side is a wall, also seen from the street', () => {
  const u = leg('bridge').long / 2 + 0.3, both = () => [-1, 1].map((k) => [sideways('bridge', u, k)[0], fromOutside('bridge', u, k)]);
  const pane = both()[0], wall = [sideways('up', 1, 1)[0], 'a wall or a ceiling'];
  assert.deepEqual(both(), [pane, pane]);
  assert.notDeepEqual(pane, wall);
  withLook({ legs: { bridge: { only: 1 } } }, () => assert.deepEqual(both(), [wall, pane]));
  withLook({ legs: { bridge: { only: -1 } } }, () => assert.deepEqual(both(), [pane, wall]));
});
