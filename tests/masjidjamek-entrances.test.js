// The six ways down into Masjid Jamek (src/stations/masjidjamek/entrances.js): where they stand, what is in their way, and that people can walk in.
// Run: node --test tests/masjidjamek-entrances.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { TILE } from '../shared/geo.js';
import { AREA, ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { toWorld } from '../shared/station.js';
import { SITES } from '../shared/stations.js';
import { LOOKS } from '../src/stations/masjidjamek/entrances.js';
import file from '../src/stations/masjidjamek.js';
import { know } from '../src/stations/index.js';
import { decode } from '../src/world/tile.js';

const [site] = SITES.filter((s) => s.id === 'masjidjamek');
know(file, site);
const { by, passage, stations, world } = await import('./jamek.js');

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const files = new Set(JSON.parse(data('ground.json')).files), tiles = new Map();
function tileAt(x, z) {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), key = `${tx}_${tz}`;
  if (!tiles.has(key)) {
    const f = fileOf(tx, tz, files);
    tiles.set(key, f && decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${f}.bin`), tx, tz))), tx, tz));
  }
  return tiles.get(key);
}
const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};
const near = (p, x, z) => {
  let best = Infinity;
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - p[i - 2] - dx * t, z - p[i - 1] - dz * t));
  }
  return best;
};
// 'water', 'road', 'house' or null at a place of the world. Houses that begin high above the ground are bridges over it.
function there(x, z) {
  const t = tileAt(x, z), px = x - t.ox, pz = z - t.oz;
  if (t.areas.some((a) => a.kind === AREA.water && inside(a.rings[0], px, pz)) || t.rivers.some((r) => near(r.pts, px, pz) < r.width / 2)) return 'water';
  if (t.roads.some((e) => e.cls <= ROAD.street && (!e.lift || Math.max(...e.lift) < 0.6) && near(e.pts, px, pz) < e.width / 2)) return 'road';
  return t.buildings.some((b) => b.min < 7 && inside(b.rings[0], px, pz)) ? 'house' : null;
}

const KJ = by('KJ13'), s = stations.list[KJ.id];
stations.need(s);
// Where OpenStreetMap has them (25 December 2026). Its letters are not those of the game.
// F stands 4 m from its point: at the point, the stairs of the footbridge come down into its opening.
const OSM = { A: [-1631.8, 880.9], B: [-1660, 917.9], C: [-1680, 865.6], D: [-1703.3, 940.4], E: [-1687.7, 906.8], F: [-1678.6, 970.3] };
const at = (e, x, z) => [e.x + Math.cos(e.a) * x - Math.sin(e.a) * z, e.z + Math.sin(e.a) * x + Math.cos(e.a) * z];
// All of a rectangle of an entrance, every half metre.
const spots = (e) => {
  const [x0, x1, z0, z1] = LOOKS[e.name].reach, out = [];
  for (let x = x0 - 1.5; x <= x1; x += 0.5) for (let z = z0; z <= z1; z += 0.5) out.push([x, z, ...at(e, x, z)]);
  return out;
};

test('Masjid Jamek has its six entrances, each where OpenStreetMap has one and each with a look of its own', () => {
  assert.deepEqual(KJ.exits.map((e) => e.name), ['A', 'B', 'C', 'D', 'E', 'F']);
  for (const e of KJ.exits) assert.ok(Math.hypot(e.x - OSM[e.name][0], e.z - OSM[e.name][1]) < (e.name === 'F' ? 4.1 : 3), `entrance ${e.name}`);
  assert.equal(new Set(KJ.exits.map((e) => file.entrances[e.name].build)).size, 6);
});

test('no entrance stands on a road, in a house of the map or in the river', () => {
  const bad = KJ.exits.flatMap((e) => spots(e).map(([x, z, wx, wz]) => [there(wx, wz), x, z]).filter(([what]) => what)
    .slice(0, 3).map(([what, x, z]) => `${e.name}: a ${what} at ${x.toFixed(1)}, ${z.toFixed(1)}`));
  assert.deepEqual(bad, []);
});

test('the entrances keep clear of each other, of the rooms above the ground and of the raised station', () => {
  const up = passage.parts.filter((p) => p.f === 1 && ['plaza', 'steps', 'landing', 'up1', 'up2', 'lobby'].includes(p.id)), AG = by('AG7'), L = stations.list[AG.id].L;
  const boxes = up.map((p) => ({ name: p.id, u0: p.u0 - 0.35, u1: p.u1 + 0.35, v0: p.v0 - 0.35, v1: p.v1 + 0.35 }));
  for (const { e: name, shape } of stations.list[AG.id].exits.map((q) => ({ e: q.name, shape: q.shape }))) {
    const pts = [shape.top, shape.foot], us = pts.map((q) => q[0]), vs = pts.map((q) => q[1]);
    boxes.push({ name: `stairs ${name}`, u0: Math.min(...us) - 1.6, u1: Math.max(...us) + 1.6, v0: Math.min(...vs) - 1.6, v1: Math.max(...vs) + 1.6 });
  }
  boxes.push({ name: 'the hall', u0: -L.hall.u, u1: L.hall.u, v0: L.v0, v1: L.v1 });
  for (const e of KJ.exits) {
    for (const [x, z, wx, wz] of spots(e)) {
      const u = (wx - AG.x) * AG.tx + (wz - AG.z) * AG.tz, v = (wz - AG.z) * AG.tx - (wx - AG.x) * AG.tz;
      // Under the raised platforms one may stand below the hall, so only the plaza and the houses count here.
      for (const b of boxes.filter((q) => q.name !== 'the hall')) assert.ok(u < b.u0 || u > b.u1 || v < b.v0 || v > b.v1, `${e.name} in ${b.name} at ${x}, ${z}`);
    }
    for (const q of KJ.exits) if (q !== e) for (const [, , wx, wz] of spots(e)) {
      const [x0, x1, z0, z1] = LOOKS[q.name].reach, c = Math.cos(q.a), n = Math.sin(q.a), x = (wx - q.x) * c + (wz - q.z) * n, z = (wz - q.z) * c - (wx - q.x) * n;
      assert.ok(x < x0 || x > x1 || z < z0 || z > z1, `${e.name} and ${q.name} overlap`);
    }
  }
});

test('people walk from the street to the foot of the stairs of each entrance', () => {
  for (const e of KJ.exits) {
    const c = Math.cos(e.a), q = Math.sin(e.a), y = stations.list[KJ.id].exits.find((x) => x.name === e.name).y;
    for (const side of [-0.9, 0, 0.9]) {
      const p = (x, h) => [e.x + c * x - q * side, y + h, e.z + q * x + c * side];
      assert.equal(world.solids.sweep(...p(-6.5, 0.9), ...p(-3, 0.9), 0.3), 1, `${e.name}, ${side}`);
      assert.equal(world.solids.sweep(...p(-3, 0.9), ...p(2.5, -1.8), 0.25), 1, `${e.name}, down, ${side}`);
    }
  }
});

// The stairs of the footbridge come down beside entrance F (the steps of the map, 2.4 m wide, from 5.1 m at -1673.1, 964.1).
test('the foot of the footbridge stairs beside entrance F is free, and about 1.5 m in front of it', () => {
  const top = [-1673.1, 964.1], foot = [-1679.4, 969.3], long = Math.hypot(foot[0] - top[0], foot[1] - top[1]), d = [(foot[0] - top[0]) / long, (foot[1] - top[1]) / long];
  const F = KJ.exits.find((e) => e.name === 'F'), y = stations.list[KJ.id].exits.find((e) => e.name === 'F').y;
  // From where the stairs are as high as a person, to 1.5 m beyond their foot.
  for (const side of [-1.2, -0.6, 0, 0.6, 1.2]) {
    const at = (t) => [foot[0] + d[0] * t - d[1] * side, foot[1] + d[1] * t + d[0] * side];
    for (let t = -3.7; t <= 1.5; t += 0.2) {
      const [x, z] = at(t), lx = (x - F.x) * Math.cos(F.a) + (z - F.z) * Math.sin(F.a), lz = (z - F.z) * Math.cos(F.a) - (x - F.x) * Math.sin(F.a);
      assert.ok(lx < -4.4 || lx > 4.2 || Math.abs(lz) > 2.2, `the opening is under the stairs at ${t.toFixed(1)}, ${side}`);
    }
    const [ax, az] = at(-1), [bx, bz] = at(1.5);
    assert.equal(world.solids.sweep(ax, y + 1, az, bx, y + 1, bz, 0.25), 1, `something stands there, ${side}`);
  }
});
