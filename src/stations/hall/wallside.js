// What stands before the walls of a ticket hall, lies flat in them or sticks out of them, beside the pieces in fittings.js: a wide grey board with
// a map, a stand where a robot makes coffee, doors one hardly sees, the side of the ticket machines with the fares, high tables, a sign one
// sees from afar, and the green lamp over the way out.
// t, F, R, u, v and turn are as in fittings.js. The boards they ask for by themselves are FITTINGS in plates.js.

import { KIND } from '../../world/build.js';
import { board, standing } from '../parts.js';
import { BLACK, JOINT, ON, PANE, PROUD, STEEL, around, block, pad, soft } from './fittings.js';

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
// beside them are; in the right one there is a red button. Over all of it runs a black line, as high as the one in the columns.
export function hatch(t, F, R, { u, v, turn, w = 1.8, h = 1.85, left = 0.65, right = 0.75 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, x = PROUD, foot = 0.25, top = R - F - 0.02, m = -c / 2, line = JOINT < top ? JOINT : top;
    const upright = (z, y1) => pad(b, x, foot, y1, z - 0.006, z + 0.006);
    b.use(0x5c5d5e, KIND.paint, ON);
    for (const z of plain ? [c, -c] : [c + left, c, -c, -c - right]) upright(z, line);
    if (!plain) {
      upright(0, h);
      for (const z of [c + left, c, -c, -c - right]) pad(b, x, line + 0.015, top, z - 0.006, z + 0.006);
      pad(b, x, h, h + 0.012, -c + 0.006, c - 0.006);
      b.use(BLACK, KIND.paint, ON);
      for (const y of [0.98, 1.05, 1.12]) pad(b, x, y, y + 0.03, -0.075, -0.045);
    }
    b.use(BLACK, KIND.paint, ON);
    pad(b, x, line, line + 0.015, -c - right, c + left);
    b.use(0x9c1a15, KIND.paint, ON).box(0, PROUD, 1.27, 1.73, m - 0.17, m + 0.17, plain ? 'X' : 'XYyzZ');
    board(o, 'hoseReel', [[x + PROUD, 1.28, m + 0.16], [x + PROUD, 1.28, m - 0.16], [x + PROUD, 1.72, m - 0.16], [x + PROUD, 1.72, m + 0.16]]);
    if (plain) return;
    b.use(0x74201c, KIND.paint, ON);
    block(b, 0, 0.035, 1.38, 1.48, -c - right / 2 - 0.05, -c - right / 2 + 0.05, 'XYyzZ', 1);
  });
}

// A white door that lies flat in a white wall: one only sees the thin line around it, its handle and a small dark plate.
export function leaf(t, F, { u, v, turn, w = 0.86, h = 2.08 }) {
  const x = 0.024, c = w / 2;
  standing(t, u, F, v, turn, ({ b, plain }) => {
    b.use(0x4c4d4e, KIND.paint, ON);
    pad(b, x, 0, h + 0.01, -c - 0.01, c + 0.01);
    if (plain) return;
    b.use(BLACK, KIND.paint, ON);
    pad(b, x + PROUD * 2, 1.5, 1.56, -0.17, 0.15);
    b.use(0x8d959a, KIND.steel, ON);
    block(b, x + PROUD * 2, x + 0.065, 1.0, 1.025, -c + 0.05, -c + 0.17, 'XYyzZ', 1);
  });
  standing({ ...t, b: t.own ?? t.b }, u, F, v, turn, ({ b }) => { b.use(0xf2f2ee, KIND.paint, ON); pad(b, x + PROUD, 0.01, h, -c, c); });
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
