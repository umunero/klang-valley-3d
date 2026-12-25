// Imbi (monorail MR5): the five exits, and somebody who walks with the guide from each exit to each platform and back.
// Run: node --test tests/imbi.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Player } from '../src/life/player.js';
import imbi from '../src/stations/imbi.js';
import { built, terrain } from './built.js';

// The tests do not load the files of the stations by themselves.
const station = (options) => built('MR5', undefined, imbi, options);
const local = ({ st }, { x, z }) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
const one = () => Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });

// The entrances in OpenStreetMap (25 December 2026), as x, z of the world.
const ENTRANCES = { A: [-209, 1639], B: [-244, 1646], C: [-195, 1678], D: [-244, 1689], E: [-231, 1700] };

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

test('the station has the five exits A to E of the real station, and their stairs end at the real entrances', () => {
  const s = station();
  assert.deepEqual(s.exits.map((e) => e.name), ['A', 'B', 'C', 'D', 'E']);
  assert.equal(s.L.platforms.length, 2);
  for (const e of s.exits) {
    const [x, z] = ENTRANCES[e.name];
    assert.ok(Math.hypot(e.sx - x, e.sz - z) < 4, `${e.name} comes down at ${e.sx.toFixed(1)}, ${e.sz.toFixed(1)}, the entrance is at ${x}, ${z}`);
  }
  // A and B and the stairs of C to E lie as in the street: A and B north of the track, C to E south of it.
  assert.deepEqual(s.exits.map((e) => Math.sign(e.side)), [-1, -1, 1, 1, 1]);
});

test('the guide walks from every exit to every platform, and back', () => {
  const s = station();
  for (const [i, e] of s.exits.entries()) {
    for (const platform of s.L.platforms.keys()) {
      const way = ways(s, i, platform);
      assert.equal(walk(s, way), null, `in through ${e.name} to platform ${platform}`);
      assert.equal(walk(s, [...way].reverse()), null, `out through ${e.name} from platform ${platform}`);
    }
  }
});
