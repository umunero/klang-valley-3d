// node bukitbintang/ray.mjs u,y,v u,y,v : all that a ray meets on its way, in order
await import('../../../tests/looks.js');
const { by, stations } = await import('../../../tests/place.js');
const st = by('KG18A'), s = stations.list[st.id]; stations.need(s);
const base = st.ys[0], local = (x, y, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, y - base, dz * st.tx - dx * st.tz]; };
const [A, B] = process.argv.slice(2, 4).map((q) => q.split(',').map(Number)), D = B.map((x, k) => x - A[k]), l = Math.hypot(...D), out = [];
for (const mesh of [...s.outer.objects, ...s.inner.objects]) {
  if (mesh.isInstancedMesh || !mesh.geometry.index) continue;
  const { attributes: { position: p, aPaint: c }, index } = mesh.geometry, o = mesh.position;
  for (let i = 0; i < index.count; i += 3) {
    const ids = [0, 1, 2].map((k) => index.getX(i + k)), [a, b, d] = ids.map((n) => local(p.getX(n) + o.x, p.getY(n) + o.y, p.getZ(n) + o.z));
    const e = b.map((x, k) => x - a[k]), f = d.map((x, k) => x - a[k]), P = [D[1] * f[2] - D[2] * f[1], D[2] * f[0] - D[0] * f[2], D[0] * f[1] - D[1] * f[0]], det = e[0] * P[0] + e[1] * P[1] + e[2] * P[2];
    if (Math.abs(det) < 1e-9) continue;
    const T = A.map((x, k) => x - a[k]), q = (T[0] * P[0] + T[1] * P[1] + T[2] * P[2]) / det; if (q < 0 || q > 1) continue;
    const Q = [T[1] * e[2] - T[2] * e[1], T[2] * e[0] - T[0] * e[2], T[0] * e[1] - T[1] * e[0]], r = (D[0] * Q[0] + D[1] * Q[1] + D[2] * Q[2]) / det; if (r < 0 || q + r > 1) continue;
    const t = (f[0] * Q[0] + f[1] * Q[1] + f[2] * Q[2]) / det; if (t < 0) continue;
    out.push([t * l, A.map((x, k) => (x + D[k] * t).toFixed(3)).join(', '), c ? [0, 1, 2].map((m) => c.array[ids[0] * c.itemSize + m].toString(16).padStart(2, '0')).join('') : 'board', mesh.material.transparent ? 'glass' : '', det < 0 ? 'back' : 'front']);
  }
}
for (const o of out.sort((p, q) => p[0] - q[0]).slice(0, 12)) console.log(o[0].toFixed(2), o.slice(1).join(' | '));
console.log(out.length, 'hits');
