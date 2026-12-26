// node bukitbintang/at.mjs u v [reach]: walls near a place in KG18A and the floors over it, in station coordinates
import '../../../tests/looks.js';
import { toWorld } from '../../../shared/station.js';
import { built } from '../../../tests/built.js';
const s = built('KG18A'), { st, solids } = s, [u, v, r = 1] = process.argv.slice(2).map(Number);
const own = (x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const { walls, floors } = s.inner.entries.at(-1);
const near = (a, b, c, d) => { const l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / l)) : 0; return Math.hypot(a + (c - a) * t - u, b + (d - b) * t - v); };
for (let i = 0; i < walls.length; i += 6) {
  const [a, b] = own(walls[i], walls[i + 1]), [c, d] = own(walls[i + 2], walls[i + 3]);
  if (near(a, b, c, d) < r) console.log('wall', [a, b, c, d].map((n) => n.toFixed(2)).join(' '), 'from', (walls[i + 4] - st.y).toFixed(2), 'to', (walls[i + 5] - st.y).toFixed(2), 'away', near(a, b, c, d).toFixed(2));
}
s.world.underground = true;
const [x, z] = toWorld(st, u, v), seen = new Set();
for (let y = 24; y > 0; y -= 0.1) { const f = solids.floor(x, z, st.y + y, 0) - st.y; if (f > -5) seen.add(f.toFixed(2)); }
console.log('floors', [...seen].join(' '));
// The triangles of floors over this place, near a height
const want = Number(process.argv[5] ?? NaN);
if (want) for (let i = 0; i < floors.length; i += 9) {
  const c = [0, 1, 2].map((k) => [...own(floors[i + k * 3], floors[i + k * 3 + 1]), floors[i + k * 3 + 2] - st.y]);
  const [a, b, d] = c, det = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]), q = ((u - a[0]) * (d[1] - a[1]) - (v - a[1]) * (d[0] - a[0])) / det, w = ((b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0])) / det;
  if (q >= -0.001 && w >= -0.001 && q + w <= 1.001) console.log('floor', c.map((p) => p.map((n) => n.toFixed(2)).join(',')).join('  '));
}
