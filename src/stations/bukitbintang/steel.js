// Brushed steel at the MRT station Bukit Bintang: sheets of it with thin joints, the walls at the ends of closed spaces under escalators and
// stairs with their doors, hoses and fire alarms, and the round lamps in what hangs above. For under.js and stairs.js. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, flat } from '../../world/fronts.js';
import { lay as wall } from './ends.js';
import { TONE, ramp, range } from './kit.js';
import { FLOORS } from './plan.js';

const { skirt: SKIRT, frame: FRAME, lamp: LAMP, sheet: SHEET } = TONE, SIGNAL = 0xb52a24;
export const FOOT = 0.24, HEAD = 2.2; // the black foot of a closed space, and up to where people bump into its sides
const LIGHT = [[0, 0.8], [1.2, 0.86], [2.4, 1.06], [3.4, 1.25], [6, 1.1]]; // on weak devices the steel is brighter towards the lamps,
const SHADED = 0xaa8d83; // and the walls at the ends are darker: the red wall and the dark floor show in them

// A sheet of brushed steel. On strong devices it shows nothing but the room in front of it, and no sheet lies quite like the one beside it: each has a
// number, see mirror.js. Weak devices paint it by its height. same: this piece goes on from the one drawn before it, there is no joint between them. Else
// what the steel mirrors would jump there.
let count = 0;
export function sheet(k, points, to, { uvs = null, share = 1, same = false } = {}) {
  const { b, lit, plain } = k;
  if (!same) count++;
  b.use(plain && Math.abs(to[0]) > 0.7 ? SHADED : SHEET, plain ? KIND.steel : KIND.gold, { lit, tint: plain ? 0 : (1 + (count % 47)) / 255 });
  const draw = () => flat(b, points, to, uvs);
  if (plain) k.shade((u, y) => ramp(y - (y > FLOORS.upper - 0.1 ? FLOORS.upper : FLOORS.lower), LIGHT) * 0.62 * share, draw);
  else draw();
}
export const joints = (k, make) => k.joints(SHEET, KIND.steel, 0.3, make);

// A round lamp in a slanted ceiling that rises by `rise` for every metre along the platform.
export function lamp(k, u, y, v, rise = 0) {
  const n = k.plain ? 6 : 14, c = 1 / Math.hypot(1, rise);
  const ring = (r, off) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * r * c; return [u + x, y + x * rise - off, v + Math.sin(a) * r]; });
  k.b.use(0xdedcd4, KIND.plain, { lit: 0.9 });
  flat(k.b, ring(0.13, 0.005), DOWN);
  k.b.use(LAMP, KIND.plain, { glow: 1 });
  flat(k.b, ring(0.1, 0.01), DOWN);
}

// ---------- the walls at the ends ----------

// Lines around something in a wall that opens. Weak devices have no thin lines: there it is a little darker than the wall.
function around(k, w, s0, s1, top) {
  if (k.plain) sheet(k, [w.p(s0, FOOT, 0.004), w.p(s1, FOOT, 0.004), w.p(s1, top, 0.004), w.p(s0, top, 0.004)], w.to, { share: 0.84 });
  joints(k, () => { w.face(s0 - 0.006, s0 + 0.006, FOOT, top, 0.003); w.face(s1 - 0.006, s1 + 0.006, FOOT, top, 0.003); w.face(s0, s1, top - 0.006, top + 0.006, 0.003); });
}

const PARTS = {
  // Where one breaks the glass when there is a fire
  alarm(k, w, s0, s1) {
    const m = (s0 + s1) / 2;
    k.b.use(SIGNAL, KIND.paint, { lit: k.lit });
    w.box(m - 0.055, m + 0.055, 1.5, 1.62, 0.04);
    k.b.use(0xe9e7e0, KIND.paint, { lit: k.lit });
    w.face(m - 0.025, m + 0.025, 1.535, 1.585, 0.043);
  },
  hose(k, w, s0, s1, top) {
    const m = (s0 + s1) / 2;
    around(k, w, s0, s1, top);
    joints(k, () => w.face(m - 0.006, m + 0.006, FOOT, top, 0.003));
    k.b.use(FRAME, KIND.steel, { lit: k.lit });
    for (const h of [top - 0.85, top - 0.63]) w.box(m - 0.075, m - 0.035, h, h + 0.04, 0.02);
    w.board('hose', s0 + (s1 - s0) * 0.75, top - 0.56, 0.32, 0.48, 0.008);
  },
  door(k, w, s0, s1, top) {
    around(k, w, s0, s1, top);
    w.board('staff', (s0 + s1) / 2, 1.67, 0.46, 0.123, 0.008);
    k.b.use(FRAME, KIND.steel, { lit: k.lit });
    w.box(s1 - 0.09, s1 - 0.06, 1.08, 1.2, 0.045);
  },
};

// The wall at the end of a closed space, from a to c [along, across], so high. parts: metres from left to right as somebody sees it who stands before
// it, what is there, and how high that goes.
export function end(k, a, c, parts, high) {
  const { b, F } = k, w = wall(k, a, c), at = [0];
  for (const [long, what, top] of parts) {
    const s = at.at(-1);
    at.push(Math.min(w.long, s + long));
    if (what) PARTS[what](k, w, s, at.at(-1), top);
  }
  const cuts = parts.length ? [...new Set([...at, w.long])] : range(0, w.long, 1.2);
  b.use(SKIRT, KIND.glass, { lit: 0.6 });
  w.face(0, w.long, 0, FOOT);
  for (let i = 1; i < cuts.length; i++) {
    const [s, e] = [cuts[i - 1], cuts[i]];
    sheet(k, [w.p(s, FOOT), w.p(e, FOOT), w.p(e, high), w.p(s, high)], w.to, { uvs: [[s, FOOT], [e, FOOT], [e, high], [s, high]] });
  }
  joints(k, () => { for (const s of cuts.slice(1, -1)) w.face(s - 0.005, s + 0.005, FOOT, high, 0.002); });
  k.wall(...a, ...c, F - 0.3, F + HEAD);
  return w;
}
