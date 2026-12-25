// Finds things that are drawn across the head of the stairs to the street. Prints a JSON line for each station.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { stations, part, of, only, root } from './start.mjs';

const { EXIT } = await import(pathToFileURL(path.join(root, 'shared/station.js')));
for (const [i, s] of stations.list.entries()) {
  const codes = Object.values(s.st.codes); if (s.st.kind === 'under' || (only.length ? !codes.some((c) => only.includes(c)) : i % of !== part)) continue; stations.need(s); const { st, L } = s, y = L.hall.y;
  const tris = []; for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) { if (mesh.isInstancedMesh || !mesh.geometry?.index) continue; const { position: p } = mesh.geometry.attributes, { index } = mesh.geometry; for (let k = 0; k < index.count; k += 3) { const t = [0, 1, 2].map((q) => { const i = index.getX(k + q), x = p.getX(i) + mesh.position.x - s.x, z = p.getZ(i) + mesh.position.z - s.z; return [x * st.tx + z * st.tz, p.getY(i) + mesh.position.y - st.y, z * st.tx - x * st.tz]; }); tris.push(t); } }
  const hits = [];
  for (const e of s.exits) {
    if (!e.shape || e.drop < 0.4) continue;
    const [a, c] = e.shape.step, [u, v] = e.shape.top; // the head of the stairs and the way they lead
    let hit = 0; const seen = {};
    for (let q = -EXIT / 2 + 0.45; q <= EXIT / 2 - 0.45; q += 0.23) for (const h of [0.2, 0.5, 0.8]) { // rays from 0.9 m before the head to 0.9 m behind it
      const from = [u - a * 0.9 - c * q, y + h, v - c * 0.9 + a * q], d = [a * 1.8, 0, c * 1.8];
      for (const t of tris) { const m = cross(from, d, t); if (m) { hit++; break; } }
    }
    if (hit > 3) hits.push(`${e.name} (${hit} of 33 rays)`); // up to three are a post or a rail at the edge
  }
  console.log(JSON.stringify({ code: codes[0], name: s.name, hits }));
}
function cross(o, d, [A, B, C]) { const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(det) < 1e-9) return false; const f = 1 / det, s = [o[0] - A[0], o[1] - A[1], o[2] - A[2]], u = f * (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]); if (u < 0 || u > 1) return false; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = f * (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]); if (v < 0 || u + v > 1) return false; const t = f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]); return t > 0.001 && t < 0.999; }
