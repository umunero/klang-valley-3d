// Builds the ground height grid (data/raw/ground.*) from the elevation tiles in data/raw/dem/.
// build-tiles.mjs then levels it beside the train tracks and lakes and writes the final version.
// The source records the tops of buildings and trees, so places covered by big buildings are
// mostly ignored and filled in from the open ground around them.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { LAT0, LON0, M_LAT, M_LON, WORLD, xToLon, zToLat } from '../shared/geo.js';
import { packHeights } from '../shared/terrain.js';
import { loadRegion, wayNodes, wayTags } from './lib/osm.mjs';
import { ringArea, toRing } from './lib/shapes.mjs';

const DEM = new URL('../data/raw/dem/', import.meta.url);
const OUT = process.env.OUT ? new URL(`file:///${process.env.OUT}/`) : new URL('../data/raw/', import.meta.url);
const STEP = 62.5;
const PX = 256;

const files = readdirSync(DEM).filter((f) => f.endsWith('.png'));
const keys = files.map((f) => f.match(/\d+/g).map(Number));
const tx0 = Math.min(...keys.map((k) => k[0]));
const ty0 = Math.min(...keys.map((k) => k[1]));
const W = (Math.max(...keys.map((k) => k[0])) - tx0 + 1) * PX;
const H = (Math.max(...keys.map((k) => k[1])) - ty0 + 1) * PX;
const dem = new Float32Array(W * H);

const canvas = createCanvas(PX, PX);
const ctx = canvas.getContext('2d');
await Promise.all(
  files.map(async (f, i) => {
    const img = await loadImage(readFileSync(new URL(f, DEM)));
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, PX, PX).data;
    const ox = (keys[i][0] - tx0) * PX;
    const oy = (keys[i][1] - ty0) * PX;
    for (let y = 0; y < PX; y++) {
      for (let x = 0; x < PX; x++) {
        const k = (y * PX + x) * 4;
        dem[(oy + y) * W + ox + x] = d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768;
      }
    }
  }),
);

const n = 2 ** 12 * PX;
const pxX = (x) => ((xToLon(x) + 180) / 360) * n - tx0 * PX - 0.5;
const pxY = (z) =>
  ((1 - Math.asinh(Math.tan((zToLat(z) * Math.PI) / 180)) / Math.PI) / 2) * n - ty0 * PX - 0.5;
const metres = (360 / n) * M_LON; // size of one source pixel

// How much to trust each source pixel.
const trust = new Float32Array(W * H).fill(1);
const region = loadRegion();
let masked = 0;
for (let w = 0; w < region.wayId.length; w++) {
  const tags = wayTags(region, w);
  if (!tags.building) continue;
  const nodes = wayNodes(region, w);
  if (nodes.length < 4) continue;
  const ring = toRing(region, nodes);
  const area = Math.abs(ringArea(ring));
  if (area < 700 && !(parseInt(tags['building:levels'], 10) >= 5) && tags.building !== 'apartments') continue;
  masked++;
  const reach = 1.2 + Math.sqrt(area / Math.PI) / metres;
  let cx = 0, cz = 0;
  for (let i = 0; i < ring.length; i += 2) {
    cx += ring[i];
    cz += ring[i + 1];
  }
  cx = pxX((cx / ring.length) * 2);
  cz = pxY((cz / ring.length) * 2);
  for (let y = Math.max(0, Math.ceil(cz - reach)); y <= Math.min(H - 1, cz + reach); y++) {
    for (let x = Math.max(0, Math.ceil(cx - reach)); x <= Math.min(W - 1, cx + reach); x++) {
      if (Math.hypot(x - cx, y - cz) <= reach) trust[y * W + x] = 0.01;
    }
  }
}

function blur(src, sigma) {
  const r = Math.ceil(sigma * 2.6);
  const kern = Float32Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const sum = kern.reduce((a, c) => a + c);
  const mid = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let v = 0;
      for (let i = -r; i <= r; i++) v += kern[i + r] * src[y * W + Math.max(0, Math.min(W - 1, x + i))];
      mid[y * W + x] = v / sum;
    }
  }
  for (let y = 0; y < H; y++) {
    for (let i = -r; i <= r; i++) {
      const row = Math.max(0, Math.min(H - 1, y + i)) * W;
      const k = kern[i + r] / sum;
      for (let x = 0; x < W; x++) out[y * W + x] += k * mid[row + x];
    }
  }
  return out;
}

// Beside very tall towers the satellite saw deep holes that are not there. Pixels far below
// everything around them take the middle height of their surroundings.
function withoutHoles(src) {
  const out = src.slice();
  let holes = 0;
  for (let y = 4; y < H - 4; y++) {
    for (let x = 4; x < W - 4; x++) {
      const v = src[y * W + x];
      if (v > 32) continue;
      const list = [];
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) list.push(src[(y + b) * W + x + a]);
      list.sort((p, q) => p - q);
      const middle = list[40];
      if (v < middle * 0.55 && middle - v > 14) {
        out[y * W + x] = middle;
        holes++;
      }
    }
  }
  console.log(`${holes} holes filled`);
  return out;
}

// Mean of the trusted pixels around each one, and how much trust there is.
const land = withoutHoles(dem.map((v) => Math.max(v, 0)));
const weighted = land.map((v, k) => v * trust[k]);
const smooth = (sigma) => {
  const a = blur(weighted, sigma);
  const t = blur(trust, sigma);
  return [a.map((v, k) => v / t[k]), t];
};
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// Under big buildings the ground is filled in from further and further away.
const ground = smooth(420 / metres)[0];
for (const sigma of [220, 130, 95]) {
  const [level, t] = smooth(sigma / metres);
  for (let k = 0; k < ground.length; k++) ground[k] += (level[k] - ground[k]) * ease((t[k] - 0.08) / 0.3);
}
// Cliffs and steep hills stay sharper than the rest, where smoothing hides the houses and trees.
{
  const [sharp, t] = smooth(42 / metres);
  const around = blur(land.map((v, k) => Math.abs(v - ground[k])), 95 / metres);
  for (let k = 0; k < ground.length; k++) ground[k] += (sharp[k] - ground[k]) * ease((around[k] - 7) / 12) * ease((t[k] - 0.08) / 0.3);
}
// The source shows the tops of things, so the ground is never higher than that.
{
  const top = blur(land, 48 / metres);
  for (let k = 0; k < ground.length; k++) ground[k] = Math.min(ground[k], top[k] + 0.5);
}

function sample(x, z) {
  const u = Math.max(0, Math.min(W - 1.001, pxX(x)));
  const v = Math.max(0, Math.min(H - 1.001, pxY(z)));
  const i = Math.floor(u), j = Math.floor(v), k = j * W + i, fu = u - i, fv = v - j;
  return (
    (ground[k] * (1 - fu) + ground[k + 1] * fu) * (1 - fv) +
    (ground[k + W] * (1 - fu) + ground[k + W + 1] * fu) * fv
  );
}

const cols = (WORLD.x1 - WORLD.x0) / STEP + 1;
const rows = (WORLD.z1 - WORLD.z0) / STEP + 1;
const heights = new Int16Array(cols * rows);
for (let j = 0; j < rows; j++) {
  for (let i = 0; i < cols; i++) {
    heights[j * cols + i] = Math.round(sample(WORLD.x0 + i * STEP, WORLD.z0 + j * STEP) * 10);
  }
}

mkdirSync(OUT, { recursive: true });
const grid = { x0: WORLD.x0, z0: WORLD.z0, step: STEP, cols, rows };
const packed = gzipSync(Buffer.from(packHeights(heights, cols).buffer), { level: 9 });
writeFileSync(new URL('ground.bin', OUT), packed);
writeFileSync(new URL('ground.json', OUT), JSON.stringify(grid));

const at = (lat, lon) => sample((lon - LON0) * M_LON, (LAT0 - lat) * M_LAT).toFixed(0);
console.log(
  `ground: ${cols} x ${rows}, ${(packed.length / 1e6).toFixed(2)} MB, ${masked} big buildings ignored.`,
  `KLCC ${at(3.1579, 101.7116)} m, KL Tower hill ${at(3.1528, 101.7038)} m, Klang ${at(3.0449, 101.4455)} m,`,
  `Bukit Tabur ${at(3.2335, 101.7475)} m, KLIA ${at(2.7456, 101.7072)} m`,
);
