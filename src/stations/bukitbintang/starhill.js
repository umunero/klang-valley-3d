// Starhill: warm glass shops below, two round white plates like the brims of a hat, the name in white letters,
// and above them the crystal: tall narrow triangles of dark glass and pale pleated panels with a broken top edge.
// Sizes from docs/handover/bukitbintang.md, chapter 10 (± 1.5 m). The map has one block of 27.4 m here; the crystal stands on it.

import { KIND } from '../../world/build.js';
import { UP, back, flat, front, mix, slab } from '../../world/fronts.js';
import { board } from '../parts.js';
import { off, outside } from './helpers.js';

// ---------- the pictures (all made up; the names are plain letters, no logos) ----------

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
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
// A shop seen through high clear glass: a warm ceiling with round lanterns, shelves, a floor of pale stone, white mullions.
const shop = (g, w, h, wall, goods) => {
  wash(g, w, h, '#f6e7c4', wall);
  g.fillStyle = '#d8cdb8';
  g.fillRect(0, h * 0.82, w, h * 0.18);
  for (let i = 0; i < 4; i++) {
    const x = w * (0.14 + i * 0.24);
    dot(g, x, h * 0.1, w * 0.07, 'rgba(255,238,190,0.45)');
    dot(g, x, h * 0.1, w * 0.04, '#fff6d8');
    g.fillStyle = '#8a7a5a';
    g.fillRect(x - 1, 0, 2, h * 0.06);
  }
  for (let r = 0; r < 3; r++) {
    g.fillStyle = 'rgba(70,50,30,0.7)';
    g.fillRect(w * 0.06, h * (0.32 + r * 0.17), w * 0.88, 3);
    for (let k = 0; k < 9; k++) {
      g.fillStyle = goods[(k + r * 2) % goods.length];
      g.fillRect(w * (0.08 + k * 0.1), h * (0.32 + r * 0.17) - h * (0.06 + ((k * 7 + r) % 3) * 0.015), w * 0.06, h * 0.07);
    }
  }
  g.fillStyle = '#fbfbf8';
  g.fillRect(0, 0, 3, h);
  g.fillRect(w - 3, 0, 3, h);
};

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {
  // The name in white letters, wide apart, on the dark rail of the upper plate.
  sh_name: { w: 512, h: 40, paint(g, w, h) {
    wash(g, w, h, '#101b30', '#1b2d4d');
    g.fillStyle = '#e9eef5';
    g.fillRect(0, h - 3, w, 3);
    g.font = `700 ${h * 0.74}px ${FONT}`;
    g.textAlign = 'center';
    [...'STARHILL'].forEach((c, i) => g.fillText(c, w * (0.075 + i * 0.1214), h * 0.8));
  } },
  // The square screen at the north-east end: a made-up advertisement with a white frame.
  sh_screen: { w: 128, h: 128, paint(g, w, h) {
    g.fillStyle = '#f4f5f6';
    g.fillRect(0, 0, w, h);
    wash(g, w, h, '#2c1250', '#c13a7c', '#ff9a3c');
    g.fillStyle = '#f4f5f6';
    g.fillRect(0, 0, w, 6);
    g.fillRect(0, h - 6, w, 6);
    g.fillRect(0, 0, 6, h);
    g.fillRect(w - 6, 0, 6, h);
    for (let i = 0; i < 3; i++) dot(g, w * (0.3 + i * 0.2), h * 0.4, w * (0.2 - i * 0.04), ['#ffd24a', '#ff7a8a', '#7be0d0'][i]);
    words(g, 'Raya', w / 2, h * 0.78, w * 0.3, w * 0.7, '#ffffff', 'center');
    words(g, 'Sale 70%', w / 2, h * 0.92, w * 0.13, w * 0.7, '#ffe9b8', 'center', 700);
  } },
  // A gold shop of the north-east part: dark glass, gold frames, small bright things on gold shelves.
  sh_gold: { w: 128, h: 120, paint(g, w, h) {
    wash(g, w, h, '#2b1d0b', '#5a3d14');
    g.strokeStyle = '#e0b84a';
    g.lineWidth = 6;
    g.strokeRect(3, 3, w - 6, h - 6);
    for (let r = 0; r < 4; r++) {
      g.fillStyle = '#e0b84a';
      g.fillRect(w * 0.08, h * (0.28 + r * 0.19), w * 0.84, 2);
      for (let k = 0; k < 7; k++) dot(g, w * (0.14 + k * 0.12), h * (0.28 + r * 0.19) - 6, 4, (k + r) % 3 ? '#fff0b8' : '#ffd24a');
    }
    dot(g, w / 2, h * 0.1, w * 0.06, '#ffe9a0');
  } },
  // Two shops of the ground floor, one bay each (5 m wide, 4.6 m high).
  sh_shop1: { w: 128, h: 120, paint(g, w, h) { shop(g, w, h, '#e9d3a0', ['#c0392b', '#2c3e50', '#f1c40f', '#ecf0f1', '#8e44ad']); } },
  sh_shop2: { w: 128, h: 120, paint(g, w, h) { shop(g, w, h, '#efe2c8', ['#1e8449', '#a04000', '#d4ac0d', '#2874a6', '#f2f3f4']); } },
};

// ---------- the places ----------

// The block of the map (27.4 m high): all its corners, so that the floor is the same as the map has it.
const STAR = [[240, 1208.8], [180.3, 1136.1], [178, 1133.5], [174.3, 1127.4], [173.2, 1123.9], [175, 1121], [177.8, 1120.2], [179.9, 1118.3], [181.3, 1113.6], [183.5, 1109.6], [186.2, 1107.2], [189.4, 1106.2], [239.4, 1101.7], [219, 1118.8], [230.9, 1132.8], [249.7, 1117], [268.3, 1138.7], [281.7, 1127.4], [259.9, 1101.9], [268.9, 1102.2], [275, 1102.1], [283.6, 1110.2], [298.9, 1179.9], [263.2, 1207.4], [260.6, 1209.7], [258.1, 1206.5], [254.8, 1208.4], [250.4, 1209.1], [246.6, 1207.9], [244, 1205.5]];
// The front: the round corner, then 50 m straight to the JW Marriott. Weak devices get fewer corners (where the line hardly turns).
const ARC = [[180.3, 1136.1], [178, 1133.5], [174.3, 1127.4], [173.2, 1123.9], [175, 1121], [177.8, 1120.2], [179.9, 1118.3], [181.3, 1113.6], [183.5, 1109.6], [186.2, 1107.2], [189.4, 1106.2]];
const STRAIGHT_END = [239.4, 1101.7];
// The part on the other side of the JW Marriott.
const EAST = [[259.9, 1101.9], [268.9, 1102.2], [275, 1102.1], [283.6, 1110.2]];
const INSIDE = [215, 1150], EAST_INSIDE = [272, 1150];

const WHITE = 0xd6d4cf, DARK_GLASS = 0x232830, PALE = 0xb9bcc0, WARM = 0xe0c58f;
// How high the points of the crystal reach, from the corner on: some above the roof, some far below.
const TOPS = [27.6, 25.2, 27.9, 23.0, 26.4, 27.4, 24.4, 27.8, 22.6, 26.9, 27.2, 24.8, 27.5, 25.6, 27.9, 23.8, 26.2, 27.6, 24.6, 27.7];
const LIGHTS = [0xff5fa8, 0x8a5cff, 0x4aa3ff];

// A line along a front, with places on it and beside it, as the line of the map looks away from a place in the house.
// p(d, y, o): d metres along, y up, o metres out. out(d): the way that side looks. seg(d): the straight piece at d, and d in it.
function rail(line, inside) {
  const s = outside(line, inside, 0), cum = [0], sides = new Map();
  s.line.forEach((p, i) => { if (i) cum.push(cum[i - 1] + off(s.line[i - 1], p)); });
  const lineAt = (o) => sides.get(o) ?? sides.set(o, s.push(o)).get(o);
  const find = (d) => {
    d = Math.min(cum.at(-1), Math.max(0, d));
    let k = 1;
    while (k < cum.length - 1 && cum[k] < d) k++;
    return [k, d - cum[k - 1]];
  };
  return {
    ...s, cum, long: cum.at(-1),
    p(d, y, o = 0) {
      const [k, at] = find(d), q = lineAt(o), f = at / (cum[k] - cum[k - 1]);
      return [mix(q[k - 1][0], q[k][0], f), y, mix(q[k - 1][1], q[k][1], f)];
    },
    out: (d) => s.outs[find(d)[0] - 1],
    seg(d) { const [k, at] = find(d); return { w: front(s.line[k - 1], s.line[k]), at }; },
  };
}

// A wall of one colour from y0 to y1, `out` metres in front of the line of the map.
function wall(t, line, inside, y0, y1, color, kind, out) {
  const r = rail(line, inside), a = r.push(out);
  t.b.use(color, KIND.glass, kind);
  r.outs.forEach((n, k) => flat(t.b, [[a[k][0], y0, a[k][1]], [a[k + 1][0], y0, a[k + 1][1]], [a[k + 1][0], y1, a[k + 1][1]], [a[k][0], y1, a[k][1]]], n));
}

// A picture along a bent line from d0 to d1 metres, from y0 to y1, standing o metres in front of it.
function strip(t, r, picture, d0, d1, y0, y1, o) {
  const [u0, v0, u1, v1, on] = t.part(picture);
  for (let k = 1; k < r.cum.length; k++) {
    const a = Math.max(d0, r.cum[k - 1]), c = Math.min(d1, r.cum[k]);
    if (c <= a + 1e-6) continue;
    const e = (d) => (d - d0) / (d1 - d0), P = (d, y) => t.move(...r.p(d, y, o));
    t.signs.add([P(c, y0), P(a, y0), P(a, y1), P(c, y1)], [mix(u0, u1, 1 - e(c)), v0, mix(u0, u1, 1 - e(a)), v1, on]);
  }
}

// A round white plate that stands out from the house like the brim of a hat: from y0 to y1, `reach` metres out.
function brim(t, r, y0, y1, reach) {
  const { b } = t, a = r.push(0.3), c = r.push(reach), at = (q, y) => [q[0], y, q[1]];
  r.outs.forEach((n, k) => {
    b.use(WHITE, KIND.paint, { night: 0.6, lit: 0.05 });
    flat(b, [at(a[k], y1), at(a[k + 1], y1), at(c[k + 1], y1), at(c[k], y1)], UP);
    flat(b, [at(c[k], y0), at(c[k + 1], y0), at(c[k + 1], y1), at(c[k], y1)], n);
    b.use(0xe9dcc0, KIND.paint, { night: 0.6, lit: 0.14 }); // the underside, warm from the shops
    flat(b, [at(a[k], y0), at(a[k + 1], y0), at(c[k + 1], y0), at(c[k], y0)], back(UP));
  });
  b.use(WHITE, KIND.paint, { night: 0.6, lit: 0.05 });
  for (const [k, e, d] of [[0, -1, 0], [a.length - 1, 1, r.long]]) flat(b, [at(a[k], y0), at(c[k], y0), at(c[k], y1), at(a[k], y1)], r.seg(d).w.along.map((v) => v * e));
}

// The crystal: a strip of tall triangles between a bottom row of points and a top row of points, half a column apart.
// Up triangles stand on two bottom points, down triangles hang from two top points. The points are a little in front or behind
// one another, so the panels fold. bases: where the columns start and end, in metres along the line.
function crystal(t, r, y, bases, o, { base = 11, top = 27.4, pale = false, seed = 0, lights = true } = {}) {
  // pale: most of them pale, a dark one in every third column.
  const { b } = t, n = bases.length - 1, mid = (j) => (bases[j] + bases[j + 1]) / 2;
  const hi = (k) => y + Math.min(TOPS[(k + seed) % TOPS.length], top + 0.5);
  const B = (i) => [...r.p(bases[i], y + base, o + (i % 2) * 0.55), bases[i]];
  const T = (j) => [...r.p(mid(j), hi(j), o + 0.25 + ((j + 1) % 2) * 0.5), mid(j)];
  const E = (d, k) => [...r.p(d, hi(k), o), d];
  // wash: which lamp lights a pale triangle from below at night, the same as the strip at the foot of its column.
  const tri = (corners, light, d, wash) => {
    if (light) b.use(PALE, KIND.ribs, { night: 0.5, lit: 0.04, tint: lights ? ((wash % 3) + 1) / 255 : 0 });
    else b.use(DARK_GLASS, KIND.glass, { night: 0.3, lit: 0.02 });
    flat(b, corners.map((c) => c.slice(0, 3)), r.out(d), corners.map((c) => [c[3], c[1] - y - base]));
  };
  for (let j = 0; j < n; j++) tri([B(j), B(j + 1), T(j)], pale ? j % 3 !== 0 : (j * 3 + seed) % 5 === 3, mid(j), j);
  for (let i = 1; i < n; i++) tri([T(i - 1), T(i), B(i)], pale ? i % 4 !== 1 : (i * 3 + seed) % 6 !== 2, bases[i], i);
  tri([E(bases[0], seed + n + 1), T(0), B(0)], true, bases[0], 0);
  tri([T(n - 1), E(bases[n], seed + n + 2), B(n)], true, bases[n], n - 1);
  if (!lights) return;
  // Lit from below: a thin strip at the foot of every column, pink, violet or blue.
  for (let j = 0; j < n; j++) {
    b.use(LIGHTS[j % 3], KIND.paint, { glow: 0.6, night: 0.3 });
    const p = B(j), q = B(j + 1);
    flat(b, [p, q, [q[0], q[1] + 0.8, q[2]], [p[0], p[1] + 0.8, p[2]]].map((c) => c.slice(0, 3)), r.out(mid(j)));
  }
}

// An open frame of steel at the end of the crystal: three posts, bars across, and two braces.
function frame(t, r, y) {
  const { b } = t, d1 = r.long - 0.5, d0 = d1 - 9, o = 1.3, P = (d, h) => r.p(d, y + h, o);
  b.use(0x8a9094, KIND.steel, { night: 0.6 });
  for (const d of [d0, (d0 + d1) / 2, d1]) b.beam(P(d, 11), P(d, 27.6), 0.3);
  for (const h of [11.5, 17, 22.5, 27.2]) b.beam(P(d0, h), P(d1, h), 0.24);
  b.beam(P(d0, 11.5), P((d0 + d1) / 2, 17), 0.16);
  b.beam(P(d1, 11.5), P((d0 + d1) / 2, 17), 0.16);
}

// A door frame: two posts and a bar over them, white, 3.8 m wide, standing 0.5 m out.
function doorway(t, r, d, y) {
  const { w, at } = r.seg(d);
  t.b.use(WHITE, KIND.paint, { night: 0.6, lit: 0.08 });
  slab(t.b, w, at - 1.9, at - 1.45, y - 0.8, y + 4.7, 0.5, 0.85);
  slab(t.b, w, at + 1.45, at + 1.9, y - 0.8, y + 4.7, 0.5, 0.85);
  slab(t.b, w, at - 1.45, at + 1.45, y + 4.2, y + 4.7, 0.5, 0.85);
}

// ---------- the parts ----------

// The front: shops, plates, the rail with the name, and the crystal. y: the floor of the map there.
function main(t, y) {
  const { b, g, plain } = t, arc = plain ? [0, 2, 3, 4, 5, 6, 8, 9, 10].map((i) => ARC[i]) : ARC, all = [...arc, STRAIGHT_END];
  const r = rail(all, INSIDE), arcEnd = r.cum[arc.length - 1];
  // Walls: warm high glass of the ground floor, glass of the shops set back above the lower plate, a dark back for the crystal.
  wall(t, all, INSIDE, y - 0.8, y + 5.0, WARM, { night: 0.5, lit: 0.3 }, 0.45);
  wall(t, all, INSIDE, y + 5.0, y + 9.0, 0xd9c08a, { night: 0.5, lit: 0.26 }, 0.9);
  wall(t, all, INSIDE, y + 9.0, y + 27.5, 0x1f262d, { night: 0.3 }, 0.45);
  // The shops between the columns, one picture for every bay of 5 m.
  const bays = Math.round(r.long / 5), bay = r.long / bays;
  for (let k = 0; k < bays; k++) {
    const d0 = k * bay + 0.4, d1 = (k + 1) * bay - 0.4, picture = k % 2 ? 'sh_shop2' : 'sh_shop1';
    strip(t, r, picture, d0, d1, y + 0.2, y + 4.8, 0.5);
    strip(t, r, picture, d0, d1, y + 5.9, y + 8.7, 0.95);
  }
  // Round columns of 0.5 m under the lower plate. Weak devices have none.
  if (!plain) {
    b.use(WHITE, KIND.paint, { night: 0.6, lit: 0.06 });
    for (let k = 1; k < bays; k++) {
      const [x, , z] = r.p(k * bay, 0, 3.3);
      b.tube([x, t.ground(x, z) - 0.1, z], [x, y + 5.0, z], 0.25, 0.25, 6, false);
      t.wall(x - 0.25, z, x + 0.25, z, y - 1, y + 5);
    }
  }
  // The plates: the lower one at 5 to 5.6 m, 4 m out; the upper one at 9 to 9.6 m, 2.4 m out.
  brim(t, r, y + 5.0, y + 5.6, 4);
  brim(t, r, y + 9.0, y + 9.6, 2.4);
  // The glass rail on the lower plate, 1.1 m, with a top of steel.
  if (!plain) {
    g.use(0xcfe4ea, KIND.glass, { glow: 0.04 });
    const a = r.push(3.75);
    r.outs.forEach((n, k) => flat(g, [[a[k][0], y + 5.6, a[k][1]], [a[k + 1][0], y + 5.6, a[k + 1][1]], [a[k + 1][0], y + 6.7, a[k + 1][1]], [a[k][0], y + 6.7, a[k][1]]], n));
    b.use(0x9aa0a5, KIND.steel, { night: 0.6 });
    r.outs.forEach((n, k) => flat(b, [[a[k][0], y + 6.7, a[k][1]], [a[k + 1][0], y + 6.7, a[k + 1][1]], [a[k + 1][0] + n[0] * 0.1, y + 6.7, a[k + 1][1] + n[2] * 0.1], [a[k][0] + n[0] * 0.1, y + 6.7, a[k][1] + n[2] * 0.1]], UP));
  }
  // The dark rail of the upper plate, 1.4 m, with the name in white letters, wide apart, on the round corner.
  wall(t, all, INSIDE, y + 9.6, y + 11.0, 0x14203a, { night: 0.5, lit: 0.06 }, 2.1);
  strip(t, r, 'sh_name', arcEnd * 0.28, arcEnd * 0.28 + 18.5, y + 9.7, y + 10.9, 2.13);
  // The crystal over the whole front: columns of 4 m on the round corner, 6.3 m on the straight.
  const arcCols = plain ? 5 : 10, straightCols = plain ? 4 : 8, bases = [];
  for (let i = 0; i < arcCols; i++) bases.push((arcEnd * i) / arcCols);
  for (let i = 0; i <= straightCols; i++) bases.push(mix(arcEnd, r.long, i / straightCols));
  crystal(t, r, y, bases, 0.7, { lights: !plain });
  // Two square door frames, white, on the straight; an open frame of steel at its end.
  if (!plain) {
    for (const d of [arcEnd + 14, arcEnd + 33]) doorway(t, r, d, y);
    frame(t, r, y);
  }
}

// The part on the other side of the JW Marriott: gold shops, pale triangles, a low wall with a square screen, a hedge.
function east(t, y) {
  const { b, plain } = t, r = rail(EAST, EAST_INSIDE);
  wall(t, EAST, EAST_INSIDE, y - 0.8, y + 5.0, 0xc9a54a, { night: 0.5, lit: 0.3 }, 0.45);
  const bays = Math.round(r.long / 5.4);
  for (let k = 0; k < bays; k++) strip(t, r, 'sh_gold', (k * r.long) / bays + 0.4, ((k + 1) * r.long) / bays - 0.4, y + 0.2, y + 4.8, 0.5);
  wall(t, EAST, EAST_INSIDE, y + 5.0, y + 27.5, 0x2a3036, { night: 0.3 }, 0.45);
  const cols = plain ? 3 : 5;
  crystal(t, r, y, Array.from({ length: cols + 1 }, (_, i) => (r.long * i) / cols), 0.7, { base: 5.4, pale: true, seed: 6, lights: false });
  if (plain) return;
  // A low wall of 1.2 m, white posts and a bar round a screen of 6 × 6 m, and a green hedge beside it.
  const f = front(r.line[0], r.line[1]), post = (s) => slab(b, f, s, s + 0.3, y - 0.2, y + 7.9, 3.1, 3.5);
  b.use(0x8f8a80, KIND.stone, { night: 0.5 });
  slab(b, f, 0.5, 8.5, y - 0.2, y + 1.2, 3, 3.6);
  b.use(0xf4f5f6, KIND.paint, { night: 0.5, lit: 0.1 });
  post(1.2);
  post(7.5);
  slab(b, f, 1.2, 7.8, y + 7.6, y + 7.9, 3.1, 3.5);
  board(t, 'sh_screen', [r.p(7.5, y + 1.6, 3.3), r.p(1.5, y + 1.6, 3.3), r.p(1.5, y + 7.6, 3.3), r.p(7.5, y + 7.6, 3.3)]);
  b.use(0x3f7a35, KIND.cloth, { night: 0.5 });
  slab(b, f, 9, 15, y - 0.2, y + 1.4, 2.6, 3.4);
}

// ---------- on the pavement ----------

// What hangs under the lower plate: a round lantern of warm light in every bay of 5 m (every second one on weak devices).
export function* starhillNear(t) {
  const { b, plain } = t, ground = STAR.map(([x, z]) => t.ground(x, z)), y = (Math.min(...ground) + Math.max(...ground)) / 2;
  const r = rail([...ARC, STRAIGHT_END], INSIDE), bays = Math.round(r.long / 5), bay = r.long / bays;
  b.use(0xffd9a0, KIND.paint, { glow: 0.8, night: 0.3 });
  for (let k = 0; k < bays; k += plain ? 2 : 1) {
    const [x, , z] = r.p((k + 0.5) * bay, 0, 2.3);
    b.tube([x, y + 4.1, z], [x, y + 4.95, z], 0.36, 0.36, plain ? 4 : 6, true);
    if (k % 6 === 5) yield;
  }
}

// y(ring): the height of the street there, as the houses of the map have it.
export function starhill(t, street) {
  const y = street(STAR);
  main(t, y);
  east(t, y);
}
