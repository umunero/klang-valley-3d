// What the ways on foot between two stations are drawn with: floors, walls with doors and windows, stairs with escalators, lamps,
// columns and the boards that show the way. jamekrooms.js and rooms.js build their rooms from them.

import earcut from 'earcut';
import { toWorld } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';

export const LIT = 0.84;
export const C = { floor: 0xc9c2b2, wall: 0xe6e1d4, white: 0xeceae4, base: 0x8b8d8c, ceil: 0xe8e8e3, lamp: 0xfff4dc, blue: 0x2f62ad, silver: 0xbcc3c8, rail: 0xb4bbc0, step: 0xa8a39a, roof: 0xd9dddf, stone: 0xb9b6ae };
export const DOOR = 2.95; // height of the openings between the rooms

// Drawing in the coordinates of one of the two stations, with heights in the world, into the parts of s.
// turned: x runs along v, for stairs that lead across.
export function sheet(t, b, g, st, turned = false) {
  const { s } = t, at = turned ? (x, z) => toWorld(st, -z, x) : (x, z) => toWorld(st, x, z);
  const move = (x, y, z) => { const [wx, wz] = at(x, z); return [wx - s.x, y - s.st.y, wz - s.z]; };
  b.move = g.move = move;
  return {
    ...t, b, g, move, st,
    wall: (x0, z0, x1, z1, lo, hi) => t.walls.push(...at(x0, z0), ...at(x1, z1), lo, hi),
    thin: (x0, z0, x1, z1, lo, hi) => t.thins.push(...at(x0, z0), ...at(x1, z1), lo, hi),
    lintel: (x0, z0, x1, z1, lo) => t.over.push(...at(x0, z0), ...at(x1, z1), lo),
    floor: (p) => {
      const q = p.map(([x, y, z]) => [...at(x, z), y]);
      for (let i = 2; i < q.length; i++) t.floors.push(...q[0], ...q[i - 1], ...q[i]);
    },
  };
}

// A floor or a ceiling: an outline of [x, z] with holes. People stand on floors, and the camera stays
// below ceilings.
export function slab(t, ring, holes, y, hex, kind, lit = LIT) {
  const all = [ring, ...holes], flat = all.flat(2), starts = [];
  for (let i = 0, n = 0; i < holes.length; i++) starts.push((n += all[i].length));
  const cut = earcut(flat, starts);
  t.b.use(hex, kind, { lit });
  for (let i = 0; i < cut.length; i += 3) {
    const p = [0, 1, 2].map((k) => [flat[cut[i + k] * 2], y, flat[cut[i + k] * 2 + 1]]);
    t.b.face(p);
    t.floor(p);
  }
}
export const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// A wall with openings: [from, to] in metres from its start. band: a coloured strip at the height of a hand.
export function side(t, [x0, z0], [x1, z1], y0, y1, { gaps = [], hex = C.wall, band = null, windows = null } = {}) {
  const l = Math.hypot(x1 - x0, z1 - z0), at = (d) => [x0 + ((x1 - x0) * d) / l, z0 + ((z1 - z0) * d) / l];
  const put = (a, c, lo, hi, color, kind = KIND.panel) => {
    if (c - a < 0.02 || hi - lo < 0.01) return;
    const [ax, az] = at(a), [cx, cz] = at(c);
    t.b.use(color, kind, { lit: LIT }).face([[ax, lo, az], [cx, lo, cz], [cx, hi, cz], [ax, hi, az]]);
  };
  let from = 0;
  for (const g of [...gaps, null]) {
    const to = g ? g[0] : l;
    put(from, to, y0, y0 + 0.16, C.base);
    if (windows) {
      put(from, to, y0 + 0.16, windows[0], hex);
      put(from, to, windows[1], y1, hex);
      const [ax, az] = at(from), [cx, cz] = at(to);
      if (to - from > 0.05) t.g.use(0xa9c8d0, KIND.glass, { glow: 0.03 }).face([[ax, windows[0], az], [cx, windows[0], cz], [cx, windows[1], cz], [ax, windows[1], az]]);
    } else if (band) {
      put(from, to, y0 + 0.16, y0 + 1.0, hex);
      put(from, to, y0 + 1.0, y0 + 1.14, band);
      put(from, to, y0 + 1.14, y1, hex);
    } else put(from, to, y0 + 0.16, y1, hex);
    if (to - from > 0.02) t.wall(...at(from), ...at(to), y0 - 0.4, y1);
    if (!g) break;
    put(g[0], g[1], y0 + DOOR, y1, hex);
    const [ax, az] = at(g[0]), [cx, cz] = at(g[1]);
    t.lintel(ax, az, cx, cz, y0 + DOOR);
    t.b.use(C.base, KIND.steel, { lit: LIT });
    for (const [x, z] of [[ax, az], [cx, cz]]) t.b.box(x - 0.07, x + 0.07, y0, y0 + DOOR, z - 0.07, z + 0.07, 'xXzZ');
    t.b.beam([ax, y0 + DOOR, az], [cx, y0 + DOOR, cz], 0.14, 0.14);
    from = g[1];
  }
}

// Closed stairs from the foot (x0, y0) to the head (x1, y1) between z0 and z1: steps with an escalator on
// one or on both sides. cap: the walls end here, where the stairs come out in a room above. light: { from, to, windows }, where
// along them there are windows, and from how high above the steps to how high.
export function* flight(t, { x0, x1, y0, y1, z0, z1, high = 3.1, cap = Infinity, sides = [true, true], posters = false, hex = C.white, deep = y0 - 0.4, seed = 0, light = null }) {
  const { b, kit } = t, up = Math.sign(x1 - x0), long = Math.abs(x1 - x0), wide = z1 - z0;
  const h = (x) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  const [xa, xb] = up > 0 ? [x0, x1] : [x1, x0], two = wide > 3.6;
  const e = 1.12, s0 = two ? z0 + 0.16 + e : z0 + 0.1, s1 = z1 - 0.16 - e;
  b.use(C.step, KIND.concrete, { lit: LIT }).steps(xa, xb, h(xa), h(xb), s0, s1);
  // Below them it is closed, or one looks past their ends into the street.
  b.use(C.base, KIND.concrete, { lit: 0.5 }).face([[xa, h(xa) - 0.04, z0], [xa, h(xa) - 0.04, z1], [xb, h(xb) - 0.04, z1], [xb, h(xb) - 0.04, z0]]);
  yield;
  kit.escalator(t, xa, xb, h(xa), h(xb), s1 + 0.04, z1 - 0.1);
  kit.side(t, xa, xb, h(xa), h(xb), s1 + 0.08);
  if (two) {
    kit.escalator(t, xa, xb, h(xa), h(xb), z0 + 0.1, s0 - 0.04);
    kit.side(t, xa, xb, h(xa), h(xb), s0 - 0.08);
  }
  b.use(C.rail, KIND.steel, { lit: LIT });
  for (const z of two ? [(s0 + s1) / 2] : [z0 + 0.12]) b.beam([x0, y0 + 0.92, z], [x1, y1 + 0.92, z], 0.05);
  if (two) for (let x = x0 + up * 0.2; (x1 - x) * up > 0; x += up * 2.4) b.box(x - 0.025, x + 0.025, h(x), h(x) + 0.92, (s0 + s1) / 2 - 0.025, (s0 + s1) / 2 + 0.025, 'xXzZ');
  // Nobody walks through the one in the middle. In short pieces, because each is equally high from end to end.
  if (two) for (let i = 0, n = Math.ceil(long / 0.8), at = (k) => x0 + ((x1 - x0) * k) / n; i < n; i++) t.thin(at(i), (s0 + s1) / 2, at(i + 1), (s0 + s1) / 2, Math.min(h(at(i)), h(at(i + 1))), Math.max(h(at(i)), h(at(i + 1))) + 0.92);
  t.floor([[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]]);
  yield;
  // Where the ceiling meets the room above, the stairs are open to it.
  const end = cap < y1 + high ? x0 + ((cap - high - y0) / (y1 - y0)) * (x1 - x0) : x1;
  const n = Math.ceil(long / 1.8), within = (x) => (x - x0) * up > 0 && (x1 - x) * up > 0, bright = (x) => !!light && x > light.from && x < light.to;
  const cuts = [...new Set([...Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n), end, ...(light ? [light.from, light.to].filter(within) : [])])].sort((p, q) => (p - q) * up);
  for (const [k, z] of [[0, z0], [1, z1]]) {
    if (!sides[k]) continue;
    for (let i = 1; i < cuts.length; i++) {
      const [p, q] = [cuts[i - 1], cuts[i]], top = (x) => Math.min(cap, h(x) + high), over = (m) => (x) => h(x) + m;
      const strip = (lo, hi) => [[p, lo(p), z], [q, lo(q), z], [q, hi(q), z], [p, hi(p), z]];
      b.use(hex, KIND.panel, { lit: LIT });
      if (bright((p + q) / 2)) {
        const [sill, head] = light.windows.map(over);
        b.face(strip(over(-0.05), sill)).face(strip(head, top));
        t.g.use(0xa9c8d0, KIND.glass, { glow: 0.03 }).face(strip(sill, head));
      } else b.face(strip(over(-0.05), top));
      t.wall(p, z, q, z, Math.max(deep, Math.min(h(p), h(q)) - 0.6), Math.min(cap, Math.max(h(p), h(q)) + high));
    }
  }
  const ceil = [[x0, y0 + high, z0], [x0, y0 + high, z1], [end, h(end) + high, z1], [end, h(end) + high, z0]];
  b.use(C.ceil, KIND.panel, { lit: 0.78 }).face(ceil);
  t.floor(ceil);
  b.use(C.lamp, 0, { glow: 0.92 });
  for (let x = x0 + up * 0.8; (end - x) * up > 1.4; x += up * 3) {
    const z = (z0 + z1) / 2, q = x + up * 1.3, y = high - 0.03;
    b.face([[x, h(x) + y, z - 0.12], [x, h(x) + y, z + 0.12], [q, h(q) + y, z + 0.12], [q, h(q) + y, z - 0.12]]);
  }
  if (!posters) return;
  yield;
  let i = seed;
  for (let x = x0 + up * 2.2; (x1 - x) * up > 1; x += up * 2.6) {
    if (h(x) + 3 > cap) break;
    if (bright(x - 0.4) || bright(x + 0.4)) continue;
    for (const [k, z] of [[1, z0], [-1, z1]]) kit.sign(t, t.ads, kit.poster(i++ * 3 + (k > 0 ? 1 : 0)), [x, h(x) + 1.15, z + k * 0.03], 0.75, 1.45, k > 0 ? 'Z' : 'z');
  }
}

// Square lamps in the ceiling, as on the level above the platform.
export function lamps(t, u0, u1, v0, v1, y, step = 3.2, busy = () => false) {
  t.b.use(C.lamp, 0, { glow: 0.92 });
  for (let u = u0 + step / 2; u < u1 - 0.4; u += step) for (let v = v0 + step / 2; v < v1 - 0.4; v += step) if (!busy(u, v)) t.b.box(u - 0.42, u + 0.42, y - 0.04, y - 0.01, v - 0.42, v + 0.42, 'y');
}

// The columns that carry a level piece above the ground, at these places along it: up to the underside of its floor, y.
export function piers(b, { frame, half }, us, y, ground) {
  b.use(C.stone, KIND.concrete, { night: 0.15 });
  for (const u of us) {
    const g = Math.min(...[-half, half].map((v) => ground.at(...toWorld(frame, u, v)))) - 0.5;
    if (y - g < 1.2) continue;
    b.tube([u, g, 0], [u, y - 0.5, 0], 0.5, 0.5, 12, false);
    b.box(u - 0.5, u + 0.5, y - 0.6, y, -half * 0.8, half * 0.8, 'xXyzZ');
  }
}

export function column(t, u, v, y0, y1, r, hex) {
  t.b.use(hex, KIND.paint, { lit: LIT }).tube([u, y0, v], [u, y1, v], r, r, 16, false);
  t.b.use(C.base, KIND.steel, { lit: LIT }).tube([u, y0, v], [u, y0 + 0.18, v], r + 0.02, r + 0.02, 16, false);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, c = ((k + 1) / 6) * Math.PI * 2;
    t.wall(u + Math.cos(a) * r, v + Math.sin(a) * r, u + Math.cos(c) * r, v + Math.sin(c) * r, y0, y1);
  }
}

// The boards that show the way. They hang on two rods and have writing on both sides, or they are fixed to a wall.
// st: only those of this raised station and the way to it
export function boards(t, b, g, passage, deep, st = null) {
  for (const q of passage.signs) {
    const part = passage.parts.find((p) => p.id === q.part);
    if (!!part.deep !== deep || (st && passage.raised(part) !== st)) continue;
    const p = sheet(t, b, g, passage.frames[q.f]), [a, c] = q.face, { wide: w, low, top } = q, h = (top - low) / q.lines, n = q.rows.length;
    const y = (low + top - n * h) / 2, blue = t.partOf(q.rows[0]), l = w / 2 + 0.04; // one row in the middle, if the other side has two
    // x is the way people walk who read it, from its middle.
    const at = { move: (x, h1, z) => p.move(q.u + a * x - c * z, h1, q.v + c * x + a * z) };
    const draw = () => {
      q.rows.forEach((r, i) => t.kit.sign(at, t.boards, t.partOf(r), [-0.06, y + (n - 1 - i) * h, 0], w, h, 'x'));
      if (!q.back) t.boards.case(at.move, -0.05, 0.05, low - 0.04, top + 0.04, -l, l, blue);
    };
    // Up to the ceiling of the room, or to the roof over the platform.
    const ceiling = (k) => (part.platform === undefined || part.deep ? q.floor + part.high : t.s.st.y + (t.kit.over?.(...at.move(0, top + 0.05, k)) ?? top + 1.1 - t.s.st.y));
    const rods = () => {
      if (!q.back) for (const k of [-0.38 * w, 0.38 * w]) t.boards.case(at.move, -0.015, 0.015, top + 0.04, ceiling(k), k - 0.015, k + 0.015, blue);
    };
    if (q.flat) draw();
    else t.boards.hang(draw, rods);
  }
}
