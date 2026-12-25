// Pieces that several lines share: gates, ticket machines, counters, maps of the line, benches. A line takes the kind it needs and
// gives it colours and a few sizes. What it leaves out comes from DEFAULT. How to use them: README.md in this folder. This file is
// no look: the game does not load it.
//
// Places are those of a part of a hall or a platform: x to the right for whoever looks at it, y up from the floor, z towards them.
// A piece that people could walk into calls t.stand() itself, so a file does not have to.

import { KIND } from '../../world/build.js';
import { FLOOR, STAIR } from '../../../shared/station.js';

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
// every lane), 'glass' (taller posts with clear flaps and a lit top) or 'tripod' (cabinets with a three-armed turnstile).
// look: body top wing plate pass stop glass rail (colours), fence ('glass', 'bars' or 'none': the sides of the row), stripes ([dark, light]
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
    const swap = !!stop && (Object.keys(stop.station.codes ?? {}).length > 1 || new Set(stop.station.stops.map((q) => q.l)).size > 1);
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
// ends(look) is a whole `ends` of a ticket hall: in the widest place an office, then ticket machines, a map and adverts; in the others
// machines, a map and adverts. look: { counter: { kind, ...}, machines: { kind, count, sign, soffit: colour, reload: { colours } , ...}, map: { kind, ...},
// steps: 'name of a board of the file', adverts: true }. Leave a key out, or set it to false, and that is not made. reload: one machine
// for the card after the row of ticket machines. soffit: a band in this colour over the row. The counter is of the kind that the file
// asks for where the place is deep enough (2.4 m in halls above the ground), and of the next flatter kind where it is not: a hall on
// the ground (1.2 m) gets a 'window'. Adverts: a few large posters, four at the most in a place, and no two places begin with the same one.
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
  const { sign, plain } = t, left = -wide / 2 + 0.15, right = wide / 2 - 0.15;
  let x = left;
  const mine = look.counter && !n && office(look.counter, deep, wide);
  if (mine) {
    counter(t, mine.look.kind, x, x + mine.w, mine.look);
    x += mine.w + 0.6;
    yield;
  }
  const m = look.machines;
  if (m) {
    const w = SIZE[m.kind][0] + 0.04, many = Math.min(m.count ?? 3, Math.floor((right - x) / w));
    if (many > 0) {
      let x1 = machines(t, m.kind, x, many, m);
      if (m.soffit) t.b.use(m.soffit, KIND.paint, HALL).box(x - 0.1, x1 + 0.1, 2.3, 2.9, 0, 0.85, 'xXyYZ'); // a band over the row, high above heads
      if (m.sign && x1 - x > 0.9) sign(m.sign, (x + x1) / 2, 2.05, 0.05, Math.min(2.4, x1 - x), Math.min(2.4, x1 - x) / 8);
      // One more for the card, if there is room.
      if (m.reload && right - x1 > SIZE.reload[0] + 0.3) x1 = machines(t, 'reload', x1 + 0.3, 1, { ...m.reload, w: undefined });
      x = x1 + 0.3;
      yield;
    }
  }
  if (look.map && right - x > (look.map.w ?? MAP[look.map.kind][0]) + 0.3 && (n % 2 === 0 || !m)) {
    const w = look.map.w ?? MAP[look.map.kind][0];
    lineMap(t, look.map.kind, x + w / 2, look.map.kind === 'stand' ? 0.3 : 0.02, look.map);
    x += w + 0.3;
  }
  if (look.steps && right - x > 1.6) {
    sign(look.steps, x + 0.8, 1.15, 0.03, 1.6, 0.72);
    x += 1.9;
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
  const { b, plain } = t, o = mix('bench', look), n = Math.max(1, Math.floor((wide - 0.4) / 0.6)), w = n * 0.6, f = facing;
  const [x0, x1] = [x - w / 2, x + w / 2], zf = z + f * 0.48;
  if (kind === 'plank') {
    b.use(o.seat, KIND.steel, PLATFORM).box(x0, x1, 0.43, 0.47, z + f * 0.04, zf);
    if (o.back) b.box(x0, x1, 0.55, 0.88, z, z + f * 0.04, plain ? 'zZ' : 'xXYyzZ');
    b.use(o.frame, KIND.steel, PLATFORM);
    for (const p of [x0 + 0.15, x1 - 0.15]) b.box(p - 0.03, p + 0.03, 0, 0.43, z + f * 0.06, zf - f * 0.02, 'xXzZ');
    if (o.back && !plain) for (const p of [x0 + 0.15, x1 - 0.15]) b.box(p - 0.02, p + 0.02, 0.43, 0.88, z, z + f * 0.04, 'xXzZ');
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

// stands(look) is a whole `stands` of a platform: in turns seats and a board with an advert. look: { bench: { kind, ...colours },
// board: { frame, pole }, bin: true or colours }. Between two tracks the seats are in two rows, back to back.
export const stands = (look = {}) => function* (t, { n, wide, island }) {
  const { b, sign, plain } = t, o = mix('board', look.board);
  if (n % 2) {
    const z = island ? 0 : 0.2;
    b.use(o.pole, KIND.steel, PLATFORM);
    for (const x of [-0.62, 0.62]) b.box(x - 0.04, x + 0.04, 0, 2.2, z - 0.05, z + 0.05, 'xXYzZ');
    b.use(o.frame, KIND.paint, PLATFORM).box(-0.58, 0.58, 0.45, 2.15, z - 0.04, z + 0.04, 'yYzZ');
    sign(n, 0, 0.5, z + 0.05, 0.84, 1.6);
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
// lamp (colours; edge is the colour of the line if it is missing), round (true: round posts).
const ROOF = { post: 0x1f4f9e, truss: 0x1f4f9e, rod: 0xc8242f, sheet: 0xcfd3d4, under: 0xe9ebec, edge: null, lamp: 0xfff4dc };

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

export const roof = (kind = 'shed', look = {}) => function* (t) {
  if (kind !== 'shed') throw new Error(`There is no kind of roof "${kind}"`);
  const o = { ...ROOF, ...look }, { b, L, posts, plain } = t, edge = o.edge ?? t.color;
  // One roof for every stretch of posts: on the ground the ticket hall lies between two of them.
  const stretches = [];
  for (const u of posts) {
    const last = stretches.at(-1);
    if (last && u - last.at(-1) < 15) last.push(u);
    else stretches.push([u]);
  }
  for (const [i, p] of L.platforms.entries()) {
    const island = p.edges[0] >= 0 && p.edges[1] >= 0, track = p.edges[1] >= 0 ? 1 : -1;
    const busy = L.stairs.filter((q) => q.platform === i).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)]);
    for (const list of stretches) {
      yield;
      const [from, to] = [list[0] - 2, list.at(-1) + 2], us = spread(from, to, 6);
      const ring = (u) => {
        const [a, c] = [p.a(u), p.b(u)];
        if (island) return [[u, FLOOR + 4.15, a - 0.3], [u, FLOOR + 3.55, (a + c) / 2], [u, FLOOR + 4.15, c + 0.3]];
        const [lo, hi] = [FLOOR + 3.25, FLOOR + 3.95];
        return track > 0 ? [[u, lo, a - 0.35], [u, hi, c + 1.1]] : [[u, hi, a - 1.1], [u, lo, c + 0.35]];
      };
      const rings = us.map(ring), lifted = rings.map((r) => r.map(([x, y, z]) => [x, y + 0.12, z]));
      const n = rings[0].length;
      const uv = (r, k) => [[k * 0.8, us[r - 1]], [k * 0.8 + 0.8, us[r - 1]], [k * 0.8 + 0.8, us[r]], [k * 0.8, us[r]]].map(([v, u]) => [u, v]);
      b.use(o.sheet, KIND.ribs, { night: 0.06 }).skin(lifted, { closed: false, uvs: uv });
      b.use(o.under, 0, { night: 0.45, lit: 0.27 }).skin([...rings].reverse(), { closed: false });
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
      for (const u of list) {
        yield;
        const r = ring(u), [a, c] = [p.a(u), p.b(u)];
        const post = (v, h) => {
          b.use(o.post, KIND.steel, { night: 0.4 });
          if (o.round) b.tube([u, FLOOR, v], [u, h, v], 0.17, 0.15, plain ? 6 : 10, false);
          else b.box(u - 0.14, u + 0.14, FLOOR, h, v - 0.14, v + 0.14, 'xXzZ');
        };
        const arm = (v0, v1, y0, y1, w, h) => b.beam([u, y0, v0], [u, y1, v1], w, h);
        if (island) {
          const m = (a + c) / 2, stairs = busy.some(([x, y]) => u > x - 0.6 && u < y + 0.6);
          for (const v of stairs ? [m - STAIR / 2 - 0.3, m + STAIR / 2 + 0.3] : [m]) {
            post(v, under(r, v) - 0.02);
            b.use(o.truss, KIND.steel, { night: 0.4 });
            for (const e of [a + 0.4, c - 0.4]) if (!stairs || Math.sign(e - m) === Math.sign(v - m)) arm(v, e, FLOOR + 2.85, under(r, e) - 0.05, 0.12, 0.2);
            if (!plain) {
              b.use(o.rod, KIND.paint, { night: 0.5 });
              for (const e of [a + 0.4, c - 0.4]) if (!stairs || Math.sign(e - m) === Math.sign(v - m)) arm(v, e, FLOOR + 3.2, under(r, e) - 0.05, 0.03, 0.03);
            }
          }
        } else {
          const v = track > 0 ? a + 0.16 : c - 0.16, tip = track > 0 ? c + 0.9 : a - 0.9, mid = (v + tip) / 2;
          post(v, under(r, v) - 0.02);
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
