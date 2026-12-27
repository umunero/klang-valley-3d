// The passage between Pintu D at Bukit Bintang and Lot 10, as the owner approved it in plan 6 (26 December 2026): the wall of the mall stands 7.3 m from
// the house of the entrance, in the map and as it is drawn, the station lays the floor in between, and people get through everywhere.
// Run: node --test tests/lot10.test.js

import './looks.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { DOMMatrix } from '@napi-rs/canvas';
import { fileOf, takeTile } from '../shared/pack.js';
import { exitsOf, siteOf } from '../shared/stations.js';
import { LOT10, TURN } from '../src/stations/bukitbintang/lot10.js';
import { AT, WALL, passage } from '../src/stations/bukitbintang/passage.js';
import { PLACE } from '../src/stations/bukitbintang/pintud.js';
import { cross } from '../src/world/build.js';
import { makeTile } from '../src/world/make.js';
import { beyond, decode } from '../src/world/tile.js';
import { built, terrain } from './built.js';
import { heights, stage, walk } from './stage.js';

globalThis.DOMMatrix ??= DOMMatrix; // the ground of a tile is painted with it

const station = (await import('../src/stations/bukitbintang.js')).default, codes = { KG: 'KG18A' };
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), packs = new Set(JSON.parse(data('ground.json')).files);
const read = () => { const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(0, 1, packs)}.bin`), 0, 1))), 0, 1); return Object.assign(tile, { beyond: beyond([], tile) }); };
const make = (tile, plain) => { const steps = makeTile(tile, { detail: 2, paint: 64, trees: 1, plain }, terrain); let at; do at = steps.next(); while (!at.done); return at.value; };

// The frame of the entrance: x towards the monorail, z towards the road. Lot 10 is at z < 0.
const c = Math.cos(AT.a), q = Math.sin(AT.a);
const at = (x, z) => [AT.x + c * x - q * z, AT.z + q * x + c * z], local = (x, z) => [c * (x - AT.x) + q * (z - AT.z), c * (z - AT.z) - q * (x - AT.x)];
const ground = (x, z) => terrain.at(x, z), draw = (run, plain = false) => stage(run, { ground, plain, part: () => [0, 0, 1, 1, 0] });
// Where the wall of Lot 10 is at x.
const wallAt = (x) => { const i = WALL.findIndex((p) => p[0] >= x), [a, b] = [WALL[i - 1], WALL[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
const ends = [WALL[0][0], WALL.at(-1)[0]], { x0: RAMP, z0: FRONT, z1 } = PLACE, SIDE = -z1, FEET = [-9.4, -1.7]; // the steps begin there
// The places of the passage where people can stand on the ground: not on the high floor of the entrance with its steps, and not on its ramp.
function* places(step, off = 0.05) {
  for (let x = ends[0] + off; x < ends[1] - off; x += step) for (let z = wallAt(x) + off; z < SIDE - off; z += step) {
    if (z > FRONT - off && ((x > RAMP - off && x < -13.8 + off) || (x > FEET[0] - off && x < FEET[1] + off))) continue;
    yield [x, z];
  }
}

test('it lies at Pintu D', () => {
  const { x, z, a } = exitsOf({ codes }).find((e) => e.name === 'D');
  assert.deepEqual({ x, z, a }, AT);
});

test('the house of the map stands where the station draws the wall', () => {
  const tile = read(), here = ([x, z], ring) => { for (let i = 0; i < ring.length; i += 2) if (Math.hypot(tile.ox + ring[i] - x, tile.oz + ring[i + 1] - z) < 0.02) return i / 2; return -1; };
  const [house, ...more] = tile.buildings.filter((b) => here(TURN[0], b.rings[0]) >= 0);
  assert.ok(house && !more.length, 'one house has this corner');
  const [ring] = house.rings, n = ring.length / 2, order = TURN.map((p) => here(p, ring));
  assert.ok(order.every((i) => i >= 0), `corners that it does not have: ${TURN.filter((_, i) => order[i] < 0)}`);
  for (let i = 1; i < n && i < order.length; i++) assert.ok([1, n - 1].includes((order[i] - order[i - 1] + n) % n), `the map has another corner between ${TURN[i - 1]} and ${TURN[i]}`);
  // Each corner that moves is one of the map, and it goes to a corner of the wall.
  for (const [, to] of siteOf({ codes }).corners) assert.ok(to && LOT10.some((p) => Math.hypot(p[0] - to[0], p[1] - to[1]) < 0.01), `${to} is no corner of the wall`);
});

test('from wall to wall it is 7.3 m, along the whole opening of the entrance, and 5.8 m stay free before its high floor', () => {
  for (const plain of [false, true]) {
    const { faces, boards } = draw((t) => station.far(t), plain), shown = [...faces];
    for (const { corners: [a, b, d, e] } of boards) for (const p of [[a, b, d], [a, d, e]]) shown.push({ p, n: null });
    // Seen across the passage: along it, towards the road, up from the ground. Pictures on the wall count as well.
    const turned = shown.map(({ p }) => p.map(([x, y, z]) => { const [u, v] = local(x, z); return [u, v, y - ground(x, z)]; })).filter((p) => p.some(([u, v]) => u > -28 && u < 16 && v > -20 && v < -2));
    const list = turned.map((p) => { const [a, b] = [1, 2].map((k) => p[k].map((v, i) => v - p[0][i])), n = cross(a, b), l = Math.hypot(...n) || 1; return { p, n: n.map((v) => -v / l) }; }); // two axes are swapped, so it looks the other way
    for (let x = -13.3; x < 0.3; x += 0.7) for (const up of [0.4, 1.2, 2]) {
      const wall = Math.max(...heights(list, x, up, 1)), wide = SIDE - wall;
      assert.ok(Math.abs(wide - 7.3) < 0.1, `${wide.toFixed(2)} m from wall to wall at ${x.toFixed(1)}, ${up} m up${plain ? ', on weak devices' : ''}`);
      assert.ok(Math.abs(FRONT - wall - 5.8) < 0.1, `${(FRONT - wall).toFixed(2)} m before the high floor`);
    }
    // Nothing of the mall reaches into the passage below the ledge, round the corner either.
    const out = turned.flat().filter(([u, v, up]) => up > -0.2 && up < 3.5 && u > ends[0] && u < ends[1] - 0.6 && v > wallAt(u) + 0.75).map((p) => p.map((v) => +v.toFixed(1)).join(' '));
    assert.deepEqual([...new Set(out)], []);
  }
});

test('its floor lies all over it, just above the ground, and the yellow line lies on it', () => {
  for (const plain of [false, true]) {
    const slabs = draw((t) => passage(t), plain).faces, all = draw((t) => station.near(t), plain).faces.filter(({ p }) => p.some(([x, , z]) => Math.hypot(x - AT.x, z - AT.z) < 45));
    let yellow = 0;
    for (const [x, z] of places(0.43)) {
      const p = at(x, z), y = ground(...p), over = (list) => heights(list, ...p, 1).map((h) => h - y).filter((h) => Math.abs(h) < 0.5), own = over(slabs), more = over(all).filter((h) => h > 0.04);
      assert.ok(own.length && own.every((h) => h > 0.015 && h < 0.04), `at ${x.toFixed(2)}, ${z.toFixed(2)} lies ${own.map((h) => h.toFixed(3)) || 'nothing'}`);
      if (more.length) yellow++;
      assert.ok(more.every((h) => h < 0.08), `something stands on the floor at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    }
    assert.ok(yellow > 5, 'the yellow line leads through it');
  }
});

for (const plain of [false, true]) test(`no street or footpath of the map is drawn in the floor${plain ? ', on weak devices too' : ''}, and right beside it all are`, () => {
  const parts = (floors) => {
    const tile = read(), { ox, oz } = tile;
    assert.ok(tile.floors?.length, 'the tile knows the floor');
    if (!floors) delete tile.floors;
    const { roads: { pos, idx } } = make(tile, plain), out = [];
    for (let i = 0; i < idx.length; i += 3) {
      const p = [0, 1, 2].map((k) => idx[i + k] * 3).map((k) => [pos[k] + ox, pos[k + 1], pos[k + 2] + oz]);
      if (p.some(([x, , z]) => Math.hypot(x - AT.x, z - AT.z) < 60)) out.push({ p, n: [0, 1, 0] });
    }
    return out;
  };
  const before = parts(false), after = parts(true), has = (list, x, z) => heights(list, ...at(x, z), 1).some((h) => Math.abs(h - ground(...at(x, z))) < 0.3);
  let gone = 0, stay = 0;
  for (const [x, z] of places(0.31)) {
    if (has(before, x, z)) gone++;
    assert.ok(!has(after, x, z), `a path at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  for (const x of [ends[0] - 0.4, ends[1] + 0.4]) for (let z = -16; z < 2; z += 0.31) if (has(before, x, z)) { stay++; assert.ok(has(after, x, z), `the path is missing at ${x}, ${z.toFixed(1)}`); }
  assert.ok(gone > 100 && stay > 5, `${gone} places with a path before, ${stay} beside the floor`);
});

test('people walk through it on every line, along the wall and round the corner, and nothing stands in their way', () => {
  const s = built('KG18A', undefined, station), tile = read(), { walls, pavements, trees } = make(tile, false), here = { key: '0_1', ox: tile.ox, oz: tile.oz, walls, pavements };
  s.world.tiles.set(here.key, here);
  Object.assign(s.world, { underground: false, near: [here] });
  for (const part of ['far', 'near']) s.solids.add(AT.x, AT.z, 10, draw((t) => station[part](t)).walls);
  const go = (line, aside = 0) => { const { x, z } = walk(s.solids, line.map((p) => at(...p)), ground(...at(...line[0])), { aside, most: 1500 }); return local(x, z); };
  for (const z of [-5, -6, -7, -8, -9.1]) for (const line of [[[13, z], [-27, z]], [[-27, z], [13, z]]]) {
    const end = go(line);
    assert.ok(Math.abs(end[1] - z) < 0.35, `from ${line[0]} they are pushed to ${end.map((v) => v.toFixed(1))}`);
  }
  // Leaning on the wall of Lot 10, up to its white column, and past that round the corner to the crossing.
  for (const [line, aside] of [[[[-26, -6], [3.5, -6]], -0.5], [[[3.5, -6], [-26, -6]], 0.5]]) assert.ok(go(line, aside)[1] < -9.2, 'they get as far as the wall');
  for (const line of [[[-26, -8], [4, -8], [20, -14], [26, -26]], [[26, -26], [20, -14], [4, -8], [-26, -8]]]) go(line);
  for (const rows of trees) for (let i = 0; i < rows.length; i += 6) {
    const [x, z] = local(rows[i] + tile.ox, rows[i + 2] + tile.oz);
    assert.ok(x < ends[0] || x > ends[1] + 2 || z > SIDE || z < wallAt(Math.min(x, ends[1])), `a tree at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
