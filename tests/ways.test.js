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

test('no way cuts the corner of a building, and none leads out to where nobody knows what stands there', () => {
  // [station, x, z of the start, what was wrong there]. The game knows the buildings up to 260 m beside the straight line.
  const PLACES = [['KG16', -1420, 1959, 'corner'], ['KG08', -11155, 544, 'corner'], ['KJ15', -2835, 2883, 'corner'], ['KJ14', -2129, 2065, 'corner'], ['KG35', 9101, 19203, 'corner'], ['SA5', -12774, 3477, 'corner'], ['KT6', -2660, 45952, 'edge'], ['KT6', -2680, 46040, 'edge'], ['KT6', -2560, 45860, 'edge']], bad = [];
  for (const [code, x, z, why] of PLACES) {
    const st = stations.find((s) => Object.values(s.codes).includes(code)), from = { x, z }, to = st.exits.map((e) => ({ x: e.x ?? st.x, z: e.z ?? st.z })), xs = [x, ...to.map((p) => p.x)], zs = [z, ...to.map((p) => p.z)];
    const box = { x0: Math.min(...xs) - 260, x1: Math.max(...xs) + 260, z0: Math.min(...zs) - 260, z1: Math.max(...zs) + 260 }, tiles = [];
    for (let i = Math.floor(box.x0 / 1000); i <= Math.floor(box.x1 / 1000); i++) for (let k = Math.floor(box.z0 / 1000); k <= Math.floor(box.z1 / 1000); k++) if (inWorld(i, k) && tile(i, k)) tiles.push(tile(i, k));
    const steps = findWay(tiles, { from, to, box }, terrain);
    let at;
    do at = steps.next();
    while (!at.done);
    const { points } = at.value, way = [[x, z, 0]];
    for (let i = 0; i < points.length; i += 3) way.push([points[i], points[i + 1], points[i + 2] - terrain.at(points[i], points[i + 1])]);
    for (const [a, b] of way) if (a < box.x0 - 20 || a > box.x1 + 20 || b < box.z0 - 20 || b > box.z1 + 20) bad.push(`${code} (${why}): ${a.toFixed(0)}, ${b.toFixed(0)} is outside`);
    for (let i = 1; i < way.length; i++) {
      const [[ax, az, ah], [bx, bz, bh]] = [way[i - 1], way[i]], l = Math.hypot(bx - ax, bz - az);
      let metres = 0;
      for (let s = 0; s < l; s += 0.25) {
        const px = ax + ((bx - ax) * s) / l, pz = az + ((bz - az) * s) / l, t = tile(Math.floor(px / 1000), Math.floor(pz / 1000));
        // Below a bridge there may be a house.
        if (ah + ((bh - ah) * s) / l < 2 && t?.buildings.some((b) => b.min < 2.2 && b.h > 0.6 && within(b.rings[0], px - t.ox, pz - t.oz) && !b.rings.slice(1).some((r) => within(r, px - t.ox, pz - t.oz)))) metres += 0.25;
      }
      if (metres > 0.5) bad.push(`${code} (${why}): ${metres} m through a house from ${ax.toFixed(0)}, ${az.toFixed(0)} to ${bx.toFixed(0)}, ${bz.toFixed(0)}`);
    }
  }
  assert.deepEqual(bad, []);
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
