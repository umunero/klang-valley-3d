// Finds parts of stations that a passing train goes through. Prints a JSON line for each station.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { stations, part, of, only, root } from './start.mjs';

const { outline, LOOKS, familyOf } = await import(pathToFileURL(path.join(root, 'src/transit/cars.js')));
const GIVE = +(process.env.GIVE ?? 0.03);
for (const [i, s] of stations.list.entries()) {
  const codes = Object.values(s.st.codes);
  if (only.length ? !codes.some((c) => only.includes(c)) : i % of !== part) continue;
  try { stations.need(s); } catch (err) { console.log(JSON.stringify({ code: codes[0], error: err.message })); continue; }
  const { st, L } = s, family = familyOf(codes[0].replace(/[0-9A-Z]*?(\d.*)$/, '').slice(0, 2)) ?? familyOf(codes[0].slice(0, 2)), H = LOOKS[family]?.high ?? 3.6, W = st.width / 2;
  const ring = outline(W, H).filter(([x]) => x > 0), half = (y) => { for (let k = 1; k < ring.length; k++) { const [x0, y0] = ring[k - 1], [x1, y1] = ring[k]; if (y >= y0 && y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1); } return 0; };
  const top = Math.max(...ring.map((q) => q[1])), found = new Map(), reach = Math.min(L.long, ((st.lanes[0].length - 1) / 2) * 6);
  for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) {
    if (mesh.isInstancedMesh || !mesh.geometry?.index || mesh.geometry.attributes.aAt) continue;
    const { position: p, aPaint: c } = mesh.geometry.attributes, { index } = mesh.geometry, name = c ? null : mesh.geometry.attributes.aGone ? 'board' : 'face';
    for (let k = 0; k < index.count; k += 3) {
      const ids = [0, 1, 2].map((q) => index.getX(k + q)), t = ids.map((n) => { const x = p.getX(n) + mesh.position.x - s.x, z = p.getZ(n) + mesh.position.z - s.z; return [x * st.tx + z * st.tz, p.getY(n) + mesh.position.y - st.y, z * st.tx - x * st.tz]; });
      const lo = Math.min(t[0][1], t[1][1], t[2][1]), hi = Math.max(t[0][1], t[1][1], t[2][1]);
      if (hi < 0.42 || lo > top) continue;
      const vl = Math.min(t[0][2], t[1][2], t[2][2]), vh = Math.max(t[0][2], t[1][2], t[2][2]);
      if (!st.lanes.some((l) => vh > Math.min(...l) - W && vl < Math.max(...l) + W)) continue;
      const size = Math.max(Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1], t[0][2] - t[1][2]), Math.hypot(t[1][0] - t[2][0], t[1][1] - t[2][1], t[1][2] - t[2][2]), Math.hypot(t[0][0] - t[2][0], t[0][1] - t[2][1], t[0][2] - t[2][2])), n = Math.min(60, Math.max(2, Math.ceil(size / 0.3)));
      for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) {
        const q = [0, 1, 2].map((m) => t[0][m] + ((t[1][m] - t[0][m]) * a) / n + ((t[2][m] - t[0][m]) * b) / n);
        if (Math.abs(q[0]) > reach || q[1] < 0.42 || q[1] > top - GIVE) continue;
        const w = half(q[1]); let deep = -1;
        for (const l of st.lanes) deep = Math.max(deep, w - Math.abs(q[2] - L.at(l, q[0])));
        if (deep < GIVE) continue;
        const look = name ?? [0, 1, 2].map((m) => c.array[ids[0] * c.itemSize + m].toString(16).padStart(2, '0')).join('');
        const g = found.get(look) ?? { look, n: 0, deep: 0, at: null, u: [Infinity, -Infinity], y: [Infinity, -Infinity], v: [Infinity, -Infinity] };
        g.n++; if (deep > g.deep) { g.deep = deep; g.at = q.map((m) => +m.toFixed(2)); }
        for (const [m, r] of [[0, g.u], [1, g.y], [2, g.v]]) { r[0] = Math.min(r[0], +q[m].toFixed(2)); r[1] = Math.max(r[1], +q[m].toFixed(2)); }
        found.set(look, g);
      }
    }
  }
  console.log(JSON.stringify({ code: codes[0], name: s.name, kind: st.kind, stacked: !!st.stacked, look: s.own?.file.id ?? s.own?.file.lines?.join('+') ?? null, H, W: +W.toFixed(2), hits: [...found.values()].sort((a, b) => b.deep - a.deep).map((g) => ({ ...g, deep: +g.deep.toFixed(2) })) }));
}
