// Finds faces that lie in one plane and look different: they flicker when somebody walks. GAP: how close two planes have to be, in metres. Prints a JSON line for each station.
import { stations, part, of, only } from './start.mjs';

const GAP = +(process.env.GAP ?? 0.0008), LEAST = +(process.env.LEAST ?? 0.002);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const areaOf = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; };
function common(p, q) { // the shared part of two triangles in the plane
  if (areaOf(q) < 0) q = [q[2], q[1], q[0]];
  let out = p;
  for (let i = 0; i < 3 && out.length; i++) {
    const a = q[i], b = q[(i + 1) % 3], ex = b[0] - a[0], ey = b[1] - a[1], side = (r) => ex * (r[1] - a[1]) - ey * (r[0] - a[0]), next = [];
    for (let k = 0; k < out.length; k++) {
      const c = out[k], d = out[(k + 1) % out.length], sc = side(c), sd = side(d);
      if (sc >= 0) next.push(c);
      if (sc * sd < 0) { const t = sc / (sc - sd); next.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]); }
    }
    out = next;
  }
  return out.length > 2 ? out : null;
}
function hits(o, d, far, tris) {
  for (const t of tris) {
    const e1 = t.e1, e2 = t.e2, h = cross(d, e2), a = dot(e1, h);
    if (Math.abs(a) < 1e-9) continue;
    const f = 1 / a, s = sub(o, t.p[0]), u = f * dot(s, h);
    if (u < 0 || u > 1) continue;
    const q = cross(s, e1), v = f * dot(d, q);
    if (v < 0 || u + v > 1) continue;
    const r = f * dot(e2, q);
    if (r > 1e-4 && r < far) return true;
  }
  return false;
}
// Is there a floor to stand on under a place: the first thing below it, not deeper than 4 m, looks up.
function floorUnder(o, tris) {
  let best = 4, up = false;
  for (const t of tris) {
    if (Math.max(t.p[0][0], t.p[1][0], t.p[2][0]) < o[0] || Math.min(t.p[0][0], t.p[1][0], t.p[2][0]) > o[0] || Math.max(t.p[0][2], t.p[1][2], t.p[2][2]) < o[2] || Math.min(t.p[0][2], t.p[1][2], t.p[2][2]) > o[2]) continue;
    if (Math.abs(t.n[1]) < 0.3) continue;
    const y = t.p[0][1] - (t.n[0] * (o[0] - t.p[0][0]) + t.n[2] * (o[2] - t.p[0][2])) / t.n[1], r = o[1] - y;
    if (r <= 0 || r >= best) continue;
    const s = t.p.map((p) => [p[0] - o[0], p[2] - o[2]]), c = [0, 1, 2].map((k) => s[k][0] * s[(k + 1) % 3][1] - s[k][1] * s[(k + 1) % 3][0]);
    if (!(c.every((q) => q >= -1e-9) || c.every((q) => q <= 1e-9))) continue;
    best = r; up = t.n[1] > 0;
  }
  return best < 4 && up;
}
for (const [i, s] of stations.list.entries()) {
  const codes = Object.values(s.st.codes);
  if (only.length ? !codes.some((c) => only.includes(c)) : i % of !== part) continue;
  try { stations.need(s); } catch (err) { console.log(JSON.stringify({ code: codes[0], error: err.message })); continue; }
  const { st } = s, tris = [], planes = new Map();
  for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) {
    if (mesh.isInstancedMesh || !mesh.geometry?.index || mesh.geometry.attributes.aAt || mesh.material?.transparent) continue;
    const { position: p, aPaint: c, aInfo: f } = mesh.geometry.attributes, { index } = mesh.geometry, board = !c, both = mesh.material?.side === 2;
    for (let k = 0; k < index.count; k += 3) {
      const ids = [0, 1, 2].map((q) => index.getX(k + q)), pts = ids.map((n) => { const x = p.getX(n) + mesh.position.x - s.x, y = p.getY(n) + mesh.position.y - st.y, z = p.getZ(n) + mesh.position.z - s.z; return [x * st.tx + z * st.tz, y, z * st.tx - x * st.tz]; });
      const e1 = sub(pts[1], pts[0]), e2 = sub(pts[2], pts[0]), n = cross(e1, e2), l = Math.hypot(...n);
      if (l < 2e-4) continue;
      n[0] /= l; n[1] /= l; n[2] /= l;
      const look = board ? 'board' : [0, 1, 2].map((q) => c.array[ids[0] * c.itemSize + q].toString(16).padStart(2, '0')).join(''), kind = f ? f.array[ids[0] * f.itemSize] % 128 : -1;
      const light = f ? [f.array[ids[0] * f.itemSize + 1], f.array[ids[0] * f.itemSize + 2], c.array[ids[0] * c.itemSize + 3]] : null;
      tris.push({ p: pts, e1, e2, n, d: dot(n, pts[0]), look, kind, light, both, which });
    }
  }
  // Which plane: the direction with a plus in front, and how far away.
  for (const t of tris) {
    let k = t.n.map((q) => Math.round(q * 250)), sign = 1;
    if (k[0] < 0 || (k[0] === 0 && (k[1] < 0 || (k[1] === 0 && k[2] < 0)))) { sign = -1; k = k.map((q) => -q); }
    t.sign = sign; t.far = t.d * sign; t.key = k.map((q) => q || 0).join();
    const l = planes.get(t.key); if (l) l.push(t); else planes.set(t.key, [t]);
  }
  const found = new Map();
  for (const l of planes.values()) {
    if (l.length < 2) continue;
    const n = l[0].n.map((q) => q * l[0].sign), a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ux = cross(a, n), ul = Math.hypot(...ux), U = ux.map((q) => q / ul), V = cross(n, U);
    for (const t of l) { t.q = t.p.map((p) => [dot(p, U), dot(p, V)]); if (areaOf(t.q) < 0) t.q.reverse(); t.b = [Math.min(t.q[0][0], t.q[1][0], t.q[2][0]), Math.min(t.q[0][1], t.q[1][1], t.q[2][1]), Math.max(t.q[0][0], t.q[1][0], t.q[2][0]), Math.max(t.q[0][1], t.q[1][1], t.q[2][1])]; }
    l.sort((p, q) => p.far - q.far);
    for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length && l[y].far - l[x].far < GAP; y++) {
      const p = l[x], q = l[y];
      if (p.b[0] >= q.b[2] || q.b[0] >= p.b[2] || p.b[1] >= q.b[3] || q.b[1] >= p.b[3]) continue;
      if (p.sign !== q.sign && !p.both && !q.both) continue;
      const rgb = (t) => [0, 2, 4].map((k) => parseInt(t.look.slice(k, k + 2), 16)), dc = p.look === 'board' || q.look === 'board' ? (p.look === q.look ? 0 : 200) : Math.hypot(...sub(rgb(p), rgb(q)));
      const dl = p.light && q.light ? Math.max(...p.light.map((v, k) => Math.abs(v - q.light[k]))) : 0;
      if (dc < 14 && dl < 60 && p.kind === q.kind) continue;
      const c = common(p.q, q.q); if (!c) continue;
      const area = Math.abs(areaOf(c)); if (area < LEAST) continue;
      const m = c.reduce((r, k) => [r[0] + k[0] / c.length, r[1] + k[1] / c.length], [0, 0]), at = [0, 1, 2].map((k) => U[k] * m[0] + V[k] * m[1] + n[k] * p.far);
      const face = Math.abs(n[1]) > 0.9 ? (p.sign * n[1] > 0 ? 'up' : 'down') : Math.abs(n[0]) > 0.9 ? 'end' : Math.abs(n[2]) > 0.9 ? 'side' : 'slant';
      const id = [[`${p.look}/${p.kind}`, `${q.look}/${q.kind}`].sort().join(' + '), face, p.sign === q.sign ? '' : 'back to back'].join(' ');
      const g = found.get(id) ?? { id, area: 0, n: 0, dc: Math.round(dc), dl, spots: [] };
      g.area += area; g.n++; g.spots.push({ area, at, dirs: p.sign === q.sign ? [n.map((k) => k * p.sign)] : [n, n.map((k) => -k)], gap: q.far - p.far }); found.set(id, g);
    }
  }
  const out = [];
  for (const g of found.values()) {
    // Can anybody see it? From the middle of a shared part one ray out of nine has to get 1.2 m far.
    g.spots.sort((a, b) => b.area - a.area);
    let seen = null;
    for (const spot of g.spots.slice(0, 12)) {
      const close = tris.filter((t) => t.p.some((p) => Math.abs(p[0] - spot.at[0]) < 40) && [0, 1, 2].every((k) => Math.min(t.p[0][k], t.p[1][k], t.p[2][k]) < spot.at[k] + 1.3 && Math.max(t.p[0][k], t.p[1][k], t.p[2][k]) > spot.at[k] - 1.3));
      for (const n of spot.dirs) {
        const a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], x = cross(a, n), y = cross(n, x), from = spot.at.map((p, k) => p + n[k] * 0.004);
        for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const d = [0, 1, 2].map((k) => n[k] + x[k] * i * 1.2 + y[k] * j * 1.2), dl = Math.hypot(...d);
          if (hits(from, d.map((p) => p / dl), 1.2, close)) continue;
          const eye = from.map((p, k) => p + (d[k] / dl) * 1.12);
          if (st.kind === 'under' && !floorUnder(eye, tris)) continue; // below the ground nobody stands behind a wall or under the floor
          const room = tris.filter((t) => [0, 1, 2].every((k) => Math.min(t.p[0][k], t.p[1][k], t.p[2][k]) < eye[k] + 1.3 && Math.max(t.p[0][k], t.p[1][k], t.p[2][k]) > eye[k] - 1.3));
          if ([[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].every((d) => hits(eye, d, 1.2, room))) continue; // inside a column or a box
          seen = spot; spot.eye = eye; break;
        }
        if (seen) break;
      }
      if (seen) break;
    }
    if (seen) out.push({ id: g.id, area: +g.area.toFixed(3), n: g.n, dc: g.dc, dl: g.dl, at: seen.at.map((p) => +p.toFixed(2)), eye: seen.eye.map((p) => +p.toFixed(2)), spot: +seen.area.toFixed(3), gap: +(seen.gap * 1000).toFixed(2) });
  }
  out.sort((a, b) => b.area - a.area);
  console.log(JSON.stringify({ code: codes[0], name: s.name, kind: st.kind, look: s.own?.file.id ?? s.own?.file.lines?.join('+') ?? null, tris: tris.length, flicker: out }));
}
