// Small things in the streets that are easy to miss: pavements are as high as they look, houses that reach into the
// next map tile stop people there too, nothing is cut at the edge of a tile, and the traffic lights are right.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { TILE } from '../shared/geo.js';
import { AREA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { RoadNet, heading } from '../src/life/roadnet.js';
import { mayCross, mayGo, posts, shows, since } from '../src/life/signals.js';
import { DarkSpots } from '../src/life/darkspots.js';
import { SHOPS } from '../src/stations/data/bukitbintang-shops.js';
import { buildBuildings } from '../src/world/buildings.js';
import { hidden } from '../src/world/hidden.js';
import { SURFACE, buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { beyond, decode, isField, rimOf } from '../src/world/tile.js';
import { KERB, indexPavements, indexWalls } from '../src/world/walls.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), files = new Set(grid.files);
const packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));

const loaded = new Map();
function tile(tx, tz) {
  const key = `${tx}_${tz}`;
  if (!loaded.has(key)) {
    const raw = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz);
    const walls = [];
    buildBuildings(raw, terrain, 2, walls);
    const roads = buildRoads(raw, terrain, 2, walls);
    loaded.set(key, { key, tx, tz, ox: raw.ox, oz: raw.oz, raw, mesh: roads.mesh, graph: roads.graph, lifts: roads.lifts, tops: roads.tops, walls: indexWalls(walls), pavements: indexPavements(roads.pavements) });
  }
  return loaded.get(key);
}

// The four tiles around Bukit Bintang and KLCC.
const around = [tile(-1, 0), tile(0, 0), tile(-1, 1), tile(0, 1)];
const world = { terrain, underground: false, near: around, tiles: new Map(around.map((t) => [t.key, t])) };
const solids = new Solids(world);

test('pavements are where they are drawn, and as high', (t) => {
  let tops = 0, found = 0, stones = 0, stood = 0, wrong = 0, streets = 0;
  for (const { ox, oz, mesh } of around) {
    const { pos, idx, dir, a } = mesh, own = dir.length / (pos.length / 3), kinds = a.length / (pos.length / 3);
    for (let i = 0; i < idx.length; i += 3) {
      let x = 0, z = 0, high = 0, up = true;
      for (let k = 0; k < 3; k++) {
        const v = idx[i + k];
        x += pos[v * 3] / 3;
        z += pos[v * 3 + 2] / 3;
        high += (pos[v * 3 + 1] - terrain.at(ox + pos[v * 3], oz + pos[v * 3 + 2])) / 3;
        up &&= dir[v * own + 1] > 120;
      }
      if (!up || x < 0 || z < 0 || x > TILE || z > TILE) continue;
      const step = solids.kerb(ox + x, oz + z, terrain.at(ox + x, oz + z)), kind = (a[idx[i] * kinds + 3] & 0xffff) >> 8;
      if (kind === SURFACE.pavement && Math.abs(high - KERB) < 0.02) {
        tops++;
        if (step > 0) found++;
      } else if (kind === SURFACE.kerb && Math.abs(high - KERB) < 0.02) {
        stones++;
        if (step > 0) stood++;
      } else if (kind === SURFACE.road && Math.abs(high) < 0.06) {
        streets++;
        if (step > 0) wrong++;
      }
    }
  }
  t.diagnostic(`${found} of ${tops} pieces of pavement can be stood on, ${stood} of ${stones} kerb stones, and ${wrong} of ${streets} pieces of street`);
  assert.ok(tops > 3000 && found / tops > 0.99, 'people stand on the pavement');
  assert.ok(stones > 300 && stood / stones > 0.99, 'and on a kerb stone where there is none');
  assert.ok(streets > 3000 && wrong / streets < 0.05, 'and on the road beside it');
  // A piece of pavement: one stands on it, but not on a bridge above it, nor where the stairs of a station cut it open.
  const { ox, oz, pavements: { segs } } = around[2], middle = (i) => [ox + (segs[i] + segs[i + 4]) / 2, oz + (segs[i + 1] + segs[i + 5]) / 2];
  const [x, z] = Array.from({ length: 50 }, (_, i) => middle(i * 8)).find(([px, pz]) => solids.kerb(px, pz, terrain.at(px, pz)) > 0), y = terrain.at(x, z);
  assert.equal(solids.kerb(x, z, y + 6), 0, 'not on a bridge above it');
  solids.pits.push({ x, z, c: 1, s: 0, x0: -3.3, x1: 4.3, w: 1.6 });
  assert.equal(solids.kerb(x, z, y), 0, 'not on the stairs of a station');
  solids.pits.length = 0;
});

test('a house that reaches into the next tile stops people there too', (t) => {
  let far = 0, stopped = 0;
  for (const { raw, ox, oz } of around) {
    for (const b of raw.buildings) {
      const r = b.rings[0];
      if (b.min > 0.5 || b.h < 3) continue;
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length, x = (r[i] + r[j]) / 2, z = (r[i + 1] + r[j + 1]) / 2;
        const out = Math.max(-x, -z, x - TILE, z - TILE);
        if (out < 35 || Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]) < 2) continue;
        far++;
        const y = terrain.at(ox + x, oz + z);
        if (solids.push(ox + x, oz + z, 0.3, y + 0.4, y + 1.7).hit) stopped++;
      }
    }
  }
  t.diagnostic(`${stopped} of ${far} walls more than 35 m inside the next tile`);
  assert.ok(far > 5 && stopped / far > 0.9);
});

test('what crosses the edge of a tile is known on both sides', () => {
  let houses = 0, roads = 0;
  for (const here of around) {
    const others = around.filter((o) => o !== here), list = beyond(others.map((o) => o.raw), here.raw);
    for (const o of others) {
      const dx = o.ox - here.ox, dz = o.oz - here.oz;
      // room: roads end at the edge of their tile, but half their width and the grass beside them reach further.
      const inside = (pts, room = 0) => pts.some((v, i) => i % 2 === 0 && v + dx > -room && v + dx < TILE + room && pts[i + 1] + dz > -room && pts[i + 1] + dz < TILE + room);
      const same = (a, b) => Math.abs(a[0] - b[0] - dx) < 0.01 && Math.abs(a[1] - b[1] - dz) < 0.01;
      for (const b of o.raw.buildings) {
        if (!inside(b.rings[0])) continue;
        houses++;
        assert.ok(list.buildings.some((q) => same(q.rings[0], b.rings[0])), 'a house of the neighbour');
      }
      for (const e of o.raw.roads) {
        if (!inside(e.pts, 12)) continue;
        roads++;
        assert.ok(list.roads.some((q) => same(q.pts, e.pts)), 'a road of the neighbour');
      }
    }
    assert.ok(list.buildings.length < 400, `${list.buildings.length} houses are not only those at the edge`);
    assert.deepEqual(beyond(others.map((o) => rimOf(o.raw)), here.raw), list, 'the rims of the neighbours are enough');
  }
  assert.ok(houses > 20 && roads > 4, `${houses} houses, ${roads} roads`);
});

test('which walls two houses hide of each other', () => {
  // A house from x, z with its walls in the order north, east, south, west
  const house = (x, z, w, d, top, more) => ({ rings: [[x, z, x + w, z, x + w, z + d, x, z + d]], top, peak: top, bottom: 0, grounded: true, ...more });
  const walls = (...list) => {
    const { from, wall } = hidden(list);
    return list.map((_, i) => [...wall.subarray(from[i], from[i + 1])].join(''));
  };
  const a = house(0, 0, 10, 10, 9);
  assert.deepEqual(walls(a, house(10, 0, 10, 10, 9)), ['0100', '0001'], 'side by side: both walls between them');
  assert.deepEqual(walls(a, house(10, 0, 10, 10, 15)), ['0100', '0000'], 'the higher one looks over the other');
  assert.deepEqual(walls(a, house(10, 0, 10, 5, 9)), ['0000', '0001'], 'only half of the longer wall is hidden');
  assert.deepEqual(walls(a, house(10.2, 0, 10, 10, 9)), ['0000', '0000'], 'one can look between them');
  assert.deepEqual(walls(a, house(10, 0, 10, 10, 9, { bottom: 4, grounded: false })), ['0000', '0001'], 'one can look under a house on posts');
  assert.deepEqual(walls(a, house(0, 0, 10, 20, 20)), ['0000', '0000'], 'inside another one: the house goes as a whole');
  assert.deepEqual(walls(a, house(0, 0, 5, 20, 20)), ['0001', '0000'], 'the wall of the higher one is in the same place');
  const whole = (...list) => [...hidden(list).house].join('');
  assert.equal(whole(a, house(-5, -5, 20, 20, 9)), '10');
  assert.equal(whole(a, house(0, 0, 10, 10, 9)), '01', 'the same house twice: one stays');
  assert.equal(whole(a, house(-5, -5, 20, 20, 8)), '00', 'it looks out at the top');
  assert.equal(whole({ ...a, peak: 12.6 }, house(-5, -5, 20, 20, 9)), '00', 'its roof looks out');
  const court = house(-5, -5, 20, 20, 9);
  court.rings.push([-1, -1, -1, 11, 11, 11, 11, -1]);
  assert.equal(whole(a, court), '00', 'it stands in a courtyard');
  assert.deepEqual([...hidden([]).from], [0], 'a tile without houses');
});

test('walls that nobody can see are left out, and no others', (t) => {
  let lines = 0, wrong = 0, all = 0, left = 0, twice = 0;
  const rand = ((k) => () => ((k = (k * 16807) % 2147483647) - 1) / 2147483646)(7);
  for (const { raw, ox, oz } of around) {
    // Every wall of the map: x0, z0, x1, z1, bottom, top, as in the game. Walls are seen from their left side.
    const every = [], seen = [];
    buildBuildings(raw, terrain, 2, seen);
    for (const b of raw.buildings) {
      if (b.min >= 2.2) continue;
      const g = [], [r] = b.rings;
      for (let i = 0; i < r.length; i += 2) g.push(terrain.at(ox + r[i], oz + r[i + 1]));
      const low = Math.min(...g), floor = (low + Math.max(...g)) / 2;
      for (const q of b.rings) {
        for (let i = 0; i < q.length; i += 2) {
          const k = (i + 2) % q.length;
          if (Math.hypot(q[k] - q[i], q[k + 1] - q[i + 1]) >= 0.05) every.push(q[i], q[i + 1], q[k], q[k + 1], b.min > 0 ? floor + b.min : low - 0.5, floor + b.h);
        }
      }
    }
    all += every.length / 6;
    left += (every.length - seen.length) / 6;
    // The first wall that a line of sight meets: metres, and how squarely it meets it
    const look = (walls, x, y, z, dx, dz) => {
      let best = Infinity, square = 0;
      for (let i = 0; i < walls.length; i += 6) {
        if (walls[i + 4] > y || walls[i + 5] < y) continue;
        const ax = walls[i] - x, az = walls[i + 1] - z, wx = walls[i + 2] - walls[i], wz = walls[i + 3] - walls[i + 1];
        const d = dx * wz - dz * wx; // below 0: seen from outside
        if (d >= 0) continue;
        const far = (ax * wz - az * wx) / d, along = (ax * dz - az * dx) / d;
        if (far > 0 && far < best && along >= 0 && along <= 1) [best, square] = [far, -d / Math.hypot(wx, wz)];
      }
      return [best, square];
    };
    const inHouse = (x, z) => raw.buildings.some((b) => {
      let hit = false;
      for (const r of b.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
      return hit;
    });
    for (let i = 0; i < 2500; i++) {
      const x = rand() * TILE, z = rand() * TILE, turn = rand() * Math.PI * 2, y = terrain.at(ox + x, oz + z) + 1.5 + rand() ** 3 * 40;
      if (inHouse(x, z)) continue;
      const dx = Math.cos(turn), dz = Math.sin(turn), [a, square] = look(every, x, y, z, dx, dz), [b] = look(seen, x, y, z, dx, dz);
      if (a < Infinity && terrain.at(ox + x + dx * a, oz + z + dz * a) > y) continue; // ends in a hill
      lines++;
      if (a !== b && !(Math.abs(b - a) * square < 0.17)) wrong++;
    }
    // Two walls in one place, seen from the same side, would flicker.
    for (let i = 0; i < seen.length; i += 6) {
      const wx = seen[i + 2] - seen[i], wz = seen[i + 3] - seen[i + 1], l = Math.hypot(wx, wz);
      for (let k = i + 6; k < seen.length; k += 6) {
        if (Math.abs(seen[k] - seen[i]) > 200 || Math.min(seen[i + 5], seen[k + 5]) - Math.max(seen[i + 4], seen[k + 4]) < 1) continue;
        const off = (q) => Math.abs((seen[q] - seen[i]) * wz - (seen[q + 1] - seen[i + 1]) * wx) / l, along = (q) => ((seen[q] - seen[i]) * wx + (seen[q + 1] - seen[i + 1]) * wz) / l;
        if (off(k) > 0.04 || off(k + 2) > 0.04 || along(k + 2) < along(k)) continue;
        if (Math.min(l, along(k + 2)) - Math.max(0, along(k)) > 1) twice++;
      }
    }
  }
  t.diagnostic(`${left} of ${all} walls left out; ${wrong} of ${lines} lines of sight end somewhere else; ${twice} walls are still there twice`);
  assert.ok(left / all > 0.1, 'many walls are hidden');
  assert.ok(lines > 2500, 'many lines of sight');
  assert.equal(wrong, 0, 'lines of sight that end somewhere else');
  assert.ok(twice / all < 0.005, `${twice} walls are there twice`);
});

test('the shop names at Bukit Bintang hang on walls that are drawn', () => {
  const hangs = ([, x, z, turn], ahead = 0) => {
    const c = Math.cos(turn), s = Math.sin(turn), { ox, oz, walls: { segs } } = tile(Math.floor(x / TILE), Math.floor(z / TILE));
    for (let i = 0; i < segs.length; i += 6) {
      const wx = segs[i + 2] - segs[i], wz = segs[i + 3] - segs[i + 1], l = Math.hypot(wx, wz);
      const dx = x + c * ahead - ox - segs[i], dz = z + s * ahead - oz - segs[i + 1], along = (dx * wx + dz * wz) / l;
      if (Math.abs(dx * wz - dz * wx) / l < 1.2 && along > 0 && along < l && Math.abs(wx * c + wz * s) / l < 0.2) return true;
    }
    return false;
  };
  for (const shop of SHOPS) assert.ok(hangs(shop), shop[0]);
  assert.ok(!hangs(SHOPS[0], 5), 'and not in the air');
});

test('only whole sports fields get lines', () => {
  const area = (kind, x) => isField({ kind, rings: [Float32Array.of(x, 40, x + 90, 40, x + 90, 90, x, 90)] });
  assert.ok(area(AREA.pitch, 500) && area(AREA.court, 500));
  assert.ok(!area(AREA.pitch, -4) && !area(AREA.pitch, TILE - 86), 'cut at the edge of the tile, 4 m outside');
  assert.ok(!area(AREA.grass, 500), 'a lawn');
});

test('traffic lights: beside the road, and never green for both directions', (t) => {
  const net = new RoadNet(terrain);
  const all = (job) => { let step; do step = job.next(); while (!step.done); return step.value; };
  for (const o of around) all(net.add(o.key, o.graph, []));
  all(net.update());
  const list = posts(net, solids), lit = net.junctions.filter((j) => j.signal);
  t.diagnostic(`${list.length} posts at ${lit.length} junctions, ${list.filter((p) => p.tall).length} of them with an arm`);
  assert.ok(lit.length > 2 && list.length >= lit.length * 3, 'at least three at every one of them');
  for (const p of list) {
    assert.ok(!net.onRoad(p.x, p.z, 0.1), 'not on a road');
    assert.ok(!solids.push(p.x, p.z, 0.2, p.y + 0.45, p.y + 2.4).hit, 'not in a wall');
  }
  const seen = new Set();
  for (const j of lit) {
    const angles = j.nodes.flatMap((n) => n.edges.filter((e) => e.inner !== j).map((e) => heading(e, e.a === n ? 1 : -1)));
    const main = angles.filter((a) => Math.abs(Math.cos(a - j.axis)) > 0.7), cross = angles.filter((a) => !main.includes(a));
    for (let clock = 0; clock < 42; clock += 0.25) {
      if (main.length && cross.length) assert.ok(!(mayGo(j, main[0], clock) && mayGo(j, cross[0], clock)), 'both green');
      for (const a of angles) {
        seen.add(shows(since(j, a, clock)));
        if (mayGo(j, a, clock)) assert.notEqual(shows(since(j, a, clock)), 1, 'cars go at red');
        // Whoever starts to cross gets to the other side before the cars start.
        if (mayCross(j, a, clock, 8)) for (let s = 0; s < 8; s += 0.5) assert.ok(!mayGo(j, a, clock + s), 'cars start while people cross');
      }
    }
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3], 'dark while it flashes, red, amber and green');
});

test('a soft dark spot under everybody', () => {
  const scene = new THREE.Scene(), spots = new DarkSpots(scene), row = (i) => [...spots.rows.array.subarray(i * 4, i * 4 + 4)], [mesh] = scene.children;
  // The player alone: nobody else is there to say where to draw it. The first three spots are theirs: a wide one, and one under each shoe.
  spots.player(100, 20, 300, 0, 0, 0, true);
  spots.show();
  assert.deepEqual([mesh.geometry.instanceCount, ...mesh.position.toArray()], [3, 100, 20, 300]);
  assert.deepEqual([row(1)[3], row(2)[3]], [0, 0], 'none under the shoes of somebody whose shoes nobody knows');
  // With others
  spots.begin();
  spots.add(3, 0, 4, 0);
  spots.add(500, 0, 0, 0); // too far away
  spots.player(100, 20, 300, 0, 0, 0, true);
  spots.show();
  assert.equal(mesh.geometry.instanceCount, 4);
  assert.deepEqual(row(3), [3, 0, 4, 1]);
  assert.equal(row(0)[3], 1);
  spots.player(100, 20, 300, 0, 0, 0.7, true);
  assert.ok(row(0)[3] < 0.6 && row(0)[1] < -0.6, 'it stays on the ground and gets lighter when the player jumps');
  spots.player(100, 20, 300, 0, 0, 0, false);
  assert.equal(row(0)[3], 0, 'none when the player is not drawn');
});
