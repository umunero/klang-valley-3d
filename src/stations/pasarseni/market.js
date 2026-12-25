// Central Market (Pasar Seni), the front on Jalan Hang Kasturi. Its own file. `boards` are merged into the boards of the station.
//
// The shapes and numbers come from the photo of 15 July 2023 (Wikimedia Commons), straightened with a camera model and measured
// in metres (a few percent are guessed). The photo is dark, so the colours here are paler than in it. Heights are above the street
// in front of the door. What the photo does not show is not here: the roof, the back, the plaza.
//
// The front is 120 m long. In the middle is the bay with the name, the flag and the door. On each side are four tall windows,
// with a pier between them, and a white band with fine ribs along the top.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, front as lineOf } from '../../world/fronts.js';
import { board, clad } from '../parts.js';

const TURQUOISE = 0x80bfd5, WHITE = 0xf1f5f4, SHADE = 0xcbd7da, GLASS = 0x183f48, DARK = 0x1d4452;
const SIGN = '#70a8bb', LETTERS = '#f4f8f7', SANS = '"Futura", "Century Gothic", "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif';

// Capital letters spread over x0..x1 (dots), standing on the line y, `cap` dots high. They are made a little narrow, as on the photo.
function spread(g, text, x0, x1, y, cap, weight = 500) {
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = `${weight} ${cap / 0.72}px ${SANS}`;
  const ink = g.measureText('H').actualBoundingBoxAscent;
  if (ink > 0) g.font = `${weight} ${(cap / 0.72) * (cap / ink)}px ${SANS}`;
  const letters = [...text], widths = letters.map((c) => g.measureText(c).width), natural = widths.reduce((s, v) => s + v, 0);
  const squeeze = Math.min(0.88, ((x1 - x0) * 0.9) / natural), gap = letters.length > 1 ? (x1 - x0 - natural * squeeze) / (letters.length - 1) : 0;
  // The stroke makes the thin strokes of a light font a little bolder, whatever font the device has.
  g.lineWidth = cap * 0.045;
  g.lineJoin = 'miter';
  g.miterLimit = 3;
  g.strokeStyle = g.fillStyle;
  let x = x0;
  letters.forEach((c, i) => {
    g.save();
    g.translate(x, y);
    g.scale(squeeze, 1);
    g.fillText(c, 0, 0);
    g.strokeText(c, 0, 0);
    g.restore();
    x += widths[i] * squeeze + gap;
  });
}

// The flag of Malaysia: 14 stripes, a blue corner with a crescent and a star of 14 points.
function flag(g, w, h) {
  const k = h / 14;
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? '#f6f6f2' : '#c8102e';
    g.fillRect(0, i * k, w, k + 0.6);
  }
  g.fillStyle = '#10206b';
  g.fillRect(0, 0, w / 2, k * 8);
  const cx = w * 0.2, cy = k * 4, r = k * 2.9;
  g.fillStyle = '#ffcc00';
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#10206b';
  g.beginPath();
  g.arc(cx + r * 0.3, cy, r * 0.8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffcc00';
  g.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14 - Math.PI / 2, d = i % 2 ? r * 0.42 : r * 0.88;
    g[i ? 'lineTo' : 'moveTo'](cx + r * 0.95 + Math.cos(a) * d, cy + Math.sin(a) * d);
  }
  g.fill();
}

export const boards = {
  // The name over the door: 11 m wide, letters 1 m high, as on the photo. "SINCE 1888" is small, below it.
  market: {
    w: 1000, h: 209,
    paint(g, w, h) {
      const m = w / 11;
      g.fillStyle = SIGN;
      g.fillRect(0, 0, w, h);
      g.fillStyle = LETTERS;
      spread(g, 'CENTRAL', 0.13 * m, 5.25 * m, 1.17 * m, 1.04 * m);
      spread(g, 'MARKET', 6.42 * m, 10.87 * m, 1.17 * m, 1.04 * m);
      spread(g, 'SINCE 1888', 3.8 * m, 7.33 * m, 2.17 * m, 0.45 * m);
    },
  },
  // The small sign on the glass of the door.
  marketDoor: {
    w: 300, h: 76,
    paint(g, w, h) {
      g.fillStyle = '#0d1114';
      g.fillRect(0, 0, w, h);
      g.fillStyle = LETTERS;
      spread(g, 'PASAR SENI', w * 0.06, w * 0.94, h * 0.76, h * 0.52);
    },
  },
  // The same name on the last stretch of the front.
  seni: {
    w: 420, h: 70,
    paint(g, w, h) {
      g.fillStyle = SIGN;
      g.fillRect(0, 0, w, h);
      g.fillStyle = LETTERS;
      spread(g, 'PASAR SENI', w * 0.02, w * 0.98, h * 0.86, h * 0.72);
    },
  },
  flag: { w: 128, h: 64, paint: flag },
};

// The other walls of the block of the map: south, west and north (the front is `market()` below). The city paints made-up shops on them, with
// signs such as a hardware shop or a noodle stall: those are not in the real Central Market. What the real sides look like is not known, so they are
// plain: pale panels over a stone plinth with a white band along the top, as high as the block (9 m). The block is one of the style "mall" of the map.
const SIDES = [[-1767.4, 1407.5], [-1773.3, 1412.6], [-1827.9, 1404], [-1831.4, 1399], [-1804.8, 1281.8], [-1756.3, 1287.5]];

function sides(t) {
  // As the city does it: the floor is half way between the lowest and the highest ground at the corners.
  const ground = SIDES.map(([x, z]) => t.ground(x, z)), low = Math.min(...ground), floor = (low + Math.max(...ground)) / 2;
  clad(t, SIDES, [-1790, 1345], low - 0.6, [
    { to: floor + 1.1, color: 0x9fb4ba, kind: KIND.stone, night: 0.3 },
    { to: floor + 8.5, color: (n) => (n % 2 ? SHADE : 0xd4dfe1), kind: KIND.panel, night: 0.3, lit: 0.02 },
    { to: floor + 9.1, color: WHITE, kind: KIND.panel, night: 0.3, lit: 0.02 },
  ], { panel: 4.8, off: 0.5 });
}

export function* market(t) {
  sides(t);
  yield;
  const { b, plain } = t;
  const from = [-1756.3, 1287.5], to = [-1766.4, 1383.5], end = [-1767.4, 1407.5];
  // The front is two walls that meet at `to` with a small bend; s is the way along both, from `from`.
  const w1 = lineOf(from, to), w2 = lineOf(to, end), L1 = w1.long, L = L1 + w2.long, C = L / 2;
  const [mx, , mz] = w1.at(C, 0, 0.5), g0 = t.ground(mx, mz);
  const miter = (o) => {
    const x = w1.out[0] + w2.out[0], z = w1.out[2] + w2.out[2], l = x * x + z * z;
    return [to[0] + (x * 2 * o) / l, to[1] + (z * 2 * o) / l];
  };
  // A point: s along the front, h above the street at the door, o out from the wall of the map.
  const P = (s, h, o) => {
    if (Math.abs(s - L1) < 1e-6) {
      const [x, z] = miter(o);
      return [x, g0 + h, z];
    }
    return s < L1 ? w1.at(s, g0 + h, o) : w2.at(s - L1, g0 + h, o);
  };
  const cut = (s0, s1) => (s0 < L1 - 1e-6 && s1 > L1 + 1e-6 ? [[s0, L1, w1], [L1, s1, w2]] : [[s0, s1, (s0 + s1) / 2 < L1 ? w1 : w2]]);
  // Upright piece that looks out. uv: the picture on it, in metres.
  const face = (s0, s1, h0, h1, o, uv) => {
    for (const [a, c, w] of cut(s0, s1)) flat(b, [P(a, h0, o), P(c, h0, o), P(c, h1, o), P(a, h1, o)], w.out, uv?.(a, c, h0, h1));
  };
  // Level piece, up or down.
  const level = (s0, s1, o0, o1, h, up) => {
    for (const [a, c] of cut(s0, s1)) flat(b, [P(a, h, o0), P(c, h, o0), P(c, h, o1), P(a, h, o1)], up ? UP : DOWN);
  };
  // Upright piece across the wall that looks along +s (dir 1) or -s (dir -1).
  const cross = (s, h0, h1, o0, o1, dir) => flat(b, [P(s, h0, o0), P(s, h0, o1), P(s, h1, o1), P(s, h1, o0)], (s < L1 ? w1 : w2).along.map((v) => v * dir));
  // Any flat shape in the plane o, as [s, h] points, looking out.
  const shape = (points, o) => flat(b, points.map(([s, h]) => P(s, h, o)), (points[0][0] < L1 ? w1 : w2).out);
  // How far down a piece between s0 and s1 has to go to reach the ground (the street falls 1.8 m along the front).
  const lowest = (s0, s1) => {
    let low = Infinity;
    for (let i = 0; i <= 4; i++) {
      const p = P(s0 + ((s1 - s0) * i) / 4, 0, 0.6);
      low = Math.min(low, t.ground(p[0], p[2]));
    }
    return low - g0 - 0.25;
  };
  const paint = (color, kind = KIND.plain, night = 0.6, lit = 0.05) => b.use(color, kind, { night, lit });
  // The picture on a piece, in metres. Ribs run up and down: the surface folds every 0.3 m along the first number.
  const ribs = (k) => (a, c, h0, h1) => [[a * k, h0], [c * k, h0], [c * k, h1], [a * k, h1]];
  // Small squares of glass: the surface repeats every 0.6 m, so k = 1.5 makes panes of 0.4 m and k = 3 panes of 0.2 m.
  const panes = (k, s0, h0) => (a, c, y0, y1) => [[(a - s0) * k, (y0 - h0) * k], [(c - s0) * k, (y0 - h0) * k], [(c - s0) * k, (y1 - h0) * k], [(a - s0) * k, (y1 - h0) * k]];
  // The place a0..a1 metres from the door on side j: j = 1 is south, to the left when you look at the front.
  const at = (j, a0, a1) => (j > 0 ? [C + a0, C + a1] : [C - a1, C - a0]);

  // Heights. The window is 8.8 m wide and 4.8 m high with panes of 0.4 m; the white panel stands 0.55 m over it.
  const SILL = 1.8, HEAD = 6.6, PANEL = 7.17, FOOT = 1.35, BAND = [8.3, 9.37], TOP = 10;
  // How far out things stand from the wall of the map: the wall, the pier, the band, the bay, the ring and the glass of a window.
  const WALL = 0.45, PIER = 0.7, FRIEZE = 0.57, BAY = 0.95, RING = 0.3, PANE = 0.15;
  // The rhythm: 4 windows on each side of the door, and a pier of 2.15 m between them. The last pier is at the corner.
  const half = L / 2, c1 = 13, c4 = half - 2 - 1.2 - 4.4, pitch = (c4 - c1) / 3, centre = [0, 1, 2, 3].map((i) => c1 + pitch * i);
  const midway = [0, 1, 2].map((i) => (centre[i] + centre[i + 1]) / 2), PW = 1.075;
  const DOOR = 6.85; // half the width of the bay

  // ---------- the long layers, over the whole front but not the bay ----------
  const stretches = [[0, C - DOOR], [C + DOOR, L]];
  paint(TURQUOISE);
  for (const [s0, s1] of stretches) {
    face(s0, s1, PANEL, BAND[0], WALL);
    face(s0, s1, BAND[1], TOP, WALL);
    level(s0, s1, 0, WALL, TOP, true);
  }
  // A thin dark line under the band.
  paint(DARK, KIND.paint, 0.4, 0.03);
  for (const [s0, s1] of stretches) face(s0, s1, 7.66, 7.81, WALL + 0.02);
  // The white band with fine ribs (every 0.33 m), a hand deep, and its dark underside.
  for (const [s0, s1] of stretches) {
    paint(WHITE, KIND.ribs, 0.55, 0.05);
    face(s0, s1, BAND[0], BAND[1], FRIEZE, ribs(0.9));
    paint(WHITE, KIND.paint, 0.55, 0.05);
    level(s0, s1, WALL, FRIEZE, BAND[1], true);
    paint(DARK, KIND.paint, 0.4, 0.02);
    level(s0, s1, WALL, FRIEZE, BAND[0], false);
  }
  // The two ends of the front are closed. The corner piers (below) close the lowest part from o = WALL out.
  for (const [s, dir] of [[0, -1], [L, 1]]) {
    paint(TURQUOISE);
    cross(s, lowest(Math.max(0, s - 2), Math.min(L, s + 2)), PANEL, 0, WALL, dir);
    cross(s, PANEL, BAND[0], 0, WALL, dir);
    cross(s, BAND[1], TOP, 0, WALL, dir);
    paint(WHITE, KIND.paint, 0.55, 0.05);
    cross(s, BAND[0], BAND[1], 0, FRIEZE, dir);
  }
  yield;

  // ---------- piers: turquoise, standing out a little, with a small white relief ----------
  const pier = (s0, s1, relief) => {
    const low = lowest(s0, s1);
    paint(TURQUOISE);
    face(s0, s1, low, PANEL, PIER);
    cross(s0, low, PANEL, WALL, PIER, -1);
    cross(s1, low, PANEL, WALL, PIER, 1);
    level(s0, s1, WALL, PIER, PANEL, true);
    if (!relief || plain) return;
    // A small X over two bars, in white.
    const s = (s0 + s1) / 2, o = PIER + 0.04;
    paint(WHITE, KIND.paint, 0.6, 0.06);
    for (const k of [-1, 1]) shape([[s - 0.19, 5.25 - k * 0.14 - 0.035], [s + 0.19, 5.25 + k * 0.14 - 0.035], [s + 0.19, 5.25 + k * 0.14 + 0.035], [s - 0.19, 5.25 - k * 0.14 + 0.035]], o);
    for (const k of [-1, 1]) shape([[s + k * 0.1 - 0.04, 4], [s + k * 0.1 + 0.04, 4], [s + k * 0.1 + 0.04, 4.95], [s + k * 0.1 - 0.04, 4.95]], o);
  };
  for (const j of [1, -1]) {
    midway.forEach((m) => pier(...at(j, m - PW, m + PW), true));
    pier(...at(j, half - 2, half), false);
  }
  yield;

  // ---------- windows: a white panel with a stepped frame, and dark glass in small panes ----------
  const opening = (j, k) => {
    const c = centre[k];
    const m0 = k ? midway[k - 1] + PW : DOOR, m1 = k < 3 ? midway[k] - PW : half - 2; // the white wall from pier to pier
    const [w0, w1_] = at(j, m0, m1), [g0s, g1s] = at(j, c - 4.4, c + 4.4), [r0, r1] = at(j, c - 4.85, c + 4.85);
    const low = lowest(w0, w1_), glass = panes(1.5, g0s, SILL);
    paint(WHITE);
    if (plain) {
      // Weak devices: the wall around a hole, and the glass in it.
      face(w0, g0s, low, PANEL, WALL);
      face(g1s, w1_, low, PANEL, WALL);
      face(g0s, g1s, low, SILL, WALL);
      face(g0s, g1s, HEAD, PANEL, WALL);
      paint(GLASS, KIND.tile, 0.3, 0.02);
      face(g0s, g1s, SILL, HEAD, WALL - 0.12, glass);
      return;
    }
    face(w0, r0, low, PANEL, WALL);
    face(r1, w1_, low, PANEL, WALL);
    face(r0, r1, low, FOOT, WALL);
    // The first step: a frame 0.45 m wide, a hand deep. Then the second step and the glass.
    paint(SHADE, KIND.paint, 0.5, 0.04);
    level(r0, r1, RING, WALL, PANEL, false);
    level(r0, r1, RING, WALL, FOOT, true);
    cross(r0, FOOT, PANEL, RING, WALL, 1);
    cross(r1, FOOT, PANEL, RING, WALL, -1);
    paint(WHITE);
    face(r0, r1, HEAD, PANEL, RING);
    face(r0, r1, FOOT, SILL, RING);
    face(r0, g0s, SILL, HEAD, RING);
    face(g1s, r1, SILL, HEAD, RING);
    paint(SHADE, KIND.paint, 0.5, 0.04);
    level(g0s, g1s, PANE, RING, HEAD, false);
    level(g0s, g1s, PANE, RING, SILL, true);
    cross(g0s, SILL, HEAD, PANE, RING, 1);
    cross(g1s, SILL, HEAD, PANE, RING, -1);
    // The glass is dull dark teal, in panes of 0.4 m. It is not clear glass: the wall of the map stands behind it.
    paint(GLASS, KIND.tile, 0.3, 0.02);
    face(g0s, g1s, SILL, HEAD, PANE, glass);
  };
  for (const j of [1, -1]) {
    for (let k = 0; k < 4; k++) {
      opening(j, k);
      if (k % 2) yield;
    }
  }
  yield;

  // ---------- the bay: it stands out 0.5 m, and has a top with three steps ----------
  const BAY_TOP = 10.5, OPEN = 4.2, LINTEL = 6.8, BACK = 0.1, DOORS = 0.16;
  const bayLow = lowest(C - DOOR, C + DOOR);
  paint(TURQUOISE);
  face(C - DOOR, C - OPEN, bayLow, BAY_TOP, BAY);
  face(C + OPEN, C + DOOR, bayLow, BAY_TOP, BAY);
  face(C - OPEN, C + OPEN, LINTEL, BAY_TOP, BAY);
  cross(C - DOOR, bayLow, BAY_TOP, WALL, BAY, -1);
  cross(C + DOOR, bayLow, BAY_TOP, WALL, BAY, 1);
  let wide = DOOR, high = BAY_TOP;
  for (const [a, top] of [[4.35, 11], [3.65, 11.5], [2.65, 12.1]]) {
    level(C - wide, C - a, WALL, BAY, high, true);
    level(C + a, C + wide, WALL, BAY, high, true);
    face(C - a, C + a, high, top, BAY);
    cross(C - a, high, top, WALL, BAY, -1);
    cross(C + a, high, top, WALL, BAY, 1);
    [wide, high] = [a, top];
  }
  level(C - wide, C + wide, WALL, BAY, high, true);
  yield;

  // ---------- the door: two groups of white pilasters, and a glass door with a stepped top ----------
  paint(SHADE, KIND.paint, 0.5, 0.05);
  face(C - 2.1, C + 2.1, bayLow, LINTEL, BACK);
  level(C - OPEN, C + OPEN, BACK, BAY, LINTEL, false);
  // Three pilasters on each side, the outer one is the highest. [from, to, how far out, colour, where its side towards the door begins]
  const pilasters = [[3.45, OPEN, BAY, 0xeff3f2, 0.8], [2.5, 3.45, 0.8, 0xe0e7e8, 0.62], [2.1, 2.5, 0.62, 0xcdd7da, BACK]];
  for (const j of [1, -1]) {
    for (const [a0, a1, o, color, o0] of plain ? [pilasters[0], [2.1, 3.45, 0.7, 0xdfe6e8, BACK]] : pilasters) {
      const [s0, s1] = at(j, a0, a1);
      paint(color, KIND.ribs, 0.55, 0.05);
      face(s0, s1, bayLow, LINTEL, o, ribs(2.5));
      paint(color, KIND.paint, 0.5, 0.05);
      cross(j > 0 ? s0 : s1, bayLow, LINTEL, o0, o, -j);
    }
  }
  // The glass: black, in small panes (0.2 m), with three steps on top.
  paint(0x141f25, KIND.tile, 0.3, 0.02);
  const lattice = panes(3, C - 2.1, bayLow);
  for (const [a, h0, h1] of [[2.1, bayLow, 5.2], [1.5, 5.2, 5.85], [0.85, 5.85, 6.5]]) face(C - a, C + a, h0, h1, DOORS, lattice);
  board(t, 'marketDoor', [P(C + 0.92, 2.6, DOORS + 0.03), P(C - 0.92, 2.6, DOORS + 0.03), P(C - 0.92, 3.06, DOORS + 0.03), P(C + 0.92, 3.06, DOORS + 0.03)]);
  if (!plain) {
    // A white pedestal with three steps, and a thin white fin above it.
    paint(0xf0f4f3, KIND.paint, 0.6, 0.06);
    for (const [a, h0, h1] of [[0.6, 4, 4.17], [0.45, 4.17, 4.34], [0.3, 4.34, 4.5]]) {
      face(C - a, C + a, h0, h1, 0.4);
      level(C - a, C + a, DOORS, 0.4, h1, true);
      cross(C - a, h0, h1, DOORS, 0.4, -1);
      cross(C + a, h0, h1, DOORS, 0.4, 1);
    }
    face(C - 0.14, C + 0.14, 4.5, 6.5, 0.34);
    cross(C - 0.14, 4.5, 6.5, DOORS, 0.34, -1);
    cross(C + 0.14, 4.5, 6.5, DOORS, 0.34, 1);
  }
  yield;

  // ---------- the name, two small reliefs, the flag ----------
  board(t, 'market', [P(C + 5.5, 7.2, BAY + 0.04), P(C - 5.5, 7.2, BAY + 0.04), P(C - 5.5, 9.5, BAY + 0.04), P(C + 5.5, 9.5, BAY + 0.04)]);
  if (!plain) {
    // Left and right of the door: a ring with two bars below it. The left ring is a C, the right one is open at the bottom.
    // u: metres to the right of the door, as you see it from the street.
    const o = BAY + 0.03, bar = (u, h0, h1) => shape([[C - u + 0.055, h0], [C - u - 0.055, h0], [C - u - 0.055, h1], [C - u + 0.055, h1]], o);
    const arc = (u, h, a0, a1) => {
      const n = 12, round = (r, a) => [C - u - Math.cos(a) * r, h + Math.sin(a) * r];
      for (let i = 0; i < n; i++) {
        const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n;
        shape([round(0.34, p), round(0.34, q), round(0.21, q), round(0.21, p)], o);
      }
    };
    paint(WHITE, KIND.paint, 0.6, 0.06);
    arc(-5.62, 5.6, 0.7, 5.59);
    arc(5.62, 5.6, -1.22, 4.36);
    for (const u of [-5.62, 5.62]) {
      bar(u - 0.1, 4, 5.2);
      bar(u + 0.1, 4, 5.2);
    }
  }
  // The pole with the flag, on the top step.
  const [px, , pz] = P(C, 0, 0.7);
  b.use(0x8b8f93, KIND.steel, { night: 0.4 }).tube([px, g0 + 12.1, pz], [px, g0 + 17.1, pz], 0.05, 0.035, plain ? 4 : 6);
  board(t, 'flag', [P(C, 15.7, 0.74), P(C - 2.4, 15.7, 0.74), P(C - 2.4, 16.9, 0.74), P(C, 16.9, 0.74)]);
  // The same name on the last stretch, over the white panels.
  const m = (L1 + L) / 2;
  board(t, 'seni', [P(m + 2.5, 7.25, WALL + 0.04), P(m - 2.5, 7.25, WALL + 0.04), P(m - 2.5, 8.08, WALL + 0.04), P(m + 2.5, 8.08, WALL + 0.04)]);
  yield;

  // ---------- what people bump into: the front, with the way to the door open ----------
  const bump = (s0, o0, s1, o1) => {
    const p = P(s0, 0, o0), q = P(s1, 0, o1);
    t.wall(p[0], p[2], q[0], q[2], g0 - 2, g0 + 4);
  };
  const [x0, x1] = [PIER + 0.02, BAY + 0.02];
  for (const [s0, s1] of stretches) for (const [a, c] of cut(s0, s1)) bump(a, x0, c, x0);
  for (const j of [1, -1]) {
    bump(C + j * DOOR, x0, C + j * DOOR, x1);
    bump(C + j * DOOR, x1, C + j * 2.1, x1);
    bump(C + j * 2.1, x1, C + j * 2.1, DOORS + 0.05);
  }
  bump(C - 2.1, DOORS + 0.05, C + 2.1, DOORS + 0.05);
  yield;
}
