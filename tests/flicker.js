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
    const [[ax, ay], [cx, cy], [ex, ey]] = flat, size = Math.abs((cx - ax) * (ey - ay) - (cy - ay) * (ex - ax)), middle = [0, 1, 2].map((i) => (p[0][i] + p[1][i] + p[2][i]) / 3);
    return { m, s, d: m[0] * p[0][0] + m[1] * p[0][1] + m[2] * p[0][2], big, flat, what, size, middle, lo: [0, 1].map((i) => Math.min(...flat.map((c) => c[i]))), hi: [0, 1].map((i) => Math.max(...flat.map((c) => c[i]))) };
  });
  const apart = (a, c) => { // is there a line between the two triangles? What only touches lies side by side.
    for (const [q, r] of [[a, c], [c, a]]) for (let i = 0; i < 3; i++) {
      const [x, y] = q[i], [x1, y1] = q[(i + 1) % 3], nx = y1 - y, ny = x - x1, l = Math.hypot(nx, ny) || 1, far = (o) => o.map(([px, py]) => ((px - x) * nx + (py - y) * ny) / l), mine = far(q), other = far(r);
      if (Math.max(...mine) < Math.min(...other) + 1e-3 || Math.max(...other) < Math.min(...mine) + 1e-3) return true;
    }
    return false;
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
    if (same && (a.s !== c.s || a.what === c.what)) continue;
    if (Math.abs(a.m[0] * c.m[0] + a.m[1] * c.m[1] + a.m[2] * c.m[2]) < 0.9995) continue;
    if (a.lo[0] > c.hi[0] || a.hi[0] < c.lo[0] || a.lo[1] > c.hi[1] || a.hi[1] < c.lo[1]) continue;
    const room = a.what === 'picture' || c.what === 'picture' ? 0.0075 : 0.003, [wide, { middle: x }] = a.size > c.size ? [a, c] : [c, a]; // the direction of a strip 1 cm wide is not exact enough for a place 50 m away
    const off = Math.abs(wide.m[0] * x[0] + wide.m[1] * x[1] + wide.m[2] * x[2] - wide.d);
    if (off >= room || apart(a.flat, c.flat) || done.has(i * list.length + k)) continue;
    done.add(i * list.length + k);
    found.push(`${off.toFixed(4)} m apart: ${shown(list[i])} | ${shown(list[k])}`);
  }
  return found;
}
