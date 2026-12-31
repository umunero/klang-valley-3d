// The back of the Proton Saga of 1990 on the page that shows one car: the boot lid with its round edge, the tail lamps, the field for the number plate between them, and the bumper. Only that page loads this.
// Measured in four photos of one restored car, see docs/handover/saga.md. Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { CHROME, DEEP, K, KNOWN, MATT, PAINT, PLATE, SHADED, add, at, backwards, clamp01, cross, dot, mix, mix3, sub, unit } from './carshapes.js';
import { LACQUER } from './cabinpaint.js';
import { around, edged, strip } from './sagabumper.js';
import { AHEAD, Pair, RIGHT, Twin, UP, bar, flat, loft, panel, pebble, plane, rect, turned } from './shaping.js';
import { MARKS, PILLAR_FOOT, ROOF } from './sagatop.js';

const RED = { hex: 0xf4061e, kind: K.tail }, CLEAR = { hex: 0xf2f4f5, kind: K.clear }, AMBER = { hex: 0xff7a04, kind: K.right, twin: { hex: 0xff7a04, kind: K.left } };
const INNER = { hex: 0xffffff, kind: LACQUER, tint: 1, shady: true }; // the painted side of the lid that looks down
const SOOT = { hex: 0x17181a, kind: K.vinyl }, COVER = { hex: 0xd8d3cb, kind: K.vinyl }; // the lamps of the plate
const FIELD = { ...PLATE, hex: 0x3a3f46 }, MATTE = { hex: 0xffffff, kind: K.vinyl, tint: 1 }; // paint without its shine, where little light gets to

// ---------- the shape of the body ----------

const crease = (x, v) => [x, v - 0.032 * x]; // a place on one of the lines along which the side of the city's car is folded
// The rear edge of the boot lid is round, and below it the lid is bent outwards a little. Rows of the body as in carshapes.js: in the middle of the car, at the side of the lid, and where the wing goes over into the side of the car
const LID = [
  [-1.963, 0.9955, -1.944, 0.9905, -1.905, 0.9625], [-1.9785, 0.9948, -1.9595, 0.9898, -1.915, 0.9622], [-1.9895, 0.9918, -1.9705, 0.9868, -1.92, 0.958], [-1.9965, 0.9855, -1.9775, 0.9805, -1.9205, 0.95], [-2.0037, 0.9712, -1.9845, 0.9665, ...crease(-1.919, 0.875)],
  [-2.014, 0.9405, -1.9945, 0.937, -1.9155, 0.913], [-2.023, 0.907, -2.003, 0.905, ...crease(-1.9093, 0.818)], [-2.0297, 0.874, -2.0093, 0.873, -1.9065, 0.8605], [-2.0342, 0.8423, -2.0134, 0.8423, -1.905, 0.8423],
];
// Below it only the edge of the wing belongs to the body, down along the lamp. All else is drawn here
const EDGE = [crease(-1.905, 0.778), [-1.9042, 0.8275], crease(-1.8929, 0.718), [-1.877, 0.71], crease(-1.8744, 0.638), [-1.868, 0.672]];
const FOLD = -1.7, SHUT = LID.at(-1)[0];
export const RIBBON = [...KNOWN.saga.ribbon.filter((r) => r[0] > ROOF[0][0]).map((r) => (r[3] === 0.6 ? [...r.slice(0, 3), 0.5895, ...r.slice(4)] : r)), ...ROOF, ...[PILLAR_FOOT, ...KNOWN.saga.ribbon.filter((r) => r[0] < -1 && r[0] >= FOLD).map((r) => (r[0] === KNOWN.saga.rows.low ? [MARKS.low, 0.9991, ...r.slice(2)] : r))].sort((a, b) => b[0] - a[0]), ...LID.map(([x0, y0, x1, y1, xs, ys]) => [x0, y0, x1, y1, 0.622, 0.9, xs, ys, 0]), ...EDGE.map(([x, y], i) => [SHUT - 0.001 * (i + 1), y, SHUT, y, 0.655, 0.97, x, y, 0])];
export const OPENS = { ...KNOWN.saga.opens, lid: [KNOWN.saga.opens.lid[0], [SHUT]] };
// The lower edge of the wing, from its corner behind the bumper to the arch of the wheel
export const REST = [-1.305, 0.6015], HEM = [[-1.865, 0.6568], [-1.8585, 0.6385], [-1.849, 0.628], [-1.8354, 0.6247], [-1.7654, 0.6192], [-1.61, 0.6131], [-1.39, 0.6047]];
const rowAt = (x) => RIBBON.findIndex((r) => r[0] <= x), FIRST = rowAt(FOLD), LOWEST = rowAt(SHUT);
// What the body leaves out: the corner of the wing, which gets more pieces, see corner(), and all below the lid
export const isOpen = (r, c) => r > LOWEST || (r > FIRST && c > 3);
// Between the rubber of the rear window and the boot lid no paint is seen, only a dark gap
export const isGap = (r, c) => r === rowAt(-1.492) && c < 3;
// The dark lines around the lid. Its lower edge has none: there is a real gap
export const lidLines = ({ rows, rim, front, begin }) => { const high = rowAt(-1.492); return [rim.slice(front, begin + 1), rows[front], rows[high].slice(0, 4), rows.slice(high, LOWEST + 1).map((r) => r[3])]; };

// The corner of the wing beside the lid: seen from above it is nearly flat behind, then it turns within a few centimetres. tight: how far the line goes into the corner
const ACROSS = 9, LEANS = [[0.842, 0.28], [0.86, 0.34], [0.879, 0.46], [0.92, 0.5], [0.962, 0.51]]; // at a height: so much the side comes in for every metre it goes up
export function corner(rows) {
  const bend = (a, c, b, tight) => {
    const fine = Array.from({ length: 121 }, (_, i) => { const t = i / 120, [p, q, r] = [(1 - t) ** 2, 2 * tight * t * (1 - t), t * t], all = p + q + r; return a.map((v, k) => (v * p + c[k] * q + b[k] * r) / all); });
    // Its places lie closer where it turns
    const far = [0], total = Math.hypot(...sub(b, a));
    for (let i = 1; i < 121; i++) { const [p, q, r] = [fine[i - 1], fine[i], fine[Math.min(120, i + 1)]], turn = i < 120 ? Math.acos(Math.min(1, dot(unit(sub(q, p)), unit(sub(r, q))))) : 0; far.push(far[i - 1] + turn + (0.9 * Math.hypot(...sub(q, p))) / total); }
    return Array.from({ length: ACROSS + 1 }, (_, k) => { const want = (k / ACROSS) * far[120], i = Math.max(1, far.findIndex((v) => v >= want - 1e-9)); return k === ACROSS ? b : k ? mix3(fine[i - 1], fine[i], (want - far[i - 1]) / (far[i] - far[i - 1])) : a; });
  };
  return rows.slice(FIRST, LOWEST + 1).map((r, i) => {
    // The first row goes on from the body in front of it, so its places lie on the lines of that
    if (!i) return Array.from({ length: ACROSS + 1 }, (_, k) => { const t = k / (ACROSS / 3), c = Math.min(2, Math.floor(t)); return k % 3 ? mix3(r[3 + c], r[4 + c], t - c) : r[3 + t]; });
    const [a, b] = [r[3], r[6]], deep = (i - 1) / (LOWEST - FIRST - 1);
    // It ends in the plane of the side, which leans in: ended upright, there would be a groove between both, a dark streak in the paint
    const x = mix(a[0], b[0], mix(0.1, 0.06, deep)), y = mix(a[1], b[1], 0.2);
    return bend(a, [x, y, b[2] - at(LEANS, b[1]) * (y - b[1]) - 0.05 * (b[0] - x)], b, mix(1.5, 3.6, Math.sqrt(deep)));
  });
}

// ---------- the bumper ----------

// From the middle of the car around the corner to the wheel: [x, z of its face, how much it looks behind there and how much aside, x, z where its upper side goes in below the body, how high its upper edge is, and that end]
const BOW = [
  [-2.1186, 0, 1, 0, -2.026, 0, 0.6658, 0.6702], [-2.1164, 0.2, 1, 0.02, -2.025, 0.2, 0.6656, 0.67], [-2.1073, 0.449, 1, 0.05, -2.019, 0.449, 0.665, 0.6694], [-2.1, 0.578, 0.995, 0.09, -2.012, 0.572, 0.6642, 0.6688], [-2.0945, 0.6405, 0.98, 0.19, -2.007, 0.625, 0.6635, 0.6682],
  [-2.0893, 0.675, 0.93, 0.36, -2.001, 0.653, 0.6632, 0.6678], [-2.081, 0.7025, 0.81, 0.58, -1.993, 0.673, 0.6635, 0.6684], [-2.0665, 0.7245, 0.6, 0.8, -1.98, 0.689, 0.6635, 0.6684], [-2.0465, 0.7382, 0.38, 0.92, -1.965, 0.6995, 0.6635, 0.6682], [-2.0165, 0.7485, 0.24, 0.97, -1.945, 0.7075, 0.663, 0.6676],
  [-1.951, 0.7615, 0.14, 0.99, -1.92, 0.7185, 0.661, 0.6654], [-1.893, 0.7672, 0.08, 1, -1.886, 0.7225, 0.658, 0.6616], [-1.8832, 0.7678, 0.08, 1, -1.878, 0.7245, 0.6515, 0.6545], [-1.8815, 0.768, 0.08, 1, -1.876, 0.7265, 0.6385, 0.6405], [-1.8765, 0.7683, 0.08, 1, -1.871, 0.729, 0.6245, 0.626],
  [-1.8652, 0.769, 0.07, 1, -1.861, 0.7315, 0.6145, 0.6155], [-1.8497, 0.77, 0.06, 1, -1.848, 0.734, 0.6119, 0.613], [-1.7643, 0.7738, 0.04, 1, -1.764, 0.7415, 0.6107, 0.612], [-1.6868, 0.7768, 0.02, 1, -1.687, 0.748, 0.6076, 0.609], [-1.6094, 0.7783, 0, 1, -1.609, 0.7535, 0.6048, 0.6062],
  [-1.532, 0.7785, 0, 1, -1.532, 0.7585, 0.6005, 0.6025], [-1.4546, 0.7785, 0, 1, -1.455, 0.7625, 0.5966, 0.599], [-1.3772, 0.7782, 0, 1, -1.377, 0.7655, 0.5942, 0.597], [-1.306, 0.778, 0, 1, -1.304, 0.768, 0.5935, 0.596],
];
const LAST = BOW.length - 1, TURNED = 9, STEP = 11, JOINT = 0.675, { wheel } = KNOWN.saga.bumpers[1]; // TURNED: from here on it goes along the side of the car. STEP: here its upper edge goes down, behind the lamp. JOINT: so far from the middle its corner begins
// The same line further in: so far at the back of the car, and so far at its side. The corner keeps its form
const inward = (back, aside) => BOW.map(([x, z]) => [x + back * clamp01((-1.37 - x) / 0.7), z * (1 - aside / 0.77)]);
// A level of it: [x, z] at each place of BOW, and how high it is in the middle, at the corner and at the wheel
const level = (line, [y0, y1, y2]) => (j) => { const [x, z] = line[j], y = j < TURNED ? mix(y0, y1, j / TURNED) : mix(y1, y2, clamp01((BOW[j][0] + 2.02) / 0.65)); return j === LAST || x > wheel(y) ? [wheel(y2), y2, line[LAST][1]] : [x, y, z]; };
const lip = (down, back) => (j) => { const [x, z, behind, aside, , tz, y] = BOW[j], h = y - down, b = j > TURNED ? Math.min(back, z - tz - 0.001) : back; return j === LAST ? [wheel(h), h, z - b] : [x + b * behind, h, z - b * aside]; }; // near the wheel there is less room for it
const FOOT = level(inward(0.0888, 0.02), [0.4842, 0.4815, 0.4244]);
// The lowest edge ends in a round corner before the wheel
const PLAIN = level(inward(0.1444, 0.0677), [0.3946, 0.3866, 0.3107]), ROUND = [[-1.4992, 0.3297], [-1.4695, 0.3253], [wheel(0.3525), 0.3525]];
const lowest = (j) => { const p = PLAIN(j), t = (j - LAST + 3) / 3, by = [(1 - t) ** 2, 2 * t * (1 - t), t * t]; return t < 0 ? p : [...[0, 1].map((k) => ROUND.reduce((n, q, i) => n + q[k] * by[i], 0)), p[2]]; };
const LEVELS = [
  lowest, level(inward(0.1, 0.0305), [0.4805, 0.4775, 0.4205]), FOOT, level(inward(0.0012, 0.0008), [0.5835, 0.5805, 0.5455]),
  lip(0.0405, 0), lip(0.0165, 0), lip(0.0108, 0.0011), lip(0.0061, 0.004), lip(0.0024, 0.0085), lip(0.0003, 0.0145),
];
// The bumper as carshapes.js wants it, see bumpersOf() there. The step right below its fold is black
export const BACK = { end: -1, wheel, black: FOOT, hollow: true, bend: BOW.map(([x, z, behind, aside, tx, tz, , top]) => [x, z, behind, tx, tz, 0, top, aside, 2]), levels: [...LEVELS, 0.667].map((h) => [h, 0, 0, 2]) };
// The strip of rubber on it: at which z, or beside the car at which x, its middle is how high, and how high the strip itself is
const STRIP = [[0, 0.6028, 0.041], [0.449, 0.6027, 0.0405], [0.6405, 0.602, 0.039], [0.7245, 0.5995, 0.0385], [0.7485, 0.5955, 0.0385]], BESIDE = [[-2.0165, 0.5955, 0.0385], [-1.8765, 0.5872, 0.0395], [-1.6868, 0.578, 0.0395], [-1.532, 0.5705, 0.04], [-1.372, 0.5627, 0.0405]];
const stripAt = (x, z, k) => at((x > -2.0165 ? BESIDE : STRIP).map((p) => [p[0], p[k]]), x > -2.0165 ? x : Math.abs(z));

function bumper({ out, twin, BONE, paint, dark }) {
  out.dim = () => 0;
  const rows = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 12, 16, 18, 20].map((j) => { const [x, z, behind, aside] = BOW[j], n = unit([-behind, aside, 0]); return [x + n[0] * 0.017, z + n[1] * 0.017, stripAt(x, z, 1)]; });
  around(out.part(BONE.body), [...rows, [-1.362, 0.7955, 0.5627]], ([x, , z]) => strip(stripAt(x, z, 2), 0.0108, -0.02).map(([v, h]) => [v, h - 0.0085]), -1, JOINT, { of: edged, ring: 0.0018, wide: 0.0034, lean: 0.9 });
  // Above the strip one sees where its corner is joined to the middle: a narrow upright gap
  const joint = LEVELS.slice(3).map((l) => { const [a, b] = [l(4), l(5)]; return mix3(a, b, (JOINT - a[2]) / (b[2] - a[2])); }), way = unit([-0.95, 0, 0.27]), side = unit(cross(UP, way));
  dark(DEEP, joint.map((p) => [-0.0011, 0.0011].map((w) => add(add(p, side, w), way, 0.0008))), joint.map(() => 0.86), { out: way });
  // Where its upper edge turns in, below the body, it looks into the dark gap and not at the sky
  const place = (l) => (j) => { const [, , behind, aside] = BOW[j], p = l(j); return [p[0] - 0.0003 * behind, p[1] + 0.0005, p[2] + 0.0003 * aside]; }, ends = (j) => { const [, , , , tx, tz, y] = BOW[j]; return [tx, y + 0.0005, tz]; }, all = Array.from({ length: LAST }, (_, j) => j);
  dark(MATTE, [...LEVELS.slice(-3).map(place), (j) => mix3(place(LEVELS.at(-1))(j), ends(j), 0.4), ends].map((l) => all.map(l)), [0.3, 0.5, 0.75, 0.92, 1], { out: UP });
  // Its lowest edge is rolled in and catches the light
  out.dim = paint;
  bar(twin, PAINT, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 17, 20, LAST].map(LEVELS[0]), 0.0018, { n: 5 });
}

// ---------- lines seen from above ----------

// All of the back goes the same way: with a slight bow to the corner, around it, and along the side. x0: where it is in the middle of the car. end: [x, z] where it ends at the side, slope: how much wider the car gets on the way there.
// r: how round the corner is. stops: at which z behind it gets a place. Gives places [x, z, and which way is outwards].
const BOWED = 0.019, WIDE = 0.655, bowed = (x0, z) => x0 + BOWED * (z / WIDE) ** 3;
function round(x0, end, slope, r, stops, { turn = 7, side = 3 } = {}) {
  const lean = (3 * BOWED * 0.7 ** 2) / WIDE ** 3, x = (bowed(x0, 0.7) + lean * (end[1] - end[0] * slope - 0.7)) / (1 - lean * slope), tip = [x, end[1] + (x - end[0]) * slope, 0];
  const a = unit([-lean, -1, 0]), b = unit([1, slope, 0]), half = Math.acos(dot(a, b)) / 2, from = add(tip, a, r / Math.tan(half)), to = add(tip, b, r / Math.tan(half)), o = add(tip, unit(add(a, b)), r / Math.sin(half));
  const u = unit(sub(from, o)), v = unit(sub(to, o)), all = Math.acos(dot(u, v)), w = unit([-slope, 1, 0]);
  return [
    ...stops.map((z) => [bowed(x0, z), z, ...unit([-1, (3 * BOWED * z * z) / WIDE ** 3, 0]).slice(0, 2)]),
    ...Array.from({ length: turn + 1 }, (_, i) => { const t = i / turn, n = unit(add(u.map((p) => p * Math.sin((1 - t) * all)), v, Math.sin(t * all))); return [...add(o, n, r).slice(0, 2), n[0], n[1]]; }),
    ...Array.from({ length: side }, (_, i) => [mix(to[0], end[0], (i + 1) / side), mix(to[1], end[1], (i + 1) / side), w[0], w[1]]),
  ];
}
const placed = ([x, z, nx, nz], y, h = 0) => [x + nx * h, y, z + nz * h];

// ---------- the lamps ----------

// Clear glass goes to the third stop, red to the seventh, then comes amber
const STOPS = [0.3331, 0.37, 0.406, 0.46, 0.52, 0.58, 0.631, 0.668], WHITE = 2, REDS = 6, HIGH = 0.127;
const LOW_LINE = round(-2.048, [-1.8825, 0.7514], 0.1445, 0.027, STOPS), HIGH_LINE = round(-2.0385, [-1.917, 0.7236], 0.17, 0.021, STOPS), ENDS = LOW_LINE.length - 1, end = (i) => Math.max(0, i - (ENDS - 3)) / 3;
const BELOW = LOW_LINE.map((p, i) => placed(p, mix(0.7058, 0.7054, end(i)))), ABOVE = HIGH_LINE.map((p, i) => placed(p, mix(0.833, 0.8287, end(i))));
// How far each place is from the inner end, along the glass
const FAR = BELOW.reduce((list, p, i) => [...list, i ? list[i - 1] + Math.hypot(...sub(mix3(p, ABOVE[i], 0.5), mix3(BELOW[i - 1], ABOVE[i - 1], 0.5))) : 0], []), LONG = FAR[ENDS];

function lamps({ out, LOOSE }) {
  const ways = BELOW.map((p, i) => { const [a, b] = [Math.max(0, i - 1), Math.min(ENDS, i + 1)], w = unit(cross(sub(ABOVE[i], p), sub(mix3(BELOW[b], ABOVE[b], 0.5), mix3(BELOW[a], ABOVE[a], 0.5)))); return w[0] * LOW_LINE[i][2] + w[2] * LOW_LINE[i][3] < 0 ? w.map((v) => -v) : w; });
  // A place on the glass: so far along, so high, and so far out
  const on = (s, v, h) => { const i = Math.max(1, Math.min(ENDS, FAR.findIndex((f) => f >= s - 1e-9))), t = (s - FAR[i - 1]) / (FAR[i] - FAR[i - 1]), k = v / HIGH; return add(mix3(mix3(BELOW[i - 1], ABOVE[i - 1], k), mix3(BELOW[i], ABOVE[i], k), t), unit(mix3(ways[i - 1], ways[i], t)), h); };
  const glassAt = (s) => (s < FAR[WHITE] ? CLEAR : s < FAR[REDS] ? RED : AMBER), stops = (d) => FAR.map((s, i) => (i === 0 ? d : i === ENDS ? LONG - d : s));
  // Its outline, so far in from the edge: along the foot, back along the head, and down at the inner end, where the corners are round
  const outline = (d) => { const r = Math.max(0, 0.006 - d * 0.42), c = r * 0.293, row = stops(d); row[0] += r; return [...row.map((s) => [s, d]), ...backwards(row).map((s) => [s, HIGH - d]), [d + c, HIGH - d - c], [d, HIGH - d - r], [d, d + r], [d + c, d + c]]; };
  const pen = new Pair(out, LOOSE.tailLamps), before = out.dim;
  // The shader finds out where a dot lies: how far along, 4 more, and how high, see TAIL_TOP
  const draw = (rings, more) => { const list = rings.flatMap((r) => r.map(([s]) => 4 + Math.max(0, s))); let k = 0; out.dim = () => list[k++]; loft(pen, RED, rings.map((r) => r.map((p) => on(...p))), { ...more, across: (r, i) => rings[r][i][1] }); };
  // The rim in the colour of its glass, a groove, and the edge of the field in the middle
  const rings = [[0, -0.0175], [0, -0.0014], [0.0008, -0.0003], [0.002, 0], [0.0088, 0], [0.0097, -0.0007], [0.0112, -0.001], [0.0124, -0.0005], [0.0132, 0.0002]].map(([d, h]) => outline(d).map(([s, v]) => [s, v + (h < -0.01 ? 0.0045 * clamp01((v - HIGH + 0.006) / 0.006) : 0), h])); // above it rises to the front: one sees that when the lid is open
  const colour = rings[0].map(([s], i, all) => glassAt((s + all[(i + 1) % all.length][0]) / 2));
  draw(rings, { of: (_, i) => colour[i] });
  draw([0.0132, 0.045, 0.082, HIGH - 0.0132].map((v) => stops(0.0132).map((s) => [s, v, 0.0002])), { closed: false, out: [-0.9, 0, 0.4], of: (_, i) => glassAt((FAR[i] + FAR[i + 1]) / 2) });
  out.dim = before;
}

// What one sees through this glass, in the middle of LAMP_TOP in sagalamps.js. at_: how far a dot is from the inner end along the glass, and from the lower edge. All places in it are measured in three photos that were laid flat.
// The glass has small ribs inside, 4.6 mm wide, and each of them is a lens with its own small picture of what lies behind it: so nothing there is soft, and a border comes in pieces. Behind the glass are three chambers with their walls, that is a real depth.
const say = (v) => v.toFixed(4);
export const TAIL_TOP = /* glsl */ `
uniform float uBack; // 1 while the car goes backwards
vec3 tailInside(vec3 p, vec3 d, vec3 n, vec2 at_, float c, float s, vec3 tone) {
  const float WHITE = ${say(FAR[WHITE])}, REDS = ${say(FAR[REDS])}, LONG = ${say(LONG)}, HIGH = ${say(HIGH)}, RIB = 0.0046, RIM = 0.0105;
  bool white = at_.x < WHITE, amber = at_.x > REDS;
  float side = sign(p.z), dots = fwidth(at_.y), thin_ = max(dots * 0.6, 0.0003);
  vec3 along_ = vec3(n.z, 0.0, -n.x) * side / max(length(n.xz), 0.1);
  vec4 far_ = vec4(at_, LONG - at_.x, HIGH - at_.y);
  float edge_ = min(min(far_.x, far_.y), min(far_.z, far_.w));
  vec3 out_ = edge_ == far_.y ? vec3(0.0, -1.0, 0.0) : edge_ == far_.w ? vec3(0.0, 1.0, 0.0) : edge_ == far_.x ? -along_ : along_;
  // The light that falls on it, as on a wall. Light of all colours comes together in it: the blue of the sky is hardly seen
  float sunny = max(dot(vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c), toSun), 0.0) * sunLeft;
  vec3 day = lampDay(n, sunny);
  day = mix(vec3(dot(day, vec3(0.3, 0.5, 0.2))), day, 0.4);
  coat = 0.7;
  // The rim is solid and dark, and round: above it looks at the sky, below at the road
  vec3 bead = normalize(n + out_ * (0.9 - edge_ / 0.0062)), rim = tone * day * (white ? 0.15 : 0.1) + (white ? 0.09 : 0.022) * lampLight(reflect(d, bead), c, s);
  // On its upper side, below the lid, fine ribs go across, and the light from behind comes through
  float up_ = smoothstep(HIGH + 0.0002, HIGH + 0.0006, at_.y), fine_ = 1.0 - smoothstep(0.35, 0.9, fwidth(at_.x) / 0.0026);
  rim *= mix(1.0, (white ? 0.85 : 1.25) * (1.0 + 0.3 * fine_ * sin(at_.x * 2416.6) + 0.35 * sin(at_.x * 61.0 + 1.3) * sin(at_.x * 23.0)), up_);
  // Where a line of sight goes on behind the glass, and the rib that it goes through
  vec2 go = vec2(dot(d, along_), d.y) / max(-dot(d, n), 0.3), cell = at_ / RIB, seen = 1.0 - smoothstep(vec2(0.4), vec2(1.0), fwidth(cell)), k = (fract(cell) * 2.0 - 1.0) * seen;
  vec2 mid_ = at_ + k * 0.0055;
  float from = white ? RIM : amber ? REDS : WHITE, to = white ? WHITE : amber ? LONG - RIM : REDS, deep = white ? 0.0135 : 0.02;
  vec2 o = mid_ + go * deep;
  float room = min(min(o.x - from, to - o.x), min(o.y, HIGH - o.y) - RIM), inside_ = smoothstep(-0.001 - thin_, 0.001 + thin_, room);
  // The ribs: level ones all over, upright ones that cross them stand out in the white part and at the corner of the car
  float cross_ = white ? 1.0 : 0.35 + 0.65 * smoothstep(0.342, 0.35, at_.x) * smoothstep(0.392, 0.384, at_.x), lines = (1.0 + 0.28 * k.y - 0.5 * smoothstep(0.6, 1.0, abs(k.y)) * seen.y) * (1.0 + cross_ * (0.16 * k.x - 0.34 * smoothstep(0.6, 1.0, abs(k.x)) * seen.x));
  lines *= 1.0 + 0.1 * (seen.y + cross_ * seen.x);
  float spot = 0.0, halo = 0.0, all_ = 1.0;
  vec3 field = tone * day, fire = burn;
  if (white) {
    // A silver wall with a wide round hole for the bulb, cut off by the red part. In the hole it is dark, but for the glass of the bulb
    vec2 q = o - vec2(0.061, 0.07), b = mid_ + go * 0.03 - vec2(0.053, 0.07);
    float hole = smoothstep(0.038 + thin_, 0.037 - thin_, length(q)), bulb = length(b * vec2(1.0, 0.8));
    field *= vec3(0.23, 0.245, 0.275) * mix(1.0, 0.03 + 0.24 * smoothstep(0.009, 0.007, bulb) - 0.1 * smoothstep(0.0025, 0.0015, abs(bulb - 0.0115)), hole);
    field *= 1.0 - 0.6 * smoothstep(0.0024 + thin_, 0.0016, min(length(o - vec2(0.02, 0.0195)), length(o - vec2(0.02, 0.1075)))); // two small screws
    fire = vec3(0.7, 0.66, 0.58) * uBack;
    halo = exp(-dot(q, q) / 0.0016);
    spot = exp(-dot(b, b) / 0.00008);
  } else if (!amber) {
    // Below, towards the middle of the car, lies a reflector: prisms in rows that lean, darker than the rest, and its bulb does not shine through it
    float box = min(min(at_.x - 0.0785, 0.1838 - at_.x), 0.0455 - at_.y), back_ = smoothstep(-thin_, thin_, box), row = (at_.y - (at_.x - 0.0785) * 0.17) / 0.0088, far = 1.0 - smoothstep(0.2, 0.6, fwidth(row));
    float prism = abs(fract(at_.x / 0.0052 + 0.5 * floor(row)) - 0.5) * 2.0;
    lines = mix(lines, 0.74 * (1.0 + (0.42 * (fract(row) - 0.5) + 0.24 * (prism - 0.5)) * far), back_);
    lines *= 1.0 + (0.3 + 0.9 * exp(-pow((at_.x - 0.18) / 0.028, 2.0))) * smoothstep(thin_ + 0.0014, thin_, abs(box)) * step(0.0445, at_.y); // its upper border catches the light, most of all beside the bulb
    // An upright edge in the middle, dark and beside it light
    float half_ = at_.x - 0.1858;
    lines *= 1.0 - 0.45 * smoothstep(0.0008 + thin_, 0.0008 - thin_, abs(half_)) + 0.25 * smoothstep(0.0008 + thin_, 0.0008 - thin_, abs(half_ - 0.0019));
    field = tone * day * 0.125 + vec3(0.02, 0.011, 0.026) * day * smoothstep(0.0, 0.11, at_.y); // over the red lies a haze: light that its surface throws back, more of it above
    vec2 q = o - vec2(0.2, 0.074);
    halo = exp(-dot(q, q) / 0.0028);
    spot = exp(-dot(q, q) / 0.00012);
    all_ = 1.0 - 0.85 * back_;
    vec2 corner = vec2(half_, at_.y - 0.043); // around the corner of the prisms it is lighter
    field *= 1.0 + 0.55 * exp(-dot(corner, corner) / 0.0007) * (1.0 - 0.6 * back_);
    fire = vec3(1.0, 0.045, 0.02) * (vCar.z * 0.42 + vCar.x * 1.7); // by day as well one has to see that the lights are on
  } else {
    // Deep in it a bulb, and above that its dark holder
    vec3 to_ = vec3(-1.957, 0.768, 0.668 * side) - p - along_ * (mid_.x - at_.x) - vec3(0.0, mid_.y - at_.y, 0.0);
    to_ -= d * dot(to_, d);
    vec2 q = vec2(dot(to_, along_), to_.y), h = abs(q + vec2(0.0, 0.019)) - vec2(0.014, 0.01);
    field *= 0.33 * (1.0 - 0.28 * smoothstep(0.002, -0.002, max(h.x, h.y)));
    // The mirror behind the bulb throws the light of the day together: a yellow spot, with no lamp on
    vec2 low_ = q - vec2(0.0, 0.0115);
    float warm = exp(-dot(low_, low_) / 0.0004);
    field = field * (1.0 + 0.5 * warm) + vec3(0.0, 0.16, 0.0) * day.g * warm;
    fire = burn * vec3(0.62, 0.42, 0.4);
    halo = exp(-dot(q, q) / 0.0026);
    spot = exp(-dot(q, q) / 0.00016);
  }
  field *= mix(0.55, 1.0, inside_) * lines;
  // Between the colours a line that catches the light, and beside it, deeper, two dark posts that hold the glass
  float seam = min(abs(at_.x - WHITE), abs(at_.x - REDS)), post = at_.x + go.x * 0.015;
  field *= 1.0 + (white ? 0.0 : 0.45) * smoothstep(0.001 + thin_ * 2.0, 0.0006, seam);
  field *= 1.0 - 0.75 * smoothstep(0.0021 + thin_, 0.0021 - thin_, min(abs(post - WHITE - 0.0024), abs(post - REDS + 0.0045))) * smoothstep(0.0062 + thin_, 0.0062 - thin_, min(abs(at_.y - 0.042), abs(at_.y - 0.091)));
  field += fire * (0.6 + 0.7 * halo + 1.6 * spot) * all_ * lines * mix(0.6, 1.0, inside_);
  // The groove between the rim and the field
  float groove = smoothstep(thin_, -thin_, abs(edge_ - 0.0102) - 0.002);
  coat *= (1.0 - 0.85 * groove) * mix(0.6, 1.0, smoothstep(0.0098, 0.0112, edge_));
  return mix(rim + fire * 0.12, field, smoothstep(0.0104 - thin_, 0.0104 + thin_, edge_)) * (1.0 - 0.86 * groove);
}
`;

// ---------- all of the back ----------

export function tail({ out, rows, side, BONE, LOOSE, paint }) {
  const twin = new Twin(out, BONE.body), wing = corner(rows);
  // A skin where little light gets to. shades: how little, for each of its rings or for each place of them
  const dark = (mat, rings, shades, more) => { const list = rings.flatMap((r, i) => r.map((_, j) => (Array.isArray(shades[i]) ? shades[i][j] : shades[i]))); let k = 0; out.dim = () => list[k++]; loft(twin, mat, rings, { closed: false, ...more }); };
  bumper({ out, twin, BONE, paint, dark });
  lamps({ out, LOOSE });

  // The panel below the lamps: a flat roll of sheet metal from the corner of one wing to that of the other
  const SHEET = round(-2.0432, [-1.8785, 0.7468], 0.145, 0.029, [0, 0.1, 0.2, 0.2967, 0.3245, 0.4, 0.48, 0.56, 0.62, 0.66]), S = SHEET.length - 1;
  const roll = (list) => list.map(([y, h]) => SHEET.map((p, i) => add(placed(p, y, h), AHEAD, (0.7058 - y) * 0.235 * (Math.max(0, i - (S - 3)) / 3)))); // its front end goes along the edge of the wing
  out.dim = paint;
  loft(twin, PAINT, roll([[0.7048, -0.0022], [0.7036, -0.0006], [0.7005, 0], [0.692, 0.0007], [0.683, 0.0006], [0.6757, 0.0002], [0.6742, -0.0006], [0.6735, -0.002]]), { closed: false, out: [-0.8, 0, 0.6] });
  dark(DEEP, roll([[0.6735, -0.002], [0.6728, -0.014]]), [0.8, 0.95], { out: [0, -1, 0] });
  dark(DEEP, roll([[0.6732, -0.0135], [0.655, -0.0185]]).map((r) => r.slice(0, 6)), [0.95, 1], { out: [-0.8, 0, 0.6] }); // behind the gap to the bumper, between the lamps
  dark(DEEP, roll([[0.7048, -0.0022], [0.7044, -0.018]]).map((r) => r.slice(4)), [0.8, 0.95], { out: UP });

  // Black behind the lamps: from the gap below the lid down to the bumper
  const back = (x0, foot, slope, y, h) => round(x0, foot, slope, 0.026, [0.3245, 0.42, 0.52, 0.622], { turn: 4, side: 2 }).map((p) => placed(p, y, h)), UPPER = [-2.0385, [-1.86, 0.7333], 0.17], LOWER = [-2.048, [-1.85, 0.7561], 0.1445], BASE = [-2.0432, [-1.85, 0.7509], 0.145];
  // At its inner end it goes in behind the edge of the field for the plate: one does not look past it into the boot
  const behind = [back(...UPPER, 0.8335, -0.0185), back(...UPPER, 0.833, -0.0165), back(...UPPER, 0.83, -0.0165), back(...LOWER, 0.71, -0.0165), back(...BASE, 0.672, -0.017), back(...BASE, 0.655, -0.0185)];
  dark(DEEP, behind, [0.9, 0.95, 0.96, 0.96, 0.96, 1], { out: [-0.8, 0.3, 0.6] });
  dark(DEEP, behind.slice(1).map((r) => [add(r[0], [0.016, 0, 0.0002]), r[0]]), [0.95, 0.96, 0.96, 0.96, 1], { out: [0, 0, -1] });
  // Between the glass and the edge of the body lies a bead of rubber, seen when the lid is open
  dark(SOOT, [[-2.0118, 0.3185], [-2.0142, 0.33], [-2.0147, 0.38], [-2.014, 0.46], [-2.0136, 0.53], [-2.0132, 0.59], [-2.0134, 0.6215]].map(([x, z]) => [[0.004, 0.8385], [-0.0012, 0.8412], [-0.0038, 0.8414], [-0.0062, 0.8402], [-0.0078, 0.8372]].map(([d, y]) => [x + d, y, z])), [0.5, 0.4, 0.4, 0.4, 0.4, 0.4, 0.5], { out: [-0.3, 1, 0] });
  // The edges of the wing are bent in: below the lid, along the lamp, and above the bumper on to the wheel. Behind the last part it is black as well
  const under = wing.at(-1), inside = (list) => list.map((p, i) => { const [a, b] = [list[Math.max(0, i - 1)], list[Math.min(list.length - 1, i + 1)]], n = unit(cross(UP, sub(b, a))), s = n[0] * -0.8 + n[2] * 0.6 < 0 ? 1 : -1; return add(p, [n[0] * s, 0, n[2] * s], 0.011); });
  dark(DEEP, [under, inside(under)], [0.6, 0.95], { out: [0, -1, 0] });
  const fold = (y, h) => round(-2.0385, [-1.9195, 0.7232], 0.17, 0.021, [0.6285, 0.668], { turn: 6, side: 2 }).map((p) => placed(p, y, h));
  dark(SHADED, [fold(0.8418, -0.0045), fold(0.8395, -0.003), fold(0.832, -0.003)], [0.75, 0.5, 0.62], { out: [-0.8, 0, 0.6] });
  const down = [...rows.slice(LOWEST).map((r) => r[6]), ...HEM.map(side), side(REST)];
  dark(DEEP, [down, down.map((p) => add(p, [0.002, 0.001, -0.013]))], [0.6, 0.95], { out: [-0.4, -0.7, -0.1] });
  const over = BOW.slice(STEP + 3).map(([, , , , tx, tz, , top]) => [tx, top, tz + 0.002]);
  dark(DEEP, [over.map((p) => add(p, UP, 0.035)), over.map((p) => add(p, UP, -0.006))], [0.9, 1], { out: RIGHT });

  // ---- the field for the number plate ----

  // It lies deeper than the lamps. Its walls are paint in the shade, with a round edge that catches the light. t: from below to above
  const LINES = [[[-1.9983, 0.2967], [-2.0284, 0.3225]], [[-2.0071, 0.3005], [-2.0204, 0.3228]]], [Y0, Y1] = [0.7048, 0.8366], R = 0.0036;
  const walls = [0, 0.3, 0.6, 0.86, 0.95, 1].map((t) => {
    const [[ix, iz], [ox, oz]] = [0, 1].map((k) => [0, 1].map((c) => mix(LINES[0][k][c], LINES[1][k][c], t))), w = unit([ox - ix, oz - iz, 0]), from = Math.atan2(-w[0], w[1]) + Math.PI, y = mix(Y0, Y1, t); // from: the way the wall looks, then the edge turns to the side of the lamp
    const o = [ox + R, oz - R * 0.4], turn = [0, 0.25, 0.5, 0.75, 1].map((k) => { const a = mix(from, Math.PI / 2, k); return [o[0] + Math.cos(a) * R, y, o[1] + Math.sin(a) * R]; });
    return { wall: [[ix, y, iz], mix3([ix, y, iz], turn[0], 0.5), turn[0]], edge: [...turn, add(turn.at(-1), AHEAD, 0.014)] };
  });
  dark(MATTE, walls.map((w) => w.wall), [[0.42, 0.3, 0.12], [0.36, 0.26, 0.1], [0.4, 0.28, 0.12], [0.6, 0.45, 0.24], [0.8, 0.7, 0.5], [0.95, 0.9, 0.8]], { out: [-0.7, 0, -0.7] });
  out.dim = paint;
  loft(twin, PAINT, walls.map((w) => w.edge), { closed: false, out: [-1, 0, 0.3] });
  // Its roof below the lid, and above that the gap
  const across = [0, 0.1, 0.2, 0.3], front = (z, y, h) => [bowed(-2.0227, z) + h, y, z];
  // Both belong to the lid: when that is open one sees the painted edge of the body there, see sagaboot.js
  const roofed = [0.86, 0.68, 0.75, 0.85]; let one = 0;
  out.dim = () => roofed[Math.floor(one++ / across.length)];
  loft(new Twin(out, BONE.lid), INNER, [across.map((z) => [-2.0071, 0.8323, z]), across.map((z) => front(z, 0.8358, 0.002)), across.map((z) => front(z, 0.8372, 0.0035)), across.map((z) => front(z, 0.8425, 0.004))], { closed: false, out: [-0.6, -0.5, 0] });
  // Below, the panel goes in to the foot of the plate: a ledge that looks at the sky
  const foot = [[-1.9975, 0], [-1.9975, 0.1], [-1.9975, 0.2], [-1.9975, 0.2967], [-2.0265, 0.3225], [-2.0265, 0.342]];
  out.dim = paint;
  loft(twin, PAINT, [foot.map(([x, z]) => [x, 0.7046, z]), foot.map(([, z]) => [bowed(-2.0432, z) + 0.0022, 0.7048, z])], { closed: false, out: UP });
  // Two lamps stand on it and light the plate: a base of rubber, a clear cover with a ribbed window, and a screw at each end
  const lamp = plane([-2.0225, 0.7046, 0.1178], RIGHT, AHEAD), end = (r, d) => panel(-0.0445 + d, 0.0445 - d, -0.0152 + d, 0.0149 - d, r, { n: 4 });
  out.dim = () => 0.25;
  pebble(twin, SOOT, lamp, end(0.0065, -0.0008), [[0, 0], [0, 0.0112], [0.0008, 0.0126], [0.0022, 0.0126]], { lid: false }); // from behind one sees only this
  pebble(twin, COVER, lamp, end(0.005, 0.0012), [[0, 0.0118], [0.0006, 0.013], [0.002, 0.0136]]);
  for (let i = 0; i < 30; i++) { const u = -0.0285 + i * 0.0019; out.dim = () => (i % 2 ? 0.05 : 0.4); flat(twin, COVER, lamp, 0.0138, rect(u, u + 0.0019, -0.0042, 0.0095)); }
  for (const u of [-0.0345, 0.0345]) { out.dim = () => 0.1; turned(twin, CHROME, lamp(u, -0.001, 0.0135), UP, [[0, 0.0036], [0.0008, 0.0034], [0.0012, 0.0026], [0.0012, 0]], 12, 0); out.dim = () => 0.95; for (const [a, b] of [[0.0021, 0.0005], [0.0005, 0.0021]]) flat(twin, DEEP, lamp, 0.0149, rect(u - a, u + a, -0.001 - b, -0.001 + b)); }
  // The plate itself, blank, from wall to wall
  out.dim = null;
  out.part(BONE.body).look(FIELD, [[-1.998, 0.7046, -0.2967], [-1.998, 0.7046, 0.2967], [-2.0071, 0.8326, 0.3006], [-2.0071, 0.8326, -0.3006]], [-1, 0, 0]);

  // The lock of the lid
  const [a, b] = [rows[LOWEST - 2][0], rows[LOWEST - 1][0]], lock = plane(mix3(a, b, (a[1] - 0.8975) / (a[1] - b[1])), RIGHT, sub(a, b)), lid = out.part(BONE.lid);
  turned(lid, CHROME, lock(0, 0, -0.003), lock.out, [[0, 0.0135], [0.0045, 0.0135], [0.0062, 0.0125], [0.0068, 0.0105], [0.006, 0.0092], [0.006, 0]], 24, 0);
  flat(lid, MATT, lock, 0.0033, rect(-0.0008, 0.0008, -0.005, 0.005));
}
