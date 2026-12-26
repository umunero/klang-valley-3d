// The white walls of the two platforms of the MRT station Bukit Bintang and what is in them: both end walls, the slanted wall with the doors
// for the staff on platform 2, and the niche where the lift stands. Measured in three films, see docs/places/bukitbintang-mrt.md. Nothing
// here needs three.js.
//
// A wall goes from a to c, two places [u, v], as somebody sees it who stands before it: a is on the left. s: metres along it from there,
// h: metres above the floor, out: metres out of the wall.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { board } from '../parts.js';
import { DOORS, GLASS, REDFROM, TONE, ramp, range } from './kit.js';
import { BEHIND, CEILINGS, LIFTDOOR, PLATFORM, RED, SIDE_STAIR } from './plan.js';

const { u0: EAST, u1: WEST } = PLATFORM, OPEN = GLASS + 0.1; // OPEN: up to there the end walls reach, between the fixed glass and the train
const { white: WHITE, skirt: SKIRT, frame: FRAME, pane: PANE, steel: STEEL } = TONE, CREAM = 0xd9d2c2, YELLOW = 0xe0b416, SIGNAL = 0xb52a24;
const FOOT = 0.22, THICK = 0.02, JOINT = [2.195, 2.225], TOP = CEILINGS.lower + 0.32; // a black foot, a thin dark joint, and up behind the ceiling
const LIGHT = [[FOOT, 0.88], [1.6, 1], [2.2, 1.04], [3.3, 0.92]]; // brighter towards the lamps

// Round an outer corner of the room the feet of both walls go on until they meet: so far, for the wall from a to p that goes on to c.
function round(a, p, c) {
  if (!a || !c) return 0;
  const [u0, v0, u1, v1] = [p[0] - a[0], p[1] - a[1], c[0] - p[0], c[1] - p[1]], turn = Math.atan2(v0 * u1 - u0 * v1, u0 * u1 + v0 * v1);
  return THICK * Math.tan(Math.max(0, turn) / 2);
}

// top: so far up its panels go. more: how much longer than the wall its foot is at both ends
export function lay(k, a, c, top = TOP, more = [0, 0]) {
  const { b, F } = k, long = Math.hypot(c[0] - a[0], c[1] - a[1]), du = (c[0] - a[0]) / long, dv = (c[1] - a[1]) / long, to = [-dv, 0, du];
  const p = (s, h, out = 0) => [a[0] + du * s - dv * out, F + h, a[1] + dv * s + du * out];
  const w = {
    long, p, to, top, more, along: [du, 0, dv],
    face(s0, s1, h0, h1, out = 0) { flat(b, [p(s0, h0, out), p(s1, h0, out), p(s1, h1, out), p(s0, h1, out)], to, [[s0, h0], [s1, h0], [s1, h1], [s0, h1]]); },
    // Something that stands out of the wall
    box(s0, s1, h0, h1, out, from = 0) {
      w.face(s0, s1, h0, h1, out);
      flat(b, [p(s0, h1, from), p(s1, h1, from), p(s1, h1, out), p(s0, h1, out)], UP);
      if (h0 > 0.02) flat(b, [p(s0, h0, from), p(s1, h0, from), p(s1, h0, out), p(s0, h0, out)], DOWN);
      for (const [s, e] of [[s0, -1], [s1, 1]]) flat(b, [p(s, h0, from), p(s, h0, out), p(s, h1, out), p(s, h1, from)], [du * e, 0, dv * e]);
    },
    board(name, s, h, wide, high, out = 0.03) { board(k, name, [p(s - wide / 2, h, out), p(s + wide / 2, h, out), p(s + wide / 2, h + high, out), p(s - wide / 2, h + high, out)]); },
  };
  return w;
}

// Metal panels, about 1.12 m wide.
function panels(k, w, s0, s1) {
  if (s1 - s0 < 0.01) return;
  const { b, lit } = k;
  b.use(SKIRT, KIND.glass, { lit: 0.6 });
  const f0 = s0 < 0.01 ? s0 - w.more[0] : s0, f1 = s1 > w.long - 0.01 ? s1 + w.more[1] : s1;
  w.face(f0, f1, 0, FOOT, THICK);
  flat(b, [w.p(s0, FOOT, 0), w.p(s1, FOOT, 0), w.p(f1, FOOT, THICK), w.p(f0, FOOT, THICK)], UP);
  over(k, w, s0, s1);
  b.use(WHITE, KIND.paint, { lit });
  k.shade((u, y) => ramp(y - k.F, LIGHT), () => w.face(s0, s1, FOOT, JOINT[0]));
  k.joints(WHITE, KIND.paint, 0.55, () => { for (const s of between(w, s0, s1)) w.face(s - 0.005, s + 0.005, FOOT, JOINT[0], 0.003); });
}

// The upright joints: one after each panel, but not in a corner of the room
const between = (w, s0, s1) => range(s0, s1, 1.12).slice(1).filter((s) => s < w.long - 0.02);

// What is above the dark joint, over panels and doors alike
function over(k, w, s0, s1) {
  const { b, lit } = k;
  b.use(SKIRT, KIND.plain, { lit: 0.4 });
  w.face(s0, s1, JOINT[0] - 0.05, JOINT[1] + 0.05, -0.015); // it goes on behind the panels, or one looks past it through the joint
  b.use(WHITE, KIND.paint, { lit });
  k.shade((u, y) => ramp(y - k.F, LIGHT), () => w.face(s0, s1, JOINT[1], w.top));
  k.joints(WHITE, KIND.paint, 0.55, () => { for (const s of between(w, s0, s1)) w.face(s - 0.005, s + 0.005, JOINT[1], w.top, 0.003); });
}

// ---------- what is in the walls ----------

const PARTS = {
  // The way into the tunnel, for the staff: black glass beside the platform doors.
  tunnel(k, w, s0, s1) {
    const { b, lit } = k, m = (s0 + s1) / 2;
    b.use(PANE, KIND.glass, { lit: 0.5 });
    w.face(s0, s1, 0.1, 2.21, 0.01);
    b.use(FRAME, KIND.steel, { lit });
    w.box(s0, s1, 0, 0.1, 0.03);
    for (const s of [s0 + 0.04, m, s1 - 0.04]) w.box(s - 0.04, s + 0.04, 0.1, 2.21, 0.03);
    b.use(WHITE, KIND.paint, { lit });
    w.face(s0, s1, 2.21, TOP);
  },
  // A cream door for the staff: a dark plate with words, a smaller one below it, a lock.
  door(k, w, s0, s1, { lock = -1 } = {}) {
    const { b, lit } = k, m = (s0 + s1) / 2, end = lock < 0 ? s0 + 0.08 : s1 - 0.08;
    leaf(k, w, s0, s1);
    b.use(FRAME, KIND.steel, { lit });
    w.box(end - 0.03, end + 0.03, 0.98, 1.12, 0.03);
    w.face(m - 0.16, m + 0.16, 1.26, 1.31, 0.016);
    w.board('staff', m, 1.38, 0.42, 0.112, 0.02);
  },
  // The way out in an emergency: a bar to push it open, two notices, a closer at its top and the green sign above.
  escape(k, w, s0, s1) {
    const { b, lit } = k, m = (s0 + s1) / 2, wide = s1 - s0;
    leaf(k, w, s0, s1);
    b.use(SKIRT, KIND.steel, { lit }).tube(w.p(s0 + 0.1, 0.92, 0.08), w.p(s1 - 0.1, 0.92, 0.08), 0.022, 0.022, 6);
    w.box(s0 + 0.1, s1 - 0.1, 2.05, 2.11, 0.06);
    b.use(SIGNAL, KIND.paint, { lit });
    w.face(m + wide * 0.1, m + wide * 0.4, 1.27, 1.48, 0.016);
    b.use(0xeeeeea, KIND.paint, { lit });
    w.face(m - wide * 0.1, m + wide * 0.4, 1.0, 1.17, 0.016);
    b.use(SIGNAL, KIND.paint, { lit });
    w.face(m - wide * 0.08, m + wide * 0.38, 1.1, 1.15, 0.018);
    green(k, w, m, 2.44);
  },
  // The same with two leaves, in the end walls
  escapes(k, w, s0, s1) {
    const { b, lit } = k, m = (s0 + s1) / 2;
    leaf(k, w, s0, m);
    leaf(k, w, m, s1);
    b.use(0xc9c9c6, KIND.steel, { lit });
    for (const s of [m - 0.42, m + 0.42]) w.box(s - 0.33, s + 0.33, 1.0, 1.06, 0.09, 0.02);
    b.use(SIGNAL, KIND.paint, { lit });
    for (const s of [m - 0.42, m + 0.42]) w.face(s - 0.23, s + 0.23, 1.3, 1.36, 0.018);
    w.board('staff', m - 0.42, 1.46, 0.42, 0.112, 0.02);
    green(k, w, m, 2.36);
  },
  // Panels with the hose for the fire brigade behind two leaves
  hose(k, w, s0, s1) {
    const { b, lit } = k, m = s0 + (s1 - s0) * 0.52;
    panels(k, w, s0, s1);
    k.joints(WHITE, KIND.paint, 0.1, () => { for (const s of [s0, m, s1]) w.face(s - 0.008, s + 0.008, FOOT, JOINT[0], 0.004); w.face(s0, s1, 1.572, 1.588, 0.004); });
    b.use(FRAME, KIND.steel, { lit });
    w.face(m + 0.03, m + 0.1, 0.7, 0.95, 0.01);
    w.board('hose', s0 + (s1 - s0) * 0.78, 1.04, 0.32, 0.463, 0.02);
  },
  // A yellow telephone for help
  phone(k, w, s0, s1) {
    const { b, lit } = k, m = (s0 + s1) / 2;
    panels(k, w, s0, s1);
    b.use(YELLOW, KIND.paint, { lit });
    w.box(m - 0.09, m + 0.09, 1.02, 1.36, 0.1);
    w.board('help', m, 1.46, 0.26, 0.325, 0.02);
  },
  // Two small dark things beside each other: where the staff holds its cards
  reader(k, w, s0, s1) {
    const { b, lit } = k, m = (s0 + s1) / 2;
    panels(k, w, s0, s1);
    b.use(FRAME, KIND.steel, { lit });
    w.box(m - 0.05, m + 0.05, 1.31, 1.54, 0.03);
    w.box(m + 0.1, m + 0.19, 1.31, 1.42, 0.03);
  },
  // A green button that opens the door beside it
  button(k, w, s0, s1) {
    const { b, lit } = k, m = (s0 + s1) / 2;
    panels(k, w, s0, s1);
    b.use(FRAME, KIND.steel, { lit });
    w.box(m - 0.05, m + 0.05, 1.24, 1.4, 0.04);
    b.use(0x1f9a55, KIND.paint, { lit });
    w.box(m - 0.05, m + 0.05, 1.08, 1.2, 0.05);
  },
  lift,
};

// One leaf of a door, as high as the dark joint in the wall, without the black foot
function leaf(k, w, s0, s1) {
  const { b, lit } = k;
  over(k, w, s0, s1);
  b.use(0x8d8b85, KIND.steel, { lit });
  w.face(s0, s1, 0, 0.03);
  b.use(CREAM, KIND.paint, { lit });
  k.shade((u, y) => ramp(y - k.F, LIGHT), () => w.face(s0, s1, 0.03, JOINT[0]));
  k.joints(CREAM, KIND.paint, 0.1, () => { for (const s of [s0 + 0.008, s1 - 0.008]) w.face(s - 0.008, s + 0.008, 0.03, JOINT[0], 0.008); });
}

// The green box over an emergency way out
function green(k, w, s, h) {
  const { b, lit } = k;
  b.use(FRAME, KIND.steel, { lit });
  w.box(s - 0.32, s + 0.32, h - 0.02, h + 0.21, 0.1);
  w.board('exitHere', s, h, 0.6, 0.183, 0.106);
}

// The doors of the lift in their steel frame, a red and a green line that say where it is, and on the right the buttons.
function lift(k, w, s0, s1, m) {
  const { b, lit } = k, half = 0.55, high = 2.1, frame = 0.12;
  panels(k, w, s0, m - half - frame);
  panels(k, w, m + half + frame, s1);
  over(k, w, m - half - frame, m + half + frame);
  b.use(STEEL, KIND.steel, { lit });
  w.box(m - half - frame, m - half, 0, JOINT[0], 0.03);
  w.box(m + half, m + half + frame, 0, JOINT[0], 0.03);
  w.box(m - half, m + half, high, JOINT[0], 0.03);
  b.use(0xc4c7c8, KIND.steel, { lit });
  for (const [a, c] of [[m - half, m - 0.004], [m + 0.004, m + half]]) w.face(a, c, 0, high, -0.03);
  b.use(SKIRT, KIND.plain, { lit: 0.4 });
  w.face(m - 0.004, m + 0.004, 0, high, -0.034);
  for (const [s, e] of [[m - half, 1], [m + half, -1]]) flat(b, [w.p(s, 0, -0.034), w.p(s, 0, 0), w.p(s, high, 0), w.p(s, high, -0.034)], w.along.map((x) => x * e));
  flat(b, [w.p(m - half, high, -0.034), w.p(m + half, high, -0.034), w.p(m + half, high, 0), w.p(m - half, high, 0)], DOWN);
  // Over it: the way out, and a narrow dark window where red and green letters run
  w.board('liftOut', m, 2.32, 0.98, 0.165, 0.03);
  b.use(SKIRT, KIND.paint, { lit: 0.5 });
  w.box(m - 0.28, m + 0.28, 2.56, 2.7, 0.04);
  b.use(0x46d36a, KIND.plain, { glow: 0.8 });
  w.face(m - 0.2, m + 0.12, 2.61, 2.65, 0.044);
  b.use(0xff4a2a, KIND.plain, { glow: 0.8 });
  w.face(m + 0.17, m + 0.22, 2.6, 2.66, 0.044);
  // Its buttons, and a red notice above them
  const q = m + half + frame + 0.16;
  b.use(STEEL, KIND.steel, { lit });
  w.box(q - 0.07, q + 0.07, 0.95, 1.3, 0.02);
  b.use(0x2fd3ff, KIND.plain, { glow: 0.8 });
  for (const h of [1.06, 1.17]) w.face(q - 0.025, q + 0.025, h, h + 0.05, 0.026);
  b.use(SIGNAL, KIND.paint, { lit });
  w.face(q - 0.1, q + 0.1, 1.5, 1.75, 0.008);
  b.use(0xf1f1ec, KIND.paint, { lit });
  w.face(q - 0.075, q + 0.075, 1.53, 1.64, 0.011);
}

// ---------- which walls there are ----------

// All parts of a wall from left to right: [what, how many metres, more]. After the last one come plain panels.
const NICHE = [[], [['lift', 9, LIFTDOOR - BEHIND.lower.at(-3)[0]]], [['door', 0.8, { lock: 1 }]]];
const WALLS = [
  {
    east: [['tunnel', 1.7]],
    // Along the side wall, along the slanted one, round its end to a door behind the corner, and into the niche
    behind: [
      [['panels', 1.9], ['hose', 1.5]],
      [['panels', 0.9], ['reader', 0.46], ['door', 1.04], ['panels', 1.67], ['hose', 1.43], ['panels', 0.37], ['door', 0.95]],
      [], [], [['escape', 9]], [], [['button', 9]], ...NICHE,
    ],
    west: [['panels', 1.66], ['hose', 1.5], ['panels', 2.11], ['escapes', 1.63], ['phone', 1.02], ['tunnel', 9]],
  },
  {
    east: [['tunnel', 1.7], ['phone', 1.1]],
    // Before the stair to the gates, beside its lowest flight, and on to the niche
    behind: [[], null, [], [], [], ...NICHE],
    west: [['panels', 5.53], ['escapes', 1.73], ['phone', 0.99], ['tunnel', 9]],
  },
];

function fill(k, w, list) {
  let s = 0;
  for (const [what, long, more] of [...list, ['panels', 99]]) {
    const to = Math.min(w.long, s + long);
    if (to - s > 0.01) (PARTS[what] ?? panels)(k, w, s, to, more);
    s = to;
  }
}

export function* ends(k) {
  const { b, F, level, lit, plain } = k, walls = WALLS[level], back = BEHIND[level ? 'upper' : 'lower'], stop = (a, c, top = TOP) => k.wall(...a, ...c, F - 0.5, F + top);
  fill(k, lay(k, [EAST, OPEN], [EAST, back[0][1]]), walls.east);
  yield;
  fill(k, lay(k, [WEST, RED], [WEST, OPEN]), walls.west);
  yield;
  for (let i = 1; i < back.length; i++) {
    const [a, c, list] = [back[i - 1], back[i], walls.behind[i - 1]];
    if (!list) { // there the stair comes out, close beside the end of the wall
      fill(k, lay(k, a, [a[0], a[1] - 0.05], TOP, [round(back[i - 2], a, c), 0]), []);
      continue;
    }
    const top = walls.behind[i - 2] === null ? SIDE_STAIR.roof - F : TOP; // the wall beside it goes up to its roof
    fill(k, lay(k, a, c, top, [round(back[i - 2], a, c), round(a, c, back[i + 1])]), list);
    stop(a, c, top);
    yield;
  }
  stop([REDFROM, RED], [WEST, RED]);
  niche(k, back);
  // The white edge where the red wall begins
  b.use(WHITE, KIND.paint, { lit });
  b.box(REDFROM - 0.004, REDFROM + 0.05, F, F + TOP, RED, RED + 0.11, 'xXZ');
  if (plain) return;
  // For help: a grey box on a thin post with a round foot, before the side wall of the niche.
  const [u, v] = [back.at(-4)[0] + 0.24, RED - 0.85];
  b.use(STEEL, KIND.steel, { lit }).tube([u, F, v], [u, F + 0.02, v], 0.16, 0.16, 16);
  b.tube([u, F + 0.02, v], [u, F + 1.16, v], 0.025, 0.025, 8, false);
  b.use(0x8d9296, KIND.steel, { lit }).box(u - 0.07, u + 0.05, F + 1.14, F + 1.54, v - 0.17, v + 0.17);
  board(k, 'help', [[u + 0.055, F + 1.18, v + 0.13], [u + 0.055, F + 1.18, v - 0.13], [u + 0.055, F + 1.505, v - 0.13], [u + 0.055, F + 1.505, v + 0.13]]);
}

// Floor and ceiling of the niche: a dark field before the door, a line of light over it.
function niche(k, back) {
  const { b, F, lit } = k, [[u0], [, v0], [u1]] = back.slice(-4), y = F + CEILINGS.lower, field = v0 + 0.95;
  k.stand(u0, u1, v0, RED, F);
  b.use(TONE.granite, KIND.tile, { lit });
  k.floor(u0, u1, field, RED, F);
  b.use(TONE.stone, KIND.tile, { lit });
  k.floor(u0, u1, v0, field, F);
  b.use(TONE.smooth, KIND.screen, { lit });
  k.ceiling(u0, u1, v0, RED, y);
  b.use(TONE.dark, KIND.plain, { lit: 0.3 });
  k.along(u0, u1, y, F + TOP, RED, DOORS);
  b.use(TONE.lamp, KIND.plain, { glow: 1 });
  b.box(LIFTDOOR - 0.9, LIFTDOOR + 0.9, y - 0.006, y + 0.05, RED - 0.85, RED - 0.75, 'xXyzZ');
}
