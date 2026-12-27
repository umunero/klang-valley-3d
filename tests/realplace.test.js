// A station that the map has at a wrong place gets to its real one, with its tracks: scripts/lib/settle.mjs. So far this is Bukit Bintang (MRT).
// Run: node --test tests/realplace.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { PLACES, read, settle } from '../scripts/lib/settle.mjs';
import { FLOOR, stationLayout, toWorld } from '../shared/station.js';
import { DOORS, FLOORS, PLATFORM, RAILS, RED } from '../src/stations/bukitbintang/plan.js';
import { doorsOf, Network } from '../src/transit/network.js';

const data = read(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)));
const network = new Network(data), KG = network.stations.find((s) => s.code === 'KG18A');

// Where a track is, in the coordinates of a station: [u, height, v].
const seen = (st, path, s) => {
  const [x, y, z] = path.at(s, []), dx = x - st.x, dz = z - st.z;
  return [dx * st.tx + dz * st.tz, y, -dx * st.tz + dz * st.tx];
};
const pathOf = (q) => network.lines[q.l].paths[q.d];

test('the file with the trains has every such station at its real place already', () => {
  assert.equal(JSON.stringify(settle(structuredClone(data))), JSON.stringify(data), 'run: npm run data:stations');
  for (const place of PLACES) assert.ok(network.stations.some((s) => s.code === place.code && Math.hypot(s.x - place.at[0], s.z - place.at[1]) < 0.02));
});

test('Bukit Bintang: both tracks lie level and straight along the platforms, one above the other', () => {
  assert.deepEqual(KG.ys.map((y) => Math.round((y - KG.y) * 100) / 100), [RAILS.lower, RAILS.upper]);
  for (const q of KG.stops) {
    const path = pathOf(q), dir = q.d ? -1 : 1;
    for (let u = -58; u <= 58; u += 2) {
      const [a, y, v] = seen(KG, path, q.s + u);
      assert.ok(Math.abs(a - u * dir) < 0.05 && Math.abs(v) < 0.03 && Math.abs(y - KG.ys[q.d]) < 0.02, `direction ${q.d}, ${u} m: ${[a, y, v].map((n) => n.toFixed(2))}`);
    }
    assert.ok(path.isDeep(q.s), 'in the tunnel');
    // Trains can climb what the tunnels climb, and nobody feels a kink.
    let was = null;
    for (let s = q.s - 1000; s < q.s + 1000; s += 10) {
      const slope = (path.at(s + 10, [])[1] - path.at(s, [])[1]) / 10;
      assert.ok(Math.abs(slope) < 0.035, `direction ${q.d}: ${(slope * 100).toFixed(1)} % at ${(s - q.s).toFixed(0)} m`);
      if (was !== null) assert.ok(Math.abs(slope - was) < 0.005, `direction ${q.d}: a kink at ${(s - q.s).toFixed(0)} m`);
      was = slope;
    }
  }
});

test('Bukit Bintang: the two tunnels stay apart', () => {
  const [one, two] = KG.stops.map(pathOf), [a, b] = KG.stops.map((q) => q.s);
  const other = Array.from({ length: 1000 }, (_, i) => two.at(b - 1000 + i * 2, []));
  for (let s = a - 700; s < a + 540; s += 10) {
    const [x, y, z] = one.at(s, []), near = Math.min(...other.map(([p, h, q]) => Math.hypot(p - x, h - y, q - z)));
    assert.ok(near > 4.6, `${near.toFixed(1)} m between the tracks, ${(s - a).toFixed(0)} m from the platforms`);
  }
});

test('Bukit Bintang: both platforms lie on the same side of the tracks, as in the plan of the station', () => {
  const L = stationLayout(KG);
  assert.equal(L.platforms.length, 2);
  assert.deepEqual(L.platforms.map((p) => p.edges), [[-1, 0], [-1, 1]]);
  assert.deepEqual([L.end, L.v0], [PLATFORM.u1, RED]);
  assert.deepEqual([FLOORS.lower, FLOORS.upper].map((f, i) => f - (KG.ys[i] - KG.y)).map((v) => Math.round(v * 100) / 100), [FLOOR, FLOOR]);
  for (const p of L.platforms) for (let u = PLATFORM.u0; u <= PLATFORM.u1; u += 0.8) assert.ok(p.a(u) === RED && Math.abs(p.b(u) - PLATFORM.doors) < 0.03);
  for (const q of KG.stops) {
    const line = network.lines[q.l], path = pathOf(q), doors = doorsOf(line);
    assert.ok(Math.max(...doors) + 1 < PLATFORM.u1, 'the last door is before the end wall');
    assert.ok(doors.every((d, i) => !i || Math.abs(d - doors[i - 1] - DOORS) < 0.01), 'the doors are as far apart as the plan says');
    // `side` is where the platform is for somebody who looks ahead in the train: 1 to the right, -1 to the left.
    const [x, , z] = path.at(q.s, []), [ax, , az] = path.at(q.s + 1, []), [px, pz] = toWorld(KG, 0, -5);
    assert.equal(Math.sign((ax - x) * (pz - z) - (az - z) * (px - x)), q.side, `direction ${q.d}`);
  }
});

test('a made-up station moves along its tracks, and doing it twice changes nothing', () => {
  // Two tracks that run east and west beside each other, 2 m apart and one going up all the time. The station is at 2000 m.
  const steps = (list) => list.map((v, i) => Math.round(v * 100) - (i ? Math.round(list[i - 1] * 100) : 0)), n = 401, at = Array.from({ length: n }, (_, i) => i * 10);
  const line = (l, d, x, y, z) => ({ l, d, x: steps(x), y: steps(y), z: steps(z), nb: at.map(() => 0), deep: [] });
  const paths = [line(0, 0, at, at.map((x) => 5 + x * 0.01), at.map((x) => Math.sin(x / 300))), line(0, 1, at.map((x) => 4000 - x), at.map(() => 9), at.map(() => 2))];
  const stop = (d, s) => ({ l: 0, d, s, side: -1, track: d, edge: '' });
  const station = (code, x) => ({ name: code, codes: { XX: code }, x, z: 1, tx: 1, tz: 0, y: 0, ys: [0, 0], stacked: true, gap: 2, lanes: [0, 1].map(() => Array(21).fill(0.5)), stops: [stop(0, x), stop(1, 4000 - x)] });
  const world = { paths, tracks: structuredClone(paths), stations: [station('XX1', 1000), station('XX2', 2000), station('XX3', 3000)] };
  const before = structuredClone(world), place = { code: 'XX2', at: [2030, 1], rails: [12, 26], walls: { u: 50, v: -9 }, ramps: [[-600, 600], [-500, 700]] };
  settle(world, [place]);
  const st = world.stations[1], sum = (a) => { let v = 0; return a.map((d) => (v += d) / 100); };
  assert.deepEqual([st.x, st.z, st.y, st.ys, st.walls], [2030, 1, 12, [12, 26], place.walls]);
  assert.deepEqual(st.stops.map((q) => q.side), [-1, 1]);
  for (const d of [0, 1]) {
    const now = world.paths[d], old = before.paths[d], [x, y, z] = [now.x, now.y, now.z].map(sum), [oy, oz] = [old.y, old.z].map(sum);
    for (let i = 0; i < n; i++) {
      const u = x[i] - 2030, far = Math.abs(u), [from, to] = place.ramps[d];
      if (far <= 60) assert.ok(Math.abs(y[i] - place.rails[d]) < 0.011 && Math.abs(z[i] - 1) < 0.011, `level and straight at ${u}`);
      if (far >= 170) assert.ok(Math.abs(z[i] - oz[i]) < 0.011, `sideways as before at ${u}`);
      if (u < from - 1 || u > to + 1) assert.ok(Math.abs(y[i] - oy[i]) < 0.011, `as high as before at ${u}`);
    }
    // The other stops are still where they were, though the path has become a little longer or shorter.
    for (const k of [0, 2]) {
      const q = world.stations[k].stops[d], s = q.s;
      let i = 1, long = 0;
      for (; i < n - 1; i++) { const step = Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]); if (long + step >= s) break; long += step; }
      const x0 = x[i - 1] + (x[i] - x[i - 1]) * ((s - long) / Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
      assert.ok(Math.abs(x0 - world.stations[k].x) < 0.6, `${world.stations[k].name}, direction ${d}: ${x0.toFixed(2)}`);
    }
    assert.ok(st.lanes[d].every((v) => Math.abs(v) < 0.35));
  }
  const once = JSON.stringify(world);
  assert.equal(JSON.stringify(settle(world, [place])), once);
  assert.throws(() => settle(world, [{ ...place, code: 'XX9' }]), /no station/);
});
