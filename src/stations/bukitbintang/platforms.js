// The two platforms of the MRT station Bukit Bintang, 13.5 m one above the other: glass doors with green signs, white columns with a
// red stripe and dark screens, pale granite and black polished stone, slats under the ceiling, and one red wall from the hall down to
// the lower platform. Built after photos of Wikimedia Commons, the sizes measured in them, see docs/places/bukitbintang-mrt.md.
// Benches, signs and displays are in things.js, the high middle in shaft.js, the white walls and the lift in ends.js, the escalators, the
// stairs and the hall in concourse.js. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { pieces } from '../hall/outline.js';
import { board } from '../parts.js';
import { ends } from './ends.js';
import { COLUMN, DOOR, DOORS, GLASS, LAMPS, LINES, LOW, OPEN, REDFROM, ROOM, SLOTS, SMOOTH, TONE, at, kit, ramp, range } from './kit.js';
import { under as stairsC } from './pintuc.js';
import { BEHIND, BLACK, CEILINGS, CLOSED, COLUMNS, FLOORS, GUIDE, HALL_RED, OPENINGS, PLATFORM, RED, SHAFT, SIDE_OPENING, STAIRS } from './plan.js';
import { redWall } from './redwall.js';
import { HOLES, RISING, openings, railings, shaft } from './shaft.js';
import { things } from './things.js';
import { under } from './under.js';
import { women, womenDoors } from './women.js';

const { u0: EAST, u1: WEST } = PLATFORM, BACK = GLASS - RED; // BACK: how deep the room is

// Colours, by eye.
const { white: WHITE, granite: GRANITE, stone: BLACKSTONE, skirt: SKIRT, frame: FRAME, pane: PANE, panel: PANEL, smooth: SMOOTHED, dark: DARK, lamp: LAMP } = TONE;
const FASCIA = 0xe2d8c8, STRIPE = 0xc4261f, JOINT = 0x55524c, CREAM = 0xe2e1da, GROOVE = 0x7d7773, RIB = 0x88827e, DARKRIB = 0x55524f, STUD = 0xc9cac8, STEEL = 0xa7a8a6;
const SLAT = 0xa69888, SLATSIDE = 0x4b4540, TUBE = 0x99948c;

const BACKWALL = Math.min(...BEHIND.upper.map(([, v]) => v)); // of the niche with the lift
const TACTILE = [GLASS - GUIDE.platform - GUIDE.wide / 2, GLASS - GUIDE.platform + GUIDE.wide / 2];
const PHONE = [5, 1]; // the column with the telephone instead of a screen

// ---------- the wall with the doors ----------

function* doorWall(k) {
  const { b, F, doors, plain, lit } = k, y = (h) => F + h, wide = 1.905;
  let from = EAST;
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
    k.block(c - half + 0.02, c + half - 0.02, y(2.195), y(2.23), 0, deep - 0.02, 'xXz');
    k.along(c - half, c + half, y(0), y(DOOR.top), at(0.01), DOORS); // its back, seen through the glass from a train
    b.use(WHITE, KIND.paint, { lit });
    k.shade((u, h, v) => ramp(h - F, [[0.2, 0.9], [2.19, 1.04], [2.6, 1.08], [3.12, 1]]) * (v > at(0.2) ? 0.82 : 1), () => {
      k.block(c - half, c + half, y(0.2), y(2.195), 0, deep, 'xXYz');
      k.block(c - half, c + half, y(2.23), y(DOOR.top), 0, deep, 'xXyz');
    });
    b.use(STRIPE, KIND.paint, { lit });
    for (const s of [-1, 1]) k.across(c + s * (half + 0.004), y(0.2), y(DOOR.top), at(0.56), at(0.68), s);
    // The lines of light shine on the upper part, as far as it stands beside them.
    k.joints(WHITE, KIND.paint, 0.1, () => { for (const u of [-0.63, 0.63]) k.along(c + u - 0.005, c + u + 0.005, y(2.23), y(DOOR.top), at(deep + 0.003), ROOM); });
    // A screen in a black case, switched off in both of the newest films, or a telephone for help.
    b.use(PANE, KIND.steel, { lit: 0.6 });
    k.block(c - 0.585, c + 0.585, y(0.21), y(2.19), deep, deep + 0.05, 'xXYz');
    if (i === PHONE[level]) {
      b.use(0xe0b416, KIND.paint, { lit });
      k.block(c - 0.14, c + 0.14, y(1.05), y(1.5), deep + 0.05, deep + 0.14, 'xXyYz');
      b.use(SKIRT, KIND.plain, { lit });
      k.block(c - 0.03, c + 0.03, y(1.12), y(1.44), deep + 0.14, deep + 0.18, 'xXyYz');
      board(k, 'help', [[c + 0.17, y(1.56), at(deep + 0.056)], [c - 0.17, y(1.56), at(deep + 0.056)], [c - 0.17, y(1.985), at(deep + 0.056)], [c + 0.17, y(1.985), at(deep + 0.056)]]);
    } else {
      b.use(0x2a2b2d, KIND.glass, { lit });
      k.along(c - 0.485, c + 0.485, y(0.31), y(2), at(deep + 0.055), ROOM);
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
  const granite = () => b.use(GRANITE, KIND.tile, { lit }), stone = () => b.use(BLACKSTONE, plain ? KIND.stone : KIND.tile, { lit }); // weak devices would show hard stripes of light on it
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
    b.use(BLACKSTONE, plain ? KIND.stone : KIND.glass, { lit });
    if (plain) field([[-w, d0], [w, d0], [w, d1], [-w, d1]], 0);
    else {
      field([[-i, d0], [i, d0], [i, bend], [-i, bend]], 0);
      field([[-i, bend], [i, bend], [w, d1], [-w, d1]], 0);
      b.use(CREAM, KIND.stone, { lit });
      for (const s of [-1, 1]) field([[s * i, d0], [s * w, d0], [s * w, d1], [s * i, bend]], 0);
    }
    b.use(CREAM, KIND.stone, { lit });
    field([[-0.39, 0.2], [0.39, 0.2], [0, 0.765]], 0.003);
    k.joints(BLACKSTONE, KIND.glass, 2, () => k.floor(m - 0.004, m + 0.004, at(d0), at(d1), F + 0.0015));
  }
  yield;
  // The strips along the platform: two of tiles, the one with grooves for people who cannot see, and one more of tiles.
  granite();
  for (const [d0, d1] of [[FIELD.to, 1.87], [1.87, TACTILE[0]], [TACTILE[1], black]]) tiles(k, EAST, WEST, d0, d1, F, { from: 0, wide: d1 - d0 });
  yield* grooves(k, EAST, WEST, TACTILE[0]);
  // A wide dark joint runs along beside it. At the two middle doors a field with dots leads to the train.
  k.joints(GRANITE, KIND.paint, 0.3, () => k.floor(EAST, WEST, at(1.863), at(1.877), F + 0.002));
  b.use(RIB, KIND.bumps, { lit });
  for (const m of womenDoors(doors).slice(1, -1)) k.floor(m - 0.45, m + 0.45, at(1.85), at(TACTILE[1]), F + 0.005);
  // The rest: pale at both ends, black and polished around the escalators. Openings are left free.
  const holes = level ? OPENINGS.upper : [];
  const field = (a, c) => pieces([[[a, RED], [c, RED], [c, at(black)], [a, at(black)]], ...holes.filter((h) => h[0][0] >= a && h[1][0] <= c)]);
  for (const [a, c, dark] of [[EAST, ba, false], [ba, bb, true], [bb, WEST, false]]) {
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
  if (!level && !plain) {
    // A socket below a steel plate
    b.use(STEEL, KIND.steel, { lit });
    k.floor(-26.565, -26.435, -6.635, -6.505, F + 0.003);
    b.use(SKIRT, KIND.plain, { lit });
    k.floor(-26.53, -26.47, -6.6, -6.54, F + 0.005);
  }
  if (!level) {
    // Steel dots in the black floor before the first step of the stairs [P]
    const { v, wide, foot } = STAIRS.halves[0], n = 40, step = wide / n, r = 0.014;
    if (plain) b.use(DARKRIB, KIND.bumps, { lit }), k.floor(foot - 0.7, foot - 0.34, v - wide / 2, v + wide / 2, F + 0.003);
    else {
      b.use(STUD, KIND.steel, { lit });
      for (let i = 0; i < 8; i++) for (let j = 0; j < n; j++) {
        const u = foot - 0.36 - i * step, q = v - wide / 2 + (j + (i % 2 ? 0.75 : 0.25)) * step;
        flat(b, [[u - r, F + 0.004, q], [u, F + 0.004, q - r], [u + r, F + 0.004, q], [u, F + 0.004, q + r]], UP);
      }
    }
  }
  // Another strip with grooves leads across to the lift, narrow after the first step.
  const m = GUIDE.cross[level], turn = at(black + 0.4), till = BACKWALL + 0.95;
  for (const [half, v0, v1, ribs] of [[GUIDE.wide / 2, turn, at(TACTILE[1]), 4], [GUIDE.wide / 4, till, turn, 2]]) {
    b.use(GROOVE, KIND.paint, { lit });
    k.floor(m - half, m + half, v0, v1, F + 0.002);
    b.use(RIB, KIND.paint, { lit });
    if (!plain) for (let i = 0; i < ribs; i++) k.floor(m - half + 0.02 + i * 0.072, m - half + 0.064 + i * 0.072, v0, v1, F + 0.004);
  }
}

// The strip with grooves: four long ribs, a fine dark line beside each, a joint every 0.3 m. All of one grey.
function* grooves(k, u0, u1, d) {
  const { b, F, plain, lit } = k;
  b.use(GROOVE, KIND.paint, { lit });
  k.floor(u0, u1, at(d), at(d + GUIDE.wide), F);
  if (plain) return;
  b.use(RIB, KIND.paint, { lit });
  const ribs = [0, 1, 2, 3].map((i) => d + 0.02 + i * 0.072);
  for (const a of ribs) k.floor(u0, u1, at(a), at(a + 0.044), F + 0.003);
  k.joints(RIB, KIND.paint, 0.4, () => { for (const a of ribs) k.floor(u0, u1, at(a - 0.007), at(a), F + 0.004); });
  yield;
  k.joints(RIB, KIND.paint, 0.7, () => { for (const u of range(u0, u1, 0.3)) k.floor(u - 0.004, u + 0.004, at(d), at(d + GUIDE.wide), F + 0.004); });
}

// ---------- the ceilings ----------

const GAP = 0.32; // how much higher the dark is behind the slats

function* ceiling(k) {
  const { b, F, plain, lit, level } = k, y = (h) => F + h, tall = [SHAFT.u0, SHAFT.u1], { near, thin, far, wide } = LINES;
  // The smooth one along the doors, with two lines of light. In the middle of the lower platform it ends earlier, the room is high there.
  const strip = level ? [[EAST, WEST, LOW.to]] : [[EAST, tall[0], LOW.to], [...tall, LOW.tall], [tall[1], WEST, LOW.to]], round = level ? HOLES : [];
  b.use(PANEL, KIND.screen, { lit });
  k.shade((u, h, v) => ramp(GLASS - v, [[0.1, 0.95], [near, 1.25], [0.865, 0.92], [1.32, 1.22], [1.73, 1.22], [2.44, 0.86], [3.6, 0.8]]), () => {
    for (const [a, c, to] of strip) {
      const ds = [DOOR.out, near, 0.865, far, to];
      for (let i = 1; i < ds.length; i++) k.ceiling(a, c, at(ds[i - 1]), at(ds[i]), y(LOW.high));
    }
    // It goes on beside the openings to the hall, and in a strip before each.
    for (const { u0, u1, from } of round) k.ceiling(u0, u1, at(LOW.to), at(OPEN.side), y(LOW.high)).ceiling(u0, from, at(OPEN.side), RED, y(LOW.high));
  });
  yield;
  b.use(LAMP, KIND.plain, { glow: 1 });
  k.ceiling(EAST, WEST, at(far - wide), at(far + wide), y(LOW.high - 0.004)); // both lie right under the ceiling: beside a slot for them one looked up into the hall
  const row = [EAST - 0.5, ...COLUMNS.platform, WEST + 0.5];
  for (let i = 1; i < row.length; i++) k.ceiling(Math.max(EAST, row[i - 1] + COLUMN.half + 0.03), Math.min(WEST, row[i] - COLUMN.half - 0.03), at(near - thin), at(near + thin), y(LOW.high - 0.004));
  b.use(DARK, KIND.screen, { lit });
  k.ceiling(EAST, WEST, at(LINES.groove[0]), at(LINES.groove[1]), y(LOW.high - 0.004));
  if (!plain) {
    k.joints(PANEL, KIND.screen, 2, () => {
      for (const u of range(EAST, WEST, 1.27)) for (const [d0, d1] of [[0.43, 1.38], [1.63, round.some((h) => u > h.u0 && u < h.u1) ? OPEN.side : LOW.tall]]) k.ceiling(u - 0.006, u + 0.006, at(d0), at(d1), y(LOW.high - 0.003));
      for (const { u0, u1 } of round) for (const d of [2.32, 3.02]) k.ceiling(u0, u1, at(d - 0.012), at(d + 0.012), y(LOW.high - 0.003));
    });
    yield;
    // Loudspeakers, smoke detectors and small cameras.
    b.use(0xd9d6ce, KIND.plain, { lit });
    for (const u of range(EAST + 2, WEST - 2, 5.65)) {
      k.knob(u, at(1.78), y(LOW.high - 0.02), y(LOW.high), 0.13, 0.13, 14);
      k.knob(u + 1.9, at(1.02), y(LOW.high - 0.06), y(LOW.high), 0.045, 0.06, 8);
    }
  }
  yield;
  // Behind its edge one sees up into the dark.
  b.use(DARK, KIND.plain, { lit: 0.3 });
  const ends = [EAST, ...(level ? HOLES.flatMap((h) => [h.u0, h.u1]) : tall), WEST], parts = ends.flatMap((a, i) => (i % 2 ? [] : [[a, ends[i + 1]]])), top = y(CEILINGS.lower + GAP);
  for (const [a, c] of parts) k.along(a, c, y(LOW.high), top, at(LOW.to), ROOM);
  for (const { u0, u1 } of round) k.across(u0, y(LOW.high), top, RED, at(LOW.to), -1).across(u1, y(LOW.high), top, RED, at(LOW.to), 1);
  for (const [a, c] of parts) for (const [p, q, smooth] of split(a, c, SMOOTH[level])) yield* (smooth ? panels(k, p, q, top) : slats(k, p, q, top));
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

// Slats across the platform, in two fields that do not quite meet: the second one lies half a step further. Three rows of round lamps in
// white tubes, and between two lamps flat black grilles for the air.
const SLATS = { every: LAMPS.every / 12, wide: 0.075, high: 0.17, middle: 6.45 }, GRILLES = [4.7, 7.85];
function* slats(k, a, c, top) {
  const { b, F, plain, lit, level } = k, y = F + CEILINGS[level ? 'upper' : 'lower'];
  b.use(DARK, KIND.screen, { lit: 0.34, tint: 1 });
  k.ceiling(a, c, RED, at(LOW.to), top);
  if (plain) {
    b.use(0x7d7062, KIND.louver, { lit: 0.6 });
    k.ceiling(a, c, RED, at(LOW.gap), y, [[a, RED], [c, RED], [c, at(LOW.gap)], [a, at(LOW.gap)]].map(([u, v]) => [v, u * (0.2 / SLATS.every)]));
    yield* lamps(k, a, c, y);
    return;
  }
  let n = 0;
  for (const [d0, d1, shift] of [[LOW.gap, SLATS.middle - 0.06, 0.5], [SLATS.middle + 0.06, BACK, 0]]) {
    for (let i = Math.ceil((a - LAMPS.first) / SLATS.every - shift + 0.15); ; i++) {
      const u = LAMPS.first + (i + shift) * SLATS.every;
      if (u > c - SLATS.wide) break;
      if (++n % 30 === 0) yield;
      const v0 = at(d1), v1 = at(d0);
      b.use(SLAT, KIND.screen, { lit, tint: 1 });
      k.ceiling(u - SLATS.wide / 2, u + SLATS.wide / 2, v0, v1, y);
      b.use(SLATSIDE, KIND.screen, { lit: 0.6, tint: 1 });
      k.across(u - SLATS.wide / 2, y, y + SLATS.high, v0, v1, -1);
      k.across(u + SLATS.wide / 2, y, y + SLATS.high, v0, v1, 1);
      for (const [v, to] of [[v0, ROOM], [v1, DOORS]]) if (v > RED + 0.01) k.along(u - SLATS.wide / 2, u + SLATS.wide / 2, y, y + SLATS.high, v, to);
    }
  }
  yield;
  yield* lamps(k, a, c, y);
}

function* lamps(k, a, c, y) {
  const { b, plain, lit } = k, { first, every, rows } = LAMPS;
  for (let i = Math.ceil((a - 0.05 - first) / every); first + i * every < c + 0.05; i++) {
    // The first and the last one stand right at the edge of the slats.
    const u = Math.min(c - 0.13, Math.max(a + 0.13, first + i * every)), m = first + (i + 0.5) * every;
    for (const d of rows) lamp(k, u, d, y);
    if (m + 0.3 > c) continue;
    b.use(0x0f0f10, KIND.louver, { lit: 0.5 });
    for (const d of GRILLES) k.block(m - 0.16, m + 0.16, y - 0.012, y + 0.05, d - 0.65, d + 0.65, 'xXyzZ');
    if (plain || i % 3) continue;
    // A small white camera on a rod
    b.use(0xdcdad4, KIND.paint, { lit }).tube([m, y - 0.2, at(5.6)], [m, y + 0.1, at(5.6)], 0.012, 0.012, 5, false);
    k.block(m - 0.09, m + 0.09, y - 0.27, y - 0.2, 5.56, 5.64, 'xXyYzZ');
  }
  yield;
}

function lamp(k, u, d, y) {
  const { b, plain } = k, v = at(d);
  b.use(LAMP, KIND.plain, { glow: 1 });
  if (plain) { k.knob(u, v, y - 0.045, y, 0.09, 0.09, 6); return; } // right below the ceiling, without its tube
  k.knob(u, v, y - 0.085, y - 0.05, 0.09, 0.09, 12);
  b.use(TUBE, KIND.plain, { lit: 0.8 });
  k.knob(u, v, y - 0.05, y + 0.14, 0.085, 0.085, 12, false);
}

// Smooth metal panels with four long dark slots, in the slots short lamps and grilles. Over the stair to the gates platform 1 has none: as far
// from the doors as that, and up to there along the platform.
const STAIR = { d: GLASS - SIDE_OPENING.ceiling[2][1] + 0.05, u: SIDE_OPENING.ceiling[2][0] };
function* panels(k, a, c, top) {
  const { b, F, plain, lit, level } = k, y = F + CEILINGS.lower, begin = (d) => (level && d > STAIR.d ? Math.max(a, STAIR.u) : a);
  const slots = level || c > REDFROM ? SLOTS : SLOTS.slice(0, 3); // the wall over the doors beside the lift of platform 2 stands where the fourth would be
  // Between the slots: how deep, and where along the platform they begin
  const fields = [], cut = level && a < STAIR.u;
  let from = LOW.gap;
  for (const [d0, d1] of [...slots, [BACK, BACK]]) {
    if (cut && from < STAIR.d && d0 > STAIR.d) fields.push([from, STAIR.d], [STAIR.d, d0]); else fields.push([from, d0]);
    from = d1;
  }
  b.use(SMOOTHED, KIND.screen, { lit });
  for (const [d0, d1] of fields) k.ceiling(begin(d0 + 0.01), c, at(d0), at(d1), y);
  yield;
  for (const [i, [d0, d1]] of slots.entries()) {
    const m = (d0 + d1) / 2, u0 = begin(m), wall = level ? u0 : Math.max(a, ...CLOSED.flatMap(([u, v], n) => { const [p, q] = CLOSED[(n + 1) % CLOSED.length]; return v > at(m) !== q > at(m) ? [u + ((p - u) * (at(m) - v)) / (q - v)] : []; }));
    b.use(0x101011, KIND.plain, { lit: 0.35 });
    k.ceiling(u0, c, at(d0), at(d1), y + 0.14);
    k.along(u0, c, y, y + 0.14, at(d0), ROOM).along(u0, c, y, y + 0.14, at(d1), DOORS);
    // Behind the slanted wall of platform 2 nobody sees them.
    for (let u = wall + 0.5 + (i % 2) * 1.4; u < c - 1.2; u += 4.2375) {
      b.use(LAMP, KIND.plain, { glow: 1 });
      k.block(u, Math.min(c - 0.1, u + 1.7), y - 0.005, y + 0.05, m - 0.05, m + 0.05, 'xXyzZ');
      b.use(0x2a2b2d, KIND.louver, { lit: 0.6 });
      if (u + 3 < c) k.block(u + 2.05, u + 2.95, y + 0.01, y + 0.05, d0 + 0.02, d1 - 0.02, 'xXy');
    }
  }
  // The gap beside the low ceiling, and the edges towards the slats.
  b.use(DARK, KIND.plain, { lit: 0.3 });
  k.ceiling(a, c, at(LOW.to), at(LOW.gap), top);
  k.along(a, c, y, top, at(LOW.gap), DOORS);
  for (const [u, to] of [[a, -1], [c, 1]]) {
    if (Math.abs(u) > WEST - 0.1) continue;
    const shaft = Math.abs(u) < SHAFT.u1 + 0.1;
    // Here the slots end, or one looks through them at what lies behind.
    if (shaft) k.across(u, y, top, at(LOW.gap), at(LOW.to), -to); else k.across(u, y, top, RED, at(LOW.gap), to);
    if (shaft || !plain) for (const [d0, d1] of slots) if (begin((d0 + d1) / 2) === a || u === c) k.across(u, y, y + 0.14, at(d1), at(d0), -to);
  }
  if (!plain) {
    b.use(0xd9d6ce, KIND.plain, { lit });
    for (let u = a + 2.1; u < c - 0.5; u += 4.2375) k.knob(u, at(4.05), y - 0.02, y, 0.13, 0.13, 14); // loudspeakers
  }
  // The joints are paler than the panels.
  k.joints(SMOOTHED, KIND.screen, 1.5, () => {
    for (const d of [4.05, 6.2, 8.28]) k.ceiling(begin(d), c, at(d - 0.006), at(d + 0.006), y - 0.003);
    for (let u = a + 1.25; u < c - 0.2; u += 1.25) for (const [d0, d1] of fields) if (u > begin(d0 + 0.01)) k.ceiling(u - 0.005, u + 0.005, at(d0), at(d1), y - 0.003);
  });
}

// ---------- the red wall ----------

// Points of the red wall: [along, up from the upper platform, out of the wall].
const onRed = (k) => (points, to) => flat(k.b, points.map(([u, y, out]) => [u, FLOORS.upper + y, RED + out]), to === 'out' ? DOORS : to);

// In the hall the stairs of Pintu C go up through the plane of the red wall. There it ends along the black underside of their upper flight, 2 cm
// behind it, and it gets the less light the closer it is to it. below(u, y): so many metres below it a place lies. [P: in a film the red there is 25 of
// 255 right below it, 47 at 0.7 m, 90 at 2.2 m and about 115 where no stairs hang over it]
const below = (u, y) => FLOORS.hall + stairsC(u) - y;
const STAIRS_C = {
  keep: [([u, y]) => below(u, FLOORS.upper + y) + 0.02],
  dim: (u, y) => ramp(below(u, y), [[0, 0.2], [0.35, 0.32], [0.9, 0.42], [1.4, 0.56], [2.2, 0.78], [3.3, 1]]),
};

function* red(k) {
  const { b, F, level } = k, put = onRed(k), upper = FLOORS.upper;
  const run = (u0, u1, y0, y1, more) => redWall(k, { u0, u1, y0: y0 - upper, y1: y1 - upper, put, ...more });
  const foot = (u0, u1, y) => { b.use(SKIRT, KIND.glass, { lit: 0.6 }); k.block(u0, u1, y, y + 0.22, BACK - 0.03, BACK, 'zY'); k.along(u0, u1, y, y + 0.22, RED + 0.03, DOORS); };
  const over = 0.226, low = F + over, high = F + CEILINGS.lower + GAP + 0.02; // a little above the foot of the wall and behind the black ceiling, or they flicker
  if (level) {
    const [{ u0 }, { u1 }] = HOLES;
    yield* run(REDFROM, u0, low, high);
    yield* run(u0, HALL_RED[0], low, RISING.black);
    yield* run(HALL_RED[0], HALL_RED[1], low, FLOORS.hall + CEILINGS.hall, STAIRS_C);
    yield* run(HALL_RED[1], u1, low, RISING.high);
    yield* run(u1, WEST, low, high);
    // Where the floor is open the wall goes down behind it.
    const gaps = OPENINGS.upper.map((h) => [h[0][0], h[1][0]]).sort((p, q) => p[0] - q[0]);
    let from = REDFROM;
    for (const [p, q] of [...gaps, [WEST, WEST]]) { foot(from, p, F); from = q; }
  } else {
    yield* run(REDFROM, SHAFT.u0, low, high);
    yield* run(SHAFT.u0, SHAFT.u1, low, upper + over);
    yield* run(SHAFT.u1, WEST, low, high);
    yield* run(OPENINGS.upper[1][0][0], SHAFT.u0, SHAFT.high - 0.6, upper + over); // beside the upper part of the stairs, a little below their steps
    foot(REDFROM, WEST, F);
  }
}

// ---------- all of it ----------

// Builds one platform with the tools t of the station. t.b gets the room, t.g its glass, t.rooms the boards of signs.js.
export function* platform(t, { F, level }) {
  const floorOf = level ? FLOORS.upper : FLOORS.lower, k = kit({ ...t, signs: t.rooms }, F - floorOf);
  Object.assign(k, { F: floorOf, level, doors: [...(t.s.edges.find((e) => e.platform === level)?.doors ?? [])].sort((p, q) => p - q) });
  yield* doorWall(k);
  columns(k);
  women(k);
  yield;
  yield* floor(k);
  yield* ceiling(k);
  yield* red(k);
  yield* ends(k);
  if (level) {
    railings(k);
    yield* openings(k);
  } else {
    yield* shaft(k);
    yield* under(k);
  }
  yield* things(k);
  k.done();
}
