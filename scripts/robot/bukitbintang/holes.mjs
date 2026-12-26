// node bukitbintang/holes.mjs [metres] [directions]: looks around from everywhere in the ticket hall. Where does somebody see nothing, or a wall from behind?
import '../../../tests/looks.js';
import { toWorld, FLOOR } from '../../../shared/station.js';
import { HALL, FLOORS, OPENINGS } from '../../../src/stations/bukitbintang/plan.js';
import { within } from '../../../src/stations/hall/outline.js';
await import('../../../tests/looks.js');
const { by, stations, world } = await import('../../../tests/place.js'), { look } = await import('../../../tests/drawn.js');
const st = by('KG18A'), s = stations.list[st.id];
const t0 = Date.now();
const { around, seen } = look([st]), base = st.ys[0], wrong = new Map(), REACH = +(process.argv[2] ?? 100);
const local = ([x, y, z]) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, y - base, dz * st.tx - dx * st.tz]; };
const N = +(process.argv[3] ?? 150), ways = Array.from({ length: N }, (_, i) => { const y = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
let eyes = 0; world.underground = true;
const H = HALL.map((p) => [p[0], p[1]]); console.log('ring', H.length, JSON.stringify(OPENINGS).slice(0, 200));
for (let u = -138; u <= 72; u += 5) for (let v = -16; v <= 14; v += 2.5) {
  if (!within([H], u, v)) continue;
  const [x, z] = toWorld(st, u, v), floor = base + FLOORS.hall;
  if (Math.abs(world.solids.floor(x, z, floor + 0.3, 0.6) - floor) > 0.02 || world.solids.push(x, z, 0.3, floor + 0.3, floor + 1.7).hit) continue;
  eyes++;
  around({ x, y: floor + 1.6, z }, REACH);
  for (const [dx, dy, dz] of ways) {
    const eye = [x, floor + (eyes % 2 ? 1.6 : 2.7), z], to = [eye[0] + dx * REACH, eye[1] + dy * REACH, eye[2] + dz * REACH], hit = seen(...eye, ...to, true);
    if (hit && !hit.back) continue;
    const a = local(eye), b = local(hit ? eye.map((p, k) => p + (to[k] - p) * hit.at) : to);
    const place = b.map((p) => p.toFixed(0)).join(', ');
    (wrong.get(place) ?? wrong.set(place, []).get(place)).push(`${hit ? 'the back of ' + (hit.what ?? 'a wall') : 'nothing'} at ${b.map((p) => p.toFixed(1)).join(', ')}, from ${a.map((p) => p.toFixed(1)).join(', ')}`);
  }
}
console.log('eyes', eyes, 'wrong', wrong.size, 'ms', Date.now() - t0);
for (const [, l] of wrong) console.log(l.length, l[0]);
