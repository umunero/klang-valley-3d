// How the way on foot at Masjid Jamek looks: the hall above the platform of the Kelana Jaya Line, the long
// escalators to the plaza, the passage below Jalan Tun Perak and the stairs to the two raised platforms.
// The measures are in masjidjamek.js. Built after photos: cream tiles, a white ceiling in squares, blue
// columns and high windows on the plaza, white walls with posters in the passage.

import earcut from 'earcut';
import { RUN, toWorld } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { SPOT, measure } from './masjidjamek.js';

const LIT = 0.84;
const C = { floor: 0xc9c2b2, wall: 0xe6e1d4, white: 0xeceae4, base: 0x8b8d8c, ceil: 0xe8e8e3, lamp: 0xfff4dc, blue: 0x2f62ad, silver: 0xbcc3c8, rail: 0xb4bbc0, step: 0xa8a39a, roof: 0xd9dddf, stone: 0xb9b6ae };
const DOOR = 2.95; // height of the openings between the rooms

// Drawing in the coordinates of one of the two stations, with heights in the world, into the parts of s.
// turned: x runs along v, for stairs that lead across.
function sheet(t, b, g, st, turned = false) {
  const { s } = t, at = turned ? (x, z) => toWorld(st, -z, x) : (x, z) => toWorld(st, x, z);
  const move = (x, y, z) => { const [wx, wz] = at(x, z); return [wx - s.x, y - s.st.y, wz - s.z]; };
  b.move = g.move = move;
  return {
    ...t, b, g, move, st,
    wall: (x0, z0, x1, z1, lo, hi) => t.walls.push(...at(x0, z0), ...at(x1, z1), lo, hi),
    lintel: (x0, z0, x1, z1, lo) => t.over.push(...at(x0, z0), ...at(x1, z1), lo),
    floor: (p) => {
      const q = p.map(([x, y, z]) => [...at(x, z), y]);
      for (let i = 2; i < q.length; i++) t.floors.push(...q[0], ...q[i - 1], ...q[i]);
    },
  };
}

// A floor or a ceiling: an outline of [x, z] with holes. People stand on floors, and the camera stays
// below ceilings.
function slab(t, ring, holes, y, hex, kind, lit = LIT) {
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
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// A wall with openings: [from, to] in metres from its start. band: a coloured strip at the height of a hand.
function side(t, [x0, z0], [x1, z1], y0, y1, { gaps = [], hex = C.wall, band = null, windows = null } = {}) {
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
// one or on both sides. cap: the walls end here, where the stairs come out in a room above.
function* flight(t, { x0, x1, y0, y1, z0, z1, high = 3.1, cap = Infinity, sides = [true, true], posters = false, hex = C.white, deep = y0 - 0.4, seed = 0 }) {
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
  t.floor([[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]]);
  yield;
  // Where the ceiling meets the room above, the stairs are open to it.
  const end = cap < y1 + high ? x0 + ((cap - high - y0) / (y1 - y0)) * (x1 - x0) : x1;
  const n = Math.ceil(long / 1.8), cuts = [...new Set([...Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n), end])].sort((p, q) => (p - q) * up);
  for (const [k, z] of [[0, z0], [1, z1]]) {
    if (!sides[k]) continue;
    for (let i = 1; i < cuts.length; i++) {
      const [p, q] = [cuts[i - 1], cuts[i]], top = (x) => Math.min(cap, h(x) + high);
      b.use(hex, KIND.panel, { lit: LIT }).face([[p, h(p) - 0.05, z], [q, h(q) - 0.05, z], [q, top(q), z], [p, top(p), z]]);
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
    for (const [k, z] of [[1, z0], [-1, z1]]) kit.sign(t, t.ads, kit.poster(i++ * 3 + (k > 0 ? 1 : 0)), [x, h(x) + 1.15, z + k * 0.03], 0.75, 1.45, k > 0 ? 'Z' : 'z');
  }
}

// Square lamps in the ceiling, as on the level above the platform.
function lamps(t, u0, u1, v0, v1, y, step = 3.2, busy = () => false) {
  t.b.use(C.lamp, 0, { glow: 0.92 });
  for (let u = u0 + step / 2; u < u1 - 0.4; u += step) for (let v = v0 + step / 2; v < v1 - 0.4; v += step) if (!busy(u, v)) t.b.box(u - 0.42, u + 0.42, y - 0.04, y - 0.01, v - 0.42, v + 0.42, 'y');
}

function column(t, u, v, y0, y1, r, hex) {
  t.b.use(hex, KIND.paint, { lit: LIT }).tube([u, y0, v], [u, y1, v], r, r, 16, false);
  t.b.use(C.base, KIND.steel, { lit: LIT }).tube([u, y0, v], [u, y0 + 0.18, v], r + 0.02, r + 0.02, 16, false);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, c = ((k + 1) / 6) * Math.PI * 2;
    t.wall(u + Math.cos(a) * r, v + Math.sin(a) * r, u + Math.cos(c) * r, v + Math.sin(c) * r, y0, y1);
  }
}

// The boards that show the way. They hang on two rods and have writing on both sides, or they are fixed to a wall.
function boards(t, b, g, passage, deep) {
  for (const q of passage.signs) {
    const part = passage.parts.find((p) => p.id === q.part);
    if (!!part.deep !== deep) continue;
    const p = sheet(t, b, g, passage.stations[q.f]), [a, c] = q.face, { u: x, v: z, wide: w, low, top } = q, h = (top - low) / q.lines, n = q.rows.length;
    const y = (low + top - n * h) / 2, blue = t.partOf(q.rows[0]), l = w / 2 + 0.04; // one row in the middle, if the other side has two
    const draw = () => {
      q.rows.forEach((r, i) => t.kit.sign(p, t.boards, t.partOf(r), [x - a * 0.06, y + (n - 1 - i) * h, z - c * 0.06], w, h, a ? (a > 0 ? 'x' : 'X') : c > 0 ? 'z' : 'Z'));
      if (q.back) return;
      if (a) t.boards.case(p.move, x - 0.05, x + 0.05, low - 0.04, top + 0.04, z - l, z + l, blue);
      else t.boards.case(p.move, x - l, x + l, low - 0.04, top + 0.04, z - 0.05, z + 0.05, blue);
    };
    const roof = part.platform && !part.deep ? top + 1.1 : q.floor + part.high;
    const rods = () => {
      if (!q.back) for (const k of [-0.38 * w, 0.38 * w]) t.boards.case(p.move, x + c * k - 0.015, x + c * k + 0.015, top + 0.04, roof, z + a * k - 0.015, z + a * k + 0.015, blue);
    };
    if (q.flat) draw();
    else t.boards.hang(draw, rods);
  }
}

const turnInto = (from, to) => ([u, v]) => {
  const [x, z] = toWorld(from, u, v), dx = x - to.x, dz = z - to.z;
  return [dx * to.tx + dz * to.tz, -dx * to.tz + dz * to.tx];
};

// Openings in the ground where the stairs come up, and no trees or people in the way.
export function prepare(all, s, passage) {
  const { SPOT: q, m, K, A } = facts(passage);
  if (s.st === K) {
    all.openGround(K, m.upHead - 0.2, q.up.gap - 2, q.up.v, q.up.half + 0.1, m.upHead - 0.2, q.up.gap);
    return;
  }
  all.openGround(A, m.s1Head - 0.1, q.shell, m.s1.v, m.s1.half + 0.1, m.s1Head - 0.1, q.shell);
  const { plaza: p, land } = q, mid = (p.u0 + p.u1) / 2;
  all.tracks.keepClear(...toWorld(A, mid, p.v0), ...toWorld(A, mid, m.L.v0), p.u1 - p.u0 + 11);
  all.tracks.keepClear(...toWorld(A, land.u0, 12), ...toWorld(A, q.door.u1, 12), 15);
}

const facts = (passage) => ({ SPOT, K: passage.stations[0], A: passage.stations[1], m: measure(passage.stations, passage.layouts) });

// Everything below the street, as a part of the Kelana Jaya station.
export function* below(t, passage) {
  const { K, A, m } = facts(passage), { b, g, kit } = t;
  const { esc, hall, out, up, tunnel, plaza, lobby, land, turn } = SPOT, { b1, low } = m;
  const keep = [b.move, g.move];
  let p = sheet(t, b, g, K);
  // The escalators from the platform come out in the floor of the hall.
  const wells = [-1, 1].map((k) => rect(...(k < 0 ? [-esc.foot, -esc.head] : [esc.head, esc.foot]), -esc.half, esc.half));
  slab(p, rect(hall.u0, hall.u1, hall.v0, hall.v1), wells, b1, C.floor, KIND.tile);
  yield;
  const top = b1 + hall.high, rise = hall.high * RUN, shaft = [out.foot + 0.64, out.foot + rise];
  slab(p, rect(hall.u0, hall.u1, hall.v0, hall.v1), [rect(...shaft, out.v - out.half, out.v + out.half)], top, C.ceil, KIND.panel, 0.78);
  lamps(p, hall.u0, hall.u1, hall.v0, hall.v1, top, 3.25, (u, v) => u > shaft[0] - 0.6 && u < shaft[1] + 0.6 && Math.abs(v - out.v) < out.half + 0.6);
  yield;
  for (const k of [-1, 1]) {
    const [u0, u1] = [k * esc.head, k * esc.foot];
    b.use(C.white, KIND.panel, { lit: LIT });
    for (const v of [-esc.half, esc.half]) {
      b.face([[u0, low + 3.88, v], [u1, low + 3.88, v], [u1, b1, v], [u0, b1, v]]);
      kit.railing(p, [u0, b1, v], [u1, b1, v], { night: 0.8 });
    }
    b.face([[u1, low + 3.88, -esc.half], [u1, low + 3.88, esc.half], [u1, b1, esc.half], [u1, b1, -esc.half]]);
    kit.railing(p, [u1, b1, -esc.half], [u1, b1, esc.half], { night: 0.8 });
  }
  yield;
  const blue = 0x7f9aa8;
  side(p, [hall.u0, hall.v0], [hall.u0, hall.v1], b1, top, { band: blue, gaps: [[tunnel.v - tunnel.half - hall.v0, tunnel.v + tunnel.half - hall.v0], [up.v - up.half - hall.v0, up.v + up.half - hall.v0]] });
  side(p, [hall.u1, hall.v0], [hall.u1, hall.v1], b1, top, { band: blue });
  side(p, [hall.u0, hall.v0], [hall.u1, hall.v0], b1, top, { band: blue });
  side(p, [hall.u0, hall.v1], [hall.u1, hall.v1], b1, top, { band: blue });
  for (const [u, v] of [[-22, 2.4], [0, 3.6], [-15, -15.5], [1, -15.5]]) column(p, u, v, b1, top, 0.42, C.wall);
  for (let u = -27; u < 18; u += 4.5) {
    const i = Math.round(u);
    kit.sign(p, t.ads, kit.poster(i + 32), [u, b1 + 0.75, hall.v1 - 0.03], 0.95, 1.8, 'z');
    kit.sign(p, t.ads, kit.poster(i + 35), [u, b1 + 0.75, hall.v0 + 0.03], 0.95, 1.8, 'Z');
    if (i % 2) kit.bench(p, u + 2.2, b1, hall.v1 - 0.6);
  }
  yield;
  // To the street: the city is reached from here by the exits, see Travel.
  yield* flight(p, { x0: out.foot, x1: out.head, y0: b1, y1: b1 + (out.head - out.foot) / RUN, z0: out.v - out.half, z1: out.v + out.half, high: 2.8, hex: C.wall });
  const y = b1 + (out.head - out.foot) / RUN;
  b.use(C.wall, KIND.panel, { lit: LIT }).face([[out.head, y - 0.2, out.v - out.half], [out.head, y - 0.2, out.v + out.half], [out.head, y + 2.8, out.v + out.half], [out.head, y + 2.8, out.v - out.half]]);
  p.wall(out.head - 0.05, out.v - out.half, out.head - 0.05, out.v + out.half, y - 2, y + 3);
  // Closed below the steps.
  b.use(C.wall, KIND.panel, { lit: 0.7 });
  for (const v of [out.v - out.half, out.v + out.half]) {
    b.face([[out.foot, b1, v], [shaft[1], b1, v], [shaft[1], top, v]]);
    p.wall(out.foot, v, shaft[1], v, b1 - 0.3, top);
  }
  b.face([[shaft[1], b1, out.v - out.half], [shaft[1], b1, out.v + out.half], [shaft[1], top, out.v + out.half], [shaft[1], top, out.v - out.half]]);
  p.wall(shaft[1], out.v - out.half, shaft[1], out.v + out.half, b1 - 0.3, top - 0.6);
  yield;
  // The long escalators to the plaza
  yield* flight(p, { x0: hall.u0, x1: m.upHead, y0: b1, y1: plaza.y, z0: up.v - up.half, z1: up.v + up.half, cap: plaza.y, posters: true, seed: 2 });
  yield;
  // The passage under the street
  const T = tunnel, end = T.end - 0.45, roof = b1 + T.high;
  slab(p, rect(end, hall.u0, T.v - T.half, T.v + T.half), [], b1 - 0.001, C.floor, KIND.tile);
  slab(p, rect(end, hall.u0, T.v - T.half, T.v + T.half), [], roof, C.ceil, KIND.panel, 0.78);
  yield;
  // The two stations do not stand quite square to each other: here its walls meet the lobby.
  const into = turnInto(K, A), ends = [T.v - T.half, T.v + T.half].map((v) => [T.end + into([T.end, v])[1] - lobby.v0, v]);
  for (const from of ends) side(p, from, [hall.u0, from[1]], b1, roof, { hex: C.white, band: 0xe0115f });
  b.use(C.lamp, 0, { glow: 0.92 });
  for (let u = T.end + 1; u < hall.u0 - 2; u += 3.4) b.box(u, u + 2.2, roof - 0.05, roof - 0.01, T.v - 0.1, T.v + 0.1, 'yxXzZ');
  for (let u = T.end + 3, i = 0; u < hall.u0 - 2; u += 4.2, i++) {
    b.use(0x2a2e33, 0, { lit: LIT }).box(u - 0.58, u + 0.58, b1 + 0.75, b1 + 2.65, T.v + T.half - 0.05, T.v + T.half);
    kit.sign(p, t.ads, kit.poster(i * 3 + 1), [u, b1 + 0.8, T.v + T.half - 0.06], 0.92, 1.8, 'z');
  }
  yield;
  // Its end, where the stairs to platform 1 begin: from here on along the raised station.
  p = sheet(t, b, g, A);
  const [d0, d1] = ends.map((q) => into(q)[0]).sort((q, r) => q - r);
  slab(p, rect(lobby.u0, lobby.u1, lobby.v0, lobby.v1), [], b1, C.floor, KIND.tile);
  slab(p, rect(lobby.u0, lobby.u1, lobby.v0, lobby.v1), [], b1 + lobby.high + 0.1, C.ceil, KIND.panel, 0.78);
  lamps(p, lobby.u0, lobby.u1, lobby.v0, lobby.v1, b1 + lobby.high + 0.1, 2.3);
  side(p, [lobby.u0, lobby.v0], [lobby.u1, lobby.v0], b1, b1 + lobby.high + 0.1, { hex: C.white, gaps: [[Math.max(0.05, d0 - lobby.u0), Math.min(lobby.u1 - lobby.u0 - 0.05, d1 - lobby.u0)]] });
  side(p, [lobby.u0, lobby.v1], [lobby.u1, lobby.v1], b1, b1 + lobby.high + 0.1, { hex: C.white, band: 0xfe8e10 });
  side(p, [lobby.u1, lobby.v0], [lobby.u1, lobby.v1], b1, b1 + lobby.high + 0.1, { hex: C.white, band: 0xfe8e10 });
  yield* flight(p, { x0: lobby.u0, x1: m.s1Head, y0: b1, y1: land.y, z0: turn, z1: lobby.v1, posters: true, seed: 5 });
  yield;
  boards(t, b, g, passage, true);
  [b.move, g.move] = keep;
}

// The rooms above the ground, as a part of the raised station.
export function* above(t, b, g, passage) {
  const { K, A, m } = facts(passage), { kit } = t, { up, plaza, steps, land, lobby, turn, door } = SPOT, { L, top } = m;
  const keep = g.move;
  b.always = 0.6;
  let p = sheet(t, b, g, A);
  const v1 = m.stepsFoot, roof = plaza.y + plaza.high, into = turnInto(K, A), P = plaza;
  // The plaza: the stairs come up through its floor.
  const gone = m.upHead + (3.1 / (plaza.y - m.b1)) * Math.abs(m.upHead - SPOT.hall.u0);
  const well = [[m.upHead, up.v - up.half], [gone, up.v - up.half], [gone, up.v + up.half], [m.upHead, up.v + up.half]].map(into);
  slab(p, rect(P.u0, P.u1, P.v0, v1), [well], P.y, C.floor, KIND.tile);
  slab(p, rect(P.u0, P.u1, P.v0, v1), [], roof, C.ceil, KIND.panel, 0.78);
  lamps(p, P.u0, P.u1, P.v0, v1, roof, 3.65);
  yield;
  for (let i = 0; i < 3; i++) kit.railing(p, [well[i][0], P.y, well[i][1]], [well[i + 1][0], P.y, well[i + 1][1]], { night: 0.8 });
  const windows = [P.y + 2.9, P.y + 4.6];
  side(p, [P.u0, P.v0], [P.u0, v1], P.y, roof, { hex: C.silver, windows });
  side(p, [P.u1, P.v0], [P.u1, v1], P.y, roof, { hex: C.silver, windows });
  side(p, [P.u0, P.v0], [P.u1, P.v0], P.y, roof, { hex: C.silver, windows });
  side(p, [P.u0, v1], [P.u1, v1], P.y, roof, { hex: C.silver, gaps: [[steps.u - steps.half - P.u0, steps.u + steps.half - P.u0]] });
  yield;
  for (const v of [-20.5, -28, -35.5, -42.4]) column(p, -8.8, v, P.y, roof, 0.45, C.blue);
  // Small shops along the wall.
  for (const [v, hex] of [[-24.2, 0xb3261e], [-31.8, 0x28508c], [-39.2, 0xb3261e]]) {
    const u = P.u0 + 1.1;
    b.use(hex, KIND.paint, { lit: LIT }).box(P.u0 + 0.05, u + 0.9, P.y, P.y + 0.95, v - 1.9, v + 1.9).box(P.u0 + 0.05, u + 1.1, P.y + 2.3, P.y + 2.75, v - 2, v + 2);
    b.use(0x33383d, 0, { lit: 0.7 }).box(P.u0 + 0.05, P.u0 + 0.12, P.y + 0.95, P.y + 2.3, v - 1.9, v + 1.9, 'X');
    // Two shelves, and what stands on them.
    for (const y of [P.y + 1.06, P.y + 1.68]) {
      b.use(C.silver, KIND.steel, { lit: LIT }).box(P.u0 + 0.12, P.u0 + 0.52, y - 0.04, y, v - 1.88, v + 1.88, 'XyY');
      for (let k = 0; k < 6; k++) {
        const n = k + (y > P.y + 1.5 ? 3 : 0), q = v - 1.76 + k * 0.6;
        b.use([0xf2c417, 0xe8e2cf, 0x43a97c, 0xc8543c, 0x8fb4cf][n % 5], 0, { lit: LIT }).box(P.u0 + 0.14, P.u0 + 0.46, y, y + 0.28 + (n % 3) * 0.07, q, q + 0.34 + (n % 2) * 0.16, 'XYzZ');
      }
    }
    p.wall(u + 0.9, v - 1.9, u + 0.9, v + 1.9, P.y, P.y + 2.7);
    for (const q of [v - 1.9, v + 1.9]) p.wall(P.u0, q, u + 0.9, q, P.y, P.y + 2.7);
  }
  for (const v of [-18.4, -23, -27.6]) kit.sign(p, t.ads, kit.poster(Math.round(-v)), [P.u1 - 0.04, P.y + 0.8, v], 1, 1.9, 'x');
  yield;
  // Up to platform 2: along v.
  p = sheet(t, b, g, A, true);
  yield* flight(p, { x0: v1, x1: L.v0, y0: P.y, y1: top, z0: -steps.u - steps.half, z1: -steps.u + steps.half });
  yield;
  // Half way up to platform 1, the next stairs, and the way into its hall
  p = sheet(t, b, g, A);
  const h = land.y + land.high, u0 = land.u0, s1 = m.s1Head;
  slab(p, rect(u0, s1, land.v0, lobby.v1), [], land.y, C.floor, KIND.tile);
  slab(p, rect(u0, s1, land.v0, lobby.v1), [], h, C.ceil, KIND.panel, 0.78);
  lamps(p, u0, s1, land.v0, lobby.v1, h, 2.2);
  side(p, [u0, land.v0], [u0, lobby.v1], land.y, h, { hex: C.white, band: 0xfe8e10 });
  side(p, [u0, land.v0], [s1, land.v0], land.y, h, { hex: C.white });
  side(p, [u0, lobby.v1], [s1, lobby.v1], land.y, h, { hex: C.white });
  b.use(C.white, KIND.panel, { lit: LIT }).face([[s1, land.y + 3.1, land.v0], [s1, land.y + 3.1, lobby.v1], [s1, h, lobby.v1], [s1, h, land.v0]]);
  yield* flight(p, { x0: s1, x1: m.s2Head, y0: land.y, y1: top, z0: land.v0, z1: turn });
  yield;
  const g1 = door.u1 + 0.6, c = top + 3.1;
  slab(p, rect(m.s2Head, g1, L.v1 - 0.1, turn), [], top, C.floor, KIND.tile);
  slab(p, rect(m.s2Head, g1, L.v1 - 0.1, turn), [], c, C.ceil, KIND.panel, 0.78);
  lamps(p, m.s2Head, g1, L.v1, turn, c, 2.6);
  side(p, [m.s2Head, turn], [g1, turn], top, c, { hex: C.white, windows: [top + 1.1, top + 2.6] });
  side(p, [g1, L.v1], [g1, turn], top, c, { hex: C.white });
  // The hall ends a little before the stairs begin. Up to there in one line with its own wall, which stands
  // 6 cm further in than its edge (hallInside in stations.js).
  const line = L.v1 - 0.06;
  side(p, [m.s2Head, land.v0], [m.s2Head, line], top, c, { hex: C.white });
  side(p, [m.s2Head, line], [-L.hall.u, line], top, c, { hex: C.white });
  // Each platform has a hall of its own: a wall between them.
  const y1 = A.y - 2.05;
  side(p, [-L.hall.u + 0.1, 0], [L.hall.u - 0.1, 0], top, y1, { band: 0xfe8e10 });
  for (const u of [-18, -10.5, -3.5, 3.5, 10.5, 18]) for (const k of [-1, 1]) kit.sign(p, t.ads, kit.poster(Math.round(u * 2) + 40 + k), [u, top + 0.7, k * 0.04], 0.95, 1.85, k > 0 ? 'Z' : 'z');
  yield;
  boards(t, b, g, passage, false);
  g.move = keep;
}

// What is seen of it from the street.
export function* shell(b, s, passage, ground) {
  const { A, m } = facts(passage), { plaza: P, land, lobby, turn, steps, door } = SPOT, { L, top } = m;
  const y = (h) => h - A.y, dry = { night: 0.25 };
  const low = (u0, u1, v0, v1) => Math.min(...[[u0, v0], [u1, v0], [u0, v1], [u1, v1], [(u0 + u1) / 2, (v0 + v1) / 2]].map(([u, v]) => ground.at(...toWorld(A, u, v)))) - 0.5;
  // The plaza: silver panels, a strip of windows below the roof, blue columns.
  const [u0, u1, v0, v1] = [P.u0 - 0.3, P.u1 + 0.3, P.v0 - 0.3, m.stepsFoot + 0.25], g = low(u0, u1, v0, v1);
  const roof = P.y + P.high + 0.1;
  b.use(C.stone, KIND.concrete, dry).box(u0, u1, y(g), y(P.y + 0.1), v0, v1, 'xXzZ');
  b.use(C.silver, KIND.panel, dry).box(u0, u1, y(P.y + 0.1), y(P.y + 2.9), v0, v1, 'xXz').box(u0, u1, y(P.y + 4.6), y(roof), v0, v1, 'xXzZ');
  const w = steps.half + 0.2, w0 = steps.u - w, w1 = steps.u + w; // the closed stairs to the hall begin in this side
  for (const [c0, c1] of [[u0, w0], [w1, u1]]) b.box(c0, c1, y(P.y + 0.1), y(P.y + 3.3), v1 - 0.3, v1, 'Z');
  b.box(u0, u1, y(P.y + 3.3), y(P.y + 4.6), v1 - 0.3, v1, 'Z');
  b.use(C.roof, KIND.ribs, { night: 0.06 }).box(u0 - 0.7, u1 + 0.7, y(roof), y(roof + 0.3), v0 - 0.7, v1 + 0.2, 'xXyYzZ');
  yield;
  b.use(C.blue, KIND.paint, { night: 0.3 });
  for (let v = v0 + 0.8; v < v1; v += 5.55) for (const [u, k] of [[u0, -1], [u1, 1]]) b.tube([u + k * 0.28, y(ground.at(...toWorld(A, u, v)) - 0.4), v], [u + k * 0.28, y(roof), v], 0.26, 0.26, 12, false);
  yield;
  // The closed stairs from there to the hall
  const zig = (u, k, a, c, lift0, lift1) => {
    const f = [[u, y(a[1] + lift0), a[0]], [u, y(c[1] + lift0), c[0]], [u, y(c[1] + lift1), c[0]], [u, y(a[1] + lift1), a[0]]];
    b.face(k > 0 ? f.reverse() : f);
  };
  const foot = [v1 - 0.3, P.y], head = [L.v0, top];
  b.use(C.silver, KIND.panel, dry);
  for (const k of [-1, 1]) zig(steps.u + k * w, k, foot, head, -0.5, 3.3);
  b.use(C.stone, KIND.concrete, dry).face([[w0, y(foot[1] - 0.5), foot[0]], [w1, y(foot[1] - 0.5), foot[0]], [w1, y(head[1] - 0.5), head[0]], [w0, y(head[1] - 0.5), head[0]]]);
  b.use(C.roof, KIND.ribs).face([[w0, y(foot[1] + 3.3), foot[0]], [w0, y(head[1] + 3.3), head[0]], [w1, y(head[1] + 3.3), head[0]], [w1, y(foot[1] + 3.3), foot[0]]]);
  yield;
  // The house over the stairs to platform 1: low above the first ones, then up along the station.
  const a0 = land.u0 - 0.25, a1 = SPOT.shell, b0 = L.v1 + 0.1, b1 = lobby.v1 + 0.25, mid = turn + 0.15, h0 = land.y + land.high + 0.25, h1 = top + 3.4, base = low(a0, a1, b0, b1);
  b.use(C.silver, KIND.panel, dry).box(a0, a1, y(base), y(h0), mid, b1, 'xZ').box(a1 - 1, a1, y(base), y(h0), turn - 0.12, mid, 'zY');
  // Its end reaches down to the ceiling of the stairs, not into them.
  b.box(a0, a1, y(Math.min(m.b1 + (lobby.u0 - a1) / RUN + 3.1, low(a1, a1, turn, b1) + 0.47)), y(h0), turn - 0.12, b1, 'X');
  b.use(C.roof, KIND.ribs).box(a0 - 0.3, a1 + 0.3, y(h0), y(h0 + 0.2), mid, b1 + 0.4, 'xXyYZ');
  // The second stairs stand on the ground up to here; behind it people walk below them.
  const e = door.u1 + 0.85, ub = a1 - 1, under = (u) => land.y + (u - m.s1Head) / RUN - 0.5, x0 = m.s2Head;
  const line = [[a0, h0 + 0.2], [m.s1Head, h0 + 0.2], [x0, h1], [e, h1]];
  const front = [[a0, base], [ub, base], [ub, under(ub)], [x0, top - 0.45], [x0, h1], line[1], line[0]];
  const back = [[m.s1Head, h0], [a1, h0], [a1, under(a1)], [x0, top - 0.45], [x0, h1], line[1]];
  b.use(C.silver, KIND.panel, dry);
  for (const [v, k, wall] of [[b0, -1, front], [mid, 1, back]]) {
    const cut = earcut(wall.flat());
    for (let i = 0; i < cut.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((n) => wall[cut[i + n]]), area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
      const f = [p, q, r].map(([u, h]) => [u, y(h), v]);
      b.face(area > 0 === k > 0 ? f : f.reverse());
    }
  }
  // The windows of the way into the hall are left open.
  b.box(x0, e, y(top - 0.45), y(top + 1.1), mid - 0.05, mid, 'Z').box(x0, e, y(top + 2.6), y(h1), mid - 0.05, mid, 'Z');
  // So is the door on the side of the hall.
  for (const [p, q, lo] of [[x0, door.u0, top - 0.45], [door.u0, door.u1, top + 2.55], [door.u1, e, top - 0.45]]) b.box(p, q, y(lo), y(h1), b0, b0 + 0.05, 'z');
  b.box(a0, a0 + 0.1, y(base), y(h0 + 0.2), b0, mid, 'x').box(e - 0.1, e, y(top - 0.45), y(h1), b0, mid, 'X').box(ub - 0.1, ub, y(base), y(under(ub)), b0, mid, 'X');
  b.use(C.stone, KIND.concrete, dry).face([[ub, y(under(ub)), b0], [x0, y(top - 0.45), b0], [x0, y(top - 0.45), mid], [ub, y(under(ub)), mid]]);
  b.box(x0, e, y(top - 0.45), y(top - 0.05), b0, mid, 'y');
  b.use(C.roof, KIND.ribs);
  for (let i = 1; i < line.length; i++) {
    const [[p0, q0], [p1, q1]] = [line[i - 1], line[i]];
    b.face([[p0, y(q0), mid + 0.3], [p1, y(q1), mid + 0.3], [p1, y(q1), b0], [p0, y(q0), b0]]);
    b.face([[p1, y(q1 - 0.15), mid + 0.3], [p0, y(q0 - 0.15), mid + 0.3], [p0, y(q0 - 0.15), b0], [p1, y(q1 - 0.15), b0]]);
    b.face([[p0, y(q0 - 0.15), mid + 0.3], [p1, y(q1 - 0.15), mid + 0.3], [p1, y(q1), mid + 0.3], [p0, y(q0), mid + 0.3]]);
  }
}

// Walls that people in the street bump into, with heights in the world. They are as high as the rooms: whoever gets
// over them, with a jump or from higher ground, stands between two walls, and the inner one pushes them in.
export function outline(t, passage) {
  const { A, m } = facts(passage), { plaza: P, land, lobby, turn, steps } = SPOT, { L, b1 } = m;
  const p = sheet(t, { move: null }, { move: null }, A), below = 33; // the street is higher everywhere, the stairs to the plaza are not
  const line = (pts, lo, hi) => { for (let i = 1; i < pts.length; i++) p.wall(...pts[i - 1], ...pts[i], lo, hi); };
  const u0 = P.u0 - 0.3, u1 = P.u1 + 0.3, v0 = P.v0 - 0.3, v1 = m.stepsFoot + 0.25, w0 = steps.u - steps.half - 0.2, w1 = steps.u + steps.half + 0.2;
  line([[w0, v1], [u0, v1], [u0, v0], [u1, v0], [u1, v1], [w1, v1]], below, P.y + P.high);
  line([[w0, v1], [w1, v1]], below, P.y - 0.1); // below the steps up to platform 2
  const a = land.u0 - 0.25, c = SPOT.shell, z = lobby.v1 + 0.25;
  line([[c, z], [a, z], [a, L.v1 + 0.1], [c - 1, L.v1 + 0.1], [c - 1, turn - 0.12], [c, turn - 0.12]], 33.2, land.y + 2.2);
  line([[c, turn - 0.12], [c, z]], b1 + (lobby.u0 - c) / RUN + 3.2, land.y + 2.2); // above the stairs that come out here
}
