// node masjidjamek/ground.mjs: how high the ground lies along the edges of the plaza and of the house over the stairs
import fs from 'node:fs'; import zlib from 'node:zlib';
const root = new URL('../../../', import.meta.url).href;
const { Network } = await import(`${root}src/transit/network.js`), { passages } = await import(`${root}src/transit/passage.js`), { toWorld } = await import(`${root}shared/station.js`), { Terrain, unpackHeights } = await import(`${root}shared/terrain.js`);
const data = (p) => fs.readFileSync(new URL(`public/data/${p}`, root)), grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin')))), P = [...passages(network.stations).values()][0], A = P.stations[1];
const show = (name, ring, out) => ring.forEach(([u, v], i) => { const [a, c] = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(a - u, c - v)); const g = []; for (let k = 0; k <= n; k++) { const du = a - u, dv = c - v, l = Math.hypot(du, dv); g.push(terrain.at(...toWorld(A, u + (du * k) / n + (dv / l) * out, v + (dv * k) / n - (du / l) * out))); } console.log(name, [u, v, a, c].map((q) => q.toFixed(1)).join(' '), 'ground', Math.min(...g).toFixed(2), '..', Math.max(...g).toFixed(2)); });
show('plaza', [[-12.3, -44.9], [1.25, -44.9], [1.25, -15], [-12.3, -15]], 0.6);
show('house', [[-34.85, 8.14], [-25.5, 8.14], [-25.5, 11], [-24.5, 11], [-24.5, 15.85], [-34.85, 15.85]], 0.6);
