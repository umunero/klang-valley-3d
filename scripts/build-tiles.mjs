// Turns the raw map data into the small files the game loads (public/data/).
//   npm run data:build

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gunzipSync, gzip } from 'node:zlib';
import { AISLE, AREA, BRIDGE, COVERED, LINK, ONEWAY, PITCHED, PLACES, ZEBRA } from '../shared/kinds.js';
import { REGIONS, TILE, WORLD, inWorld, tileKey } from '../shared/geo.js';
import { LANDMARKS } from '../shared/landmarks.js';
import { joinTiles, shareOut } from '../shared/pack.js';
import { Terrain, packHeights, unpackHeights } from '../shared/terrain.js';
import { collectAreas, collectPlaces } from './lib/areas.mjs';
import { collectBuildings } from './lib/buildings.mjs';
import { loadRegion } from './lib/osm.mjs';
import { DRIVE, buildRoads } from './lib/roads.mjs';
import { bounds, clean, clipRing, ringArea } from './lib/shapes.mjs';
import { settle } from './lib/settle.mjs';
import { Site, clearBuildings, clearPaths, levelGround, pairTracks, placeColumns, placeExits, shapeTerrain, stationColumns, trenches } from './lib/site.mjs';
import { buildTransit } from './lib/transit.mjs';

const RAW = new URL('../data/raw/', import.meta.url);
const OUT = process.env.OUT ? new URL(`file:///${process.env.OUT}/`) : new URL('../public/data/', import.meta.url);
const pack = promisify(gzip);
let clock = Date.now();
const lap = (label, info = '') => {
  console.log(`${label.padEnd(12)} ${((Date.now() - clock) / 1000).toFixed(1).padStart(5)}s  ${info}`);
  clock = Date.now();
};

// ---------- read ----------

const region = loadRegion();
const grid = JSON.parse(readFileSync(new URL('ground.json', RAW)));
const bytes = gunzipSync(readFileSync(new URL('ground.bin', RAW)));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2), grid.cols));
lap('map data');

levelGround(terrain, LANDMARKS);
const { areas, rivers } = collectAreas(region);
lap('land', `${areas.length} areas, ${rivers.length} rivers and drains`);
const transit = buildTransit(region, terrain);
pairTracks(transit.tracks);
shapeTerrain(terrain, transit.tracks, areas);
lap('trains', `${transit.stations.length} stations`);
const roads = buildRoads(region, transit.tracks.map((t) => t.x.map((x, i) => [x, t.z[i], t.y[i] - terrain.at(x, t.z[i])])));
lap('roads', `${roads.ways.length} roads and paths`);
const { list: all, known } = collectBuildings(region);
const covered = (b) => LANDMARKS.some((l) => (l.clear ?? []).some(([x, z, r]) => Math.hypot(b.cx - x, b.cz - z) < r));
const kept = all.filter((b) => !covered(b));
lap('buildings', `${all.length} buildings, ${known} with a recorded height, ${all.length - kept.length} replaced by landmarks`);

// ---------- fit together ----------

const site = new Site({ region, terrain, transit, roads, buildings: kept, areas });
site.clearStations();
lap('lookups');
for (const st of transit.stations) st.exits = placeExits(site, st);
const forced = transit.stations.filter((s) => s.exits.some((e) => e.forced) || !s.exits.length);
lap('exits', `${transit.stations.reduce((n, s) => n + s.exits.length, 0)} exits; no free spot at: ${forced.map((s) => s.name).join(', ') || 'none'}`);
const { list: buildings, stats } = clearBuildings(site, kept, roads, terrain);
lap('clearing', JSON.stringify(stats));
lap('paths', `${clearPaths(site, roads)} footbridges cut where they ran through stations`);
const columns = placeColumns(site, roads, terrain);
for (const st of transit.stations) st.columns = stationColumns(site, st);
const holes = trenches(transit.tracks, terrain, transit.stations);
lap('columns', `${columns.length} columns, ${holes.length} tunnel mouths`);
const places = collectPlaces(region, areas, buildings);
lap('places', `${places.length} names`);

// ---------- sort into tiles ----------

const tiles = new Map();
const tileAt = (tx, tz) => {
  if (!inWorld(tx, tz)) return null;
  const k = tileKey(tx, tz);
  return tiles.get(k) ?? tiles.set(k, { tx, tz, b: [], r: [], n: [], a: [], w: [], t: [], c: [], p: [], names: new Map() }).get(k);
};
const tileOf = (x, z) => tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
// Every square gets a file, also where nothing is mapped.
for (const r of REGIONS) for (let tz = r.tz0; tz <= r.tz1; tz++) for (let tx = r.tx0; tx <= r.tx1; tx++) tileAt(tx, tz);
const nameId = (t, name) => {
  if (!name) return -1;
  if (!t.names.has(name)) {
    t.names.set(name, t.n.length);
    t.n.push(name);
  }
  return t.names.get(name);
};
const dm = (v) => Math.round(v * 10);

// Points relative to the tile corner in decimetres: the first one whole, the others as steps.
function putPoints(out, pts, t) {
  let px = 0, pz = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const x = dm(pts[i] - t.tx * TILE), z = dm(pts[i + 1] - t.tz * TILE);
    out.push(x - px, z - pz);
    px = x;
    pz = z;
  }
}

for (const b of buildings) {
  const t = tileOf(b.cx, b.cz);
  if (!t) continue;
  t.b.push(b.kind + (b.pitched ? PITCHED : 0), dm(b.h), dm(b.min), b.rings.length);
  for (const r of b.rings) {
    t.b.push(r.length / 2);
    putPoints(t.b, ringArea(r) > 0 === (r === b.rings[0]) ? r : flip(r), t);
  }
}
function flip(r) {
  const out = [];
  for (let i = r.length - 2; i >= 0; i -= 2) out.push(r[i], r[i + 1]);
  return out;
}

const ids = new Map(); // small numbers for road junctions
const nodeId = (i) => ids.get(i) ?? ids.set(i, ids.size).get(i);
for (const [key, list] of roads.tiles) {
  const [tx, tz] = key.split('_').map(Number);
  const t = tileAt(tx, tz);
  for (const e of list) {
    const flags = (e.link ? LINK : 0) | (e.one ? ONEWAY : 0) | (e.under ? COVERED : 0) | (e.zebra ? ZEBRA : 0) | (e.aisle ? AISLE : 0) | (e.level ? BRIDGE : 0);
    const back = e.one === -1;
    const pts = back ? [...e.pts].reverse() : e.pts;
    const [a, c, ta, tb] = back ? [e.b, e.a, e.tb, e.ta] : [e.a, e.b, e.ta, e.tb];
    const lift = pts.some((p) => p[2] > 0.05);
    const drive = e.cls <= DRIVE;
    t.r.push(e.cls, flags + (lift ? 64 : 0), nameId(t, e.name), dm(e.width), e.lanes, drive ? nodeId(a) : -1, drive ? nodeId(c) : -1, dm(ta), dm(tb), pts.length);
    putPoints(t.r, pts.flatMap((p) => [p[0], p[1]]), t);
    if (lift) {
      let prev = 0;
      for (const p of pts) {
        const h = dm(p[2]);
        t.r.push(h - prev);
        prev = h;
      }
    }
  }
}

function spread(box, fn) {
  for (let tx = Math.floor(box[0] / TILE); tx <= Math.floor(box[2] / TILE); tx++) {
    for (let tz = Math.floor(box[1] / TILE); tz <= Math.floor(box[3] / TILE); tz++) {
      const t = tileAt(tx, tz);
      if (t) fn(t, tx * TILE, tz * TILE);
    }
  }
}
areas.sort((a, b) => a.kind - b.kind || b.area - a.area);
const cutTo = (rings, x, z, pad) => rings.map((r) => clipRing(r, x - pad, z - pad, x + TILE + pad, z + TILE + pad)).filter(Boolean).map((r) => clean(r, 0.5)).filter((r) => r.length >= 6);
for (const a of areas) {
  spread(bounds(a.rings[0]), (t, x, z) => {
    const rings = cutTo(a.rings, x, z, 4);
    if (!rings.length) return;
    t.a.push(a.kind, rings.length);
    for (const r of rings) {
      t.a.push(r.length / 2);
      putPoints(t.a, r, t);
    }
  });
}
for (const r of holes) {
  spread(bounds(r), (t, x, z) => {
    for (const q of cutTo([r], x, z, 4)) {
      t.a.push(99, 1, q.length / 2);
      putPoints(t.a, q, t);
    }
  });
}
for (const r of rivers) {
  // A river is stored in every tile it touches, as runs of points.
  const runs = new Map();
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
    const pad = r.width;
    spread([Math.min(ax, bx) - pad, Math.min(az, bz) - pad, Math.max(ax, bx) + pad, Math.max(az, bz) + pad], (t) => {
      const run = runs.get(t);
      if (run?.end === i - 1) {
        run.pts.push(bx, bz);
        run.end = i;
      } else {
        if (run) putRiver(t, r.width, run.pts);
        runs.set(t, { pts: [ax, az, bx, bz], end: i });
      }
    });
  }
  for (const [t, run] of runs) putRiver(t, r.width, run.pts);
}
function putRiver(t, width, pts) {
  t.w.push(dm(width), pts.length / 2);
  putPoints(t.w, pts, t);
}
for (const { i, tags } of region.nodes) {
  if (tags.natural !== 'tree') continue;
  const t = tileOf(region.x[i], region.z[i]);
  if (t) t.t.push(dm(region.x[i] - t.tx * TILE), dm(region.z[i] - t.tz * TILE));
}
for (const [x, z, h, angle, width, legs] of columns) {
  const t = tileOf(x, z);
  if (t) t.c.push(dm(x - t.tx * TILE), dm(z - t.tz * TILE), dm(h), Math.round(angle * 100), dm(width), dm(legs));
}
for (const p of places) {
  const t = tileOf(p.x, p.z);
  if (t && !p.kind.startsWith('place')) t.p.push(PLACES.indexOf(p.kind), nameId(t, p.name), dm(p.x - t.tx * TILE), dm(p.z - t.tz * TILE));
}
lap('sorting', `${tiles.size} tiles`);

// ---------- write ----------

const dir = new URL('t/', OUT);
mkdirSync(dir, { recursive: true });
const old = new Set(readdirSync(dir));
let total = 0;
let largest = ['', 0];
async function save(name, data, level = 9) {
  const buf = await pack(Buffer.from(JSON.stringify(data)), { level });
  await writeFile(new URL(name, OUT), buf);
  total += buf.length;
  return buf.length;
}
const queue = [...tiles.values()], packed = [];
await Promise.all(
  Array.from({ length: 12 }, async () => {
    while (queue.length) {
      const { tx, tz, names, ...data } = queue.pop();
      packed.push({ tx, tz, bytes: await pack(Buffer.from(JSON.stringify(data)), { level: 7 }) });
    }
  }),
);
const files = shareOut(packed);
grid.files = [...files.keys()].sort();
for (const [key, group] of files) {
  const name = `${key}.bin`, bytes = joinTiles(group);
  writeFileSync(new URL(name, dir), bytes);
  total += bytes.length;
  if (bytes.length > largest[1]) largest = [name, bytes.length];
  old.delete(name);
}
for (const name of old) rmSync(new URL(name, dir)); // tiles from an earlier run that no longer exist
lap('tiles', `${files.size} files, ${(total / 1e6).toFixed(1)} MB, largest ${largest[0]} ${(largest[1] / 1e3).toFixed(0)} KB`);

// Train lines: centimetre steps along each track and route.
const steps = (a, k = 100) => {
  let prev = 0;
  return a.map((v) => {
    const q = Math.round(v * k);
    const d = q - prev;
    prev = q;
    return d;
  });
};
const line = (p) => ({ x: steps(p.x), z: steps(p.z), y: steps(p.y) });
const r2 = (v) => Math.round(v * 100) / 100;
const size = await save('transit.bin', settle({
  lines: transit.lines.map(({ dirs, ...l }) => l),
  paths: transit.paths.map((p) => ({ l: p.line, d: p.dir, ...line(p), deep: ranges(p.off) })),
  tracks: transit.tracks.flatMap((t) =>
    t.own.map(([a, b]) => {
      const cut = (k) => t[k].slice(a, b + 1);
      return { l: t.line, d: t.dir, ...line({ x: cut('x'), z: cut('z'), y: cut('y') }), nb: steps(cut('nb'), 10), deep: ranges(cut('off')) };
    }),
  ),
  switches: transit.switches.map((p) => ({ l: p.line, ...line(p) })),
  stations: transit.stations.map((s) => ({
    name: s.name, codes: s.codes, kind: s.kind, sunken: s.sunken || undefined, hub: s.hub, end: s.end, island: s.island, single: s.single, stacked: s.stacked,
    x: r2(s.x), z: r2(s.z), y: r2(s.y), ys: s.ys.map(r2), tx: Math.round(s.tx * 1e5) / 1e5, tz: Math.round(s.tz * 1e5) / 1e5,
    gap: r2(s.gap), width: s.width, platform: s.platform, lanes: s.lanes.map((l) => l.map(r2)),
    stops: s.stops.map((v) => ({ l: v.l, d: v.d, s: r2(v.s), side: v.side, track: v.track, edge: v.edge })),
    exits: s.exits.map((e) => ({ ...e, x: e.x && r2(e.x), z: e.z && r2(e.z), a: e.a && r2(e.a) })),
    columns: s.columns.map(([u, v]) => [r2(u), r2(v)]),
  })),
}));
// Stretches of a track that are in a tunnel, as [from, to] point numbers.
function ranges(off) {
  const out = [];
  for (let i = 0; i < off.length; i++) {
    if (off[i] > -5) continue;
    if (out.length && out[out.length - 1][1] === i - 1) out[out.length - 1][1] = i;
    else out.push([i, i]);
  }
  return out;
}

// Tall buildings that stay visible from far away, as simple boxes.
const skyline = [];
for (const b of buildings) {
  if (b.h < 40 || b.area < 60 || !tileOf(b.cx, b.cz)) continue;
  const r = b.rings[0];
  let best = [Infinity];
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const a = Math.atan2(r[i + 1] - r[j + 1], r[i] - r[j]);
    const c = Math.cos(a), s = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let k = 0; k < r.length; k += 2) {
      const u = r[k] * c + r[k + 1] * s, v = -r[k] * s + r[k + 1] * c;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const size = (u1 - u0) * (v1 - v0);
    if (size < best[0]) best = [size, u1 - u0, v1 - v0, a, ((u0 + u1) / 2) * c - ((v0 + v1) / 2) * s, ((u0 + u1) / 2) * s + ((v0 + v1) / 2) * c];
  }
  const [box, w, d, a, x, z] = best;
  const fill = Math.sqrt(Math.min(1, b.area / box)); // slimmer than the box when the shape is not a plain block
  skyline.push(Math.round(x), Math.round(z), dm(w * fill), dm(d * fill), Math.round(a * 100), Math.round(b.h), Math.round(b.min), b.kind);
}
const sky = await save('skyline.bin', skyline);
const spots = places.filter((p) => tileOf(p.x, p.z));
const names = await save('places.bin', {
  kinds: PLACES,
  n: spots.map((p) => p.name),
  k: spots.map((p) => PLACES.indexOf(p.kind)),
  x: spots.map((p) => Math.round(p.x)),
  z: spots.map((p) => Math.round(p.z)),
});
writeFileSync(new URL('ground.bin', OUT), await pack(Buffer.from(packHeights(terrain.h, grid.cols).buffer), { level: 9 }));
writeFileSync(new URL('ground.json', OUT), JSON.stringify(grid));
lap('the rest', `trains ${(size / 1e3).toFixed(0)} KB, skyline ${skyline.length / 8} towers ${(sky / 1e3).toFixed(0)} KB, places ${spots.length} ${(names / 1e3).toFixed(0)} KB`);
console.log(`world: ${WORLD.x0 / 1000}..${WORLD.x1 / 1000} km east, ${WORLD.z0 / 1000}..${WORLD.z1 / 1000} km south`);
