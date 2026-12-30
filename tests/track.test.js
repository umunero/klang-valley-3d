// Where the rails end: at a buffer stop that no train touches, and nobody walks onto the tracks there. And where they go down into a tunnel: nowhere
// one looks past the walls or through the floor into the sky.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { Tracks } from '../src/transit/track.js';
import { stationLayout } from '../shared/station.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
const world = {
  surface: new THREE.Group(), group: new THREE.Group(), terrain, keepClear() {}, finished() {}, rails: new Map(), under: new Map(),
  solids: { add: (x, z, r, walls) => walls, remove() {} },
};
const tracks = new Tracks(network, world, { shadows: false, view: 4300, lines: 1 });
const last = (list) => list.length - 1;
const ends = tracks.tracks.flatMap((t) => [0, last(t.x)].filter((i) => tracks.isEnd(t, i)).map((i) => ({ t, i, line: network.lines[t.l], x: t.x[i], y: t.y[i], z: t.z[i] })));
const REACH = 1.62; // metres that a buffer stop needs, see ending in track.js

test('every line ends at a buffer stop, and no train touches it', () => {
  for (const line of network.lines) {
    for (const d of [0, 1]) {
      const p = line.paths[d], half = (line.cars * line.carLen) / 2;
      for (const i of [0, last(p.x)]) {
        assert.ok(ends.some((e) => Math.hypot(e.x - p.x[i], e.z - p.z[i]) < 2), `${line.id} ${d}: nothing at ${i ? 'the end' : 'the start'}`);
      }
      const room = Math.min(line.stops[d][0].s - half, p.length - line.stops[d].at(-1).s - half) - REACH;
      assert.ok(room > 1, `${line.id} ${d}: ${room.toFixed(1)} m between train and buffer stop`);
    }
  }
});

test('no train drives through a buffer stop', () => {
  const at = [0, 0, 0];
  for (const { x, y, z, line } of ends) {
    for (const other of network.lines) {
      for (const p of other.paths) {
        for (let s = REACH + 0.5; s < p.length - REACH - 0.5; s += 1) {
          p.at(s, at);
          if (Math.abs(at[0] - x) > 3 || Math.abs(at[2] - z) > 3 || Math.abs(at[1] - y) > 3) continue;
          const gone = Math.min(s, p.length - s); // its own line, just before the end
          assert.ok(gone < 4, `${other.id} runs over the buffer stop of ${line.id} at ${Math.round(x)}, ${Math.round(z)}`);
        }
      }
    }
  }
});

test('a line that ends in a tunnel does not end in a pit in the street', () => {
  const open = [];
  for (const { t, i, line } of ends) {
    const step = i ? -1 : 1;
    let k = i;
    while (t.kind[k] === 1) k += step;
    if (k !== i && t.kind[k] === 2 && Math.abs(t.s[k] - t.s[i]) < 60) open.push(line.id);
  }
  assert.deepEqual(open, []);
});

test('the end of a line is closed, and low ones have a wall across', () => {
  let low = 0;
  for (const { t, i, line, x, y, z } of ends) {
    const piece = tracks.pieces.find((p) => p.t === t && (p.from === i || p.to === i));
    for (const _ of tracks.build(piece));
    const into = i ? -1 : 1, seen = { stop: 0, wall: 0 };
    for (const { geometry: g, position: o } of piece.built) {
      const p = g.attributes.position, c = g.attributes.aPaint;
      for (let v = 0; v < p.count; v++) {
        const dx = p.getX(v) + o.x - x, dz = p.getZ(v) + o.z - z, along = (dx * t.dx[i] + dz * t.dz[i]) * into;
        if (Math.hypot(dx, dz) > 5) continue;
        assert.ok(along > -0.3, `${line.id}: something reaches ${-along} m over the end`);
        const [red, green, blue] = [c.getX(v), c.getY(v), c.getZ(v)];
        if (Math.abs(red - 196 / 255) < 0.01 && Math.abs(green - 38 / 255) < 0.01 && Math.abs(blue - 32 / 255) < 0.01) {
          seen.stop++;
          assert.ok(along < REACH && p.getY(v) + o.y - y < 1.4, `${line.id}: a part of the buffer stop is ${along} m from the end`);
        }
        if (along < 0.01) seen.wall++;
      }
    }
    assert.ok(seen.stop && seen.wall > 3, `${line.id} at ${Math.round(x)}, ${Math.round(z)}: ${JSON.stringify(seen)}`);
    if (t.kind[i] === 2 || y - terrain.at(x, z) > 2.6 || line.type === 'Monorail') continue;
    low++;
    const [ax, az, bx, bz, from, to] = piece.walls.slice(-6);
    assert.ok(Math.hypot((ax + bx) / 2 - x, (az + bz) / 2 - z) < 2 && Math.hypot(ax - bx, az - bz) > 4, `${line.id}: no wall across`);
    assert.ok(from < terrain.at(x, z) && to > terrain.at(x, z) + 0.7, `${line.id}: the wall reaches from ${from} to ${to}`);
  }
  assert.ok(low >= 3, `${low} ends of lines at street level`);
});

test('under the beams of every raised monorail station a lid closes the gap down into the ticket hall', () => {
  const high = network.stations.filter((st) => 'MR' in st.codes && st.kind === 'high');
  assert.equal(high.length, 11);
  for (const st of high) {
    const piece = tracks.pieces.find((p) => p.covers?.includes(st));
    assert.ok(piece, `${st.name}: no piece of track brings a lid`);
    for (const _ of tracks.build(piece));
    const [mesh] = piece.built, at = mesh.geometry.attributes.position, L = stationLayout(st), up = [];
    for (let i = 0; i < at.count; i++) {
      const dx = at.getX(i) + mesh.position.x - st.x, dz = at.getZ(i) + mesh.position.z - st.z;
      if (Math.abs(at.getY(i) + mesh.position.y - st.y + 1.6) < 0.01) up.push([dx * st.tx + dz * st.tz, dz * st.tx - dx * st.tz]);
    }
    assert.ok(Math.min(...up.map((q) => q[0])) < -L.hall.u + 0.1 && Math.max(...up.map((q) => q[0])) > L.hall.u - 0.1, `${st.name}: as long as the hall`);
    assert.ok(Math.max(...up.map((q) => q[1])) > L.platforms[0].b(0) + 1, `${st.name}: it reaches across the gap`);
    tracks.drop(piece);
  }
});

// What is drawn of the tracks near a place for somebody outside: the corners of all faces, three by three.
const near = new Map();
function facesAt(x, z, far = 70) {
  const list = [];
  for (const p of tracks.pieces) {
    if (Math.hypot(p.x - x, p.z - z) > p.r + far) continue;
    if (!near.has(p)) {
      for (const _ of tracks.build(p));
      near.set(p, p.built.filter((m) => m.parent !== tracks.deep).map(({ geometry: g, position: o }) => ({ at: g.attributes.position.array, idx: g.index.array, o })));
    }
    for (const { at, idx, o } of near.get(p)) {
      for (let k = 0; k < idx.length; k += 3) {
        const c = [0, 1, 2].flatMap((q) => [at[idx[k + q] * 3] + o.x, at[idx[k + q] * 3 + 1] + o.y, at[idx[k + q] * 3 + 2] + o.z]);
        if (Math.abs(c[0] - x) < far && Math.abs(c[2] - z) < far) list.push(c);
      }
    }
  }
  return list;
}

// How many times as far as from a to b the first face is that one sees from a. A face is seen from its front only.
function seen(list, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  let best = Infinity;
  for (const c of list) {
    const ux = c[3] - c[0], uy = c[4] - c[1], uz = c[5] - c[2], vx = c[6] - c[0], vy = c[7] - c[1], vz = c[8] - c[2];
    const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
    if (det < 1e-9) continue;
    const tx = a[0] - c[0], ty = a[1] - c[1], tz = a[2] - c[2], u = (tx * px + ty * py + tz * pz) / det;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) / det;
    if (v < -1e-6 || u + v > 1 + 1e-6) continue;
    const far = (vx * qx + vy * qy + vz * qz) / det;
    if (far > 0 && far < best) best = far;
  }
  return best;
}
const place = (t, k, u, v, y) => [t.x[k] + t.dx[k] * u - t.dz[k] * v, t.y[k] + y, t.z[k] + t.dz[k] * u + t.dx[k] * v]; // u metres along the track from a point, v to the right, y over the rails

test('every tunnel begins with a wall round its mouth and has a floor there: nobody sees the sky through it', () => {
  let mouths = 0;
  for (const t of tracks.tracks) {
    for (let i = 0; i < t.x.length - 1; i++) {
      if (Math.max(t.kind[i], t.kind[i + 1]) !== 2 || tracks.mouth(t, i) !== 0) continue;
      mouths++;
      const into = t.kind[i] !== 2 ? 1 : -1, k = into > 0 ? i : i + 1, nb = Math.abs(t.nb[k]) < 7 ? t.nb[k] : 0, list = facesAt(t.x[k], t.z[k]), sky = [];
      const short = [1, 2, 3, 4, 5, 6, 7, 8, 9].some((q) => t.kind[k + q * into] !== 2), roof = t.part[into > 0 ? i - 1 : i + 1]; // a street lies over the way in
      const from = nb < 0 ? nb / 2 + 0.05 : -3.4, to = nb > 0 ? nb / 2 - 0.05 : 3.4;
      // from a train that comes, and from a bridge over the cutting
      for (const [back, high] of roof ? [[6, 2.2], [12, 2.2]] : [[12, 2.2], [25, 14]]) {
        for (let v = from; v <= to; v += 0.23) {
          for (let y = -0.3; y < 5.5; y += 0.29) {
            const wall = Math.hypot(v, y - 1.95) > 2.86 || (nb && v * Math.sign(nb) > Math.abs(nb) / 2 - 0.09);
            if (!wall && high < 3 && short) continue; // through to its other end
            const past = (more) => seen(list, place(t, k, -back * into, 0, high), place(t, k, 0, v + more, y)) > (wall ? 1.01 : 96 / back);
            if (past(0) && past(0.004)) sky.push(`${v.toFixed(1)}, ${y.toFixed(1)}`); // twice: a line right through the edge of two faces may miss both
          }
        }
      }
      assert.ok(!sky.length, `${network.lines[t.l].id} at ${Math.round(t.x[k])}, ${Math.round(t.z[k])}: ${sky.length} holes, ${sky.slice(0, 6).join(' | ')}`);
    }
  }
  assert.ok(mouths > 15, `${mouths} mouths`);
});

test('in a cutting the floor has no gap between two tracks, and every wall is closed at its ends', () => {
  let floors = 0, ends = 0;
  for (const t of tracks.tracks) {
    if (t.l === tracks.beam) continue;
    for (let i = 0; i < t.x.length - 1; i++) {
      if (!tracks.walled(t, i)) continue;
      const list = facesAt(t.x[i], t.z[i], 14), where = `${network.lines[t.l].id} at ${Math.round(t.x[i])}, ${Math.round(t.z[i])}`, nb = t.nb[i];
      if (nb && Math.abs(nb) < 12 && Math.sign(nb) === Math.sign(t.nb[i + 1])) {
        floors++;
        const long = t.s[i + 1] - t.s[i];
        for (const u of [0.05 * long, 0.5 * long]) {
          const middle = (nb + ((t.nb[i + 1] - nb) * u) / long) / 2;
          for (let v = middle - 0.25; v < middle + 0.26; v += 0.05) assert.ok(seen(list, place(t, i, u, v, 6), place(t, i, u, v, -1.2)) <= 1, `${where}: a gap in the floor ${v.toFixed(2)} m from the track`);
        }
      }
      for (const s of [-1, 1]) {
        const has = (q) => tracks.walled(t, q) && !(Math.abs(t.nb[q]) < 7 && t.nb[q] && t.nb[q + 1] && Math.sign(t.nb[q]) === s && Math.sign(t.nb[q + 1]) === s);
        for (const [q, k, way] of [[i - 1, i, 1], [i + 1, i + 1, -1]]) {
          if (!has(i) || q < 0 || q > t.x.length - 2 || has(q) || Math.max(t.kind[q], t.kind[q + 1]) === 2 || t.part[q]) continue; // there a wall stands across
          ends++;
          assert.ok(seen(list, place(t, k, -2 * way, 3 * s, 0.2), place(t, k, 0, 3 * s, 0.2)) < 1.01, `${where}: the wall ${s < 0 ? 'on the left' : 'on the right'} is open at its end`);
        }
      }
    }
  }
  assert.ok(floors > 40 && ends > 20, `${floors} pieces of floor, ${ends} ends of walls`);
});
