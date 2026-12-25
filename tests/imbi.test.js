// Imbi (monorail MR5): the five exits, and somebody who walks with the guide from each exit to each platform and back.
// Run: node --test tests/imbi.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { fileOf, takeTile } from '../shared/pack.js';
import { EXIT } from '../shared/station.js';
import { SITES } from '../shared/stations.js';
import { Player } from '../src/life/player.js';
import bukitbintang from '../src/stations/bukitbintang.js';
import imbi from '../src/stations/imbi.js';
import { ALL, uvOf } from '../src/stations/imbi/timesplan.js';
import { decode } from '../src/world/tile.js';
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

// The tile of the map with Times Square (x -1000 to 0, z 1000 to 2000), after the map is put right for the sites.
test('the 23 buildings of the map that Times Square draws again and the two roofs over the stairs are gone, and the six boxes it does not draw stay', () => {
  const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
  const files = new Set(JSON.parse(data('ground.json')).files);
  const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(-1, 1, files)}.bin`), -1, 1))), -1, 1);
  const middle = ({ rings: [ring] }) => {
    let x = 0, z = 0;
    for (let i = 0; i < ring.length; i += 2) [x, z] = [x + (ring[i] * 2) / ring.length, z + (ring[i + 1] * 2) / ring.length];
    return [tile.ox + x, tile.oz + z];
  };
  const near = (b, [x, z]) => Math.hypot(middle(b)[0] - x, middle(b)[1] - z) < 1.5;
  const site = SITES.find((q) => q.id === 'imbi');
  assert.equal(site.hide.length, 25, '23 of Times Square and the two roofs over the stairs of the station (OpenStreetMap ways 583622245 and 583622244)');
  // No circle catches a building any more, and no tower of the map is left in the area of the mall.
  for (const [cx, cz] of site.hide) assert.ok(!tile.buildings.some((b) => near(b, [cx, cz])), `a building at ${cx}, ${cz}`);
  const area = tile.buildings.filter((b) => { const [x, z] = middle(b); return x > -265 && x < 10 && z > 1630 && z < 1870; });
  assert.equal(area.length, 20, 'the buildings of the map in the area of the mall: the 23 and the two roofs are gone, 20 stay');
  assert.ok(area.every((b) => b.h < 200), 'no tower of 203 m is left');
  // The six boxes that the file of Times Square does not draw.
  for (const p of [[-56.1, 1727.7], [-228.1, 1744.6], [-217.9, 1776.4], [-51.9, 1808.3], [-38, 1730.6], [-21.2, 1726.3]]) {
    assert.ok(area.some((b) => near(b, p)), `the building at ${p} stays`);
  }
});

// Does the triangle a, b, c lie across the segment from o along d (Moeller and Trumbore)?
function crosses(o, d, [a, b, c]) {
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const e1 = sub(b, a), e2 = sub(c, a), h = x(d, e2), det = dot(e1, h);
  if (Math.abs(det) < 1e-9) return false;
  const f = 1 / det, from = sub(o, a), u = f * dot(from, h);
  if (u < 0 || u > 1) return false;
  const q = x(from, e1), v = f * dot(d, q);
  if (v < 0 || u + v > 1) return false;
  const t = f * dot(e2, q);
  return t > 0.001 && t < 0.999;
}

// How many of the 33 rays across the head of the stairs of every way to the street meet a triangle of the station: the rays run from 0.9 m before the head
// of the stairs to 0.9 m behind it, 0.2, 0.5 and 0.8 m over the floor of the hall, over the width of the stairs. Imbi once drew its stairs towards +u only: at B,
// D and E (stairs towards -u and straight on) the parapet of the bridge ran across their head, and the roof, the walls and the front stood on the wrong side.
function blocked(s) {
  const { st, L } = s, tris = [], out = {};
  for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) {
    if (mesh.isInstancedMesh || !mesh.geometry?.index) continue;
    const { position: p } = mesh.geometry.attributes, { index } = mesh.geometry;
    for (let k = 0; k < index.count; k += 3) {
      tris.push([0, 1, 2].map((q) => {
        const i = index.getX(k + q), x = p.getX(i) + mesh.position.x - s.x, z = p.getZ(i) + mesh.position.z - s.z;
        return [x * st.tx + z * st.tz, p.getY(i) + mesh.position.y - st.y, z * st.tx - x * st.tz];
      }));
    }
  }
  for (const e of s.exits) {
    if (!e.shape || e.drop < 0.4) continue;
    const [a, c] = e.shape.step, [u, v] = e.shape.top;
    let hit = 0;
    for (let q = -EXIT / 2 + 0.45; q <= EXIT / 2 - 0.45; q += 0.23) {
      for (const h of [0.2, 0.5, 0.8]) {
        const from = [u - a * 0.9 - c * q, L.hall.y + h, v - c * 0.9 + a * q], d = [a * 1.8, 0, c * 1.8];
        if (tris.some((t) => crosses(from, d, t))) hit++;
      }
    }
    out[e.name] = hit;
  }
  return out;
}

test('nothing lies across the head of the stairs of any way to the street at Imbi (stairs towards +u and -u, and straight on) and at Bukit Bintang', () => {
  for (const [name, s] of [['Imbi', station()], ['Bukit Bintang', built('MR6', undefined, bukitbintang)]]) {
    const hits = blocked(s);
    assert.ok(Object.keys(hits).length >= 2, `${name}: ways to the street`);
    for (const [exit, hit] of Object.entries(hits)) assert.ok(hit <= 2, `${name} ${exit}: ${hit} of 33 rays meet something across the head of the stairs`);
  }
});

test('the stairs to the street stand in front of Berjaya Times Square, not inside it', () => {
  const { st, exits } = station();
  const inside = (poly, [u, v]) => poly.reduce((hit, [a, b], i) => {
    const [c, d] = poly[(i + 1) % poly.length];
    return (b > v) !== (d > v) && u < a + ((c - a) * (v - b)) / (d - b) ? !hit : hit;
  }, false);
  for (const { name, shape: { top, foot, step: [a, c] } } of exits) { // from the head of the stairs on: the end of the bridge of E touches the wall
    for (let k = 0; k <= 20; k++) for (const side of [-1, 1]) {
      const off = side * (EXIT / 2 + 0.1), u = top[0] + ((foot[0] - top[0]) * k) / 20 - c * off, v = top[1] + ((foot[1] - top[1]) * k) / 20 + a * off;
      const at = uvOf(st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v);
      assert.ok(!ALL.some(({ poly }) => inside(poly, at)), `${name}: ${u.toFixed(1)}, ${v.toFixed(1)} is inside the mall`);
    }
  }
});

test('no column of the map that holds nothing stands beside the station', () => {
  const site = SITES.find((s) => s.id === 'imbi');
  assert.deepEqual(site.columns, [[[-245.3, 1645.1]], [[-232, 1695.8]]]);
});
