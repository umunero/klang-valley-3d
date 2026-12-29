// The passage between Pintu D at Bukit Bintang and Lot 10, as the owner approved it in plan 6 (26 December 2026): the wall of the mall stands 7.3 m from
// the house of the entrance, in the map and as it is drawn, the station lays the floor in between, and people get through everywhere. In its middle the
// wall is not flat (28 December 2026): it bends back to a bay with the door of the mall, and people walk in there on the level.
// Run: node --test tests/lot10.test.js

import './looks.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { DOMMatrix } from '@napi-rs/canvas';
import { fileOf, takeTile } from '../shared/pack.js';
import { exitsOf, siteOf } from '../shared/stations.js';
import { Player } from '../src/life/player.js';
import { LOT10, TURN, lot10Near } from '../src/stations/bukitbintang/lot10.js';
import { BAY, DOOR, PILLARS, ROUND } from '../src/stations/bukitbintang/lot10door.js';
import { AT, WALL, passage } from '../src/stations/bukitbintang/passage.js';
import { PLACE } from '../src/stations/bukitbintang/pintud.js';
import { within } from '../src/stations/hall/outline.js';
import { cross } from '../src/world/build.js';
import { makeTile } from '../src/world/make.js';
import { beyond, decode } from '../src/world/tile.js';
import { built, terrain } from './built.js';
import { heights, stage, walk } from './stage.js';

globalThis.DOMMatrix ??= DOMMatrix; // the ground of a tile is painted with it

const station = (await import('../src/stations/bukitbintang.js')).default, codes = { KG: 'KG18A' }, site = siteOf({ codes });
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), packs = new Set(JSON.parse(data('ground.json')).files);
const read = () => { const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(0, 1, packs)}.bin`), 0, 1))), 0, 1); return Object.assign(tile, { beyond: beyond([], tile) }); };
const make = (tile, plain) => { const steps = makeTile(tile, { detail: 2, paint: 64, trees: 1, plain }, terrain); let at; do at = steps.next(); while (!at.done); return at.value; };

// The frame of the entrance: x towards the monorail, z towards the road. Lot 10 is at z < 0.
const c = Math.cos(AT.a), q = Math.sin(AT.a);
const at = (x, z) => [AT.x + c * x - q * z, AT.z + q * x + c * z], local = (x, z) => [c * (x - AT.x) + q * (z - AT.z), c * (z - AT.z) - q * (x - AT.x)];
const ground = (x, z) => terrain.at(x, z), draw = (run, plain = false) => stage(run, { ground, plain, part: () => [0, 0, 1, 1, 0] });
const ends = [WALL[0][0], WALL.at(-1)[0]], { x0: RAMP, z0: FRONT, z1 } = PLACE, SIDE = -z1, FEET = [-9.4, -1.7]; // the steps begin there
const LEVELS = [[false, ''], [true, ', on weak devices']];
// Where the straight wall of Lot 10 is at x, also where it is open. And whether somebody can be at a place: before it, in the bay or behind the door.
const wallAt = (u) => { const x = Math.min(ends[1] - 0.01, Math.max(ends[0] + 0.01, u)), i = WALL.findIndex((p) => p[0] >= x), [a, b] = [WALL[i - 1], WALL[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
const free = (x, z) => z > wallAt(x) || (x > BAY.x0 && x < BAY.x1 && z > BAY.door - 0.4) || (x > DOOR[0] && x < DOOR[1] && z > BAY.end);
// The places of the passage where people can stand on the ground: not on the high floor of the entrance with its steps, and not on its ramp.
function* places(step, off = 0.05) {
  for (let x = ends[0] + off; x < ends[1] - off; x += step) for (let z = wallAt(x) + off; z < SIDE - off; z += step) {
    if (z > FRONT - off && ((x > RAMP - off && x < -13.8 + off) || (x > FEET[0] - off && x < FEET[1] + off))) continue;
    yield [x, z];
  }
}
// And those before the door of Lot 10 and behind it.
function* bay(step, off = 0.05) {
  for (let x = BAY.x0 + off; x < BAY.x1; x += step) for (let z = wallAt(x) + off; z > BAY.end + off; z -= step) if (free(x, z)) yield [x, z];
}
// Somebody who walks there, with all that holds people back: [x, z] in the frame of the entrance.
function city(plain) {
  const s = built('KG18A', undefined, station, { plain }), tile = read(), { walls, pavements, trees } = make(tile, plain), here = { key: '0_1', ox: tile.ox, oz: tile.oz, walls, pavements };
  s.world.tiles.set(here.key, here);
  Object.assign(s.world, { underground: false, near: [here] });
  for (const part of ['far', 'near']) s.solids.add(AT.x, AT.z, 10, draw((t) => station[part](t), plain).walls);
  const go = (line, aside = 0, look) => { const { x, z } = walk(s.solids, line.map((p) => at(...p)), ground(...at(...line[0])), { aside, look, most: 1500 }); return local(x, z); };
  // Goes on in one direction for some steps, whatever is in the way, then in the next one. Gives every place where it ends.
  const press = (from, ...ways) => {
    const player = Object.create(Player.prototype), [x, z] = at(...from);
    Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
    player.place(x, ground(x, z), z);
    return ways.map(([angle, steps]) => { for (let i = 0; i < steps; i++) player.walk(1 / 30, { x: 0, y: 0.5 }, angle, { solids: s.solids }); return local(player.x, player.z); });
  };
  return { tile, trees, go, press };
}

test('it lies at Pintu D', () => {
  const { x, z, a } = exitsOf({ codes }).find((e) => e.name === 'D');
  assert.deepEqual({ x, z, a }, AT);
});

test('the house of the map stands where the station draws the wall', () => {
  const { through } = site;
  let tile;
  try { delete site.through; tile = read(); } finally { site.through = through; } // as it is before the bay is cut out of it
  const here = ([x, z], ring) => { for (let i = 0; i < ring.length; i += 2) if (Math.hypot(tile.ox + ring[i] - x, tile.oz + ring[i + 1] - z) < 0.02) return i / 2; return -1; };
  const [house, ...more] = tile.buildings.filter((b) => here(TURN[0], b.rings[0]) >= 0);
  assert.ok(house && !more.length, 'one house has this corner');
  const [ring] = house.rings, n = ring.length / 2, order = TURN.map((p) => here(p, ring));
  assert.ok(order.every((i) => i >= 0), `corners that it does not have: ${TURN.filter((_, i) => order[i] < 0)}`);
  for (let i = 1; i < n && i < order.length; i++) assert.ok([1, n - 1].includes((order[i] - order[i - 1] + n) % n), `the map has another corner between ${TURN[i - 1]} and ${TURN[i]}`);
  // Each corner that moves is one of the map, and it goes to a corner of the wall.
  for (const [, to] of site.corners) assert.ok(to && LOT10.some((p) => Math.hypot(p[0] - to[0], p[1] - to[1]) < 0.01), `${to} is no corner of the wall`);
});

test('it is open where the bay is, up to the ceiling that the station draws all over the opening, and stands everywhere else', () => {
  const tile = read(), roof = site.through[0][6], houses = tile.buildings.filter((b) => b.to !== 0).map((b) => ({ from: b.from ?? 0, rings: b.rings.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [tile.ox + r[i * 2], tile.oz + r[i * 2 + 1]])) }));
  const from = (x, z) => houses.filter(({ rings }) => within(rings, ...at(x, z))).map((b) => b.from), drawn = LEVELS.map(([plain]) => draw((t) => station.far(t), plain).faces);
  for (let x = -13.35; x < 3.65; x += 0.6) for (let z = wallAt(x) - 0.05; z > -23.95; z -= 0.6) {
    assert.deepEqual(from(x, z), [roof], `the house at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    for (const [i, [, on]] of LEVELS.entries()) assert.ok(heights(drawn[i], ...at(x, z), -1).some((y) => Math.abs(y - roof) < 0.02), `no ceiling at ${x.toFixed(1)}, ${z.toFixed(1)}${on}`);
  }
  for (const [x, z] of [[-13.6, -10.5], [-13.6, -23], [3.9, -10.6], [3.9, -23], [-5, -24.2], [-20, -10], [-12, -24.2]]) assert.deepEqual(from(x, z), [0], `the house at ${x}, ${z}`);
});

test('from wall to wall it is 7.3 m, nowhere less, and 5.8 m stay free before the high floor of the entrance', () => {
  for (const [plain, on] of LEVELS) {
    // Seen across the passage: along it, towards the road, up from the ground. Pictures on the wall count as well.
    const seen = ({ faces, boards }) => {
      const shown = [...faces];
      for (const { corners: [a, b, d, e] } of boards) for (const p of [[a, b, d], [a, d, e]]) shown.push({ p, n: null });
      return shown.map(({ p }) => p.map(([x, y, z]) => { const [u, v] = local(x, z); return [u, v, y - ground(x, z)]; })).filter((p) => p.some(([u, v]) => u > -28 && u < 16 && v > -25 && v < -2));
    };
    const turned = seen(draw((t) => station.far(t), plain));
    const list = turned.map((p) => { const [a, b] = [1, 2].map((k) => p[k].map((v, i) => v - p[0][i])), n = cross(a, b), l = Math.hypot(...n) || 1; return { p, n: n.map((v) => -v / l) }; }); // two axes are swapped, so it looks the other way
    for (let x = -25.9; x < 4; x += 0.35) for (const up of [0.4, 1.2, 2]) {
      const wide = SIDE - Math.max(...heights(list, x, up, 1), -30), straight = x < BAY.x0 || x > BAY.x1, where = `at ${x.toFixed(1)}, ${up} m up${on}`;
      assert.ok(straight ? Math.abs(wide - 7.3) < 0.15 : wide > 7.3, `${wide.toFixed(2)} m from wall to wall ${where}`);
      assert.ok(wide - (SIDE - FRONT) > 5.7, `${(wide - (SIDE - FRONT)).toFixed(2)} m before the high floor ${where}`);
      if (x > DOOR[0] && x < DOOR[1]) assert.ok(SIDE - wide < BAY.door - 0.9, `something stands before the door or in it ${where}`);
    }
    // Nothing of the mall reaches into the passage below the ledge, round the corner either. What hangs over it close by, people walk under.
    const reach = (all, top, far) => [...new Set(all.flat().filter(([u, v, up]) => up > -0.2 && up < top && u > ends[0] && u < ends[1] - 0.6 && v > wallAt(u) + far).map((p) => p.map((v) => +v.toFixed(1)).join(' ')))];
    assert.deepEqual(reach(turned, 3.5, 0.75), []);
    assert.deepEqual(reach(seen(draw((t) => lot10Near(t), plain)), 2.1, 0.2), []);
  }
});

test('the bay is closed: nobody looks through a gap between its walls, shops and ceilings into the empty house', () => {
  const roof = site.through[0][6], eyes = [[-5, -5.4], [-5, -8], [-10, -8.6], [1, -8.4], [-7.4, -11.4], [-2.6, -11.4], [-8, -13], [-7, -14.4], [-3, -14.4], [-5, -20]], LINES = 9000;
  for (const [plain, on] of LEVELS) {
    // All that is drawn there, as triangles in the frame of the entrance: a corner, two sides, and the way it looks. From behind nothing is drawn.
    const list = ['far', 'near'].flatMap((part) => { const { faces, boards } = draw((t) => station[part](t), plain); return [...faces.map(({ p }) => p), ...boards.flatMap(({ corners: [a, b, d, e] }) => [[a, b, d], [a, d, e]])]; })
      .map((p) => p.map(([x, y, z]) => { const [u, v] = local(x, z); return [u, y, v]; })).filter((p) => p.some(([x, , z]) => x > -16 && x < 6 && z > -25 && z < -8));
    const data = new Float64Array(list.flatMap(([a, b, d]) => { const [e, f] = [b, d].map((p) => p.map((v, k) => v - a[k])); return [...a, ...e, ...f, ...cross(e, f)]; }));
    for (const [ex, ez] of eyes) for (let i = 0; i < LINES; i++) {
      const y0 = ground(...at(ex, ez)) + 1.4, dy = 1 - (2 * i + 1) / LINES, l = Math.sqrt(1 - dy * dy), dx = Math.cos(i * 2.4) * l, dz = Math.sin(i * 2.4) * l; // evenly in all directions
      // How far it is to where the opening in the house ends: at its sides, behind, above. Lines that go down or out to the passage do not count.
      const far = Math.min((dx > 0 ? 3.7 - ex : -13.4 - ex) / dx, dz < 0 ? (-24 - ez) / dz : Infinity, dy > 0 ? (roof - y0) / dy : Infinity), [x, y, z] = [ex + dx * far, y0 + dy * far, ez + dz * far];
      if (y < y0 - 1.3 || z > -9.8) continue;
      let hit = false;
      for (let k = 0; k < data.length && !hit; k += 12) {
        const nx = data[k + 9], ny = data[k + 10], nz = data[k + 11], to = nx * dx + ny * dy + nz * dz;
        if (to > -1e-9) continue;
        const sx = data[k] - ex, sy = data[k + 1] - y0, sz = data[k + 2] - ez, t = (nx * sx + ny * sy + nz * sz) / to;
        if (t < 0 || t > far + 0.02) continue;
        const p = [dx * t - sx, dy * t - sy, dz * t - sz], e = [data[k + 3], data[k + 4], data[k + 5]], f = [data[k + 6], data[k + 7], data[k + 8]], n = nx * nx + ny * ny + nz * nz;
        const along = (a, b) => { const c = cross(a, b); return (c[0] * nx + c[1] * ny + c[2] * nz) / n; }, u = along(p, f), v = along(e, p);
        hit = u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6;
      }
      assert.ok(hit, `from ${ex}, ${ez} one looks into the house at ${[x, y - y0 + 1.4, z].map((v) => v.toFixed(1))}${on}`);
    }
  }
});

test('its floor lies all over it and goes on into the bay, just above the ground, and the yellow line lies on it', () => {
  for (const [plain, on] of LEVELS) {
    const slabs = draw((t) => passage(t), plain).faces, all = draw((t) => station.near(t), plain).faces.filter(({ p }) => p.some(([x, , z]) => Math.hypot(x - AT.x, z - AT.z) < 45));
    let yellow = 0;
    for (const [x, z] of [...places(0.43), ...bay(0.43)]) {
      const p = at(x, z), y = ground(...p), over = (list) => heights(list, ...p, 1).map((h) => h - y).filter((h) => Math.abs(h) < 0.5), own = over(slabs), more = over(all).filter((h) => h > 0.04);
      assert.ok(own.length && own.every((h, i) => h > 0.015 && h < 0.04 && (!i || h - own[i - 1] > 0.004)), `at ${x.toFixed(2)}, ${z.toFixed(2)} lies ${own.map((h) => h.toFixed(3)).join(' and ') || 'nothing'}${on}`);
      if (more.length) yellow++;
      assert.ok(more.every((h) => h < 0.08), `something stands on the floor at ${x.toFixed(2)}, ${z.toFixed(2)}${on}`);
    }
    assert.ok(yellow > 5, 'the yellow line leads through it');
  }
});

for (const [plain, on] of LEVELS) test(`no street or footpath of the map is drawn in the floor${on}, and right beside it all are`, () => {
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
  for (const [x, z] of [...places(0.31), ...bay(0.43)]) {
    if (has(before, x, z)) gone++;
    assert.ok(!has(after, x, z), `a path at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  for (const x of [ends[0] - 0.4, ends[1] + 0.4]) for (let z = -16; z < 2; z += 0.31) if (has(before, x, z)) { stay++; assert.ok(has(after, x, z), `the path is missing at ${x}, ${z.toFixed(1)}`); }
  assert.ok(gone > 100 && stay > 5, `${gone} places with a path before, ${stay} beside the floor`);
});

for (const [plain, on] of LEVELS) test(`people walk through it on every line, on the level in at the door of Lot 10, and round the corner${on}`, () => {
  const { tile, trees, go, press } = city(plain);
  for (const z of [-5, -6, -7, -8, -9.1]) for (const line of [[[13, z], [-27, z]], [[-27, z], [13, z]]]) {
    const end = go(line);
    assert.ok(Math.abs(end[1] - z) < 0.35, `from ${line[0]} they are pushed to ${end.map((v) => v.toFixed(1))}`);
  }
  // Leaning on the wall of Lot 10 as far as the bay, and past the bay round the corner to the crossing.
  for (const [line, aside] of [[[[-26, -6], [-13.6, -6]], -0.5], [[[-13.6, -6], [-26, -6]], 0.5]]) assert.ok(go(line, aside)[1] < -9.2, 'they get as far as the wall');
  for (const line of [[[-26, -8], [4, -8], [20, -14], [26, -26]], [[26, -26], [20, -14], [4, -8], [-26, -8]]]) go(line);
  // From the steps of Pintu D between the columns in at the door, and out again: there is no step anywhere.
  const [x0, x1] = DOOR, deep = BAY.end + 0.5;
  for (const line of [[[-10.1, -3.05], [-10.1, -6], [-5, -12], [-5, deep]], [[-0.7, -3.05], [-0.7, -6], [-5, -12], [-5, deep]], ...[x0 + 0.5, x1 - 0.5].map((x) => [[x, -4.6], [x, deep]])]) for (const way of [line, [...line].reverse()]) {
    let step = 0;
    const [x, z] = go(way, 0, (_, up) => { step = Math.max(step, Math.abs(up)); }), [u, v] = way.at(-1);
    assert.ok(Math.hypot(x - u, z - v) < 0.3, `on the way to ${way.at(-1)} they are pushed to ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(step < 0.01, `a step of ${(step * 100).toFixed(1)} cm on the way to ${way.at(-1)}`);
  }
  // Wherever they push in the bay and behind the door, the shops, the columns and the walls hold them, and they get away from there again.
  for (const from of [[-5, -12.5], [-5, -20], [-11.4, -9.6], [-2.6, -13.4], [2.6, -10]]) for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2, [[x, z], [u, v]] = press(from, [angle, 240], [angle + Math.PI, 60]), where = `${x.toFixed(1)}, ${z.toFixed(1)}, from ${from} in direction ${i}`;
    assert.ok(free(x, z), `they get into the house at ${where}`);
    for (const [px, pz] of PILLARS) assert.ok(Math.hypot(x - px, z - pz) > ROUND + 0.2, `they get into the column at ${where}`);
    assert.ok(Math.hypot(u - x, v - z) > 1, `stuck at ${where}`);
  }
  for (const rows of trees) for (let i = 0; i < rows.length; i += 6) {
    const [x, z] = local(rows[i] + tile.ox, rows[i + 2] + tile.oz);
    assert.ok(x < ends[0] || x > ends[1] + 2 || z > SIDE || z < wallAt(x), `a tree at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
