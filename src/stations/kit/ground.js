// The ground before the houses, made in code: pavements that follow the ground of the city, the stones at their kerb, paint on the road. See README.md.
// The frame is that of a front, as in shapes.js: x along it, z out to the street. The pavements lie where `floors` of SITES in shared/stations.js takes away those of the city.

import { KIND } from '../../world/build.js';
import { KERB } from '../../world/walls.js';
import { standing } from '../parts.js';
import { bends } from './shapes.js';

export const UP = 0.12; // metres: so high a pavement lies over the ground of the city
const over = (up) => (typeof up === 'function' ? up : () => up); // `up` may be a number or up(x, z), for ground that slopes

// Ground from x0 to x1 between two lines, inner(x) and outer(x) metres from the front, `up` over the ground of the city. scale: how much finer its pattern is, or [along, across].
export function lay(o, x0, x1, inner, outer, up = UP, { scale = 1, off = 0, step = 3 } = {}) {
  const { b } = o, n = Math.max(1, Math.round((x1 - x0) / step)), m = Math.max(1, Math.round((outer(x0) - inner(x0)) / 2.6)), [along, across] = Array.isArray(scale) ? scale : [scale, scale], high = over(up);
  const at = (i, j) => { const x = x0 + ((x1 - x0) * i) / n, z = inner(x) + ((outer(x) - inner(x)) * j) / m; return [x, o.low(x, z) + high(x, z), z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)];
    b.face(p, null, p.map(([x, , z]) => [x * along, z * across + off]));
  }
}

// The same with four corners [x, z] in any shape, for places where no front runs along; for three corners name the last one twice. uv(x, z): where its pattern lies.
export function patch(o, [p, q, r, s], up = UP, { uv = (x, z) => [x, z], step = 3 } = {}) {
  const long = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(Math.max(long(p, q), long(s, r)) / step)), m = Math.max(1, Math.ceil(Math.max(long(p, s), long(q, r)) / step)), high = over(up);
  const turn = [p, q, r, s].reduce((sum, [x0, z0], i, all) => { const [x1, z1] = all[(i + 1) % 4]; return sum + (x1 - x0) * (z1 + z0); }, 0); // always with its front up
  const at = (i, j) => { const [u, v] = [i / n, j / m], [x, z] = [0, 1].map((k) => (p[k] * (1 - u) + q[k] * u) * (1 - v) + (s[k] * (1 - u) + r[k] * u) * v); return [x, o.low(x, z) + high(x, z), z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const piece = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], ring = turn > 0 ? piece : piece.reverse();
    o.b.face(ring, null, ring.map(([x, , z]) => uv(x, z)));
  }
}

// A strip of ground beside a line of places [x, z], from `from` to `to` metres to the right of somebody who walks along it. Its corners are cut slanted, so that they meet.
export function border(o, line, from, to, up = UP, { scale = 1, step = 3 } = {}) {
  const away = bends(line), at = (i, d) => [line[i][0] + away[i][0] * d, line[i][1] + away[i][1] * d];
  for (let i = 1, s = 0; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), begin = s, along = (x, z) => begin + ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / l, off = (x, z) => ((z - p[1]) * (q[0] - p[0]) - (x - p[0]) * (q[1] - p[1])) / l;
    patch(o, [at(i - 1, to), at(i, to), at(i, from), at(i - 1, from)], up, { step, uv: (x, z) => [along(x, z) * scale, off(x, z) * scale] });
    s += l;
  }
}

// An upright face along such a line, as at a step: from `low` to `high` metres over the ground. It looks to the right of somebody who walks along it.
export function curb(o, line, low, high, step = 3) {
  const [from, to] = [over(low), over(high)];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)), at = (k, up) => { const [x, z] = [0, 1].map((j) => p[j] + ((q[j] - p[j]) * k) / n); return [x, o.low(x, z) + up(x, z), z]; };
    for (let k = 0; k < n; k++) o.b.face([at(k, from), at(k + 1, from), at(k + 1, to), at(k, to)]);
  }
}

// The upright sides of a pavement: along the road, and at both its ends as far in as inner(x).
export function sides(o, x0, x1, inner, outer, up = UP) {
  const n = Math.max(1, Math.round((x1 - x0) / 3)), high = over(up);
  for (const [x, k] of [[x0, 1], [x1, -1]]) {
    const [p, q] = k > 0 ? [inner(x), outer(x)] : [outer(x), inner(x)], y = (z) => o.low(x, z);
    o.b.face([[x, y(p) - 0.15, p], [x, y(q) - 0.15, q], [x, y(q) + high(x, q), q], [x, y(p) + high(x, p), p]]);
  }
  for (let i = 0; i < n; i++) {
    const [p, q] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n), y = (x) => o.low(x, outer(x));
    o.b.face([[p, y(p) - 0.15, outer(p)], [q, y(q) - 0.15, outer(q)], [q, y(q) + high(q, outer(q)), outer(q)], [p, y(p) + high(p, outer(p)), outer(p)]]);
  }
}

// Kerb stones beside the road, like those of the city, for a stretch where the city has none: near to a lane it leaves them out, on weak devices everywhere.
export function stones(o, x0, x1, edge) {
  const inner = (x) => edge(x) - 0.02, outer = (x) => edge(x) + 0.35, n = Math.round((x1 - x0) / 3), y = (x) => o.low(x, inner(x));
  o.b.use(0xb0aea9, KIND.concrete, { night: 0.3 });
  lay(o, x0, x1, inner, outer, KERB);
  sides(o, x0, x1, inner, outer, KERB);
  // The small step up from the pavement.
  if (!o.plain) for (let i = 0; i < n; i++) {
    const [p, q] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n);
    o.b.face([[q, y(q), inner(q)], [p, y(p), inner(p)], [p, y(p) + KERB, inner(p)], [q, y(q) + KERB, inner(q)]]);
  }
}

// Paint on the road, in the places of the world: make({ b, piece, line }). piece(corners) is a flat piece with straight sides, line(from, to, wide) one in pieces that follow the
// ground. x, z: a place near to it, for exact numbers. over: metres over the ground, so that it lies on the asphalt of the city.
export const LEVEL = 0.075, WHITE = 0xd3d3cd, YELLOW = 0xd8ac35;
export function onRoad(t, x, z, make, over = LEVEL) {
  standing(t, x, 0, z, 0, (o) => {
    const { b } = o, y = (u, v) => t.ground(x + u, z + v) + over;
    const piece = (points, uvs = null) => {
      const turn = points.reduce((sum, [x0, z0], i) => { const [x1, z1] = points[(i + 1) % points.length]; return sum + (x1 - x0) * (z1 + z0); }, 0), p = points.map(([u, v]) => [u - x, y(u - x, v - z), v - z]);
      b.face(turn > 0 ? p : p.reverse(), null, uvs && (turn > 0 ? uvs : [...uvs].reverse())); // always with its front up
    };
    const line = ([x0, z0], [x1, z1], wide, step = 4) => {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / step)), u = ((z1 - z0) / l) * (wide / 2), v = (-(x1 - x0) / l) * (wide / 2);
      for (let i = 0; i < n; i++) {
        const [p, q] = [i / n, (i + 1) / n].map((k) => [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k]);
        piece([[p[0] + u, p[1] + v], [p[0] - u, p[1] - v], [q[0] - u, q[1] - v], [q[0] + u, q[1] + v]]);
      }
    };
    make({ b, piece, line });
  });
}
