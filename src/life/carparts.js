// The shape for a car whose parts move: doors, windows, bonnet, boot lid or tailgate, wipers, mirrors and the flap for the petrol. It is a fourth
// version of a car, only for those that really move (see movingcar.js): the three for the traffic stay as light as they are.
//
// Nothing is drawn twice by hand. The near version of the car is made once more, every piece of it is given to the part that it lies on, and what one
// only sees when something is open is added: the edges and inner sides of doors and lids, the frames around them, the engine and the boot.
// A new car needs one more line in its table, "opens", see panelsOf() in carshapes.js.

import { triangles } from '../world/build.js';
import {
  CHROME, EDGE, FINS, GLASS, GLOSSY, INSIDE, K, KNOWN, LINING, MODELS, PAINT, PART, Pen, RIM, SEAT, TRIM, TYRE, add, at, backwards, cross, cut, dot, known, mix, mix3, spread, sub, unit,
} from './carshapes.js';
import { SAGA_PARTS } from './sagaparts.js';
import { ears } from './shaping.js';

const OWN = { saga: SAGA_PARTS }; // cars that have a cabin, an engine and a boot of their own. All others share the simple ones below

export const WIDE = [1.13, 1.2]; // how far the front and the rear doors open
// The parts by their numbers. Doors and windows: front right, front left, rear right, rear left. Wheels in the same order.
export const BONE = { body: 0, wheel: 1, steering: 5, driver: 6, door: 7, glass: 11, bonnet: 15, lid: 16, wiper: 17, flap: 19, prop: 20, mirror: 21, blade: 23 }; // blade: those of the wipers, only where they turn on their arms
export const BONES = 25;
// What does not move on its own but can be taken out, for the page that takes a car apart, see apart.js: it has a number too, and stands with the body.
export const LOOSE = Object.fromEntries(['block', 'head', 'cover', 'belt', 'timing', 'mount', 'exhaust', 'intake', 'pan', 'paper', 'lid', 'duct', 'ignition', 'gearbox', 'dynamo', 'radiator', 'fan', 'hoses', 'battery', 'tank', 'brake', 'steering',
  'seatRight', 'seatLeft', 'bench', 'dash', 'console', 'windscreen', 'rearWindow', 'lamps', 'tailLamps', 'pistons', 'camshaft', 'clutch', 'boot', 'strap', 'crankRight', 'crankLeft'].map((name, i) => [name, BONES + i]));
export const ALL = BONES + Object.keys(LOOSE).length;
export const canMove = (id) => !!KNOWN[id]?.opens;
// How a car stands on its wheels, if that is known better than from its table: so much lower, with its nose so much down (radians), and its tyres so flat where they stand (metres).
const LEVEL = { low: 0, nose: 0, flat: 0, room: 0.045 };

const SEAL = { ...TRIM, hex: 0x101113 };
const BLACK = { ...INSIDE, hex: 0x1b1c1e };
const METAL = { ...RIM, hex: 0x74787b };
const HOSE = { ...TRIM, hex: 0x17181a };
const CLEAR = { ...INSIDE, hex: 0xc9ccbd }; // bottles for water
const FELT = { ...INSIDE, hex: 0x2b2c2e };

// Keeps all pieces in place of drawing them.
class Notes extends Pen {
  constructor() {
    super();
    this.list = [];
    this.what = null;
  }

  name(what = null, more = null) {
    this.what = what && { what, more };
    return this;
  }

  face(mat, pts, n = null, uv = null) {
    this.list.push({ mat, pts, n, uv: this.shaded(mat, pts, n, uv), now: this.now, what: this.what?.what, more: this.what?.more });
    return this;
  }
}

// Draws the finished car. A place on a cloth has three numbers in place of two: how little light gets to it, and where it lies across and along the cloth. The first one goes to those of its part, which has no use for them there.
// bends: cuts and bends all that opens with the bonnet, see sagabonnet.js
class Fine extends Pen {
  face(mat, pts, n = null, uv = null) {
    const { bends, share } = this;
    if (mat.tag !== undefined) uv = pts.map(() => [mat.tag, 0]); // one number for all of a surface, see SIGNAL and K.lit in cabinpaint.js
    if (mat.rough || mat.satin) uv = this.shaded(mat, pts, n, uv).map(([shade]) => [shade, mat.satin ?? 2]); // see vCloth there
    if (bends && this.now[3] === BONE.bonnet) {
      this.bends = null;
      for (const f of bends({ mat, pts, n, uv: this.shaded(mat, pts, n, uv) })) this.face(f.mat, f.pts, f.n, f.uv);
      this.bends = bends;
      return this;
    }
    const list = mat.see ? this.g : this.b, first = list.idx.length, cloth = uv?.[0].length === 3;
    super.face(mat, pts, n, cloth ? uv.map(([, u, v]) => [u, v]) : uv);
    if (cloth) {
      const { extra } = this.b, from = extra.length - pts.length * 4;
      uv.forEach(([shade], i) => { extra[from + i * 4] = shade; });
    }
    if (share) { const { extra } = list, from = extra.length - pts.length * 4; pts.forEach((p, i) => { extra[from + i * 4 + 3] = share(p); }); } // see moved() in sagalevers.js
    if (Array.isArray(n?.[0])) this.settle(list, first);
    return this;
  }

  // Where a sheet is folded very narrow a triangle can go round the wrong way: then it gets the light from behind, see DoubleSide in movingcar.js. So each one goes round as its corners say.
  settle({ idx, pos, dir }, first) {
    for (let t = first; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      let sum = 0;
      for (let k = 0; k < 3; k++) { const d = idx[t + k] * 4; sum += dir[d] * (uy * vz - uz * vy) + dir[d + 1] * (uz * vx - ux * vz) + dir[d + 2] * (ux * vy - uy * vx); }
      if (sum < 0) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
    }
  }
}

const middle = (pts) => mix3(pts.reduce((s, p) => add(s, p), [0, 0, 0]), [0, 0, 0], 1 - 1 / pts.length);
const mirror = ([x, y, z]) => [x, y, -z];
const inRing = (ring, x, y) => ring.reduce((odd, [x0, y0], i) => {
  const [x1, y1] = ring[(i + 1) % ring.length];
  return y0 > y !== y1 > y && x < x0 + ((y - y0) / (y1 - y0)) * (x1 - x0) ? !odd : odd;
}, false);

// How far a point is from a line between two others, and from a triangle. Written out in single numbers: it is asked some hundred thousand times for each car.
function beside(x, y, z, q, r) {
  const ex = r[0] - q[0], ey = r[1] - q[1], ez = r[2] - q[2], dx = x - q[0], dy = y - q[1], dz = z - q[2], k = Math.max(0, Math.min(1, (dx * ex + dy * ey + dz * ez) / (ex * ex + ey * ey + ez * ez || 1)));
  const fx = dx - ex * k, fy = dy - ey * k, fz = dz - ez * k;
  return Math.sqrt(fx * fx + fy * fy + fz * fz);
}
function apart([x, y, z], [a, b, c]) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], wx = x - a[0], wy = y - a[1], wz = z - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, size = nx * nx + ny * ny + nz * nz;
  if (size > 1e-14) {
    const s = ((wy * vz - wz * vy) * nx + (wz * vx - wx * vz) * ny + (wx * vy - wy * vx) * nz) / size, t = ((uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz) / size;
    if (s >= 0 && t >= 0 && s + t <= 1) return Math.abs(wx * nx + wy * ny + wz * nz) / Math.sqrt(size);
  }
  return Math.min(beside(x, y, z, a, b), beside(x, y, z, b, c), beside(x, y, z, c, a));
}

// The skin as it is drawn. The body itself is a little rounder than its flat pieces, so what stands behind them has to ask here how far out it may reach.
// axis: from where one looks, 0 from in front, 1 from above, 2 from the right. The answer: how far out the skin is at a place, given by its two other
// numbers in the order x, y, z. near: of several pieces the one that is closest to this. Without it the outermost one.
function skinOf(faces, axis) {
  const [u, v] = [[1, 2], [0, 2], [0, 1]][axis], list = [];
  for (const { pts } of faces) for (let i = 2; i < pts.length; i++) {
    const [a, b, c] = [pts[0], pts[i - 1], pts[i]], det = (b[u] - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (b[v] - a[v]), span = (k) => [Math.min(a[k], b[k], c[k]) - 1e-3, Math.max(a[k], b[k], c[k]) + 1e-3];
    if (Math.abs(det) > 1e-9) list.push([...span(u), ...span(v), a, b, c, det]);
  }
  return (p, q, near = null) => {
    let best = null;
    for (const [u0, u1, v0, v1, a, b, c, det] of list) {
      if (p < u0 || p > u1 || q < v0 || q > v1) continue;
      const s = ((p - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (q - a[v])) / det, t = ((b[u] - a[u]) * (q - a[v]) - (p - a[u]) * (b[v] - a[v])) / det;
      if (s < -1e-3 || t < -1e-3 || s + t > 1.001) continue;
      const far = a[axis] + s * (b[axis] - a[axis]) + t * (c[axis] - a[axis]);
      if (best === null || (near === null ? far > best : Math.abs(far - near) < Math.abs(best - near))) best = far;
    }
    return best;
  };
}

// The part of a piece where along(point) is more than 0. Its places in the picture and its directions are cut too.
function clip({ pts, n, uv, ...rest }, along) {
  const own = Array.isArray(n?.[0]), out = { ...rest, pts: [], n: own ? [] : n, uv: uv && [] };
  const put = (i, j, t) => {
    out.pts.push(mix3(pts[i], pts[j], t));
    if (own) out.n.push(mix3(n[i], n[j], t));
    if (uv) out.uv.push([mix(uv[i][0], uv[j][0], t), mix(uv[i][1], uv[j][1], t)]);
  };
  pts.forEach((p, i) => {
    const j = (i + 1) % pts.length, a = along(p), b = along(pts[j]);
    if (a >= 0) put(i, i, 0);
    if (a * b < 0) put(i, j, a / (a - b));
  });
  return out.pts.length > 2 ? out : null;
}

// What is left of a piece around a hole that is bigger than it. ring: the edge of the hole, places x, y that go around to the left, without a dent.
// Only the corners of the piece, those of the hole and the places where both cross are used: so what lies beside it fits without a crack.
function bitten({ pts, n, uv, ...rest }, ring) {
  const own = Array.isArray(n?.[0]), out = [], many = ring.length, turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const blend = (list, w) => { const mean = (get) => get(list[0]).map((_, q) => list.reduce((s, c, i) => s + get(c)[q] * w[i], 0)); return { p: mean((c) => c.p), n: own ? mean((c) => c.n) : null, uv: uv ? mean((c) => c.uv) : null }; };
  for (let k = 2; k < pts.length; k++) {
    const three = [0, k - 1, k].map((i) => ({ p: pts[i], n: own ? n[i] : null, uv: uv?.[i] }));
    const back = turn(...three.map((c) => c.p)) < 0; // it goes around to the right, as on the left side of the car
    if (back) three.reverse();
    // Once around the piece: its corners outside of the hole, and where its edge goes into the hole (1) or comes out of it (-1), and how far around the hole that is
    const line = three.flatMap((a, i) => {
      const b = three[(i + 1) % 3], crossed = [];
      ring.forEach((q, e) => {
        const r = ring[(e + 1) % many], [s, t] = [turn(q, r, a.p), turn(q, r, b.p)], [u, v] = [turn(a.p, b.p, q), turn(a.p, b.p, r)];
        if (s > 0 !== t > 0 && u > 0 !== v > 0) crossed.push({ ...blend([a, b], [t / (t - s), s / (s - t)]), t: s / (s - t), way: t > 0 ? 1 : -1, round: e + u / (u - v) });
      });
      return [...(ring.every((q, e) => turn(q, ring[(e + 1) % many], a.p) > 0) ? [] : [a]), ...crossed.sort((c, d) => c.t - d.t)];
    });
    const leaves = line.filter((c) => c.way === -1), whole = turn(...three.map((c) => c.p)), within = (q) => { const w = [turn(three[1].p, three[2].p, q), turn(three[2].p, three[0].p, q), turn(three[0].p, three[1].p, q)].map((v) => v / whole); return blend(three, w); };
    if (!leaves.length) { if (line.length) out.push(back ? three.reverse() : three); continue; }
    while (leaves.length) {
      const first = leaves.pop(), shape = [];
      for (let now = first; ;) {
        let i = line.indexOf(now);
        do shape.push(line[i]), i = (i + 1) % line.length; while (line[i].way !== 1);
        const into = line[i], back = (c) => (into.round - c.round + many) % many;
        shape.push(into);
        // Back along the edge of the hole to where the piece begins again
        const next = [first, ...leaves].reduce((a, b) => (back(b) < back(a) ? b : a));
        for (let e = Math.floor(into.round), far = back(next); (into.round - e + many) % many < far; e = (e - 1 + many) % many) shape.push(within(ring[e]));
        if (next === first) break;
        leaves.splice(leaves.indexOf(next), 1);
        now = next;
      }
      out.push(...ears(shape, (a, b, c) => turn(a.p, b.p, c.p), 1e-12).map((one) => (back ? one.reverse() : one)));
    }
  }
  return out.map((c) => ({ ...rest, pts: c.map((q) => q.p), n: own ? c.map((q) => q.n) : n, uv: uv && c.map((q) => q.uv) }));
}

// The lining of a car that has a cabin of its own: where its triangles meet it is lit as one soft skin, unless they meet at a sharp fold.
const FOLD = 0.6; // the cosine of the sharpest bend that is still soft
function rounded(list) {
  const at = new Map(), key = (p) => p.map((v) => Math.round(v * 500)).join();
  const ways = list.map(([{ pts, n }]) => { const to = spread(pts), own = n && (Array.isArray(n[0]) ? n[0] : n); return own && dot(to, own) < 0 ? to.map((v) => -v) : to; });
  list.forEach(([{ pts }], i) => { for (const p of pts) { const k = key(p); at.set(k, [...(at.get(k) ?? []), ways[i]]); } });
  return list.map(([f, bone], i) => {
    const own = unit(ways[i]);
    return [{ ...f, n: f.pts.map((p) => unit(at.get(key(p)).reduce((s, w) => (dot(unit(w), own) > FOLD ? add(s, w) : s), [0, 0, 0]))) }, bone];
  });
}

// A triangle in smaller ones, none of its sides longer than most. A side is cut by its length alone, so the piece next to it gets the same corner.
function finer(f, most) {
  const [ab, bc, ca] = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => Math.hypot(...sub(f.pts[i], f.pts[j])) > most), of = (list, ...ways) => ways.map(([i, j]) => (i === j ? list[i] : mix3(list[i], list[j], 0.5)));
  if (!ab && !bc && !ca) return [f];
  const [A, B, C, P, Q, R] = [[0, 0], [1, 1], [2, 2], [0, 1], [1, 2], [2, 0]];
  // Two sides cut: a triangle, and four corners that are divided along the shorter way, on both sides of the car alike
  const four = (tip, p, q, r, s) => { const long = (i, j) => { const [a, b] = of(f.pts, i, j); return Math.hypot(...sub(a, b)); }; return [tip, ...(long(p, r) < long(q, s) - 1e-6 ? [[p, q, r], [p, r, s]] : [[p, q, s], [q, r, s]])]; };
  const cuts = ab && bc && ca ? [[A, P, R], [P, B, Q], [R, Q, C], [P, Q, R]] : ab && bc ? four([P, B, Q], A, P, Q, C) : bc && ca ? four([Q, C, R], B, Q, R, A) : ca && ab ? four([R, A, P], C, R, P, B)
    : ab ? [[A, P, C], [P, B, C]] : bc ? [[B, Q, A], [Q, C, A]] : [[C, R, B], [R, A, B]];
  return cuts.flatMap((ways) => finer({ ...f, pts: of(f.pts, ...ways), n: Array.isArray(f.n?.[0]) ? of(f.n, ...ways) : f.n, uv: null }, most));
}

// Points in between, so that a line follows the side of the car: one every step metres, and more where the side has a fold that a straight piece would leave.
const folded = (a, b, on, deep) => {
  const m = on([mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5)]);
  return deep && Math.abs(m[2] - mix(a[2], b[2], 0.5)) > 0.002 ? [...folded(a, m, on, deep - 1), m, ...folded(m, b, on, deep - 1)] : [];
};
const dense = (line, on, step = 0.07) => line.flatMap((b, i) => {
  if (!i) return [on(b)];
  const a = line[i - 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), way = (k) => on([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
  return Array.from({ length: n }, (_, k) => { const from = way(k), to = way(k + 1); return [...folded(from, to, on, 3), to]; }).flat();
});

// Without the points where the line runs straight on.
const spare = (pts) => pts.reduce((kept, p, i) => {
  const a = kept.at(-1), b = pts[i + 1];
  if (!a || !b) return [...kept, p];
  const way = sub(b, a), size = dot(way, way), first = pts.indexOf(a);
  return pts.slice(first + 1, i + 1).every((q) => { const w = sub(q, a); return Math.hypot(...sub(w, mix3([0, 0, 0], way, dot(w, way) / size))) < 0.0006; }) ? kept : [...kept, p];
}, []);

// ---------- where everything is ----------

// The outlines of the two doors of the right side, and what lies around them.
function doorways(spec, at0) {
  const { on, rim, row, skin } = at0;
  const { rows: marks, cabin } = spec, [begin, head, rear] = [marks.begin, marks.head, marks.rear].map(row);
  // The edges lie where the skin is drawn, or they stand out of the gaps
  const drawn = ([x, y]) => { const z = on([x, y])[2], own = skin.right(x, y, z); return [x, y, own !== null && Math.abs(own - z) < 0.03 ? own : z]; };
  const [front, centre, last] = spec.doors.map((line) => dense(line, drawn)), behind = dense(spec.behind, drawn), post = spec.post ? dense(spec.post, drawn) : [];
  // eaves: the frames of the doors reach over the edge of the roof, see sagasides.js
  const top = spec.eaves?.(at0) ?? [rim.slice(begin, head + 1), rim.slice(head, rear + 1)], over = spec.eaves ? [...top[0].slice(0, -4), ...top[1].slice(3)] : rim.slice(begin, rear + 1);
  // Where the lining of the doors ends above, and how far it is from the middle of the car
  const belt = (x) => at(spec.belt, x) + 0.012, wall = (x) => on([x, cabin.wall(x)])[2] - 0.055;
  const ends = spec.ends === undefined ? centre.length - 1 : centre.findIndex((p) => Math.abs(p[1] - spec.ends) < 1e-6), gap = centre.slice(0, ends + 1); // that beside a front door that ends higher
  const below = [front, centre].map((a, i) => spare(dense([a.at(-1), [gap, last][i].at(-1)].map((p) => p.slice(0, 2)), drawn, 0.15)));
  return {
    front, centre, last, post, belt, wall, below, top, begin, head, rear, eaves: new Set(spec.eaves ? over.slice(1, -1) : []), folded: new Set(spec.eaves ? [...top[0].slice(1), ...top[1].slice(0, -1)] : []), ground: cabin.floor.at(-1)[1],
    // Counter-clockwise from outside, x forward is to the right: from the upper front corner back along the roof, down and forward again
    rings: [
      [...top[0], ...backwards(post), ...gap, ...backwards(below[0]).slice(1, -1), ...backwards(front)],
      [...top[1], ...backwards(behind).slice(0, -1), ...last, ...backwards(below[1]).slice(1, -1), ...backwards(centre), ...post],
    ].map((ring) => ring.filter((p, i) => Math.hypot(...sub(p, ring.at(i - 1))) > 2e-3)),
    around: (spec.coupe ? [...top[0], ...centre, ...backwards(below[0]).slice(1), ...backwards(front).slice(1)]
      : [...over, ...backwards(behind).slice(0, -1), ...last, ...backwards(below[1]).slice(1), ...backwards(centre.slice(ends)).slice(1), ...backwards(below[0]).slice(1), ...backwards(front).slice(1)])
      .filter((p, i, ring) => Math.hypot(...sub(p, ring.at(i - 1))) > 2e-3),
  };
}

// The bonnet or the lid behind: its pieces of the ribbon, and its outline on the right side from the middle of the hinge to the middle of the free edge.
function cover(list, { rows, row }) {
  const steps = list.map(([x, col, slant]) => [row(x), col, slant]), [first, end] = [steps[0][0], steps.at(-1)[0]], way = first < end ? 1 : -1, cells = [], wide = (r) => {
    let col = steps[0][1];
    for (const [k, c] of steps) if (c !== undefined && (r - k) * way > 0) col = c;
    return col;
  };
  for (let r = first; r !== end; r += way) {
    const [a, b] = way > 0 ? [r, r + 1] : [r - 1, r];
    // slant: where it gets wider its edge runs slantwise over the last piece, and what lies outside of that stays with the body.
    const last = wide(r + way), slant = steps.some(([k, , s]) => s && k === r);
    for (let c = 1; c <= last; c++) cells.push(slant && c === last ? [rows[r][c - 1], rows[r + way][c - 1], rows[r + way][c], rows[r][c - 1]] : [rows[a][c - 1], rows[b][c - 1], rows[b][c], rows[a][c]]);
  }
  const edge = rows[first].slice(0, steps[0][1] + 1);
  for (let r = first; r !== end; r += way) {
    const c = wide(r + way), before = edge.at(-1);
    if (before !== rows[r][c]) for (let k = rows[r].indexOf(before) - 1; k >= c; k--) edge.push(rows[r][k]); // a step inwards
    edge.push(rows[r + way][c]);
  }
  edge.push(...backwards(rows[end].slice(0, wide(end))));
  return { cells, edge: edge.filter((p, i) => !i || Math.hypot(...sub(p, edge[i - 1])) > 1e-4), hinge: rows[first], free: rows[end] };
}

// The edge of what opens begins in the dark line of the paint. Without this it shines through that line when all is shut, as light dashes. The first two points lie on the line.
const lined = (pts) => pts.map((p, i) => [EDGE + (i < 2 ? 0 : 0.05), p[1]]);

// ---------- the whole shape ----------

// The shape of one car, as plain lists like those of carShape(), and joints: how each part moves, see bonesOf() in carmoves.js.
// dressed: false leaves the outside of the first Saga as it is in the city, for the tests that compare both.
export function movingShape({ id, dressed = true }) {
  const spec = KNOWN[id], own = OWN[id], notes = new Notes(), parts = known(notes, own ? { ...spec, inside: own.inside, ...(dressed && own.shape) } : spec, 0), { on, rows, body } = parts;
  // From above also the windscreen and its black border, which have no name. In front only what is there, or one would find the tail of the car through an opening.
  const metal = notes.list.filter((f) => f.what === 'body'), skin = { front: skinOf(metal.filter((f) => f.pts.some((p) => p[0] > 0)), 0), fins: skinOf(notes.list.filter((f) => f.mat === FINS), 0), above: skinOf(notes.list.filter((f) => !f.what || f.what === 'body'), 1), right: skinOf(metal, 2) };
  const at0 = { ...parts, rim: rows.map((r) => r.at(-1)), skin }, ways = doorways(parts.spec, at0), { opens } = parts.spec, bonnet = cover(opens.bonnet, at0), lid = cover(opens.lid, at0);
  const out = new Fine(), joints = { id, hatch: !!spec.opens.hatch, ...(own ? { levers: true } : null), ...(spec.opens.small ? { small: true } : null), ...(spec.bed ? { bed: true } : null), radius: spec.r, axles: spec.axles, track: (dressed && own?.track) || spec.track, stance: (dressed && own?.stance) || LEVEL };
  out.keeps = true;
  out.bowls = (dressed && own?.shape.bowls) || spec.bowls; // so that the covers of the lamps find their reflectors, see Pen.face()
  // What can be taken out of the body, though it does not move on its own: the windows in front and behind, and the lamps
  const LAMPS = [K.head, K.clear, K.left, K.right, K.tail, K.stop], end = MODELS[id].length / 2 - 0.55;
  const taken = ({ mat, pts }) => {
    const [x, , z] = middle(pts);
    if (mat === GLASS) return Math.abs(unit(spread(pts))[0]) > 0.25 && Math.abs(z) < 0.72 ? (x > 0 ? LOOSE.windscreen : LOOSE.rearWindow) : BONE.body;
    return LAMPS.includes(mat.kind) && Math.abs(x) > end ? (x > 0 ? LOOSE.lamps : LOOSE.tailLamps) : BONE.body;
  };
  const put = (f, bone) => {
    const way = own?.pane && f.mat === GLASS ? unit(spread(f.pts)) : null; // its panes are bowed evenly, whatever the few points of their shape say
    out.part(bone === BONE.body ? taken(f) : bone).face(f.mat, f.pts, way ? f.pts.map((p) => own.pane(p, way)) : (f.n ?? null), f.uv ?? null);
  };

  // ---- whose piece is it? ----

  const inDoor = (p) => (spec.coupe ? [0] : [0, 1]).findIndex((i) => inRing(ways.rings[i], p[0], p[1]));
  // A piece with four corners need not be flat, so it is looked for across both its diagonals.
  const cells = [bonnet, lid].map(({ cells: list }) => list.flatMap((c) => [c, c.map(mirror)]).flatMap((c) => c.map((_, i) => c.filter((__, k) => k !== i))));
  const whose = (f) => {
    const m = middle(f.pts), own = middle(f.pts.slice(0, 3)), n = unit(spread(f.pts));
    for (const [i, bone] of [[0, BONE.bonnet], [1, BONE.lid]]) if ([own, ...(f.mat === GLASS ? [] : f.pts)].every((p) => cells[i].some((t) => apart(p, t) < (f.mat === GLASS ? 0.02 : 0.004)))) return bone;
    if (OWN[id] && f.mat === GLASS && Math.abs(n[0]) > 0.25) return BONE.body; // the windscreen beside its pillar, which stands before the door
    const door = (Math.abs(n[2]) > 0.25 || (ways.eaves.size && m[1] > 0.9)) && Math.abs(m[2]) > 0.35 ? inDoor(m) : -1;
    return door < 0 ? BONE.body : BONE.door + door * 2 + (m[2] < 0 ? 1 : 0);
  };
  const base = notes.list.filter((f) => f.what === 'body' || f.mat === GLASS), homes = base.map(whose);
  // Where the paint was cut along the edge of a door it has corners of its own, between those of that edge. What is folded in there takes them over, or a crack stays open: see placesOf in sagaedge.js
  if (own) ways.rings.forEach((ring, i) => { ring.corners = base.flatMap((f, k) => (homes[k] === BONE.door + i * 2 && f.mat === PAINT ? f.pts : [])); });
  const bent = dressed && own?.bonnet?.({ clip, base: skinOf(base.filter((f, i) => homes[i] === BONE.bonnet && f.mat === PAINT), 1) });
  if (bent) { out.bends = bent.pieces; bonnet.high = bent.high; }
  const pieces = base.flatMap(({ pts }, i) => pts.slice(2).map((p, k) => [homes[i], [pts[0], pts[k + 1], p]]));
  const home = (p) => pieces.reduce((best, [bone, t]) => {
    if (Math.min(Math.abs(t[0][0] - p[0]), Math.abs(t[1][0] - p[0]), Math.abs(t[2][0] - p[0])) > best[0] + 0.7) return best;
    const far = apart(p, t);
    return far < best[0] - 1e-9 ? [far, bone] : best; // as far from two of them: the first one, and not whichever the rounding makes nearer
  }, [Infinity, BONE.body])[1];
  // Where the frames of the doors reach the rubber of the windscreen, that is as near to them as to the glass: what lies outside of a door does not open with it.
  const rubbered = (p) => { const bone = home(p); return ways.eaves.size && bone >= BONE.door && bone < BONE.door + 4 && inDoor(p) < 0 ? BONE.body : bone; };
  // Nothing opens with the bonnet that lies no higher than its free edge, even if the bonnet is the nearest part: on the Saga the panel between the lamps and the badge on it.
  const free = bonnet.free.map((p) => [p[2], p[1]]), below = (p) => p[1] < at(free, Math.abs(p[2])) + 0.001;

  // ---- the windows of the doors ----

  // Behind the upright of the rear door the pane is fixed. barAt: where that is, by the height. A door without one opens its whole window.
  const barAt = (y) => { if (!spec.bar) return -99; const [a, , , d] = spec.bar; return mix(a[0], d[0], (y - a[1]) / (d[1] - a[1])); };
  const panes = spec.coupe || spec.slide ? [[]] : [[], []], glide = (i, pts) => { // how deep a window can go, and the angle at which it stands down there
    const low = pts.filter((p) => p[1] < ways.belt(p[0]) + 0.05), high = Math.max(...pts.map((p) => p[1] - ways.belt(p[0]))) + 0.012;
    const slot = [0, middle(low)[1], middle(low)[2]], lean = Math.atan2(slot[2] - Math.min(...pts.map((p) => p[2])), Math.max(...pts.map((p) => p[1])) - slot[1]);
    const free = (d) => pts.every(([x, y]) => y - d > ways.belt(x) - 0.03 || [[-0.012, -0.03], [0.012, -0.03]].every(([a, b]) => inRing(ways.rings[i], x + a, y - d + b)));
    let deep = 0;
    while (deep < high && free(deep + 0.01)) deep += 0.01;
    return { deep, full: deep >= high - 0.01, slot, lean };
  };

  // A light lining lies 8 mm behind the paint. It ends a little before the edges of the doors and of their opening, or its rim comes through their paint as a row of light dots.
  // Below the edge of the roof and beside the windscreen it ends where it meets the wall of the opening, see inner below: so far in from the edge, and so deep under the paint.
  const eaves = [...ways.eaves].slice(1).map((b, i) => { const a = [...ways.eaves][i], w = unit(sub(b, a)), into = unit(add([0, 0, -1], w, w[2])), n = cross(w, into), [far, deep] = a[1] > 1.29 && a[0] < 0.3 ? [0.0215, 0.005] : [0.015, 0.008]; return { a, w, into, up: n[1] < 0 ? n.map((v) => -v) : n, long: Math.hypot(...sub(b, a)), far, deep }; });
  const under = ([x, y, z]) => {
    for (const { a, w, into, up, long, far, deep } of eaves) {
      const v = sub([x, y, Math.abs(z)], a), t = dot(v, w), d = dot(v, into), h = dot(v, up);
      if (t < -0.002 || t > long + 0.002 || h < -0.016 || h > 0.004 || d < -0.012 || d > far) continue;
      const p = add(add(add(a, w, t), into, far), up, -deep);
      return [p[0], p[1], z < 0 ? -p[2] : p[2]];
    }
    return null;
  };
  const shorter = (pts, bone) => {
    const door = bone === BONE.body ? -1 : (bone - BONE.door) >> 1, ring = ways.rings[door] ?? ways.around, room = door < 0 ? 0.004 : -0.002;
    const out = Math.sign(ring.reduce((sum, [x, y], i) => { const [x1, y1] = ring[(i + 1) % ring.length]; return sum + x * y1 - x1 * y; }, 0));
    return pts.map(([x, y, z]) => {
      const hidden = door < 0 ? under([x, y, z]) : null;
      if (hidden) return hidden;
      ring.forEach(([ax, ay, az], i) => {
        if (door < 0 && ways.eaves.size && y > 1.29 && Math.abs(z) < az - 0.02) return; // the lining of the roof is as high as that edge, but lies further in
        const [bx, by] = ring[(i + 1) % ring.length], long = Math.hypot(bx - ax, by - ay), u = ((by - ay) / long) * out, v = ((ax - bx) / long) * out; // u, v: away from the middle of the ring
        const along = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long, far = (x - ax) * u + (y - ay) * v;
        if (along < -0.01 || along > long + 0.01 || Math.abs(far) > 0.008 || (room > 0 ? far >= room : far <= room)) return;
        x += (room - far) * u;
        y += (room - far) * v;
      });
      return [x, y, z];
    });
  };
  const linings = [];
  for (const f of notes.list) {
    const [px, py, pz, kind] = f.now, side = pz < 0 ? 1 : 0, m = middle(f.pts), left = m[2] < 0 ? 1 : 0;
    if (kind === PART.front || kind === PART.rear) {
      if (own && dressed) continue; // it has its own wheels, see sagaskin.js
      // The inner side of a wheel is one dark disc: it is hardly ever seen, and that saves some triangles.
      const inner = f.pts.every((p) => Math.abs(p[2]) < Math.abs(pz) - spec.tyre * 0.49);
      if (inner && f.mat.kind === TYRE.kind) continue;
      const pts = inner ? f.pts.map((p) => [mix(px, p[0], 1.48), mix(py, p[1], 1.48), p[2]]) : f.pts;
      put({ ...f, pts }, BONE.wheel + (kind === PART.rear ? 2 : 0) + side);
      continue;
    }
    if (kind === PART.steering) { joints.wheel ??= [...f.now.slice(0, 3), own?.tilt ?? 0.42]; put(f, BONE.steering); continue; }
    if (kind === PART.driver) { put(f, BONE.driver); continue; }
    if (f.what === 'wall' || (f.what === 'back' && joints.hatch)) continue; // made anew below
    if (f.what === 'mirror') { if (!own) put(f, BONE.mirror + left); joints.mirror = f.more; continue; }
    if (f.what === 'wiper') {
      joints.wipers ??= [];
      let i = joints.wipers.findIndex((p) => p === f.more);
      if (i < 0) i = joints.wipers.push(f.more) - 1;
      if (!own) put(f, BONE.wiper + i);
      continue;
    }
    if (f.what === 'flap') { joints.flap = f.more; if (!own || !dressed) put(f, BONE.flap); continue; }
    // The wheel arches go across the whole car. Between the front wheels is the engine.
    if (f.what === 'under' && m[0] > ways.front[0][0] && m[1] > 0.29 && f.pts.some((p) => p[2] > 0.43) && f.pts.some((p) => p[2] < -0.43)) {
      for (const s of [-1, 1]) { const half = clip(f, (p) => p[2] * s - 0.42); if (half) put(own?.well ? { ...half, pts: half.pts.map(own.well) } : half, BONE.body); }
      continue;
    }
    // Between the rear wheels is the boot, if the car has one of its own that is deeper than the wheel arches
    if (own && f.what === 'under' && m[0] < ways.last[0][0] + 0.45 && m[0] > -1.45 && f.pts.some((p) => p[1] > 0.45) && f.pts.some((p) => p[2] > 0.43) && f.pts.some((p) => p[2] < -0.43)) {
      if (m[0] < own.housed) continue; // the black sheet around the wheel is enough there, see housings() in sagaskin.js
      for (const s of [-1, 1]) { const half = clip(f, (p) => p[2] * s - 0.42); if (half) put({ ...half, pts: half.pts.map(own.arch) }, BONE.body); }
      continue;
    }
    if (f.what === 'gate') { put(f, BONE.lid); continue; } // the inner side of the tailgate of a bed
    if (f.what === 'bonnet') { put(f, BONE.bonnet); continue; } // the edge of an opening that reaches up to it
    if (own && (f.what === 'raised' || f.what === 'back')) continue; // its boot goes on to the seats
    if (f.what === 'under' || f.what === 'inside' || f.what === 'raised' || f.what === 'back') { const kept = own && f.what === 'under' && Math.abs(m[2]) > 0.4 && m[0] < 0 ? clip(f, (p) => p[0] - own.housed) : f; put(own && f.what === 'under' && Math.abs(m[2]) > 0.4 ? { ...kept, pts: kept.pts.map(m[0] < 0 ? own.arch : Math.abs(Math.abs(m[2]) - 0.42) < 1e-4 ? own.well : (p) => p) } : f, BONE.body); continue; }
    const i = base.indexOf(f), near = i < 0 ? rubbered(m) : homes[i], bone = i < 0 && near === BONE.bonnet && f.pts.every(below) ? BONE.body : near;
    if (f.mat === GLASS && bone >= BONE.door && bone < BONE.glass) {
      if (spec.slide && bone >= BONE.door + 2) { put(f, bone); continue; } // the pane of a sliding door is fixed
      const n = bone - BONE.door, k = n >> 1, moving = k ? clip(f, (p) => p[0] - barAt(p[1]) + 0.004) : f, still = k ? clip(f, (p) => barAt(p[1]) - p[0] - 0.004) : null;
      if (still) put(still, bone);
      if (moving) { put(moving, BONE.glass + n); if (n % 2 === 0) panes[k].push(...moving.pts); }
      continue;
    }
    if (own?.hole && dressed && f.mat === PAINT && bone === BONE.body && left) { for (const piece of bitten(f, own.hole)) put(piece, bone); continue; }
    if (!spec.lining || f.mat !== spec.lining) { put(f, bone); continue; }
    // A narrow piece can turn over when it gets shorter: then it is left out
    const pts = shorter(f.pts, bone), to = spread(f.pts);
    for (let k = 2; k < pts.length; k++) {
      const three = (list) => [list[0], list[k - 1], list[k]];
      if (dot(spread(three(pts)), to) <= 1e-9) continue;
      const piece = { ...f, pts: three(pts), n: Array.isArray(f.n?.[0]) ? three(f.n) : f.n, uv: f.uv && three(f.uv) };
      if (!own) { put(piece, bone); continue; }
      const mat = own.border(middle(piece.pts), bone, BONE);
      // Without one it has a sheet of its own there, see sagaroof.js. And it stops where the folded sheet of a door lies in front of it: it would come through that
      if (mat) for (const left of (own.cover[(bone - BONE.door) >> 1] ?? []).reduce((list, hole) => list.flatMap((q) => bitten(q, hole)), [{ ...piece, mat, uv: null }])) linings.push([left, bone]);
    }
  }
  out.dim = own?.dim ?? null;
  for (const [piece, bone] of rounded(linings)) for (const part of finer(piece, 0.13)) put(part, bone);
  out.dim = null;
  const [foot, top] = [rows[parts.foot][0], rows[parts.top][0]];
  joints.screen = unit([top[1] - foot[1], foot[0] - top[0], 0]).slice(0, 2); // which way the windscreen looks
  joints.glass = panes.map((pts, i) => glide(i, pts));
  // Both end windows, which the bonnet and the lid of the boot mirror: where their lower and their upper edge is in the middle of the car (x, y, x, y), and how far to the side they reach there
  joints.windows = [1, -1].map((s) => {
    const pts = notes.list.flatMap((f) => (f.mat === GLASS && unit(spread(f.pts))[0] * s > 0.25 ? f.pts : [])).sort((a, b) => a[1] - b[1]);
    if (!pts.length) return [s * 9, 0, s * 9, 0, 0, 0];
    const near = pts.filter((p) => Math.abs(p[2]) < 0.25), [low, high] = [near[0] ?? pts[0], near.at(-1) ?? pts.at(-1)], tall = high[1] - low[1];
    const wide = (from, to) => Math.max(...pts.filter((p) => p[1] >= low[1] + tall * from - 0.05 && p[1] <= low[1] + tall * to + 0.05).map((p) => Math.abs(p[2])));
    return [low[0], low[1], high[0], high[1], wide(0, 0), wide(1, 1)];
  });

  // ---- what one sees when something is open ----

  // For both sides: the right one, and its mirror image. to: which way the piece looks, or a list with one way for each of its places.
  const both = (bone, mat, pts, to, step = 0, uv = null) => {
    const size = spread(pts);
    if (Math.hypot(...size) < 1e-7) return;
    if (Array.isArray(to[0])) {
      const [at, ways, own] = [pts, to, uv].map((list) => (list && dot(size, to.reduce((s, w) => add(s, w))) < 0 ? backwards(list) : list));
      out.part(bone).face(mat, at, ways, own);
      out.part(bone + step).face(mat, backwards(at).map(mirror), backwards(ways).map(mirror), own && backwards(own));
      return;
    }
    out.part(bone).look(mat, pts, to, uv);
    out.part(bone + step).look(mat, pts.map(mirror), mirror(to), uv);
  };
  const block = (bone, mat, x0, x1, y0, y1, z0, z1, step = 0, sides = 'xXyYzZ') => {
    out.part(bone).box(mat, x0, x1, y0, y1, z0, z1, sides);
    out.part(bone + step).box(mat, x0, x1, y0, y1, -z1, -z0, sides.replace(/[zZ]/g, (c) => (c === 'z' ? 'Z' : 'z')));
  };
  joints.wall = Math.min(...bonnet.hinge.slice(0, 4).map((p) => p[0]));
  joints.front = bonnet.hinge[3];
  out.dim = own?.dim ?? null;
  doorsOf({ spec, body, ways, both, block, joints, on, skin, own, out });
  const side = ([x, y]) => { const z = on([x, y])[2]; return [x, y, skin.right(x, y, z) ?? z]; };
  own?.cabin({ out, ways, parts, joints, eye: MODELS[id].eye, side, BONE, LOOSE });
  if (own && dressed) own.dress({ out, spec, rows, skin, side, look: body.true, high: (x, z) => onLid(bonnet, x, z), joints, BONE, LOOSE });
  if (spec.slide) Object.assign(joints.doors[1], { slide: spec.slide });
  coversOf({ spec, ways, out, both, joints, bonnet, lid, body, skin, whose, own });
  if (spec.opens.small) bottlesOf({ out, joints, bonnet });
  else if (own) own.engine({ out, rod: (...all) => propOf({ out, joints, bonnet }, ...all), BONE, LOOSE });
  else engineOf({ spec, ways, out, joints, bonnet, skin });
  if (!own || !dressed) flapOf({ spec, out, joints, on });

  // The directions get 16 bits instead of 8: this car is looked at from near by, and with 8 its panes and doors would mirror sky and trees in small steps
  // A triangle whose corners lie on one line shows nothing: it is left out
  const lean = (build) => {
    const { idx, pos } = build, kept = [];
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-9) kept.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    build.idx = kept;
    return build;
  };
  const packed = (build) => ({ ...lean(build).data(), dir: Int16Array.from(build.dir, (v) => Math.max(-32767, Math.min(32767, Math.round(v * 258)))) });
  return { solid: packed(out.b), glass: packed(out.g), joints };
}

// ---------- doors ----------

function doorsOf({ spec, body, ways, both, block, joints, on, skin, own, out }) {
  const { belt, wall, rings, front, centre, last, ground } = ways, low = ([x, y]) => y < belt(x) + 0.002;
  const [[end, high], [step]] = spec.cabin.floor, ahead = spec.cabin.floor.at(-1)[0];
  // The inner end of an edge: the lining of the door, or close behind the frame of its window
  const deep = (p, frame) => (low(p) ? [p[0], p[1], wall(p[0])] : ways.folded.has(p) ? add(p, body.way(p), -frame) : [p[0], p[1], p[2] - frame]);
  const flat = (bone, step2, mat, ring, out = 1, far = 0) => {
    if (ring.length < 3) return;
    for (const t of triangles(ring)) both(bone, mat, t.map((i) => [ring[i][0], ring[i][1], wall(ring[i][0]) - far]), [0, 0, out], step2);
  };
  // The same for a car of its own light: cut into smaller pieces, because the light has a value only at their corners. All of it looks to the middle of the car, so no edge is seen.
  const half = (pts, side) => pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length], p = side(a), q = side(b); return [...(p >= 0 ? [a] : []), ...(p * q < 0 ? [mix3(a, b, p / (p - q))] : [])]; });
  const parted = (list, k, v) => list.flatMap((pts) => [half(pts, (p) => p[k] - v), half(pts, (p) => v - p[k])]).filter((pts) => pts.length > 2 && Math.hypot(...spread(pts)) > 1e-6);
  const inside = (bone, step2, ring) => {
    if (!own) { flat(bone, step2, INSIDE, ring, -1); return; }
    let list = triangles(ring).map((t) => t.map((i) => [ring[i][0], ring[i][1], 0]));
    for (const y of [0.36, 0.45, 0.55, 0.65, 0.74, 0.81]) list = parted(list, 1, y);
    for (const x of [-1.2, -0.95, -0.7, -0.45, -0.17, 0.1, 0.35, 0.55, 0.7]) list = parted(list, 0, x);
    for (const pts of list) {
      if (pts.every(([x, y]) => x < -1.1999 && y < 0.8101)) continue; // there is the boot
      const seen = (spread(pts)[2] > 0 ? backwards(pts) : pts).map(([x, y]) => [x, y, wall(x)]);
      out.part(bone).face(own.lining, seen, [0, 0, -1]);
      out.part(bone + step2).face(own.lining, backwards(seen).map(mirror), [0, 0, 1]);
    }
  };
  const height = (p) => p[1] - belt(p[0]), lower = (ring) => cut(ring.map(([x, y]) => [x, y, 0]), height, 0)[0];
  // away: from the middle of a ring, square to its edge
  const aside = (ring, i) => { const a = ring[i], b = ring[(i + 1) % ring.length], w = unit([b[0] - a[0], b[1] - a[1], 0]); return [w[1], -w[0], 0]; };
  // Which way an edge looks at the four corners of its piece k. Where it bends only a little its pieces share one way there, or each of them would be a flat band with a shade of its own.
  const smooth = (sides) => (k) => { const n = sides.length, [a, b] = [sides[(k + n - 1) % n], sides[(k + 1) % n]].map((way) => (dot(way, sides[k]) > 0.64 ? unit(add(way, sides[k])) : sides[k])); return [a, b, b, a]; };
  const turning = (ring) => Math.sign(ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0));

  // The ends of the dashboard and the wall to the engine: they are only seen with a door open
  const { dash: [dx, dy] } = spec.cabin, fire = Math.max(ahead, joints.wall - 0.004), dz = wall(dx + 0.03);
  const [, hy, hz] = joints.front, y1 = Math.min(dy, hy - 0.02), z1 = Math.min(dz, hz - 0.02); // in front no higher and no wider than the hinge of the bonnet
  if (own) own.ends({ both, body: BONE.body, fire, ground, y1, z1, dz });
  else {
    both(BONE.body, SEAT, [[dx, dy - 0.192, dz], [fire, y1 - 0.192, z1], [fire, y1, z1], [dx, dy, dz]], [0, 0, 1]);
    both(BONE.body, INSIDE, [[dx + 0.05, ground, dz], [fire, ground, z1], [fire, y1 - 0.192, z1], [dx + 0.05, dy - 0.192, dz]], [0, 0, 1]);
  }

  joints.doors = (spec.coupe ? rings.slice(0, 1) : rings).map((ring, i) => {
    const bone = BONE.door + i * 2, line = (i ? centre : front).filter(low), sense = turning(ring), look = smooth(ring.map((_, k) => aside(ring, k).map((v) => v * sense)));
    const rim = own?.rim({ out, bone, i, ring, belt, wall, inner: (p) => deep(p, LINING) });
    ring.forEach((a, k) => {
      const j = (k + 1) % ring.length, pts = [a, ring[j], deep(ring[j], LINING), deep(a, LINING)];
      if (!rim?.has(k)) both(bone, PAINT, pts, look(k), 1, lined(pts));
    });
    const panel = lower(ring), lining = own?.lining ?? INSIDE;
    if (!own) inside(bone, 1, panel);
    const xs = panel.map((p) => p[0]), x0 = Math.min(...xs.filter((_, k) => height(panel[k]) > -0.02)), x1 = Math.max(...xs), y = belt((x0 + x1) / 2), n = 4;
    // The upper edge, with a slit for the window. It is no longer than the door is up there: below that many reach further forward.
    const tip = Math.max(...xs.filter((_, k) => height(panel[k]) > -0.02)) - 0.01;
    for (let k = 0; k < (own ? 0 : n); k++) {
      const [a, b] = [mix(x0, tip, k / n), mix(x0, tip, (k + 1) / n)];
      both(bone, lining, [[a, belt(a), wall(a)], [b, belt(b), wall(b)], [b, belt(b), wall(b) + 0.036], [a, belt(a), wall(a) + 0.036]], [0, 1, 0], 1);
    }
    // They turn a little inside the narrowest place of the front edge, but not so far inside that the widest one would walk away.
    const across = line.filter((p) => p[1] > 0.32).map((p) => p[2]), turns = { x: Math.max(...line.map((p) => p[0])), z: Math.max(Math.min(...across) - 0.012, Math.max(...across) - 0.108) };
    if (own) { own.card({ out, bone, i, ring, belt, wall, x0, tip }); return own.axes?.[i] ?? turns; }
    // An arm rest with a grip, the handle, the crank for the window, and a loudspeaker or a pocket below
    const z = wall((x0 + x1) / 2) - 0.004, length = x1 - x0, rest = [x0 + length * 0.2, x0 + length * 0.68];
    block(bone, SEAT, rest[0], rest[1], y - 0.21, y - 0.165, z - 0.05, z, 1, 'xXyYz');
    block(bone, GLOSSY, x1 - length * 0.3, x1 - length * 0.16, y - 0.105, y - 0.07, z - 0.008, z, 1, 'xXyYz');
    block(bone, CHROME, x1 - length * 0.29, x1 - length * 0.2, y - 0.095, y - 0.08, z - 0.018, z - 0.008, 1, 'xXyYz');
    const crank = [x1 - length * 0.36, y - 0.26, z];
    block(bone, GLOSSY, crank[0] - 0.02, crank[0] + 0.02, crank[1] - 0.02, crank[1] + 0.02, z - 0.02, z, 1, 'xXyYz');
    block(bone, CHROME, crank[0] - 0.006, crank[0] + 0.1, crank[1] - 0.007, crank[1] + 0.007, z - 0.028, z - 0.018, 1, 'xXyYz');
    block(bone, GLOSSY, crank[0] + 0.082, crank[0] + 0.1, crank[1] - 0.009, crank[1] + 0.009, z - 0.05, z - 0.028, 1, 'xXyYz');
    const pocket = i ? null : [x0 + length * 0.12, x1 - length * 0.12];
    if (pocket) block(bone, SEAT, pocket[0], pocket[1], ground + 0.05, ground + 0.16, z - 0.035, z, 1, 'xXyYz');
    return turns;
  });

  // The frame around both doors, a rubber seal on its inner edge, and the sill
  const { around } = ways, sense = turning(around);
  // eaves: beside the windscreen that frame goes down under its rubber
  const atScreen = (p) => ways.eaves.has(p) && p[0] > 0 && p[1] < 1.31;
  const down = (p) => (own ? Math.max(p[1] - 0.012, mix(belt(p[0]), p[1], 0.6)) : p[1] - 0.012); // on the first Saga never below the next place of its round corner behind the rear window
  const inner = around.map((p) => (atScreen(p) ? add(p, [-0.0024, -0.0179, -0.0288]) : !low(p) ? [p[0], down(p), p[2] - 0.042] : p[1] < ground + 0.005 ? [p[0], ground, wall(p[0])] : [p[0], p[1], wall(p[0])]));
  // The way into the opening, square to an edge. Where two edges meet both take the same one, half way between them: otherwise the sky shines through a crack there.
  const sides = around.map((_, k) => aside(around, k).map((v) => -v * sense)), over = around.map((a, k) => !low(a) || !low(around[(k + 1) % around.length]));
  const corner = (k, edge) => { const other = k === edge ? (k || around.length) - 1 : k, c = 1 + dot(sides[other], sides[edge]); return over[other] && c > 0.6 ? add(sides[other], sides[edge]).map((v) => v / c) : sides[edge]; };
  // On the first Saga also beside the place: next to the foot of its windscreen the glass lies lower than the paint
  const roofAt = (x, z) => Math.min(...(own ? [0, 0.004] : [0]).map((d) => skin.above(x - d, z - d) ?? Infinity));
  around.forEach((a, k) => {
    const j = (k + 1) % around.length, way = sides[k], lip = (p, to = way) => add(add(p, to, 0.014), [0, 0, 0.004]);
    if (!own || over[k]) both(BONE.body, PAINT, [a, around[j], inner[j], inner[k]], way, 0, lined([a, around[j], inner[j], inner[k]]));
    if (!own) both(BONE.body, SEAL, [inner[k], inner[j], lip(inner[j]), lip(inner[k])], [0, 0, 1]);
    // Above the windows a panel inside, from there to the lining of the roof. It stays a little below the roof, which is flat at some edges, and below the windscreen.
    if (over[k]) {
      const [from, till] = [corner(k, k), corner(j, k)];
      const far = (p, q, way) => { const to = add([p[0], p[1], q[2] - 0.03], way, -0.012); return [to[0], Math.min(to[1], roofAt(to[0], to[2]) - 0.012), to[2]]; };
      const tucked = (p, way) => add(add(lip(p, way), way, own ? -0.008 : -0.003), [0, 0, -0.002]); // the seal covers its rim. If both ended on one line, a light panel would come through there as a row of dots.
      const pts = [tucked(inner[k], from), tucked(inner[j], till), far(around[j], inner[j], till), far(a, inner[k], from)];
      if (!own) both(BONE.body, INSIDE, pts, [0, -0.3, -1]);
    }
  });
  if (own) { own.frames({ out, BONE, WIDE, rings, belt, wall }); joints.hooks = own.hooks; }
  own?.tube({ out, inner, lower: around.map(low), BONE });
  // The pillar between the doors, from the roof down to the sill
  const post = spec.coupe ? [] : [ways.top[1][0], ...backwards(ways.post), ...centre], [rear, fore] = [-0.034, 0.036].map((dx) => post.map((p) => [p[0] + dx, p[1], p[2] - 0.03]));
  if (own) own.post({ out, line: post, BONE });
  else for (let k = 1; k < post.length; k++) {
    const back = (p) => (low(p) ? [p[0], p[1], Math.min(p[2] - 0.02, wall(p[0]) + 0.004)] : [p[0], p[1], p[2] - 0.03]), [a, b, c, d] = [rear[k - 1], fore[k - 1], fore[k], rear[k]];
    both(BONE.body, PAINT, [a, b, c, d], [0, 0, 1]);
    both(BONE.body, PAINT, [b, c, back(c), back(b)], [1, 0, 0]);
    both(BONE.body, PAINT, [a, d, back(d), back(a)], [-1, 0, 0]);
    both(BONE.body, INSIDE, [a, b, c, d].map((p, i) => add(back(p), [i % 3 ? -0.002 : 0.002, 0, 0.002])), [0, 0, -1]); // a little inside the painted sides, for the same reason
  }

  // What is left of the lining in front of the doors and behind them. Below the floor behind it is the wheel housing.
  const lining = own?.lining ?? INSIDE, strip = (a, b) => both(BONE.body, lining, [[a, belt(a), wall(a)], [b, belt(b), wall(b)], [b, belt(b), wall(b) + 0.042], [a, belt(a), wall(a) + 0.042]], [0, 1, 0]);
  const f = front.filter(low), l = last.filter(low), fx = Math.min(...f.map((p) => p[0]));
  if (ahead > fx) {
    inside(BONE.body, 0, [...f, [ahead, ground], [ahead, belt(ahead)]].map(([x, y]) => [Math.min(x, ahead), y]));
    strip(Math.min(f[0][0], ahead - 0.01), ahead);
  }
  const tail = cut([...l, [l.at(-1)[0], Math.min(ground, l.at(-1)[1])], [end, ground], [end, belt(end)]].map(([x, y]) => [x, y, 0]), (p) => p[1], high).at(-1);
  if (tail) inside(BONE.body, 0, tail);
  strip(end, l[0][0]);
  // Without a rear door its lining belongs to the body
  if (spec.coupe) {
    const panel = lower(rings[1]);
    flat(BONE.body, 0, INSIDE, panel, -1);
    strip(l[0][0], centre[0][0]);
  }
  const housing = cut(lower(rings[1]), (p) => p[0], step)[0];
  if (housing && !own) { const under = cut(housing, (p) => p[1], high)[0]; if (under) flat(BONE.body, 0, FELT, under); }
}

// ---------- bonnet and boot ----------

function coversOf({ spec, ways, out, both, joints, bonnet, lid, body, skin, whose, own }) {
  const { belt, wall } = ways, [[end, high]] = spec.cabin.floor, floor = Math.max(0.3, ways.ground - 0.02), arch = spec.well ?? Math.max(...spec.arches[0].map((p) => p[1])) + 0.02;
  // The inner side of what opens, and its edges
  const inwards = (p) => body.way(p).map((v) => -v);
  // From a piece of the outline into the opening. The outline begins at the hinge, so its way round is known.
  const inner = (edge, a, b) => { const w = cross(sub(b, a), inwards(a)), s = edge.at(-1)[0] > edge[0][0] ? 1 : -1; return w.map((v) => v * s); };
  const metal = own?.metal; // bonnet and boot lid of bare painted metal
  if (own) own.lids({ out, high: { bonnet: (x, z) => onLid(bonnet, x, z), lid: (x, z) => onLid(lid, x, z) }, cells: lid.cells, BONE });
  for (const [k, bone, mat] of [[0, BONE.bonnet, metal ?? FELT], [1, BONE.lid, metal ?? INSIDE]]) {
    if (k && joints.bed) continue;
    const { edge } = [bonnet, lid][k], sheet = k && own; // that lid has an inner sheet of its own
    // Also where there is an opening in the paint, see Panels.open(), its inner side is whole
    body.faces.forEach((f) => {
      if (sheet || f.mat === GLASS || (k && f.pts.every(spec.lined)) || whose(f) !== bone) return;
      const end = ([x, y, z]) => !k && bonnet.free.some((q) => Math.hypot(q[0] - x, q[1] - y, q[2] - Math.abs(z)) < 1e-4);
      out.part(bone).look(mat, f.pts.map((p) => add(add(p, inwards(p), 0.016), [0, k || end(p) ? 0 : -0.008, 0])), unit(spread(f.pts)).map((v) => -v)); // the felt a little lower, or it comes through at a sharp nose. Not at its edge: it would hang down behind the grille
    });
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]], [c, d] = [b, a].map((p) => add(p, inwards(p), 0.016));
      if (sheet) both(bone, own.sheet, [a, b, c, d], inner(edge, a, b).map((v) => -v), 0, [a, b, c, d].map((p, n) => [n < 2 ? 0.9 : 0.25, p[1]])); // dark in the gap, for the same reason as in lined()
      else both(bone, PAINT, [a, b, c, d], inner(edge, a, b).map((v) => -v), 0, lined([a, b, c, d]));
    }
    // Two ribs that make it stiff
    const [h, e] = [[bonnet, lid][k].hinge, [bonnet, lid][k].free];
    if (!k && !own) for (const c of [1, 2]) {
      const [a, b] = [h[c], e[c]].map((p) => add(p, inwards(p), 0.02)), w = 0.03;
      const rib = Array.from({ length: 6 }, (_, i) => mix(0.08, 0.92, i / 5)).map((t) => { const p = mix3(a, b, t); return [p[0], onLid(bonnet, p[0], p[2]) - 0.02, p[2]]; });
      for (let i = 1; i < rib.length; i++) {
        const q = [[rib[i - 1], -w], [rib[i], -w], [rib[i], w], [rib[i - 1], w]].map(([p, dz], n2) => [p[0], p[1] - (n2 % 4 < 4 ? 0.012 : 0), p[2] + dz]);
        both(bone, PAINT, q, [0, -1, 0]);
      }
    }
  }
  const rim = (edge, far) => {
    const deep = edge.map((p) => add(p, inwards(p), far));
    if (!own || edge !== lid.edge) return deep;
    // Where that edge is rounder than the gutter is deep, places would pass each other: there they meet, and then again with those beside them, if need be
    const turned = (i) => i > 0 && i < deep.length && dot(sub(deep[i], deep[i - 1]), sub(edge[i], edge[i - 1])) < 0;
    for (let round = 0; round < 6; round++) for (let i = 1; i < deep.length; i++) if (turned(i)) {
      let [from, to] = [i - 1, i];
      while (deep[from - 1] === deep[from]) from--;
      while (turned(to + 1) || deep[to + 1] === deep[to]) to++;
      const meet = middle([...new Set(deep.slice(from, to + 1))]);
      deep.fill(meet, from, to + 1);
    }
    return deep;
  };
  const gutter = (edge, mat, far, seal) => {
    const deep = rim(edge, far), centre = middle(edge.map((p) => [p[0], p[1], 0]));
    for (let i = 1; i < edge.length; i++) {
      const to = inner(edge, edge[i - 1], edge[i]);
      if (seal === false && edge[i - 1][1] < 0.85) continue; // behind, the first Saga has an edge of its own, see sagaboot.js
      const front = seal === false && i < 4, before = out.dim; // in front of the boot of the first Saga it lies in the shade of the lid
      if (front) out.dim = () => 0.72;
      both(BONE.body, front ? own.sheet : mat, [edge[i - 1], edge[i], deep[i], deep[i - 1]], to, 0, front ? undefined : lined([edge[i - 1], edge[i], deep[i], deep[i - 1]]));
      out.dim = before;
      if (seal === false) continue;
      // The rubber on which it rests
      const lip = (p) => add(p, unit(sub(centre, p)), 0.018);
      both(BONE.body, seal?.(i) ?? SEAL, [deep[i - 1], deep[i], lip(deep[i]), lip(deep[i - 1])], inwards(edge[i]).map((v) => -v));
    }
    return deep;
  };

  // The engine bay: down to the wheel arches, in to the frame of the car, down to the floor
  const bay = gutter(bonnet.edge, PAINT, 0.045, own?.seal), at42 = (p) => Math.min(p[2], 0.415), level = (p) => Math.min(arch, p[1] - 0.008); // a little below the rubber, or it would hide that where the edge goes down in a step
  // Where the nose is rounder below than at the edge of the bonnet, the wall leans back, so that it stays behind it all the way down.
  const clear = (x, y, z) => Math.min(x, ...Array.from({ length: 8 }, (_, i) => x + ((skin.front(mix(y, floor, (i + 1) / 8), z) ?? Infinity) - 0.015 - x) / ((i + 1) / 8)));
  const behind = (p) => clear(p[0], level(p), at42(p));
  const low = (p) => [p[0], level(p), p[2]], near = (p) => [p[0], level(p), at42(p)], down = (p) => [behind(p), floor, at42(p)];
  // Along the frame the wall is flat, so there it is one piece. It ends a little above the edge that it meets, or that would sparkle.
  const flat = (p) => p && p[2] >= 0.415 && level(p) === arch, over = (p) => add(near(p), [0, 0.002, 0]);
  if (own) { out.dim = own.bay; own.walls({ out, both, body: BONE.body, ring: bay, floor, clear }); }
  else for (let i = 1, from = 0; i < bay.length; i++) {
    const [a, b] = [bay[i - 1], bay[i]], to = [b[2] - a[2], 0, a[0] - b[0]], z = Math.max(0, Math.min(a[2], b[2]) - 0.02);
    // Black close behind a radiator that one sees from in front: light paint, seen edgewise, would shine through it.
    const seen = [0, 0.25, 0.5, 0.75, 1].some((t) => [a, b].some((p) => (skin.fins(mix(level(p), p[1], t), z) ?? Infinity) - p[0] < 0.2));
    both(BONE.body, seen ? BLACK : PAINT, [a, b, low(b), low(a)], to);
    both(BONE.body, PAINT, [low(a), low(b), near(b), near(a)], [0, 1, 0]);
    if (flat(bay[from]) && flat(b) && flat(bay[i + 1])) continue;
    both(BONE.body, BLACK, [over(bay[from]), over(b), down(b), down(bay[from])], from < i - 1 ? [0, 0, -1] : to);
    from = i;
  }
  // The same wall seen from the cabin, above no wider than the bonnet
  const corner = bay.reduce((a, p) => (p[0] < a[0] ? p : a));
  const [mid, far] = [bay[0][0], Math.min(...bay.map((p) => p[0])) - 0.004], w = Math.min(0.7, wall(far)), top = Math.min(belt(0.6), ...bay.slice(0, 4).map((p) => p[1])); // never higher than the hinge of the bonnet, or it stands out of the body
  both(BONE.body, INSIDE, [[mid, ways.ground, 0], [far, ways.ground, w], [far, top, Math.min(w, corner[2])], [mid, top, 0]], [-1, 0, 0]);
  const xs = bay.map((p) => p[0]), bayAt = [Math.min(...xs), Math.max(...xs)];
  // Its floor: from the middle of the hinge to the front edge and to the frame
  const ahead = bay.filter((p) => p[0] > mix(...bayAt, 0.8)).map((p) => [behind(p), floor, Math.min(p[2], 0.42)]).filter((p, i, list) => !i || p[2] < list[i - 1][2]);
  if (!own) both(BONE.body, BLACK, [[bayAt[0], floor, 0], ...backwards(ahead), [bayAt[0], floor, 0.42]], [0, 1, 0]);

  // Where they turn: a little below the hinge edge
  const hinge = (part, way) => { const p = add(part.hinge[0], body.way(part.hinge[0]), -0.02), q = part.hinge.at(-1); return { x: way > 0 ? Math.min(p[0], q[0]) : Math.max(p[0], q[0]), y: Math.min(p[1], part.hinge[3][1]) }; };
  joints.bonnet = { ...hinge(bonnet, 1), max: spec.opens.small ?? own?.wide ?? 0.87 };
  joints.bay = { x: bayAt, floor, arch };

  if (joints.bed) {
    // The tailgate of a bed is as thick as its upper edge is wide. It folds down around its lower edge, just above the bumper.
    const [x] = lid.free[0], { edge } = lid, deep = ([, y, z]) => [x, y, z];
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]], to = inner(edge, a, b), pts = [a, b, deep(b), deep(a)];
      both(BONE.lid, PAINT, pts, to.map((v) => -v), 0, lined(pts));
      if (b[1] < lid.free[0][1]) both(BONE.body, PAINT, pts, to, 0, lined(pts));
    }
    joints.lid = { x: lid.hinge[0][0] + 0.02, y: lid.hinge[0][1] + 0.035, max: -1.5 };
    return;
  }

  // The boot. With a tailgate the cabin goes on to its opening, otherwise it is a tub below the lid.
  const mouth = gutter(lid.edge, PAINT, joints.hatch ? 0.035 : 0.04, own ? false : undefined); // the first Saga has a rubber of its own
  const wallOf = (pts, mat = INSIDE) => both(BONE.body, mat, pts, unit(spread(pts)));
  if (own) own.boot({ out, both, rim: lid.edge, mouth, BONE, LOOSE });
  else if (joints.hatch) {
    const back = (p) => { const y = Math.max(high, Math.min(belt(end), p[1])); return [end, y, Math.min(wall(end), p[2] >= wall(end) - 0.12 || y < p[1] ? wall(end) : p[2])]; };
    for (let i = 1; i < mouth.length; i++) {
      const [a, b] = [mouth[i - 1], mouth[i]];
      if (Math.max(a[1], b[1]) > belt(end) + 0.02 && a[2] < wall(end) - 0.2) continue; // its upper edge is the roof
      const c = back(b), d = back(a);
      wallOf([a, b, c]);
      wallOf([a, c, d]);
    }
    // Its floor goes on below the back of the seat
    const w = wall(end);
    both(BONE.body, FELT, [[end, high - 0.004, 0], [end, high - 0.004, w], [end + 0.32, high - 0.004, w], [end + 0.32, high - 0.004, 0]], [0, 1, 0]);
  } else {
    // Its rear wall stands a little further in, behind the lamps and the number plate.
    const tub = high, rear = lid.free[0][0] + 0.1, to = (p) => [Math.max(p[0], rear), tub, Math.min(p[2], 0.6)], ledge = (p) => [Math.max(p[0], rear), p[1], p[2]];
    for (let i = 1; i < mouth.length; i++) {
      const [a, b] = [mouth[i - 1], mouth[i]];
      if (Math.max(a[1], b[1]) > tub + 0.005) {
        wallOf([ledge(a), ledge(b), to(b), to(a)], FELT);
        both(BONE.body, FELT, [a, b, ledge(b), ledge(a)], [0, 1, 0]);
      }
    }
    // From the shelf behind the seats to the rear window
    const edge = lid.hinge.map((p) => [p[0] + 0.02, p[1] - 0.035, p[2]]), seat = (p) => [end, belt(end) - 0.01, Math.min(p[2], wall(end))];
    for (let i = 1; i < edge.length; i++) both(BONE.body, SEAT, [seat(edge[i - 1]), seat(edge[i]), edge[i], edge[i - 1]], [0, 1, 0]);
    const x = mouth.map((p) => Math.max(p[0], rear)), z = Math.min(0.6, Math.max(...mouth.map((p) => p[2])));
    out.part(BONE.body).look(FELT, [[Math.min(...x), tub, -z], [Math.max(...x), tub, -z], [Math.max(...x), tub, z], [Math.min(...x), tub, z]], [0, 1, 0]);
  }
  // Things that travel along: a tool bag, and the red case with the warning triangle that every car here has to carry
  if (!own) {
    const bx = joints.hatch ? end - 0.02 : (lid.hinge[0][0] + lid.free[0][0]) / 2, y = high + 0.002;
    out.part(BONE.body).box({ ...INSIDE, hex: 0x8d1f1b }, bx - 0.05, bx + 0.01, y, y + 0.05, -0.42, -0.02);
    out.part(BONE.body).box(BLACK, bx - 0.07, bx + 0.06, y, y + 0.11, 0.14, 0.42);
    out.part(BONE.body).box(SEAT, bx - 0.03, bx + 0.02, y + 0.11, y + 0.125, 0.2, 0.36);
  }

  // A tailgate that opens to the side turns around its right edge, where it stands out furthest.
  const [x0, , z0] = lid.free.at(-1);
  joints.lid = own?.hinge ? { ...own.hinge } : spec.opens.side ? { x: x0, z: z0, side: true, max: 1.5 } : { ...hinge(lid, -1), max: joints.hatch ? 1.35 : 1.25 };
}

// The height of the bonnet over a place.
function onLid({ cells }, x, z) {
  let best = [Infinity, 0];
  for (const c of cells) {
    for (const [a, b, d] of [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]) {
      const [ux, uz, vx, vz, px, pz] = [b[0] - a[0], b[2] - a[2], d[0] - a[0], d[2] - a[2], x - a[0], Math.abs(z) - a[2]], det = ux * vz - uz * vx;
      if (Math.abs(det) < 1e-9) continue;
      const u = (px * vz - pz * vx) / det, v = (ux * pz - uz * px) / det, off = Math.max(0, -u, -v, u + v - 1);
      if (off < best[0]) best = [off, a[1] + u * (b[1] - a[1]) + v * (d[1] - a[1])];
    }
  }
  return best[1];
}

// ---------- under the bonnet ----------

// How far from the middle something may go whose front is at x: it stays behind the paint, so far, and behind the radiators that one sees through the openings in front
function widest(skin, x, y0, y1, most, far = 0.015) {
  const free = (z) => [0, 0.25, 0.5, 0.75, 1].every((t) => { const y = mix(y0, y1, t); return (skin.front(y, z) ?? Infinity) >= x + far && (skin.fins(y, z) ?? Infinity) >= x + 0.01; });
  let z = 0.2;
  while (z + 0.01 < most + 1e-9 && free(z + 0.01)) z += 0.01;
  return z;
}
// The bar over the radiator that takes the lock: where its middle is, how high it ends, and how far it reaches to both sides.
function barOf({ joints, bonnet, skin }) {
  const x = joints.bay.x[1] - 0.03, by = Math.min(bonnet.free[0][1], bonnet.free[2][1]) - 0.05;
  return { x, by, half: widest(skin, x + 0.012, by - 0.03, by, 0.4) };
}

// Nobody measured these: an engine across the car with what every one of them has, at the usual places, made to fit under this bonnet.
function engineOf({ spec, ways, out, joints, bonnet, skin }) {
  const { bay } = joints, [x0, x1] = bay.x, long = x1 - x0, pen = out.part(BONE.body), roof = (x, z) => onLid(bonnet, x, z) - 0.055;
  const place = (t) => mix(x0, x1, t), box = (mat, xa, xb, y0, y1, z0, z1) => pen.box(mat, Math.min(xa, xb), Math.max(xa, xb), y0, y1, z0, z1, 'xXYzZ'), top = (xa, xb, z0, z1) => Math.min(...[xa, xb].flatMap((x) => [roof(x, z0), roof(x, z1)]));
  // Hoses end in something, only the wide pipe for the air has a lid at its end. Caps stand on something, so they need none below.
  const hose = (mat, r, ...line) => { for (let i = 1; i < line.length; i++) pen.tube(mat, line[i - 1], line[i], r, r, 7, r > 0.02 && i === line.length - 1 ? 1 : false); };
  const lid = (mat, x, y0, y1, z, r) => pen.tube(mat, [x, y0, z], [x, y1, z], r, r, 8, 1);

  // The engine: block, head and its cover, with the plugs
  const e0 = place(0.3), e1 = place(0.62), high = Math.min(top(e0, e1, -0.3, 0.16), bay.floor + 0.52), cover = high - 0.055;
  box(METAL, e0 + 0.01, e1 - 0.01, bay.floor, cover - 0.1, -0.29, 0.13);
  for (let i = 0; i < 4; i++) box({ ...METAL, hex: 0x5c6063 }, e1 - 0.012, e1 + 0.004, bay.floor + 0.03, cover - 0.12, -0.27 + i * 0.12, -0.255 + i * 0.12);
  box({ ...METAL, hex: 0x8a8e91 }, e0 + 0.02, e1 - 0.02, cover - 0.1, cover, -0.31, 0.15);
  pen.skin(BLACK, [[0.028, 0, 0], [0.028, 0.02, 0], [0.05, 0.045, 0.02]].map(([d, y, dz]) => [[e0 + d, cover + y, -0.31 + dz], [e1 - d, cover + y, -0.31 + dz], [e1 - d, cover + y, 0.15 - dz], [e0 + d, cover + y, 0.15 - dz]]));
  for (const z of [-0.235, -0.13, -0.025, 0.08]) {
    lid(HOSE, (e0 + e1) / 2, cover + 0.04, cover + 0.055, z, 0.017);
    hose(HOSE, 0.006, [(e0 + e1) / 2, cover + 0.053, z], [e0 + 0.02, cover + 0.045, z + 0.02], [e0 - 0.015, cover - 0.03, 0.12]);
  }
  lid(GLOSSY, e1 - 0.075, cover + 0.04, cover + 0.056, 0.03, 0.026);
  pen.tube({ ...TRIM, hex: 0xb59a24 }, [e1 + 0.012, cover - 0.1, -0.1], [e1 + 0.02, cover + 0.02, -0.1], 0.004, 0.004, 7, 1); // the dipstick
  // Belt and alternator at its right end
  pen.tube(HOSE, [(e0 + e1) / 2, cover - 0.12, 0.135], [(e0 + e1) / 2, cover - 0.12, 0.17], 0.065, 0.065, 12, 1);
  pen.tube(METAL, [e1 + 0.02, cover - 0.14, 0.03], [e1 + 0.02, cover - 0.14, 0.15], 0.05, 0.05, 10);

  // The air filter behind the engine, with its pipe to the front
  const a0 = place(0.09), a1 = place(0.3), air = Math.min(top(a0, a1, -0.12, 0.2), high);
  box(BLACK, a0, a1 - 0.015, air - 0.13, air - 0.045, -0.12, 0.19);
  box({ ...BLACK, hex: 0x232527 }, a0 - 0.006, a1 - 0.009, air - 0.045, air, -0.126, 0.196);
  hose(HOSE, 0.03, [a1 - 0.05, air - 0.08, 0.18], [a1 + 0.03, air - 0.09, 0.27], [place(0.72), Math.min(air - 0.1, roof(place(0.72), 0.27) - 0.03), 0.28]);

  // The radiator in front with its fan, cap and hoses, and the bar over it that takes the lock
  const front = x1 - 0.03, tall = Math.min(top(front - 0.05, front, -0.34, 0.34), bay.floor + 0.5), wide = widest(skin, front, bay.floor + 0.02, tall, 0.34, 0);
  box(SEAL, front - 0.045, front - 0.005, bay.floor + 0.02, tall - 0.03, -wide, wide);
  box(METAL, front - 0.055, front, tall - 0.03, tall, -wide, wide);
  pen.tube(BLACK, [front - 0.075, (bay.floor + tall) / 2, 0.02], [front - 0.045, (bay.floor + tall) / 2, 0.02], 0.13, 0.15, 14, false);
  pen.tube(HOSE, [front - 0.09, (bay.floor + tall) / 2, 0.02], [front - 0.045, (bay.floor + tall) / 2, 0.02], 0.035, 0.035, 8, -1);
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2, c = (r, d) => [front - 0.07 + d * 0.2, (bay.floor + tall) / 2 + Math.sin(t + d) * r, 0.02 + Math.cos(t + d) * r]; pen.look(HOSE, [c(0.03, -0.3), c(0.125, -0.22), c(0.125, 0.22), c(0.03, 0.3)], [-1, 0, 0]); }
  lid(CHROME, front - 0.028, tall, tall + 0.012, -0.2, 0.024);
  hose(HOSE, 0.018, [front - 0.05, tall - 0.03, 0.24], [front - 0.12, tall - 0.045, 0.22], [e1 - 0.02, cover - 0.06, 0.11]);
  const { by, half } = barOf({ joints, bonnet, skin });
  // Its ends slant: seen edgewise they would shine through the radiator in front of them.
  const [under, over] = [by - 0.03, by].map((y) => [[front + 0.012, y, -half], [front + 0.012, y, half], [front - 0.008, y, half + 0.03], [front - 0.008, y, -half - 0.03]]);
  pen.look(PAINT, over, [0, 1, 0]);
  under.forEach((p, i) => { const q = (i + 1) % 4; pen.look(PAINT, [p, under[q], over[q], over[i]], [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]][i]); });
  box(CHROME, front - 0.02, front + 0.01, by - 0.002, by + 0.012, -0.035, 0.035);

  // The battery on the left, bottles for water, the brake with its servo at the bulkhead, and the tops of the springs
  const b0 = place(0.66), b1 = Math.min(b0 + 0.17, front - 0.06), bat = Math.min(top(b0, b1, -0.38, -0.2) - 0.02, bay.floor + 0.42);
  box(BLACK, b0, b1, bat - 0.17, bat - 0.02, -0.4, -0.18);
  box({ ...INSIDE, hex: 0xb9bdb9 }, b0 + 0.004, b1 - 0.004, bat - 0.02, bat, -0.396, -0.184);
  for (const [z, hex] of [[-0.36, 0xa32118], [-0.22, 0x101113]]) {
    lid({ ...INSIDE, hex }, b0 + 0.035, bat, bat + 0.018, z, 0.015);
    hose({ ...TRIM, hex }, 0.007, [b0 + 0.035, bat + 0.012, z], [b0 - 0.03, bat - 0.01, z - 0.02], [b0 - 0.06, bat - 0.16, z]);
  }
  const w1 = front - 0.07, water = Math.min(top(w1 - 0.1, w1, 0.32, 0.4), bay.floor + 0.42);
  box(CLEAR, w1 - 0.1, w1, water - 0.17, water - 0.03, 0.31, 0.4);
  lid({ ...INSIDE, hex: 0x1f4f9a }, w1 - 0.05, water - 0.03, water - 0.008, 0.355, 0.022);
  const s0 = place(0.07), wash = Math.min(top(s0, s0 + 0.1, -0.4, -0.3), high);
  box(CLEAR, s0, s0 + 0.1, wash - 0.18, wash - 0.03, -0.4, -0.29);
  lid({ ...INSIDE, hex: 0x1b1c1e }, s0 + 0.05, wash - 0.03, wash - 0.012, -0.345, 0.024);
  const servo = Math.min(roof(place(0.1), 0.38) - 0.09, high - 0.05);
  pen.tube(BLACK, [x0 + 0.008, servo, 0.32], [place(0.12), servo, 0.32], 0.085, 0.075, 12, 1);
  pen.tube(METAL, [place(0.12), servo, 0.32], [place(0.26), servo, 0.32], 0.022, 0.022, 8, 1);
  box(CLEAR, place(0.15), place(0.25), servo + 0.02, servo + 0.06, 0.295, 0.345);
  for (const s of [-1, 1]) {
    const x = spec.axles[0] - 0.03, z = Math.min(0.5, bonnet.free[3][2] - 0.02), y = Math.min(roof(x, z) - 0.01, bay.arch + 0.09);
    if (y > bay.arch + 0.015) { pen.tube(PAINT, [x, bay.arch - 0.01, s * z], [x, y, s * z], 0.085, 0.075, 12, 1); pen.tube(METAL, [x, y, s * z], [x, y + 0.008, s * z], 0.035, 0.035, 8, 1); }
  }
  propOf({ out, joints, bonnet }, [front - 0.01, by + 0.008, -(half - 0.03)]);
}

// A van has its engine under the seats. Behind the small lid in front are only the bottles for water and for the brake.
function bottlesOf({ out, joints, bonnet }) {
  const { bay } = joints, [x0, x1] = bay.x, pen = out.part(BONE.body), x = x0 + 0.02, wide = Math.min(0.09, x1 - x0 - 0.05), top = onLid(bonnet, x + wide, 0.3) - 0.055;
  for (const [z, half, high, hex] of [[-0.3, 0.1, 0.16, 0x1f4f9a], [0.3, 0.05, 0.1, 0x1b1c1e]]) {
    pen.box(CLEAR, x, x + wide, top - high, top - 0.02, z - half, z + half, 'xXYzZ');
    pen.tube({ ...INSIDE, hex }, [x + wide / 2, top - 0.02, z], [x + wide / 2, top, z], 0.022, 0.022, 8, 1);
  }
  propOf({ out, joints, bonnet }, [x1 - 0.02, Math.min(bonnet.free[0][1], bonnet.free[2][1]) - 0.03, -0.37]);
}

// The rod that holds the bonnet. Down it lies along the radiator; its tip finds the bonnet where that is when it is all the way open, see carmoves.js
// tip: how far to the front that is, on the shut bonnet. bent(pen, foot, length, turn): draws one that is not straight, and says how it lies when it is down.
function propOf({ out, joints, bonnet }, foot, mat = CHROME, { tip = null, bent = null } = {}) {
  const { x, y, max } = joints.bonnet, reach = tip ?? mix(x, foot[0], 0.62), hit = [reach - x, (bonnet.high?.(reach, foot[2]) ?? onLid(bonnet, reach, foot[2])) - 0.022 - y], c = Math.cos(max), s = Math.sin(max);
  const up = [x + hit[0] * c - hit[1] * s, y + hit[0] * s + hit[1] * c, foot[2]], length = Math.hypot(...sub(up, foot)), turn = Math.atan2(up[1] - foot[1], up[0] - foot[0]);
  // Shut it lies across the car, and when it is too long for that, slantwise to the back. Else it would come out through the lamp.
  const room = 2 * Math.abs(foot[2]), pen = out.part(BONE.prop);
  // It is drawn standing, forward is its own x
  if (!bent) pen.tube(mat, foot, add(foot, [length, 0, 0]), 0.0045, 0.0045, 6);
  joints.prop = { foot, up: turn, lie: length > room ? Math.PI - Math.asin(room / length) : Math.PI / 2, ...bent?.(pen, foot, length, turn) };
}

// Behind the flap: a dark hollow and the cap of the tank.
function flapOf({ spec, out, joints, on }) {
  if (!joints.flap) return;
  const { ring, centre, side } = joints.flap, place = ([x, y], far) => [x, y, side * (on([x, y])[2] + far)], pen = out.part(BONE.body), hub = place(centre, 0);
  // Pieces around the middle, like those of the flap, so that nothing comes through it. share: how much of the way from the middle to its edge
  const round = (mat, share, far) => ring.forEach((p, i) => {
    const line = [p, ring[(i + 1) % ring.length]].map((q) => mix3(hub, place(q, 0), share(q)));
    pen.look(mat, [hub, ...line].map((q) => [q[0], q[1], q[2] + side * far]), [0, 0, side]);
  });
  round(SEAL, () => 0.93, 0.0012);
  round({ ...METAL, hex: 0x4b4e51 }, (q) => 0.036 / Math.hypot(q[0] - centre[0], q[1] - centre[1]), 0.0018);
  // Its handle. The flap falls off from its middle to its edge, and so does the handle, or it would come through.
  const under = (dx, dy) => {
    for (const [i, p] of ring.entries()) {
      const q = ring[(i + 1) % ring.length], [ax, ay, bx, by] = [p[0] - centre[0], p[1] - centre[1], q[0] - centre[0], q[1] - centre[1]], det = ax * by - bx * ay, s = (dx * by - bx * dy) / det, t = (ax * dy - dx * ay) / det;
      if (s >= -1e-9 && t >= -1e-9) return [centre[0] + dx, centre[1] + dy, hub[2] + s * (place(p, 0)[2] - hub[2]) + t * (place(q, 0)[2] - hub[2]) + side * 0.0022];
    }
    return [centre[0] + dx, centre[1] + dy, hub[2]];
  };
  for (const s of [-1, 1]) pen.look(BLACK, [under(0, -0.006), under(s * 0.028, -0.006), under(s * 0.028, 0.006), under(0, 0.006)], [0, 0, side]);
  // The inner side of the flap
  const x = Math.max(...ring.map((p) => p[0]));
  ring.forEach((p, i) => out.part(BONE.flap).look(PAINT, [centre, p, ring[(i + 1) % ring.length]].map((q) => place(q, 0.0027)), [0, 0, -side]));
  joints.flap = { x, z: side * (on([x, centre[1]])[2] + 0.003), side };
}
