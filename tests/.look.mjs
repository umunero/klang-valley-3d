import './known.js';
import { passages } from '../src/transit/passage.js';
import { network } from './place.js';
const all = new Set(passages(network.stations).values());
for (const p of all) {
  const seen = new Set();
  p.links.forEach((list, i) => { for (const { to } of list) {
    const a = p.points[i], b = p.points[to]; if (seen.has(`${to} ${i}`)) continue; seen.add(`${i} ${to}`);
    let low = 0, high = 0, id = '';
    for (let t = 0.02; t < 1; t += 0.02) {
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
      const part = p.parts.find((q) => { const f = p.floor(q, x, z), st = p.frames[q.f], dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx; return u >= q.u0 && u <= q.u1 && v >= q.v0 && v <= q.v1 && Math.abs(f - y) < 1.6; });
      if (!part) continue;
      const d = y - p.floor(part, x, z); if (d < low || d > high) id = part.id; low = Math.min(low, d); high = Math.max(high, d);
    }
    if (low < -0.15 || high > 0.3) console.log(`${p.stations[0].name}: ${a.id} - ${b.id} in ${id}: ${low.toFixed(2)} to ${high.toFixed(2)} m above the floor`);
  } });
}
