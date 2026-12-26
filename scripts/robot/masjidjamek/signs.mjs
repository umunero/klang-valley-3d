// node masjidjamek/signs.mjs: every sign of the way: where it hangs, who reads it, what it says, and what the way really does behind it.
import fs from 'node:fs'; import zlib from 'node:zlib';
const root = new URL('../../../', import.meta.url).href;
const { Network } = await import(`${root}src/transit/network.js`), { passages } = await import(`${root}src/transit/passage.js`), { toWorld } = await import(`${root}shared/station.js`);
const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('public/data/transit.bin', root)))));
const P = [...passages(network.stations).values()][0], FACE = { '1,0': 'E', '-1,0': 'W', '0,1': 'S', '0,-1': 'N' };
// The direction of the way some metres after the sign, in degrees to the right of the reader
const angles = (s, goal, face = s.face) => {
  if (!P.plan.goals[goal]) return '(track)';
  const st = P.stations[s.f], [x, z] = toWorld(st, s.u, s.v), part = P.parts.find((p) => p.id === s.part), { next } = P.to(goal), out = [];
  let q = P.first(part, goal, x, s.floor, z), gone = 0, px = x, pz = z;
  const pts = []; for (let i = q.i; i >= 0; i = next[i]) pts.push(P.points[i]);
  for (const far of [3, 6, 10]) { let left = far, ax = x, az = z, y = s.floor; for (const p of pts) { const d = Math.hypot(p.x - ax, p.z - az); if (d >= left) { ax += ((p.x - ax) * left) / d; az += ((p.z - az) * left) / d; left = 0; break; } left -= d; ax = p.x; az = p.z; } const dx = ax - x, dz = az - z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx; out.push(Math.round((Math.atan2(face[0] * v - face[1] * u, face[0] * u + face[1] * v) * 180) / Math.PI)); }
  return `${out.join('/')} (${pts.slice(0, 4).map((p) => p.id).join(' ')})`;
};
for (const s of P.signs) console.log(`${s.part.padEnd(10)} u ${s.u.toFixed(1).padStart(6)} v ${s.v.toFixed(1).padStart(6)} ${FACE[s.face.map((n) => n + 0).join()]} ${(s.low - s.floor).toFixed(2)}..${(s.top - s.floor).toFixed(2)}${s.from ? ' from ' + s.from : ''}: ${s.rows.map((r) => `${r.goal} ${r.arrow.toUpperCase()} ${s.from ? '' : angles(s, r.goal)}`).join(' | ')}`);
