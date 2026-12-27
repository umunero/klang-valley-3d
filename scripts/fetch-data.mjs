// Downloads the open data the game is built from into data/raw/ (about 370 MB):
//   npm run data:fetch            everything
//   npm run data:fetch -- map     only the map    (OpenStreetMap, packed by Geofabrik)
//   npm run data:fetch -- land    only the height of the land
//   npm run data:fetch -- heights only how high the buildings are (Google, measured from satellites)
// Files that are already there are kept, so delete one to download it again.

import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { access, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { WORLD, xToLon, zToLat } from '../shared/geo.js';
import { fetchHeights } from './lib/heights.mjs';

const AGENT = { 'User-Agent': 'osm-map-build-script/1.0' };
const MAP = 'https://download.geofabrik.de/asia/malaysia-singapore-brunei-latest.osm.pbf';
const LAND = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const RAW = new URL('../data/raw/', import.meta.url);
const exists = (url) => access(url).then(() => true, () => false);

async function get(url) {
  const res = await fetch(url, { headers: AGENT });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

// ---------- map ----------

async function fetchMap() {
  const file = new URL('region.osm.pbf', RAW), sum = new URL('region.osm.pbf.md5', RAW);
  if (!(await exists(file))) {
    // The address with the date, so that the check sum belongs to the same day.
    const { url } = await get(MAP).then((res) => (res.body.cancel(), res));
    const res = await get(url), size = Number(res.headers.get('content-length'));
    await writeFile(sum, await (await get(`${url}.md5`)).text());
    const part = new URL('region.osm.pbf.part', RAW);
    let had = 0, said = 0;
    const count = async function* (source) {
      for await (const chunk of source) {
        had += chunk.length;
        const share = Math.floor((had / size) * 10);
        if (share > said) console.log(`map: ${(said = share) * 10}% of ${(size / 1e6).toFixed(0)} MB`);
        yield chunk;
      }
    };
    await pipeline(Readable.fromWeb(res.body), count, createWriteStream(part));
    await rename(part, file);
  }
  const hash = createHash('md5');
  await pipeline(createReadStream(file), hash);
  const [want] = (await readFile(sum, 'utf8')).split(/\s/);
  if (hash.digest('hex') !== want) throw new Error('map: the file is damaged. Delete data/raw/region.osm.pbf and try again.');
  console.log('map: complete');
}

// ---------- height of the land ----------

async function fetchLand() {
  await mkdir(new URL('dem/', RAW), { recursive: true });
  const n = 2 ** 12;
  const column = (lon) => Math.floor(((lon + 180) / 360) * n);
  const row = (lat) => Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
  const pad = 0.03, list = [];
  for (let x = column(xToLon(WORLD.x0) - pad); x <= column(xToLon(WORLD.x1) + pad); x++) {
    for (let y = row(zToLat(WORLD.z0) + pad); y <= row(zToLat(WORLD.z1) - pad); y++) list.push([x, y]);
  }
  const total = list.length;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (list.length) {
      const [x, y] = list.pop(), file = new URL(`dem/${x}_${y}.png`, RAW);
      if (await exists(file)) continue;
      await writeFile(file, Buffer.from(await (await get(`${LAND}/12/${x}/${y}.png`)).arrayBuffer()));
    }
  }));
  console.log(`land: ${total} pieces`);
}

// ---------- how high the buildings are ----------

async function fetchBuildings() {
  const total = await fetchHeights(new URL('heights/', RAW), (done, all) => console.log(`heights: ${done} of ${all} pictures`));
  console.log(`heights: ${total} pictures`);
}

const only = process.argv[2], jobs = { map: fetchMap, land: fetchLand, heights: fetchBuildings };
await mkdir(RAW, { recursive: true });
const results = await Promise.allSettled(Object.keys(jobs).filter((name) => !only || name === only).map((name) => jobs[name]()));
for (const r of results) {
  if (r.status === 'fulfilled') continue;
  console.error(r.reason.message);
  process.exitCode = 1;
}
if (!process.exitCode) console.log('All data is in data/raw/. Next: npm run data:build');
