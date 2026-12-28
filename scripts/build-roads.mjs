// Takes the roads that are named for jams and accidents out of the map and writes where they run into public/roads.txt. And into public/jams.txt,
// on which streets of the map the cars of the jams drive in the 3D city.
//   npm run data:roads
// Which roads these are stands in src/roads/lists.js. How the map calls them, and in which part of it to look, stands here.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { LINK, ONEWAY, ROAD } from '../shared/kinds.js';
import { tilesOf } from '../shared/pack.js';
import { tileKey } from '../shared/geo.js';
import { UNIT } from '../src/roads/courses.js';
import { ROADS } from '../src/roads/lists.js';
import { decode } from '../src/world/tile.js';
import { chains, lengthOf, thin } from './lib/chains.mjs';
import { Streets, jamWays } from './lib/jamways.mjs';

// Many towns have a road of the same name: [x0, z0, x1, z1] in metres says where to look. With "small" streets count, too.
const CITY = [-13000, -9000, 10000, 19000], KLANG = [-39000, -8000, -24000, 22000];
const MAP = {
  kuching: { names: ['Jalan Kuching'], box: CITY },
  sgbesi: { names: ['Jalan Sungai Besi'], box: CITY },
  azlan: { names: ['Jalan Sultan Azlan Shah'], box: CITY },
  klanglama: { names: ['Jalan Klang Lama'], box: CITY },
  mrr2: { names: ['Jalan Lingkaran Tengah 2'] },
  duke: { names: ['Lebuhraya DUKE'] },
  federal: { names: ['Lebuhraya Persekutuan'] },
  ldp: { names: ['Lebuhraya Damansara–Puchong'] },
  npe: { names: ['Lebuhraya Baru Pantai'] },
  nkve: { names: ['Lebuhraya NKVE'] },
  kewajipan: { names: ['Persiaran Kewajipan'] },
  cheras: { names: ['Jalan Cheras'], box: [-1000, 1000, 6500, 11500] },
  damansara: { names: ['Jalan Damansara'], box: CITY },
  kuchai: { names: ['Jalan Kuchai Lama'], box: CITY },
  salak: { names: ['Lebuhraya Salak'] },
  seremban: { names: ['Lebuhraya Kuala Lumpur–Seremban'] },
  ampang: { names: ['Jalan Ampang'], box: [-3000, -4000, 5200, 4000] },
  lokeyew: { names: ['Jalan Loke Yew'], box: CITY },
  tunrazak: { names: ['Jalan Tun Razak'], box: CITY },
  silk: { names: ['Lebuhraya Lingkaran Penyuraian Trafik Kajang'] },
  ipoh: { names: ['Jalan Ipoh'], box: [-9000, -9200, 3000, 2000] },
  rahimah: { names: ['Persiaran Tengku Ampuan Rahimah'] },
  port: { names: ['Jalan Pelabuhan Utara-Barat'] },
  meru: { names: ['Jalan Meru'], box: KLANG },
  kepong: { names: ['Jalan Kepong'], box: CITY },
  rawang: { names: ['Jalan Ipoh', 'Lebuhraya Rawang'], box: [-16000, -20000, 0, -9200] },
  iskandar: { names: ['Lebuhraya Sultan Iskandar'] },
  syed: { names: ['Jalan Syed Putra'], box: CITY },
  besraya: { names: ['Lebuhraya Sungai Besi'] },
  mex: { names: ['Lebuhraya Maju'] },
  sprint: { names: ['Lebuhraya Sprint', 'Lebuhraya Sprint (Kerinchi Link)', 'Damansara Link', 'Penchala Link', 'Kerinchi Link'] },
  suke: { names: ['Lebuhraya Bertingkat Sungai Besi–Ulu Klang'] },
  elite: { names: ['Lebuhraya Utara–Selatan Hubungan Tengah'] },
  musa: { names: ['Persiaran Raja Muda Musa'] },
  perak: { names: ['Jalan Tun Perak'], box: [-4000, -1000, 1000, 3000] },
  ismail: { names: ['Jalan Sultan Ismail'], box: [-4000, -3000, 2000, 3000] },
  jubli: { names: ['Persiaran Jubli Perak'], box: [-26000, 5000, -15000, 20000] },
  tujuan: { names: ['Persiaran Tujuan'], box: [-20000, 8000, -10000, 17000] },
  subang: { names: ['Jalan Lapangan Terbang Subang'] },
  kapar: { names: ['Jalan Kapar'], box: KLANG },
  nksb: { names: ['Lebuhraya Baru Selat Klang Utara'] },
  hululangat: { names: ['Jalan Hulu Langat'], small: true },
  bangilama: { names: ['Jalan Bangi Lama'], small: true },
};
const TOLERANCE = 4; // metres that a line may lie beside the road

const TILES = new URL('../public/data/t/', import.meta.url);
const streets = new Streets();
const wanted = new Map(Object.values(MAP).flatMap(({ names }) => names.map((n) => [n, []])));
for (const file of readdirSync(TILES)) {
  for (const { tx, tz, bytes } of tilesOf(readFileSync(new URL(file, TILES)))) {
    const tile = decode(JSON.parse(gunzipSync(bytes)), tx, tz);
    streets.add(tileKey(tx, tz), tile);
    for (const e of tile.roads) {
      const found = wanted.get(tile.names[e.name]);
      if (found && !(e.flags & LINK)) found.push({ cls: e.cls, one: !!(e.flags & ONEWAY), pts: [...e.pts].map((v, i) => v + (i % 2 ? tile.oz : tile.ox)) });
    }
  }
}

const inside = (pts, [x0, z0, x1, z1]) => pts.some((x, i) => i % 2 === 0 && x > x0 && x < x1 && pts[i + 1] > z0 && pts[i + 1] < z1);
// Each point as steps from the one before, in units of UNIT metres
function words(pts) {
  let x = 0, z = 0;
  const out = [];
  for (let i = 0; i < pts.length; i += 2) {
    const px = Math.round(pts[i] / UNIT), pz = Math.round(pts[i + 1] / UNIT);
    if (i && px === x && pz === z) continue;
    out.push(px - x, pz - z);
    [x, z] = [px, pz];
  }
  return out.join(' ');
}

const SOURCE = '# (c) OpenStreetMap contributors, Open Database License (ODbL) 1.0, https://www.openstreetmap.org/copyright';
function write(name, text) {
  const file = `${text.join('\n')}\n`;
  writeFileSync(new URL(`../public/${name}`, import.meta.url), file);
  console.log(`${name}: ${(file.length / 1000).toFixed(1)} KB, ${(gzipSync(file).length / 1000).toFixed(1)} KB on the way`);
}

const text = [`# Where the roads run that src/roads/lists.js names. Written by scripts/build-roads.mjs, in steps of ${UNIT} m.`, SOURCE], long = new Map();
for (const { id, spot } of ROADS) {
  if (spot) continue;
  const { names, box, small } = MAP[id];
  const pieces = names.flatMap((n) => wanted.get(n)).filter((e) => e.cls <= (small ? ROAD.street : ROAD.secondary) && (!box || inside(e.pts, box)));
  const lines = chains(pieces);
  if (!lines.length) throw new Error(`${id}: not found in the map`);
  long.set(id, Math.max(...lines.map(lengthOf)));
  console.log(`${id.padEnd(11)}${(lines.reduce((sum, p) => sum + lengthOf(p), 0) / 1000).toFixed(1).padStart(6)} km in ${lines.length} lines`);
  text.push(`${id}|${lines.map((p) => words(thin(p, TOLERANCE))).join('|')}`);
}
write('roads.txt', text);

// What the lines say stands in src/roads/streets.js.
const { stations } = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/transit.bin', import.meta.url))));
const jammed = ROADS.filter((r) => r.jams).map((r) => r.id), ways = jamWays(streets, jammed.map((id) => MAP[id]), stations);
write('jams.txt', ['# On which streets the cars of the jams drive in the 3D city. Written by scripts/build-roads.mjs, read by src/roads/streets.js.', SOURCE,
  jammed.map((id) => `${id} ${Math.round(long.get(id))}`).join('|'),
  ...[...ways].map(([key, list]) => {
    const roads = new Map();
    for (const w of list) roads.set(w.road, [...(roads.get(w.road) ?? []), w]);
    return `${key} ${streets.counts.get(key)}|${[...roads].map(([road, own]) => {
      let last = 0;
      return `${road} ${own.sort((a, b) => a.index - b.index).map((w) => `${-last + (last = w.index)}${w.beyond ? (w.dir ? (w.dir > 0 ? '>' : '<') : '=') : ''}`).join(' ')}`;
    }).join('|')}`;
  })]);
