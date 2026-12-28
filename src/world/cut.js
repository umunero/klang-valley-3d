// Cuts openings into the flat streets, paths and pavements of a map tile. The map leads its paths to the middle of an
// entrance, so without this they would lie over the stairs. The ground is cut in the same way where stairs come up
// inside a house. Over the stairs also the low pieces of the raised ways are cut out, those one would bump into.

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

const ringOf = (r) => {
  const c = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]), xs = c.map((p) => p[0]), zs = c.map((p) => p[1]);
  const turn = c.reduce((sum, p, i) => { const q = c[(i + 1) % c.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  return { c, turn, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
};

// The part of a polygon at the height y or higher.
function above(points, y) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], sp = p[1] - y, sq = q[1] - y;
    if (sp >= 0) out.push(p);
    if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) out.push(p.map((v, n) => v + ((q[n] - v) * sp) / (sp - sq)));
  });
  return out.length > 2 ? out : null;
}

// mesh: what MeshData gives, with 4 numbers in `a` for each corner, the last one the kind of surface, or the ground, which
// has no `a`. Its triangles from `high` on are flat. rings: convex openings [x, z, x, z, ...] in metres of the tile.
// stairs: { rings, top }, openings over stairs: there also the first `ways` numbers of the standing triangles lose what
// is lower than top(x, z). Changes the mesh.
export function cutOut(mesh, rings, stairs) {
  const { pos, dir, a, idx, high = 0, ways = 0 } = mesh, count = pos.length / 3, more = [];
  const flat = rings.map(ringOf), low = (stairs?.rings ?? []).map((r) => {
    const hole = ringOf(r);
    return { ...hole, top: stairs.top((hole.x0 + hole.x1) / 2, (hole.z0 + hole.z1) / 2) };
  });
  const corner = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], ...dir.subarray(v * 4, v * 4 + 4), ...(a?.subarray(v * 4, v * 4 + 4) ?? [])];
  let cut = false;
  // The triangles of the list from i to `to`, without what lies in the holes.
  const without = (holes, from, to) => {
    const kept = [];
    for (let i = from; i < to; i += 3) {
      const u = idx[i], v = idx[i + 1], w = idx[i + 2];
      let parts = null, hit = false; // what is left of this triangle, once something is cut off
      for (const { c, turn, x0, x1, z0, z1, top } of holes) {
        const p = pos[u * 3], q = pos[v * 3], r = pos[w * 3], e = pos[u * 3 + 2], f = pos[v * 3 + 2], g = pos[w * 3 + 2];
        if (Math.max(p, q, r) < x0 || Math.min(p, q, r) > x1 || Math.max(e, f, g) < z0 || Math.min(e, f, g) > z1) continue;
        if (Math.min(pos[u * 3 + 1], pos[v * 3 + 1], pos[w * 3 + 1]) >= top) continue;
        const left = [];
        for (const part of parts ?? [[u, v, w].map(corner)]) {
          const off = [];
          let rest = part;
          for (let k = 0; k < c.length && rest; k++) {
            const one = c[k], next = c[(k + 1) % c.length], away = half(rest, one, next, -turn);
            if (away) off.push(away);
            rest = half(rest, one, next, turn);
          }
          // Over stairs what is high enough stays.
          const up = rest && top !== undefined && above(rest, top);
          if (up) off.push(up);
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
          if (a) p[10] = a[u * 4 + 3]; // a kind of surface has nothing in between
          more.push(p);
        }
        for (let k = 2; k < part.length; k++) kept.push(first, first + k - 1, first + k);
      }
    }
    return kept;
  };
  const standing = low.length ? [...without(low, 0, ways), ...idx.subarray(ways, high)] : null, kept = without(flat, high, idx.length);
  if (!cut) return mesh;
  const grown = (old, size, from) => {
    const out = new old.constructor(old.length + more.length * size);
    out.set(old);
    more.forEach((p, i) => out.set(p.slice(from, from + size), old.length + i * size));
    return out;
  };
  const tall = standing?.length ?? high;
  const Index = count + more.length < 65536 ? Uint16Array : Uint32Array, list = new Index(tall + kept.length);
  list.set(standing ?? idx.subarray(0, high));
  list.set(kept, tall);
  return Object.assign(mesh, { pos: grown(pos, 3, 0), dir: grown(dir, 4, 3), idx: list }, mesh.high !== undefined && { high: tall }, a && { a: grown(a, 4, 7) });
}

// The same for the rails of the raised ways, to bump into: walls as x0, z0, x1, z1, bottom, top, from the number `from` to
// `to` of the list. Changes the list. What is higher than the stairs need stays.
export function cutWalls(walls, from, to, { rings, top }) {
  let list = walls.slice(from, to);
  for (const r of rings) {
    const { c, turn, x0, x1, z0, z1 } = ringOf(r), high = top((x0 + x1) / 2, (z0 + z1) / 2), next = [];
    for (let i = 0; i < list.length; i += 6) {
      const [ax, az, bx, bz, lo, hi] = list.slice(i, i + 6);
      let t0 = 0, t1 = 1; // the part of the wall in the opening
      for (let k = 0; k < c.length && t0 < t1; k++) {
        const [px, pz] = c[k], [qx, qz] = c[(k + 1) % c.length], side = (x, z) => ((qx - px) * (z - pz) - (qz - pz) * (x - px)) * turn;
        const sa = side(ax, az), sb = side(bx, bz);
        if (sa < 0 && sb < 0) t1 = t0;
        else if (sa < 0) t0 = Math.max(t0, sa / (sa - sb));
        else if (sb < 0) t1 = Math.min(t1, sa / (sa - sb));
      }
      if (lo >= high || t0 >= t1) {
        next.push(ax, az, bx, bz, lo, hi);
        continue;
      }
      const at = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
      if (t0 > 0) next.push(ax, az, ...at(t0), lo, hi);
      if (t1 < 1) next.push(...at(t1), bx, bz, lo, hi);
      if (hi > high) next.push(...at(t0), ...at(t1), high, hi);
    }
    list = next;
  }
  const rest = walls.splice(from);
  for (const v of list) walls.push(v);
  for (let i = to - from; i < rest.length; i++) walls.push(rest[i]);
}

// The cuts go on beyond the opening and end on the edges of triangles that stay whole. Single dots of the sky would
// shine through there, so these get a corner in the same place. Only for small meshes such as the ground. count: how
// many corners there were before the cut.
export function seal(mesh, count) {
  const { pos, dir, idx, high = 0 } = mesh, corners = pos.length / 3, list = [...idx.subarray(0, high)], more = [];
  for (let i = high; i < idx.length; i += 3) {
    const ring = [];
    for (let k = 0; k < 3; k++) {
      const p = idx[i + k], q = idx[i + ((k + 1) % 3)], x = pos[p * 3], z = pos[p * 3 + 2], dx = pos[q * 3] - x, dz = pos[q * 3 + 2] - z, long = Math.hypot(dx, dz), on = [];
      for (let v = count; v < corners; v++) {
        const ex = pos[v * 3] - x, ez = pos[v * 3 + 2] - z, s = (ex * dx + ez * dz) / long;
        if (s > 1e-3 && s < long - 1e-3 && Math.abs(ex * dz - ez * dx) < 1e-3 * long && !on.some((o) => Math.abs(o[0] - s) < 1e-3)) on.push([s, v]);
      }
      ring.push(p, ...on.sort((a, b) => a[0] - b[0]).map((o) => o[1]));
    }
    if (ring.length === 3) {
      list.push(...ring);
      continue;
    }
    // From the middle to every corner
    const mid = corners + more.length, mean = (from, size) => Array.from({ length: size }, (_, n) => (from[idx[i] * size + n] + from[idx[i + 1] * size + n] + from[idx[i + 2] * size + n]) / 3);
    more.push([mean(pos, 3), mean(dir, 4)]);
    ring.forEach((p, k) => list.push(mid, p, ring[(k + 1) % ring.length]));
  }
  const grown = (old, size, n) => {
    const out = new old.constructor(old.length + more.length * size);
    out.set(old);
    more.forEach((m, k) => out.set(m[n], old.length + k * size));
    return out;
  };
  return Object.assign(mesh, { pos: grown(pos, 3, 0), dir: grown(dir, 4, 1), idx: idx.constructor.from(list) });
}
