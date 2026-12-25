// KL Sentral and Muzium Negara: the stations are where the map has them, the entrances are the real ones, and what the files put
// in the street stands on paving, not on a road or in a house.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { ROAD, STYLE, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { SITES, exitsOf, mend, siteOf } from '../shared/stations.js';
import sentral, { BIKES, MONO_AT, THINGS } from '../src/stations/klsentral.js';
import museum, { LOCO, THINGS as GATES } from '../src/stations/muziumnegara.js';
import { decode } from '../src/world/tile.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const packs = new Set(JSON.parse(data('ground.json')).files);
const transit = JSON.parse(zlib.gunzipSync(data('transit.bin')));
const tiles = [-3, -2].flatMap((x) => [2, 3].map((z) => mend(decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z))));
const stationOf = (code) => transit.stations.find((s) => Object.values(s.codes).includes(code));

const reach = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
// Distance to the closest road and house (down in a house: -1), ignoring bridges high above the ground.
function around(px, pz) {
  const out = { road: Infinity, house: Infinity };
  for (const t of tiles) {
    const x = px - t.ox, z = pz - t.oz;
    for (const e of t.roads) {
      if ((e.lift && Math.max(...e.lift) > 2.5) || e.cls > ROAD.service || e.flags & ZEBRA) continue;
      for (let i = 1; i < e.n; i++) out.road = Math.min(out.road, reach(x, z, e.pts[i * 2 - 2], e.pts[i * 2 - 1], e.pts[i * 2], e.pts[i * 2 + 1]) - e.width / 2);
    }
    for (const b of t.buildings) {
      if (b.min > 2.5) continue;
      const r = b.rings[0];
      let odd = false;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        out.house = Math.min(out.house, reach(x, z, r[j], r[j + 1], r[i], r[i + 1]));
        if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
      }
      if (odd) out.house = -1;
    }
  }
  return out;
}

test('the two sites own their four stations, and no other', () => {
  const ids = (code) => siteOf(stationOf(code))?.id;
  assert.deepEqual(['KJ15', 'KT1', 'MR1', 'KG15'].map(ids), ['klsentral', 'klsentral', 'klsentral', 'muziumnegara']);
  assert.deepEqual(SITES.filter((s) => s.id === 'klsentral' || s.id === 'muziumnegara').map((s) => s.id), [sentral.id, museum.id]);
  assert.equal(siteOf(stationOf('KG14')), null);
});

test('Muzium Negara has its two street entrances, as OpenStreetMap has them (25 December 2026)', () => {
  const exits = exitsOf(stationOf('KG15'));
  assert.deepEqual(exits.map((e) => e.name).sort(), ['A', 'B']);
  for (const e of exits) assert.ok(museum.entrances[e.name], `look of ${e.name}`);
  const a = exits.find((e) => e.name === 'A'), b = exits.find((e) => e.name === 'B');
  assert.ok(a.z > b.z, 'A is south of Jalan Damansara, B north of it, across from the museum');
  assert.ok(Math.hypot(b.x + 2692, b.z - 2233) < 60, 'B is close to the museum');
});

test('the monorail stands where the files think it does', () => {
  const mr = stationOf('MR1');
  for (const k of ['x', 'z', 'tx', 'tz']) assert.ok(Math.abs(mr[k] - MONO_AT[k]) < 0.01, k);
});

test('the NU Sentral podium and the main hall are not drawn as shopping centres with made-up shop names', () => {
  const { style } = SITES.find((s) => s.id === 'klsentral');
  assert.ok(style.length >= 2);
  for (const [x, z, r, look] of style) {
    const found = tiles.flatMap((t) => t.buildings.filter((b) => {
      const [ring] = b.rings;
      let mx = 0, mz = 0;
      for (let i = 0; i < ring.length; i += 2) { mx += (ring[i] * 2) / ring.length; mz += (ring[i + 1] * 2) / ring.length; }
      return Math.hypot(t.ox + mx - x, t.oz + mz - z) < r;
    }));
    assert.equal(found.length, 1, `one building at ${x}, ${z}`);
    assert.equal(found[0].style, look);
    assert.notEqual(found[0].style, STYLE.shop);
    assert.ok(found[0].h > 15, 'a big building, not a shophouse');
  }
});

test('things in the street stand clear of roads and houses', () => {
  const spots = [...THINGS, ...GATES, ...BIKES.flatMap(([a, c], i) => [['bikes', ...a, 0.5], ['bikes', ...c, 0.5]]), ['loco', ...LOCO, 6]];
  for (const [name, x, z, room] of spots) {
    const { road, house } = around(x, z);
    assert.ok(road > room, `${name} at ${x.toFixed(1)}, ${z.toFixed(1)} is ${road.toFixed(1)} m from a road`);
    assert.ok(house > room, `${name} at ${x.toFixed(1)}, ${z.toFixed(1)} is ${house.toFixed(1)} m from a house`);
  }
});
