// The two platforms of the MRT station Bukit Bintang, 13.5 m one above the other: glass doors with green signs, white columns with a
// red stripe and lit adverts, pale granite and black polished stone, slats under the ceiling, and one red wall from the hall down to
// the lower platform. Built after photos of Wikimedia Commons, the sizes measured in them, see docs/places/bukitbintang-mrt.md.
// Benches, signs and displays are in things.js, the high middle in shaft.js, the escalators, the stairs, the lift and the hall in
// concourse.js. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, flat } from '../../world/fronts.js';
import { pieces } from '../hall/outline.js';
import { board, boardAcross } from '../parts.js';
import { COLUMN, DOOR, DOORS, GLASS, LAMPS, LINES, LOW, REDFROM, ROOM, SLOTS, SMOOTH, at, kit, ramp, range } from './kit.js';
import { BLACK, CEILINGS, COLUMNS, FLOORS, GUIDE, HALL_RED, LIFT, OPENINGS, PLATFORM, RED, SHAFT } from './plan.js';
import { redWall } from './redwall.js';
import { ABOVE, openings, railings, shaft } from './shaft.js';
import { SIDE_WALLS } from './sidestair.js';
import { TALL, WIDE } from './signs.js';
import { things } from './things.js';

const { u0: EAST, u1: WEST } = PLATFORM, BACK = GLASS - RED; // BACK: how deep the room is

// Colours, by eye.
const WHITE = 0xdedfdc, FASCIA = 0xb4b2ac, FRAME = 0x24272a, PANE = 0x0b0c0f, SKIRT = 0x141416, STRIPE = 0xc4261f, JOINT = 0x55524c;
const GRANITE = 0xa8a6a1, BLACKSTONE = 0x1a1b1c, CREAM = 0xe2e1da, GROOVE = 0x4c4844, RIB = 0x67625c, STEEL = 0xa7a8a6;
const PANEL = 0xa3a09a, SMOOTHED = 0x8a867e, SLAT = 0xbdae9d, SLATSIDE = 0x514b46, DARK = 0x1b1b1b, LAMP = 0xfff8ea;

const TACTILE = [GLASS - GUIDE.platform - GUIDE.wide / 2, GLASS - GUIDE.platform + GUIDE.wide / 2];
// Which picture hangs between two doors without a column, and on which column: from east to west, on the lower platform and on the upper one.
export const POSTERS = [[1, 2, null, 0, 1, null, 2, 0], [0, null, 2, 1, null, 0, 1, 2]];
const PHONE = [5, 1]; // the column with the telephone instead of a screen
export const screenOn = (level, i) => (i === PHONE[level] ? null : TALL[(i + level) % TALL.length]);

// ---------- the wall with the doors ----------

function* doorWall(k) {
  const { b, F, doors, plain, lit } = k, posters = POSTERS[k.level];
  const y = (h) => F + h, wide = 1.905;
  let from = EAST, n = 0;
  for (const m of [...doors, null]) {
    const to = m === null ? WEST : m - DOOR.half, end = from === EAST || m === null, c = (from + to) / 2;
    const column = COLUMNS.platform.some((u) => u > from && u < to);
    // Between two doors stands fixed glass, see doors.js: here its thin upright frames, and the steel at its foot.
    b.use(FRAME, KIND.steel, { lit });
    k.block(from, to, y(0), y(0.1), 0, 0.05, 'zZY');
    if (end) {
      // Beyond the last door the wall is closed.
      b.use(PANE, KIND.glass, { lit: 0.5 });
      const [p, q] = m === null ? [doors.at(-1) + 5.65 / 2, WEST] : [EAST, doors[0] - 5.65 / 2];
      k.along(p, q, y(0.1), y(DOOR.high), at(0.01), ROOM);
      b.use(FRAME, KIND.steel, { lit });
    }
    if (!plain && !column) for (const u of end ? [c] : [c - 0.56, c + 0.56]) k.block(u - 0.02, u + 0.02, y(0.1), y(DOOR.high), 0, 0.025, 'xXzZ');
    if (!column && !end) {
      const picture = posters[n++ % posters.length];
      if (picture !== null) {
        board(k, WIDE[picture], [[c + 1.69, y(0.12), at(0.03)], [c - 1.69, y(0.12), at(0.03)], [c - 1.69, y(2.19), at(0.03)], [c + 1.69, y(2.19), at(0.03)]]);
        // Whoever looks out of a train sees its black back.
        b.use(PANE, KIND.plain, { lit: 0.3 });
        k.along(c - 1.69, c + 1.69, y(0.12), y(2.19), at(0.02), DOORS);
      }
    }
    from = m + DOOR.half;
    if (m === null) break;
    yield;
    // The frame of the opening, and the box above it.
    b.use(FRAME, KIND.steel, { lit });
    for (const s of [-1, 1]) k.block(m + s * 1.0, m + s * DOOR.half, y(0), y(DOOR.high), -0.02, 0.07, 'xXzZ');
    // The sign, and the white lamp under it that blinks when the doors close. The reader looks at the doors: + u is on the left.
    k.block(m - 0.905, m + 1.06, y(2.31), y(2.71), DOOR.out, DOOR.out + 0.035, 'xXyYz');
    board(k, k.level ? 'door1' : 'door2', [[m + 1.04, y(2.33), at(DOOR.out + 0.04)], [m - 0.885, y(2.33), at(DOOR.out + 0.04)], [m - 0.885, y(2.69), at(DOOR.out + 0.04)], [m + 1.04, y(2.69), at(DOOR.out + 0.04)]]);
    b.use(LAMP, KIND.plain, { glow: 0.55 });
    k.block(m - 0.11, m + 0.22, y(2.265), y(2.31), DOOR.out, DOOR.out + 0.05, 'xXyz');
    k.joints(FASCIA, KIND.paint, 0.1, () => {
      for (const [u, h0, h1] of [[1.23, 2.21, 2.73], [-1.09, 2.21, 2.73], [wide, 2.73, 3.12], [-wide, 2.73, 3.12], [0, 2.73, 3.12]]) k.along(m + u - 0.006, m + u + 0.006, y(h0), y(h1), at(DOOR.out + 0.003), ROOM);
    });
  }
  // The pale metal above the doors, in one piece from end to end. The line of light in front of it shows on it as a soft stripe.
  b.use(FASCIA, KIND.paint, { lit });
  const rows = [2.21, 2.5, 2.73, 2.86, 2.95, 3.12], bright = [[2.21, 0.86], [2.5, 0.96], [2.73, 1.0], [2.86, 1.26], [2.95, 1.3], [3.12, 0.9]];
  k.shade((u, h) => ramp(h - F, bright), () => {
    for (let i = 1; i < rows.length; i++) k.along(EAST, WEST, y(rows[i - 1]), y(rows[i]), at(DOOR.out), ROOM);
  });
  b.use(FRAME, KIND.steel, { lit });
  k.ceiling(EAST, WEST, at(DOOR.out), at(-0.16), y(DOOR.high));
  // Its back, for those who look out of a train. It reaches up to the roof of the tunnel.
  b.use(DARK, KIND.plain, { lit: 0.2 });
  k.along(EAST, WEST, y(DOOR.high), y(3.9), at(-0.1), DOORS);
  const long = () => k.along(EAST, WEST, y(2.724), y(2.736), at(DOOR.out + 0.003), ROOM);
  if (!plain) k.joints(FASCIA, KIND.paint, 0.1, long);
  else { b.use(JOINT, KIND.plain, { lit: 0.5 }); long(); }
}

// ---------- the columns ----------

function columns(k) {
  const { b, F, plain, lit, level } = k, { half, deep } = COLUMN, y = (h) => F + h;
  COLUMNS.platform.forEach((c, i) => {
    b.use(SKIRT, KIND.glass, { lit: 0.6 });
    k.block(c - half - 0.012, c + half + 0.012, y(0), y(0.2), 0, deep + 0.012, 'xXYz');
    b.use(SKIRT, KIND.plain, { lit: 0.3 });
    k.block(c - half + 0.02, c + half - 0.02, y(2.19), y(2.25), 0, deep - 0.02, 'xXz');
    k.along(c - half, c + half, y(0), y(DOOR.top), at(0.01), DOORS); // its back, seen through the glass from a train
    b.use(WHITE, KIND.paint, { lit });
    k.shade((u, h, v) => ramp(h - F, [[0.2, 0.9], [2.19, 1.04], [2.6, 1.08], [3.12, 1]]) * (v > at(0.2) ? 0.82 : 1), () => {
      k.block(c - half, c + half, y(0.2), y(2.19), 0, deep, 'xXYz');
      k.block(c - half, c + half, y(2.25), y(DOOR.top), 0, deep, 'xXyz');
    });
    b.use(STRIPE, KIND.paint, { lit });
    for (const s of [-1, 1]) k.across(c + s * (half + 0.004), y(0.2), y(DOOR.top), at(0.56), at(0.68), s);
    // The lines of light shine on the upper part, as far as it stands beside them.
    k.joints(WHITE, KIND.paint, 0.1, () => { for (const u of [-0.63, 0.63]) k.along(c + u - 0.005, c + u + 0.005, y(2.25), y(DOOR.top), at(deep + 0.003), ROOM); });
    // A screen with an advert in a black case, or a telephone for help.
    const screen = screenOn(level, i);
    b.use(PANE, KIND.steel, { lit: 0.6 });
    k.block(c - 0.585, c + 0.585, y(0.21), y(2.19), deep, deep + 0.05, 'xXYz');
    if (!screen) {
      b.use(0xe0b416, KIND.paint, { lit });
      k.block(c - 0.14, c + 0.14, y(1.05), y(1.5), deep + 0.05, deep + 0.14, 'xXyYz');
      b.use(SKIRT, KIND.plain, { lit });
      k.block(c - 0.03, c + 0.03, y(1.12), y(1.44), deep + 0.14, deep + 0.18, 'xXyYz');
      board(k, 'help', [[c + 0.17, y(1.56), at(deep + 0.056)], [c - 0.17, y(1.56), at(deep + 0.056)], [c - 0.17, y(1.985), at(deep + 0.056)], [c + 0.17, y(1.985), at(deep + 0.056)]]);
    } else {
      board(k, screen, [[c + 0.485, y(0.31), at(deep + 0.055)], [c - 0.485, y(0.31), at(deep + 0.055)], [c - 0.485, y(2), at(deep + 0.055)], [c + 0.485, y(2), at(deep + 0.055)]]);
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

// The field of black glass in front of a door, up to where it is white at both sides, and its rows of tiles: metres from the doors.
const FIELD = { half: 1.02, inner: 0.805, from: 0.1, bend: 0.745, middle: 0.805, to: 1.415 };

function* floor(k) {
  const { b, F, doors, plain, lit, level } = k, [ba, bb] = level ? BLACK.upper : BLACK.lower, black = GLASS - BLACK.lower[3];
  const granite = () => b.use(GRANITE, KIND.tile, { lit }), stone = () => b.use(BLACKSTONE, KIND.tile, { lit });
  // In front of the doors: the steel sill, the black field with its white arrow, and pale tiles between two fields.
  b.use(STEEL, KIND.steel, { lit });
  k.floor(EAST, WEST, at(-0.19), at(FIELD.from), F);
  let from = EAST;
  for (const m of [...doors, null]) {
    const to = m === null ? WEST : m - FIELD.half, middle = m === null || from === EAST ? null : (from + to) / 2;
    granite();
    for (const [d0, d1] of [[FIELD.from, FIELD.middle], [FIELD.middle, FIELD.to]]) tiles(k, from, to, d0, d1, F, { from: middle ?? (from === EAST ? to : from), wide: d1 - d0 });
    if (m === null) break;
    from = m + FIELD.half;
    yield;
    const field = (points, up) => flat(b, points.map(([u, d]) => [m + u, F + up, at(d)]), [0, 1, 0], points.map(([u, d]) => [m + u, d]));
    const { half: w, inner: i, from: d0, bend, to: d1 } = FIELD;
    b.use(BLACKSTONE, KIND.glass, { lit });
    if (plain) field([[-w, d0], [w, d0], [w, d1], [-w, d1]], 0);
    else {
      field([[-i, d0], [i, d0], [i, bend], [-i, bend]], 0);
      field([[-i, bend], [i, bend], [w, d1], [-w, d1]], 0);
      b.use(CREAM, KIND.stone, { lit });
      for (const s of [-1, 1]) field([[s * i, d0], [s * w, d0], [s * w, d1], [s * i, bend]], 0);
    }
    b.use(CREAM, KIND.stone, { lit });
    field([[-0.39, 0.2], [0.39, 0.2], [0, 0.765]], 0.003);
  }
  yield;
  // The strips along the platform: two of tiles, the one with grooves for people who cannot see, and one more of tiles.
  granite();
  for (const [d0, d1] of [[FIELD.to, 1.87], [1.87, TACTILE[0]], [TACTILE[1], black]]) tiles(k, EAST, WEST, d0, d1, F, { from: 0, wide: d1 - d0 });
  yield* grooves(k, EAST, WEST, TACTILE[0]);
  // The rest: pale at both ends, black and polished around the escalators. Openings are left free.
  const holes = level ? OPENINGS.upper : [], cross = [GUIDE.cross - GUIDE.wide / 2, GUIDE.cross + GUIDE.wide / 2];
  const field = (a, c) => pieces([[[a, RED], [c, RED], [c, at(black)], [a, at(black)]], ...holes.filter((h) => h[0][0] >= a && h[1][0] <= c)]);
  for (const [a, c, dark] of [[EAST, cross[0], false], [cross[1], ba, false], [ba, bb, true], [bb, WEST, false]]) {
    for (const q of field(a, c)) {
      if (dark) stone(); else granite();
      // The long black tiles lie along the platform, every other row half a tile further.
      const d0 = GLASS - q[2][1], d1 = GLASS - q[0][1];
      // On weak devices the surface mirrors rows of lamps, one every 4.6 m: from where the line of light is.
      if (!dark || plain) { tiles(k, q[0][0], q[2][0], d0, d1, F, { from: 0, across: plain ? LINES.far : black }); continue; }
      for (let i = Math.floor((d0 - black) / TILE + 1e-6); black + i * TILE < d1 - 1e-6; i++) {
        tiles(k, q[0][0], q[2][0], Math.max(d0, black + i * TILE), Math.min(d1, black + (i + 1) * TILE), F, { long: TILE * 2, from: (i % 2) * TILE, across: black });
      }
      yield;
    }
  }
  // Another strip with grooves leads across to the lift.
  b.use(GROOVE, KIND.paint, { lit });
  k.floor(...cross, at(black), RED, F);
  if (!plain) for (const s of [0, 1, 2, 3]) { b.use(RIB, KIND.paint, { lit }); k.floor(cross[0] + 0.02 + s * 0.072, cross[0] + 0.064 + s * 0.072, at(TACTILE[1]), RED, F + 0.003); }
}

// The strip with grooves: four long ribs in every tile of 0.3 m.
function* grooves(k, u0, u1, d) {
  const { b, F, plain, lit } = k;
  b.use(GROOVE, KIND.paint, { lit });
  k.floor(u0, u1, at(d), at(d + GUIDE.wide), F);
  if (plain) return;
  b.use(RIB, KIND.paint, { lit });
  let n = 0;
  for (let u = u0; u < u1 - 0.29; u += 0.3) {
    if (++n % 40 === 0) yield;
    for (let i = 0; i < 4; i++) k.floor(u + 0.015, u + 0.285, at(d + 0.02 + i * 0.072), at(d + 0.064 + i * 0.072), F + 0.003);
  }
}

// ---------- the ceilings ----------

const GAP = 0.32; // how much higher the dark is behind the slats

function* ceiling(k) {
  const { b, F, plain, lit, level } = k, y = (h) => F + h, tall = [SHAFT.u0, SHAFT.u1], { near, thin, far, wide } = LINES;
  // The smooth one along the doors, with two lines of light. In the middle of the lower platform it ends earlier, the room is high there.
  const strip = level ? [[EAST, WEST, LOW.to]] : [[EAST, tall[0], LOW.to], [...tall, LOW.tall], [tall[1], WEST, LOW.to]];
  b.use(PANEL, KIND.screen, { lit });
  k.shade((u, h, v) => ramp(GLASS - v, [[0.1, 0.95], [near, 1.25], [0.865, 0.92], [1.32, 1.22], [1.73, 1.22], [2.44, 0.86]]), () => {
    for (const [a, c, to] of strip) {
      const ds = [DOOR.out, near, 0.865, far - wide, far + wide, to];
      for (let i = 1; i < ds.length; i++) if (i !== 4) k.ceiling(a, c, at(ds[i - 1]), at(ds[i]), y(LOW.high));
    }
  });
  yield;
  b.use(LAMP, KIND.plain, { glow: 1 });
  k.ceiling(EAST, WEST, at(far - wide), at(far + wide), y(LOW.high + 0.03));
  const row = [EAST - 0.5, ...COLUMNS.platform, WEST + 0.5];
  for (let i = 1; i < row.length; i++) k.ceiling(Math.max(EAST, row[i - 1] + COLUMN.half + 0.03), Math.min(WEST, row[i] - COLUMN.half - 0.03), at(near - thin), at(near + thin), y(LOW.high - 0.004));
  if (!plain) {
    k.joints(PANEL, KIND.screen, 0.25, () => {
      for (const u of range(EAST, WEST, 1.27)) for (const [d0, d1] of [[0.43, 1.38], [1.63, LOW.tall]]) k.ceiling(u - 0.006, u + 0.006, at(d0), at(d1), y(LOW.high - 0.003));
    });
    yield;
    // Loudspeakers, smoke detectors and small cameras.
    b.use(0xd9d6ce, KIND.plain, { lit });
    for (const u of range(EAST + 2, WEST - 2, 5.65)) {
      b.tube([u, y(LOW.high - 0.02), at(1.78)], [u, y(LOW.high), at(1.78)], 0.13, 0.13, 14);
      b.tube([u + 1.9, y(LOW.high - 0.06), at(1.02)], [u + 1.9, y(LOW.high), at(1.02)], 0.045, 0.06, 10);
    }
  }
  yield;
  // Behind its edge one sees up into the dark.
  b.use(DARK, KIND.plain, { lit: 0.3 });
  const parts = level ? [[EAST, WEST]] : [[EAST, tall[0]], [tall[1], WEST]], top = y(CEILINGS.lower + GAP);
  for (const [a, c] of parts) k.along(a, c, y(LOW.high), top, at(LOW.to), ROOM);
  for (const [a, c] of parts) for (const [p, q, smooth] of split(a, c, level ? [] : SMOOTH)) yield* (smooth ? panels(k, p, q, top) : slats(k, p, q, top));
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

// Slats across the platform, in two fields that do not quite meet: the second one lies half a step further. Lamps in white tubes and
// black grilles for the air lie in a row of their own, where one slat is left out.
const SLATS = { every: 0.353125, wide: 0.075, high: 0.17, middle: 5.6 }, GRILLES = [4.7, 8.55]; // 16 slats from lamp to lamp
function* slats(k, a, c, top) {
  const { b, F, plain, lit, level } = k, y = F + CEILINGS[level ? 'upper' : 'lower'], holes = level ? ABOVE : [];
  b.use(DARK, KIND.screen, { lit: 0.34, tint: 1 });
  for (const q of pieces([[[a, RED], [c, RED], [c, at(LOW.to)], [a, at(LOW.to)]], ...holes])) flat(b, q.map(([u, v]) => [u, top, v]), [0, -1, 0]);
  // It comes down round the holes, or one would look past the last slat into them. It stands behind the sides of the holes, see shaft.js.
  if (!plain) for (const h of holes) h.forEach(([u, v], i) => {
    const [p, q] = h[(i + 1) % h.length], du = Math.sign(q - v) * 0.02, dv = Math.sign(u - p) * 0.02;
    if (v !== RED || q !== RED) flat(b, [[u + du, y, v + dv], [p + du, y, q + dv], [p + du, top, q + dv], [u + du, top, v + dv]], [du, 0, dv]);
  });
  if (plain) {
    b.use(0x7d7062, KIND.louver, { lit: 0.6 });
    for (const q of pieces([[[a, RED], [c, RED], [c, at(LOW.gap)], [a, at(LOW.gap)]], ...holes])) flat(b, q.map(([u, v]) => [u, y, v]), [0, -1, 0], q.map(([u, v]) => [v, u * (0.2 / SLATS.every)]));
    yield* lamps(k, a, c, y, holes);
    return;
  }
  // A slat ends just before a hole begins: at its edge stand other walls.
  const free = (u, d0, d1) => {
    let runs = [[at(d1), at(d0)]];
    for (const h of holes) {
      for (const [v0, v1] of crossed(h, u)) runs = runs.flatMap(([p, q]) => (v0 >= q || v1 <= p ? [[p, q]] : [[p, v0 - 0.04], [v1 + 0.04, q]].filter(([m, n]) => n - m > 0.05)));
    }
    return runs;
  };
  let n = 0;
  for (const [d0, d1, shift] of [[LOW.gap, SLATS.middle - 0.06, 0.5], [SLATS.middle + 0.06, BACK, 0]]) {
    for (let i = Math.ceil((a - LAMPS.first) / SLATS.every - shift + 0.15); ; i++) {
      const u = LAMPS.first + (i + shift) * SLATS.every;
      if (u > c - SLATS.wide) break;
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
  yield* lamps(k, a, c, y, holes);
}

function* lamps(k, a, c, y, holes) {
  const { b } = k, open = (u, d) => !holes.some((h) => crossed(h, u).some(([v0, v1]) => at(d) > v0 - 0.3 && at(d) < v1 + 0.3));
  for (let u = LAMPS.first + Math.ceil((a + 0.6 - LAMPS.first) / LAMPS.every) * LAMPS.every; u < c - 0.6; u += LAMPS.every) {
    for (const d of LAMPS.rows) if (open(u, d)) lamp(k, u, d, y);
    b.use(0x0f0f10, KIND.louver, { lit: 0.5 });
    for (const d of GRILLES) if (open(u + 2.85, d) && open(u + 2.35, d) && open(u + 3.35, d) && u + 3.5 < c) k.block(u + 2.38, u + 3.32, y - 0.012, y + 0.05, d - 0.25, d + 0.25, 'xXyzZ');
  }
  yield;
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
  const { b, plain } = k, n = plain ? 6 : 12;
  b.use(0xdedbd3, KIND.plain, { lit: 0.8 }).tube([u, y - 0.09, at(d)], [u, y + 0.14, at(d)], 0.085, 0.085, n, false);
  if (!plain) flat(b, Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [u + Math.cos(a) * 0.085, y - 0.09, at(d) + Math.sin(a) * 0.085]; }), DOWN); // its rim
  b.use(LAMP, KIND.plain, { glow: 1 }).tube([u, y - 0.095, at(d)], [u, y - 0.07, at(d)], 0.07, 0.07, n);
}

// Smooth metal panels with long dark slots, in the slots short lamps and grilles.
function* panels(k, a, c, top) {
  const { b, F, plain, lit } = k, y = F + CEILINGS.lower;
  let from = LOW.gap;
  b.use(SMOOTHED, KIND.screen, { lit });
  for (const [d0, d1] of [...SLOTS, [BACK, BACK]]) { k.ceiling(a, c, at(from), at(d0), y); from = d1; }
  yield;
  for (const [d0, d1] of SLOTS) {
    b.use(0x101011, KIND.plain, { lit: 0.35 });
    k.ceiling(a, c, at(d0), at(d1), y + 0.14);
    k.along(a, c, y, y + 0.14, at(d0), ROOM).along(a, c, y, y + 0.14, at(d1), DOORS);
    const m = (d0 + d1) / 2;
    for (let u = a + 1.2 + (d0 % 1) * 2; u < c - 1.6; u += 4.5) {
      b.use(LAMP, KIND.plain, { glow: 1 });
      k.block(u, Math.min(c - 0.1, u + 1.83), y - 0.005, y + 0.05, m - 0.05, m + 0.05, 'xXyzZ');
      b.use(0x2a2b2d, KIND.louver, { lit: 0.6 });
      if (u + 3.1 < c) k.block(u + 2.15, u + 3.05, y + 0.01, y + 0.05, d0 + 0.02, d1 - 0.02, 'xXy');
    }
  }
  // The gap beside the low ceiling, and the edges towards the slats.
  b.use(DARK, KIND.plain, { lit: 0.3 });
  k.ceiling(a, c, at(LOW.to), at(LOW.gap), top);
  k.along(a, c, y, top, at(LOW.gap), DOORS);
  for (const [u, to] of [[a, -1], [c, 1]]) if (Math.abs(u) > SHAFT.u1 + 0.1 && Math.abs(u) < WEST - 0.1) k.across(u, y, top, RED, at(LOW.gap), to);
  k.joints(SMOOTHED, KIND.screen, 0.25, () => {
    for (const d of [4.07, 6.2, 8.45, 8.51]) k.ceiling(a, c, at(d - 0.006), at(d + 0.006), y - 0.003);
    for (let u = a + 1.25; u < c - 0.2; u += 1.25) {
      let p = LOW.gap;
      for (const [d0, d1] of [...SLOTS, [BACK, BACK]]) { k.ceiling(u - 0.005, u + 0.005, at(p), at(d0), y - 0.003); p = d1; }
    }
  });
}

// ---------- the walls ----------

// Points of the red wall: [along, up from the upper platform, out of the wall].
const onRed = (k) => (points, to) => flat(k.b, points.map(([u, y, out]) => [u, FLOORS.upper + y, RED + out]), to === 'out' ? DOORS : to);

function* red(k) {
  const { b, F, level } = k, put = onRed(k), upper = FLOORS.upper;
  const run = (u0, u1, y0, y1) => redWall(k, { u0, u1, y0: y0 - upper, y1: y1 - upper, put });
  const foot = (u0, u1, y) => { b.use(SKIRT, KIND.glass, { lit: 0.6 }); k.block(u0, u1, y, y + 0.22, BACK - 0.03, BACK, 'zY'); k.along(u0, u1, y, y + 0.22, RED + 0.03, DOORS); };
  const over = 0.226, low = F + over, high = F + CEILINGS.lower + GAP; // over: a little more than the foot of the wall, or the two flicker
  if (level) {
    yield* run(REDFROM, HALL_RED[0], low, high);
    yield* run(HALL_RED[1], WEST, low, high);
    yield* run(HALL_RED[0], HALL_RED[1], low, FLOORS.hall + CEILINGS.hall);
    // Where the floor is open the wall goes down behind it.
    const gaps = OPENINGS.upper.map((h) => [h[0][0], h[1][0]]).sort((p, q) => p[0] - q[0]);
    let from = REDFROM;
    for (const [p, q] of [...gaps, [WEST, WEST]]) { foot(from, p, F); from = q; }
  } else {
    yield* run(REDFROM, SHAFT.u0, low, high);
    yield* run(SHAFT.u0, SHAFT.u1, low, upper + over);
    yield* run(SHAFT.u1, WEST, low, high);
    yield* run(OPENINGS.upper[1][0][0], SHAFT.u0, SHAFT.high, upper + over); // beside the upper part of the stairs
    foot(REDFROM, WEST, F);
  }
}

// White metal panels with a black foot, and what is in them.
function* white(k) {
  const { b, F, plain, lit, level } = k, y = (h) => F + h, top = CEILINGS.lower + GAP;
  const wall = (u0, u1, v0, v1, to, high = top) => {
    // One of the two pairs is the same: it stands along the platform or across it.
    const face = (a, c, h0, h1, off) => (u0 === u1 ? k.across(u0 + to * off, y(h0), y(h1), a, c, to) : k.along(a, c, y(h0), y(h1), v0 + to * off, [0, 0, to]));
    const [from, till] = u0 === u1 ? [v0, v1] : [u0, u1];
    b.use(SKIRT, KIND.glass, { lit: 0.6 });
    face(from, till, 0, 0.22, 0.02);
    const [a, c] = [0, to * 0.02].sort((p, q) => p - q); // the top of the foot
    if (u0 === u1) k.floor(u0 + a, u0 + c, v0, v1, y(0.22)); else k.floor(u0, u1, v0 + a, v0 + c, y(0.22));
    b.use(WHITE, KIND.paint, { lit });
    k.shade((u, h) => ramp(h - F, [[0.22, 0.88], [1.6, 1], [2.2, 1.04], [3.3, 0.92]]), () => { face(from, till, 0.22, 2.19, 0); face(from, till, 2.25, high, 0); });
    b.use(SKIRT, KIND.plain, { lit: 0.4 });
    face(from, till, 2.19, 2.25, -0.015);
    k.joints(WHITE, KIND.paint, 0.1, () => { for (const p of range(from, till, 1.12).slice(1, -1)) for (const [h0, h1] of [[0.22, 2.19], [2.25, high]]) face(p - 0.005, p + 0.005, h0, h1, 0.003); });
    return face;
  };
  // Behind the lift hall the red wall ends. The doors of the lift are in concourse.js.
  for (const [a, c] of [[level ? SIDE_WALLS.begin : EAST, LIFT.u0], [LIFT.u1, REDFROM]]) wall(a, c, RED, RED, 1);
  if (level) {
    // Before it stand the walls of the stair that comes down from the gates of the hall.
    const { top: up, begin, between, front, roof } = SIDE_WALLS;
    wall(begin, begin, RED, between, 1);
    wall(up, begin, between, between, 1, roof - F);
    wall(EAST, up, front, front, 1);
  }
  b.use(WHITE, KIND.paint, { lit });
  k.along(LIFT.u0, LIFT.u1, y(2.5), y(top), RED, DOORS);
  yield;
  for (const [u, to] of [[EAST, 1], [WEST, -1]]) {
    const face = wall(u, u, RED, at(1.93), to), put = (d0, d1, h0, h1, off) => face(at(d1), at(d0), h0, h1, off);
    // The way into the tunnel, for the staff: black glass beside the platform doors.
    b.use(PANE, KIND.glass, { lit: 0.5 });
    put(-0.1, 1.93, 0.1, 2.21, 0.01);
    b.use(FRAME, KIND.steel, { lit });
    put(-0.1, 1.93, 0, 0.1, 0.03);
    for (const d of [0.06, 0.97, 1.89]) put(d - 0.04, d + 0.04, 0.1, 2.21, 0.03);
    b.use(WHITE, KIND.paint, { lit });
    put(-0.1, 1.93, 2.21, top, 0);
    // The escape door, as wide as two: a bar to push it open, a red and white notice, and the green sign above.
    const sand = 0xd9d2c2;
    b.use(sand, KIND.paint, { lit });
    put(2.95, 4.58, 0.02, 2.16, 0.012);
    k.joints(sand, KIND.paint, 0.1, () => { for (const d of [2.93, 3.77, 4.6]) put(d - 0.008, d + 0.008, 0.02, 2.16, 0.016); });
    b.use(0xc9c9c6, KIND.steel, { lit });
    for (const d of [3.35, 4.19]) k.b.box(u + to * 0.02, u + to * 0.09, y(1.0), y(1.06), at(d + 0.33), at(d - 0.33));
    b.use(0xb52a24, KIND.paint, { lit });
    put(4.02, 4.48, 1.3, 1.36, 0.018);
    boardAcross(k, 'staff', u + to * 0.03, y(1.46), at(4.19), 0.42, 0.112, to);
    boardAcross(k, 'exitRight', u + to * 0.06, y(2.36), at(3.77), 0.62, 0.19, to);
    // The hose for the fire brigade, and the telephone in its narrow panel.
    boardAcross(k, 'hose', u + to * 0.03, y(1.35), at(7.02), 0.3, 0.43, to);
    b.use(0xe0b416, KIND.paint, { lit });
    b.box(u, u + to * 0.1, y(1.02), y(1.36), at(2.44) - 0.08, at(2.44) + 0.08);
    boardAcross(k, 'help', u + to * 0.03, y(1.46), at(2.44), 0.26, 0.325, to);
    yield;
  }
}

// ---------- all of it ----------

// Builds one platform with the tools t of the station. t.b gets the room, t.g its glass, t.rooms the boards of signs.js.
export function* platform(t, { F, level }) {
  const floorOf = level ? FLOORS.upper : FLOORS.lower, k = kit({ ...t, signs: t.rooms }, F - floorOf);
  Object.assign(k, { F: floorOf, level, doors: [...(t.s.edges.find((e) => e.platform === level)?.doors ?? [])].sort((p, q) => p - q) });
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
  yield* things(k);
  k.done();
}
