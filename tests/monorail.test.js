// The monorail station at Bukit Bintang with the shell it draws itself: the roof, the deck and the two ways down to the street.
// Run: node --test tests/monorail.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { Player } from '../src/life/player.js';
import bukitbintang from '../src/stations/bukitbintang.js';
import { roofAt, supports } from '../src/stations/bukitbintang/shell.js';
import { built, terrain } from './built.js';

// The tests do not load the files of the stations by themselves.
const station = (options) => built('MR6', undefined, bukitbintang, options);
const outside = (s) => s.outer.objects.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
const local = ({ st }, { x, z }) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
const one = () => Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });

// Somebody walks from point to point. Null if they get there, or what happened.
function walk(s, [from, ...way]) {
  const a = one();
  a.place(from.x, from.y, from.z);
  for (const [i, p] of way.entries()) {
    for (let best = Infinity, still = 0; ;) {
      const d = Math.hypot(p.x - a.x, p.z - a.z), where = `${local(s, a).map((n) => n.toFixed(1))}, on the way to point ${i + 1}`;
      if (d < 0.45) break;
      if (d < best - 0.02) [best, still] = [d, 0];
      else if (++still > 45) return `stuck at ${where}`;
      a.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(a.x - p.x, a.z - p.z), { solids: s.solids });
      if (!a.ground) return `falls at ${where}`;
    }
  }
  return null;
}

// The way of the guide, with a few steps in the street before it.
function ways(s, exit, platform) {
  const way = s.all.way(s, exit, platform), [a, b] = way, l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + ((a.x - b.x) / l) * 3, z = a.z + ((a.z - b.z) / l) * 3;
  return [{ x, y: terrain.at(x, z), z }, ...way];
}

test('the station has its two ways down, C in the east and A in the west, and both lead to both platforms', () => {
  const s = station();
  assert.deepEqual(s.exits.map((e) => e.name), ['C', 'A']);
  assert.deepEqual(s.exits.map((e) => Math.sign(e.side)), [1, -1]);
  assert.equal(s.L.platforms.length, 2);
  // They come down on the north side of the station, as they do in the street: C near z 1277, A near z 1289.
  for (const [e, z] of [[s.exits[0], 1277.3], [s.exits[1], 1288.9]]) assert.ok(Math.abs(e.sz - z) < 1.5, `${e.name} comes down at z ${e.sz.toFixed(1)}`);
});

test('the guide walks from every way down to every platform, and back', () => {
  const s = station();
  for (const [i, e] of s.exits.entries()) {
    for (const platform of s.L.platforms.keys()) {
      const way = ways(s, i, platform);
      assert.equal(walk(s, way), null, `in through ${e.name} to platform ${platform}`);
      assert.equal(walk(s, [...way].reverse()), null, `out through ${e.name} from platform ${platform}`);
    }
  }
});

test('the way of the guide from each exit is as long as its bridge, its stairs and the walk along the platform', () => {
  const s = station();
  for (const [i, e] of s.exits.entries()) {
    const way = s.all.way(s, i, 0).slice(1).map((p) => local(s, p));
    let metres = 0;
    for (let k = 1; k < way.length; k++) metres += Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]);
    // Down 5.5 to 6 m at a slope of 1 : 1.6, and a bridge of 6 to 13 m, and then the way along the platform to the other side.
    assert.ok(metres > 18 && metres < 70, `${e.name}: ${metres.toFixed(1)} m`);
  }
});

test('nobody walks through the white columns that carry the landings', () => {
  const s = station(), { st, solids } = s;
  let met = 0;
  for (const e of s.exits) {
    for (const [u, v] of supports(e.shape)) {
      const [x, z] = toWorld(st, u, v), y = terrain.at(x, z);
      for (const [du, dv] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const a = one(), [ax, az] = toWorld(st, u + du * 2.4, v + dv * 2.4);
        a.place(ax, terrain.at(ax, az), az);
        for (let i = 0; i < 90; i++) a.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(a.x - x, a.z - z), { solids });
        const d = Math.hypot(a.x - x, a.z - z);
        if (Math.abs(a.y - y) > 1.5) continue; // up on a bridge or the stairs
        met++;
        assert.ok(d > 0.42 && d < 1.3, `${e.name}: ${d.toFixed(2)} m from the middle of the column at ${u.toFixed(1)}, ${v.toFixed(1)}`);
      }
    }
  }
  assert.ok(met >= 6, `${met} of ${s.exits.length * 4} meetings`);
});

test('the camera stays below the roof, on both platforms, all along them', () => {
  const s = station(), { st, rooms, L } = s, y = st.y + FLOOR;
  let checked = 0;
  for (const p of L.platforms) {
    for (const k of [0.1, 0.5, 0.9]) {
      const v = p.a(0) + (p.b(0) - p.a(0)) * k;
      for (const u of [-27, -20, -10, 0, 10, 20, 27]) {
        const high = rooms.place(...toWorld(st, u, v), y).ceiling - y;
        if (high === Infinity) continue; // where the stairs to the hall come up, nothing is above
        // High enough for somebody who stands, and as high as the roof leaves room, under the bows that hang 0.4 m below it.
        assert.ok(high > 2.5, `${high.toFixed(2)} m at ${u}, ${v.toFixed(1)}`);
        assert.ok(Math.abs(high - (roofAt(u, v) - 0.4 - FLOOR)) < 0.01, `${high.toFixed(2)} m at ${u}, ${v.toFixed(1)}`);
        checked++;
      }
    }
  }
  assert.ok(checked >= 30, `${checked} of 42 places`);
});

// The usual shell of a station like this one has 6,080 corners in the street, on every device. The weak devices have little room left.
test('the shell stays within its budget of corners: a little more than the usual one on a good device, much less on a weak one', () => {
  assert.ok(outside(station()) < 9000, `${outside(station())} corners`);
  assert.ok(outside(station({ plain: true })) < 4600, `${outside(station({ plain: true }))} corners on a weak device`);
});
