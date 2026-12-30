// Pasar Seni, Merdeka and Plaza Rakyat: the real exits, and things in the street that do not stand on a road or in a house.
// The places are from OpenStreetMap, 25 December 2026 (see docs/places).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { ROAD, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { exitsOf } from '../shared/stations.js';
import pasarseni, { GATES, THINGS as SENI, STREET } from '../src/stations/pasarseni.js';
import { THINGS as MERDEKA } from '../src/stations/merdeka.js';
import { Network } from '../src/transit/network.js';
import { decode } from '../src/world/tile.js';
import { beside, build, land } from './shapes.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files);
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
const tiles = [[-2, 1], [-1, 1]].map(([x, z]) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z));
const station = (code) => network.stations.find((s) => Object.values(s.codes).includes(code));

const reach = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
// Distance to the nearest road and crossing (negative: on it), and to the nearest wall of a house.
function around(px, pz) {
  const out = { road: Infinity, crossing: Infinity, house: Infinity, street: Infinity };
  for (const t of tiles) {
    const x = px - t.ox, z = pz - t.oz;
    for (const e of t.roads) {
      if (e.lift && Math.max(...e.lift) > 2.5) continue;
      const kind = e.cls <= ROAD.service ? 'road' : e.flags & ZEBRA ? 'crossing' : 'street';
      if (kind) for (let i = 1; i < e.n; i++) out[kind] = Math.min(out[kind], reach(x, z, e.pts[i * 2 - 2], e.pts[i * 2 - 1], e.pts[i * 2], e.pts[i * 2 + 1]) - e.width / 2);
    }
    for (const b of t.buildings) {
      if (b.min > 2.5) continue;
      const r = b.rings[0];
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) out.house = Math.min(out.house, reach(x, z, r[j], r[j + 1], r[i], r[i + 1]));
    }
  }
  return out;
}

test('the stations have their real exits', () => {
  // The MRT has two street exits: C is the link to the LRT, and the doors of the LRT are not exits of the MRT.
  assert.deepEqual(exitsOf(station('KG16')).map((e) => e.name), ['A', 'B']);
  assert.deepEqual(exitsOf(station('KJ14')).map((e) => e.name), ['D', 'E']);
  // Merdeka: D leads into 118 Mall. Plaza Rakyat has one way out. OpenStreetMap, 25 December 2026.
  assert.deepEqual(exitsOf(station('KG17')).map((e) => e.name), ['A', 'B', 'D']);
  assert.deepEqual(exitsOf(station('AG8')).map((e) => e.name), ['A']);
  const osm = { KG16: { A: [-1644.3, 1704.7], B: [-1782.2, 1738.5] }, KG17: { A: [-1051.7, 1710.1], B: [-978.2, 1792.9], D: [-1069.6, 1753.2] } };
  for (const [code, list] of Object.entries(osm)) for (const e of exitsOf(station(code))) assert.ok(Math.hypot(e.x - list[e.name][0], e.z - list[e.name][1]) < 9, `${code} ${e.name}`);
});

test('things in the street stand clear of roads, crossings and houses', () => {
  for (const [what, x, z, room] of [...SENI, ...MERDEKA]) {
    const near = around(x, z);
    for (const k in near) if (k !== 'street') assert.ok(near[k] > room * 0.8, `${what} at ${x.toFixed(1)}, ${z.toFixed(1)}: ${k} ${near[k].toFixed(2)}`);
  }
});

test('the gates of Petaling Street stand on the street and its roof follows it', () => {
  for (const [x, z, , half] of GATES) {
    const near = around(x, z);
    assert.ok(Math.min(near.road, near.street) < half, `no road under the gate at ${x}, ${z}`);
  }
  // The roof stays on the road.
  for (const [x, z] of STREET) assert.ok(Math.min(around(x, z).road, around(x, z).street) < 3, `the roof at ${x}, ${z} is off the street`);
});

test('one walks through Petaling Street without meeting a column', () => {
  for (const plain of [false, true]) {
    const walls = [];
    for (const make of ['far', 'near']) build(pasarseni, make, plain, { wall: (x0, z0, x1, z1, lo, hi) => { const low = land((x0 + x1) / 2, (z0 + z1) / 2); if (lo < low + 1.7 && hi > low + 0.35) walls.push([[x0, z0], [x1, z1]]); }, signs: { add() {} } });
    // The middle of the street from the crossing at Jalan Sultan on, and Jalan Hang Lekir, which goes across it.
    for (const [name, line, room] of [['Petaling Street', [[-1525.9, 1698], ...STREET.slice(1)], 2.5], ['Jalan Hang Lekir', [[-1589.1, 1490.9], [-1553.2, 1490.3], [-1504.4, 1488.6]], 2.5]]) {
      const least = Math.min(...walls.map(([p, q]) => Math.min(beside(line, ...p), beside(line, ...q))));
      assert.ok(least > room, `${name}: something stands ${least.toFixed(2)} m from its middle`);
    }
  }
});
