// Finds what people walk through, and what stops them without being seen. Prints a JSON line for each station.
import { stations, part, of, only, world, terrain } from './start.mjs';

const R = 0.32, TALL = 1.75, MARGIN = +(process.env.MARGIN ?? 0.36), STEP = +(process.env.STEP ?? 0.2), FLOOR = 1.05, CELL = 2;
for (const [i, s] of stations.list.entries()) {
  const codes = Object.values(s.st.codes);
  if (only.length ? !codes.some((c) => only.includes(c)) : i % of !== part) continue;
  try { stations.need(s); } catch (err) { console.log(JSON.stringify({ code: codes[0], error: err.message })); continue; }
  const { st, L } = s, solids = world.solids, all = [...solids.extras];
  world.underground = st.kind === 'under';
  const W = (u, v) => [st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v], P = (x, z) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
  // walls and floors in small boxes, so that each question is answered from a few pieces
  const walls = new Map(), floors = new Map(), put = (map, k, v) => { const l = map.get(k); if (l) l.push(v); else map.set(k, [v]); };
  for (const e of all) {
    if (Math.abs(e.x - s.x) > e.r + 260 || Math.abs(e.z - s.z) > e.r + 260) continue;
    for (let k = 0; k < e.walls.length; k += 6) { const w = e.walls.subarray(k, k + 6); for (let a = Math.floor((Math.min(w[0], w[2]) - 0.6) / CELL); a <= Math.floor((Math.max(w[0], w[2]) + 0.6) / CELL); a++) for (let b = Math.floor((Math.min(w[1], w[3]) - 0.6) / CELL); b <= Math.floor((Math.max(w[1], w[3]) + 0.6) / CELL); b++) put(walls, a * 100003 + b, w); }
    for (let k = 0; k < e.floors.length; k += 9) { const w = e.floors.subarray(k, k + 9); for (let a = Math.floor((Math.min(w[0], w[3], w[6]) - 0.1) / CELL); a <= Math.floor((Math.max(w[0], w[3], w[6]) + 0.1) / CELL); a++) for (let b = Math.floor((Math.min(w[1], w[4], w[7]) - 0.1) / CELL); b <= Math.floor((Math.max(w[1], w[4], w[7]) + 0.1) / CELL); b++) put(floors, a * 100003 + b, w); }
  }
  const boxes = new Map(), none = new Float64Array(0), join = (l) => { if (!l) return none; const o = new Float64Array(l.reduce((n, w) => n + w.length, 0)); let n = 0; for (const w of l) { o.set(w, n); n += w.length; } return o; };
  const here = (x, z) => { const a = Math.floor(x / CELL), b = Math.floor(z / CELL), k = a * 100003 + b; let q = boxes.get(k); if (!q) boxes.set(k, (q = new Set([{ x: (a + 0.5) * CELL, z: (b + 0.5) * CELL, r: CELL, walls: join(walls.get(k)), floors: join(floors.get(k)), over: none, on: true, since: 0 }]))); solids.extras = q; };
  // what is drawn, only pieces that stand upright or lie at a slope
  const drawn = new Map(), G = 0.5;
  for (const which of ['outer', 'inner']) for (const mesh of s[which]?.objects ?? []) {
    if (mesh.isInstancedMesh || !mesh.geometry?.index || mesh.geometry.attributes.aAt || mesh.visible === false) continue;
    const { position: p, aPaint: c } = mesh.geometry.attributes, { index } = mesh.geometry;
    for (let k = 0; k < index.count; k += 3) {
      const ids = [0, 1, 2].map((q) => index.getX(k + q)), t = ids.map((n) => { const x = p.getX(n) + mesh.position.x, z = p.getZ(n) + mesh.position.z, [u, v] = P(x, z); return [u, p.getY(n) + mesh.position.y, v]; });
      const lo = [0, 1, 2].map((m) => Math.min(t[0][m], t[1][m], t[2][m])), hi = [0, 1, 2].map((m) => Math.max(t[0][m], t[1][m], t[2][m]));
      if (hi[1] - lo[1] < 0.03) continue;
      const q = { t, lo, hi, look: c ? [0, 1, 2].map((m) => c.array[ids[0] * c.itemSize + m].toString(16).padStart(2, '0')).join('') + '/' + c.array[ids[0] * c.itemSize + 3] : 'board' };
      for (let a = Math.floor((lo[0] - 0.6) / G); a <= Math.floor((hi[0] + 0.6) / G); a++) for (let b = Math.floor((lo[2] - 0.6) / G); b <= Math.floor((hi[2] + 0.6) / G); b++) put(drawn, a * 100003 + b, q);
    }
  }
  // does a level line from (u, v) by (du, dv) at a height go through something drawn?
  const crosses = (u, y, v, du, dv, most = 1) => {
    const l = drawn.get(Math.floor(u / G) * 100003 + Math.floor(v / G)); if (!l) return null;
    let best = most, who = null;
    for (const q of l) {
      if (q.lo[1] > y || q.hi[1] < y) continue;
      const [A, B, C] = q.t, e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const h = [-dv * e2[1], dv * e2[0] - du * e2[2], du * e2[1]], d = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(d) < 1e-10) continue;
      const r = [u - A[0], y - A[1], v - A[2]], f = 1 / d, a = f * (r[0] * h[0] + r[1] * h[1] + r[2] * h[2]); if (a < 0 || a > 1) continue;
      const c = [r[1] * e1[2] - r[2] * e1[1], r[2] * e1[0] - r[0] * e1[2], r[0] * e1[1] - r[1] * e1[0]], b = f * (du * c[0] + dv * c[2]); if (b < 0 || a + b > 1) continue;
      const w = f * (e2[0] * c[0] + e2[1] * c[1] + e2[2] * c[2]); if (w >= 0 && w <= best) { best = w; who = q.look; }
    }
    return who && { who, far: best };
  };
  const edge = (u, v, y) => {
    if (Math.abs(u) > L.long + 0.5) return v;
    for (const [n, p] of L.platforms.entries()) {
      if (Math.abs(y - (st.stacked ? st.ys[n] : st.y) - FLOOR) > 0.35) continue;
      if (p.edges[0] >= 0) { const gap = v - p.a(u); if (gap <= MARGIN && gap >= -1.6) v = p.a(u) + MARGIN; }
      if (p.edges[1] >= 0) { const gap = p.b(u) - v; if (gap <= MARGIN && gap >= -1.6) v = p.b(u) - MARGIN; }
    }
    return v;
  };
  const seen = new Set(), list = [], ghosts = [], blind = [];
  const start = (u, v, y) => { const [x, z] = W(u, v); here(x, z); const p = solids.push(x, z, R, y + 0.45, y + TALL), f = solids.floor(p.x, p.z, y, 0.6); if (f === -Infinity || Math.abs(f - y) > 0.6) return; const [a, b] = P(p.x, p.z); list.push([Math.round(a / STEP), Math.round(b / STEP), f, 0, a, b]); };
  for (const [n, p] of L.platforms.entries()) for (const u of [-34, -29, 29, 34, 4 - L.long, L.long - 4]) if (!L.stairs.some((q) => u > Math.min(q.u0, q.u1) - 1 && u < Math.max(q.u0, q.u1) + 1)) start(u, (p.a(u) + p.b(u)) / 2, (st.stacked ? st.ys[n] : st.y) + FLOOR);
  const reach = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let n = 0; n < list.length && n < 400000; n++) {
    const [a, b, y, road, pu, pv, hit] = list[n], key = `${a},${b},${Math.round(y / 0.8)}`;
    if (seen.has(key)) continue; seen.add(key);
    const u = a * STEP, v = b * STEP;
    reach[0] = Math.min(reach[0], u); reach[1] = Math.max(reach[1], u); reach[2] = Math.min(reach[2], v); reach[3] = Math.max(reach[3], v); reach[4] = Math.min(reach[4], y - st.y); reach[5] = Math.max(reach[5], y - st.y);
    if (!road && !hit) for (const h of [0.55, 0.95, 1.35]) { let g = null; for (const [du, dv] of [[0.2, 0], [0, 0.2]]) { g = crosses(pu - du / 2, y + h, pv - dv / 2, du, dv); if (g) break; } if (g) { ghosts.push([pu, y - st.y + h, pv, g.who]); break; } }
    for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nu = u + da * STEP, nv = v + db * STEP, [x, z] = W(nu, nv);
      here(x, z);
      const p = solids.push(x, z, R, y + 0.45, y + TALL);
      if (p.hit && Math.hypot(p.x - x, p.z - z) > 0.12) {
        if (!road && !seen.has(`${a + da},${b + db},${Math.round(y / 0.8)}`)) { let g = null; for (let h = 0.1; h < 1.8 && !g; h += 0.09) for (const side of [0, -0.25, 0.25]) g ??= crosses(u + (da ? 0 : side), y + h, v + (db ? 0 : side), da * 0.95, db * 0.95); if (!g) blind.push([nu, y - st.y, nv, da, db]); }
        continue;
      }
      const [qu, qv] = P(p.x, p.z), kept = edge(qu, qv, y);
      if (Math.abs(kept - nv) > 0.13) continue;
      const [fx, fz] = W(qu, kept), f = solids.floor(fx, fz, y, 0.55);
      if (f === -Infinity || f < y - 0.7) continue;
      const street = Math.abs(f - terrain.at(fx, fz)) < 0.06 && st.kind !== 'under' ? road + 1 : 0;
      if (street > 8) continue;
      list.push([a + da, b + db, f, street, qu, kept, p.hit]);
    }
  }
  solids.extras = new Set(all);
  const group = (l, more) => { const out = []; for (const q of l) { let g = out.find((o) => o.who === more(q) && Math.abs(o.last[0] - q[0]) < 0.9 && Math.abs(o.last[1] - q[1]) < 1.2 && Math.abs(o.last[2] - q[2]) < 0.9); if (!g) out.push((g = { who: more(q), n: 0, at: [+q[0].toFixed(1), +q[1].toFixed(2), +q[2].toFixed(1)], lo: [...q.slice(0, 3)], hi: [...q.slice(0, 3)] })); g.n++; g.last = q; for (const m of [0, 1, 2]) { g.lo[m] = Math.min(g.lo[m], q[m]); g.hi[m] = Math.max(g.hi[m], q[m]); } } return out.map(({ last, lo, hi, ...g }) => ({ ...g, size: [0, 1, 2].map((m) => +(hi[m] - lo[m]).toFixed(1)) })).sort((p, q) => q.n - p.n); };
  const by = (q) => [q[3], q[2], q[0]];
  void by;
  console.log(JSON.stringify({ code: codes[0], name: s.name, kind: st.kind, look: s.own?.file.id ?? s.own?.file.lines?.join('+') ?? null, cells: seen.size, reach: reach.map((m) => +m.toFixed(1)), ghosts: group(ghosts.sort((p, q) => (p[3] < q[3] ? -1 : p[3] > q[3] ? 1 : p[0] - q[0] || p[2] - q[2])), (q) => q[3]), blind: group(blind.sort((p, q) => p[3] - q[3] || p[4] - q[4] || p[0] - q[0] || p[2] - q[2]), (q) => `${q[3]},${q[4]}`) }));
}
