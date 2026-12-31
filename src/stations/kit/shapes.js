// Shapes for the fronts of houses, made in code: walls with openings, mouldings, ledges, columns, windows with shutters, tile roofs. See README.md.
// Everything is in the metres of a front: x along it from left to right, as one sees it from the street, y up, z out to the street, 0 at the wall.
// `o` is what standing() in ../parts.js hands on, with the front as its frame. Nothing here needs three.js.

import earcut from 'earcut';
import { KIND } from '../../world/build.js';
import { standing } from '../parts.js';

// A frame for the front of a house: t is what a file gets, p and q are the two ends of the front on the ground, [x, z] in metres of the world, left to right as one sees it. Its floor lies `up` metres
// over the ground at its middle. make(o) gets what the file gets, but in the metres of the front, and `wide`, how long it is, and low(x, z), how high the ground is there.
export function facing(t, [p, q], make, up = 0.1) {
  const dx = q[0] - p[0], dz = q[1] - p[1], y = t.ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) + up;
  standing(t, p[0], y, p[1], Math.atan2(dz, dx), (o) => make({ ...o, wide: Math.hypot(dx, dz), low: (x, z) => t.ground(...o.at(x, z)) - y }));
}

// A place of the world in the metres of a front: [along, out].
export function local([[ax, az], [bx, bz]], [x, z]) {
  const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
  return [(x - ax) * dx + (z - az) * dz, (z - az) * dx - (x - ax) * dz];
}

// The other way round: a place in the metres of a front as a place of the world.
export function place([[ax, az], [bx, bz]], along, out) {
  const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
  return [ax + along * dx - out * dz, az + along * dz + out * dx];
}

// A wall at another angle, such as the side of a house at a lane: from the place p to q (both [x, z] in the metres of the front), left to right as one sees it.
// make(s) gets the same as a front: x along this wall, z out of it.
export function beside(o, p, q, make) {
  const dx = q[0] - p[0], dz = q[1] - p[1];
  standing(o, p[0], 0, p[1], Math.atan2(dz, dx), (s) => make({ ...s, wide: Math.hypot(dx, dz), low: (x, z) => o.low(...s.at(x, z)) }));
}

// A flat piece whose corners get more or less light than its colour: 1 is as it is, 0.6 lies in soft shade, as in a corner or below a ledge.
export function soft(b, points, light, normal = null, uvs = null) {
  const at = b.paint.length;
  b.face(points, normal, uvs);
  for (let i = 0; i < points.length; i++) for (let k = 0; k < 3; k++) b.paint[at + i * 4 + k] = Math.min(255, b.paint[at + i * 4 + k] * light[i]);
}

// An upright strip from x0 to x1 that gets from the light l0 at its foot to l1 at its top.
export const strip = (b, x0, x1, y0, y1, z, l0 = 1, l1 = 1) => soft(b, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [l0, l0, l1, l1]);

// The arch over an opening, from left to right: a piece of a circle that begins at the height y and is `rise` high in its middle, or half an oval if it is steeper.
export function arc(x0, x1, y, rise, n = 8) {
  const w = (x1 - x0) / 2;
  if (rise > w) return Array.from({ length: n + 1 }, (_, i) => [x0 + w - Math.cos((Math.PI * i) / n) * w, y + Math.sin((Math.PI * i) / n) * rise]);
  const r = (w * w + rise * rise) / (2 * rise), a = Math.asin(Math.min(1, w / r));
  return Array.from({ length: n + 1 }, (_, i) => [x0 + w + Math.sin(a * ((2 * i) / n - 1)) * r, y + rise - r + Math.cos(a * ((2 * i) / n - 1)) * r]);
}

// The outline of an opening, counter-clockwise from its lower left corner. rise: how high its round head is, or 0 for a straight one.
export const opening = (x0, x1, y0, y1, rise = 0, n = 8) => [[x0, y0], [x1, y0], ...(rise ? arc(x0, x1, y1 - rise, rise, n).reverse() : [[x1, y1], [x0, y1]])];

// A closed line through some places [x, y], bent softly at each of them: n pieces from one to the next. For fields of colour on a wall.
export function curved(points, n = 5) {
  const l = points.length;
  return points.flatMap((p, i) => {
    const [a, c, d] = [points[(i + l - 1) % l], points[(i + 1) % l], points[(i + 2) % l]];
    return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map((j) => 0.5 * (2 * p[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * c[j] - d[j]) * t * t + (3 * p[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); });
  });
}

// The way out of the wall as face() wants it: a direction that one hands over is not turned with the frame of the front.
export function ahead(b) {
  if (!b.move) return [0, 0, 1];
  const p = b.move(0, 0, 1), q = b.move(0, 0, 0);
  return [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
}

// A flat outline with holes, all of them counter-clockwise rings of [x, y]. deep: how far the holes go in, with sides that get darker towards the back.
export function plate(b, ring, holes = [], { z = 0, deep = 0, light = 1, from = 0.95, to = 0.62 } = {}) {
  const all = [ring, ...holes].flat(), starts = [];
  let n = ring.length;
  for (const h of holes) {
    starts.push(n);
    n += h.length;
  }
  const cut = earcut(all.flat(), starts), out = ahead(b);
  for (let i = 0; i < cut.length; i += 3) {
    const [p, q, r] = [all[cut[i]], all[cut[i + 1]], all[cut[i + 2]]], ccw = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
    soft(b, (ccw ? [p, q, r] : [p, r, q]).map(([x, y]) => [x, y, z]), [light, light, light], out);
  }
  if (deep) for (const h of holes) reveal(b, h, z, z - deep, from, to);
}

// The sides of an opening in a thick wall, from the depth z0 back to z1. l0, l1: how much light they get there.
export function reveal(b, hole, z0, z1, l0 = 0.95, l1 = 0.62) {
  hole.forEach((p, i) => {
    const q = hole[(i + 1) % hole.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > 0.001) soft(b, [[...p, z1], [...p, z0], [...q, z0], [...q, z1]], [l1, l0, l0, l1], null, [[0, z0 - z1], [0, 0], [l, 0], [l, z0 - z1]]);
  });
}

// An open space in a front, such as a balcony or a shop, seen from the street: its back at z0, its sides, what is over it and its floor, up to z1. The light gets
// less towards the back and the top. floor: false if it stands on the ground. It is made 1 cm larger than it is said, or its sides would lie in one
// plane with those of the pillars beside it, and flicker.
export function niche(b, ...[left, right, low, high, z0, z1, light = 0.7, floor = true]) {
  const x0 = left - 0.01, x1 = right + 0.01, y0 = low - 0.01, y1 = high + 0.01;
  strip(b, x0, x1, y0, y1, z0, light, light * 0.62);
  soft(b, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [light * 0.5, light * 0.5, 0.8, 0.8]);
  soft(b, [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], [0.95, light, light * 0.6, 0.8]);
  soft(b, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [light, 0.95, 0.8, light * 0.6]);
  if (floor) soft(b, [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], [1, 1, light, light]);
}

// For every corner of a line of places the way that all lines beside it take there, so that bends meet in one edge.
export function bends(line) {
  const n = line.slice(1).map((q, i) => {
    const p = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
  });
  return line.map((_, i) => {
    const a = n[Math.max(0, i - 1)], c = n[Math.min(n.length - 1, i)], k = 1 + a[0] * c[0] + a[1] * c[1];
    return [(a[0] + c[0]) / k, (a[1] + c[1]) / k];
  });
}

// Draws a profile along a line. place(u, v, k) puts a corner into the front: u, v on the plane of the line, k the other number of the profile.
function run(b, line, profile, place) {
  const m = bends(line), long = [0];
  for (let i = 1; i < line.length; i++) long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  let across = 0;
  for (let j = 1; j < profile.length; j++) {
    const [d0, k0, l0 = 1] = profile[j - 1], [d1, k1, l1 = 1] = profile[j], wide = Math.hypot(d1 - d0, k1 - k0);
    if (wide < 0.0005) continue;
    for (let i = 1; i < line.length; i++) {
      const at = (q, d, k) => place(line[q][0] + m[q][0] * d, line[q][1] + m[q][1] * d, k);
      soft(b, [at(i - 1, d0, k0), at(i, d0, k0), at(i, d1, k1), at(i - 1, d1, k1)], [l0, l0, l1, l1], null, [[long[i - 1], across], [long[i], across], [long[i], across + wide], [long[i - 1], across + wide]]);
    }
    across += wide;
  }
}

// A moulding on the wall along a line of [x, y] from left to right. profile: [how far above the line, how far out, light], from below to the top. ends: also its two ends, if the
// profile begins and ends at the wall.
export function moulding(b, line, profile, ends = false) {
  run(b, line, profile, (x, y, out) => [x, y, out]);
  if (!ends) return;
  const m = bends(line), light = profile.map(() => 0.7), at = (q) => profile.map(([d, out]) => [line[q][0] + m[q][0] * d, line[q][1] + m[q][1] * d, out]).reverse(), [top, ...rest] = at(0);
  soft(b, [top, ...rest.reverse()], light);
  soft(b, at(line.length - 1), light);
}

// A ledge along a line of [x, z] on the ground, from left to right as one sees it. profile: [how far out, how high, light], from below to the top. ends: also its two ends.
export function ledge(b, line, profile, ends = false) {
  run(b, line, profile, (x, z, y) => [x, y, z]);
  if (!ends) return;
  const m = bends(line), last = line.length - 1;
  for (let j = 1; j < profile.length; j++) {
    const [d0, y0, l0 = 1] = profile[j - 1], [d1, y1, l1 = 1] = profile[j];
    if (y1 - y0 < 0.0005) continue;
    const at = (q, d, y) => [line[q][0] + m[q][0] * d, y, line[q][1] + m[q][1] * d];
    soft(b, [at(0, 0, y0), at(0, d0, y0), at(0, d1, y1), at(0, 0, y1)], [l0, l0, l1, l1]);
    soft(b, [at(last, d0, y0), at(last, 0, y0), at(last, 0, y1), at(last, d1, y1)], [l0, l0, l1, l1]);
  }
}

// A profile of steps for ledge(): from the height y upwards, each step [how high it is, how far out]. The light is less below a step that stands out.
export function stepped(y, steps, shade = 0.62) {
  const out = [[0, y, shade]];
  for (const [high, far] of steps) {
    out.push([far, y, shade], [far, y + high, 1]);
    y += high;
  }
  out.push([0, y, 1]);
  return out;
}

// A square post from the ground up, its front at z = 0, open at the back. rings: ledges round it, each a profile as for ledge(). sides: x and X, its left and its right one, as far as
// one can see them: two houses may share a post, and each builds its half.
export function column(b, x0, x1, deep, y0, y1, rings = [], sides = 'xX') {
  const line = [[x0, 0], [x1, 0]];
  if (sides.includes('x')) line.unshift([x0, -deep]);
  if (sides.includes('X')) line.push([x1, -deep]);
  ledge(b, line, [[0, y0, 0.72], [0, y0 + Math.min(0.6, (y1 - y0) / 3), 1], [0, y1, 0.92]]);
  for (const ring of rings) ledge(b, line, ring, true);
}

// A window with a round head and louvred shutters below it, set into an opening of the same outline (see opening()).
// x0, x1, y0, y1, rise: the opening. bar: from where to where the crossbar between shutters and glass goes, in metres above y0. fields: where the louvres end and the
// solid panel begins, and the rail between the two louvred fields. paint: colour of the wood. panes: [across, up]. room: as for pane().
export function shutters(o, { x0, x1, y0, y1, rise, bar, fields, paint, dark, glass = 0x2a3947, panes = [5, 3], z = -0.05, room = 0 }) {
  const { b, plain } = o, side = 0.085, foot = 0.07, a0 = x0 + side, a1 = x1 - side, mid = (x0 + x1) / 2, low = y0 + foot, high = y0 + bar[0], over = y0 + bar[1], n = plain ? 4 : 8;
  // How far back the glass and the shutters lie, and how much they are larger than their holes: on weak devices the holes have no sides, and one would look past them.
  const [pit, leaf, lap] = plain ? [0.004, 0.004, 0.01] : [0.045, 0.03, 0];
  const light = opening(a0, a1, over, y1 - side * 0.8, rise * 0.86, n);
  // The frame, with one hole for the shutters and one for the glass.
  b.use(paint, 0, { night: 0.18 });
  plate(b, opening(x0, x1, y0, y1, rise, n), [opening(a0, a1, low, high), light], { z, deep: plain ? 0 : 0.045 });
  // The glass and its thin bars.
  b.use(glass, KIND.room, { night: 0.12, tint: room }); // old panes: they mirror less of the sky than KIND.glass
  plate(b, lap ? opening(a0 - lap, a1 + lap, over - lap, y1 - side * 0.8 + lap, rise * 0.86, n) : light, [], { z: z - pit });
  b.use(dark, 0, { night: 0.12 });
  const w = (a1 - a0) / 2, up = rise * 0.86, r = (w * w + up * up) / (2 * up), top = y1 - side * 0.8, head = (x) => top - r + Math.sqrt(Math.max(0, r * r - (x - mid) ** 2));
  for (let i = 1; i < panes[0]; i++) {
    const x = a0 + ((a1 - a0) * i) / panes[0];
    strip(b, x - 0.013, x + 0.013, over, head(x), z - pit + 0.015);
  }
  for (let i = 1; i < panes[1]; i++) {
    const y = over + ((top - over) * i) / panes[1], reach = y <= top - up ? w : Math.sqrt(Math.max(0, r * r - (y - top + r) ** 2));
    strip(b, mid - reach, mid + reach, y - 0.013, y + 0.013, z - pit + 0.017);
  }
  // Two leaves: stiles and rails, louvres above, a solid panel below.
  const [panel, rail] = fields.map((f) => y0 + f), stile = 0.075;
  for (const [l, r] of [[a0 - lap, mid - 0.006], [mid + 0.006, a1 + lap]]) {
    const rows = [[low + 0.1, panel - 0.05], [panel + 0.05, rail - 0.045], [rail + 0.045, high - 0.08]];
    b.use(paint, 0, { night: 0.18 });
    plate(b, opening(l, r, low - lap, high + lap), rows.map(([p, q]) => opening(l + stile, r - stile, p, q)), { z: z - leaf, deep: plain ? 0 : 0.03 });
    const back = z - (plain ? 0.005 : 0.058), [p, q] = rows[0];
    strip(b, l + stile, r - stile, p, q, back, 0.9, 0.78);
    for (const [s, e] of rows.slice(1)) {
      if (plain) b.use(paint, KIND.louver, { night: 0.18 }).face([[l + stile, s, back], [r - stile, s, back], [r - stile, e, back], [l + stile, e, back]], null, [[0, s * 2.6], [1, s * 2.6], [1, e * 2.6], [0, e * 2.6]]);
      else b.use(dark, 0, { night: 0.12 }).face([[l + stile, s, back], [r - stile, s, back], [r - stile, e, back], [l + stile, e, back]]);
    }
  }
  // The gap between the leaves is dark. The strip behind it is so wide that one does not look past it from the side.
  const far = z - leaf - 0.012;
  b.use(dark, 0).face([[mid - 0.07, low, far], [mid + 0.07, low, far], [mid + 0.07, high, far], [mid - 0.07, high, far]]);
}

// The slats of such shutters, one by one: they lean out at the foot, so that rain runs off.
export function slats(o, { x0, x1, y0, bar, fields, paint, z = -0.05 }) {
  const { b } = o, a0 = x0 + 0.085, a1 = x1 - 0.085, mid = (x0 + x1) / 2, high = y0 + bar[0], [panel, rail] = fields.map((f) => y0 + f), stile = 0.075, step = 0.057;
  b.use(paint, 0, { night: 0.18 });
  for (const [l, r] of [[a0 + stile, mid - 0.006 - stile], [mid + 0.006 + stile, a1 - stile]]) {
    for (const [s, e] of [[panel + 0.05, rail - 0.045], [rail + 0.045, high - 0.08]]) {
      const n = Math.max(1, Math.round((e - s) / step)), h = (e - s) / n;
      for (let i = 0; i < n; i++) {
        const y = s + h * i, front = z - 0.034, back = z - 0.056;
        soft(b, [[l, y, front], [r, y, front], [r, y + h * 0.82, back], [l, y + h * 0.82, back]], [1.06, 1.06, 0.74, 0.74]);
        soft(b, [[l, y + h * 0.1, back], [r, y + h * 0.1, back], [r, y, front], [l, y, front]], [0.3, 0.3, 0.55, 0.55]);
      }
    }
  }
}

// A straight window: a frame, glass behind it, bars. bars: [upright ones, level ones] as parts of the opening from 0 to 1. room: how bright a room behind it is after dark.
// deep: how far the glass lies behind the frame. On weak devices walls have no holes and windows lie 1.4 cm before them, so there it is 1 cm, or the wall would hide the glass.
// glass: null leaves it out, where a picture lies in its place.
export function pane(o, { x0, x1, y0, y1, z = -0.08, side = 0.06, frame, glass = 0x2b3a44, bars = [[], []], bar = 0.035, light = 0.12, deep = o.plain ? 0.01 : 0.03, room = 0 }) {
  const { b, plain } = o, a0 = x0 + side, a1 = x1 - side, l = y0 + side, h = y1 - side, rail = Math.min(0.012, deep * 0.4); // the bars lie before the glass
  b.use(frame, 0, { night: 0.18 });
  if (side) plate(b, opening(x0, x1, y0, y1), [opening(a0, a1, l, h)], { z, deep: plain ? 0 : deep });
  if (side && z > 0.02 && !plain) b.box(x0, x1, y0, y1, 0, z, 'xXyY'); // a frame that stands out from the wall
  for (const f of bars[0]) strip(b, a0 + (a1 - a0) * f - bar / 2, a0 + (a1 - a0) * f + bar / 2, l, h, z - rail);
  for (const f of bars[1]) strip(b, a0, a1, l + (h - l) * f - bar / 2, l + (h - l) * f + bar / 2, z - rail * 0.8);
  if (glass === null) return;
  b.use(glass, KIND.room, { night: light, tint: room }); // it mirrors less of the blue sky than KIND.glass
  strip(b, a0, a1, l, h, z - deep, 1, 0.8);
}

// A window with a round head: its frame, glass behind it, bars as for pane(). They end at the round.
export function arched(o, { x0, x1, y0, y1, rise = (x1 - x0) / 2, z = -0.08, side = 0.06, frame, glass = 0x2b3a44, bars = [[], []], bar = 0.035, light = 0.12, deep = o.plain ? 0.01 : 0.03, room = 0 }) {
  const { b, plain } = o, n = plain ? 4 : 8, a0 = x0 + side, a1 = x1 - side, l = y0 + side, h = y1 - side, w = (a1 - a0) / 2, mid = (x0 + x1) / 2, up = Math.min(w, rise - side * 0.5), r = (w * w + up * up) / (2 * up), hole = opening(a0, a1, l, h, up, n), rail = Math.min(0.012, deep * 0.4);
  b.use(frame, 0, { night: 0.18 });
  plate(b, opening(x0, x1, y0, y1, rise, n), [hole], { z, deep: plain ? 0 : deep });
  for (const f of bars[0]) { const x = a0 + (a1 - a0) * f; strip(b, x - bar / 2, x + bar / 2, l, h - r + Math.sqrt(Math.max(0, r * r - (x - mid) ** 2)) - 0.01, z - rail); }
  for (const f of bars[1]) { const y = l + (h - l) * f, wide = y <= h - up ? w : Math.sqrt(Math.max(0, r * r - (y - h + r) ** 2)); strip(b, mid - wide, mid + wide, y - bar / 2, y + bar / 2, z - rail * 0.8); }
  b.use(glass, KIND.room, { night: light, tint: room });
  plate(b, plain ? opening(a0 - 0.01, a1 + 0.01, l - 0.01, h + 0.01, up, n) : hole, [], { z: z - deep });
}

// A sloping roof of clay tiles from the eaves at z0, y0 up to the ridge at z1, y1 (z1 lies behind, so it is less). The rows of tiles run down it.
export function tiles(b, x0, x1, z0, y0, z1, y1, color, night = 0.1, kind = KIND.clay) {
  const long = Math.hypot(z1 - z0, y1 - y0), [l, r] = z1 < z0 ? [x0, x1] : [x1, x0]; // a slope to the back looks the other way
  b.use(color, kind, { night }).face([[l, y0, z0], [r, y0, z0], [r, y1, z1], [l, y1, z1]], null, [[l, 0], [r, 0], [r, long], [l, long]]);
}

// The same of metal sheets, whose ribs run down the slope.
export const tin = (b, x0, x1, z0, y0, z1, y1, color, night = 0.12) => tiles(b, x0, x1, z0, y0, z1, y1, color, night, KIND.ribs);

// The lower ends of its rows, as round as they are: half pipes that stick out of the slope, each with its pale mouth, and what one sees of them from below. every: metres from row to row.
export function eaves(b, x0, x1, z0, y0, z1, y1, color, { every = 0.21, long = 0.7, mouth = 0x81766f, r = 0.075 } = {}) {
  const n = Math.round((x1 - x0) / every), l = Math.hypot(z1 - z0, y1 - y0), sz = (z1 - z0) / l, sy = (y1 - y0) / l, ring = [0, 0.25, 0.5, 0.75, 1].map((t) => [-Math.cos(Math.PI * t) * r, Math.sin(Math.PI * t) * r]);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n, at = ([u, v], s) => [x + u, y0 + sy * s + v, z0 + sz * s], tone = 0.86 + ((i * 7) % 5) * 0.06;
    b.use(color, 0, { night: 0.12 });
    for (let k = 1; k < ring.length; k++) soft(b, [at(ring[k - 1], -0.03), at(ring[k], -0.03), at(ring[k], long), at(ring[k - 1], long)], [tone, tone, tone * 0.9, tone * 0.9]);
    b.use(mouth, 0, { night: 0.12 }).face(ring.map((p) => at(p, -0.03)).reverse());
  }
  b.use(color, 0, { night: 0.12 });
  soft(b, [[x0, 0.08], [x1, 0.08], [x1, -0.028], [x0, -0.028]].map(([x, s]) => [x, y0 + sy * s, z0 + sz * s]), [0.4, 0.4, 0.55, 0.55]);
}
