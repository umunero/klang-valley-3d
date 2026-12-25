// Bandar Utama (KG09): its two exits, the walk from each of them to each platform and back, and the two covered links from the hall (to
// 1 Utama and to 1 Powerhouse) with their piers. Run: node --test tests/bandarutama.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { AREA, ROAD, STYLE } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { toWorld } from '../shared/station.js';
import { SITES, exitsOf } from '../shared/stations.js';
import { Player } from '../src/life/player.js';
import file, { LINK, PIERS } from '../src/stations/bandarutama.js';
import { decode } from '../src/world/tile.js';
import { built, terrain } from './built.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const packs = new Set(JSON.parse(data('ground.json')).files);
// The tile from the hall to the ends of the links: made by decode() with the sites, so with the links in it.
const tiles = [[-11, 1]].map(([x, z]) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z));
const site = SITES.find((s) => s.id === 'bandarutama');
const s = built('KG09');

// Where the ways of OpenStreetMap (25 December 2026) begin, as [along the platforms, across] in the metres of the station: Entrance B, where the
// covered link to 1 Utama begins, and the head of the Parking Link Bridge. OpenStreetMap puts its node of Entrance A at the far end of that bridge,
// 105 m from the middle: no gallery of the game reaches so far.
const REAL = { A: [-53.4, -6.8], B: [63.9, -16.1] };

const local = ({ x, z }) => [(x - s.st.x) * s.st.tx + (z - s.st.z) * s.st.tz, (z - s.st.z) * s.st.tx - (x - s.st.x) * s.st.tz];

// Somebody walks from point to point. Null if they get there, or what happened.
function walk([from, ...way]) {
  const one = Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  one.place(from.x, from.y, from.z);
  for (const [i, p] of way.entries()) {
    for (let best = Infinity, still = 0; ;) {
      const d = Math.hypot(p.x - one.x, p.z - one.z), where = `${local(one).map((n) => n.toFixed(1))}, on the way to point ${i + 1}`;
      if (d < 0.45) break;
      if (d < best - 0.02) [best, still] = [d, 0];
      else if (++still > 45) return `stuck at ${where}`;
      one.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(one.x - p.x, one.z - p.z), { solids: s.solids });
      if (!one.ground) return `falls at ${where}`;
    }
  }
  return null;
}

// The way of the guide, with a few steps in the street before it.
function ways(exit, platform) {
  const way = s.all.way(s, exit, platform), [a, b] = way, l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + ((a.x - b.x) / l) * 3, z = a.z + ((a.z - b.z) / l) * 3;
  return [{ x, y: terrain.at(x, z), z }, ...way];
}

test('the station is KG09 with its two entrances of OpenStreetMap, on the side of the lane', () => {
  assert.equal(s.st.name, 'Bandar Utama');
  assert.deepEqual(s.exits.map((e) => e.name), ['A', 'B']);
  for (const e of s.exits) {
    const [u, v] = REAL[e.name], [x, z] = toWorld(s.st, u, v);
    assert.equal(e.side, -1, `${e.name} is on the side of the lane, not on the side of the highway`);
    assert.ok(Math.abs(e.u - u) < 4, `${e.name} is at ${e.u}, OpenStreetMap has ${u}`);
    // The flight of stairs is 15 m long, and OpenStreetMap has its node at the top.
    assert.ok(Math.hypot(e.sx - x, e.sz - z) < 22, `the stairs of ${e.name} end ${Math.hypot(e.sx - x, e.sz - z).toFixed(1)} m from the entrance of OpenStreetMap`);
  }
  assert.deepEqual(exitsOf(s.st).map((e) => e.name), ['A', 'B']);
  // Both are beyond the hall, so a gallery under the platforms leads to each.
  assert.equal(s.galleries.length, 2);
});

test('people walk from every exit to every platform and back, led by the guide', () => {
  assert.equal(s.L.platforms.length, 2);
  for (const [i, e] of s.exits.entries()) {
    for (const platform of s.L.platforms.keys()) {
      const way = ways(i, platform);
      assert.ok(way.length > 5, `a way from ${e.name} to platform ${platform}`);
      assert.equal(walk(way), null, `in through ${e.name} to platform ${platform}`);
      assert.equal(walk([...way].reverse()), null, `out through ${e.name} from platform ${platform}`);
    }
  }
});

test('the way from the street to a platform goes up to the hall, and the platform lies as high as the rails say', () => {
  for (const [i] of s.exits.entries()) {
    for (const platform of s.L.platforms.keys()) {
      const way = s.all.way(s, i, platform), ys = way.map((p) => p.y), top = ys.at(-1), hall = s.st.y + s.L.hall.y;
      assert.ok(Math.abs(top - (s.st.y + 1.05)) < 0.1, `the platform is at ${top}`);
      assert.ok(ys.some((y) => Math.abs(y - hall) < 0.05), 'the way crosses the hall');
      assert.ok(ys[0] < hall - 3, `the street is ${(hall - ys[0]).toFixed(1)} m below the hall`);
    }
  }
});

test('boards: every door has its board, the ends of the links have theirs, and nothing speaks of KTM', () => {
  assert.equal(file.doors.length, 2);
  for (const door of file.doors) assert.ok(door.board in file.boards, `no board ${door.board}`);
  for (const name of ['endUtama', 'endPowerhouse', 'station', 'bus', 'feeder', 'busPost']) assert.ok(name in file.boards, `no board ${name}`);
  assert.ok(!/ktm/i.test(JSON.stringify(file.boards)), 'a board names KTM');
});

test('each door of the hall opens on the start of its link, at the height of the floor of the hall', () => {
  // Door 0 (to 1 Utama) is the start of line 0, door 1 (to 1 Powerhouse) of line 1, on the side of the lane.
  for (const [k, door] of file.doors.entries()) {
    const [x, z] = toWorld(s.st, door.u, door.side > 0 ? s.L.v1 : s.L.v0), [start] = LINK[k];
    assert.equal(door.side, -1, 'the doors are on the side of the lane');
    assert.ok(Math.abs(door.u) + 1.6 < s.L.hall.u, `door ${k} is inside the hall`);
    // Not at the stairs to the platforms (at 4 to 14.3 m from the middle of the hall).
    assert.ok(Math.abs(door.u) > 16, `door ${k} is at the stairs to the platform`);
    assert.ok(Math.hypot(start[0] - x, start[1] - z) < 0.5, `link ${k} starts ${Math.hypot(start[0] - x, start[1] - z).toFixed(1)} m from its door`);
    assert.ok(Math.abs(terrain.at(start[0], start[1]) + start[2] - s.st.y - s.L.hall.y) < 0.15, `a step at door ${k}`);
    // The floor of the link begins inside the hall wall, not beyond it: the floor of the hall ends at the face of that wall, and a gap would
    // let people fall (they could not walk out of the hall: found in the game, where it was 0.4 m).
    const v = local({ x: start[0], z: start[1] })[1], edge = door.side > 0 ? s.L.v1 : s.L.v0;
    assert.ok((v - edge) * door.side <= 0 && (v - edge) * door.side > -0.1, `link ${k} starts at ${v.toFixed(2)} across, the floor of the hall ends at ${edge}`);
  }
});

test('the lines of the links in the file are those of the list of places, and the world has them as its own', () => {
  assert.deepEqual(LINK, site.links.map((line) => line.map((p) => [...p])));
  const mine = tiles.flatMap((t) => t.roads.filter((e) => e.own));
  assert.equal(mine.length, site.links.length);
  assert.ok(mine.every((e) => e.steel), 'the world would draw a second bridge');
  // Gentle slopes, and a width for two to pass.
  site.links.forEach((line, k) => {
    assert.equal(line.width, 3.2);
    for (let i = 1; i < line.length; i++) {
      const run = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]), rise = Math.abs(line[i][2] - line[i - 1][2]);
      assert.ok(run > 0.5);
      assert.ok(rise / run < 0.09, `line ${k}, piece ${i}: ${(rise / run * 100).toFixed(1)} % is steep for a ramp`);
    }
  });
  // The first link is level with the hall all the way (49.6 m over the sea); the second goes down to the floor of the map's bridge at 1 Powerhouse.
  const asl = (p) => terrain.at(p[0], p[1]) + p[2];
  for (const p of LINK[0]) assert.ok(Math.abs(asl(p) - (s.st.y + s.L.hall.y)) < 0.1, `the link to 1 Utama is at ${asl(p).toFixed(2)}`);
  assert.ok(Math.abs(terrain.at(...LINK[1].at(-1)) + 5.8 - asl(LINK[1].at(-1))) < 0.01, 'the end at 1 Powerhouse lies 5.8 m over the ground');
});

test('the map keeps no bridge of its own where the links are: the old Parking Link Bridge is gone', () => {
  const lifted = tiles.flatMap((t) => t.roads.filter((e) => e.lift && !e.own && Math.max(...e.lift) > 2.5).map((e) => ({ x: t.ox + e.pts[0], z: t.oz + e.pts[1], h: Math.max(...e.lift) })));
  assert.ok(!lifted.some((e) => Math.hypot(e.x + 10298.9, e.z - 1286.3) < 1), 'the old bridge to 1 Powerhouse is still in the map');
  // The footways of the map along the lane and to the road stay: the long walkway at 5.8 m passes under the first link.
  assert.ok(lifted.some((e) => Math.abs(e.h - 5.8) < 0.01 && Math.hypot(e.x + 10311.5, e.z - 1354.5) < 1), 'the walkway at 5.8 m is gone');
});

// Distance from a point to the closest road, footpath, house and water, and whether it is in a house or in water.
const reach = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
function around(px, pz) {
  const out = { road: Infinity, path: Infinity, house: Infinity, water: Infinity };
  const inside = (r, x, z) => {
    let odd = false, edge = Infinity;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      edge = Math.min(edge, reach(x, z, r[j], r[j + 1], r[i], r[i + 1]));
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
    }
    return { odd, edge };
  };
  for (const t of tiles) {
    const x = px - t.ox, z = pz - t.oz;
    for (const e of t.roads) {
      if (e.lift && Math.max(...e.lift) > 2.5) continue;
      const kind = e.cls <= ROAD.service ? 'road' : 'path';
      for (let i = 1; i < e.n; i++) out[kind] = Math.min(out[kind], reach(x, z, e.pts[i * 2 - 2], e.pts[i * 2 - 1], e.pts[i * 2], e.pts[i * 2 + 1]) - (kind === 'path' ? 0 : e.width / 2));
    }
    for (const b of t.buildings) {
      if (b.min > 2.5) continue;
      const { odd, edge } = inside(b.rings[0], x, z);
      out.house = Math.min(out.house, odd ? -1 : edge);
    }
    for (const a of t.areas) {
      if (a.kind !== AREA.water) continue;
      for (const r of a.rings) {
        const { odd, edge } = inside(r, x, z);
        out.water = Math.min(out.water, odd ? -edge : edge);
      }
    }
    for (const rv of t.rivers) for (let i = 1; i < rv.pts.length / 2; i++) out.water = Math.min(out.water, reach(x, z, rv.pts[i * 2 - 2], rv.pts[i * 2 - 1], rv.pts[i * 2], rv.pts[i * 2 + 1]) - rv.width / 2);
  }
  return out;
}

test('each link ends at the wall of a building of the map: 1 Utama E and the car park of 1 Powerhouse', () => {
  for (const [k, line] of LINK.entries()) {
    const end = line.at(-1), near = around(end[0], end[1]);
    assert.ok(near.house < 1.2, `link ${k} ends ${near.house.toFixed(1)} m from a building`);
    // And the rest of the way is in the open: nothing of the map is in the way.
    for (let i = 0; i < line.length - 1; i++) assert.ok(around(line[i][0], line[i][1]).house > 1, `link ${k} runs into a building at point ${i}`);
  }
});

// Where is the floor of a link above a place of its line?
function deckAt(x, z) {
  let best = null;
  for (const line of LINK) {
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [line[i - 1], line[i]], dx = c[0] - a[0], dz = c[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z);
      if (!best || d < best.d) best = { d, up: a[2] + (c[2] - a[2]) * k };
    }
  }
  return best;
}

test('the piers stand on the lines of the links, clear of roads, footpaths, houses and water', () => {
  assert.equal(PIERS.length, 4);
  for (const [x, z] of PIERS) {
    const { d, up } = deckAt(x, z), near = around(x, z);
    assert.ok(d < 0.2, `a pier at ${x}, ${z} is ${d.toFixed(1)} m beside the link`);
    assert.ok(up > 3, `a pier at ${x}, ${z} holds a link only ${up.toFixed(1)} m high`);
    assert.ok(near.road > 0.3 && near.path > 0.3 && near.house > 0.5 && near.water > 0.5, `a pier at ${x}, ${z}: ${JSON.stringify(near)}`);
  }
  // At most 60 m between a pier and the next one, or the end of the link: the hall holds the other end.
  const along = (line, x, z) => {
    let at = 0, best = Infinity, result = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [line[i - 1], line[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), k = Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / (l * l))), d = Math.hypot(a[0] + (c[0] - a[0]) * k - x, a[1] + (c[1] - a[1]) * k - z);
      if (d < best) [best, result] = [d, at + l * k];
      at += l;
    }
    return { d: best, at: result, length: at };
  };
  for (const [n, line] of LINK.entries()) {
    const mine = PIERS.map(([x, z]) => along(line, x, z)).filter((q) => q.d < 0.3).map((q) => q.at).sort((p, q) => p - q);
    const length = along(line, line[0][0], line[0][1]).length;
    assert.ok(mine.length >= 2, `link ${n} has ${mine.length} piers`);
    const stops = [0, ...mine, length];
    for (let i = 1; i < stops.length; i++) assert.ok(stops[i] - stops[i - 1] < 60, `link ${n}: ${(stops[i] - stops[i - 1]).toFixed(0)} m between two supports`);
  }
});

test('where a link crosses a mapped road, there is room for vehicles under its floor', () => {
  // The frame under the floor is 0.5 m deep: a floor 3.5 m over a road leaves 3 m, enough for vans.
  for (const line of LINK) {
    for (let i = 1; i < line.length; i++) {
      for (let k = 0; k <= 8; k++) {
        const x = line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * k) / 8, z = line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * k) / 8, up = line[i - 1][2] + ((line[i][2] - line[i - 1][2]) * k) / 8;
        const near = around(x, z);
        if (near.road < 0) assert.ok(up >= 3.5, `the link is ${up.toFixed(1)} m over a road at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      }
    }
  }
});

test('1 Utama E is not drawn as a shopping centre with made-up shop names and a poster', () => {
  const { style } = site;
  assert.ok(style?.length >= 1);
  for (const [x, z, r, look] of style) {
    const found = tiles.flatMap((t) => t.buildings.filter((b) => {
      const [ring] = b.rings;
      let mx = 0, mz = 0;
      for (let i = 0; i < ring.length; i += 2) { mx += (ring[i] * 2) / ring.length; mz += (ring[i + 1] * 2) / ring.length; }
      return Math.hypot(t.ox + mx - x, t.oz + mz - z) < r;
    }));
    assert.equal(found.length, 1, `one building at ${x}, ${z}`);
    assert.equal(found[0].style, look);
    assert.notEqual(found[0].style, STYLE.mall);
    assert.ok(found[0].h > 15, 'a big block, not a shophouse');
  }
});
