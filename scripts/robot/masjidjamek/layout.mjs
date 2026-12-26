// node masjidjamek/layout.mjs: all numbers of the way: both stations, their platforms, and every part with its size
import fs from 'node:fs'; import zlib from 'node:zlib';
const root = new URL('../../../', import.meta.url).href;
const { Network } = await import(`${root}src/transit/network.js`), { passages } = await import(`${root}src/transit/passage.js`);
const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('public/data/transit.bin', root)))));
const P = [...passages(network.stations).values()][0];
P.layouts.forEach((L, i) => {
  const show = (o) => JSON.stringify(o, (k, v) => (typeof v === 'function' ? `f(0)=${(+v(0)).toFixed(2)} f(40)=${(+v(40)).toFixed(2)}` : typeof v === 'number' ? +v.toFixed(2) : v));
  console.log('--- layout', i, P.stations[i].name, 'y', P.stations[i].y);
  for (const k of Object.keys(L)) { const s = show(L[k]); console.log(k, s?.length > 700 ? s.slice(0, 700) + '...' : s); }
  console.log('stops', P.stations[i].stops.map((s) => `d${s.d} track ${s.track} line ${s.line}`).join(' | '));
});
for (const p of P.parts) console.log(p.id.padEnd(10), 'f', p.f, 'u', p.u0.toFixed(2), p.u1.toFixed(2), 'v', p.v0.toFixed(2), p.v1.toFixed(2), 'y', p.y.toFixed(2), p.y2?.toFixed(2) ?? '', 'high', p.high);
