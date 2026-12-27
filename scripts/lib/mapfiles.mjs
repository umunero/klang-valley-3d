// The finished map files, read and written by the scripts that change something in them afterwards. The buildings come as a list with metres of the world.

import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { TILE } from '../../shared/geo.js';
import { KNOWN, PITCHED } from '../../shared/kinds.js';
import { joinTiles, tilesOf } from '../../shared/pack.js';
import { bounds, centroid, ringArea } from './shapes.mjs';

const dm = (v) => Math.round(v * 10);

// The buildings of a tile, one after the other. at: where each begins in its numbers.
export function* buildingsOf(tile) {
  const { tx, tz, data: { b } } = tile;
  for (let i = 0; i < b.length; ) {
    const at = i, rings = [];
    for (let k = b[(i += 4) - 1]; k > 0; k--) {
      const ring = new Float64Array(b[i++] * 2);
      let x = tx * TILE * 10, z = tz * TILE * 10;
      for (let p = 0; p < ring.length; p += 2) {
        ring[p] = (x += b[i++]) / 10;
        ring[p + 1] = (z += b[i++]) / 10;
      }
      rings.push(ring);
    }
    const [cx, cz] = centroid(rings[0]);
    yield { tile, at, size: i - at, kind: b[at] & 15, pitched: (b[at] & PITCHED) > 0, known: (b[at] & KNOWN) > 0, h: b[at + 1] / 10, min: b[at + 2] / 10, rings, area: Math.abs(ringArea(rings[0])), cx, cz, box: bounds(rings[0]) };
  }
}

export function readMap(dir) {
  const files = JSON.parse(readFileSync(new URL('ground.json', dir))).files.map((name) => ({
    name, tiles: tilesOf(new Uint8Array(readFileSync(new URL(`t/${name}.bin`, dir)))).map(({ tx, tz, bytes }) => ({ tx, tz, bytes, data: JSON.parse(gunzipSync(bytes)) })),
  }));
  const tiles = files.flatMap((f) => f.tiles);
  for (const t of tiles) t.buildings = [...buildingsOf(t)];
  return { files, tiles };
}

const codeOf = (b) => b.kind + (b.pitched ? PITCHED : 0) + (b.known ? KNOWN : 0);

// Changes kind, height and beginning of buildings, takes some away, and adds new ones at the end of their tile.
export function writeMap(dir, { files }, { changed, gone = [], added = [] }) {
  for (const b of changed) {
    b.tile.data.b[b.at] = codeOf(b);
    b.tile.data.b[b.at + 1] = dm(b.h);
    b.tile.data.b[b.at + 2] = dm(b.min);
    b.tile.changed = true;
  }
  for (const b of [...gone].sort((p, q) => q.at - p.at)) { // the last one first, so that the others stay where they are
    b.tile.data.b.splice(b.at, b.size);
    b.tile.changed = true;
  }
  for (const b of added) {
    const { tile } = b;
    tile.changed = true;
    tile.data.b.push(codeOf(b), dm(b.h), dm(b.min), b.rings.length);
    for (const ring of b.rings) {
      const steps = [];
      let px = 0, pz = 0;
      for (let i = 0; i < ring.length; i += 2) {
        const x = dm(ring[i] - tile.tx * TILE), z = dm(ring[i + 1] - tile.tz * TILE);
        steps.push(x - px, z - pz);
        px = x;
        pz = z;
      }
      tile.data.b.push(ring.length / 2, ...steps);
    }
  }
  let bytes = 0;
  for (const f of files) {
    if (!f.tiles.some((t) => t.changed)) continue;
    const all = joinTiles(f.tiles.map((t) => ({ ...t, bytes: t.changed ? gzipSync(Buffer.from(JSON.stringify(t.data)), { level: 7 }) : t.bytes })));
    writeFileSync(new URL(`t/${f.name}.bin`, dir), all);
    bytes += all.length;
  }
  return bytes;
}
