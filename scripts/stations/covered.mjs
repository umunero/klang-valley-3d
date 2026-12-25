// Finds signs, boards and adverts with something right in front of them. Prints a JSON line for each station.
import { stations, part, of, only } from './start.mjs';

const FAR = +(process.env.FAR ?? 0.6), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
for (const [i, s] of stations.list.entries()) {
  const codes = Object.values(s.st.codes);
  if (only.length ? !codes.some((c) => only.includes(c)) : i % of !== part) continue;
  try { stations.need(s); } catch (err) { console.log(JSON.stringify({ code: codes[0], error: err.message })); continue; }
  const { st } = s, tris = [], signs = [];
  for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) {
    if (mesh.isInstancedMesh || !mesh.geometry?.index || mesh.geometry.attributes.aAt || mesh.material?.transparent) continue;
    const { position: p, aPaint: c, uv } = mesh.geometry.attributes, { index } = mesh.geometry;
    const at = (n) => { const x = p.getX(n) + mesh.position.x - s.x, z = p.getZ(n) + mesh.position.z - s.z; return [x * st.tx + z * st.tz, p.getY(n) + mesh.position.y - st.y, z * st.tx - x * st.tz]; };
    for (let k = 0; k < index.count; k += 3) {
      const ids = [0, 1, 2].map((q) => index.getX(k + q)), t = ids.map(at), e1 = sub(t[1], t[0]), e2 = sub(t[2], t[0]);
      const look = c ? [0, 1, 2].map((m) => c.array[ids[0] * c.itemSize + m].toString(16).padStart(2, '0')).join('') : 'board';
      tris.push({ p: t, e1, e2, look, lo: [0, 1, 2].map((m) => Math.min(t[0][m], t[1][m], t[2][m])), hi: [0, 1, 2].map((m) => Math.max(t[0][m], t[1][m], t[2][m])) });
      if (c || !uv || k % 6 || k + 3 >= index.count) continue;
      const id4 = index.getX(k + 5), du = Math.abs(uv.getX(ids[1]) - uv.getX(ids[0])) + Math.abs(uv.getX(ids[2]) - uv.getX(ids[1])), dv = Math.abs(uv.getY(ids[2]) - uv.getY(ids[1])) + Math.abs(uv.getY(ids[1]) - uv.getY(ids[0]));
      if (du < 0.004 || dv < 0.004) continue; // the dark back or side of a board
      const q = [...t, at(id4)], n = cross(e1, e2), l = Math.hypot(...n); if (l < 0.02) continue;
      signs.push({ q, n: n.map((m) => m / l), w: Math.hypot(...e1), h: Math.hypot(...sub(t[2], t[1])), which });
    }
  }
  const out = [];
  for (const g of signs) {
    const lo = [0, 1, 2].map((m) => Math.min(...g.q.map((p) => p[m]), ...g.q.map((p) => p[m] + g.n[m] * FAR)) - 0.01), hi = [0, 1, 2].map((m) => Math.max(...g.q.map((p) => p[m]), ...g.q.map((p) => p[m] + g.n[m] * FAR)) + 0.01);
    const close = tris.filter((t) => [0, 1, 2].every((m) => t.hi[m] >= lo[m] && t.lo[m] <= hi[m]));
    let hid = 0, all = 0, near = FAR; const by = {};
    for (let a = 0; a < 12; a++) for (let b = 0; b < 5; b++) {
      const x = (a + 0.5) / 12, y = (b + 0.5) / 5, o = [0, 1, 2].map((m) => (g.q[0][m] * (1 - x) + g.q[1][m] * x) * (1 - y) + (g.q[3][m] * (1 - x) + g.q[2][m] * x) * y + g.n[m] * 0.004);
      all++;
      let best = FAR, who = null;
      for (const t of close) {
        const h = cross(g.n, t.e2), d = dot(t.e1, h); if (Math.abs(d) < 1e-9) continue;
        const f = 1 / d, r = sub(o, t.p[0]), u = f * dot(r, h); if (u < 0 || u > 1) continue;
        const c = cross(r, t.e1), v = f * dot(g.n, c); if (v < 0 || u + v > 1) continue;
        const e = f * dot(t.e2, c); if (e > 0 && e < best) { best = e; who = t.look; }
      }
      if (who) { hid++; near = Math.min(near, best); by[who] = (by[who] ?? 0) + 1; }
    }
    if (hid / all < 0.08) continue;
    const m = [0, 1, 2].map((k) => +(g.q.reduce((r, p) => r + p[k], 0) / 4).toFixed(2));
    out.push({ at: m, n: g.n.map((k) => +k.toFixed(2)), size: [+g.w.toFixed(2), +g.h.toFixed(2)], hid: +(hid / all).toFixed(2), near: +near.toFixed(3), by: Object.entries(by).sort((a, b) => b[1] - a[1])[0][0], which: g.which });
  }
  console.log(JSON.stringify({ code: codes[0], name: s.name, kind: st.kind, look: s.own?.file.id ?? s.own?.file.lines?.join('+') ?? null, signs: signs.length, covered: out }));
}
