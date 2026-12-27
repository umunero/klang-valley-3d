// What stands before the walls of a ticket hall, lies flat in them or sticks out of them, beside the pieces in fittings.js: a wide grey board with
// a map, a stand where a robot makes coffee, doors one hardly sees, the side of the ticket machines with the fares, a roller shutter, grey doors
// in a frame of steel, the lift to the street, high tables, a sign one sees from afar, and the green lamp over the way out.
// t, F, R, u, v and turn are as in fittings.js. The boards they ask for by themselves are FITTINGS in plates.js.

import { KIND } from '../../world/build.js';
import { board, standing } from '../parts.js';
import { BLACK, JOINT, LIT, ON, PANE, PROUD, STEEL, around, block, pad, shade, soft } from './fittings.js';

// Half of a thin dark line. On the few dots of weak devices it has to be wider, or it breaks into dashes.
const line = (plain) => (plain ? 0.011 : 0.005);

// A grey board on a black foot. Above it shows a map behind glass, below it is plain and pale. name: the board of the map, about 3 : 4.
export function totem(t, F, { u, v, turn, name, w = 1.1, high = 2.7 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, deep = 0.1, half = 1.2, x = deep + PROUD;
    b.use(BLACK, KIND.paint, ON);
    if (!plain) block(b, -deep - PROUD, deep + PROUD, 0, 0.2, -c - PROUD, c + PROUD, 'xXYzZ', 1);
    b.use(0x5b5e61, KIND.steel, ON);
    block(b, -deep, deep, plain ? 0 : 0.2, high, -c, c, plain ? 'xzZ' : 'xYzZ', 0.85);
    b.use(0xcbccca, KIND.paint, ON);
    pad(b, deep, plain ? 0 : 0.2, half, -c, c);
    b.use(0x111214, KIND.paint, ON);
    pad(b, deep, half, high, -c, c);
    if (name) board(o, name, [[x, half + 0.05, c - 0.05], [x, half + 0.05, 0.05 - c], [x, high - 0.05, 0.05 - c], [x, high - 0.05, c - 0.05]]);
    around(o, -deep, deep, -c, c, high);
  });
}

// An orange stand where an arm makes coffee behind glass. name: the lit board over it, 5 : 1.
export function cafe(t, F, R, { u, v, turn, w = 1.9, deep = 1.3, name = 'cafe' }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, g, plain } = o, c = w / 2, top = Math.min(2.35, R - F - 0.1), low = top - 0.36, r = 0.16, post = 0.15, bar = 0.92, back = 0.3, COLOR = 0xe07f1a;
    // The frame, with two round corners.
    const arc = plain ? [[c, top]] : [0, 1, 2, 3].map((i) => { const a = (i / 3) * (Math.PI / 2); return [c - r + r * Math.cos(a), top - r + r * Math.sin(a)]; }), over = [...arc, ...arc.map(([z, y]) => [-z, y]).reverse()];
    b.use(COLOR, KIND.paint, ON);
    const rim = [[c, 0.1], ...over, [-c, 0.1]];
    for (let i = 1; i < rim.length; i++) {
      const [[z0, y0], [z1, y1]] = [rim[i - 1], rim[i]], tone = (y) => 0.72 + 0.24 * (y / top);
      soft(b, [[0, y0, z0], [deep, y0, z0], [deep, y1, z1], [0, y1, z1]], [0, z0 - z1, y1 - y0], [tone(y0), tone(y0), tone(y1), tone(y1)]);
    }
    b.face([[deep, low, c], [deep, low, -c], ...over.map(([z, y]) => [deep, y, z]).reverse()]);
    for (const k of [-1, 1]) block(b, deep, deep, 0.1, low, k * (c - post / 2) - post / 2, k * (c - post / 2) + post / 2, 'X');
    block(b, deep, deep, 0.1, bar, -c + post, c - post, 'X');
    board(o, name, [[deep + PROUD, low + 0.08, 0.55], [deep + PROUD, low + 0.08, -0.55], [deep + PROUD, low + 0.3, -0.55], [deep + PROUD, low + 0.3, 0.55]]);
    b.use(BLACK, KIND.paint, ON);
    if (plain) pad(b, deep - 0.02, bar, low, -c + post, c - post);
    else {
      b.box(0, deep - 0.03, 0, 0.1, -c + 0.03, c - 0.03, 'XzZ');
      // Inside: dark walls, a steel table with two machines, and the arm between them.
      b.use(0x33363a, KIND.paint, { lit: 0.95 });
      pad(b, back, bar, low, -c + post, c - post);
      b.box(back, deep, bar, low, -c + post, -c + post, 'Z').box(back, deep, bar, low, c - post, c - post, 'z');
      b.use(0xeef4f6, 0, { glow: 0.8 }).box(back, deep, low, low, -c + post, c - post, 'y');
      b.use(STEEL, KIND.steel, ON).box(back, deep, bar, bar, -c + post, c - post, 'Y');
      for (const [z, half, high, color] of [[c - 0.42, 0.2, 0.52, 0xb4babd], [-c + 0.44, 0.22, 0.42, 0x2b2e32]]) {
        b.use(color, KIND.steel, ON);
        block(b, back + 0.05, back + 0.5, bar, bar + high, z - half, z + half, 'XYzZ', 0.8);
        b.use(0x0d0e10, KIND.paint, ON);
        pad(b, back + 0.5 + PROUD, bar + 0.06, bar + high * 0.55, z - half + 0.05, z + half - 0.05);
        b.use(0x5ec8ff, 0, { glow: 0.7 });
        pad(b, back + 0.5 + PROUD, bar + high * 0.7, bar + high * 0.86, z - 0.07, z + 0.07);
      }
      b.use(0xf1f3f3, KIND.paint, ON);
      const x = back + 0.62, at = (y, z, out = 0) => [x + out, bar + y, z];
      block(b, x - 0.09, x + 0.09, bar, bar + 0.12, -0.09, 0.09, 'xXYzZ', 0.9);
      b.beam(at(0.1, 0), at(0.42, 0.1), 0.09, 0.09).beam(at(0.42, 0.1), at(0.66, -0.14, 0.06), 0.075, 0.075).beam(at(0.66, -0.14, 0.06), at(0.46, -0.26, 0.12), 0.055, 0.055);
      b.use(0xf07f1d, KIND.paint, ON);
      for (const [y, z, out] of [[0.42, 0.1, 0], [0.66, -0.14, 0.06]]) b.box(x + out - 0.055, x + out + 0.055, bar + y - 0.055, bar + y + 0.055, z - 0.055, z + 0.055, 'xXyYzZ');
      // Below the glass a dark flap where the cup comes out, and a screen beside it.
      b.use(0x111214, KIND.paint, ON);
      pad(b, deep + PROUD, 0.5, 0.8, -0.2, 0.2);
      b.use(0x7fd0ff, KIND.screen, { glow: 0.7 });
      pad(b, deep + PROUD, 0.5, 0.8, 0.32, 0.54);
      g.use(PANE, KIND.glass, { glow: 0.03, lit: 0.84 }).face([[deep - 0.03, bar, c - post], [deep - 0.03, bar, -c + post], [deep - 0.03, low, -c + post], [deep - 0.03, low, c - post]]);
    }
    around(o, 0, deep, -c, c, top);
  });
}

// Doors for the fire service, flat in a white wall: one only sees their joints, a small lock and a red sign. left, right: how wide the panels
// beside them are; in one of them there is a red button, in the left one if button is 1. Over all of it runs a black line, as high as the one in
// the columns.
export function hatch(t, F, R, { u, v, turn, w = 1.8, h = 1.85, left = 0.65, right = 0.75, button = -1 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, x = PROUD, foot = 0.25, top = R - F - 0.02, m = -c / 2, joint = Math.min(JOINT, top);
    const thin = line(plain), upright = (z, y1) => pad(b, x, foot, y1, z - thin, z + thin);
    b.use(0x5c5d5e, KIND.paint, ON);
    for (const z of plain ? [c, -c] : [c + left, c, -c, -c - right]) upright(z, joint);
    if (!plain) {
      upright(0, h);
      for (const z of [c + left, c, -c, -c - right]) pad(b, x, joint + 0.015, top, z - thin, z + thin);
      pad(b, x, h, h + 0.012, -c + thin, c - thin);
      b.use(BLACK, KIND.paint, ON);
      for (const y of [0.98, 1.05, 1.12]) pad(b, x, y, y + 0.03, -0.075, -0.045);
    }
    b.use(BLACK, KIND.paint, ON);
    pad(b, x, joint, joint + 0.015, -c - right, c + left);
    b.use(0x9c1a15, KIND.paint, ON).box(0, PROUD + 0.004, 1.27, 1.73, m - 0.17, m + 0.17, plain ? 'X' : 'XYyzZ'); // before the joints, or it flickers where one runs through it
    board(o, 'hoseReel', [[x + PROUD, 1.28, m + 0.16], [x + PROUD, 1.28, m - 0.16], [x + PROUD, 1.72, m - 0.16], [x + PROUD, 1.72, m + 0.16]]);
    if (plain) return;
    b.use(0x74201c, KIND.paint, ON);
    const red = button > 0 ? c + left / 2 : -c - right / 2;
    block(b, 0, 0.035, 1.38, 1.48, red - 0.05, red + 0.05, 'XYyzZ', 1);
  });
}

// A white door that lies flat in a white wall: one only sees the thin line around it, its handle and a small dark plate. n: its leaves, side by
// side. plates: [where the middle of a plate is, how wide it is, from which height to which]; + is to the left. locks: two round ones at its left
// edge in place of a handle.
export function leaf(t, F, { u, v, turn, w = 0.86, h = 2.08, n = 1, color = 0xf2f2ee, plates = [[-0.01, 0.32, 1.5, 1.56]], locks = false }) {
  const x = 0.024, c = w / 2;
  standing(t, u, F, v, turn, ({ b, plain }) => {
    const rim = line(plain) * 2;
    b.use(0x4c4d4e, KIND.paint, ON);
    pad(b, x, 0, h + rim, -c - rim, c + rim);
    if (plain) return;
    b.use(BLACK, KIND.paint, ON);
    for (const [z, wide, y0, y1] of plates) pad(b, x + PROUD * 2, y0, y1, z - wide / 2, z + wide / 2);
    if (locks) for (const y of [0.99, 1.07]) pad(b, x + PROUD * 2, y, y + 0.035, c - 0.085, c - 0.05);
    b.use(0x8d959a, KIND.steel, ON);
    const z = n > 1 ? 0.05 : -c + 0.05;
    if (!locks) block(b, x + PROUD * 2, x + 0.065, 1.0, 1.025, z, z + 0.12, 'XYyzZ', 1);
  });
  standing({ ...t, b: t.own ?? t.b }, u, F, v, turn, ({ b, plain }) => { b.use(color, KIND.paint, ON); for (let i = 0; i < n; i++) pad(b, x + PROUD, line(plain) * 2, h, -c + (i / n) * w + (i ? line(plain) : 0), -c + ((i + 1) / n) * w - (i < n - 1 ? line(plain) : 0)); });
}

// Two maps side by side in one dark case, from below the hips up to the line of all panels. names: the left and the right one, 1.1 by 1.4 m.
export function maps(t, F, R, { u, v, turn, names }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = 1.15, x = 0.06, y0 = 0.92, y1 = Math.min(JOINT - 0.01, R - F - 0.04), e = x + PROUD;
    b.use(0x2c2f33, KIND.paint, ON);
    if (plain) pad(b, x, y0, y1, -c, c);
    else block(b, 0, x, y0, y1, -c, c, 'XYyzZ', 1);
    for (const [i, name] of names.entries()) { const z = c - 0.04 - i * 1.12; board(o, name, [[e, y0 + 0.03, z], [e, y0 + 0.03, z - 1.1], [e, y1 - 0.12, z - 1.1], [e, y1 - 0.12, z]]); }
  });
}

// The door of an escape way: a wide and a narrow white leaf in a frame of steel, with a bar to push, a red plate and a red sign.
export function escape(t, F, R, { u, v, turn }) {
  standing(t, u, F, v, turn, ({ b, plain }) => {
    const c = 0.9, door = 0.78, deep = 0.13, x = 0.024, head = 2.2, top = Math.min(2.7, R - F - 0.02), split = 0.17; // the wide leaf is on the right
    b.use(0x8d8a84, KIND.steel, ON);
    if (plain) pad(b, x, 0, top, -c, c);
    else {
      for (const k of [-1, 1]) block(b, 0, deep, 0, top, Math.min(k * door, k * c), Math.max(k * door, k * c), 'XYzZ', 0.86);
      b.box(0, deep, head, top, -door, door, 'XYy');
      b.use(0x1a1c1f, KIND.paint, ON);
      pad(b, x, 0, head, -door, door);
    }
    b.use(0xe4e4de, KIND.paint, ON);
    for (const [a, z] of [[-door + 0.01, split - 0.005], [split + 0.005, door - 0.01]]) { pad(b, x + PROUD, 0.012, head - 0.01, a, z); shade(b, 0.84, 0.84, 1, 1); }
    b.use(0xc4201a, KIND.paint, ON);
    pad(b, x + PROUD * 2, 1.11, 1.33, -0.68, 0.08);
    if (plain) return;
    pad(b, x + PROUD * 2, 1.53, 1.68, -0.47, -0.13);
    b.use(0xf4f4f1, KIND.paint, ON);
    pad(b, x + PROUD * 2.5, 1.18, 1.26, -0.6, 0);
    pad(b, x + PROUD * 2.5, 1.585, 1.625, -0.43, -0.17);
    b.use(STEEL, KIND.steel, ON);
    block(b, x + PROUD * 2, x + 0.09, 0.98, 1.02, -0.7, 0.1, 'XYyzZ', 1); // the bar
    b.use(0x3a3c40, KIND.paint, ON);
    block(b, x + PROUD * 2, x + 0.08, 2.08, 2.15, -0.62, -0.3, 'XYyzZ', 1); // what pulls it shut
    pad(b, x + PROUD * 2, 1.49, 1.6, 0.3, 0.6);
  });
}

// A small box on a wall: a red or a green button, a reader for cards, a bell, a cabinet. y: its lower edge. mark: the colour of what is in its
// middle; name: a board on it instead.
export function gadget(t, F, { u, v, turn, y, w, h, deep = 0.035, color, mark, name }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, x = deep + PROUD;
    b.use(color, KIND.paint, ON);
    if (plain && deep < 0.1) pad(b, deep, y, y + h, -c, c);
    else block(b, 0, deep, y, y + h, -c, c, plain ? 'XzZ' : 'XYyzZ', 1);
    if (name) board(o, name, [[x, y + 0.02, c - 0.02], [x, y + 0.02, 0.02 - c], [x, y + h - 0.02, 0.02 - c], [x, y + h - 0.02, c - 0.02]]);
    if (mark === undefined || plain) return;
    b.use(mark, KIND.paint, ON);
    pad(b, deep + PROUD * 0.5, y + h * 0.3, y + h * 0.7, -c * 0.45, c * 0.45);
  });
}

// Sheets of paper flat on a wall: the fares, the rules, and a long list beside them.
export function sheets(t, F, { u, v, turn, w = 1.62, h = 1.66, y = 0.8 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, x = PROUD * 2;
    if (!plain) { b.use(0x8f9490, KIND.paint, ON); pad(b, PROUD, y - 0.008, y + h + 0.008, -c - 0.008, c + 0.008); } // their thin edge
    board(o, 'fares', [[x, y, c], [x, y, -c], [x, y + h, -c], [x, y + h, c]]);
  });
}

// A window with nobody behind it: dark glass in a thin frame, and in it a lamp of the hall. y: its lower edge.
export function darkPane(t, F, { u, v, turn, w = 1.8, h = 1.45, y = 1.25 }) {
  standing(t, u, F, v, turn, ({ b, plain }) => {
    const c = w / 2;
    if (!plain) { b.use(0x6d7276, KIND.paint, ON); pad(b, PROUD, y - 0.03, y + h + 0.03, -c - 0.03, c + 0.03); }
    b.use(0x18202a, KIND.paint, ON);
    pad(b, PROUD * 2, y, y + h, -c, c);
    if (plain) return;
    b.use(0x8c98a3, KIND.paint, ON);
    pad(b, PROUD * 3, y + h * 0.8, y + h * 0.83, -c * 0.3, c * 0.75);
  });
}

// A banner that stands by itself on a flat foot. w, h: the size of its board `name`.
export function banner(t, F, { u, v, turn, w = 0.85, h = 2, name }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, x = 0.014 + PROUD;
    b.use(0xa9aeb2, KIND.steel, ON);
    block(b, -0.14, 0.1, 0, 0.06, -c, c, plain ? 'XY' : 'xXYzZ', 0.9);
    block(b, -0.014, 0.014, 0.06, h + 0.07, -c, c, plain ? 'x' : 'xYzZ', 0.9);
    board(o, name, [[x, 0.06, c], [x, 0.06, -c], [x, h + 0.06, -c], [x, h + 0.06, c]]);
    around(o, -0.14, 0.1, -c, c, h);
  });
}

// A closed roller shutter, flat in a white wall.
export function shutter(t, F, R, { u, v, turn, w = 2.15, h = 2.46 }) {
  standing(t, u, F, v, turn, ({ b, plain }) => {
    const c = w / 2, x = 0.024, high = Math.min(h, R - F - 0.04);
    b.use(0x3f4144, KIND.paint, ON);
    pad(b, x, 0, high + 0.02, -c - 0.02, c + 0.02);
    b.use(0xb7bdc2, KIND.steel, ON);
    pad(b, x + PROUD, 0.012, high, -c, c);
    if (plain) return;
    b.use(0x8b9197, KIND.paint, ON);
    for (let y = 0.22; y < high - 0.04; y += 0.115) pad(b, x + PROUD * 2, y, y + 0.012, -c, c);
    b.use(0x9aa0a5, KIND.steel, ON);
    block(b, x + PROUD, x + 0.045, 0.012, 0.1, -c + 0.02, c - 0.02, 'XYzZ', 0.9); // the bar at its foot
  });
}

// A small white note on a wall.
export function note(t, F, { u, v, turn, w = 0.31, h = 0.2, y = 1.4 }) {
  standing(t, u, F, v, turn, ({ b, plain }) => {
    const c = w / 2, x = PROUD;
    b.use(0xfafaf6, KIND.paint, ON);
    pad(b, x, y, y + h, -c, c);
    if (plain) return;
    b.use(0x6d7174, KIND.paint, ON);
    for (const [i, long] of [0.8, 0.66, 0.74, 0.4].entries()) pad(b, x + PROUD * 0.5, y + h * (0.76 - i * 0.18), y + h * (0.82 - i * 0.18), c - 0.03 - (w - 0.06) * long, c - 0.03);
  });
}

// The lift up to the street: two leaves of brown steel in a frame that reaches up to the ceiling, over them a lit sign and a green light. On the wall
// beside it, to the right of who stands before it or to the left if side is 1, hangs which level this is, how the lift is used, and a telephone.
// sign, level: the names of the boards over it and beside it, 1.28 by 0.33 m and 0.44 by 0.34 m.
export const LIFT_WIDE = 1.81;
export function streetLift(t, F, R, { u, v, turn, side = -1, sign, level }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = LIFT_WIDE / 2, door = 0.65, head = 2.23, high = R - F, deep = 0.1, x = 0.024, STEELY = 0x8d8a84, z = side * (c + 0.45);
    b.use(STEELY, KIND.steel, ON);
    for (const k of [-1, 1]) block(b, 0, deep, 0, high, Math.min(k * door, k * c), Math.max(k * door, k * c), 'XzZ', 0.86);
    b.box(0, deep, head, high, -door, door, 'Xy');
    b.use(0x141517, KIND.paint, ON);
    pad(b, x, 0, head, -door, door);
    b.use(0x766c61, KIND.steel, ON);
    for (const k of [-1, 1]) { pad(b, x + PROUD, 0.012, head, k < 0 ? -door : line(plain), k < 0 ? -line(plain) : door); shade(b, 0.82, 0.82, 1, 1); }
    // Over the door
    const y0 = Math.min(2.65, high - 0.36), e = deep + PROUD;
    b.use(0x2b2e32, KIND.paint, ON).box(deep, deep + 0.05, y0 - 0.02, y0 + 0.35, -0.66, 0.66, plain ? 'X' : 'XYyzZ');
    board(o, sign, [[e + 0.05, y0, 0.64], [e + 0.05, y0, -0.64], [e + 0.05, y0 + 0.33, -0.64], [e + 0.05, y0 + 0.33, 0.64]]);
    b.use(0x101215, KIND.paint, ON);
    pad(b, e, y0 - 0.25, y0 - 0.12, -0.37, 0.37);
    b.use(0x8df03a, 0, { glow: 0.85 });
    pad(b, e + PROUD, y0 - 0.215, y0 - 0.155, -0.2, 0.2);
    // Beside it
    board(o, level, [[PROUD, 1.95, z + 0.22], [PROUD, 1.95, z - 0.22], [PROUD, 2.29, z - 0.22], [PROUD, 2.29, z + 0.22]]);
    if (plain) return;
    b.use(0xd9dbd8, KIND.paint, ON);
    pad(b, PROUD, 1.58, 1.91, z - 0.155, z + 0.155);
    b.use(0x5b5f63, KIND.paint, ON);
    for (const y of [1.65, 1.72, 1.79, 1.85]) pad(b, PROUD * 1.5, y, y + 0.02, z - 0.12, z + 0.1);
    b.use(0xd8c23a, KIND.paint, ON);
    block(b, 0, 0.05, 1.3, 1.51, z - 0.1, z + 0.1, 'XYyzZ', 1);
    block(b, 0, 0.035, 0.94, 1.3, z - 0.04, z + 0.04, 'XyzZ', 0.9);
    b.use(STEEL, KIND.steel, ON); // the button on the frame
    const m = side * (door + c) / 2;
    block(b, deep, deep + 0.02, 0.98, 1.3, m - 0.06, m + 0.06, 'XYyzZ', 1);
    b.use(0x2fd3ff, 0, { glow: 0.8 });
    pad(b, deep + 0.02 + PROUD * 0.5, 1.12, 1.16, m - 0.02, m + 0.02);
  });
}

// A frame of steel in a white wall: in it a pair of grey doors and a white panel, each below slits for the air; with `machine` there is a dark niche
// in place of the panel, and in it a machine in orange and blue. It is so wide, and from the left its parts are so wide.
const PARTS = [0.25, 1.16, 0.27, 1.23, 0.25];
export const STEEL_FRAME = { w: PARTS.reduce((sum, w) => sum + w), h: 2.5 };
export function steelFrame(t, F, R, { u, v, turn, machine = false }) {
  standing(t, u, F, v, turn, ({ b, plain }) => {
    const deep = 0.12, slits = 2.13, head = 2.3, h = Math.min(STEEL_FRAME.h, R - F - 0.04), COLOR = 0x8a8782, x = plain ? 0.06 : 0.024;
    let from = STEEL_FRAME.w / 2;
    if (plain) { b.use(COLOR, KIND.steel, ON); block(b, 0, x - PROUD, 0, h, -from, from, 'XzZ', 0.86); } // one flat board, the doors on it
    for (const [i, w] of PARTS.entries()) {
      const z1 = from, z0 = from - w, m = (z0 + z1) / 2;
      from = z0;
      if (i % 2 === 0) { if (!plain) { b.use(COLOR, KIND.steel, ON); block(b, 0, deep, 0, h, z0, z1, 'XYzZ', 0.86); } continue; }
      if (!plain) b.use(COLOR, KIND.steel, ON).box(0, deep, head, h, z0, z1, 'XYy');
      b.use(0x1a1c1f, KIND.paint, ON);
      pad(b, x, 0, head, z0, z1);
      b.use(i === 1 ? 0x77797a : 0x3a3c3e, KIND.paint, ON);
      for (let y = slits + 0.012; y < head - 0.02 && !plain; y += 0.035) pad(b, x + PROUD, y, y + 0.018, z0 + 0.02, z1 - 0.02);
      b.use(i === 1 ? 0xaeb1b2 : 0xf0f0ec, KIND.paint, ON);
      const thin = line(plain), rim = thin * 2;
      for (const [a, c] of i === 1 ? [[m + thin, z1 - rim], [z0 + rim, m - thin]] : [[z0 + rim, z1 - rim]]) { pad(b, x + PROUD, 0.012, slits - 0.012, a, c); shade(b, 0.86, 0.86, 1, 1); }
      if (machine && i === 3) {
        const p = x + PROUD * 2, a = m - 0.4, c = m + 0.24; // the machine stands a little to the right, a bin to its left
        b.use(0x26282a, KIND.paint, ON);
        pad(b, p, 0.012, plain ? 2.1 : slits - 0.012, z0 + 0.012, z1 - 0.012);
        if (!plain) { b.use(0x17181a, KIND.paint, ON); block(b, p, p + 0.05, 0.02, 0.86, c + 0.06, c + 0.32, 'XYzZ', 0.8); }
        b.use(0x2a4fa8, KIND.paint, { lit: LIT, glow: 0.1 });
        pad(b, p + PROUD, 0.03, 0.36, a, c);
        b.use(0xf09a1c, KIND.paint, { lit: LIT, glow: 0.12 });
        pad(b, p + PROUD, 0.36, 0.78, a, c);
        pad(b, p + PROUD, 1.52, 2.04, a, c);
        b.use(0x14161c, KIND.paint, ON);
        pad(b, p + PROUD, 0.78, 1.52, a, c);
        b.use(0x3a7be0, KIND.screen, { glow: 0.6 });
        pad(b, p + PROUD * 2, 0.98, 1.44, a + 0.08, c - 0.08);
        if (plain) continue;
        b.use(0xf4f8ff, KIND.screen, { glow: 0.7 });
        pad(b, p + PROUD * 3, 1.16, 1.3, m - 0.14, m - 0.02);
        b.use(0x2b2622, KIND.paint, ON);
        pad(b, p + PROUD * 2, 1.76, 1.82, a + 0.1, c - 0.1);
        continue;
      }
      if (plain || i !== 1) continue;
      b.use(0x55585b, KIND.steel, ON);
      block(b, x + PROUD, x + 0.05, 0.34, 0.42, z1 - 0.32, z1 - 0.24, 'XYyzZ', 1); // a socket
    }
  });
}

// The side of the white block with the ticket machines: flat white panels before a wall, with all that one reads before one buys a ticket. From
// the left: the board `rules`, four sheets with a long list beside them, and at the corner on the right, on its narrow side, a small sticker.
export function fares(t, F, R, { u, v, turn, w = 3.6, deep = 0.4, rules }) {
  const high = R - F, c = w / 2, line = JOINT < high ? JOINT : high, x = deep + PROUD, at = (s) => c - s; // s: metres from the left
  standing({ ...t, b: t.own ?? t.b }, u, F, v, turn, ({ b }) => { b.use(0xf2f2ee, KIND.paint, ON); b.box(0, deep, 0.2, high, -c, c, 'XzZ'); });
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o;
    b.use(BLACK, KIND.paint, ON).box(0, deep - 0.015, 0, 0.2, -c + 0.015, c - 0.015, 'XzZ');
    around(o, 0, deep, -c, c, high);
    board(o, 'fares', [[x, 0.8, at(1.43)], [x, 0.8, at(3.05)], [x, 2.46, at(3.05)], [x, 2.46, at(1.43)]]);
    if (rules) board(o, rules, [[x, 1.1, at(0.45)], [x, 1.1, at(0.83)], [x, 1.63, at(0.83)], [x, 1.63, at(0.45)]]);
    if (plain) return;
    b.use(0x5c5d5e, KIND.paint, ON);
    for (const s of [0.24, 0.94, 1.36, 2.5, 3.1]) for (const [y0, y1] of s === 2.5 ? [[0.2, 0.79]] : [[0.2, line - 0.02], [line + 0.02, high]]) if (y1 - y0 > 0.05) pad(b, x, y0, y1, at(s) - 0.005, at(s) + 0.005);
    if (line < high) { b.use(BLACK, KIND.paint, ON); pad(b, x, line - 0.007, line + 0.007, -c, c); }
    b.use(0x2b2e32, KIND.paint, ON);
    for (const y of [0.56, 0.66]) pad(b, x, y, y + 0.05, at(2.6), at(2.55));
    const z = -c - PROUD;
    board(o, 'sticker', [[deep - 0.09, 1.5, z], [deep - 0.29, 1.5, z], [deep - 0.29, 1.82, z], [deep - 0.09, 1.82, z]]);
  });
}

// High narrow tables of dark steel side by side along a wall, to stand at with a cup.
export function ledge(t, F, { u, v, turn, w = 3, deep = 0.36, high = 1.08, n = 3 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, each = w / n, thin = 0.035;
    b.use(0x3a302c, KIND.paint, ON);
    block(b, 0.03, deep, high - 0.045, high, -c, c, 'XYyzZ', 1);
    b.use(0x26221f, KIND.steel, ON);
    for (let i = 0; i < n; i++) {
      for (const z of [-c + i * each + 0.06, -c + (i + 1) * each - 0.06]) for (const x of plain ? [deep - 0.05] : [0.07, deep - 0.05]) b.box(x - thin / 2, x + thin / 2, 0, high - 0.045, z - thin / 2, z + thin / 2, plain ? 'X' : 'xXzZ');
      if (!plain) b.box(deep - 0.05 - thin / 2, deep - 0.05 + thin / 2, 0.18, 0.18 + thin, -c + i * each + 0.08, -c + (i + 1) * each - 0.08, 'XYy');
    }
    around(o, 0, deep, -c, c, high);
  });
}

// A sign that sticks out of a wall, `long` metres. names: its boards, the first for who walks along the wall with the wall to the left.
export function flag(t, F, { u, v, turn, names, y = 2.7, long = 0.66, h = 0.33 }) {
  standing(t, u, F, v, turn, (o) => {
    const x0 = 0.05, x1 = x0 + long, d = 0.025, k = d + PROUD, m = 0.02;
    o.b.use(0x2b2e32, KIND.paint, ON).box(0, x0, y + h * 0.25, y + h * 0.75, -0.015, 0.015, 'yYzZ').box(x0, x1, y, y + h, -d, d, 'xXyYzZ');
    for (const [name, z, a, c] of [[names[0], k, x0 + m, x1 - m], [names[1], -k, x1 - m, x0 + m]]) board(o, name, [[a, y + m, z], [c, y + m, z], [c, y + h - m, z], [a, y + h - m, z]]);
  });
}

// The green lamp over a way out: a white lamp under the ceiling, and a green pane with the board `name` on both sides below it.
export function exitLamp(t, F, R, { u, v, turn, name = 'wayOut', w = 0.65 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, high = R - F, low = high - 0.09, y0 = low - 0.21, c = w / 2;
    b.use(0xe6e8e4, KIND.paint, ON).box(-0.035, 0.035, low, high, -c, c, 'xXyzZ');
    if (!plain) b.use(0xff3b2a, 0, { glow: 0.9 }).box(0.035, 0.04, low + 0.03, low + 0.05, -c + 0.07, -c + 0.11, 'X').box(-0.04, -0.035, low + 0.03, low + 0.05, -c + 0.07, -c + 0.11, 'x');
    for (const k of [-1, 1]) board(o, name, [[k * 0.005, y0, k * c], [k * 0.005, y0, -k * c], [k * 0.005, low, -k * c], [k * 0.005, low, k * c]]);
  });
}
