// Tools to build things with round shapes in code: what is turned, bent, padded or poured into a mould. For sagaparts.js and sagacabin.js; the city never loads them.
// Places are [x, y, z] in metres, forward is +x, up is +y, the right side is +z. A pen is a Pen of carshapes.js.

import { Pen, add, carriesShade, cross, dot, eased, mix3, spread, sub, unit } from './carshapes.js';

export const TURN = Math.PI * 2, UP = [0, 1, 0], RIGHT = [0, 0, 1], LEFT = [0, 0, -1], AHEAD = [1, 0, 0];

// Draws for the right side, and the mirror image for the left one.
export class Twin extends Pen {
  constructor(out, right, left = right) {
    super();
    Object.assign(this, { out, right, left });
  }

  get light() { return this.out.dim; }

  face(mat, pts, n = null, uv = null) {
    const flip = ([x, y, z]) => [x, y, -z];
    this.out.part(this.right).face(mat, pts, n, uv);
    this.out.part(this.left).face(mat, pts.map(flip).reverse(), n && (Array.isArray(n[0]) ? n.map(flip).reverse() : flip(n)), uv && [...uv].reverse());
    return this;
  }
}

// Like a Twin, but what has another surface on the left side gets that there
export class Pair extends Twin {
  face(mat, pts, n = null, uv = null) {
    const flip = ([x, y, z]) => [x, y, -z];
    this.out.part(this.right).face(mat, pts, n, uv);
    this.out.part(this.left).face(mat.twin ?? mat, pts.map(flip).reverse(), n && (Array.isArray(n[0]) ? n.map(flip).reverse() : flip(n)), uv && [...uv].reverse());
    return this;
  }
}

// ---------- flat things ----------

// Places on a flat piece: so far to its right, up, and out towards the eye
export const plane = (o, right, up) => {
  const r = unit(right), u = unit(up), out = cross(r, u);
  return Object.assign((a, b, c = 0) => add(add(add(o, r, a), u, b), out, c), { out });
};
export const flat = (pen, mat, on, far, pts) => pen.look(mat, pts.map(([u, v]) => on(u, v, far)), on.out);
export const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const dots = (u, v, r, n) => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * TURN) * r, v + Math.sin((i / n) * TURN) * r]);
export const hoop = (pen, mat, on, far, u, v, r0, r1, n) => {
  const [a, b] = [dots(u, v, r0, n), dots(u, v, r1, n)];
  for (let i = 0; i < n; i++) flat(pen, mat, on, far, [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]);
};

// ---------- turned, bent and simple blocks ----------

// Something turned: places along a way, [how far, how thick, 1 with a sharp edge there]. Going out it looks back, going in it looks ahead. cap: 1 closes its far end, -1 its near one.
export function turned(pen, mat, from, way, line, n = 12, cap = 1) {
  const w = unit(way), u = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : UP, w)), v = cross(w, u);
  const out = (i) => { const t = ((i % n) / n) * TURN; return add(add([0, 0, 0], u, Math.cos(t)), v, Math.sin(t)); }, at = ([d, r], i) => add(add(from, w, d), out(i), r);
  const dirs = line.slice(1).map(([d, r], i) => unit([line[i][1] - r, d - line[i][0], 0]));
  const bent = (k, piece) => (line[k][2] || !dirs[k - 1] || !dirs[k] ? dirs[piece] : unit(add(dirs[k - 1], dirs[k])));
  // The light of a place is worked out once, not again for each of the four pieces that meet there.
  const light = carriesShade(mat) && (pen.light ?? pen.dim), known = [], lit = (j, e, k, p, n2) => (known[((line[j][2] ? k : 0) * line.length + j) * n + (e % n)] ??= [light(p, n2), p[1]]);
  for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) {
    const corners = [[k - 1, i], [k - 1, i + 1], [k, i + 1], [k, i]].filter(([j, e]) => line[j][1] > 1e-6 || e === i), pts = corners.map(([j, e]) => at(line[j], e));
    const ns = corners.map(([j, e]) => { const [along, away] = bent(j, k - 1); return add(add([0, 0, 0], w, along), out(e), away); });
    const uvs = light ? corners.map(([j, e], q) => lit(j, e, k, pts[q], ns[q])) : null, turn = dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), ns.reduce((s, q) => add(s, q), [0, 0, 0])) < 0;
    pen.face(mat, turn ? pts.reverse() : pts, turn ? ns.reverse() : ns, uvs && (turn ? uvs.reverse() : uvs));
  }
  const lid = (k, to) => pen.look(mat, Array.from({ length: n }, (_, i) => at(line.at(k), i)), to);
  if (cap === 1 || cap === true) lid(-1, w);
  if (cap === -1 || cap === true) lid(0, w.map((q) => -q));
}
export const bolt = (pen, mat, from, way, r, high) => turned(pen, mat, from, way, [[0, r], [high, r]], 6);

// A smooth line through some places. They may have any number of numbers, so it also bends a table: how wide, how high, how thick. closed: it goes back to the first one, and does not repeat it.
export function spline(p, between, closed = false) {
  const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[i] ?? p[i < 0 ? 0 : n - 1].map((v, q) => v * 2 - p[i < 0 ? 1 : n - 2][q])), out = closed ? [] : [p[0]];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [z, a, b, c] = [i - 1, i, i + 1, i + 2].map(at);
    for (let k = closed ? 0 : 1; k < between + (closed ? 0 : 1); k++) {
      const t = k / between;
      out.push(a.map((_, q) => 0.5 * (2 * a[q] + (b[q] - z[q]) * t + (2 * z[q] - 5 * a[q] + 4 * b[q] - c[q]) * t * t + (3 * a[q] - z[q] - 3 * b[q] + c[q]) * t * t * t)));
    }
  }
  return out;
}
// A hose or a cable through some places. r: how thick, or a function that says it for each ring. wide: wider than high by so much
export function hose(pen, mat, r, places, { n = 6, between = 3, caps = false, wide = 1 } = {}) {
  const line = spline(places, between);
  let u = null;
  pen.skin(mat, line.map((p, i) => {
    const w = unit(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]));
    u = unit(u ? add(u, w, -dot(u, w)) : cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : UP, w));
    const v = cross(w, u), thick = typeof r === 'function' ? r(i) : r;
    return Array.from({ length: n }, (_, k) => { const t = ((k + 0.5) / n) * TURN; return add(add(p, u, Math.cos(t) * thick * wide), v, Math.sin(t) * thick); });
  }), { caps });
}
// Something with round edges that stands: how far from back to front, from below to above, from left to right. top: how much its upper edge is rounded, null: it is open above
export function block(pen, mat, [x0, x1], [y0, y1], [z0, z1], r = 0.01, { top = r, base = false, slim = 0 } = {}) {
  const ring = (y, d) => eased([[x0 + d, z0 + d, r], [x1 - d, z0 + d, r], [x1 - d, z1 - d, r], [x0 + d, z1 - d, r]]).map(([x, z]) => [x, y, z]);
  pen.skin(mat, [ring(y0, slim), ...(top === null ? [ring(y1, 0)] : [ring(y1 - top, 0), ring(y1, top)])], { caps: top === null ? (base ? -1 : false) : base ? true : 1 });
}
// The same outline [x, y, how round] from z0 to z1. caps: 1 closes the right end, -1 the left one
export const slab = (pen, mat, ring, z0, z1, caps = true) => pen.skin(mat, [z0, z1].map((z) => eased(ring).map(([x, y]) => [x, y, z])), { caps });

// ---------- padded and poured things: no hard edge anywhere ----------

const mean = (list) => list.reduce((s, p) => s.map((v, k) => v + p[k] / list.length), list[0].map(() => 0));

// An outline [u, v, how round] with real arcs in its corners, n pieces for each. sides: into how many pieces each straight side is cut, from that corner to the next one.
export function arcs(ring, n = 4, sides = null) {
  const out = [];
  ring.forEach(([x, y, r = 0], i) => {
    const [a, b] = [ring.at(i - 1), ring[(i + 1) % ring.length]].map(([px, py]) => { const l = Math.hypot(px - x, py - y); return [(px - x) / l, (py - y) / l, l]; });
    const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2, straight = half > Math.PI / 2 - 1e-3;
    if (!r || straight) out.push({ i, p: [x, y] });
    else {
      const far = Math.min(r / Math.tan(half), a[2] * 0.499, b[2] * 0.499), real = far * Math.tan(half), m = Math.hypot(a[0] + b[0], a[1] + b[1]), mid = [x + ((a[0] + b[0]) / m) * (real / Math.sin(half)), y + ((a[1] + b[1]) / m) * (real / Math.sin(half))];
      const [from, to] = [a, b].map((w) => Math.atan2(y + w[1] * far - mid[1], x + w[0] * far - mid[0])), turn = ((to - from + Math.PI * 3) % TURN) - Math.PI;
      for (let k = 0; k <= n; k++) { const t = from + (turn * k) / n; out.push({ i, p: [mid[0] + Math.cos(t) * real, mid[1] + Math.sin(t) * real] }); }
    }
  });
  return out.flatMap(({ i, p }, k) => {
    const next = out[(k + 1) % out.length], many = next.i === i && ring.length > 1 ? 1 : sides?.[i] ?? 1;
    return Array.from({ length: many }, (_, q) => [p[0] + ((next.p[0] - p[0]) * q) / many, p[1] + ((next.p[1] - p[1]) * q) / many]);
  });
}
// A box as an outline: from u0 to u1, from v0 to v1, how round its lower and its upper corners are. across, up: into how many pieces its long sides are cut.
export const panel = (u0, u1, v0, v1, r = 0.01, { top = r, n = 4, across = 1, up = 1 } = {}) => arcs([[u0, v0, r], [u1, v0, r], [u1, v1, top], [u0, v1, top]], n, [across, up, across, up]);

// The same outline, smaller by d all around
export function shrink(ring, d) {
  if (!d) return ring;
  const n = ring.length, sense = Math.sign(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % n]; return s + x * b - a * y; }, 0));
  const side = (i, step) => { for (let k = 1; k < n; k++) { const q = ring[(i + step * k + n * n) % n], dx = (q[0] - ring[i][0]) * step, dy = (q[1] - ring[i][1]) * step, l = Math.hypot(dx, dy); if (l > 1e-9) return [(-dy / l) * sense, (dx / l) * sense]; } return [0, 0]; };
  return ring.map(([x, y], i) => { const a = side(i, -1), b = side(i, 1), k = d / Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k]; });
}

// Rings that lie on the straight way between others are left out, if none of their places is further from it than so much. most: no gap gets longer than that
export function thin(rings, off = 0.0003, most = 0.07) {
  const far = [0];
  for (let i = 1; i < rings.length; i++) far.push(far[i - 1] + rings[i].reduce((sum, p, k) => sum + Math.hypot(...sub(p, rings[i - 1][k])), 0) / rings[i].length);
  const between = (a, b) => {
    let [worst, at] = [0, -1];
    for (let i = a + 1; i < b; i++) { const t = (far[i] - far[a]) / (far[b] - far[a]), d = Math.max(...rings[i].map((p, k) => Math.hypot(...sub(p, mix3(rings[a][k], rings[b][k], t))))); if (d > worst) [worst, at] = [d, i]; }
    if (at < 0 || (worst < off && far[b] - far[a] < most)) return [a];
    return [...between(a, at), ...between(at, b)];
  };
  return [...between(0, rings.length - 1), rings.length - 1].map((i) => rings[i]);
}

// Which places of a ring stay if it is drawn so far in: beside a corner that is nearer than that they would pass it, and the skin would fold back
export function calm(ring, d) {
  const kept = [...ring.keys()], area = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (;;) {
    const n = kept.length, now = kept.map((k) => ring[k]), inner = shrink(now, d), back = now.findIndex((p, i) => { const j = (i + 1) % n; return (now[j][0] - p[0]) * (inner[j][0] - inner[i][0]) + (now[j][1] - p[1]) * (inner[j][1] - inner[i][1]) <= 0; });
    if (back < 0 || n < 4) return kept;
    const flat = (i) => area(now[(i + n - 1) % n], now[i % n], now[(i + 1) % n]);
    kept.splice(flat(back) < flat(back + 1) ? back : (back + 1) % n, 1);
  }
}

// A skin over rings of places, all with the same number of them. It is smooth all over: each place has one direction and one light, whichever piece it belongs to.
//   closed: false if the rings are open lines. out: where most of a sheet looks, one way for all of it or out(r, i) for each place. Without it the skin looks away from the middle of its rings; a part that is folded inwards then looks inwards.
//   inside: it is the wall of a hole, and looks to that middle.
//   seen(r, i): which way a place looks, where it goes over into something else, or nothing. of(r, i): the surface of the piece that begins at place i of ring r, null for none. across(r, i): the second number of a place in its picture, else its height. laid(r, i): for cloth, where it lies on that, [across, along].
export function loft(pen, mat, rings, { closed = true, out = null, inside = false, seen = null, of = null, across = null, laid = null } = {}) {
  const n = rings[0].length, last = rings.length - 1, light = pen.light ?? pen.dim;
  const raw = rings.map((ring, r) => ring.map((_, i) => cross(
    sub(ring[closed ? (i + 1) % n : Math.min(i + 1, n - 1)], ring[closed ? (i + n - 1) % n : Math.max(i - 1, 0)]),
    sub(rings[Math.min(r + 1, last)][i], rings[Math.max(r - 1, 0)][i]),
  )));
  const sum = rings.reduce((s, ring, r) => { const c = out ? null : mean(ring); return s + ring.reduce((q, p, i) => q + dot(raw[r][i], out instanceof Function ? out(r, i) : (out ?? sub(p, c))), 0); }, 0), sign = sum < 0 !== inside ? -1 : 1;
  const ways = raw.map((ring, r) => ring.map((v, i) => seen?.(r, i) ?? (Math.hypot(...v) > 1e-11 ? unit(v.map((q) => q * sign)) : null)));
  // Where a ring is drawn together into one place, that looks where its neighbours look on average.
  ways.forEach((ring, r) => {
    if (ring.every(Boolean)) return;
    const all = [ways[r - 1], ways[r + 1], ring].flatMap((list) => list ?? []).filter(Boolean), way = all.length ? unit(all.reduce((s, v) => add(s, v), [0, 0, 0])) : UP;
    ring.forEach((v, i) => { if (!v) ring[i] = way; });
  });
  const uvs = rings.map((ring, r) => ring.map((p, i) => [light ? light(p, ways[r][i]) : 0, ...(laid ? laid(r, i) : [across ? across(r, i) : p[1]])]));
  for (let r = 1; r <= last; r++) for (let i = 0; i < (closed ? n : n - 1); i++) {
    const own = of ? of(r - 1, i) : mat, j = (i + 1) % n;
    if (!own) continue;
    let at = [[r - 1, i], [r - 1, j], [r, j], [r, i]];
    at = at.filter(([a, b], k) => { const [c, d] = at[(k + 1) % 4]; return Math.hypot(...sub(rings[a][b], rings[c][d])) > 1e-7; });
    if (at.length < 3) continue;
    const pts = at.map(([a, b]) => rings[a][b]), ns = at.map(([a, b]) => ways[a][b]), way = ns.reduce((s, v) => add(s, v), [0, 0, 0]);
    let face = [0, 0, 0];
    for (let k = 2; k < pts.length; k++) face = add(face, cross(sub(pts[k - 1], pts[0]), sub(pts[k], pts[0])));
    if (dot(face, way) < 0) { at.reverse(); pts.reverse(); ns.reverse(); }
    pen.face(own, pts, ns, at.map(([a, b]) => uvs[a][b]));
  }
}

// How an edge is rounded: [how far in, how high], from the wall up to the top. r: how round. n: into how many pieces.
export const edge = (r, top, n = 3) => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * (Math.PI / 2); return [r * (1 - Math.cos(a)), top - r + r * Math.sin(a)]; });

// Something padded or moulded on a plane (or on a curved wall): its outline, and its profile from the foot to the top, [how far in, how high]. lid: another surface on top, false for none. back: it is closed below too. cloth: it is covered with one.
export function pebble(pen, mat, on, outline, profile, { lid = mat, back = false, across = null, cloth = false, of = null } = {}) {
  const c = mean(outline), forms = profile.map(([d]) => shrink(outline, d)), rings = forms.map((form, r) => form.map(([u, v]) => on(u, v, profile[r][1]))), point = (high) => outline.map(() => on(c[0], c[1], high)), first = back ? 1 : 0, lids = profile.length - 1 + first;
  if (lid) rings.push(point(profile.at(-1)[1]));
  if (back) rings.unshift(point(profile[0][1]));
  const laid = cloth ? (r, i) => forms[r - first]?.[i] ?? c : null;
  // Where the profile climbs it looks outwards, where it goes inwards up, and where it goes down into a hole to the middle of that
  const steps = profile.map(([, high], r) => { const [a, b] = [profile[Math.max(r - 1, 0)], profile[Math.min(r + 1, profile.length - 1)]], m = on(c[0], c[1], high); return [b[1] - a[1], unit(sub(on(c[0], c[1], high + 0.001), m)).map((q) => q * (b[0] - a[0])), m]; });
  const out = (r, i) => { const [climbs, way, m] = steps[r - first] ?? [0, [0, 0, 0], c], side = r - first in steps ? sub(rings[r][i], m) : [0, 0, 0]; return add(way, side, climbs / Math.max(Math.hypot(...side), 1e-6)); };
  loft(pen, mat, rings, { out, of: of ?? (lid && lid !== mat ? (r) => (r === lids ? lid : mat) : null), across, laid });
}

// A frame around an opening, with a round rim, and what lies deep in it. wide: how wide the rim is. high: how far it stands out. deep: how far down the opening goes.
export function bezel(pen, mat, on, outline, wide, high, deep, ground, { foot = 0 } = {}) {
  pebble(pen, mat, on, outline, [[0, foot], [0, high * 0.45], [wide * 0.14, high * 0.8], [wide * 0.4, high], [wide * 0.7, high * 0.86], [wide * 0.94, high * 0.35], [wide, -deep * 0.3], [wide, -deep]], { lid: ground });
}

// A strap along places [x, y, z, how far it is turned around its own line], with round edges. right: where its width lies.
const STRAP = [[-1, 0], [-0.965, 0.85], [-0.86, 1], [0.86, 1], [0.965, 0.85], [1, 0], [0.965, -0.85], [0.86, -1], [-0.86, -1], [-0.965, -0.85]];
export function strap(pen, mat, line, wide, thick, right, begin = 0) {
  const rings = line.map((p, i) => {
    const w = unit(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]).slice(0, 3)), side = right instanceof Function ? right(i) : right, u = unit(add(side, w, -dot(side, w))), v = cross(w, u), t = p[3] ?? 0;
    const [a, b] = [add(u.map((q) => q * Math.cos(t)), v, Math.sin(t)), add(v.map((q) => q * Math.cos(t)), u, -Math.sin(t))];
    return STRAP.map(([k, h]) => add(add(p, a, (k * wide) / 2), b, (h * thick) / 2));
  });
  const far = line.map(() => begin);
  for (let i = 1; i < line.length; i++) far[i] = far[i - 1] + Math.hypot(...[0, 1, 2].map((k) => line[i][k] - line[i - 1][k]));
  loft(pen, mat, rings, { laid: (r, i) => [(STRAP[i][0] * wide) / 2, far[r]] });
}

// A round bar along a line of places. closed: it goes back to its beginning. r: how thick, or a function that says it for each place. ends: it is closed with a round end.
export function bar(pen, mat, line, r, { n = 8, closed = false, ends = false, flat: low = 1, up = null } = {}) {
  const many = line.length, at = (i) => line[closed ? (i + many) % many : Math.max(0, Math.min(many - 1, i))];
  let u = up;
  const ring = (p, w, thick) => { u = unit(u ? add(u, w, -dot(u, w)) : cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : UP, w)); const v = cross(w, u); return Array.from({ length: n }, (_, k) => { const t = (k / n) * TURN; return add(add(p, v, Math.cos(t) * thick), u, Math.sin(t) * thick * low); }); };
  const thick = (i) => (typeof r === 'function' ? r(i) : r), way = (i) => unit(sub(at(i + 1), at(i - 1))), rings = line.map((p, i) => ring(p, way(i), thick(i)));
  if (closed) rings.push(rings[0]);
  if (ends) for (const [i, s] of [[0, -1], [many - 1, 1]]) {
    const w = way(i), list = [[0.5, 0.87], [0.87, 0.5], [1, 0]].map(([along, k]) => ring(add(line[i], w, along * thick(i) * s), w, thick(i) * k));
    if (s < 0) rings.unshift(...list.reverse()); else rings.push(...list);
  }
  loft(pen, mat, many > 3 ? thin(rings, 0.00025, 0.06) : rings);
}

// An outline, also one with hollows, cut into triangles: a list of three places each. turn(a, b, c): twice the area of such a triangle, more than 0 if it goes around like the whole. small: what is not bigger than that is left out.
export function ears(pts, turn, small = 0) {
  const list = [...pts], out = [];
  while (list.length > 2) {
    const free = (b, i) => { const a = list.at(i - 1), c = list[(i + 1) % list.length]; return turn(a, b, c) > 0 && !list.some((p) => p !== a && p !== b && p !== c && turn(a, b, p) > 0 && turn(b, c, p) > 0 && turn(c, a, p) > 0); };
    const k = Math.max(0, list.findIndex(free)), one = [list.at(k - 1), list[k], list[(k + 1) % list.length]];
    if (turn(...one) > small) out.push(one);
    list.splice(k, 1);
  }
  return out;
}

// A flat piece of any outline
export function filled(pen, mat, pts, way) {
  const turn = (a, b, c) => dot(cross(sub(b, a), sub(c, a)), way), sum = pts.reduce((s, p, i) => s + (i > 1 ? turn(pts[0], pts[i - 1], p) : 0), 0);
  for (const one of ears(sum < 0 ? [...pts].reverse() : pts, turn, 1e-9)) pen.look(mat, one, way);
}

// Something long that runs from side to side: its outline [x, y] at some places z, and how round its left and its right end is, 0 for an end that stays open. form: one outline, or a function of z whose outlines all have the same number of places.
// of(z, i): the surface of the piece that begins at place i of the outline, around z; null for a hole.
export function bolster(pen, mat, form, line, round = 0.012, { n = 3, of = null } = {}) {
  const at = typeof form === 'function' ? form : () => form, [a, b] = Array.isArray(round) ? round : [round, round], bend = Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * (Math.PI / 2); return [1 - Math.sin(t), 1 - Math.cos(t)]; });
  const end = (z, r, s) => (r ? bend.map(([d, far]) => [z + far * r * s, d * r]) : [[z, 0]]);
  const rows = [...end(line[0], a, 1), ...line.slice(1, -1).map((z) => [z, 0]), ...end(line.at(-1), b, -1).reverse()], rings = rows.map(([z, d]) => shrink(at(z), d).map(([x, y]) => [x, y, z]));
  loft(pen, mat, rings, { of: of && ((r, i) => of((rows[r][0] + rows[r + 1][0]) / 2, i)) });
  if (a) filled(pen, mat, rings[0], LEFT);
  if (b) filled(pen, mat, rings.at(-1), RIGHT);
}

// What of an outline lies on one side of a line: where its k-th number is more than at, or less with a sign of -1
export const half = (list, k, at, sign) => list.flatMap((p, i) => { const q = list[(i + 1) % list.length], [a, b] = [(p[k] - at) * sign, (q[k] - at) * sign], cross = a * b < 0 ? [p.map((v, n) => v + ((q[n] - v) * a) / (a - b))] : []; return a >= 0 ? [p, ...cross] : cross; });
// An outline and a hole in it of any form as one line: it goes in to the hole where both are nearest, around that and back. For filled().
export function holed(outline, hole) {
  const area = (list) => list.reduce((s, [x, y], i) => { const [a, b] = list[(i + 1) % list.length]; return s + x * b - a * y; }, 0), inner = area(outline) * area(hole) > 0 ? [...hole].reverse() : hole;
  let best = Infinity, i = 0, j = 0;
  outline.forEach((p, a) => inner.forEach((q, b) => { const far = Math.hypot(p[0] - q[0], p[1] - q[1]); if (far < best) [best, i, j] = [far, a, b]; }));
  return [...outline.slice(0, i + 1), ...inner.slice(j), ...inner.slice(0, j + 1), ...outline.slice(i)];
}
// A flat piece with straight or bulging sides and a hole from u0 to u1, from v0 to v1: the four parts around that hole.
export function pierced(pen, mat, on, far, outline, [u0, u1, v0, v1]) {
  const middle = half(half(outline, 0, u0, 1), 0, u1, -1);
  for (const part of [half(outline, 0, u0, -1), half(outline, 0, u1, 1), half(middle, 1, v0, -1), half(middle, 1, v1, 1)]) if (part.length > 2) flat(pen, mat, on, far, part);
}

// A painted line of one width through some places [u, v] of a flat piece. closed: it goes back to its beginning.
export function stroke(pen, mat, on, far, pts, wide, closed = false) {
  const n = pts.length, at = (i) => pts[closed ? (i + n) % n : i], across = (a, b) => { if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
  const side = (i) => { const p = across(at(i - 1), at(i)), q = across(at(i), at(i + 1)), [a, b] = [p ?? q, q ?? p], k = wide / 2 / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) * k, (a[1] + b[1]) * k]; };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p, q, a, b] = [at(i), at(i + 1), side(i), side(i + 1)];
    // Inside a tight corner a short piece ends in a point, or it would turn around
    const edge = (s) => { const from = [p[0] + a[0] * s, p[1] + a[1] * s], to = [q[0] + b[0] * s, q[1] + b[1] * s]; return (to[0] - from[0]) * (q[0] - p[0]) + (to[1] - from[1]) * (q[1] - p[1]) > 0 ? [from, to] : [[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]]; };
    const ring = [...edge(-1), ...edge(1).reverse()], turns = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    // It is drawn as a fan from its first place: if one of its corners goes inwards, that has to be the first
    if (ring.length === 4 && turns(ring[0], ring[1], ring[2]) * turns(ring[0], ring[2], ring[3]) < 0) ring.push(ring.shift());
    if (ring.length > 2) flat(pen, mat, on, far, ring);
  }
}
// A painted arrow with its tip at u + s * long. s: 1 to the right, -1 to the left.
export function arrow(pen, mat, on, far, u, v, s, long) {
  flat(pen, mat, on, far, [[u + s * long, v], [u, v + long * 0.72], [u, v - long * 0.72]]);
  flat(pen, mat, on, far, rect(Math.min(u, u - s * long * 0.9), Math.max(u, u - s * long * 0.9), v - long * 0.29, v + long * 0.29));
}
// Numbers and letters made of such lines, broad and with round corners, as cars had them then: how wide each is, then its lines [x, y, how round that corner is]. A line that ends with 0 goes back to its beginning. All stand on a grid, 6 high.
const SIGNS = {
  0: [4, [[0, 0, 1.35], [4, 0, 1.35], [4, 6, 1.35], [0, 6, 1.35], 0]], 1: [1.6, [[0, 4.8], [1.6, 6], [1.6, 0]]], 2: [4, [[0, 4.3], [0, 6, 1.35], [4, 6, 1.35], [4, 3.1, 1], [0, 1.9, 0.9], [0, 0], [4, 0]]],
  3: [4, [[0, 4.6], [0, 6, 1.3], [4, 6, 1.3], [4, 3.2, 0.9], [1.4, 3.2]], [[2.6, 3.2], [4, 3.2, 0.9], [4, 0, 1.3], [0, 0, 1.3], [0, 1.4]]], 4: [4.2, [[3.1, 0], [3.1, 6], [0, 1.6, 0.3], [4.2, 1.6]]], 5: [4, [[3.8, 6], [0.35, 6], [0.15, 3.4], [4, 3.5, 1.3], [4, 0, 1.35], [0, 0, 1.35], [0, 1.3]]],
  6: [4, [[0, 0, 1.35], [4, 0, 1.35], [4, 3.5, 1.3], [0, 3.5, 1.3], 0], [[0, 2.2], [0, 6, 1.35], [4, 6, 1.35], [4, 4.8]]], 7: [4, [[0, 6], [4, 6], [1.3, 0]]], 8: [4, [[0, 0, 1.3], [4, 0, 1.3], [4, 3.2, 1.2], [0, 3.2, 1.2], 0], [[0.25, 3.2, 1.1], [3.75, 3.2, 1.1], [3.75, 6, 1.2], [0.25, 6, 1.2], 0]],
  9: [4, [[0, 2.5, 1.3], [4, 2.5, 1.3], [4, 6, 1.35], [0, 6, 1.35], 0], [[4, 3.8], [4, 0, 1.35], [0, 0, 1.35], [0, 1.2]]],
  A: [4.6, [[0, 0], [2.1, 6], [2.5, 6], [4.6, 0]], [[0.8, 2], [3.8, 2]]], C: [4, [[4, 4.6], [4, 6, 1.3], [0, 6, 1.3], [0, 0, 1.3], [4, 0, 1.3], [4, 1.4]]], E: [3.5, [[3.5, 6], [0, 6], [0, 0], [3.5, 0]], [[0, 3.1], [3.2, 3.1]]], F: [3.4, [[3.4, 6], [0, 6], [0, 0]], [[0, 3], [3, 3]]],
  G: [4.2, [[4.1, 4.7], [4.1, 6, 1.3], [0, 6, 1.3], [0, 0, 1.3], [4.2, 0, 0.9], [4.2, 2.9], [2.4, 2.9]]], H: [4, [[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3.1], [4, 3.1]]], I: [0, [[0, 0], [0, 6]]], K: [4, [[0, 0], [0, 6]], [[3.9, 6], [0.2, 2.8]], [[1.4, 3.7], [4.1, 0]]], L: [3.3, [[0, 6], [0, 0], [3.3, 0]]],
  M: [5.2, [[0, 0], [0, 6], [2.6, 0.4], [5.2, 6], [5.2, 0]]], N: [4.2, [[0, 0], [0, 6], [4.2, 0], [4.2, 6]]], O: [4.4, [[0, 0, 1.5], [4.4, 0, 1.5], [4.4, 6, 1.5], [0, 6, 1.5], 0]], P: [4, [[0, 0], [0, 6], [4, 6, 1.3], [4, 2.5, 1.3], [0, 2.5]]], R: [4.1, [[0, 0], [0, 6], [4, 6, 1.3], [4, 2.7, 1.3], [0, 2.7]], [[2.6, 2.7], [4.1, 0]]],
  T: [4, [[0, 6], [4, 6]], [[2, 6], [2, 0]]], U: [4.1, [[0, 6], [0, 0, 1.4], [4.1, 0, 1.4], [4.1, 6]]], W: [6.2, [[0, 6], [1.5, 0], [3.1, 5.6], [4.7, 0], [6.2, 6]]],
  h: [2.9, [[0, 0], [0, 6]], [[0, 2.4], [0, 4.2, 1.1], [2.9, 4.2, 1.1], [2.9, 0]]], i: [0, [[0, 0], [0, 4.2]], [[0, 5.3], [0, 6.1]]], k: [2.8, [[0, 0], [0, 6]], [[2.7, 4.2], [0.1, 1.7]], [[1, 2.5], [2.8, 0]]], m: [5, [[0, 0], [0, 4.2, 1.1], [2.5, 4.2, 1.1], [2.5, 0]], [[2.5, 2.6], [2.5, 4.2, 1.1], [5, 4.2, 1.1], [5, 0]]],
  n: [2.9, [[0, 0], [0, 4.2, 1.1], [2.9, 4.2, 1.1], [2.9, 0]]], r: [1.6, [[0, 0], [0, 4.2, 1], [1.6, 4.2]]], x: [2.9, [[0, 0], [2.9, 4.2]], [[0, 4.2], [2.9, 0]]],
  '+': [3.6, [[0, 3], [3.6, 3]], [[1.8, 1.2], [1.8, 4.8]]], '(': [1.3, [[1.3, 7], [0.3, 5.4], [0, 3], [0.3, 0.6], [1.3, -1]]], ')': [1.3, [[0, 7], [1, 5.4], [1.3, 3], [1, 0.6], [0, -1]]], '/': [2.2, [[0, -0.4], [2.2, 6.2]]], ' ': [1.4],
};
// size: how high they are, from the middle of the lowest line to that of the highest. The place is the middle of the word. gap: how far one is from the next on that grid. step: no line goes straight for longer than that, for words on something round
export function write(pen, mat, on, far, u, v, size, text, wide = size * 0.14, { gap = 1.6, step = Infinity } = {}) {
  const k = size / 6, all = [...String(text)].map((sign) => SIGNS[sign]), long = all.reduce((sum, [w]) => sum + w + gap, -gap);
  let from = -long / 2;
  for (const [w, ...lines] of all) {
    for (const line of lines) {
      const closed = line.at(-1) === 0, pts = arcs(closed ? line.slice(0, -1) : line, 3).map(([a, b]) => [u + (from + a) * k, v + (b - 3) * k]);
      const cut = step < Infinity ? pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], n = i === pts.length - 1 && !closed ? 1 : Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (step * k)); return Array.from({ length: n }, (_, t) => [p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n]); }) : pts;
      stroke(pen, mat, on, far, cut, wide, closed);
    }
    from += w + gap;
  }
}

// Something that runs along the car: at each place its middle, the way up and the way out. form: its outline [up, out] from below to above, or a function of the number of the place.
//   look(i): where place i of the outline looks, [up, out], if that is not simply between its two neighbours. of: the surface of the piece that begins at a place of that outline. ends: so far on it goes flat into the wall. lean: how much further its upper edge reaches at the first and at the last place, on one metre.
//   skin(x, y): the paint it lies on. With it the first and the last place reach only just into the paint: at the edge of an open door one would see their feet from behind.
export function moulding(pen, mat, places, form, { of = null, ends = [0.002, 0.002], lean = [0, 0], look = null, skin = null } = {}) {
  const many = places.length, along = (i) => unit(sub(places[Math.min(many - 1, i + 1)].o, places[Math.max(0, i - 1)].o)), shape = (i) => (form instanceof Function ? form(i) : form);
  const ring = (i, on = 0, foot = false) => { const { o, up, out } = places[i], w = along(i), tilt = i === 0 ? lean[0] : i === many - 1 ? lean[1] : 0, list = shape(i), low = Math.min(...list.map(([, h]) => h));
    const floor = (v) => { if (!skin || (i && i < many - 1)) return low; const p = add(o, up, v); return dot(sub(skin(p[0], p[1]), p), out) - 0.001; };
    return list.map(([v, h]) => add(add(add(o, up, v), out, foot ? floor(v) : Math.max(h, floor(v))), w, on + v * tilt));
  };
  const rings = places.map((_, i) => ring(i));
  if (ends[0]) rings.unshift(ring(0, -ends[0], true));
  if (ends[1]) rings.push(ring(many - 1, ends[1], true));
  const way = places.reduce((sum, { out }) => add(sum, out), [0, 0, 0]);
  const seen = look && ((r, i) => { const { up, out } = places[Math.max(0, Math.min(many - 1, r - (ends[0] ? 1 : 0)))], q = look(i); return q && unit(add(add([0, 0, 0], up, q[0]), out, q[1])); });
  loft(pen, mat, rings, { closed: false, out: way, of, seen });
}

// One flat piece with a light of its own at each corner. The corners may go either way round: it looks where its light says
export function lit(pen, mat, pts, ways, uv = null) {
  const right = dot(spread(pts), ways[0]) > 0, turn = (list) => (right || !list ? list : [...list].reverse());
  pen.face(mat, turn(pts), turn(ways), turn(uv));
}
