// Gives the buildings of the finished map files their real heights. The last but one step of npm run data:build.
//   npm run data:fetch -- heights    first, once: what satellites have measured
//   npm run data:heights
// Three things tell how high a building is, the first one counts most: published heights (scripts/heights/towers.json, lib/published.mjs); OpenStreetMap,
// which knows 6 of 100 buildings here (build-tiles.mjs marks those, KNOWN); and the satellites. How the measured heights are used: lib/measure.mjs, and
// lib/roofs.mjs for what the map calls a roof. Without all that the map can only guess from kind and size, and for thousands of towers that was wrong by more
// than 40 m.
// The satellites work once on the same map files, for this puts new towers into them. Afterwards the same command only puts the published heights in,
// as often as one likes: that is for new entries in towers.json. OUT=<folder> takes the files there instead of public/data.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { TILE, tileKey } from '../shared/geo.js';
import { ROAD, STYLE } from '../shared/kinds.js';
import { EXIT, RUN, exitShape, stationLayout, toWorld } from '../shared/station.js';
import { SITES, exitsOf } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { decode } from '../src/world/tile.js';
import { DRESSED } from './lib/fixed-heights.mjs';
import { Heights, YEAR } from './lib/heights.mjs';
import { readMap, writeMap } from './lib/mapfiles.mjs';
import { CELL, decide, look } from './lib/measure.mjs';
import { PUBLISHED, meant } from './lib/published.mjs';
import { dome, under, walls } from './lib/roofs.mjs';
import { Buckets, bounds, inRing, inRings } from './lib/shapes.mjs';
import { skylineOf } from './lib/skyline.mjs';

const RAW = new URL('../data/raw/heights/', import.meta.url);
const DATA = process.env.OUT ? new URL(`file:///${process.env.OUT}/`) : new URL('../public/data/', import.meta.url);
let clock = Date.now();
const lap = (label, info = '') => {
  console.log(`${label.padEnd(12)} ${((Date.now() - clock) / 1000).toFixed(1).padStart(5)}s  ${info}`);
  clock = Date.now();
};
const json = (name) => JSON.parse(gunzipSync(readFileSync(new URL(name, DATA))));

const grid = JSON.parse(readFileSync(new URL('ground.json', DATA)));
const stop = (why) => { console.error(why); process.exit(1); };
if (!grid.heights && !existsSync(new URL('list.json', RAW))) stop('The measured heights are missing: npm run data:fetch -- heights');

const heights = grid.heights ? null : new Heights(RAW), map = readMap(DATA), buckets = new Buckets(60);
let all = map.tiles.flatMap((t) => t.buildings);
for (const b of all) buckets.add(b, ...b.box);
const far = (list) => { // the towers that one sees from far away
  const sky = skylineOf(list);
  writeFileSync(new URL('skyline.bin', DATA), gzipSync(Buffer.from(JSON.stringify(sky)), { level: 9 }));
  return sky.length / 8;
};

// npm run data:heights -- 804,-165 only tells which buildings stand there, with the x and z that towers.json asks for.
if (process.argv[2]) {
  const [x, z] = process.argv[2].split(',').map(Number), name = (kind) => Object.keys(STYLE).find((k) => STYLE[k] === kind);
  for (const b of [...buckets.in(x - 40, z - 40, x + 40, z + 40)].sort((p, q) => Math.hypot(p.cx - x, p.cz - z) - Math.hypot(q.cx - x, q.cz - z)).slice(0, 12)) {
    console.log(`"x": ${b.cx.toFixed(1)}, "z": ${b.cz.toFixed(1)}, "kind": "${name(b.kind)}"  ${b.min ? `${b.min} to ` : ''}${b.h} m${b.known ? ', known' : ''}, ${Math.round(b.area)} m²`);
  }
  process.exit();
}

// ---------- published heights ----------

const towersOf = PUBLISHED.map((t) => [t, meant(t, buckets, grid.heights)]), lost = towersOf.filter(([, b]) => !b);
if (lost.length) stop(`The map has no building there:\n${lost.map(([t]) => `${t.name}, ${t.x}, ${t.z}`).join('\n')}`);
if (grid.heights) {
  const changed = [];
  for (const [t, b] of towersOf) {
    if (b.known && b.kind === t.kind && Math.abs(b.h - t.h) < 0.06) continue;
    console.log(`${t.name}: ${b.h} m become ${t.h} m, ${Math.round(b.area)} m²`);
    changed.push(Object.assign(b, { kind: t.kind, h: t.h, known: true, pitched: false }));
  }
  if (changed.length) writeMap(DATA, map, { changed });
  lap('published', `${PUBLISHED.length} towers, ${changed.length} of them are new or other than before${changed.length ? `, skyline with ${far(all)} towers` : ''}`);
  process.exit();
}
lap('files', `${heights.list.length} pictures with heights, ${all.length} buildings, ${all.filter((b) => b.known).length} with a height in the map, ${PUBLISHED.length} with a published one`);

// ---------- what must not change ----------

const packed = gunzipSync(readFileSync(new URL('ground.bin', DATA)));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols)), transit = json('transit.bin');
const before = new Map(all.map((b) => [b, [b.kind, b.known, b.h, b.min]]));
for (const [t, b] of towersOf) Object.assign(b, { h: t.h, known: true, told: t.kind });
const at = (x, z) => buckets.at(x, z).filter((b) => inRings(b.rings, x, z)), higher = (b, h) => (b.least = Math.max(b.least ?? 0, h));

const from = ({ rings: [r] }, x, z) => { // how far the middle of the corners is from a place
  for (let i = 0; i < r.length; i += 2) {
    x -= (r[i] * 2) / r.length;
    z -= (r[i + 1] * 2) / r.length;
  }
  return Math.hypot(x, z);
};
for (const [x, z, h] of DRESSED) for (const b of buckets.at(x, z)) if (Math.abs(b.h - h) < 0.06 && from(b, x, z) < 1.5) b.keep = true;
// Buildings that shared/stations.js mends
for (const { tall = [], style = [], hide = [], through = [], corners = [] } of SITES) {
  for (const [[x, z]] of corners) for (const b of buckets.in(x, z, x, z)) if (b.rings.some((r) => r.some((v, i) => i % 2 === 0 && Math.hypot(v - x, r[i + 1] - z) < 0.2))) b.keep = true;
  for (const [x, z, r] of [...tall, ...style, ...hide]) for (const b of buckets.in(x - r, z - r, x + r, z + r)) if (from(b, x, z) < r) b.keep = true;
  for (const [ax, az, bx, bz] of through) for (let k = 0; k <= 20; k++) for (const b of at(ax + ((bx - ax) * k) / 20, az + ((bz - az) * k) / 20)) b.keep = true;
}

// What runs over buildings: [x, z, how high they may be there]. As in clearBuildings() in lib/site.mjs, where low ones stay below tracks, raised stations
// and flyovers. beside: only low ones stay below it, for a tower can stand right beside a track, and roads lead into terminals and car parks.
const over = [], beside = [], into = [], ground = (x, z) => terrain.at(x, z);
const rect = (st, u0, v0, u1, v1, low) => {
  for (let u = Math.min(u0, u1); u <= Math.max(u0, u1); u += 1.5) for (let v = Math.min(v0, v1); v <= Math.max(v0, v1); v += 1.5) { const [x, z] = toWorld(st, u, v); over.push([x, z, low(x, z, u, v)]); }
};
const total = (list) => { let s = 0; return list.map((v) => (s += v) / 100); };
for (const t of transit.tracks) {
  const x = total(t.x), z = total(t.z), y = total(t.y);
  for (let i = 1; i < x.length; i++) {
    const l = Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]) || 1, nx = -(z[i] - z[i - 1]) / l, nz = (x[i] - x[i - 1]) / l;
    for (const s of [0, 0.5]) for (const v of [-3.8, -1.9, 0, 1.9, 3.8]) {
      const px = x[i - 1] + (x[i] - x[i - 1]) * s + nx * v, pz = z[i - 1] + (z[i] - z[i - 1]) * s + nz * v, up = y[i] - ground(px, pz);
      if (up > 3) (Math.abs(v) > 3 ? beside : over).push([px, pz, up - 1.6]);
      else if (up > -5) for (const b of at(px, pz)) if (b.kind === STYLE.canopy) b.keep = true; // a roof over the trains
    }
  }
}
for (const st of transit.stations) {
  if (st.kind === 'under') continue;
  const L = stationLayout(st), floor = st.y + L.hall.y, low = (x, z) => Math.max(3, Math.min(floor, st.y) - ground(x, z) - 1), w = EXIT / 2 + 0.4;
  rect(st, -L.long - 3, L.v0 - 1.2, L.long + 3, L.v1 + 1.2, low); // some towers stand right beside a platform
  if (st.kind !== 'high') continue;
  for (const e of exitsOf(st)) {
    const { start, corner, top, foot, step, gallery } = exitShape(L, e, floor - ground(st.x, st.z));
    rect(st, start[0] - w, start[1], corner[0] + w, corner[1], low);
    if (gallery) rect(st, gallery.u0, gallery.v - w, gallery.u1, gallery.v + w, low);
    const [dx, dz] = [Math.abs(step[1]) * w, Math.abs(step[0]) * w];
    rect(st, top[0] - dx, top[1] - dz, foot[0] + dx, foot[1] + dz, (x, z, u, v) => Math.max(3, floor - ground(x, z) - (Math.abs(u - top[0]) * Math.abs(step[0]) + Math.abs(v - top[1]) * Math.abs(step[1])) / RUN - 1));
  }
}
const roofs = new Buckets(60);
for (const b of all) if (b.kind === STYLE.canopy) roofs.add(b, ...b.box);
for (const t of map.tiles) {
  const { ox, oz, roads } = decode(structuredClone(t.data), t.tx, t.tz);
  for (const e of roads) {
    for (let i = 2; i < e.pts.length; i += 2) { // roofs over a way
      const [ax, az, bx, bz] = [e.pts[i - 2] + ox, e.pts[i - 1] + oz, e.pts[i] + ox, e.pts[i + 1] + oz], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3) || 1;
      for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; for (const b of roofs.at(x, z)) b.way ||= inRings(b.rings, x, z); }
    }
    if (!e.lift) continue;
    const walk = e.cls > ROAD.service;
    for (let k = 1; k < e.lift.length; k++) {
      const [ax, az, bx, bz] = [0, 1, 2, 3].map((i) => e.pts[k * 2 - 2 + i] + (i % 2 ? oz : ox)), l = Math.hypot(bx - ax, bz - az) || 1, n = Math.max(1, Math.ceil(l / 3));
      for (let i = 0; i <= n; i++) {
        const up = e.lift[k - 1] + ((e.lift[k] - e.lift[k - 1]) * i) / n, x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
        if (up < 2.5) continue;
        if (walk) into.push([x, z, up]);
        else for (const v of [-e.width / 2, 0, e.width / 2]) beside.push([x - ((bz - az) / l) * v, z + ((bx - ax) / l) * v, up - 2.2]);
      }
    }
  }
}
for (const [x, z, h] of over) for (const b of at(x, z)) b.most = Math.min(b.most ?? Infinity, h);
for (const [x, z, h] of beside) for (const b of at(x, z)) b.bridge = Math.min(b.bridge ?? Infinity, h);
// People walk into it on this floor, or over it. If it is a tower, the bridge leads into it in any case.
for (const [x, z, up] of into) for (const b of at(x, z)) if (b.h > up) higher(b, up + 3); else b.bridge = Math.min(b.bridge ?? Infinity, up - 0.6);
const lines = new Buckets(60);
for (const p of [...over, ...beside]) lines.add(p, p[0], p[1], p[0], p[1]);
const free = (ring) => ![...lines.in(...bounds(ring))].some(([x, z]) => inRing(ring, x, z)); // for new towers

// Parts of a tower that begin high up stand on the part below them.
for (const p of all) if (p.min >= 3 && p.kind !== STYLE.canopy) for (const b of at(p.cx, p.cz)) if (b !== p && !b.known && b.min < p.min && p.area > b.area * 0.3) higher(b, p.min);
lap('to keep', `${all.filter((b) => b.keep).length} buildings with fronts made by hand, ${all.filter((b) => b.most !== undefined).length} below tracks, ${all.filter((b) => b.bridge).length} below roads and footbridges, ${all.filter((b) => b.least).length} that carry something`);

// ---------- buildings that the map calls a roof ----------

const tiles = new Map(map.tiles.map((t) => [tileKey(t.tx, t.tz), t]));
// Around all that stands in a tile lies a square. What is in it, what of that is in the tile, and where it is
const squares = () => map.tiles.filter((t) => t.buildings.length).map((t) => {
  const [x0, z0] = [0, 1].map((i) => Math.floor(Math.min(...t.buildings.map((b) => b.box[i])) / 8 - 1) * 8);
  const n = Math.ceil((Math.max(...t.buildings.map((b) => b.box[2] - x0), ...t.buildings.map((b) => b.box[3] - z0)) + 12) / CELL), x1 = x0 + n * CELL, z1 = z0 + n * CELL, around = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of tiles.get(tileKey(t.tx + i, t.tz + j))?.buildings ?? []) if (b.box[0] < x1 && b.box[2] > x0 && b.box[1] < z1 && b.box[3] > z0) around.push(b);
  return [around, new Set(t.buildings), x0, z0, n];
});
for (const s of squares()) under(heights, ...s);
const { solid, lifted, gone, made } = walls(all.filter((b) => b.kind === STYLE.canopy && !b.keep && b.most === undefined && !b.bridge), buckets), left = new Set(gone);
for (const t of map.tiles) t.buildings = t.buildings.filter((b) => !left.has(b));
for (const b of made) b.tile.buildings.push(b);
all = map.tiles.flatMap((t) => t.buildings);
lap('roofs', `${left.size} were parts of ${made.length} buildings, ${solid.length} more are buildings, ${lifted.length} are higher now`);

// ---------- measure ----------

for (const s of squares()) look(heights, ...s, free);
for (const [t, b] of towersOf) if (b.known) b.kind = t.kind; // the others are towers on a lower part now
lap('measured', `${all.filter((b) => b.towers).length} buildings are towers on a lower part`);

decide([...all, ...all.flatMap((b) => b.towers ?? [])]);
for (const b of solid) if (b.dome) dome(b);
const towers = all.flatMap((b) => b.towers ?? []), changed = [];
for (const t of towers) if (!t.known) t.h = t.to;
for (const b of all) {
  if (b.to) b.h = b.to;
  const [kind, known, h, min] = before.get(b) ?? [];
  if (kind === undefined || (b.kind === kind && b.known === known && Math.abs(b.h - h) < 0.04 && b.min === min)) continue;
  if (b.h > 12 || b.kind !== STYLE.house) b.pitched = false;
  changed.push(b);
}
const off = changed.map((b) => Math.abs(b.h - before.get(b)[2]));
lap('decided', `${changed.length} buildings have another height now, ${[3, 10, 20, 40].map((m) => `${off.filter((v) => v > m).length} by more than ${m} m`).join(', ')}; ${towers.length} towers are new`);

const bytes = writeMap(DATA, map, { changed, gone: left, added: [...made, ...towers] }), count = far([...all, ...towers]);
writeFileSync(new URL('ground.json', DATA), JSON.stringify({ ...grid, heights: YEAR }));
lap('written', `${(bytes / 1e6).toFixed(1)} MB of map files, skyline with ${count} towers`);
