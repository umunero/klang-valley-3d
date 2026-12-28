// Pieces that several lines share: gates, ticket machines, counters, maps of the line, benches. A line takes the kind it needs and
// gives it colours and a few sizes. What it leaves out comes from DEFAULT. How to use them: README.md in this folder. This file is
// no look: the game does not load it.
//
// Places are those of a part of a hall or a platform: x to the right for whoever looks at it, y up from the floor, z towards them.
// A piece that people could walk into calls t.stand() itself, so a file does not have to.

import { KIND } from '../../world/build.js';
import { FLOOR, GATES, STAIR, pastHead } from '../../../shared/station.js';
import { gatesOf, HALF, LANE, MACHINES as MIDDLE, RAIL, THICK, ticketsOf } from '../../transit/turns.js';

const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };

// The colours a piece has when a line says nothing. Every key can be changed in the look of a line.
export const DEFAULT = {
  gate: { body: 0xc4cacd, top: 0x1b1e22, wing: 0xb3203a, plate: 0xf2c417, pass: 0x2fd06a, stop: 0xe2392f, glass: 0x9fc4cc, rail: 0xbfc6ca, fence: 'glass', stripes: null },
  machine: { body: 0xb9bfc3, trim: 0xc8242f, dark: 0x1d2024, screen: 0x9fd8ff, header: 0xc8242f, led: 0x39d36b },
  counter: { base: 0xe8ecee, fascia: null, stripe: 0xf4f6f7, frame: 0xbfc6ca, top: 0x23272b, glass: 0x9fc4cc, roof: 0xdfe3e4, lamp: 0xfff6e4, sign: null },
  map: { frame: 0xe8ecee, band: null, face: 0xf4f6f7, plinth: 0x23272b, ink: 0x23272b, board: null, line: null },
  bench: { seat: 0x2f6fb5, frame: 0x8d959a, back: true },
  board: { frame: 0x23272b, pole: 0xbfc6ca },
  bin: { body: 0x8d959a, lid: 0x23272b },
};

const mix = (kind, look) => ({ ...DEFAULT[kind], ...look });

// A thin upright leaf from [x0, z0] to [x1, z1], from y0 to y1.
const leaf = (b, y0, y1, [x0, z0], [x1, z1], th = 0.02) => b.beam([x0, (y0 + y1) / 2, z0], [x1, (y0 + y1) / 2, z1], th, y1 - y0);

// ---------- gates ----------
// gates(kind, look) is a whole `gates` of a ticket hall. kind: 'flap' (slim steel posts with a flap in a colour on each side of
// every lane), 'glass' (taller posts with clear flaps and a lit top), 'tripod' (cabinets with a three-armed turnstile) or 'cabinet'
// (steel cabinets with a sloping top and a red three-cornered flap on each side of a lane).
// look: sign (a board of the file that hangs over the row, looking at the hall), signSize ([wide, high]), signY (its lower edge), body top wing plate pass stop glass rail (colours), fence ('glass', 'bars' or 'none': the sides of the row), stripes ([dark, light]
// or null: a zebra crossing on the floor in front of the gates), high (height of the posts).

// One post. x: its middle, from and to: where it begins and ends. side: the side of the lane its flap is on, -1 or 1.
const POSTS = {
  flap(t, x, from, to, o) {
    const { b, plain } = t, h = o.high ?? 1, [z0, z1] = [from + 0.03, to - 0.03];
    b.use(o.body, KIND.steel, HALL).box(x - 0.12, x + 0.12, 0.06, h - 0.07, z0, z1, 'xXzZ');
    b.use(o.top, KIND.paint, HALL).box(x - 0.125, x + 0.125, h - 0.07, h, z0 - 0.01, z1 + 0.01).box(x - 0.1, x + 0.1, 0, 0.06, z0 + 0.05, z1 - 0.05, 'xXzZ');
    if (plain) return;
    // The reader at the end that looks at the hall, with a yellow plate on both sides and an arrow on top.
    b.use(o.top, KIND.paint, HALL).box(x - 0.09, x + 0.09, h, h + 0.07, z1 - 0.55, z1 - 0.2);
    b.use(o.plate, KIND.paint, HALL);
    for (const k of [-1, 1]) b.box(x + k * 0.125, x + k * 0.128, h - 0.38, h - 0.16, z1 - 0.62, z1 - 0.34, k > 0 ? 'X' : 'x');
    b.use(o.pass, KIND.screen, { glow: 0.8 }).box(x - 0.04, x + 0.04, h + 0.07, h + 0.073, z1 - 0.5, z1 - 0.28, 'Y');
    b.use(o.stop, KIND.screen, { glow: 0.8 }).box(x - 0.04, x + 0.04, h + 0.0, h + 0.003, z0 + 0.02, z0 + 0.05, 'z');
    // The flaps are pulled back, but they stand out from the post by a hand.
    b.use(o.wing, KIND.paint, { night: 0.7 });
    for (const k of [-1, 1]) leaf(b, 0.5, h - 0.04, [x + k * 0.12, z1 - 0.64], [x + k * 0.33, z1 - 0.36]);
  },

  glass(t, x, from, to, o) {
    const { b, g, plain } = t, h = o.high ?? 1.08, [z0, z1] = [from + 0.03, to - 0.03];
    b.use(o.body, KIND.steel, HALL).box(x - 0.1, x + 0.1, 0.05, h - 0.05, z0, z1, 'xXzZ');
    b.use(o.top, KIND.paint, HALL).box(x - 0.105, x + 0.105, h - 0.05, h, z0 - 0.01, z1 + 0.01).box(x - 0.09, x + 0.09, 0, 0.05, z0 + 0.05, z1 - 0.05, 'xXzZ');
    b.use(o.wing, KIND.screen, { glow: 0.55 }).box(x - 0.06, x + 0.06, h, h + 0.02, z0 + 0.1, z1 - 0.1, 'Y');
    if (plain) return;
    b.use(o.pass, KIND.screen, { glow: 0.8 }).box(x - 0.04, x + 0.04, h + 0.02, h + 0.023, z1 - 0.45, z1 - 0.25, 'Y');
    b.use(o.stop, KIND.screen, { glow: 0.8 }).box(x - 0.04, x + 0.04, h + 0.02, h + 0.023, z0 + 0.25, z0 + 0.45, 'Y');
    // Clear flaps in a steel edge, a little open.
    for (const k of [-1, 1]) {
      const [p, q] = [[x + k * 0.1, z1 - 0.7], [x + k * 0.34, z1 - 0.4]];
      g.use(o.glass, KIND.glass, { glow: 0.06 }).face([[p[0], 0.2, p[1]], [q[0], 0.2, q[1]], [q[0], h + 0.05, q[1]], [p[0], h + 0.05, p[1]]]);
      b.use(o.rail, KIND.steel, HALL);
      leaf(b, h + 0.05, h + 0.08, p, q, 0.03);
      leaf(b, 0.17, 0.2, p, q, 0.03);
    }
  },

  tripod(t, x, from, to, o) {
    const { b, plain } = t, h = o.high ?? 0.98, [z0, z1] = [from + 0.35, to - 0.35];
    b.use(o.body, KIND.steel, HALL).box(x - 0.13, x + 0.13, 0.06, h - 0.06, z0, z1, 'xXzZ');
    b.use(o.top, KIND.paint, HALL).box(x - 0.135, x + 0.135, h - 0.06, h, z0 - 0.01, z1 + 0.01).box(x - 0.11, x + 0.11, 0, 0.06, z0 + 0.05, z1 - 0.05, 'xXzZ');
    b.use(o.pass, KIND.screen, { glow: 0.8 }).box(x - 0.04, x + 0.04, h, h + 0.003, z1 - 0.3, z1 - 0.1, 'Y');
    if (plain) return;
    // The turnstile: a hub on the side of the cabinet and three short arms. They stay near the cabinet, the lane is free.
    const [hx, hy, hz] = [x + o.side * 0.13, h - 0.2, (z0 + z1) / 2];
    b.use(o.rail, KIND.steel, HALL).tube([hx, hy, hz - 0.05], [hx + o.side * 0.04, hy, hz + 0.05], 0.045, 0.045, 8);
    for (const a of [0.4, 0.4 + (Math.PI * 2) / 3, 0.4 + (Math.PI * 4) / 3]) {
      const e = [hx + o.side * Math.max(Math.cos(a), 0.15) * 0.27, hy + Math.sin(a) * 0.27, hz];
      b.tube([hx, hy, hz], e, 0.016, 0.016, 5, false);
    }
    b.use(o.wing, KIND.paint, HALL).box(x + o.side * 0.131 - 0.002, x + o.side * 0.131 + 0.002, h - 0.5, h - 0.3, z1 - 0.18, z1 - 0.04, o.side > 0 ? 'X' : 'x');
  },
};

// A solid with a side like the profile [[z, y], ...] (convex, in the order of the one below), from x0 to x1.
function prism(b, x0, x1, pts) {
  b.face(pts.map(([z, y]) => [x0, y, z]));
  b.face(pts.map(([z, y]) => [x1, y, z]).reverse());
  pts.forEach(([za, ya], i) => {
    const [zb, yb] = pts[(i + 1) % pts.length];
    b.face([[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]]);
  });
}

POSTS.cabinet = (t, x, from, to, o) => {
  const { b, plain } = t, h = o.high ?? 1.05, k = h / 1.05, [z0, z1] = [from + 0.03, to - 0.03], zc = (z0 + z1) / 2;
  b.use(o.body, KIND.steel, HALL);
  if (plain) b.box(x - 0.12, x + 0.12, 0.05, h - 0.05, z0, z1, 'xXYzZ');
  else prism(b, x - 0.12, x + 0.12, [[z0 + 0.08, 0.05], [z1 - 0.08, 0.05], [z1, 0.14], [z1, 0.82], [z1 - 0.1, 0.98], [z1 - 0.28, 1.05], [z0 + 0.3, 0.96], [z0 + 0.08, 0.9], [z0, 0.8], [z0, 0.14]].map(([z, y]) => [z, y * k]));
  // The flaps are open: they lie 1.2 cm before the side of the cabinet that looks at a lane, the one in the middle has two.
  b.use(o.wing, KIND.paint, { night: 0.7 });
  for (const side of x < -0.01 ? [1] : x > 0.01 ? [-1] : [-1, 1]) {
    const at = x + side * 0.132, corners = [[at, 0.42 * k, zc - 0.26], [at, 0.42 * k, zc + 0.28], [at, 0.86 * k, zc + 0.28]];
    b.face(side > 0 ? corners.reverse() : corners);
  }
  if (plain) return;
  // The reader on the slope of the high end, with an arrow for whoever comes from the door, and a red mark on the other end.
  const top = (z, up) => (0.96 + (0.09 * (z - z0 - 0.3)) / (z1 - z0 - 0.58)) * k + up;
  const lying = (up, list) => b.face(list.map(([dx, z]) => [x + dx, top(z, up), z]));
  b.use(o.top, KIND.paint, HALL);
  lying(0.007, [[-0.08, z1 - 0.56], [-0.08, z1 - 0.3], [0.08, z1 - 0.3], [0.08, z1 - 0.56]]);
  b.use(o.pass, KIND.screen, { glow: 0.8 });
  lying(0.014, [[-0.05, z1 - 0.5], [0, z1 - 0.36], [0.05, z1 - 0.5]]);
  b.use(o.stop, KIND.screen, { glow: 0.8 }).box(x - 0.05, x + 0.05, 0.56 * k, 0.7 * k, z0 - 0.01, z0, 'z');
};

const SIDES = {
  glass({ b, g }, x, to, o) {
    g.use(o.glass, KIND.glass, { glow: 0.04 }).face([[x, 0.1, 0.12], [x, 0.1, to], [x, 1.1, to], [x, 1.1, 0.12]]);
    b.use(o.rail, KIND.steel, HALL).box(x - 0.03, x + 0.03, 1.08, 1.14, 0.12, to).box(x - 0.03, x + 0.03, 0, 0.1, 0.12, to, 'xXYZ');
  },
  bars({ b, plain }, x, to, o) {
    b.use(o.rail, KIND.steel, HALL).box(x - 0.03, x + 0.03, 1.06, 1.12, 0.12, to).box(x - 0.03, x + 0.03, 0.3, 0.34, 0.12, to);
    const n = Math.max(2, Math.round((to - 0.12) / (plain ? 0.9 : 0.3)));
    for (let i = 0; i <= n; i++) b.box(x - 0.015, x + 0.015, 0, 1.06, 0.12 + ((to - 0.12) * i) / n - 0.015, 0.12 + ((to - 0.12) * i) / n + 0.015, 'xXzZ');
  },
  none() {},
};

export const gates = (kind = 'flap', look = {}) => function* (t, { wide, lanes, from, to }) {
  const o = mix('gate', look), post = POSTS[kind];
  if (!post) throw new Error(`There is no kind of gate "${kind}"`);
  for (const k of [-1, 1]) SIDES[o.fence](t, (k * wide) / 2, to, o);
  if (o.sign) t.hang(o.sign, 0, o.signY ?? 2.94, to, ...(o.signSize ?? [2, 0.25]));
  yield;
  const xs = [lanes[0] * 2, 0, lanes[1] * 2];
  xs.forEach((x, i) => post(t, x, from, to, { ...o, side: i === 2 ? -1 : 1 })); // a tripod stands on the left of its lane
  if (o.stripes && !t.plain) {
    t.b.use(o.stripes[0], KIND.paint, HALL);
    const n = 8, w = wide / n;
    for (let i = 0; i < n; i += 2) t.b.box(-wide / 2 + i * w, -wide / 2 + (i + 1) * w, 0.004, 0.008, to + 0.1, to + 1.3, 'Y');
    t.b.use(o.stripes[1], KIND.paint, HALL);
    for (let i = 1; i < n; i += 2) t.b.box(-wide / 2 + i * w, -wide / 2 + (i + 1) * w, 0.004, 0.008, to + 0.1, to + 1.3, 'Y');
  }
};

// ---------- ticket machines ----------
// machine(t, kind, x, z, look) draws one machine with its back at z, looking at the hall. kind: 'cabinet' (a tall steel cabinet with
// the screen in a frame, a keypad and a tray), 'kiosk' (slimmer, with a lit head that leans back) or 'reload' (a machine for the card,
// in a colour of its own). look: body trim dark screen header led (colours), w d h (sizes). Returns [w, d, h].
export const SIZE = { cabinet: [0.62, 0.55, 1.78], kiosk: [0.58, 0.46, 1.65], reload: [0.5, 0.48, 1.55] };

const MACHINES = {
  cabinet({ b, plain }, x, z, [w, d, h], o) {
    const f = z + d;
    b.use(o.body, KIND.steel, HALL).box(x - w / 2, x + w / 2, 0, h, z, f, 'xXYZ');
    b.use(o.trim, KIND.paint, HALL).box(x - w / 2 + 0.03, x + w / 2 - 0.03, h * 0.55, h * 0.97, f, f + 0.012, 'Z');
    b.use(o.screen, KIND.screen, { glow: 0.6 }).box(x - 0.2, x + 0.2, h * 0.68, h * 0.9, f + 0.012, f + 0.016, 'Z');
    b.use(o.dark, KIND.paint, HALL).box(x - 0.2, x + 0.2, h * 0.2, h * 0.34, f, f + 0.07, 'xXYZ');
    if (plain) return;
    b.use(o.dark, KIND.paint, HALL).box(x - 0.14, x + 0.14, h * 0.58, h * 0.66, f + 0.012, f + 0.05, 'xXYZ').box(x - 0.16, x + 0.16, h * 0.4, h * 0.46, f, f + 0.03, 'xXYZ');
    b.use(o.led, KIND.screen, { glow: 0.9 }).box(x - 0.2, x + 0.2, h - 0.07, h - 0.03, f, f + 0.01, 'Z');
  },

  kiosk({ b, plain }, x, z, [w, d, h], o) {
    const f = z + d, low = h * 0.62, lean = 0.1;
    b.use(o.body, KIND.steel, HALL).box(x - w / 2, x + w / 2, 0, low, z, f, 'xXYZ');
    // The head leans back: front, top, and the two sides as one piece each.
    b.use(o.body, KIND.steel, HALL);
    b.face([[x - w / 2, low, f], [x + w / 2, low, f], [x + w / 2, h, f - lean], [x - w / 2, h, f - lean]]);
    b.face([[x - w / 2, h, f - lean], [x + w / 2, h, f - lean], [x + w / 2, h, z], [x - w / 2, h, z]]);
    b.face([[x + w / 2, low, z], [x + w / 2, low, f], [x + w / 2, h, f - lean], [x + w / 2, h, z]]);
    b.face([[x - w / 2, low, f], [x - w / 2, low, z], [x - w / 2, h, z], [x - w / 2, h, f - lean]]);
    const q = lean / (h - low); // how far the front goes back for each metre up
    const at = (y) => f - (y - low) * q;
    b.use(o.header, KIND.screen, { glow: 0.55 }).face([[x - w / 2 + 0.03, h - 0.14, at(h - 0.14) + 0.004], [x + w / 2 - 0.03, h - 0.14, at(h - 0.14) + 0.004], [x + w / 2 - 0.03, h - 0.03, at(h - 0.03) + 0.004], [x - w / 2 + 0.03, h - 0.03, at(h - 0.03) + 0.004]]);
    b.use(o.screen, KIND.screen, { glow: 0.6 }).face([[x - 0.2, low + 0.07, at(low + 0.07) + 0.004], [x + 0.2, low + 0.07, at(low + 0.07) + 0.004], [x + 0.2, h - 0.2, at(h - 0.2) + 0.004], [x - 0.2, h - 0.2, at(h - 0.2) + 0.004]]);
    b.use(o.dark, KIND.paint, HALL).box(x - 0.2, x + 0.2, h * 0.22, h * 0.34, f, f + 0.07, 'xXYZ');
    if (plain) return;
    b.use(o.trim, KIND.paint, HALL).box(x - w / 2 + 0.02, x + w / 2 - 0.02, low - 0.05, low, f, f + 0.012, 'YZ');
    b.use(o.dark, KIND.paint, HALL).box(x - 0.13, x + 0.13, h * 0.44, h * 0.5, f, f + 0.03, 'xXYZ');
    b.use(o.led, KIND.screen, { glow: 0.9 }).box(x + 0.1, x + 0.2, h * 0.5 + 0.01, h * 0.5 + 0.03, f + 0.004, f + 0.012, 'Z');
  },

  reload({ b, plain }, x, z, [w, d, h], o) {
    const f = z + d;
    b.use(o.body, KIND.paint, HALL).box(x - w / 2, x + w / 2, 0, h, z, f, 'xXYZ');
    b.use(o.trim, KIND.paint, HALL).box(x - w / 2 + 0.04, x + w / 2 - 0.04, h * 0.45, h * 0.92, f, f + 0.01, 'Z');
    b.use(o.screen, KIND.screen, { glow: 0.55 }).box(x - 0.16, x + 0.16, h * 0.62, h * 0.84, f + 0.01, f + 0.014, 'Z');
    b.use(o.dark, KIND.paint, HALL).box(x - 0.12, x + 0.12, h * 0.5, h * 0.56, f + 0.01, f + 0.05, 'xXYZ');
    if (plain) return;
    b.use(o.dark, KIND.paint, HALL).box(x - 0.14, x + 0.14, h * 0.18, h * 0.26, f, f + 0.04, 'xXYZ');
  },
};

// A kind can have colours of its own: the machine for the card is green, with a white front.
const OWN = { reload: { body: 0x2f9e4f, trim: 0xf4f6f7 } };

export function machine(t, kind, x, z, look = {}) {
  if (!MACHINES[kind]) throw new Error(`There is no kind of machine "${kind}"`);
  const o = { ...mix('machine', OWN[kind]), ...look }, s = SIZE[kind], size = [o.w ?? s[0], o.d ?? s[1], o.h ?? s[2]];
  MACHINES[kind](t, x, z, size, o);
  return size;
}

// A row of n machines from x0 (its left side) at the wall z, with a stop for people. Returns where the row ends.
export function machines(t, kind, x0, n, look = {}, z = 0) {
  let x = x0, depth = 0, high = 0;
  for (let i = 0; i < n; i++) {
    const [w, d, h] = machine(t, kind, x + (look.w ?? SIZE[kind][0]) / 2, z, look);
    x += w + 0.04;
    depth = Math.max(depth, d);
    high = Math.max(high, h);
  }
  if (!n) return x0;
  t.stand?.(x0, x - 0.04, z, z + depth + 0.07, high);
  return x - 0.04;
}

// tickets(look) is a whole `tickets` of a ticket hall: two machines before the gates, or with `reload` one and one for the card. They look
// at the lane. Behind them stands a panel with a band at its top, because people see their backs from the hall. All of it is so low that the
// camera looks over it, and their boards hang freely above. look: kind, the colours of the machine, reload (true, or the colours of that
// machine), sign and steps (two boards of the file: what stands there, 512 by 64, and how to buy a token, 320 by 144), back (the colour of
// the panel), band (that of the band, the colour of the line if you say nothing).
export const tickets = (look = {}) => function* (t, { wide, deep }) {
  const { b } = t, x = wide / 2, w = wide - 0.08, row = [look.kind, look.reload ? 'reload' : look.kind];
  if (!SIZE[look.kind]) throw new Error(`There is no kind of machine "${look.kind}"`);
  const z = deep - SIZE[look.kind][1], room = (wide - row.reduce((n, kind) => n + SIZE[kind][0], 0)) / 3; // before the panel, and beside each machine
  b.use(look.back ?? 0xe6e8e9, KIND.panel, HALL).box(-x, x, 0, 1.66, 0, z, 'xXzZ');
  b.use(look.band ?? t.color, KIND.paint, { night: 0.7, lit: 0.08 }).box(-x, x, 1.66, 1.8, 0, z, 'xXYzZ');
  if (look.sign) t.hang(look.sign, 0, 2.1, deep - 0.06, w, w / 8);
  if (look.steps) t.hang(look.steps, 0, 2.17 + w / 8, deep - 0.06, 0.9, 0.405); // so narrow that the board of the exit does not hide its first letters
  yield;
  let from = -x + room;
  for (const kind of row) {
    machine(t, kind, from + SIZE[kind][0] / 2, z, { ...(kind === 'reload' ? look.reload : look), d: deep - z });
    from += SIZE[kind][0] + room;
  }
};

// ---------- counters ----------
// counter(t, kind, x0, x1, look) draws an office for the customers against the wall, from x0 to x1. kind: 'booth' (glass on all
// sides, a coloured band over it and a roof), 'desk' (a closed cabin with a window and a hood) or 'window' (flat, for halls on the
// ground: a window in a panel of the wall, with a shelf, a band and a lamp). look: base fascia stripe frame top glass roof lamp
// (colours), d (how deep), sign (a board of the file for the band). Returns how deep it is, with its step or shelf.
// How deep the body of each kind is when the file has no other size, what is in front of it (a step, a shelf), and how wide it is.
export const COUNTER = { booth: 2.1, desk: 1.5, window: 0.55 };
const STEP = { booth: 0.1, desk: 0.35, window: 0.3 };
export const COUNTER_WIDE = { booth: 3.6, desk: 3.6, window: 2.4 };
// How much room a counter takes in all, from the wall to the front of its step.
export const room = (kind, look = {}) => (look.d ?? COUNTER[kind]) + STEP[kind];

export function counter(t, kind, x0, x1, look = {}) {
  const { b, g, plain } = t, o = mix('counter', look), m = (x0 + x1) / 2;
  if (!COUNTER[kind]) throw new Error(`There is no kind of counter "${kind}"`);
  if (kind === 'window') {
    const d = o.d ?? COUNTER.window, top = 2.2, h = 2.72, w0 = x0 + 0.3, w1 = x1 - 0.3, front = d + STEP.window;
    b.use(o.base, KIND.panel, HALL).box(x0, x1, 0, top, 0, d, 'xXZ');
    b.use(o.fascia ?? t.color, KIND.paint, { night: 0.6, lit: 0.08 }).box(x0 - 0.04, x1 + 0.04, top, h, 0, d + 0.06);
    b.use(o.frame, KIND.steel, HALL).box(w0 - 0.05, w1 + 0.05, 0.98, 2.1, d, d + 0.03, 'xXyYZ');
    g.use(o.glass, KIND.glass, { glow: 0.1 }).face([[w0, 1.04, d + 0.035], [w1, 1.04, d + 0.035], [w1, 2.04, d + 0.035], [w0, 2.04, d + 0.035]]);
    b.use(o.top, KIND.stone, HALL).box(w0 - 0.12, w1 + 0.12, 0.93, 1, d, front - 0.02);
    if (!plain) {
      b.use(o.top, KIND.paint, HALL).box(x0 - 0.02, x1 + 0.02, 0, 0.1, 0, d + 0.02, 'xXZ');
      b.use(o.frame, KIND.steel, HALL).box(m - 0.02, m + 0.02, 1, 2.08, d + 0.03, d + 0.06, 'xXzZ');
      b.use(o.lamp, 0, { glow: 0.8 }).box(w0 + 0.25, w1 - 0.25, top - 0.06, top - 0.02, d + 0.03, d + 0.2, 'yxXzZ');
    }
    if (o.sign) {
      const wide = Math.min(2.6, x1 - x0 - 0.2);
      t.sign(o.sign, m, top + 0.05, d + 0.065, wide, wide * 0.19);
    }
    t.stand(x0 - 0.05, x1 + 0.05, 0, front, h);
    return front;
  }
  if (kind === 'booth') {
    const d = o.d ?? COUNTER.booth, h = 2.95, top = 2.35;
    b.use(o.base, KIND.panel, HALL).box(x0, x1, 0, 1, 0, d, 'xXZ');
    b.use(o.top, KIND.stone, HALL).box(x0 - 0.04, x1 + 0.04, 1, 1.05, d - 0.4, d + 0.05);
    b.use(o.frame, KIND.steel, HALL);
    const n = Math.max(1, Math.round((x1 - x0) / 1.2));
    for (let i = 0; i <= n; i++) b.box(x0 + ((x1 - x0) * i) / n - 0.04, x0 + ((x1 - x0) * i) / n + 0.04, 1.05, top, d - 0.04, d + 0.04, 'xXzZ');
    for (const x of [x0, x1]) b.box(x - 0.04, x + 0.04, 1.05, top, 0, 0.08, 'xXzZ');
    g.use(o.glass, KIND.glass, { glow: 0.1 }).face([[x0, 1.05, d], [x1, 1.05, d], [x1, top, d], [x0, top, d]]);
    for (const x of [x0, x1]) g.face([[x, 1.05, 0], [x, 1.05, d], [x, top, d], [x, top, 0]]);
    b.use(o.fascia ?? t.color, KIND.paint, { night: 0.6, lit: 0.08 }).box(x0 - 0.05, x1 + 0.05, top, h, 0, d + 0.05);
    b.use(o.stripe, KIND.paint, { night: 0.7, lit: 0.1 }).box(x0 - 0.05, x1 + 0.05, h - 0.2, h - 0.17, d + 0.05, d + 0.052, 'Z');
    b.use(o.roof, KIND.panel, HALL).box(x0 - 0.05, x1 + 0.05, h, h + 0.04, 0, d + 0.05, 'Y');
    b.use(o.lamp, 0, { glow: 0.8 }).box(x0 + 0.5, x1 - 0.5, top - 0.04, top, d * 0.45, d * 0.45 + 0.2, 'yxXzZ');
    if (!plain) {
      b.use(0xa9b4bb, KIND.panel, { night: 0.8, lit: 0.15 }).box(x0 + 0.3, x1 - 0.3, 0, 1.9, 0.02, 0.4, 'xXYZ');
      b.use(o.top, KIND.paint, HALL);
      for (const p of [m - 0.9, m + 0.9]) b.box(p - 0.25, p + 0.25, 1.12, 1.46, 1.3, 1.34, 'xXYyzZ');
    }
    if (o.sign) t.sign(o.sign, m, top + 0.05, d + 0.06, Math.min(2.6, x1 - x0 - 0.3), 0.49);
    t.stand(x0 - 0.05, x1 + 0.05, 0, d + STEP.booth, h);
    return d + STEP.booth;
  }
  // 'desk': solid walls, a hood, a window with a shelf, a board over it.
  const d = o.d ?? COUNTER.desk, h = 2.5;
  b.use(o.base, KIND.panel, HALL).box(x0, x1, 0, h, 0, d, 'xXYZ');
  b.use(o.fascia ?? t.color, KIND.paint, HALL).box(x0 - 0.04, x1 + 0.04, h - 0.04, h + 0.12, 0, d + 0.12).box(x0 - 0.02, x1 + 0.02, 0, 0.1, 0.02, d + 0.02, 'xXZ');
  const [w0, w1] = [x0 + 0.4, x1 - 0.4];
  b.use(o.frame, KIND.steel, HALL).box(w0 - 0.06, w1 + 0.06, 0.94, 2.06, d, d + 0.03, 'xXyYZ');
  g.use(o.glass, KIND.glass, { glow: 0.1 }).face([[w0, 1.06, d + 0.035], [w1, 1.06, d + 0.035], [w1, 2, d + 0.035], [w0, 2, d + 0.035]]);
  b.use(o.top, KIND.stone, HALL).box(w0 - 0.2, w1 + 0.2, 1.0, 1.05, d, d + 0.3);
  if (!plain) {
    b.use(o.frame, KIND.steel, HALL);
    for (const x of [(w0 + w1) / 2]) b.box(x - 0.02, x + 0.02, 1.05, 2, d + 0.03, d + 0.06, 'xXzZ');
    b.use(o.lamp, 0, { glow: 0.8 }).box(w0 + 0.3, w1 - 0.3, h - 0.07, h - 0.04, d + 0.04, d + 0.1, 'yxXzZ');
  }
  if (o.sign) t.sign(o.sign, m, h + 0.16, d + 0.13, Math.min(2.6, x1 - x0), 0.49);
  t.stand(x0 - 0.05, x1 + 0.05, 0, d + STEP.desk, h + 0.12);
  return d + STEP.desk;
}

// ---------- maps of the line ----------
// lineMap(t, kind, x, z, look) draws a lit map with a band on top. kind: 'stand' (on a dark foot, in the hall), 'wall' (a frame on a
// wall) or 'strip' (long and low, for the wall of a platform). x: its middle. look: frame band face plinth ink (colours), board (a
// board of the file for its face; without one the line is drawn), line (id of the line, like 'KJ'), w and h (metres, to make it larger).
// Returns [w, h]. mapFace(kind, look) says how large the face is, in metres: a file that paints a board for it makes that board the
// same shape, and the board fills the whole face.
export const MAP = { stand: [1.1, 1.95], wall: [1.5, 0.95], strip: [3, 0.42] };

export function mapFace(kind, look = {}) {
  const size = MAP[kind];
  if (!size) throw new Error(`There is no kind of map "${kind}"`);
  const w = look.w ?? size[0], h = look.h ?? size[1], band = Math.min(0.16, h * 0.14);
  return kind === 'stand' ? [w - 0.08, h - band - 0.38 - 0.08] : [w - 0.06, h - band - 0.04];
}

// Where the n stops of a line go on a face of w by h metres: in rows that run to and fro, as many rows as make the dots largest, so
// that the line can be thick and the dots big. The stops are shared out evenly, so no row ends with one lonely dot. Returns
// { counts (stops in each row), dot (the width of a dot), thick (of the line), at } with the places of the stops from the middle of
// the face, the first at the top left.
export function wind(n, w, h) {
  const edge = Math.min(0.1, w * 0.28, h * 0.28), aw = w - 2 * edge, ah = h - 2 * edge;
  let best = null;
  for (let rows = 1; rows <= Math.min(10, n); rows++) {
    const cols = Math.ceil(n / rows), sx = cols > 1 ? aw / (cols - 1) : 0, sy = rows > 1 ? ah / (rows - 1) : 0;
    const dot = Math.min(cols > 1 ? sx * 0.62 : 1, rows > 1 ? sy * 0.62 : 1, 0.115);
    if (!best || dot > best.dot + 1e-9) best = { rows, dot, sy };
  }
  const { rows, dot, sy } = best, counts = Array.from({ length: rows }, (_, r) => Math.floor(n / rows) + (r < n % rows ? 1 : 0)), at = [];
  counts.forEach((k, r) => {
    for (let c = 0; c < k; c++) at.push([k > 1 ? (r % 2 ? aw / 2 - (c * aw) / (k - 1) : -aw / 2 + (c * aw) / (k - 1)) : 0, rows > 1 ? ah / 2 - r * sy : 0]);
  });
  return { counts, dot, thick: Math.min(0.072, dot * 0.68), at };
}

// A flat disc of r metres facing the hall, with this many sides.
function disc(b, x, y, z, r, sides) {
  const points = [];
  for (let i = 0; i < sides; i++) {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    points.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
  }
  b.face(points);
}

// The stops of a line on the face of a map, which is w by h metres around [cx, cy]: a thick line that winds in rows, a white dot with
// a dark ring for each stop, bigger where the line meets another, and the station of the hall in a golden halo. Weak devices get
// square dots without rings, and only every second one. Each layer lies 3 mm above the one under it.
function dots(t, o, [cx, cy, w, h], z) {
  const { b, plain } = t, id = o.line, line = t.s?.lines?.find((l) => l.id === id) ?? t.s?.lines?.[0];
  const color = o.color ?? t.color ?? 0xb3203a, list = line?.stops?.[0] ?? [], stops = list.length > 1 ? list : [list[0] ?? null, null];
  const { counts, dot, thick, at } = wind(stops.length, w, h), R = dot / 2, T = thick / 2, shine = { lit: 0.35, night: 0.5 }, layer = (k) => z + 0.003 * k;
  b.use(color, KIND.paint, shine);
  let first = 0;
  counts.forEach((k, r) => { // the line: a bar along each row and a short one at each turn
    const row = at.slice(first, first + k), xs = row.map(([x]) => x), y = row[0][1], next = at[first + k];
    b.box(cx + Math.min(...xs) - T, cx + Math.max(...xs) + T, cy + y - T, cy + y + T, z, layer(1), 'Z');
    if (next) b.box(cx + next[0] - T, cx + next[0] + T, cy + next[1] - T, cy + y + T, z, layer(1), 'Z');
    first += k;
  });
  const sides = plain ? 4 : 8, white = { glow: 0.3, lit: 0.2 };
  stops.forEach((stop, i) => {
    const [x, y] = [cx + at[i][0], cy + at[i][1]], here = !!stop && stop.station === t.s?.st;
    const swap = !!stop && (Object.keys(stop.station.codes ?? {}).length > 1 || new Set(stop.station.stops.map((q) => q.l)).size > 1 || !!stop.station.hubbed);
    if (!here && !swap && plain && i % 2) return;
    const r = here ? R * 1.25 : swap ? R * 1.3 : R;
    if (here) b.use(0xffc928, KIND.paint, { lit: 0.5, night: 0.6 }), disc(b, x, y, layer(2), R * 2, plain ? 4 : 12);
    if (!plain) b.use(o.ink, KIND.paint, shine), disc(b, x, y, layer(3), r * 1.2, sides);
    b.use(0xffffff, KIND.screen, white), disc(b, x, y, layer(4), r, sides);
    if (here) b.use(color, KIND.paint, shine), disc(b, x, y, layer(5), r * 0.5, 8);
    else if (swap && !plain) b.use(o.ink, KIND.paint, shine), disc(b, x, y, layer(5), r * 0.4, 8);
  });
}

export function lineMap(t, kind, x, z, look = {}) {
  const { b } = t, o = mix('map', look), size = MAP[kind];
  if (!size) throw new Error(`There is no kind of map "${kind}"`);
  const w = o.w ?? size[0], h = o.h ?? size[1], band = Math.min(0.16, h * 0.14), color = o.band ?? t.color, [fw, fh] = mapFace(kind, o);
  if (kind === 'stand') {
    const [foot, d] = [0.38, 0.12], top = h - band;
    b.use(o.plinth, KIND.paint, HALL).box(x - w / 2 + 0.03, x + w / 2 - 0.03, 0, foot, z, z + d, 'xXYZ');
    b.use(o.frame, KIND.paint, { night: 0.7, lit: 0.1 }).box(x - w / 2, x + w / 2, foot, top, z, z + d, 'xXZ').box(x - w / 2, x + w / 2, foot, top, z, z + d, 'yY');
    b.use(color, KIND.paint, { night: 0.7, lit: 0.12 }).box(x - w / 2, x + w / 2, top, h, z, z + d);
    b.use(o.face, KIND.screen, { glow: 0.3, lit: 0.2 }).box(x - w / 2 + 0.04, x + w / 2 - 0.04, foot + 0.04, top - 0.04, z + d, z + d + 0.006, 'Z');
    if (o.board) t.sign(o.board, x, foot + 0.04, z + d + 0.012, fw, fh);
    else dots(t, o, [x, foot + 0.04 + fh / 2, fw, fh], z + d + 0.006);
    t.stand(x - w / 2, x + w / 2, z, z + d, h);
    return [w, h];
  }
  const y = o.y ?? (kind === 'strip' ? 1.55 : 1.35), d = 0.06;
  b.use(o.frame, KIND.paint, { night: 0.7, lit: 0.1 }).box(x - w / 2, x + w / 2, y, y + h, z, z + d, 'xXyYZ');
  b.use(color, KIND.paint, { night: 0.7, lit: 0.12 }).box(x - w / 2, x + w / 2, y + h - band, y + h, z + d, z + d + 0.004, 'Z');
  b.use(o.face, KIND.screen, { glow: 0.3, lit: 0.2 }).box(x - w / 2 + 0.03, x + w / 2 - 0.03, y + 0.03, y + h - band - 0.01, z + d, z + d + 0.006, 'Z');
  if (o.board) t.sign(o.board, x, y + 0.03, z + d + 0.012, fw, fh);
  else dots(t, o, [x, y + 0.03 + fh / 2, fw, fh], z + d + 0.006);
  return [w, h];
}

// ---------- the free places at the end walls ----------
// ends(look) is a whole `ends` of a ticket hall: in the widest place an office, a map and adverts; in the others adverts, and in every
// second one a map. look: { counter: { kind, ...}, map: { kind, ...}, adverts: true }. Leave a key out, or set it to false, and that is not
// made. The counter is of the kind that the file asks for where the place is deep enough (2.4 m in halls above the ground), and of the next
// flatter kind where it is not: a hall on the ground (1.2 m) gets a 'window'. Adverts: a few large posters, four at the most in a place,
// and no two places begin with the same one.
const KINDS = ['booth', 'desk', 'window']; // from the deepest to the flattest

// The counter that fits a place: the one the file asked for, or the next flatter one. Without one that fits, nothing.
function office(want, deep, wide) {
  const from = KINDS.indexOf(want.kind);
  if (from < 0) throw new Error(`There is no kind of counter "${want.kind}"`);
  for (const kind of KINDS.slice(from)) {
    const look = kind === want.kind ? want : { ...want, kind, d: undefined, w: undefined }, w = look.w ?? COUNTER_WIDE[kind];
    if (deep >= room(kind, look) + 0.1 - 1e-9 && wide > w + 4.4) return { look, w };
  }
  return null;
}

export const ends = (look = {}) => function* (t, { n, wide, deep }) {
  if (look.machines || look.steps) throw new Error('Ticket machines and how to use them belong before the gates: ask for them in `tickets`, not in `ends`');
  const { sign, plain } = t, left = -wide / 2 + 0.15, right = wide / 2 - 0.15;
  let x = left;
  const mine = look.counter && !n && office(look.counter, deep, wide);
  if (mine) {
    counter(t, mine.look.kind, x, x + mine.w, mine.look);
    x += mine.w + 0.6;
    yield;
  }
  if (look.map && right - x > (look.map.w ?? MAP[look.map.kind][0]) + 0.3 && n % 2 === 0) {
    const w = look.map.w ?? MAP[look.map.kind][0];
    lineMap(t, look.map.kind, x + w / 2, look.map.kind === 'stand' ? 0.3 : 0.02, look.map);
    x += w + 0.3;
  }
  if (look.adverts !== false) {
    const space = right - x, wide = 1.05, k = Math.min(plain ? 2 : 4, Math.floor((space + 1.2) / (wide + 1.2)));
    const pitch = k > 1 ? Math.min(3.2, (space - wide) / (k - 1)) : 0, first = [0, 4, 2, 6][n % 4]; // eight posters in the game
    for (let j = 0; j < k; j++) sign(first + j, x + space / 2 + (j - (k - 1) / 2) * pitch, 0.5, 0.03, wide, wide * 2);
  }
};

// ---------- the platform ----------
// bench(t, kind, x, z, wide, look, facing): seats in a row, x the middle, z the outer side of the back. kind: 'plank' (a steel plank
// on legs, with a back) or 'shell' (a seat of its own for everybody). look: seat frame back (true or false). facing: 1 looks to +z,
// -1 to -z (the other side of a platform between two tracks). wide: the most room it may take. Returns how wide it is.
export function bench(t, kind, x, z, wide, look = {}, facing = 1) {
  const { b, plain } = t, o = { ...mix('bench', look), ...(t.s?.tint?.seat !== undefined && { seat: t.s.tint.seat }) }, n = Math.max(1, Math.floor((wide - 0.4) / 0.6)), w = n * 0.6, f = facing;
  const [x0, x1] = [x - w / 2, x + w / 2], zf = z + f * 0.48;
  if (kind === 'plank') {
    b.use(o.seat, KIND.steel, PLATFORM).box(x0, x1, 0.43, 0.47, z + f * 0.04, zf);
    if (o.back) b.box(x0, x1, 0.55, 0.88, z, z + f * 0.04, plain ? 'zZ' : 'xXYyzZ');
    b.use(o.frame, KIND.steel, PLATFORM);
    for (const p of [x0 + 0.15, x1 - 0.15]) b.box(p - 0.03, p + 0.03, 0, 0.43, z + f * 0.06, zf - f * 0.02, 'xXzZ');
    if (o.back && !plain) for (const p of [x0 + 0.15, x1 - 0.15]) b.box(p - 0.02, p + 0.02, 0.43, 0.88, z + f * 0.01, z + f * 0.03, 'xXzZ'); // inside the back, so that no face lies in its plane
  } else {
    for (let i = 0; i < n; i++) {
      const c = x0 + (i + 0.5) * 0.6;
      b.use(o.seat, KIND.paint, PLATFORM).box(c - 0.25, c + 0.25, 0.41, 0.46, z + f * 0.04, zf - f * 0.02);
      if (o.back) b.box(c - 0.25, c + 0.25, 0.5, 0.86, z, z + f * 0.04, plain ? 'zZ' : 'xXYyzZ');
    }
    b.use(o.frame, KIND.steel, PLATFORM);
    for (const p of [x0 + 0.1, x1 - 0.1]) b.box(p - 0.03, p + 0.03, 0, 0.41, z + f * 0.08, zf - f * 0.06, 'xXzZ');
  }
  t.stand(x0 - 0.02, x1 + 0.02, Math.min(z, zf), Math.max(z, zf), 0.9);
  return w;
}

// bin(t, x, z, look): a round bin, 0.4 m wide. look: body lid.
export function bin(t, x, z, look = {}) {
  const { b, plain } = t, o = mix('bin', look);
  b.use(o.body, KIND.steel, PLATFORM).tube([x, 0, z], [x, 0.82, z], 0.2, 0.2, plain ? 6 : 10, false);
  b.use(o.lid, KIND.paint, PLATFORM).tube([x, 0.82, z], [x, 0.88, z], 0.21, 0.21, plain ? 6 : 10);
  t.stand(x - 0.21, x + 0.21, z - 0.21, z + 0.21, 0.9);
}

// stands(look) is a whole `stands` of a platform: in turns seats and a board with an advert, and at the wall every fourth place the name of the station. look: { bench: { kind, ...colours },
// board: { frame, pole }, bin: true or colours }. Between two tracks the seats are in two rows, back to back, and the board has an advert on both sides.
export const stands = (look = {}) => function* (t, { n, wide, island }) {
  const { b, sign, plain } = t, o = mix('board', look.board);
  // Every fourth place: the name of the station on the wall. The place lies between two posts, so no post hides a letter.
  if (!island && n % 4 === 3) {
    sign('name', 0, 1.2, 0.14, Math.min(3.4, wide - 0.3), 0.5);
    return;
  }
  if (n % 2) {
    const z = island ? 0 : 0.2;
    b.use(o.pole, KIND.steel, PLATFORM);
    for (const x of [-0.62, 0.62]) b.box(x - 0.04, x + 0.04, 0, 2.2, z - 0.05, z + 0.05, 'xXYzZ');
    b.use(o.frame, KIND.paint, PLATFORM).box(-0.58, 0.58, 0.45, 2.15, z - 0.04, z + 0.04, 'yYzZ');
    sign(n, 0, 0.5, z + 0.05, 0.84, 1.6);
    if (island) sign(n + 3, 0, 0.5, z - 0.05, -0.84, 1.6); // seen from the other track, too: a width below zero turns a board round
    t.stand(-0.66, 0.66, z - 0.05, z + 0.05, 2.2);
    return;
  }
  const kind = look.bench?.kind ?? 'plank', bins = look.bin && !plain && wide > 2.2, room = bins ? wide - 0.55 : wide, x = bins ? -0.27 : 0;
  if (island) {
    bench(t, kind, x, 0.02, room, look.bench, 1);
    bench(t, kind, x, -0.02, room, look.bench, -1);
  } else bench(t, kind, x, 0.2, room, look.bench);
  if (bins) bin(t, wide / 2 - 0.3, island ? 0.9 : 0.55, look.bin === true ? {} : look.bin);
};

// ---------- roofs ----------
// roof(kind, look) is a whole `shell.roof`: the roof over the platforms, and its posts where the usual ones stand (t.posts), so that the
// seats keep clear of them. kind: 'shed' (a corrugated roof that rises towards the track, on square posts with a rafter, a strut and a
// red rod each; over a platform between two tracks it is a V, with the post in the middle). look: post, truss, rod, sheet, under, edge,
// lamp (colours; edge is the colour of the line if it is missing), round (true: round posts), arch (true: the roof is a curved canopy, an arc with seven points instead of a flat slope; weak devices get five).
// kind 'truss': an arch over each platform on steel trusses (an arch, a tie and struts at every post), with a strip of glass along the top
// (weak devices: the arch alone, at every second post, and no glass). look: post, truss, sheet, under, edge, lamp, round, lit, glass (0.3; 0: no strip).
const ROOF = { post: 0x1f4f9e, truss: 0x1f4f9e, rod: 0xc8242f, sheet: 0xcfd3d4, under: 0xe9ebec, edge: null, lamp: 0xfff4dc, lit: 0.27, tree: false, glass: 0, bars: null, arch: false };

// A post that forks at the top like a tree: the trunk goes up to h, a collar, then thin branches to the places [u, y, v] under the roof.
// Weak devices get a trunk with fewer sides and no collar.
function fork(t, o, u, v, h, ends, foot = FLOOR) {
  const { b, plain } = t;
  b.use(o.post, KIND.steel, { night: 0.4 });
  b.tube([u, foot, v], [u, h, v], 0.17, 0.14, plain ? 6 : 10, false);
  if (!plain) b.tube([u, h, v], [u, h + 0.22, v], 0.14, 0.085, 10, false);
  b.use(o.truss, KIND.steel, { night: 0.4 });
  for (const e of ends) b.tube([u, h + (plain ? 0 : 0.2), v], e, 0.065, 0.04, plain ? 4 : 6, false);
}

const spread = (from, to, step) => {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};

// The height of the underside of a ring of points [u, y, v] (from low v to high v) at v.
const under = (ring, v) => {
  for (let k = 1; k < ring.length; k++) {
    const [p, q] = [ring[k - 1], ring[k]];
    if (v <= q[2] || k === ring.length - 1) return p[1] + ((q[1] - p[1]) * Math.min(1, Math.max(0, (v - p[2]) / (q[2] - p[2]))));
  }
  return ring[0][1];
};

// One roof for every stretch of posts: on the ground the ticket hall lies between two of them.
function stretchesOf(posts) {
  const out = [];
  for (const u of posts) {
    const last = out.at(-1);
    if (last && u - last.at(-1) < 15) last.push(u);
    else out.push([u]);
  }
  return out;
}

function* trussRoof(t, look) {
  const o = { ...ROOF, glass: 0.3, ...look }, { b, g, L, posts, plain } = t, edge = o.edge ?? t.color;
  const n = plain ? 5 : 8; // pieces across
  for (const [i, p] of L.platforms.entries()) {
    const island = p.edges[0] >= 0 && p.edges[1] >= 0, side = p.edges[1] >= 0 ? 1 : -1;
    const busy = L.stairs.filter((q) => q.platform === i).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)]);
    for (const list of stretchesOf(posts)) {
      yield;
      const [from, to] = [list[0] - 2, list.at(-1) + 2], us = spread(from, to, plain ? 12 : 6);
      // The arch from low v to high v, on both sides of the track. Beside a track it starts low at the back and ends higher over the train.
      const ring = (u) => {
        const [a, c] = [p.a(u), p.b(u)];
        return Array.from({ length: n + 1 }, (_, k) => {
          if (island) return [u, FLOOR + 3.1 + 1.45 * Math.sin((Math.PI * k) / n), a - 0.3 + ((c - a + 0.6) * k) / n];
          const s = side > 0 ? k / n : 1 - k / n, back = side > 0 ? a - 0.35 : c + 0.35, over = side > 0 ? c + 1 : a - 1;
          return [u, FLOOR + 3 + 1.5 * Math.sin(Math.PI * (0.06 + 0.8 * s)), back + (over - back) * ((side > 0 ? k : n - k) / n)];
        });
      };
      const rings = us.map(ring), lifted = rings.map((r) => r.map(([x, y, z]) => [x, y + 0.12, z]));
      // The strip of glass: the two pieces at the highest point stay open in the sheet.
      const crown = rings[0].reduce((best, q, k) => (q[1] > rings[0][best][1] ? k : best), 0), gap = o.glass > 0 && !plain;
      const low = Math.min(n - 2, Math.max(0, crown - 1)), parts = gap ? [[0, low], [low + 2, n]] : [[0, n]];
      const cut = (list, [k0, k1]) => list.map((r) => r.slice(k0, k1 + 1));
      for (const [k0, k1] of parts) {
        if (k1 === k0) continue;
        const uv = (r, k) => [[us[r - 1], (k0 + k) * 0.8], [us[r - 1], (k0 + k + 1) * 0.8], [us[r], (k0 + k + 1) * 0.8], [us[r], (k0 + k) * 0.8]];
        b.use(o.sheet, KIND.ribs, { night: 0.06 }).skin(cut(lifted, [k0, k1]), { closed: false, uvs: uv });
        b.use(o.under, 0, { night: 0.45, lit: o.lit }).skin(cut([...rings].reverse(), [k0, k1]), { closed: false });
      }
      if (gap) g.use(0xaed4da, KIND.glass, { glow: o.glass }).skin(cut(lifted, [low, low + 2]), { closed: false });
      // A band along both eaves.
      b.use(edge, KIND.paint, { night: 0.3 });
      for (let r = 1; r < us.length; r++) {
        for (const [k, flip] of [[0, true], [n, false]]) {
          const q = [rings[r - 1][k], rings[r][k], lifted[r][k], lifted[r - 1][k]];
          b.face(flip ? q.reverse() : q);
        }
      }
      for (const [j, place] of list.entries()) {
        yield;
        const u = island ? pastHead(L.stairs, i, place) : place;
        const r = ring(u), [a, c] = [p.a(u), p.b(u)];
        // Where a stair of a raised station comes up through the platform the post stands on its steps, not in the air.
        const stair = L.raised ? L.stairs.find((q) => q.platform === i && u > Math.min(q.u0, q.u1) && u < Math.max(q.u0, q.u1)) : null;
        const foot = stair ? Math.min(FLOOR, FLOOR + ((stair.u1 - u) / (stair.u1 - stair.u0)) * (L.hall.y - FLOOR)) : FLOOR;
        const m = (a + c) / 2, stairs = island && busy.some(([x, y]) => u > x - 0.6 && u < y + 0.6);
        const places = !island ? [side > 0 ? a + 0.19 : c - 0.19] : stairs ? [m - STAIR / 2 - 0.3, m + STAIR / 2 + 0.3] : [m];
        for (const v of places) {
          t.post(u, v, 0.15, foot);
          b.use(o.post, KIND.steel, { night: 0.4 });
          if (o.round) b.tube([u, foot, v], [u, under(r, v) - 0.02, v], 0.17, 0.15, plain ? 6 : 10, false);
          else b.box(u - 0.14, u + 0.14, foot, under(r, v) - 0.02, v - 0.14, v + 0.14, 'xXzZ');
        }
        if (plain && j % 2) continue;
        // The truss: the arch 8 cm under the sheet, and below it a tie between its ends with struts up to it.
        b.use(o.truss, KIND.steel, { night: 0.4 });
        const arch = r.map(([, y, z]) => [u, y - 0.08, z]);
        for (let k = 1; k <= n; k++) b.beam(arch[k - 1], arch[k], 0.1, 0.1);
        if (plain) continue;
        const [first, last] = [arch[0], arch[n]], tie = (v) => first[1] - 0.2 + ((last[1] - first[1]) * (v - first[2])) / (last[2] - first[2]);
        b.beam([u, tie(first[2]), first[2]], [u, tie(last[2]), last[2]], 0.08, 0.08);
        for (let k = 2; k < n; k += 2) b.beam([u, tie(arch[k][2]), arch[k][2]], arch[k], 0.06, 0.06);
      }
      // Lamps under the roof, not under the glass.
      b.use(o.lamp, 0, { glow: 0.9 });
      for (let u = from + 1.5; u < to - 2; u += plain ? 9 : 4.5) {
        const r = ring(u), [a, c] = [p.a(u), p.b(u)];
        for (const v of island ? [a + (c - a) * 0.22, a + (c - a) * 0.78] : [side > 0 ? a + (c - a) * 0.22 : c - (c - a) * 0.22]) b.box(u, u + 1.5, under(r, v) - 0.09, under(r, v) - 0.04, v - 0.07, v + 0.07, 'yxXzZ');
      }
    }
  }
}

export const roof = (kind = 'shed', look = {}) => function* (t) {
  if (kind === 'truss') { yield* trussRoof(t, look); return; }
  if (kind !== 'shed') throw new Error(`There is no kind of roof "${kind}"`);
  const o = { ...ROOF, ...look }, { b, g, L, posts, plain } = t, edge = o.edge ?? t.color, milky = o.glass > 0 && !plain; // weak devices get no see-through roof
  const stretches = stretchesOf(posts);
  for (const [i, p] of L.platforms.entries()) {
    const island = p.edges[0] >= 0 && p.edges[1] >= 0, track = p.edges[1] >= 0 ? 1 : -1;
    const busy = L.stairs.filter((q) => q.platform === i).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)]);
    for (const list of stretches) {
      yield;
      const [from, to] = [list[0] - 2, list.at(-1) + 2], us = spread(from, to, 6);
      const ring = (u) => {
        const [a, c] = [p.a(u), p.b(u)];
        if (o.arch) { // a curved canopy: an arc that springs at the wall (or over the edges of an island) and has its crown over the track (the middle of an island)
          const m = plain ? 5 : 7, at = (i) => i / (m - 1);
          if (island) return Array.from({ length: m }, (_, i) => [u, FLOOR + 3.2 + 2.2 * Math.sin(Math.PI * at(i)), a - 1.2 + (c - a + 2.4) * at(i)]);
          const [v0, v1] = track > 0 ? [a - 0.35, c + 1.1] : [a - 1.1, c + 0.35];
          return Array.from({ length: m }, (_, i) => [u, FLOOR + 3.0 + 2.4 * Math.sin((Math.PI / 2) * (track > 0 ? at(i) : 1 - at(i))), v0 + (v1 - v0) * at(i)]);
        }
        if (island) return [[u, FLOOR + 4.15, a - 0.3], [u, FLOOR + 3.55, (a + c) / 2], [u, FLOOR + 4.15, c + 0.3]];
        const [lo, hi] = [FLOOR + 3.25, FLOOR + 3.95];
        return track > 0 ? [[u, lo, a - 0.35], [u, hi, c + 1.1]] : [[u, hi, a - 1.1], [u, lo, c + 0.35]];
      };
      const rings = us.map(ring), lifted = rings.map((r) => r.map(([x, y, z]) => [x, y + 0.12, z]));
      const n = rings[0].length;
      const uv = (r, k) => [[k * 0.8, us[r - 1]], [k * 0.8 + 0.8, us[r - 1]], [k * 0.8 + 0.8, us[r]], [k * 0.8, us[r]]].map(([v, u]) => [u, v]);
      if (milky) {
        // A pale sheet that lets the light through, with bars under it every 1.5 m, from the low side to the high side.
        g.use(o.sheet, KIND.glass, { glow: o.glass }).skin(lifted, { closed: false });
        b.use(o.bars ?? o.under, 0, { night: 0.45, lit: o.lit });
        for (let u = from + 0.75; u < to; u += 1.5) {
          const [r0, r1] = [ring(u - 0.03), ring(u + 0.03)];
          for (let k = 1; k < r0.length; k++) b.face([[u - 0.03, r0[k - 1][1] - 0.01, r0[k - 1][2]], [u - 0.03, r0[k][1] - 0.01, r0[k][2]], [u + 0.03, r1[k][1] - 0.01, r1[k][2]], [u + 0.03, r1[k - 1][1] - 0.01, r1[k - 1][2]]].reverse());
        }
      } else {
        b.use(o.sheet, KIND.ribs, { night: 0.06 }).skin(lifted, { closed: false, uvs: uv });
        b.use(o.under, 0, { night: 0.45, lit: o.lit }).skin([...rings].reverse(), { closed: false });
      }
      b.use(edge, KIND.paint, { night: 0.3 });
      for (let r = 1; r < us.length; r++) {
        for (const [k, flip] of [[0, true], [n - 1, false]]) {
          const q = [rings[r - 1][k], rings[r][k], lifted[r][k], lifted[r - 1][k]];
          b.face(flip ? q.reverse() : q);
        }
      }
      for (const [r, flip] of [[0, false], [us.length - 1, true]]) {
        for (let k = 0; k < n - 1; k++) {
          const q = [rings[r][k], rings[r][k + 1], lifted[r][k + 1], lifted[r][k]];
          b.face(flip ? q.reverse() : q);
        }
      }
      // Posts, with a rafter, a strut and a rod.
      for (const place of list) {
        yield;
        const u = island ? pastHead(L.stairs, i, place) : place;
        const r = ring(u), [a, c] = [p.a(u), p.b(u)];
        // Where a stair of a raised station comes up through the platform the post stands on its steps, not in the air: it starts at the height of the step there.
        const stair = L.raised ? L.stairs.find((q) => q.platform === i && u > Math.min(q.u0, q.u1) && u < Math.max(q.u0, q.u1)) : null;
        const foot = stair ? Math.min(FLOOR, FLOOR + ((stair.u1 - u) / (stair.u1 - stair.u0)) * (L.hall.y - FLOOR)) : FLOOR;
        const post = (v, h, from = FLOOR) => {
          b.use(o.post, KIND.steel, { night: 0.4 });
          if (o.round) b.tube([u, from, v], [u, h, v], 0.17, 0.15, plain ? 6 : 10, false);
          else b.box(u - 0.14, u + 0.14, from, h, v - 0.14, v + 0.14, 'xXzZ');
        };
        const arm = (v0, v1, y0, y1, w, h) => b.beam([u, y0, v0], [u, y1, v1], w, h);
        if (island) {
          const m = (a + c) / 2, stairs = busy.some(([x, y]) => u > x - 0.6 && u < y + 0.6);
          for (const v of stairs ? [m - STAIR / 2 - 0.3, m + STAIR / 2 + 0.3] : [m]) {
            t.post(u, v, 0.15);
            const sides = [a + 0.4, c - 0.4].filter((e) => !stairs || Math.sign(e - m) === Math.sign(v - m));
            if (o.tree) {
              const along = plain ? [] : [-1.9, 1.9].map((d) => [u + d, under(ring(u + d), v) - 0.04, v]);
              fork(t, o, u, v, FLOOR + 2.55, [...sides.map((e) => [u, under(r, e) - 0.05, e]), ...along]);
              continue;
            }
            post(v, under(r, v) - 0.02);
            b.use(o.truss, KIND.steel, { night: 0.4 });
            for (const e of sides) arm(v, e, FLOOR + 2.85, under(r, e) - 0.05, 0.12, 0.2);
            if (!plain) {
              b.use(o.rod, KIND.paint, { night: 0.5 });
              for (const e of [a + 0.4, c - 0.4]) if (!stairs || Math.sign(e - m) === Math.sign(v - m)) arm(v, e, FLOOR + 3.2, under(r, e) - 0.05, 0.03, 0.03);
            }
          }
        } else {
          const v = track > 0 ? a + 0.19 : c - 0.19, tip = track > 0 ? c + 0.9 : a - 0.9, mid = (v + tip) / 2; // 3 cm in: no face in the plane of a fence at the back
          t.post(u, v, 0.15, foot);
          if (o.tree) {
            const along = plain ? [] : [-1.9, 1.9].map((d) => [u + d, under(ring(u + d), v) - 0.04, v]);
            fork(t, o, u, v, FLOOR + 2.4, [[u, under(r, tip) - 0.06, tip], [u, under(r, mid) - 0.08, mid], ...along], foot);
            continue;
          }
          post(v, under(r, v) - 0.02, foot);
          b.use(o.truss, KIND.steel, { night: 0.4 });
          arm(v, tip, under(r, v) - 0.1, under(r, tip) - 0.06, 0.12, 0.2);
          arm(v, mid, FLOOR + 2.6, under(r, mid) - 0.08, 0.1, 0.14);
          if (!plain) {
            b.use(o.rod, KIND.paint, { night: 0.5 });
            arm(v, tip, FLOOR + 3.0, under(r, tip) - 0.06, 0.03, 0.03);
          }
        }
      }
      // Lamps under the roof.
      b.use(o.lamp, 0, { glow: 0.9 });
      for (let u = from + 1.5; u < to - 2; u += 3.6) {
        const r = ring(u), [a, c] = [p.a(u), p.b(u)];
        for (const v of island ? [a + (c - a) * 0.25, a + (c - a) * 0.75] : [(a + c) / 2]) b.box(u, u + 1.5, under(r, v) - 0.09, under(r, v) - 0.04, v - 0.07, v + 0.07, 'yxXzZ');
      }
    }
  }
};

// ---------- the floor of a platform ----------
// diamonds(look) is a whole `platform.more`: diamonds in the floor, in rows along the platform, away from the stairs and from the edge to
// the track. A platform between two tracks gets two rows, the others one in the middle (weak devices: one row, and no inner diamond).
// look: color, inner (a second colour for a smaller diamond inside, or null), every (2.4 m between two), long and wide (the sizes), edge
// (how far from a track the rows stay, 0.85), rows (across the platform from 0 to 1: [0.28, 0.72] between two tracks, [0.5] beside one).
export const DIAMONDS = { color: 0xaab0b5, inner: null, every: 2.4, long: 1.3, wide: 0.8, edge: 0.85, rows: null };
export const diamonds = (look = {}) => function* (t, { p, end }) {
  const { b, s, plain } = t, o = { ...DIAMONDS, ...look }, island = p.edges[0] >= 0 && p.edges[1] >= 0;
  const stairs = s.L.stairs.filter((q) => q.platform === s.L.platforms.indexOf(p)), A = p.edges[0] >= 0 ? o.edge : 0, B = p.edges[1] >= 0 ? o.edge : 0;
  const rows = plain ? [0.5] : o.rows ?? (island ? [0.28, 0.72] : [0.5]), y = 0.01, [h, w] = [o.long / 2, o.wide / 2];
  const diamond = (u, v, k, up) => b.face([[u - h * k, up, v], [u, up, v + w * k], [u + h * k, up, v], [u, up, v - w * k]]);
  for (const f of rows) {
    const spots = [];
    for (let u = -end + 2 + h; u < end - 2 - h; u += o.every) {
      const v = (p.a(u) + A) * (1 - f) + (p.b(u) - B) * f;
      if (stairs.some((q) => Math.abs(v - q.v) < STAIR / 2 + w + 0.3 && u + h > Math.min(q.u0, q.u1) - 0.3 && u - h < Math.max(q.u0, q.u1) + 0.3)) continue;
      spots.push([u, v]);
    }
    b.use(o.color, KIND.tile, PLATFORM);
    for (const [u, v] of spots) diamond(u, v, 1, y);
    if (o.inner && !plain) {
      b.use(o.inner, KIND.tile, PLATFORM);
      for (const [u, v] of spots) diamond(u, v, 0.5, y + 0.003);
    }
    yield;
  }
};

// ---------- the floor of a hall ----------
// inlays(look) is a whole `inside.floor`: the floor with squares or diamonds of another colour in it, in a grid. Weak devices (t.plain) get
// them twice as far apart. look: color (of the floor), inlay, shape ('diamond' or 'square'), every (metres between two), size (across one).
export const INLAYS = { color: 0xc3c9cb, inlay: 0x7d8791, shape: 'diamond', every: 2.4, size: 0.54 };
export const inlays = (look = {}) => function* (t, { x0, x1, z0, z1 }) {
  const { b, plain } = t, o = { ...INLAYS, ...look };
  if (!['diamond', 'square'].includes(o.shape)) throw new Error(`There is no kind of inlay "${o.shape}"`);
  b.use(o.color, KIND.tile, { night: 0.85 }).box(x0, x1, -0.02, 0, z0, z1, 'Y');
  b.use(o.inlay, KIND.tile, { night: 0.85 });
  const s = o.every * (plain ? 2 : 1), r = o.size / 2, y = 0.014; // above the stripes before the gates, under the guide path
  for (let x = x0 + s / 2; x + r <= x1; x += s) {
    for (let z = z0 + s / 2; z + r <= z1; z += s) {
      b.face(o.shape === 'square' ? [[x - r, y, z - r], [x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r]] : [[x - r, y, z], [x, y, z + r], [x + r, y, z], [x, y, z - r]]);
    }
    yield;
  }
};

// ---------- the hall: what people walk around ----------
// The pieces below (guide, columns) need to know what stands in the hall, so that they keep clear of it. That is what the pieces made a
// stop for (t.stand), the gates with their railings and the ticket machines before them, the stairs with the 0.6 m before their lowest
// step, and the wall in the middle of a double hall. Boxes are [u0, u1, v0, v1], u along the hall and v across it, as in the facts of `inside.more`.
const PASS = 1.3; // the room that stays free between two things, the rule of the game (turns.js)
const FOOT = 0.6; // before the lowest step
const STOP = 0.04; // how far the stop of a column reaches round it

// The stairs that start in the hall: where the lowest step is (u0), where they go (k: +1 to higher u), and their boxes.
function stairsOf(s) {
  return s.L.stairs.map(({ u0, u1, v }) => {
    const k = Math.sign(u1 - u0) || 1, [a, b] = [Math.min(u0, u1), Math.max(u0, u1)], f = u0 - k * FOOT;
    return { u0, k, v, body: [a, b, v - STAIR / 2, v + STAIR / 2], foot: [Math.min(u0, f), Math.max(u0, f), v - STAIR / 2, v + STAIR / 2] };
  });
}

// Each gate: the places where its two lanes come out into the hall (a metres sideways, d metres from the door).
function gatesInHall(s) {
  const end = GATES + HALF;
  return gatesOf(s).map(({ at }) => ({ at, lanes: [-LANE, LANE].map((a) => ({ start: at(a, end + 0.05), out: at(a, end + 0.9) })) }));
}

export function blocks(s, room, { stairs = true } = {}) {
  const out = (s.stands ?? []).map((q) => q.slice(0, 4)), box = ([a, b], [c, d]) => out.push([Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)]);
  for (const { at } of gatesOf(s)) {
    const [, middle, last] = MIDDLE, end = GATES + HALF;
    box(at(middle - THICK, GATES - HALF), at(middle + THICK, end));
    for (const k of [-1, 1]) box(at(k * (last - THICK), 0), at(k * (RAIL + 0.05), end));
  }
  for (const { box: q } of ticketsOf(s)) out.push(q);
  if (stairs && s.L.raised) for (const { body, foot } of stairsOf(s)) out.push(body, foot);
  if (room.split) out.push([room.x0, room.x1, -0.1, 0.1]);
  return out;
}

function inside(boxes, u, v, more = 0) {
  for (const q of boxes) if (u > q[0] - more + 1e-6 && u < q[1] + more - 1e-6 && v > q[2] - more + 1e-6 && v < q[3] + more - 1e-6) return true;
  return false;
}

// together(...pieces) joins several pieces of one part (for `inside.more`, which a look has only once) into one. Put the columns first:
// the guide goes around what stands before it.
export const together = (...pieces) => function* (t, facts) {
  for (const piece of pieces) {
    const done = piece(t, facts);
    if (done?.next) yield* done;
  }
};

// ---------- columns ----------
// columns(look) is a whole `inside.more` (or part of one, see together): columns in the hall, in rows along it, where nothing is in the
// way: not near doors, gates, machines, counters or stairs (1.3 m stay free to pass). Each stops people. look: kind ('round', 'square' or
// 'tulip': round and opening towards the ceiling), color, foot, band (a colour, for a ring round the shaft, true: the colour of the line),
// wide (across the shaft), every (metres between two), rows (where across the hall, from 0 to 1), plate (a board for a plate with the name,
// 'front' is the name of the station), flare (how much wider than the shaft a tulip is at the top), top (a second colour for the upper part,
// from topAt on, a share of the height), rowsAt (where across the hall in metres from its middle, instead of rows), sign (a board of the
// file on the two faces that look along the hall), signSize ([wide, high]) and signY (how high its lower edge is).
export const COLUMNS = { kind: 'round', color: 0xe9ecee, foot: 0x555a5f, band: null, wide: 0.5, every: 9, rows: [0.5], plate: null, flare: 2.4, top: null, topAt: 0.6, rowsAt: null, sign: null, signSize: [0.46, 0.26], signY: 2.05 };

// Where the columns of a hall stand, as [u, v].
export function columnSpots(s, room, look = {}) {
  const o = { ...COLUMNS, ...look }, boxes = blocks(s, room), out = [], half = o.wide / 2 + STOP;
  const n = Math.max(1, Math.round((room.x1 - room.x0) / o.every));
  const across = o.rowsAt ? o.rowsAt.map((d) => (room.z0 + room.z1) / 2 + d) : o.rows.map((f) => room.z0 + f * (room.z1 - room.z0));
  for (const v of across) {
    for (let i = 0; i < n; i++) {
      const u = room.x0 + ((i + 0.5) * (room.x1 - room.x0)) / n;
      const near = [...boxes, ...out.map(([a, c]) => [a - half, a + half, c - half, c + half])];
      if (u - half < room.x0 + PASS || u + half > room.x1 - PASS || v - half < room.z0 + PASS || v + half > room.z1 - PASS) continue;
      if (near.some(([u0, u1, v0, v1]) => u + half > u0 - PASS && u - half < u1 + PASS && v + half > v0 - PASS && v - half < v1 + PASS)) continue;
      out.push([u, v]);
    }
  }
  return out;
}

export const columns = (look = {}) => function* (t, room) {
  const { b, plain } = t, o = { ...COLUMNS, ...look }, half = o.wide / 2, high = room.high, sides = plain ? 6 : 12;
  if (!['round', 'square', 'tulip'].includes(o.kind)) throw new Error(`There is no kind of column "${o.kind}"`);
  for (const [u, v] of columnSpots(t.s, room, o)) {
    const round = o.kind !== 'square', r = half;
    // The shaft as rings [height, half as wide]. A tulip goes up, then opens.
    const rings = o.kind !== 'tulip' ? [[0.1, r], [high, r]]
      : plain ? [[0.1, r], [high * 0.6, r], [high, r * o.flare]] : [[0.1, r], [high * 0.5, r], [high * 0.75, r * (1 + (o.flare - 1) * 0.3)], [high, r * o.flare]];
    const at = (y) => { // how wide it is at the height y
      const i = Math.max(1, rings.findIndex(([h]) => h >= y)), [[y0, r0], [y1, r1]] = [rings[i - 1], rings[i]];
      return r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
    };
    const shaft = (list, color) => {
      b.use(color, KIND.panel, HALL);
      if (!round) { b.box(u - half, u + half, list[0][0], list.at(-1)[0], v - half, v + half, 'xXzZ'); return; }
      for (let i = 1; i < list.length; i++) b.tube([u, list[i - 1][0], v], [u, list[i][0], v], list[i - 1][1], list[i][1], sides, false);
    };
    if (!o.top) shaft(rings, o.color);
    else {
      const cut = high * o.topAt, here = [cut, at(cut)];
      shaft([...rings.filter(([y]) => y < cut - 1e-6), here], o.color);
      shaft([here, ...rings.filter(([y]) => y > cut + 1e-6)], o.top);
    }
    if (!plain) {
      b.use(o.foot, KIND.paint, HALL);
      if (round) b.tube([u, 0, v], [u, 0.12, v], r + 0.05, r + 0.04, sides, true);
      else b.box(u - half - 0.04, u + half + 0.04, 0, 0.12, v - half - 0.04, v + half + 0.04, 'xXyYzZ');
      if (o.band) {
        b.use(o.band === true ? t.color : o.band, KIND.paint, { night: 0.7, lit: 0.1 });
        if (round) b.tube([u, 1.0, v], [u, 1.14, v], r + 0.012, r + 0.012, sides, false);
        else b.box(u - half - 0.012, u + half + 0.012, 1.0, 1.14, v - half - 0.012, v + half + 0.012, 'xXzZ');
      }
    }
    if (o.plate) t.sign(o.plate, u, 1.4, v + (round ? r * 0.96 : half) + 0.012, o.wide * 0.8, o.wide * 0.8 * 0.2);
    if (o.sign) {
      const [w, h] = o.signSize, y = o.signY, out = at(y + h) + 0.012; // clear of the shaft where it is widest behind the board
      for (const k of [-1, 1]) { // corners as whoever reads it sees them: bottom left, bottom right, top right, top left
        const x = u + k * out, corners = [[x, y, v + (k * w) / 2], [x, y, v - (k * w) / 2], [x, y + h, v - (k * w) / 2], [x, y + h, v + (k * w) / 2]];
        t.boards.add(corners.map((p) => t.move(...p)), t.part(o.sign));
      }
    }
    t.stand(u - half - STOP, u + half + STOP, v - half - STOP, v + half + STOP, high);
    yield;
  }
};

// ---------- the guide path ----------
// guide(look) is a whole `inside.more` (or part of one, see together, after the columns): the path for blind people on the floor, from every
// gate to the foot of every stair, straight, with right angles, never through a wall, a gate, a column or anything else that stops people.
// look: color, rib (the colour of the ribs), dot (of the dots), width (0.4 m), pattern ('ribs', 'dots' or 'plain'), warning (dots where it
// turns or ends, true), slant (true: it cuts corners and runs straight at a slant where nothing is in the way, false).
export const GUIDE = { color: 0xf2c200, rib: 0xc99a00, dot: 0xb88a00, width: 0.4, pattern: 'ribs', warning: true, slant: false };

// Does the straight way from p to q go through the box? Touching its edge is not through it.
function crosses([px, pz], [qx, qz], [u0, u1, v0, v1]) {
  let from = 0, to = 1;
  for (const [p, d, lo, hi] of [[px, qx - px, u0 + 1e-6, u1 - 1e-6], [pz, qz - pz, v0 + 1e-6, v1 - 1e-6]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
    const [a, c] = [(lo - p) / d, (hi - p) / d];
    from = Math.max(from, Math.min(a, c));
    to = Math.min(to, Math.max(a, c));
    if (from >= to) return false;
  }
  return true;
}

// The corners of a way without those that can be left out: from each one straight to the farthest that nothing is before.
function straighten(way, boxes) {
  const out = [way[0]];
  for (let i = 0; i < way.length - 1;) {
    let j = way.length - 1;
    while (j > i + 1 && boxes.some((q) => crosses(way[i], way[j], q))) j--;
    out.push(way[j]);
    i = j;
  }
  return out;
}

// A binary heap of [cost, state], the smallest first.
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(item) {
    const a = this.a;
    let i = a.push(item) - 1;
    while (i > 0 && a[(i - 1) >> 1][0] > a[i][0]) [a[(i - 1) >> 1], a[i], i] = [a[i], a[(i - 1) >> 1], (i - 1) >> 1];
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c][0] < a[m][0]) m = c;
        if (m === i) break;
        [a[m], a[i], i] = [a[i], a[m], m];
      }
    }
    return top;
  }
}

// The shortest way along u and v only, around boxes, that turns little: the lines of the grid are the edges of the boxes and the places
// the way must pass. Returns a function from a place to the list of corners of the way to it from `from`, or null.
function router(area, boxes, from, places, turn = 1.2) {
  const [a0, a1, c0, c1] = area, near = (p, q) => Math.abs(p - q) < 1e-6;
  const lines = (values, lo, hi) => {
    const out = [];
    for (const x of values.filter((x) => x >= lo - 1e-9 && x <= hi + 1e-9).sort((p, q) => p - q)) if (!out.length || !near(out.at(-1), x)) out.push(x);
    return out;
  };
  const X = lines([a0, a1, from[0], ...places.map((p) => p[0]), ...boxes.flatMap((q) => [q[0], q[1]])], a0, a1);
  const Z = lines([c0, c1, from[1], ...places.map((p) => p[1]), ...boxes.flatMap((q) => [q[2], q[3]])], c0, c1);
  const free = X.map((x) => Z.map((z) => !inside(boxes, x, z)));
  const gaps = new Int8Array(X.length * Z.length * 2); // between a place and the next one along u, and along v: 1 open, -1 not, 0 not asked yet
  const open = (i, j, k, l) => {
    if (!free[i][j] || !free[k][l]) return false;
    const gap = (Math.min(i, k) * Z.length + Math.min(j, l)) * 2 + (i === k ? 1 : 0);
    return (gaps[gap] ||= inside(boxes, (X[i] + X[k]) / 2, (Z[j] + Z[l]) / 2) ? -1 : 1) > 0;
  };
  const at = (p) => [X.findIndex((x) => near(x, p[0])), Z.findIndex((z) => near(z, p[1]))];
  const [i0, j0] = at(from);
  if (i0 < 0 || j0 < 0 || !free[i0][j0]) return () => null;
  const nz = Z.length, cost = new Float64Array(X.length * nz * 4).fill(Infinity), before = new Int32Array(cost.length).fill(-1), heap = new Heap();
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let d = 0; d < 4; d++) { cost[(i0 * nz + j0) * 4 + d] = 0; heap.push([0, (i0 * nz + j0) * 4 + d]); }
  while (heap.size) {
    const [c, state] = heap.pop();
    if (c > cost[state]) continue;
    const d = state & 3, j = ((state >> 2) % nz), i = ((state >> 2) - j) / nz;
    DIRS.forEach(([di, dj], e) => {
      const k = i + di, l = j + dj;
      if (k < 0 || l < 0 || k >= X.length || l >= nz || !open(i, j, k, l)) return;
      const next = (k * nz + l) * 4 + e, extra = c === 0 && state === (i0 * nz + j0) * 4 + d ? 0 : e === d ? 0 : turn;
      const total = c + Math.abs(X[k] - X[i]) + Math.abs(Z[l] - Z[j]) + extra;
      if (total < cost[next]) { cost[next] = total; before[next] = state; heap.push([total, next]); }
    });
  }
  return (place) => {
    const [i, j] = at(place);
    if (i < 0 || j < 0) return null;
    let best = -1;
    for (let d = 0; d < 4; d++) if (cost[(i * nz + j) * 4 + d] < (best < 0 ? Infinity : cost[best])) best = (i * nz + j) * 4 + d;
    if (best < 0) return null;
    const out = [];
    for (let state = best; state >= 0; state = before[state]) {
      const n = state >> 2, j2 = n % nz, i2 = (n - j2) / nz, p = [X[i2], Z[j2]], q = out.at(-1), r = out.at(-2);
      if (q && r && ((near(q[0], p[0]) && near(q[0], r[0])) || (near(q[1], p[1]) && near(q[1], r[1])))) out.pop(); // on a straight line
      if (!q || !near(q[0], p[0]) || !near(q[1], p[1])) out.push(p);
    }
    return out.reverse();
  };
}

// The places the guide path goes through, as lines { u: [[v, from, to]...], v: [[u, from, to]...] }, spots [[u, v, 'turn' | 'end']], the
// ways (lists of corners, from the exit of a lane of the gates to the end of its path) and the goals (where each stair is reached).
// Used by guide() and by the tests.
export function* guidePaths(s, room, look = {}) { // cut into pieces: it yields after every gate, and its value (what `yield*` gives) is the result
  const o = { ...GUIDE, ...look }, half = o.width / 2, m = half + 0.3, stairs = stairsOf(s), raised = s.L.raised;
  const boxes = blocks(s, room, { stairs: false }).map(([u0, u1, v0, v1]) => [u0 - m, u1 + m, v0 - m, v1 + m]);
  if (raised) for (const { body: [a, b, c, d], k } of stairs) boxes.push([a - (k > 0 ? 0 : m), b + (k > 0 ? m : 0), c - m, d + m]); // open at the foot, where people come
  if (room.split) boxes.push([room.x0, room.x1, -0.1 - m, 0.1 + m]);
  const area = [room.x0 + m + 0.1, room.x1 - m - 0.1, room.z0 + m + 0.1, room.z1 - m - 0.1];
  const goals = stairs.map(({ u0, k, v }) => (raised
    ? { end: [u0 - k * 0.3, v], pre: [u0 - k * 1.2, v] }
    : { end: [Math.sign(u0) * (room.x1 - 0.3), v], pre: [Math.sign(u0) * (room.x1 - 1.3), v] }));
  const gates = gatesInHall(s), ways = [];
  for (const g of gates) {
    const lanes = g.lanes.filter(({ out }) => !inside(boxes, out[0], out[1]) && out[0] > area[0] && out[0] < area[1] && out[1] > area[2] && out[1] < area[3]);
    const found = lanes.map((lane) => ({ lane, go: router(area, boxes, lane.out, goals.map((q) => q.pre)) }));
    for (const goal of goals) {
      let best = null, length = Infinity;
      for (const { lane, go } of found) {
        const way = go(goal.pre);
        if (!way) continue;
        const long = way.slice(1).reduce((sum, p, i) => sum + Math.abs(p[0] - way[i][0]) + Math.abs(p[1] - way[i][1]), 0) + way.length * 1.2;
        if (long < length) { length = long; best = [lane.start, ...way, goal.end]; }
      }
      if (best) ways.push(o.slant ? [best[0], ...straighten(best.slice(1, -1), boxes), best.at(-1)] : best); // the first and the last leg stay: out of the lane, and straight up to the stair
    }
    yield;
  }
  // Lines of the same place that touch or overlap become one.
  const raw = { u: new Map(), v: new Map() }, spots = new Map(), slants = new Map(); // slants: the legs that run along neither u nor v
  const key = (n) => Math.round(n * 1000), cell = (p) => `${Math.round(p[0] / 0.05)},${Math.round(p[1] / 0.05)}`;
  const spot = (p, what) => { if (!spots.has(cell(p)) || what === 'end') spots.set(cell(p), [p[0], p[1], what]); };
  for (const way of ways) {
    way.forEach((p, i) => {
      if (i === 0) return;
      const q = way[i - 1];
      if (Math.abs(p[1] - q[1]) > 1e-6 && Math.abs(p[0] - q[0]) > 1e-6) slants.set(`${cell(q)} ${cell(p)}`, [q, p]);
      else if (Math.abs(p[1] - q[1]) < 1e-6) (raw.u.get(key(p[1])) ?? raw.u.set(key(p[1]), []).get(key(p[1]))).push([p[1], Math.min(p[0], q[0]), Math.max(p[0], q[0])]);
      else (raw.v.get(key(p[0])) ?? raw.v.set(key(p[0]), []).get(key(p[0]))).push([p[0], Math.min(p[1], q[1]), Math.max(p[1], q[1])]);
      if (i < way.length - 1) spot(p, 'turn');
    });
    spot(way.at(-1), 'end');
  }
  const merged = { u: [], v: [] };
  for (const axis of ['u', 'v']) {
    for (const list of raw[axis].values()) {
      list.sort((p, q) => p[1] - q[1]);
      let cur = null;
      for (const [at, a, c] of list) {
        if (cur && a <= cur[2] + 1e-6) cur[2] = Math.max(cur[2], c);
        else merged[axis].push((cur = [at, a, c]));
      }
    }
  }
  return { lines: merged, slants: [...slants.values()], spots: [...spots.values()], ways, goals };
}

export const guide = (look = {}) => function* (t, room) {
  const { b, plain } = t, o = { ...GUIDE, ...look }, half = o.width / 2, { lines, slants, spots } = yield* guidePaths(t.s, room, o), Y = 0.02, LIT = { night: 0.85 };
  // A strip on a slant: from p to q and `more` beyond both ends, `off` beside the middle, w to each side of that.
  const slanted = ([px, pz], [qx, qz], more, off, w, y) => {
    const long = Math.hypot(qx - px, qz - pz), du = (qx - px) / long, dv = (qz - pz) / long, at = (a, s) => [px + du * a - dv * s, y, pz + dv * a + du * s];
    b.face([at(-more, off - w), at(-more, off + w), at(long + more, off + w), at(long + more, off - w)]);
  };
  b.use(o.color, KIND.tile, LIT);
  for (const [v, a, c] of lines.u) b.box(a - half, c + half, Y - 0.004, Y, v - half, v + half, 'Y');
  for (const [u, a, c] of lines.v) b.box(u - half, u + half, Y - 0.004, Y, a - half, c + half, 'Y');
  for (const [p, q] of slants) slanted(p, q, half, 0, half, Y);
  yield;
  if (!plain && o.pattern !== 'plain') {
    if (o.pattern === 'ribs') {
      b.use(o.rib, KIND.tile, LIT);
      for (const off of [-0.12, 0, 0.12]) {
        for (const [v, a, c] of lines.u) if (c - a > 0.3) b.box(a + 0.05, c - 0.05, Y, Y + 0.003, v + off - 0.025, v + off + 0.025, 'Y');
        for (const [u, a, c] of lines.v) if (c - a > 0.3) b.box(u + off - 0.025, u + off + 0.025, Y, Y + 0.003, a + 0.05, c - 0.05, 'Y');
        for (const [p, q] of slants) if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.3) slanted(p, q, -0.05, off, 0.025, Y + 0.003);
      }
    } else {
      b.use(o.dot, KIND.tile, LIT);
      for (const [v, a, c] of lines.u) for (let u = a + 0.1; u < c - 0.05; u += 0.2) for (const off of [-0.1, 0.1]) b.box(u - 0.03, u + 0.03, Y, Y + 0.003, v + off - 0.03, v + off + 0.03, 'Y');
      for (const [u, a, c] of lines.v) for (let v = a + 0.1; v < c - 0.05; v += 0.2) for (const off of [-0.1, 0.1]) b.box(u + off - 0.03, u + off + 0.03, Y, Y + 0.003, v - 0.03, v + 0.03, 'Y');
      for (const [p, q] of slants) {
        const long = Math.hypot(q[0] - p[0], q[1] - p[1]), du = (q[0] - p[0]) / long, dv = (q[1] - p[1]) / long;
        for (let a = 0.1; a < long - 0.05; a += 0.2) for (const off of [-0.1, 0.1]) {
          const u = p[0] + du * a - dv * off, v = p[1] + dv * a + du * off;
          b.box(u - 0.03, u + 0.03, Y, Y + 0.003, v - 0.03, v + 0.03, 'Y');
        }
      }
    }
    yield;
  }
  if (o.warning) {
    b.use(o.dot, KIND.tile, LIT);
    for (const [u, v] of spots) {
      if (plain) { b.box(u - half, u + half, Y, Y + 0.003, v - half, v + half, 'Y'); continue; }
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) b.box(u + i * 0.12 - 0.035, u + i * 0.12 + 0.035, Y, Y + 0.006, v + j * 0.12 - 0.035, v + j * 0.12 + 0.035, 'Y');
    }
  }
};

// ---------- fans and beams ----------
// fan(t, x, z, look) draws a big ceiling fan at x, z of the hall (the place of `inside.more`). look: high (how high the ceiling is: it
// hangs from there), color, span (a blade from the middle), blades, drop (how far it hangs), turn (the angle of the first blade).
const FAN = { high: 3.3, color: 0x2b2f33, span: 1.25, blades: 4, drop: 0.5, turn: 0.4 };
export function fan(t, x, z, look = {}) {
  const { b, plain } = t, o = { ...FAN, ...look }, y = o.high - o.drop, blades = plain ? 3 : o.blades;
  b.use(o.color, KIND.paint, HALL);
  b.box(x - 0.03, x + 0.03, y + 0.1, o.high, z - 0.03, z + 0.03, 'xXzZ').box(x - 0.16, x + 0.16, y, y + 0.1, z - 0.16, z + 0.16);
  for (let k = 0; k < blades; k++) {
    const a = (k * Math.PI * 2) / blades + o.turn;
    b.beam([x, y + 0.05, z], [x + Math.cos(a) * o.span, y + 0.05, z + Math.sin(a) * o.span], 0.2, 0.025);
  }
}

// beams(look) is a whole `inside.ceiling`: the underside of what is above, white beams along and across, corrugated sheet between them and
// strip lights in the bays. It leaves the openings of the stairs free (clear). look: sheet, beam, lamp (colours), bay (how wide a bay is),
// every (metres between the beams across), deep (how far the beams hang).
const BEAMS = { sheet: 0xb9bcbd, beam: 0xece9e2, lamp: 0xfff4dc, bay: 3.2, every: 3.6, deep: 0.4 };
export const beams = (look = {}) => function* (t, { x0, x1, z0, z1, high, clear }) {
  const { b, plain } = t, o = { ...BEAMS, ...look }, bays = Math.max(1, Math.round((z1 - z0) / o.bay)), wide = (z1 - z0) / bays;
  const rows = Array.from({ length: bays + 1 }, (_, i) => z0 + i * wide);
  b.use(o.sheet, KIND.ribs, { night: 0.62, lit: 0.3 });
  for (let i = 0; i < bays; i++) for (const [p, q] of clear(rows[i], rows[i + 1])) b.face([[p, high, rows[i]], [q, high, rows[i]], [q, high, rows[i + 1]], [p, high, rows[i + 1]]]);
  yield;
  b.use(o.beam, KIND.paint, { night: 0.62, lit: 0.3 });
  for (const z of rows) for (const [p, q] of clear(z - 0.1, z + 0.1)) b.box(p, q, high - o.deep, high, z - 0.1, z + 0.1, 'xXyzZ');
  if (!plain) for (const [p, q] of clear(z0, z1)) for (let x = Math.ceil((p + 1.2) / o.every) * o.every; x < q - 1; x += o.every) b.box(x - 0.1, x + 0.1, high - o.deep, high, z0, z1, 'xXyzZ');
  yield;
  b.use(o.lamp, 0, { glow: 0.85 });
  for (let i = 1; i < bays; i += 2) {
    const z = (rows[i] + rows[i + 1]) / 2;
    for (const [p, q] of clear(z - 0.1, z + 0.1)) for (let x = p + 1.2; x < q - 2.4; x += plain ? 2 * o.every : o.every) b.box(x, x + 1.2, high - o.deep - 0.04, high - o.deep + 0.04, z - 0.07, z + 0.07, 'yxXzZ');
  }
};

// ---------- a dark ceiling with round lamps ----------
// The free parts of a ceiling as [x0, x1, z0, z1]: all of it but the openings of the stairs (room.holes), cut where an opening begins or ends.
export function free({ x0, x1, z0, z1, holes }) {
  const cuts = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])].filter((x) => x >= x0 && x <= x1))].sort((p, q) => p - q), out = [];
  for (let i = 1; i < cuts.length; i++) {
    const [u0, u1] = [cuts[i - 1], cuts[i]], mid = (u0 + u1) / 2;
    let z = z0;
    for (const h of holes.filter((q) => mid > q[0] && mid < q[1]).sort((p, q) => p[2] - q[2])) {
      if (h[2] > z + 0.02) out.push([u0, u1, z, h[2]]);
      z = Math.max(z, h[3]);
    }
    if (z < z1 - 0.02) out.push([u0, u1, z, z1]);
  }
  return out;
}

// lamps(look) is a whole `inside.ceiling`: the underside of what is above in a dark colour, with round lamps in a grid, none over an opening
// of the stairs. Weak devices get square lamps, and every second one. look: color (of the ceiling), lamp (the glow), r (of a lamp, 0.14),
// every ([along, across]: metres between two lamps, [3, 3]), ring (a colour for a rim round each lamp, off by default),
// light (how much the ceiling itself is lit, as in the trains, 0 to 1: a dark one is nearly black on the simplest level without it).
export const LAMPS = { color: 0x7b8289, lamp: 0xfff4dc, r: 0.14, every: [3, 3], ring: null, light: 0 };
export const lamps = (look = {}) => function* (t, room) {
  const { b, plain } = t, o = { ...LAMPS, ...look }, { x0, x1, z0, z1, high, holes } = room;
  b.use(o.color, KIND.panel, { night: 0.62, lit: o.light });
  for (const [u0, u1, v0, v1] of free(room)) b.face([[u0, high, v0], [u1, high, v0], [u1, high, v1], [u0, high, v1]]);
  yield;
  const nu = Math.max(1, Math.round((x1 - x0) / (o.every[0] * (plain ? 2 : 1)))), nv = Math.max(1, Math.round((z1 - z0) / o.every[1])), y = high - 0.01;
  const flat = (x, z, r, sides) => b.face(Array.from({ length: sides }, (_, i) => [x + Math.cos(((i + 0.5) / sides) * Math.PI * 2) * r, y, z + Math.sin(((i + 0.5) / sides) * Math.PI * 2) * r]));
  const spots = [];
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const u = x0 + ((i + 0.5) * (x1 - x0)) / nu, v = z0 + ((j + 0.5) * (z1 - z0)) / nv;
      if (!holes.some((h) => u > h[0] - 0.4 && u < h[1] + 0.4 && v > h[2] - 0.4 && v < h[3] + 0.4)) spots.push([u, v]);
    }
  }
  if (o.ring && !plain) {
    b.use(o.ring, KIND.paint, { night: 0.62 });
    for (const [u, v] of spots) flat(u, v, o.r + 0.04, 8);
  }
  b.use(o.lamp, 0, { glow: 0.9 });
  for (const [u, v] of spots) {
    if (plain) b.face([[u - o.r, y - 0.005, v - o.r], [u + o.r, y - 0.005, v - o.r], [u + o.r, y - 0.005, v + o.r], [u - o.r, y - 0.005, v + o.r]]);
    else flat(u, v, o.r, 10);
  }
};
