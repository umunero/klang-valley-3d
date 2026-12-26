// node bukitbintang/land.mjs [u0 u1 v0 v1 y]: how high the floor lies in a small grid of KG18A, seen from y metres above the rails. #: somebody is stopped there
import '../../../tests/looks.js';
import { toWorld } from '../../../shared/station.js';
import { built } from '../../../tests/built.js';
const s = built('KG18A'), { st, solids } = s; s.world.underground = true;
const at = (u, v, y) => { const [x, z] = toWorld(st, u, v); return solids.floor(x, z, st.y + y, 0) - st.y; };
const [u0 = -9, u1 = -2, v0 = -11.8, v1 = -9, high = 7.9] = process.argv.slice(2).map(Number);
for (let u = u0; u <= u1; u += 0.5) {
  const row = [];
  for (let v = v0; v <= v1; v += 0.1) { const [x, z] = toWorld(st, u, v), f = at(u, v, high), p = solids.push(x, z, 0.32, st.y + f + 0.45, st.y + f + 1.75); row.push(`${v.toFixed(1)}:${f < 0 ? '-' : f.toFixed(1)}${p.hit ? '#' : ''}`); }
  console.log(u.toFixed(1), row.join(' '));
}
process.exit(0);
