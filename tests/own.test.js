// What the shared code in src/transit/stations.js does with things a station brings of its own (see src/stations/README.md),
// and what it does where they are missing. Run: node --test tests/own.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { Player } from '../src/life/player.js';
import { know } from '../src/stations/index.js';
import { Guide } from '../src/transit/guide.js';
import { built, hung, terrain } from './built.js';

// How many corners each of its things has.
const corners = (s) => [...s.outer.objects, ...s.inner.objects].map((o) => o.geometry.attributes.position.count);

test('an exit that names a board gets the usual sign as long as its station has no file', () => {
  const named = built('KJ35', (st) => (st.exits = st.exits.map((e) => ({ ...e, board: 'mall' }))));
  assert.ok(named.exits.every((e) => e.board === 'mall') && !named.own);
  assert.deepEqual(corners(named), corners(built('KJ35')));
});

// Somebody on the platform of a station below ground, u along it and v across it from the middle of the escalators.
function somebody({ st, solids }, lift, u, v) {
  const player = Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 }), [x, z] = toWorld(st, u, lift.z + v);
  player.place(x, st.y + lift.y, z);
  return {
    player,
    // How far they are along the platform, and from the middle of the escalators.
    get u() { return (player.x - st.x) * st.tx + (player.z - st.z) * st.tz; },
    get v() { return (player.z - st.z) * st.tx - (player.x - st.x) * st.tz - lift.z; },
    get up() { return player.y - st.y - lift.y; },
    to(p) { player.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(player.x - p[0], player.z - p[1]), { solids }); },
  };
}

// One platform between the tracks, one beside each track, and two above each other.
for (const code of ['KJ10', 'KG17', 'PY23', 'KJ9']) {
  test(`below ground at ${code} one walks on an escalator, not on the edges between the two`, () => {
    const s = built(code), { st } = s;
    assert.equal(st.kind, 'under');
    for (const l of s.lifts) {
      for (const v of [-0.7, -0.3, 0, 0.3, 0.7]) {
        const one = somebody(s, l, l.x + l.k * 1.4, v), [x, z] = toWorld(st, l.x - l.k * 5, l.z + v);
        for (let i = 0; i < 150 && one.up < 1.8; i++) {
          one.to([x, z]);
          if (one.up > 0.6) assert.ok(Math.abs(one.v) > 0.3, `${one.v.toFixed(2)} m from the middle, ${one.up.toFixed(1)} m up`);
        }
        assert.ok(one.up >= 1.8, `stuck ${(one.u - l.x).toFixed(2)} m from the foot, ${one.v.toFixed(2)} m beside the middle`);
      }
      // Led by the guide, from everywhere on the platform before them.
      let led = 0;
      for (const v of [-3, -2.2, -1.2, 0, 1.2, 2.2, 3]) {
        const u = l.x + l.k * 2, one = somebody(s, l, u, v), guide = { game: { stations: s.all, player: one.player }, away: Guide.prototype.away };
        const { x, y, z } = one.player;
        if (Math.abs(s.solids.floor(x, z, y + 0.3, 0.6) - y) > 0.1 || s.solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit) continue; // no platform there
        led++;
        for (let i = 0; i < 600 && one.up < 1.8; i++) {
          const to = Guide.prototype.escalator.call(guide, st, l.platform);
          one.to([to.x, to.z]);
          if (one.up > 0.6) assert.ok(one.v > 0.3 && one.v < 0.8, `led ${one.v.toFixed(2)} m from the middle, ${one.up.toFixed(1)} m up`);
        }
        assert.ok(one.up >= 1.8, `the guide does not lead up from ${u}, ${v}: ${one.u.toFixed(1)}, ${one.v.toFixed(1)}`);
      }
      assert.ok(led >= 3, `${led} places`);
    }
  });
}

// ---------- the look of a platform below ground ----------

// All corners in one colour, as [along the platform, up from the rails, across it].
function painted(s, hex, part = 'inner') {
  const want = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], { tx, tz } = s.st, out = [];
  for (const { geometry: { attributes: { position: p, aPaint: c } } } of s[part].objects) {
    for (let i = 0; c && i < c.count; i++) {
      if (want.some((v, k) => c.array[i * c.itemSize + k] !== v)) continue;
      const x = p.getX(i), z = p.getZ(i);
      out.push([x * tx + z * tz, p.getY(i), z * tx - x * tz]);
    }
  }
  return out;
}
const middle = (s, u) => (s.L.platforms[0].a(u) + s.L.platforms[0].b(u)) / 2;
// The corners of every column for itself: along the platform there are metres between two.
function apart(points) {
  const out = [];
  for (const p of [...points].sort((q, r) => q[0] - r[0])) {
    if (out.length && p[0] - out.at(-1).at(-1)[0] < 2) out.at(-1).push(p);
    else out.push([p]);
  }
  return out;
}

// How close to a place on the platform somebody gets who walks there from u, v.
function closest(s, [u, v], [u1, v1]) {
  const y = s.st.y + FLOOR;
  let [x, z] = toWorld(s.st, u, v);
  const [tx, tz] = toWorld(s.st, u1, v1);
  for (let i = 0; i < 60; i++) {
    const d = Math.hypot(tx - x, tz - z);
    if (d < 0.06) return 0;
    ({ x, z } = s.solids.push(x + ((tx - x) / d) * 0.05, z + ((tz - z) / d) * 0.05, 0.32, y + 0.45, y + 1.75));
  }
  return Math.hypot(tx - x, tz - z);
}

const GREY = 0x81868a, TEAL = 0x1c9aa0;

test('a platform below ground can have square columns in its own colour', () => {
  const s = built('KJ10', undefined, { room: { column: { wide: 1.2, deep: 0.8, color: GREY } } }), columns = apart(painted(s, GREY));
  assert.ok(columns.length >= 4, `${columns.length} columns`);
  for (const mine of columns) {
    const us = mine.map((p) => p[0]), ys = mine.map((p) => p[1]), vs = mine.map((p) => p[2]);
    const u = (Math.min(...us) + Math.max(...us)) / 2, v = middle(s, u), near = u.toFixed(1);
    assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - 1.2) < 0.01 && Math.abs(Math.max(...vs) - v - 0.4) < 0.05 && Math.abs(v - Math.min(...vs) - 0.4) < 0.05, `the shape at ${near}`);
    assert.ok(Math.abs(Math.min(...ys) - FLOOR) < 0.02 && Math.max(...ys) > FLOOR + 3.8, `from the floor to the ceiling at ${near}`);
    // Whoever walks at it stands before its side, not inside it, and not far off.
    assert.ok(Math.abs(closest(s, [u, v + 1.6], [u, v]) - 0.72) < 0.06, `from beside it: ${closest(s, [u, v + 1.6], [u, v])}`);
    assert.ok(Math.abs(closest(s, [u - 1.8, v], [u, v]) - 0.92) < 0.06, `along the platform: ${closest(s, [u - 1.8, v], [u, v])}`);
    // The coloured ring of the round ones is gone.
    assert.ok(!painted(s, s.color).some(([a, y, c]) => Math.hypot(a - u, c - v) < 0.5 && y > FLOOR + 1.9 && y < FLOOR + 2.7), `a ring at ${near}`);
  }
});

test('a platform below ground can do without columns', () => {
  const usual = built('KJ10'), none = built('KJ10', undefined, { room: { column: false } });
  // Along the middle of the platform, between the benches: the usual columns are in the way there.
  const stops = (s) => Array.from({ length: 140 }, (_, i) => i * 0.5 - 35).filter((u) => closest(s, [u, middle(s, u) + 1.4], [u, middle(s, u)]) > 0.6).length;
  assert.ok(stops(usual) > stops(none) + 4, `${stops(usual)} places before, ${stops(none)} now`);
  assert.ok(!painted(none, none.color).some(([u, y, v]) => Math.abs(v - middle(none, u)) < 0.5 && y > FLOOR + 1.9 && y < FLOOR + 2.7));
});

test('a station is told where the columns of its platform stand', () => {
  const told = (column) => {
    let list;
    const s = built('KJ10', undefined, { room: { column, *build(t, { columns }) { yield (list = columns); } } });
    return { s, list };
  };
  const { s, list } = told({ wide: 1.2, color: GREY }), seen = apart(painted(s, GREY)).map((mine) => (Math.min(...mine.map((p) => p[0])) + Math.max(...mine.map((p) => p[0]))) / 2);
  assert.ok(seen.length >= 4);
  assert.deepEqual(list.map((u) => u.toFixed(2)), seen.map((u) => u.toFixed(2)));
  assert.deepEqual(told(false).list, []);
});

test('the ceiling over the platform doors can have a colour of its own, and is as flat as the rest then', () => {
  const SLATS = 0x555a5f, usual = built('KJ10'), s = built('KJ10', undefined, { room: { edge: TEAL } }), mine = painted(s, TEAL);
  const over = (points) => points.filter(([u, , v]) => usual.L.platforms.some((p) => Math.min(Math.abs(v - p.a(u)), Math.abs(v - p.b(u))) < 0.05));
  assert.ok(over(painted(usual, SLATS)).length > 40);
  assert.equal(over(painted(s, SLATS)).length, 0);
  assert.equal(over(mine).length, over(painted(usual, SLATS)).length);
  const low = painted(usual, SLATS)[0][1];
  for (const [, y] of mine) assert.ok(Math.abs(y - low - 0.25) < 0.01, `${(y - low).toFixed(2)} m above the slats`);
});

test('a station can have escalators and platform doors in its own colours', () => {
  const s = built('KJ10', undefined, { escalator: TEAL, room: { screens: { frame: 0x101214, header: 0x202224, strip: 0x303234 } } });
  const edge = (hex) => painted(s, hex).filter(([u, y, v]) => s.L.platforms.some((p) => Math.min(Math.abs(v - p.a(u)), Math.abs(v - p.b(u))) < 0.3 && y >= FLOOR));
  for (const hex of [0x101214, 0x202224, 0x303234]) assert.ok(edge(hex).length > 40, `${hex.toString(16)}: ${edge(hex).length} corners`);
  const sides = painted(s, TEAL);
  for (const l of s.lifts) assert.ok(sides.some(([u, , v]) => Math.abs(u - l.x) < 0.2 && Math.abs(v - l.z) < 1.2), 'an escalator in another colour');
  assert.equal(painted(built('KJ10'), TEAL).length, 0);
});

test('adverts hang on the glass between the platform doors, and never over a door', () => {
  const boards = { ad: { text: 'Advert', back: '#0a7', w: 256, h: 512 } };
  for (const ads of [true, ['ad']]) {
    const s = built('KJ10', undefined, { boards, room: { screens: { ads } } }), all = hung(s, ads === true ? s.all.poster : s.own.lit);
    for (const e of s.edges) {
      const line = e.side < 0 ? e.p.a : e.p.b;
      const mine = all.filter((q) => q.every(([u, , v]) => Math.abs(v - line(u)) < 0.3));
      assert.ok(mine.length >= 6, `${mine.length} at edge ${e.side}`);
      for (const q of mine) {
        const us = q.map((c) => c[0]), ys = q.map((c) => c[1]), u0 = Math.min(...us), u1 = Math.max(...us);
        assert.ok(e.doors.every((d) => u1 < d - 0.98 || u0 > d + 0.98), `over a door at ${u0.toFixed(1)}`);
        assert.ok(Math.min(...ys) > FLOOR + 0.2 && Math.max(...ys) < FLOOR + 2.2 && Math.max(...ys) - Math.min(...ys) > 1.4, 'on the glass');
        // On the side of the platform, where people see them.
        assert.ok(q.every(([u, , v]) => (v - line(u)) * e.side < 0), 'behind the glass');
      }
    }
  }
});

// ---------- the building of a raised station, seen from the street ----------

const ROOF = 0x123456, PARTS = ['roof', 'deck', 'legs', 'ways'];
const outside = (s) => s.outer.objects.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
const shell = (shell, more) => ({ shell, ...more });

for (const code of ['KJ37', 'MR7', 'KG04']) {
  test(`a raised station like ${code} can draw its roof, its deck, its columns and its ways to the street itself`, () => {
    const usual = built(code), all = outside(usual), bare = built(code, undefined, shell({ roof: false, deck: false, legs: false, ways: false }));
    let parts = 0;
    for (const name of PARTS) {
      const without = built(code, undefined, shell({ [name]: false })), gone = all - outside(without);
      assert.ok(gone > 0, `${name}: nothing is left out`);
      parts += gone;
      // Its own one stands where it says: along the platform, up from the rails, across it.
      const mine = built(code, undefined, shell({ *[name]({ b }) { b.use(ROOF).box(-3, 7, 4, 5, -2, 1); yield; } }));
      assert.equal(outside(mine), outside(without) + 24, name);
      const spots = painted(mine, ROOF, 'outer');
      assert.deepEqual([0, 1, 2].map((k) => [Math.min, Math.max].map((f) => Math.round(f(...spots.map((q) => q[k])) * 100) / 100)), [[-3, 7], [4, 5], [-2, 1]], name);
      assert.equal(mine.inner.objects.length, usual.inner.objects.length, `${name}: inside it stays as it is`);
    }
    // Each of them leaves out its own part only.
    assert.equal(all - outside(bare), parts);
  });
}

test('what a station builds itself can be bumped into, shine, carry its boards, and stand on the ground', () => {
  const boards = { name: { text: 'Name', back: '#0a7', w: 512, h: 96 } };
  let seen = null;
  const s = built('KJ37', undefined, shell({ *legs(t) {
    seen = t;
    const y = t.ground(12, 9);
    t.wall(10, 9, 14, 9, y, y + 3);
    t.g.use(0xffffff).box(10, 14, y, y + 3, 8.9, 9.1);
    t.signs.add([[10, y + 1, 9.2], [14, y + 1, 9.2], [14, y + 2, 9.2], [10, y + 2, 9.2]].map((p) => t.move(...p)), t.part('name'));
  } }, { boards })), { st, solids } = s;
  const [x, z] = toWorld(st, 12, 9), y = terrain.at(x, z);
  assert.ok(Math.abs(seen.ground(12, 9) - (y - st.y)) < 0.01, 'the ground, up from the rails');
  const [ax, az] = toWorld(st, 12, 12), [bx, bz] = toWorld(st, 12, 6);
  assert.ok(solids.clear(ax, y + 1, az, bx, y + 1, bz) < 1, 'nothing stands there');
  assert.equal(seen.L, s.L);
  assert.equal(seen.exits, s.exits);
  assert.equal(seen.columns, st.columns);
  assert.equal(typeof seen.plain, 'boolean');
  assert.ok(s.outer.objects.some((o) => o.material === s.all.glass) && s.outer.objects.some((o) => o.material === s.own.material));
  // It goes with the rest of the station, but the picture stays: the street may use it too.
  let gone = 0;
  s.own.material.addEventListener('dispose', () => gone++);
  s.all.drop(s, 'outer');
  assert.equal(solids.clear(ax, y + 1, az, bx, y + 1, bz), 1);
  assert.equal(gone, 0);
});

test('a station file without an entry in shared/stations.js is left out, the other stations stay', (t) => {
  const said = t.mock.method(console, 'error', () => {});
  know({ id: 'nowhere', x: 0, z: 0, r: 1 });
  assert.ok(built('KJ37').exits.length > 0);
  assert.match(said.mock.calls[0].arguments[0], /nowhere/);
});

test('people also bump into what a station builds far from its middle', () => {
  const s = built('MR6', undefined, shell({ *legs(t) {
    for (const u of [20, 80]) t.wall(u, -6, u, 6, -20, 0);
    yield;
  } })), { st, solids } = s;
  for (const u of [20, 80]) {
    const [x, z] = toWorld(st, u - 0.1, 0), y = terrain.at(x, z);
    assert.ok(solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit, `the wall ${u} m from the middle`);
  }
});

test('the camera stays below the roof a station draws itself', () => {
  const { x, z } = built('KJ37').st, ceiling = (high) => {
    const s = built('KJ37', undefined, shell({ high, roof: false })), { st, rooms } = s, y = st.y + FLOOR, p = s.L.platforms[0], v = (p.a(0) + p.b(0)) / 2;
    return [0, 20].map((u) => rooms.place(...toWorld(st, u, v), y).ceiling - y);
  };
  assert.ok(Number.isFinite(x + z));
  assert.deepEqual(ceiling(undefined).map((h) => Math.round(h * 100) / 100), [3.35, 3.35]);
  assert.deepEqual(ceiling(2.6).map((h) => Math.round(h * 100) / 100), [2.6, 2.6]);
  assert.deepEqual(ceiling((u) => 2.6 + u / 20).map((h) => Math.round(h * 100) / 100), [2.6, 3.6]);
});

for (const code of ['KJ37', 'MR7', 'KG04', 'AG8']) {
  test(`nobody walks through the columns below ${code}`, () => {
    const s = built(code), { st, solids } = s;
    let met = 0;
    for (const [u, v] of st.columns) {
      const [x, z] = toWorld(st, u, v), y = terrain.at(x, z);
      for (const [du, dv] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const one = Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 }), [ax, az] = toWorld(st, u + du * 2.4, v + dv * 2.4);
        one.place(ax, terrain.at(ax, az), az);
        for (let i = 0; i < 90; i++) one.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(one.x - x, one.z - z), { solids });
        const d = Math.hypot(one.x - x, one.z - z);
        if (Math.abs(one.y - y) > 1.5) continue; // up on the platform of a station on the ground
        met++;
        assert.ok(d > 0.72 && d < 1.5, `${d.toFixed(2)} m from the middle of the column at ${u.toFixed(1)}, ${v.toFixed(1)}`);
      }
    }
    assert.ok(met >= st.columns.length * 3, `${met} of ${st.columns.length * 4}`);
  });
}
