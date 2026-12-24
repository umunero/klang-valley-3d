// Which triangle stops between(): the case on up2 at Masjid Jamek.
import { AG, KJ, passage, stations, world } from './jamek.js';
import { toWorld } from '../shared/station.js';
import { Solids } from '../src/world/solids.js';
import { drawn } from './drawn.js';
drawn(KJ, AG);
const st = AG, uv = (x, z) => { const dx = x - st.x, dz = z - st.z; return `${(dx * st.tx + dz * st.tz).toFixed(2)},${(-dx * st.tz + dz * st.tx).toFixed(2)}`; };
function who(u0, v0, y0, u1, v1, y1) {
  const [x0, z0] = toWorld(st, u0, v0), [x1, z1] = toWorld(st, u1, v1);
  for (const e of world.solids.extras) {
    for (let i = 0; i < e.floors.length; i += 9) {
      const one = new Solids({ tiles: new Map(), underground: true }); one.add(e.x, e.z, e.r, [], [...e.floors.slice(i, i + 9)]);
      const t = one.between(x0, y0, z0, x1, y1, z1);
      if (t < 1) console.log(t.toFixed(3), [0, 3, 6].map((k) => `${uv(e.floors[i + k], e.floors[i + k + 1])} y ${e.floors[i + k + 2].toFixed(2)}`).join('  '));
    }
  }
}
console.log('before'); who(-29.82, 9.95, 36.27 + 1.69, -32.45, 9.95, 36.27 + 2.08);
console.log('after'); who(-29.79, 9.95, 36.29 + 1.69, -32.42, 9.95, 36.29 + 2.06);
console.log('later'); who(-29.4, 9.95, 36.53 + 1.69, -32.0, 9.95, 36.53 + 1.9);
