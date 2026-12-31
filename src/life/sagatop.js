// The roof of the Proton Saga of 1990 as one sees it from outside: its shape, the frames of the windscreen and of the rear window, and the aerial.
// All of it was measured in seven photos of one restored car at once, see docs/handover/saga.md. sagatail.js puts the rows into the ribbon of the body, sagaskin.js draws the rest.

import { GLASS, K, LINING, PAINT, TRIM, add, backwards, cross, dot, mix, mix3, sub, unit } from './carshapes.js';
import { Twin, UP, bar, loft, moulding, turned } from './shaping.js';

// Its rows from the windscreen to the rear window: the middle of the car [x, y], the edge along the gap of the doors [x, y, z], the share of the half width where the last bend begins, and the side below it [x, y].
// The roof is highest above the front seats' backs and falls to both ends, slowly at first. Only in the last centimetres it turns down to the glass.
const [EDGE, BACK] = [0.331, -0.957];
export const ROOF = [
  [EDGE, 1.3165, 0.24, 1.3115, 0.4855, 0.9537, 0.2315, 1.2955], [0.3272, 1.3202, 0.2325, 1.3138, 0.4845, 0.95, 0.2245, 1.2985], [0.3185, 1.323, 0.2215, 1.3172, 0.4825, 0.945, 0.2145, 1.3022], [0.295, 1.3285, 0.201, 1.3226, 0.4787, 0.93, 0.1955, 1.3077],
  [0.255, 1.335, 0.1695, 1.3277, 0.4755, 0.91, 0.1665, 1.3125], [0.205, 1.3417, 0.1345, 1.3325, 0.4738, 0.885, 0.1325, 1.3157], [0.145, 1.3477, 0.0935, 1.3352, 0.4715, 0.86, 0.0925, 1.3175], [0.07, 1.3529, 0.045, 1.3378, 0.4705, 0.84, 0.045, 1.3193],
  [-0.02, 1.3572, -0.032, 1.3408, 0.47, 0.82, -0.032, 1.3218], [-0.12, 1.361, -0.125, 1.3437, 0.47, 0.82, -0.125, 1.3245], [-0.24, 1.3644, -0.24, 1.3463, 0.47, 0.82, -0.2395, 1.3262], [-0.35, 1.3669, -0.35, 1.3484, 0.47, 0.82, -0.35, 1.3285],
  [-0.46, 1.3677, -0.46, 1.3492, 0.47, 0.82, -0.46, 1.3292], [-0.57, 1.3657, -0.57, 1.3477, 0.47, 0.82, -0.57, 1.3287], [-0.67, 1.3631, -0.67, 1.3456, 0.47, 0.82, -0.67, 1.3272], [-0.757, 1.3596, -0.757, 1.3425, 0.47, 0.82, -0.7775, 1.3323],
  [-0.81, 1.3571, -0.805, 1.3407, 0.47, 0.82, -0.7985, 1.31278947], [-0.87, 1.353, -0.855, 1.338, 0.4705, 0.83, -0.846, 1.3155], [-0.915, 1.3458, -0.898, 1.3315, 0.4745, 0.84, -0.868, 1.301], [-0.942, 1.338, -0.9225, 1.3262, 0.479, 0.85, -0.89, 1.285], [BACK, 1.3285, -0.938, 1.32, 0.482, 0.85, -0.915, 1.2647],
].map((r) => [...r, 0]);
// One row more at the foot of the wide pillar: there its panel ends, and the shoulder of the wing begins
export const PILLAR_FOOT = [-1.437, 1.0105, -1.3905, 0.9966, 0.6243, 0.87, -1.226, 0.9889, 0];
export const MARKS = { top: EDGE, head: -0.24, rear: -0.81, high: BACK, low: -1.481 }; // low: the foot of the rear window. Its rubber reaches down almost to the lid
// The front edge is a soft bow. Beside the doors it turns back, and the rubber of the windscreen fills the wedge between it and the door: how far each row leaves the bow there, [back, up]
const TIP = new Map([[EDGE, [-0.0321, 0.0038]], [0.3272, [-0.0354, 0.0031]], [0.3185, [-0.0386, 0.0038]], [0.295, [-0.0428, 0.0032]], [0.255, [-0.0427, 0.0036]], [0.205, [-0.0375, 0.0042]], [0.145, [-0.0295, 0.0024]], [0.07, [-0.013, 0.0011]]]);
// The places of a row on the right half of the roof: more than elsewhere on the body, because sky and trees are seen in it
function across([mx, my, ex, ey, ez, fold]) {
  const [back, up] = TIP.get(mx) ?? [0, 0];
  return [0, fold / 4, fold / 2, fold * 0.75, fold, (1 + fold) / 2, 1].map((a) => { const u = Math.max(0, (a - fold) / (1 - fold)) ** 2; return [mix(mx, ex - back, a ** 2.6) + back * u, mix(my, ey - up, a ** 2.2) + up * u, ez * a]; });
}
// The roof as a net of its own, see the skin in sagaskin.js. The rows of the body get the same places
export function roofNet({ ribbon, rows, top, high }) {
  return ribbon.slice(top, high + 1).map((row, i) => { const own = rows[top + i], net = across(row); [own[1], own[2]] = [net[2], net[4]]; return [own[0], ...net.slice(1, -1), own[3]]; });
}

// ---------- the windscreen and the rear window ----------

const mirror = ([x, y, z]) => [x, y, -z], round = (a, c, b, r) => { const [p, q] = [a, b].map((v) => add(c, unit(sub(v, c)), r)); return [0, 0.25, 0.5, 0.75, 1].map((t) => mix3(mix3(p, c, t), mix3(c, q, t), t)); };
// The rubber lies on the edge of the paint and goes down to the glass: how deep that lies
const DEEP = 0.007, CORNER = [0.2645, 1.3025, 0.4955]; // where the edge of the roof and the pillar would meet without the wedge
// The outline of one of them on the right side: from the middle of the upper edge along the roof, down the pillar, and to the middle of the lower edge.
//   outer: where the paint ends. plain: the same without the wedge beside the door and with sharp corners, for all that lies further in. n: which way it looks. left: the paint in the round corners
//   turns: the numbers of the two corners, in plain and in outer. wide: the rubber. band: behind the glass its edge is black to so far in. In front the rubber that one sees is narrower
function outline(ribbon, rows, upper, lower) {
  const ahead = lower < upper, over = across(ribbon[upper]), way = ahead ? -1 : 1, beside = [], a = rows[lower], b = unit(cross(sub(over[0], a[0]), [0, 0, 1])), n = b[1] < 0 ? b.map((v) => -v) : b;
  for (let r = upper + way; r !== lower; r += way) beside.push(rows[r][3]);
  const straight = beside.filter((p) => Math.hypot(...sub(p, a[3])) > 0.04), high = ahead ? over.slice(5) : round(over[5], over[6], beside[0], 0.01), low = round(beside.at(-1), a[3], a[2], ahead ? 0.022 : 0.016), rest = [a[2], a[1], a[0]], first = ahead ? 5 : 6;
  return {
    ahead, n, wide: ahead ? 0.011 : 0.021, band: ahead ? 0.022 : 0.03, outer: [...over.slice(0, first), ...high, ...beside, ...low, ...rest], plain: [...over.slice(0, 5), ...(ahead ? [CORNER] : over.slice(5)), ...straight, a[3], ...rest],
    turns: [[first, first + straight.length + 1], [first + (ahead ? 1 : 2), first + high.length + beside.length + 2]], left: [[ahead ? TRIM : PAINT, [a[3], ...backwards(low)]], ...(ahead ? [] : [[PAINT, [over[6], ...backwards(high)]]])],
  };
}
// Such a line so far inside of itself, and so high above it, with round corners
function into({ n, ahead, plain, turns: [own] }, wide, high, r) {
  const all = [mirror(plain[1]), ...plain, mirror(plain.at(-2))];
  const ring = plain.map((p, i) => { const [a, b] = [sub(p, all[i]), sub(all[i + 2], p)].map((w) => unit(cross(ahead ? n : n.map((v) => -v), w))), m = unit(add(a, b)); return add(add(p, m, wide / Math.max(0.5, dot(m, a))), n, high); });
  return { ring: ring.flatMap((p, i) => (own.includes(i) ? round(ring[i - 1], p, ring[i + 1], r) : [p])), turns: [own[0] + 2, own[1] + 6] };
}
// Two such lines side by side, from corner to corner: at every place of one of them also the place of the other
function pairs(a, at, b, bt) {
  const ends = (list, t) => [0, ...t, list.length - 1], [p, q] = [ends(a, at), ends(b, bt)];
  return [0, 1, 2].flatMap((k) => {
    const [x, y] = [a.slice(p[k], p[k + 1] + 1), b.slice(q[k], q[k + 1] + 1)].map((list) => { const far = [0]; for (let i = 1; i < list.length; i++) far.push(far[i - 1] + Math.hypot(...sub(list[i], list[i - 1]))); return { list, far: far.map((v) => v / far.at(-1)) }; });
    const spot = ({ list, far }, t) => { const i = Math.max(1, far.findIndex((v) => v >= t - 1e-9)); return mix3(list[i - 1], list[i], Math.min(1, (t - far[i - 1]) / (far[i] - far[i - 1]))); };
    return [...x.far, ...y.far].sort((v, w) => v - w).filter((v, i, all) => (k ? v > 1e-9 : true) && (!i || v - all[i - 1] > 0.012 || v === 1) && !(v < 1 && 1 - v < 0.012) && (v < 1 || i === all.length - 1)).map((t) => [spot(x, t), spot(y, t)]);
  });
}
const EDGED = { hex: 0x0b0c0d, kind: K.vinyl };
// The glass of both, and what is black behind its edge, from outside and from inside. The rubber in front of it is drawn below
export function screens({ ribbon, rows, foot, top, high, low, body, black, glass }, gum) {
  for (const [upper, lower] of [[top, foot], [high, low]]) {
    const own = outline(ribbon, rows, upper, lower), { ahead, outer, turns, left, wide, band } = own, put = (list, mat, [p, ...rest]) => list.add(mat, [p, ...(ahead ? rest : backwards(rest))]);
    for (const [mat, pts] of left) put(body, mat, pts);
    body.meet();
    const { ring: pane, turns: [first, second] } = into(own, wide, -DEEP, 0.009), under = into(own, wide - 0.001, -DEEP - 0.0008, 0.009).ring, seen = into(own, band, -DEEP - 0.0008, 0.006).ring, inner = into(own, band, -DEEP - 0.0014, 0.006);
    for (let i = 1; i < under.length; i++) put(black, EDGED, [under[i - 1], under[i], seen[i], seen[i - 1]]);
    pairs(inner.ring, inner.turns, outer.map((p) => add(p, body.way(p), -LINING)), turns[1]).forEach(([p, q], i, all) => { if (i) put(black, gum, [all[i - 1][0], p, q, all[i - 1][1]]); });
    // Strips from the upper edge to the lower one: what lies above each other belongs together
    const above = pane.slice(0, first + 3), below = backwards(pane.slice(second - 2)), share = (list, i) => (list[i] ? list[i][2] / list.at(-1)[2] : Infinity);
    for (let i = 0, j = 0; i < above.length - 1 || j < below.length - 1;) { const up = share(above, i + 1) <= share(below, j + 1); put(glass, GLASS, [above[i], up ? above[i + 1] : below[j + 1], below[j]]); if (up) i++; else j++; }
    put(glass, GLASS, pane.slice(first + 2, second - 1));
  }
}

const BLACK = { hex: 0x17181a, kind: K.vinyl }, LINE = { hex: 0x62605b, kind: K.vinyl }, SEAM = { hex: 0x7b7d80, kind: K.vinyl }, PAD = { hex: 0x232427, kind: K.vinyl }, ROD = { hex: 0x6f6e6b, kind: K.vinyl };
// Across the rubber: the share of its width, and how high. It is round and stands a little above the paint
const LIP = [[0, 0], [0.09, 0.0011], [0.3, 0.0016], [0.6, 0.0009], [0.85, -0.0021], [1, -DEEP]];

export function roofOf({ out, rows, skin: { above }, BONE }, ribbon) {
  const twin = new Twin(out, BONE.body), pen = out.part(BONE.body), at = (x) => ribbon.findIndex((r) => r[0] <= x);
  out.dim = () => 0;
  for (const [upper, lower, far] of [[at(EDGE), at(0.9), 4], [at(BACK), at(MARKS.low), 4]]) {
    const own = outline(ribbon, rows, upper, lower), { outer, turns, n, wide } = own, flat = into(own, wide, 0, 0.009);
    loft(twin, BLACK, pairs(outer, turns[1], flat.ring, flat.turns).map(([p, q]) => LIP.map(([t, h]) => add(mix3(p, q, t), n, h))), { closed: false, out: n });
    // Only along the edge of the roof a thin light line lies on it. It ends before the corners
    moulding(twin, LINE, outer.slice(0, far + 1).map((p, i) => ({ o: p, up: unit(sub(p, flat.ring[i])), out: n })), [[-0.004, 0.0004], [-0.0034, 0.002], [-0.0019, 0.0025], [-0.0005, 0.0016], [0, -0.0003]], { ends: [0, 0.002] });
  }
  // Between the two doors a light seam lies on the edge of the roof, at the end of their gap
  const seam = rows[at(-0.24)].slice(3), half = 0.0026;
  loft(twin, SEAM, seam.map((p, i) => { const q = unit(cross([1, 0, 0], sub(seam[Math.min(i + 1, 3)], seam[Math.max(i - 1, 0)]))), n = q[1] < 0 ? q.map((v) => -v) : q; return [[-half, -0.001], [-half * 0.7, 0.0008], [half * 0.7, 0.0008], [half, -0.001]].map(([d, h]) => add(add(p, [1, 0, 0], d), n, h)); }), { closed: false, out: [0, 0.6, 0.8] });
  // The aerial stands on the front of the roof, on the right side only, and leans back and to the middle of the car. Its foot is a long drop of black plastic: low in front, and highest where the rod comes out
  const root = [0.148, 1.349, 0.4355], tip = [-0.593, 1.7995, 0.1435], way = unit(sub(tip, root)), pad = [[0.2, 0.002, 0.0008], [0.197, 0.0065, 0.0024], [0.189, 0.0105, 0.0044], [0.177, 0.014, 0.0072], [0.164, 0.0168, 0.0108], [0.152, 0.018, 0.0142], [0.142, 0.0172, 0.0152], [0.1355, 0.0138, 0.0128], [0.1322, 0.009, 0.0074], [0.131, 0.004, 0.0015]];
  loft(pen, PAD, pad.map(([x, w, h]) => Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI, z = root[2] + Math.cos(a) * w; return [x, above(x, z) - 0.0015 + (h + 0.0015) * Math.sin(a) ** 0.7, z]; })), { closed: false, out: UP });
  const bow = (t) => add(add(mix3(root, tip, t), UP, 0.02 * Math.sin(t * Math.PI)), [1, 0, 0], 0.012 * Math.sin(t * Math.PI)), end = unit(sub(bow(1), bow(0.97)));
  bar(pen, ROD, [-0.008, 0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.89, 0.985].map((t) => (t < 0 ? add(root, way, -0.006) : bow(t))), 0.002, { n: 6 });
  turned(pen, PAD, add(tip, end, -0.0145), end, [[0, 0.0018], [0.0006, 0.0027], [0.009, 0.0027], [0.0098, 0.0019], [0.0106, 0.0032], [0.0128, 0.0041], [0.0152, 0.0036], [0.0168, 0.0016]], 8, 1);
}
