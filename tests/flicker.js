// Faces that lie in one plane, or nearly, and cover each other: they flicker as soon as somebody walks past.
// For fittings.test.js, which looks at each thing alone, and for concourse.test.js, which looks at a whole hall.

const CELL = 2; // metres. Only what lies in the same cell is compared, or a whole hall takes minutes.

// list: flat triangles { p: three corners, n: the way it looks, what }. A 'picture' needs more room than paint.
// same: only faces that look the same way and are not `what` the other one is, its colour for example. Else any two.
export function flicker(list, { same = false } = {}) {
  const found = [], done = new Set(), cells = new Map(), shown = (q) => `${q.what} ${q.p.map((c) => c.map((v) => v.toFixed(3)).join(' ')).join(', ')}`;
  const planes = list.map(({ p, n, what }) => {
    const k = n.findIndex((v) => Math.abs(v) > 0.01), s = Math.sign(n[k]), m = n.map((v) => v * s);
    const big = m.map(Math.abs).indexOf(Math.max(...m.map(Math.abs))), flat = p.map((c) => c.filter((_, i) => i !== big));
    return { m, s, d: m[0] * p[0][0] + m[1] * p[0][1] + m[2] * p[0][2], big, flat, what, lo: [0, 1].map((i) => Math.min(...flat.map((c) => c[i]))), hi: [0, 1].map((i) => Math.max(...flat.map((c) => c[i]))) };
  });
  const apart = (a, c) => { // is there a line between the two triangles? What only touches lies side by side.
    for (const [q, r] of [[a, c], [c, a]]) for (let i = 0; i < 3; i++) {
      const [x, y] = q[i], [x1, y1] = q[(i + 1) % 3], nx = y1 - y, ny = x - x1, l = Math.hypot(nx, ny) || 1, far = (o) => o.map(([px, py]) => ((px - x) * nx + (py - y) * ny) / l), mine = far(q), other = far(r);
      if (Math.max(...mine) < Math.min(...other) + 1e-3 || Math.max(...other) < Math.min(...mine) + 1e-3) return true;
    }
    return false;
  };
  // How far they are apart in the middle of what they cover together, and nowhere else: the direction of a strip 1 cm wide is not exact enough for a corner 50 m away.
  const between = (a, c) => {
    const [[x0, y0], [x1, y1], [x2, y2]] = c.flat, turn = Math.sign((x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)), rest = [0, 1, 2].filter((i) => i !== a.big);
    let ring = a.flat;
    c.flat.forEach(([x, y], i) => {
      const [u, v] = c.flat[(i + 1) % 3], inside = ([p, q]) => ((u - x) * (q - y) - (v - y) * (p - x)) * turn;
      ring = ring.flatMap((p, k) => {
        const q = ring[(k + 1) % ring.length], f = inside(p), g = inside(q), cut = f * g < 0 ? [p.map((n, j) => n + ((q[j] - n) * f) / (f - g))] : [];
        return f < 0 ? cut : [p, ...cut];
      });
    });
    if (!ring.length) return Infinity;
    const [s, t] = [0, 1].map((i) => ring.reduce((sum, p) => sum + p[i], 0) / ring.length), at = ({ m, d }) => (d - m[rest[0]] * s - m[rest[1]] * t) / m[a.big];
    return Math.abs((at(a) - at(c)) * a.m[a.big]);
  };
  list.forEach(({ p }, i) => {
    const [lo, hi] = [Math.min, Math.max].map((most, k) => [0, 1, 2].map((axis) => Math.floor((most(...p.map((c) => c[axis])) + (k ? 0.01 : -0.01)) / CELL)));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const key = `${planes[i].big} ${x} ${y} ${z}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(i);
    }
  });
  for (const cell of cells.values()) for (let g = 0; g < cell.length; g++) for (let h = g + 1; h < cell.length; h++) {
    const [i, k] = [cell[g], cell[h]], a = planes[i], c = planes[k];
    if (same && a.what === c.what) continue;
    const alike = a.m[0] * c.m[0] + a.m[1] * c.m[1] + a.m[2] * c.m[2];
    if (Math.abs(alike) < 0.9995 || (same && alike * a.s * c.s < 0)) continue;
    if (a.lo[0] > c.hi[0] || a.hi[0] < c.lo[0] || a.lo[1] > c.hi[1] || a.hi[1] < c.lo[1]) continue;
    const room = a.what === 'picture' || c.what === 'picture' ? 0.0075 : 0.003, off = between(a, c);
    if (off >= room || apart(a.flat, c.flat) || done.has(i * list.length + k)) continue;
    done.add(i * list.length + k);
    found.push(`${off.toFixed(4)} m apart: ${shown(list[i])} | ${shown(list[k])}`);
  }
  return found;
}
