// Heights of flyovers and footbridges on the map: ramps one can drive up, stairs one can climb, roads that
// meet at the same height, and normal streets on the ground.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { BRIDGE, ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { decode } from '../src/world/tile.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const files = new Set(JSON.parse(data('ground.json')).files);
const roads = [];
for (let tx = -14; tx <= 6; tx++) {
  for (let tz = -8; tz <= 12; tz++) {
    const t = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz);
    for (const e of t.roads) roads.push({ ...e, ox: t.ox, oz: t.oz });
  }
}

test('no ramp is too steep', () => {
  const steep = { road: [], path: [], stairs: [] };
  for (const e of roads) {
    if (!e.lift) continue;
    const kind = e.cls <= ROAD.service ? 'road' : e.cls === ROAD.steps ? 'stairs' : 'path';
    for (let i = 1; i < e.n; i++) {
      const up = Math.abs(e.lift[i] - e.lift[i - 1]), l = Math.hypot(e.pts[i * 2] - e.pts[i * 2 - 2], e.pts[i * 2 + 1] - e.pts[i * 2 - 1]);
      if (up > 0.35 && up / Math.max(l, 0.1) > { road: 0.18, path: 0.36, stairs: 0.8 }[kind]) steep[kind].push(`${(e.ox + e.pts[i * 2]).toFixed(0)},${(e.oz + e.pts[i * 2 + 1]).toFixed(0)}`);
    }
  }
  assert.deepEqual([steep.road, steep.path], [[], []]);
  // A few paths join a flyover with the street beside it.
  assert.ok(steep.stairs.length < 20, `${steep.stairs.length}: ${steep.stairs.slice(0, 8).join(' ')}`);
});

test('roads that meet do so at one height', () => {
  const at = new Map(), wrong = [];
  for (const e of roads) {
    if (e.a < 0) continue;
    for (const [id, i] of [[e.a, 0], [e.b, e.n - 1]]) {
      const h = e.lift?.[i] ?? 0, known = at.get(id);
      if (known === undefined) at.set(id, h);
      else if (Math.abs(known - h) > 0.15) wrong.push(`${(e.ox + e.pts[i * 2]).toFixed(0)},${(e.oz + e.pts[i * 2 + 1]).toFixed(0)} ${known} ${h}`);
    }
  }
  assert.ok(at.size > 50000, `${at.size}`);
  assert.deepEqual(wrong.slice(0, 5), []);
});

test('normal streets are on the ground, long flyovers are not', () => {
  let small = 0, lifted = 0, bridges = 0, high = 0;
  for (const e of roads) {
    if (e.cls > ROAD.service) continue;
    for (let i = 1; i < e.n; i++) {
      const l = Math.hypot(e.pts[i * 2] - e.pts[i * 2 - 2], e.pts[i * 2 + 1] - e.pts[i * 2 - 1]), h = e.lift ? (e.lift[i] + e.lift[i - 1]) / 2 : 0;
      if (e.flags & BRIDGE) {
        if (e.cls > 1) continue;
        bridges += l;
        if (h > 5) high += l;
      } else if (e.cls >= 5) {
        small += l;
        if (h > 1) lifted += l;
      }
    }
  }
  console.log(`small streets ${(small / 1000).toFixed(0)} km, ${((lifted / small) * 100).toFixed(2)} % raised; motorway bridges ${(bridges / 1000).toFixed(0)} km, ${((high / bridges) * 100).toFixed(0)} % at full height`);
  assert.ok(lifted < small * 0.004, `${lifted / small}`);
  assert.ok(high > bridges * 0.7, `${high / bridges}`);
});
