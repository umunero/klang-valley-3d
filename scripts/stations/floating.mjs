// Finds parts of stations that touch nothing. Prints a JSON line for each station.
import { stations, part, of, only, terrain } from './start.mjs';

const NEAR = +(process.env.NEAR ?? 0.12); // metres between two parts that count as one
for (const [i, s] of stations.list.entries()) {
  const codes = Object.values(s.st.codes);
  if (only.length ? !codes.some((c) => only.includes(c)) : i % of !== part) continue;
  try { stations.need(s); } catch (err) { console.log(JSON.stringify({ code: codes[0], error: err.message })); continue; }
  const { st } = s, parent = [], box = [], paint = [];
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) {
    if (mesh.isInstancedMesh || !mesh.geometry?.index || mesh.geometry.attributes.aAt) continue;
    const { position: p, aPaint: c } = mesh.geometry.attributes, { index } = mesh.geometry, ids = new Map(), at = new Int32Array(p.count).fill(-1);
    const node = (n) => {
      if (at[n] >= 0) return at[n];
      const x = p.getX(n) + mesh.position.x - s.x, y = p.getY(n) + mesh.position.y, z = p.getZ(n) + mesh.position.z - s.z, k = `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`;
      let id = ids.get(k);
      if (id === undefined) {
        id = parent.length; ids.set(k, id); parent.push(id);
        const u = x * st.tx + z * st.tz, v = z * st.tx - x * st.tz;
        box.push([u, y, v, u, y, v]); paint.push(c ? [0, 1, 2].map((q) => c.array[n * c.itemSize + q].toString(16).padStart(2, '0')).join('') : mesh.geometry.attributes.aGone ? 'board' : 'face');
      }
      return (at[n] = id);
    };
    for (let k = 0; k < index.count; k += 3) { const a = find(node(index.getX(k))); for (const q of [1, 2]) { const b = find(node(index.getX(k + q))); if (a !== b) parent[b] = find(a); } }
  }
  const parts = new Map();
  for (let n = 0; n < parent.length; n++) { const r = find(n), b = parts.get(r); if (!b) parts.set(r, { b: [...box[n]], c: paint[n], n: 1 }); else { b.n++; for (const q of [0, 1, 2]) { b.b[q] = Math.min(b.b[q], box[n][q]); b.b[q + 3] = Math.max(b.b[q + 3], box[n][q + 3]); } } }
  const list = [...parts.values()].sort((p, q) => p.b[0] - q.b[0]), own = list.map((_, n) => n), top = (a) => { while (own[a] !== a) a = own[a] = own[own[a]]; return a; };
  for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length && list[b].b[0] <= list[a].b[3] + NEAR; b++) { const p = list[a].b, q = list[b].b; if (q[1] <= p[4] + NEAR && q[4] >= p[1] - NEAR && q[2] <= p[5] + NEAR && q[5] >= p[2] - NEAR) { const x = top(a), y = top(b); if (x !== y) own[y] = x; } }
  const groups = new Map();
  list.forEach((p, n) => { const r = top(n), g = groups.get(r); if (!g) groups.set(r, { b: [...p.b], parts: 1, points: p.n, c: { [p.c]: p.n } }); else { g.parts++; g.points += p.n; g.c[p.c] = (g.c[p.c] ?? 0) + p.n; for (const q of [0, 1, 2]) { g.b[q] = Math.min(g.b[q], p.b[q]); g.b[q + 3] = Math.max(g.b[q + 3], p.b[q + 3]); } } });
  const all = [...groups.values()].sort((p, q) => q.points - p.points), loose = [];
  for (const g of all.slice(1)) {
    const u = (g.b[0] + g.b[3]) / 2, v = (g.b[2] + g.b[5]) / 2, x = s.x + st.tx * u - st.tz * v, z = s.z + st.tz * u + st.tx * v;
    if (st.kind !== 'under' && g.b[1] - terrain.at(x, z) < 0.6) continue; // stands on the ground
    loose.push({ u: +u.toFixed(1), v: +v.toFixed(1), y: +(g.b[1] - st.y).toFixed(2), size: [g.b[3] - g.b[0], g.b[4] - g.b[1], g.b[5] - g.b[2]].map((n) => +n.toFixed(2)), c: Object.entries(g.c).sort((p, q) => q[1] - p[1])[0][0], n: g.parts });
  }
  console.log(JSON.stringify({ code: codes[0], name: s.name, kind: st.kind, look: s.own?.file.id ?? s.own?.file.lines?.join('+') ?? null, parts: list.length, loose }));
}
