// node ray.mjs '<json: a list of [name, [u,y,v] eye, [u,y,v] through, how far]>': all surfaces of the station along a ray, in plan coordinates (front or back)
// Start it in the folder of the game.
import { pathToFileURL } from 'node:url';
const here = pathToFileURL(process.cwd() + '/').href, R = here + 'tests/', { toWorld } = await import(here + 'shared/station.js');
await import(R + 'looks.js'); const { by, stations } = await import(R + 'place.js'), { look } = await import(R + 'drawn.js');
const st = by('KG18A'); stations.need(stations.list[st.id]);
const { around, seen } = look([st]), base = st.ys[0];
const local = ([x, y, z]) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, y - base, dz * st.tx - dx * st.tz]; };
for (const [name, eye, through, far = 12] of JSON.parse(process.argv[2])) {
  const [a, b] = [eye, through].map(([u, y, v]) => { const [x, z] = toWorld(st, u, v); return [x, base + y, z]; }), d = Math.hypot(...a.map((p, k) => b[k] - p)), way = a.map((p, k) => (b[k] - p) / d);
  let from = 0; const out = [];
  for (let i = 0; i < 6 && from < far; i++) {
    const p = a.map((q, k) => q + way[k] * from), e = a.map((q, k) => q + way[k] * far); around({ x: p[0], y: p[1], z: p[2] }, far);
    const hit = seen(...p, ...e, true); if (!hit) break;
    const t = from + hit.at * (far - from), q = local(a.map((c, k) => c + way[k] * t)); out.push(`${t.toFixed(3)} m ${hit.back ? 'BACK' : 'front'} ${hit.what} at ${q.map((c) => c.toFixed(3)).join(', ')}`); from = t + 0.002;
  }
  console.log(name, `(through at ${d.toFixed(3)} m)`); for (const o of out) console.log('   ', o);
}
process.exit(0);
