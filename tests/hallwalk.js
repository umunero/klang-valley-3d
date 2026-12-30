// A small city to walk through a ticket hall in, with the real player, guide and stations (the same as in tests/hall.test.js and
// tests/klcc.test.js): city(files...) makes it, and gives start(), walk(), goIn() and named(). Used by the tests of Tun Razak Exchange and Cochrane.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Player } from '../src/life/player.js';
import { know } from '../src/stations/index.js';
import { Guide } from '../src/transit/guide.js';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { Stations } from '../src/transit/stations.js';
import { Travel } from '../src/transit/travel.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

export function city(...files) {
  files.forEach((f) => know(f));
  const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
  const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
  const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
  const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
  const planner = new Planner(network);
  // Just enough of a city to build stations in.
  const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), under: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, underground: false, chores: {
    add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
  world.solids = new Solids(world);
  const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });
  const by = (code) => stations.list.find((s) => Object.values(s.st.codes).includes(code));
  const named = (name, line) => network.stations.find((s) => s.name === name && Object.keys(s.codes ?? {}).includes(line));

  // A player with a guide. asked: the titles of the menus that came up.
  function start(s) {
    stations.need(s);
    const player = Object.create(Player.prototype);
    Object.assign(player, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: 0, step: 0, stride: 0, sit: 0, air: 0, ground: true });
    world.underground = false;
    const asked = [];
    const game = { player, world, terrain, stations, network, asked, follow: {}, trains: { standing: () => null }, hint() {}, busy: false,
      fade(change) { change(); return Promise.resolve(); },
      choose(title, options) { asked.push([title, options]); return Promise.resolve(0); } };
    game.travel = new Travel(game);
    game.travel.light = () => {}; // no lamps and no sky here
    game.guide = new Guide(game, planner);
    return game;
  }

  // Walks to what `aim` gives until `done`. The menus answer in between.
  async function walk(game, aim, done, what, most = 60) {
    const { player, travel } = game, dt = 1 / 30;
    for (let t = 0; t < most; t += dt) {
      travel.update(dt, {});
      await null;
      if (done()) return;
      const to = aim();
      travel.hall.look = -Infinity; // here a second takes no time, so the guide has to look every time
      if (to) player.walk(dt, { x: 0, y: 1 }, Math.atan2(-(to.x - player.x), -(to.z - player.z)), { solids: world.solids });
    }
    assert.fail(`${what}: stuck at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, ${player.z.toFixed(1)}`);
  }

  // From the street down the stairs of an exit.
  async function goIn(game, s, i) {
    const e = s.exits[i], { player, travel } = game, down = e.stairs ?? e, near = ({ x, z }) => Math.hypot(x - player.x, z - player.z) < 0.4, how = `into ${s.name} by ${e.name}`;
    player.place(e.sx, e.y, e.sz);
    // Where the stairs go on down to the hall in one piece (`stairs`), first to their head.
    if (e.stairs) for (const p of [...(e.way ?? []), e.stairs]) await walk(game, () => p, () => near(p), how, 15);
    await walk(game, () => ({ x: down.x + Math.cos(e.a) * 4, z: down.z + Math.sin(e.a) * 4 }), () => !!travel.room, how, 15);
  }

  return { terrain, network, planner, world, stations, by, named, start, walk, goIn };
}
