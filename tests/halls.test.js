// The ends of the halls below ground: there the round tube begins right in the wall of the square room, and nobody sees past the one or the other into the dark.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { tubesAt } from '../shared/station.js';
import { Tracks } from '../src/transit/track.js';
import { ringOf } from '../src/transit/tube.js';
import { Network } from '../src/transit/network.js';
import { built, terrain } from './built.js';

const HALL = 3; // see track.js
const AWAY = 5; // metres from the wall to the eye, and it is as high over the rails as that of a driver
const HIGH = 2.2;

// All triangles of some meshes that come near a place, as lists of nine numbers in the station's own coordinates: along the platform, up from its rails, across.
function near(meshes, { x, y, z, tx, tz }, [u, h, v], reach) {
  const out = [], p = new THREE.Vector3();
  for (const m of meshes) {
    const at = m.geometry.attributes.position, idx = m.geometry.index;
    if (!at || !idx) continue;
    for (let i = 0; i < idx.count; i += 3) {
      const t = [];
      for (let k = 0; k < 3; k++) {
        p.fromBufferAttribute(at, idx.getX(i + k)).add(m.position);
        const dx = p.x - x, dz = p.z - z;
        t.push(dx * tx + dz * tz, p.y - y, dz * tx - dx * tz);
      }
      if ([u, h, v].every((c, k) => Math.min(t[k], t[k + 3], t[k + 6]) < c + reach && Math.max(t[k], t[k + 3], t[k + 6]) > c - reach)) out.push(t);
    }
  }
  return out;
}

// How far away the first of them is on the way from one place through another, that one being 1 away.
function met(list, a, b) {
  const d = b.map((v, k) => v - a[k]);
  let best = Infinity;
  for (const t of list) {
    const e = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], g = [t[6] - t[0], t[7] - t[1], t[8] - t[2]], s = [a[0] - t[0], a[1] - t[1], a[2] - t[2]];
    const h = [d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]], det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
    if (Math.abs(det) < 1e-12) continue;
    const p = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det, q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], r = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
    if (p < 0 || r < 0 || p + r > 1) continue;
    const far = (g[0] * q[0] + g[1] * q[1] + g[2] * q[2]) / det;
    if (far > 1e-4 && far < best) best = far;
  }
  return best;
}

const within = (ring, v, y) => {
  let inside = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
    const [a, b] = [ring[i], ring[k]];
    if (a[1] > y !== b[1] > y && v < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
};

test('every hall below ground ends with a wall round the opening of the tube, seen from the platform and from the train', () => {
  const network = new Network(built.network()), wrong = [];
  const world = { surface: new THREE.Group(), group: new THREE.Group(), terrain, keepClear() {}, finished() {}, rails: new Map(), under: new Map(), solids: { add: (x, z, r, w) => w, remove() {} } };
  const tracks = new Tracks(network, world, { shadows: false, view: 4300, lines: 1 });
  let ends = 0;
  for (const st of network.stations.filter((s) => s.kind === 'under')) {
    const X = tubesAt(st), s = built(Object.values(st.codes)[0]);
    const room = s.inner.objects.filter((o) => o.geometry).map((o) => ({ geometry: o.geometry, position: new THREE.Vector3(st.x, st.y, st.z) }));
    for (const t of tracks.tracks) {
      if (!st.stops.some((q) => q.l === t.l)) continue;
      for (let i = 1; i < t.x.length - 1; i++) {
        if ((t.part[i - 1] === HALL) === (t.part[i] === HALL)) continue;
        const dx = t.x[i] - st.x, dz = t.z[i] - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz, h = t.y[i] - st.y, k = Math.sign(u);
        if (Math.abs(Math.abs(u) - X) > 1 || Math.abs(v) > 20) continue;
        const what = `${Object.values(st.codes)[0]} ${t.d} ${k > 0 ? 'far' : 'near'} end`;
        if (Math.abs(Math.abs(u) - X) > 0.02) wrong.push(`${what}: the tube begins at ${u.toFixed(2)}`);
        ends++;
        const into = t.part[i] === HALL ? -1 : 1; // which way the tube goes along the track
        for (const p of tracks.pieces) if (p.t === t && p.from < i + 5 && p.to > i - 5 && !p.built) for (const _ of tracks.build(p));
        const rails = tracks.pieces.filter((p) => p.t === t && p.from < i + 5 && p.to > i - 5).flatMap((p) => p.built);
        const list = [...near(room, st, [u, h + 2, v], 9), ...near(rails, st, [u, h + 2, v], 9)], ring = ringOf(0);
        // An eye in the hall and one in the tube
        const hall = [u - k * AWAY, h + HIGH, v], away = Math.min(AWAY, Math.abs(t.s.at(into < 0 ? 0 : -1) - t.s[i]) - 0.5); // at KL Sentral the line ends just behind it
        let j = i;
        while (Math.abs(t.s[j] - t.s[i]) < away) j += into;
        const f = (away - Math.abs(t.s[j - into] - t.s[i])) / Math.abs(t.s[j] - t.s[j - into]), mix = (a) => a[j - into] + (a[j] - a[j - into]) * f, ex = mix(t.x) - st.x, ez = mix(t.z) - st.z;
        const tube = [ex * st.tx + ez * st.tz, mix(t.y) - st.y + HIGH, ez * st.tx - ex * st.tz], gaps = [0, 0];
        for (let q = -2.7; q < 2.71; q += 0.12) {
          for (let y = -0.28; y < 4.8; y += 0.12) {
            const to = [u, h + y, v + q], open = within(ring, q, y);
            if (!open && met(list, hall, to) > 1.03) gaps[0]++; // outside the tube: a wall, or something before it
            if (within(ring.map(([a, b]) => [a * 0.985, 1.95 + (b - 1.95) * 0.985]), q, y) && met(list, tube, to) > 1.03 && met(list, hall, to) < 0.97) gaps[1]++; // out of the tube one looks past the walls of the room
          }
        }
        if (gaps[0] || gaps[1]) wrong.push(`${what}: ${gaps[0]} gaps from the hall, ${gaps[1]} from the tube`);
      }
    }
  }
  assert.deepEqual(wrong, []);
  assert.equal(ends, 88);
});
