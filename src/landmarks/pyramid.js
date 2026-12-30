// Sunway Pyramid, only the grand entrance: a lion lying like the Sphinx on a raised deck over the
// road, an Egyptian gate between its paws, and a pyramid of dark glass behind it. The city draws
// the mall itself. Its north wall has a V-shaped notch here, and the road and the drop-off lane of
// the map run under the deck, so every pier and column stands between them.

import { KIND, triangles } from '../world/build.js';

// Own surfaces (see paint below).
const LION = 20, NEMES = 21, PANES = 22, GLYPHS = 23, CLAD = 24, STONE = 25, SMOOTH = 26;

const COL = {
  lion: 0xc4a06c, stone: 0xbb9c6e, clad: 0xc0a478, trim: 0xcdb489, dark: 0x8a6c48, shade: 0x5d4730,
  gold: 0xb59650, blue: 0x3f5d74, red: 0x8c4f38, green: 0x55735c, nose: 0x6a4a36, line: 0x3a2a1e,
  eye: 0xd8ccae, iris: 0x8a5a22, pane: 0x1b2a40, steel: 0xaeb4b8, glass: 0x27313a, lamp: 0xf0ddb0,
};

const A = 75.5; // the middle of the entrance, x
const DECK = 12.5, SOFFIT = 11; // the deck the lion lies on
const PY = { half: 24, base: DECK - 0.5, tip: 57, front: -88 }; // the glass pyramid
const WALLTOP = 36; // a little over the mall roof

// The mall wall around the notch, from west to east (from the map).
const NOTCH = [[41, -88.6], [47, -88.5], [62.7, -73.8], [68.8, -68], [82.4, -68], [87.9, -73.8], [105.6, -92.4], [108, -92.4]];

// ---------- small helpers ----------

const P = (u, y, z) => [A + u, y, z];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const bell = (v, w) => Math.exp(-((v / w) ** 2));
const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// Reads a table of [key, value...] rows, with a soft curve between the rows.
function table(rows, key, col = 1) {
  let i = 0;
  while (i < rows.length - 2 && key > rows[i + 1][0]) i++;
  const p0 = rows[Math.max(0, i - 1)], p1 = rows[i], p2 = rows[i + 1], p3 = rows[Math.min(rows.length - 1, i + 2)];
  const h = p2[0] - p1[0], t = clamp((key - p1[0]) / h, 0, 1);
  const m1 = ((p2[col] - p0[col]) / (p2[0] - p0[0])) * h, m2 = ((p3[col] - p1[col]) / (p3[0] - p1[0])) * h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[col] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[col] + (t3 - t2) * m2;
}

// A soft skin over rings of points, with smooth normals. Rings go round as in Build.skin.
function loft(b, rings, { closed = true, caps = '' } = {}) {
  const n = rings[0].length, m = closed ? n : n - 1;
  const sum = rings.map((r) => r.map(() => [0, 0, 0]));
  for (let r = 1; r < rings.length; r++) {
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n;
      const a = rings[r - 1][i], c = rings[r][j], q = rings[r - 1][j], d = rings[r][i];
      const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - q[0], d[1] - q[1], d[2] - q[2]];
      const nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0];
      for (const s of [sum[r - 1][i], sum[r - 1][j], sum[r][j], sum[r][i]]) { s[0] += nx; s[1] += ny; s[2] += nz; }
    }
  }
  const normal = sum.map((r) => r.map((s) => { const l = Math.hypot(...s) || 1; return [s[0] / l, s[1] / l, s[2] / l]; }));
  for (let r = 1; r < rings.length; r++) {
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n;
      const pts = [rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]];
      b.face(pts, [normal[r - 1][i], normal[r - 1][j], normal[r][j], normal[r][i]], pts.map((p) => [p[0] + p[2], p[1]]));
    }
  }
  const flat = (r) => r.map((p) => [p[0] + p[2], p[1]]);
  if (caps.includes('a')) { const r = [...rings[0]].reverse(); b.face(r, null, flat(r)); }
  if (caps.includes('z')) { const r = rings[rings.length - 1]; b.face(r, null, flat(r)); }
}

// A ring lying across the z axis (for legs and bodies that run north to south).
function across(u, y, z, w, h, n, sides) {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return P(u + w * pow(Math.cos(a), 2 / n), y + h * pow(Math.sin(a), 2 / n), z);
  });
}

// A flat ring (for things that stand up). zf: depth to the front (north), zb: to the back.
function level(u, y, z, w, zf, zb, n, sides) {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2, s = Math.sin(a);
    return P(u + w * pow(Math.cos(a), 2 / n), y, z - (s > 0 ? zf : zb) * pow(s, 2 / n));
  });
}

// A rounded lump: an egg with soft corners, long in z.
function lump(b, u, y, z, w, h, l, sides = 16, slices = 8, n = 2.2) {
  const rings = [];
  for (let i = 0; i <= slices; i++) {
    const a = -Math.PI / 2 + (i / slices) * Math.PI, k = Math.max(0.04, Math.cos(a));
    rings.push(across(u, y, z + l * Math.sin(a), w * k, h * k, n, sides));
  }
  loft(b, rings, { caps: 'az' });
}

// A pipe along a list of points.
function pipe(b, pts, r, sides = 6, taper = 1) {
  for (let i = 1; i < pts.length; i++) {
    const t0 = (i - 1) / (pts.length - 1), t1 = i / (pts.length - 1);
    b.tube(pts[i - 1], pts[i], r * lerp(1, taper, t0), r * lerp(1, taper, t1), sides, i === 1 || i === pts.length - 1);
  }
}

// A wall block whose sides lean in, like Egyptian gate towers. box: [u0, u1, z0, z1] at the foot.
function battered(b, [u0, u1, z0, z1], y0, y1, ix, iz = ix, top = true) {
  const low = [P(u0, y0, z0), P(u1, y0, z0), P(u1, y0, z1), P(u0, y0, z1)];
  const up = [P(u0 + ix, y1, z0 + iz), P(u1 - ix, y1, z0 + iz), P(u1 - ix, y1, z1 - iz), P(u0 + ix, y1, z1 - iz)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.face([low[j], low[i], up[i], up[j]]);
  }
  if (top) b.face([up[3], up[2], up[1], up[0]]);
  return { low, up };
}

// The hollow Egyptian cornice around a box [u0, u1, z0, z1]: a round bead, a curve out, a flat top.
function cornice(b, [u0, u1, z0, z1], y, size = 1, fine = true) {
  const profile = fine
    ? [[0, 0], [0.18, 0.06], [0.24, 0.2], [0.12, 0.34], [0.14, 0.62], [0.26, 0.88], [0.48, 1.12], [0.78, 1.3], [0.82, 1.3], [0.82, 1.56]]
    : [[0, 0], [0.15, 0.5], [0.8, 1.3], [0.82, 1.56]];
  const ring = ([d, h]) => {
    const e = d * size;
    return [P(u0 - e, y + h * size, z0 - e), P(u1 + e, y + h * size, z0 - e), P(u1 + e, y + h * size, z1 + e), P(u0 - e, y + h * size, z1 + e)];
  };
  const rings = profile.map(ring);
  for (let r = 1; r < rings.length; r++) {
    b.use(r > 0 && r < 4 && fine ? COL.gold : COL.trim, SMOOTH);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.face([rings[r - 1][j], rings[r - 1][i], rings[r][i], rings[r][j]]);
    }
  }
  b.use(COL.trim, SMOOTH);
  b.face([...rings[rings.length - 1]].reverse());
}

// A column with a bundled shaft and an open papyrus head. h: from the foot to the top.
function column(b, u, z, y0, y1, r, fine = true) {
  const sides = fine ? 24 : 8, head = r * 2.7, neck = y1 - head - 0.45;
  const round = (y, rad, lobe = 0) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2, k = rad * (1 + lobe * (Math.abs(Math.sin(a * 4)) - 0.6));
    return P(u + k * Math.cos(a), y, z - k * Math.sin(a));
  });
  b.use(COL.trim, SMOOTH);
  loft(b, [round(y0, r * 1.5), round(y0 + r * 0.5, r * 1.45), round(y0 + r * 0.75, r * 0.9)]);
  b.use(COL.clad, SMOOTH);
  loft(b, [round(y0 + r * 0.7, r * 0.85, 0.12), round(y0 + r * 2.2, r * 1.04, 0.16), round(lerp(y0, neck, 0.6), r * 0.94, 0.15), round(neck, r * 0.76, 0.12)]);
  // Painted ties under the head.
  if (fine) {
    [COL.red, COL.gold, COL.blue, COL.gold].forEach((c, i) => {
      b.use(c, SMOOTH);
      const y = neck - 0.9 * r + i * 0.22 * r;
      loft(b, [round(y, r * 0.86), round(y + 0.2 * r, r * 0.86)]);
    });
  }
  // The head: green stalk leaves, then the wide open flower.
  b.use(COL.green, SMOOTH);
  loft(b, [round(neck, r * 0.8), round(neck + head * 0.3, r * 0.95, 0.2), round(neck + head * 0.55, r * 1.1, 0.25)]);
  b.use(COL.trim, SMOOTH);
  loft(b, [round(neck + head * 0.55, r * 1.1, 0.25), round(neck + head * 0.8, r * 1.45, 0.14), round(neck + head, r * 1.95, 0.1)]);
  b.use(COL.blue, SMOOTH);
  loft(b, [round(neck + head, r * 1.95, 0.1), round(neck + head + 0.14, r * 1.8)], { caps: 'z' });
  b.use(COL.stone, STONE).box(A + u - r * 1.25, A + u + r * 1.25, neck + head + 0.1, y1, z - r * 1.25, z + r * 1.25, 'xXyzZ');
}

// A standing king, hands crossed on the chest, on a plinth. s: size (1 is 6 m tall).
function king(b, u, z, y, s) {
  const p = (du, dy, dz) => P(u + du * s, y + dy * s, z + dz * s);
  const box = (du, dy, dz, w, h, d) => b.box(A + u + (du - w / 2) * s, A + u + (du + w / 2) * s, y + dy * s, y + (dy + h) * s, z + (dz - d / 2) * s, z + (dz + d / 2) * s);
  b.use(COL.dark, STONE);
  box(0, 0, 0, 2, 0.6, 1.6);
  b.use(COL.trim, SMOOTH);
  box(0, 0.6, 0.45, 1.3, 4.4, 0.35); // the back pillar
  for (const q of [-1, 1]) {
    b.tube(p(q * 0.3, 0.6, -0.05), p(q * 0.34, 2.5, 0), 0.21 * s, 0.33 * s, 8);
    box(q * 0.3, 0.6, -0.4, 0.34, 0.2, 0.55);
  }
  // Kilt, chest, arms.
  const oval = (dy, w, d) => level(u, y + dy * s, z, w * s, d * s, d * s, 2.6, 14);
  b.use(COL.gold, SMOOTH);
  loft(b, [oval(2.0, 0.78, 0.44), oval(2.9, 0.58, 0.38)], { caps: 'a' });
  b.use(COL.blue, SMOOTH);
  loft(b, [oval(2.9, 0.6, 0.4), oval(3.1, 0.6, 0.4)]);
  b.use(COL.lion, SMOOTH);
  loft(b, [oval(3.1, 0.52, 0.32), oval(3.9, 0.72, 0.42), oval(4.4, 0.86, 0.36), oval(4.62, 0.4, 0.24)], { caps: 'z' });
  for (const q of [-1, 1]) {
    b.tube(p(q * 0.85, 4.3, 0), p(q * 0.84, 3.25, -0.12), 0.2 * s, 0.17 * s, 7);
    b.tube(p(q * 0.84, 3.3, -0.14), p(-q * 0.3, 3.85, -0.48), 0.17 * s, 0.13 * s, 7);
    b.use(COL.gold, SMOOTH).tube(p(-q * 0.3, 3.8, -0.52), p(-q * 0.55, 4.6, -0.5), 0.05 * s, 0.05 * s, 5);
    b.use(COL.lion, SMOOTH);
  }
  // Head with cloth and crown.
  lump(b, u, y + 5.05 * s, z - 0.03 * s, 0.36 * s, 0.46 * s, 0.36 * s, 12, 7);
  b.use(COL.dark, SMOOTH);
  for (const q of [-1, 1]) box(q * 0.14, 5.1, -0.38, 0.15, 0.06, 0.06);
  b.use(COL.gold, NEMES);
  for (const q of [-1, 1]) {
    loft(b, [level(u + q * 0.5 * s, y + 4.15 * s, z - 0.3 * s, 0.17 * s, 0.1 * s, 0.1 * s, 3, 8), level(u + q * 0.55 * s, y + 5.0 * s, z - 0.05 * s, 0.3 * s, 0.2 * s, 0.3 * s, 3, 8), level(u + q * 0.3 * s, y + 5.55 * s, z, 0.2 * s, 0.26 * s, 0.3 * s, 2.5, 8)], { caps: 'az' });
  }
  loft(b, [oval(5.3, 0.45, 0.4), oval(5.55, 0.4, 0.38), oval(5.68, 0.16, 0.16)], { caps: 'az' });
  b.use(COL.gold, KIND.gold).box(A + u - 0.07 * s, A + u + 0.07 * s, y + 5.4 * s, y + 5.95 * s, z - 0.5 * s, z - 0.4 * s);
}

// The sun disc with spread wings, facing north.
function wingedSun(b, u, y, z, s) {
  b.use(COL.red, SMOOTH).tube(P(u, y, z + 0.1), P(u, y, z - 0.25 * s), 0.72 * s, 0.6 * s, 20);
  b.use(COL.gold, KIND.gold).tube(P(u, y, z + 0.1), P(u, y, z - 0.16 * s), 0.9 * s, 0.9 * s, 20);
  const feathers = [COL.blue, COL.gold, COL.green];
  for (const q of [-1, 1]) {
    feathers.forEach((c, i) => {
      b.use(c, SMOOTH);
      const top = y + (0.42 - i * 0.34) * s, len = (5.6 - i * 0.9) * s, zz = z - 0.06 * (3 - i);
      const a = [u + q * 0.7 * s, top], e = [u + q * len, top + 0.45 * s], f = [u + q * (len - 0.8 * s), top - 0.05 * s], g = [u + q * 0.7 * s, top - 0.34 * s];
      const pts = [a, e, f, g].map(([px, py]) => P(px, py, zz));
      b.face(q > 0 ? pts : pts.reverse());
    });
  }
}

// Capital letters made of bars, facing north. Read from the front, so they run towards -u.
const FONT = {
  S: [[1, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [1, 0, 0, 0]],
  U: [[0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1]],
  N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  W: [[0, 1, 0.18, 0], [0.18, 0, 0.5, 0.65], [0.5, 0.65, 0.82, 0], [0.82, 0, 1, 1]],
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.38, 0.78, 0.38]],
  Y: [[0, 1, 0.5, 0.52], [1, 1, 0.5, 0.52], [0.5, 0.52, 0.5, 0]],
  P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [1, 0.5, 0, 0.5]],
  R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.52], [1, 0.52, 0, 0.52], [0.35, 0.52, 1, 0]],
  M: [[0, 0, 0, 1], [0, 1, 0.5, 0.45], [0.5, 0.45, 1, 1], [1, 1, 1, 0]],
  I: [[0.5, 0, 0.5, 1]],
  D: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 1, 0.68], [1, 0.68, 1, 0.32], [1, 0.32, 0.6, 0], [0.6, 0, 0, 0]],
};

function words(b, text, y, z, high) {
  const wide = high * 0.6, gap = high * 0.26;
  const size = (c) => (c === 'I' ? wide * 0.3 : c === ' ' ? wide * 0.7 : c === 'W' || c === 'M' ? wide * 1.2 : wide);
  let x = [...text].reduce((t, c) => t + size(c) + gap, -gap) / 2;
  b.use(COL.line, SMOOTH, { glow: 0 });
  for (const c of text) {
    const w = size(c);
    for (const [x0, y0, x1, y1] of FONT[c] ?? []) {
      b.beam(P(x - x0 * w, y + y0 * high, z), P(x - x1 * w, y + y1 * high, z), high * 0.13, high * 0.13);
    }
    x -= w + gap;
  }
}

// ---------- the lion ----------

const HZ = -101; // the middle of the head
const WIDE = [[22.4, 1.1], [23.1, 2.35], [24, 3.2], [25, 3.85], [26.5, 4.3], [28, 4.45], [29.5, 4.3], [31, 3.85], [32, 3.0]];
const DEEP = [[22.4, 2.0], [23.1, 3.2], [24, 3.85], [25, 4.15], [26, 4.2], [27, 4.15], [28, 4.1], [29, 4.3], [30, 4.35], [31, 3.95], [32, 2.9]];
const POWER = 2.5;

// How far a spot on the face stands out from the plain egg shape: muzzle, nose, eyes, mouth.
function carve(u, y) {
  const s = Math.abs(u);
  let d = 0;
  d += 1.75 * bell(s - 1.15, 1.15) * bell(y - 24.95, y > 24.95 ? 0.85 : 0.75); // whisker pads
  d += 1.15 * bell(u, 0.85) * clamp((y - 24.9) / 1.2, 0, 1) * clamp((29.6 - y) / 1.4, 0, 1); // nose bridge
  d += 0.95 * bell(u, 1.0) * bell(y - 26.15, 0.62); // nose tip
  d += 0.95 * bell(u, 1.5) * bell(y - 23.15, 0.55); // chin
  d -= 0.75 * bell(s - 2.05, 1.05) * bell(y - 28.0, 0.72); // eye sockets
  d += 0.62 * bell(s - 1.9, 1.55) * bell(y - 29.15, 0.42); // brows
  d -= 0.75 * bell(y - (23.95 - 0.07 * s * s), 0.2) * clamp((2.5 - s) / 0.5, 0, 1); // mouth
  d -= 0.35 * bell(u, 0.16) * bell(y - 24.9, 0.7); // the groove under the nose
  d += 0.35 * bell(s - 3.0, 0.9) * bell(y - 26.3, 1.1); // cheeks
  return d;
}

// z of the face at (u, y).
function face(u, y) {
  const w = table(WIDE, y), e = clamp(Math.abs(u) / w, 0, 1);
  return HZ - table(DEEP, y) * (1 - e ** POWER) ** (1 / POWER) - carve(u, y) * (1 - e ** 4);
}

function head(b, fine) {
  const slices = fine ? 56 : 9, front = fine ? 52 : 8, back = fine ? 8 : 4;
  const rings = [];
  for (let r = 0; r <= slices; r++) {
    const y = lerp(22.4, 32, r / slices), w = table(WIDE, y);
    const ring = [];
    for (let i = 0; i <= front; i++) {
      const t = i / front, u = w * lerp(Math.cos(t * Math.PI), 1 - 2 * t, 0.55);
      ring.push(P(u, y, face(u, y)));
    }
    for (let i = 1; i < back; i++) {
      const a = (i / back) * Math.PI;
      ring.push(P(-w * Math.cos(a), y, HZ + 3.6 * Math.sin(a) ** 0.8));
    }
    rings.push(ring);
  }
  b.use(COL.lion, LION);
  loft(b, rings, { caps: 'az' });
}

// A point just in front of the face.
const onFace = (u, y, lift = 0) => P(u, y, face(u, y) - lift);

function eye(b, q) {
  const cu = q * 2.05, cy = 28.0, half = 1.15, n = 10;
  const at = (t, s) => { // t along the eye -1..1, s from the lower to the upper lid 0..1
    const u = cu + t * half, k = 1 - t * t, slant = 0.14 * t * q;
    const y = cy + slant + lerp(-0.3 * k, 0.4 * k, s);
    return onFace(u, y, 0.16 + 0.22 * k * Math.sin(Math.PI * s));
  };
  b.use(COL.eye, SMOOTH);
  const rings = [0, 0.25, 0.5, 0.75, 1].map((s) => Array.from({ length: n + 1 }, (_, i) => at(1 - (2 * i) / n, s)));
  loft(b, rings, { closed: false });
  // Iris and pupil, half hidden under the upper lid for a calm look.
  const disc = (r, c, lift) => {
    const centre = onFace(cu, cy + 0.04, lift);
    b.use(c, SMOOTH).tube([centre[0], centre[1], centre[2] + 0.2], centre, r, r * 0.85, 12);
  };
  disc(0.34, COL.iris, 0.45);
  disc(0.17, COL.line, 0.49);
  const line = (s, lift) => Array.from({ length: n + 1 }, (_, i) => {
    const p = at(-1 + (2 * i) / n, s);
    return [p[0], p[1], p[2] - lift];
  });
  b.use(COL.line, SMOOTH);
  pipe(b, line(1, 0.08), 0.09);
  pipe(b, line(0, 0.05), 0.07);
  b.use(COL.lion, LION);
  pipe(b, line(1, 0).map(([x, y, z]) => [x, y + 0.2, z]), 0.17, 6);
  pipe(b, line(0, 0).map(([x, y, z]) => [x, y - 0.14, z]), 0.1, 6);
  // The painted line that runs out from the eye.
  b.use(COL.line, SMOOTH);
  pipe(b, [0, 0.33, 0.66, 1].map((t) => onFace(cu + q * (half + t * 0.85), cy + 0.14 - t * 0.06, 0.08)), 0.09, 5, 0.6);
}

function features(b) {
  for (const q of [-1, 1]) eye(b, q);
  // Nose leather: a rounded triangle.
  b.use(COL.nose, SMOOTH);
  const nose = [[25.55, 0.14], [25.95, 0.55], [26.4, 0.92], [26.68, 0.72]].map(([y, w]) => {
    const front = Array.from({ length: 9 }, (_, i) => { const u = w * (1 - i / 4); return onFace(u, y, 0.2 * (1 - (u / w) ** 2) + 0.05); });
    const rear = Array.from({ length: 3 }, (_, i) => { const u = w * (-0.5 + i / 2); return onFace(u, y, -0.35); });
    return [...front, ...rear];
  });
  loft(b, nose, { caps: 'az' });
  b.use(COL.line, SMOOTH);
  for (const q of [-1, 1]) pipe(b, [onFace(q * 0.28, 25.82, 0.2), onFace(q * 0.55, 26.0, 0.2)], 0.11, 6);
  pipe(b, [25.55, 25.1, 24.65, 24.25].map((y) => onFace(0, y, 0.04)), 0.07, 5);
  const mouth = Array.from({ length: 17 }, (_, i) => { const u = -2.45 + (i / 16) * 4.9; return onFace(u, 23.95 - 0.07 * u * u, 0.03); });
  pipe(b, mouth, 0.11, 5);
  // Whisker spots.
  b.use(COL.shade, SMOOTH);
  for (const q of [-1, 1]) {
    for (const [u, y] of [[0.75, 25.25], [1.25, 25.35], [1.75, 25.25], [0.95, 24.85], [1.5, 24.9], [2.0, 24.8], [1.2, 24.45], [1.75, 24.45]]) {
      const c = onFace(q * u, y, 0.07), s = 0.08;
      b.face([[c[0] + s, c[1] - s, c[2]], [c[0] - s, c[1] - s, c[2]], [c[0] - s, c[1] + s, c[2]], [c[0] + s, c[1] + s, c[2]]]);
    }
  }
}

// The striped head cloth of the old kings.
const CLOTH = [[22.3, 9.1], [23.5, 8.8], [25, 8.1], [27, 6.9], [29, 5.9], [30.6, 5.3], [32, 4.5], [33, 3.5], [33.8, 2.0], [34.1, 0.7]];

function nemes(b, fine) {
  b.use(COL.gold, NEMES);
  // The wings that spread out behind the face.
  const ys = fine ? [22.3, 22.7, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.2, 30.9] : [22.3, 25, 28, 30.9];
  for (const q of [-1, 1]) {
    const rings = ys.map((y) => {
      const inner = table(WIDE, y) * 0.93, outer = table(CLOTH, y), edge = face(inner, y) - 0.3;
      const sill = Math.max(edge, -103.4);
      const pts = [[inner, sill], [lerp(inner, outer, 0.35), sill - 0.15], [lerp(inner, outer, 0.75), sill + 0.6], [outer, -100.6], [outer - 0.25, -99.2], [lerp(inner, outer, 0.5), -97.6], [inner * 0.8, -97.8]];
      const ring = pts.map(([u, z]) => P(q * u, y, z));
      return q > 0 ? ring.reverse() : ring;
    });
    loft(b, rings, { caps: 'az' });
  }
  // Over the crown.
  const tops = fine ? [30.5, 31.1, 31.7, 32.4, 33, 33.5, 33.85, 34.1] : [30.5, 32.4, 34.1];
  loft(b, tops.map((y) => {
    const w = table(CLOTH, y), f = table([[30.5, 4.75], [31.5, 4.5], [32.5, 3.8], [33.5, 2.6], [34.1, 1.0]], y), back = table([[30.5, 4.6], [32, 4.2], [33.5, 2.8], [34.1, 1.2]], y);
    return level(0, y, HZ, w, f, back, 2.6, fine ? 40 : 10);
  }), { caps: 'az' });
  // The headband.
  if (fine) {
    b.use(COL.gold, KIND.gold);
    const band = (y, lift) => Array.from({ length: 23 }, (_, i) => {
      const a = (i / 22) * Math.PI, u = table(CLOTH, y) * Math.cos(a) * 0.99;
      return P(u, y, HZ - (table([[30.5, 4.75], [31.5, 4.5]], y) + lift) * Math.sin(a) ** (2 / 2.6));
    });
    loft(b, [band(30.45, 0.02), band(30.55, 0.22), band(31.0, 0.22), band(31.12, 0.02)], { closed: false });
    // The rearing cobra.
    pipe(b, [P(0, 30.6, -105.9), P(0, 31.3, -106.15), P(0, 31.9, -105.75), P(0, 32.5, -105.95), P(0, 32.9, -106.3)], 0.26, 8, 0.7);
    loft(b, [[31.5, 0.25], [32.0, 0.62], [32.55, 0.6], [32.95, 0.2]].map(([y, w]) => level(0, y, -106.0, w, 0.22, 0.14, 2, 10)), { caps: 'az' });
    b.use(COL.red, SMOOTH).box(A - 0.18, A + 0.18, 32.8, 33.1, -106.6, -106.25);
  }
  // The two flaps that hang in front of the chest.
  b.use(COL.gold, NEMES);
  for (const q of [-1, 1]) {
    loft(b, [[16.2, 3.75, 1.05, -105.55], [18.5, 4.0, 1.25, -105.35], [21, 4.6, 1.5, -104.2], [22.6, 5.4, 1.85, -103.0]].map(([y, u, w, z]) => level(q * u, y, z, w, 0.45, 0.55, 3.5, fine ? 16 : 6)), { caps: 'az' });
    if (fine) b.use(COL.gold, KIND.gold).box(A + q * 3.75 - 1.1, A + q * 3.75 + 1.1, 15.75, 16.3, -106.1, -105.0).use(COL.gold, NEMES);
  }
  // Round lion ears through the cloth.
  b.use(COL.lion, LION);
  for (const q of [-1, 1]) {
    lump(b, q * 4.55, 31.6, -102.6, 1.25, 1.35, 0.7, fine ? 16 : 6, fine ? 6 : 2);
    if (fine) lump(b.use(COL.dark, SMOOTH), q * 4.55, 31.55, -103.12, 0.7, 0.8, 0.25, 12, 4);
    b.use(COL.lion, LION);
  }
}

const CHEST = [[12.4, 7.0, 4.6], [14.5, 6.7, 5.5], [17, 6.0, 5.6], [19.5, 5.0, 5.0], [21.5, 4.1, 4.0], [23.6, 3.6, 3.2]]; // y, half width, how far north of -99
const chestZ = (u, y) => {
  const w = table(CHEST, y), e = clamp(Math.abs(u) / w, 0, 0.98);
  return -99 - table(CHEST, y, 2) * (1 - e ** 2.5) ** 0.4;
};

function body(b, fine) {
  const sides = fine ? 36 : 10;
  b.use(COL.lion, LION);
  const ys = fine ? [12.4, 13.4, 14.5, 16, 17.5, 19, 20.5, 22, 23.6] : [12.4, 17, 21.5, 23.6];
  loft(b, ys.map((y) => level(0, y, -99, table(CHEST, y), table(CHEST, y, 2), 4, 2.5, sides)), { caps: 'z' });
  // Back and belly, running south into the pyramid.
  const run = [[-101, 6.2, 9.5], [-97, 6.9, 11.2], [-93, 6.4, 9.6], [-89, 6.3, 9.0], [-85, 6.8, 9.8], [-82, 6.6, 9.4], [-79, 4.5, 6.5]];
  const zs = fine ? [-101, -99, -97, -95, -93, -91, -89, -87, -85, -83.5, -82, -80.5, -79] : [-101, -97, -91, -85, -79];
  loft(b, zs.map((z) => { const h = table(run, z, 2) / 2; return across(0, DECK - 0.2 + h, z, table(run, z), h, 2.7, sides); }), { caps: 'az' });
  for (const q of [-1, 1]) {
    // Shoulder, then the great thigh with the hind paw beside it.
    lump(b, q * 5.6, 17.6, -97.5, 3.1, 5.2, 5.5, fine ? 18 : 8, fine ? 8 : 3);
    lump(b, q * 7.0, 16.6, -87.5, 3.5, 5.0, 7.0, fine ? 24 : 8, fine ? 10 : 3, 2.3);
    const hz = fine ? [-84, -88, -92, -95, -96.5, -97.6] : [-84, -94, -97.6];
    loft(b, hz.map((z) => {
      const h = table([[-97.6, 0.7], [-96.5, 1.15], [-94, 1.05], [-88, 1.35], [-84, 1.7]], z);
      return across(q * 9.6, DECK + h - 0.1, z, table([[-97.6, 1.3], [-96.5, 1.9], [-92, 1.55], [-84, 1.9]], z), h, 2.6, fine ? 20 : 8);
    }).reverse(), { caps: 'az' });
    // Foreleg with elbow, then the paw.
    const fz = fine ? [-116, -115, -113.6, -112, -110, -107, -104, -101, -98, -95.5, -94] : [-116, -112, -104, -94];
    const leg = [[-116, 2.6, 1.15], [-115, 3.0, 1.6], [-112.5, 2.95, 1.65], [-110, 2.35, 1.55], [-106, 2.45, 1.75], [-101, 2.6, 2.3], [-97, 2.7, 2.95], [-94, 1.8, 2.0]];
    loft(b, fz.map((z) => { const h = table(leg, z, 2); return across(q * 8.7, DECK + h - 0.1, z, table(leg, z), h, 2.9, fine ? 24 : 8); }), { caps: 'az' });
    if (!fine) continue;
    for (const [du, out] of [[-2.1, 0], [-0.72, 0.35], [0.72, 0.35], [2.1, 0]]) {
      lump(b, q * 8.7 + du, DECK + 0.9, -115.5 - out, 0.72, 1.0, 1.45, 12, 6, 2.4);
      // A claw at the tip of each toe.
      b.use(COL.shade, SMOOTH).beam(P(q * 8.7 + du, DECK + 0.75, -116.85 - out), P(q * 8.7 + du, DECK + 0.12, -117.15 - out), 0.22, 0.3);
      b.use(COL.lion, LION);
    }
  }
  // The tail, lying round the right thigh.
  const tail = [P(4, 13.2, -80), P(9.8, 13.1, -81), P(11.6, 13.1, -84), P(11.8, 13.1, -88), P(11.5, 13.15, -91.5)];
  b.use(COL.lion, LION);
  pipe(b, tail, 0.65, fine ? 10 : 5, 0.8);
  b.use(COL.dark, SMOOTH);
  lump(b, 11.4, 13.25, -92.6, 0.8, 0.75, 1.6, fine ? 12 : 6, fine ? 6 : 2);
}

// The broad collar on the chest.
function collar(b) {
  const bands = [[COL.gold, 0.45], [COL.blue, 0.4], [COL.gold, 0.2], [COL.red, 0.35], [COL.gold, 0.2], [COL.green, 0.35], [COL.gold, 0.45]];
  let top = 21.6;
  for (const [c, h] of bands) {
    b.use(c, SMOOTH);
    const row = (y0) => Array.from({ length: 25 }, (_, i) => {
      const u = 3.9 - (i / 24) * 7.8, y = y0 + 0.11 * u * u;
      return P(u, y, chestZ(u, y) - 0.16);
    });
    loft(b, [row(top - h), row(top)], { closed: false });
    top -= h;
  }
  // Drop beads along the lower edge.
  b.use(COL.gold, KIND.gold);
  for (let i = -6; i <= 6; i++) {
    const u = i * 0.52, y = top + 0.11 * u * u - 0.05, z = chestZ(u, y) - 0.2;
    b.tube(P(u, y, z), P(u, y - 0.55, z - 0.05), 0.09, 0.19, 6);
  }
}

function lion(b, fine) {
  body(b, fine);
  head(b, fine);
  nemes(b, fine);
  if (!fine) {
    b.use(COL.line, SMOOTH);
    for (const q of [-1, 1]) b.box(A + q * 2 - 0.9, A + q * 2 + 0.9, 27.8, 28.4, -105.6, -105);
    b.box(A - 0.8, A + 0.8, 25.7, 26.6, -107.9, -107);
    return;
  }
  features(b);
  collar(b);
}

// ---------- the pyramid ----------

function pyramid(b, fine) {
  const { half, base, tip, front } = PY, mid = front + half, back = front + 2 * half;
  const apex = P(0, tip, mid);
  const corners = [P(half, base, front), P(-half, base, front), P(-half, base, back), P(half, base, back)];
  const slope = Math.hypot(half, tip - base);
  b.use(COL.pane, PANES);
  for (let i = 0; i < 4; i++) b.face([corners[i], corners[(i + 1) % 4], apex], null, [[-half, 0], [half, 0], [0, slope]]);
  // Gold edges, and a gold cap.
  b.use(COL.gold, KIND.gold);
  for (const c of corners) b.beam(c, apex, fine ? 0.85 : 1.1);
  b.beam(corners[0], corners[1], 0.7);
  const k = 0.075, cap = corners.map((c) => c.map((v, i) => lerp(apex[i], v, k) + (i === 1 ? 0.12 : 0)));
  const out = cap.map((c) => [apex[0] + (c[0] - apex[0]) * 1.14, c[1], apex[2] + (c[2] - apex[2]) * 1.14]);
  b.use(COL.gold, KIND.gold, { night: 0.35 });
  const top = [apex[0], apex[1] + 0.9, apex[2]];
  for (let i = 0; i < 4; i++) b.face([out[i], out[(i + 1) % 4], top]);
}

// ---------- deck, piers, gate ----------

// The porch under the pyramid and the deck under the lion.
function decks(b, fine) {
  // Porch.
  b.use(COL.clad, STONE).box(A - PY.half, A + PY.half, 10.4, PY.base, PY.front, -68, 'xXyzY');
  b.use(COL.blue, GLYPHS).box(A - PY.half - 0.05, A - 12.5, 10.55, 11.3, PY.front - 0.06, PY.front, 'z');
  b.box(A + 12.5, A + PY.half + 0.05, 10.55, 11.3, PY.front - 0.06, PY.front, 'z');
  b.use(COL.gold, KIND.gold);
  for (const q of [-1, 1]) b.beam(P(q * 12.5, 11.45, PY.front - 0.15), P(q * PY.half, 11.45, PY.front - 0.15), 0.28);
  // The deck under the lion, with a painted frieze round its edge.
  b.use(COL.clad, STONE).box(A - 12.5, A + 12.5, SOFFIT, DECK, -117.6, PY.front, 'xXyzY');
  b.use(COL.trim, GLYPHS);
  b.box(A - 12.56, A - 12.5, 11.15, 12.15, -117.4, PY.front, 'x');
  b.box(A + 12.5, A + 12.56, 11.15, 12.15, -117.4, PY.front, 'X');
  b.use(COL.gold, KIND.gold);
  for (const q of [-1, 1]) {
    b.beam(P(q * 12.6, DECK - 0.1, -117.6), P(q * 12.6, DECK - 0.1, PY.front), 0.34, 0.4);
    b.beam(P(q * 12.55, SOFFIT + 0.08, -117.6), P(q * 12.55, SOFFIT + 0.08, PY.front), 0.22);
  }
  if (!fine) return;
  // Floodlights on the deck, aimed at the lion.
  for (const q of [-1, 1]) {
    for (let z = -114; z <= -90; z += 6) {
      b.use(COL.line, KIND.steel).box(A + q * 11.9 - 0.3, A + q * 11.9 + 0.3, DECK, DECK + 0.45, z - 0.35, z + 0.35);
      b.use(COL.lamp, KIND.plain, { glow: 0.8 }).box(A + q * 11.56, A + q * 11.6, DECK + 0.08, DECK + 0.38, z - 0.25, z + 0.25, 'xX');
    }
  }
  // Lamps in the ceiling of the passages.
  b.use(COL.lamp, KIND.plain, { glow: 0.9, lit: 0.3 });
  for (const q of [-1, 1]) {
    for (const z of [-109, -99, -92]) b.box(A + q * 3.5 - 0.5, A + q * 3.5 + 0.5, SOFFIT - 0.06, SOFFIT, z - 0.5, z + 0.5, 'y');
    for (const u of [4, 11, 19]) for (const z of [-82, -73]) b.box(A + q * u - 0.45, A + q * u + 0.45, 10.34, 10.4, z - 0.45, z + 0.45, 'y');
  }
}

// The stone towers that carry the paws. The road passes between the front and the rear ones.
const PIERS = [[5.6, 12.4, -117.4, -105.2], [6, 11.5, -94, -86.6]];

function piers(b, ground, fine) {
  for (const q of [-1, 1]) {
    PIERS.forEach(([a, c, z0, z1], k) => {
      const box = q > 0 ? [a, c, z0, z1] : [-c, -a, z0, z1];
      const low = ground(A + q * (a + c) / 2, (z0 + z1) / 2) - 2;
      b.use(COL.clad, STONE);
      const { low: l, up } = battered(b, box, low, SOFFIT, 0.45, 0.45, false);
      if (!fine) return;
      // Rounded mouldings up the corners, a painted band and a plinth.
      b.use(COL.gold, SMOOTH);
      for (let i = 0; i < 4; i++) b.tube(l[i], up[i], 0.24, 0.2, 8, false);
      const [u0, u1] = box;
      b.use(COL.trim, GLYPHS);
      const zf = (y) => z0 + 0.45 * (y - low) / (SOFFIT - low);
      if (k === 0) b.face([P(u1 - 1, 8.6, zf(8.6) - 0.05), P(u0 + 1, 8.6, zf(8.6) - 0.05), P(u0 + 1, 10, zf(10) - 0.05), P(u1 - 1, 10, zf(10) - 0.05)]);
      else b.face([P(u1 - 1, 8.6, zf(8.6) - 0.05), P(u0 + 1, 8.6, zf(8.6) - 0.05), P(u0 + 1, 10, zf(10) - 0.05), P(u1 - 1, 10, zf(10) - 0.05)]);
      b.use(COL.dark, STONE);
      const g = ground(A + q * (a + c) / 2, z0);
      battered(b, [u0 - 0.25, u1 + 0.25, z0 - 0.25, z1 + 0.25], low, g + 0.9, 0.12);
    });
    // A king stands in front of each front tower.
    if (fine) king(b, q * 9, -118.3, ground(A + q * 9, -118.3) - 0.05, 1.3);
  }
}

// The gate between the paws.
function gate(b, ground, fine) {
  const g = ground(A, -115), floor = g + 0.48;
  // Side posts that lean in, and the beam across.
  for (const q of [-1, 1]) {
    const box = q > 0 ? [3.9, 5.7, -117.8, -113.6] : [-5.7, -3.9, -117.8, -113.6];
    b.use(COL.stone, STONE);
    battered(b, box, g - 1.5, 9.6, 0.25, 0.3, false);
    if (!fine) continue;
    b.use(COL.gold, SMOOTH);
    b.tube(P(q * 4.0, g, -117.85), P(q * 4.2, 9.6, -117.55), 0.16, 0.16, 8);
    b.use(COL.trim, GLYPHS);
    const [u0, u1] = [q * 4.95 - 0.5, q * 4.95 + 0.5];
    b.face([P(u1, g + 1.2, -117.82), P(u0, g + 1.2, -117.82), P(u0, 8.6, -117.6), P(u1, 8.6, -117.6)]);
  }
  b.use(COL.stone, STONE).box(A - 5.5, A + 5.5, 9.6, SOFFIT, -117.8, -113.6, 'xXyzZ');
  b.use(COL.blue, GLYPHS).box(A - 4, A + 4, 9.85, 10.75, -117.86, -117.8, 'z');
  // The head of the gate, above the deck. Narrow, so the paws stay in view on both sides.
  b.use(COL.clad, STONE);
  battered(b, [-5.45, 5.45, -119.3, -117.4], SOFFIT, 14.6, 0.35, 0.15, false);
  cornice(b, [-5.1, 5.1, -119.15, -117.55], 14.6, 0.75, fine);
  if (fine) {
    b.use(COL.gold, SMOOTH);
    for (const q of [-1, 1]) b.tube(P(q * 5.45, SOFFIT, -119.3), P(q * 5.1, 14.6, -119.15), 0.18, 0.18, 8);
    b.tube(P(-5.45, SOFFIT, -119.3), P(5.45, SOFFIT, -119.3), 0.16, 0.16, 8);
    b.use(COL.trim, SMOOTH).box(A - 5, A + 5, 11.25, 12.65, -119.36, -119.15);
    words(b, 'SUNWAY PYRAMID', 11.48, -119.4, 0.9);
    wingedSun(b, 0, 13.6, -119.22, 0.8);
    // Two columns in the doorway.
    for (const q of [-1, 1]) column(b, q * 2.45, -115.6, floor - 0.05, 9.6, 0.6);
    // Raised threshold with steps on both sides.
    b.use(COL.trim, KIND.stone);
    b.box(A - 3.9, A + 3.9, g - 0.6, floor, -117.2, -113.4, 'Y');
    for (const [z, way] of [[-117.2, -1], [-113.4, 1]]) {
      for (let i = 0; i < 2; i++) b.box(A - 4.6, A + 4.6, g - 0.6, floor - 0.16 * (i + 1), z + way * 0.34 * i, z + way * 0.34 * (i + 1), 'xXYzZ');
    }
    // Lanterns beside the steps.
    for (const q of [-1, 1]) {
      b.use(COL.line, KIND.steel).box(A + q * 5.1 - 0.18, A + q * 5.1 + 0.18, g - 0.4, g + 1.0, -118.7, -118.34);
      b.use(COL.lamp, KIND.plain, { glow: 0.85 }).box(A + q * 5.1 - 0.24, A + q * 5.1 + 0.24, g + 1.0, g + 1.55, -118.76, -118.28);
      b.use(COL.gold, KIND.gold).box(A + q * 5.1 - 0.3, A + q * 5.1 + 0.3, g + 1.55, g + 1.68, -118.82, -118.22);
    }
  }
}

// The doors into the mall at the back of the notch.
function doors(b, ground, fine) {
  const g = ground(A, -69), z = -68;
  for (const q of [-1, 1]) {
    b.use(COL.stone, STONE);
    battered(b, q > 0 ? [4.4, 6.7, z - 1.4, z] : [-6.7, -4.4, z - 1.4, z], g - 1.5, 8.6, 0.2, 0.2, false);
  }
  b.use(COL.stone, STONE).box(A - 6.5, A + 6.5, 7.6, 8.6, z - 1.2, z, 'xXyz');
  cornice(b, [-6.3, 6.3, z - 1.2, z - 0.2], 8.6, 0.7, fine);
  b.use(COL.glass, KIND.glass, { night: 0.5 }).box(A - 4.5, A + 4.5, g, 7.6, z - 0.45, z - 0.4, 'z');
  b.use(COL.steel, KIND.steel);
  for (let u = -4.5; u <= 4.51; u += 1.5) b.box(A + u - 0.07, A + u + 0.07, g, 7.6, z - 0.55, z - 0.45, 'xXz');
  for (const y of [g + 2.3, g + 3.4, 7.5]) b.box(A - 4.5, A + 4.5, y, y + 0.12, z - 0.56, z - 0.45, 'yzY');
  if (!fine) return;
  b.use(COL.blue, GLYPHS).box(A - 4.4, A + 4.4, 7.75, 8.45, z - 1.26, z - 1.2, 'z');
  wingedSun(b, 0, 10.05, z - 1.35, 0.55);
  b.use(COL.trim, KIND.stone).box(A - 5, A + 5, g - 0.5, g + 0.06, z - 2.4, z - 0.4, 'xXYz');
  for (const q of [-1, 1]) column(b, q * 5.6, -70.5, g - 0.1, 10.4, 0.55);
}

// Papyrus columns that carry the porch: between the drop-off lane and the mall wall.
const POSTS = [[16.2, -80.6], [21.8, -84.6]];

function posts(b, ground, fine) {
  for (const q of [-1, 1]) {
    for (const [u, z] of POSTS) column(b, q * u, z, ground(A + q * u, z) - 0.3, 10.4, 0.85, fine);
  }
}

// Sandstone facing on the mall wall around the notch, so the pyramid stands between stone walls.
function facing(b, ground, fine) {
  const out = fine ? 0.35 : 0.8;
  const normals = NOTCH.slice(1).map(([x, z], i) => {
    const [px, pz] = NOTCH[i], l = Math.hypot(x - px, z - pz);
    return [(z - pz) / l, -(x - px) / l]; // towards the open side (north)
  });
  const shift = (i, d) => {
    const a = normals[Math.max(0, i - 1)], c = normals[Math.min(normals.length - 1, i)];
    const k = d / (1 + a[0] * c[0] + a[1] * c[1]);
    return [NOTCH[i][0] + (a[0] + c[0]) * k, NOTCH[i][1] + (a[1] + c[1]) * k];
  };
  const strip = (d0, y0, d1, y1) => {
    for (let i = 1; i < NOTCH.length; i++) {
      const p = shift(i - 1, d0), q = shift(i, d0), r = shift(i, d1), s = shift(i - 1, d1);
      b.face([[q[0], y0, q[1]], [p[0], y0, p[1]], [s[0], y1, s[1]], [r[0], y1, r[1]]]);
    }
  };
  b.use(COL.clad, CLAD);
  strip(out, ground(A, -90) - 6, out, WALLTOP - 1.6);
  b.use(COL.gold, SMOOTH);
  strip(out, WALLTOP - 1.6, out + 0.35, WALLTOP - 1.35);
  strip(out + 0.35, WALLTOP - 1.35, out + 0.1, WALLTOP - 1.0);
  b.use(COL.trim, SMOOTH);
  strip(out + 0.1, WALLTOP - 1.0, out + 0.35, WALLTOP - 0.1);
  strip(out + 0.35, WALLTOP - 0.1, out + 1.0, WALLTOP + 0.7);
  strip(out + 1.0, WALLTOP + 0.7, out + 1.0, WALLTOP + 1.05);
  strip(out + 1.0, WALLTOP + 1.05, -0.4, WALLTOP + 1.05);
  // Painted bands that run round the walls.
  for (const [y, h, c] of [[16.4, 1.5, COL.blue], [29.6, 2.2, COL.red]]) {
    b.use(c, GLYPHS);
    strip(out + 0.06, y, out + 0.06, y + h);
    if (!fine) continue;
    b.use(COL.gold, KIND.gold);
    for (const yy of [y - 0.18, y + h]) {
      strip(out + 0.18, yy, out + 0.18, yy + 0.18);
      strip(out, yy + 0.18, out + 0.18, yy + 0.18);
      strip(out + 0.18, yy, out, yy);
    }
  }
}

// Tall pylons at both ends of the notch.
function pylons(b, ground, fine) {
  for (const q of [-1, 1]) {
    const box = q > 0 ? [28.4, 36, -93.6, -87] : [-36, -28.4, -93.6, -87];
    const g = ground(A + q * 32, -93.6), top = 39, lean = 1.1;
    b.use(COL.clad, CLAD);
    const { low, up } = battered(b, box, g - 3, top, lean, 0.8, false);
    const [u0, u1, z0, z1] = box;
    cornice(b, [u0 + lean, u1 - lean, z0 + 0.8, z1 - 0.8], top, 1.6, fine);
    const zf = (y) => z0 + (0.8 * (y - g + 3)) / (top - g + 3);
    const panel = (y0, y1, half, c, kind, lift) => {
      const m = (u0 + u1) / 2;
      b.use(c, kind).face([P(m + half, y0, zf(y0) - lift), P(m - half, y0, zf(y0) - lift), P(m - half, y1, zf(y1) - lift), P(m + half, y1, zf(y1) - lift)]);
    };
    panel(17.5, 34, 1.9, COL.trim, GLYPHS, 0.08);
    panel(36, 37.6, 2.4, COL.blue, GLYPHS, 0.08);
    if (!fine) continue;
    b.use(COL.gold, SMOOTH);
    for (let i = 0; i < 4; i++) b.tube(low[i], up[i], 0.4, 0.34, 8, false);
    for (const y of [16.9, 34.4]) b.beam(P((u0 + u1) / 2 - 2.3, y, zf(y) - 0.2), P((u0 + u1) / 2 + 2.3, y, zf(y) - 0.2), 0.4);
    wingedSun(b, (u0 + u1) / 2, 35.2, zf(35.2) - 0.16, 0.56);
    king(b, (u0 + u1) / 2, z0 - 0.5, ground(A + q * 32, z0 - 0.5) - 0.05, 2.3);
    b.use(COL.dark, STONE);
    battered(b, [u0 - 0.3, u1 + 0.3, z0 - 0.3, z1 + 0.3], g - 3, g + 1, 0.15);
  }
}

// ---------- the model ----------

function near(b, { ground }) {
  lion(b, true);
  pyramid(b, true);
  decks(b, true);
  piers(b, ground, true);
  gate(b, ground, true);
  doors(b, ground, true);
  posts(b, ground, true);
  facing(b, ground, true);
  pylons(b, ground, true);
}

function far(b, { ground }) {
  lion(b, false);
  pyramid(b, false);
  decks(b, false);
  piers(b, ground, false);
  gate(b, ground, false);
  posts(b, ground, false);
  facing(b, ground, false);
  pylons(b, ground, false);
}

function solids({ wall, floor, ground }) {
  const rect = (u0, u1, z0, z1, top) => wall([[A + u0, z0], [A + u1, z0], [A + u1, z1], [A + u0, z1]], ground(A + (u0 + u1) / 2, z0) - 2, top);
  for (const q of [-1, 1]) {
    const side = (a, c, z0, z1, top) => rect(q > 0 ? a : -c, q > 0 ? c : -a, z0, z1, top);
    for (const [a, c, z0, z1] of PIERS) side(a, c, z0, z1, SOFFIT);
    side(3.9, 5.7, -117.8, -113.6, SOFFIT);
    side(4.4, 6.7, -69.4, -68, 8.6);
    side(7.8, 10.2, -119.4, -117.4, 9); // the king
    side(28.4, 36, -94.6, -87, 39);
    for (const [u, z] of POSTS) side(u - 0.9, u + 0.9, z - 0.9, z + 0.9, 10.4);
    side(1.85, 3.05, -116.2, -115, 9.6); // columns in the gate
    side(5.05, 6.15, -71.05, -69.95, 10.4);
  }
  // The threshold of the gate and its steps.
  const g = ground(A, -115), top = g + 0.48;
  const flat = (z0, y0, z1, y1) => floor([[A - 3.9, y0, z0], [A + 3.9, y0, z0], [A + 3.9, y1, z1], [A - 3.9, y1, z1]]);
  flat(-118.2, g, -117.2, top);
  flat(-117.2, top, -113.4, top);
  flat(-113.4, top, -112.4, g);
}

// ---------- surfaces ----------

const paintTop = /* glsl */ `
// Light of the floodlights: from the street below the deck, and from the lamps on the deck.
float pyFlood(float y) {
  float street = 0.12 + 0.75 * exp(-max(y - 2.5, 0.0) / 6.0);
  float deck = 0.24 + 0.7 * exp(-max(y - 12.5, 0.0) / 13.0);
  return mix(street, deck, smoothstep(12.0, 12.8, y));
}
// Joints between stone blocks. g: metres along and up, size: of one block, gap: width of a joint.
vec2 pyBlocks(vec2 g, vec2 size, float gap, float px) {
  float row = floor(g.y / size.y);
  float x = g.x / size.x + hash(vec3(row, 3.0, 1.0));
  vec2 f = vec2(fract(x), fract(g.y / size.y)) * size;
  vec2 d = min(f, size - f);
  float soft = max(px, 0.004);
  float joint = 1.0 - smoothstep(gap - soft, gap + soft, min(d.x, d.y));
  joint *= min(1.0, gap * 2.0 / soft);
  float tone = mix(hash(vec3(floor(x), row, 5.0)), 0.5, smoothstep(0.4, 1.4, px));
  return vec2(joint, tone);
}
// One carved sign in a cell of 1 x 1.
float pySign(vec2 q, float pick, float aw) {
  vec2 c = q - 0.5;
  float ring = 1.0 - smoothstep(0.05, 0.05 + aw, abs(length(c * vec2(1.0, 0.9)) - 0.24));
  float bar = once(c.x, -0.07, 0.07, aw) * once(c.y, -0.34, 0.34, aw);
  float two = (once(c.y, 0.1, 0.2, aw) + once(c.y, -0.2, -0.1, aw)) * once(c.x, -0.3, 0.3, aw);
  float tri = once(c.y, -0.3, 0.3, aw) * once(c.x, -0.3 * (0.35 - c.y) * 1.6, 0.3 * (0.35 - c.y) * 1.6, aw);
  float bird = 1.0 - smoothstep(0.0, aw * 3.0, length((c - vec2(0.0, -0.06)) * vec2(1.0, 1.7)) - 0.27);
  bird = max(bird, 1.0 - smoothstep(0.1, 0.1 + aw, length(c - vec2(0.16, 0.18))));
  bird = max(bird, once(c.x, -0.05, 0.02, aw) * once(c.y, -0.38, -0.15, aw));
  float eye_ = max(1.0 - smoothstep(0.04, 0.04 + aw, abs(length((c - vec2(0.0, 0.1)) * vec2(0.55, 1.3)) - 0.17)), 1.0 - smoothstep(0.06, 0.06 + aw, length(c - vec2(0.0, 0.1))));
  eye_ = max(eye_, once(c.x, -0.03, 0.04, aw) * once(c.y, -0.36, -0.06, aw));
  int s = int(pick * 6.0);
  return s == 0 ? ring : s == 1 ? bar : s == 2 ? two : s == 3 ? tri : s == 4 ? bird : eye_;
}
`;

const paint = /* glsl */ `
int k = int(vInfo.x + 0.5);
if (k >= 20) {
  vec2 p = vM, w = max(fwidth(vM), vec2(0.0005));
  vec3 base = lin(vPaint.rgb);
  vec3 nn = normalize(cross(dFdx(at), dFdy(at)));
  float px = length(fwidth(at)) * 0.7;
  float flood = pyFlood(p.y) * uNight * (0.8 - 0.3 * nn.y + 0.2 * max(-nn.z, 0.0));
  vec3 warm = vec3(1.0, 0.66, 0.33);
  // Stone is mapped by where it faces: flat tops by the plan, walls by height.
  vec2 g = abs(nn.y) > 0.78 ? at.xz : vec2(abs(nn.x) > abs(nn.z) ? at.z : at.x, p.y);
  vec4 n = texture2D(uNoise, g * 0.045), m = texture2D(uNoise, g * 0.6);
  float streak = texture2D(uNoise, vec2(g.x * 0.16, g.y * 0.018)).g;
  gloss = 0.02;
  if (k == ${PANES}) {
    // Glass in a steel grid: small panes of 2 m, heavier bars every 8 m.
    vec2 s = p / 2.0, sw = w / 2.0, big = p / 8.0, bw = w / 8.0;
    float fine = 1.0 - smoothstep(0.25, 0.8, max(sw.x, sw.y));
    float thin = max(band(s.x, 0.0, 0.05, sw.x), band(s.y, 0.0, 0.05, sw.y));
    thin = mix(0.09, thin, fine);
    float bold = max(band(big.x, 0.0, 0.028, bw.x), band(big.y, 0.0, 0.028, bw.y));
    float r = mix(hash(vec3(floor(s), 2.0)), 0.5, 1.0 - fine);
    vec3 pane = base * (0.75 + 0.5 * r) * (0.9 + 0.2 * texture2D(uNoise, p * 0.02).g);
    vec3 steel = lin(vec3(0.55, 0.57, 0.60));
    diffuseColor.rgb = mix(mix(pane, steel * 0.62, thin), steel, bold);
    gloss = mix(0.85, 0.35, max(thin, bold));
    float room = mix(step(0.78, hash(vec3(floor(s / vec2(2.0, 1.0)), 11.0))), 0.22, 1.0 - fine);
    glow += uNight * (max(bold, thin * 0.55) * vec3(1.0, 0.76, 0.42) * 1.1 + (1.0 - max(thin, bold)) * room * vec3(0.9, 0.75, 0.5) * 0.09);
  } else if (k == ${NEMES}) {
    // Stripes of gold and blue stone.
    float s = p.y / 0.95, sw = w.y / 0.95;
    float blue = mix(band(s, 0.0, 0.46, sw), 0.46, smoothstep(0.4, 1.0, sw));
    vec3 c = mix(base, lin(vec3(0.24, 0.35, 0.47)), blue);
    float seam = max(once(fract(s), 0.0, 0.035, sw), once(fract(s), 0.46, 0.495, sw)) * (1.0 - smoothstep(0.1, 0.4, sw));
    c *= (0.86 + n.g * 0.2 + (m.r - 0.5) * 0.14) * (1.0 - seam * 0.4);
    diffuseColor.rgb = c;
    gloss = 0.12;
    glow += c * warm * flood * 1.15;
  } else if (k == ${GLYPHS}) {
    // A band of carved signs between two lines. On a tall panel they stand in columns.
    vec2 cell = vec2(0.72, 0.86);
    vec2 q = g / cell, qw = max(vec2(px) / cell, vec2(0.001));
    vec2 id = floor(q);
    float fade = 1.0 - smoothstep(0.12, 0.45, max(qw.x, qw.y));
    float sign_ = pySign(fract(q), hash(vec3(id, 4.0)), max(qw.x, qw.y));
    float rule = once(fract(q.x), -0.04, 0.035, qw.x);
    vec3 ground_ = base * (0.86 + n.g * 0.2 + (m.g - 0.5) * 0.14);
    float lum = dot(base, vec3(0.33));
    vec3 ink = lum > 0.2 ? ground_ * vec3(0.45, 0.38, 0.34) : lin(vec3(0.82, 0.68, 0.42));
    vec3 c = mix(ground_, ink, max(sign_ * 0.9, rule * 0.4) * fade + 0.18 * (1.0 - fade));
    diffuseColor.rgb = c;
    glow += c * warm * flood * 1.0;
  } else if (k == ${LION} || k == ${STONE} || k == ${CLAD}) {
    vec2 size = k == ${LION} ? vec2(2.1, 0.92) : k == ${STONE} ? vec2(1.5, 0.7) : vec2(2.8, 1.35);
    vec2 bl = pyBlocks(g, size, k == ${CLAD} ? 0.03 : 0.024, px);
    vec3 c = base * (0.9 + (bl.y - 0.5) * (k == ${LION} ? 0.2 : 0.15) + (n.g - 0.5) * 0.3 + (m.b - 0.5) * 0.13);
    c = mix(c, c * vec3(1.06, 0.97, 0.9), step(0.72, bl.y));
    c *= 1.0 - bl.x * 0.36;
    // Rain streaks on walls.
    c *= 1.0 - (1.0 - step(0.78, abs(nn.y))) * smoothstep(0.5, 0.85, streak) * 0.14;
    if (k == ${CLAD}) {
      // Tall narrow windows, five storeys of them, and a darker foot.
      float along = (abs(nn.x) > abs(nn.z) ? at.z : at.x);
      float u = (at.x * 0.72 + at.z * 0.69 * sign(75.5 - at.x)) / 4.2;
      if (abs(nn.z) > 0.9) u = at.x / 4.2;
      vec2 q = vec2(u, (p.y - 19.2) / 4.8);
      vec2 qw = vec2(px / 4.2, px / 4.8);
      float rows = step(0.0, q.y) * step(q.y, 2.0) * step(abs(nn.z), 1.01);
      float slot = band(q.x, 0.38, 0.62, qw.x) * band(q.y, 0.0, 0.62, qw.y) * rows * step(p.y, 29.0);
      float frame = band(q.x, 0.33, 0.67, qw.x) * band(q.y, -0.04, 0.68, qw.y) * rows * step(p.y, 29.0);
      c = mix(c, c * 0.72, frame - slot);
      c = mix(c, lin(vec3(0.13, 0.17, 0.21)), slot);
      gloss = mix(0.02, 0.7, slot);
      glow += slot * uNight * step(0.45, hash(vec3(floor(q), 21.0))) * vec3(1.0, 0.8, 0.5) * 0.35;
    }
    diffuseColor.rgb = c;
    glow += c * warm * flood * 1.15;
  } else {
    vec3 c = base * (0.88 + (n.g - 0.5) * 0.24 + (m.r - 0.5) * 0.12 + 0.06);
    diffuseColor.rgb = c;
    gloss = 0.06;
    glow += c * warm * flood * 1.05;
  }
}
`;

export default {
  id: 'pyramid',
  surfaces: ['steel', 'glass', 'stone', 'gold'],
  near,
  far,
  solids,
  paint,
  paintTop,
};

// PREVIEW-ONLY
const MALL = [[105.6,-92.4],[87.9,-73.8],[82.4,-68],[75.6,-68],[68.8,-68],[62.7,-73.8],[47,-88.5],[-58.2,-86.2],[-78.4,-86.1],[-108,-85.5],[-121.5,-85.3],[-174.3,-74.8],[-176.6,-72.8],[-178.3,-70.2],[-177.4,-41.9],[-178.1,-1.8],[-178.6,21.5],[-179.4,64.3],[-151.9,71.8],[-135.2,86],[-134.4,88],[-128.7,102],[-125.7,105.1],[-123.1,107.7],[-121.1,107.8],[-89.2,108.4],[0.8,108.6],[78,96.3],[97.5,91.6],[107.1,87.4],[119.6,87.4],[119.5,67.5],[119.3,51.8],[118.8,18.2],[101.5,18.1],[101.6,0.6],[108.9,0.6],[108.9,-8.6],[144.2,-8.5],[145,-9.1],[144.1,3],[220,3.2],[220.1,-41.7],[220.1,-65.6],[214.4,-65.5],[213.5,-92.2]];
export const withMall = {
  id: "pyramid", paint, paintTop, solids,
  near(b, o) {
    near(b, o);
    const top = 34.86;
    b.use(0xb8b0a0, KIND.tower);
    for (let i = 0; i < MALL.length; i++) {
      const p = MALL[i], q = MALL[(i + 1) % MALL.length];
      b.face([[p[0], -6, p[1]], [q[0], -6, q[1]], [q[0], top, q[1]], [p[0], top, p[1]]]);
    }
    b.use(0x97938b, KIND.concrete);
    for (const t of triangles(MALL)) {
      const pts = t.map((i) => [MALL[i][0], top, MALL[i][1]]);
      const up = (pts[1][2] - pts[0][2]) * (pts[2][0] - pts[0][0]) - (pts[1][0] - pts[0][0]) * (pts[2][2] - pts[0][2]);
      b.face(up > 0 ? pts : pts.reverse());
    }
    b.use(0x3c3e40, KIND.concrete);
    const road = (pts, w) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i]; const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l * w / 2, nz = (bx - ax) / l * w / 2; const y = (x, z) => o.ground(x, z) + 0.08; b.face([[ax + nx, y(ax + nx, az + nz), az + nz], [bx + nx, y(bx + nx, bz + nz), bz + nz], [bx - nx, y(bx - nx, bz - nz), bz - nz], [ax - nx, y(ax - nx, az - nz), az - nz]]); } };
    road([[233, -100], [99, -99]], 4.6); road([[99, -99], [63, -98]], 4.6); road([[63, -98], [46, -98], [-87, -100]], 6.4);
    road([[63, -82], [46, -98]], 3.4); road([[99, -99], [88, -84], [83, -78], [67, -78], [63, -82]], 3.4); road([[132, -133], [123, -128], [-29, -121]], 3.4);
  },
};
