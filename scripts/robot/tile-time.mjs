// node tile-time.mjs: how long one tile of the map takes to make, for strong and for weak devices
import fs from 'node:fs'; import zlib from 'node:zlib'; import { createRequire } from 'node:module';
const root = new URL('../../', import.meta.url).href, { createCanvas, DOMMatrix } = createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.DOMMatrix ??= DOMMatrix;
globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { Terrain, unpackHeights } = await import(`${root}shared/terrain.js`), { makeTile, readTile } = await import(`${root}src/world/make.js`), { fileOf, takeTile } = await import(`${root}shared/pack.js`);
const data = (p) => fs.readFileSync(new URL(`public/data/${p}`, root)), grid = JSON.parse(data('ground.json')), packs = new Set(grid.files), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const [tx, tz] = [-2, 0];
for (const [detail, paint, plain] of [[2, 1024, false], [2, 512, true]]) {
  const t0 = performance.now(), job = { packed: takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz), tx, tz, detail, paint, plain, trees: 0.5, around: [] };
  const steps = makeTile(await readTile(job), job, terrain); let at; do at = steps.next(); while (!at.done);
  console.log(detail, paint, plain, Math.round(performance.now() - t0), 'ms', Object.keys(at.value).join(' '), at.value.image.constructor.name, at.value.image.width);
}
