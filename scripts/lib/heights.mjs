// How high the buildings are: measured by Google from satellite pictures of the year 2023, for the whole Klang Valley ("Open Buildings 2.5D Temporal",
// see NOTICE.md). The files are pictures (GeoTIFF) with a dot every half metre, whose value is the height over the ground, 100 m at most. Each file also
// holds smaller copies of itself. Read is the one with a dot every 2 m: the heights are not finer than 4 m, and it is a small part of the bytes.

import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gunzipSync, gzip, inflate } from 'node:zlib';
import { REGIONS, TILE, xToLon, zToLat } from '../../shared/geo.js';

const FROM = 'https://storage.googleapis.com/open-buildings-temporal-data/v1/';
export const YEAR = 2023;
const LIST = `manifests/31_EPSG_32647_${YEAR}_06_30.json`; // all files of this year in UTM zone 47, with their places
const HEAD = 400e3; // bytes at the start of a file, in which its contents stand
const SMALLER = 4; // the copy that is read has a quarter of the dots along each side
const unpack = promisify(inflate), pack = promisify(gzip);

// ---------- from the world of the game to the metres of these pictures (UTM zone 47 north) ----------

const A = 6378137, F = 1 / 298.257223563, K = 0.9996, MERIDIAN = 99, EAST = 500000;
const n = F / (2 - F), RADIUS = (A / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64), E = Math.sqrt(F * (2 - F));
const BEND = [n / 2 - (2 / 3) * n ** 2 + (5 / 16) * n ** 3, (13 / 48) * n ** 2 - (3 / 5) * n ** 3, (61 / 240) * n ** 3];

export function toUtm(x, z) {
  const lat = (zToLat(z) * Math.PI) / 180, lon = ((xToLon(x) - MERIDIAN) * Math.PI) / 180, s = Math.sin(lat);
  const t = Math.sinh(Math.atanh(s) - E * Math.atanh(E * s)), a = Math.atan2(t, Math.cos(lon)), b = Math.atanh(Math.sin(lon) / Math.hypot(1, t));
  let east = b, north = a;
  BEND.forEach((k, i) => {
    const j = 2 * (i + 1);
    east += k * Math.cos(j * a) * Math.sinh(j * b);
    north += k * Math.sin(j * a) * Math.cosh(j * b);
  });
  return [EAST + K * RADIUS * east, K * RADIUS * north];
}

// ---------- reading a file ----------

async function get(url, from, to) {
  for (let tries = 4; ; tries--) {
    try {
      const res = await fetch(url, from === undefined ? {} : { headers: { Range: `bytes=${from}-${to - 1}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (tries < 2) throw new Error(`${url}: ${err.message}`);
    }
  }
}

// The copies of the picture in a file, by how many dots wide they are. A number of a tag stands in the tag, a list somewhere else.
function copies(head) {
  const out = new Map();
  for (let at = head.readUInt32LE(4); at; ) {
    const count = head.readUInt16LE(at), tag = {};
    for (let i = 0; i < count; i++) {
      const e = at + 2 + i * 12, short = head.readUInt16LE(e + 2) === 3, many = head.readUInt32LE(e + 4), size = short ? 2 : 4, place = many * size > 4 ? head.readUInt32LE(e + 8) : e + 8;
      if (short || head.readUInt16LE(e + 2) === 4) tag[head.readUInt16LE(e)] = Array.from({ length: many }, (_, k) => (short ? head.readUInt16LE(place + k * 2) : head.readUInt32LE(place + k * 4)));
    }
    out.set(tag[256][0], { wide: tag[256][0], high: tag[257][0], side: tag[322][0], at: tag[324], bytes: tag[325], packing: tag[259][0], predictor: tag[317]?.[0], layers: tag[277][0], apart: tag[284][0] === 2 });
    at = head.readUInt32LE(at + 2 + count * 12);
  }
  return out;
}

// The bytes of each line stand sorted (all first bytes of its numbers, then all second ones ...), each as the step from the one before.
function unsort(bytes, side, put) {
  const line = side * 4, one = Buffer.alloc(4);
  for (let y = 0; y < side; y++) {
    const from = y * line;
    for (let i = from + 1; i < from + line; i++) bytes[i] = (bytes[i] + bytes[i - 1]) & 255;
    for (let x = 0; x < side; x++) {
      for (let k = 0; k < 4; k++) one[k] = bytes[from + x + side * k];
      put(x, y, one.readFloatBE(0));
    }
  }
}

const LAYER = 1; // of three: how many buildings there are, how high they are, how sure it is that there is one
export const STEP = 0.5; // metres: the heights are kept as bytes, in such steps

async function readFile(url, dots) {
  const c = copies(await get(url, 0, HEAD)).get(dots);
  if (!c || c.packing !== 8 || c.predictor !== 3 || !c.apart) throw new Error(`${url}: not the kind of file that this can read`);
  const across = Math.ceil(c.wide / c.side), down = Math.ceil(c.high / c.side), first = across * down * LAYER, mine = Array.from({ length: across * down }, (_, i) => first + i);
  const from = Math.min(...mine.map((i) => c.at[i])), to = Math.max(...mine.map((i) => c.at[i] + c.bytes[i])), all = await get(url, from, to), out = new Uint8Array(c.wide * c.high);
  await Promise.all(mine.map(async (i, k) => {
    const x0 = (k % across) * c.side, y0 = Math.floor(k / across) * c.side, bytes = await unpack(all.subarray(c.at[i] - from, c.at[i] - from + c.bytes[i]));
    unsort(bytes, c.side, (x, y, h) => { if (x0 + x < c.wide && y0 + y < c.high && h > 0) out[(y0 + y) * c.wide + x0 + x] = Math.min(255, Math.round(h / STEP)); });
  }));
  return out;
}

// The pictures that show a part of the game: [{ uri, x0, y0, wide, high, dot }], the corner in the north-west in metres of UTM.
async function pictures() {
  const { tilesets, uriPrefix } = JSON.parse(await get(FROM + LIST)), folder = uriPrefix.replace(/^gs:\/\/[^/]+\/v1\//, '');
  const boxes = REGIONS.map((r) => {
    const c = [[r.tx0, r.tz0], [r.tx1 + 1, r.tz0], [r.tx0, r.tz1 + 1], [r.tx1 + 1, r.tz1 + 1]].map(([x, z]) => toUtm(x * TILE, z * TILE)), e = c.map((p) => p[0]), n = c.map((p) => p[1]);
    return [Math.min(...e), Math.min(...n), Math.max(...e), Math.max(...n)];
  });
  return tilesets.flatMap((s) => s.sources).map(({ uris: [uri], affineTransform: t, dimensions: d }) => ({
    uri: folder + uri, x0: t.translateX, y0: t.translateY, dot: t.scaleX * SMALLER, wide: d.width / SMALLER, high: d.height / SMALLER,
  })).filter((p) => boxes.some(([x0, y0, x1, y1]) => p.x0 < x1 && p.x0 + p.wide * p.dot > x0 && p.y0 > y0 && p.y0 - p.high * p.dot < y1));
}

// Downloads them into a folder (400 MB, packed there 100 MB). What is there already stays.
export async function fetchHeights(dir, say = () => {}) {
  await mkdir(dir, { recursive: true });
  const list = await pictures(), wait = list.map((p, i) => [p, new URL(`${i}.gz`, dir)]).filter(([, file]) => !existsSync(file));
  let done = list.length - wait.length;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let p; (p = wait.pop()); say(++done, list.length)) await writeFile(p[1], await pack(await readFile(FROM + p[0].uri, p[0].wide), { level: 6 }));
  }));
  await writeFile(new URL('list.json', dir), JSON.stringify(list));
  return list.length;
}

// The pictures do not lie quite where the map lies: everything stands 3.6 m too far west and 4.2 m too far north in them. Found by looking where the outlines
// of the map fit best, in each of 1,380 square kilometres: it is nearly the same everywhere.
const BESIDE = [-3.6, -4.2];

export class Heights {
  constructor(dir) {
    this.list = JSON.parse(readFileSync(new URL('list.json', dir))).map((p, i) => ({ ...p, bytes: gunzipSync(readFileSync(new URL(`${i}.gz`, dir))) }));
  }

  // The heights in a square of the world, n × n cells of `cell` metres from its north-west corner on, in steps of STEP. In so small a piece the
  // projection is as good as straight.
  square(x0, z0, n, cell, out = new Uint8Array(n * n)) {
    const x1 = x0 + BESIDE[0], z1 = z0 + BESIDE[1], o = toUtm(x1, z1), a = toUtm(x1 + 1000, z1), b = toUtm(x1, z1 + 1000), ax = (a[0] - o[0]) / 1000, ay = (a[1] - o[1]) / 1000, bx = (b[0] - o[0]) / 1000, by = (b[1] - o[1]) / 1000, side = n * cell;
    const corners = [[0, 0], [side, 0], [0, side], [side, side]].map(([u, v]) => [o[0] + u * ax + v * bx, o[1] + u * ay + v * by]), e = corners.map((c) => c[0]), north = corners.map((c) => c[1]);
    out.fill(0);
    for (const p of this.list) {
      if (Math.max(...e) < p.x0 || Math.min(...e) > p.x0 + p.wide * p.dot || Math.min(...north) > p.y0 || Math.max(...north) < p.y0 - p.high * p.dot) continue;
      for (let j = 0, k = 0; j < n; j++) {
        for (let i = 0; i < n; i++, k++) {
          const u = (i + 0.5) * cell, v = (j + 0.5) * cell, x = Math.floor((o[0] + u * ax + v * bx - p.x0) / p.dot), y = Math.floor((p.y0 - o[1] - u * ay - v * by) / p.dot);
          if (x >= 0 && y >= 0 && x < p.wide && y < p.high) out[k] = p.bytes[y * p.wide + x];
        }
      }
    }
    return out;
  }
}
