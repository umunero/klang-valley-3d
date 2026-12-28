// The four ways down from the street to the MRT station Maluri: the pavilions A, B and D beside Jalan Cheras, and the doors of the
// passage to AEON. Looked at in photos of Wikimedia Commons (25 December 2026, docs/places/maluri.md): a flat white roof with a deep fascia of
// pale panels and a dark soffit with round lamps, tall columns clad in grey panels, glass walls, a black plinth, and over the opening a grey beam
// with the name "AEON Maluri" and the green tag "22". Entrance A has a portal of two thick dark columns and a deep beam that says
// "Pintu A | Jln Cheras & Jln Jejaka". The size of each pavilion is that of its map building (OpenStreetMap): A 36 x 16 m, B 54 x 16 m, D 27 x 17 m.
// Simplified: only the part in front of the stairs is open; the rest of each pavilion is a closed box. x runs down the stairs, z to the right.

import { KIND } from '../../world/build.js';
import { LAMP, board } from '../parts.js';

const NIGHT = '#15181d', GREEN = '#1c9b4a';
const WHITE = 0xe6e9eb, FASCIA = 0xf1f3f4, SOFFIT = 0x373a3e, COLUMN = 0xc9cfd2, CHARCOAL = 0x4a5056, PLINTH = 0x2a2b2e, GLASS_FRAME = 0x2c3034;
const SQUARES = ['#f2c230', '#2f6fd0', '#2fa05a', '#f4f4f0', '#d9d9d4'];

const words = (g, text, x, y, size, color, align = 'left', weight = 600) => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
};

// The name over the opening: white plate, the name, and the green tag with the number of the station.
const nameplate = (w) => ({ w, h: 96, paint(g, pw, ph) {
  g.fillStyle = '#eceeef';
  g.fillRect(0, 0, pw, ph);
  g.fillStyle = '#c2c7ca';
  g.fillRect(0, ph * 0.9, pw, ph * 0.1);
  words(g, 'AEON Maluri', pw * 0.06, ph * 0.5, ph * 0.52, NIGHT, 'left', 700);
  g.fillStyle = GREEN;
  g.beginPath();
  g.roundRect(pw * 0.8, ph * 0.18, pw * 0.14, ph * 0.62, ph * 0.1);
  g.fill();
  words(g, '22', pw * 0.87, ph * 0.5, ph * 0.46, '#ffffff', 'center', 800);
} });

const letter = (ch) => ({ w: 128, h: 128, paint(g, w, h) {
  g.fillStyle = '#f2b705';
  g.fillRect(0, 0, w, h);
  words(g, ch, w / 2, h * 0.54, h * 0.8, NIGHT, 'center', 800);
} });

export const boards = {
  nameplate: nameplate(640),
  // On the deep beam of the portal at A: dark grey, the name of the exit and the streets.
  portalA: { w: 720, h: 90, paint(g, w, h) {
    g.fillStyle = '#50565b';
    g.fillRect(0, 0, w, h);
    words(g, 'Pintu A', w * 0.06, h * 0.52, h * 0.46, '#f2f4f5', 'left', 700);
    g.fillStyle = '#8d9499';
    g.fillRect(w * 0.27, h * 0.2, 3, h * 0.6);
    words(g, 'Jln Cheras & Jln Jejaka', w * 0.3, h * 0.52, h * 0.4, '#f2f4f5', 'left', 500);
  } },
  letterA: letter('A'), letterB: letter('B'), letterD: letter('D'),
  // AEON's own door: the name in magenta plain letters over the way down to the MRT.
  aeonDoor: { w: 640, h: 120, paint(g, w, h) {
    g.fillStyle = '#f4f2f3';
    g.fillRect(0, 0, w, h);
    words(g, 'AEON', w * 0.05, h * 0.5, h * 0.74, '#c4177c', 'left', 800);
    words(g, 'MRT Maluri', w * 0.5, h * 0.36, h * 0.3, NIGHT, 'left', 700);
    words(g, 'Underground passage', w * 0.5, h * 0.7, h * 0.22, '#4a4d50', 'left', 500);
  } },
  mosaicBack: { w: 360, h: 180, paint(g, w, h) {
    const n = 6, s = h / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < Math.ceil(w / s); x++) {
      g.fillStyle = SQUARES[(x * 5 + y * 3 + ((x * y) % 3)) % SQUARES.length];
      g.fillRect(x * s, y * s, s - 1.5, s - 1.5);
    }
  } },
};

// People bump into a box.
const block = (t, x0, x1, z0, z1, lo, hi) => {
  t.wall(x0, z0, x1, z0, lo, hi); t.wall(x1, z0, x1, z1, lo, hi);
  t.wall(x1, z1, x0, z1, lo, hi); t.wall(x0, z1, x0, z0, lo, hi);
};

// A column clad in pale panels, with a black foot, from the ground (or below, on a slope) up to y1.
function column(t, x, z, wide, deep, y1) {
  const { b, high } = t, low = Math.min(high(x - wide, z - deep), high(x + wide, z + deep), 0) - 0.3;
  b.use(PLINTH, KIND.tile, { night: 0.35 }).box(x - wide - 0.03, x + wide + 0.03, low, 0.5, z - deep - 0.03, z + deep + 0.03, 'xXYzZ');
  b.use(COLUMN, KIND.panel, { night: 0.5, lit: 0.04 }).box(x - wide, x + wide, 0.5, y1, z - deep, z + deep, 'xXzZ');
  block(t, x - wide, x + wide, z - deep, z + deep, -0.5, y1);
}

// The roof: a white slab with a deep fascia, a dark soffit with round lamps in rows, from x0 to x1 and across the whole width.
function roof(t, x0, x1, w, y, { thick = 0.45, lamps = 0 } = {}) {
  const { b, plain } = t;
  b.use(FASCIA, KIND.panel, { night: 0.5, lit: 0.08 }).box(x0, x1, y, y + thick, -w, w, 'xXYzZ');
  b.use(SOFFIT, KIND.louver, { night: 0.4, lit: 0.05 });
  b.box(x0 + 0.02, x1 - 0.02, y - 0.03, y, -w + 0.02, w - 0.02, 'y');
  if (plain || !lamps) return;
  b.use(LAMP, 0, { glow: 0.9 });
  for (let x = x0 + 1.2; x < Math.min(x1, x0 + lamps) - 0.5; x += 2.4) for (let z = -w + 1.4; z < w - 0.5; z += 2.8) b.box(x - 0.1, x + 0.1, y - 0.06, y - 0.03, z - 0.1, z + 0.1, 'y');
}

// The closed rest of a pavilion behind its stairs: panels, and on the long sides patches of mosaic.
function box(t, x0, x1, w, y, { mosaic = false } = {}) {
  const { b, high, plain } = t, low = Math.min(high(x0, -w), high(x1, w), high(x0, w), high(x1, -w), 0) - 0.3;
  b.use(WHITE, KIND.panel, { night: 0.5, lit: 0.05 }).box(x0, x1, low, y, -w + 0.2, w - 0.2, 'xXzZ');
  b.use(PLINTH, KIND.tile, { night: 0.35 }).box(x0 - 0.02, x1 + 0.02, low, 0.5, -w + 0.18, w - 0.18, 'xXzZ');
  block(t, x0, x1, -w + 0.2, w - 0.2, -0.5, y);
  if (!mosaic || plain) return;
  // Bands of colour along the long walls, high up under the roof.
  for (const [k, color] of [[-1, 0x2f6fd0], [1, 0xf2c230]]) {
    b.use(color, KIND.paint, { night: 0.5, lit: 0.04 }).box(x0 + 1, x1 - 1, y - 1.1, y - 0.55, k * (w - 0.2) - (k > 0 ? 0 : 0.02), k * (w - 0.2) + (k > 0 ? 0.02 : 0), k > 0 ? 'Z' : 'z');
  }
}

// A glass wall between two columns, with a dark frame.
function glass(t, x0, x1, z, y0, y1) {
  const { b, g } = t;
  g.use(0x8fb3c0, KIND.glass, { glow: 0.12 }).face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);
  g.face([[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]]);
  b.use(GLASS_FRAME, KIND.steel, { night: 0.5 });
  b.box(x0, x1, y1 - 0.06, y1, z - 0.04, z + 0.04, 'yYzZ').box(x0, x1, y0, y0 + 0.08, z - 0.04, z + 0.04, 'yYzZ');
  const n = Math.max(1, Math.round((x1 - x0) / 2.4));
  for (let i = 0; i <= n; i++) b.box(x0 + ((x1 - x0) * i) / n - 0.03, x0 + ((x1 - x0) * i) / n + 0.03, y0, y1, z - 0.04, z + 0.04, 'xXzZ');
  t.wall(x0, z, x1, z, -0.5, y1);
}

// A bar of black and blue posts along the front, as in front of the real entrances.
function bollards(t, x, z0, z1) {
  const { b, high, plain } = t;
  if (plain) return;
  const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 1.4));
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n, y = Math.min(high(x, z), 0);
    b.use(0x1d1f23, KIND.steel, { night: 0.4 }).tube([x, y - 0.2, z], [x, y + 0.9, z], 0.07, 0.07, 6, true);
    b.use(0x2d6db5, KIND.paint, { night: 0.5, glow: 0.05 }).tube([x, y + 0.7, z], [x, y + 0.82, z], 0.075, 0.075, 6);
  }
}

// A pavilion in front of the stairs: the open part with the roof on columns, the glass sides, and the closed rest.
function canopy(t, { x0 = -5.4, x1, w, h = 4.3, mosaic = true }) {
  const open = 5.2; // the stairs reach to 4.5; the glass sides end with them
  roof(t, x0, x1, w, h, { lamps: 14 });
  for (const k of [-1, 1]) {
    column(t, x0 + 1.2, k * (w - 0.9), 0.4, 0.4, h);
    column(t, x0 + 1.2, k * 3.3, 0.3, 0.3, h);
    glass(t, x0 + 1.5, open, k * (w - 0.9), 0.5, h - 0.1);
  }
  box(t, open, x1, w, h, { mosaic });
  // Behind the stairs the end wall of the opening, dark glass: what one sees from the street.
  const { b } = t;
  b.use(0x23262a, KIND.panel, { night: 0.5 }).box(open - 0.05, open, 0.5, h, -w + 0.9, w - 0.9, 'X');
  board(t, 'nameplate', [[x0 - 0.02, h - 0.95, -2.2], [x0 - 0.02, h - 0.95, 2.2], [x0 - 0.02, h - 0.1, 2.2], [x0 - 0.02, h - 0.1, -2.2]]);
  b.use(CHARCOAL, KIND.panel, { night: 0.5 }).box(x0 - 0.01, x0, h - 1.0, h, -2.3, 2.3, 'x');
  bollards(t, x0 - 1.3, -w, w);
}

// Entrance A: a long white pavilion with the portal of two thick dark columns and a deep beam with its name.
function portal(t, { x1, w }) {
  const { b } = t, x0 = -5.4, h = 4.0, door = 3.1;
  roof(t, x0, x1, w, h, { lamps: 12 });
  // The front wall on both sides of the portal: dark panels. The portal is 6.2 m wide.
  for (const k of [-1, 1]) {
    column(t, x0 + 0.5, k * (door + 0.6), 0.5, 0.6, h - 1.3); // up to the beam: in one place they flicker
    b.use(CHARCOAL, KIND.panel, { night: 0.5, lit: 0.04 }).box(x0, x0 + 1, 0.5, h, k * (door + 1.2), k * w, k > 0 ? 'xXyYzZ' : 'xXyYzZ');
    t.wall(x0, k * (door + 1.2), x0, k * w, -0.5, h);
    glass(t, x0 + 1.5, 5.2, k * (w - 0.3), 0.5, h - 0.1);
  }
  b.use(CHARCOAL, KIND.panel, { night: 0.5, lit: 0.04 }).box(x0, x0 + 1, h - 1.3, h, -door - 1.2, door + 1.2, 'xXyYzZ');
  board(t, 'portalA', [[x0 - 0.02, h - 1.2, -door + 0.2], [x0 - 0.02, h - 1.2, door - 0.2], [x0 - 0.02, h - 0.2, door - 0.2], [x0 - 0.02, h - 0.2, -door + 0.2]]);
  box(t, 5.2, x1, w, h, { mosaic: true });
  board(t, 'letterA', [[x0 - 0.02, 1.6, door + 0.9], [x0 - 0.02, 1.6, door + 1.5], [x0 - 0.02, 2.2, door + 1.5], [x0 - 0.02, 2.2, door + 0.9]]);
  bollards(t, x0 - 1.3, -w, w);
}

// The door of AEON: a small roof of the same kind on two columns, and over it the name of the mall.
function aeon(t) {
  const { b } = t, x0 = -5.4, x1 = 5.0, w = 3.6, h = 3.6;
  roof(t, x0, x1, w, h, { lamps: 10 });
  for (const k of [-1, 1]) {
    column(t, x0 + 0.5, k * (w - 0.5), 0.35, 0.35, h);
    glass(t, x0 + 1, x1 - 0.3, k * (w - 0.5), 0.5, h - 0.1);
  }
  b.use(0x23262a, KIND.panel, { night: 0.5 }).box(x1 - 0.35, x1 - 0.3, 0.5, h, -w + 0.5, w - 0.5, 'X');
  board(t, 'aeonDoor', [[x0 - 0.02, h - 0.9, -2.8], [x0 - 0.02, h - 0.9, 2.8], [x0 - 0.02, h - 0.1, 2.8], [x0 - 0.02, h - 0.1, -2.8]]);
  b.use(CHARCOAL, KIND.panel, { night: 0.5 }).box(x0 - 0.01, x0, h - 0.95, h, -2.85, 2.85, 'x');
}

export const entrances = {
  stone: 0xcfd3d5,
  A: { w: 2.3, build: (t) => portal(t, { x1: 30.3, w: 7.9 }) },
  A2: { w: 2.3, build: (t) => aeon(t) },
  B: { w: 2.4, build: (t) => canopy(t, { x1: 48.3, w: 7.8 }) },
  D: { w: 2.4, build: (t) => canopy(t, { x1: 21.9, w: 8.6 }) },
};
