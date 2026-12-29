// The Sri Maha Mariamman Temple on Jalan Tun H.S. Lee (Pasar Seni). Its own file, so that it can grow without touching the rest.
// Made from pictures on Wikimedia Commons (August 2024, after the repainting, and 2019): the front of 42 m has the gate tower
// in the middle and a two-storey wing on each side. Where the pictures show no more, it is left plain.
// What it has to look like is written in docs/places/pasarseni.md. `boards` are merged into the boards of the station.
//
// Measures are in metres. The road side of the wings (the edge of the floor slab) is the line x = XF. The tower stands
// further back: u is the way out from XF (towards the road), v the way along the front (south is positive).

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, mix, sheet } from '../../world/fronts.js';
import { board, standing } from '../parts.js';

export const boards = {
  // The yellow board on the roof of the north wing.
  templeSign: { text: 'SRI MAHA MARIAMMAN TEMPLE', sub: '163, JALAN TUN H.S. LEE, 50000 KUALA LUMPUR', ink: '#8c1d18', back: '#f2b705', w: 600, h: 150, weight: 800 },
  // The one on the south wing is in Tamil, with the round badge of the temple, as in the pictures.
  templeSignTamil: {
    w: 600, h: 150,
    paint(g, w, h) {
      g.fillStyle = '#f2b705'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c0452a'; g.lineWidth = 6; g.beginPath(); g.arc(h * 0.5, h * 0.5, h * 0.4, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#8c1d18'; g.beginPath(); g.moveTo(h * 0.5, h * 0.24); g.lineTo(h * 0.68, h * 0.72); g.lineTo(h * 0.32, h * 0.72); g.closePath(); g.fill();
      g.textAlign = 'center';
      const face = '"Latha", "Nirmala UI", "Tamil Sangam MN", "Noto Sans Tamil", sans-serif';
      g.font = `800 52px ${face}`; g.fillText('ஸ்ரீ மகா மாரியம்மன் கோயில்', w * 0.58, h * 0.58);
      g.font = `600 26px ${face}`; g.fillText('ஸ்ரீ மகா மாரியம்மன் கோயில் தேவஸ்தானம்', w * 0.58, h * 0.22);
    },
  },
};

const XF = -1680.6, ZT = 1598.6; // the road side of the wings; the middle of the gate tower
const FR = -1.9, BK = -10.3; // gate tower: front of the black plinth, and its back (u)
const HALF = 5.0, FLARE = 5.35; // half the width of the base block, and of its lowest step
const DOOR = 1.8, JAMB = 2.05; // half the width of the passage, and with the black frame
const BASE = 5.5; // top of the base block, above the ground
const NORTH = 1578, SOUTH = 1620; // the ends of the front

const C = {
  wall: 0xe59a74, pink: 0xf0b49c, column: 0xe38a5c, cornice: 0xd9684a, band: 0xa9402e, lip: 0xc4523a, step: 0xe9a47e, step2: 0xdd8f68,
  teal: 0x2f9a8c, blue: 0x2d5fb0, navy: 0x23406e, green: 0x3d9a6b, gold: 0xd9a82b, ochre: 0xd8a23a, rose: 0xe58fb0, red: 0xc23a3a,
  cream: 0xf2e6c8, yellow: 0xf2b705, dark: 0x17110f, maroon: 0x4a1424, granite: 0x15161a, brown: 0x2a1812, roof: 0x7a6f66, leaf: 0xc9a43a,
};
const FIGS = [C.cream, C.teal, C.blue, C.rose, C.red, C.gold, C.green];

const paint = (b, hex, night = 0.55, lit = 0.03) => b.use(hex, KIND.paint, { night, lit });
const gilt = (b, night = 0.8) => b.use(C.gold, KIND.gold, { night });
const stone = (b) => b.use(C.granite, KIND.stone, { night: 0.35 });

// An upright piece with any outline [x, z] (convex), from y0 to y1. skip: the sides to leave out, by the number of the corner.
function solid(b, ring, y0, y1, { top = true, bottom = false, skip = [] } = {}) {
  const n = ring.length, cx = ring.reduce((s, p) => s + p[0], 0) / n, cz = ring.reduce((s, p) => s + p[1], 0) / n;
  for (let i = 0; i < n; i++) {
    if (skip.includes(i)) continue;
    const p = ring[i], q = ring[(i + 1) % n];
    let nx = q[1] - p[1], nz = p[0] - q[0];
    if (nx * ((p[0] + q[0]) / 2 - cx) + nz * ((p[1] + q[1]) / 2 - cz) < 0) [nx, nz] = [-nx, -nz];
    flat(b, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [nx, 0, nz]);
  }
  if (top) flat(b, ring.map(([x, z]) => [x, y1, z]), UP);
  if (bottom) flat(b, ring.map(([x, z]) => [x, y0, z]), DOWN);
}

// ---------- the gate tower ----------

// Tiers above the base: width, depth, height, colour of the wall, colour of the roof. They get narrower going up.
const TIERS = [
  [7.8, 7.0, 2.9, C.teal, C.rose], [7.0, 6.4, 2.6, C.rose, C.blue], [6.2, 5.8, 2.4, C.blue, C.teal], [5.4, 5.2, 2.2, C.green, C.rose],
  [4.7, 4.6, 2.0, C.ochre, C.blue], [4.0, 4.0, 1.8, C.teal, C.rose], [3.4, 3.5, 1.6, C.rose, C.ochre],
];
const LEVELS = [];
let top = BASE;
for (const [w, d, h] of TIERS) {
  LEVELS.push({ y0: top, w, d, h, f: -2.2 - (7 - d) / 2 });
  top += h;
}
const TOP = top; // 21 m: the foot of the crown

// Plinth of black granite, three steps, the wall with golden pilasters, the passage through the tower, the frieze over the door.
function base(o) {
  const { b, plain } = o;
  for (const k of [-1, 1]) {
    const out = k < 0 ? 'z' : 'Z', inn = k < 0 ? 'Z' : 'z';
    stone(b).box(BK, FR, -1.2, 1.4, k * JAMB, k * FLARE, 'Xx' + out);
    b.box(BK, FR, -1.2, 4.6, k * DOOR, k * JAMB, 'XxY' + inn + out); // the black frame of the door, as long as the passage
    for (const [y0, y1, f, e, hex] of [[1.4, 1.75, FR, FLARE, C.step], [1.75, 2.1, -1.75, 5.2, C.step2], [2.1, 2.45, -1.6, 5.05, C.step]].slice(0, plain ? 2 : 3)) {
      paint(b, hex).box(BK, f, y0, y1, k * JAMB, k * e, 'XxY' + out);
    }
    paint(b, C.wall).box(BK, -1.5, plain ? 1.75 : 2.45, 5.0, k * JAMB, k * HALF, 'Xx' + out);
    if (!plain) {
      // The row of small dark squares above the steps.
      b.use(C.brown, KIND.paint, { night: 0.2 });
      for (let j = 0; j < 6; j++) b.box(-1.5, -1.49, 2.62, 2.86, k * (2.45 + 0.42 * j) - 0.11, k * (2.45 + 0.42 * j) + 0.11, 'X');
    }
    // Four slim pilasters, and golden panels between them.
    for (let j = 0; j < (plain ? 2 : 4); j++) {
      const v = k * (plain ? 2.5 + 1.4 * j : 2.3 + 0.7 * j);
      paint(b, C.step).box(-1.5, -1.25, 3.0, 4.75, v - 0.15, v + 0.15, 'XzZ').box(-1.5, -1.2, 4.75, 5.0, v - 0.21, v + 0.21, 'XYzZ');
      if (!plain) b.use(C.leaf, KIND.gold, { night: 0.6 }).box(-1.5, -1.47, 3.05, 4.75, v + k * 0.35 - 0.19, v + k * 0.35 + 0.19, 'X');
    }
    if (!plain) b.use(C.leaf, KIND.gold, { night: 0.6 }).box(-1.5, -1.47, 3.05, 4.75, k * 2.3 - k * 0.25 - 0.1, k * 2.3 - k * 0.25 + 0.1, 'X');
    // Small triangles on the frieze, like little roofs.
    if (!plain) {
      b.use(0xc86a46, KIND.paint, { night: 0.5 });
      for (const v of [3.2, 3.9, 4.6]) flat(b, [[-0.99, 5.25, k * v - 0.18], [-0.99, 5.25, k * v + 0.18], [-0.99, 5.45, k * v]], [1, 0, 0]);
    }
  }
  paint(b, C.wall).box(BK, -1.5, 4.6, 5.0, -JAMB, JAMB, 'Xx'); // above the door
  paint(b, C.step2).box(BK, -1.15, 5.0, 5.2, -5.1, 5.1, 'XxYyzZ'); // the cornice
  paint(b, C.wall).box(BK, -1.0, 5.2, BASE, -5.0, 5.0, 'XxYzZ');
  // The frieze over the door: lotus flowers in blue, yellow, red and green.
  const lotus = [C.blue, 0xe9b830, C.red, C.teal, 0xe9b830, C.blue];
  lotus.forEach((hex, i) => paint(b, hex, 0.7).box(-1.0, -0.95, 5.25, 5.47, -2.4 + 0.8 * i, -2.4 + 0.8 * (i + 1), 'X'));
  // The gold edge of the door.
  gilt(b);
  for (const k of [-1, 1]) b.box(FR, FR + 0.03, 0, 4.55, k * 1.83, k * 1.95, 'X');
  b.box(-1.53, -1.5, 4.5, 4.6, -DOOR, DOOR, 'X');
  // The passage: a dark floor and ceiling, and a hanging frieze deep inside, as in the pictures.
  b.use(C.brown, KIND.paint, { night: 0.15 });
  flat(b, [[BK, 4.6, -DOOR], [FR, 4.6, -DOOR], [FR, 4.6, DOOR], [BK, 4.6, DOOR]], DOWN);
  b.use(0x2a2523, KIND.tile, { night: 0.25 });
  flat(b, [[BK, 0.03, -DOOR], [FR, 0.03, -DOOR], [FR, 0.03, DOOR], [BK, 0.03, DOOR]], UP);
  [C.red, C.teal, C.rose].forEach((hex, i) => paint(b, hex, 0.3).box(-6.2, -6.0, 2.9 + 0.57 * i, 3.47 + 0.57 * i, -0.95, 0.95, 'Xx'));
  // Beyond the door it is dark inside. This is only a picture of it: there is no wall, people can walk through.
  b.use(0x0d0907, KIND.paint, { night: 0.05 });
  flat(b, [[-8.6, 0.03, -DOOR], [-8.6, 4.6, -DOOR], [-8.6, 4.6, DOOR], [-8.6, 0.03, DOOR]], [1, 0, 0]);
  // Nobody walks into the walls, but the way through the passage stays open.
  for (const k of [-1, 1]) {
    o.wall(FR, k * FLARE, FR, k * 1.9, -1, 8);
    o.wall(FR, k * 1.9, BK, k * 1.9, -1, 8);
    o.wall(BK, k * 1.9, BK, k * FLARE, -1, 8);
    o.wall(BK, k * FLARE, FR, k * FLARE, -1, 8);
  }
}

// One storey above the base: the wall, a ledge, a sloping roof, the dark window with its small roof, and the little figures.
function tier(o, i) {
  const { b, plain } = o, [w, d, h, wall, roof] = TIERS[i], { y0, f } = LEVELS[i], back = f - d, hw = w / 2, next = LEVELS[i + 1];
  const mid = (f + back) / 2;
  paint(b, wall, 0.6).box(back, f, y0, y0 + 0.7 * h, -hw, hw, 'XxzZ');
  paint(b, i % 2 ? C.cream : C.gold, 0.7).box(back - 0.2, f + 0.2, y0 + 0.7 * h, y0 + 0.8 * h, -hw - 0.2, hw + 0.2, 'XxYyzZ');
  // The roof slopes in to the next storey (or to the crown).
  const lo = [f + 0.1, back - 0.1, hw + 0.1], hi = next ? [next.f + 0.3, next.f - next.d - 0.3, next.w / 2 + 0.3] : [f - 0.7, back + 0.7, hw - 0.8];
  const yl = y0 + 0.8 * h, yh = y0 + h;
  paint(b, roof, 0.6);
  flat(b, [[lo[0], yl, -lo[2]], [lo[0], yl, lo[2]], [hi[0], yh, hi[2]], [hi[0], yh, -hi[2]]], [1, 0.6, 0]);
  flat(b, [[lo[1], yl, -lo[2]], [lo[1], yl, lo[2]], [hi[1], yh, hi[2]], [hi[1], yh, -hi[2]]], [-1, 0.6, 0]);
  flat(b, [[lo[0], yl, lo[2]], [lo[1], yl, lo[2]], [hi[1], yh, hi[2]], [hi[0], yh, hi[2]]], [0, 0.6, 1]);
  flat(b, [[lo[0], yl, -lo[2]], [lo[1], yl, -lo[2]], [hi[1], yh, -hi[2]], [hi[0], yh, -hi[2]]], [0, 0.6, -1]);
  flat(b, [[hi[0], yh, -hi[2]], [hi[0], yh, hi[2]], [hi[1], yh, hi[2]], [hi[1], yh, -hi[2]]], UP);
  // The window in the middle, with a small roof of its own.
  b.use(0x120d0b, KIND.paint, { night: 0.1 }).box(f, f + 0.03, y0 + 0.12 * h, y0 + 0.62 * h, -0.42, 0.42, 'X');
  paint(b, C.rose, 0.7);
  if (!plain) {
    for (const k of [-1, 1]) b.box(f, f + 0.16, y0 + 0.1 * h, y0 + 0.66 * h, k * 0.42 - 0.08, k * 0.42 + 0.08, 'XYzZ');
    b.box(f, f + 0.3, y0 + 0.62 * h, y0 + 0.72 * h, -0.8, 0.8, 'XYyzZ');
    paint(b, 0xd8402f, 0.6);
    flat(b, [[f + 0.31, y0 + 0.72 * h, -0.8], [f + 0.31, y0 + 0.72 * h, 0.8], [f + 0.31, y0 + 0.72 * h + 0.4, 0]], [1, 0, 0]);
    if (i < 5) b.use(0x120d0b, KIND.paint, { night: 0.1 }).box(mid - 0.4, mid + 0.4, y0 + 0.15 * h, y0 + 0.55 * h, hw, hw + 0.02, 'Z').box(mid - 0.4, mid + 0.4, y0 + 0.15 * h, y0 + 0.55 * h, -hw - 0.02, -hw, 'z');
    if (i === 0) {
      for (const k of [-1, 1]) {
        gilt(b).tube([f, y0 + 1.5, k * (hw - 0.95)], [f + 0.1, y0 + 1.5, k * (hw - 0.95)], 0.62, 0.62, 10, true);
        paint(b, C.red, 0.6).tube([f + 0.1, y0 + 1.5, k * (hw - 0.95)], [f + 0.16, y0 + 1.5, k * (hw - 0.95)], 0.38, 0.38, 8, true);
      }
    }
    // Little figures of the gods along the front, to both sides of the window, and along the two sides of the first storeys.
    const n = Math.floor((hw - 1.15) / 0.55);
    for (let j = 0; j < n; j++) for (const k of [-1, 1]) {
      const v = k * (0.95 + 0.55 * j), hex = FIGS[(j * 2 + i + (k > 0 ? 3 : 0)) % FIGS.length];
      paint(b, hex, 0.65).box(f, f + 0.3, y0 + 0.1, y0 + 0.85 + (j % 2) * 0.15, v - 0.17, v + 0.17, 'XYzZ');
    }
    if (i < 4) {
      const m = Math.floor((d - 1.4) / 0.9);
      for (let j = 0; j < m; j++) for (const k of [-1, 1]) {
        const u = f - 0.9 - 0.9 * j, hex = FIGS[(j * 3 + i + (k > 0 ? 1 : 0)) % FIGS.length];
        paint(b, hex, 0.65).box(u - 0.17, u + 0.17, y0 + 0.1, y0 + 0.85, k * hw - (k < 0 ? 0.28 : 0), k * hw + (k < 0 ? 0 : 0.28), k < 0 ? 'XxYz' : 'XxYZ');
      }
    }
  } else {
    b.box(f, f + 0.3, y0 + 0.62 * h, y0 + 0.72 * h, -0.8, 0.8, 'XY');
  }
  // Small shrines at the corners, where the edge of the tower steps in.
  for (const u of plain ? [f - 0.2] : [f - 0.2, back + 0.2]) for (const k of [-1, 1]) {
    paint(b, FIGS[(i + (k > 0 ? 2 : 0)) % FIGS.length], 0.65).box(u - 0.16, u + 0.16, y0 + 0.8 * h, y0 + 0.8 * h + 0.6, k * (hw - 0.2) - 0.16, k * (hw - 0.2) + 0.16, plain ? 'XYzZ' : 'XxYzZ');
  }
}

// Two white horses on the cornice, with their fronts up, one on each side of the middle.
function horses(o) {
  const { b, plain } = o, u = -1.6;
  for (const k of [-1, 1]) {
    const p = (v, y, du = 0) => [u + du, y, k * v];
    b.use(0xf0f0ea, KIND.paint, { night: 0.65, lit: 0.04 });
    b.beam(p(0.4, 6.5), p(1.55, 6.9), 0.5, 0.58); // body
    b.beam(p(0.55, 6.4), p(0.65, 5.5), 0.34, 0.2); // hind legs
    b.beam(p(1.45, 6.55), p(1.95, 7.0), 0.34, 0.18); // front legs, lifted
    b.beam(p(1.4, 6.85), p(1.85, 7.6), 0.3, 0.32); // neck
    b.beam(p(1.85, 7.6), p(2.3, 7.3), 0.2, 0.22); // head
    if (plain) continue;
    b.beam(p(0.45, 6.6), p(0.2, 5.9), 0.1, 0.1); // tail
    b.use(C.red, KIND.cloth, { night: 0.6 }).box(u - 0.3, u + 0.3, 6.82, 6.95, k * 0.7 - 0.2, k * 0.7 + 0.2, 'XxYzZ');
  }
}

// The crown: a short neck, a barrel roof of gold, and three finials.
function crown(o) {
  const { b, plain } = o, f = LEVELS[6].f, u = f - LEVELS[6].d / 2, r = 1.05;
  paint(b, C.ochre, 0.7).box(u - 1.2, u + 1.2, TOP, TOP + 0.55, -1.5, 1.5, 'XxzZ');
  gilt(b).tube([u, TOP + 0.5, -1.8], [u, TOP + 0.5, 1.8], r, r, plain ? 6 : 10, true);
  for (const v of plain ? [0] : [-1.2, 0, 1.2]) b.tube([u, TOP + 0.5 + r - 0.2, v], [u, 22.9, v], 0.2, 0.04, plain ? 4 : 6, true);
  if (!plain) for (const k of [-1, 1]) paint(b, 0x3a2a4a, 0.6).box(u - 0.15, u + 0.15, TOP + 0.55, TOP + 1.3, k * 1.45 - 0.15, k * 1.45 + 0.15, 'XxYzZ');
}

// ---------- the wings ----------

// Helpers for a wing. Along the wing, s is the way from the tower (the inner end) to the end of the front; dir says if that
// is south (+1) or north (-1). u is out to the road, as in the tower. Sides of a box: s is the one towards the tower, S the far one.
function kit(o, dir, len) {
  const { b } = o, V = (s) => dir * s, swap = dir > 0 ? ['z', 'Z'] : ['Z', 'z'];
  return {
    V,
    bx: (u0, u1, y0, y1, s0, s1, sides = 'xXyYsS') => b.box(u0, u1, y0, y1, V(s0), V(s1), sides.replace('s', swap[0]).replace('S', swap[1])),
    fl: (pts, n) => flat(b, pts.map(([u, y, s]) => [u, y, V(s)]), [n[0], n[1], dir * n[2]]),
    tb: (a, c, r0, r1, sides, caps = true) => b.tube([a[0], a[1], V(a[2])], [c[0], c[1], V(c[2])], r0, r1, sides, caps),
    // The outline from above of a layer: its front at u = f, the corner next to the tower cut off by c, its back at -D.
    ring: (f, c, D = 9) => [[-D, 0], [f - c, 0], [f, c], [f, len], [-D, len]].map(([u, s]) => [u, V(s)]),
  };
}

const arch = (u, c, y0, w, h, n = 6) => Array.from({ length: n + 1 }, (_, i) => [u, y0 + Math.sin((Math.PI * i) / n) * h, c + Math.cos((Math.PI * i) / n) * (w / 2)]);

// The walls, the floors and the layers of a wing, from the floor to the roof, and the walls people bump into.
function wingBody(o, dir, len) {
  const { b } = o, { V, bx, fl, ring } = kit(o, dir, len), D = 9;
  const layer = (y0, y1, f, c, hex, { topHex = 0, ...opts } = {}) => {
    paint(b, hex);
    solid(b, ring(f, c, opts.D), y0, y1, { skip: [4], ...opts, top: !topHex });
    if (topHex) {
      paint(b, topHex, 0.4);
      flat(b, ring(f, c, opts.D).map(([x, z]) => [x, y1, z]), UP);
    }
  };
  // The block behind the gallery, and the dark gallery in front of it. The gallery is 3.4 m high.
  paint(b, C.wall);
  bx(-D, -2.4, -1, 3.4, 0, len, 'S');
  fl([[-D, -1, len], [-D, -1, 0], [-D, 11.4, 0], [-D, 11.4, len]], [-1, 0, 0]);
  fl([[-2.4, -1, len], [-0.05, -1, len], [-0.05, 3.4, len], [-2.4, 3.4, len]], [0, 0, 1]);
  b.use(C.dark, KIND.paint, { night: 0.12 });
  fl([[-2.4, -1, 0], [-2.4, -1, len], [-2.4, 3.4, len], [-2.4, 3.4, 0]], [1, 0, 0]);
  fl([[-2.4, -1, len], [-0.05, -1, len], [-0.05, 3.4, len], [-2.4, 3.4, len]], [0, 0, -1]);
  fl([[-1.9, -1, 0], [-1.0, -1, 0], [-1.0, 3.4, 0], [-1.9, 3.4, 0]], [0, 0, -1]);
  b.use(C.brown, KIND.paint, { night: 0.12 });
  flat(b, ring(-0.05, 0.95).map(([u, v]) => [Math.max(u, -2.4), 3.4, v]), DOWN);
  b.use(0x2b2826, KIND.tile, { night: 0.2 });
  flat(b, ring(-0.2, 0.8).map(([u, v]) => [Math.max(u, -2.4), 0, v]), UP);
  stone(b);
  fl([[-0.2, -1, 1.0], [-0.2, -1, len], [-0.2, 0, len], [-0.2, 0, 1.0]], [1, 0, 0]);
  // The red-brown band at the floor line, and the first storey above it. Behind the recesses the wall is solid.
  layer(3.4, 4.1, -0.05, 0.95, C.band);
  layer(4.1, 4.4, 0, 1, C.lip);
  layer(4.4, 5.55, -0.8, 1, C.wall);
  paint(b, C.wall);
  bx(-D, -1.5, 5.55, 8.9, 0, len, 'S');
  layer(8.9, 10.0, -0.8, 1, C.wall);
  // The cornice stands out in two steps, then the peach frieze, a dark blue ledge, and the roof behind the parapet.
  layer(10.0, 10.35, -0.35, 1, C.cornice);
  layer(10.35, 10.8, 0.12, 1.12, C.cornice, { bottom: true });
  layer(10.8, 11.2, 0, 1, C.pink);
  layer(11.2, 11.4, 0.1, 1, C.navy, { bottom: true, topHex: C.roof });
  layer(11.4, 12.1, -0.1, 1, C.blue, { skip: [0], D: 1.3 });
  // Nobody walks into it.
  o.wall(-0.5, V(len), -0.5, V(1.2), -1, 6);
  o.wall(-0.5, V(1.2), -1.9, V(0), -1, 6);
  o.wall(-9, V(len), -0.5, V(len), -1, 6);
  o.wall(-9, V(0), -9, V(len), -1, 6);
}

// The columns of the gallery, and everything on the front of the first storey.
function wingFront(o, dir, len) {
  const { b, plain } = o, { V, bx, fl, tb } = kit(o, dir, len), sides = plain ? 6 : 8;
  // Three short, thick orange columns with rings at the foot and a capital, as high as the gallery (3.4 m).
  for (const s of [1.6, 5.3, len - 3.2]) {
    paint(b, 0xc4623f);
    tb([-0.55, -0.9, s], [-0.55, 0.3, s], 0.6, 0.55, sides, false);
    paint(b, C.column);
    tb([-0.55, 0.3, s], [-0.55, 2.65, s], 0.48, 0.56, sides, false);
    paint(b, 0xd2764b);
    tb([-0.55, 2.65, s], [-0.55, 3.0, s], 0.58, 0.72, sides, false);
    paint(b, C.column);
    bx(-1.3, 0.2, 3.0, 3.4, s - 0.75, s + 0.75, plain ? 'XsS' : 'XxsS');
  }
  // The low wall in front of the first storey, with a darker top.
  paint(b, C.pink);
  bx(-0.3, -0.1, 4.4, 4.9, 1.2, len, 'XYsS');
  if (!plain) {
    paint(b, C.column);
    bx(-0.34, -0.06, 4.9, 4.97, 1.2, len, 'XYsS');
  }
  // Pilasters between the groups of windows, with a foot and a wide capital.
  const pier = (a, e, hex) => {
    paint(b, hex);
    bx(-1.5, -0.4, 5.95, 8.4, a + 0.08, e - 0.08, 'XsS');
    bx(-1.5, -0.3, 8.4, 9.0, a, e, plain ? 'XYsS' : 'XYysS');
    if (!plain) bx(-1.5, -0.35, 5.55, 5.95, a + 0.03, e - 0.03, 'XYsS');
    else bx(-1.5, -0.4, 5.55, 5.95, a + 0.08, e - 0.08, 'XYsS');
  };
  // The corner next to the tower is cut: the pilaster there follows it.
  const corner = (f, s1) => [[-1.5, 0], [f - 1.0, 0], [f, 1.0], [f, s1], [-1.5, s1]].map(([u, s]) => [u, V(s)]);
  paint(b, C.pink);
  solid(b, corner(-0.4, 1.8), 5.95, 8.4, { skip: [0, 4], top: false });
  solid(b, corner(-0.35, 1.83), 5.55, 5.95, { skip: [0, 4] });
  solid(b, corner(-0.3, 1.85), 8.4, 9.0, { skip: [0, 4], bottom: true });
  // The pilasters between the groups, and at the end.
  pier(5.7, 7.0, C.column);
  pier(10.9, 12.2, C.pink);
  pier(len - 0.7, len, C.column);
  // A frieze of peach scallops under the parapet.
  if (!plain) {
    for (let s = 1.1, i = 0; s + 0.8 <= len + 0.01; s += 0.8, i++) {
      paint(b, [0xf4b8a0, 0xf8e0d0, 0xf4b8a0, 0x7ccfc0][i % 4], 0.65);
      const c = s + 0.4;
      fl([[0.015, 11.18, s], [0.015, 11.18, s + 0.8], [0.015, 11.0, s + 0.8], [0.015, 10.83, c + 0.25], [0.015, 10.83, c - 0.25], [0.015, 11.0, s]], [1, 0, 0]);
    }
  }
}

// The windows of the first storey: small shrines in a dark recess, in groups of two (and one at the end).
function wingGroups(o, dir, len, which) {
  const { b, plain } = o, { bx, fl, tb } = kit(o, dir, len);
  // The groups: windows like small shrines in a dark recess. width 3.9 m with two shrines, or one shrine in the last.
  const groups = [[1.8, 5.7, 2], [7.0, 10.9, 2], [12.2, len - 0.7, 1]];
  const OUT = [C.teal, C.blue, C.green], INN = [0xe9b830, C.teal, C.rose], PAN = [C.green, 0x3b8f87, C.blue];
  groups.forEach(([a, e, n], g) => {
    if (!which.includes(g)) return;
    const mid = (a + e) / 2;
    // The recess.
    b.use(C.maroon, KIND.paint, { night: 0.25 });
    fl([[-1.5, 5.55, a + 0.3], [-1.5, 5.55, e - 0.3], [-1.5, 8.9, e - 0.3], [-1.5, 8.9, a + 0.3]], [1, 0, 0]);
    fl([[-1.5, 8.9, a + 0.3], [-0.8, 8.9, a + 0.3], [-0.8, 8.9, e - 0.3], [-1.5, 8.9, e - 0.3]], [0, -1, 0]);
    // Posts at the two sides, each with a capital.
    paint(b, OUT[g]);
    bx(-1.5, -0.6, 5.7, 8.7, a, a + 0.3, plain ? 'XS' : 'XYS');
    bx(-1.5, -0.6, 5.7, 8.7, e - 0.3, e, plain ? 'Xs' : 'XYs');
    paint(b, C.pink);
    bx(-1.5, -0.55, 8.7, 8.9, a - 0.04, a + 0.34, 'XYsS');
    bx(-1.5, -0.55, 8.7, 8.9, e - 0.34, e + 0.04, 'XYsS');
    // The sill, with three tiles under it.
    paint(b, C.teal);
    bx(-1.5, -0.45, 5.55, 5.7, a - 0.05, e + 0.05, 'XYsS');
    b.use(0x16293f, KIND.paint, { night: 0.35 });
    bx(-0.8, -0.77, 4.7, 5.5, a + 0.1, e - 0.1, 'X');
    const tiles = n === 2 ? 3 : 1, tw = (e - a - 0.5) / tiles;
    for (let i = 0; i < tiles; i++) {
      paint(b, [0x3a6ab0, 0x5a8a3a, C.teal][(i + g) % 3], 0.5);
      bx(-0.8, -0.74, 4.78, 5.42, a + 0.25 + i * tw + 0.06, a + 0.25 + (i + 1) * tw - 0.06, 'X');
    }
    // The shrines: a small roof with a dome, and a red cone like a tiny tower on the floor.
    const at = n === 2 ? [mid - 1.0, mid + 1.0] : [mid];
    if (!plain) for (const c of at) {
      paint(b, C.rose, 0.6);
      bx(-1.45, -0.85, 7.2, 7.5, c - 0.6, c + 0.6, 'XYysS');
      paint(b, C.blue, 0.6);
      tb([-1.15, 7.5, c], [-1.15, 8.0, c], 0.5, 0.1, 8, true);
      paint(b, C.cornice, 0.6);
      tb([-1.1, 5.7, c], [-1.1, 6.55, c], 0.3, 0.05, 8, true);
    }
    // The tall slim panel between the two shrines.
    if (n === 2) {
      paint(b, PAN[g], 0.4);
      fl([[-1.48, 5.95, mid - 0.25], [-1.48, 5.95, mid + 0.25], [-1.48, 7.9, mid + 0.25], [-1.48, 8.4, mid], [-1.48, 7.9, mid - 0.25]], [1, 0, 0]);
      if (!plain) {
        paint(b, INN[g]);
        for (const k of [-1, 1]) bx(-1.5, -0.9, 5.7, 8.5, mid + k * 0.36 - 0.07, mid + k * 0.36 + 0.07, 'XYsS');
      }
    }
    // The lintel, and over it the arched pediment, blue with a teal edge.
    paint(b, C.teal);
    bx(-1.5, -0.45, 8.9, 9.12, a - 0.05, e + 0.05, plain ? 'XY' : 'XYysS');
    paint(b, C.teal, 0.55);
    fl(arch(-0.5, mid, 9.12, e - a - 0.1, 0.8), [1, 0, 0]);
    paint(b, C.blue, 0.55);
    fl(arch(-0.46, mid, 9.16, e - a - 0.45, 0.58), [1, 0, 0]);
  });
}

// The parapet with its small shrines, and the yellow board.
function wingTop(o, dir, len) {
  const { b, plain } = o, { V, bx, fl, tb } = kit(o, dir, len);
  // Every 1.95 m: a small arched shrine with a figure, or an orange block with a dome.
  for (let s = 1.6, k = 0; s < len - 0.9; k++, s += 1.95) {
    if (k % 2 === 0 && !plain) {
      paint(b, C.cornice, 0.6);
      fl(arch(-0.08, s, 12.1, 1.3, 1.15), [1, 0, 0]);
      paint(b, C.teal, 0.5);
      fl(arch(-0.04, s, 12.1, 0.9, 0.8), [1, 0, 0]);
      paint(b, k % 4 ? 0x3a6ab0 : C.gold, 0.7);
      bx(-0.07, 0.02, 12.1, 12.75, s - 0.14, s + 0.14, 'X');
    } else {
      paint(b, C.column, 0.6);
      bx(-0.7, -0.1, 12.1, 12.8, s - 0.45, s + 0.45, 'XYsS');
      paint(b, k % 3 ? C.teal : C.blue, 0.6);
      tb([-0.4, 12.8, s], [-0.4, 13.4, s], 0.42, 0.08, plain ? 6 : 8, true);
      if (!plain) {
        gilt(b);
        tb([-0.4, 13.4, s], [-0.4, 13.65, s], 0.06, 0.02, 5, false);
      }
    }
  }
  // The yellow boards stand on posts and lean a little to the road, so that they can be read from below. The north wing has
  // the English one, the south wing the one in Tamil.
  const lean = 0.2, sn = Math.sin(lean), cs = Math.cos(lean), s0 = dir < 0 ? 4.6 : 5.0, s1 = s0 + 6, y = 13.2, h = 1.5, ub = -0.7;
  const at = (s, up, out = 0) => [ub + sn * up + cs * out, y + cs * up - sn * out, s];
  paint(b, 0x2b2b2b, 0.4);
  for (const s of plain ? [s0 + 0.4, s1 - 0.4] : [s0 + 0.4, (s0 + s1) / 2, s1 - 0.4]) tb([ub - 0.05, 12.1, s], [ub + sn * 0.45 - 0.05, y + 0.45, s], 0.05, 0.05, 4, false);
  b.use(C.yellow, KIND.paint, { night: 0.7, lit: 0.05 });
  fl([at(s0, 0, -0.12), at(s1, 0, -0.12), at(s1, h, -0.12), at(s0, h, -0.12)], [-cs, sn, 0]);
  fl([at(s0, 0, -0.12), at(s1, 0, -0.12), at(s1, 0), at(s0, 0)], [-sn, -cs, 0]);
  fl([at(s0, h, -0.12), at(s1, h, -0.12), at(s1, h), at(s0, h)], [sn, cs, 0]);
  fl([at(s0, 0, -0.12), at(s0, h, -0.12), at(s0, h), at(s0, 0)], [0, 0, -1]);
  fl([at(s1, 0, -0.12), at(s1, h, -0.12), at(s1, h), at(s1, 0)], [0, 0, 1]);
  // The reader stands on the road and looks west: his left is south, which is the near end s0 on the north wing and the far end s1 on the south wing.
  const [l, r] = dir < 0 ? [s0, s1] : [s1, s0];
  board(o, dir < 0 ? 'templeSign' : 'templeSignTamil', [at(l, 0, 0.005), at(r, 0, 0.005), at(r, h, 0.005), at(l, h, 0.005)].map(([u, yy, s]) => [u, yy, V(s)]));
}

// ---------- the whole ----------

export function* temple(t) {
  const yT = t.ground(XF + FR, ZT);
  standing(t, XF, yT, ZT, 0, base);
  yield;
  for (const [from, to] of [[0, 2], [2, 4]]) {
    standing(t, XF, yT, ZT, 0, (o) => { for (let i = from; i < to; i++) tier(o, i); });
    yield;
  }
  standing(t, XF, yT, ZT, 0, (o) => { for (let i = 4; i < TIERS.length; i++) tier(o, i); crown(o); horses(o); });
  yield;
  for (const dir of [-1, 1]) {
    const zi = ZT + dir * FLARE, len = dir < 0 ? zi - NORTH : SOUTH - zi;
    const g = (s) => t.ground(XF - 1, zi + dir * s), yW = (g(1) + g(len / 2) + g(len - 1)) / 3 + 0.08;
    standing(t, XF, yW, zi, 0, (o) => wingBody(o, dir, len));
    yield;
    standing(t, XF, yW, zi, 0, (o) => wingFront(o, dir, len));
    yield;
    for (const which of [[0], [1, 2]]) {
      standing(t, XF, yW, zi, 0, (o) => wingGroups(o, dir, len, which));
      yield;
    }
    standing(t, XF, yW, zi, 0, (o) => wingTop(o, dir, len));
    yield;
  }
  // The courtyard behind the gate and the wings. It follows the land, which falls 2 m towards the south. Then the prayer hall with its gold roof.
  const y = t.ground(-1705, 1599), { b, plain } = t, gate = XF + BK, wings = XF - 9;
  b.use(0xd8d0bd, KIND.tile, { night: 0.5 });
  for (const [x0, x1, z0, z1, i, j] of [[-1730, gate, NORTH, SOUTH, 10, 10], [gate, wings, NORTH, ZT - FLARE, 1, 4], [gate, wings, ZT + FLARE, SOUTH, 1, 4]]) {
    sheet(b, i, j, (u, v) => { const x = mix(x0, x1, u), z = mix(z0, z1, v); return [x, t.ground(x, z) + 0.07, z]; }, UP);
  }
  b.use(0xe5a07c, KIND.paint, { night: 0.5, lit: 0.04 }).box(-1722, -1700, y - 1.8, y + 6.5, 1590, 1608, 'xXzZ');
  b.use(0xe8a4b8, KIND.paint, { night: 0.5 }).box(-1722.2, -1699.8, y + 6.5, y + 7.2, 1589.8, 1608.2);
  b.use(0xd9a82b, KIND.gold ?? KIND.paint, { night: 0.8 });
  for (const [x, z] of plain ? [[-1711, 1599]] : [[-1716, 1595], [-1706, 1595], [-1716, 1603], [-1706, 1603], [-1711, 1599]]) b.tube([x, y + 7.2, z], [x, y + 9.4, z], 1.2, 0.1, plain ? 6 : 10);
  t.wall(-1722, 1590, -1700, 1590, y - 1.8, y + 7);
  t.wall(-1700, 1590, -1700, 1608, y - 1.8, y + 7);
  t.wall(-1700, 1608, -1722, 1608, y - 1.8, y + 7);
  t.wall(-1722, 1608, -1722, 1590, y - 1.8, y + 7);
}
