// Puts the heights that satellites saw (scripts/heights/heights.bin) and the published ones (scripts/heights/towers.json) into the finished map. Changes only the heights and looks of buildings:
// public/data/t/ and public/data/skyline.bin. Streets, stations and outlines stay. Running it twice changes nothing more.
//   npm run data:heights
//   npm run data:heights -- --list=buildings.jsonl     writes all buildings for scripts/heights/measure.py, changes nothing
//   npm run data:heights -- --pack=heights.json        packs what measure.py found into heights.bin

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { TILE } from '../shared/geo.js';
import { PITCHED, STYLE } from '../shared/kinds.js';
import { joinTiles, tilesOf } from '../shared/pack.js';
import { SITES } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { decode } from '../src/world/tile.js';
import { packList, readHeights } from './lib/heights.mjs';
import { Buckets, bounds, centroid, inRing, ringArea } from './lib/shapes.mjs';
import { skylineOf } from './lib/skyline.mjs';

const OUT = new URL('../public/data/', import.meta.url), NAMES = Object.fromEntries(Object.entries(STYLE).map(([name, n]) => [n, name]));
const options = Object.fromEntries(process.argv.slice(2).map((w) => w.replace(/^--/, '').split('=')));
const read = (name) => readFileSync(new URL(name, OUT)), open = (bytes) => JSON.parse(gunzipSync(bytes));

if (options.pack) {
  const list = JSON.parse(readFileSync(options.pack, 'utf8')), bytes = packList(list);
  writeFileSync(new URL('heights/heights.bin', import.meta.url), bytes);
  console.log(`${list.length} heights, ${(bytes.length / 1e3).toFixed(0)} KB`);
  process.exit(0);
}

// ---------- all tiles ----------

const files = readdirSync(new URL('t/', OUT)).map((name) => ({ name, tiles: tilesOf(new Uint8Array(read(`t/${name}`))).map((t) => ({ ...t, data: open(t.bytes) })) }));

// Every building of a tile, with the place of its numbers in the tile. The points are metres in the world.
function* buildingsOf({ tx, tz, data: { b } }) {
  for (let i = 0; i < b.length; ) {
    const at = i, code = b[i++], h = b[i++] / 10, min = b[i++] / 10, rings = [];
    for (let left = b[i++]; left > 0; left--) {
      const ring = [];
      let x = tx * TILE * 10, z = tz * TILE * 10;
      for (let n = b[i++]; n > 0; n--) ring.push((x += b[i++]) / 10, (z += b[i++]) / 10);
      rings.push(ring);
    }
    const [cx, cz] = centroid(rings[0]);
    yield { at, kind: NAMES[code & 15], pitched: (code & PITCHED) > 0, h, min, rings, cx, cz };
  }
}

if (options.list) {
  const out = [], before = readHeights();
  for (const { tiles } of files) for (const t of tiles) for (const b of buildingsOf(t)) out.push(JSON.stringify({ x: b.cx, z: b.cz, kind: b.kind, h: b.h, min: b.min, listed: before.at(b.cx, b.cz) > 0, rings: b.rings }));
  writeFileSync(options.list, out.join('\n'));
  console.log(`${out.length} buildings in ${options.list}`);
  process.exit(0);
}

// ---------- what a building must not grow into ----------

const grid = JSON.parse(read('ground.json')), packed = gunzipSync(read('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(open(read('transit.bin')));
const decks = new Buckets(40); // [x, z, metres over the ground, half the width]
const STEP = 3;
const deck = (ax, az, ah, bx, bz, bh, half) => {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STEP));
  for (let k = 0; k <= n; k++) {
    const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = ah + (bh - ah) * t;
    if (h > 2) decks.add([x, z, h, half], x - half, z - half, x + half, z + half);
  }
};
for (const { x, y, z } of network.paths) {
  const over = (i) => y[i] - terrain.at(x[i], z[i]);
  for (let i = 1; i < x.length; i++) deck(x[i - 1], z[i - 1], over(i - 1), x[i], z[i], over(i), 4);
}
const HALL = 14; // metres to each side of a raised station where its hall, its roof and its stairs are
for (const st of network.stations) {
  if (st.kind === 'under') continue;
  const long = st.platform / 2 + 6, h = Math.max(2.1, st.y - terrain.at(st.x, st.z) - 5);
  deck(st.x - st.tx * long, st.z - st.tz * long, h, st.x + st.tx * long, st.z + st.tz * long, h, HALL);
}
for (const { tiles } of files) {
  for (const { tx, tz, data } of tiles) {
    const { roads, ox, oz } = decode(structuredClone(data), tx, tz);
    for (const { pts, lift, width } of roads) {
      if (!lift) continue;
      for (let i = 1; i < lift.length; i++) deck(pts[i * 2 - 2] + ox, pts[i * 2 - 1] + oz, lift[i - 1], pts[i * 2] + ox, pts[i * 2 + 1] + oz, lift[i], width / 2 + 0.5);
    }
  }
}

// How far a place is from the edge of a ring.
function toEdge(r, x, z) {
  let best = Infinity;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const dx = r[i] - r[j], dz = r[i + 1] - r[j + 1], t = Math.max(0, Math.min(1, ((x - r[j]) * dx + (z - r[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(r[j] + dx * t - x, r[j + 1] + dz * t - z));
  }
  return best;
}

// Below a track or a bridge a house stays below it, and a house that a bridge leads into stays high enough for its door.
function besideDecks(b, wish) {
  const [ring] = b.rings;
  let h = wish;
  for (const [x, z, high, half] of decks.in(...bounds(ring))) {
    if (h > high - 1.6 === b.h > high - 1.6) continue;
    if (!inRing(ring, x, z) && toEdge(ring, x, z) > half) continue;
    h = b.h > high - 1.6 ? Math.max(h, Math.min(b.h, high + 4.5)) : b.h;
  }
  return h;
}

// Around the stations that were built after photos some buildings were measured there or changed by hand (shared/stations.js). Those keep what they have.
// The others get their height like everywhere since 28 December 2026, the owner said so.
const byHand = SITES.flatMap((s) => [...(s.tall ?? []), ...(s.style ?? []), ...(s.hide ?? [])]), corners = SITES.flatMap((s) => s.corners ?? []), ways = SITES.flatMap((s) => s.through ?? []);
const settled = ([ring], h) => {
  let x = 0, z = 0;
  for (let i = 0; i < ring.length; i += 2) {
    x += (ring[i] * 2) / ring.length;
    z += (ring[i + 1] * 2) / ring.length;
    if (corners.some(([[px, pz]]) => Math.hypot(ring[i] - px, ring[i + 1] - pz) < 0.2)) return true;
  }
  if (byHand.some(([px, pz, r]) => Math.hypot(px - x, pz - z) < r)) return true;
  // A way on foot leads through it: its roof has to stay over that way.
  return ways.some(([ax, az, bx, bz, , , roof]) => [0, 0.25, 0.5, 0.75, 1].some((k) => {
    const px = ax + (bx - ax) * k, pz = az + (bz - az) * k;
    return inRing(ring, px, pz) && terrain.at(px, pz) + h < roof + 1;
  }));
};

// ---------- the new heights ----------

const heights = readHeights(), count = { changed: 0, higher: 0, lower: 0, settled: 0, held: 0 }, all = [];
for (const file of files) {
  let touched = false;
  for (const t of file.tiles) {
    let same = true;
    for (const b of buildingsOf(t)) {
      const right = b.min ? null : heights.look(b.kind, b.cx, b.cz);
      if (right) {
        if (settled(b.rings, right.h)) count.settled++;
        else {
          const h = besideDecks(b, right.h);
          if (h !== right.h) count.held++;
          const kind = h === right.h ? right.kind : b.kind, code = STYLE[kind] + (b.pitched && kind === 'house' ? PITCHED : 0), high = Math.round(h * 10);
          if (t.data.b[b.at] !== code || t.data.b[b.at + 1] !== high) {
            count.changed++;
            if (options.show) console.log([b.cx.toFixed(1), b.cz.toFixed(1), b.kind, b.h, kind, h.toFixed(1), Math.abs(ringArea(b.rings[0])).toFixed(0)].join(' '));
            count[h > b.h ? 'higher' : 'lower']++;
            t.data.b[b.at] = code;
            t.data.b[b.at + 1] = high;
            same = false;
          }
          Object.assign(b, { h: high / 10, kind });
        }
      }
      all.push({ rings: b.rings, area: Math.abs(ringArea(b.rings[0])), h: b.h, min: b.min, kind: STYLE[b.kind] });
    }
    if (same) continue;
    t.bytes = gzipSync(JSON.stringify(t.data), { level: 7 });
    touched = true;
  }
  if (touched && !options.show) writeFileSync(new URL(`t/${file.name}`, OUT), joinTiles(file.tiles));
}
if (count.changed && !options.show) writeFileSync(new URL('skyline.bin', OUT), gzipSync(JSON.stringify(skylineOf(all)), { level: 9 }));
console.log(`${heights.size} heights and ${heights.towers.length} published towers in the lists, ${count.changed} buildings changed (${count.higher} higher, ${count.lower} lower), ${count.held} held by a track or a bridge, ${count.settled} at stations stay as they were set by hand.`);
