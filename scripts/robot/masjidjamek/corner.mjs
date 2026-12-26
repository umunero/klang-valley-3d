// node masjidjamek/corner.mjs: the corner where the passage under the street meets the lobby, in the coordinates of the raised station.
import fs from 'node:fs';
import zlib from 'node:zlib';
const root = new URL('../../../', import.meta.url).href;
const { Network } = await import(`${root}src/transit/network.js`);
const { passages } = await import(`${root}src/transit/passage.js`);
const { SPOT, measure } = await import(`${root}src/transit/masjidjamek.js`);
const { toWorld } = await import(`${root}shared/station.js`);
const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('public/data/transit.bin', root)))));
const passage = [...passages(network.stations).values()][0], [K, A] = passage.stations, { tunnel: T, lobby } = SPOT;
const into = ([u, v]) => { const [x, z] = toWorld(K, u, v), dx = x - A.x, dz = z - A.z; return [dx * A.tx + dz * A.tz, -dx * A.tz + dz * A.tx]; };
const cos = K.tx * A.tx + K.tz * A.tz, sin = K.tz * A.tx - K.tx * A.tz;
console.log('turn between the two stations:', ((Math.atan2(sin, cos) * 180) / Math.PI).toFixed(3), 'degrees');
const a = into([T.end, T.v - T.half])[0], c = into([T.end, T.v + T.half])[0];
console.log('opening in the wall of the lobby: u', Math.min(a, c).toFixed(3), 'to', Math.max(a, c).toFixed(3), ' at v', lobby.v0);
for (const v of [T.v - T.half, T.v + T.half]) {
  const end = T.end + (lobby.v0 - into([T.end, v])[1]) * -1, [u1, v1] = into([end, v]);
  const k = into([1, v])[1] - into([0, v])[1], exact = T.end + (lobby.v0 - into([T.end, v])[1]) / k, [u2, v2] = into([exact, v]);
  console.log(`wall of the passage at ${v}: ends at u ${u1.toFixed(3)}, v ${v1.toFixed(3)}; exactly on the wall of the lobby it would be u ${u2.toFixed(3)}, v ${v2.toFixed(3)}`);
}
const m = measure(passage.stations, passage.layouts);
console.log('stairs up1 begin at u', lobby.u0, ' v', SPOT.turn, 'to', lobby.v1, '| landing from u', SPOT.land.u0, 'to', m.s1Head.toFixed(3));
