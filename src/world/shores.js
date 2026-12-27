// The edges of water, where somebody on foot stops: of lakes, pools and wide rivers. They are open where a street or a path leads
// over the water, and go on along both sides of it. Water is what the picture of the ground shows as water, see paint.js: later
// areas lie on top of earlier ones, streets on top of all, with the pavement or the grass beside them.

import { TILE } from '../../shared/geo.js';
import { AREA, ROAD } from '../../shared/kinds.js';
import { SOLID, pavementWidth, vergeWidth } from './roads.js';
import { SHORT } from './walls.js';

export const WIDE = 4; // metres: over what is narrower, a ditch or a stream, one steps
const HOLE = 99; // an opening in the ground, see make.js
const RAIL = 0.3; // how far the rails of a bridge stand out
const BESIDE = 0.04; // metres to each side of an edge: is there water?
const CLOSE = 4 * BESIDE; // metres: so far from the end of an edge the line of the shore goes on, see close()
const BEND = 1.8; // in a bend the edge is so many times further from the line than elsewhere, at most: as roads.js draws it
const ROUND = 0.25; // metres: so far may the edge be from a round line
const COLUMN = 25; // metres, see columns()
const BORDER = [TILE, 0, 0, 0, 0, 0, 0, TILE, 0, TILE, TILE, TILE, TILE, TILE, TILE, 0]; // around a tile, which is on the left

// A shape on the ground, with the space it takes: rings of x, z, x, z ... Points in an even number of them are not in it. dx, dz: the
// corner of its tile, for one from beyond the border. Areas reach 4 m out of their tile, but there the next one shows its own ground.
function shape(rings, water = false, { dx, dz } = {}) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let [r] = rings, i = 0; i < r.length; i += 2) {
    x0 = Math.min(x0, r[i]);
    x1 = Math.max(x1, r[i]);
    z0 = Math.min(z0, r[i + 1]);
    z1 = Math.max(z1, r[i + 1]);
  }
  if (dx !== undefined) [x0, x1, z0, z1] = [Math.max(x0, dx), Math.min(x1, dx + TILE), Math.max(z0, dz), Math.min(z1, dz + TILE)];
  return { rings, water, x0, x1, z0, z1 };
}

const apart = (a, x0, z0, x1, z1) => a.x0 > x1 || a.x1 < x0 || a.z0 > z1 || a.z1 < z0;

// Finds the shapes close to an edge quickly: gives, for each 25 m of a tile from west to east, those in the 75 m that begin there.
const columns = (shapes) => Array.from({ length: TILE / COLUMN + 1 }, (_, c) => shapes.filter((s) => s.x1 > c * COLUMN - 1 && s.x0 < (c + 3) * COLUMN + 1));

function holds({ rings, x0, x1, z0, z1 }, x, z) {
  if (x < x0 || x > x1 || z < z0 || z > z1) return false;
  let odd = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
    }
  }
  return odd;
}

// Runs fn on every side of a shape that may touch a box.
function sides({ rings }, x0, z0, x1, z1, fn) {
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (Math.max(r[i], r[j]) < x0 || Math.min(r[i], r[j]) > x1 || Math.max(r[i + 1], r[j + 1]) < z0 || Math.min(r[i + 1], r[j + 1]) > z1) continue;
      fn(r[j], r[j + 1], r[i], r[i + 1]);
    }
  }
}

// Adds all sides of a shape to a list of edges.
const edgesOf = (shape, edges) => sides(shape, -Infinity, -Infinity, Infinity, Infinity, (...side) => edges.push(...side));

// Is a part of a shape in the box around another one? Without a side in there, all of the box is in the shape or nothing of it.
function touches(a, { x0, z0, x1, z1 }) {
  if (apart(a, x0, z0, x1, z1)) return false;
  let any = false;
  sides(a, x0, z0, x1, z1, () => (any = true));
  return any || holds(a, x0, z0);
}

// A line with a width, such as a river or a street, as pieces with four corners each and round ends. wide(i, side): from the line to
// its edge at each point, side -1 is the left one. From top metres above the ground on, given by lift, it is not there any more.
function* strip(pts, wide, lift, top) {
  const n = pts.length / 2, high = (i) => (lift ? lift[i] : 0);
  const way = (a, b) => {
    const dx = pts[b * 2] - pts[a * 2], dz = pts[b * 2 + 1] - pts[a * 2 + 1], l = Math.hypot(dx, dz);
    return l ? [dx / l, dz / l] : null;
  };
  const corner = (i, side) => {
    const p = way(Math.max(0, i - 1), i) ?? way(i, Math.min(n - 1, i + 1)) ?? [1, 0], q = way(i, Math.min(n - 1, i + 1)) ?? p;
    const mx = p[0] + q[0], mz = p[1] + q[1], l = Math.hypot(mx, mz) || 1;
    const far = (wide(i, side) * side * Math.min(BEND, 1 / Math.max(0.2, (mx * p[0] + mz * p[1]) / l))) / l;
    return [pts[i * 2] - mz * far, pts[i * 2 + 1] + mx * far];
  };
  const part = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 1; i < n; i++) {
    const h0 = high(i - 1), h1 = high(i);
    if (Math.min(h0, h1) >= top) continue;
    const t = (top - h0) / (h1 - h0 || 1), from = h0 >= top ? t : 0, to = h1 >= top ? t : 1;
    const l0 = corner(i - 1, -1), l1 = corner(i, -1), r0 = corner(i - 1, 1), r1 = corner(i, 1);
    yield [...part(l0, l1, from), ...part(l0, l1, to), ...part(r0, r1, to), ...part(r0, r1, from)];
  }
  for (const [i, before] of [[0, 1], [n - 1, n - 2]]) {
    const out = way(before, i);
    if (!out || high(i) >= top) continue;
    const l = corner(i, -1), r = corner(i, 1), half = Math.hypot(l[0] - r[0], l[1] - r[1]) / 2, end = [];
    const many = Math.ceil(Math.PI / 2 / Math.acos(Math.max(0, 1 - ROUND / half)));
    for (let k = 0; k <= many; k++) {
      const a = (k / many) * Math.PI;
      end.push(...part(l, r, (1 - Math.cos(a)) / 2).map((v, axis) => v + out[axis] * half * Math.sin(a)));
    }
    yield end;
  }
}

// The picture of the ground shows a river round in its bends, but strip() makes them pointed. So this cuts its line at every bend where
// that makes a difference, and both parts get a round end there.
function* bends(pts, half) {
  let from = 0;
  for (let i = 2; i < pts.length - 2; i += 2) {
    const ax = pts[i] - pts[i - 2], az = pts[i + 1] - pts[i - 1], bx = pts[i + 2] - pts[i], bz = pts[i + 3] - pts[i + 1];
    const cos = (ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz));
    if (half / Math.sqrt(Math.max(0, 1 + cos) / 2) <= half + ROUND) continue;
    yield pts.slice(from, i + 2);
    from = i;
  }
  yield pts.slice(from);
}

// The shapes of the wide rivers, and of the areas that are water or lie on top of it. The edges of the rivers go to edges.
function groundOf({ rivers, areas }, edges = []) {
  const wide = [];
  for (const r of rivers) {
    if (r.width < WIDE) continue;
    for (const line of bends(r.pts, r.width / 2)) for (const piece of strip(line, () => r.width / 2)) wide.push(shape([piece], true, r));
  }
  for (const s of wide) edgesOf(s, edges);
  return [wide, areas.filter((a) => a.kind >= AREA.water && a.kind !== HOLE).map((a) => shape(a.rings, a.kind === AREA.water || a.kind === AREA.pool, a))];
}

// Gives the edges in a tile as ax, az, bx, bz, four numbers for each, in metres from its corner. The water is on the left of each.
export function shoresOf(tile) {
  const streets = [], edges = [], out = [], [rivers, over] = groundOf(tile, edges), water = [...rivers, ...over.filter((a) => a.water)];
  if (!water.length) return out;
  // What lies on the water: other areas and streets, but only those that come to it.
  const areas = over.filter((a) => a.water || water.some((w) => touches(w, a)));
  for (const a of areas) edgesOf(a, edges);
  for (const e of [...tile.roads, ...(tile.beyond?.roads ?? [])]) {
    const verge = vergeWidth(e), far = (e.width / 2 + 4) * BEND, { x0, x1, z0, z1 } = shape([e.pts]), box = { x0: x0 - far, x1: x1 + far, z0: z0 - far, z1: z1 + far };
    const near = water.filter((w) => touches(w, box));
    if (!near.length) continue;
    const wide = (i, side) => e.width / 2 + (e.lift?.[i] > 0.1 ? RAIL : Math.max(pavementWidth(e, side), verge));
    for (const piece of strip(e.pts, wide, e.lift, SOLID[e.cls > ROAD.service ? 1 : 0])) {
      const place = shape([piece]);
      if (!near.some((w) => touches(w, place))) continue;
      streets.push(place);
      edgesOf(place, edges);
    }
  }

  // Every edge is cut where another one meets it, and at the border of the tile. Then a piece has water on one side, or it is no shore.
  const wet = (near, x, z) => {
    for (let i = near.length - 1; i >= 0; i--) if (holds(near[i], x, z)) return near[i].water; // the one on top
    return false;
  };
  // left, right: the shapes that count on each side of the edges. At the border they are not the same, and every millimetre counts.
  const cut = (edges, left, right) => {
    const lists = columns(left), [short, beside] = left === right ? [SHORT, BESIDE] : [0.002, 0.001];
    for (let e = 0; e < edges.length; e += 4) {
      const ax = edges[e], az = edges[e + 1], dx = edges[e + 2] - ax, dz = edges[e + 3] - az, l = Math.hypot(dx, dz), cuts = [0, 1];
      const x0 = Math.min(ax, ax + dx), x1 = Math.max(ax, ax + dx), z0 = Math.min(az, az + dz), z1 = Math.max(az, az + dz);
      if (l < SHORT || x1 < 0 || z1 < 0 || x0 > TILE || z0 > TILE) continue;
      for (const t of [-ax / dx, (TILE - ax) / dx, -az / dz, (TILE - az) / dz]) if (t > 0 && t < 1) cuts.push(t);
      const close = (s) => !apart(s, x0 - BESIDE, z0 - BESIDE, x1 + BESIDE, z1 + BESIDE), c = Math.floor(Math.max(0, x0) / COLUMN);
      const near = (x1 < (c + 3) * COLUMN ? lists[c] : left).filter(close), other = right === left ? near : right.filter(close);
      for (const s of other === near ? near : [...near, ...other]) {
        sides(s, x0 - BESIDE, z0 - BESIDE, x1 + BESIDE, z1 + BESIDE, (cx, cz, ex, ez) => {
          const fx = ex - cx, fz = ez - cz, det = dx * fz - dz * fx;
          // A corner right beside the edge counts as well: some shapes on the map miss each other by a few millimetres.
          const at = ((cx - ax) * dx + (cz - az) * dz) / (l * l);
          if (at > 0 && at < 1 && Math.abs((cx - ax) * dz - (cz - az) * dx) < BESIDE * l) cuts.push(at);
          if (Math.abs(det) < 1e-9) return;
          const t = ((cx - ax) * fz - (cz - az) * fx) / det, q = ((cx - ax) * dz - (cz - az) * dx) / det;
          if (t > 0 && t < 1 && q > -1e-6 && q < 1 + 1e-6) cuts.push(t);
        });
      }
      cuts.sort((a, b) => a - b);
      for (let i = 1; i < cuts.length; i++) {
        const from = cuts[i - 1], to = cuts[i], x = ax + (dx * (from + to)) / 2, z = az + (dz * (from + to)) / 2;
        if ((to - from) * l < short || x < 0 || z < 0 || x > TILE || z > TILE) continue;
        const nx = (dz / l) * beside, nz = (-dx / l) * beside, here = wet(near, x + nx, z + nz), there = wet(other, x - nx, z - nz);
        if (here === there || (there && other !== near)) continue; // at the border the next tile adds what is on its side
        const [a, b] = here ? [from, to] : [to, from];
        out.push(ax + dx * a, az + dz * a, ax + dx * b, az + dz * b);
      }
    }
  };
  const all = [...rivers, ...areas, ...streets];
  cut(edges, all, all);
  // The map cuts a lake not quite alike in two tiles. Where there is land behind the border, the water ends there.
  if (tile.beyond?.areas) cut(BORDER, all, groundOf(tile.beyond).flat());
  close(out);
  return out;
}

// Closes the line of the shore. It has a chink where the water gets too narrow to count, as at the tip of a crack between two bridges: who is
// squeezed between their rails would get in there. From an end that no other edge goes on from, a short edge leads to the next start or side
// of one, and to a start from the next end or side.
function close(edges) {
  const n = edges.length;
  for (let i = 0; i < n; i += 2) {
    const own = i - (i % 4), end = i > own, x = edges[i], z = edges[i + 1], other = end ? 0 : 2, ox = edges[own + other], oz = edges[own + other + 1];
    let far = CLOSE, px = 0, pz = 0;
    for (let k = 0; k < n && far > 0.001; k += 4) {
      const ax = edges[k] - x, az = edges[k + 1] - z, bx = edges[k + 2] - x, bz = edges[k + 3] - z;
      if (k === own || Math.min(ax, bx) > far || Math.max(ax, bx) < -far || Math.min(az, bz) > far || Math.max(az, bz) < -far) continue;
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, -(ax * dx + az * dz) / (l * l)));
      const d = Math.hypot(ax + dx * t, az + dz * t), rest = end ? 1 - t : t;
      if (d >= far || rest * l < 0.02) continue; // two that end or start side by side do not go on from each other
      if (Math.abs(edges[k + 2 - other] - ox) + Math.abs(edges[k + 3 - other] - oz) < 0.001) continue; // where the line comes from
      far = d;
      px = ax + dx * t;
      pz = az + dz * t;
    }
    if (far <= 0.001 || far === CLOSE) continue;
    if (end) edges.push(x, z, x + px, z + pz);
    else edges.push(x + px, z + pz, x, z);
  }
}
