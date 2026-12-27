// How a way on foot looks that plan.js has put together: its passage, piece by piece, below and above the ground. The ticket hall
// at its lower end is drawn by src/stations/hall.js, the raised hall by stations.js, the stairs at Masjid Jamek by jamekrooms.js.
// What a place wants differently is in its own file as `walk`, see src/stations/README.md:
//   legs: for each piece, by its id: { floor, wall, ceiling, band, windows: [from, to], only, posters, posts: [u], high, inside, shell }
//     windows: metres above the floor or the steps, only above the ground. only: on one side of a level piece, 1 to the right of people
//     who walk along it, -1 to their left. posts: where columns carry it, none if it is empty
//     *inside(t, leg, { from, to }): what else stands there. Stairs out of the ground are drawn in two parts: from and to are heights
//     *room(t, leg): draws the whole inside of a level piece, with walls for people (t.wall) and what closes it where the next one is narrower
//     *shell(t, leg, ground): draws its outside, t.usual() the usual one. outline: false if it brings its own walls for the street, too
//   In both, t is good for all pieces of src/stations/parts.js, along the piece and across it, with the boards of the station's file.

import { RUN, toWorld } from '../../../shared/station.js';
import { ownOf } from '../../stations/index.js';
import { gates, sides } from '../../stations/parts.js';
import { KIND } from '../../world/build.js';
import { C, LIT, boards, flight, piers, sheet, side, slab } from './draw.js';

const WALL = 0.14; // how thick its walls are
const SLAB = 0.45; // and its floor
const HEAD = 2.6; // so high people can walk below something
const KERB = 1.1; // the low wall where stairs come up out of the ground
// Only what looks away from the sun throws a shadow, and the shadows of sky.js are good to 0.28 m. The underside of these roofs lies 0.15 m over the
// ceiling: the sun would shine in below it. So another one lies in the roof, so high over the first. Nobody sees it.
const SHADE = 0.18;

const deep = (leg) => leg.deep && leg.top === undefined;
// The looks of its pieces, from the files of all its stations
const looks = (passage) => ({ legs: Object.assign({}, ...passage.stations.map((st) => ownOf(st)?.file.walk?.legs)) });
// The pieces that lead to a raised station, and those of every way
const legsTo = (passage, st) => passage.plan.ways.find((way) => way.st === st)?.legs ?? [];
const look = (own, leg) => ({ floor: C.floor, wall: C.white, ceiling: C.ceil, ...(deep(leg) ? {} : { windows: [1, 2.5] }), ...own.legs?.[leg.id] });
const height = ({ y, y2, long }, u) => y + ((y2 - y) * u) / long;
const panesOf = ({ windows, only = 0 }, side) => (only && side !== only ? null : windows ?? null); // the windows on one side of a level piece

// The two ends of a level piece at v: at a bend one side is longer.
const ends = ({ start, end, long }, v) => [v * start, long + v * end];
const ring = (leg, half = leg.half) => {
  const [a, c] = [ends(leg, -half), ends(leg, half)];
  return [[a[0], -half], [a[1], -half], [c[1], half], [c[0], half]];
};

// Where along them stairs have windows: from where to where these lie above the ground on both sides.
function light(leg, { windows }, ground) {
  if (!windows || !ground) return null;
  let from = Infinity, to = -Infinity;
  for (let u = 0.6; u <= leg.long - 0.6; u += 0.1) {
    if ([-1, 1].every((s) => height(leg, u) + windows[0] - 0.4 > ground.at(...toWorld(leg.frame, u, s * (leg.half + 0.4))))) [from, to] = [Math.min(from, u), Math.max(to, u)];
  }
  return to - from > 1.5 ? { from, to, windows } : null;
}

// ---------- the inside ----------

function* room(t, leg, own) {
  const { half, long, y, high } = leg, q = look(own, leg);
  slab(t, ring(leg), [], y, q.floor, KIND.tile);
  slab(t, ring(leg), [], y + high, q.ceiling, KIND.panel, 0.78);
  yield;
  for (const s of [-1, 1]) {
    const [a, c] = ends(leg, s * half);
    side(t, [a, s * half], [c, s * half], y, y + high, { hex: q.wall, band: q.band ?? null, windows: panesOf(q, s)?.map((h) => y + h) ?? null });
  }
  t.b.use(C.lamp, 0, { glow: 0.92 });
  for (let u = 1; u < long - 1.5; u += 3.4) t.b.box(u, Math.min(long - 0.6, u + 2.2), y + high - 0.05, y + high - 0.01, -0.1, 0.1, 'yxXzZ');
  if (!q.posters) return;
  yield;
  for (let u = 3, i = 0; u < long - 2; u += 4.6, i++) {
    for (const s of [-1, 1]) t.kit.sign(t, t.ads, t.kit.poster(i * 3 + s + 1), [u, y + 0.8, s * (half - 0.04)], 0.92, 1.8, s > 0 ? 'z' : 'Z');
  }
}

// The stairs of a piece between two heights: what lies below the street is shown with the rooms there, the rest with the city.
function* stairs(t, leg, own, from, to, ground) {
  const { half, high, long, y, y2 } = leg, q = look(own, leg), at = (h) => ((h - y) / (y2 - y)) * long;
  const y0 = Math.max(from, Math.min(y, y2)), y1 = Math.min(to, Math.max(y, y2));
  if (y1 - y0 < 0.2) return;
  yield* flight(t, { x0: at(y0), x1: at(y1), y0, y1, z0: -half, z1: half, high, posters: !!q.posters, hex: q.wall, seed: leg.f * 5, light: light(leg, q, ground) });
}

function* piece(t, b, g, leg, own, { from = -Infinity, to = Infinity, ground = null } = {}) {
  const p = sheet(t, b, g, leg.frame), { inside: more, room: whole } = look(own, leg);
  yield* leg.stairs ? stairs(p, leg, own, from, to, ground) : whole ? whole({ ...p, signs: t.own }, leg) : room(p, leg, own);
  if (leg.gates !== undefined) for (const draw of [gates, sides]) draw(p, leg.y, { u: leg.gates, v0: -leg.half, v1: leg.half }, LIT);
  yield;
  if (more) yield* more({ ...p, signs: t.own }, leg, { from, to });
}

// Where one piece is wider or higher than the next: a wall around the opening.
function joint(t, b, g, before, after, own) {
  if (Math.abs(before.half - after.half) < 0.02 && Math.abs(before.high - after.high) < 0.02) return;
  const first = before.half > after.half, leg = first ? before : after, less = first ? after : before, { half: h } = leg;
  if (look(own, leg).room) return;
  const p = sheet(t, b, g, leg.frame), u = (v) => (leg.stairs ? (first ? leg.long : 0) : ends(leg, v)[first ? 1 : 0]), y = first ? leg.y2 : leg.y;
  side(p, [u(-h), -h], [u(h), h], y, y + leg.high, { hex: look(own, leg).wall, gaps: [[h - less.half, h + less.half]] });
}

// Everything below the street, as a part of the lower station.
export function* below(t, passage) {
  const { b, g } = t, { ways, hall } = passage.plan, own = looks(passage), keep = [b.move, g.move];
  for (const { legs } of ways) {
    for (const [i, leg] of legs.entries()) {
      if (!leg.deep) continue;
      yield* piece(t, b, g, leg, own, { to: leg.top });
      if (legs[i + 1]?.deep) joint(t, b, g, leg, legs[i + 1], own);
      yield;
    }
    // The ticket hall is higher than the passage that begins there.
    const [{ frame, half, y, high }] = legs, p = sheet(t, b, g, frame);
    if (hall.high > high) {
      b.use(look(own, legs[0]).wall, KIND.panel, { lit: LIT }).face([[0, y + high, -half], [0, y + high, half], [0, y + hall.high, half], [0, y + hall.high, -half]]);
      p.wall(0, -half, 0, half, y + high, y + hall.high);
      p.lintel(0, -half, 0, half, y + high);
    }
  }
  boards(t, b, g, passage, true);
  [b.move, g.move] = keep;
}

// What lies above the ground, as a part of the raised station.
export function* above(t, b, g, passage, ground) {
  const { st } = t.s, legs = legsTo(passage, st), own = looks(passage), keep = g.move;
  b.always = 0.6;
  for (const [i, leg] of legs.entries()) {
    if (deep(leg)) continue;
    yield* piece(t, b, g, leg, own, { from: leg.deep ? leg.top : -Infinity, ground });
    if (legs[i + 1]) joint(t, b, g, leg, legs[i + 1], own);
    yield;
  }
  boards(t, b, g, passage, false, st);
  g.move = keep;
}

// ---------- the outside ----------

// From where to where along it stairs come up through the ground: from where their ceiling reaches it to where the steps are above it.
function gap({ frame, half, high, long, ...leg }, ground) {
  let from = Infinity, to = -Infinity;
  for (let u = 0; u <= long; u += 0.1) {
    const h = height({ long, ...leg }, u), g = [-half, 0, half].map((v) => ground.at(...toWorld(frame, u, v)));
    if (h + high < Math.min(...g) - 0.1 || h > Math.max(...g) + 0.2) continue;
    [from, to] = [Math.min(from, u), Math.max(to, u)];
  }
  return [from, to];
}

// Openings in the ground where stairs come up, and no trees in the way of what stands above it.
export function prepare(all, s, passage) {
  const { terrain } = all.world;
  for (const leg of legsTo(passage, s.st)) {
    if (deep(leg)) continue;
    let from = 0;
    if (leg.deep) {
      const [a, c] = gap(leg, terrain);
      all.openGround(leg.frame, a, c, 0, leg.half + 0.1, a, c);
      from = a;
    }
    all.tracks.keepClear(...toWorld(leg.frame, from, 0), ...toWorld(leg.frame, leg.long, 0), leg.half * 2 + 5);
  }
}

const lowest = (leg, us, ground) => Math.min(...us.flatMap((u) => [-leg.half, leg.half].map((v) => ground.at(...toWorld(leg.frame, u, v)))));

// A level piece from outside: its floor, its walls up to the windows and above them, its roof, and columns to the ground.
function hull({ b }, leg, q, ground) {
  const { half, high, long, y } = leg, dry = { night: 0.25 }, roof = y + high + 0.15, w = half + WALL;
  const line = ring(leg, w), level = (h, up) => (up ? [...line].reverse() : line).map(([u, v]) => [u, h, v]);
  b.use(C.stone, KIND.concrete, dry).face(level(y - SLAB, false));
  for (const s of [-1, 1]) {
    const [a, c] = ends(leg, s * w), [z0, z1] = panesOf(q, s) ?? [high, high], strip = (lo, hi) => {
      const f = [[a, lo, s * w], [c, lo, s * w], [c, hi, s * w], [a, hi, s * w]];
      b.face(s > 0 ? f : f.reverse());
    };
    b.use(C.stone, KIND.concrete, dry);
    strip(y - SLAB, y);
    b.use(q.outside ?? C.silver, KIND.panel, dry);
    strip(y, y + z0);
    if (z1 < high) strip(y + z1, roof);
    else if (z0 >= high) strip(y + high, roof);
    if (z1 > z0) for (let u = a; u <= c + 0.01; u += (c - a) / Math.max(1, Math.round((c - a) / 2.4))) b.box(u - 0.05, u + 0.05, y + z0, y + z1, s * w - 0.05, s * w + 0.05, 'xXzZ');
  }
  const over = ring(leg, w + 0.25);
  b.use(q.roof ?? C.roof, KIND.ribs, { night: 0.06 }).face([...over].reverse().map(([u, v]) => [u, roof + 0.2, v]));
  for (const h of [roof, roof + SHADE]) b.face(over.map(([u, v]) => [u, h, v]));
  for (let i = 0; i < 4; i++) {
    const [p, r] = [over[i], over[(i + 1) % 4]];
    b.face([[r[0], roof, r[1]], [p[0], roof, p[1]], [p[0], roof + 0.2, p[1]], [r[0], roof + 0.2, r[1]]]);
  }
  const n = Math.max(1, Math.round(long / 14)), posts = q.posts ?? Array.from({ length: n }, (_, i) => (long * (i + 0.5)) / n);
  piers(b, leg, posts, y - SLAB, ground);
}

// Stairs that come up out of the ground, from outside: closed walls down to the ground under a roof that rises with them.
function slope({ b }, leg, q, ground) {
  const { half, high, long, y, y2 } = leg, dry = { night: 0.25 }, w = half + WALL, up = y2 > y;
  const [a, c] = leg.deep ? gap(leg, ground) : [0, long], [lo, hi] = leg.deep ? (up ? [a, long] : [0, c]) : [0, long], n = Math.max(1, Math.ceil((hi - lo) / 3));
  const over = (m) => (u) => height(leg, u) + m, top = over(high + 0.15), panes = light(leg, q, ground), at = [...new Set([...Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n), ...(panes ? [panes.from, panes.to] : [])])].sort((x, z) => x - z);
  for (let i = 1; i < at.length; i++) {
    const [p, r] = [at[i - 1], at[i]], base = lowest(leg, [p, r], ground) - 0.5, bright = panes && (p + r) / 2 > panes.from && (p + r) / 2 < panes.to;
    b.use(q.outside ?? C.silver, KIND.panel, dry);
    for (const s of [-1, 1]) {
      const strip = (from, to) => {
        const f = [[p, from(p), s * w], [r, from(r), s * w], [r, Math.max(from(r), to(r)), s * w], [p, Math.max(from(p), to(p)), s * w]];
        b.face(s > 0 ? f : f.reverse());
      };
      if (!bright) strip(() => base, top);
      else {
        const [sill, head] = panes.windows.map(over);
        strip(() => base, sill);
        strip(head, top);
        for (let u = p; u <= r + 0.01; u += (r - p) / Math.max(1, Math.round((r - p) / 1.6))) b.box(u - 0.05, u + 0.05, sill(u), head(u), s * w - 0.05, s * w + 0.05, 'xXzZ');
      }
    }
    b.use(q.roof ?? C.roof, KIND.ribs, { night: 0.06 });
    b.face([[p, top(p) + 0.2, w + 0.25], [r, top(r) + 0.2, w + 0.25], [r, top(r) + 0.2, -w - 0.25], [p, top(p) + 0.2, -w - 0.25]]);
    b.face([[p, top(p) + SHADE, -w - 0.25], [r, top(r) + SHADE, -w - 0.25], [r, top(r) + SHADE, w + 0.25], [p, top(p) + SHADE, w + 0.25]]);
    for (const s of [-1, 1]) {
      const z = s * (w + 0.25), f = [[p, top(p), z], [r, top(r), z], [r, top(r) + 0.2, z], [p, top(p) + 0.2, z]];
      b.face(s > 0 ? f : f.reverse());
    }
  }
  // A low wall around the place where the roof comes out of the ground, or people walk up on it
  if (leg.deep) {
    const s = up ? 1 : -1, e = up ? lo : hi, g = lowest(leg, [e], ground) - 0.5, y0 = Math.max(...[-half, half].map((v) => ground.at(...toWorld(leg.frame, e, v)))) + KERB, [p, r] = [e - s * 0.3, e + s * KERB * RUN].sort((x, z) => x - z);
    b.use(C.stone, KIND.concrete, dry).box(Math.min(e, e - s * 0.3), Math.max(e, e - s * 0.3), g, y0, -w - 0.3, w + 0.3, 'xXYzZ');
    for (const k of [-1, 1]) b.box(p, r, g, y0, Math.min(k * w, k * (w + 0.3)), Math.max(k * w, k * (w + 0.3)), 'xXYzZ');
  }
  // Its high end, below what goes on there
  const [e, k] = up ? [hi, 1] : [lo, -1], base = lowest(leg, [e], ground) - 0.5, face = [[e, base, w], [e, base, -w], [e, Math.max(y, y2) - SLAB, -w], [e, Math.max(y, y2) - SLAB, w]];
  b.use(q.outside ?? C.silver, KIND.panel, dry).face(k > 0 ? face : face.reverse());
}

// What is seen of it from the street.
export function* shell(b, s, passage, ground, tools = {}) {
  const own = looks(passage), { g = {} } = tools, keep = [b.move, g.move];
  for (const leg of legsTo(passage, s.st)) {
    if (deep(leg)) continue;
    const q = look(own, leg), t = sheet({ s, walls: [], thins: [], floors: [], over: [], ...tools }, b, g, leg.frame);
    t.usual = function* () { (leg.stairs ? slope : hull)(t, leg, q, ground); };
    yield* q.shell ? q.shell(t, leg, ground) : t.usual();
    yield;
  }
  [b.move, g.move] = keep;
}

// Walls that people in the street bump into, wherever nobody can walk below it.
export function outline(t, passage, ground) {
  const own = looks(passage);
  for (const leg of legsTo(passage, t.s.st)) {
    if (deep(leg) || look(own, leg).outline === false) continue;
    const { frame, half, high, long } = leg, p = sheet(t, { move: null }, { move: null }, frame), w = half + WALL, n = Math.max(1, Math.ceil(long / 3));
    for (let i = 1; i <= n; i++) {
      const [a, c] = [(long * (i - 1)) / n, (long * i) / n], g = lowest(leg, [a, c], ground), floor = Math.min(height(leg, a), height(leg, c)), roof = Math.max(height(leg, a), height(leg, c)) + high;
      if (roof < g || (!leg.stairs && floor > g + HEAD)) continue;
      for (const s of [-1, 1]) p.wall(a, s * w, c, s * w, g - 1, roof);
    }
    if (!leg.stairs) continue;
    // The low wall where they come out of the ground, higher than people can jump
    if (leg.deep) {
      const [a, c] = gap(leg, ground), e = leg.y2 > leg.y ? a : c, g = lowest(leg, [e], ground);
      p.wall(e, -w, e, w, height(leg, e) + high, g + KERB + 0.4); // over their ceiling
    }
    // The closed end below the last steps
    const e = leg.y2 > leg.y ? long : 0, y = Math.max(leg.y, leg.y2), g = lowest(leg, [e], ground);
    if (y - 0.5 > g) p.wall(e, -w, e, w, g - 1, y - 0.5);
  }
}

