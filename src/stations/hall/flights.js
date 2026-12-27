// Escalators and stairs that somebody walks on from one floor to another, without a dark moment in between: from the platforms
// up to the ticket hall, and from there towards the street. Nothing here needs three.js.
//
// A flight is { foot, top, y0, y1 }: the two ends of its slope as [along the platform, across it], and the heights of the floors
// there, in metres above the rails the station counts from. On it s is so many metres from its foot, q so many to the right of
// whoever goes up. t is what a file of a station gets in its hall, see ../README.md.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { GLASS, LAMP, board, standing } from '../parts.js';

const LIT = 0.84;
const TREAD = 0.4; // one step of an escalator, from front to back
const BEND = 0.7; // before and after both ends of its slope it bends so far
const BODY = 1; // how deep escalators reach below their steps, if a station does not say
const SLAB = 0.35; // and stairs
const HEAD = 2.2; // so much room somebody needs over their feet
export const INNER = 0.5; // half the width of the steps
const RAIL = 0.6; // from their middle to the handrail
export const DECK = 0.17; // the steel beside the steps lies so high above them
const TOP = 0.93; // and the handrail
const ROUND = 0.43; // the round ends of the handrails
const BRIGHT = 0xb9bec2, STEEL = 0x979da2, MIRROR = 0x55595e, RUBBER = 0x131416, BLACK = 0x1c1e21, EDGE = 0xdca11a;

// Where a flight lies: at(s) is the height people walk at, place(s, q) where that is. bends: where its slope changes.
// Stairs have `steps`, in so many `flights` with landings between them that are `rest` long, or a list says how many steps each flight has.
export function lay({ foot, top, y0, y1, steps, flights = 1, rest = 0, comb = 1.9 }) {
  const long = Math.hypot(top[0] - foot[0], top[1] - foot[1]), dir = [(top[0] - foot[0]) / long, (top[1] - foot[1]) / long];
  const place = (s, q = 0) => [foot[0] + dir[0] * s - dir[1] * q, foot[1] + dir[1] * s + dir[0] * q];
  const ramps = [];
  let deep = 0;
  if (steps) {
    // One walks along the middle of the steps: half a step before the first one it begins to rise.
    const list = Array.isArray(flights) ? flights : Array.from({ length: flights }, (_, i) => Math.round(((i + 1) * steps) / flights) - Math.round((i * steps) / flights));
    deep = (long - (list.length - 1) * rest) / (steps - list.length);
    let s = 0, done = 0;
    for (const n of list) {
      const end = s + (n - 1) * deep, y = (k) => y0 + ((y1 - y0) * k) / steps;
      ramps.push({ a: s - deep / 2, b: end + deep / 2, y0: y(done), y1: y(done + n), first: s, n });
      done += n;
      s = end + rest;
    }
  } else ramps.push({ a: 0, b: long, y0, y1 });
  const soft = steps ? 0 : BEND;
  const at = (s) => {
    let y = y0;
    for (const r of ramps) {
      if (s <= r.a - soft) return y;
      const k = (r.y1 - r.y0) / (r.b - r.a);
      if (s < r.a + soft) return r.y0 + (k * (s - r.a + soft) ** 2) / (4 * soft);
      if (s <= r.b - soft) return r.y0 + k * (s - r.a);
      if (s < r.b + soft) return r.y1 - (k * (r.b + soft - s) ** 2) / (4 * soft);
      y = r.y1;
    }
    return y;
  };
  const bends = ramps.flatMap(({ a, b }) => (soft ? [a, b].flatMap((s) => [-1, -0.4, 0.2, 1].map((k) => s + k * soft)) : [a, b]));
  return { long, dir, place, at, bends, ramps, deep, y0, y1, flat: steps ? 0 : comb };
}

// Where a strip along a flight is cut: at its bends, at the places given, and not longer than `most`.
function cuts(f, from, to, most, ...more) {
  const marks = [...new Set([from, to, ...[...f.bends, ...more].filter((s) => s > from + 0.01 && s < to - 0.01)])].sort((a, b) => a - b), out = [from];
  for (let i = 1; i < marks.length; i++) {
    const n = Math.max(1, Math.ceil((marks[i] - marks[i - 1]) / most - 1e-6));
    for (let k = 1; k <= n; k++) out.push(marks[i - 1] + ((marks[i] - marks[i - 1]) * k) / n);
  }
  return out;
}

// A strip along a flight between two lines that looks towards `to`. A line is [height, q]; the height counts from the steps, or it is a function of s.
function strip(b, f, ss, [h0, q0], [h1, q1], to) {
  const y = (h, s) => (typeof h === 'function' ? h(s) : f.at(s) + h);
  for (let i = 1; i < ss.length; i++) {
    const s = ss[i - 1], e = ss[i];
    flat(b, [[s, y(h0, s), q0], [e, y(h0, e), q0], [e, y(h1, e), q1], [s, y(h1, s), q1]], to);
  }
}

// From where on a flight that is `body` thick leaves so much room over the floor at y.
function under(f, body, room, y = f.y0) {
  for (let s = 0; s < f.long; s += 0.05) if (f.at(s) - body - y >= room) return s;
  return f.long;
}

// Often a wall or another flight stands right beside a flight. Its sides stay so far behind its edge: in one place with them they would flicker.
const SHY = 0.008;

// The outer side of a flight that is `body` thick and reaches to `edge`: its lower edge lies on the floor until one sees below the flight, and rises with it from there.
function outside(b, f, from, to, most, high, body, edge) {
  const q = edge - Math.sign(edge) * SHY, leaves = under(f, body, 0.02), look = [0, 0, Math.sign(q)];
  strip(b, f, cuts(f, from, leaves, most), [high, q], [() => f.y0, q], look);
  strip(b, f, cuts(f, leaves, to, most), [high, q], [(s) => Math.max(f.y0, f.at(s) - body), q], look);
}

// What holds people on it, at q: a wall that rises with it in short pieces. It ends a little farther out, so that whoever comes right
// at it gets past. low: it reaches down to there.
function side(o, f, from, to, q, low = Infinity) {
  const ss = cuts(f, from, to, 0.7), k = Math.sign(q);
  for (let i = 1; i < ss.length; i++) {
    const [s, e] = [ss[i - 1], ss[i]], [a, c] = [f.at(s), f.at(e)];
    o.wall(s, q + (i === 1 ? k * 0.08 : 0), e, q + (i === ss.length - 1 ? k * 0.08 : 0), Math.min(a, c, low) - 0.3, Math.max(a, c) + 0.95);
  }
}

// What people walk on.
const walkable = (t, f, from, to, half) => {
  const ss = cuts(f, from, to, Infinity);
  for (let i = 1; i < ss.length; i++) t.floor([[ss[i - 1], -half], [ss[i], -half], [ss[i], half], [ss[i - 1], half]].map(([s, q]) => { const [u, v] = f.place(s, q); return [u, f.at(s), v]; }));
};

// The closed space between a flight and the floor at y below it, where nobody can stand: panels at both sides and at the end. first: from
// there on people bump into its sides. seen: whether anybody sees it, or it is only in the way.
function closed(o, b, f, half, body, color, first, seen, y = f.y0) {
  const from = under(f, body, 0.02, y), to = under(f, body, HEAD, y), ss = cuts(f, from, to, 2.4);
  for (const k of [-1, 1]) side(o, f, first, to, k * half, y);
  if (!seen) return;
  b.use(color, KIND.panel, { lit: LIT });
  for (const k of [-1, 1]) strip(b, f, ss, [() => y, k * (half - SHY)], [-body, k * (half - SHY)], [0, 0, k]);
  flat(b, [[to, y, -half], [to, y, half], [to, f.at(to) - body, half], [to, f.at(to) - body, -half]], [1, 0, 0]);
  o.wall(to, -half, to, half, y - 0.3, y + HEAD);
}

const along = (t, f, make) => standing(t, ...[f.place(0)[0], 0, f.place(0)[1]], Math.atan2(f.dir[1], f.dir[0]), make);

// ---------- escalators ----------

// wide: with its steel sides. comb, rail, plate: metres from the end of the slope to the end of the steps, of the handrail and of the
// steel plate in the floor. glass: glass sides, or steel ones. runs: 'up' or 'down'. belly: the colour of what one sees from below.
// through: the heights of the floors it passes on its way. shut: panels below it where nobody can stand, false where nobody sees them. bare: the
// station draws itself what one sees of it from beside and from below. body: how deep that reaches below the steps. notes: two boards on its
// sides, [careful, stand on the left].
export function* escalator(t, flight) {
  const { wide = 1.7, comb = 1.9, rail = 2.75, plate = 4, glass = true, belly = 0x5b1d21, through = [], bare = false, shut = !bare, body = BODY, notes = null, above = true, runs = 'up' } = flight;
  const f = lay({ ...flight, steps: 0 }), half = wide / 2, { long, at, y0, y1 } = f, { plain } = t, E = rail - ROUND, from = -rail + 0.12, to = long + rail - 0.12;
  walkable(t, f, -comb, long + comb + 0.3, 0.7);
  const list = levels(f, comb);
  for (let i = 0; i < list.length; i += 24) {
    along(t, f, (o) => steps(o.b, list, i, Math.min(i + 24, list.length), plain));
    yield;
  }
  along(t, f, (o) => {
    const { b, g } = o;
    for (const k of [-1, 1]) {
      if (!plain) glow(b, f, k);
      b.use(MIRROR, KIND.steel, { lit: LIT });
      strip(b, f, cuts(f, -comb, long + comb, 8), [-0.14, k * INNER], [DECK, k * INNER], [0, 0, -k]);
      const deck = glass ? DECK : TOP - 0.05;
      if (glass) {
        g.use(GLASS, KIND.glass, { glow: 0.03, lit: LIT });
        const panes = cuts(f, -E, long + E, 2.4);
        for (let i = 1; i < panes.length; i++) {
          const [s, e] = [panes[i - 1], panes[i]];
          g.face([[s, at(s) + DECK, k * RAIL], [e, at(e) + DECK, k * RAIL], [e, at(e) + TOP, k * RAIL], [s, at(s) + TOP, k * RAIL]]);
        }
        for (const [s, y, d] of [[-E, y0, -1], [long + E, y1, 1]]) g.face(arc(s, y + TOP - ROUND, ROUND, d, plain ? 4 : 8).map(([x, h]) => [x, h, k * RAIL]));
      } else strip(b, f, cuts(f, -E, long + E, 2.4), [DECK, k * (INNER + 0.02)], [TOP, k * RAIL], [0, 0.2, -k]);
      // The steel beside the handrail, and the side one sees from outside, down to the floor or to its belly.
      b.use(BRIGHT, KIND.steel, { lit: LIT });
      const inner = glass ? INNER : RAIL, [a, c] = glass ? [from, to] : [-E, long + E];
      if (!bare) strip(b, f, cuts(f, a, c, 2.4), [deck, k * inner], [deck, k * half], UP);
      b.use(STEEL, KIND.steel, { lit: LIT });
      if (!bare) outside(b, f, a, c, 2.4, deck, body, k * half);
      if (glass) for (const [s, y, d] of [[from, y0, -1], [to, y1, 1]]) flat(b, [[s, y, k * INNER], [s, y, k * half], [s, y + DECK, k * half], [s, y + DECK, k * INNER]], [d, 0, 0]);
      else for (const [s, y, d] of [[-E, y0, -1], [long + E, y1, 1]]) round(b, s, y, d, k, half, plain);
      handrail(b, f, E, k, plain, glass);
      if (glass && !plain) for (const [s, y] of [[-E, y0], [long + E, y1]]) hub(b, s, y + TOP - ROUND, k * RAIL);
    }
  });
  yield;
  along(t, f, (o) => {
    const { b } = o, a = under(f, body, 0.02);
    b.use(belly, KIND.panel, { lit: 0.6 });
    if (!bare) strip(b, f, cuts(f, a, long + comb, 2.4), [-body, -half], [-body, half], DOWN);
    for (const y of [y0, ...through]) closed(o, b, f, half, body, belly, y === y0 ? -rail : under(f, 0, -0.1, y), shut, y);
    for (const [s, d, y] of [[-comb, -1, y0], [long + comb, 1, y1]]) {
      const e = s + d * 0.12, q = half - 0.06;
      b.use(EDGE, KIND.ribs, { lit: LIT }).box(s, e, y, y + 0.012, -INNER, INNER, 'Y');
      b.use(0xc9cccd, KIND.steel, { lit: LIT });
      for (const [p, r] of plain ? [[0, 1]] : [[0, 0.49], [0.51, 1]]) b.box(e + (s + d * (plate - comb) - e) * p, e + (s + d * (plate - comb) - e) * r, y, y + 0.012, -q, q, 'Y');
    }
    if (notes) notices(o, f, E, notes, glass, above);
    if (!glass) arrows(b, f, E, runs);
    // Its sides from inside, and from outside where somebody can stand beside it.
    for (const k of [-1, 1]) {
      side(o, f, -rail, long + rail, k * (RAIL + 0.02));
      side(o, f, long + comb - 0.4, long + rail, k * half);
      for (const [s, y] of [[-rail, y0], [long + rail, y1]]) o.wall(s, k * (RAIL + 0.1), s, k * (half + 0.08), y - 0.3, y + 0.95);
    }
  });
}

// The steps of an escalator, [from, to, height]: level ones at both ends, and between them one above the other.
function levels(f, comb) {
  const n = Math.max(1, Math.round(f.long / TREAD)), d = f.long / n, more = Math.ceil(comb / d), list = [];
  for (let i = -more; i < n + more; i++) {
    const a = Math.max(-comb, i * d), c = Math.min(f.long + comb, (i + 1) * d);
    if (c - a > 0.01) list.push([a, c, f.at((i + 0.5) * d) + 0.006]); // over the floor below the level ones, or both would flicker
  }
  return list;
}

// Draws the steps number i to n. A yellow line runs along the back and both sides of each.
function steps(b, list, i, n, plain) {
  const line = plain ? 0 : 0.045;
  b.use(BLACK, KIND.ribs, { lit: LIT });
  for (let k = i; k < n; k++) {
    const [a, c, y] = list[k], last = k ? list[k - 1][2] : y;
    b.face([[a, y, INNER - line], [c - line, y, INNER - line], [c - line, y, line - INNER], [a, y, line - INNER]]);
    if (y - last > 0.002) b.face([[a, last, -INNER], [a, last, INNER], [a, y, INNER], [a, y, -INNER]]);
  }
  if (plain) return;
  b.use(EDGE, KIND.paint, { lit: 0.7 });
  for (const [a, c, y] of list.slice(i, n)) {
    b.face([[c - line, y, INNER], [c, y, INNER], [c, y, -INNER], [c - line, y, -INNER]]);
    for (const k of [-1, 1]) flat(b, [[a, y, k * INNER], [c - line, y, k * INNER], [c - line, y, k * (INNER - line)], [a, y, k * (INNER - line)]], UP);
  }
}

// Half a circle that bulges towards d along the flight, from its lowest point to its highest. from: or from higher up, an angle.
const arc = (s, y, r, d, n, from = -Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((Math.PI / 2 - from) * i) / n; return [s + d * r * Math.cos(a), y + r * Math.sin(a)]; });

// The black handrail: round the lower end, up, and round the upper end. glass: it runs on a steel rail that sits on the glass, and at both ends it
// dives into the steel beside the steps, so steeply that no thin end lies on the steel. On steel sides it goes round the whole end.
function handrail(b, f, E, k, plain, glass) {
  const n = plain ? 3 : 7, h = 0.055, w = 0.05, mid = TOP - ROUND, q = k * RAIL;
  const end = (s, y, d) => (!glass ? arc(s, y + mid, ROUND, d, n) : plain ? arc(s, y + mid, ROUND, d, n, -1.05) : [[s + d * 0.255, y + 0.115], ...arc(s, y + mid, ROUND, d, n - 1, -0.61)]);
  const line = [...end(-E, f.y0, -1), ...f.bends.map((s) => [s, f.at(s) + TOP]), ...end(f.long + E, f.y1, 1).reverse()];
  const way = (i) => { const [p, r] = [line[Math.max(0, i)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1; return [-(r[1] - p[1]) / l, (r[0] - p[0]) / l]; };
  // At every point it looks half way between the two pieces that meet there.
  const off = (h) => line.map(([s, y], i) => {
    const a = way(Math.max(0, i - 1)), c = way(Math.min(line.length - 2, i)), m = [a[0] + c[0], a[1] + c[1]], l = Math.hypot(...m) || 1;
    return [s + (m[0] / l) * h, y + (m[1] / l) * h];
  }), outer = off(h);
  b.use(RUBBER, KIND.paint, { lit: LIT });
  for (let i = 1; i < line.length; i++) {
    const [p, r, P, R] = [line[i - 1], line[i], outer[i - 1], outer[i]], out = way(i - 1);
    flat(b, [[...P, q - w], [...R, q - w], [...R, q + w], [...P, q + w]], [out[0], out[1], 0]);
    for (const e of [-1, 1]) flat(b, [[...p, q + e * w], [...r, q + e * w], [...R, q + e * w], [...P, q + e * w]], [0, 0, e]);
  }
  if (!glass || plain) return;
  const inner = off(-0.065), v = w - 0.008;
  b.use(STEEL, KIND.steel, { lit: LIT });
  for (let i = 1; i < line.length; i++) {
    const [p, r, P, R] = [line[i - 1], line[i], inner[i - 1], inner[i]], out = way(i - 1);
    flat(b, [[...P, q - v], [...R, q - v], [...R, q + v], [...P, q + v]], [-out[0], -out[1], 0]);
    for (const e of [-1, 1]) flat(b, [[...p, q + e * v], [...r, q + e * v], [...R, q + e * v], [...P, q + e * v]], [0, 0, e]);
  }
}

// The round steel end of an escalator with steel sides.
function round(b, s, y, d, k, half, plain) {
  const n = plain ? 3 : 7, y0 = y + TOP - ROUND, line = arc(s, y0, ROUND - 0.03, d, n);
  b.use(BRIGHT, KIND.steel, { lit: LIT });
  for (let i = 1; i <= n; i++) {
    const [p, r] = [line[i - 1], line[i]], m = [p[0] + r[0] - 2 * s, p[1] + r[1] - 2 * y0, 0];
    flat(b, [[...p, k * (RAIL - 0.05)], [...p, k * half], [...r, k * half], [...r, k * (RAIL - 0.05)]], m);
  }
  for (const [q, to] of [[k * (RAIL - 0.05), -k], [k * (half - SHY), k]]) flat(b, line.map((p) => [...p, q]), [0, 0, to]);
}

// A small light beside every step, right under the edge of the steel.
function glow(b, f, k) {
  const n = Math.round(f.long / TREAD), q = k * (INNER - 0.004), w = 0.016, h = 0.007;
  b.use(LAMP, 0, { glow: 0.9 });
  for (let i = 0; i < n; i++) {
    const s = f.long / 2 + (i - (n - 1) / 2) * TREAD, y = (d) => f.at(s + d) + DECK - 0.03;
    flat(b, [[s - w, y(-w) - h, q], [s + w, y(w) - h, q], [s + w, y(w) + h, q], [s - w, y(-w) + h, q]], [0, 0, -k]);
  }
}

// What holds the round end of the glass: a steel knob, a little thicker than the glass on both sides.
function hub(b, s, y, q) {
  const r = 0.045, w = 0.025, ring = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [s + r * Math.cos(a), y + r * Math.sin(a)]; });
  b.use(BRIGHT, KIND.steel, { lit: LIT });
  for (const k of [-1, 1]) flat(b, ring.map((p) => [...p, q + k * w]), [0, 0, k]);
  ring.forEach((p, i) => { const e = ring[(i + 1) % 8]; flat(b, [[...p, q - w], [...e, q - w], [...e, q + w], [...p, q + w]], [(p[0] + e[0]) / 2 - s, (p[1] + e[1]) / 2 - y, 0]); });
}

// The two notices, on the inside of both ends, or without `above` only of the lower one: to the right of whoever steps on the yellow one, to the
// left the white one. Steel sides lean outwards, and the notices with them.
function notices(o, f, E, [careful, left], glass, above) {
  const paste = (name, s, y, k, w, h) => {
    const side = (up) => k * (glass ? RAIL - 0.03 : INNER + 0.005 + ((RAIL - INNER - 0.02) * (up - DECK)) / (TOP - DECK)), a = s - (k * w) / 2, c = s + (k * w) / 2, base = y < (f.y0 + f.y1) / 2 ? f.y0 : f.y1, [q, r] = [side(y - base), side(y + h - base)];
    if (!name) return;
    board(o, name, [[c, y, q], [a, y, q], [a, y + h, r], [c, y + h, r]]);
    if (!glass) return;
    // From outside one sees its back through the glass.
    o.b.use(0xd9dad6, KIND.paint, { lit: LIT });
    flat(o.b, [[a, y], [c, y], [c, y + h], [a, y + h]].map((p) => [...p, q + k * 0.004]), [0, 0, k]);
  };
  for (const [s, y, k] of [[-E + 0.35, f.y0, 1], [f.long + E - 0.35, f.y1, -1]].slice(0, above ? 2 : 1)) {
    paste(careful, s, y + 0.24, k, 0.44, 0.6);
    paste(left, s, y + 0.38, -k, 0.52, 0.32);
  }
}

// A round light at each end: green where one may step on, red at the other end.
function arrows(b, f, E, runs) {
  for (const [s, y, d, on] of [[-E, f.y0, -1, runs === 'up'], [f.long + E, f.y1, 1, runs !== 'up']]) {
    const x = s + d * (ROUND - 0.02), q = -d * -1 * (RAIL + 0.13), ring = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [x + d * 0.012, y + TOP - ROUND + 0.05 * Math.sin(a), q + 0.05 * Math.cos(a)]; });
    b.use(on ? 0x1fd06a : 0xe0342b, 0, { glow: 0.9 });
    flat(b, ring, [d, 0, 0]);
  }
}

// ---------- stairs ----------

// wide: from side to side. steps: how many, in so many `flights` with landings of `rest` metres. rails: a handrail to the left, to the right.
// tread, front, line, body: the colours of the steps, of their fronts, of the line at their edge and of their sides. nose: that of a thin line at the
// top of every front, if there is one: who comes up sees nothing else of the edges. shut: as above.
export function* stairs(t, flight) {
  const { wide, rails = [true, true], tread = 0xa9a7a2, front = 0x5d5b58, line = 0xe6e3da, body = 0xb4b8bb, nose = null, bar = BRIGHT, shut = true } = flight;
  const f = lay(flight), half = wide / 2, { plain } = t, from = -f.deep / 2, to = f.long + f.deep / 2;
  walkable(t, f, from, to, half + 0.05);
  const edge = plain ? 0 : 0.05, r = (f.y1 - f.y0) / flight.steps, treads = [];
  f.ramps.forEach((p, i) => {
    for (let k = 0; k < p.n; k++) {
      const s = p.first + k * f.deep, y = p.y0 + (k + 1) * r, next = f.ramps[i + 1];
      treads.push([s, k < p.n - 1 ? s + f.deep : next ? next.first : s, y]);
    }
  });
  for (let i = 0; i < treads.length; i += 24) {
    const some = treads.slice(i, i + 24);
    along(t, f, ({ b }) => {
      b.use(tread, KIND.stone, { lit: LIT });
      for (const [s, e, y] of some) if (e > s) b.box(s + edge, e, y, y, -half, half, 'Y');
      b.use(front, KIND.stone, { lit: LIT });
      for (const q of some) { const [s, , y] = q, x = q === treads.at(-1) ? s - 0.005 : s; b.face([[x, y - r, -half], [x, y - r, half], [s, y, half], [s, y, -half]]); } // the last one before the edge of the floor, and up to it
      if (nose !== null) { b.use(nose, KIND.paint, { lit: LIT }); for (const [s, , y] of some) b.face([[s - 0.004, y - 0.028, -half], [s - 0.004, y - 0.028, half], [s - 0.004, y, half], [s - 0.004, y, -half]]); }
      if (!edge) return;
      b.use(line, KIND.paint, { lit: LIT });
      for (const [s, e, y] of some) if (e > s) b.box(s, s + edge, y, y, -half, half, 'Y');
    });
    yield;
  }
  along(t, f, (o) => {
    const { b } = o, ss = cuts(f, from, to, 6);
    b.use(body, KIND.steel, { lit: LIT });
    for (const k of [-1, 1]) {
      outside(b, f, from, to, 6, 0.14, SLAB, k * half);
      strip(b, f, ss, [0.14, k * (half - 0.04)], [-0.2, k * (half - 0.04)], [0, 0, -k]);
      strip(b, f, ss, [0.14, k * (half - 0.04)], [0.14, k * half], UP);
      for (const [s, d, y] of [[from, -1, f.y0], [to, 1, f.y1]]) flat(b, [[s, y, k * (half - 0.04)], [s, y, k * half], [s, y + 0.14, k * half], [s, y + 0.14, k * (half - 0.04)]], [d, 0, 0]); // its ends
    }
    b.use(body, KIND.panel, { lit: 0.6 });
    strip(b, f, cuts(f, under(f, SLAB, 0.02), to, 6), [-SLAB, -half], [-SLAB, half], DOWN);
    closed(o, b, f, half, SLAB, body, from - 0.1, shut);
    for (const [i, k] of [[0, -1], [1, 1]]) {
      side(o, f, from - 0.1, to + 0.1, k * (half - 0.03));
      if (rails[i]) bars(b, f, from - 0.25, to + 0.25, k * (half - 0.09), plain, bar);
    }
  });
  yield;
}

// Two steel bars on posts, as handrails beside stairs. Each post stands in the middle of a step: in the plane of its front it would flicker.
export function bars(b, f, from, to, q, plain, color = BRIGHT) {
  const ss = cuts(f, from, to, Infinity);
  b.use(color, KIND.steel, { lit: LIT });
  for (const h of [0.62, 0.93]) for (let i = 1; i < ss.length; i++) b.beam([ss[i - 1], f.at(ss[i - 1]) + h, q], [ss[i], f.at(ss[i]) + h, q], 0.05);
  const n = Math.max(1, Math.round((to - from) / (plain ? 3 : 1.5)));
  for (let i = 0; i <= n; i++) {
    const p = from + 0.03 + ((to - from - 0.06) * i) / n, on = f.ramps.find((r) => p > r.first - 0.03 && p < r.first + (r.n - 1) * f.deep + 0.03);
    const s = on ? on.first + (Math.floor((p - on.first) / f.deep) + 0.5) * f.deep : p, y = f.at(s);
    b.box(s - 0.022, s + 0.022, y - 0.05, y + 0.93, q - 0.022, q + 0.022, 'xXzZ');
  }
}
