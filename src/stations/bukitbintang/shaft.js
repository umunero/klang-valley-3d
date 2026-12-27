// The open shaft between the two platforms of the MRT station Bukit Bintang. The middle of the lower platform is a high room: pale metal
// over the platform doors, two white beams across, ceilings that follow the escalators down on both sides. In its middle one looks up
// through the floor of platform 1. Above platform 1 two openings lead on into the hall. The stairs between the platforms and what is round them
// are in stairs.js, the escalators and all steps in concourse.js.
// Heights are metres above the lower rails, measured in photos, see docs/places/bukitbintang-mrt.md. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { board } from '../parts.js';
import { DOORS, GAP, HIGH, LOW, OPEN, ROOM, TONE, at, ramp, range, slope } from './kit.js';
import { CEILINGS, EDGE, ESCALATOR, ESCALATORS, FLOORS, OPENINGS, RED, SHAFT, STAIRS as FLIGHTS } from './plan.js';

const PALE = 0xb8b8b2, WHITE = 0xdedcd6, GREY = 0x8f8c84, DARKSTEEL = 0x6f706e, STEEL = 0xa9aaa8, BLACK = 0x0c0c0d, LAMP = 0xfff8ea, SIGNAL = 0xb52a24;
const LOWER = FLOORS.lower, UPPER = FLOORS.upper;
const TRIM = 0.27; // the steel edge of a floor
const RISE = 1 / Math.sqrt(3); // of the escalators, and of what is slanted like them
const { u0, u1, high } = SHAFT, UNDER = LOWER + CEILINGS.lower;
const [HOLE, STAIRS] = OPENINGS.upper.map((h) => ({ u0: h[0][0], u1: h[1][0], v0: RED, v1: h[2][1] }));
const [BEAM_LOW, BEAM_HIGH] = HIGH.beam, CURTAINS = [-22.6, 22.6]; // where panes hang across the platform
const BESIDE = FLIGHTS.wall[1] + 0.17; // where the black gap between the slanted ceiling and the wall beside the stairs begins

// Thin joints between panels of this colour.
const line = (k, color, make) => k.joints(color, KIND.paint, 0.1, make);

export function* shaft(k) {
  const { b, plain, lit } = k, w = at(HIGH.wall), top = (h) => LOWER + h;
  // Above the doors: the edge of the low ceiling, pale panels, a black gap, and dark shiny steel up to the ceiling.
  b.use(STEEL, KIND.steel, { lit });
  k.ceiling(u0, u1, w, at(LOW.tall), top(3.07));
  k.along(u0, u1, top(3.07), top(3.14), at(LOW.tall), DOORS);
  k.shade((u, y) => ramp(y - LOWER, [[3.07, 1.06], [3.6, 0.98], [4.2, 0.92]]), () => {
    b.use(PALE, KIND.paint, { lit });
    k.along(u0, u1, top(3.07), top(4.09), w, ROOM).along(u0, u1, top(4.11), top(4.2), w, ROOM);
  });
  b.use(BLACK, KIND.plain, { lit: 0.3 });
  k.along(u0, u1, top(3.07), top(4.6), w + 0.12, ROOM); // from the escalators one looks down behind the panels
  k.ceiling(u0, u1, w, w + 0.12, top(4.45));
  b.use(PALE, KIND.paint, { lit });
  k.along(u0, u1, top(4.45), top(4.6), w, ROOM);
  yield;
  b.use(DARKSTEEL, KIND.steel, { lit });
  k.shade((u, y) => ramp(y, [[5.6, 1.12], [8, 0.9], [high, 0.78]]), () => { for (const [a, c] of [[5.65, 7.6], [7.6, 9.6], [9.6, high]]) k.along(u0, u1, a, c, w, ROOM); });
  line(k, PALE, () => {
    for (const u of range(u0, u1, 0.94)) k.along(u - 0.005, u + 0.005, top(3.07), top(4.09), w - 0.003, ROOM).along(u - 0.005, u + 0.005, top(4.11), top(4.2), w - 0.003, ROOM);
    k.along(u0, u1, top(4.6) - 0.012, top(4.6), w - 0.003, ROOM);
  });
  k.joints(DARKSTEEL, KIND.steel, 2.5, () => {
    for (const u of range(u0, u1, 1.26)) k.along(u - 0.011, u + 0.011, 5.65, high, w - 0.004, ROOM);
    for (const y of [7.6, 9.6]) k.along(u0, u1, y - 0.011, y + 0.011, w - 0.004, ROOM);
  });
  yield;
  yield* curtains(k);
  yield* beams(k);

  // The way past the escalators has a flat ceiling high up. At both ends a slanted band leads down to the low ceiling.
  b.use(PALE, KIND.paint, { lit });
  k.ceiling(u0, u1, EDGE, w, high);
  for (const [end, to] of [[u0, 1], [u1, -1]]) {
    const inner = end + to * 0.8, y = UNDER + 1.5;
    b.use(PALE, KIND.steel, { lit });
    flat(b, [[end, UNDER, EDGE], [end, UNDER, w], [inner, y, w], [inner, y, EDGE]], [to, -0.6, 0]);
    k.shade((u, h) => ramp(h, [[y, 1], [high, 0.86]]), () => { b.use(PALE, KIND.paint, { lit }); k.across(inner, y, high, EDGE, w, to); });
    line(k, PALE, () => {
      for (const h of range(y, high, 1.2)) k.across(inner + to * 0.003, h - 0.005, h + 0.005, EDGE, w, to);
      k.across(inner + to * 0.003, y, high, (EDGE + w) / 2 - 0.005, (EDGE + w) / 2 + 0.005, to);
    });
    down(k, end + to * 0.4, UNDER + 0.75, (EDGE + w) / 2);
    // Behind the edge of the low ceiling there is nothing to see.
    b.use(BLACK, KIND.plain, { lit: 0.3 });
    k.across(end, top(3.05), top(3.74), at(LOW.gap + 0.02), at(LOW.tall - 0.02), to);
  }
  yield;

  // The ceilings that follow the escalators: over all lanes in the west, in the east only as far as the wall between both halves of the stairs. Grey
  // tiles of about a metre with pale joints, a lamp in every second one of two rows. [P: a film, its camera worked out]
  for (const [from, to, back] of [[u0, HOLE.u0, BESIDE], [u1, HOLE.u1, RED]]) {
    const k1 = Math.sign(from - to), across = [], off = 0.004, w = 0.008;
    for (let u = to + k1 * 0.82; (from - u) * k1 > 0.2; u += k1 * 0.86) across.push(u);
    const piece = (a, c, v0, v1, d = 0) => flat(b, [[a, slope(a) - d, v0], [a, slope(a) - d, v1], [c, slope(c) - d, v1], [c, slope(c) - d, v0]], [0, -1, 0]);
    b.use(GREY, KIND.paint, { lit });
    k.shade((u) => ramp(Math.abs(u), [[5.6, 0.92], [17.3, 1.08]]), () => piece(from, to, back, EDGE));
    k.joints(GREY, KIND.paint, 1.7, () => {
      for (const u of across) piece(u - w, u + w, back, EDGE, off);
      for (let v = EDGE - 0.68; v > back + 0.2; v -= 0.94) piece(from, to, v - w, v + w, off);
    });
    for (let u = to + k1 * 0.4; (from - u) * k1 > 0.3; u += k1 * (plain ? 3.44 : 1.72)) for (const v of back === RED ? [-6.65, -9.47] : [-6.65, -8.53]) down(k, u, slope, v);
    // The wall between this ceiling and the high one beside it.
    b.use(WHITE, KIND.paint, { lit });
    flat(b, [[from, UNDER, EDGE], [to, high, EDGE], [from, high, EDGE]], DOORS);
    yield;
  }
  // Between the one in the east and the wall beside it runs a black gap.
  b.use(BLACK, KIND.plain, { lit: 0.3 });
  flat(b, [[u0, UNDER + GAP, STAIRS.v1], [u0, UNDER + GAP, BESIDE], [HOLE.u0, high + GAP, BESIDE], [HOLE.u0, high + GAP, STAIRS.v1]], [0, -1, 0]);
  flat(b, [[u0, UNDER, BESIDE], [HOLE.u0, high, BESIDE], [HOLE.u0, high + GAP, BESIDE], [u0, UNDER + GAP, BESIDE]], ROOM);
  k.across(u0, UNDER, UNDER + GAP, STAIRS.v1, BESIDE, 1).across(HOLE.u0 - 0.002, high, high + GAP, STAIRS.v1, BESIDE, -1);
  yield;
  // The edge of the opening in the floor of platform 1: a steel trim, under it white panels. The one over the stairs has two long lamps. [P: the same film]
  const panels = { ups: [0.54, 2.41, 4.28], rows: [high + 0.33, UPPER - 0.85] };
  edge(k, [[HOLE.u0, EDGE], [HOLE.u1, EDGE]], [0, 0, -1], high, UPPER);
  edge(k, [[HOLE.u1, RED], [HOLE.u1, EDGE]], [-1, 0, 0], high, UPPER, 0, panels);
  edge(k, [[HOLE.u0, RED], [HOLE.u0, EDGE]], [1, 0, 0], high, UPPER, 0, panels);
  for (const v of [-8.25, -10.12]) longLamp(k, HOLE.u0, 1, high + 1, v, 0.6);
}

// A white wall below the edge of a floor, from a to c, that looks towards `to`. lip: so far the floor reaches beyond it. ups, rows: its joints, metres
// from a and heights; if nothing is said they divide it evenly. begin: from there on it has an underside; before, that of the wall round the corner is there.
function edge(k, [a, c], to, low, floor, lip = 0, { ups, rows, begin = 0 } = {}) {
  const { b, lit } = k, long = Math.hypot(c[0] - a[0], c[1] - a[1]), du = (c[0] - a[0]) / long, dv = (c[1] - a[1]) / long;
  const p = (s, y, off) => [a[0] + du * s + to[0] * off, y, a[1] + dv * s + to[2] * off];
  const piece = (s0, s1, y0, y1, off = 0) => flat(b, [p(s0, y0, off), p(s1, y0, off), p(s1, y1, off), p(s0, y1, off)], to);
  b.use(WHITE, KIND.paint, { lit });
  k.shade((u, y) => ramp(y, [[low, 0.9], [floor, 1.02]]), () => piece(0, long, low, floor - TRIM));
  b.use(STEEL, KIND.steel, { lit });
  // The side of an escalator lies right at the edge, so this one stands 4 mm back. At its ends and below it goes on behind what is beside it.
  piece(-0.004, long + 0.004, floor - TRIM - 0.02, floor, -0.004);
  flat(b, [p(begin, floor - 0.001, lip), p(long, floor - 0.001, lip), p(long, floor - 0.001, -0.004), p(begin, floor - 0.001, -0.004)], [0, -1, 0]); // the floor has no underside
  line(k, WHITE, () => {
    for (const m of rows ?? [(low + floor - TRIM) / 2]) piece(0, long, m - 0.005, m + 0.005, 0.003);
    for (const s of ups ?? range(0, long, 1.6).slice(1, -1)) piece(s - 0.005, s + 0.005, low, floor - TRIM, 0.003);
  });
}

// A long lamp in a wall across the platform at u that looks to the west (to = 1) or to the east: its middle, and half of how long it is.
function longLamp(k, u, to, y, v, half) {
  const { b } = k, r = 0.05, n = k.plain ? 2 : 6, end = (s) => Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n - 0.5) * s; return [u + to * 0.012, y + Math.sin(q) * r, v + s * half + Math.cos(q) * r * s]; });
  b.use(LAMP, KIND.plain, { glow: 0.95 });
  flat(b, [...end(1), ...end(-1)], [to, 0, 0]);
}

// A round lamp set into a ceiling. y: its height, or a function that gives it at a place along the platform.
export function down(k, u, y, v) {
  const { b } = k, r = 0.09, n = k.plain ? 6 : 14, ring = (s, h) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = u + Math.cos(a) * s; return [x, h(x), v + Math.sin(a) * s]; });
  const lean = typeof y === 'function' ? y : () => y;
  b.use(0xe9e7e0, KIND.plain, { lit: 0.9 });
  flat(b, ring(r + 0.03, (x) => lean(x) - 0.006), [0, -1, 0]);
  b.use(LAMP, KIND.plain, { glow: 1 });
  flat(b, ring(r, (x) => lean(x) - 0.012), [0, -1, 0]);
}

// The two white beams. The stairs turn round on the eastern one: under their landing it is lower, with a thin wall on its west side. Their panels are
// a metre wide, the one at the red wall less. [P]
function* beams(k) {
  const { b, lit } = k, w = at(HIGH.wall), { landing } = HIGH, panels = [];
  for (let v = RED + 0.585; v < w - 0.05; v += 1) panels.push(v);
  for (const [a, c] of HIGH.beams) {
    const east = a < 0;
    b.use(WHITE, KIND.paint, { lit });
    const faces = (u, to, v0, v1, y1) => {
      b.use(WHITE, KIND.paint, { lit });
      k.shade((p, y) => ramp(y, [[BEAM_LOW, 1.05], [BEAM_HIGH, 0.94]]), () => k.across(u, BEAM_LOW, y1, v0, v1, to));
      line(k, WHITE, () => { for (const v of panels) if (v > v0 + 0.05 && v < v1 - 0.05) k.across(u + to * 0.003, BEAM_LOW, y1, v - 0.005, v + 0.005, to); });
    };
    faces(c, 1, RED, w, BEAM_HIGH);
    if (east) {
      faces(a, -1, landing, w, BEAM_HIGH);
      faces(a, -1, RED, landing, FLOORS.middle - 0.23);
      b.use(WHITE, KIND.paint, { lit });
      k.floor(a, c, landing, w, BEAM_HIGH);
      k.floor(c - 0.15, c, RED, landing, BEAM_HIGH);
      k.across(c - 0.15, FLOORS.middle - 0.3, BEAM_HIGH, RED, landing, -1);
      k.along(a, c, FLOORS.middle - 0.3, BEAM_HIGH, landing, ROOM);
    } else {
      faces(a, -1, RED, w, BEAM_HIGH);
      k.floor(a, c, RED, w, BEAM_HIGH);
    }
    yield;
    // The shiny underside with its line of light, and the lamps on the side that one sees first.
    const m = (a + c) / 2;
    b.use(PALE, KIND.steel, { lit });
    k.ceiling(a - 0.002, c + 0.002, RED, w, BEAM_LOW);
    line(k, PALE, () => { for (const v of panels) k.ceiling(a, m - 0.05, v - 0.005, v + 0.005, BEAM_LOW - 0.003).ceiling(m + 0.05, c, v - 0.005, v + 0.005, BEAM_LOW - 0.003); });
    if (!k.plain) for (const v of [-9.5, -5.5]) { b.use(WHITE, KIND.paint, { lit }); k.knob(c - 0.87, v, BEAM_LOW - 0.02, BEAM_LOW, 0.12, 0.13, 14); }
    b.use(LAMP, KIND.plain, { glow: 1 });
    k.ceiling(m - 0.05, m + 0.05, RED + 0.4, w - 0.3, BEAM_LOW - 0.004);
    for (const [u, to] of [[c, 1], [a, -1]]) {
      for (const d of [5.2, 7.9]) {
        if (to < 0 && east && at(d) < landing) continue;
        longLamp(k, u, to, (BEAM_LOW + BEAM_HIGH) / 2, at(d), 0.28);
      }
    }
    yield;
  }
}

// Panes that keep smoke from spreading: along the low ceiling, and across the platform where the smooth ceiling ends.
function* curtains(k) {
  const { b, g, plain, lit } = k, low = LOWER + 2.42, d = at(LOW.tall - 0.04);
  g.use(0x2b3436, KIND.glass, { glow: 0.02, lit: 0.6 });
  flat(g, [[u0, low, d], [u1, low, d], [u1, LOWER + 3.12, d], [u0, LOWER + 3.12, d]], ROOM);
  for (const u of CURTAINS) flat(g, [[u, low, RED + 0.1], [u, low, at(0.15)], [u, LOWER + 3.36, at(0.15)], [u, LOWER + 3.36, RED + 0.1]], [1, 0, 0]);
  b.use(STEEL, KIND.steel, { lit });
  b.box(u0, u1, low - 0.05, low, d - 0.02, d + 0.02);
  for (const u of CURTAINS) b.box(u - 0.02, u + 0.02, low - 0.05, low, RED + 0.02, at(0.12));
  if (plain) return;
  yield;
  for (const u of range(u0 + 0.6, u1 - 0.6, 1.37)) b.box(u - 0.008, u + 0.008, low, LOWER + 3.12, d - 0.008, d + 0.008, 'xXzZ');
  for (const u of CURTAINS) for (const v of range(RED + 0.8, at(0.5), 2.2)) b.box(u - 0.008, u + 0.008, low, LOWER + (v > at(LOW.to) ? 3.12 : 3.4), v - 0.008, v + 0.008, 'xXzZ');
}

// Panes of glass that hang below a ceiling along a line of corners, [along, across] each: a thin edge of steel at their foot, thin joints.
function panes(k, line, low, high) {
  const { b, g, plain, lit } = k;
  for (let i = 1; i < line.length; i++) {
    const [[a, v0], [c, v1]] = [line[i - 1], line[i]], long = Math.hypot(c - a, v1 - v0), p = (s, y) => [a + ((c - a) * s) / long, y, v0 + ((v1 - v0) * s) / long];
    g.use(0x4a4c44, KIND.glass, { lit: 0.6, tint: 0.75 });
    flat(g, [p(0, low), p(long, low), p(long, high), p(0, high)], [v0 - v1, 0, c - a]);
    b.use(STEEL, KIND.steel, { lit });
    b.box(Math.min(a, c) - 0.012, Math.max(a, c) + 0.012, low - 0.026, low, Math.min(v0, v1) - 0.012, Math.max(v0, v1) + 0.012);
    // Where two panes meet there is only a thin joint.
    b.use(0x5d5f59, KIND.paint, { lit });
    if (!plain) for (const s of range(0, long, 1.37).slice(1, -1)) { const [u, , v] = p(s, 0); b.box(u - 0.003, u + 0.003, low, high, v - 0.003, v + 0.003, 'xXzZ'); }
  }
}

// ---------- platform 1: the railings around the openings, and the openings above it ----------

// A railing of glass, from one place to another. On the glass lies a thin rail. On the side of the people flat plates stand square to it, at the joints
// between two panes, with arms that hold the round rails. [P: photos] F: the height of the floor there, to: that at its other end, if it is another one.
// glass: from where to where over the floor, or null. bars: the round rails, [height, metres from the glass, radius], weak devices show the first one.
// foot, high: from where to where the plates reach, one every so many metres, the first `inset` from the end. last: whether one stands at its other end too.
// turn: how the round rails go on at both ends, round a corner (1), into one (-1) or not (0). wall: whether people bump into it.
export const BARS = [[0.93, 0.19, 0.021], [0.13, 0.19, 0.016]];
const CLAMP = 0.79; // the round heads that hold the glass
export function railing(k, [a, v0], [c, v1], F, side = 1, { to = F, glass = [0.02, 1.18], bars = BARS, foot = 0, high = 0.95, every = 1.5, inset = 0.35, last = true, turn = [0, 0], wall = true } = {}) {
  const { b, g, plain, lit } = k, long = Math.hypot(c - a, v1 - v0), du = (c - a) / long, dv = (v1 - v0) / long, nu = -dv * side, nv = du * side, [[hold, reach]] = bars;
  const p = (s, y, o = 0) => [a + du * s + nu * o, F + ((to - F) * s) / long + y, v0 + dv * s + nv * o], thick = plain ? 0.015 : 0.006;
  // Between two escalators only a few centimetres are left: nothing to see there, but nobody walks through. Else people stay a hand's breadth away from the
  // glass, or the round rail would go through them. At a corner these walls have to meet: the guide would find a straight way through the smallest gap.
  const none = long < 0.1, arm = reach > 0.15, apart = arm && !none ? 0.06 : 0;
  if (wall) {
    const ends = apart ? turn.map((e, i) => (e ? [] : [p(i * long, 0)])) : [[], []], line = [...ends[0], p(-turn[0] * apart, 0, apart), p(long + turn[1] * apart, 0, apart), ...ends[1]];
    line.slice(1).forEach(([u, , v], i) => k.wall(line[i][0], line[i][2], u, v, F - 0.2, F + 1.2));
  }
  if (none) return;
  // A flat plate at s, so far from the glass, that high: both sides and the edges that one sees. back: towards the glass
  const plate = (s, o0, o1, y0, y1, { top = false, under = false, back = false } = {}) => {
    for (const e of [-1, 1]) flat(b, [p(s + e * thick, y0, o0), p(s + e * thick, y0, o1), p(s + e * thick, y1, o1), p(s + e * thick, y1, o0)], [du * e, 0, dv * e]);
    for (const [o, e] of back && !plain ? [[o0, -1], [o1, 1]] : [[o1, 1]]) flat(b, [p(s - thick, y0, o), p(s + thick, y0, o), p(s + thick, y1, o), p(s - thick, y1, o)], [nu * e, 0, nv * e]);
    for (const [y, to] of plain ? [] : [top && [y1, UP], under && [y0, DOWN]].filter(Boolean)) flat(b, [p(s - thick, y, o0), p(s + thick, y, o0), p(s + thick, y, o1), p(s - thick, y, o1)], to);
  };
  if (glass) {
    g.use(0x9fb4b4, KIND.glass, { glow: 0.03, lit: 0.6 }); // a little on the side of the people: the side of an escalator may lie right in the plane of the railing
    flat(g, [p(0.01, glass[0], 0.004), p(long - 0.01, glass[0], 0.004), p(long - 0.01, glass[1], 0.004), p(0.01, glass[1], 0.004)], [nu, 0, nv]);
  }
  b.use(STEEL, KIND.steel, { lit });
  if (glass) b.beam(p(-0.015, glass[1] + 0.009), p(long + 0.015, glass[1] + 0.009), 0.03, 0.018);
  const [from, till] = turn, more = (o, r, e) => e * o + Math.abs(e) * r;
  for (const [h, o, r] of plain ? bars.slice(0, 1) : bars) b.tube(p(-more(o, r, from), h, o), p(long + more(o, r, till), h, o), r, r, plain ? 4 : 8, !plain && !(from && till));
  const end = Math.min(inset, long / 4), n = long < 1 && inset > 0.1 ? 0 : Math.max(1, Math.round((long - 2 * end) / every)), [o0, o1] = arm ? [0.055, 0.14] : reach ? [0.02, reach] : [-0.03, 0.03];
  const stands = n ? Array.from({ length: n + !!last }, (_, i) => end + ((long - 2 * end) * i) / n) : [long / 2];
  for (const s of stands) {
    plate(s, o0, o1, foot, high, { top: true, back: true });
    if (plain) continue;
    if (arm) {
      plate(s, o1, reach + 0.014, hold - 0.1, hold - 0.065, { top: true, under: true });
      plate(s, reach - 0.006, reach + 0.006, hold - 0.065, hold, { back: true });
      for (const [h, o] of bars.slice(1)) plate(s, o1, o, h - 0.02, h + 0.012, { top: true });
    }
    if (glass) b.tube(p(s, Math.max(CLAMP, foot + 0.12), -0.014), p(s, Math.max(CLAMP, foot + 0.12), o0), 0.025, 0.025, 6);
  }
  // The joints between the panes
  if (glass && !plain) {
    b.use(0x46544f, KIND.paint, { lit });
    for (const s of stands) for (const e of [-1, 1]) flat(b, [p(s - 0.005, glass[0], 0.002), p(s + 0.005, glass[0], 0.002), p(s + 0.005, glass[1], 0.002), p(s - 0.005, glass[1], 0.002)], [nu * e, 0, nv * e]);
  }
}

export function railings(k) {
  const F = UPPER;
  // Around the shaft: the long side, and at both ends as far as no escalator passes there.
  railing(k, [HOLE.u0 - 0.06, EDGE + 0.06], [HOLE.u1 + 0.06, EDGE + 0.06], F, 1, { turn: [1, 0] });
  railing(k, [HOLE.u0 - 0.06, -7.3], [HOLE.u0 - 0.06, EDGE + 0.06], F, 1, { turn: [0, 1] });
  railing(k, [HOLE.u1 + 0.06, EDGE - 1.8], [HOLE.u1 + 0.06, RED + 0.05], F, 1);
  // Around the stairs: open where one steps on.
  railing(k, [STAIRS.u0, STAIRS.v1 + 0.06], [STAIRS.u1 + 0.06, STAIRS.v1 + 0.06], F, 1, { turn: [1, 1] });
  railing(k, [STAIRS.u1 + 0.06, STAIRS.v1 + 0.06], [STAIRS.u1 + 0.06, RED + 0.05], F, 1, { turn: [1, 0] });
}

// The two openings in the ceiling of platform 1, built alike. In the east each begins with a straight edge where the single escalator leaves the
// platform (u0; `from`: behind the smooth strip). There the black underside of the hall hangs over it, up to where the floor of the hall is open
// (hall). In the west the smooth ceiling rises along the pair of escalators, from u1 to `top`, where a white wall goes on up to the edge of that
// floor; beside them, from `turn` on, up to the landing of the single one.
export const LANE = -7.3; // the pair of escalators beside it passes this side of it, the single one the other
const CEILING = UPPER + LOW.high, LANDING = FLOORS.hall - ESCALATOR.deep, VOID = LANDING - 0.05;
export const HOLES = OPENINGS.hall.map((ring, i) => {
  const single = ESCALATORS[i ? 0 : 3], u0 = single.foot + (UPPER - FLOORS[single.low]) / RISE;
  const [[hall], [top], , [turn]] = ring;
  return { u0, u1: top + OPEN.rise, top, from: u0 + OPEN.strip, hall, turn };
});
export const RISING = { high: CEILING + OPEN.rise * RISE, black: VOID }; // how high the red wall goes on there

// Boards in the glass round them, for those who come out of a train: the way to the hall, and to the other platform. Their arrows point along the
// platform, to where one steps on. [along, first row, second row]
export const SIGNPOSTS = HOLES.flatMap(({ u0, u1 }, i) => [u0 + 2, u1 - 6].map((u) => [u, i ? 'outRight' : 'outLeft', 'leftTo2']));
function signpost(k, [u, out, other], v) {
  const { b, lit } = k, w = 0.79, rows = [['rows', 0.07], [other, 0.171], [out, 0.171]], high = rows.reduce((s, [, h]) => s + h, 0);
  let y = UPPER + OPEN.down + 0.03; // on the edge of steel at the foot of the glass
  b.use(0x8b8c8b, KIND.steel, { lit });
  b.box(u - w - 0.03, u + w + 0.03, y - 0.03, y + high + 0.03, v - 0.02, v + 0.02);
  // The reader looks at the red wall: + u is on the right.
  for (const [name, h] of rows) { board(k, name, [[u - w, y], [u + w, y], [u + w, y + h], [u - w, y + h]].map(([p, q]) => [p, q, v + 0.025])); y += h; }
}

// A clear triangle with red edges: a warning to whoever leans out of the pair of escalators where the landing beside it begins.
function warning(k, u, y, v) {
  const { b, lit } = k, ring = [[u, y], [u - 0.5, y], [u - 0.25, y + 0.44]], [mu, my] = [u - 0.25, y + 0.147], inner = ring.map(([p, q]) => [mu + (p - mu) * 0.8, my + (q - my) * 0.8]);
  b.use(SIGNAL, KIND.paint, { lit });
  for (const to of [ROOM, DOORS]) for (let i = 0; i < 3; i++) flat(b, [ring[i], ring[(i + 1) % 3], inner[(i + 1) % 3], inner[i]].map(([p, q]) => [p, q, v + to[2] * 0.002]), to);
}

export function* openings(k) {
  const { b, plain, lit } = k, low = LANDING, back = 0.008, side = EDGE + back; // back: the sides stand a little behind those of the escalators that pass them
  for (const { u0, u1, top, from, hall, turn } of HOLES) {
    // The sides, up to the floor of the hall. It is dim there.
    const dim = (f, make) => k.shade(() => f, make);
    dim(0.66, () => edge(k, [[turn, LANE + back], [top, LANE + back]], ROOM, low, FLOORS.hall, back));
    edge(k, [[hall - back, side], [turn, side]], ROOM, CEILING, FLOORS.hall, back, { begin: back });
    dim(0.66, () => edge(k, [[hall - back, side], [hall - back, RED]], [1, 0, 0], VOID, FLOORS.hall, back));
    yield;
    b.use(WHITE, KIND.paint, { lit });
    dim(0.66, () => {
      flat(b, [[turn, CEILING, side], [u1, CEILING, side], [top, RISING.high, side], [top, low, side], [turn, low, side]], ROOM);
      // The white wall over the rising ceiling, up to the floor of the hall and to that landing
      k.across(top, RISING.high, FLOORS.hall - TRIM, RED, LANE + back, -1).across(top, RISING.high, low, LANE, side, -1).ceiling(turn, top, LANE, side, low);
      k.along(from, hall - back, CEILING, VOID, side, ROOM).across(from, CEILING, VOID, RED, side, 1);
      b.use(STEEL, KIND.steel, { lit });
      k.across(top, FLOORS.hall - TRIM, FLOORS.hall, RED, LANE + back, -1);
    });
    b.use(BLACK, KIND.plain, { lit: 0.6 });
    k.ceiling(from, hall, RED, side, VOID);
    for (const v of [-10, -8.2, -6.4]) down(k, (from + hall) / 2, VOID, v);
    b.use(BLACK, KIND.plain, { lit: 0.6 });
    k.across(top - 0.002, RISING.high, RISING.high + 0.035, RED, EDGE, -1);
    line(k, WHITE, () => {
      k.across(top - 0.003, RISING.high + 0.19, RISING.high + 0.2, RED, LANE, -1);
      for (const v of [-7.85, -9.05, -10.25]) k.across(top - 0.003, RISING.high + 0.2, FLOORS.hall - TRIM, v - 0.005, v + 0.005, -1);
    });
    warning(k, turn, low - 0.22, LANE - 0.04);
    // The rising ceiling: panels in three rows, two rows of lamps.
    const y = (u) => CEILING + (u1 - u) * RISE, over = [-0.5, -1, 0], rows = [1, 2].map((n) => u1 - (OPEN.rise * n) / 3), piece = (a, c, v0, v1, off = 0) => flat(b, [[a, y(a) - off, v0], [a, y(a) - off, v1], [c, y(c) - off, v1], [c, y(c) - off, v0]], over);
    b.use(TONE.panel, KIND.screen, { lit });
    piece(u1, top, RED, side);
    k.joints(TONE.panel, KIND.screen, 2, () => {
      for (const u of rows) piece(u - 0.007, u + 0.007, RED, EDGE, 0.003);
      for (let v = EDGE - 0.47; v > RED; v -= 0.9) piece(u1, top, v - 0.007, v + 0.007, 0.003);
    });
    for (const u of [u1 - 0.6, u1 - 2.25]) for (const v of [-5.72, -8.2]) down(k, u, y, v);
    yield;
    // Beside the way past it: a black gap, a pale edge, and glass that keeps smoke from the hall.
    const gap = at(OPEN.side), pale = gap - OPEN.gap, glass = at(OPEN.glass);
    b.use(BLACK, KIND.plain, { lit: 0.3 });
    k.ceiling(u0, u1, pale, gap, CEILING + 0.06).along(u0, u1, CEILING, CEILING + 0.06, gap, ROOM).along(u0, u1, CEILING, CEILING + 0.06, pale, DOORS);
    b.use(PALE, KIND.paint, { lit });
    dim(0.8, () => k.ceiling(from, u1, side, pale, CEILING));
    panes(k, [[u0 + 0.06, RED + 0.06], [u0 + 0.06, glass], [u1 - 0.06, glass], [u1 - 0.06, RED + 0.06]], UPPER + OPEN.down, CEILING);
    for (const post of SIGNPOSTS) if (post[0] > u0 && post[0] < u1) signpost(k, post, glass);
    yield;
  }
}
