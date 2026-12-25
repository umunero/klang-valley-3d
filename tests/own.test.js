// What the shared code in src/transit/stations.js does with things a station brings of its own (see src/stations/README.md),
// and what it does where they are missing. Run: node --test tests/own.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { toWorld } from '../shared/station.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Player } from '../src/life/player.js';
import { Guide } from '../src/transit/guide.js';
import { Network } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin')), transit = zlib.gunzipSync(data('transit.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));

// A station with everything in it, in just enough of a city. change: what is different about it.
function built(code, change = () => {}) {
  const network = new Network(JSON.parse(transit)), st = network.stations.find((s) => Object.values(s.codes).includes(code));
  change(st);
  const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, chores: {
    add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
  world.solids = new Solids(world);
  const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });
  const s = stations.list[st.id];
  stations.need(s);
  return Object.assign(s, { all: stations, solids: world.solids });
}

// How many corners each of its things has.
const corners = (s) => [...s.outer.objects, ...s.inner.objects].map((o) => o.geometry.attributes.position.count);

test('an exit that names a board gets the usual sign as long as its station has no file', () => {
  const named = built('KJ35', (st) => (st.exits = st.exits.map((e) => ({ ...e, board: 'mall' }))));
  assert.ok(named.exits.every((e) => e.board === 'mall') && !named.own);
  assert.deepEqual(corners(named), corners(built('KJ35')));
});

// Somebody on the platform of a station below ground, u along it and v across it from the middle of the escalators.
function somebody({ st, solids }, lift, u, v) {
  const player = Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 }), [x, z] = toWorld(st, u, lift.z + v);
  player.place(x, st.y + lift.y, z);
  return {
    player,
    // How far they are along the platform, and from the middle of the escalators.
    get u() { return (player.x - st.x) * st.tx + (player.z - st.z) * st.tz; },
    get v() { return (player.z - st.z) * st.tx - (player.x - st.x) * st.tz - lift.z; },
    get up() { return player.y - st.y - lift.y; },
    to(p) { player.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(player.x - p[0], player.z - p[1]), { solids }); },
  };
}

// One platform between the tracks, one beside each track, and two above each other.
for (const code of ['KJ10', 'KG17', 'PY23', 'KJ9']) {
  test(`below ground at ${code} one walks on an escalator, not on the edges between the two`, () => {
    const s = built(code), { st } = s;
    assert.equal(st.kind, 'under');
    for (const l of s.lifts) {
      for (const v of [-0.7, -0.3, 0, 0.3, 0.7]) {
        const one = somebody(s, l, l.x + l.k * 1.4, v), [x, z] = toWorld(st, l.x - l.k * 5, l.z + v);
        for (let i = 0; i < 150 && one.up < 1.8; i++) {
          one.to([x, z]);
          if (one.up > 0.6) assert.ok(Math.abs(one.v) > 0.3, `${one.v.toFixed(2)} m from the middle, ${one.up.toFixed(1)} m up`);
        }
        assert.ok(one.up >= 1.8, `stuck ${(one.u - l.x).toFixed(2)} m from the foot, ${one.v.toFixed(2)} m beside the middle`);
      }
      // Led by the guide, from everywhere on the platform before them.
      let led = 0;
      for (const v of [-3, -2.2, -1.2, 0, 1.2, 2.2, 3]) {
        const u = l.x + l.k * 2, one = somebody(s, l, u, v), guide = { game: { stations: s.all, player: one.player }, away: Guide.prototype.away };
        const { x, y, z } = one.player;
        if (Math.abs(s.solids.floor(x, z, y + 0.3, 0.6) - y) > 0.1 || s.solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit) continue; // no platform there
        led++;
        for (let i = 0; i < 600 && one.up < 1.8; i++) {
          const to = Guide.prototype.escalator.call(guide, st, l.platform);
          one.to([to.x, to.z]);
          if (one.up > 0.6) assert.ok(one.v > 0.3 && one.v < 0.8, `led ${one.v.toFixed(2)} m from the middle, ${one.up.toFixed(1)} m up`);
        }
        assert.ok(one.up >= 1.8, `the guide does not lead up from ${u}, ${v}: ${one.u.toFixed(1)}, ${one.v.toFixed(1)}`);
      }
      assert.ok(led >= 3, `${led} places`);
    }
  });
}
