// The Foton View CS2, 5.4 m long, with a high roof: the van of Rapid KL On-Demand. It comes when somebody calls it with the app.
// Its shape was worked out from eight photos taken together. They show five vans of the same kind: two the front, two the front and the left side, one the front with an open sliding
// door, one the right side, two the left side and the rear. The ribs of the roof are on a photo from above. The length, the width and the height are those of the maker,
// but the wheels are a little larger: so they are on three photos.
// On all photos the van stands one degree lower in front than at the rear. So the body is measured as if it stood level, and leans when it is drawn; only the wheels stand straight.
// No photo shows the seats well, nor the floor from below: they are made plain. What is too small to be read stands there as strokes.

import { K, driver, steeringWheel, wheel } from '../../life/carshapes.js';
import { HEAD, RAPID, dark, inside, matt, paint, tinted, wheels } from './fittings.js';
import { word, wordWidth } from './letters.js';
import { Skin, at, both, grown, rect, round, stroke, whole } from './skin.js';

const FRONT = 1.504, REAR = -1.606, R = 0.345, HALF = 0.956; // the axles, the wheels, half the width
const LOW = 0.851, BELT = 1.283; // here the blue begins: in front and behind
const RED = paint(0xc2190f), { blue: BLUE, white: WHITE } = RAPID, BLACK = dark(), GAP = matt(0x15171a), CLEAR = tinted(0x1a2226, 0.4), SMOKE = tinted(0x10161a, 0.68);
const INK = matt(0x18256c), SCARLET = matt(0xc8211c), PALE = matt(0xeef0f1), CHROME = { hex: 0xc3c8cb, kind: K.metal }, TRIM = { hex: 0x939a9d, kind: K.metal };
const FOLD = paint(0x0e2560), SEAM = paint(0x74100b), LINE = matt(0x0d0e0f); // thin lines of shade on blue and on red, joints and plates
const TAIL = { hex: 0xb01c1c, kind: K.tail }, turn = (s, hex) => ({ hex, kind: s > 0 ? K.right : K.left });

// ---------- a body that leans ----------

const LEAN = 0.0175, C = Math.cos(LEAN), S = Math.sin(LEAN), lean = ([x, y, z]) => [x * C + y * S, y * C - x * S, z];
// A pen that draws everything one degree lower in front. The dust on the paint still knows how high it is above the road.
function leaning(pen) {
  const own = Object.create(pen), { face, part } = pen;
  own.face = function (mat, pts, n = null, uv = null) {
    const to = pts.map(lean);
    return face.call(this, mat, to, n && (n[0] instanceof Array ? n.map(lean) : lean(n)), uv && mat.kind === K.paint ? uv.map(([u], i) => [u, to[i][1]]) : uv);
  };
  own.part = function (kind, x = 0, y = 0, z = 0) { return part.call(this, kind, ...(kind ? lean([x, y, z]) : [0, 0, 0])); };
  return own;
}

// ---------- the sides: [x, y] ----------

const WINDOWS = [
  [-2.331, 1.83], [-2.368, 1.808], [-2.384, 1.74], [-2.416, 1.29], [-2.4, 1.262], [0.452, 1.274], [0.55, 1.299], [0.622, 1.345], [0.67, 1.41], [0.749, 1.64], [0.812, 1.83],
];
const PANES = [
  rect(-2.18, -1.82, 1.38, 1.715, 0.035, 1), rect(-1.76, -1.16, 1.385, 1.72, 0.035, 1), rect(-0.96, -0.59, 1.33, 1.75, 0.035, 1), rect(-0.3, 0.05, 1.355, 1.715, 0.035, 1), [[0.09, 1.71], [0.09, 1.405], [0.575, 1.41], [0.683, 1.715]],
];
const DOOR = [[1.011, 1.826], [1.106, 1.4], [1.149, 1.392], [1.439, 1.351], [1.779, 1.319], [2.029, 1.304], [2.097, 1.318], [2.097, 1.373], [2.003, 1.499], [1.923, 1.512], [1.786, 1.624], [1.671, 1.713], [1.558, 1.777], [1.407, 1.816]];
const DOOR_PANE = [[1.035, 1.804], [1.124, 1.414], [1.44, 1.373], [1.78, 1.34], [1.905, 1.33], [1.903, 1.507], [1.777, 1.611], [1.662, 1.7], [1.55, 1.762], [1.405, 1.8]];
// The openings for the wheels.
const ARCHES = [
  [[1.05, 0.257], [1.09, 0.42], [1.134, 0.584], [1.2, 0.687], [1.312, 0.763], [1.45, 0.794], [1.6, 0.777], [1.722, 0.711], [1.812, 0.607], [1.862, 0.49], [1.874, 0.257]],
  [[-2.075, 0.257], [-2.012, 0.45], [-1.95, 0.594], [-1.862, 0.697], [-1.742, 0.755], [-1.62, 0.768], [-1.48, 0.731], [-1.36, 0.658], [-1.27, 0.555], [-1.216, 0.425], [-1.18, 0.257]],
];
// Around the wheels the wings stand out a little. This is the line where that begins.
const FLARES = [
  [[[0.86, 0.541], [0.95, 0.56], [1.0, 0.615], [1.069, 0.755], [1.18, 0.849]], FOLD], [[[1.342, 0.932], [1.47, 0.951], [1.646, 0.926], [1.772, 0.853]], SEAM], [[[1.774, 0.849], [1.863, 0.742], [1.93, 0.6]], FOLD],
  [[[-0.7, 0.537], [-1.02, 0.545], [-1.127, 0.581], [-1.157, 0.646], [-1.226, 0.76], [-1.332, 0.844], [-1.443, 0.896], [-1.62, 0.93], [-1.743, 0.914], [-1.883, 0.826], [-1.997, 0.685]], FOLD],
];
// The words of the board with the address of the company, only as strokes: from x to x, how high.
const ADDRESS = [
  [0.128, 0.531, 0.5], [0.547, 0.697, 0.5], [0.128, 0.325, 0.462], [0.342, 0.504, 0.462], [0.127, 0.476, 0.425], [0.492, 0.702, 0.425],
  [0.126, 0.695, 0.391], [0.716, 0.822, 0.391], [0.138, 0.375, 0.357], [0.392, 0.661, 0.357], [0.168, 0.396, 0.322],
];
const GAPS = [
  [[2.185, 0.39], [2.19, 0.85]], [[2.195, 1.042], [2.195, 1.33], [2.027, 1.497], [1.77, 1.706], [1.561, 1.831], [1.414, 1.867], [1.27, 1.878], [0.948, 1.883], [0.92, 1.826], [0.967, 1.465], [1.021, 1.166], [1.057, 0.998], [1.2, 0.72]], // the front door
  [[0.854, 2.1], [0.867, 1.753], [0.858, 1.371], [0.863, 0.99], [0.878, 0.842], [0.855, 0.27]], [[-0.526, 2.1], [-0.503, 1.83], [-0.495, 1.275], [-0.511, 0.932], [-0.51, 0.27]], // the sliding door
];
const GUTTER = [[-2.385, 2.105], [0.675, 2.108], [1.054, 2.096], [1.305, 2.016], [1.534, 1.91], [1.65, 1.846]]; // from the rear to the upper corner of the windscreen

// ---------- the front: [z, y] ----------

const SCREEN = whole([[0, 1.876], [0.3, 1.874], [0.6, 1.864], [0.72, 1.856], [0.77, 1.838], [0.79, 1.8], [0.8, 1.7], [0.82, 1.54], [0.85, 1.435], [0.848, 1.378], [0.58, 1.384], [0, 1.39]]);
const SIGHT = whole([[0, 1.853], [0.3, 1.851], [0.7, 1.834], [0.757, 1.8], [0.787, 1.54], [0.79, 1.447], [0.42, 1.448], [0.24, 1.465], [0, 1.465]]);
const SHADE = whole([[0, 1.853], [0.3, 1.851], [0.7, 1.834], [0.757, 1.8], [0.762, 1.768], [0.4, 1.779], [0, 1.782]]); // its glass is darker above
const BONNET = whole([[0, 1.39], [0.58, 1.384], [0.848, 1.378], [0.857, 1.3], [0.866, 1.23], [0.87, 1.13], [0.866, 0.98], [0, 0.98]]);
const EDGE = [[0, 0.79], [0.42, 0.79], [0.49, 0.805], [0.7, 0.811], [0.84, 0.825], [0.92, 0.84], [1, 0.853]]; // where the bumper ends above
const MASK = whole([[0, 1.005], [0.5, 1.006], [0.64, 1.021], [0.77, 1.03], [0.866, 1.037], [1, 1.041], ...[...EDGE].reverse()]);
const HOUSING = [[0.565, 1.002], [0.64, 1.012], [0.77, 1.022], [0.866, 1.029], [0.945, 1.034], [0.957, 0.865], [0.89, 0.838], [0.7, 0.817], [0.516, 0.819]];
const FRAME = whole([[0, 0.834], [0.428, 0.842], [0.465, 1.0], [0.558, 1.0], [0.506, 0.813], [0.45, 0.8], [0, 0.797]]);
const FOG = [[0.595, 0.624], [0.8, 0.665], [0.835, 0.65], [0.855, 0.533], [0.625, 0.515]];
const UNDER = whole([[0, 0.369], [0.24, 0.367], [0.6, 0.354], [0.88, 0.352], [1, 0.33], [1, 0.1], [0, 0.1]]); // the bumper ends here

// ---------- the rear: [z, y] ----------

const WINDOW = whole([[0, 1.846], [0.36, 1.843], [0.65, 1.836], [0.71, 1.825], [0.742, 1.795], [0.768, 1.63], [0.798, 1.447], [0.813, 1.317], [0.79, 1.285], [0.74, 1.272], [0.4, 1.266], [0, 1.264]]);
const LAMP = [[1, 1.21], [0.94, 1.2], [0.885, 1.191], [0.842, 1.152], [0.807, 1.085], [0.797, 1.025], [0.806, 0.85], [0.802, 0.7], [0.927, 0.702], [1, 0.71]];
const CORNER = [[-2.496, 1.2], [-2.492, 1.1], [-2.499, 0.855], [-2.523, 0.752], [-2.548, 0.702], [-2.6, 0.702], [-2.56, 1.1], [-2.56, 1.2]]; // the part of the lamp that is seen from the side: [x, y]
const BANDS = [[[0.94, 1.08], [0.91, 1.054], [0.91, 0.86], [0.911, 0.782], [0.826, 0.76]], [[0.94, 1.104], [0.877, 1.066], [0.877, 0.86], [0.878, 0.812], [0.826, 0.793]]]; // two red bands in it that shine
const BAR = [[-0.578, 1.08], [0.586, 1.072], [0.561, 1.036], [0.457, 1.016], [0.298, 1.024], [-0.255, 1.029], [-0.414, 1.01], [-0.533, 1.031]]; // the bright bar above the plate
const BEHIND = whole([[0, 0.366], [0.3, 0.366], [0.58, 0.35], [0.88, 0.32], [1, 0.31], [1, 0.1], [0, 0.1]]); // the same as UNDER

// How round the front and the rear are at every height, and the rear seen from above: [z, how far it lies back there].
const BEND = [[0.25, 0.8], [0.6, 0.72], [0.76, 0.76], [0.835, 0.84], [0.99, 1], [1.15, 1.045], [1.28, 0.83], [1.5, 0.69], [1.83, 0.47], [1.93, 0.37], [2.1, 0.39], [2.205, 0.48], [2.262, 0.6]];
const REAR_END = [[0, 0], [0.6, 0.016], [0.86, 0.05], [0.925, 0.08], [HALF, 0.155]];

// Small sums with places and directions.
const less = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// A flat piece of a skin in the form that the kit uses: its corners, which way it looks, the box around it.
function piece(ring, mat) {
  const [o, ...rest] = ring.map(({ p }) => p), to = [0, 0, 0];
  for (let i = 1; i < rest.length; i++) cross(less(rest[i - 1], o), less(rest[i], o)).forEach((v, k) => { to[k] += v; });
  return { ring, mat, to: unit(to), box: [0, 1, 2].flatMap((i) => { const all = ring.map(({ p }) => p[i]); return [Math.min(...all), Math.max(...all)]; }) };
}

// The kit makes the front and the rear equally round at every height. This van is flat above in front, but round up to the roof behind: here the upper corners of the rear go forward again.
function rounder(skin, bend) {
  // How far a place of the rear goes forward. Where that changes from place to place, the skin looks another way afterwards.
  const by = (y, z) => (y < 1.4 ? 0 : Math.max(0, 0.7 - at(bend, y)) * at(REAR_END, Math.min(1, Math.abs(z) / skin.wide(y)) * HALF)), H = 0.004;
  const move = ({ p: [x, y, z], n: [a, b, c] }) => (x > -2 ? { p: [x, y, z], n: [a, b, c] } : {
    p: [x + by(y, z), y, z], n: unit([a, b - (a * (by(y + H, z) - by(y - H, z))) / H / 2, c - (a * (by(y, z + H) - by(y, z - H))) / H / 2]),
  });
  skin.base = skin.base.flatMap((f) => {
    if (f.box[0] > -2 || f.box[3] < 1.4) return [f];
    const ring = f.ring.map(move), [a, b, c, d] = ring;
    // Four corners that no longer lie in one plane become two pieces.
    const bent = ring.length === 4 && Math.abs(dot(piece([a, b, c]).to, less(d.p, a.p))) > 4e-4;
    return bent ? [piece([a, b, c], f.mat), piece([a, c, d], f.mat)] : [piece(ring, f.mat)];
  });
  skin.base.forEach((f, i) => { f.cell = i; });
  skin.faces = [...skin.base];
  skin.inner = skin.lod ? [] : [...skin.base];
  return skin;
}

function body(straight, lod) {
  const near = !lod, pen = leaning(straight);
  const few = (keys) => (lod ? keys.filter(([y]) => ![0.36, 0.53, 0.99, 1.93].includes(y)) : keys); // further away some heights are left out
  const skin = rounder(new Skin({
    ends: [-2.7, 2.7],
    side: few([
      [0.25, 0.9], [0.36, 0.93], [0.76, 0.949], [0.835, HALF], [0.99, 0.955], [1.15, 0.951], [1.28, 0.94], [1.5, 0.909], [1.83, 0.844], [1.93, 0.822], [2.1, 0.752], [2.205, 0.675], [2.262, 0.57],
    ]),
    nose: few([
      [0.25, 0.03], [0.36, -0.008], [0.505, 0], [0.76, -0.006], [0.835, 0.078], [0.99, 0.052], [1.15, 0.075], [1.28, 0.193], [1.5, 0.424], [1.83, 0.889], [1.93, 1.075], [2.1, 1.385], [2.205, 1.64], [2.262, 2.01],
    ]),
    tail: few([
      [0.25, 0.06], [0.36, 0.01], [0.505, -0.004], [0.53, 0.04], [0.835, 0.015], [1.15, 0.04], [1.5, 0.066], [1.83, 0.122], [1.93, 0.165], [2.1, 0.2], [2.205, 0.243], [2.262, 0.32],
    ]),
    front: [[0, 0], [0.3, 0.008], [0.52, 0.046], [0.7, 0.112], [0.84, 0.178], [0.915, 0.285], [HALF, 0.446]],
    rear: REAR_END,
    bend: BEND,
    crown: 0.03,
  }, RED, lod), BEND);

  // The colours. On the sides from the front: red, a small white field, a red stripe, the white field with the name, then blue. Low down it is blue, with a red and a white stripe across it.
  skin.cut('sides', [[-3, BELT], [-0.655, BELT], [-0.434, LOW], [3, LOW], [3, 0], [-3, 0]], BLUE);
  skin.cut('rear', rect(-1.2, 1.2, 0, BELT), BLUE);
  skin.cut('front', whole([...EDGE, [1, 0], [0, 0]]), BLUE);
  skin.cut('sides', [[-0.655, BELT], [-0.434, LOW], [0.881, LOW], [0.748, 1.1], [0.685, 1.24], [0.62, 1.33]], WHITE);
  skin.cut('sides', [[-0.85, LOW], [-0.304, LOW], [0.055, 0.2], [-0.453, 0.2]], RED);
  skin.cut('sides', [[-0.304, LOW], [-0.173, LOW], [0.212, 0.2], [0.095, 0.2]], WHITE);
  if (lod < 2) skin.cut('sides', [[0.89, 1.1], [1.01, LOW], [1.358, LOW], [1.245, 1.08]], WHITE);
  skin.cut('front', BONNET, WHITE);
  skin.cut('front', UNDER, null);
  skin.cut('rear', BEHIND, null);
  skin.cut('sides', [[1.87, 0.1], [1.87, 0.3], [2.2, 0.312], [2.45, 0.34], [2.8, 0.352], [2.8, 0.1]], null);
  skin.cut('sides', [[-2.07, 0.1], [-2.07, 0.27], [-2.19, 0.278], [-2.46, 0.309], [-2.56, 0.33], [-2.8, 0.345], [-2.8, 0.1]], null);

  // The windows are one black band with panes in it.
  skin.cut('sides', WINDOWS, BLACK);
  skin.cut('sides', DOOR, BLACK);
  skin.cut('front', SCREEN, BLACK);
  skin.cut('rear', WINDOW, BLACK);
  if (near) {
    skin.cut('sides', PANES, SMOKE);
    skin.cut('sides', DOOR_PANE, CLEAR);
    skin.cut('front', SIGHT, CLEAR);
    skin.cut('front', SHADE, SMOKE);
    skin.cut('rear', grown(WINDOW, -0.04), tinted(0x121416, 0.9));
  }
  ARCHES.forEach((ring) => skin.cut('sides', [[ring[0][0], 0.1], ...ring, [ring.at(-1)[0], 0.1]], near ? null : GAP));

  face(skin, near);
  back(skin, near);
  sides(skin, near);
  if (near) small(skin);
  skin.draw(pen);

  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.29, z * 0.985]), [0, -1, 0]);
  if (lod) wheels(straight, lod, { axles: [[FRONT, true, false], [REAR, false, false]], r: R, tyre: 0.2, wide: 0.93, half: 0.94, cap: () => 6 });
  if (lod < 2) for (const s of [-1, 1]) mirror(pen, s, near);
  if (!near) return;
  for (const s of [-1, 1]) {
    for (const x of [FRONT, REAR]) wheel(straight, 0, x, s * 0.82, R, 0.2, s, x > 0, alloy, 16);
    for (const ring of ARCHES) well(pen, skin, grown(ring.filter((_, i) => i % 2 === 0), 0.03), s); // a little larger than the opening: then half of its corners will do
    pen.box(GAP, -2.06, -2.045, 0.17, 0.4, s * 0.84 - 0.08, s * 0.84 + 0.08, 'xX'); // behind the rear wheels
  }
  blade(pen, skin, 'front', [[-0.165, 1.403], [-0.48, 1.457], [-0.565, 1.465]], [[-0.385, 1.463], [-0.81, 1.448]]);
  blade(pen, skin, 'front', [[0.63, 1.396], [0.31, 1.455], [0.18, 1.47]], [[0.4, 1.453], [-0.12, 1.457]]);
  blade(pen, skin, 'rear', [[-0.15, 1.785], [-0.05, 1.828], [0.07, 1.822]], [[-0.03, 1.824], [0.35, 1.788]]);
  pen.tube(GAP, [1.722, 1.798, 0.835], [0.97, 2.311, 0.96], 0.005, 0.003, 3, false); // the aerial
  pen.tube(TRIM, [-2.3, 0.245, 0.73], [-2.58, 0.235, 0.73], 0.03, 0.03, 5); // the exhaust
  within(pen);
}

// ---------- letters and thin lines ----------

// Skin.lay() cuts everything at every edge of the skin. For letters and other small things it is enough to put their corners on it: half as many triangles.
function put(skin, where, rings, mat, { out = [0.004, 0.014, 0.03][skin.lod], box = false } = {}) {
  for (const side of where === 'sides' ? ['left', 'right'] : [where]) {
    for (const ring of rings[0][0] instanceof Array ? rings : [rings]) {
      const on = ring.map(([a, b]) => skin.spot(side, a, b));
      if (!on.every(Boolean)) continue;
      const pts = on.map(({ p, n }) => p.map((v, i) => v + n[i] * out)), ns = on.map(({ n }) => n);
      const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const uv = box ? ring.map(([x, y]) => [(x - left) / (right - left), (y - low) / (high - low)]) : null; // the pattern of a lamp
      if (dot(cross(less(pts[1], pts[0]), less(pts[2], pts[0])), ns[0]) < 0) for (const list of [pts, ns, uv]) list?.reverse();
      skin.laid.push({ mat, pts, ns, uv });
    }
  }
}
// A line along points. It gets more points where the skin is round, so that it does not dive into it.
function thin(skin, where, points, wide, mat, out = 0.006) {
  const side = where === 'sides' ? 'right' : where, full = [points[0]];
  const go = (a, b, deep) => {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [p, q, r] = [a, b, m].map(([u, v]) => skin.spot(side, u, v)?.p);
    if (deep && p && q && r && Math.hypot(...r.map((v, i) => v - (p[i] + q[i]) / 2)) > 0.004) { go(a, m, deep - 1); go(m, b, deep - 1); } else full.push(b);
  };
  for (let i = 1; i < points.length; i++) go(points[i - 1], points[i], 4);
  put(skin, where, stroke(full, wide), mat, { out });
}

// Points of a bow around x, y, from one angle to another.
const bow = (x, y, rx, ry, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const BOWL = bow(0.4, 0.39, 0.29, 0.28, 0, 360, 8), BOX = [[0.74, 0.72], [0.24, 0.72], [0.12, 0.61], [0.12, 0.23], [0.24, 0.12], [0.74, 0.12]];
// The letters of both names; those of letters.js have more corners. "On-Demand" is round, "rapidKL" wide and close together.
// Each letter: how wide it is, and its lines. 1 is the height of a capital letter.
const ROUND = {
  O: [1.08, bow(0.54, 0.5, 0.43, 0.4, 0, 360, 10)],
  n: [0.74, [[0.11, 0], [0.11, 0.78]], [...bow(0.37, 0.42, 0.26, 0.25, 150, 0, 3), [0.63, 0]]],
  '-': [0.42, [[0.04, 0.37], [0.38, 0.37]]],
  D: [0.94, [[0.41, 0.1], [0.11, 0.1], [0.11, 0.9], ...bow(0.41, 0.5, 0.42, 0.4, 90, -90, 6)]],
  e: [0.78, [[0.2, 0.39], [0.62, 0.39]], bow(0.39, 0.39, 0.28, 0.28, 0, 315, 7)],
  m: [1.12, [[0.11, 0], [0.11, 0.78]], [...bow(0.335, 0.42, 0.225, 0.25, 150, 0, 3), [0.56, 0]], [...bow(0.785, 0.42, 0.225, 0.25, 150, 0, 3), [1.01, 0]]],
  a: [0.8, BOWL, [[0.69, 0], [0.69, 0.78]]],
  d: [0.8, BOWL, [[0.69, 0], [0.69, 1.03]]],
};
const LOGO = {
  r: [0.54, [[0.12, 0], [0.12, 0.84]], [[0.12, 0.72], [0.52, 0.72]]],
  a: [0.86, BOX, [[0.74, 0], [0.74, 0.84]]],
  p: [0.86, BOX.map(([x, y]) => [0.86 - x, y]), [[0.12, -0.24], [0.12, 0.84]]],
  i: [0.24, [[0.12, 0], [0.12, 0.72]], [[0.12, 0.83], [0.12, 1]]],
  d: [0.86, BOX, [[0.74, 0], [0.74, 1.04]]],
  K: [0.84, [[0.12, 0], [0.12, 1]], [[0.72, 1], [0.24, 0.5], [0.74, 0]]],
  L: [0.66, [[0.12, 1], [0.12, 0.12], [0.64, 0.12]]],
};
// Small words get letters with as few corners as can be read. How wide each is, and its lines; a point is two signs, across and up, in eighths of a capital letter, b: below the line.
const SMALL = Object.fromEntries(Object.entries({
  E: '5 50,00,08,58 04,44', F: '5 00,08,58 04,44', a: '4 46,16,03,10,40 46,40', b: '4 08,00 06,36,43,30,00', c: '4 46,16,03,10,40', d: '4 46,16,03,10,40 48,40', e: '4 03,43,36,16,02,10,40',
  f: '3 38,18,10 06,36', i: '0 05,00 08', l: '0 08,00', m: '6 06,00 06,56,65,60 36,30', n: '4 06,00 06,36,45,40', o: '4 10,03,16,36,43,30,10', p: '4 0b,06,36,43,30,00', r: '2 06,00 06,26',
  s: '4 46,16,04,42,30,00', t: '3 18,10,30 06,36', x: '4 06,40 00,46', y: '4 06,20 46,1b', '.': '0 00',
}).map(([c, text]) => {
  const [wide, ...lines] = text.split(' '), to = (v) => 0.11 + v * 0.0975;
  return [c, [to(+wide) + 0.11, ...lines.map((l) => l.split(',').map(([x, y]) => [to(+x), to(y === 'b' ? -2 : +y)]))]];
}));
// Writes a word so that it fills its place on the photo: from a to b, standing on y. set: its letters, bold: how wide their lines are, slant: how far they lean.
// Further away it is only a bar, paler than its letters.
function name(skin, where, text, [a, b], y, high, ink, { set = LOGO, bold = 0.2, slant = 0, pale = 0x7680ad, out } = {}) {
  if (skin.lod) {
    const m = (a + b) / 2, low = y + high * 0.1, up = y + high * 0.8;
    put(skin, where, [rect(a, m, low, up), rect(m, b, low, up)], matt(pale));
    return;
  }
  const gap = set === LOGO ? 0.06 : 0.1, k = (b - a) / [...text].reduce((w, c) => w + set[c][0] + gap, -gap), way = Math.sign(k), ends = set === SMALL ? (bold * high) / 2 : 0;
  let x = a;
  for (const c of text) {
    const [wide, ...lines] = set[c];
    for (const l of lines) {
      const own = l.map(([u, v]) => [x + u * k + slant * v * high * way, y + v * high]), closed = l.length > 3 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 1e-6;
      const thick = bold * high * (set === ROUND && c === 'e' && l.length === 2 ? 0.6 : 1); // the bar of an e is thinner
      put(skin, where, stroke(closed ? own.slice(0, -1) : own, thick, { closed, ends }), ink, { out });
    }
    x += (wide + gap) * k;
  }
}
// The number of the plate in the letters of letters.js, fitted in the same way.
function number(skin, where, text, [a, b], y, high, look) {
  const wide = (narrow) => wordWidth(text, high, { ...look, narrow }), narrow = (Math.abs(b - a) - wide(0)) / (wide(1) - wide(0));
  put(skin, where, word(where, text, [a, y], high, { ...look, narrow }), PALE, { out: look.out });
}
// "Easy, Flexible, Efficient" with a dot between the words. a, b: where it begins and ends.
function motto(skin, where, [a, b], y, high) {
  for (const [text, from, to] of [['Easy', 0, 0.19], ['Flexible', 0.258, 0.576], ['Efficient', 0.645, 1]]) {
    name(skin, where, text, [a + (b - a) * from, a + (b - a) * to], y, high, PALE, { set: SMALL, bold: 0.23, slant: 0.12 });
  }
  put(skin, where, [0.227, 0.612].map((t) => round(a + (b - a) * t, y + high * 0.45, high * 0.14, 4)), PALE);
}
// The web address behind a round sign. a: the middle of the sign, b, c: from where to where the letters go, y: the middle of their height, r: the radius of the sign.
function address(skin, where, a, b, c, y, r) {
  put(skin, where, [...stroke(round(a, y, r * 0.92, 8), r * 0.2, { closed: true }), round(a, y, r * 0.56, 6)], PALE);
  name(skin, where, 'myrapid.com.my', [b, c], y - r * 0.5, r * 1.3, PALE, { set: SMALL, bold: 0.21 });
}

// ---------- the front ----------

function face(skin, near) {
  const { lod } = skin, glass = dark(0xb4bcc0);
  if (near) skin.cut('sides', [[2.2, LOW], [2.2, 1.05], [2.4, 1.042], [2.4, LOW]], GAP).cut('front', MASK, GAP).cut('front', FRAME, TRIM);
  else skin.cut('front', whole([[0, 1.005], [0.6, 1.015], [1, 1.041], [1, 0.853], [0.7, 0.811], [0, 0.79]]), lod === 1 ? TRIM : GAP);
  if (lod === 1) skin.cut('sides', [[2.2, LOW], [2.2, 1.036], [2.4, 1.036], [2.4, LOW]], glass);
  skin.cut('front', both(near ? HOUSING : [[0.565, 1.002], [1, 1.034], [1, 0.85], [0.7, 0.817], [0.516, 0.819]]), glass);
  if (lod === 2) return;
  for (const s of [-1, 1]) {
    const at = (ring) => ring.map(([a, b]) => [s * a, b]);
    // The lamp: a dark lens in a bright ring, a reflector beside it, a row of small lamps below. From there a bright line swings up to the outer end; behind it is the indicator.
    skin.lay('front', at(near ? [[0.532, 0.843], [0.8, 0.87], [0.81, 0.844], [0.506, 0.815]] : [[0.53, 0.87], [0.69, 0.87], [0.69, 0.832], [0.53, 0.832]]), HEAD, { uv: 'box' });
    if (near) {
      skin.lay('front', at([[0.73, 0.89], [0.725, 0.95], [0.74, 1.0], [0.835, 1.008], [0.845, 0.95], [0.8, 0.892]]), HEAD, { uv: 'box' });
      skin.lay('front', at([[0.835, 0.858], [0.85, 0.93], [0.895, 0.99], [0.94, 1.01], [0.942, 0.872], [0.888, 0.848]]), turn(s, 0xa59b8c));
      thin(skin, 'front', at([[0.87, 0.95], [0.906, 0.969], [0.93, 0.912]]), 0.02, turn(s, 0xb8702c), 0.012);
      thin(skin, 'front', at([[0.7, 0.878], [0.785, 0.887], [0.84, 0.935], [0.89, 0.997], [0.912, 1.022]]), 0.01, PALE, 0.012);
      put(skin, 'front', round(s * 0.65, 0.943, 0.071, 12), CHROME, { out: 0.006 });
      put(skin, 'front', round(s * 0.65, 0.943, 0.056, 10), matt(0x7e878c), { out: 0.008 });
    } else skin.lay('front', at([[0.855, 0.855], [0.885, 0.9], [0.915, 0.95], [0.942, 0.935], [0.942, 0.867]]), turn(s, 0xb58a55));
    put(skin, 'front', round(s * 0.65, 0.943, near ? 0.038 : 0.06, near ? 9 : 6), near ? { hex: 0x4b5359, kind: K.head } : HEAD, { out: near ? 0.01 : 0.015, box: true });
    // The fog lamp in its frame.
    if (near) skin.lay('front', at(FOG), CHROME);
    skin.lay('front', at(near ? grown(FOG, -0.011) : FOG), GAP, { out: near ? 0.006 : 0.02 });
    put(skin, 'front', round(s * 0.745, 0.592, 0.033, near ? 8 : 5), { hex: 0x7d868b, kind: K.head }, { out: near ? 0.012 : 0.03, box: true });
  }
  if (!near) put(skin, 'front', whole([[0, 1.0], [0.465, 1.0], [0.428, 0.842], [0, 0.835]]), GAP, { out: 0.03 });
  skin.lay('front', whole([[0, 0.665], [0.465, 0.665], [0.492, 0.515], [0, 0.515]]), GAP);
  put(skin, 'front', round(0, 0.93, 0.098, near ? 14 : 8, 0.061), CHROME, { out: near ? 0.012 : 0.045 });
  put(skin, 'front', round(0, 0.93, 0.084, near ? 14 : 8, 0.048), INK, { out: near ? 0.015 : 0.055 });
  put(skin, 'front', rect(-0.205, 0.24, 0.362, 0.495), LINE, { out: 0.025 });
  name(skin, 'front', 'rapid', [0.37, 0.095], 1.252, 0.044, SCARLET, { bold: 0.3, slant: 0.38, pale: 0xd98683 });
  name(skin, 'front', 'KL', [0.083, -0.036], 1.252, 0.044, INK, { bold: 0.33, slant: 0.38 });
  name(skin, 'front', 'On-Demand', [0.372, -0.342], 1.151, 0.062, INK, { set: ROUND, bold: 0.28, slant: 0.15 });
}

// ---------- the rear ----------

function back(skin, near) {
  const { lod } = skin;
  if (lod === 2) { for (const s of [-1, 1]) put(skin, 'rear', rect(s * 0.77, s * 0.87, 0.705, 1.18), TAIL); return; }
  const glass = dark(0x96110f); // the glass of the lamps is dark red
  skin.cut('sides', near ? CORNER : [[-2.5, 1.2], [-2.5, 0.71], [-2.6, 0.71], [-2.6, 1.2]], glass);
  skin.cut('rear', both(near ? LAMP : [[1, 1.2], [0.87, 1.18], [0.803, 1.03], [0.803, 0.705], [1, 0.705]]), glass);
  for (const s of [-1, 1]) {
    const at = (ring) => ring.map(([a, b]) => [s * a, b]);
    // In the lamp: a white strip, around its corner the two red bands, the indicator above them.
    put(skin, 'rear', at([[0.808, 1.045], [0.835, 1.045], [0.853, 0.823], [0.826, 0.823]]), PALE, { out: near ? 0.006 : 0.014 });
    if (near) for (const band of BANDS) thin(skin, 'rear', at(band), 0.026, TAIL, 0.008);
    else put(skin, 'rear', [at([[0.866, 1.07], [0.922, 1.07], [0.922, 0.8], [0.866, 0.8]]), at([[0.82, 0.8], [0.922, 0.8], [0.9, 0.755], [0.82, 0.752]])], TAIL);
    put(skin, 'rear', at([[0.858, 1.1], [0.922, 1.115], [0.922, 1.175], [0.884, 1.17]]), turn(s, 0x9a2c1c), { out: near ? 0.008 : 0.014 });
    // The boards with red and yellow stripes. They lean towards the middle; the right one hangs a little further out.
    const e = s > 0 ? 0.805 : 0.775;
    skin.lay('rear', at(rect(e - 0.6, e, 0.532, 0.677)), matt(0xb01b17));
    for (const t of [e, e - 0.302]) skin.lay('rear', at([[t, 0.532], [t - 0.147, 0.532], [t - 0.298, 0.677], [t - 0.149, 0.677]]), matt(0xe59a12), { out: near ? 0.005 : 0.02 });
  }
  skin.lay('rear', [[0.252, 1.948], [0.281, 1.936], [0.3, 1.91], [-0.248, 1.907], [-0.23, 1.935], [-0.203, 1.947]], { hex: 0x6e1112, kind: K.stop });
  skin.lay('rear', near ? BAR : [[-0.578, 1.08], [0.586, 1.072], [0.45, 1.016], [-0.41, 1.012]], TRIM, { out: near ? 0.03 : 0.04 });
  put(skin, 'rear', rect(-0.222, 0.208, 0.75, 1.025), LINE, { out: near ? 0.018 : 0.03 });
  name(skin, 'rear', 'rapidKL', [-0.337, 0.052], 2.101, 0.07, PALE, { bold: 0.25, slant: 0.25, pale: 0xda9a9c });
  name(skin, 'rear', 'On-Demand', [-0.338, 0.358], 1.985, 0.076, PALE, { set: ROUND, bold: 0.27, slant: 0.05, pale: 0xda9a9c });
}

// ---------- the sides ----------

function sides(skin, near) {
  if (skin.lod === 2) return;
  // A white line in a zigzag over the rear wheel, a white strip in front of it.
  put(skin, 'sides', [
    [[-2.401, 1.155], [-1.516, 0.96], [-1.633, 0.938]], [[-1.633, 0.938], [-1.516, 0.96], [-1.693, 0.835], [-1.802, 0.835]], [[-1.802, 0.835], [-1.693, 0.835], [-2.036, 0.599], [-2.249, 0.566]],
    [[-2.249, 0.566], [-2.036, 0.599], [-1.941, 0.579], [-1.984, 0.511]], [[-0.559, 0.36], [-0.565, 0.369], [-1.23, 0.468], [-1.202, 0.36]], [[-1.202, 0.36], [-1.2, 0.35], [-0.755, 0.274], [-0.5, 0.274], [-0.559, 0.36]],
  ], WHITE, { out: near ? 0.008 : 0.014 });
  for (const [where, a, b, c, d] of [['left', 0.548, 0.15, 0.537, -0.15], ['right', -0.165, 0.225, -0.158, 0.522]]) {
    name(skin, where, 'rapid', [a, a + (b - a) * 0.67], 1.122, 0.062, SCARLET, { bold: 0.27, slant: 0.22, pale: 0xd98683 });
    name(skin, where, 'KL', [a + (b - a) * 0.69, b], 1.122, 0.062, INK, { bold: 0.31, slant: 0.22 });
    name(skin, where, 'On-Demand', [c, d], 1.0, 0.072, INK, { set: ROUND, bold: 0.28, slant: 0.14 });
  }
  if (!near) return;
  for (const [x, y, w, h] of [[-2.425, 1.192, 0.022, 0.026], [-1.474, 1.055, 0.056, 0.058], [-2.276, 0.65, 0.058, 0.056]]) pin(skin, x, y, w, h);
  put(skin, 'sides', [[-2.25, 1.834], [0.38, 1.834], [0.36, 1.857], [-2.25, 1.857]], WHITE);
}

// A round sign with a point, as for a place on a map. w, h: half as wide and as high as its round part.
function pin(skin, x, y, w, h) {
  put(skin, 'sides', [[...bow(x, y, w, h, -20, 200, 6), [x, y - h * 1.6]], round(x, y - h * 1.78, w * 0.36, 5, h * 0.17)], WHITE, { out: 0.008 });
  put(skin, 'sides', round(x, y, w * 0.6, 7, h * 0.62), BLUE, { out: 0.01 });
}

// ---------- what is seen only from near by ----------

function small(skin) {
  const strokes = matt(0x3c4a63);
  // The front: the bright line around the grille, bars, the plate, sensors, folds of the bumper, papers behind the glass.
  thin(skin, 'front', [[-0.46, 1.0], [-0.424, 0.846], [0, 0.846], [0.424, 0.846], [0.46, 1.0]], 0.014, CHROME);
  for (const y of [0.632, 0.592, 0.552]) skin.lay('front', rect(-0.47, 0.47, y - 0.007, y + 0.007), matt(0x3a3d40), { out: 0.006 });
  number(skin, 'front', 'RAPID 212', [0.205, -0.17], 0.39, 0.075, { bold: 0.17, out: 0.027 });
  for (const s of [-1, 1]) {
    const at = (ring) => ring.map(([a, b]) => [s * a, b]);
    for (const [y, a, b] of [[0.958, 0.115, 0.452], [0.904, 0.12, 0.438]]) skin.lay('front', at([[a, y - 0.011], [b, y - 0.011], [b, y + 0.011], [a, y + 0.011]]), CHROME, { out: 0.006 });
    put(skin, 'front', round(s * 0.418, 0.711, 0.018, 6), GAP);
    // The bumper steps back towards the fog lamps.
    put(skin, 'front', at([[0.473, 0.747], [0.548, 0.71], [0.591, 0.516], [0.501, 0.53]]), paint(0x122c72));
    put(skin, 'front', [at([[0.501, 0.53], [0.591, 0.516], [0.602, 0.48]]), at([[0.591, 0.516], [0.84, 0.521], [0.822, 0.473], [0.602, 0.48]])], paint(0x244ca8), { out: 0.009 });
    thin(skin, 'front', at([[0.499, 0.815], [0.493, 0.765], [0.473, 0.747]]), 0.007, FOLD);
    thin(skin, 'front', at([[0.548, 0.71], [0.658, 0.745], [0.827, 0.767]]), 0.007, FOLD);
    thin(skin, 'front', at([[0.24, 0.381], [0.585, 0.372]]), 0.012, GAP);
  }
  put(skin, 'front', [rect(-0.755, -0.68, 1.585, 1.63), rect(-0.765, -0.67, 1.505, 1.573)], matt(0x9fb0ba));

  // The rear: the plate, the words, the sign of the company, stickers, the edge of the lamps, the joints of the door.
  for (const [text, a, b, y] of [['RAPID', -0.11, 0.1, 0.9], ['212', -0.054, 0.074, 0.803]]) number(skin, 'rear', text, [a, b], y, 0.072, { bold: 0.18, out: 0.024 });
  motto(skin, 'rear', [-0.733, -0.153], 1.159, 0.036);
  put(skin, 'rear', round(0.036, 1.173, 0.07, 10, 0.042), PALE);
  put(skin, 'rear', round(0.036, 1.173, 0.05, 10, 0.038), INK, { out: 0.006 });
  put(skin, 'rear', [rect(-0.082, -0.02, 1.108, 1.118), rect(-0.006, 0.152, 1.108, 1.118)], matt(0xb9c4e2));
  address(skin, 'rear', 0.262, 0.311, 0.743, 1.176, 0.034);
  put(skin, 'rear', [[-0.545, 1.066], [0.565, 1.062], [0.552, 1.048], [-0.535, 1.05]], CHROME, { out: 0.034 });
  put(skin, 'rear', [rect(-0.663, -0.638, 1.722, 1.762), rect(0.638, 0.663, 1.722, 1.762)], matt(0xb8301c));
  thin(skin, 'sides', CORNER.slice(0, 5), 0.01, LINE);
  for (const s of [-1, 1]) {
    const at = (ring) => ring.map(([a, b]) => [s * a, b]);
    thin(skin, 'rear', at([[0.665, 2.2], [0.73, 2.077], [0.779, 1.95], [0.816, 1.834], [0.85, 1.687], [0.872, 1.558], [0.905, 1.345], [0.908, BELT]]), 0.008, SEAM);
    thin(skin, 'rear', at([[0.908, BELT], [0.911, 1.2]]), 0.008, FOLD);
    thin(skin, 'rear', at([[0.943, 1.2], [0.925, 1.199], ...LAMP.slice(2, 8), [0.943, 0.702]]), 0.01, LINE, 0.008);
    thin(skin, 'rear', at([[0.797, 0.7], [0.803, 0.53]]), 0.008, GAP);
    thin(skin, 'rear', at([[0.375, 1.01], [0.348, 0.856], [0.315, 0.747]]), 0.006, FOLD);
    thin(skin, 'rear', at([[0.792, 0.936], [0.586, 0.858], [0.372, 0.784], [0.28, 0.722]]), 0.007, paint(0x2c4ca6));
    put(skin, 'rear', at([[0.662, 0.447], [0.854, 0.444], [0.851, 0.418], [0.664, 0.421]]), matt(0x7d1712));
  }
  thin(skin, 'rear', [[-0.92, 0.531], [0, 0.531], [0.92, 0.531]], 0.01, GAP);
  thin(skin, 'rear', [[-0.28, 0.722], [0, 0.712], [0.28, 0.722]], 0.014, paint(0x3f63bb));
  put(skin, 'rear', rect(-0.779, -0.63, 0.731, 0.836), matt(0xb8332c), { out: 0.008 });
  put(skin, 'rear', [rect(-0.773, -0.636, 0.787, 0.83), rect(-0.773, -0.636, 0.737, 0.781)], PALE, { out: 0.01 });
  put(skin, 'rear', [rect(-0.76, -0.714, 0.797, 0.82), rect(-0.692, -0.647, 0.797, 0.82), rect(-0.738, -0.67, 0.749, 0.769)], strokes, { out: 0.012 });
  put(skin, 'rear', rect(0.4, 0.795, 0.694, 0.834), PALE, { out: 0.012 });
  put(skin, 'rear', [rect(0.496, 0.562, 0.747, 0.783), rect(0.575, 0.641, 0.747, 0.783), rect(0.654, 0.765, 0.747, 0.783), rect(0.53, 0.68, 0.806, 0.813)], strokes, { out: 0.015 });
  put(skin, 'rear', [rect(0.418, 0.476, 0.713, 0.782), rect(0.525, 0.745, 0.717, 0.732)], matt(0x7f9a93), { out: 0.015 });

  // The sides: the words, the board with the weights, the lines with the address of the company, joints of the doors, the rail of the sliding door, handles.
  for (const [where, a, b, c, d, e] of [['left', 0.627, -0.267, -1.366, -1.446, -2.146], ['right', -0.278, 0.632, -2.111, -2.034, -1.315]]) {
    motto(skin, where, [a, b], 1.971, 0.044);
    address(skin, where, c, d, e, 1.997, 0.052);
  }
  put(skin, 'sides', rect(-1.036, -0.7, 0.332, 0.44), GAP, { out: 0.016 });
  put(skin, 'sides', [0.404, 0.349].flatMap((y) => [[-1.02, -0.93], [-0.885, -0.8], [-0.775, -0.716]].map(([a, b]) => rect(a, b, y, y + 0.022))), matt(0xb9bcbc), { out: 0.02 });
  put(skin, 'left', ADDRESS.map(([a, b, y]) => rect(0.95 - a, 0.95 - b, y - 0.009, y + 0.009)), matt(0x9fabd4), { out: 0.006 });
  put(skin, 'right', ADDRESS.map(([a, b, y]) => rect(a, b, y - 0.009, y + 0.009)), matt(0x9fabd4), { out: 0.006 });
  thin(skin, 'sides', [[0.107, 0.4], [0.103, 0.537], [0.835, 0.544], [0.835, 0.295]], 0.006, paint(0x4258a6));
  for (const g of GAPS) thin(skin, 'sides', g, 0.007, GAP);
  thin(skin, 'sides', GUTTER, 0.018, SEAM);
  thin(skin, 'sides', [[-2.36, 1.94], [1.26, 1.936], [1.44, 1.884]], 0.006, SEAM);
  thin(skin, 'sides', [[-0.53, 1.096], [-0.68, 1.092], [-1.23, 1.082], [-1.76, 1.084]], 0.015, GAP, 0.012);
  thin(skin, 'sides', [[-0.6, 1.113], [-0.68, 1.111], [-1.23, 1.101], [-1.76, 1.103]], 0.022, paint(0x5a70b6), 0.005);
  thin(skin, 'sides', [[-0.66, 1.257], [-2.4, 1.248]], 0.009, paint(0x3a55ac));
  thin(skin, 'sides', [[-0.51, 1.037], [-1.8, 1.031]], 0.006, FOLD);
  thin(skin, 'sides', [[-0.49, 1.104], [0.75, 1.09]], 0.006, matt(0xa9acad));
  thin(skin, 'sides', [[1.26, 1.066], [1.62, 1.042], [2.15, 1.04]], 0.006, SEAM);
  for (const [line, mat] of FLARES) thin(skin, 'sides', line, 0.007, mat);
  thin(skin, 'sides', [[1.88, 0.452], [2.17, 0.437]], 0.009, matt(0x8d97b4));
  thin(skin, 'right', [[0.906, 0.85], [0.906, 0.756], [1.022, 0.765], [1.024, 0.85]], 0.006, FOLD); // the flap of the tank
  for (const x of [-1.04, -0.498]) thin(skin, 'sides', [[x, 1.83], [x, 1.268]], 0.01, matt(0x5a6063));
  // The handles: that of the front door lies, that of the sliding door stands. A dark edge, the bright handle, the gap behind it.
  put(skin, 'sides', [[[1.038, 1.192], [1.038, 1.257], [1.222, 1.248], [1.264, 1.223], [1.272, 1.189]], rect(0.686, 0.758, 1.117, 1.282)], matt(0x4a1512), { out: 0.007 });
  put(skin, 'sides', [[[1.046, 1.2], [1.046, 1.25], [1.217, 1.24], [1.253, 1.218], [1.262, 1.197]], rect(0.694, 0.75, 1.125, 1.274, 0.012, 1)], CHROME, { out: 0.02 });
  put(skin, 'sides', [rect(1.1, 1.2, 1.208, 1.22), rect(0.707, 0.739, 1.15, 1.252)], GAP, { out: 0.024 });

  // The roof has eight long grooves.
  for (const z of [0.085, 0.255, 0.425, 0.56]) for (const s of [-1, 1]) thin(skin, 'top', [[-2.28, s * z], [-1.95, s * z], [0.5, s * z]], 0.012, SEAM);
}

// The rim: from the middle six spokes that part in two, between them six nuts.
function alloy({ band, disc, piece }) {
  const deep = matt(0x17191b), tone = { hex: 0x9da3a6, kind: K.metal };
  band(tone, 0.665, 0.95, 0.605, 0.86);
  band(deep, 0.605, 0.86, 0.14, 0.1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, nut = a + Math.PI / 6;
    piece(tone, [[0.22, a - 0.4, 0.8], [0.37, a - 0.25, 0.82], [0.37, a + 0.25, 0.82], [0.22, a + 0.4, 0.8]]);
    for (const s of [-1, 1]) piece(tone, [[0.36, a, 0.82], [0.36, a + s * 0.255, 0.82], [0.615, a + s * 0.33, 0.85], [0.615, a + s * 0.19, 0.85]]);
    piece(deep, [[0.165, nut - 0.17, 0.84], [0.225, nut - 0.12, 0.84], [0.225, nut + 0.12, 0.84], [0.165, nut + 0.17, 0.84]]);
  }
  disc(tone, 0.24, 0.81);
  piece(dark(0x131a30), Array.from({ length: 8 }, (_, i) => [0.085, (i / 8) * Math.PI * 2, 0.86]));
}

// The dark room around a wheel, behind its opening.
function well(pen, skin, ring, s) {
  const mat = matt(0x101113), deep = ring.map(([x, y]) => [x, y, s * 0.71]), mouth = ring.map(([x, y]) => { const on = skin.spot(s > 0 ? 'right' : 'left', x, y); return on ? on.p.map((v, i) => v - on.n[i] * 0.005) : [x, y, s * 0.89]; });
  const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  for (let i = 1; i < ring.length; i++) pen.look(mat, [deep[i - 1], deep[i], mouth[i], mouth[i - 1]], [x - (ring[i - 1][0] + ring[i][0]) / 2, 0.35 - (ring[i - 1][1] + ring[i][1]) / 2, 0]);
  pen.look(mat, deep, [0, 0, s]);
}

// A wiper: its arm from the foot to the end, and the blade. Both lie on the glass.
function blade(pen, skin, where, arm, rubber) {
  const on = (points, far) => points.map(([a, b]) => { const { p, n } = skin.spot(where, a, b); return p.map((v, i) => v + n[i] * far); }), a = on(arm, 0.03), b = on(rubber, 0.014);
  for (let i = 1; i < a.length; i++) pen.tube(GAP, a[i - 1], a[i], 0.013, 0.011, 3, false);
  pen.tube(GAP, b[0], b[1], 0.011, 0.01, 3, false);
}

// The mirrors stand on a short arm at the front corner of the door window, with a small lamp in them.
function mirror(pen, s, near) {
  const x = 1.955, y = 1.445, z = s * 1.04;
  pen.pod(BLACK, z, [[x - 0.095, y, 0.1, 0.075], [x - 0.01, y, 0.115, 0.09], [x + 0.05, y, 0.105, 0.08], [x + 0.08, y - 0.01, 0.07, 0.055]], near ? 8 : 6, 0.5);
  pen.tube(BLACK, [2.03, 1.345, s * 0.9], [1.96, 1.36, s * 1.0], 0.035, 0.03, near ? 6 : 4, false);
  if (!near) return;
  pen.box({ hex: 0x5d6970, kind: K.dark }, x - 0.1, x - 0.096, y - 0.075, y + 0.08, z - 0.06, z + 0.06, 'x');
  for (const [[a, b], [c, d]] of [[[0.085, -0.005], [0.083, 0.055]], [[0.083, 0.055], [0.03, 0.094]]]) pen.look(turn(s, 0xc9b9a0), [[x + a, y - 0.075, z + s * b], [x + c, y - 0.075, z + s * d], [x + c, y - 0.056, z + s * d], [x + a, y - 0.056, z + s * b]], [1, 0, s * 0.5]);
}

// ---------- the inside ----------

// The driver on the right and a seat on the left, behind them four rows with a way between them. The walls are a second, simpler skin seen from inside.
function within(pen) {
  const FLOOR = 0.705, tone = inside(0x777a79), dull = inside(0x33363a), cloth = inside(0x2d3036); // the floor lies just above the tyres
  const bend = [[0.81, 1], [1.83, 0.47], [2.1, 0.4]], walls = rounder(new Skin({
    ends: [-2.7, 2.7],
    side: [[0.81, 0.955], [1.83, 0.844], [2.1, 0.75]],
    nose: [[0.81, 0.06], [1.39, 0.32], [1.83, 0.9], [2.1, 1.4]],
    tail: [[0.81, 0.03], [1.83, 0.13], [2.1, 0.21]],
    front: [[0, 0], [0.52, 0.046], [0.84, 0.178], [HALF, 0.446]],
    rear: [[0, 0], [0.86, 0.05], [HALF, 0.155]],
    bend,
  }, tone), bend);
  // Above they are lit like the ceiling, as if they were round there: they lie nearly along the rays of the sun, and the coarse shadow of the ceiling would draw stripes on them.
  for (const { ring } of walls.inner) for (const v of ring) if (v.p[1] > 2.05) v.n = [0, 1, 0];
  // Their openings are a little smaller than the panes: otherwise one could look past them between the walls and the skin.
  const holes = PANES.map((ring) => { const x = ring.map((p) => p[0]), y = ring.map((p) => p[1]); return rect(Math.min(...x) + 0.06, Math.max(...x) - 0.06, Math.min(...y) + 0.02, Math.max(...y) - 0.02); });
  walls.cut('sides', [...holes, [[1.115, 1.775], [1.19, 1.44], [1.45, 1.4], [1.85, 1.365], [1.85, 1.49], [1.64, 1.68], [1.4, 1.77]]], null);
  walls.cut('front', grown(SIGHT, -0.05), null).cut('rear', grown(WINDOW, -0.06), null);
  walls.faces = [];
  walls.draw(pen, { lining: tone, deep: 0.02, up: 2 }); // the ceiling as well
  pen.look(dull, [[-2.62, FLOOR, -0.7], [2, FLOOR, -0.7], [2, FLOOR, 0.7], [-2.62, FLOOR, 0.7]], [0, 1, 0]);
  pen.look(tone, [[-2.62, FLOOR, -0.7], [-2.62, FLOOR, 0.7], [-2.62, 0.85, 0.7], [-2.62, 0.85, -0.7]], [1, 0, 0]);
  for (const s of [-1, 1]) {
    // A low box along the walls, over the wheels.
    pen.look(tone, [[-2.62, FLOOR, s * 0.7], [2, FLOOR, s * 0.7], [2, 0.835, s * 0.7], [-2.62, 0.835, s * 0.7]], [0, 0, -s]);
    pen.look(tone, [[-2.62, 0.835, s * 0.7], [2, 0.835, s * 0.7], [2, 0.835, s * 0.94], [-2.62, 0.835, s * 0.94]], [0, 1, 0]);
    pen.look(inside(0x5c6062), [[1.7, 1.85, s * 0.08], [1.66, 1.85, s * 0.62], [1.84, 1.72, s * 0.6], [1.88, 1.72, s * 0.08]], [1, 1, 0]); // the sun visors
  }
  pen.box(BLACK, 1.8, 1.82, 1.7, 1.765, -0.11, 0.11, 'xXYy');
  const dash = matt(0x2b2e32);
  pen.look(dash, [[1.8, FLOOR, -0.93], [1.8, FLOOR, 0.93], [1.8, 1.4, 0.91], [1.8, 1.4, -0.91]], [-1, 0, 0]);
  pen.look(dash, whole([[2.25, 0], [2.23, 0.78], [2.04, 0.91], [1.8, 0.91]].map(([x, z]) => [z, x])).map(([z, x]) => [x, 1.4, z]), [0, 1, 0]);
  const hood = [[0.19, 1.39], [0.3, 1.47], [0.45, 1.505], [0.6, 1.47], [0.7, 1.39]]; // over the instruments
  for (let i = 1; i < 5; i++) { const [[z, y], [w, v]] = [hood[i - 1], hood[i]]; pen.look(matt(0x25282c), [[1.82, y, z], [2.08, y, z], [2.08, v, w], [1.82, v, w]], [0, 1, 0]); }
  for (const [x, out] of [[1.83, -1], [2.08, 1]]) pen.look(matt(0x1b1d20), hood.map(([z, y]) => [x, y, z]), [out, 0, 0]);
  for (const [x, up, places] of [[1.0, 0.12, [0.5, -0.5]], [0.1, 0, [0.6, 0.12, -0.6]], [-0.72, 0, [0.6, 0.12, -0.6]], [-1.5, 0, [0.6, 0.12, -0.6]], [-2.2, 0, [0.63, 0.21, -0.21, -0.63]]]) {
    for (const z of places) {
      const w = up ? 0.25 : 0.2, y = 0.6 + up, back = [[x - 0.04, y + 0.35, w], [x - 0.17, y + 0.84, w - 0.02]].map(([a, b, c]) => [[a, b, z - c], [a + 0.1, b, z - c], [a + 0.1, b, z + c], [a, b, z + c]]);
      pen.box(cloth, x, x + 0.44, y + 0.3, y + 0.43, z - w, z + w, 'XY');
      pen.skin(cloth, back, { caps: false });
      pen.look(cloth, back[1], [0, 1, 0]);
      pen.box(cloth, x - 0.2, x - 0.1, y + 0.87, y + 1.03, z - 0.12, z + 0.12, 'xXzZ');
    }
  }
  const hub = [1.68, 1.4, 0.5];
  steeringWheel(pen, hub, 0.2, 0.75);
  driver(pen, 1.07, 1.08, 1.6, 0.5, hub, 0.2);
}

export const van = {
  id: 'van', name: 'Rapid KL On-Demand van, Foton View CS2', length: 5.39, width: 1.92, height: 2.285, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR, colors: [[0xffffff, 1]], leans: false,
  eye: { x: 1.09, y: 1.6, z: 0.5 }, make: body,
};
