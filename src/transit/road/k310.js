// A boxy bus of Rapid KL, seen on line 753 to UiTM Puncak Alam: a Scania K310IB, 12 m, with a number plate of Johor. Who made its body, and how Rapid KL got it, was not found.
// All of it is folded from flat sheets, with a broad slanted red edge around the roof. Measured on one very sharp photo from above that shows the front, the whole right side and the
// whole roof: a camera was laid over it with 12 m as the length, so all other sizes come from there and from no source. Guessed because no photo shows it: the left side (the right one
// with two doors; only the glass of the front door is seen through the windscreen), the rear, the inside behind the dark windows. The end of the place on the display is cut off on the photo.

import { K } from '../../life/carshapes.js';
import {
  HEAD, LEFT, METAL, RED_LED, RIGHT, RUBBER, STOP, TAIL, arch, cockpit, dark, doors, hatched, inside, lamp, line, matt, paint, plate, room, route, tinted, wheels,
} from './fittings.js';
import { word } from './letters.js';
import { Skin, at, rect, round, stroke } from './skin.js';

const FRONT = 3.16, REAR = -2.76, R = 0.521, HALF = 1.27; // the axles, the wheels and half the width
const SKIRT = 0.767, SILL = 1.74, TOP = 2.78, BAND = 2.832, ROOF = 3.16; // the top of the blue skirt, the lower and the upper edge of the windows, where the red begins to lean, the edge of the roof

const WHITE = paint(0xdcdfe3), BLUE = paint(0x042b90), RED = paint(0xb21708), EDGE = paint(0xbd2c20), INK = matt(0xeeefef), GLINT = paint(0xbd3c40), LIT = paint(0xe02622);
const BLACK = dark(0x14181b), GAP = matt(0x1a1c1f), SEAM = matt(0x8e9398), RIB = matt(0xb4b9be), SOFT = matt(0xc4c8cb), FOLD = matt(0x860f08), JOINT = matt(0x9a150c), DEEP = matt(0x071a5c), PRINT = matt(0x8d96aa);
const CHROME = { hex: 0xd3d8db, kind: K.metal }, LENS = { hex: 0xffffff, kind: K.head }, BOWL = { hex: 0xa19c8c, kind: K.head }, STEEL = matt(0x91877b), IRON = matt(0x5f574d), SHADE = matt(0x1b1a18);
const CLEAR = tinted(0x141b1f, 0.26), DOOR = tinted(0x12181c, 0.42), SMOKE = tinted(0x2a363c, 0.5);

// ---------- the body ----------

// The two folds of the front on the right side, from the lower edge of the bumper up to the roof, each place [x, y, z]: between the flat middle and the corner, and between the corner and the side.
const INNER = [[5.975, 0.46, 0.995], [6, 0.522, 1.005], [6, 0.73, 1.003], [5.967, 0.745, 0.981], [5.963, 1.543, 0.97], [5.915, 2.743, 0.989], [5.915, 2.82, 0.989], [5.886, 2.861, 0.9805], [5.672, 3.163, 0.918]];
const OUTER = [[5.642, 0.414, 1.27], [5.65, 0.64, 1.27], [5.65, 0.743, 1.27], [5.65, 0.745, 1.27], [5.65, 1.555, 1.27], [5.65, TOP, 1.27], [5.645, BAND, 1.27], [5.637, 2.871, 1.234], [5.57, ROOF, 0.97]];
const SHEETS = [BLUE, BLUE, BLUE, WHITE, BLACK, RED, RED, RED]; // what lies between two heights
// The rear end of the side, from the skirt up to the roof. The rear is flat, with hardly any corner.
const TAILS = [[-5.965, 0.42, HALF], [-5.902, TOP, HALF], [-5.9, BAND, HALF], [-5.907, 2.871, 1.234], [-5.96, ROOF, 0.97]];
const RIDGE = [[0, 3.205], [0.2, 3.1995], [0.42, 3.1885], [0.68, 3.1755], [0.97, ROOF]], ridge = (z) => at(RIDGE, Math.abs(z)); // how high the roof is, from the middle to the side

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const halfway = (a, b) => unit(a.map((v, i) => v + b[i]));
const facing = (pts) => pts.reduce((n, a, i) => { const b = pts[(i + 1) % pts.length]; return [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; }, [0, 0, 0]);
const flip = ([x, y, z]) => [x, y, -z];

// The skin as folded sheets: the edges of Skin are round, these are sharp. Every sheet is a piece of its own, everything else works as in Skin.
function hull(lod) {
  const near = !lod, base = [];
  const add = (ring, mat) => {
    const reach = (k) => [Math.min(...ring.map(({ p }) => p[k])), Math.max(...ring.map(({ p }) => p[k]))];
    base.push({ ring, to: unit(facing(ring.map(({ p }) => p))), mat, cell: base.length, box: [...reach(0), ...reach(1), ...reach(2)] });
  };
  // pts: its corners on the right side of the bus, out: which way it looks, ns: the same for each corner where it is bent. The left side is the mirror image; a sheet across the middle (once) is there as a whole.
  const sheet = (mat, pts, out, { ns = null, once = false } = {}) => {
    for (const s of once ? [1] : [1, -1]) {
      const ring = pts.map(([x, y, z], i) => ({ p: [x, y, z * s], n: ns && [ns[i][0], ns[i][1], ns[i][2] * s] }));
      let to = unit(facing(ring.map(({ p }) => p))), turned = 0;
      if (dot(to, [out[0], out[1], out[2] * s]) < 0) { ring.reverse(); to = to.map((v) => -v); turned = 1; }
      for (const c of ring) c.n ??= to;
      // One that is a little twisted is cut in two, from its first to its third corner on both sides of the bus, but looks the same way everywhere.
      if (ring.length !== 4 || Math.abs(dot(to, sub(ring[1].p, ring[0].p))) < 3e-4) add(ring, mat);
      else for (const k of [1, 2]) add([ring[turned], ring[turned + k], ring[(turned + k + 1) % 4]], mat);
    }
  };
  // The curve of the roof along the front and the rear, once across.
  const zs = near ? [0.905, 0.68, 0.42, 0.2] : [0.42], ahead = (z) => [INNER[8][0] - (ridge(z) - INNER[8][1]) * 0.7085, ridge(z), z], behind = (z) => [-6, ridge(z), z];
  const curve = (place) => [...zs.map((z) => flip(place(z))), place(0), ...[...zs].reverse().map(place)];

  // The front: the middle, both corners, and near by a narrow bend between corner and side.
  const side = [0, 0, 1], corner = unit([0.71, 0, 0.7]), lean = unit([0, HALF - 0.97, ROOF - BAND]), tilt = unit([INNER[8][1] - INNER[6][1], INNER[6][0] - INNER[8][0], 0]), slope = unit([0.605, 0.552, 0.573]);
  const [fore, turn, edge] = [halfway([1, 0, 0], tilt), halfway(corner, slope), halfway(side, lean)]; // where the red is bent: upright below, leaning above
  const bend = near ? 0.028 : 0, on = OUTER.map((p, i) => { const d = unit(sub(INNER[i], p)); return i === 8 ? p : p.map((v, k) => v + d[k] * bend); }), by = OUTER.map((p, i) => (i === 8 ? p : [p[0] - bend, p[1], p[2]]));
  const rows = near ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 2, 4, 5, 6, 8];
  for (let k = 1; k < rows.length; k++) {
    const [i, j] = [rows[k - 1], rows[k]], mat = SHEETS[near ? i : j - 1], red = i > 5, ledge = near && i === 2, low = near && j === 6, high = near && j === 7;
    const bent = (a, b, c) => (low ? { ns: [a, a, b, b] } : high ? { ns: [b, b, c, c] } : {}); // the first two corners lie below
    sheet(mat, [INNER[i], flip(INNER[i]), flip(INNER[j]), ...(j === 8 ? curve(ahead) : []), INNER[j]], [1, 0.5, 0], { once: true, ...bent([1, 0, 0], fore, tilt) });
    sheet(mat, ledge ? [INNER[2], on[2], INNER[3]] : [INNER[i], on[i], on[j], INNER[j]], [0.7, red || ledge ? 0.5 : 0, 0.7], bent(corner, turn, slope));
    if (!near || ledge) continue;
    const [a, b] = red ? [slope, lean] : [corner, side];
    sheet(mat, [on[i], by[i], by[j], on[j]].slice(0, j === 8 ? 3 : 4), [0.4, red ? 0.6 : 0, 0.9], { ns: low ? [a, b, edge, turn] : high ? [turn, edge, b, a] : [a, b, j === 8 ? halfway(a, b) : b, a] });
  }

  // The sides: four upright sheets, divided over the wheels and between them, and the red edge above them. The skirt hangs lowest beside the wheels.
  const MID = -1.3, row = (k, i) => [TAILS[k], ...[REAR, MID, FRONT].map((x) => [x, TAILS[k][1], TAILS[k][2]]), by[i]], sill = row(1, 5);
  const foot = [TAILS[0], [REAR, 0.3, HALF], [REAR, 0.262, HALF], [MID, 0.305, HALF], [MID, 0.305, HALF], [FRONT, 0.255, HALF], [FRONT, 0.325, HALF], by[0]];
  for (let i = 0; i < 4; i++) sheet(WHITE, [foot[i * 2], foot[i * 2 + 1], ...(i < 3 ? [] : near ? [by[1], by[2], by[4]] : [by[2], by[4]]), sill[i + 1], sill[i]], side);
  const edges = near ? [[1, 5], [2, 6], [3, 7], [4, 8]] : [[1, 5], [2, 6], [4, 8]];
  for (let k = 1; k < edges.length; k++) {
    const low = row(...edges[k - 1]), high = k === edges.length - 1 ? [TAILS[4], OUTER[8]] : row(...edges[k]), [a, b] = k === 1 ? [side, edge] : [edge, lean];
    sheet(RED, [...low, ...[...high].reverse()], [0, 0.3, 1], near && k < 3 ? { ns: [...low.map(() => a), ...high.map(() => b)] } : {});
  }
  // The rear.
  const levels = [TAILS[0], ...edges.map(([k]) => TAILS[k])], end = (y) => [-6, y, 0.92];
  for (let k = 1; k < levels.length; k++) {
    const [a, b] = [levels[k - 1], levels[k]], top = k === levels.length - 1, mat = k === 1 ? WHITE : RED, y = top ? ridge(0.92) : b[1];
    sheet(mat, [a, end(a[1]), end(y), b], [-1, 0, 0.1]);
    sheet(mat, [end(a[1]), flip(end(a[1])), flip(end(y)), ...(top ? curve(behind) : []), end(y)], [-1, 0, 0], { once: true });
  }

  // The roof: nearly flat, a little higher in the middle. Its edge is bent and looks lighter.
  const steps = [0, ...[...zs].reverse()], up = (pts) => ({ ns: pts.map(([, , z]) => unit([0, 1, z * 0.055])) });
  steps.forEach((z, i) => {
    const next = steps[i + 1], pts = next === undefined ? [behind(z), ahead(z), INNER[8], OUTER[8], TAILS[4], end(ridge(0.92))] : [behind(z), ahead(z), ahead(next), behind(next)];
    sheet(near && next === undefined ? EDGE : RED, pts, [0, 1, 0], up(pts));
  });

  const back = inside(0x23262a);
  return Object.assign(Object.create(Skin.prototype), { lod, mat: WHITE, base, faces: [...base], inner: near ? base.map((f) => ({ ...f, mat: f.mat === BLACK ? back : WHITE })) : [], laid: [] });
}

// ---------- the bus ----------

// The upper edge of the blue at the rear, and the lower edge of the windows there: [x, y].
const RISE = [[-3.18, 1.11], [-3.23, 1.21], [-3.4, 1.46], [-3.56, 1.66], [-3.72, 1.8], [-3.92, 1.9], [-4.25, 1.995], [-4.58, 2.065], [-5.07, 2.08], [-6.2, 2.05]];
const STEP = [[-3.55, SILL], [-3.98, 1.95], [-4.37, 2.04], [-4.59, 2.08], [-4.78, 2.1], [-6.2, 2.06]];
const HIGH = 2.68, LOW = 1.8;
const BOXES = [[REAR - 0.75, REAR + 0.75, 0.62], [FRONT - 0.715, FRONT + 0.715, 0.52]]; // the wheels need room from here to there, down to this z
const DOORS = [{ from: 4.6, to: 5.622, leaves: [[4.72, 5.0], [5.235, 5.585]] }, { from: -1.76, to: -0.72, leaves: [[-1.65, -1.36], [-1.12, -0.83]] }];
const pane = (a, b, low = LOW, high = HIGH) => rect(a, b, low, high, 0.03, 1);
const PANES = [[[-5.68, 2.12], [-4.58, 2.13], [-4.58, HIGH], [-5.68, HIGH]], [[-4.43, 2.1], [-4.1, 2.02], [-3.54, LOW], [-3.54, HIGH], [-4.43, HIGH]], pane(-3.4, -1.8), pane(-0.64, 0.865), pane(1.08, 2.43), pane(2.57, 4.45)];
const both = (f) => { f(1); f(-1); };
const UP = [0, 1, 0], coat = (pen, mat, pts, out) => pen.look(mat, pts, out, pts.map((p) => [9, p[1]])); // a painted piece beside the skin
const lift = (p, n, d) => p.map((v, k) => v + n[k] * d);

// The name in plain letters, wider than on the newer buses: where each letter begins, how wide it is, both as shares of the height of a capital letter, and its width in letters.js.
const LETTERS = [['r', 0, 0.55, 3], ['a', 0.73, 0.88, 4], ['p', 1.69, 0.9, 4], ['i', 2.74, 0.27, 0], ['d', 3.21, 0.87, 4], ['K', 4.34, 0.96, 5], ['L', 5.41, 0.8, 4]];
// at: the middle of the line it stands on, on the 'top' [x, z]. wide: how wide all of it is, 1 as on the front.
function name(skin, where, [a, b], high, { bold = 0.2, wide = 1, ink = null, map = (rings) => rings } = {}) {
  const way = where === 'left' || where === 'front' ? -1 : 1, red = matt(0xb81c16), blue = matt(0x14308c);
  for (const [ch, from, own, units] of LETTERS) {
    const fat = ch < 'a' ? bold + 0.03 : bold, start = (from - 3.1) * high * wide, narrow = units ? ((own * wide - fat) * 8) / (units * (1 - fat)) : 1, at = where === 'top' ? [a, b + start] : [a + way * start, b];
    let rings = word(where, ch, at, high, { bold: fat, slant: 0.25, narrow });
    // The bows of r and p and the arms of K begin inside the stem: what stands out to its left is cut off.
    if ('rpK'.includes(ch)) rings = rings.map((ring) => clip(ring, ([x, y]) => (where === 'top' ? y - at[1] - 0.25 * (x - at[0]) : (x - at[0]) * way - 0.25 * (y - at[1])))).filter((ring) => ring.length > 2);
    skin.lay(where, map(rings), ink ?? (ch < 'a' ? blue : red));
  }
}
// The part of a flat ring where far() is not below 0.
const clip = (ring, far) => ring.flatMap((p, i) => {
  const q = ring[(i + 1) % ring.length], a = far(p), b = far(q), cut = [p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)];
  return a >= 0 ? (b < 0 ? [p, cut] : [p]) : b > 0 ? [cut] : [];
});
// What lies on the slanted red edge is less high from the side than it is.
const leant = (y) => (rings) => rings.map((ring) => ring.map(([x, v]) => [x, y + (v - y) * 0.735]));

function bus(pen, lod) {
  const near = !lod, out = near ? 0.008 : 0.02, skin = hull(lod);

  // White, a blue skirt that takes the whole side at the rear, one black band of windows. They end where the front corner begins to bend.
  const end = near ? 5.622 : 5.65;
  for (const where of ['left', 'right']) {
    skin.cut(where, [[-6.2, 0.2], [end, 0.2], [end, 0.744], [2.49, 0.752], [2.49, SKIRT], [-3.18, SKIRT], ...RISE], BLUE);
    skin.cut(where, [[4.565, SILL], [5.571, SILL], [5.571, 1.557], [end, 1.555], [end, TOP], [-6.2, TOP], ...[...STEP].reverse()], BLACK);
  }
  skin.cut('rear', rect(-1.3, 1.3, 0.2, 2.052), BLUE);
  skin.cut('rear', rect(-1.3, 1.3, 2.058, TOP), BLACK);
  // The white field on the red edge near the rear.
  for (const where of ['left', 'right']) skin.cut(where, [[-5.04, 3.158], [-3.6, 3.158], [-3.077, 2.836], [-4.466, 2.836]], WHITE);

  if (near) {
    // The windscreen is one flat pane. The corner windows: on the side of the driver black below and above, on the side of the door clear.
    skin.cut('front', [[0.965, 1.617], [0.5, 1.585], [0, 1.57], [-0.5, 1.572], [-0.89, 1.585], [-0.89, 2.4], [0.977, 2.4]], CLEAR);
    skin.cut('front', [[0.98, 1.771], [1.22, 1.765], [1.207, 2.442], [0.992, 2.442]], CLEAR);
    skin.cut('front', [[-0.935, 1.59], [-1.25, 1.61], [-1.25, 2.7], [-0.935, 2.66]], CLEAR);
    for (const where of ['left', 'right']) skin.cut(where, PANES, SMOKE);
    skin.cut('right', [pane(-1.66, -0.76), rect(4.79, 5.51, 1.79, 2.485, 0.05, 2)], SMOKE);
    skin.cut('rear', rect(-0.85, 0.85, 2.16, 2.66, 0.05, 2), SMOKE);
  }
  doors(skin, 'left', near ? DOORS : DOORS.map((d, i) => ({ ...d, to: i ? d.to : end })), { low: 0.42, high: 2.72, glass: [0.58, 2.64], pane: near ? DOOR : null });
  // The openings for the wheels: near by a little larger, their edges lie behind the lips.
  for (const [x, wide, high] of near ? [[3.215, 0.63, 1.167], [-2.768, 0.672, 1.19]] : [[3.212, 0.575, 1.125], [-2.77, 0.597, 1.147]]) skin.cut('sides', arch(x, R, { up: high - 2 * R, wide: wide - R, low: 0.2, steps: [12, 8, 6][lod] }), near ? null : GAP);

  front(skin, pen, lod, out);
  for (const where of ['left', 'right']) sideways(skin, where, lod, out);
  rear(skin, lod, out);
  if (lod < 2) {
    // The roof: the large white name that is read from behind, and the joints of its sheets.
    name(skin, 'top', [-5.595, -0.028], 0.325, { bold: 0.25, wide: 0.89, ink: INK });
    both((s) => line(skin, 'top', [[-5.98, s * 0.9], [5.6, s * 0.9]], near ? 0.01 : 0.03, FOLD));
  }
  if (near) for (const x of [-0.46, -1.72]) line(skin, 'top', [[x, -0.9], [x, 0.9]], 0.008, FOLD);
  skin.draw(pen, { lining: near ? inside(0xdfe3e4) : null });

  onRoof(pen, lod);
  // The underside leaves room for the wheels.
  const [[a, b, u], [c, d, v]] = BOXES, below = (...pts) => pen.look(GAP, pts.map(([x, z]) => [x, 0.47, z]), [0, -1, 0]);
  for (const [from, to, w] of [[-5.96, a, 1.25], [a, b, u], [b, c, 1.25], [c, d, v]]) below([from, -w], [from, w], [to, w], [to, -w]);
  below([d, 1.25], [d, -1.25], [5.63, -1.25], [5.95, -0.98], [5.95, 0.98], [5.63, 1.25]);
  const same = { skin, r: R, tyre: 0.295, half: HALF, cap: hub, low: 0.36 };
  wheels(near ? pen : dusty(pen, SHADE, IRON), lod, { ...same, axles: [[FRONT, true, false]], wide: 1.17, up: 0.125 });
  wheels(near ? pen : dusty(pen, matt(0x9a917f), matt(lod < 2 ? 0x1e1c17 : 0x403b31)), lod, { ...same, axles: [[REAR, false, true]], wide: 1.265, up: 0.16 });
  if (near) lips(pen);
  if (lod < 2) mirrors(pen, near);
  if (near) within(pen);
}

// The wheels: in front a dusty grey disc stands out, with ten small nuts around a dark hole, at the rear one looks into the deep bowl of the rim.
const hub = (out) => ({ band, disc, piece }) => {
  band(RUBBER, 0.66, 0.92, 0.6, 0.86);
  band(matt(out ? 0x8a8278 : 0xc6c1b8), 0.6, 0.86, 0.58, 0.9);
  if (!out) {
    // Light and dark rounds, as the light falls into it.
    [[0xb7ad99, 0.58, 0.9, 0.555, 0.6], [0x857b69, 0.555, 0.6, 0.53, 0.35], [0xb3a995, 0.53, 0.35, 0.51, -0.25], [0x5f5749, 0.51, -0.25, 0.48, -0.92]].forEach(([hex, ...way]) => band(matt(hex), ...way));
    disc(SHADE, 0.48, -0.92);
    return;
  }
  band(SHADE, 0.58, 0.9, 0.53, 0.3);
  band(IRON, 0.53, 0.3, 0.485, 1);
  band(STEEL, 0.485, 1, 0.42, 1.14);
  band(STEEL, 0.42, 1.14, 0.24, 1.2);
  band(SHADE, 0.24, 1.2, 0.21, 0.8);
  disc(SHADE, 0.21, 0.8);
  disc(IRON, 0.14, 0.9);
  for (let i = 0; i < 10; i++) {
    const t = ((i + 0.5) / 10) * Math.PI * 2, at = (w, off) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [0.335 + a * w, t + (b * w) / 0.335, off]), low = at(0.036, 1.14), high = at(0.028, 1.42);
    low.forEach((p, k) => piece(k % 2 ? STEEL : IRON, [p, low[(k + 1) % 4], high[(k + 1) % 4], high[k]]));
    piece(SHADE, high);
  }
};

// Further away wheels() gives all of them the same light grey rim and cap. Here they keep their colours: in front a dusty hub in a dark ring, at the rear a light edge around a dark hole.
function dusty(pen, rim, cap) {
  const own = Object.create(pen);
  own.face = (mat, pts, ...rest) => pen.face.call(own, mat.kind !== K.metal ? mat : pts.length > 6 ? rim : cap, pts, ...rest);
  return own;
}

// The lips of the wheel arches stand out from the sides. They are white above and blue below, like the sides.
// Every edge of a ring: the x of its middle, its radius, the height of its top, its z, and how much it looks away from the wheel.
const LIPS = [
  { rings: [[3.22, 0.685, 1.21, 1.2705, 0.5], [3.212, 0.575, 1.125, 1.279, 0.12], [3.212, 0.575, 1.125, 1.22, -0.95]], ends: [0.335, 0.33], blue: [0.747, 0.752], steps: [3, 10, 3] },
  { rings: [[-2.765, 0.75, 1.232, 1.2705, 0.5], [-2.77, 0.597, 1.147, 1.296, 0.12], [-2.77, 0.597, 1.147, 1.22, -0.95]], ends: [0.275, 0.385], blue: [0.767, 1.095], steps: [3, 8, 6] },
];
function lips(pen) {
  // turn: 0 to half a turn over the wheel, less or more: so many metres down on the front or the rear side.
  const spot = ([x, r, top, z, k], turn, s) => {
    const t = Math.min(Math.PI, Math.max(0, turn)), down = turn - t;
    return { p: [x + Math.cos(t) * r, R + Math.sin(t) * (top - R) - Math.abs(down), s * z], n: [Math.cos(t) * k, Math.sin(t) * k, s * Math.sqrt(1 - k * k)] };
  };
  for (const { rings, ends, blue, steps } of LIPS) {
    const cuts = ([, , top]) => { const [a, b] = blue.map((y) => Math.asin((y - R) / (top - R))); return [ends[0] - R, a, Math.PI - b, Math.PI + R - ends[1]]; };
    both((s) => steps.forEach((n, part) => {
      for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) {
        const on = (ring, m) => { const c = cuts(ring); return spot(ring, c[part] + ((c[part + 1] - c[part]) * m) / n, s); };
        const q = [on(rings[j - 1], i), on(rings[j - 1], i + 1), on(rings[j], i + 1), on(rings[j], i)];
        if (s < 0) q.reverse();
        pen.face(j > 1 ? SHADE : part === 1 ? WHITE : BLUE, q.map(({ p }) => p), q.map(({ n: way }) => way), q.map(({ p }) => [9, p[1]]));
      }
    }));
  }
}

// Both mirrors hang on black arms: on the left on two long ones from the edge of the roof, in front of the corner, on the right beside the window of the driver.
function mirrors(pen, near) {
  const shell = dark(0x0e1013), arm = (r, ...points) => { for (let i = 1; i < points.length; i++) pen.tube(RUBBER, points[i - 1], points[i], r, r, near ? 5 : 3); };
  // rows from below: [height, x, z, half the depth, half the width].
  const housing = (rows) => {
    pen.skin(shell, rows.map(([y, x, z, d, w]) => [[1, 0.4], [0.5, 1], [-0.6, 1], [-1, 0.6], [-1, -0.6], [-0.6, -1], [0.5, -1], [1, -0.4]].map(([a, b]) => [x + a * d, y, z + b * w])));
    const [low, high] = [rows[1], rows.at(-2)];
    if (near) pen.look({ hex: 0x5d6970, kind: K.dark }, [[low, -1], [low, 1], [high, 1], [high, -1]].map(([[y, x, z, d, w], s]) => [x - d - 0.004, y, z + s * w * 0.55]), [-1, 0, 0]);
  };
  arm(0.019, [5.86, 2.75, -1.03], [6.06, 2.6, -1.245], [6.09, 2.53, -1.285], [6.1, 2.45, -1.386], [6.1, 2.37, -1.4]);
  if (near) arm(0.021, [5.915, 2.645, -0.887], [5.97, 2.675, -0.976], [6.09, 2.53, -1.275]);
  housing([[2.03, 6.09, -1.365, 0.025, 0.03], [2.06, 6.09, -1.378, 0.04, 0.058], [2.3, 6.1, -1.389, 0.05, 0.09], [2.355, 6.1, -1.379, 0.045, 0.083], [2.395, 6.1, -1.372, 0.03, 0.05]]);
  arm(0.02, [5.6, 1.92, 1.26], [5.6, 1.94, 1.42], [5.6, 2.03, 1.45]);
  if (near) { arm(0.016, [5.6, 1.74, 1.26], [5.6, 1.77, 1.36], [5.6, 1.94, 1.4]); arm(0.026, [5.6, 1.94, 1.415], [5.6, 2.02, 1.49]); }
  housing([[2.012, 5.6, 1.465, 0.04, 0.082], [2.045, 5.6, 1.465, 0.05, 0.092], [2.3, 5.6, 1.475, 0.05, 0.095], [2.335, 5.6, 1.472, 0.038, 0.084]]);
}

// ---------- the front ----------

// A frame of three thin ribs with a small pyramid at every corner, on a white sheet of the front. corners: [z, y].
function moulding(skin, pen, corners) {
  const spots = corners.map(([z, y]) => skin.spot('front', z, y).p), { n } = skin.spot('front', ...corners[0]);
  spots.forEach((p, i) => {
    const q = spots[(i + 1) % 4], d = unit(sub(q, p)), e = cross(n, d), on = (o, a, b, c) => o.map((v, k) => v + d[k] * a + e[k] * b + n[k] * c);
    const bar = (mat, at, wide, c) => coat(pen, mat, [on(p, 0, at - wide / 2, c), on(q, 0, at - wide / 2, c), on(q, 0, at + wide / 2, c), on(p, 0, at + wide / 2, c)], n);
    bar(RIB, 0, 0.052, 0.004);
    for (const at of [-0.018, 0, 0.018]) bar(WHITE, at, 0.011, 0.01);
    const w = 0.034, feet = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => on(p, a, b, 0.011));
    feet.forEach((a, k) => coat(pen, WHITE, [a, feet[(k + 1) % 4], on(p, 0, 0, 0.037)], n));
  });
}

// A round head lamp in a broad chrome ring that stands out. Chrome shows what is around it: the sky above, the road below; and so does the bowl behind the glass, but upside down.
function headLamp(skin, pen, a, b) {
  const { p, n } = skin.spot('front', a, b), u = unit(cross([0, 1, 0], n)), v = cross(n, u), N = 16, turn = (i) => (i / N) * Math.PI * 2;
  const at = (r, h, i) => p.map((c, k) => c + (u[k] * Math.cos(turn(i)) + v[k] * Math.sin(turn(i))) * r + n[k] * h), away = (i, x, y) => u.map((c, k) => (c * Math.cos(turn(i)) + v[k] * Math.sin(turn(i))) * x + n[k] * y);
  // Every ring: radius and height where it begins and ends, which way it looks, its colours above, at the sides and below.
  for (const [r0, h0, r1, h1, x, y, ...tones] of [
    [0.119, 0.004, 0.113, 0.005, 0.3, 0.95, 0x1a1c1f, 0x1a1c1f, 0x1a1c1f],
    [0.114, 0.005, 0.106, 0.032, 0.85, 0.5, 0x8d979f, 0x737b82, 0x1f2225],
    [0.106, 0.032, 0.096, 0.036, 0.1, 0.99, 0xf6f8f9, 0xbfc5c9, 0x26292c],
    [0.096, 0.036, 0.087, 0.016, -0.7, 0.7, 0x131416, 0x131416, 0x17181a],
  ]) {
    for (let i = 0; i < N; i++) {
      const up = Math.sin(turn(i + 0.5)), hex = tones[up > 0.3 ? 0 : up > -0.3 ? 1 : 2];
      pen.face({ hex, kind: hex > 0x700000 ? K.metal : K.trim }, [at(r0, h0, i), at(r0, h0, i + 1), at(r1, h1, i + 1), at(r1, h1, i)], [away(i, x, y), away(i + 1, x, y), away(i + 1, x, y), away(i, x, y)]);
    }
  }
  // The lens. All of it shines by night; by day it is light below and grey above, with a flat bend between.
  const lens = (mat, ...pts) => pen.look(mat, pts, n, pts.map(() => [0.34, 0.6]));
  lens(LENS, ...Array.from({ length: N }, (_, i) => at(0.087, 0.016, i)));
  for (let i = 0; i < 8; i++) lens(BOWL, p.map((c, k) => c + v[k] * 0.022 + n[k] * 0.018), at(0.079, 0.018, i), at(0.079, 0.018, i + 1));
}

// A wiper: a thick foot, a thin arm, the blade. All places are [z, y] on the glass.
function wiper(pen, skin, foot, knee, end, from, to) {
  const on = ([z, y], out) => { const { p, n } = skin.spot('front', z, y); return lift(p, n, out); };
  skin.lay('front', round(...foot, 0.032, 10), RUBBER, { out: 0.02 });
  pen.tube(RUBBER, on(foot, 0.025), on(knee, 0.035), 0.023, 0.013, 5);
  pen.tube(RUBBER, on(knee, 0.035), on(end, 0.03), 0.01, 0.01, 4, false);
  const [a, b] = [on(from, 0.016), on(to, 0.016)], part = (t) => a.map((v, k) => v + (b[k] - v) * t);
  pen.tube(RUBBER, a, b, 0.011, 0.011, 4, false);
  pen.tube(RUBBER, part(0.25), part(0.7), 0.019, 0.019, 4, false);
}

function front(skin, pen, lod, out) {
  const near = !lod;
  // The display behind the glass: a dark field, the number and the place in orange-red.
  if (lod < 2) skin.lay('front', rect(-0.78, 0.42, 2.43, 2.665), dark(0x17191c), { out: near ? 0.003 : 0.01 });
  route(skin, 'front', '753', '', [0.313, 2.49], { high: 0.16, dot: 0.0138 });
  route(skin, 'front', '', 'UITM PUNCAK ALAM', [-0.362, 2.49], { high: 0.16, dot: 0.0097, inks: [RED_LED, 0xff4a1c] });
  name(skin, 'front', [0.0095, 1.117], 0.176, { bold: 0.22 });

  both((s) => {
    if (near) headLamp(skin, pen, s * 0.767, 1.045);
    else lamp(skin, 'front', s * 0.767, 1.045, 0.098, HEAD, { ring: CHROME, n: 6, out: 0.02 * lod });
    if (lod === 2) return;
    // A small orange lamp above each, a round fog lamp in the bumper, a small lamp on the slanted red panel.
    skin.lay('front', round(s * 0.79, 1.328, 0.066, near ? 10 : 6, 0.021), matt(0x2a1c10), { out: near ? 0.004 : out });
    skin.lay('front', round(s * 0.79, 1.328, 0.057, near ? 10 : 6, 0.0145), s > 0 ? RIGHT : LEFT, { out: out + 0.004, uv: 'box' });
    lamp(skin, 'front', s * 0.833, 0.628, 0.052, HEAD, { ring: near ? DEEP : null, n: near ? 10 : 6, out });
    if (near) skin.lay('front', round(s * 0.852, 3.064, 0.034, 10, 0.052), GAP);
    skin.lay('front', round(s * 0.852, 3.064, 0.026, near ? 10 : 6, 0.0425), HEAD, { out, uv: 'box' });
  });
  plate(skin, 'front', 'JMY 8371', [0, 0.63], { high: 0.113, wide: 0.5 });
  if (lod === 2) return;

  // The frame pressed into the slanted red panel.
  line(skin, 'front', [[0.762, 3.128], [0.4, 3.142], [0, 3.151], [-0.4, 3.142], [-0.762, 3.128], [-0.805, 2.862], [0.805, 2.862]], near ? 0.012 : 0.025, FOLD, { closed: true });
  if (!near) return;
  skin.lay('front', rect(-0.285, 0.285, 0.557, 0.7), DEEP, { out: 0.002 });
  both((s) => {
    moulding(skin, pen, [[s * 1.222, 0.89], [s * 1.02, 0.89], [s * 1.02, 1.403], [s * 1.222, 1.403]]);
    line(skin, 'front', [[s * 0.658, 0.525], [s * 0.658, 0.728]], 0.008, DEEP);
  });
  moulding(skin, pen, [[0.916, 0.884], [-0.916, 0.884], [-0.916, 1.405], [0.916, 1.405]]);
  // A long wiper before the driver, a short one along the lower edge of the glass.
  wiper(pen, skin, [0.8, 1.424], [0.578, 1.543], [0.206, 1.725], [0.524, 1.676], [-0.191, 1.817]);
  wiper(pen, skin, [-0.808, 1.45], [-0.361, 1.527], [-0.168, 1.565], [0.373, 1.578], [-0.357, 1.59]);
}

// ---------- the sides ----------

function sideways(skin, where, lod, out) {
  const near = !lod, right = where === 'right';
  if (lod < 2) {
    // Further away the white lips of the wheel arches are only flat stripes.
    if (!near) for (const [x, r, high, to] of [[3.215, 0.63, 1.167, 159], [-2.768, 0.672, 1.19, 115]]) line(skin, where, Array.from({ length: 7 }, (_, i) => { const t = ((21 + ((to - 21) * i) / 6) * Math.PI) / 180; return [x + Math.cos(t) * r, R + Math.sin(t) * (high - R)]; }), 0.115, WHITE, { out: 0.02 });
    name(skin, where, [0.064, 1.31], 0.236, { wide: 0.98 });
    // Small and white on the red: the name in front and at the rear.
    if (near) for (const [x, y, high] of [[5.025, 2.987, 0.082], [-5.335, 2.985, 0.08]]) name(skin, where, [x, y], high, { wide: 0.9, ink: INK, map: leant(y) });
  }
  if (!near) return;

  // Three white signs with text on the red: rings, and bars instead of the letters.
  for (const [x, from, to] of [[-0.836, -0.705, -0.177], [0.012, 0.144, 0.449], [0.595, 0.764, 1.111]]) {
    const at = right ? x : 0.275 - x, [a, b] = right ? [from, to] : [0.275 - to, 0.275 - from];
    for (const [r, mat, high] of [[0.065, INK, 0.004], [0.054, RED, 0.006], [0.026, INK, 0.008]]) skin.lay(where, leant(3.014)([round(at, 3.014, r, r > 0.03 ? 12 : 6)]), mat, { out: high });
    skin.lay(where, rect(a, b, 2.996, 3.026), matt(0xe6c3c0), { out: 0.004 });
  }
  // The joints of the red sheets, not on the white field.
  for (const [y, a, b] of [[3.13, -4.95, -3.56], [2.905, -4.58, -3.18]]) for (const [c, d] of [[-5.9, a], [b, 5.5]]) line(skin, where, [[c, y], [d, y]], 0.006, JOINT, { out: 0.002 });
  for (const x of [4.54, 2.47, 0.87, -0.73, -1.8]) line(skin, where, [[x, 2.905], [x, 3.13]], 0.008, JOINT, { out: 0.002 });

  // Two small lines below the name: a bar for every word. On the left they begin where the name ends.
  const lines = [[-0.33, 0.33, 1.138], [0.37, 0.525, 1.138], [0.556, 0.81, 1.138], [0.238, 0.587, 1.04], [0.625, 0.688, 1.04], [0.72, 0.83, 1.04]];
  for (const [a, b, y] of lines) line(skin, where, [[right ? a : 0.17 - a, y], [right ? b : 0.17 - b, y]], 0.034, PRINT);
  // The white print on the blue behind the front wheel, with three black boxes.
  [[0, 0.62], [0.03, 0.6], [0, 0.58], [0.06, 0.6], [0.01, 0.62]].forEach(([a, b], i) => line(skin, where, [[1.71 + a, 0.742 - i * 0.041], [1.71 + b, 0.742 - i * 0.041]], 0.018, matt(0xc9d2e4)));
  for (const [a, b] of [[1.69, 1.9], [1.945, 2.1], [2.165, 2.35]]) {
    skin.lay(where, rect(a, b, 0.43, 0.545), dark(0x141619));
    for (const y of [0.512, 0.462]) line(skin, where, [[a + 0.035, y], [b - 0.035, y]], 0.034, INK, { out: 0.006 });
  }
  // The thin upright joints in the glass, the seams of the white sheets and of the blue ones at the rear.
  for (const x of right ? [-1.72, -0.7, 0.96, 2.56] : [0.96, 2.56]) line(skin, where, [[x, SILL], [x, TOP]], 0.012, SEAM);
  line(skin, where, [[0.9, SILL], [0.9, 0.835], [2.47, 0.83]], 0.009, SEAM);
  line(skin, where, [[4.565, 1.265], [2.49, 1.268], [2.49, SKIRT]], 0.01, SEAM);
  line(skin, where, [[2.49, SKIRT], [2.49, 0.3]], 0.014, DEEP);
  line(skin, where, [[-3.25, 1.255], [-1.79, 1.255]], 0.009, SEAM);
  line(skin, where, [[-5.6, 1.25], [-3.3, 1.25]], 0.006, matt(0x2f55b4));
  line(skin, where, [[-4.6, 1.25], [-4.6, 0.38]], 0.008, DEEP);
  skin.lay(where, rect(3.53, 3.63, 1.208, 1.254, 0.016, 1), SOFT, { out: 0.006 });
  skin.lay(where, rect(3.535, 3.615, 1.214, 1.246, 0.012, 1), matt(0xc98a35), { out: 0.022 });
  skin.lay(where, round(-1.945, 0.37, 0.035, 8), TAIL, { out: 0.02, uv: 'box' });
  skin.lay(where, round(-1.912, 0.425, 0.018, 6), INK, { out: 0.01 });
  for (const [x, y] of [[-5.15, 0.548], [-4.03, 0.511]]) skin.lay(where, round(x, y, 0.024, 6), matt(0x8f97ae), { out: 0.01 });
  if (!right) return;

  // Only on the right: the emergency door with its handle and its pale green sign, the door of the driver, a small flap.
  line(skin, where, [[-1.78, SILL], [-1.78, 0.795], [-0.74, 0.795], [-0.74, SILL]], 0.01, SEAM);
  skin.lay(where, rect(-1.79, -1.565, 1.562, 1.612, 0.02, 2), GAP, { out: 0.012 });
  skin.lay(where, rect(-1.75, -1.63, 1.577, 1.597), METAL, { out: 0.016 });
  skin.lay(where, rect(-1.39, -0.97, 2.485, 2.66), matt(0x8aaea0));
  line(skin, where, [[4.58, SILL], [4.58, 0.33]], 0.01, matt(0x55595d));
  skin.lay(where, rect(4.63, 4.8, 1.36, 1.48, 0.02, 1), GAP);
  skin.lay(where, rect(4.65, 4.78, 1.42, 1.436), matt(0x5b6166), { out: 0.01 });
  line(skin, where, [[1.744, 0.89], [1.92, 0.89], [1.92, 1.06], [1.744, 1.06], [1.744, 0.89]], 0.007, SOFT);
  skin.lay(where, rect(1.79, 1.815, 0.93, 1.02), GAP);
  skin.lay(where, rect(4.69, 4.845, 0.41, 0.56, 0.02, 1), DEEP);
  skin.lay(where, rect(4.71, 4.83, 0.425, 0.54, 0.02, 1), GAP, { out: 0.005 });
  // The warning of the blind spot at the front corner.
  skin.lay(where, stroke([[5.399, 1.44], [5.335, 1.32], [5.468, 1.32]], 0.013, { closed: true }), matt(0x8f2a29));
  skin.lay(where, round(5.4, 1.36, 0.013, 6), GAP);
  for (const [y, a, b] of [[1.27, 5.35, 5.45], [1.235, 5.33, 5.47], [1.2, 5.35, 5.46], [1.15, 5.32, 5.49], [1.11, 5.34, 5.47], [1.07, 5.36, 5.45]]) line(skin, where, [[a, y], [b, y]], 0.015, PRINT);
}

// ---------- the rear ----------

// Plain, like on the bus of SKS.
function rear(skin, lod, out) {
  const near = !lod;
  both((s) => {
    if (lod < 2) skin.lay('rear', rect(...(s > 0 ? [0.95, 1.14] : [-1.14, -0.95]), 0.78, 1.46, 0.04, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.35, TAIL], [1.19, STOP], [1.03, s > 0 ? RIGHT : LEFT], [0.88, METAL]]) if (lod < 2 || y > 1.1) lamp(skin, 'rear', s * 1.045, y, 0.06, mat, { ring: null, n: near ? 10 : 6, out });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.42, 1.04] : [-1.04, -0.42]), 0.5, 0.64);
  });
  skin.lay('rear', rect(-0.09, 0.09, 2.87, 2.94), STOP, { out: 0.03 });
  plate(skin, 'rear', 'JMY 8371', [0, 0.82], { high: 0.13, wide: 0.52 });
  if (!near) return;
  route(skin, 'rear', '753', '', [0, 2.3], { high: 0.2, dot: 0.025 });
  // The flap of the engine with its slots.
  line(skin, 'rear', [[-0.88, 0.98], [-0.88, 1.75], [0.88, 1.75], [0.88, 0.98], [-0.88, 0.98]], 0.012, DEEP);
  for (let i = 0; i < 5; i++) skin.lay('rear', rect(-0.55, 0.55, 1.12 + i * 0.09, 1.165 + i * 0.09), GAP);
}

// ---------- what stands on the roof ----------

// The long unit: behind a plain hood, in front a hood with six round fans in two rows and black louvres. Its walls lean. And the hatch near the rear.
function onRoof(pen, lod) {
  const near = !lod, wide = 0.515, foot = 0.642, low = 3.238, base = 3.165, seam = 2.308, flat = (mat, pts) => coat(pen, mat, pts, UP);
  const cut = near ? 0.1 : 0; // near by the edges of the hoods are cut off a little, and shine
  for (const [a, b, y] of near ? [[0.17, seam, 3.386], [seam, 4.41, 3.373]] : [[0.17, 4.41, 3.38]]) {
    const back = a < 1, ahead = b > 4, h = (y - low) * cut, e = cut * 0.18, [a0, b0] = [back ? 0.07 : a, ahead ? 4.547 : b], z1 = wide + (foot - wide) * cut;
    // The corners of the top, and those where the walls begin: [behind, in front].
    const top = [a + (back ? e : 0), b - (ahead ? e : 0)], edge = [a - (back ? (a - a0) * cut : 0), b + (ahead ? (b0 - b) * cut : 0)], w = wide - e, v = y - h;
    flat(RED, [[top[0], y, -w], [top[1], y, -w], [top[1], y, w], [top[0], y, w]]);
    both((s) => {
      coat(pen, RED, [[edge[0], v, s * z1], [edge[1], v, s * z1], [b0, low, s * foot], [a0, low, s * foot]], [0, 0.6, s * 0.8]);
      if (near) coat(pen, GLINT, [[top[0], y, s * w], [top[1], y, s * w], [edge[1], v, s * z1], [edge[0], v, s * z1]], [0, 0.9, s * 0.4]);
    });
    for (const [on, i, x0, way] of [[back, 0, a0, [-0.8, 0.6, 0]], [ahead, 1, b0, [0.7, 0.7, 0]]]) {
      if (!on) continue;
      coat(pen, RED, [[edge[i], v, -z1], [edge[i], v, z1], [x0, low, foot], [x0, low, -foot]], way);
      if (near) coat(pen, GLINT, [[top[i], y, -w], [top[i], y, w], [edge[i], v, z1], [edge[i], v, -z1]], way);
    }
  }
  // Its foot. It lies in the shade of the renderer, so its red is lighter.
  const [f0, f1, out] = [0.07, 4.547, near ? 0.02 : 0];
  both((s) => {
    coat(pen, near ? LIT : RED, [[f0 - out, base, s * (foot + out)], [f1 + out, base, s * (foot + out)], [f1, low, s * foot], [f0, low, s * foot]], [0, 0.3, s]);
    const [x, d] = s > 0 ? [f1, out] : [f0, -out];
    coat(pen, near ? LIT : RED, [[x + d, base, -foot - out], [x + d, base, foot + out], [x, low, foot], [x, low, -foot]], [s, 0.3, 0]);
  });
  if (lod === 2) return;

  const y = near ? 3.377 : 3.39, black = matt(0x0f0c0d), slat = matt(0x2f2826);
  if (near) {
    // A rail with clips along both sides. A box of paint gets its own numbers, or its edges would look like dark joints.
    const block = (x0, x1, y0, y1, z0, z1, s) => {
      coat(pen, LIT, [[x0, y1, s * z0], [x1, y1, s * z0], [x1, y1, s * z1], [x0, y1, s * z1]], UP);
      coat(pen, LIT, [[x0, y0, s * z1], [x1, y0, s * z1], [x1, y1, s * z1], [x0, y1, s * z1]], [0, 0, s]);
      both((d) => { const x = d > 0 ? x1 : x0; coat(pen, LIT, [[x, y0, s * z0], [x, y0, s * z1], [x, y1, s * z1], [x, y1, s * z0]], [d, 0, 0]); });
    };
    both((s) => {
      block(0.09, 4.42, base, 3.205, foot, 0.688, s);
      for (const x of [0.19, 0.69, 1.17, 1.65, 2.1, 2.46, 2.93, 3.38, 3.85, 4.31]) block(x - 0.015, x + 0.015, 3.2, 3.268, foot - 0.02, 0.67, s);
    });
    // The joint between the two hoods: a dark band across the top and down both walls, with two small locks.
    const [x0, x1] = [seam - 0.004, seam + 0.018], wall = foot - (foot - wide) * 0.05;
    flat(FOLD, [[x0, 3.389, -wide], [x1, 3.389, -wide], [x1, 3.389, wide], [x0, 3.389, wide]]);
    coat(pen, FOLD, [[x1, 3.37, -wide], [x1, 3.37, wide], [x1, 3.389, wide], [x1, 3.389, -wide]], [1, 0, 0]);
    both((s) => {
      coat(pen, FOLD, [[x0, 3.389, s * wide], [x1, 3.389, s * wide], [x1, low, s * (foot + 0.008)], [x0, low, s * (foot + 0.008)]], [0, 0.6, s * 0.8]);
      coat(pen, FOLD, [[x1, 3.389, s * wide], [x1, 3.36, s * wide * 0.99], [x1, low, s * wall], [x1, low, s * (foot + 0.008)]], [1, 0, 0]);
    });
    for (const z of [0.292, -0.341]) flat(LIT, [[seam - 0.03, 3.394, z - 0.026], [seam + 0.036, 3.394, z - 0.026], [seam + 0.036, 3.394, z + 0.026], [seam - 0.03, 3.394, z + 0.026]]);
  }
  // The louvres: on the top beside the fans, narrower on the left, and on both leaning walls.
  for (const [a, b] of [[2.41, 3.02], [3.089, 3.686], [3.745, 4.33]]) both((s) => {
    const wall = [(x, v) => [x + 0.013, low + (3.373 - low) * v + 0.006, s * (foot + (wide - foot) * v + 0.005)], 0.36, 0.86, [0, 0.6, s * 0.8]];
    const [z0, z1] = s > 0 ? [0.375, 0.465] : [0.42, 0.468], top = [(x, v) => [x, y, s * (z0 + (z1 - z0) * v)], 0, 1, UP];
    for (const [at, from, to, way] of [top, wall]) {
      pen.look(black, [at(a, from), at(b, from), at(b, to), at(a, to)], way);
      const n = way === UP && s < 0 ? 3 : 5, h = (to - from) / n;
      if (near) for (let i = 0; i < n; i++) { const v = from + (i + 0.5) * h; pen.look(slat, [at(a + 0.012, v), at(b - 0.012, v), at(b - 0.012, v + h * 0.3), at(a + 0.012, v + h * 0.3)].map((p) => lift(p, way, 0.003)), way); }
    }
  });
  // The fans, deep and dark: a black rim, the shade in it, thin blades, the hub.
  for (const [x, z] of [[2.758, 0.095], [3.316, 0.095], [3.864, 0.095], [3.035, -0.115], [3.593, -0.115], [4.144, -0.115]]) {
    const disc = (mat, r, n, h) => flat(mat, round(x, z, r, n).map(([a, b]) => [a, y + h, b]));
    disc(matt(near ? 0x25090a : 0x4a1013), 0.147, near ? 16 : 6, 0);
    if (!near) continue;
    disc(matt(0x4a1214), 0.134, 14, 0.002);
    for (let i = 0; i < 11; i++) { const t = (i / 11) * Math.PI * 2, at = (r, d) => [x + Math.cos(t + d) * r, y + 0.004, z + Math.sin(t + d) * r]; flat(matt(0x340c0d), [at(0.03, 0), at(0.132, 0), at(0.132, 0.24), at(0.03, 0.4)]); }
    disc(matt(0x8a504a), 0.036, 8, 0.006);
    disc(matt(0x3a1413), 0.016, 6, 0.008);
  }

  // The hatch: a lid with round corners over a black gap, on a red plate.
  const lid = rect(-4.18, -3.605, -0.318, 0.318, 0.06, near ? 2 : 1), under = near ? 3.248 : 3.2, sheet = (mat, h, more) => flat(mat, rect(-4.18 - more, -3.605 + more, -0.318 - more, 0.318 + more).map(([x, z]) => [x, h, z]));
  flat(RED, lid.map(([x, z]) => [x, 3.27, z]));
  lid.forEach(([x, z], i) => { const [u, v] = lid[(i + 1) % lid.length]; coat(pen, RED, [[x, under, z], [u, under, v], [u, 3.27, v], [x, 3.27, z]], [(x + u) / 2 + 3.89, 0, (z + v) / 2]); });
  if (!near) return;
  sheet(FOLD, 3.209, 0.062);
  sheet(RED, 3.212, 0.05);
  pen.box(GAP, -4.15, -3.635, 3.19, 3.248, -0.29, 0.29, 'xXzZ');
  for (const ring of stroke([[-4.12, -0.235], [-3.68, -0.235], [-3.68, 0.235], [-4.12, 0.235]], 0.01, { closed: true })) flat(FOLD, ring.map(([x, z]) => [x, 3.272, z]));
}

// ---------- the inside ----------

function within(pen) {
  const ground = inside(0x4c5054), ledge = inside(0xb9bfc1);
  // The deck is high, over the engine, and leaves the boxes over the wheels free. Behind both doors there are two steps: [from, to, its sides].
  const deck = 0.95, [[a, b, u], [c, d, v]] = BOXES;
  for (const [x0, x1, z0, z1, sides] of [[-5.7, a, -1.2, 1.2, 'Y'], [a, b, -u, u, 'Y'], [b, -1.78, -1.2, 1.2, 'XY'], [-1.78, -0.7, -0.52, 1.2, 'Yz'], [-0.7, c, -1.2, 1.2, 'xY'], [c, d, -v, v, 'Y'], [d, 4.3, -1.2, 1.2, 'XY'], [4.3, 5.3, 0.1, 1.2, 'Yz']]) pen.box(ground, x0, x1, 0.5, deck, z0, z1, sides);
  for (const [x0, x1, z] of [[-1.78, -0.7, -0.52], [4.3, 5.5, 0.1]]) { pen.box(ground, x0, x1, 0.5, 0.72, -0.85, z, 'Yz'); pen.box(ground, x0, x1, 0.48, 0.5, -1.2, -0.85, 'Y'); }
  // The ledge below the panes, a light line behind the dark glass.
  for (const s of [-1, 1]) for (const [a, b] of [[-3.4, -1.8], ...(s > 0 ? [[-1.66, -0.76]] : []), [-0.64, 0.865], [1.08, 2.43], [2.57, 4.45]]) pen.box(ledge, a, b, 1.7, 1.75, ...(s > 0 ? [1.205, 1.245] : [-1.245, -1.205]), 'Y');
  // The dashboard reaches to the glass; before the door it is only a shelf with a light edge.
  const teal = matt(0x33424a);
  pen.face(teal, [[5.48, 1.49, -1.17], [5.48, 1.49, 0.1], [5.93, 1.49, 0.1], [5.93, 1.49, -0.94], [5.7, 1.49, -1.17]], UP);
  pen.face(teal, [[5.1, 1.5, 0.1], [5.1, 1.5, 1.17], [5.7, 1.5, 1.17], [5.93, 1.5, 0.94], [5.93, 1.5, 0.1]], UP);
  pen.box(matt(0x62757d), 5.462, 5.492, 1.47, 1.498, -1.17, 0.1, 'xXY');
  pen.box(matt(0x2c2f33), 5.48, 5.7, 0.5, 1.49, -1.17, 0.1, 'xz');
  // Each leaf of the doors has a yellow bar.
  for (const { leaves } of DOORS) leaves.forEach(([a, b], i) => { const [p, q] = i ? [b, a] : [a, b]; for (const y of [1.53, 1.05]) pen.tube(inside(0xe2c01c), [p, y, -1.18], [q, y - 0.31, -1.18], 0.016, 0.016, 4, false); });
  // Behind the front door a low wall with a yellow pole.
  pen.box(inside(0x8c877a), 4.24, 4.28, 0.95, 1.6, -1.18, -0.6, 'xXYZ');
  // Flaps of rubber behind the front wheels.
  both((s) => pen.box(RUBBER, 2.55, 2.565, 0.14, 0.5, ...(s > 0 ? [0.9, 1.2] : [-1.2, -0.9]), 'xX'));
  const seats = [3.45, 2.7, 1.95, 1.2, 0.45, -2.55, -3.35, -4.15, -4.95].flatMap((x) => [[x, 1], [x, -1]]);
  // The floor of room() would go right through the wheels: it is left out, the deck is above.
  const rest = Object.create(pen);
  rest.box = (mat, ...size) => (size.at(-1) === 'Y' ? rest : pen.box(mat, ...size));
  room(rest, { from: -5.7, to: 5.3, half: HALF, floor: deck, ceiling: 2.9, seats, poles: [[4.26, -0.6], [2.55, 0.3], [-0.62, -0.52], [-1.86, -0.52], [0.7, 0.3]], straps: 6, rail: 0xd8b52a, tone: 0xc4c7c6, seatColor: 0x2c4a78 });
  cockpit(pen, { x: 4.75, z: 0.62, floor: deck, front: 5.7, half: 1.2, dash: 1.49, wheelAt: 0.5, room: 0.5 });
}

export const k310 = {
  id: 'k310', name: 'Rapid KL boxy bus, Scania K310IB', length: 12, width: 2.54, height: 3.39, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.75, y: 2.25, z: 0.62 }, make: bus,
};
