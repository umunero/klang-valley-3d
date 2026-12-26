// node masjidjamek/openings.mjs: where the two openings lie: ground heights at their edges against the ceiling of the stairs, tile borders, and which house covers them.
import fs from 'node:fs'; import zlib from 'node:zlib';
const root = new URL('../../../', import.meta.url).href;
const { Network } = await import(`${root}src/transit/network.js`), { passages } = await import(`${root}src/transit/passage.js`), { toWorld, RUN, layoutStation } = await import(`${root}shared/station.js`), { Terrain, unpackHeights } = await import(`${root}shared/terrain.js`), { SPOT, measure } = await import(`${root}src/transit/masjidjamek.js`);
const data = (p) => fs.readFileSync(new URL(`public/data/${p}`, root)), grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin')))), P = [...passages(network.stations).values()][0], [K, A] = P.stations, m = measure(P.stations, P.layouts);
const inA = (x, z) => { const dx = x - A.x, dz = z - A.z; return [dx * A.tx + dz * A.tz, -dx * A.tz + dz * A.tx]; };
const show = (name, st, us, vs, ceil) => { for (const u of us) console.log(name, `u ${u.toFixed(2)}`, `ceiling ${ceil(u).toFixed(2)}`, vs.map((v) => { const [x, z] = toWorld(st, u, v), [a, b] = inA(x, z); return `v ${v.toFixed(2)}: ground ${terrain.at(x, z).toFixed(2)} tile ${(x / 1000).toFixed(3)},${(z / 1000).toFixed(3)} in A ${a.toFixed(1)},${b.toFixed(1)}`; }).join(' | ')); };
const s = SPOT; console.log('upHead', m.upHead, 's1Head', m.s1Head, 'stepsFoot', m.stepsFoot, 'plaza', s.plaza);
show('up ', K, [m.upHead - 0.2, -48, -46, -44, -43, -42, -41.5, -41, -40, -39.5], [s.up.v - s.up.half - 0.1, s.up.v + s.up.half + 0.1], (u) => m.b1 + (s.hall.u0 - u) / RUN + 3.1);
show('up1', A, [m.s1Head - 0.1, -30, -28, -26, -25, -24.58, -24.5, -24.2, -23.8], [m.s1.v - m.s1.half - 0.1, m.s1.v + m.s1.half + 0.1], (u) => m.b1 + (s.lobby.u0 - u) / RUN + 3.1);
