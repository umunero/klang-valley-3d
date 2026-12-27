// The six ways down into Masjid Jamek (KJ13), each with a look of its own. What each real one looks like stands in the table "Entrances, the raised
// station, the river side" in docs/places/masjidjamek.md; sizes and colours are by eye. E is the main entrance, F the one under the big canopy.
//
// x runs down the stairs, z to the right, y = 0 is the ground at the entrance. The stairs are there already, from -3.3 to 3.8, with stone walls
// beside them that are W away from the middle. People walk in from x = -5.

import { KIND } from '../../world/build.js';

export const W = 2.2; // half the width of the walls beside the stairs
const BLUE = 0x1f3f8f, CONCRETE = 0xa7a9a8, DARK = 0x3b3e42, STEEL = 0x8d959a, RED = 0xa8241e, GOLD = 0x9a742c, LAMP = 0xfff4dc;
const SIDES = 'xXyYzZ';

// A board across the stairs for those who look along x (to = 1) or against it (to = -1): w wide, h high, its lower edge at y.
function across(t, signs, part, x, y, z, w, h, to) {
  signs.add([[x, y, z + (to * w) / 2], [x, y, z - (to * w) / 2], [x, y + h, z - (to * w) / 2], [x, y + h, z + (to * w) / 2]].map((p) => t.move(...p)), part);
}

// The name of the station, for those who come in and those who come out.
function nameBoard(t, x, y, part = null, w = 3.6, h = 0.5) {
  const signs = part ? t.signs : t.station.signs, what = part ? t.part(part) : t.station.part('front');
  t.b.use(DARK, KIND.paint, { night: 0.5 }).box(x - 0.02, x + 0.08, y - 0.05, y + h + 0.05, -w / 2 - 0.05, w / 2 + 0.05, SIDES);
  across(t, signs, what, x - 0.035, y, 0, w, h, -1);
  across(t, signs, what, x + 0.095, y, 0, w, h, 1);
}

// The letter of the exit on a post of its own, right of the way in. The station has boards for A to D; E and F bring theirs.
function letter(t, x, z) {
  const own = !'ABCD'.includes(t.exit), signs = own ? t.signs : t.station.signs, part = own ? t.part(`exit${t.exit}`) : t.station.part('exit');
  const y = t.high(x, z);
  t.b.use(DARK, KIND.steel, { night: 0.5 }).box(x - 0.05, x + 0.05, y - 0.3, y + 3.25, z - 0.05, z + 0.05, 'xXYzZ');
  across(t, signs, part, x - 0.065, y + 2.65, z, 1.12, 0.56, -1);
  across(t, signs, part, x + 0.065, y + 2.65, z, 1.12, 0.56, 1);
  t.wall(x - 0.06, z, x + 0.06, z, y - 0.5, y + 3);
}

// A strip of light under a roof.
const lamp = (t, x0, x1, y, z = 0) => t.b.use(LAMP, 0, { glow: 0.8 }).box(x0, x1, y - 0.05, y, z - 0.08, z + 0.08, 'xXyzZ');

// A round column that people walk around.
function column(t, x, z, top, r, hex) {
  const y = t.high(x, z);
  t.b.use(hex, KIND.paint, { night: 0.55, lit: 0.04 }).tube([x, y - 0.3, z], [x, top, z], r, r, t.plain ? 6 : 12, false);
  for (const [a, c, d, e] of [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]]) t.wall(x + a, z + c, x + d, z + e, y - 0.5, y + 3);
}

// A: the stairs begin in the foot of a grey concrete building with a blue band. A painting of a tiger stands on the left.
function concrete(t) {
  const { b } = t, grey = { night: 0.35, lit: 0.03 };
  b.use(CONCRETE, KIND.concrete, grey);
  for (const k of [-1, 1]) b.box(-3.3, 4.5, 0.95, 3.1, k * (W - 0.3), k * W, 'xXzZ');
  b.box(4.2, 4.5, 0.95, 3.1, -(W - 0.3), W - 0.3, 'xX');
  b.box(-3.6, 4.6, 3.8, 6.4, -W - 0.05, W + 0.05, SIDES);
  b.use(BLUE, KIND.paint, { night: 0.55 }).box(-3.68, 4.68, 3.1, 3.8, -W - 0.12, W + 0.12, SIDES);
  if (!t.plain) {
    b.use(DARK, KIND.glass, { night: 0.2 });
    for (const z of [-1.35, 0, 1.35]) b.box(-3.62, -3.6, 4.4, 5.8, z - 0.45, z + 0.45, 'x'); // windows
    b.use(0x6f7170, KIND.concrete, grey).box(-3.66, 4.66, 6.4, 6.55, -W - 0.1, W + 0.1, SIDES);
  }
  lamp(t, -2.8, 3.8, 3.09);
  nameBoard(t, -3.72, 3.2);
  // The painting, on two legs.
  const z = -W - 0.85, y = t.high(-3.4, z);
  b.use(DARK, KIND.steel, { night: 0.4 });
  for (const k of [-1, 1]) b.box(-3.42, -3.36, y - 0.3, y + 0.55, z + k * 0.6 - 0.04, z + k * 0.6 + 0.04, 'xXzZ');
  b.box(-3.42, -3.36, y + 0.5, y + 2.5, z - 0.75, z + 0.75, SIDES);
  across(t, t.signs, t.part('tiger'), -3.435, y + 0.55, z, 1.4, 1.9, -1);
  t.wall(-3.39, z - 0.75, -3.39, z + 0.75, y - 0.5, y + 2.5);
  letter(t, -3.4, W + 0.7);
}

// B: a covered stair: thin steel posts and a metal roof that goes down with the stairs.
function covered(t) {
  const { b } = t, roof = (x) => 3.35 - (x + 3.6) * 0.07;
  b.use(STEEL, KIND.steel, { night: 0.5 });
  for (const x of t.plain ? [-3.2, 0.6, 4.4] : [-3.2, -0.65, 1.9, 4.4]) for (const k of [-1, 1]) b.box(x - 0.05, x + 0.05, 0.95, roof(x), k * (W - 0.16), k * (W - 0.06), 'xXzZ');
  for (const k of [-1, 1]) b.beam([-3.6, roof(-3.6), k * (W - 0.11)], [4.7, roof(4.7), k * (W - 0.11)], 0.1, 0.12);
  const slope = (lift, hex, kind, down) => {
    const f = [[-3.6, roof(-3.6) + lift, -W - 0.2], [-3.6, roof(-3.6) + lift, W + 0.2], [4.7, roof(4.7) + lift, W + 0.2], [4.7, roof(4.7) + lift, -W - 0.2]];
    b.use(hex, kind, { night: 0.45, lit: down ? 0.2 : 0 }).face(down ? f.reverse() : f);
  };
  slope(0.18, 0x7c878d, KIND.ribs, false);
  slope(0.08, 0xd9dcdc, KIND.panel, true);
  for (let x = -2.4; x < 4; x += 2.6) lamp(t, x, x + 1.2, roof(x + 1.2) + 0.06);
  nameBoard(t, -3.55, 2.68);
  letter(t, -3.6, W + 0.7);
}

// C: a tall grey wall with cladding, with a ramp beside the stairs.
function wall(t) {
  const { b } = t;
  b.use(0x8e9296, KIND.panel, { night: 0.35, lit: 0.03 }).box(-3.6, 4.7, -0.3, 6.2, W, W + 0.35, SIDES);
  b.use(0x5d6165, KIND.paint, { night: 0.25 });
  for (let x = -2.2; x < 4.6; x += t.plain ? 2.8 : 1.4) b.box(x - 0.02, x + 0.02, 0.95, 6.2, W - 0.015, W, 'xXz'); // the joints of the cladding
  if (!t.plain) for (const y of [2.6, 4.4]) b.box(-3.6, 4.7, y - 0.02, y + 0.02, W - 0.02, W, 'yYz');
  b.box(-3.65, 4.75, 6.2, 6.32, W - 0.05, W + 0.4, SIDES);
  t.wall(-3.6, W + 0.35, 4.7, W + 0.35, -1, 3);
  t.wall(-3.6, W, -3.6, W + 0.35, -1, 3);
  t.wall(4.7, W, 4.7, W + 0.35, -1, 3);
  // The ramp, along the other side: it goes up towards the back. Nobody walks on it.
  const z0 = -W - 1.3, z1 = -W, y = t.high(-3.3, z0);
  b.use(0x9b9a94, KIND.concrete, { night: 0.4 });
  b.face([[-3.3, y + 0.02, z0], [-3.3, y + 0.02, z1], [4.5, y + 0.95, z1], [4.5, y + 0.95, z0]]);
  b.face([[-3.3, y - 0.3, z0], [-3.3, y + 0.02, z0], [4.5, y + 0.95, z0], [4.5, y - 0.3, z0]]);
  b.face([[4.5, y - 0.3, z0], [4.5, y + 0.95, z0], [4.5, y + 0.95, z1], [4.5, y - 0.3, z1]]);
  b.use(STEEL, KIND.steel, { night: 0.5 }).beam([-3.3, y + 0.95, z0 + 0.08], [4.5, y + 1.9, z0 + 0.08], 0.07, 0.06);
  for (let x = -3.25; x < 4.5; x += 1.55) b.box(x - 0.025, x + 0.025, y, y + 0.96 + (x + 3.3) * 0.122, z0 + 0.055, z0 + 0.105, 'xXzZ');
  for (const [a, c, d, e] of [[-3.3, z0, 4.5, z0], [-3.3, z0, -3.3, z1], [4.5, z0, 4.5, z1]]) t.wall(a, c, d, e, y - 0.5, y + 2);
  // A frame of steel over the way in carries the name.
  b.use(DARK, KIND.steel, { night: 0.5 }).box(-3.45, -3.33, 0.9, 3.3, -W + 0.02, -W + 0.14, 'xXzZ').box(-3.45, -3.33, 3.2, 3.3, -W + 0.02, W, SIDES);
  nameBoard(t, -3.47, 2.65);
  letter(t, -3.6, -1.75 - W);
}

// A palm in a pot: a stem and drooping fronds.
function palm(t, x, z) {
  const { b } = t, y = t.high(x, z), top = y + 3.1;
  b.use(0x6e5d48, KIND.paint, { night: 0.45 }).tube([x, y - 0.2, z], [x, top, z], 0.13, 0.09, t.plain ? 5 : 8, false);
  b.use(0x5c5f61, KIND.concrete, { night: 0.35 }).box(x - 0.32, x + 0.32, y - 0.2, y + 0.45, z - 0.32, z + 0.32, 'xXYzZ');
  const n = t.plain ? 5 : 9;
  b.use(0x2f7a35, KIND.paint, { night: 0.45 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + x, c = Math.cos(a), s = Math.sin(a);
    const at = (r, lift, side) => [x + c * r - s * side, top + lift, z + s * r + c * side];
    for (const f of [[at(0.05, 0, 0), at(0.75, 0.5, 0.2), at(0.75, 0.5, -0.2)], [at(0.75, 0.5, -0.2), at(0.75, 0.5, 0.2), at(1.5, 0.05, 0)]]) {
      b.face(f);
      b.face(f.map(([p, q, r]) => [p, q - 0.012, r]).reverse()); // from below
    }
  }
  for (const k of [-0.32, 0.32]) {
    t.wall(x - 0.32, z + k, x + 0.32, z + k, y - 0.5, y + 2);
    t.wall(x + k, z - 0.32, x + k, z + 0.32, y - 0.5, y + 2);
  }
}

// D: a big curved roof of glass on red steel, red rails beside the stairs, and palms.
function glass(t) {
  const { b, g } = t, half = W + 0.7, n = t.plain ? 6 : 12;
  const arc = (x, lift = 0) => Array.from({ length: n + 1 }, (_, i) => {
    const k = (i / n) * 2 - 1;
    return [x, 3.0 + lift + 2.1 * (1 - k * k), k * half];
  });
  g.use(0xb4d6de, KIND.glass, { glow: 0.08 }).skin([arc(-4.2, 0.08), arc(4.8, 0.08)], { closed: false });
  b.use(RED, KIND.paint, { night: 0.55, lit: 0.04 });
  for (const x of t.plain ? [-4.2, 0.3, 4.8] : [-4.2, -1.95, 0.3, 2.55, 4.8]) {
    const ring = arc(x);
    for (let i = 1; i < ring.length; i++) b.beam(ring[i - 1], ring[i], 0.14, 0.14);
  }
  for (const k of [-1, 1]) b.beam([-4.2, 3.0, k * half], [4.8, 3.0, k * half], 0.18, 0.18);
  b.beam([-4.2, 5.1, 0], [4.8, 5.1, 0], 0.12, 0.12);
  for (const x of [-2.9, 3.9]) for (const k of [-1, 1]) column(t, x, k * half, 3.0, 0.1, RED);
  // The rails beside the stairs.
  b.use(RED, KIND.paint, { night: 0.55 });
  for (const k of [-1, 1]) {
    b.beam([-3.3, 1.2, k * (W - 0.3)], [4.5, 1.2, k * (W - 0.3)], 0.08, 0.08);
    for (let x = -3.25; x < 4.5; x += t.plain ? 2.55 : 1.1) b.box(x - 0.03, x + 0.03, 0.95, 1.2, k * (W - 0.33), k * (W - 0.27), 'xXzZ');
  }
  for (const x of [-1.6, 2.2]) lamp(t, x, x + 1.4, 5.02);
  b.use(RED, KIND.paint, { night: 0.55 });
  for (const k of [-1, 1]) b.box(-4.2, -4.14, 3.0, 3.3 + 1.5, k * 1.1 - 0.03, k * 1.1 + 0.03, 'xXzZ'); // the board hangs on two rods
  nameBoard(t, -4.24, 2.8);
  for (const [x, z] of t.plain ? [[-2, half + 0.6], [1.5, -half - 0.6]] : [[-2, half + 0.6], [2, half + 0.6], [0.4, -half - 0.6]]) palm(t, x, z);
  letter(t, -4.4, W + 0.9);
}

// E, the main entrance: a low flat canopy with a gold-brown edge, round deep-blue columns and a big blue name plate.
function main(t) {
  const { b } = t, half = W + 0.75, y = 3.25;
  b.use(GOLD, KIND.paint, { night: 0.55, lit: 0.04 }).box(-4.4, 4.9, y, y + 0.55, -half, half, 'xXzZ');
  b.use(0x6d6f70, KIND.concrete, { night: 0.3 }).box(-4.4, 4.9, y + 0.45, y + 0.55, -half, half, 'Y');
  b.use(0xe8e6df, KIND.panel, { night: 0.55, lit: 0.22 }).box(-4.4, 4.9, y, y + 0.1, -half, half, 'y');
  for (const x of t.plain ? [-3.7, 4.2] : [-3.7, 0.25, 4.2]) for (const k of [-1, 1]) column(t, x, k * (W + 0.3), y + 0.02, 0.24, BLUE);
  for (const x of [-3, 0, 2.6]) lamp(t, x, x + 1.3, y - 0.001);
  nameBoard(t, -4.46, 2.62, 'plate', 4.2, 0.86);
  letter(t, -4.2, half + 0.7);
}

// F: a big sloped concrete canopy on blue columns, much higher than the others.
function canopy(t) {
  const { b } = t, half = W + 1.4, roof = (x) => 6.4 - (x + 5.2) * 0.22;
  const corners = (lift) => [[-5.2, roof(-5.2) + lift, -half], [-5.2, roof(-5.2) + lift, half], [5.6, roof(5.6) + lift, half], [5.6, roof(5.6) + lift, -half]];
  const low = corners(0), up = corners(0.5);
  b.use(0xb9bab5, KIND.concrete, { night: 0.35 }).face(up);
  b.use(0xa9aaa5, KIND.concrete, { night: 0.45, lit: 0.12 }).face([...low].reverse());
  b.use(0x97989a, KIND.concrete, { night: 0.35 });
  for (let i = 0; i < 4; i++) b.face([up[i], low[i], low[(i + 1) % 4], up[(i + 1) % 4]]);
  for (const x of [-3.8, 4.4]) {
    for (const k of [-1, 1]) column(t, x, k * (W + 0.8), roof(x) + 0.02, 0.32, BLUE);
    b.use(BLUE, KIND.paint, { night: 0.45 }).box(x - 0.14, x + 0.14, roof(x) - 0.34, roof(x) - 0.06, -W - 0.8, W + 0.8, 'xXyzZ');
  }
  lamp(t, -2, 0, roof(0) - 0.03, -1);
  lamp(t, 1, 3, roof(3) - 0.03, 1);
  // The name hangs under the roof.
  b.use(DARK, KIND.steel, { night: 0.4 });
  for (const k of [-1, 1]) b.box(-3.84, -3.8, 3.2, roof(-3.8) - 0.3, k * 1.3 - 0.02, k * 1.3 + 0.02, 'xXzZ');
  nameBoard(t, -3.9, 2.7);
  letter(t, -4.6, half + 0.4);
}

// Which letter has which look, and how far each reaches: [from, to along the stairs, to the left, to the right]. With its post.
export const LOOKS = {
  A: { build: concrete, reach: [-3.8, 4.7, -W - 1.65, W + 1.3] },
  B: { build: covered, reach: [-3.7, 4.7, -W - 0.2, W + 1.3] },
  C: { build: wall, reach: [-3.7, 4.8, -W - 2.35, W + 0.4] },
  D: { build: glass, reach: [-4.5, 4.8, -W - 1.65, W + 1.65] },
  E: { build: main, reach: [-4.5, 4.9, -W - 0.75, W + 2.05] },
  F: { build: canopy, reach: [-5.2, 5.6, -W - 1.4, W + 2.4] },
};

export const entrances = Object.fromEntries(Object.entries(LOOKS).map(([name, { build }]) => [name, { w: W, stairs: true, build }]));

// ---------- the boards ----------

const post = (name) => ({
  w: 256, h: 128,
  paint(g, w, h) {
    g.fillStyle = '#f2c417';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#15181d';
    g.fillRect(18, 18, 92, 92);
    g.fillStyle = '#f2c417';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = '800 74px "Segoe UI", Arial, sans-serif';
    g.fillText(name, 64, 68);
    g.textAlign = 'left';
    g.fillStyle = '#15181d';
    g.font = '700 40px "Segoe UI", Arial, sans-serif';
    g.fillText('Exit', 126, 44);
    g.font = '400 32px "Segoe UI", Arial, sans-serif';
    g.fillText('Keluar', 126, 88);
  },
});

// A tiger's head, painted here: the real painting is not copied, and what it shows beyond a tiger is not known.
function tiger(g, w, h) {
  const s = w / 280, shape = (hex, points) => {
    g.fillStyle = hex;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)));
    g.closePath();
    g.fill();
  };
  const both = (hex, points) => {
    shape(hex, points);
    shape(hex, points.map(([x, y]) => [280 - x, y]));
  };
  g.fillStyle = '#2d5a3d';
  g.fillRect(0, 0, w, h);
  both('#d9741c', [[40, 130], [46, 62], [112, 98]]); // ears
  both('#2a1a10', [[56, 114], [58, 82], [92, 100]]);
  shape('#e8861f', [[140, 82], [228, 116], [256, 214], [214, 308], [140, 342], [66, 308], [24, 214], [52, 116]]);
  both('#f4ead8', [[36, 226], [104, 240], [140, 276], [140, 340], [72, 306]]); // cheeks and chin
  both('#f4ead8', [[70, 160], [112, 152], [126, 180], [84, 186]]); // around the eyes
  both('#e8c531', [[84, 172], [104, 160], [120, 176], [100, 183]]);
  both('#15181d', [[100, 164], [106, 172], [101, 181], [95, 172]]);
  for (const stripe of [[[140, 92], [150, 100], [140, 146], [130, 100]], [[96, 100], [112, 108], [124, 142]], [[62, 126], [104, 140], [66, 140]],
    [[32, 184], [84, 204], [34, 202]], [[30, 228], [78, 236], [42, 250]], [[50, 270], [92, 268], [62, 288]]]) {
    both('#1d120b', stripe);
  }
  shape('#c26560', [[116, 232], [164, 232], [140, 258]]); // nose and mouth
  both('#2a1a10', [[138, 256], [142, 256], [142, 284], [108, 298], [106, 292], [138, 278]]);
}

export const BOARDS = {
  plate: {
    w: 840, h: 172,
    paint(g, w, h) {
      g.fillStyle = '#1f3f8f';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.font = '800 96px "Segoe UI", Arial, sans-serif';
      g.fillText('MASJID JAMEK', w / 2, h * 0.42);
      g.font = '600 38px "Segoe UI", Arial, sans-serif';
      g.fillText('Stesen LRT  ·  LRT Station', w / 2, h * 0.8);
    },
  },
  exitE: post('E'),
  exitF: post('F'),
  tiger: { w: 280, h: 380, paint: tiger },
};
