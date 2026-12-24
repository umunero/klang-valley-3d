// Paints two pictures of the whole Klang Valley from the finished map tiles:
//   far.webp  the ground seen from far away in the game
//   map.webp  the map screen, zoomed out, in its paper colours
// Uses the same painting code as the game, so near and far match.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createCanvas } from '@napi-rs/canvas';
import { EARTH, MAP } from '../shared/palette.js';
import { TILE, WORLD } from '../shared/geo.js';
import { toPaper } from '../shared/paper.js';
import { tilesOf } from '../shared/pack.js';

globalThis.OffscreenCanvas = class {
  constructor(w, h) {
    const c = createCanvas(w, h);
    c.transferToImageBitmap = () => c;
    return c;
  }
};
const { paintGround, paintMap } = await import('../src/world/paint.js');
const { decode } = await import('../src/world/tile.js');

const OUT = process.env.OUT ? new URL(`file:///${process.env.OUT}/`) : new URL('../public/data/', import.meta.url);
const from = Date.now();
const wide = WORLD.x1 - WORLD.x0, deep = WORLD.z1 - WORLD.z0;
const sheet = (px, color) => {
  const canvas = createCanvas(px, Math.round((px * deep) / wide));
  const g = canvas.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingQuality = 'high';
  return { canvas, g, k: px / wide };
};
const far = sheet(2240, EARTH.open), map = sheet(2800, MAP.land);

const place = (s, picture, tx, tz) => {
  const x = (tx * TILE - WORLD.x0) * s.k, y = (tz * TILE - WORLD.z0) * s.k, w = TILE * s.k;
  s.g.clearRect(x, y, w, w);
  s.g.drawImage(picture, x, y, w, w);
};

const ROOFS = ['#8f6a56', '#a59e92', '#a8a399', '#8d9498', '#a3a5a4', '#a89a88', '#a39a88', '#a8abac', '#8d8f90'];
const all = readdirSync(new URL('t/', OUT)).flatMap((file) => tilesOf(readFileSync(new URL(`t/${file}`, OUT))));
for (const { tx, tz, bytes } of all) {
  const tile = decode(JSON.parse(gunzipSync(bytes)), tx, tz);
  tile.areas = tile.areas.filter((a) => a.kind !== 99);
  const size = 160;
  const ground = paintGround(tile, size, 0);
  const g = ground.getContext('2d');
  for (const b of tile.buildings) {
    if (b.min > 4) continue;
    g.fillStyle = ROOFS[b.style] ?? ROOFS[1];
    g.beginPath();
    for (const r of b.rings) {
      for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo']((r[i] * size) / TILE, (r[i + 1] * size) / TILE);
      g.closePath();
    }
    g.fill('evenodd');
  }
  place(far, ground, tx, tz);
  place(map, paintMap(tile, 200), tx, tz);
}
const dots = map.g.getImageData(0, 0, map.canvas.width, map.canvas.height);
toPaper(dots.data);
map.g.putImageData(dots, 0, 0);
for (const [name, s, quality] of [['far.webp', far, 78], ['map.webp', map, 82]]) {
  const data = await s.canvas.encode('webp', quality);
  writeFileSync(new URL(name, OUT), data);
  console.log(`${name} ${s.canvas.width} x ${s.canvas.height}, ${(data.length / 1e3).toFixed(0)} KB`);
}
console.log(`pictures done in ${((Date.now() - from) / 1000).toFixed(1)} s`);
