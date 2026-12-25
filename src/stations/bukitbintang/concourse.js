// The ticket hall of the MRT station Bukit Bintang (KG18A), with the escalators, the stairs and the lift down to both platforms and the
// ways up to the street. The sizes that others need too are in plan.js; what stands where comes from films and photos, see
// docs/places/bukitbintang-mrt.md. The names on the signs are the real ones. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { column, counter, doors, fireBox, frame, gateRow, hanging, kiosk, machines, overGates, parcels, shop, standee, vending } from '../hall/fittings.js';
import { escalator, stairs } from '../hall/flights.js';
import { railing } from '../hall/open.js';
import { FITTINGS, list, notice, plate } from '../hall/plates.js';
import { wayUp } from '../hall/ways.js';
import { board, standing } from '../parts.js';
import { BLACK, CEILINGS, COLUMNS, EDGE, ESCALATOR, ESCALATORS, EXITS, FLOORS, GATES, GUIDE, HALL, HALL_RED, HALL_WALL, LIFT, MACHINES, OPENINGS, RED, SHOP, STAIRS, STREET } from './plan.js';

const LIT = 0.84, F = FLOORS.hall, R = F + CEILINGS.hall;
const WEST = 0, EAST = Math.PI, NORTH = Math.PI / 2, SOUTH = -Math.PI / 2; // which way somebody walks, or something looks
const DARK_RED = 0x5b1d21, STEEL = 0xb4b8bb;

// ---------- what is written on the signs ----------

const DOTS = 110; // of a board for every metre
const PLACES = { A: 'Changkat Bukit Bintang & Jln Alor', C: 'Monorail Bukit Bintang', D: 'Monorail Bukit Bintang', E: 'Jln Bukit Bintang', F: 'Jln Sultan Ismail' };
const out = { way: 'up', text: 'Keluar', sub: 'Way Out' };
const pintu = (letter, way) => ({ way, text: `Pintu ${letter}`, at: PLACES[letter], end: PLACES[letter].startsWith('Mono') ? 'train' : null });
const platform = (n, way) => ({ way, text: `Platform ${n}`, at: n === 1 ? 'Kajang' : 'Kwasa Damansara', end: 'KG' });
const trains = (way) => [platform(1, way), platform(2, way)];
const size = (w, h) => ({ w: Math.round(w * DOTS), h: Math.round(h * DOTS) });

// Signs that hang from the ceiling, w wide. front: the rows that somebody reads who walks to that side, back: who comes the other way.
export const SIGNS = [
  // At the openings: for who comes up, and back for who goes down.
  { at: [22.3, -6.3], walks: WEST, w: 2, front: [out], back: trains('up') },
  { at: [6.3, -9.2], walks: WEST, w: 2.4, front: [platform(1, 'down')], back: [out] },
  { at: [-2.3, -6.3], walks: WEST, w: 2, front: [out], back: [platform(2, 'up')] },
  { at: [-19.4, -9.2], walks: WEST, w: 2.4, front: [platform(2, 'down')], back: [out] },
  // Over the long way beside them.
  { at: [9.3, 0.9], walks: EAST, w: 2.4, front: [platform(1, 'right'), platform(2, 'aheadright')], back: [out] },
  { at: [-19.7, 0.3], walks: EAST, w: 2.4, front: [out, platform(2, 'right')], back: [platform(1, 'up'), platform(2, 'left')] },
  // Behind the gates.
  { at: [41.5, -3.6], walks: WEST, w: 3.2, front: [pintu('A', 'upright'), pintu('C', 'left')], back: trains('up') },
  { at: [62.4, 1.2], walks: WEST, w: 3, front: [pintu('A', 'aheadright')], back: trains('up') },
  { at: [-58.6, -0.4], walks: EAST, w: 2.8, front: [pintu('D', 'upright'), pintu('E', 'up'), pintu('F', 'aheadleft')], back: trains('up') },
  { at: [-84, 1.2], walks: EAST, w: 2.8, front: [pintu('D', 'upright'), pintu('E', 'up')], back: [pintu('F', 'upright'), ...trains('up')] },
  // Before the foot of each way up.
  { at: [69.2, 8.5], walks: NORTH, w: 3, front: [pintu('A', 'up')], back: trains('left') },
  { at: [38.3, -12.6], walks: EAST, w: 2.8, front: [pintu('C', 'up')], back: trains('right') },
  { at: [-108.7, -12.5], walks: EAST, w: 2.8, front: [pintu('D', 'up')], back: trains('up') },
  { at: [-119.5, 4.9], walks: EAST, w: 2.2, front: [pintu('E', 'up')], back: trains('up') },
  { at: [-71.3, 7.8], walks: Math.atan2(0.923, -0.385), w: 2.4, front: [pintu('F', 'up')], back: trains('aheadright') },
  // Near the long wall, small.
  { at: [-4.6, 2.7], walks: EAST, w: 1.1, front: [{ icon: 'toilet', text: 'Tandas', sub: 'Toilet', way: 'right' }], back: [{ icon: 'toilet', text: 'Tandas', sub: 'Toilet', way: 'left' }] },
];
const high = (rows) => 0.3 * rows.length;

const LISTS = {
  A: ['Changkat Bukit Bintang', 'Jalan Alor', 'Tengkat Tong Shin'], C: ['Monorail Bukit Bintang', 'Plaza Low Yat', 'Sungei Wang Plaza', 'Berjaya Times Square'],
  D: ['Jalan Bukit Bintang', 'Pavilion KL', 'JW Marriott', 'Fahrenheit 88', 'Lot 10', 'The Westin'], E: ['Jalan Bukit Bintang'], F: ['Jalan Sultan Ismail'],
};

export const boards = {
  ...FITTINGS,
  ...Object.fromEntries(SIGNS.flatMap(({ w, front, back }, i) => [[`hall${i}`, plate(front, size(w, high(front)))], [`hall${i}b`, plate(back, size(w, high(back)))]])),
  exitList: list('Keluar / Way Out', Object.entries(LISTS).map(([letter, places]) => [letter, ...places]), size(1.5, 1.9)),
  ...Object.fromEntries(['A', 'C', 'D'].map((letter) => [`list${letter}`, list(`Pintu ${letter}`, LISTS[letter], size(0.9, 1.3))])),
  lineMap: notice('lines', size(1.8, 1.1)), areaMap: notice('area', size(1.1, 1.5)), times: notice('times', size(0.8, 1.1)),
  liftSign: plate([{ icon: 'lift', text: 'Lif', sub: 'Lift' }], size(0.9, 0.3)), toilets: plate([{ icon: 'toilet', text: 'Tandas' }], size(0.5, 0.125)),
  // No smoking, and a yellow strip below it.
  rules: { ...size(0.5, 0.7), paint(g, w, h) {
    g.fillStyle = '#f4f5f3'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2c417'; g.fillRect(3, h * 0.78, w - 6, h * 0.17);
    g.fillStyle = '#15181d'; g.fillRect(w * 0.24, h * 0.36, w * 0.46, h * 0.07);
    g.strokeStyle = '#d62a22'; g.lineWidth = w * 0.08;
    g.beginPath(); g.arc(w / 2, h * 0.4, w * 0.36, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(w * 0.25, h * 0.22); g.lineTo(w * 0.75, h * 0.58); g.stroke();
  } },
  // On the sides of every escalator.
  careful: { w: 48, h: 66, paint(g, w, h) {
    const words = (text, y, px, ink) => { g.fillStyle = ink; g.font = `700 ${px}px system-ui, 'Segoe UI', Roboto, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, y, w - 6); };
    g.fillStyle = '#f2c417'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c4201c'; g.fillRect(0, 0, w, 17);
    words('AWAS', 9, 13, '#ffffff');
    words('Pegang', 27, 10, '#15181d'); words('pemegang', 38, 10, '#15181d'); words('tangan', 49, 10, '#15181d');
    g.fillStyle = '#15181d'; g.fillRect(6, 58, w - 12, 2);
  } },
  keepLeft: { w: 56, h: 34, paint(g, w, h) {
    const words = (text, y, px, ink) => { g.fillStyle = ink; g.font = `600 ${px}px system-ui, 'Segoe UI', Roboto, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, y, w - 6); };
    g.fillStyle = '#f4f5f3'; g.fillRect(0, 0, w, h);
    words('Berdiri di kiri', 11, 9, '#15181d'); words('Stand on the left', 23, 7.5, '#c25a1c');
  } },
};
const NOTES = ['careful', 'keepLeft'];

// ---------- the ways up ----------

// Which side lies what on, seen by somebody who goes up, comes from the places in plan.js.
const HALF = { A: 1.85, C: 1.85, D: 1.85, E: 1.4, F: 1.7 };
export const WAYS = EXITS.map(({ name, dir, ...lanes }) => {
  const all = Object.entries(lanes), at = [0, 1].map((k) => all.reduce((sum, [, p]) => sum + p[k], 0) / all.length), right = ([u, v]) => (u - at[0]) * -dir[1] + (v - at[1]) * dir[0];
  return { name, at, dir, half: HALF[name], lanes: all.sort((a, b) => right(a[1]) - right(b[1])).map(([lane]) => lane), rise: STREET - F, glass: name === 'C' ? -1 : 0, notes: NOTES };
});
const way = (name) => WAYS.find((w) => w.name === name);

// The way up to Pintu D stands in the hall as a white box, open to the west. Its back lies on the wall of the hall.
const D = way('D'), behind = (u) => { const [a, b] = [HALL.findIndex(([p, q]) => p === -140.9 && q === -14.7), HALL.findIndex(([p]) => p === -100.5)].map((i) => HALL[i]); return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); };
const BOX = { u0: -131, u1: D.at[0], v1: D.at[1] + D.half + 0.3 };
const box = [[BOX.u0, behind(BOX.u0)], [BOX.u1, behind(BOX.u1)], [BOX.u1, BOX.v1], [BOX.u0, BOX.v1]];

// ---------- the hall ----------

// The wall in the south is the red one between these two corners: whoever draws the platforms draws it, from below up to this ceiling.
const outline = HALL.flatMap((p, i) => (p[1] === RED && HALL[i + 1]?.[1] === RED ? [p, [HALL_RED[0], RED]] : [p]));
// Beside the escalators of Pintu C one looks through glass: from u to u the wall of the hall is open there.
const SIDE = { u0: 20.4, u1: 36.8, v: -10.4 };
// Over the openings the ceiling has brown slats from the columns to the red wall, with round lamps between them. Everywhere else it is flat,
// with lines of light across the way: the floor mirrors every second one of them, one every 4.6 m.
const SLATS = { u0: -24.5, u1: 21.6, v0: -12, v1: COLUMNS.v - 0.45, color: 0x5a4637, slats: 0.25, wide: 0.1, deep: 0.16 };
const LINE = 2.3, stretch = (u0, u1, v0, v1) => ({ u0: LINE * (Math.ceil(u0 / LINE) - 0.5), u1: LINE * (Math.floor(u1 / LINE) + 0.5), v0, v1, every: LINE });
const LAMPS = [-4, -6.4, -8.8, -11], lamps = Array.from({ length: 24 }, (_, i) => SLATS.u0 + ((SLATS.u1 - SLATS.u0) * (i + 0.5)) / 24).flatMap((u) => LAMPS.map((v) => ({ at: [u, v] })));

// Escalators arrive here: the railings are open.
const heads = ESCALATORS.map(({ v, foot, top }) => ({ at: [top + Math.sign(top - foot) * ESCALATOR.comb, v], half: 0.86 }));

export const hall = {
  y: F, high: CEILINGS.hall,
  outline, openings: OPENINGS.hall, blocks: [box], heads, // the sides of the openings belong to the platform below
  floor: { color: 0xc8beb2, kind: KIND.tile, parts: [
    { u0: BLACK.hall[0], u1: BLACK.hall[1], v0: BLACK.hall[2], v1: BLACK.hall[3], color: 0x1d1c1d, kind: KIND.stone }, // black polished stone round the openings
    { u0: GATES[1].u, color: 0x969390 }, { u1: GATES[0].u, color: 0x969390 }, // before the gates darker, grey stone
  ] },
  ceiling: {
    color: 0x7b6e64, kind: KIND.panel, parts: [SLATS], lamps,
    lines: [stretch(-66, 57, -1.3, 2.4), stretch(SLATS.u1, 50, -9.6, -3.2), stretch(-57, SLATS.u0, -10.6, -3.2), stretch(57, 71, -1, 8.6), stretch(-100, -67, -3, 4.6), stretch(-146, -100, -13, 4.6)],
    beams: [[-66.5, 50.9, COLUMNS.v - 0.45, COLUMNS.v + 0.45, 0.2]],
  },
  wall: { color: 0xffffff, lit: 0.95, skirting: 0x17171a, band: 0x151517 },
  leave: [[...HALL_RED, RED - 0.1, RED + 0.1], [SIDE.u0, SIDE.u1, SIDE.v - 0.1, SIDE.v + 0.1]],
  gaps: WAYS.map(({ at, half }) => ({ at, half })),
  exits: WAYS.map(({ name, at, dir }) => ({ name, at, dir })),
  // Where the escalators down begin, for the guide.
  wells: [['hall to platform 2', 0], ['hall to platform 1', 1]].map(([name, level]) => {
    const e = ESCALATORS.find((q) => q.name === name), to = Math.sign(e.foot - e.top);
    return { level, at: [e.top - to * ESCALATOR.rail, e.v], dir: [to, 0], way: [[e.top - to * (ESCALATOR.rail + 1.5), -3.6]] };
  }),
  corners: [[69.2, 2], [60, 1.4], [44, -1], [43.6, -8], [39.5, -12.6], [30, -4], [22.5, -3.8], [6, -3.8], [-4, -3.8], [-20.5, -3.8], [-39, -4], [-52, -4], [-66, 0], [-71, 3], [-90, 2], [-107, -8], [-107, -12.5], [-117, 4.6]],
  *more(t) {
    yield* flights(t);
    for (const w of WAYS) yield* wayUp(t, hall, w);
    besideC(t);
    for (const u of COLUMNS.hall) column(t, F, R, { u, v: COLUMNS.v, long: COLUMNS.long, wide: COLUMNS.wide });
    yield;
    yield* gates(t);
    yield* things(t);
    signs(t);
    guiding(t);
  },
};

// ---------- the escalators, the stairs and the lift ----------

function* flights(t) {
  const { comb, rail, plate } = ESCALATOR;
  for (const { foot, top, v, low, high, runs } of ESCALATORS) {
    // Two side by side touch each other, the single ones are a little less wide.
    yield* escalator(t, { foot: [foot, v], top: [top, v], y0: FLOORS[low], y1: FLOORS[high], comb, rail, plate, wide: v < -7 ? 1.8 : ESCALATOR.wide, runs, through: low === 'lower' ? [FLOORS.upper] : [], belly: DARK_RED, notes: NOTES });
  }
  for (const h of STAIRS.halves) yield* stairs(t, { foot: [h.foot, h.v], top: [h.top, h.v], y0: FLOORS[h.low], y1: FLOORS[h.high], wide: h.wide, steps: h.steps, flights: h.flights, rest: STAIRS.rest });
  yield;
  landing(t);
  for (const [y, R1] of [[FLOORS.lower, CEILINGS.lower], [FLOORS.upper, CEILINGS.upper], [F, CEILINGS.hall]]) liftDoor(t, y, R1, y === F ? 0.05 : 0.45);
}

// Half way up the stairs turn round on a landing beside the red wall.
function landing(t) {
  const { b } = t, y = FLOORS.middle, [u0, u1, v0, v1] = STAIRS.landing, [, two] = STAIRS.halves, turn = two.foot, side = two.v + two.wide / 2;
  const rings = [[[turn, v0], [u1, v0], [u1, v1], [turn, v1]], [[u0, side], [turn, side], [turn, v1], [u0, v1]]];
  for (const ring of rings) {
    b.use(0xa9a7a2, KIND.stone, { lit: LIT });
    flat(b, ring.map(([u, v]) => [u, y, v]), UP);
    b.use(STEEL, KIND.panel, { lit: 0.6 });
    flat(b, ring.map(([u, v]) => [u, y - 0.35, v]), DOWN);
    t.floor(ring.map(([u, v]) => [u, y, v]));
  }
  b.use(STEEL, KIND.steel, { lit: LIT });
  flat(b, [[u1, y - 0.35, v0], [u1, y - 0.35, v1], [u1, y, v1], [u1, y, v0]], [1, 0, 0]);
  flat(b, [[u0, y - 0.35, v1], [u1, y - 0.35, v1], [u1, y, v1], [u0, y, v1]], [0, 0, 1]);
  railing(t, y, [u1 - 0.05, v0], [u1 - 0.05, v1 - 0.05]);
  railing(t, y, [u1 - 0.05, v1 - 0.05], [u0, v1 - 0.05]);
  t.wall(u0, side, turn, side, y - 0.3, y + 1.2);
}

// The door of the lift, on all three levels. It stands out so far that the plates of the red wall end beside it.
function liftDoor(t, y, high, deep) {
  const half = (LIFT.u1 - LIFT.u0) / 2;
  standing(t, (LIFT.u0 + LIFT.u1) / 2, y, RED, NORTH, (o) => {
    const { b } = o, top = high + 0.05, w = 0.6, h = 2.15;
    b.use(0xf0f0ed, KIND.panel, { lit: LIT });
    b.box(0, deep, 0, top, -half, -w - 0.12, 'XzZ').box(0, deep, 0, top, w + 0.12, half, 'XzZ').box(0, deep, h + 0.12, top, -w - 0.12, w + 0.12, 'Xy');
    b.use(STEEL, KIND.steel, { lit: LIT });
    b.box(deep - 0.04, deep + 0.03, 0, h + 0.12, -w - 0.12, -w, 'XzZ').box(deep - 0.04, deep + 0.03, 0, h + 0.12, w, w + 0.12, 'XzZ').box(deep - 0.04, deep + 0.03, h, h + 0.12, -w, w, 'Xy');
    b.use(0xc4c9cc, KIND.steel, { lit: LIT });
    b.box(deep - 0.05, deep - 0.03, 0, h, -w, -0.005, 'XZ').box(deep - 0.05, deep - 0.03, 0, h, 0.005, w, 'Xz');
    b.use(0x101215, KIND.paint, { lit: 0.5 }).box(deep - 0.06, deep - 0.055, 0, h, -0.02, 0.02, 'X').box(deep, deep + 0.012, h + 0.3, h + 0.46, -0.3, 0.3, 'XyYzZ');
    b.use(0xff5a26, 0, { glow: 0.85 }).box(deep, deep + 0.016, h + 0.35, h + 0.41, -0.04, 0.04, 'X');
    b.use(STEEL, KIND.steel, { lit: LIT }).box(deep, deep + 0.02, 0.95, 1.3, w + 0.35, w + 0.5, 'XyYzZ');
    b.use(0x2fd3ff, 0, { glow: 0.8 }).box(deep + 0.02, deep + 0.026, 1.1, 1.15, w + 0.4, w + 0.45, 'X');
    const z = -w - 0.62, x = deep + 0.012;
    board(o, 'liftSign', [[x, 1.75, z + 0.45], [x, 1.75, z - 0.45], [x, 2.05, z - 0.45], [x, 2.05, z + 0.45]]);
    o.wall(deep, -half, deep, half, -0.3, high);
    for (const k of [-half, half]) o.wall(0, k, deep, k, -0.3, high);
  });
}

// ---------- what stands and hangs in the hall ----------

// From the hall one looks through glass at the escalators of Pintu C: over the steel of the nearer one, and below it at a dark red wall.
function besideC(t) {
  const { b, plain } = t, { u0, u1, v } = SIDE, C = way('C'), w = C.at[1] + C.half, foot = u1 - 2.9, steps = (u) => F + Math.max(0, foot - u) / Math.sqrt(3), low = (u) => Math.min(R, Math.max(F, steps(u) - 1));
  const to = foot - (R + 1 - F) * Math.sqrt(3), us = [u1, foot - Math.sqrt(3), to, u0];
  b.use(DARK_RED, KIND.panel, { lit: LIT });
  for (let i = 1; i < us.length; i++) if (us[i] < us[i - 1]) flat(b, [[us[i], F, w - 0.1], [us[i - 1], F, w - 0.1], [us[i - 1], low(us[i - 1]) + 0.02, w - 0.1], [us[i], low(us[i]) + 0.02, w - 0.1]], [0, 0, 1]);
  b.use(0x1d1c1d, KIND.stone, { lit: LIT }).box(u0, u1, F, F, w - 0.1, v, 'Y');
  b.use(0x7b6e64, KIND.panel, { lit: 0.55 }).box(u0, u1, R, R, w - 0.1, v, 'y');
  // Steel posts from the side of the escalator up to the ceiling.
  b.use(STEEL, KIND.steel, { lit: LIT });
  for (let u = u1 - 0.1; steps(u) + 0.95 < R - 0.1; u -= plain ? 2.4 : 1.2) b.box(u - 0.025, u + 0.025, steps(u) + 0.85, R, w - 0.09, w - 0.03, 'xXZ');
  railing(t, F, [u1, v - 0.03], [foot - 6.2, v - 0.03], { every: 1.2 });
}

function* gates(t) {
  for (const row of ROWS) yield* gateRow(t, F, row);
  // The yellow signs over them, for both sides, between the columns and the long wall.
  for (const { u } of GATES) for (const turn of [WEST, EAST]) overGates(t, F, R, { u: u + (turn === WEST ? -0.1 : 0.1), v0: COLUMN[1], v1: HALL_WALL - 1.4, turn });
  // Where a row does not reach a wall, a railing does. In the west the column stands in the row.
  const { u, v0 } = GATES[0];
  railing(t, F, [u, wallAt(u, RED)], [u, v0 - 0.1]);
  railing(t, F, [u, COLUMN[0]], [u, COLUMN[1]]);
}

// The gates stand on both sides of a column. One lane beside the desk is wide, for wheelchairs.
const COLUMN = [COLUMNS.v - COLUMNS.wide / 2 - 0.06, COLUMNS.v + COLUMNS.wide / 2 + 0.06];
export const ROWS = [
  { of: 'north-east', u: GATES[0].u, v0: GATES[0].v0, v1: COLUMN[0], wide: ['v0'] }, { of: 'north-east', u: GATES[0].u, v0: COLUMN[1], v1: HALL_WALL },
  { of: 'south-west', u: GATES[1].u, v0: GATES[1].v0, v1: COLUMN[0] }, { of: 'south-west', u: GATES[1].u, v0: COLUMN[1], v1: GATES[1].office.v0, wide: ['v1'] },
];

function* things(t) {
  const [{ counter: desk }, { office }] = GATES, long = { v: HALL_WALL, turn: SOUTH }; // the long wall, what stands there looks across the hall
  // The two round desks for questions, and the ticket machines.
  yield* counter(t, F, R, { ...desk, turn: NORTH, name: 'desk' });
  yield* counter(t, F, R, { u: (office.u0 + office.u1) / 2, r: 2.9, ...long, name: 'desk' });
  yield* machines(t, F, R, { u: MACHINES[0].u, v: MACHINES[0].v, turn: WEST, n: 5, deep: 1.5 });
  yield* machines(t, F, R, { u: MACHINES[1].u, v: MACHINES[1].v, turn: EAST, n: 4, deep: 0.45 });
  yield* shop(t, F, R, { u: (SHOP.u0 + SHOP.u1) / 2, v: SHOP.v - 1.8, turn: NORTH, w: SHOP.u1 - SHOP.u0 - 0.2, deep: 1.8 });
  // Along the long wall inside the gates, from west to east.
  fireBox(t, F, { u: 29.6, ...long });
  doors(t, F, { u: 25.8, ...long });
  frame(t, F, { u: 18, ...long, w: 1.8, h: 1.1, y: 1.05, name: 'lineMap' });
  frame(t, F, { u: 15.9, ...long, w: 1.1, h: 1.5, y: 0.8, name: 'areaMap' });
  yield* vending(t, F, { u: 7.1, ...long, kinds: ['ice', 'photo', 'white'] });
  yield* kiosk(t, F, R, { u: 3.1, ...long, w: 3.4, deep: 1.9 });
  frame(t, F, { u: 0.1, ...long, w: 1.1, h: 1.5, y: 0.8, name: 'areaMap' });
  frame(t, F, { u: -1.6, ...long, w: 1.5, h: 1.9, y: 0.6, name: 'exitList' });
  frame(t, F, { u: -3.2, ...long, w: 0.5, h: 0.7, y: 1.3, name: 'rules' });
  fireBox(t, F, { u: -7, ...long });
  standee(t, F, { u: -16, v: HALL_WALL - 0.5, turn: SOUTH, name: 'times' });
  doors(t, F, { u: -30, ...long });
  fireBox(t, F, { u: -32.2, ...long });
  yield;
  // Opposite: the toilets, and doors nobody opens.
  doors(t, F, { u: -24.6, v: RED, turn: NORTH, name: 'toilets' });
  doors(t, F, { u: -39, v: wallAt(-39, RED), turn: NORTH });
  // Before the gates in the west, towards Low Yat and Jalan Alor.
  yield* parcels(t, F, { u: 43.4, ...long, n: 7 });
  frame(t, F, { u: 49, ...long, w: 1.8, h: 1.1, y: 1.05, name: 'lineMap' });
  frame(t, F, { u: 51.4, ...long, w: 1.1, h: 1.5, y: 0.8, name: 'areaMap' });
  frame(t, F, { u: 43.2, v: -15.4, turn: NORTH, w: 0.9, h: 1.3, y: 0.9, name: 'listC' });
  frame(t, F, { u: 45.2, v: -15.4, turn: NORTH, w: 1.1, h: 1.5, y: 0.8, name: 'areaMap' });
  // Before the gates in the east, towards Lot 10 and Pavilion.
  frame(t, F, { u: -61, ...long, w: 1.8, h: 1.1, y: 1.05, name: 'lineMap' });
  frame(t, F, { u: -63.2, ...long, w: 1.1, h: 1.5, y: 0.8, name: 'areaMap' });
  standee(t, F, { u: -56, v: -8.7, turn: NORTH, name: 'times' });
  for (const [u, w, h, y, name] of [[-72.4, 1.5, 1.9, 0.6, 'exitList'], [-74.6, 1.8, 1.1, 1.05, 'lineMap'], [-76.8, 1.1, 1.5, 0.8, 'areaMap']]) frame(t, F, { u, v: wallAt(u, -4.2) + 0.02, turn: NORTH, w, h, y, name });
  yield;
  yield* kiosk(t, F, R, { u: -94, v: wallAt(-94, 6), turn: SOUTH, w: 4.4, deep: 2 });
  for (const u of [-105.5, -113]) doors(t, F, { u, v: wallAt(u, 6), turn: SOUTH });
  doors(t, F, { u: -126.42, v: 0.4, turn: WEST });
}

// Where the wall of the hall is at u, the nearest one to v.
function wallAt(u, near) {
  let best = Infinity;
  outline.forEach(([a, c], i) => {
    const [p, q] = outline[(i + 1) % outline.length];
    if (a === p || (u - a) * (u - p) > 0) return;
    const v = c + ((q - c) * (u - a)) / (p - a);
    if (Math.abs(v - near) < Math.abs(best - near)) best = v;
  });
  return best;
}

function signs(t) {
  for (const [i, { at: [u, v], walks, w, front }] of SIGNS.entries()) hanging(t, F, R, { u, v, turn: walks, w, h: high(front), front: `hall${i}`, back: `hall${i}b` });
}

// Strips with grooves in the floor lead people who cannot see: along the hall, and from there to the gates and to every way up.
function guiding(t) {
  const { b } = t, y = F + 0.004, half = GUIDE.wide / 2, v = GUIDE.hall;
  b.use(0x4b4845, KIND.ribs, { lit: LIT });
  const line = (...points) => {
    for (let i = 1; i < points.length; i++) {
      const [[u0, v0], [u1, v1]] = [points[i - 1], points[i]], l = Math.hypot(u1 - u0, v1 - v0), n = [(-(v1 - v0) / l) * half, ((u1 - u0) / l) * half], e = [((u1 - u0) / l) * half, ((v1 - v0) / l) * half];
      flat(b, [[u0 - e[0] + n[0], v0 - e[1] + n[1]], [u1 + e[0] + n[0], v1 + e[1] + n[1]], [u1 + e[0] - n[0], v1 + e[1] - n[1]], [u0 - e[0] - n[0], v0 - e[1] - n[1]]].map(([p, q]) => [p, y, q]), UP);
    }
  };
  line([-42, v], [32.5, v]);
}
