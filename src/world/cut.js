// Cuts openings into the flat streets, paths and pavements of a map tile. The map leads its paths to the middle of an
// entrance, so without this they would lie over the stairs.

// Part of a polygon on one side of the line a -> b (k: 1 or -1). Corners are lists of numbers: x, y, z and more.
function half(points, [ax, az], [bx, bz], k) {
  const out = [], side = (p) => ((bx - ax) * (p[2] - az) - (bz - az) * (p[0] - ax)) * k;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) out.push(p.map((v, n) => v + ((q[n] - v) * sp) / (sp - sq)));
  });
  return out.length > 2 ? out : null;
}

// mesh: what MeshData gives, with 4 numbers in `a` for each corner, the last one the kind of surface. Its triangles from
// `high` on are flat. rings: convex openings [x, z, x, z, ...] in metres of the tile. Changes the mesh.
export function cutOut(mesh, rings) {
  const { pos, dir, a, idx, high = 0 } = mesh, count = pos.length / 3, kept = [], more = [];
  const holes = rings.map((r) => {
    const c = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]), xs = c.map((p) => p[0]), zs = c.map((p) => p[1]);
    const turn = c.reduce((sum, p, i) => { const q = c[(i + 1) % c.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
    return { c, turn, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  const corner = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], ...dir.subarray(v * 4, v * 4 + 4), ...a.subarray(v * 4, v * 4 + 4)];
  let cut = false;
  for (let i = high; i < idx.length; i += 3) {
    const [u, v, w] = [idx[i], idx[i + 1], idx[i + 2]];
    let parts = null, hit = false; // what is left of this triangle, once something is cut off
    for (const { c, turn, x0, x1, z0, z1 } of holes) {
      const [p, q, r] = [pos[u * 3], pos[v * 3], pos[w * 3]], [e, f, g] = [pos[u * 3 + 2], pos[v * 3 + 2], pos[w * 3 + 2]];
      if (Math.max(p, q, r) < x0 || Math.min(p, q, r) > x1 || Math.max(e, f, g) < z0 || Math.min(e, f, g) > z1) continue;
      const left = [];
      for (const part of parts ?? [[u, v, w].map(corner)]) {
        const off = [];
        let rest = part;
        for (let k = 0; k < c.length && rest; k++) {
          const from = c[k], to = c[(k + 1) % c.length], away = half(rest, from, to, -turn);
          if (away) off.push(away);
          rest = half(rest, from, to, turn);
        }
        left.push(...(rest ? off : [part]));
        if (rest) hit = cut = true;
      }
      if (hit) parts = left;
    }
    if (!parts) {
      kept.push(u, v, w);
      continue;
    }
    for (const part of parts) {
      const first = count + more.length;
      for (const p of part) {
        p[10] = a[u * 4 + 3]; // a kind of surface has nothing in between
        more.push(p);
      }
      for (let k = 2; k < part.length; k++) kept.push(first, first + k - 1, first + k);
    }
  }
  if (!cut) return mesh;
  const grown = (old, size, from) => {
    const out = new old.constructor(old.length + more.length * size);
    out.set(old);
    more.forEach((p, i) => out.set(p.slice(from, from + size), old.length + i * size));
    return out;
  };
  const Index = count + more.length < 65536 ? Uint16Array : Uint32Array, list = new Index(high + kept.length);
  list.set(idx.subarray(0, high));
  list.set(kept, high);
  return Object.assign(mesh, { pos: grown(pos, 3, 0), dir: grown(dir, 4, 3), a: grown(a, 4, 7), idx: list });
}
