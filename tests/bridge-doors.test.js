// Footbridges that lead to the raised hall of a station: beside the door nobody falls between the bridge and the hall, and everybody gets in and out. The bridges that
// files of stations draw themselves are walked along, too. Run: node --test tests/bridge-doors.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { Streets } from '../src/stations/index.js';
import { Tracks } from '../src/transit/track.js';
import { bridgeDoors } from '../src/transit/turns.js';
import { buildBuildings } from '../src/world/buildings.js';
import { city } from './hallwalk.js';
import './looks.js'; // every station as its own file builds it
import { around, go, press, solidsOf } from './press.js';
import { cityTile } from './streets.js';

const { terrain, world, stations } = city(), streets = new Streets(stations), tiles = new Map();
// The roofs over tracks that stand out of the ground have their walls from the tracks: shared/overtracks.js
const tracks = new Tracks(stations.network, Object.assign(world, { rails: new Map() }), { shadows: false, view: 4300, lines: 1 });
for (const p of tracks.pieces) if (p.t.roofs.some(([a, b, { roof }]) => roof && a < p.t.s[p.to] && b > p.t.s[p.from])) for (const _ of tracks.build(p));
const tileAt = async (tx, tz) => {
  const key = `${tx},${tz}`;
  if (!tiles.has(key)) {
    const t = await cityTile(tx, tz);
    tiles.set(key, { ...solidsOf(t, terrain, (walls) => buildBuildings({ ...t, all: t.buildings }, terrain, 2, walls)).tile, roads: t.roads });
  }
  return tiles.get(key);
};
// The city around a place, so many metres: its streets and houses, and what the files of stations build there
async function here(x, z, r = 14) {
  const keys = new Set([[-r, -r], [r, -r], [-r, r], [r, r]].map(([a, b]) => `${Math.floor((x + a) / 1000)},${Math.floor((z + b) / 1000)}`));
  world.tiles = new Map();
  for (const key of keys) world.tiles.set(key, around(await tileAt(...key.split(',').map(Number)), x, z, r));
  world.nearTiles = () => [...world.tiles.values()];
  streets.update(x, z);
  return world.solids;
}
const name = ({ x, z, deep }) => `${x.toFixed(1)}, ${z.toFixed(1)} (${deep.toFixed(1)} m)`, names = (falls) => [...new Set(falls.map(name))];

// The doors in the long walls of raised halls where a bridge arrives, with the place of each in the world. at(a, o): the place so far beside its middle, and so far out
const doors = stations.list.filter((s) => s.kind === 'high').flatMap((s) => bridgeDoors(s).map(({ u, side }) => {
  const v = side < 0 ? s.L.v0 : s.L.v1, at = (a, o) => toWorld(s.st, u + a, v + side * o), [x, z] = at(0, 0);
  return { s, x, z, at, y: s.st.y + s.L.hall.y, name: `${s.name}, ${x.toFixed(1)}, ${z.toFixed(1)}` };
}));
// Where one fell, as it was found on 29 December 2026
const FOUND = [['Abdullah Hukum', -4284.8, 4315.8], ['Hang Tuah', -612.9, 1911.8], ['Bukit Bintang', 2.7, 1322.7]], WIDE = [14.9, 1306]; // the last one is where the wide bridge at Bukit Bintang ends

test('beside the door of a hall nobody falls off the footbridge that leads to it', async () => {
  assert.ok(doors.length >= 15, `${doors.length} doors`);
  for (const [station, x, z] of FOUND) assert.ok(doors.some((d) => d.s.name.includes(station) && Math.hypot(d.x - x, d.z - z) < 3), `${station} has no door at ${x}, ${z}`);
  const falls = [];
  let walks = 0;
  for (const d of doors) {
    stations.need(d.s);
    const solids = await here(d.x, d.z);
    for (const o of [-1.2, 0.5, 1.2, 2.5]) for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) {
      const [x, z] = d.at(a, o), y = solids.floor(x, z, d.y + 0.3, 0.55), free = solids.push(x, z, 0.32, y + 0.45, y + 1.7);
      if (Math.abs(y - d.y) > 0.8 || Math.hypot(free.x - x, free.z - z) > 0.02) continue; // nobody stands there
      walks += 24;
      falls.push(...names(press(solids, y, [x, z], 24, 5)).map((f) => `${d.name}: ${f}`));
    }
  }
  assert.ok(walks > doors.length * 200, `only ${walks} walks`);
  assert.deepEqual([...new Set(falls)], []);
});

test('one gets through each of these doors in both directions, and not only in its middle', async () => {
  const shut = [];
  for (const d of doors) {
    stations.need(d.s);
    const solids = await here(d.x, d.z);
    for (const a of [-0.6, 0, 0.6]) for (const way of [1, -1]) {
      const from = d.at(a, 1.6 * way), to = d.at(a, -1.6 * way), y = solids.floor(...from, d.y + 0.3, 0.55), end = go(solids, y, [from, to], 2);
      if (end.fall || Math.hypot(end.x - from[0], end.z - from[1]) < 2.6) shut.push(`${d.name}: ${way > 0 ? 'in' : 'out'} at ${a}, as far as ${end.x.toFixed(1)}, ${end.z.toFixed(1)}`);
    }
  }
  assert.deepEqual(shut, []);
});

// These bridges are part of the map, too, and have the mark `steel` there: the file of a station draws them, and the road code makes only what one stands on and bumps into
test('nobody falls off the footbridges that the files of stations draw', async () => {
  const falls = [], known = [-4097.4, 4376.3]; // Abdullah Hukum: there the ramp of a flyover crosses at the same height, one steps on to the road for cars, and that has no rail
  let walks = 0, wide = 0;
  for (const { s } of doors.filter((d, i) => doors.findIndex((q) => q.s === d.s) === i)) {
    stations.need(s);
    for (const [tx, tz] of [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([a, b]) => [Math.round(s.x / 1000) + a, Math.round(s.z / 1000) + b])) {
      const { roads, ox, oz } = await tileAt(tx, tz);
      for (const { steel, lift, pts, n } of roads) for (let i = 1; steel && lift && i < n; i++) {
        const ax = ox + pts[i * 2 - 2], az = oz + pts[i * 2 - 1], dx = ox + pts[i * 2] - ax, dz = oz + pts[i * 2 + 1] - az, l = Math.hypot(dx, dz), m = Math.max(1, Math.round(l / 1.5));
        for (let k = 0; k < m; k++) {
          const t = (k + 0.5) / m, x = ax + dx * t, z = az + dz * t, h = lift[i - 1] + (lift[i] - lift[i - 1]) * t;
          if (h < 1.5) continue;
          const solids = await here(x, z);
          walks += 12;
          if (Math.hypot(x - WIDE[0], z - WIDE[1]) < 6) wide++;
          falls.push(...press(solids, terrain.at(x, z) + h, [x, z], 12, 6));
        }
      }
    }
  }
  assert.ok(walks > 2000 && wide > 2, `${walks} walks, ${wide} places at the end of the wide bridge at Bukit Bintang`);
  assert.deepEqual(names(falls.filter((f) => Math.hypot(f.x - known[0], f.z - known[1]) > 3)), []);
});
