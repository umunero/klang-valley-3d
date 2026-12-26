// node bukitbintang/joints.mjs [k n]: looks along every edge of the ticket hall, where walls meet the floor and the ceiling, for slits. k n: part k of n.
// It missed three slits at the top of the stairs of Pintu C: no result here does not prove that there is none.
import { toWorld } from '../../../shared/station.js';
import { FLOORS, CEILINGS } from '../../../src/stations/bukitbintang/plan.js';
import { hall } from '../../../src/stations/bukitbintang/concourse.js';
import { edges, within } from '../../../src/stations/hall/outline.js';
await import('../../../tests/looks.js');
const { by, stations, world } = await import('../../../tests/place.js'), { look } = await import('../../../tests/drawn.js');
const st = by('KG18A'), s = stations.list[st.id], t0 = Date.now(), { around, seen } = look([st], { glass: false }), base = st.ys[0], F = base + FLOORS.hall, R = F + hall.high;
world.underground = true;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const shape = [hall.outline, ...hall.blocks, ...hall.openings], first = 1 + hall.blocks.length, all = edges(shape);
const local = (x, y, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, y - base, dz * st.tx - dx * st.tz]; };
const found = new Map(); let rays = 0, eyes = 0;
const [part, of] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 1)]; let n = 0;
for (let u = -138; u <= 72; u += 6) for (let v = -14; v <= 14; v += 3.5) {
  if (!within(shape, u, v) || n++ % of !== part) continue;
  const [x, z] = toWorld(st, u, v);
  if (Math.abs(world.solids.floor(x, z, F + 0.3, 0.6) - F) > 0.02 || world.solids.push(x, z, 0.3, F + 0.3, F + 1.7).hit) continue;
  eyes++;
  around({ x, y: F, z }, 60);
  for (const { a, b, n: to, ring } of all) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if ((u - a[0]) * to[0] + (v - a[1]) * to[1] < 0.2) continue;
    for (let k = 0; k < Math.max(1, long / 1.5); k++) {
      const s0 = rnd() * long, p = [a[0] + ((b[0] - a[0]) * s0) / long, a[1] + ((b[1] - a[1]) * s0) / long], far = Math.hypot(p[0] - u, p[1] - v);
      if (far > 45 || far < 0.6) continue;
      const [px, pz] = toWorld(st, ...p);
      for (const h of ring >= first ? [F] : [F, F + 0.25, R - 0.42, R]) for (let q = 0; q < 2; q++) {
        const y = h + (rnd() - 0.5) * 0.03, ey = F + (q ? 1.6 : 2.6), l = 1 + 25 / far; rays++;
        const end = [x + (px - x) * l, ey + (y - ey) * l, z + (pz - z) * l];
        if (!seen(x, ey, z, ...end, true)) { const at = local(px, y, pz), key = `${at.map((c, i) => (i === 1 ? c.toFixed(1) : (Math.round(c / 4) * 4).toFixed(0))).join(',')}`; (found.get(key) ?? found.set(key, []).get(key)).push(`${at.map((c) => c.toFixed(3)).join(', ')} from ${u}, ${(ey - base).toFixed(1)}, ${v}`); }
      }
    }
  }
}
console.log('eyes', eyes, 'rays', rays, 'places', found.size, 'looks', [...found.values()].reduce((m, l) => m + l.length, 0), 'ms', Date.now() - t0);
for (const [k, l] of [...found].sort((p, q) => q[1].length - p[1].length)) console.log(l.length, '|', l[0], '|', l[1] ?? '');
