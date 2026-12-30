// No tunnel runs into another one: from the front window of a train the floor of another tunnel hung in the air (issue 64). It looks at the
// walls as they are drawn, on all lines. Run: node --test tests/tunnels.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { BENDS, read, settle } from '../scripts/lib/settle.mjs';
import { BED, tubeWall } from '../src/transit/tube.js';
import { Network, Path } from '../src/transit/network.js';

const data = read(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))), network = new Network(data);
const NEAR = 0.02; // so many metres one wall may stand in the other. With 0.1 one sees a strip of it in the picture

const halls = network.stations.filter((st) => st.kind === 'under');
const inHall = (x, y, z) => halls.some((h) => Math.abs((x - h.x) * h.tx + (z - h.z) * h.tz) <= h.platform / 2 + 8 && Math.hypot(x - h.x, z - h.z) < 90 && h.ys.some((v) => Math.abs(v - y) < 3));
const tracks = data.tracks.map((raw) => {
  const path = new Path(raw), nb = new Float32Array(raw.nb.length), deep = new Uint8Array(raw.nb.length);
  raw.nb.reduce((v, k, i) => ((nb[i] = (v + k) / 10), v + k), 0);
  for (const [a, b] of raw.deep) deep.fill(1, a, b + 1);
  return { name: `${network.lines[raw.l].id} to ${network.lines[raw.l].ends[raw.d]}`, line: network.lines[raw.l], path, nb, deep: deep.map((v, i) => v && !inHall(path.x[i], path.y[i], path.z[i]) ? 1 : 0) };
});
const grid = new Map(), CELL = 15, cell = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
for (const t of tracks) {
  for (let i = 1; i < t.path.x.length; i++) {
    if (!t.deep[i - 1] || !t.deep[i]) continue;
    const key = cell(t.path.x[i], t.path.z[i]);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push([t, i]);
  }
}

// The walls of a tube as a closed ring of points, and the corners of the bed of its track.
const ringOf = (nb) => Array.from({ length: 36 }, (_, q) => tubeWall((q / 36) * Math.PI * 2, nb));
// How deep a point is inside a ring (all rings are without bends inwards), below 0 outside.
function inside(ring, x, y) {
  let least = Infinity;
  for (let q = 0; q < ring.length; q++) {
    const [ax, ay] = ring[q], [bx, by] = ring[(q + 1) % ring.length], l = Math.hypot(bx - ax, by - ay);
    if (l > 1e-6) least = Math.min(least, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / l);
  }
  return least;
}

// How far the tube of another track stands in the one round point i of a track.
function cut(t, i) {
  const { x, y, z } = t.path, a = Math.max(1, i), l = Math.hypot(x[a] - x[a - 1], z[a] - z[a - 1]) || 1, dx = (x[a] - x[a - 1]) / l, dz = (z[a] - z[a - 1]) / l;
  let worst = { by: 0 }, own = null;
  for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const [o, k] of grid.get(cell(x[i] + p * CELL, z[i] + q * CELL)) ?? []) {
    if (o === t) continue;
    const P = o.path, ex = P.x[k] - P.x[k - 1], ez = P.z[k] - P.z[k - 1], f = Math.max(0, Math.min(1, ((x[i] - P.x[k - 1]) * ex + (z[i] - P.z[k - 1]) * ez) / (ex * ex + ez * ez || 1)));
    const ox = P.x[k - 1] + ex * f - x[i], oz = P.z[k - 1] + ez * f - z[i], far = Math.hypot(ox, oz), up = P.y[k - 1] + (P.y[k] - P.y[k - 1]) * f - y[i];
    if (far > 5.5 || Math.abs(up) > 5.2) continue;
    const v = Math.sign(-ox * dz + oz * dx) * far, same = Math.sign(ex * dx + ez * dz) || 1;
    const twin = o.nb[k - 1] && o.nb[k] ? o.nb[k - 1] + (o.nb[k] - o.nb[k - 1]) * f : o.nb[f < 0.5 ? k - 1 : k];
    own ??= ringOf(t.nb[i]);
    const by = Math.max(...[...ringOf(twin * same), [-BED, -0.35], [BED, -0.35]].map(([a, b]) => inside(own, a + v, b + up)));
    if (by > worst.by) worst = { by, o, v, up };
  }
  return worst;
}

test('no tunnel stands in another one', () => {
  const found = [];
  let points = 0;
  for (const t of tracks) {
    for (let i = 0; i < t.path.x.length; i++) {
      if (!t.deep[i]) continue;
      points++;
      const { by, o, v, up } = cut(t, i);
      if (by > NEAR) found.push(`${t.name}, ${t.path.s[i].toFixed(0)} m: ${o.name} stands ${by.toFixed(2)} m in it, ${v.toFixed(1)} m to the right and ${up.toFixed(1)} m higher`);
    }
  }
  assert.ok(points > 4000, `only ${points} points in tunnels`);
  assert.deepEqual(found, []);
});

test('trains can climb the new stretches, and nobody feels a kink', () => {
  for (const { line, d, points } of BENDS) {
    const path = network.lines.find((l) => l.id === line).paths[d], at = ([x, z]) => path.s.reduce((b, s, i) => (Math.hypot(path.x[i] - x, path.z[i] - z) < Math.hypot(path.x[b] - x, path.z[b] - z) ? i : b), 0);
    let was = null, way = null; // the direction is looked at only where a track was moved to the side: other entries change nothing but heights, also where the track of the map bends
    for (let s = path.s[at(points[0])] - 10; s < path.s[at(points.at(-1))] + 10; s += 10) {
      const [x, y, z] = path.at(s, []), [x1, y1, z1] = path.at(s + 10, []), slope = (y1 - y) / 10, turn = Math.atan2(z1 - z, x1 - x), where = `${line} ${d}, ${x.toFixed(0)}, ${z.toFixed(0)}`;
      assert.ok(Math.abs(slope) < 0.05, `${where}: ${(slope * 100).toFixed(1)} %`);
      if (was !== null) assert.ok(Math.abs(slope - was) < 0.015, `${where}: a kink of ${((slope - was) * 100).toFixed(1)} %`);
      if (way !== null && points.some((q) => q[3])) assert.ok(Math.abs(Math.atan2(Math.sin(turn - way), Math.cos(turn - way))) < 0.1, `${where}: a bend of ${(turn - way).toFixed(3)}`);
      [was, way] = [slope, turn];
    }
  }
});

test('the platforms lie where they were: a bend begins behind the end of a platform', () => {
  for (const { line, d, points } of BENDS) for (const [x, z] of points) {
    for (const st of network.stations) if (st.codes[line]) assert.ok(Math.abs((x - st.x) * st.tx + (z - st.z) * st.tz) > st.platform / 2 + 7 || Math.hypot(x - st.x, z - st.z) > 100, `${line} ${d}: ${x}, ${z} is at ${st.name}`);
  }
  for (const st of network.stations.filter((s) => s.kind === 'under' || s.sunken)) for (const q of st.stops) {
    if (!BENDS.some((b) => st.codes[b.line])) continue;
    const path = network.lines[q.l].paths[q.d], h = path.at(q.s, [])[1], end = st.platform / 2 + 6;
    for (const u of [-end, end]) assert.ok(Math.abs(path.at(q.s + u, [])[1] - h) < 0.05 || q.edge, `${st.name}, direction ${q.d}, ${u} m: ${(path.at(q.s + u, [])[1] - h).toFixed(2)}`);
  }
});

test('a bend whose points are not on the track is refused', () => {
  assert.throws(() => settle(structuredClone(data), [], [{ line: 'KG', d: 1, points: BENDS[0].points.map(([x, z, y]) => [x, z, y && y + 1]) }]), /do not follow/);
});

test('no train touches the wall between two tunnels, also not in a bend', () => {
  const p0 = [0, 0, 0], p1 = [0, 0, 0], room = [];
  for (const { name, line, path: P, nb, deep } of tracks) {
    const half = line.carLen * 0.34; // a car rests on its wheels so far from its middle, see car in src/transit/trains.js
    let least = Infinity, where = 0;
    for (let s = line.carLen; s < P.length - line.carLen; s += 2) {
      const k = P.index(s), side = Math.sign(nb[k]);
      if (!deep[k] || !side || Math.abs(nb[k]) > 5.7) continue;
      P.at(s + half, p1);
      P.at(s - half, p0);
      const l = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), c = (p1[0] - p0[0]) / l, q = (p1[2] - p0[2]) / l;
      for (const u of [-0.5, -0.25, 0, 0.25, 0.5]) {
        // a place on the side of the car that looks at the other tunnel, and how far to the right of the track it is
        const x = (p0[0] + p1[0]) / 2 + c * u * line.carLen - (q * side * line.width) / 2, z = (p0[2] + p1[2]) / 2 + q * u * line.carLen + (c * side * line.width) / 2;
        let near = Infinity, v = 0, wall = 0;
        for (let i = Math.max(0, k - 2); i < Math.min(P.x.length - 1, k + 3); i++) {
          const ex = P.x[i + 1] - P.x[i], ez = P.z[i + 1] - P.z[i], f = Math.max(0, Math.min(1, ((x - P.x[i]) * ex + (z - P.z[i]) * ez) / (ex * ex + ez * ez))), far = Math.hypot(P.x[i] + ex * f - x, P.z[i] + ez * f - z);
          const [a, b] = [i, i + 1].map((m) => tubeWall(side > 0 ? 0 : Math.PI, nb[m])[0]);
          if (far < near) [near, v, wall] = [far, ((z - P.z[i]) * ex - (x - P.x[i]) * ez) / Math.hypot(ex, ez), a + (b - a) * f];
        }
        if ((wall - v) * side < least) [least, where] = [(wall - v) * side, s];
      }
    }
    if (least < Infinity) room.push({ name, least, where: Math.round(where) });
  }
  assert.ok(room.length > 6, `${room.length} tracks with a tunnel close beside them`);
  assert.deepEqual(room.filter((r) => r.least < 0.05), []);
});
