// A ticket hall with any outline: slanted walls, openings in its floor through which one sees the platforms, a ceiling with fields of
// its own. A station calls it in `above` of its room, see bukitbintang/concourse.js: from such a hall one walks on down to the platforms.
// All places are [along the platform, across it]. Nothing here needs three.js.

import { toWorld } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { GLASS, LAMP } from '../parts.js';
import { behind, clip, edges, pieces, spans, within } from './outline.js';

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
  const { b, own = b } = t, { parts, rest } = split(shape[0], floor.parts ?? [], shape.slice(1));
  for (const q of pieces(shape, LAP)) t.floor(q.map(([u, v]) => [u, F, v]));
  for (const { rings, color, kind = floor.kind ?? KIND.tile, shine = floor.shine ?? 1, long = 1 } of [{ rings: rest, ...floor }, ...parts]) {
    yield;
    // tile: how long one tile is, when the floor has the calm surface of the panels. There one is 1.2 x 0.9 m. Other tiles are 0.6 m wide, and
    // `long` times as long, along the hall.
    const [p, r] = kind === KIND.panel && floor.tile ? [1.2 / floor.tile, 0.9 / floor.tile] : [1, 1 / long];
    // shine: below 1 it mirrors less of the lamps. That depends on its light (materials.js), so the rest of its light comes as glow.
    const all = floor.lit ?? LIT, lit = shine < 1 && own === b ? Math.min(all, shine / 1.6) : all;
    own.use(color, kind, { lit, glow: (all - lit) / 2.4 });
    // The tiles mirror rows of lamps along their first direction. The lines of light run across the hall, so that is across it too.
    for (const q of pieces(rings)) flat(own, q.map(([u, v]) => [u, F, v]), UP, q.map(([u, v]) => [v * p, u * r]));
  }
}

// parts: fields with a look of their own. `up`: so much higher or lower than the rest. `slats`: beams across the hall, so many metres from one to the
// next, under a dark ceiling; side: the colour of their sides, where it is another one. lines: strips of light across the hall, and `joint` metres wide a dark gap between two of them. holes: where stairs
// to the street go through it.
function* ceilings(t, { y: F, high, ceiling }, shape) {
  const { b, plain } = t, R = F + high, { parts, rest } = split(shape[0], ceiling.parts ?? [], [...shape.slice(1), ...(ceiling.holes ?? [])]);
  const cover = (rings, y, across) => { for (const q of pieces(rings)) flat(b, q.map(([u, v]) => [u, y, v]), DOWN, across ? q.map(([u, v]) => [v, u]) : null); };
  b.use(ceiling.color, ceiling.kind ?? KIND.panel, { lit: 0.55 });
  cover(rest, R + (ceiling.up ?? 0));
  for (const { rings, color, side = color, kind, up = 0, slats, wide = 0.11, deep = 0.2 } of parts) {
    yield;
    const y = R + up;
    if (!slats || plain) {
      b.use(color, slats ? KIND.louver : kind ?? KIND.panel, { lit: 0.5 });
      cover(rings, y, slats);
    } else {
      b.use(0x141210, KIND.paint, { lit: 0.3 });
      cover(rings, y + deep);
      const us = rings[0].map((p) => p[0]), from = Math.min(...us), to = Math.max(...us), n = Math.floor((to - from) / slats);
      for (const [hex, faces] of [[side, 'xX'], [color, 'y']]) {
        b.use(hex, KIND.plain, { lit: 0.55 });
        for (let i = 0; i < n; i++) {
          const u = from + slats * (i + 0.5);
          for (const [v0, v1] of spans(rings, u)) b.box(u - wide / 2, u + wide / 2, y, y + deep, v0, v1, faces);
        }
      }
    }
    const top = slats && !plain ? y + deep : y;
    if (Math.abs(top - R) > 0.005) sides(b, rings[0], shape, y, top, R + (ceiling.up ?? 0));
  }
  yield;
  for (const { u0, u1, v0, v1, every, joint, up = 0 } of ceiling.lines ?? []) {
    const n = Math.max(1, Math.round((u1 - u0) / (plain && every < 3 ? every * 2 : every))), at = (i) => u0 + ((u1 - u0) * i) / n;
    const across = (u, draw) => { for (const [a, c] of spans([shape[0], ...shape.slice(1), ...(ceiling.holes ?? [])], u)) { const [p, q] = [Math.max(a + 0.35, v0), Math.min(c - 0.35, v1)]; if (q - p > 0.6) draw(p, q); } };
    b.use(LAMP, 0, { glow: 0.95 });
    for (let i = 0; i < n; i++) { const u = at(i + 0.5); across(u, (p, q) => b.box(u - 0.04, u + 0.04, R + up - 0.03, R + up, p, q, 'yxXzZ')); }
    if (!joint || plain) continue;
    b.use(0x1b1a1a, KIND.paint, { lit: 0.5 });
    for (let i = 1; i < n; i++) { const u = at(i); across(u, (p, q) => b.box(u - joint / 2, u + joint / 2, R + up - 0.006, R + up, p, q, 'y')); }
  }
  b.use(LAMP, 0, { glow: 0.95 });
  for (const [i, { at, up = 0 }] of (ceiling.lamps ?? []).entries()) {
    if (i % 40 === 0) yield;
    spot(b, at, R + up);
  }
  // Long dark beams under it.
  b.use(0x232224, KIND.paint, { lit: LIT });
  for (const [u0, u1, v0, v1, deep] of ceiling.beams ?? []) b.box(u0, u1, R - deep, R + 0.02, v0, v1, 'xXyzZ');
}

// The closed sides of a field of the ceiling that lies higher or lower than the ceiling around it, R. A lower one needs none where it ends at a wall.
// A higher one does: the wall may end at R, when somebody else draws it. There it begins a little lower and before the wall.
function sides(b, field, shape, y, top, R) {
  b.use(0x1b1a19, KIND.paint, { lit: LIT });
  for (const { a, b: c, n } of edges([field])) {
    const sheet = (lo, hi, k, off = 0) => flat(b, [[a, lo], [c, lo], [c, hi], [a, hi]].map(([p, h]) => [p[0] + n[0] * off, h, p[1] + n[1] * off]), [n[0] * k, 0, n[1] * k]), open = within(shape, (a[0] + c[0]) / 2 - n[0] * 0.05, (a[1] + c[1]) / 2 - n[1] * 0.05);
    if (top > R) sheet(Math.max(y, R) - (open ? 0 : 0.02), top, 1, open ? 0 : 0.04);
    if (y < R && open) sheet(y, R, -1);
  }
}

// A round lamp in the ceiling. It hangs down a little, so that one sees it from far away too.
function spot(b, [u, v], y) {
  const ring = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [0.08 * Math.cos(a), 0.08 * Math.sin(a)]; }), low = y - 0.035;
  flat(b, ring.map(([p, q]) => [u + p, low, v + q]), DOWN);
  ring.forEach(([p, q], i) => { const [r, s] = ring[(i + 1) % 6]; flat(b, [[u + p, low, v + q], [u + r, low, v + s], [u + r * 1.2, y, v + s * 1.2], [u + p * 1.2, y, v + q * 1.2]], [p + r, 0, q + s]); });
}

// White shiny panels with a dark foot and a dark band that leans over to the ceiling. gaps: where a way begins. leave: walls that somebody
// else draws, as rectangles their middle lies in; people still bump into them. wall.smooth: such rectangles for walls without joints.
function* walls(t, { y: F, high, wall, gaps = [], leave = [] }, shape) {
  const { b: usual, own: b = usual } = t, R = F + high, foot = 0.25, band = wall.band === undefined ? 0 : 0.42, lean = band * 1.25, joint = 0.9 / (wall.joint ?? 2.3);
  const all = edges(shape, [...gaps, ...behind(shape)]).map((e) => ({ ...e, drawn: !leave.some((box) => boxed(middle([e.a, e.b]), box)) }));
  let n = 0;
  for (const piece of all) {
    const { a, b: c, n: to, drawn } = piece;
    if (n++ % 6 === 0) yield;
    t.wall(...a, ...c, F - 0.5, R + 0.5);
    if (!drawn) continue;
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]), out = [to[0], 0, to[1]], [p, q] = ends(all, piece, lean);
    const at = (end, { into }, off, y) => [end[0] + into[0] * off, y, end[1] + into[1] * off];
    const sheet = (y0, y1, off = 0, over = off) => flat(b, [at(a, p, off, y0), at(c, q, off, y0), at(c, q, over, y1), at(a, p, over, y1)], out,
      [[0, (y0 - F) * joint], [long, (y0 - F) * joint], [long, (y1 - F) * joint], [0, (y1 - F) * joint]]);
    b.use(wall.color, wall.smooth?.some((box) => boxed(middle([a, c]), box)) ? KIND.paint : wall.kind ?? KIND.panel, { lit: wall.lit ?? LIT });
    sheet(F + foot - 0.1, R + 0.3); // it goes on behind its foot, which stands a little before it
    b.use(wall.skirting ?? 0x17171a, KIND.paint, { lit: LIT });
    sheet(F, F + foot, 0.012);
    // At a way out one sees its end from the side.
    for (const [end, side, k] of [[a, p, -1], [c, q, 1]]) if (side.open) flat(b, [at(end, side, 0, F), at(end, side, 0.012, F), at(end, side, 0.012, F + foot), at(end, side, 0, F + foot)], [((c[0] - a[0]) / long) * k, 0, ((c[1] - a[1]) / long) * k]);
    if (band) {
      b.use(wall.band, KIND.paint, { lit: LIT });
      sheet(R - band, R + 0.01, 0.012, lean);
      for (const [end, side, k] of [[a, p, -1], [c, q, 1]]) {
        if (side.open) flat(b, [at(end, side, 0, R - band), at(end, side, lean, R + 0.01), at(end, side, 0, R + 0.01)], [((c[0] - a[0]) / long) * k, 0, ((c[1] - a[1]) / long) * k]);
      }
    }
  }
}

// What hangs before a wall goes on at its two ends: `into`, so far into the room for each metre before the wall. Around a corner that is the place
// where the lines before both walls meet. open: nothing goes on there, one sees its end.
function ends(all, wall, most) {
  const { a, b, n, ring } = wall, long = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
  const list = [[a, 'b', 'a', -1], [b, 'a', 'b', 1]].map(([end, near, far, k]) => {
    const next = all.find((e) => e !== wall && e.ring === ring && same(e[near], end));
    if (!next) return { into: n, open: true };
    if (!next.drawn) return { into: n, open: (next[far][0] - end[0]) * n[0] + (next[far][1] - end[1]) * n[1] < 1e-6 }; // in a corner of the room it ends at that wall
    const both = Math.max(0.5, 1 + n[0] * next.n[0] + n[1] * next.n[1]), into = [(n[0] + next.n[0]) / both, (n[1] + next.n[1]) / both];
    return { into, open: false, short: -(into[0] * along[0] + into[1] * along[1]) * k * most };
  });
  // In a narrow niche the two would pass each other: there they simply go into the walls beside them.
  return (list[0].short ?? 0) + (list[1].short ?? 0) < long ? list : list.map((e) => (e.short > 0 ? { into: n, open: false } : e));
}

// The openings in the floor: a railing but where an escalator arrives (`heads`), of glass, or the plan's own `railing(t, F, a, c, n)`, closed sides down to `rim` with a steel edge. Without a
// `rim` the room below draws the sides.
function* wells(t, { y: F, rim, openings = [], heads = [], well = {}, railing: rail = railing }, shape) {
  const { b } = t, first = shape.length - openings.length;
  if (!openings.length) return;
  yield;
  if (rim !== undefined) for (const { a, b: c, n, ring } of edges(shape)) {
    if (ring < first) continue;
    const into = [-n[0], 0, -n[1]], sheet = (y0, y1) => flat(b, [[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]], into);
    b.use(STEEL, KIND.steel, { lit: LIT });
    sheet(F - TRIM, F);
    b.use(well.color ?? 0xe9e8e3, KIND.panel, { lit: LIT });
    sheet(rim, F - TRIM);
  }
  for (const { a, b: c, n, ring, turn } of edges(shape, heads)) { // turn: how the side goes on at both ends, for bars that go round the corners
    if (ring < first) continue;
    yield;
    rail(t, F, a, c, n, turn);
  }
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
