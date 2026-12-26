// The guide's way along the streets: must exist, must not be much longer than needed, and must not
// lead through walls.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { inWorld } from '../shared/geo.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { decode } from '../src/world/tile.js';
import { findWay } from '../src/world/ways.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), files = new Set(grid.files);
const packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const { stations } = JSON.parse(zlib.gunzipSync(data('transit.bin')));
const cache = new Map();
const tile = (tx, tz) => {
  const key = `${tx} ${tz}`, name = fileOf(tx, tz, files);
  if (!cache.has(key)) cache.set(key, name && decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${name}.bin`), tx, tz))), tx, tz));
  return cache.get(key);
};

function run(from, to) {
  const tiles = [];
  for (let x = Math.floor((Math.min(from.x, to.x) - 200) / 1000); x <= Math.floor((Math.max(from.x, to.x) + 200) / 1000); x++) {
    for (let z = Math.floor((Math.min(from.z, to.z) - 200) / 1000); z <= Math.floor((Math.max(from.z, to.z) + 200) / 1000); z++) if (inWorld(x, z)) tiles.push(tile(x, z));
  }
  const box = { x0: Math.min(from.x, to.x) - 260, x1: Math.max(from.x, to.x) + 260, z0: Math.min(from.z, to.z) - 260, z1: Math.max(from.z, to.z) + 260 };
  const steps = findWay(tiles.filter(Boolean), { from, to: [to], box }, terrain);
  let at;
  do at = steps.next();
  while (!at.done);
  return at.value;
}

// The length of a way, and how many metres of it are inside buildings. The first and the last building
// do not count: a start may be in a house, and some stations are in a mall.
function check(way, from, to) {
  const inside = (x, z) => {
    const t = tile(Math.floor(x / 1000), Math.floor(z / 1000));
    return !!t?.buildings.some((b) => b.min < 2.2 && b.h > 0.6 && within(b.rings[0], x - t.ox, z - t.oz));
  };
  let length = 0;
  const pts = [[from.x, from.z]], hits = [];
  for (let i = 0; i < way.length; i += 3) pts.push([way[i], way[i + 1]]);
  pts.push([to.x, to.z]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az);
    length += l;
    for (let s = 0; s < l; s += 1) hits.push(inside(ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l));
  }
  const first = hits.indexOf(false), last = hits.lastIndexOf(false);
  return { length, walls: hits.slice(first, last + 1).filter(Boolean).length, where: pts.filter(([x, z]) => inside(x, z)) };
}
function within(r, x, z) {
  let odd = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
  return odd;
}

test('ways to stations go around buildings', { timeout: 300000 }, () => {
  const all = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const st of stations) {
    const e = st.exits?.[0], to = { x: e?.x ?? st.x, z: e?.z ?? st.z }, turn = random() * Math.PI * 2, d = 250 + random() * 450;
    const from = { x: to.x + Math.cos(turn) * d, z: to.z + Math.sin(turn) * d }, begin = performance.now();
    const way = run(from, to)?.points, ms = performance.now() - begin;
    all.push({ code: Object.values(st.codes)[0], d, ms, from, to, ...(way ? check(way, from, to) : { length: Infinity, walls: 0 }) });
  }
  const none = all.filter((w) => w.length === Infinity), long = all.filter((w) => w.length < Infinity && w.length > w.d * 2.6), wall = all.filter((w) => w.walls > 12);
  const mean = (f) => all.filter((w) => w.length < Infinity).reduce((n, w) => n + f(w), 0) / (all.length - none.length);
  console.log(`${all.length} ways, none ${none.length}, long ${long.length}, through walls ${wall.length}, on average ${mean((w) => w.length / w.d).toFixed(2)} times the straight line, ${mean((w) => w.ms).toFixed(0)} ms`);
  if (process.env.SHOW) for (const [name, list] of Object.entries({ none, long, wall })) console.log(name, list.map((w) => `${w.code} d ${w.d.toFixed(0)} length ${w.length.toFixed(0)} walls ${w.walls} ${name === 'wall' ? JSON.stringify(w.where.map((q) => q.map(Math.round))) + JSON.stringify([w.from, w.to]) : ''}`).join('; '));
  assert.ok(none.length < 3 && long.length < all.length * 0.12 && wall.length < all.length * 0.1);
});

test('from Tun Sambanthan to KL Sentral', () => {
  const by = (code) => stations.find((s) => Object.values(s.codes).includes(code)), a = by('MR2'), b = by('KJ15');
  const from = { x: a.exits[0].x ?? a.x, z: a.exits[0].z ?? a.z }, to = { x: b.exits[0].x ?? b.x, z: b.exits[0].z ?? b.z };
  const way = run(from, to).points, { length, walls } = check(way, from, to), d = Math.hypot(to.x - from.x, to.z - from.z);
  console.log(`${d.toFixed(0)} m apart, way ${length.toFixed(0)} m, ${walls} m in walls`);
  if (process.env.SHOW) console.log([...way].map((v, i) => (i % 3 === 0 ? '\n' : ' ') + v.toFixed(0)).join(''));
  assert.ok(length < d * 2.5 && walls < 8);
});

test('who stands in front of a big mall is not led through its wall', () => {
  // Door D of Merdeka and the middle of 118 Mall behind it, 95 m away. And from the other side of Jalan Hang Jebat.
  const mall = { x: -1109, z: 1838 };
  for (const from of [{ x: -1073.8, z: 1750.4 }, { x: -1060, z: 1722 }]) {
    const { points, open } = run(from, mall), { walls } = check(points, from, { x: points.at(-3), z: points.at(-2) });
    assert.equal(open, false, 'there is no way in');
    assert.equal(walls, 0);
    const t = tile(-2, 1);
    for (let i = 0; i < points.length; i += 3) assert.ok(!t.buildings.some((b) => within(b.rings[0], points[i] - t.ox, points[i + 1] - t.oz)), `${points[i]}, ${points[i + 1]} is in a house`);
  }
});
