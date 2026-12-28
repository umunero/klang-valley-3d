// Where the rails end: at a buffer stop that no train touches, and nobody walks onto the tracks there.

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
  surface: new THREE.Group(), group: new THREE.Group(), terrain, keepClear() {}, finished() {},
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
  assert.equal(tracks.tracks.reduce((n, t) => n + t.lids.length, 0), 1, 'one opening of the map has a lid: at KL Sentral');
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
