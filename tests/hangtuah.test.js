// Hang Tuah: the monorail station (MR4) with its three exits and the covered link to LaLaport, and the LRT station (AG9, SP9) beside it.
// Somebody walks with the guide from each exit to each platform and back. Run: node --test tests/hangtuah.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { SITES } from '../shared/stations.js';
import { toWorld } from '../shared/station.js';
import { Player } from '../src/life/player.js';
import hangtuah from '../src/stations/hangtuah.js';
import { LINK } from '../src/stations/hangtuah/link.js';
import { HIDE as LALAPORT } from '../src/stations/hangtuah/lalaport.js';
import lrt from '../src/stations/hangtuahlrt.js';
import { built, terrain } from './built.js';

// The tests do not load the files of the stations by themselves.
const monorail = (options) => built('MR4', undefined, hangtuah, options);
const train = (options) => built('AG9', undefined, lrt, options);
const local = ({ st }, { x, z }) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
const one = () => Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });

// The entrances of the monorail station in OpenStreetMap (25 December 2026), as x, z of the world, and how far the stairs may end from them.
// B is 5.7 m off: the stairs of the game are 12 m long and cannot begin nearer to the middle of the hall than 16 m.
const ENTRANCES = { A: [-641, 1902, 3], B: [-609, 1877, 6], C: [-631, 1938, 3] };
// The west door of LaLaport in OpenStreetMap, where the link ends.
const LALAPORT_DOOR = [-529, 1922];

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

test('the monorail station has the exits A, B and C, and their stairs end at the real entrances', () => {
  const s = monorail();
  assert.deepEqual(s.exits.map((e) => e.name), ['A', 'B', 'C']);
  assert.equal(s.L.platforms.length, 2);
  for (const e of s.exits) {
    const [x, z, most] = ENTRANCES[e.name];
    assert.ok(Math.hypot(e.sx - x, e.sz - z) < most, `${e.name} comes down at ${e.sx.toFixed(1)}, ${e.sz.toFixed(1)}, the entrance is at ${x}, ${z}`);
  }
  // A and B on the north-west side of the street, C on the south-east side.
  assert.deepEqual(s.exits.map((e) => Math.sign(e.side)), [-1, -1, 1]);
});

test('the guide walks from every exit of the monorail station to every platform, and back', () => {
  const s = monorail();
  for (const [i, e] of s.exits.entries()) {
    for (const platform of s.L.platforms.keys()) {
      const way = ways(s, i, platform);
      assert.equal(walk(s, way), null, `in through ${e.name} to platform ${platform}`);
      assert.equal(walk(s, [...way].reverse()), null, `out through ${e.name} from platform ${platform}`);
    }
  }
});

test('the LRT station has its exit, and the guide walks from it to both platforms and back', () => {
  const s = train();
  assert.equal(s.exits.length, 1);
  assert.equal(s.L.platforms.length, 2);
  for (const [i, e] of s.exits.entries()) {
    for (const platform of s.L.platforms.keys()) {
      const way = ways(s, i, platform);
      assert.equal(walk(s, way), null, `in through ${e.name} to platform ${platform}`);
      assert.equal(walk(s, [...way].reverse()), null, `out through ${e.name} from platform ${platform}`);
    }
  }
});

test('the link starts at the door of the hall and ends at the door of LaLaport, and is the same line in the file and in the sites', () => {
  const s = monorail(), site = SITES.find((q) => q.id === 'hangtuah');
  assert.deepEqual([...site.links[0]].map((p) => [...p]), LINK.map((p) => [...p]));
  assert.equal(site.links[0].own, true);
  // The door of the hall is in the middle of the south-east wall, and the link is as high as the floor of the hall.
  const door = hangtuah.doors.find((d) => d.board === 'toLala');
  assert.ok(door && door.side === 1 && Math.abs(door.u) < 1);
  const [x, z] = toWorld(s.st, door.u, s.L.v1), [first, , ] = LINK;
  assert.ok(Math.hypot(first[0] - x, first[1] - z) < 0.6, `the link begins at ${first[0]}, ${first[1]}, the door is at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  const floor = s.st.y + s.L.hall.y - terrain.at(first[0], first[1]);
  assert.ok(Math.abs(first[2] - floor) < 0.3, `the hall is ${floor.toFixed(2)} m over the street, the link ${first[2]}`);
  const last = LINK.at(-1);
  assert.ok(Math.hypot(last[0] - LALAPORT_DOOR[0], last[1] - LALAPORT_DOOR[1]) < 3, 'the link ends at the west door of LaLaport');
  // It does not climb, and no piece is steeper than a ramp of 1 in 12.
  for (let i = 1; i < LINK.length; i++) {
    const [a, b] = [LINK[i - 1], LINK[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    assert.ok(b[2] <= a[2] + 0.1 && Math.abs(b[2] - a[2]) / long < 1 / 12, `piece ${i} of the link`);
  }
});

test('the map boxes of the covered link and of LaLaport are hidden, because they are drawn here', () => {
  const site = SITES.find((q) => q.id === 'hangtuah');
  for (const circle of LALAPORT) assert.ok(site.hide.some((h) => h.every((n, i) => n === circle[i])), `LaLaport hides ${circle}`);
  // The two grey boxes (9.9 m high) of the covered link stand where the link goes.
  for (const [x, z] of [[-555, 1929.4], [-566.7, 1917.1]]) assert.ok(site.hide.some(([hx, hz]) => hx === x && hz === z), `the box at ${x}, ${z} is hidden`);
});
