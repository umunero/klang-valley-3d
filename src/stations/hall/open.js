// A ticket hall with any outline: slanted walls, openings in its floor through which one sees the platforms, a ceiling with fields of
// its own. hall.js calls it for a `hall` with an `outline`. Nothing here needs three.js.
//
// All places are [along the platform, across it]. What a plan can say is in ../README.md.

import { toWorld } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { GLASS, LAMP } from '../parts.js';
import { clip, edges, pieces, spans, within } from './outline.js';

const LIT = 0.84;
const LAP = 0.002; // so far pieces of a floor reach over each other
const TRIM = 0.16; // the steel edge of an opening
const STEEL = 0x9aa0a5;

const boxed = ([u, v], [u0, u1, v0, v1]) => u > u0 && u < u1 && v > v0 && v < v1;
const middle = (ring) => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];

export function* open(t, plan) {
  const { outline, openings = [], blocks = [] } = plan;
  reach(t, outline);
  yield* floors(t, plan, [outline, ...openings, ...blocks]);
  yield* ceilings(t, plan, [outline, ...blocks]);
  yield* walls(t, plan, [outline, ...blocks]);
  yield* wells(t, plan, [outline, ...blocks, ...openings]);
}

// What people bump into and stand on is looked up in a circle round the station: a long hall makes it larger.
function reach({ s, st }, ring) {
  if (!s || !st) return;
  for (const [u, v] of ring) {
    const [x, z] = toWorld(st, u, v);
    s.r = Math.max(s.r, Math.hypot(x - s.x, z - s.z));
  }
}

// A shape without its parts: each part is a rectangle, of which only what lies in the outline counts, or a ring. Gives the parts as
// rings, and what is left over. holes: openings and blocks, each of them lies in one part or in none.
function split(outline, parts, holes) {
  const rings = parts.map((p) => (p.ring ? p.ring : clip(outline, p))), own = rings.map(() => []), rest = [];
  for (const hole of holes) {
    const m = middle(hole), i = rings.findIndex((ring) => within([ring], ...m));
    (i < 0 ? rest : own[i]).push(hole);
  }
  return { parts: parts.map((p, i) => ({ ...p, rings: [rings[i], ...own[i]] })), rest: [outline, ...rings, ...rest] };
}

function* floors(t, { y: F, floor }, shape) {
  const { b } = t, { parts, rest } = split(shape[0], floor.parts ?? [], shape.slice(1));
  for (const q of pieces(shape, LAP)) t.floor(q.map(([u, v]) => [u, F, v]));
  for (const { rings, color, kind } of [{ rings: rest, ...floor }, ...parts]) {
    yield;
    b.use(color, kind ?? KIND.tile, { lit: LIT });
    for (const q of pieces(rings)) flat(b, q.map(([u, v]) => [u, F, v]), UP);
  }
}

// parts: fields with a look of their own. `up`: so much higher or lower than the rest. `slats`: beams across the hall, so many metres from one to the
// next, under a dark ceiling. lines: strips of light across the hall. holes: where stairs to the street go through it.
function* ceilings(t, { y: F, high, ceiling }, shape) {
  const { b, plain } = t, R = F + high, { parts, rest } = split(shape[0], ceiling.parts ?? [], [...shape.slice(1), ...(ceiling.holes ?? [])]);
  const cover = (rings, y) => { for (const q of pieces(rings)) flat(b, q.map(([u, v]) => [u, y, v]), DOWN); };
  b.use(ceiling.color, ceiling.kind ?? KIND.panel, { lit: 0.55 });
  cover(rest, R + (ceiling.up ?? 0));
  for (const { rings, color, kind, up = 0, slats, wide = 0.11, deep = 0.2 } of parts) {
    yield;
    const y = R + up;
    if (!slats || plain) {
      b.use(color, slats ? KIND.louver : kind ?? KIND.panel, { lit: 0.5 });
      cover(rings, y);
    } else {
      b.use(0x141210, KIND.paint, { lit: 0.3 });
      cover(rings, y + deep);
      b.use(color, KIND.plain, { lit: 0.55 });
      const us = rings[0].map((p) => p[0]), from = Math.min(...us), to = Math.max(...us), n = Math.floor((to - from) / slats);
      for (let i = 0; i < n; i++) {
        const u = from + slats * (i + 0.5);
        for (const [v0, v1] of spans(rings, u)) b.box(u - wide / 2, u + wide / 2, y, y + deep, v0, v1, 'xXy');
      }
    }
    const top = slats && !plain ? y + deep : y;
    if (Math.abs(top - R) > 0.005) sides(b, rings[0], shape, y, top, R + (ceiling.up ?? 0));
  }
  yield;
  b.use(LAMP, 0, { glow: 0.95 });
  for (const { u0, u1, v0, v1, every, up = 0 } of ceiling.lines ?? []) {
    const step = plain ? every * 2 : every, n = Math.max(1, Math.round((u1 - u0) / step));
    for (let i = 0; i < n; i++) {
      const u = u0 + ((u1 - u0) * (i + 0.5)) / n;
      for (const [a, c] of spans([shape[0], ...shape.slice(1), ...(ceiling.holes ?? [])], u)) {
        const [p, q] = [Math.max(a + 0.35, v0), Math.min(c - 0.35, v1)];
        if (q - p > 0.6) b.box(u - 0.04, u + 0.04, R + up - 0.03, R + up, p, q, 'yxXzZ');
      }
    }
  }
  for (const { at, up = 0 } of ceiling.lamps ?? []) spot(b, at, R + up);
  // Long dark beams under it.
  b.use(0x17181a, KIND.paint, { lit: LIT });
  for (const [u0, u1, v0, v1, deep] of ceiling.beams ?? []) b.box(u0, u1, R - deep, R + 0.02, v0, v1, 'xXyzZ');
}

// The closed sides of a field of the ceiling that lies higher or lower than the ceiling around it, R. Where it ends at a wall there is none.
function sides(b, field, shape, y, top, R) {
  b.use(0x1b1a19, KIND.paint, { lit: LIT });
  for (const { a, b: c, n } of edges([field])) {
    if (!within(shape, (a[0] + c[0]) / 2 - n[0] * 0.05, (a[1] + c[1]) / 2 - n[1] * 0.05)) continue;
    const sheet = (lo, hi, k) => flat(b, [[a[0], lo, a[1]], [c[0], lo, c[1]], [c[0], hi, c[1]], [a[0], hi, a[1]]], [n[0] * k, 0, n[1] * k]);
    if (top > R) sheet(Math.max(y, R), top, 1);
    if (y < R) sheet(y, R, -1);
  }
}

// A round lamp in the ceiling.
function spot(b, [u, v], y) {
  b.face(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [u + 0.09 * Math.cos(a), y, v + 0.09 * Math.sin(a)]; }));
}

// White shiny panels with a dark foot and a dark band that leans over to the ceiling. gaps: where a way begins. leave: walls that somebody
// else draws, as rectangles their middle lies in; people still bump into them.
function* walls(t, { y: F, high, wall, gaps = [], leave = [] }, shape) {
  const { b } = t, R = F + high, foot = 0.25, band = wall.band === undefined ? 0 : 0.3, joint = 0.9 / (wall.joint ?? 2.3);
  let n = 0;
  for (const { a, b: c, n: to } of edges(shape, gaps)) {
    if (n++ % 6 === 0) yield;
    t.wall(...a, ...c, F - 0.5, R + 0.5);
    if (leave.some((box) => boxed([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], box))) continue;
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]), out = [to[0], 0, to[1]];
    const sheet = (y0, y1, off = 0, over = off) => flat(b, [[a[0] + to[0] * off, y0, a[1] + to[1] * off], [c[0] + to[0] * off, y0, c[1] + to[1] * off], [c[0] + to[0] * over, y1, c[1] + to[1] * over], [a[0] + to[0] * over, y1, a[1] + to[1] * over]], out,
      [[0, (y0 - F) * joint], [long, (y0 - F) * joint], [long, (y1 - F) * joint], [0, (y1 - F) * joint]]);
    b.use(wall.color, wall.kind ?? KIND.panel, { lit: LIT });
    sheet(F + foot, R + 0.3);
    b.use(wall.skirting ?? 0x17171a, KIND.paint, { lit: LIT });
    sheet(F, F + foot, 0.012);
    if (band) {
      b.use(wall.band, KIND.paint, { lit: LIT });
      sheet(R - band, R + 0.01, 0.012, band);
    }
  }
}

// The openings in the floor: closed sides down to `rim`, a steel edge, and a glass railing but where an escalator arrives (`heads`).
function* wells(t, { y: F, rim, openings = [], heads = [], well = {} }, shape) {
  const { b } = t, first = shape.length - openings.length;
  if (!openings.length) return;
  yield;
  for (const { a, b: c, n, ring } of edges(shape)) {
    if (ring < first) continue;
    const into = [-n[0], 0, -n[1]], sheet = (y0, y1) => flat(b, [[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]], into);
    b.use(STEEL, KIND.steel, { lit: LIT });
    sheet(F - TRIM, F);
    b.use(well.color ?? 0xe9e8e3, KIND.panel, { lit: LIT });
    sheet(rim, F - TRIM);
  }
  yield;
  for (const { a, b: c, ring } of edges(shape, heads)) if (ring >= first) railing(t, F, a, c);
}

// Glass between steel posts with a round bar on top, from place to place.
export function railing(t, F, a, c, { high = 1.08, every = 1.25 } = {}) {
  const { b, g, plain } = t, long = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(long / (plain ? every * 2 : every))), at = (k, y) => [a[0] + (c[0] - a[0]) * k, F + y, a[1] + (c[1] - a[1]) * k];
  if (long < 0.05) return;
  const w = 0.022;
  b.use(STEEL, KIND.steel, { lit: LIT });
  for (let i = 0; i <= n; i++) {
    const [u, , v] = at(i / n, 0);
    b.box(u - w, u + w, F, F + high - 0.03, v - w, v + w, 'xXzZ');
  }
  b.beam(at(0, high), at(1, high), 0.06, 0.05);
  if (!plain) b.beam(at(0, 0.88), at(1, 0.88), 0.03, 0.03);
  g.use(GLASS, KIND.glass, { glow: 0.03, lit: LIT }).face([at(0, 0.07), at(1, 0.07), at(1, 0.86), at(0, 0.86)]);
  t.wall(a[0], a[1], c[0], c[1], F - 0.3, F + 1.2);
}
