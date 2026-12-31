// The cabin of the first Proton Saga for the car whose parts move: belts, floor, pedals and the pillars between the doors. The other pieces have files of their own: sagaroof.js, sagamirrors.js, sagawipers.js, sagaseats.js, sagadash.js, sagaconsole.js, sagadoors.js, sagacranks.js.
// All of them are round and padded, with the light that really gets to each place. Only sagaparts.js loads this. The Saga in the city keeps the simple inside of carshapes.js.
//
// It follows photos of a restored one from 1990, see docs/handover/saga.md: there stands too what they do not show, and what the restorers changed.

import { K, PART, add, mix, soft, sub, unit } from './carshapes.js';
import { feltOf, hardOf, hideOf, strapOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { WEBBING, hangers, rearBelts } from './sagabelts.js';
import { BUCKLE, buckles, middle } from './sagaconsole.js';
import { pulls } from './sagacovers.js';
import { cranks } from './sagacranks.js';
import { dash, wheel } from './sagadash.js';
import { LEVER, PIVOTS, TILT, moved } from './sagalevers.js';
import { VINYL, card, sills, tube } from './sagadoors.js';
import { driver } from './sagadriver.js';
import { APART } from './sagaedge.js';
import { around, light } from './sagalight.js';
import { doorMirrors, mirror } from './sagamirrors.js';
import { border, roof } from './sagaroof.js';
import { bench, seat } from './sagaseats.js';
import { wipers } from './sagawipers.js';
import { LEFT, RIGHT, Twin, UP, arcs, bar, edge, filled, flat, half, loft, panel, pebble, plane, rect, spline, strap, stroke, turned } from './shaping.js';

const COCOA = hideOf(0x34322f), DARK = hideOf(0x292827); // the shelf behind the seats, the pillars
const GLOSS = hardOf(0x0c0c0d), MESH = { ...hardOf(0x2b2d30), satin: 3 }; // the loudspeakers on it
const CARPET = feltOf(0x3d3a36), MAT = feltOf(0x1f2023), HEM = hideOf(0x1c1b1b), SEAM = feltOf(0x6e2420), HEEL = feltOf(0x2d2d2f), HOLLOW = feltOf(0x121213), RUBBER = hardOf(0x1b1c1d), SOOT = hardOf(0x1c1c1e), COATED = hardOf(0x141517), SHEATH = strapOf(0x2b2321), STITCHED = strapOf(0x5a5048);
const cast = (hex) => ({ hex, kind: K.cast }), STEEL = cast(0xaeb1b1), GREY = cast(0x6f7374);

// ---------- the belts ----------

// The belt comes from its reel at the foot of the pillar, lies close to it, goes through the slot of a ring at its top and hangs down again to the sill. There its end is folded back and sewn. Where the slot is, how the belt hangs and where it ends was measured on two photos through the open door.
// The ring turns around its bolt under the cap. The driver wears his belt: then the ring looks to him, and what hangs there is not shown, see WORN in movingcar.js.
const LOOP = [-0.2084, 1.0727, 0.572], RISES = [[-0.172, 0.4905, 0.644], [-0.183, 0.65, 0.6475], [-0.2, 0.8, 0.6475], [-0.2135, 0.93, 0.6315], [-0.2165, 1, 0.608]], SLEEVE = [[-0.05, 0.31, 0.6445], [-0.066, 0.418, 0.6515]], WORN = -1.05; // the last one: how far the ring is turned for the driver
// The ring, turned by so much: a place on it, forwards or backwards, up, and to the middle of the car. It leans inwards like the pillar.
const ringOf = (turn) => { const [c, s] = [Math.cos(turn), Math.sin(turn)]; return plane(LOOP, [-c, 0, s], add(UP, [-s, 0, -c], 0.34 * c)); };
function belts(out, BONE, LOOSE) {
  const twin = new Twin(out, BONE.body), hung = new Twin(out, LOOSE.strap, BONE.body), wide = 0.047, slot = RISES[0];
  const looped = (pen, turn) => {
    // Up from the reel, through the slot, and down on its other side
    const on = ringOf(turn), rising = [[slot[0], slot[1] - 0.004, slot[2]], ...spline([...RISES, on(0, -0.031, -0.0062)], 3).slice(1)], many = rising.length;
    const over = Array.from({ length: 7 }, (_, k) => (k / 6) * Math.PI).map((t) => on(0, -0.0052 + Math.sin(t) * 0.0029, -Math.cos(t) * 0.003));
    out.dim = light;
    strap(pen, WEBBING, [...rising, on(0, -0.0225, -0.0056), on(0, -0.012, -0.0036), ...over, on(0, -0.012, 0.0036), ...(turn ? [] : [on(0, -0.0225, 0.0056), on(0, -0.031, 0.0062)])], wide, 0.0013, (i) => { const a = turn * Math.min(1, i / many); return [Math.cos(a), 0, -Math.sin(a)]; });
    // The ring: a thick round rim, and in it a plate with the slot
    out.dim = around(on(0, 0.01, 0.02), 0.02);
    bar(pen, COATED, arcs([[-0.0348, -0.0216, 0.0065], [0.0348, -0.0216, 0.0065], [0.0335, 0.0345, 0.017], [-0.0335, 0.0345, 0.017]], 4).map(([u, v]) => on(u, v)), 0.0037, { closed: true, n: 9 });
    for (const [low, high] of [[0, 0.0196], [-0.0206, -0.0047]]) pebble(pen, COATED, on, panel(-0.0338, 0.0338, low, high, 0.001, { n: 1 }), [[0.0005, -0.0015], [0, -0.0009], [0, 0.0009], [0.0005, 0.0015]], { back: true });
  };
  looped(hung, 0);
  looped(out.part(BONE.driver), WORN);
  const [foot, top] = SLEEVE, on = ringOf(0), start = on(0, -0.031, 0.0062), falls = 12, end = [0, 1, 2].map((q) => mix(foot[q], top[q], 0.8)), hangs = (t) => [0, 1, 2].map((q) => mix(start[q], end[q], t) + (q === 2 ? 0.005 * Math.sin(t * Math.PI) : 0));
  out.dim = (p, n) => mix(light(p, n), 1, 0.75 * soft(1, 0.5, p[1])); // further down it hangs between the seat and the pillar
  strap(hung, WEBBING, Array.from({ length: falls + 1 }, (_, k) => hangs(k / falls)), wide, 0.0013, [1, 0, 0]);
  // A thick cap over the bolt of the ring
  const cap = on(0, 0.037, -0.002);
  out.dim = around(add(cap, on.out, 0.03), 0.02);
  pebble(twin, SOOT, plane(cap, [-1, 0, 0], [0, 1, -0.34]), panel(-0.0235, 0.0235, -0.0262, 0.0262, 0.0225, { n: 5 }), [[0, -0.02], [0, 0.0075], [0.0014, 0.0135], [0.0048, 0.0186], [0.0098, 0.0212], [0.016, 0.0218]]);

  // The reel under its cover, with the slot through which the belt comes out
  out.dim = light;
  pebble(twin, SOOT, plane([-0.172, 0.43, 0.664], [-1, 0, 0], UP), panel(-0.031, 0.031, -0.062, 0.0605, 0.012), [[0, 0], ...edge(0.012, 0.04)]);
  flat(twin, { hex: 0x030303, kind: K.trim }, plane(slot, [1, 0, 0], [0, 0, -1]), 0.0004, panel(-0.0262, 0.0262, -0.003, 0.003, 0.0029, { n: 3 }));
  // The sleeve: it stands in a hole of the plate at the sill
  strap(twin, SHEATH, Array.from({ length: 5 }, (_, k) => [0, 1, 2].map((q) => mix(foot[q], top[q], k / 4))), 0.0515, 0.0052, [1, 0, 0]);
  strap(twin, STITCHED, [0.79, 0.81].map((t) => [0, 1, 2].map((q) => mix(foot[q], top[q], t))), 0.0519, 0.0058, [1, 0, 0]);

  // The tongue: that of the driver has gone up to the ring, inside. That of the other seat hangs a little lower, as on two photos.
  const lower = hangs(0.045), rise = unit(sub(start, end));
  out.dim = around(on(0, -0.02, 0.03));
  tongue(out.part(LOOSE.strap), plane(on(0, -0.0045, 0.0095), [-1, 0, 0], sub(on(0, 1), on(0, 0))));
  tongue(out.part(BONE.body), plane([lower[0], lower[1], -lower[2]], [1, 0, 0], [rise[0], rise[1], -rise[2]]));
  buckles(out.part(BONE.body));
}

// A wide black frame with a window, through which one sees the webbing. A plate of steel comes out of its lower bar, and from that the tongue itself: with a hole, and a small notch at its end
function tongue(pen, grip) {
  const at = (list, c) => list.map(([u, v]) => grip(u, v, c)), outer = (d) => panel(-0.032 + d, 0.032 - d, -0.021 + d, 0.021 - d, Math.max(0.0075 - d, 0.002), { n: 4 }), inner = (d) => panel(-0.0243 - d, 0.0243 + d, -0.007 - d, 0.012 + d, 0.003 + d, { n: 4 });
  const rings = [[outer(0.003), -0.0046], [outer(0.0006), -0.0036], [outer(0), -0.0014], [outer(0), 0.0014], [outer(0.0006), 0.0036], [outer(0.003), 0.005], [inner(0.002), 0.005], [inner(0.0005), 0.004], [inner(0), 0.0018], [inner(0), -0.0018], [inner(0.002), -0.0046], [outer(0.003), -0.0046]];
  loft(pen, SOOT, rings.map(([list, c]) => at(list, c)));
  pebble(pen, STEEL, grip, panel(-0.0215, 0.0215, -0.0238, -0.018, 0.001, { n: 1 }), [[0, 0.0002], [0, 0.0026], [0.0004, 0.003]], { back: true });
  const blade = panel(-0.0092, 0.0092, -0.0505, -0.0225, 0.006, { n: 3, across: 2 }).map(([u, v]) => [u, v < -0.05 && Math.abs(u) < 0.001 ? v + 0.0028 : v]), hole = panel(-0.004, 0.004, -0.0432, -0.0278, 0.0034, { n: 3, across: 2 });
  loft(pen, STEEL, [at(blade, 0.0026), at(hole, 0.0026)], { out: grip.out });
  loft(pen, STEEL, [at(blade, 0.0004), at(blade, 0.0026)]);
  loft(pen, STEEL, [at(blade, 0.0004), at(hole, 0.0004)], { out: grip.out.map((v) => -v) });
  loft(pen, STEEL, [at(hole, 0.0004), at(hole, 0.0026)], { inside: true });
}

// ---------- the pillar between the doors ----------

// Painted outside, and inside a smooth cover that goes around to the seals on both edges. line: its middle on the skin of the car, from the roof down to the sill.
function post({ out, line, BONE }) {
  out.dim = light;
  const twin = new Twin(out, BONE.body), rows = [1.331, 1.3, 1.25, 1.19, 1.12, 1.05, 0.99, 0.94, 0.9, 0.872, 0.83, 0.77, 0.68, 0.58, 0.48, 0.39, 0.33, line.at(-1)[1]];
  const at = (y) => { let i = 1; while (i < line.length - 1 && line[i][1] > y) i++; const [a, b] = [line[i - 1], line[i]], t = (a[1] - y) / (a[1] - b[1]); return [mix(a[0], b[0], t), y, mix(a[2], b[2], t) - 0.03]; };
  // Places on it at each height: so far forward, and so deep from its painted face
  const sheet = (mat, list, way, all = rows) => { out.dim = mat === SHEET ? () => 0.16 : light; loft(twin, mat, all.map((y) => { const [x, , z] = at(y); return list(y, z).map(([dx, deep]) => [x + dx, y, z - deep]); }), { closed: false, out: way, across: mat === SHEET ? () => APART : null }); };
  // Below the windows sagaframe.js draws its painted part, and the seals on both sides of it
  const high = rows.filter((y) => y > 0.871);
  sheet(SHEET, () => [[-0.034, 0], [0.036, 0]], RIGHT, high);
  for (const s of [-1, 1]) { const e = s < 0 ? -0.034 : 0.036; sheet(SHEET, () => [[e, 0], [e, 0.013]], [s, 0, 0], high); }
  const round = Array.from({ length: 5 }, (_, k) => (k / 4) * (Math.PI / 2)), r = 0.0135;
  sheet(DARK, (y, z) => {
    // Beside the windows its edges go out to the paint, below them only as far as the seals
    const low = 1 - soft(0.86, 0.94, y), deep = z - Math.min(z - 0.036, 0.6605 + 0.02 * soft(0.86, 0.98, y)), wide = mix(0.043, 0.036, low), half = [[wide, mix(0.017, deep - r, low)], ...round.map((t) => [wide - r * (1 - Math.cos(t)), deep - r + r * Math.sin(t)]), [wide * 0.35, deep + 0.0009], [0, deep + 0.0011]];
    return [...half, ...half.slice(0, -1).reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [a + 0.001, b]);
  }, LEFT);
}

// ---------- floor, gear lever, pedals ----------

const across = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };

// The carpet from the back to the front: [forward, up]. Its last three places are the wall behind the dashboard
const CARPETS = [[-0.9, 0.3], [-0.758, 0.3], [-0.752, 0.3], [-0.58, 0.3], [-0.42, 0.3], [-0.24, 0.3], [-0.05, 0.3], [0.15, 0.3], [0.34, 0.3], [0.5, 0.3], [0.615, 0.304], [0.675, 0.327], [0.745, 0.372], [0.815, 0.43], [0.857, 0.49], [0.867, 0.58], [0.869, 0.75]];
// A place on the carpet, beside the tunnel: to the right, forward, and how far above it. Where the floor bends, what lies on it bends in the middle between both
const BENT = CARPETS.map((p, i) => { const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; }, [m, n] = [way(CARPETS[Math.max(0, i - 1)], CARPETS[Math.max(1, i)]), way(CARPETS[Math.min(i, CARPETS.length - 2)], CARPETS[Math.min(i + 1, CARPETS.length - 1)])], d = 1 + m[0] * n[0] + m[1] * n[1]; return [(m[0] + n[0]) / d, (m[1] + n[1]) / d]; });
const lying = Object.assign((z, x, far = 0) => {
  const i = Math.max(1, CARPETS.findIndex(([at]) => at >= x)), t = (x - CARPETS[i - 1][0]) / (CARPETS[i][0] - CARPETS[i - 1][0]);
  return [...[0, 1].map((k) => mix(CARPETS[i - 1][k] + BENT[i - 1][k] * far, CARPETS[i][k] + BENT[i][k] * far, t)), z];
}, { out: UP });
// An outline [to the right, forward] lies on it as cloth would: it bends where the floor does
const BENDS = CARPETS.slice(9, 15).map(([x]) => x);
const bent = (ring) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], cuts = BENDS.map((x) => (x - p[1]) / (q[1] - p[1])).filter((t) => t > 0.01 && t < 0.99).sort((a, b) => a - b); return [p, ...cuts.map((t) => p.map((v, k) => mix(v, q[k], t)))]; });
function spread(pen, mat, ring, far) {
  for (const [from, to] of [...[-1, ...BENDS].entries()].map(([i, x]) => [x, BENDS[i] ?? 1])) {
    const part = half(half(ring, 1, from, 1), 1, to, -1);
    if (part.length > 2) filled(pen, mat, part.map(([z, x]) => lying(z, x, far)), UP);
  }
}

function floor(pen, { wall, belt, sill }) {
  // Carpet over the hump of the tunnel, up the slope where the feet stand, and on to the wall behind the dashboard, which comes nearer towards the doors. Its rear end is narrow, between the houses of the rear wheels
  const hump = (z, x) => 0.044 * (1 - soft(0.07, 0.145, z)) * (0.15 + 0.85 * soft(-0.05, 0.15, x) + 0.5 * soft(0.15, 0.7, x)), near = (z, x) => 0.04 * soft(0.5, 0.68, z) * soft(0.74, 0.86, x), apart = [0, 0.045, 0.075, 0.092, 0.108, 0.122, 0.14, 0.18, 0.3, 0.44, 0.52, 0.58, 0.625, 0.672], all = [...apart.slice(1).reverse().map((z) => -z), ...apart];
  // Under the dashboard it is darker than elsewhere on the floor
  const { dim } = pen, below = (p, way) => 1 - (1 - dim(p, way)) * (1 - 0.55 * soft(0.45, 0.72, p[0]));
  pen.dim = below;
  // Beside the box between the seats the mats in front go up on the tunnel
  const covered = (r, i) => CARPETS[r][0] > 0.1 && CARPETS[r][0] < 0.7 && [i, i + 1].every((k) => Math.abs(all[k]) > 0.05 && Math.abs(all[k]) < 0.15);
  loft(pen, CARPET, CARPETS.map(([x, y]) => all.map((z) => { const s = Math.abs(z), up = hump(s, x); return [x - (x > 0.64 ? up * 0.8 : 0) - near(s, x), y + up * (1 - soft(0.745, 0.845, x)), x < -0.755 ? Math.max(-0.56, Math.min(0.56, z)) : z]; })), { closed: false, out: UP, of: (r, i) => (covered(r, i) ? MAT : CARPET) });
  // The mats are of black velour, with a flat hem of grained vinyl and beside that a thin red seam. on: what they lie on, line: the edge, with the velour on its left
  const hem = (line, on, closed = true) => {
    const at = (i) => line[closed ? (i + line.length) % line.length : Math.max(0, Math.min(line.length - 1, i))];
    const off = (d) => line.map(([u, v], i) => { const [a, b] = [at(i - 1), at(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [u - ((b[1] - a[1]) / l) * d, v + ((b[0] - a[0]) / l) * d]; });
    pen.dim = (p, way) => 1 - (1 - below(p, way)) * 0.12; // it lies low in the velour, or it would shine more than on the photos
    loft(pen, HEM, [[0, 0], [0.0002, 0.0045], [0.0014, 0.0066], [0.009, 0.0072], [0.0108, 0.005]].map(([d, far]) => off(d).map(([u, v]) => on(u, v, far))), { closed, out: UP });
    pen.dim = below;
    const seam = off(0.0124);
    let left = 0; // stitches of 5 mm, one every 7.5 mm
    for (let i = 0; i < seam.length - (closed ? 0 : 1); i++) {
      const [p, q] = [seam[i], seam[(i + 1) % seam.length]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), way = (far) => p.map((v, k) => v + ((q[k] - v) * far) / long);
      for (; left + 0.005 < long; left += 0.0075) stroke(pen, SEAM, on, 0.0058, [way(left), way(left + 0.005)], 0.0011);
      left = Math.max(0, left - long);
    }
  };
  // Behind the front seats a narrow one lies on the tunnel, with a window for the box
  const over = Object.assign((z, x, far = 0) => { const t = Math.max(0, Math.min(1, (x + 0.05) / 0.2)); return [x, 0.3 + mix(hump(Math.abs(z), -0.05), hump(Math.abs(z), 0.15), t) + far, z]; }, { out: UP }), fold = (z) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => mix(z, 0.15, t));
  const half_ = [[0.093, 0.1], [0.09, 0], [0.084, -0.09], [0.0782, -0.13], [0.0738, -0.16], ...[1, 2, 3, 4].map((k) => { const a = (k * Math.PI) / 8; return [0.053 + 0.02 * Math.cos(a), -0.166 - 0.02 * Math.sin(a)]; })];
  for (const s of [-1, 1]) loft(pen, MAT, half_.map(([z, x]) => fold(z).map((at) => over(s * at, x, 0.005))), { closed: false, out: UP });
  loft(pen, MAT, [-0.186, -0.3, -0.52].map((x) => [...fold(0.053).map((z) => -z).reverse(), 0, ...fold(0.053)].map((z) => over(z, x, 0.005))), { closed: false, out: UP });
  hem([...half_, ...half_.map(([z, x]) => [-z, x]).reverse()], over, false);
  for (const s of [-1, 1]) {
    const own = (ring) => (s > 0 ? ring : ring.map(([z, x]) => [-z, x]).reverse());
    const back = own(arcs([[0.147, -0.52, 0.03], [0.616, -0.52, 0.03], [0.616, -0.02, 0.03], [0.147, -0.02, 0.03]], 3));
    filled(pen, MAT, back.map(([z, x]) => lying(z, x, 0.005)), UP);
    hem(back, lying);
    // In front they go on up the slope, that of the driver as far as the pedals, the other one beside the wheel
    const long = own(arcs(s > 0 ? [[0.125, 0.22, 0.01], [0.6, 0.22, 0.03], [0.637, 0.3, 0.03], [0.632, 0.655, 0.05], [0.553, 0.789, 0.03], [0.3, 0.77, 0.03], [0.2, 0.755, 0.03], [0.1, 0.74, 0.01]] : [[0.125, 0.22, 0.01], [0.6, 0.22, 0.03], [0.62, 0.3, 0.03], [0.6, 0.58, 0.03], [0.528, 0.69, 0.04], [0.45, 0.725, 0.05], [0.366, 0.852, 0.01], [0.34, 0.8675, 0.004], [0.09, 0.8675, 0.004]], 3));
    spread(pen, MAT, bent(long), 0.005);
    hem(bent(long), lying);
    // Where the heels stand a piece of thicker velour is sewn on, in seven strips. The passenger's mat has none
    if (s < 0) continue;
    const pad = rect(0.361, 0.549, 0.622, 0.72);
    spread(pen, HEEL, bent(pad), 0.0072);
    for (let i = 0; i < 4; i++) { const [a, b] = [pad[i], pad[(i + 1) % 4]]; stroke(pen, HOLLOW, lying, 0.0058, bent([a, b]).slice(0, a[1] === b[1] ? 2 : 3), 0.0022); }
    for (let i = 1; i < 7; i++) { const z = 0.361 + (i * 0.188) / 7; for (const [a, b] of [[0.6235, 0.6745], [0.6755, 0.7185]]) stroke(pen, HOLLOW, lying, 0.0076, [[z, a], [z, b]], 0.0016); }
  }

  pedals(pen);
  // The shelf behind the seats, from their back to the rear window
  const wide = wall(-1.2) + 0.04, end = lineOf(sill), high = belt(-1.375) - 0.004, rows = [[-1.062, 0.905], [-1.065, 0.925], [-1.078, 0.934], [-1.15, 0.937], [-1.25, 0.94], [-1.34, high - 0.002]];
  loft(pen, COCOA, [...rows.map(([x, y]) => across(-wide, wide, 0.11).map((z) => [x, y, z * mix(1, 0.645 / wide, soft(-1.25, -1.15, x))])), ...[0.3, 0.65, 1].map((s) => across(-wide, wide, 0.11).map((z) => { const [x, y] = end(z); return [mix(-1.34, x, s), mix(high - 0.002, y, s), z * mix(1, Math.min(1, end.half / wide), s)]; }))], { closed: false, out: UP });
  // Two round loudspeakers stand on it, black, with a cover of fine mesh and a hole in the middle
  for (const z of [-0.368, 0.368]) {
    const on = [-1.243, 0.9375, z];
    turned(pen, GLOSS, on, UP, [[0, 0.0995], [0.005, 0.101], [0.0165, 0.0988], [0.0212, 0.0962], [0.0226, 0.0935], [0.0216, 0.0922]], 30, 0);
    turned(pen, MESH, on, UP, [[0.0216, 0.0922], [0.0232, 0.068], [0.0225, 0.0405]], 30, 0);
    turned(pen, GLOSS, on, UP, [[0.0225, 0.0405], [0.0205, 0.0375], [0.006, 0.0345], [0.005, 0.001]], 24, 0);
  }
}
// Three pads that are all alike, of black rubber with eight ribs from top to bottom. The arm of the clutch comes down from the right, that of the gas is a thin rod. slope: how far the pad leans back, in radians
const PEDALS = [
  { name: 'clutch', at: [0.765, 0.464, 0.326], slope: 0.73, arm: [[0.7715, 0.4605, 0.33], [0.787, 0.476, 0.3385], [0.806, 0.502, 0.36], [0.826, 0.54, 0.388], [0.835, 0.6, 0.408], [0.837, 0.68, 0.413]], thick: 0.0095 },
  { name: 'brake', at: [0.765, 0.466, 0.45], slope: 0.72, arm: [[0.7715, 0.4625, 0.451], [0.7885, 0.48, 0.4515], [0.812, 0.514, 0.45], [0.828, 0.556, 0.4495], [0.835, 0.61, 0.449], [0.837, 0.68, 0.449]], thick: 0.0095 },
  { name: 'gas', at: [0.765, 0.453, 0.549], slope: 0.6, arm: [[0.772, 0.4485, 0.547], [0.785, 0.464, 0.5385], [0.804, 0.488, 0.522], [0.824, 0.528, 0.513], [0.834, 0.58, 0.51], [0.837, 0.67, 0.51]], thick: 0.0045 },
];
function pedals(pen) {
  for (const { name, at, slope, arm, thick } of PEDALS) moved(pen, LEVER[name], [...PIVOTS[name], at[2]], () => {
    const pad = plane(at, RIGHT, [Math.sin(slope), Math.cos(slope), 0]), [W, H] = [0.022, 0.029];
    pebble(pen, RUBBER, pad, panel(-W, W, -H, H, 0.0062, { n: 3 }), [[0.001, -0.003], [0, -0.001], [0, 0.0045], [0.0012, 0.0068], [0.0032, 0.0076]], { back: true });
    for (let i = 0; i < 8; i++) { const u = (i - 3.5) * 0.0052, high = H - (i % 7 ? 0.0034 : 0.0056); pebble(pen, RUBBER, pad, panel(u - 0.0017, u + 0.0017, -high, high, 0.0012, { n: 1 }), [[0, 0.0072], [0.0003, 0.0088], [0.0011, 0.0094]]); }
    bar(pen, COATED, spline(arm, 2), thick, { n: 8, flat: thick > 0.005 ? 0.42 : 1, up: RIGHT });
  });
}
// The lower edge of the glass in front or behind: x and y by how far one is from the middle of the car
const lineOf = (sill) => Object.assign((z) => {
  const s = Math.abs(z);
  let i = 1;
  while (i < sill.length - 1 && sill[i][2] < s) i++;
  const t = Math.min(1, (s - sill[i - 1][2]) / (sill[i][2] - sill[i - 1][2]));
  return [mix(sill[i - 1][0], sill[i][0], t), mix(sill[i - 1][1], sill[i][1], t)];
}, { half: sill.at(-1)[2] });

// ---------- all of it ----------

// The wheel, and what of the belts belongs to the driver, see movingShape(): the rest is drawn by cabin(), right where it stands.
function inside(pen) {
  pen.name('inside');
  pen.dim = light;
  wheel(pen);
  // The belt of the driver is in the buckle
  pen.part(PART.driver);
  pen.dim = around(add(BUCKLE.top, UP, 0.03), 0.035);
  tongue(pen, plane(add(BUCKLE.top, BUCKLE.way, 0.0214), BUCKLE.side.map((q) => -q), BUCKLE.way));
  pen.part(PART.body);
  pen.dim = null;
  pen.name();
}

function cabin({ out, ways, parts, joints, eye, side, BONE, LOOSE }) {
  const pen = out.part(BONE.body), { belt, wall } = ways, { rows, foot, low, body } = parts, sill = (row) => rows[row].map((p) => add(p, body.way(p), -0.008));
  out.dim = light;
  floor(pen, { belt, wall, sill: sill(low) });
  middle(out.part(LOOSE.console));
  for (const s of [-1, 1]) seat(out.part(s > 0 ? LOOSE.seatRight : LOOSE.seatLeft), s);
  bench(out.part(LOOSE.bench));
  sills(new Twin(out, BONE.body), wall);
  pulls(out.part(BONE.body));
  driver(out.part(BONE.driver));
  belts(out, BONE, LOOSE);
  rearBelts(out.part(LOOSE.bench));
  hangers(new Twin(out, BONE.body), out);
  dash(out.part(LOOSE.dash), wall(0.6) - 0.0015, lineOf(sill(foot)));
  roof({ out, BONE });
  out.part(BONE.body);
  mirror(pen, [eye.x, eye.y, eye.z], joints);
  doorMirrors({ out, joints, eye, BONE });
  wipers({ out, joints, BONE });
  cranks({ out, joints, wall, BONE, LOOSE });
  out.dim = light;
}

// The side windows are cut from the body and have its small folds, which would show as stripes in what they mirror. So they look like one smooth curve that was laid through all their places
const pane = ([x, y, z], way) => unit(Math.abs(way[0]) < 0.25 ? [0.014 - 0.0404 * (y - 1.08) + 0.046 * x, 0.507 + 0.615 * (y - 1.08) - 0.0404 * x, Math.sign(z)] : way[0] > 0 ? [0.578, 0.816, 0.2 * z] : [-0.552, 0.834, 0.16 * z]);

export const SAGA_CABIN = { pane, inside, cabin, tilt: TILT, post, card, tube, border, lining: VINYL };
