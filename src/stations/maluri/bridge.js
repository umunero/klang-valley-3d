// The covered way from the glass hall over the long escalator to the LRT, inside and outside. Looked at on 27 December 2026 on photos of 2019 (KL Walk
// Guide, see docs/places/maluri.md). They show panes of glass from the floor to the ceiling, held by grey posts that stand outside, a white square
// column in place of every sixth post, rails of steel, a ceiling of white panels with black joints, in its middle one short lamp behind the other,
// grey granite, and a dark strip for people who cannot see on the side of the LRT. Outside: a white edge at the floor and at the roof, and a
// thick grey pipe along the roof on the side of the street. The sizes are read from two of the photos, good to 10 or 20 cm.
// In the frame of a piece: u along it towards the LRT, v to the right, heights in the world.

import { toWorld } from '../../../shared/station.js';
import { LIT, piers, slab } from '../../transit/walks/draw.js';
import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { GLASS, LAMP } from '../parts.js';
import { STAND, WIDE, inverse } from './building.js';
import { GRANITE, rail } from './glasshall.js';

const STRIP = 0x3b3a39, KERB = 0x232425, WHITE = 0xeff0ee, JOINT = 0x1d1e1f, STEEL = 0x848a8e, POST = 0xb3b9bd, CONCRETE = 0xb4b2ab, ROOF = 0xaeb4b8, PIPE = 0x8b9298;
const EVERY = 1.45, SIXTH = 6; // metres from post to post, and every how many of them a white column stands
const PANEL = 0.7; // how long the panels of the ceiling are, and every second joint has a lamp
const EDGE = 0.32; // so far the floor and the roof reach out over the glass
const DEEP = 0.8, CROWN = 0.5; // how high the white edges are, at the floor and at the roof

// From where to where a piece reaches at v: at a bend one side is longer. The first one begins in the wall of the glass hall.
function reach(leg, v) {
  const { start, end, long, frame } = leg, last = long + v * end;
  if (leg.id !== 'bridge') return [v * start, last];
  const [, c0] = inverse(toWorld(frame, 0, v)), [, c1] = inverse(toWorld(frame, 1, v));
  return [(WIDE - c0) / (c1 - c0), last];
}
const ring = (leg, w) => { const [a, c] = [reach(leg, -w), reach(leg, w)]; return [[a[0], -w], [a[1], -w], [c[1], w], [c[0], w]]; };

// From where to where there is a floor across a piece, at u.
function across(leg, u, w) {
  const [a0, c0] = reach(leg, -w), [a1, c1] = reach(leg, w);
  let lo = -w, hi = w;
  for (const [p, q, k] of [[a0, a1, 1], [c0, c1, -1]]) {
    const d = (q - p) / (2 * w), at = (u - (p + q) / 2) / d; // the end of the piece lies on a slant: there at u
    if (Math.abs(d) < 0.01) { if ((u - (p + q) / 2) * k < 0) return null; } else if (d * k > 0) hi = Math.min(hi, at); else lo = Math.max(lo, at);
  }
  return hi - lo > 0.3 ? [lo, hi] : null;
}

// Where the posts of one side stand. At a bend both pieces would have one in the corner: only the piece behind it has.
const posts = (leg, v) => { const [a, c] = reach(leg, v), n = Math.max(1, Math.round((c - a) / EVERY)); return Array.from({ length: n }, (_, i) => a + ((c - a) * i) / n); };
const white = (i) => i % SIXTH === SIXTH / 2;

export function* inside(t, leg) {
  const { b, plain } = t, { half, high, y } = leg, top = y + high, shape = ring(leg, half), long = [Math.min(...shape.map((p) => p[0])), Math.max(...shape.map((p) => p[0]))];
  slab(t, shape, [], y, GRANITE, KIND.tile);
  slab(t, shape, [], top, WHITE, plain ? KIND.panel : KIND.paint, 0.78);
  // the strip on the floor
  const [v0, v1] = [-1.55, -1.25], [a, c] = [reach(leg, v0), reach(leg, v1)];
  flat(b.use(STRIP, KIND.ribs, { lit: LIT }), [[a[0], y + 0.005, v0], [a[1], y + 0.005, v0], [c[1], y + 0.005, v1], [c[0], y + 0.005, v1]], UP, [[0, a[0]], [0, a[1]], [1.2, c[1]], [1.2, c[0]]]);
  yield;
  // the ceiling: black joints between the panels, and the lamps
  const n = Math.floor((long[1] - long[0]) / PANEL), at = (i) => long[0] + PANEL * (i + 0.5);
  if (!plain) {
    b.use(JOINT, KIND.paint, { lit: 0.4 });
    for (let i = 0; i < n; i++) {
      const u = at(i), free = across(leg, u, half);
      if (free) flat(b, [[u - 0.012, top - 0.004, free[0]], [u + 0.012, top - 0.004, free[0]], [u + 0.012, top - 0.004, free[1]], [u - 0.012, top - 0.004, free[1]]], DOWN);
    }
    for (const [v, w] of [[-half / 3, 0.012], [half / 3, 0.012], [0.32 - half, 0.03], [half - 0.32, 0.03]]) {
      const [p, q] = [reach(leg, v - w), reach(leg, v + w)];
      flat(b, [[p[0], top - 0.005, v - w], [p[1], top - 0.005, v - w], [q[1], top - 0.005, v + w], [q[0], top - 0.005, v + w]], DOWN);
    }
    yield;
  }
  b.use(LAMP, 0, { glow: 0.95 });
  for (let i = 1; i < n; i += plain ? 4 : 2) {
    const u = at(i) - 0.1, free = across(leg, u, half);
    if (free && free[0] < -0.8 && free[1] > 0.8) b.box(u - 0.035, u + 0.035, top - 0.035, top - 0.002, -0.72, 0.72, plain ? 'y' : 'yxX');
  }
  yield;
  for (const s of [-1, 1]) {
    const [from, to] = reach(leg, s * half), stand = s * (half - STAND), [p, q] = reach(leg, stand), line = s * (half - 0.32), [r0, r1] = reach(leg, line);
    t.wall(p, stand, q, stand, y - 0.4, top);
    b.use(KERB, KIND.paint, { lit: 0.5 }).box(from, to, y, y + 0.13, s * (half - 0.08), s * half, s > 0 ? 'zY' : 'ZY');
    rail(t, y, [r0, line], [r1, line], [0, -s]);
    yield;
    if (plain) continue;
    // Between two posts lies the joint of two panes, and there they are held.
    const us = posts(leg, s * half), step = (to - from) / us.length, inner = s * (half - 0.012), lit = { lit: 0.6 };
    for (const u of us) {
      const m = u + step / 2;
      flat(b.use(JOINT, KIND.paint, lit), [[m - 0.007, y + 0.13, inner], [m + 0.007, y + 0.13, inner], [m + 0.007, top, inner], [m - 0.007, top, inner]], [0, 0, -s]);
      b.use(STEEL, KIND.steel, lit);
      for (const h of [y + 0.4, top - 0.5]) for (const k of [-0.09, 0.09]) b.box(m + k - 0.035, m + k + 0.035, h - 0.035, h + 0.035, s * (half - 0.05), s * (half - 0.015), s > 0 ? 'zY' : 'ZY');
    }
    yield;
  }
}

export function* outside(t, leg, ground) {
  const { b, g, plain } = t, { half, high, y } = leg, top = y + high, w = half + EDGE, dry = { night: 0.3, lit: 0.05 };
  const level = (h, line) => line.map(([u, v]) => [u, h, v]), strip = (v, lo, hi, to) => { const [a, c] = reach(leg, v); return [[a, lo, v], [c, lo, v], [c, hi, v], [a, hi, v]]; };
  flat(b.use(CONCRETE, KIND.concrete, { night: 0.2 }), level(y - DEEP, ring(leg, w)), DOWN);
  flat(b.use(ROOF, KIND.ribs, { night: 0.06 }), level(top + CROWN, ring(leg, w)), UP);
  flat(b, level(top + CROWN - 0.02, ring(leg, w)), DOWN); // never seen: it throws the shadow of the roof, see SHADE in src/transit/walks/rooms.js
  for (const s of [-1, 1]) {
    const to = [0, 0, s], [a, c] = reach(leg, s * half), [d, e] = reach(leg, s * w), ledge = (h) => [[a, h, s * half], [c, h, s * half], [e, h, s * w], [d, h, s * w]];
    b.use(WHITE, KIND.panel, dry);
    flat(b, strip(s * w, y - DEEP, y + 0.05), to);
    flat(b, ledge(y + 0.05), UP);
    flat(b, strip(s * w, top, top + CROWN), to);
    flat(b, ledge(top), DOWN);
    g.use(GLASS, KIND.glass, { glow: 0.03 }).face(strip(s * half, y + 0.05, top));
    yield;
    // Posts and columns are seen from both sides, so they are lit as things in a room.
    for (const [i, u] of posts(leg, s * half).entries()) {
      if (white(i)) b.use(WHITE, KIND.paint, { night: 0.5, lit: 0.45 }).box(u - 0.18, u + 0.18, y, top, s * (half - 0.2), s * (half + 0.16), 'xXzZ');
      else if (!plain || i % 2) b.use(POST, KIND.paint, { night: 0.4, lit: 0.3 }).box(u - 0.05, u + 0.05, y + 0.05, top, s * (half + 0.05), s * (half + 0.25), 'xXzZ');
    }
    yield;
  }
  const [from, to] = reach(leg, w), pipe = [w + 0.02, top + CROWN + 0.16];
  b.use(PIPE, KIND.paint, dry).tube([from, pipe[1], pipe[0]], [to, pipe[1], pipe[0]], 0.24, 0.24, plain ? 6 : 10, false);
  const n = Math.max(1, Math.round(leg.long / 14)), first = reach(leg, 0)[0] + 1;
  piers(b, leg, Array.from({ length: n }, (_, i) => (leg.long * (i + 0.5)) / n).filter((u) => u > first), y - DEEP, ground);
}

export const covered = { room: inside, shell: outside };
