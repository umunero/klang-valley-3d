// Reads the OpenStreetMap extract (PBF format) and keeps only the part inside the game world.
// The first run takes a while and writes data/raw/region.cache. Later runs just read that.

import {
  closeSync, existsSync, fstatSync, openSync, readFileSync, readSync, statSync, writeFileSync,
} from 'node:fs';
import { deserialize, serialize } from 'node:v8';
import { inflateSync } from 'node:zlib';
import { LAT0, LON0, M_LAT, M_LON, REGIONS, TILE } from '../../shared/geo.js';

const RAW = new URL('../../data/raw/', import.meta.url);
const PBF = new URL('region.osm.pbf', RAW);
const CACHE = new URL('region.cache', RAW);
const MARGIN = 6000; // metres kept around the world so shapes crossing its edge stay whole

const KEEP = new Set(
  `building building:part height building:levels min_height building:min_level building:colour
  building:material roof:shape roof:levels roof:height roof:colour name name:en ref highway bridge
  tunnel layer lanes oneway width junction service access covered railway natural waterway water
  landuse leisure amenity aeroway man_made place tourism historic shop office religion sport
  public_transport type route colour from to network location level area indoor footway surface
  usage platforms station subway light_rail train monorail`.split(/\s+/),
);

const ROUTE_TYPES = new Set(['light_rail', 'subway', 'train', 'monorail']);

// ---------- protobuf cursor ----------

let b;
let p = 0;

function uv() {
  let c = b[p++];
  if (c < 128) return c;
  let r = c & 127;
  c = b[p++]; r |= (c & 127) << 7; if (c < 128) return r;
  c = b[p++]; r |= (c & 127) << 14; if (c < 128) return r;
  c = b[p++]; r |= (c & 127) << 21; if (c < 128) return r;
  let m = 268435456;
  do {
    c = b[p++];
    r += (c & 127) * m;
    m *= 128;
  } while (c >= 128);
  return r;
}

const sv = () => {
  const n = uv();
  return n % 2 ? -(n + 1) / 2 : n / 2;
};

function skip(wire) {
  if (wire === 0) uv();
  else if (wire === 2) {
    const l = uv();
    p += l;
  } else p += wire === 1 ? 8 : 4;
}

// ---------- growable typed arrays ----------

class Grow {
  constructor(Type, size = 1 << 20) {
    this.a = new Type(size);
    this.n = 0;
  }
  push(v) {
    if (this.n === this.a.length) {
      const next = new this.a.constructor(this.a.length * 2);
      next.set(this.a);
      this.a = next;
    }
    this.a[this.n++] = v;
  }
  done() {
    return this.a.slice(0, this.n);
  }
}

// Finds an id in a sorted array through a coarse index, so lookups touch only a few entries.
function idIndex(ids) {
  const shift = 4096;
  const table = new Int32Array(Math.floor(ids[ids.length - 1] / shift) + 2);
  let j = 0;
  for (let k = 0; k < table.length; k++) {
    while (j < ids.length && ids[j] < k * shift) j++;
    table[k] = j;
  }
  return (id) => {
    const k = Math.floor(id / shift);
    if (k + 1 >= table.length) return -1;
    let lo = table[k];
    let hi = table[k + 1] - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (ids[mid] === id) return mid;
      if (ids[mid] < id) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  };
}

function* blocks() {
  const fd = openSync(PBF, 'r');
  const size = fstatSync(fd).size;
  const head = Buffer.alloc(4);
  let pos = 0;
  while (pos < size) {
    readSync(fd, head, 0, 4, pos);
    const hl = head.readInt32BE(0);
    const hb = Buffer.alloc(hl);
    readSync(fd, hb, 0, hl, pos + 4);
    pos += 4 + hl;
    b = hb;
    p = 0;
    let type = '';
    let dataSize = 0;
    while (p < hl) {
      const t = uv();
      if (t >>> 3 === 1) {
        const l = uv();
        type = hb.toString('utf8', p, p + l);
        p += l;
      } else if (t >>> 3 === 3) dataSize = uv();
      else skip(t & 7);
    }
    const blob = Buffer.allocUnsafe(dataSize);
    readSync(fd, blob, 0, dataSize, pos);
    pos += dataSize;
    if (type !== 'OSMData') continue;
    b = blob;
    p = 0;
    let out = null;
    while (p < dataSize) {
      const t = uv();
      if (t >>> 3 === 1 || t >>> 3 === 3) {
        const l = uv();
        const part = blob.subarray(p, p + l);
        out = t >>> 3 === 1 ? part : inflateSync(part);
        p += l;
      } else skip(t & 7);
    }
    if (!out) throw new Error('This map extract uses a compression this script cannot read.');
    yield out;
  }
  closeSync(fd);
}

function extract() {
  const boxes = REGIONS.map((r) => ({
    w: Math.round((LON0 + (r.tx0 * TILE - MARGIN) / M_LON) * 1e7),
    e: Math.round((LON0 + ((r.tx1 + 1) * TILE + MARGIN) / M_LON) * 1e7),
    n: Math.round((LAT0 - (r.tz0 * TILE - MARGIN) / M_LAT) * 1e7),
    s: Math.round((LAT0 - ((r.tz1 + 1) * TILE + MARGIN) / M_LAT) * 1e7),
  }));

  const ids = new Grow(Float64Array);
  const xs = new Grow(Float32Array);
  const zs = new Grow(Float32Array);
  const nodes = [];
  const wayId = new Grow(Float64Array);
  const wayStart = new Grow(Uint32Array);
  const wayTag = new Grow(Int32Array);
  const refs = new Grow(Int32Array);
  const tagSets = [];
  const tagSeen = new Map();
  const rels = [];
  let findNode;
  let findWay;
  let tmp = new Float64Array(4096);

  const intern = (tags) => {
    const key = JSON.stringify(tags);
    if (key === '{}') return -1;
    let i = tagSeen.get(key);
    if (i === undefined) {
      i = tagSets.push(tags) - 1;
      tagSeen.set(key, i);
    }
    return i;
  };

  for (const block of blocks()) {
    b = block;
    p = 0;
    const strAt = [];
    const groups = [];
    let gran = 100;
    while (p < block.length) {
      const t = uv();
      const f = t >>> 3;
      if (f === 1) {
        const l = uv();
        const end = p + l;
        while (p < end) {
          uv();
          const sl = uv();
          strAt.push(p, p + sl);
          p += sl;
        }
      } else if (f === 2) {
        const l = uv();
        groups.push(p, p + l);
        p += l;
      } else if (f === 17) gran = uv();
      else skip(t & 7);
    }
    if (gran !== 100) throw new Error('Unexpected coordinate precision in the map extract.');
    const cache = [];
    const str = (i) => (cache[i] ??= block.toString('utf8', strAt[i * 2], strAt[i * 2 + 1]));
    const keep = new Uint8Array(strAt.length / 2);
    const wanted = (i) => (keep[i] ||= KEEP.has(str(i)) ? 1 : 2) === 1;

    const readTags = (kP, kE, vP) => {
      const tags = {};
      while (kP < kE) {
        p = kP;
        const k = uv();
        kP = p;
        p = vP;
        const v = uv();
        vP = p;
        if (wanted(k)) tags[str(k)] = str(v);
      }
      return tags;
    };

    for (let g = 0; g < groups.length; g += 2) {
      p = groups[g];
      const gEnd = groups[g + 1];
      while (p < gEnd) {
        const t = uv();
        const f = t >>> 3;
        const l = uv();
        const end = p + l;
        if (f === 2) {
          let idP = 0, idE = 0, laP = 0, loP = 0, kvP = 0, kvE = 0;
          while (p < end) {
            const ff = uv() >>> 3;
            const ll = uv();
            if (ff === 1) { idP = p; idE = p + ll; }
            else if (ff === 8) laP = p;
            else if (ff === 9) loP = p;
            else if (ff === 10) { kvP = p; kvE = p + ll; }
            p += ll;
          }
          let id = 0, la = 0, lo = 0;
          while (idP < idE) {
            p = idP; id += sv(); idP = p;
            p = laP; la += sv(); laP = p;
            p = loP; lo += sv(); loP = p;
            let inside = false;
            for (const r of boxes) if (lo > r.w && lo < r.e && la > r.s && la < r.n) inside = true;
            let tags = null;
            if (kvP < kvE) {
              p = kvP;
              for (;;) {
                const k = uv();
                if (k === 0) break;
                const v = uv();
                if (inside && wanted(k)) (tags ??= {})[str(k)] = str(v);
              }
              kvP = p;
            }
            if (inside) {
              if (tags) nodes.push({ i: ids.n, tags });
              ids.push(id);
              xs.push((lo / 1e7 - LON0) * M_LON);
              zs.push((LAT0 - la / 1e7) * M_LAT);
            }
          }
        } else if (f === 3) {
          findNode ??= idIndex((ids.a = ids.done()));
          let id = 0, kP = 0, kE = 0, vP = 0, rP = 0, rE = 0;
          while (p < end) {
            const tt = uv();
            const ff = tt >>> 3;
            if (ff === 1) { id = uv(); continue; }
            if ((tt & 7) !== 2) { skip(tt & 7); continue; }
            const ll = uv();
            if (ff === 2) { kP = p; kE = p + ll; }
            else if (ff === 3) vP = p;
            else if (ff === 8) { rP = p; rE = p + ll; }
            p += ll;
          }
          let n = 0;
          let ref = 0;
          p = rP;
          while (p < rE) {
            ref += sv();
            if (n === tmp.length) {
              const bigger = new Float64Array(n * 2);
              bigger.set(tmp);
              tmp = bigger;
            }
            tmp[n++] = ref;
          }
          let near = false;
          const step = n < 24 ? Math.max(1, n >> 1) : 8;
          for (let k = 0; k < n && !near; k += step) near = findNode(tmp[k]) >= 0;
          if (!near && n) near = findNode(tmp[n - 1]) >= 0;
          if (near) {
            wayId.push(id);
            wayStart.push(refs.n);
            wayTag.push(intern(readTags(kP, kE, vP)));
            for (let k = 0; k < n; k++) refs.push(findNode(tmp[k]));
          }
        } else if (f === 4) {
          findWay ??= idIndex((wayId.a = wayId.done()));
          let id = 0, kP = 0, kE = 0, vP = 0, roP = 0, mP = 0, mE = 0, tyP = 0;
          while (p < end) {
            const tt = uv();
            const ff = tt >>> 3;
            if (ff === 1) { id = uv(); continue; }
            if ((tt & 7) !== 2) { skip(tt & 7); continue; }
            const ll = uv();
            if (ff === 2) { kP = p; kE = p + ll; }
            else if (ff === 3) vP = p;
            else if (ff === 8) roP = p;
            else if (ff === 9) { mP = p; mE = p + ll; }
            else if (ff === 10) tyP = p;
            p += ll;
          }
          const tags = readTags(kP, kE, vP);
          const route = tags.type === 'route' && ROUTE_TYPES.has(tags.route);
          if (route || tags.type === 'multipolygon') {
            const members = [];
            let ref = 0;
            let any = false;
            while (mP < mE) {
              p = mP; ref += sv(); mP = p;
              p = roP; const role = uv(); roP = p;
              p = tyP; const ty = uv(); tyP = p;
              if (ty === 2) continue;
              const i = ty === 0 ? findNode(ref) : findWay(ref);
              if (i >= 0) any = true;
              members.push({ way: ty === 1, i, role: str(role) });
            }
            if (any) rels.push({ id, tags, members });
          }
        }
        p = end;
      }
    }
  }
  wayStart.push(refs.n);
  return {
    x: xs.done(), z: zs.done(), nodes, rels, tagSets,
    wayId: wayId.done(), wayStart: wayStart.done(), wayTag: wayTag.done(), refs: refs.done(),
  };
}

export function loadRegion() {
  const key = JSON.stringify([REGIONS, MARGIN, [...KEEP], [...ROUTE_TYPES], statSync(PBF).size]);
  if (existsSync(CACHE)) {
    const saved = deserialize(readFileSync(CACHE));
    if (saved.key === key) return saved;
  }
  const region = extract();
  region.key = key;
  writeFileSync(CACHE, serialize(region));
  return region;
}

const NONE = Object.freeze({});
export const wayTags = (r, w) => (r.wayTag[w] < 0 ? NONE : r.tagSets[r.wayTag[w]]);

// Node indexes of a way, skipping nodes outside the area we kept.
export function wayNodes(r, w) {
  const out = [];
  for (let k = r.wayStart[w]; k < r.wayStart[w + 1]; k++) if (r.refs[k] >= 0) out.push(r.refs[k]);
  return out;
}
