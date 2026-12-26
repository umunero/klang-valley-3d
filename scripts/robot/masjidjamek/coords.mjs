// node masjidjamek/coords.mjs [w0 e1 ...]: every point of the walk in the coordinates of both stations.
import fs from 'node:fs'; import zlib from 'node:zlib';
const root = new URL('../../../', import.meta.url).href;
const { Network } = await import(`${root}src/transit/network.js`), { passages } = await import(`${root}src/transit/passage.js`);
const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('public/data/transit.bin', root)))));
const P = [...passages(network.stations).values()][0];
const own = (st, p) => { const dx = p.x - st.x, dz = p.z - st.z; return [(dx * st.tx + dz * st.tz).toFixed(1), (-dx * st.tz + dz * st.tx).toFixed(1)].join(', '); };
const want = process.argv.slice(2);
for (const p of P.points) if (!want.length || want.includes(p.id)) console.log(p.id.padEnd(6), 'K', own(P.stations[0], p).padEnd(16), 'A', own(P.stations[1], p).padEnd(16), 'y', p.y.toFixed(2));
for (const p of P.parts) if (['lobby', 'tunnel', 'plaza', 'landing', 'gallery', 'hall1', 'hall2', 'hall', 'platformK', 'platform1', 'platform2'].includes(p.id)) console.log(p.id.padEnd(10), 'f', p.f, 'u', p.u0.toFixed(2), p.u1.toFixed(2), 'v', p.v0.toFixed(2), p.v1.toFixed(2), 'y', p.y.toFixed(2), 'high', p.high);
