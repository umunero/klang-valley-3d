// The stairs to the street of every raised station end where somebody can walk away: not on a road, not in a river, not behind a
// column, and no tree of the map stands in front of them. They do not close a footbridge. And nothing of the map stands in the doors
// of the stations below ground. Run: node --test tests/exits-clear.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { createCanvas } from '@napi-rs/canvas';
import { betterExits } from '../shared/exits.js';
import { TILE } from '../shared/geo.js';
import { AREA, ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { EXIT, RUN, toWorld } from '../shared/station.js';
import { siteOf } from '../shared/stations.js';
import { Network } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { plantTrees } from '../src/world/plants.js';
import { buildBuildings } from '../src/world/buildings.js';
import { buildRoads, columnSpots } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { decode } from '../src/world/tile.js';
import { indexWalls } from '../src/world/walls.js';
import { terrain } from './built.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const raw = JSON.parse(zlib.gunzipSync(data('transit.bin'))), network = new Network(raw);
const files = new Set(JSON.parse(data('ground.json')).files), tiles = new Map();
const strips = []; // where no tree may grow, as the stations ask for it: [x, z, x, z, width]
const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), under: new Map(), surface: { add() {} }, group: { add() {} } };
world.solids = new Solids(world);
const stations = new Stations(network, world, { keepClear: (...strip) => strips.push(strip) }, { plain: false, shadows: false, shells: 100, halls: 100 });
const raised = stations.list.filter((s) => s.kind !== 'under' && !s.st.sunken);

function tileAt(x, z) {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), key = `${tx}_${tz}`;
  if (!tiles.has(key)) {
    const file = fileOf(tx, tz, files), t = file && decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${file}.bin`), tx, tz))), tx, tz);
    if (t) Object.assign(t, { spots: columnSpots(t), bridges: t.roads.filter((e) => e.cls >= ROAD.plaza && e.lift && Math.max(...e.lift) < 2) });
    tiles.set(key, t);
  }
  return tiles.get(key);
}
const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};
// The distance to a line of points, and which part of it is closest.
function distance(p, x, z) {
  let best = [Infinity, 0, 0];
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - p[i - 2] - dx * t, z - p[i - 1] - dz * t);
    if (d < best[0]) best = [d, i / 2 - 1, t];
  }
  return best;
}
// What the ground is at a place in the world: 'water', 'road' for all but small service roads, or null.
function ground(x, z) {
  const t = tileAt(x, z), px = x - t?.ox, pz = z - t?.oz;
  if (!t) return null;
  if (t.areas.some((a) => a.kind === AREA.water && a.rings.reduce((c, r) => c !== inside(r, px, pz), false)) || t.rivers.some((r) => distance(r.pts, px, pz)[0] < r.width / 2)) return 'water';
  return t.roads.some((e) => {
    if (e.cls > ROAD.street) return false;
    const [d, i, q] = distance(e.pts, px, pz);
    return d < e.width / 2 && Math.abs(e.lift ? e.lift[i] + (e.lift[i + 1] - e.lift[i]) * q : 0) < 0.6;
  }) ? 'road' : null;
}
const code = (s) => Object.values(s.st.codes)[0];
const ways = raised.flatMap((s) => s.exits.map((e) => ({ s, e, c: Math.cos(e.out), q: Math.sin(e.out), name: `${code(s)} ${s.name} ${e.name}` })));

test('no stairs from a raised station end in water or on a road', () => {
  const bad = ways.flatMap(({ e, c, q, name }) => {
    const seen = [-1, 0, 1].flatMap((d) => [-1, 0, 1].map((w) => ground(e.sx + c * d - q * w, e.sz + q * d + c * w))).filter(Boolean);
    return seen.length >= 3 ? [`${name}: ${seen.length} of 9 points at its foot are ${seen[0]}`] : [];
  });
  assert.deepEqual(bad, []);
  assert.ok(ways.length > 280, 'all of them were looked at');
});

test('no column of a track stands in front of the stairs', () => {
  const bad = ways.filter(({ s }) => !siteOf(s.st)?.exits).flatMap(({ e, c, q, name }) => [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].flatMap(([dx, dz]) => {
    const t = tileAt(e.sx + dx, e.sz + dz), out = [];
    for (let i = 0; i < (t?.spots.length ?? 0); i += 3) {
      const x = t.spots[i] + t.ox - e.sx, z = t.spots[i + 1] + t.oz - e.sz, along = x * c + z * q;
      if (along > -1.6 && along < 3 && Math.abs(z * c - x * q) < EXIT / 2) out.push(`${name}: a column ${along.toFixed(1)} m in front`);
    }
    return out;
  }));
  assert.deepEqual([...new Set(bad)], []);
});

test('no stairs close a low footbridge', () => {
  // The walls at both sides of the stairs reach from 2.4 m below the steps to 1.1 m above them, and people from 0.45 to 1.75 m above the floor.
  const bad = ways.flatMap(({ e, c, q, name }) => {
    for (let a = 0; a <= e.shape.run; a += 0.4) for (const w of [-EXIT / 2, EXIT / 2]) {
      const x = e.sx - c * (a + 1.5) - q * w, z = e.sz - q * (a + 1.5) + c * w, t = tileAt(x, z), steps = a / RUN;
      for (const p of t?.bridges ?? []) {
        const [d, i, k] = distance(p.pts, x - t.ox, z - t.oz), floor = p.lift[i] + (p.lift[i + 1] - p.lift[i]) * k;
        if (d < p.width / 2 && floor > 0.15 && floor + 1.75 > steps - 2.4 && floor + 0.45 < steps + 1.1) return [`${name} on ${t.names[p.name] ?? 'a footbridge'}`];
      }
    }
    return [];
  });
  assert.deepEqual(bad, []);
});

test('no house stands in the way on the bridge from a raised station to its stairs, or on them', () => {
  const houses = new Map(); // of a tile: the outlines, and between which heights each house stands, as in buildings.js
  const of = (t) => {
    if (!houses.has(t)) {
      houses.set(t, t.buildings.map((b) => {
        const land = [...(b.whole ?? b.rings[0])].flatMap((x, i, r) => (i % 2 ? [] : [terrain.at(x + t.ox, r[i + 1] + t.oz)])), low = Math.min(...land), middle = (low + Math.max(...land)) / 2;
        return { b, bottom: b.from ?? (b.min <= 0 ? low : middle + b.min), top: b.to ?? middle + b.h };
      }));
    }
    return houses.get(t);
  };
  const bad = ways.flatMap(({ s: { st, L }, e: { shape: { start, corner, top, foot }, drop }, name }) => {
    const floor = st.y + L.hall.y, way = [[start, floor], [corner, floor], [top, floor], [foot, floor - drop]];
    for (let i = 1; i < way.length; i++) {
      const [[a, ya], [b, yb]] = [way[i - 1], way[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let l = 0; l <= long; l += 0.5) for (const w of [-1, 0, 1]) { // on the left, in the middle and on the right
        const k = l / (long || 1), side = (w * 0.9) / (long || 1), y = ya + (yb - ya) * k;
        const [x, z] = toWorld(st, a[0] + (b[0] - a[0]) * k - (b[1] - a[1]) * side, a[1] + (b[1] - a[1]) * k + (b[0] - a[0]) * side), t = tileAt(x, z);
        const house = t && of(t).find((h) => h.top > y + 0.3 && h.bottom < y + 2 && h.b.rings.reduce((c, r) => c !== inside(r, x - t.ox, z - t.oz), false));
        if (house) return [`${name}: a house ${house.b.h} m high, ${l.toFixed(0)} m along part ${i} of the way`];
      }
    }
    return [];
  });
  assert.deepEqual(bad, []);
});

test('no tree stands in front of the stairs, or so close to a raised station that it grows into it', () => {
  globalThis.document = { createElement: () => createCanvas(1024, 1024) };
  const planted = new Map(), CROWNS = [5.5, 4.1]; // half of the widest crown of each kind
  const trees = (x, z) => {
    const t = tileAt(x, z);
    if (!t) return [];
    if (!planted.has(t)) {
      const avoid = strips.flatMap(([ax, az, bx, bz, w]) => [ax - t.ox, az - t.oz, bx - t.ox, bz - t.oz, w, NaN, NaN]);
      planted.set(t, plantTrees({ ...t, beyond: { roads: [], buildings: [] } }, terrain, 2, 1, Float32Array.from(avoid)));
    }
    return planted.get(t);
  };
  for (const s of raised) {
    const t = tileAt(s.x, s.z), { L, st } = s;
    for (const [kind, rows] of trees(s.x, s.z).entries()) {
      for (let i = 0; i < rows.length; i += 6) {
        const x = rows[i] + t.ox, z = rows[i + 2] + t.oz, u = (x - s.x) * st.tx + (z - s.z) * st.tz, v = (z - s.z) * st.tx - (x - s.x) * st.tz;
        const crown = Math.min(CROWNS[kind] * Math.min(1, rows[i + 3]), 5.5);
        assert.ok(Math.abs(u) > L.hall.u || v < L.v0 - crown || v > L.v1 + crown, `${code(s)} ${s.name}: a tree ${v.toFixed(1)} m from the middle grows into the hall`);
        for (const e of s.exits) {
          const along = (x - e.sx) * Math.cos(e.out) + (z - e.sz) * Math.sin(e.out), beside = Math.abs((z - e.sz) * Math.cos(e.out) - (x - e.sx) * Math.sin(e.out));
          assert.ok(along < -1.5 || along > 6 || beside > EXIT / 2, `${code(s)} ${s.name} ${e.name}: a tree ${along.toFixed(1)} m in front of the stairs`);
        }
      }
    }
  }
});

test('nothing of the map stands in the door of a station below ground', () => {
  const doors = stations.list.filter((s) => s.kind === 'under').flatMap((s) => s.exits.map((e) => ({ e, name: `${code(s)} ${s.name} ${e.name}` })));
  const near = new Map(), solids = new Solids({ terrain, tiles: near });
  for (const { e } of doors) {
    for (const [dx, dz] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) {
      const t = tileAt(e.x + dx, e.z + dz), walls = [];
      if (!t || near.has(t)) continue;
      buildBuildings(t, terrain, 2, walls);
      buildRoads(t, terrain, 2, walls);
      near.set(t, { ox: t.ox, oz: t.oz, walls: indexWalls(walls) });
    }
  }
  // From 2 m in front of the door to the first step, on the left, in the middle and on the right, as wide as a person.
  const bad = doors.flatMap(({ e, name }) => ['left', 'middle', 'right'].flatMap((word, i) => {
    const side = (i - 1) * 0.9, c = Math.cos(e.a), q = Math.sin(e.a), at = (l) => [e.x + c * l - q * side, e.y + 0.6, e.z + q * l + c * side];
    return solids.sweep(...at(-6.5), ...at(-3), 0.3) < 1 ? [`${name}, ${word}`] : [];
  }));
  assert.deepEqual(bad, []);
  assert.ok(doors.length > 55, 'all of them were looked at');
});

test('the list of better places only has exits that are there, and every name fits on a board', () => {
  for (const st of raw.stations) {
    const better = betterExits(st);
    assert.equal(better.length, st.exits.length);
    assert.equal(new Set(better.map((e) => e.name)).size, better.length, `${st.name}: two exits with one letter`);
    if (better !== st.exits) assert.notDeepEqual(better, st.exits, st.name);
  }
  for (const st of network.stations) for (const e of st.exits) assert.match(e.name, /^[A-Z]\d?$/, `${st.name}: ${e.name}`);
});
