// The noses of the trains. A nose is a smooth skin that closes the end of a car, with painted areas on it: a black window, lamps, a stripe.
// Everything is described in the plane at the end of the car (z across, y up, metres), where the skin is a height field:
// x = xa + height(z, y). So a place on the nose is just a place in that plane, and each kind of train is only some numbers, `look.face`
// in cars.js. Forward is +x. Nothing here needs three.js, so it runs in the background and in the tests.

import { KIND } from '../world/build.js';

// How fine it is made: rings and segments of the skin, points in a round corner of a painted area (an ellipse has 8 + 4 times that).
// A painted area with lod 0 is only drawn near, with lod 1 also at the middle distance, and by default (lod 2) at every distance.
export const DETAIL = { near: { rings: 10, segs: 48, round: 5 }, plain: { rings: 3, segs: 18, round: 2 }, far: { rings: 2, segs: 12, round: 1 } };
const LEVEL = { near: 0, plain: 1, far: 2 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const TAU = Math.PI * 2;

// The closed outline of the end of a car: up the right side, over the roof, down the left side. The floor closes it. [[z, y], ...]
export const rimOf = (line) => [...line.map(([z, y]) => [z, y]), ...line.slice(0, -1).reverse().map(([z, y]) => [-z, y])];

// How far the outline is from the middle, in every direction: a table by angle, and a way to look in it.
function radii(rim, [cz, cy], n = 720) {
  const table = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, dz = Math.cos(a), dy = Math.sin(a);
    let best = Infinity;
    for (let k = 0; k < rim.length; k++) {
      const [az, ay] = rim[k], [bz, by] = rim[(k + 1) % rim.length], ez = bz - az, ey = by - ay;
      const det = dz * ey - dy * ez;
      if (Math.abs(det) < 1e-9) continue;
      const t = ((az - cz) * ey - (ay - cy) * ez) / det, u = ((az - cz) * dy - (ay - cy) * dz) / det;
      if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9 && t < best) best = t;
    }
    table[i] = best;
  }
  return (a) => {
    const at = (((a % TAU) + TAU) % TAU / TAU) * n, i = Math.min(n - 1, Math.floor(at));
    return table[i] + (table[i + 1] - table[i]) * (at - i);
  };
}

// The skin: how high it stands over the end plane, where it points, and a point on it with a little room above it.
// f.bulges are parts that stand out of the skin with a steep edge, like the bill of a nose: { ...an outline as a painted area has, c, out, q }.
export function skinOf(f, L, rim) {
  const c = f.c, radius = radii(rim, c);
  const rho = (z, y) => Math.hypot(z - c[0], y - c[1]) / radius(Math.atan2(y - c[1], z - c[0])); // 0 in the middle, 1 at the outline
  const raw = (z, y) => {
    const p = rho(z, y), t = clamp((p - f.flat) / (1 - f.flat), 0, 1), k = 1 - Math.min(1, p) ** 2;
    let h = L * (1 - t ** f.edge) ** (1 / f.edge) - (f.lean ?? 0) * (y - c[1]) * k;
    for (const m of f.bumps ?? []) h += m.amp * Math.exp(-(((z - m.z) / m.w) ** 2 + ((y - m.y) / m.h) ** 2)) * k;
    return Math.max(0, h);
  };
  const bulges = (f.bulges ?? []).map((m) => {
    const o = outlineOf(m, 5), loop = m.s === 'poly' || m.s === 'taper' ? o : o.map(([z, y]) => [m.c[0] + z, m.c[1] + y]), radial = radii(loop, m.c), q = m.q ?? 3; // a rrect or an ellipse is drawn round its own middle
    return { m, loop, rise: (z, y) => { const p = Math.hypot(z - m.c[0], y - m.c[1]) / radial(Math.atan2(y - m.c[1], z - m.c[0])); return p >= 1 ? 0 : m.out * (1 - p ** q) ** (1 / q); } };
  });
  const lift = (z, y) => { let h = 0; for (const m of bulges) h += m.rise(z, y); return h; };
  // The lean and the bumps push the lower part out further than L. The whole skin is pressed back until its tip is at L,
  // so that a train is not longer than its cars say, and platforms and buffer stops keep their places.
  let [z0, z1, y0, y1, top] = [Infinity, -Infinity, Infinity, -Infinity, 0];
  for (const [z, y] of rim) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let i = 0; i <= 48; i++) for (let j = 0; j <= 48; j++) { const z = z0 + ((z1 - z0) * i) / 48, y = y0 + ((y1 - y0) * j) / 48; top = Math.max(top, raw(z, y) + lift(z, y)); }
  const press = top > L ? L / top : 1;
  const height = (z, y) => raw(z, y) * press;
  const normalOf = (h) => (z, y) => {
    const e = 0.012;
    return unit([1, -(h(z, y + e) - h(z, y - e)) / (2 * e), -(h(z + e, y) - h(z - e, y)) / (2 * e)]);
  };
  const whole = (z, y) => height(z, y) + lift(z, y) * press; // the skin and the bulges
  return { rho, height, normal: normalOf(height), radius, bulges, whole, wholeNormal: normalOf(whole) };
}

// A flat piece with every corner pointing its own way, put the right way round: it looks to where n points.
function piece(b, pts, dirs, n) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { // Newell: the direction a polygon looks, whatever its shape
    const p = pts[i], q = pts[(i + 1) % pts.length];
    s += (p[1] - q[1]) * (p[2] + q[2]) * n[0] + (p[2] - q[2]) * (p[0] + q[0]) * n[1] + (p[0] - q[0]) * (p[1] + q[1]) * n[2];
  }
  if (s < 0) b.face([...pts].reverse(), [...dirs].reverse());
  else b.face(pts, dirs);
}

// A rounded rectangle round (0, 0), counter-clockwise: w and h are half of the width and the height, r the radius of the corners, round the steps of a corner.
export function rrect(w, h, r, round) {
  const out = [];
  r = Math.min(r, w, h);
  for (const [cx, cy, a0] of [[w - r, h - r, 0], [r - w, h - r, 90], [r - w, r - h, 180], [w - r, r - h, 270]]) {
    for (let k = 0; k <= round; k++) { const a = ((a0 + (90 * k) / round) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  }
  return out;
}

// A convex outline from rows [[y, half width], ...], from the top down: the right side goes down, the left side comes up, and the corners
// are cut `smooth` times. A row with the width 0 is a point. [[z, y], ...]
function taper(rows, smooth) {
  let pts = rows.map(([y, h]) => [h, y]);
  for (let i = rows.length - 1; i >= 0; i--) if (rows[i][1] > 0) pts.push([-rows[i][1], rows[i][0]]);
  for (let k = 0; k < smooth; k++) {
    const next = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      next.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]);
    }
    pts = next;
  }
  return pts;
}

// The outline of a painted area round its own middle: [[z, y], ...]. A taper and a poly have their points in the plane already.
export function outlineOf(d, round) {
  if (d.s === 'poly') return d.pts;
  if (d.s === 'taper') return taper(d.rows, round >= 5 ? d.smooth ?? 2 : Math.max(0, (d.smooth ?? 2) - 1));
  let out = [];
  if (d.s === 'ellipse') {
    const m = 8 + round * 4;
    for (let i = 0; i < m; i++) out.push([d.a * Math.cos((i / m) * TAU), d.b * Math.sin((i / m) * TAU)]);
  } else out = rrect(d.w, d.h, d.r ?? 0.1, round);
  const c = Math.cos(d.ang ?? 0), s = Math.sin(d.ang ?? 0);
  return out.map(([x, y]) => [x * c - y * s, x * s + y * c]);
}

// The part of a triangle that lies inside a convex outline, as weights of its three corners: [[u, v, w], ...], or null if nothing does.
// tri: three corners with their place { z, y } in the end plane. loop: the outline, counter-clockwise [[z, y], ...].
function clip(tri, loop) {
  let poly = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const zOf = (w) => w[0] * tri[0].z + w[1] * tri[1].z + w[2] * tri[2].z, yOf = (w) => w[0] * tri[0].y + w[1] * tri[1].y + w[2] * tri[2].y;
  for (let i = 0; i < loop.length && poly.length; i++) {
    const [az, ay] = loop[i], [bz, by] = loop[(i + 1) % loop.length];
    const side = (w) => (bz - az) * (yOf(w) - ay) - (by - ay) * (zOf(w) - az);
    const next = [];
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length], sp = side(p), sq = side(q);
      if (sp >= 0) next.push(p);
      if (sp >= 0 !== sq >= 0) { const t = sp / (sp - sq); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
    }
    poly = next;
  }
  return poly.length >= 3 ? poly : null;
}

// The nose of a car: xa is where the body ends, L how long the nose is. line: the outline of the body, see outline() in cars.js.
// f: look.face. detail: 'near', 'plain' or 'far'. Returns the skin, to ask it where things are.
// The skin is a net of triangles. A painted area is cut out of the triangles it touches, so it lies exactly on the skin, a little above it;
// a triangle that is covered all over is only drawn once, in the paint. The outlines of painted areas must be convex.
export function nose(b, { f, xa, L, line, detail = 'near' }) {
  const D = DETAIL[detail], S = skinOf(f, L, rimOf(line)), c = f.c;
  const grid = new Map();
  const on = (z, y) => ({ p: [xa + S.height(z, y), y, z], n: S.normal(z, y), z, y });
  // Rings round the middle, each one a smaller copy of the outline, closer together near the edge where it bends.
  const edge = Array.from({ length: D.segs }, (_, j) => { const a = (j / D.segs) * TAU, r = S.radius(a); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
  const at = (k, j) => {
    const id = k === 0 ? 0 : k * D.segs + (j % D.segs) + 1;
    if (!grid.has(id)) { const p = 1 - (1 - k / D.rings) ** 1.8, [z, y] = edge[j % D.segs]; grid.set(id, on(c[0] + (z - c[0]) * p, c[1] + (y - c[1]) * p)); }
    return grid.get(id);
  };
  const skin = [];
  for (let k = 1; k <= D.rings; k++) {
    for (let j = 0; j < D.segs; j++) {
      if (k === 1) skin.push([at(1, j), at(1, j + 1), at(0, 0)]);
      else { const [p, q, r, s] = [at(k, j), at(k, j + 1), at(k - 1, j + 1), at(k - 1, j)]; skin.push([p, q, r], [p, r, s]); }
    }
  }
  // The painted areas: their outlines (the right way round, mirrored if asked) and what they cut out of the skin.
  const covered = new Uint8Array(skin.length), cuts = [];
  for (const d of f.decals ?? []) {
    for (const m of d.mirror ? [1, -1] : [1]) {
      const [cz, cy] = d.c ?? [0, 0]; // a poly has its points in the plane already
      let loop = outlineOf(d, D.round).map(([z, y]) => [cz * m + z * m, cy + y]);
      let area = 0;
      for (let i = 0; i < loop.length; i++) { const [az, ay] = loop[i], [bz, by] = loop[(i + 1) % loop.length]; area += az * by - bz * ay; }
      if (area < 0) loop = loop.reverse();
      const lo = [Math.min(...loop.map((q) => q[0])), Math.min(...loop.map((q) => q[1]))], hi = [Math.max(...loop.map((q) => q[0])), Math.max(...loop.map((q) => q[1]))];
      const off = d.off ?? 0.008, pieces = [];
      if ((d.lod ?? 2) < LEVEL[detail]) continue; // small things are left out where they cannot be seen
      skin.forEach((tri, i) => {
        if (Math.max(tri[0].z, tri[1].z, tri[2].z) < lo[0] || Math.min(tri[0].z, tri[1].z, tri[2].z) > hi[0]) return;
        if (Math.max(tri[0].y, tri[1].y, tri[2].y) < lo[1] || Math.min(tri[0].y, tri[1].y, tri[2].y) > hi[1]) return;
        const poly = clip(tri, loop);
        if (!poly) return;
        if (poly.length === 3 && [0, 1, 2].every((k) => poly.some((w) => w[k] > 1 - 1e-9))) covered[i] = 1; // all three corners are inside (not one edge that only touches)
        pieces.push(poly.map((w) => {
          const p = [0, 0, 0], n = [0, 0, 0];
          for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) { p[a] += w[k] * tri[k].p[a]; n[a] += w[k] * tri[k].n[a]; }
          const l = Math.hypot(n[0], n[1], n[2]) || 1;
          for (let a = 0; a < 3; a++) { n[a] /= l; p[a] += n[a] * off; }
          return { p, n };
        }));
      });
      cuts.push({ d, pieces });
    }
  }
  b.use(f.skin, KIND.paint, { night: 0.12, tint: f.tint ? 1 : 0 });
  skin.forEach((tri, i) => { if (!covered[i]) piece(b, tri.map((v) => v.p), tri.map((v) => v.n), [1, 0, 0]); });
  for (const { d, pieces } of cuts) {
    b.more = d.lamp ? [0, 0, 1, 0] : [0, 0, 0, 0];
    if (d.lamp) b.use(d.color ?? 0xffffff, 0, { glow: 1 });
    else if (d.glow) b.use(d.color, 0, { glow: d.glow });
    else b.use(d.color, KIND[d.kind ?? 'paint'], { night: 0.12, tint: d.tint ? 1 : 0 });
    for (const q of pieces) piece(b, q.map((v) => v.p), q.map((v) => v.n), [1, 0, 0]);
  }
  b.more = [0, 0, 0, 0];
  // Parts that stand out of the skin: a skin of their own, with its edge just under the main skin, in the colour of the skin (or its own).
  for (const { m, loop, rise } of S.bulges) {
    if ((m.lod ?? 1) < LEVEL[detail]) continue;
    b.use(m.color ?? f.skin, KIND.paint, { night: 0.12, tint: f.tint ? 1 : 0 });
    // Fine enough for its size: a part of 1 m round gets about 16 segments, a big one at most 40.
    const per = loop.reduce((all, q, i) => all + Math.hypot(q[0] - loop[(i + 1) % loop.length][0], q[1] - loop[(i + 1) % loop.length][1]), 0);
    const rings = detail === 'near' ? 4 : 2, segs = detail === 'near' ? clamp(Math.round(per / 0.1), 16, 40) : 14, radial = radii(loop, m.c), net = new Map();
    const at = (k, j) => {
      const id = k === 0 ? 0 : k * segs + (j % segs) + 1;
      if (!net.has(id)) {
        const a = ((j % segs) / segs) * TAU, r = radial(a), p = 1 - (1 - k / rings) ** 2.2;
        const z = m.c[0] + Math.cos(a) * r * p, y = m.c[1] + Math.sin(a) * r * p;
        net.set(id, { p: [xa + S.whole(z, y) - (k === rings ? 0.012 : 0), y, z], n: S.wholeNormal(z, y) });
      }
      return net.get(id);
    };
    for (let k = 1; k <= rings; k++) {
      for (let j = 0; j < segs; j++) {
        const tris = k === 1 ? [[at(1, j), at(1, j + 1), at(0, 0)]] : [[at(k, j), at(k, j + 1), at(k - 1, j + 1)], [at(k, j), at(k - 1, j + 1), at(k - 1, j)]];
        for (const t of tris) piece(b, t.map((v) => v.p), t.map((v) => v.n), [1, 0, 0]);
      }
    }
  }
  return S;
}

// A flat wall, the rectangle [x0, x1] x [y0, y1], with a rounded opening { cx, cy, w, h, r } in it: four strips round the opening and a fan in each
// corner. face([[u, v], ...]) draws one piece; its corners come counter-clockwise (u to the right, v up).
export function wallWithHole(face, x0, x1, y0, y1, { cx, cy, w, h, r = 0.1 }, round) {
  face([[x0, y0], [x1, y0], [x1, cy - h], [x0, cy - h]]);
  face([[x0, cy + h], [x1, cy + h], [x1, y1], [x0, y1]]);
  face([[x0, cy - h], [cx - w, cy - h], [cx - w, cy + h], [x0, cy + h]]);
  face([[cx + w, cy - h], [x1, cy - h], [x1, cy + h], [cx + w, cy + h]]);
  r = Math.min(r, w, h);
  for (const [kz, ky, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    const corner = [cx + kz * w, cy + ky * h], mid = [cx + kz * (w - r), cy + ky * (h - r)];
    const arc = Array.from({ length: round + 1 }, (_, k) => { const a = ((a0 + (90 * k) / round) * Math.PI) / 180; return [mid[0] + r * Math.cos(a), mid[1] + r * Math.sin(a)]; });
    for (let k = 0; k < round; k++) face([corner, arc[k + 1], arc[k]]);
  }
}

// The wall at the end of the room inside the first car, with a rounded opening for the front window. It looks back into the room (-x).
// W: half of the width of the room. open: { cx, cy, w, h, r }.
export function bulkhead(b, { x, W, floor, ceil, open, detail = 'near' }) {
  wallWithHole((q) => b.face(q.map(([z, y]) => [x, y, z])), -W, W, floor, ceil, open, DETAIL[detail].round);
}
