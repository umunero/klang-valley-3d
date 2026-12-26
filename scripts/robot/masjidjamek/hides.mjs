// Which board hides a sign? hides.mjs part u v face metres
const { boards, AG, KJ, passage } = await import('../../../tests/jamek.js');
const { toWorld } = await import('../../../shared/station.js');
const own = (st, [x, y, z]) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx, y]; };
const [part, u, v, face, far] = process.argv.slice(2);
const s = passage.signs.find((q) => q.part === part && Math.abs(q.u - u) < 0.3 && Math.abs(q.v - v) < 0.3 && q.face.map((n) => n + 0).join() === face);
const st = passage.stations[s.f], eye = [s.u - s.face[0] * far, s.v - s.face[1] * far, s.floor + 1.6];
const w = s.wide / 2 - 0.12, across = [s.face[1], s.face[0]];
const pts = [[-w, s.low + 0.12], [w, s.low + 0.12], [w, s.top - 0.12], [-w, s.top - 0.12], [0, (s.low + s.top) / 2]].map(([k, y]) => [s.u + across[0] * k - s.face[0] * 0.07, s.v + across[1] * k - s.face[1] * 0.07, y]);
for (const b of boards) {
  const c = b.map((p) => own(st, p)), lo = [0, 1, 2].map((i) => Math.min(...c.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...c.map((p) => p[i])));
  const flat = hi[0] - lo[0] < hi[1] - lo[1] ? 0 : 1, o = 1 - flat;
  for (const [i, p] of pts.entries()) {
    const t = (lo[flat] - eye[flat]) / (p[flat] - eye[flat]);
    if (!(t > 0.02 && t < 0.98)) continue;
    const q = eye.map((e, k) => e + (p[k] - e) * t);
    if (q[o] > lo[o] && q[o] < hi[o] && q[2] > lo[2] && q[2] < hi[2]) console.log('point', i, 'behind the board u', lo[0].toFixed(2), hi[0].toFixed(2), 'v', lo[1].toFixed(2), hi[1].toFixed(2), 'h', (lo[2] - s.floor).toFixed(2), (hi[2] - s.floor).toFixed(2));
  }
}
