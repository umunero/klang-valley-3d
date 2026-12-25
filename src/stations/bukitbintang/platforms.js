// The two platforms of the MRT station Bukit Bintang, 13.5 m one above the other: glass doors with green signs, white columns with a
// red stripe and lit adverts, pale granite and black polished stone, slats under the ceiling, and one red wall from the hall down to
// the lower platform. Built after photos of Wikimedia Commons, the sizes measured in them, see docs/places/bukitbintang-platforms.md.
// The escalators, the stairs, the lift and the hall are in concourse.js. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { pieces } from '../hall/outline.js';
import { board, boardAcross } from '../parts.js';
import { DOORS, ROOM, at, kit, ramp, range } from './kit.js';
import { BLACK, CEILINGS, COLUMNS, FLOORS, HALL_RED, LIFT, OPENINGS, PLATFORM, RED, SHAFT } from './plan.js';
import { LAMPS, mirrorMaterial } from './mirror.js';
import { redWall } from './redwall.js';
import { ABOVE, openings, railings, shaft } from './shaft.js';
import { TALL, WIDE } from './signs.js';

const { u0: EAST, u1: WEST } = PLATFORM;
const BACK = PLATFORM.doors - RED; // how deep the room is

// Colours, by eye.
const WHITE = 0xdedfdc, FASCIA = 0xb4b2ac, FRAME = 0x24272a, PANE = 0x0b0c0f, SKIRT = 0x141416, STRIPE = 0xc4261f, JOINT = 0x55524c;
const GRANITE = 0xa8a6a1, BLACKSTONE = 0x1a1b1c, CREAM = 0xe2e1da, GROOVE = 0x4c4844, STEEL = 0xa7a8a6;
const PANEL = 0xa3a09a, SLAT = 0xbdae9d, SLATSIDE = 0x514b46, DARK = 0x1b1b1b, LAMP = 0xfff8ea;

// The platform doors: half of an opening with its frame, how high it is, and the metal above it.
const DOOR = { half: 1.09, high: 2.21, top: 3.12, joint: 2.73, out: 0.1 };
const COLUMN = { half: 0.885, deep: 0.85 };
// Along the doors the ceiling is lower and smooth. Behind it comes a dark gap, then the slats.
const LOW = { high: DOOR.top, to: 2.4, tall: 1.9, gap: 2.53 };
const TACTILE = [2.13, 2.43];
// Which picture hangs between two doors without a column, and on which column: from east to west, on the lower platform and on the upper one.
const POSTERS = [[1, 2, null, 0, 1, null, 2, 0], [0, null, 2, 1, null, 0, 1, 2]];
const PHONE = [5, 1]; // the column with the telephone instead of a screen
const screenOn = (level, i) => (i === PHONE[level] ? null : TALL[(i + level) % TALL.length]);
const FLAT = [[EAST, -31], [-22.2, SHAFT.u0], [SHAFT.u1, 22.2]]; // where the lower platform has smooth panels instead of slats

// ---------- the wall with the doors ----------

function* doorWall(k) {
  const { b, F, doors, plain, lit } = k, posters = POSTERS[k.level];
  const y = (h) => F + h, wide = 1.87;
  let from = EAST, n = 0;
  for (const m of [...doors, null]) {
    const to = m === null ? WEST : m - DOOR.half, end = from === EAST || m === null, c = (from + to) / 2;
    const column = COLUMNS.platform.some((u) => u > from && u < to);
    // The fixed panes between two doors, black, with thin upright frames.
    b.use(PANE, KIND.glass, { lit: 0.5 });
    k.along(from, to, y(0.1), y(DOOR.high), at(0), ROOM);
    b.use(FRAME, KIND.steel, { lit });
    k.block(from, to, y(0), y(0.1), 0, 0.05, 'zY');
    if (!plain && !column) for (const u of end ? [c] : [c - 0.55, c + 0.55]) k.block(u - 0.02, u + 0.02, y(0.1), y(DOOR.high), 0, 0.025, 'xXz');
    if (!column && !end) {
      const picture = posters[n++ % posters.length];
      if (picture !== null) board(k, WIDE[picture], [[c + 1.66, y(0.12), at(0.03)], [c - 1.66, y(0.12), at(0.03)], [c - 1.66, y(2.19), at(0.03)], [c + 1.66, y(2.19), at(0.03)]]);
    }
    from = m + DOOR.half;
    if (m === null) break;
    yield;
    // The frame of the opening, and the box above it.
    b.use(FRAME, KIND.steel, { lit });
    for (const s of [-1, 1]) k.block(m + s * 1.0, m + s * DOOR.half, y(0), y(DOOR.high), -0.02, 0.07, 'xXz');
    // The sign, and the white lamp under it that blinks when the doors close. The reader looks at the doors: + u is on the left.
    k.block(m - 0.89, m + 1.04, y(2.31), y(2.71), DOOR.out, DOOR.out + 0.035, 'xXyYz');
    board(k, k.level ? 'door1' : 'door2', [[m + 1.02, y(2.33), at(DOOR.out + 0.04)], [m - 0.87, y(2.33), at(DOOR.out + 0.04)], [m - 0.87, y(2.69), at(DOOR.out + 0.04)], [m + 1.02, y(2.69), at(DOOR.out + 0.04)]]);
    b.use(LAMP, KIND.plain, { glow: 0.55 });
    k.block(m - 0.11, m + 0.22, y(2.265), y(2.31), DOOR.out, DOOR.out + 0.05, 'xXyz');
    if (!plain) {
      b.use(JOINT, KIND.plain, { lit: 0.5 });
      for (const [u, h0, h1] of [[1.21, 2.21, 2.73], [-1.07, 2.21, 2.73], [wide, 2.73, 3.12], [-wide, 2.73, 3.12], [0, 2.73, 3.12]]) k.along(m + u - 0.006, m + u + 0.006, y(h0), y(h1), at(DOOR.out + 0.003), ROOM);
    }
  }
  // The pale metal above the doors, in one piece from end to end. The line of light in front of it shows on it as a soft stripe.
  b.use(FASCIA, KIND.paint, { lit });
  const rows = [2.21, 2.5, 2.73, 2.86, 2.95, 3.12], bright = [[2.21, 0.86], [2.5, 0.96], [2.73, 1.0], [2.86, 1.26], [2.95, 1.3], [3.12, 0.9]];
  k.shade((u, h) => ramp(h - F, bright), () => {
    for (let i = 1; i < rows.length; i++) k.along(EAST, WEST, y(rows[i - 1]), y(rows[i]), at(DOOR.out), ROOM);
  });
  b.use(FRAME, KIND.steel, { lit });
  k.ceiling(EAST, WEST, at(DOOR.out), at(-0.06), y(DOOR.high));
  b.use(JOINT, KIND.plain, { lit: 0.5 });
  k.along(EAST, WEST, y(2.724), y(2.736), at(DOOR.out + 0.003), ROOM);
}

// ---------- the columns ----------

function columns(k) {
  const { b, F, plain, lit, level } = k, { half, deep } = COLUMN, y = (h) => F + h;
  COLUMNS.platform.forEach((c, i) => {
    b.use(SKIRT, KIND.glass, { lit: 0.6 });
    k.block(c - half - 0.012, c + half + 0.012, y(0), y(0.2), 0, deep + 0.012, 'xXYz');
    b.use(SKIRT, KIND.plain, { lit: 0.3 });
    k.block(c - half + 0.02, c + half - 0.02, y(2.19), y(2.25), 0, deep - 0.02, 'xXz');
    b.use(WHITE, KIND.paint, { lit });
    k.shade((u, h, v) => ramp(h - F, [[0.2, 0.9], [2.19, 1.04], [2.6, 1.08], [3.12, 1]]) * (v > at(0.2) ? 0.82 : 1), () => {
      k.block(c - half, c + half, y(0.2), y(2.19), 0, deep, 'xXYz');
      k.block(c - half, c + half, y(2.25), y(DOOR.top), 0, deep, 'xXyz');
    });
    b.use(STRIPE, KIND.paint, { lit });
    for (const s of [-1, 1]) k.across(c + s * (half + 0.004), y(0.2), y(DOOR.top), at(0.55), at(0.67), s);
    // The lines of light shine on the upper part, as far as it stands beside them.
    b.use(JOINT, KIND.plain, { lit: 0.5 });
    if (!plain) for (const u of [-0.62, 0.62]) k.along(c + u - 0.005, c + u + 0.005, y(2.25), y(DOOR.top), at(deep + 0.003), ROOM);
    // A screen with an advert in a black case, or a telephone for help.
    const screen = screenOn(level, i);
    b.use(PANE, KIND.steel, { lit: 0.6 });
    k.block(c - 0.575, c + 0.575, y(0.21), y(2.19), deep, deep + 0.05, 'xXYz');
    if (!screen) {
      b.use(0xe0b416, KIND.paint, { lit });
      k.block(c - 0.14, c + 0.14, y(1.05), y(1.5), deep + 0.05, deep + 0.14, 'xXyYz');
      b.use(SKIRT, KIND.plain, { lit });
      k.block(c - 0.03, c + 0.03, y(1.12), y(1.44), deep + 0.14, deep + 0.18, 'xXyYz');
      board(k, 'help', [[c + 0.17, y(1.56), at(deep + 0.056)], [c - 0.17, y(1.56), at(deep + 0.056)], [c - 0.17, y(1.985), at(deep + 0.056)], [c + 0.17, y(1.985), at(deep + 0.056)]]);
    } else {
      board(k, screen, [[c + 0.475, y(0.31), at(deep + 0.055)], [c - 0.475, y(0.31), at(deep + 0.055)], [c - 0.475, y(2), at(deep + 0.055)], [c + 0.475, y(2), at(deep + 0.055)]]);
      b.use(0x33363a, KIND.steel, { lit });
      if (!plain) for (const h of [2.105, 2.13, 2.155, 2.18]) k.along(c - 0.5, c + 0.5, y(h - 0.007), y(h + 0.003), at(deep + 0.053), ROOM);
    }
    // Nobody walks through a column.
    k.wall(c - half, at(0), c - half, at(deep + 0.05), y(0), y(2.3));
    k.wall(c - half, at(deep + 0.05), c + half, at(deep + 0.05), y(0), y(2.3));
    k.wall(c + half, at(0), c + half, at(deep + 0.05), y(0), y(2.3));
  });
}

// ---------- the floor ----------

// Tiles are drawn by the surface itself, one every 0.6 m of its own measure. So a strip of another width gets its measure stretched.
const TILE = 0.6;
function tiles(k, u0, u1, d0, d1, F, { long = TILE, from = u0, wide = TILE, across = d0 } = {}) {
  if (u1 - u0 < 0.001 || d1 - d0 < 0.001) return;
  const m = (u) => ((u - from) / long) * TILE, n = (d) => ((d - across) / wide) * TILE;
  k.floor(u0, u1, at(d0), at(d1), F, [[m(u0), n(d0)], [m(u1), n(d0)], [m(u1), n(d1)], [m(u0), n(d1)]]);
}

function* floor(k) {
  const { b, F, doors, plain, lit, level } = k, [ba, bb] = level ? BLACK.upper : BLACK.lower, black = PLATFORM.doors - BLACK.lower[3];
  const granite = () => b.use(GRANITE, KIND.tile, { lit }), stone = () => b.use(BLACKSTONE, KIND.tile, { lit });
  // In front of the doors: the steel sill, the black field with its white arrow, and pale tiles between two fields.
  b.use(STEEL, KIND.steel, { lit });
  k.floor(EAST, WEST, at(-0.09), at(0.1), F);
  let from = EAST;
  for (const m of [...doors, null]) {
    const to = m === null ? WEST : m - 1, middle = m === null || from === EAST ? null : (from + to) / 2;
    granite();
    for (const [d0, d1] of [[0.1, 0.79], [0.79, 1.39]]) tiles(k, from, to, d0, d1, F, { from: middle ?? (from === EAST ? to : from), wide: d1 - d0 });
    if (m === null) break;
    from = m + 1;
    yield;
    const field = (points, up) => flat(b, points.map(([u, d]) => [m + u, F + up, at(d)]), [0, 1, 0], points.map(([u, d]) => [m + u, d]));
    if (plain) {
      b.use(BLACKSTONE, KIND.glass, { lit });
      field([[-1, 0.1], [1, 0.1], [1, 1.39], [-1, 1.39]], 0);
    } else {
      b.use(BLACKSTONE, KIND.glass, { lit });
      field([[-0.79, 0.1], [0.79, 0.1], [0.79, 0.73], [1, 1.39], [-1, 1.39], [-0.79, 0.73]], 0);
      b.use(CREAM, KIND.stone, { lit });
      for (const s of [-1, 1]) field([[s * 0.79, 0.1], [s, 0.1], [s, 1.39], [s * 0.79, 0.73]], 0);
    }
    b.use(CREAM, KIND.stone, { lit });
    field([[-0.385, 0.2], [0.385, 0.2], [0, 0.75]], 0.003);
  }
  yield;
  // The strips along the platform: two of tiles, the one with grooves for people who cannot see, and one more of tiles.
  granite();
  for (const [d0, d1] of [[1.39, 1.84], [1.84, TACTILE[0]], [TACTILE[1], black]]) tiles(k, EAST, WEST, d0, d1, F, { from: 0, wide: d1 - d0 });
  yield* grooves(k, EAST, WEST, TACTILE[0]);
  // The rest: pale at both ends, black and polished around the escalators. Openings are left free.
  const holes = level ? OPENINGS.upper : [], cross = [-30.45, -30.15];
  const field = (a, c) => pieces([[[a, RED], [c, RED], [c, at(black)], [a, at(black)]], ...holes.filter((h) => h[0][0] >= a && h[1][0] <= c)]);
  for (const [a, c, dark] of [[EAST, cross[0], false], [cross[1], ba, false], [ba, bb, true], [bb, WEST, false]]) {
    for (const q of field(a, c)) {
      if (dark) stone(); else granite();
      // The long black tiles lie across the platform, every other row half a tile further.
      if (!dark || plain) { tiles(k, q[0][0], q[2][0], PLATFORM.doors - q[2][1], PLATFORM.doors - q[0][1], F, { from: 0, across: black }); continue; }
      const d0 = PLATFORM.doors - q[2][1], d1 = PLATFORM.doors - q[0][1];
      for (let i = Math.floor((d0 - black) / TILE + 1e-6); black + i * TILE < d1 - 1e-6; i++) {
        tiles(k, q[0][0], q[2][0], Math.max(d0, black + i * TILE), Math.min(d1, black + (i + 1) * TILE), F, { long: TILE * 2, from: (i % 2) * TILE, across: black });
      }
      yield;
    }
  }
  // Another strip with grooves leads across to the lift.
  b.use(GROOVE, KIND.paint, { lit });
  k.floor(...cross, at(black), RED, F);
  if (!plain) for (const s of [0, 1, 2, 3]) { b.use(0x67625c, KIND.paint, { lit }); k.floor(cross[0] + 0.02 + s * 0.072, cross[0] + 0.064 + s * 0.072, at(TACTILE[1]), RED, F + 0.003); }
}

// The strip with grooves: four long ribs in every tile of 0.3 m.
function* grooves(k, u0, u1, d) {
  const { b, F, plain, lit } = k;
  b.use(GROOVE, KIND.paint, { lit });
  k.floor(u0, u1, at(d), at(d + 0.3), F);
  if (plain) return;
  b.use(0x67625c, KIND.paint, { lit });
  let n = 0;
  for (let u = u0; u < u1 - 0.29; u += 0.3) {
    if (++n % 40 === 0) yield;
    for (let i = 0; i < 4; i++) k.floor(u + 0.015, u + 0.285, at(d + 0.02 + i * 0.072), at(d + 0.064 + i * 0.072), F + 0.003);
  }
}

// ---------- the ceilings ----------

function* ceiling(k) {
  const { b, F, plain, lit, level } = k, y = (h) => F + h, tall = [SHAFT.u0, SHAFT.u1];
  // The smooth one along the doors, with two lines of light. In the middle of the lower platform it ends earlier, the room is high there.
  const strip = level ? [[EAST, WEST, LOW.to]] : [[EAST, tall[0], LOW.to], [...tall, LOW.tall], [tall[1], WEST, LOW.to]];
  b.use(PANEL, KIND.screen, { lit });
  k.shade((u, h, v) => ramp(PLATFORM.doors - v, [[0.1, 0.95], [0.35, 1.25], [0.85, 0.92], [1.3, 1.22], [1.7, 1.22], [2.4, 0.86]]), () => {
    for (const [a, c, to] of strip) {
      const ds = [DOOR.out, 0.35, 0.85, 1.38, 1.57, to];
      for (let i = 1; i < ds.length; i++) if (i !== 4) k.ceiling(a, c, at(ds[i - 1]), at(ds[i]), y(LOW.high));
    }
  });
  yield;
  b.use(LAMP, KIND.plain, { glow: 1 });
  k.ceiling(EAST, WEST, at(1.38), at(1.57), y(LOW.high + 0.03));
  const row = [EAST - 0.5, ...COLUMNS.platform, WEST + 0.5];
  for (let i = 1; i < row.length; i++) k.ceiling(Math.max(EAST, row[i - 1] + COLUMN.half + 0.03), Math.min(WEST, row[i] - COLUMN.half - 0.03), at(0.3), at(0.4), y(LOW.high - 0.004));
  if (!plain) {
    b.use(0x6d675f, KIND.plain, { lit: 0.5 });
    for (const u of range(EAST, WEST, 1.25)) for (const [d0, d1] of [[0.42, 1.36], [1.6, LOW.tall]]) k.ceiling(u - 0.006, u + 0.006, at(d0), at(d1), y(LOW.high - 0.003));
    yield;
    // Loudspeakers, smoke detectors and small cameras.
    b.use(0xd9d6ce, KIND.plain, { lit });
    for (const u of range(EAST + 2, WEST - 2, 5.55)) {
      b.tube([u, y(LOW.high - 0.02), at(1.75)], [u, y(LOW.high), at(1.75)], 0.13, 0.13, 14);
      b.tube([u + 1.9, y(LOW.high - 0.06), at(1.0)], [u + 1.9, y(LOW.high), at(1.0)], 0.045, 0.06, 10);
    }
  }
  yield;
  // Behind its edge one sees up into the dark.
  b.use(DARK, KIND.plain, { lit: 0.3 });
  const parts = level ? [[EAST, WEST]] : [[EAST, tall[0]], [tall[1], WEST]], top = y(3.72);
  for (const [a, c] of parts) k.along(a, c, y(LOW.high), top, at(LOW.to), ROOM);
  for (const [a, c] of parts) for (const [p, q, smooth] of split(a, c, level ? [] : FLAT)) yield* (smooth ? panels(k, p, q) : slats(k, p, q, top));
}

// Cuts a length at some stretches: [from, to, is it one of them].
function split(a, c, marks) {
  const cuts = [a, c, ...marks.flat().filter((u) => u > a && u < c)].sort((p, q) => p - q), out = [];
  for (let i = 1; i < cuts.length; i++) {
    const m = (cuts[i - 1] + cuts[i]) / 2;
    if (cuts[i] - cuts[i - 1] > 0.01) out.push([cuts[i - 1], cuts[i], marks.some(([p, q]) => m > p && m < q)]);
  }
  return out;
}

// Slats across the platform, in two fields that do not quite meet: the second one lies half a step further.
const SLATS = { every: 0.35, wide: 0.075, high: 0.17, middle: 5.5 };
function* slats(k, a, c, top) {
  const { b, F, plain, lit, level } = k, y = F + CEILINGS[level ? 'upper' : 'lower'], holes = level ? ABOVE : [];
  b.use(DARK, KIND.screen, { lit: 0.34, tint: 1 });
  for (const q of pieces([[[a, RED], [c, RED], [c, at(LOW.to)], [a, at(LOW.to)]], ...holes])) flat(b, q.map(([u, v]) => [u, top, v]), [0, -1, 0]);
  if (plain) {
    b.use(0x7d7062, KIND.louver, { lit: 0.6 });
    for (const q of pieces([[[a, RED], [c, RED], [c, at(LOW.gap)], [a, at(LOW.gap)]], ...holes])) flat(b, q.map(([u, v]) => [u, y, v]), [0, -1, 0], q.map(([u, v]) => [v, u * (0.2 / SLATS.every)]));
    return;
  }
  // A slat ends where a hole begins.
  const free = (u, d0, d1) => {
    let runs = [[at(d1), at(d0)]];
    for (const h of holes) {
      for (const [v0, v1] of crossed(h, u)) runs = runs.flatMap(([p, q]) => (v0 >= q || v1 <= p ? [[p, q]] : [[p, v0], [v1, q]].filter(([m, n]) => n - m > 0.05)));
    }
    return runs;
  };
  let n = 0;
  for (const [d0, d1, shift] of [[LOW.gap, SLATS.middle - 0.06, 0], [SLATS.middle + 0.06, BACK, SLATS.every / 2]]) {
    for (let u = a + SLATS.every / 2 + shift; u < c - SLATS.wide; u += SLATS.every) {
      if (++n % 30 === 0) yield;
      for (const [v0, v1] of free(u, d0, d1)) {
        b.use(SLAT, KIND.screen, { lit, tint: 1 });
        k.ceiling(u - SLATS.wide / 2, u + SLATS.wide / 2, v0, v1, y);
        b.use(SLATSIDE, KIND.screen, { lit: 0.6, tint: 1 });
        k.across(u - SLATS.wide / 2, y, y + SLATS.high, v0, v1, -1);
        k.across(u + SLATS.wide / 2, y, y + SLATS.high, v0, v1, 1);
        for (const [v, to] of [[v0, ROOM], [v1, DOORS]]) k.along(u - SLATS.wide / 2, u + SLATS.wide / 2, y, y + SLATS.high, v, to);
      }
    }
  }
  yield;
  // Lamps in white tubes that hang between the slats, and black grilles for the air.
  const open = (u, d) => !holes.some((h) => crossed(h, u).some(([v0, v1]) => at(d) > v0 - 0.3 && at(d) < v1 + 0.3));
  for (let u = LAMPS.first + Math.ceil((a + 0.6 - LAMPS.first) / LAMPS.every) * LAMPS.every; u < c - 0.6; u += LAMPS.every) {
    for (const d of LAMPS.rows) if (open(u, d)) lamp(k, u, d, y);
    b.use(0x0f0f10, KIND.louver, { lit: 0.5 });
    for (const d of [4.6, 8.4]) if (open(u + 2.8, d) && u + 3.5 < c) k.block(u + 2.35, u + 3.3, y - 0.012, y + 0.05, d - 0.25, d + 0.25, 'xXyzZ');
  }
}

// Where an outline is cut by a line across the platform: [v0, v1], one for each time it is inside.
function crossed(ring, u) {
  const vs = [];
  ring.forEach(([p, v], i) => {
    const [q, w] = ring[(i + 1) % ring.length];
    if (p > u !== q > u) vs.push(v + ((w - v) * (u - p)) / (q - p));
  });
  vs.sort((p, q) => p - q);
  return Array.from({ length: vs.length >> 1 }, (_, i) => [vs[i * 2], vs[i * 2 + 1]]);
}

function lamp(k, u, d, y) {
  const { b } = k;
  b.use(0xdedbd3, KIND.plain, { lit: 0.8 }).tube([u, y - 0.09, at(d)], [u, y + 0.14, at(d)], 0.085, 0.085, 12, false);
  b.use(LAMP, KIND.plain, { glow: 1 }).tube([u, y - 0.095, at(d)], [u, y - 0.07, at(d)], 0.07, 0.07, 12);
}

// Smooth metal panels with long dark slots, in the slots short lamps and grilles.
function* panels(k, a, c) {
  const { b, F, plain, lit } = k, y = F + CEILINGS.lower, slots = [[2.81, 3.09], [4.8, 5.1], [7.1, 7.4]];
  let from = LOW.gap;
  b.use(0x8a867e, KIND.screen, { lit });
  for (const [d0, d1] of [...slots, [BACK, BACK]]) { k.ceiling(a, c, at(from), at(d0), y); from = d1; }
  yield;
  for (const [d0, d1] of slots) {
    b.use(0x101011, KIND.plain, { lit: 0.35 });
    k.ceiling(a, c, at(d0), at(d1), y + 0.14);
    k.along(a, c, y, y + 0.14, at(d0), ROOM).along(a, c, y, y + 0.14, at(d1), DOORS);
    const m = (d0 + d1) / 2;
    for (let u = a + 1.2 + (d0 % 1) * 2; u < c - 1.6; u += 4.4) {
      b.use(LAMP, KIND.plain, { glow: 1 });
      k.block(u, Math.min(c - 0.1, u + 1.8), y - 0.005, y + 0.05, m - 0.05, m + 0.05, 'xXyzZ');
      b.use(0x2a2b2d, KIND.louver, { lit: 0.6 });
      if (u + 3 < c) k.block(u + 2.1, u + 3, y + 0.01, y + 0.05, d0 + 0.02, d1 - 0.02, 'xXy');
    }
  }
  if (plain) return;
  b.use(0x5d5850, KIND.plain, { lit: 0.5 });
  for (const d of [4.0, 6.1, 8.3, 8.36]) k.ceiling(a, c, at(d - 0.006), at(d + 0.006), y - 0.003);
  for (let u = a + 1.23; u < c - 0.2; u += 1.23) {
    let p = LOW.gap;
    for (const [d0, d1] of [...slots, [BACK, BACK]]) { k.ceiling(u - 0.005, u + 0.005, at(p), at(d0), y - 0.003); p = d1; }
  }
  // The edge towards the slats.
  b.use(DARK, KIND.plain, { lit: 0.35 });
  for (const [u, to] of [[a, -1], [c, 1]]) if (Math.abs(u) > SHAFT.u1 + 0.1 && Math.abs(u) < WEST - 0.1) k.across(u, y, F + 3.72, RED, at(LOW.gap), to);
}

// ---------- the walls ----------

// Points of the red wall: [along, up from the upper platform, out of the wall].
const onRed = (k) => (points, to) => flat(k.b, points.map(([u, y, out]) => [u, FLOORS.upper + y, RED + out]), to === 'out' ? DOORS : side(points));
function side(points) {
  // The edges of a panel look up, down or along: away from its middle does not matter, the surface is seen from both sides.
  const [p, q] = points;
  return [q[1] - p[1], p[0] - q[0], 0];
}

function* red(k) {
  const { b, F, level } = k, put = onRed(k), upper = FLOORS.upper, east = -29;
  const run = (u0, u1, y0, y1) => redWall(k, { u0, u1, y0: y0 - upper, y1: y1 - upper, put });
  const foot = (u0, u1, y) => { b.use(SKIRT, KIND.glass, { lit: 0.6 }); k.block(u0, u1, y, y + 0.22, BACK - 0.03, BACK, 'zY'); k.along(u0, u1, y, y + 0.22, RED + 0.03, DOORS); };
  const low = F + 0.22, high = F + 3.72;
  if (level) {
    yield* run(east, HALL_RED[0], low, high);
    yield* run(HALL_RED[1], WEST, low, high);
    yield* run(HALL_RED[0], HALL_RED[1], low, FLOORS.hall + CEILINGS.hall);
    // Where the floor is open the wall goes down behind it.
    const gaps = OPENINGS.upper.map((h) => [h[0][0], h[1][0]]).sort((p, q) => p[0] - q[0]);
    let from = east;
    for (const [p, q] of [...gaps, [WEST, WEST]]) { foot(from, p, F); from = q; }
  } else {
    yield* run(east, SHAFT.u0, low, high);
    yield* run(SHAFT.u0, SHAFT.u1, low, upper + 0.22);
    yield* run(SHAFT.u1, WEST, low, high);
    yield* run(OPENINGS.upper[1][0][0], SHAFT.u0, SHAFT.high, upper + 0.22); // beside the upper part of the stairs
    foot(east, WEST, F);
  }
}

// White metal panels with a black foot, and what is in them.
function* white(k) {
  const { b, F, plain, lit, level } = k, y = (h) => F + h, top = 3.72;
  const wall = (u0, u1, v0, v1, to) => {
    // One of the two pairs is the same: it stands along the platform or across it.
    const face = (a, c, h0, h1, off) => (u0 === u1 ? k.across(u0 + to * off, y(h0), y(h1), a, c, to) : k.along(a, c, y(h0), y(h1), v0 + to * off, [0, 0, to]));
    const [from, till] = u0 === u1 ? [v0, v1] : [u0, u1];
    b.use(SKIRT, KIND.glass, { lit: 0.6 });
    face(from, till, 0, 0.22, 0.02);
    b.use(WHITE, KIND.paint, { lit });
    k.shade((u, h) => ramp(h - F, [[0.22, 0.88], [1.6, 1], [2.2, 1.04], [3.3, 0.92]]), () => { face(from, till, 0.22, 2.19, 0); face(from, till, 2.25, top, 0); });
    b.use(SKIRT, KIND.plain, { lit: 0.4 });
    face(from, till, 2.19, 2.25, -0.015);
    b.use(JOINT, KIND.plain, { lit: 0.5 });
    if (!plain) for (const p of range(from, till, 1.1).slice(1, -1)) face(p - 0.005, p + 0.005, 0.22, top, 0.003);
    return face;
  };
  // Behind the lift hall the red wall ends. The doors of the lift are in concourse.js.
  const back = [[EAST, LIFT.u0], [LIFT.u1, -29]];
  for (const [a, c] of back) wall(a, c, RED, RED, 1);
  b.use(WHITE, KIND.paint, { lit });
  k.along(LIFT.u0, LIFT.u1, y(2.5), y(top), RED, DOORS);
  k.b.use(WHITE, KIND.paint, { lit });
  yield;
  for (const [u, to] of [[EAST, 1], [WEST, -1]]) {
    const face = wall(u, u, RED, at(1.9), to), put = (d0, d1, h0, h1, off) => face(at(d1), at(d0), h0, h1, off);
    // The way into the tunnel, for the staff: black glass beside the platform doors.
    b.use(PANE, KIND.glass, { lit: 0.5 });
    put(0, 1.9, 0.1, 2.21, 0.01);
    b.use(FRAME, KIND.steel, { lit });
    put(0, 1.9, 0, 0.1, 0.03);
    for (const d of [0.06, 0.95, 1.86]) put(d - 0.04, d + 0.04, 0.1, 2.21, 0.03);
    b.use(WHITE, KIND.paint, { lit });
    put(0, 1.9, 2.21, top, 0);
    // The escape door, as wide as two: a bar to push it open, a red and white notice, and the green sign above.
    b.use(0xd9d2c2, KIND.paint, { lit });
    put(2.9, 4.5, 0.02, 2.16, 0.012);
    b.use(JOINT, KIND.plain, { lit: 0.5 });
    for (const d of [2.88, 3.7, 4.52]) put(d - 0.008, d + 0.008, 0.02, 2.16, 0.016);
    b.use(0xc9c9c6, KIND.steel, { lit });
    for (const d of [3.29, 4.11]) k.b.box(u + to * 0.02, u + to * 0.09, y(1.0), y(1.06), at(d + 0.33), at(d - 0.33));
    b.use(0xb52a24, KIND.paint, { lit });
    put(3.95, 4.4, 1.3, 1.36, 0.018);
    boardAcross(k, 'staff', u + to * 0.03, y(1.46), at(4.11), 0.42, 0.112, to);
    boardAcross(k, 'exitRight', u + to * 0.06, y(2.36), at(3.7), 0.62, 0.19, to);
    // The hose for the fire brigade, and the telephone in its narrow panel.
    boardAcross(k, 'hose', u + to * 0.03, y(1.35), at(6.9), 0.3, 0.43, to);
    b.use(0xe0b416, KIND.paint, { lit });
    b.box(u, u + to * 0.1, y(1.02), y(1.36), at(2.4) - 0.08, at(2.4) + 0.08);
    boardAcross(k, 'help', u + to * 0.03, y(1.46), at(2.4), 0.26, 0.325, to);
    yield;
  }
  void level;
}

export const platforms = {
  whole: true,
  openings: [[], OPENINGS.upper],
  // The surface on strong devices, see mirror.js. up: how much higher the lower rails are than the middle of the station.
  material: ({ st, up, map, part }) => mirrorMaterial({
    st, up, map, over: ['door2', 'door1'].map(part),
    wide: POSTERS.flat().map((i) => (i === null ? null : part(WIDE[i]))),
    tall: [0, 1].flatMap((level) => COLUMNS.platform.map((_, i) => screenOn(level, i)).map((name) => name && part(name))),
  }),
  *build(t, { F, level }) {
    const floorOf = level ? FLOORS.upper : FLOORS.lower, k = kit(t, F - floorOf);
    k.F = floorOf;
    k.level = level;
    k.doors = [...(t.s.edges.find((e) => e.platform === level)?.doors ?? [])].sort((p, q) => p - q);
    yield* doorWall(k);
    columns(k);
    yield;
    yield* floor(k);
    yield* ceiling(k);
    yield* red(k);
    yield* white(k);
    if (level) {
      railings(k);
      yield* openings(k);
    } else yield* shaft(k);
    k.done();
  },
};
