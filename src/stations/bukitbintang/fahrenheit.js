// Fahrenheit 88: the round corner with its curved screen and red name, the dark tower with pale ribs and the white flats behind it,
// the long glass canopy with its big red letters, the banded block at the west end, and the street in front.
// Sizes from docs/handover/bukitbintang.md, chapter 9 (± 1.5 m). The map has one block of 27.4 m here; the towers stand on it.

import { KIND } from '../../world/build.js';
import { UP, back, flat, front, mix, slab } from '../../world/fronts.js';
import { board } from '../parts.js';
import { cladding as clad, off, outside, screen } from './helpers.js';

// ---------- the pictures (all made up; the names are plain letters, no logos) ----------

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const RED = '#d3202c';
const wash = (g, w, h, ...colors) => {
  const c = g.createLinearGradient(0, 0, w, h);
  colors.forEach((color, i) => c.addColorStop(i / Math.max(1, colors.length - 1), color));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
const words = (g, text, x, y, size, max, color, align = 'left', weight = 800) => {
  g.fillStyle = color;
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 2) > 8);
  g.textAlign = align;
  g.fillText(text, x, y);
};
const dot = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
// "fahrenheit" with a small 88, centred at x: the name as it is written on the house.
const name = (g, x, y, size, color, weight = 600) => {
  g.font = `${weight} ${size}px ${FONT}`;
  const a = g.measureText('fahrenheit').width, c = g.measureText('88').width * 0.5, from = x - (a + c) / 2;
  g.fillStyle = color;
  g.textAlign = 'left';
  g.fillText('fahrenheit', from, y);
  g.font = `${weight} ${size * 0.5}px ${FONT}`;
  g.fillText('88', from + a + size * 0.04, y - size * 0.22);
};

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {
  // The curved screen at the corner: a made-up advertisement, 35 m long and 8.6 m high.
  f88_screen: { w: 512, h: 124, paint(g, w, h) {
    wash(g, w, h, '#150f2e', '#4c1d6b', '#d4457a');
    for (const [x, c] of [[0.62, '#ff8a4c'], [0.74, '#ffd24a'], [0.86, '#37c6b0']]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(w * x, 0);
      g.lineTo(w * (x + 0.12), 0);
      g.lineTo(w * (x - 0.02), h);
      g.lineTo(w * (x - 0.14), h);
      g.fill();
    }
    dot(g, w * 0.54, h * 0.5, h * 0.3, '#ffe9b8');
    words(g, 'Koleksi Baru', w * 0.04, h * 0.42, h * 0.34, w * 0.42, '#ffffff');
    words(g, 'NEW SEASON', w * 0.04, h * 0.78, h * 0.26, w * 0.4, '#ffd24a');
  } },
  // The name on the pale band above the screen.
  f88_name: { w: 384, h: 64, paint(g, w, h) {
    g.fillStyle = '#d3d5d8';
    g.fillRect(0, 0, w, h);
    name(g, w / 2, h * 0.72, h * 0.78, RED);
  } },
  // The grid of grey bars on the canopy, with the big red name.
  f88_sign: { w: 384, h: 106, paint(g, w, h) {
    g.fillStyle = '#3a3f44';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a9adb0';
    for (let i = 0; i < 9; i++) g.fillRect(0, h * (0.04 + i * 0.113), w, h * 0.05);
    g.fillStyle = '#d6d8da';
    g.fillRect(0, 0, w * 0.012, h);
    g.fillRect(w * 0.988, 0, w * 0.012, h);
    name(g, w / 2, h * 0.72, h * 0.66, RED, 700);
  } },
  // Eight boards in a dark frame, two rows of four: orange, white, yellow, white, maroon.
  f88_boards: { w: 192, h: 164, paint(g, w, h) {
    g.fillStyle = '#23262a';
    g.fillRect(0, 0, w, h);
    const list = [['#e8663a', '#ffffff', 'NEW'], ['#f4f4f2', '#d3202c', 'SALE'], ['#f2a900', '#3a2a00', '50%'], ['#f4f4f2', '#23262a', 'KL'], ['#8a1f2e', '#ffe3b0', 'VIP'], ['#f4f4f2', '#e8663a', 'MORE'], ['#e8663a', '#fff1dc', 'FUN'], ['#f2a900', '#8a1f2e', 'GO']];
    list.forEach(([back, ink, text], i) => {
      const x = 3 + (i % 4) * 47, y = 3 + Math.floor(i / 4) * 80;
      g.fillStyle = back;
      g.fillRect(x, y, 44, 77);
      dot(g, x + 22, y + 28, 15, ink);
      dot(g, x + 22, y + 28, 8, back);
      words(g, text, x + 22, y + 63, 17, 40, ink, 'center');
    });
  } },
  // A tall screen beside the main door.
  f88_post: { w: 64, h: 192, paint(g, w, h) {
    wash(g, w, h, '#0f1e3d', '#1b6d86', '#e8663a');
    dot(g, w / 2, h * 0.34, w * 0.34, '#ffe9b8');
    words(g, '88', w / 2, h * 0.82, w * 0.6, w * 0.8, '#ffffff', 'center');
  } },
  // An upright board at the side entrance: the parking service.
  f88_side: { w: 64, h: 128, paint(g, w, h) {
    wash(g, w, h, '#12304a', '#1f6f8b');
    dot(g, w / 2, h * 0.3, w * 0.34, '#ffffff');
    words(g, 'P', w / 2, h * 0.4, w * 0.5, w * 0.6, '#12304a', 'center');
    words(g, 'Parking', w / 2, h * 0.7, w * 0.3, w * 0.9, '#ffffff', 'center', 700);
    words(g, 'Valet', w / 2, h * 0.84, w * 0.3, w * 0.9, '#ffd24a', 'center', 700);
  } },
  // Two low round shops on the pavement: brown and gold, and black with white wavy lines.
  f88_pods: { w: 192, h: 48, paint(g, w, h) {
    g.fillStyle = '#7a5a3a';
    g.fillRect(0, 0, w / 2, h);
    g.fillStyle = '#d9b36a';
    g.fillRect(0, h * 0.78, w / 2, h * 0.04);
    words(g, 'COACH', w / 4, h * 0.6, h * 0.42, w * 0.4, '#f0d9a0', 'center');
    g.fillStyle = '#16181b';
    g.fillRect(w / 2, 0, w / 2, h);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      for (let x = 0; x <= w / 2; x += 3) g.lineTo(w / 2 + x, h * (0.18 + k * 0.2) + Math.sin(x / 6 + k) * 4);
      g.stroke();
    }
  } },
  // The bands of the block at the west end, for weak devices: 18 bands, white and charcoal, from the top.
  f88_bands: { w: 32, h: 96, paint(g, w, h) {
    for (let r = 0; r < 18; r++) {
      g.fillStyle = r % 2 ? '#eceeed' : '#4a4d52';
      g.fillRect(0, (r * h) / 18, w, h / 18 + 1);
    }
  } },
  // The shops at the corner, from the left: a white front with red letters, brown and gold, white and grey.
  f88_corner: { w: 288, h: 96, paint(g, w, h) {
    const fronts = [['#f1f1ee', '#d3202c', 'UNIQLO'], ['#7a5a3a', '#f0d9a0', 'COACH'], ['#e6e8ea', '#2a2c30', 'SWATCH']];
    fronts.forEach(([back, ink, text], i) => {
      const x = i * (w / 3), part = w / 3;
      g.fillStyle = back;
      g.fillRect(x, 0, part, h);
      g.fillStyle = 'rgba(255,240,205,0.5)';
      g.fillRect(x + part * 0.08, h * 0.34, part * 0.84, h * 0.6);
      g.fillStyle = 'rgba(40,30,20,0.55)';
      for (let k = 0; k < 4; k++) g.fillRect(x + part * (0.14 + k * 0.2), h * 0.5, part * 0.1, h * 0.38);
      words(g, text, x + part / 2, h * 0.2, h * 0.2, part * 0.8, ink, 'center', 800);
      g.fillStyle = '#c9c4b8';
      g.fillRect(x, 0, 3, h);
    });
  } },
};

// ---------- the places ----------

// The block of the map (27.4 m high): all its corners, so that the floor is the same as the map has it.
const BLOCK = [[102.3, 1159.9], [77.7, 1178.6], [77.1, 1176.6], [77.6, 1173.9], [79.2, 1171.7], [135.5, 1127.8], [139.5, 1126.2], [144.2, 1126], [148, 1127.4], [150.7, 1129.6], [177.5, 1163.6], [165.2, 1173.1], [207.4, 1226.3], [198.4, 1233.5], [196.9, 1231.6], [151.7, 1267.7], [148.7, 1268.5], [145.9, 1267.4], [134.3, 1252.4], [134.2, 1250.9], [134.8, 1249.8], [141, 1244.8], [137.9, 1240.9], [131.9, 1245.4], [130.7, 1245.6], [129.4, 1245.4], [128.4, 1244.8], [98.7, 1207.3], [98.3, 1205.8], [99, 1204.2], [109.6, 1195.8], [98.3, 1181.5], [107.9, 1174.6], [110.6, 1178], [114.4, 1174.9]];
// The dark corner tower, 54 m: the map has only its roof, high in the air. The first five corners are its round corner.
const TOWER = [[142.9, 1129.4], [144.7, 1128.6], [146.5, 1128.4], [148.1, 1129.1], [149.4, 1130.5], [162.6, 1147.2], [132.9, 1170.2], [130.6, 1167.3], [129.7, 1168], [118.5, 1153.7], [117.7, 1152.2], [117.7, 1150.2], [118.3, 1148.8], [119.7, 1147.5]];
// The white flats behind, 81 m: the map has them as one block.
const FLATS = [[207.4, 1226.3], [198.4, 1233.5], [196.9, 1231.6], [193, 1234.7], [167.8, 1203.2], [147.5, 1219], [162.6, 1238.2], [150.4, 1247.7], [98.3, 1181.5], [107.9, 1174.6], [110.6, 1178], [115.7, 1173.7], [138.9, 1202.7], [155.3, 1189.8], [139.6, 1170.1], [153.8, 1159]];
const INSIDE = [130, 1202];

// The front along Jalan Bukit Bintang and the side street meet in a round corner of 11.8 m.
const meet = (p, q, r, s) => {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]), u = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
  return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
};
const unit = (p, q) => { const l = Math.hypot(q[1] - p[1], q[0] - p[0]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
const WEST = [79.2, 1171.7], AWAY = [177.5, 1163.6], R = 11.8;
const V = meet(WEST, [135.5, 1127.8], [150.7, 1129.6], AWAY), U1 = unit(WEST, V), U2 = unit(V, AWAY);
const T1 = [V[0] - U1[0] * R, V[1] - U1[1] * R], T2 = [V[0] + U2[0] * R, V[1] + U2[1] * R], C = [T1[0] - U1[1] * R, T1[1] + U1[0] * R];
const A1 = Math.atan2(T1[1] - C[1], T1[0] - C[0]), A2 = Math.atan2(T2[1] - C[1], T2[0] - C[0]);
// n + 1 places on the round corner, from the front to the side street, r metres from its middle.
const bow = (n, r = R) => Array.from({ length: n + 1 }, (_, i) => [C[0] + Math.cos(mix(A1, A2, i / n)) * r, C[1] + Math.sin(mix(A1, A2, i / n)) * r]);
const along = (p, u, s) => [p[0] + u[0] * s, p[1] + u[1] * s];
// The screen is 35 m long: the bend and 8.4 m of both sides.
const BEFORE = 8.4, AFTER = 8.5, ARM = 25.5; // the banded block at the west end is 25.5 m long, in the front's own line
const SCREEN = (n) => [along(T1, U1, -BEFORE), ...bow(n), along(T2, U2, AFTER)];

const WHITE = 0xeceeed, MINT = 0x9ccfc6, PALE = 0xd3d5d8, CHARCOAL = 0x4a4d52, STEEL = 0x8a9094, STONE = 0xcfcbc2, RIB = 0xdcdfde, GLASS = 0x5b4a3a, BROWN = 0x6b5440;

// Is a place inside an outline?
const within = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  }
  return hit;
};
// The sides of a closed outline, every one looking away from it.
const sidesOf = (ring) => ring.map((p, i) => {
  const w = front(p, ring[(i + 1) % ring.length]), m = w.at(w.long / 2, 0, 0.3);
  return within(ring, m[0], m[2]) ? { ...w, out: back(w.out) } : w;
});
const inward = ([x, h, z], w, o) => [x - w.out[0] * o, h, z - w.out[2] * o];

// Walls round a closed outline, like clad() but for any shape. make(i) gives { from, bands, panel } of side i.
function wrap(t, ring, make, { off: gap = 0.4 } = {}) {
  const { b } = t, sides = sidesOf(ring), n = ring.length;
  const corner = (i, o) => {
    const a = sides[(i + n - 1) % n].out, c = sides[i].out, x = a[0] + c[0], z = a[2] + c[2], l = x * x + z * z || 1;
    return [ring[i][0] + (x * 2 * o) / l, ring[i][1] + (z * 2 * o) / l];
  };
  let gone = 0;
  sides.forEach((w, i) => {
    const { from, bands, panel = 0 } = make(i), cells = panel ? Math.max(1, Math.round(w.long / (t.plain ? panel * 3 : panel))) : 1;
    for (let k = 0; k < cells; k++) {
      let low = from;
      for (const { to, color, kind = KIND.panel, night = 0.25, lit = 0, glow = 0, out = 0 } of bands) {
        const o = gap + out, p = corner(i, o), q = corner((i + 1) % n, o), at = (s, h) => [mix(p[0], q[0], s), h, mix(p[1], q[1], s)], s0 = k / cells, s1 = (k + 1) / cells;
        b.use(typeof color === 'function' ? color(i * 50 + k) : color, kind, { night, lit, glow });
        flat(b, [at(s0, low), at(s1, low), at(s1, to), at(s0, to)], w.out, [[gone + s0 * w.long, low], [gone + s1 * w.long, low], [gone + s1 * w.long, to], [gone + s0 * w.long, to]]);
        // The edges of bands that stand out, and the top of all.
        if (out > 0.02 || to === bands.at(-1).to) {
          for (const [h, dir] of [[to, 1], [low, -1]]) if (out > 0.02 || dir > 0) flat(b, [at(s0, h), at(s1, h), inward(at(s1, h), w, o), inward(at(s0, h), w, o)], [0, dir, 0]);
        }
        low = to;
      }
    }
    gone += w.long;
  });
}

// Upright ribs along sides (see sidesOf): one every `step` metres or so, from y0 to y1.
function ribs(t, sides, y0, y1, { step = 2.7, wide = 0.42, deep = 0.2, out = 0.45, color = RIB, skip = () => false } = {}) {
  const { b, plain } = t;
  b.use(color, KIND.paint, { night: 0.4, lit: 0.03 });
  sides.forEach((w, i) => {
    if (skip(i)) return;
    const n = Math.max(1, Math.round(w.long / (plain ? step * 2 : step))), k = w.long / n;
    for (let j = 0; j < n; j++) {
      const c = (j + 0.5) * k, a = c - wide / 2, d = c + wide / 2, o1 = out + deep;
      flat(b, [w.at(a, y0, o1), w.at(d, y0, o1), w.at(d, y1, o1), w.at(a, y1, o1)], w.out);
      if (plain) continue;
      flat(b, [w.at(a, y0, out), w.at(a, y0, o1), w.at(a, y1, o1), w.at(a, y1, out)], back(w.along));
      flat(b, [w.at(d, y0, out), w.at(d, y0, o1), w.at(d, y1, o1), w.at(d, y1, out)], w.along);
    }
  });
}
// The sides of an open line, looking away from a place in the building.
const sidesOn = (line, inside) => { const s = outside(line, inside, 0); return s.line.slice(1).map((q, i) => front(s.line[i], q)); };

// A picture along a bent line, from y0 to y1, standing o metres in front of it. Two triangles for each part.
function strip(t, picture, line, inside, y0, y1, o) {
  const s = outside(line, inside, o), [u0, v0, u1, v1, on] = t.part(picture), long = s.at.slice(1).reduce((sum, q, i) => sum + off(s.at[i], q), 0);
  let gone = 0;
  for (let i = 1; i < s.at.length; i++) {
    const [p, q] = [s.at[i - 1], s.at[i]], a = gone / long, c = (gone += off(p, q)) / long;
    t.signs.add([[q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]].map((v) => t.move(...v)), [mix(u0, u1, 1 - c), v0, mix(u0, u1, 1 - a), v1, on]);
  }
}

// High shop windows along a front, from s0 to s1, six metres wide each. Not where `skip` says so.
function windows(t, w, s0, s1, y, skip = []) {
  const n = Math.max(1, Math.round((s1 - s0) / 6.4));
  for (let k = 0; k < n; k++) {
    const a = mix(s0, s1, k / n), c = mix(s0, s1, (k + 1) / n);
    if (skip.some(([p, q]) => a < q && c > p)) continue;
    const [u0, v0, u1, v1, on] = t.part(k % 2 ? 'window' : 'window2'), low = (s) => { const [x, , z] = w.at(s, 0, 0.13); return Math.max(y + 0.2, t.ground(x, z) + 0.05); };
    t.signs.add([w.at(c, low(c), 0.13), w.at(a, low(a), 0.13), w.at(a, y + 6.1, 0.13), w.at(c, y + 6.1, 0.13)].map((p) => t.move(...p)), (k >> 1) % 2 ? [u1, v0, u0, v1, on] : [u0, v0, u1, v1, on]);
  }
}

// ---------- the parts ----------

const MINTS = (k) => [MINT, 0xa6d6cd, 0x94c8bf][k % 3];

// The wall of the map along Jalan Bukit Bintang, the round corner and the side street, with the screen on the corner.
function walls(t, y) {
  const { plain } = t, end = Math.hypot(T1[0] - WEST[0], T1[1] - WEST[1]), f = front(WEST, T1), cut = end - BEFORE;
  const mid = along(WEST, U1, cut), start = along(WEST, U1, ARM), bent = SCREEN(plain ? 4 : 12), stone = [{ to: y + 6.2, color: STONE, kind: KIND.stone, night: 0.6 }];
  // The ground floor: pale stone, with the windows of the shops in front of it. The banded block (arm) has its own wall.
  clad(t, [start, mid], INSIDE, y - 0.8, stone, { off: 0.1 });
  windows(t, f, ARM, 49.4, y);
  windows(t, f, 58.6, cut, y);
  // Above it, along the front: a ledge, windows of the second floor, the wall behind the canopy, mint glass, a white edge.
  clad(t, [start, mid], INSIDE, y + 6.2, plain ? [{ to: y + 13.3, color: 0x3f525a, kind: KIND.glass, night: 0.5, lit: 0.15 }] : [
    { to: y + 6.6, color: 0xb9bec1, kind: KIND.paint, night: 0.5, out: 0.5 },
    { to: y + 8.6, color: 0x3a4a52, kind: KIND.glass, night: 0.5, lit: 0.2 },
    { to: y + 13.3, color: 0x44575f, kind: KIND.glass, night: 0.5, lit: 0.12 },
  ]);
  clad(t, [start, mid], INSIDE, y + 13.3, [{ to: y + 23.3, color: MINTS, kind: KIND.glass, night: 0.5 }], { panel: 3 });
  clad(t, [start, mid], INSIDE, y + 23.3, [{ to: y + 27.6, color: WHITE, kind: KIND.panel, night: 0.45, out: plain ? 0 : 0.25 }]);
  // The round corner and a piece of both sides: shops, a ledge, windows, the screen, the pale band, and above it the tower.
  // On weak devices the round corner has fewer corners, which cut into the wall of the map by 0.2 m: the stone stands out more.
  const low = plain ? 0.3 : 0.1;
  clad(t, bent, INSIDE, y - 0.8, stone, { off: low });
  strip(t, 'f88_corner', bow(plain ? 4 : 10), INSIDE, y + 0.2, y + 6.0, low + 0.03);
  if (plain) {
    clad(t, bent, INSIDE, y + 6.2, [
      { to: y + 8.2, color: 0x3a4a52, kind: KIND.glass, night: 0.5, lit: 0.2 },
      { to: y + 21, color: PALE, kind: KIND.paint, night: 0.55, lit: 0.04 },
      { to: y + 27.6, color: GLASS, kind: KIND.glass, night: 0.4 },
    ]);
    strip(t, 'f88_screen', bent, INSIDE, y + 8.4, y + 16.6, 0.55);
    strip(t, 'f88_name', bow(4, R), INSIDE, y + 17.2, y + 20.4, 0.55);
  } else {
    clad(t, bent, INSIDE, y + 6.2, [
      { to: y + 6.6, color: 0xbfc7c9, kind: KIND.glass, night: 0.5, lit: 0.05, out: 1.0 },
      { to: y + 8.2, color: 0x3a4a52, kind: KIND.glass, night: 0.5, lit: 0.2 },
      { to: y + 17, color: 0x1d2024, kind: KIND.paint, night: 0.3 },
      { to: y + 21, color: PALE, kind: KIND.paint, night: 0.55, lit: 0.04, out: 0.7 },
      { to: y + 21.5, color: 0xe3e5e7, kind: KIND.paint, night: 0.55, out: 1.1 },
      { to: y + 27.6, color: GLASS, kind: KIND.glass, night: 0.4 },
    ]);
    screen(t, 'f88_screen', bent, INSIDE, y + 8.2, y + 16.6, { out: 1.1, deep: 0.5, edge: 0.2 });
    strip(t, 'f88_name', bow(10, R), INSIDE, y + 17.2, y + 20.4, 1.2);
    ribs(t, sidesOn(bent, INSIDE), y + 21.5, y + 27.6, { step: 2.8, out: 0.4 });
  }
  // The side street: stone, shops, mint glass, white above.
  const s0 = bent.at(-1);
  clad(t, [s0, AWAY], INSIDE, y - 0.8, stone, { off: 0.1 });
  if (!plain) clad(t, [s0, AWAY], INSIDE, y + 6.2, [{ to: y + 6.6, color: 0xb9bec1, kind: KIND.paint, night: 0.5, out: 0.5 }]);
  clad(t, [s0, AWAY], INSIDE, y + 6.6, [{ to: y + 12.2, color: MINTS, kind: KIND.glass, night: 0.5 }], { panel: 3 });
  clad(t, [s0, AWAY], INSIDE, y + 12.2, [{ to: y + 27.6, color: WHITE, kind: KIND.panel, night: 0.45 }]);
  clad(t, [AWAY, [165.2, 1173.1], [207.4, 1226.3]], INSIDE, y - 0.8, [{ to: y + 12.2, color: 0xa6d6cd, kind: KIND.glass, night: 0.5 }, { to: y + 27.6, color: WHITE, kind: KIND.panel, night: 0.4, out: plain ? 0 : 0.2 }]);
  entrance(t, y, front(s0, AWAY));
}

// The side street: shop windows, and a low entrance for cars with a flat white roof and two upright boards in black frames.
function entrance(t, y, w) {
  const { b, plain } = t, a = 15, c = 28, gy = (s) => { const [x, , z] = w.at(s, 0, 0); return t.ground(x, z); };
  windows(t, w, 1, a - 1, y);
  windows(t, w, c + 1, w.long - 1, y);
  b.use(0xffe9bd, KIND.paint, { glow: 0.22, night: 0.6 });
  flat(b, [w.at(c - 1, gy(c) + 0.05, 0.2), w.at(a + 1, gy(a) + 0.05, 0.2), w.at(a + 1, y + 3.8, 0.2), w.at(c - 1, y + 3.8, 0.2)], w.out);
  b.use(0xf2f3f1, KIND.paint, { night: 0.6, lit: 0.04 });
  slab(b, w, a, c, y + 4.3, y + 4.9, 0.1, 5.2);
  if (plain) return;
  for (const s of [a + 0.3, c - 0.3]) {
    const [x, , z] = w.at(s, 0, 4.9);
    b.box(x - 0.13, x + 0.13, gy(s), y + 4.3, z - 0.13, z + 0.13, 'xXzZ');
  }
  for (const s of [a - 1.3, c + 0.2]) {
    b.use(0x1b1e22, KIND.paint, { night: 0.4 });
    slab(b, w, s, s + 1.1, gy(s) + 0.2, gy(s) + 4.4, 0.1, 0.36);
    board(t, 'f88_side', [w.at(s + 1.0, gy(s) + 0.4, 0.38), w.at(s + 0.1, gy(s) + 0.4, 0.38), w.at(s + 0.1, gy(s) + 4.2, 0.38), w.at(s + 1.0, gy(s) + 4.2, 0.38)]);
  }
}

// The south-west end: a flat grey canopy over the shops, then the maroon awning of a restaurant with three tables.
function west(t, y) {
  const { b, plain } = t, f = front(WEST, T1);
  b.use(0x7c8084, KIND.paint, { night: 0.5 });
  slab(b, f, 1, 12, y + 4.5, y + 4.7, 0.4, 3.4);
  if (plain) return;
  // The awning slopes down towards the street; the valance hangs from its edge.
  const up = [f.out[0] * 0.35, 1, f.out[2] * 0.35], down = [-up[0], -1, -up[2]];
  const a = [f.at(13, y + 3.9, 0.5), f.at(23, y + 3.9, 0.5), f.at(23, y + 3.1, 2.7), f.at(13, y + 3.1, 2.7)];
  b.use(0x7a2230, KIND.cloth, { night: 0.5 });
  flat(b, a, up);
  flat(b, a, down);
  const v = [f.at(13, y + 2.75, 2.7), f.at(23, y + 2.75, 2.7), f.at(23, y + 3.1, 2.7), f.at(13, y + 3.1, 2.7)];
  flat(b, v, f.out);
  flat(b, v, back(f.out));
  // Tables: a thin top on one leg.
  for (const s of [15, 18, 21]) {
    const [x, , z] = f.at(s, 0, 1.6), g = t.ground(x, z);
    b.use(0x3a2f28, KIND.paint, { night: 0.4 });
    b.beam([x, g, z], [x, g + 0.72, z], 0.08);
    b.use(0xe8e2d6, KIND.paint, { night: 0.5 });
    b.box(x - 0.4, x + 0.4, g + 0.72, g + 0.77, z - 0.4, z + 0.4, 'xXyYzZ');
  }
}

// The block with level bands at the west end, round at its end. Weak devices get the bands as one picture.
function arm(t, y) {
  const line = [along(WEST, U1, ARM), WEST, [77.6, 1173.9], [77.1, 1176.6], [77.7, 1178.6]], inside = [92, 1167], ground = { to: y + 4.4, color: 0x2d3338, kind: KIND.glass, night: 0.6, lit: 0.2 };
  if (t.plain) {
    const few = [line[0], line[1], line[3], line[4]];
    clad(t, few, inside, y - 0.8, [ground]);
    strip(t, 'f88_bands', few, inside, y + 4.4, y + 27.6, 0.5);
  } else {
    const bands = [ground];
    for (let k = 0; k < 18; k++) bands.push({ to: y + 4.4 + (k + 1) * (23.2 / 18), color: k % 2 ? CHARCOAL : WHITE, kind: KIND.paint, night: 0.45, lit: k % 2 ? 0 : 0.03 });
    clad(t, line, inside, y - 0.8, bands);
  }
  clad(t, [[77.7, 1178.6], [102.3, 1159.9]], inside, y - 0.8, [{ to: y + 27.6, color: WHITE, kind: KIND.panel, night: 0.4 }]);
}

// The dark tower with pale ribs, the white blank top, and the round corner with bay windows.
// Weak devices: fewer corners (the round corner has two sides, not four).
function tower(t, y, yt) {
  const top = yt + 54.5, glass = yt + 47.5, ring = t.plain ? [0, 2, 4, 5, 6, 8, 9, 11, 13].map((i) => TOWER[i]) : TOWER, round = ring === TOWER ? 4 : 2;
  wrap(t, ring, (i) => ({
    from: y + (i < round ? 21.4 : 27.3),
    bands: [
      { to: glass, color: i < round ? BROWN : GLASS, kind: KIND.tower, night: 0.4 },
      { to: top, color: WHITE, kind: KIND.paint, night: 0.45, out: t.plain ? 0 : 0.15 },
    ],
  }));
  ribs(t, sidesOf(ring), y + 27.3, glass, { step: t.plain ? 4 : 2.7, out: 0.38 });
  if (t.plain) return;
  // White blank strips at both ends of the long sides.
  t.b.use(WHITE, KIND.paint, { night: 0.45, lit: 0.02 });
  const sides = sidesOf(TOWER);
  for (const i of [13, 5, 4, 8]) {
    const w = sides[i];
    for (const [a, c] of [[0.2, 3], [w.long - 3, w.long - 0.2]]) flat(t.b, [w.at(a, y + 27.3, 0.43), w.at(c, y + 27.3, 0.43), w.at(c, glass, 0.43), w.at(a, glass, 0.43)], w.out);
  }
}

// A slab at the floor of every storey along the long faces of the flats, 1.3 m deep. Full version only.
function balconies(t, y, yf) {
  const { b } = t, sides = sidesOf(FLATS);
  b.use(0xf6f6f2, KIND.paint, { night: 0.4 });
  for (const i of [15, 11, 7]) {
    const w = sides[i], s0 = 0.5, s1 = w.long - 0.5;
    for (let h = Math.ceil((y + 27.4) / 4) * 4 + 0.05; h < yf + 79; h += 4) {
      flat(b, [w.at(s0, h, 1.7), w.at(s1, h, 1.7), w.at(s1, h + 0.25, 1.7), w.at(s0, h + 0.25, 1.7)], w.out);
      flat(b, [w.at(s0, h + 0.25, 0.4), w.at(s1, h + 0.25, 0.4), w.at(s1, h + 0.25, 1.7), w.at(s0, h + 0.25, 1.7)], UP);
      flat(b, [w.at(s0, h, 0.4), w.at(s1, h, 0.4), w.at(s1, h, 1.7), w.at(s0, h, 1.7)], back(UP));
    }
  }
}

// The white flats, 81 m high.
function flats(t, y, yf) {
  wrap(t, FLATS, () => ({
    from: y + 27.3,
    bands: t.plain ? [{ to: yf + 81.4, color: 0xf2f2ee, kind: KIND.tower, night: 0.35 }] : [
      { to: yf + 80.2, color: 0xf2f2ee, kind: KIND.tower, night: 0.35 },
      { to: yf + 81.4, color: 0xffffff, kind: KIND.paint, night: 0.4, out: 0.2 },
    ],
  }));
}

// The long glass canopy over the pavement with its slats and arms, and the grid with the red name on it.
function canopy(t, y) {
  const { b, g, plain } = t, f = front(WEST, T1), s0 = 26.4, s1 = 61.4, depth = 5, hi = y + 13.3, lo = y + 9;
  const roof = [f.at(s0, hi, 0.3), f.at(s1, hi, 0.3), f.at(s1, lo, depth), f.at(s0, lo, depth)];
  g.use(0xbcd6d4, KIND.glass, { glow: 0.1 });
  flat(g, roof, UP);
  // The underside: metal with holes, and lines of warm light.
  b.use(0x9ea3a6, KIND.louver, { night: 0.5, lit: 0.05 });
  flat(b, roof.map(([x, h, z]) => [x, h - 0.12, z]), back(UP));
  if (!plain) {
    b.use(0xffe2a0, KIND.paint, { glow: 0.85 });
    for (const o of [1.4, 3.6]) {
      const h = (q) => mix(hi, lo, (q - 0.3) / (depth - 0.3)) - 0.15;
      flat(b, [f.at(s0 + 0.5, h(o), o), f.at(s1 - 0.5, h(o), o), f.at(s1 - 0.5, h(o + 0.25), o + 0.25), f.at(s0 + 0.5, h(o + 0.25), o + 0.25)], back(UP));
    }
  }
  // Slanted white arms, and a white beam along both edges. Thin steel rods hold the edge.
  b.use(0xf0f1ef, KIND.paint, { night: 0.55, lit: 0.04 });
  if (!plain) for (let i = 0; i <= 14; i++) b.beam(f.at(mix(s0, s1, i / 14), hi, 0.3), f.at(mix(s0, s1, i / 14), lo, depth), 0.12, 0.26);
  for (const [o, h] of [[0.3, hi], [depth, lo]]) b.beam(f.at(s0, h, o), f.at(s1, h, o), 0.16, 0.3);
  if (!plain) {
    b.use(STEEL, KIND.steel, { night: 0.55 });
    for (const s of [28.5, 36, 44, 59.5]) b.beam(f.at(s, lo, depth), f.at(s, hi + 3.4, 0.3), 0.05);
  }
  // The grid with the name stands on the canopy.
  const x0 = 45, x1 = 59.5, o = 2.8, h0 = y + 11, h1 = y + 15;
  board(t, 'f88_sign', [f.at(x1, h0, o), f.at(x0, h0, o), f.at(x0, h1, o), f.at(x1, h1, o)]);
  b.use(0x3a3f44, KIND.paint, { night: 0.4 });
  flat(b, [f.at(x0, h0, o - 0.05), f.at(x1, h0, o - 0.05), f.at(x1, h1, o - 0.05), f.at(x0, h1, o - 0.05)], back(f.out));
  if (plain) return;
  b.use(0xd6d8da, KIND.steel, { night: 0.5 });
  for (const s of [x0, x1]) b.beam(f.at(s, h0 - 0.4, o - 0.02), f.at(s, h1, o - 0.02), 0.1, 0.12);
}

// The boards in a dark frame, and the main door with a tall screen on each side.
function door(t, y) {
  const { b, plain } = t, f = front(WEST, T1);
  const x0 = 47.6, x1 = 59.8, h0 = y + 7.6, h1 = y + 17.4;
  b.use(0x23262a, KIND.paint, { night: 0.4 });
  slab(b, f, x0, x1, h0, h1, 0.4, 0.6);
  board(t, 'f88_boards', [f.at(x1 - 1.1, y + 8.4, 0.63), f.at(x0 + 1.1, y + 8.4, 0.63), f.at(x0 + 1.1, y + 16.6, 0.63), f.at(x1 - 1.1, y + 16.6, 0.63)]);
  // The door: warm light behind a white frame.
  const gy = (s) => { const [px, , pz] = f.at(s, 0, 0); return t.ground(px, pz); };
  b.use(0xffe9bd, KIND.paint, { glow: 0.25, night: 0.6 });
  flat(b, [f.at(56.4, gy(56.4) + 0.05, 0.2), f.at(51.4, gy(51.4) + 0.05, 0.2), f.at(51.4, y + 5.3, 0.2), f.at(56.4, y + 5.3, 0.2)], f.out);
  b.use(0xf2f3f1, KIND.paint, { night: 0.6, lit: 0.05 });
  slab(b, f, 51.0, 56.8, y + 5.3, y + 5.9, 0.1, 0.9);
  for (const [a, c] of [[49.4, 50.9], [56.9, 58.4]]) {
    b.use(0x1b1e22, KIND.paint, { night: 0.4 });
    if (!plain) slab(b, f, a - 0.1, c + 0.1, gy(a) + 0.2, y + 5.4, 0.1, 0.36);
    board(t, 'f88_post', [f.at(c, gy(a) + 0.4, 0.38), f.at(a, gy(a) + 0.4, 0.38), f.at(a, y + 5.2, 0.38), f.at(c, y + 5.2, 0.38)]);
  }
}

// ---------- on the pavement ----------

// A part of a picture, from a to b (0 to 1) of its width, for a board.
const piece = (t, picture, a, b) => { const [u0, v0, u1, v1, on] = t.part(picture); return [mix(u0, u1, a), v0, mix(u0, u1, b), v1, on]; };

// What stands close to the walker: the red kerb with its yellow line, the steel posts, granite boxes with shrubs, two low round shops.
// The first piece of the front is 75 m long. The kerb is 6.8 m from it, where the pavement of 6 to 7 m ends.
export function* fahrenheitNear(t) {
  const { b, plain } = t, f = front(WEST, T1), KERB = 6.8, to = (s, h, o) => { const [x, , z] = f.at(s, 0, o); return [x, t.ground(x, z) + h, z]; };
  const ends = [-3, 63], n = Math.round((ends[1] - ends[0]) / (plain ? 12 : 6));
  // Red paint 0.8 m wide with a yellow line at its road side, as the ground goes up and down.
  for (let i = 0; i < n; i++) {
    const s0 = mix(ends[0], ends[1], i / n), s1 = mix(ends[0], ends[1], (i + 1) / n);
    for (const [from, upto, color, h] of [[KERB, KERB + 0.8, 0xa33a36, 0.06], [KERB + 0.65, KERB + 0.8, 0xe8b923, 0.07]]) {
      b.use(color, KIND.paint, { night: 0.5 });
      flat(b, [to(s0, h, from), to(s1, h, from), to(s1, h, upto), to(s0, h, upto)], UP);
    }
  }
  yield;
  // Posts of steel, 0.9 m high, every 2.2 m. On weak devices fewer.
  b.use(0x8d959a, KIND.steel, { night: 0.6 });
  const gap = plain ? 9 : 2.4;
  for (let s = ends[0] + 1; s < ends[1]; s += gap) {
    const [x, y, z] = to(s, 0, KERB + 0.4);
    b.box(x - 0.05, x + 0.05, y, y + 0.9, z - 0.05, z + 0.05, plain ? 'xz' : 'xXzZY');
  }
  yield;
  // Dark granite boxes, 0.9 × 0.9 × 4.5 m, with round shrubs, in front of the banded block.
  for (const s of plain ? [4, 14] : [3, 8.5, 14, 19.5, 25]) {
    const [x0, y, z0] = to(s - 2.25, 0, 3.6), [x1, , z1] = to(s + 2.25, 0, 3.6), [nx, , nz] = f.out, w = 0.45;
    // The box lies along the front: its four corners are the middle line pushed 0.45 m to both sides.
    const c = [[x0 - nx * w, z0 - nz * w], [x1 - nx * w, z1 - nz * w], [x1 + nx * w, z1 + nz * w], [x0 + nx * w, z0 + nz * w]], h = y + 0.9;
    b.use(0x3d3f42, KIND.stone, { night: 0.5 });
    c.forEach((p, i) => { const q = c[(i + 1) % 4]; flat(b, [[p[0], y, p[1]], [q[0], y, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], [q[1] - p[1], 0, p[0] - q[0]].map((v) => v / 4.5)); });
    flat(b, c.map(([x, z]) => [x, h, z]), UP);
    if (!plain) {
      b.use(0x2f5a2a, KIND.cloth, { night: 0.5 });
      const [mx, , mz] = to(s, 0, 3.6);
      b.box(mx - 1.2, mx + 1.2, h, h + 1.2, mz - 0.6, mz + 0.6, 'xXzZY');
    }
    t.wall(x0, z0, x1, z1, y - 0.5, y + 1);
  }
  yield;
  // Two low round shops: Coach (brown and gold) near the boards, and a black one with white lines near the corner.
  for (const [s, color, from, upto] of [[42, 0x7a5a3a, 0, 0.5], [66, 0x16181b, 0.5, 1]]) {
    const [x, y, z] = to(s, 0, 4.6), r = 2, sides = plain ? 6 : 10;
    b.use(color, KIND.paint, { night: 0.5, lit: 0.05 });
    b.tube([x, y, z], [x, y + 2.8, z], r, r, sides, false);
    b.use(0xd9d6cf, KIND.paint, { night: 0.5 });
    b.tube([x, y + 2.8, z], [x, y + 3.1, z], r + 0.25, r + 0.25, sides, true);
    const a = Math.atan2(f.out[2], f.out[0]), c = (k) => [x + Math.cos(a + k) * (r + 0.02), z + Math.sin(a + k) * (r + 0.02)];
    // A board on the side that looks at the street, 3 m wide.
    const [l, m] = [c(-0.7), c(0.7)];
    t.signs.add([[m[0], y + 0.4, m[1]], [l[0], y + 0.4, l[1]], [l[0], y + 2.6, l[1]], [m[0], y + 2.6, m[1]]].map((p) => t.move(...p)), piece(t, 'f88_pods', from, upto));
    for (let k = 0; k < sides; k++) {
      const [p, q] = [c((k / sides) * Math.PI * 2), c(((k + 1) / sides) * Math.PI * 2)];
      t.wall(p[0], p[1], q[0], q[1], y - 0.5, y + 2.8);
    }
  }
}

// y(ring): the height of the street there, as the houses of the map have it.
export function fahrenheit(t, street) {
  const y = street(BLOCK), yt = street(TOWER), yf = street(FLATS);
  walls(t, y);
  arm(t, y);
  west(t, y);
  tower(t, y, yt);
  flats(t, y, yf);
  if (!t.plain) balconies(t, y, yf);
  canopy(t, y);
  door(t, y);
}
