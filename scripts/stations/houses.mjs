// Finds pieces of stations that go through buildings of the map. Prints a JSON line for each station.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { stations, part, of, only, terrain, root } from './start.mjs';

const load = (f) => import(pathToFileURL(path.join(root, f))), { fileOf, takeTile } = await load('shared/pack.js'), { decode } = await load('src/world/tile.js'), { mend } = await load('shared/stations.js');
const data = (p) => fs.readFileSync(path.join(root, 'public/data', p)), files = new Set(JSON.parse(data('ground.json')).files), tiles = new Map();
const mended = /mend\(/.test(fs.readFileSync(path.join(root, 'src/world/tile.js'), 'utf8'));
const tile = (tx, tz) => { const k = `${tx}_${tz}`; if (!tiles.has(k)) { const f = fileOf(tx, tz, files); let t = null; if (f) { t = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${f}.bin`), tx, tz))), tx, tz); if (!mended) t = mend(t) ?? t; } tiles.set(k, t); } return tiles.get(k); };
const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
const deepIn = (r, x, z) => { let d = Infinity; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ax = r[j], az = r[j + 1], dx = r[i] - ax, dz = r[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
for (const [i, s] of stations.list.entries()) {
  const codes = Object.values(s.st.codes);
  if (s.st.kind === 'under' || (only.length ? !codes.some((c) => only.includes(c)) : i % of !== part)) continue;
  try { stations.need(s); } catch (err) { console.log(JSON.stringify({ code: codes[0], error: err.message })); continue; }
  const { st } = s, houses = [], R = 130;
  for (let tx = Math.floor((s.x - R - 160) / 1000); tx <= Math.floor((s.x + R + 160) / 1000); tx++) for (let tz = Math.floor((s.z - R - 160) / 1000); tz <= Math.floor((s.z + R + 160) / 1000); tz++) {
    const t = tile(tx, tz); if (!t) continue;
    for (const b of t.buildings) {
      const rings = b.rings.map((r) => Float64Array.from(r, (v, k) => v + (k % 2 ? t.oz : t.ox))), o = rings[0];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, low = Infinity, high = -Infinity;
      for (let k = 0; k < o.length; k += 2) { x0 = Math.min(x0, o[k]); x1 = Math.max(x1, o[k]); z0 = Math.min(z0, o[k + 1]); z1 = Math.max(z1, o[k + 1]); const g = terrain.at(o[k], o[k + 1]); low = Math.min(low, g); high = Math.max(high, g); }
      if (x0 > s.x + R || x1 < s.x - R || z0 > s.z + R || z1 < s.z - R) continue;
      const floor = (low + high) / 2;
      houses.push({ rings, x0, x1, z0, z1, top: floor + b.h, bottom: b.min <= 0 ? low - 0.5 : floor + b.min, h: b.h, min: b.min, style: b.style, n: 0, deep: 0, looks: {}, u: [Infinity, -Infinity], y: [Infinity, -Infinity], v: [Infinity, -Infinity] });
    }
  }
  if (!houses.length) { console.log(JSON.stringify({ code: codes[0], name: s.name, hits: [] })); continue; }
  for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) {
    if (mesh.isInstancedMesh || !mesh.geometry?.index) continue;
    const { position: p, aPaint: c } = mesh.geometry.attributes, { index } = mesh.geometry;
    for (let k = 0; k < index.count; k += 3) {
      const ids = [0, 1, 2].map((q) => index.getX(k + q)), t = ids.map((n) => [p.getX(n) + mesh.position.x, p.getY(n) + mesh.position.y, p.getZ(n) + mesh.position.z]);
      const lo = [0, 1, 2].map((m) => Math.min(t[0][m], t[1][m], t[2][m])), hi = [0, 1, 2].map((m) => Math.max(t[0][m], t[1][m], t[2][m]));
      const close = houses.filter((h) => h.x0 < hi[0] && h.x1 > lo[0] && h.z0 < hi[2] && h.z1 > lo[2] && h.top > lo[1] && h.bottom < hi[1]);
      if (!close.length) continue;
      const long = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), n = Math.min(80, Math.max(1, Math.ceil(long / 0.7)));
      for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) {
        const q = [0, 1, 2].map((m) => t[0][m] + ((t[1][m] - t[0][m]) * a) / n + ((t[2][m] - t[0][m]) * b) / n);
        if (q[1] < terrain.at(q[0], q[2]) + 0.4) continue;
        for (const h of close) {
          if (q[1] < h.bottom + 0.2 || q[1] > h.top - 0.2 || q[0] < h.x0 || q[0] > h.x1 || q[2] < h.z0 || q[2] > h.z1) continue;
          if (!h.rings.reduce((w, r) => w !== inRing(r, q[0], q[2]), false)) continue;
          const deep = Math.min(...h.rings.map((r) => deepIn(r, q[0], q[2]))); if (deep < 0.3) continue;
          h.n++; h.deep = Math.max(h.deep, deep);
          const look = c ? [0, 1, 2].map((m) => c.array[ids[0] * c.itemSize + m].toString(16).padStart(2, '0')).join('') : 'board'; h.looks[look] = (h.looks[look] ?? 0) + 1;
          const dx = q[0] - s.x, dz = q[2] - s.z;
          for (const [v, r] of [[dx * st.tx + dz * st.tz, h.u], [q[1] - st.y, h.y], [dz * st.tx - dx * st.tz, h.v]]) { r[0] = Math.min(r[0], +v.toFixed(1)); r[1] = Math.max(r[1], +v.toFixed(1)); }
        }
      }
    }
  }
  console.log(JSON.stringify({ code: codes[0], name: s.name, look: s.own?.file.id ?? s.own?.file.lines?.join('+') ?? null, hits: houses.filter((h) => h.n > 2).sort((a, b) => b.n - a.n).map((h) => ({ n: h.n, deep: +h.deep.toFixed(1), h: h.h, min: h.min, style: h.style, u: h.u, y: h.y, v: h.v, by: Object.entries(h.looks).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, b]) => `${a} ${b}`).join(', ') })) }));
}
