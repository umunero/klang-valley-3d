// node bukitbintang/slip.mjs "u,y,v|u,y,v|21" [u,y,v] [reach]: what lies around the place where a line from the second to the first point passes a height
await import('../../../tests/looks.js');
const { by, stations } = await import('../../../tests/place.js');
const { toWorld } = await import('../../../shared/station.js');
const st = by('KG18A'), s = stations.list[st.id]; stations.need(s);
const base = st.ys[0], local = (x, y, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, y - base, dz * st.tx - dx * st.tz]; };
const tris = [];
for (const mesh of [...s.outer.objects, ...s.inner.objects]) {
  if (mesh.isInstancedMesh || mesh.material.transparent || !mesh.geometry.index) continue;
  const { attributes: { position: p, aPaint: c, aInfo: f }, index } = mesh.geometry, o = mesh.position;
  for (let i = 0; i < index.count; i += 3) { const ids = [0, 1, 2].map((k) => index.getX(i + k)); tris.push({ p: ids.map((n) => local(p.getX(n) + o.x, p.getY(n) + o.y, p.getZ(n) + o.z)), look: c ? [0, 1, 2].map((m) => c.array[ids[0] * c.itemSize + m].toString(16).padStart(2, '0')).join('') : 'board' }); }
}
const near = (P, r) => tris.filter(({ p }) => { const lo = [0, 1, 2].map((k) => Math.min(...p.map((q) => q[k])) - r), hi = [0, 1, 2].map((k) => Math.max(...p.map((q) => q[k])) + r); return P.every((x, k) => x > lo[k] && x < hi[k]); });
if (process.argv[3]) {
  const P = process.argv[3].split(',').map(Number), n3 = ([a, b, c]) => { const e = [0, 1, 2].map((k) => b[k] - a[k]), f = [0, 1, 2].map((k) => c[k] - a[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); return n.map((x) => (x / l).toFixed(2)); };
  for (const { p, look } of near(P, +(process.argv[4] ?? 0.1))) console.log(look, 'n', n3(p).join(','), p.map((q) => q.map((x) => x.toFixed(3)).join(',')).join(' | '));
}
const lines = (process.argv[2]).split(';').map((q) => q.split('|').map((w) => w.split(',').map(Number)));
for (const [to, from, y = [21]] of lines) {
  const k = (y[0] - from[1]) / (to[1] - from[1]), P = from.map((x, n) => x + (to[n] - x) * k);
  console.log('ray from', from.join(','), 'passes', y[0], 'at', P.map((x) => x.toFixed(3)).join(', '));
  for (const { p, look } of near(P, 0.06).slice(0, 14)) console.log('    ', look, p.map((q) => q.map((x) => x.toFixed(3)).join(',')).join(' | '));
}
