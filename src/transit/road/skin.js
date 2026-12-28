// The skin of a bus, a van or a taxi: flat pieces that share their corners. Openings and fields of colour are cut into it, small things are laid on it.
//
// Places are measured as on a photo from that side, in metres, y up:
//   'left', 'right', 'sides' (both)  [x, y], x forward from the middle of the vehicle
//   'front', 'rear'                  [z, y], z to the right side of the vehicle
//   'top'                            [x, z]
// Whatever is given there is thrown straight onto the skin, however round it is.

import earcut from 'earcut';
import { triangles } from '../../world/build.js';
import { K } from '../../life/carshapes.js';

const SIDES = { left: [0, 1, [0, 0, -1]], right: [0, 1, [0, 0, 1]], front: [2, 1, [1, 0, 0]], rear: [2, 1, [-1, 0, 0]], top: [0, 2, [0, 1, 0]] };
const FACING = 0.13; // a piece that is seen from a side under a smaller angle than this gets nothing from there

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const spread = (p) => p.reduce((n, _, i) => (i > 1 ? add(n, cross(sub(p[i - 1], p[0]), sub(p[i], p[0]))) : n), [0, 0, 0]); // which way a piece looks, twice as long as it is large

// ---------- outlines ----------

const area = (r) => r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y; }, 0) / 2;

// An outline as a few pieces without dents, each counter-clockwise.
export function pieces(ring) {
  const real = ring.filter(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return Math.hypot(x - u, y - v) > 1e-6; });
  const own = area(real) < 0 ? [...real].reverse() : real;
  const bulges = (r) => r.every(([x, y], i) => { const [u, v] = r[(i + 1) % r.length], [s, t] = r[(i + 2) % r.length]; return (u - x) * (t - v) - (v - y) * (s - u) > -1e-9; });
  if (bulges(own)) return [own];
  let list = triangles(own).map((t) => (area(t.map((i) => own[i])) < 0 ? [...t].reverse() : t));
  // Two pieces with a common edge become one, as long as it has no dent.
  for (let joined = true; joined;) {
    joined = false;
    for (let i = 0; i < list.length && !joined; i++) {
      for (let j = i + 1; j < list.length && !joined; j++) {
        const a = list[i], b = list[j];
        for (let k = 0; k < a.length && !joined; k++) {
          const from = a[k], to = a[(k + 1) % a.length], at = b.findIndex((v, n) => v === to && b[(n + 1) % b.length] === from);
          if (at < 0) continue;
          const one = [...a.slice(k + 1), ...a.slice(0, k + 1)], other = [...b.slice(at + 1), ...b.slice(0, at + 1)], both = [...one, ...other.slice(1, -1)];
          if (!bulges(both.map((v) => own[v]))) continue;
          list = list.filter((_, n) => n !== i && n !== j);
          list.push(both);
          joined = true;
        }
      }
    }
  }
  return list.map((t) => t.map((i) => own[i]));
}

export const rect = (a0, a1, b0, b1, r = 0, steps = 3) => {
  if (!r) return [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  return [[a1 - r, b0 + r, -90], [a1 - r, b1 - r, 0], [a0 + r, b1 - r, 90], [a0 + r, b0 + r, 180]].flatMap(([a, b, from]) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((from + (i * 90) / steps) * Math.PI) / 180;
    return [a + Math.cos(t) * r, b + Math.sin(t) * r];
  }));
};
export const round = (a, b, r, n = 12, high = r) => Array.from({ length: n }, (_, i) => [a + Math.cos(((i + 0.5) / n) * Math.PI * 2) * r, b + Math.sin(((i + 0.5) / n) * Math.PI * 2) * high]);
// The right half of an outline from its upper to its lower end, or the other way round: the whole of it.
export const whole = (half) => [...half, ...[...half].reverse().filter(([a]) => Math.abs(a) > 1e-6).map(([a, b]) => [-a, b])];
// The same on both sides of the middle.
export const both = (...rings) => rings.flatMap((ring) => [ring, ring.map(([a, b]) => [-a, b])]);
// The same outline larger (or smaller) all round by so many metres.
export function grown(ring, by) {
  const own = area(ring) < 0 ? [...ring].reverse() : ring, n = own.length;
  return own.map((p, i) => {
    const a = own[(i + n - 1) % n], b = own[(i + 1) % n];
    const e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], el = Math.hypot(...e) || 1, fl = Math.hypot(...f) || 1;
    const m = [e[1] / el + f[1] / fl, -e[0] / el - f[0] / fl], k = (m[0] * e[1]) / el - (m[1] * e[0]) / el;
    return [p[0] + (m[0] * by) / Math.max(k, 0.4), p[1] + (m[1] * by) / Math.max(k, 0.4)];
  });
}
// A line of some width along points, as flat pieces. ends: how far it goes on beyond its ends.
export function stroke(points, wide, { closed = false, ends = 0 } = {}) {
  const own = points.filter(([x, y], i) => !i || Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) > 1e-6);
  const h = wide / 2, n = own.length;
  if (n < 2) return [rect(own[0][0] - h, own[0][0] + h, own[0][1] - h, own[0][1] + h)];
  const way = (i) => { const a = own[(i + n) % n], b = own[(i + 1 + n) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const square = ([x, y], [u, v], on) => [[x + u * on - v * h, y + v * on + u * h], [x + u * on + v * h, y + v * on - u * h]];
  // Both corners where a piece of the line ends, and where the next one begins.
  const edge = own.map((p, i) => {
    if (!closed && i === 0) { const e = square(p, way(0), -ends); return [e, e]; }
    if (!closed && i === n - 1) { const e = square(p, way(n - 2), ends); return [e, e]; }
    const a = way(i - 1), b = way(i);
    if (a[0] * b[0] + a[1] * b[1] < -0.25) return [square(p, a, h * 0.7), square(p, b, -h * 0.7)]; // at a sharp turn both pieces keep their width, as in an N
    const m = [-(a[1] + b[1]), a[0] + b[0]], k = h / (-m[0] * a[1] + m[1] * a[0]), e = [[p[0] + m[0] * k, p[1] + m[1] * k], [p[0] - m[0] * k, p[1] - m[1] * k]];
    return [e, e];
  });
  return Array.from({ length: closed ? n : n - 1 }, (_, i) => { const p = edge[i][1], q = edge[(i + 1) % n][0]; return [p[1], q[1], q[0], p[0]]; });
}

// ---------- the skin ----------

// The value of a line of points [place, value] at a place.
export function at(keys, x) {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, vb] = keys[i], [a, va] = keys[i - 1];
    if (x <= b) return va + ((vb - va) * (x - a)) / (b - a || 1);
  }
  return keys.at(-1)[1];
}

// Leaves out the points of an outline that hardly change it: for the simpler forms. Small things keep more of their form.
function plainer(ring, much) {
  if (!much || ring.length < 5) return ring;
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), own = Math.min(much, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.12);
  // It is cut in two at the place that lies furthest from its first corner.
  const far = ring.reduce((best, p, i) => (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[best][0] - ring[0][0], ring[best][1] - ring[0][1]) ? i : best), 0);
  const out = [...fewer(ring.slice(0, far + 1), own).slice(0, -1), ...fewer([...ring.slice(far), ring[0]], own).slice(0, -1)];
  return out.length > 2 ? out : ring;
}

// The same for a line.
function fewer(keys, much) {
  if (!much || keys.length < 3) return keys;
  let far = 0, which = 0;
  const [a, va] = keys[0], [b, vb] = keys.at(-1), long = Math.hypot(b - a, vb - va) || 1;
  keys.forEach(([x, v], i) => { const d = Math.abs((x - a) * (vb - va) - (v - va) * (b - a)) / long; if (d > far) [far, which] = [d, i]; });
  return far <= much ? [keys[0], keys.at(-1)] : [...fewer(keys.slice(0, which + 1), much).slice(0, -1), ...fewer(keys.slice(which), much)];
}

const inside = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

export class Skin {
  // A body with round corners. It is told by lines, each a list of points:
  //   ends   [x of the rear, x of the front]
  //   side   seen from the front: [height, half the width], from the lower edge up to where the roof is flat
  //   nose   seen from the side: [height, how far the front lies back in its middle], tail the same for the rear
  //   front  seen from above: [z, how far the front lies back there], from the middle to the side of the vehicle, rear the same. Does it begin beside the middle, that
  //          first point is left out and the front is flat there, without an edge in its middle
  //   bend   [height, how much of the curves front and rear is left there]: cars are rounder at the bumpers than at the roof
  //   crown  how much higher the roof is in its middle
  // mat: what all of it is made of at first. lod: 0 near, 1 middle, 2 far, then lines lose points that hardly matter.
  constructor({ ends: [x0, x1], side, nose = [[0, 0]], tail = [[0, 0]], front, rear, bend = [[0, 1]], crown = 0 }, mat, lod = 0) {
    this.lod = lod;
    const much = [0, 0.015, 0.06][lod], lines = [side, nose, tail].map((l) => fewer(l, much)), [own, fore, aft] = lines;
    const low = own[0][0], high = own.at(-1)[0];
    // One row of pieces for every height that is named. Heights that are nearly the same share one row.
    const rows = [low];
    for (const y of lines.flatMap((l) => l.map(([y]) => y)).sort((a, b) => a - b)) if (y - rows.at(-1) > [0.02, 0.07, 0.16][lod] && high - y > [0.012, 0.03, 0.05][lod]) rows.push(y);
    rows.push(high);
    const most = Math.max(...own.map(([, w]) => w)), scale = (list) => { const l = fewer(list, much * 1.5), last = l.at(-1)[0]; return l.map(([z, back]) => [z / last, back]); };
    const [f, r] = [scale(front), scale(rear)], half = (l) => [...l.slice(1)].reverse();
    // Once around it, seen from above against the clock as z runs down: right side forwards, front to the left, left side backwards.
    const columns = [
      ...half(f).map(([z, b]) => [1, z, b]), ...(f[0][0] ? [] : [[1, 0, f[0][1]]]), ...f.slice(1).map(([z, b]) => [1, -z, b]),
      ...half(r).map(([z, b]) => [-1, -z, b]), ...(r[0][0] ? [] : [[-1, 0, r[0][1]]]), ...r.slice(1).map(([z, b]) => [-1, z, b]),
    ];
    const place = ([e, z, back], y) => { const b = back * at(bend, y); return [e > 0 ? x1 - b - at(fore, y) : x0 + b + at(aft, y), y, z * at(own, y)]; };
    const grid = rows.map((y) => columns.map((c) => place(c, y))), n = columns.length;
    const cells = [];
    for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, keys = [[k - 1, i], [k - 1, j], [k, j], [k, i]];
      cells.push({ keys, pts: keys.map(([a, b]) => grid[a][b]) });
    }
    const roof = grid.at(-1).map((_, i) => [rows.length - 1, i]);
    if (crown) {
      // Two flat halves and a slope around them would show an edge, so it is a low tent with a soft light.
      const xs = grid.at(-1).map(([x]) => x), [from, to] = [Math.min(...xs), Math.max(...xs)], y = high + crown, a = [mix(from, to, 0.14), y, 0], b = [mix(from, to, 0.86), y, 0], near = ([x]) => (x < mix(from, to, 0.5) ? 'a' : 'b');
      roof.forEach((key, i) => {
        const next = roof[(i + 1) % n], p = grid[key[0]][key[1]], q = grid[next[0]][next[1]], [s, t] = [near(p), near(q)], top = { a, b };
        cells.push(s === t ? { keys: [key, next, s], pts: [p, q, top[s]] } : { keys: [key, next, t, s], pts: [p, q, top[t], top[s]] });
      });
    } else cells.push({ keys: roof, pts: roof.map(([a, b]) => grid[a][b]) });
    // Pieces that meet at a small angle look the same way at their common corners.
    const round = new Map(), id = (key) => (key instanceof Array ? key.join() : key);
    for (const c of cells) {
      c.n = spread(c.pts);
      c.to = unit(c.n);
      for (const key of c.keys) round.set(id(key), [...(round.get(id(key)) ?? []), c]);
    }
    const crease = [0.55, 0.45, 0.3][lod];
    this.base = cells.flatMap((c) => {
      if (Math.hypot(...c.n) < 1e-7) return [];
      const points = c.pts.map((p, i) => ({ p, n: unit(round.get(id(c.keys[i])).reduce((s, o) => (dot(o.to, c.to) > crease ? add(s, o.n) : s), [0, 0, 0])) }));
      const flat = points.length < 4 || points.length > 4 || Math.abs(dot(c.to, sub(c.pts[3], c.pts[0]))) < 4e-4 && Math.abs(dot(unit(cross(sub(c.pts[1], c.pts[0]), sub(c.pts[2], c.pts[0]))), sub(c.pts[3], c.pts[0]))) < 4e-4;
      return (flat ? [points] : [[points[0], points[1], points[2]], [points[0], points[2], points[3]]]).map((ring) => face(ring, mat)).filter(Boolean);
    });
    this.base.forEach((f, i) => { f.cell = i; });
    this.faces = [...this.base];
    this.inner = lod ? [] : [...this.base];
    this.laid = [];
    this.floor = grid[0].map((p) => [...p]); // the lower edge
    Object.assign(this, { mat, x0, x1, low, high, most, own, fore, aft });
  }

  // Half the width at a height, and where the front and the rear lie in their middle.
  wide(y) { return at(this.own, y); }
  nose(y) { return this.x1 - at(this.fore, y); }
  tail(y) { return this.x0 + at(this.aft, y); }

  // Cuts outlines out of the skin and fills them with something else, or with nothing (null). behind: what the wall is made of there inside.
  cut(where, rings, mat, behind = null) {
    const open = !mat || mat.see;
    for (const [plane, parts] of this.parts(where, rings)) {
      this.faces = this.faces.flatMap((f) => through(f, plane, parts, (g) => (mat ? [{ ...g, mat }] : [])));
      if (open || behind) this.inner = this.inner.flatMap((f) => through(f, plane, parts, (g) => (open ? [] : [{ ...g, mat: behind }])));
    }
    return this;
  }

  // The same between two heights all around the vehicle.
  band(y0, y1, mat) {
    const box = [[-99, y0], [99, y0], [99, y1], [-99, y1]];
    box.box = [-99, 99, y0, y1];
    this.faces = this.faces.flatMap((f) => through(f, [0, 1, null], [box], (g) => [{ ...g, mat }], true));
    return this;
  }

  // Lays something thin on the skin. out: how many metres it stands out; the skin below it stays whole.
  // over: what is laid later lies higher. uv: 'box' gives the pattern of a lamp its place, 0 to 1 over the outline.
  lay(where, rings, mat, { out = [0.003, 0.012, 0.03][this.lod], uv = null } = {}) {
    const list = rings[0][0] instanceof Array ? rings : [rings];
    for (const ring of list) {
      const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      for (const [plane, parts] of this.parts(where, ring)) {
        const [a, b] = plane, flip = where === 'left' || where === 'front';
        for (const f of this.base) {
          if (parts.every((part) => beside(f.box, a, b, part.box))) continue;
          through(f, plane, parts, (g) => {
            const pts = g.ring.map(({ p, n }) => add(p, n, out));
            const own = uv && g.ring.map(({ p }) => { const u = (p[a] - box[0]) / (box[1] - box[0] || 1); return [flip ? 1 - u : u, (p[b] - box[2]) / (box[3] - box[2] || 1)]; });
            this.laid.push({ mat, pts, ns: g.ring.map(({ n }) => n), uv: own });
            return [];
          });
        }
      }
    }
    return this;
  }

  // Where a place of a side lies on the skin, and which way the skin looks there: { p, n }, or null beside the vehicle.
  spot(where, a, b) {
    const [i, j, d] = SIDES[where];
    for (const f of this.base) {
      if (dot(f.to, d) < FACING) continue;
      const ring = f.ring.map(({ p }) => [p[i], p[j]]), turn = Math.sign(area(ring));
      if (!ring.every((p, k) => inside([a, b], p, ring[(k + 1) % ring.length]) * turn > -1e-7)) continue;
      for (let k = 2; k < ring.length; k++) {
        const [q, r, s] = [ring[0], ring[k - 1], ring[k]], all = inside(s, q, r), v = inside([a, b], s, q) / all, w = inside([a, b], q, r) / all, u = 1 - v - w;
        if (Math.min(u, v, w) < -1e-6) continue;
        const [x, y, z] = [f.ring[0], f.ring[k - 1], f.ring[k]], sum = (key) => add(add([0, 0, 0].map((_, m) => x[key][m] * u), y[key], v), z[key], w);
        return { p: sum('p'), n: unit(sum('n')) };
      }
    }
    return null;
  }

  parts(where, rings) {
    const list = rings[0][0] instanceof Array ? rings : [rings], parts = list.flatMap((ring) => pieces(plainer(ring, [0, 0.012, 0.05][this.lod])));
    for (const p of parts) p.box = boxOf(p);
    return (where === 'sides' ? ['left', 'right'] : [where]).map((side) => [SIDES[side], parts]);
  }

  // lining: what the inside of the walls is made of. deep: how thick they are. up: what looks up more than this is roof and gets none, a ceiling hides it. The windscreen of a car lies so flat
  // that the walls around it need more, 0.97: else one sees the sky there from inside.
  draw(pen, { lining = null, deep = 0.045, up = 0.75 } = {}) {
    const dust = (mat, pts) => (mat.kind === K.paint ? pts.map((p) => [9, p[1]]) : null); // no gap of a door, and how high it is for the dust
    for (const f of joined(this.faces, this.base)) put(pen, f, dust(f.mat, f.pts));
    for (const { mat, pts, ns, uv } of this.laid) { pen.face(mat, pts, ns, uv ?? dust(mat, pts)); fade(pen, mat, pts); }
    if (lining) {
      // Seen through the windows: the same walls from behind, without their colours.
      const walls = this.inner.filter(({ to }) => Math.abs(to[1]) < up).map((f) => (f.mat === this.mat ? { ...f, mat: lining } : f));
      for (const { mat, pts, ns, cut } of joined(walls, this.base)) put(pen, { mat, pts: pts.map((p, i) => add(p, ns[i], -deep)), ns: ns.map((n) => [-n[0], -n[1], -n[2]]), cut: [...cut].reverse() }, null);
    }
    return this;
  }
}

function face(ring, mat, cell = 0) {
  const real = ring.filter(({ p }, i) => Math.hypot(...sub(p, ring[(i + 1) % ring.length].p)) > 2e-5);
  if (real.length < 3) return null;
  const n = spread(real.map(({ p }) => p));
  return Math.hypot(...n) < 2e-8 ? null : { ring: real, to: unit(n), mat, cell, box: real.reduce((b, { p }) => { for (let i = 0; i < 3; i++) { if (p[i] < b[i * 2]) b[i * 2] = p[i]; if (p[i] > b[i * 2 + 1]) b[i * 2 + 1] = p[i]; } return b; }, [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]) };
}
const boxOf = (ring) => ring.reduce((b, [x, y]) => [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], y), Math.max(b[3], y)], [Infinity, -Infinity, Infinity, -Infinity]);
const beside = (a, i, j, b) => a[i * 2 + 1] <= b[0] || a[i * 2] >= b[1] || a[j * 2 + 1] <= b[2] || a[j * 2] >= b[3];

// The cuts leave many slices. Here all slices of one colour on the same flat part of the skin become one outline again, with holes, and that is cut into as few triangles as it takes.
// Every corner on an edge is a corner of both neighbours, or one could see through the crack between them. Gives [{ mat, pts, ns, cut: [corner, ...] three for each triangle }].
function joined(list, base) {
  const CLOSE = 2e-5, SIZE = 1e-3, grid = new Map(), places = [];
  const number = (p) => {
    const [a, b, c] = p.map((v) => Math.floor(v / SIZE - 0.5));
    for (let i = 0; i < 8; i++) {
      for (const n of grid.get(`${a + (i & 1)},${b + ((i >> 1) & 1)},${c + (i >> 2)}`) ?? []) if (Math.abs(places[n][0] - p[0]) + Math.abs(places[n][1] - p[1]) + Math.abs(places[n][2] - p[2]) < CLOSE) return n;
    }
    const key = p.map((v) => Math.floor(v / SIZE)).join();
    grid.set(key, [...(grid.get(key) ?? []), places.length]);
    return places.push(p) - 1;
  };
  // How far along the edge a b the place n lies, or null beside it.
  const along = (n, a, b) => {
    const p = places[n], q = places[a], r = places[b];
    for (let i = 0; i < 3; i++) if ((p[i] < q[i] - SIZE && p[i] < r[i] - SIZE) || (p[i] > q[i] + SIZE && p[i] > r[i] + SIZE)) return null;
    const d = sub(r, q), l = dot(d, d), t = dot(sub(p, q), d) / l;
    return t > 0 && t < 1 && n !== a && n !== b && Math.hypot(...sub(p, add(q, d, t))) < CLOSE * 2 ? t : null;
  };
  const cells = new Map(), rims = new Map(), edge = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`);
  for (const f of list) {
    if (!cells.has(f.cell)) cells.set(f.cell, []);
    cells.get(f.cell).push({ mat: f.mat, ids: f.ring.map(({ p }) => number(p)), ns: f.ring.map(({ n }) => n) });
  }
  const own = (cell) => base[cell].ring.map(({ p }) => number(p));
  for (const [cell, parts] of cells) {
    const ring = own(cell), all = new Set(parts.flatMap((f) => f.ids));
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], key = edge(a, b);
      rims.set(key, new Set([...(rims.get(key) ?? []), ...[...all].filter((n) => along(n, a, b) !== null)]));
    });
  }
  // The outlines of every colour in every flat part.
  const loops = [], turns = new Set();
  for (const [cell, parts] of cells) {
    const ring = own(cell), to = base[cell].to, all = new Set(parts.flatMap((f) => f.ids));
    ring.forEach((a, i) => { for (const n of rims.get(edge(a, ring[(i + 1) % ring.length]))) all.add(n); });
    const u = unit(cross(Math.abs(to[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], to)), v = cross(to, u), flat = (n) => [dot(places[n], u), dot(places[n], v)];
    for (const mat of new Set(parts.map((f) => f.mat))) {
      const next = new Map(), normals = new Map();
      for (const f of parts) {
        if (f.mat !== mat) continue;
        f.ids.forEach((a, i) => {
          const b = f.ids[(i + 1) % f.ids.length];
          if (!normals.has(a)) normals.set(a, f.ns[i]);
          const between = [];
          for (const n of all) { const t = along(n, a, b); if (t !== null) between.push([t, n]); }
          if (between.length > 1) between.sort((p, q) => p[0] - q[0]);
          let from = a;
          for (const [t, n] of [...between, [1, b]]) {
            if (!normals.has(n)) normals.set(n, unit(mix3(f.ns[i], f.ns[(i + 1) % f.ns.length], t)));
            // Two pieces side by side have the edge between them in both directions, and it goes away. Thin slivers can have an edge twice in the same direction: both count, or the outline would end nowhere.
            const back = next.get(n), same = back ? back.indexOf(from) : -1;
            if (same >= 0) back.splice(same, 1);
            else { if (!next.has(from)) next.set(from, []); next.get(from).push(n); }
            from = n;
          }
        });
      }
      for (const [start, ways] of next) {
        while (ways.length) {
          const loop = [start];
          let from = start, now = ways.shift();
          while (now !== start && loop.length < 5000) {
            loop.push(now);
            const [px, py] = flat(from), [x, y] = flat(now), out = next.get(now), old = Math.atan2(y - py, x - px);
            if (!out?.length) break;
            // Where several outlines touch, the sharpest turn to the left stays with its own.
            let best = null, most = -9;
            for (const n of out) { const [a, b] = flat(n); let t = Math.atan2(b - y, a - x) - old; t -= Math.PI * 2 * Math.round(t / (Math.PI * 2)); if (t > most) [most, best] = [t, n]; }
            out.splice(out.indexOf(best), 1);
            from = now;
            now = best;
          }
          const size = area(loop.map(flat));
          if (now !== start || Math.abs(size) < 1e-7) continue;
          loops.push({ mat, cell, loop, size, flat, normals });
          loop.forEach((n, i) => {
            const [a, b, c] = [loop[(i + loop.length - 1) % loop.length], n, loop[(i + 1) % loop.length]].map(flat), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
            if (Math.abs(inside(b, a, c)) / l > CLOSE * 2 || (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0) turns.add(n);
          });
        }
      }
    }
  }
  const out = [];
  for (const l of loops) l.loop = l.loop.filter((n) => turns.has(n));
  for (const whole of loops.filter((l) => l.size > 0)) {
    const { mat, cell, flat, normals } = whole;
    const has = (ring, [x, y]) => ring.reduce((odd, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return (b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a ? !odd : odd; }, false);
    const outer = whole.loop.map(flat);
    // A hole belongs to the smallest outline around it.
    const holes = loops.filter((h) => h.size < 0 && h.cell === cell && h.mat === mat && has(outer, middle(h.loop.map(flat)))
      && !loops.some((o) => o !== whole && o.size > 0 && o.size < whole.size && o.cell === cell && o.mat === mat && has(o.loop.map(flat), middle(h.loop.map(flat)))));
    const rings = [whole.loop, ...holes.map((h) => h.loop)].filter((r) => r.length > 2), ids = rings.flat(), spots = [], starts = [];
    for (const r of rings) {
      if (spots.length) starts.push(spots.length / 2);
      const pts = r.map(flat);
      pts.forEach(([x, y], i) => {
        // A corner in the middle of a straight edge is moved out by a hair, or earcut would leave it out.
        const [a, b] = [pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, straight = Math.abs(inside([x, y], a, b)) / w < CLOSE * 2;
        spots.push(x + (straight ? ((b[1] - a[1]) / w) * 1e-6 : 0), y - (straight ? ((b[0] - a[0]) / w) * 1e-6 : 0));
      });
    }
    if (rings.length) out.push({ mat, pts: ids.map((n) => places[n]), ns: ids.map((n) => normals.get(n)), cut: earcut(spots, starts) });
  }
  return out;
}
const middle = (ring) => {
  // A place just inside an outline: beside the middle of its longest edge.
  let best = 0, at = 0;
  ring.forEach(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length], l = Math.hypot(u - x, v - y); if (l > best) [best, at] = [l, i]; });
  const [a, b] = ring[at], [c, d] = ring[(at + 1) % ring.length], s = Math.sign(area(ring)) * Math.min(1e-4, best * 0.01);
  return [(a + c) / 2 - ((d - b) / best) * s, (b + d) / 2 + ((c - a) / best) * s];
};
// Draws such a piece: its corners once, and the triangles between them.
function put(pen, { mat, pts, ns, cut }, uv) {
  const b = mat.see ? pen.g : pen.b, first = b.pos.length / 3, from = b.idx.length;
  pen.face(mat, pts, ns, uv);
  fade(pen, mat, pts);
  b.idx.length = from;
  for (const i of cut) b.idx.push(first + i);
}
// A paint with fade(place) => colour runs from one colour into another. Only the corners of the pieces ask for it: a long field needs a few cuts across it.
function fade(pen, mat, pts) {
  if (!mat.fade) return;
  const { paint } = mat.see ? pen.g : pen.b, from = paint.length - pts.length * 4;
  pts.forEach((p, i) => { const c = mat.fade(p); paint[from + i * 4] = c >> 16; paint[from + i * 4 + 1] = (c >> 8) & 255; paint[from + i * 4 + 2] = c & 255; });
}

// What lies nearer to a cut than this lies on it. Else slivers thinner than a hair are left, and joined() can lose a whole wall over them.
const NEAR = 2e-4;

// Cuts a piece of the skin with outlines as seen in a plane. What lies outside of them stays, what lies inside goes through fill().
function through(f, [i, j, d], parts, fill, always = false) {
  if (!always && dot(f.to, d) < FACING) return [f];
  let left = [f];
  const out = [];
  for (const part of parts) {
    if (beside(f.box, i, j, part.box)) continue;
    const next = [];
    for (const g of left) {
      if (beside(g.box, i, j, part.box)) { next.push(g); continue; }
      let rest = g.ring;
      const off = [];
      for (let k = 0; k < part.length && rest.length > 2; k++) {
        const a = part[k], b = part[(k + 1) % part.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), away = rest.map(({ p }) => inside([p[i], p[j]], a, b) / long), low = [], high = [];
        rest.forEach((v, m) => {
          const w = rest[(m + 1) % rest.length], s = away[m], t = away[(m + 1) % rest.length];
          if (s >= -NEAR) high.push(v);
          if (s <= NEAR) low.push(v);
          if ((s > NEAR && t < -NEAR) || (s < -NEAR && t > NEAR)) {
            const q = s / (s - t), at = { p: mix3(v.p, w.p, q), n: unit(mix3(v.n, w.n, q)) };
            high.push(at);
            low.push(at);
          }
        });
        if (away.every((v) => v <= NEAR)) { off.length = 0; off.push(g.ring); rest = []; break; }
        if (away.some((v) => v < -NEAR)) off.push(low);
        rest = high;
      }
      const own = rest.length > 2 && face(rest, g.mat, g.cell);
      if (!own) { next.push(g); continue; }
      next.push(...off.map((r) => face(r, g.mat, g.cell)).filter(Boolean));
      out.push(...fill(own));
    }
    left = next;
  }
  return [...left, ...out];
}
