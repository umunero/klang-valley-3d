// Parts of stations that the map only knows as buildings on columns: the covered footbridges are drawn as footbridges, and what the
// game draws itself is gone. Run: node --test tests/links.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { ROAD } from '../shared/kinds.js';
import { LANDINGS, mendLinks } from '../shared/links.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { stationLayout } from '../shared/station.js';
import { Network } from '../src/transit/network.js';
import { buildBuildings } from '../src/world/buildings.js';
import { decode } from '../src/world/tile.js';
import { terrain } from './built.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const files = new Set(JSON.parse(data('ground.json')).files);
const tileOf = (tx, tz) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz);

test('the footbridges at seven stations are found in the map', () => {
  const found = [[-29, 10], [3, 7], [-8, 3], [-12, -5], [-4, -5], [-6, 19]].map(([tx, tz]) => tileOf(tx, tz).buildings.filter((b) => b.bridge).length);
  assert.deepEqual(found, [1, 2, 1, 1, 1, 1]);
});

test('what the game draws itself is taken out of the map, nothing else', () => {
  const square = (x, z, min) => ({ style: 1, pitched: false, h: 12, min, rings: [Float64Array.from([x - 5, z - 5, x + 5, z - 5, x + 5, z + 5, x - 5, z + 5])] });
  const tile = { ox: 3000, oz: 7000, buildings: [square(191.6, 356.6, 5.4), square(191.6, 356.6, 0), square(300, 300, 5.4)] };
  assert.deepEqual(mendLinks(tile).buildings.map((b) => [b.min, b.bridge]), [[0, undefined], [5.4, undefined]]);
  assert.equal(tileOf(3, 7).buildings.filter((b) => b.min === 5.4 && b.h === 7.8 && b.rings[0].length === 12).length, 0, 'the hall of Taman Mutiara');
});

test('a footbridge is open above its solid sides', () => {
  const bridge = { style: 7, bridge: true, pitched: false, min: 5.4, h: 9.3, rings: [Float64Array.from([10, 10, 10, 60, 18, 60, 18, 10])] };
  const { pos, idx } = buildBuildings({ ox: 0, oz: 0, buildings: [bridge] }, { at: () => 0 }, 2, null, false), at = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
  let open = 0, wide = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(idx[t + k])), low = Math.min(a[1], b[1], c[1]), high = Math.max(a[1], b[1], c[1]);
    if (low > 8 || high < 7.8 || high - low < 1.5) continue;
    open++;
    wide = Math.max(wide, ...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[2] - q[2])));
  }
  assert.ok(open > 40, 'thin posts hold the roof');
  assert.ok(wide < 0.5, `nothing wider than a post between the sides and the roof, but ${wide.toFixed(2)} m`);
});

test('no scrap of a footbridge stands at the stairs of a station, and cut steps reach the street', () => {
  const ways = (x, z) => tileOf(Math.floor(x / 1000), Math.floor(z / 1000)).roads.filter((e) => e.cls >= 7).map((e) => ({ ...e, x: e.pts[0] + Math.floor(x / 1000) * 1000, z: e.pts[1] + Math.floor(z / 1000) * 1000 })).filter((e) => Math.hypot(e.x - x, e.z - z) < 0.3);
  const inAir = (x, z) => ways(x, z).filter((e) => e.lift);
  for (const [x, z] of [[1408.8, -749.5], [2648.3, -1001.5], [2648.4, -1011.1], [-1744.4, -1712.4], [-30095.4, 15722.6], [-1389.6, 2066.6]]) assert.deepEqual(inAir(x, z), [], `${x}, ${z}`);
  for (const [x, z, end] of [[-13082.7, 938.3, 0], [-15483.8, -2090.5, -1], [-9222.7, -5538.1, 0]]) assert.ok(ways(x, z).some((e) => e.lift?.at(end) === 0), `${x}, ${z}`);
  assert.ok(ways(-29998.6, 16884.3).every((e) => !e.lift), 'Klang Jaya: a path, not a bridge');
  const [long] = ways(6614.6, 14482.9).filter((e) => e.lift?.at(-1) > 5);
  assert.ok(Math.hypot(long.pts.at(-2) + 6000 - 6626.4, long.pts.at(-1) + 14000 - 14509.7) < 0.3, 'the bridge at Bukit Dukung has no hole');
});

test('no footbridge ends in the air beside six stations: it comes down, or it reaches the wall of the hall', () => {
  const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
  // How many ends are left there that touch a hall
  for (const [code, joined] of [['KJ16', 0], ['AG3', 1], ['MR11', 2], ['AG5', 0], ['KJ26', 0], ['PY13', 0]]) {
    const st = network.stations.find((s) => Object.values(s.codes).includes(code)), { hall, v0, v1 } = stationLayout(st), ways = [];
    for (const [i, j] of [[-60, -60], [60, -60], [-60, 60], [60, 60]].map(([a, b]) => [Math.floor((st.x + a) / 1000), Math.floor((st.z + b) / 1000)]).filter((p, k, all) => all.findIndex((q) => `${q}` === `${p}`) === k)) {
      // A landing beside the hall (plaza) may end where it likes.
      for (const e of tileOf(i, j).roads) if (e.cls >= ROAD.path && e.lift) ways.push(Array.from({ length: e.n }, (_, k) => [e.pts[k * 2] + i * 1000, e.pts[k * 2 + 1] + j * 1000, e.lift[k]]));
    }
    let halls = 0;
    for (const way of ways) for (const p of [way[0], way.at(-1)]) {
      if (p[2] < 1.5 || Math.hypot(p[0] - st.x, p[1] - st.z) > 45) continue;
      if (ways.some((w) => w !== way && w.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5 && Math.abs(p[2] - q[2]) < 1.5))) continue;
      const dx = p[0] - st.x, dz = p[1] - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz;
      assert.ok(u > hall.u0 && u < hall.u1 && Math.min(Math.abs(v - v0), Math.abs(v - v1)) < 0.3, `${code}: ${p.map((q) => q.toFixed(1))}`);
      assert.ok(Math.abs(terrain.at(p[0], p[1]) + p[2] - st.y - hall.y) < 0.3, `${code}: as high as the floor of the hall`);
      halls++;
    }
    assert.equal(halls, joined, code);
  }
  assert.equal(LANDINGS.length, 42);
});

test('Jalan Ipoh runs on below the stations Kentonmen and Jalan Ipoh, and nothing stands on it', () => {
  const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin')))), apart = ([x, z], [ax, az, bx, bz]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  for (const [tx, tz, code, gaps] of [
    [-4, -5, 'PY14', [[-3551.2, -4222.1, -3540.9, -4091.4], [-3557.9, -4082.9, -3569.3, -4220.8]]],
    [-4, -4, 'PY15', [[-3392.3, -3551.2, -3386.6, -3538.9], [-3428, -3521.4, -3433.8, -3534.3]]],
  ]) {
    const { roads, buildings, ox, oz } = tileOf(tx, tz), st = network.stations.find((s) => Object.values(s.codes).includes(code));
    for (const gap of gaps) {
      const [piece, ...more] = roads.filter((e) => e.n === 2 && [...e.pts].every((p, i) => Math.abs(p + (i % 2 ? oz : ox) - gap[i]) < 0.1));
      assert.ok(piece && !more.length && !piece.lift, `${code}: the street from ${gap.slice(0, 2)}`);
      const before = roads.filter((e) => e !== piece && e.b === piece.a), after = roads.filter((e) => e !== piece && e.a === piece.b);
      assert.ok(before.length === 1 && after.length >= 1 && [...before, ...after].every((e) => e.cls === piece.cls && e.lanes === piece.lanes), `${code}: it joins the same road at both ends`);
      const middle = [(gap[0] + gap[2]) / 2 - ox, (gap[1] + gap[3]) / 2 - oz], within = (r) => { let odd = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > middle[1] !== r[j + 1] > middle[1] && middle[0] < ((r[j] - r[i]) * (middle[1] - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd; return odd; };
      assert.ok(buildings.filter((b) => within(b.rings[0])).every((b) => b.bridge && b.min > 5), `${code}: only a footbridge over it`);
      for (const [u, v] of st.columns ?? []) assert.ok(apart([st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v], gap) > piece.width / 2 + 1, `${code}: a column of the station at ${u}, ${v}`);
    }
  }
  // The footbridges of the station Jalan Ipoh are as wide as in the map, and the buildings at their ends stand on the ground as before.
  const { buildings, roads } = tileOf(-4, -4), size = (b) => { const [r] = b.rings; let sum = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) sum += r[j] * r[i + 1] - r[i] * r[j + 1]; return Math.round(Math.abs(sum) / 2); };
  assert.deepEqual(buildings.filter((b) => b.bridge).map(size), [186, 453]);
  const [way] = roads.filter((e) => e.roofed);
  assert.deepEqual([way.n, ...way.lift].map((v) => +v.toFixed(2)), [3, 5.55, 5.55, 5.55]);
});
