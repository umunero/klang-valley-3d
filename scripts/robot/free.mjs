// Is a place in the open, not inside a house of the map? With the map of this project.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileOf, takeTile } from '../../shared/pack.js';
import { decode } from '../../src/world/tile.js';
const data = (path) => fs.readFileSync(new URL(`../../public/data/${path}`, import.meta.url));
const files = new Set(JSON.parse(data('ground.json')).files), cache = new Map();
const tile = (tx, tz) => { const key = `${tx} ${tz}`, name = fileOf(tx, tz, files); if (!cache.has(key)) cache.set(key, name && decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${name}.bin`), tx, tz))), tx, tz)); return cache.get(key); };
const within = (r, x, z) => { let odd = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd; return odd; };
export const free = (x, z, around = 1.5) => [[0, 0], [around, 0], [-around, 0], [0, around], [0, -around]].every(([a, b]) => { const t = tile(Math.floor((x + a) / 1000), Math.floor((z + b) / 1000)); return t && !t.buildings.some((h) => h.min < 2.5 && within(h.rings[0], x + a - t.ox, z + b - t.oz)); });
// A place in the open about so many metres from another one, best in some direction.
export function open(x, z, turn, far = 40) {
  for (const d of [far, far + 10, far - 10, far + 20]) for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.2, -2.2, 3]) { const p = { x: x + Math.cos(turn + a) * d, z: z + Math.sin(turn + a) * d }; if (free(p.x, p.z)) return p; }
  return null;
}
