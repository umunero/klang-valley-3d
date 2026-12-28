// Abdullah Hukum (KJ17): its two exits, the walk from each of them to each platform and back, and the link bridge to KL Eco City
// with its piers. Run: node --test tests/abdullahhukum.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { AREA, ROAD, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { FLOOR, toWorld } from '../shared/station.js';
import { SITES, exitsOf, hallOf } from '../shared/stations.js';
import { Player } from '../src/life/player.js';
import file, { LINK, PIERS } from '../src/stations/abdullahhukum.js';
import { columnSpots } from '../src/world/roads.js';
import { decode } from '../src/world/tile.js';
import { built, terrain } from './built.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const packs = new Set(JSON.parse(data('ground.json')).files);
// The tiles from the hall to the end of the link bridge: made by decode() with the sites, so with the bridge in them.
const tiles = [[-5, 4], [-4, 4]].map(([x, z]) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z));
const site = SITES.find((s) => s.id === 'abdullahhukum');
const s = built('KJ17', undefined, file);

// The entrances of OpenStreetMap (25 December 2026), as [along the platforms, across] in the metres of the station. The map of
// Street View shows the stairs along the front down to the south, so A is a little behind where OpenStreetMap has it.
const REAL = { A: [12.8, -16.0], B: [45.6, -15.5] };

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

test('the station is KJ17 with the two entrances of OpenStreetMap, on the side of Jalan Bangsar', () => {
  assert.equal(s.st.name, 'Abdullah Hukum');
  assert.deepEqual(s.exits.map((e) => e.name), ['A', 'B']);
  for (const e of s.exits) {
    const [u, v] = REAL[e.name], [x, z] = toWorld(s.st, u, v);
    assert.equal(e.side, -1, `${e.name} is on the side of the street`);
    assert.ok(Math.abs(e.u - u) < 4, `${e.name} is at ${e.u}, OpenStreetMap has ${u}`);
    // The flight of stairs is 8 m long, and OpenStreetMap has its node somewhere along it.
    assert.ok(Math.hypot(e.sx - x, e.sz - z) < 14, `the stairs of ${e.name} end ${Math.hypot(e.sx - x, e.sz - z).toFixed(1)} m from the entrance of OpenStreetMap`);
  }
  assert.deepEqual(exitsOf(s.st).map((e) => e.name), ['A', 'B']);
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

test('the ticket hall is as long as the real one, 95 m, and reaches beyond both ends of the platforms', () => {
  assert.deepEqual(hallOf(s.st), [-47.5, 47.5]);
  assert.deepEqual([s.L.hall.u0, s.L.hall.u1], [-47.5, 47.5]);
  assert.ok(s.L.hall.u1 > s.L.long);
  // Exit B, 45.6 m along the platforms, is a door in the side of the hall now, not at the end of a gallery.
  assert.equal(s.galleries.length, 0);
});

test('somebody walks from one end of the hall to the other, and the end walls stop them', () => {
  const y = s.st.y + s.L.hall.y, at = (u, v) => { const [x, z] = toWorld(s.st, u, v); return { x, y, z }; };
  assert.equal(walk([at(-46.5, 0.5), at(46.5, 0.5)]), null);
  assert.match(walk([at(-44, 0.5), at(-52, 0.5)]) ?? '', /stuck/);
  assert.match(walk([at(44, 2), at(52, 2)]) ?? '', /stuck/);
});

test('the way from exit B to each platform and back stays clear of everything in the hall', () => {
  // Also the kiosks, columns and the block with the shut shops: what the guide goes around.
  for (const [u0, u1, v0, v1] of s.stands) assert.ok(u0 >= s.L.hall.u0 && u1 <= s.L.hall.u1 && v0 >= s.L.v0 && v1 <= s.L.v1, `something stands outside the hall: ${[u0, u1, v0, v1]}`);
  assert.ok(s.stands.length >= 10, `${s.stands.length} things stand in the hall`);
});

test('no column of the viaduct or of a flyover stands in the hall', () => {
  for (const t of tiles) {
    const c = columnSpots(t);
    for (let i = 0; i < c.length; i += 3) {
      const [u, v] = local({ x: t.ox + c[i], z: t.oz + c[i + 1] });
      assert.ok(!(u > s.L.hall.u0 - c[i + 2] && u < s.L.hall.u1 + c[i + 2] && v > s.L.v0 && v < s.L.v1), `a column at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  }
});

test('boards: every door has its board, and nothing speaks of KTM', () => {
  for (const door of file.doors) assert.ok(door.board in file.boards, `no board ${door.board}`);
  assert.ok(!/ktm/i.test(JSON.stringify(file.boards)), 'a board names KTM');
});

test('the east door of the hall opens on the link bridge, at the height of its floor', () => {
  const [door] = file.doors, [x, z] = toWorld(s.st, door.u, door.side > 0 ? s.L.v1 : s.L.v0), [start] = LINK[0];
  assert.ok(Math.abs(door.u) + 1.6 < s.L.hall.u, 'the door is inside the hall');
  assert.ok(Math.hypot(start[0] - x, start[1] - z) < 0.5, `the bridge starts ${Math.hypot(start[0] - x, start[1] - z).toFixed(1)} m from the door`);
  assert.ok(Math.abs(terrain.at(start[0], start[1]) + start[2] - s.st.y - s.L.hall.y) < 0.15, 'a step at the door');
});

test('the lines of the bridge in the file are those of the list of places, and the world has them as its own', () => {
  assert.deepEqual(LINK, site.links.map((line) => line.map((p) => [...p])));
  const mine = tiles.flatMap((t) => t.roads.filter((e) => e.own));
  assert.equal(mine.length, site.links.length);
  assert.ok(mine.every((e) => e.steel), 'the world would draw a second bridge');
  // Gentle slopes, but for the flight of steps, and no gaps: each line starts where the last one ends.
  site.links.forEach((line, k) => {
    if (k) assert.deepEqual(line[0], site.links[k - 1].at(-1), `line ${k} does not start where line ${k - 1} ends`);
    for (let i = 1; i < line.length; i++) {
      const run = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]), rise = Math.abs(line[i][2] - line[i - 1][2]);
      if (!line.steps) assert.ok(rise / run < 0.09, `line ${k}, piece ${i}: ${(rise / run * 100).toFixed(1)} % is steep for a ramp`);
      else assert.ok(rise / run > 0.2 && rise / run < 0.7, `the flight of steps is ${(rise / run * 100).toFixed(0)} % steep`);
    }
  });
  // The map's steps from the bank of the river end on the bridge, at its height (7.1 m above the ground there).
  const steps = tiles.flatMap((t) => t.roads.filter((e) => e.cls === ROAD.steps && e.lift && !e.own).map((e) => [t.ox + e.pts[e.n * 2 - 2], t.oz + e.pts[e.n * 2 - 1], e.lift[e.n - 1]]));
  const top = steps.filter(([x, z]) => Math.hypot(x + 4216.5, z - 4367.2) < 1);
  assert.ok(top.length && top.every(([, , h]) => Math.abs(h - 7.1) < 0.1), 'the steps of the map do not meet the bridge');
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

// Where is the floor of the bridge above a place of its line?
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

test('the piers of the bridge stand on its line, clear of roads, footpaths, houses and water', () => {
  assert.ok(PIERS.length >= 8);
  for (const [x, z] of PIERS) {
    const { d, up } = deckAt(x, z), near = around(x, z);
    assert.ok(d < 0.2, `a pier at ${x}, ${z} is ${d.toFixed(1)} m beside the bridge`);
    assert.ok(up > 3, `a pier at ${x}, ${z} holds a bridge only ${up.toFixed(1)} m high`);
    assert.ok(near.road > 0.3 && near.path > 0.3 && near.house > 0.5 && near.water > 0.5, `a pier at ${x}, ${z}: ${JSON.stringify(near)}`);
  }
  // At most 80 m between two of them, on the line. Over the wide roads in the middle there is no free place: how the real bridge is held up there is not known.
  const along = (x, z) => {
    let at = 0, best = Infinity, result = 0;
    for (const line of LINK) {
      for (let i = 1; i < line.length; i++) {
        const [a, c] = [line[i - 1], line[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), k = Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / (l * l))), d = Math.hypot(a[0] + (c[0] - a[0]) * k - x, a[1] + (c[1] - a[1]) * k - z);
        if (d < best) [best, result] = [d, at + l * k];
        at += l;
      }
    }
    return result;
  };
  const spots = PIERS.map(([x, z]) => along(x, z)).sort((p, q) => p - q);
  for (let i = 1; i < spots.length; i++) assert.ok(spots[i] - spots[i - 1] < 80, `${(spots[i] - spots[i - 1]).toFixed(0)} m between two piers`);
});

test('where the bridge crosses a mapped road, there is room for vehicles under its floor', () => {
  // The frame under the floor is 0.5 m deep: a floor 3.5 m over a road leaves 3 m, enough for vans. The real heights near KL Eco City are not known.
  for (const line of LINK) {
    for (let i = 1; i < line.length; i++) {
      for (let k = 0; k <= 8; k++) {
        const x = line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * k) / 8, z = line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * k) / 8, up = line[i - 1][2] + ((line[i][2] - line[i - 1][2]) * k) / 8;
        const near = around(x, z);
        if (near.road < 0) assert.ok(up >= 3.5, `the bridge is ${up.toFixed(1)} m over a road at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      }
    }
  }
});

// All corners drawn in one colour, as [along the platforms, up from the rails, across], in the metres of the station.
function painted(st, hex, part = 'outer') {
  const want = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], { tx, tz } = st.st, out = [];
  for (const { geometry: { attributes: { position: p, aPaint: c } } } of st[part].objects) {
    for (let i = 0; c && i < c.count; i++) {
      if (want.some((v, k) => c.array[i * c.itemSize + k] !== v)) continue;
      const x = p.getX(i), z = p.getZ(i);
      out.push([x * tx + z * tz, p.getY(i), z * tx - x * tz]);
    }
  }
  return out;
}

// The shared code hangs a poster on the back wall of each platform, 8.5 m apart from 5 m inside the ends: one hangs in the middle. A post of the
// roof once stood 7 cm in front of it and hid a third of it. The posts keep clear now, and two stand beside the middle one.
test('Abdullah Hukum: no post of the roof stands within 0.7 m of a poster on the back wall, and a post stands on each side of the middle one', () => {
  const k = s;
  // The middles of the groups of numbers that lie no more than gap apart.
  const groups = (list, gap) => {
    const us = [...list].sort((a, b) => a - b), out = [];
    for (let i = 0, from = 0; i < us.length; i++) {
      if (i === us.length - 1 || us[i + 1] - us[i] > gap) { out.push((us[from] + us[i]) / 2); from = i + 1; }
    }
    return out;
  };
  for (const side of [-1, 1]) {
    const back = (c) => c.filter(([, , v]) => v * side > 7.7 && v * side < 8.4);
    // A poster hangs on a dark panel 1.1 m wide, 1.2 m over the platform; a post of the roof is a blue box that stands on the platform.
    const posters = groups(back(painted(k, 0x2a2e33, 'inner')).filter(([, y]) => Math.abs(y - (FLOOR + 1.2)) < 0.01).map((c) => c[0]), 2);
    const posts = groups(back(painted(k, 0x2447a0, 'outer')).filter(([, y]) => Math.abs(y - FLOOR) < 0.01).map((c) => c[0]), 0.5);
    assert.ok(posters.length >= 4, `${posters.length} posters on side ${side}`);
    assert.ok(posts.length >= 8, `${posts.length} posts on side ${side}`);
    assert.ok(posters.some((u) => Math.abs(u) < 0.1), `side ${side}: a poster in the middle`);
    for (const p of posts) for (const q of posters) assert.ok(Math.abs(p - q) >= 0.7, `side ${side}: a post at ${p.toFixed(2)} stands ${Math.abs(p - q).toFixed(2)} m from the poster at ${q.toFixed(2)}`);
    assert.ok(posts.some((u) => u > 0 && u < 3.3) && posts.some((u) => u < 0 && u > -3.3), `side ${side}: a post on each side of the middle poster`);
  }
});
