// The front of the National Museum (Muzium Negara), after Street View: a photo sphere from July 2018 (the stair, the porch,
// the murals, the boxes with curved canopies) and the road view of March 2024 (the roofs). The sources and what still differs
// are in docs/places/klsentral.md. Heights are measured from the foot of the stair, so they follow the ground of the map:
// the stair rises 4.5 m and the wings stand 6.7 m above its top (the building of the map is set to this in shared/stations.js).
// Nothing here needs three.js, so the tests can build it.

import { KIND } from '../../world/build.js';
import { UP, flat, mix } from '../../world/fronts.js';
import { board, nameOn } from '../parts.js';

export const XC = -2690.9; // the axis of the porch and the stair
export const ZP = 2248.6; // the front of the two pylons, as the map has the porch
export const STAIR = { z0: 2250.7, z1: 2262, half0: 4.4, half1: 8.7, rise: 4.5, steps: 28 };
export const EAVE = 5.8; // the eaves of the wings above the top of the stair (road view of March 2024, zoomed)
export const WINGS = { west: [[-2745.8, 2246.1], [-2697.3, 2245.2]], east: [[-2683.8, 2245.3], [-2637.6, 2244.4]] }; // the walls with the murals, as the map has them
const wallZ = (x) => 2245.22 - 0.0157 * (x + 2690); // the same wall as a line

const WHITE = 0xdad5c8, CREAM = 0xcfc7b8, TILES = 0x4f3a38, TIMBER = 0x36271f, GRANITE = 0x45423f, STEPS = 0x7b4334, RISERS = 0x57291f;

// The levels as heights above the sea: the foot of the stair, the floor of the porch and the eaves of the wings.
export function levels(t) {
  const foot = t.ground(XC, STAIR.z1) + 0.3, top = foot + STAIR.rise;
  return { foot, top, eave: top + EAVE };
}

// ---------- pictures for the boards ----------

const random = (seed) => {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
};
// Terracotta, orange and ochre for the relief, a very dark brown for the shadows, cream for the lit parts, a little blue.
const RELIEF = ['#a24c25', '#b45c26', '#8f401d', '#b8762f', '#7a3418'];

// A long relief in earth tones, dark as in the photo: many small people, boats, suns, plants and woven bands in two rows.
export function mural(seed) {
  return (g, w, h) => {
    const next = random(seed), pick = (list) => list[Math.floor(next() * list.length)];
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#46200f');
    base.addColorStop(0.5, '#62300f');
    base.addColorStop(1, '#3a1a0c');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    // Broad shapes behind: hills, clouds and water in browns.
    for (let i = 0; i < 26; i++) {
      g.fillStyle = ['#552510', '#7e3a19', '#3d180b', '#6e3315'][i % 4];
      g.beginPath();
      g.ellipse(next() * w, h * (0.2 + next() * 0.7), 30 + next() * 80, 10 + next() * 30, 0, 0, Math.PI * 2);
      g.fill();
    }
    const person = (x, base, size, color) => {
      g.fillStyle = '#2f1209'; // the shadow, a little to the side and down
      g.beginPath();
      g.ellipse(x + 2, base - size * 0.38, size * 0.16, size * 0.4, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, base - size * 0.4, size * 0.15, size * 0.38, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x, base - size * 0.86, size * 0.11, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c99a5c'; // the lit side of the face
      g.beginPath();
      g.arc(x - size * 0.03, base - size * 0.88, size * 0.05, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = color;
      g.lineWidth = Math.max(2, size * 0.07);
      const lift = (next() - 0.5) * size * 0.6;
      g.beginPath();
      g.moveTo(x - size * 0.12, base - size * 0.6);
      g.lineTo(x - size * 0.38, base - size * 0.46 + lift);
      g.moveTo(x + size * 0.12, base - size * 0.6);
      g.lineTo(x + size * 0.38, base - size * 0.46 - lift);
      g.moveTo(x - size * 0.06, base - size * 0.05);
      g.lineTo(x - size * 0.12, base);
      g.moveTo(x + size * 0.06, base - size * 0.05);
      g.lineTo(x + size * 0.14, base);
      g.stroke();
    };
    const sun = (x, y, r) => {
      g.strokeStyle = '#b8852f';
      g.lineWidth = 2.5;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2);
        g.lineTo(x + Math.cos(a) * r * (k % 2 ? 1.7 : 2.1), y + Math.sin(a) * r * (k % 2 ? 1.7 : 2.1));
        g.stroke();
      }
      g.fillStyle = '#c28a33';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c4772c';
      g.beginPath();
      g.arc(x, y, r * 0.55, 0, Math.PI * 2);
      g.fill();
    };
    const boat = (x, y, s) => {
      g.fillStyle = '#2f1209';
      g.beginPath();
      g.moveTo(x - s * 0.9, y - s * 0.15);
      g.quadraticCurveTo(x, y + s * 0.35, x + s * 0.9, y - s * 0.15);
      g.fill();
      g.fillStyle = next() < 0.18 ? '#2f5f86' : '#d9b27a';
      g.beginPath();
      g.moveTo(x, y - s * 1.1);
      g.lineTo(x + s * 0.55, y - s * 0.2);
      g.lineTo(x - s * 0.1, y - s * 0.2);
      g.fill();
    };
    const plant = (x, y, s) => {
      g.strokeStyle = pick(['#d9a441', '#c4772c', '#b8582a']);
      g.lineWidth = 3;
      for (let k = -3; k <= 3; k++) {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + k * s * 0.12, y - s * 0.5, x + k * s * 0.3, y - s * 0.85);
        g.stroke();
      }
    };
    const band = (x, y, wide) => {
      g.fillStyle = '#2f1209';
      g.fillRect(x, y, wide, h * 0.2);
      g.fillStyle = '#d9a441';
      for (let i = 0; i < wide / 14; i++) for (let j = 0; j < 2; j++) {
        const cx = x + 7 + i * 14, cy = y + 7 + j * 14;
        g.beginPath();
        g.moveTo(cx, cy - 6);
        g.lineTo(cx + 6, cy);
        g.lineTo(cx, cy + 6);
        g.lineTo(cx - 6, cy);
        g.fill();
      }
    };
    // Two rows: the upper one smaller and higher, the lower one bigger and on the ground.
    for (const [row, line, top, size] of [[0, 0.52, 0.12, 0.3], [1, 0.97, 0.45, 0.42]]) {
      for (let x = 8 + next() * 10; x < w - 14; x += 14 + next() * 26) {
        const roll = next(), s = h * (size * 0.7 + next() * size * 0.5);
        if (roll < 0.62) person(x, h * line, s, pick(RELIEF));
        else if (roll < 0.7) sun(x, h * (top + 0.14), h * (0.06 + next() * 0.05));
        else if (roll < 0.78) boat(x, h * (line - 0.08), s * 0.6);
        else if (roll < 0.9) plant(x, h * line, s * 0.9);
        else if (row === 0) band(x, h * (top + 0.05), 40 + next() * 40);
      }
    }
    // A dark edge above and below, as the relief lies in a frame.
    g.fillStyle = 'rgba(30, 12, 6, 0.6)';
    g.fillRect(0, 0, w, 6);
    g.fillRect(0, h - 6, w, 6);
  };
}

// The screens in the porch: dark, with a pattern of lines, three bays.
export function jali(g, w, h) {
  g.fillStyle = '#23262a';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#6d6a62';
  g.lineWidth = 2;
  const bays = 3, bw = w / bays;
  for (let b = 0; b < bays; b++) {
    for (let y = 8; y < h; y += 34) {
      for (let x = b * bw + 10; x < (b + 1) * bw - 14; x += 34) {
        g.beginPath();
        g.moveTo(x + 14, y);
        g.lineTo(x + 28, y + 14);
        g.lineTo(x + 14, y + 28);
        g.lineTo(x, y + 14);
        g.closePath();
        g.stroke();
        if ((x + y + b * 7) % 3 === 0) {
          g.fillStyle = '#3a3a37';
          g.fill();
        }
      }
    }
    g.fillStyle = '#16181a';
    g.fillRect((b + 1) * bw - 6, 0, 6, h);
  }
}

// The coat of arms on the gable: a round shield in yellow and dark blue.
export function arms(g, w, h) {
  g.fillStyle = '#e9e5db';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#c99a2e';
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1f2f6b';
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f2c417';
  g.beginPath();
  g.arc(w / 2 - w * 0.04, h / 2, w * 0.17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1f2f6b';
  g.beginPath();
  g.arc(w / 2 + w * 0.02, h / 2, w * 0.15, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f2c417';
  g.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? w * 0.05 : w * 0.12;
    g.lineTo(w * 0.62 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
  }
  g.fill();
}

// ---------- the pieces ----------

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const minus = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];

// A roof plane of tiles in courses of 0.2 m: the first two points are the eave, the last point is above the first one (a corner of the
// ridge, or the top of a hip). The courses run along the eave.
function tiles(b, points, to) {
  const a = points[0], e = unit(minus(points[1], a)), up = minus(points[points.length - 1], a), s = unit(minus(up, e.map((x) => x * dot(up, e))));
  flat(b, points, to, points.map((q) => [dot(minus(q, a), e), dot(minus(q, a), s)]));
}

// A solid box from the ground up: it also stops people.
function block(t, x0, x1, z0, z1, top, sides = 'xXYzZ') {
  const low = Math.min(t.ground(x0, z0), t.ground(x1, z0), t.ground(x0, z1), t.ground(x1, z1)) - 0.5;
  t.b.box(x0, x1, low, top, z0, z1, sides);
  for (const [ax, az, cx, cz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) t.wall(ax, az, cx, cz, low, top + 1);
  return low;
}

// The stair of dark red-brown steps, wide at the foot and narrower at the porch, with a landing of patterned tiles at the foot.
function* stair(t, L) {
  const { b, plain } = t, { z0, z1, half0, half1, steps } = STAIR, n = plain ? steps / 2 : steps, run = (z1 - z0) / n, drop = (L.top - L.foot) / n;
  const half = (z) => mix(half0, half1, (z - z0) / (z1 - z0));
  for (let i = 0; i < n; i++) {
    const za = z0 + i * run, zb = za + run, y = L.top - (i + 1) * drop, ha = half(za), hb = half(zb), low = t.ground(XC, zb) - 0.6;
    b.use(STEPS, KIND.tile, { night: 0.5 });
    flat(b, [[XC - ha, y, za], [XC + ha, y, za], [XC + hb, y, zb], [XC - hb, y, zb]], UP);
    b.use(RISERS, KIND.tile, { night: 0.4 });
    flat(b, [[XC - ha, y, za], [XC + ha, y, za], [XC + ha, y + drop, za], [XC - ha, y + drop, za]], [0, 0, 1]);
    b.use(CREAM, KIND.concrete, { night: 0.4 }); // the sides, where nobody can see the ground below
    for (const k of [-1, 1]) flat(b, [[XC + k * ha, low, za], [XC + k * hb, low, zb], [XC + k * hb, y, zb], [XC + k * ha, y, za]], [k, 0, 0]);
    if (i % 7 === 6) yield;
  }
  // The foot: a landing in a chevron pattern, flush with the street.
  const hw = half1 + 0.6;
  b.use(0x8e5e49, KIND.tile, { night: 0.5 });
  flat(b, [[XC - hw, L.foot, z1], [XC + hw, L.foot, z1], [XC + hw, L.foot, z1 + 1.8], [XC - hw, L.foot, z1 + 1.8]], UP);
  flat(b, [[XC - hw, L.foot - 0.5, z1 + 1.8], [XC + hw, L.foot - 0.5, z1 + 1.8], [XC + hw, L.foot, z1 + 1.8], [XC - hw, L.foot, z1 + 1.8]], [0, 0, 1]);
  // Nobody climbs it: the museum is shut to the game.
  for (const [ax, az, cx, cz] of [[XC - half0, z0, XC - half1, z1], [XC + half0, z0, XC + half1, z1], [XC - half1, z1, XC + half1, z1]]) t.wall(ax, az, cx, cz, L.foot - 2, L.top + 3);
  if (plain) return;
  // Two pairs of rails of stainless steel, the lower ones with posts.
  b.use(0xc4c9cc, KIND.steel, { night: 0.6 });
  for (const k of [-1, 1]) {
    const at = (z) => mix(L.top, L.foot, (z - z0) / (z1 - z0)), x = (z) => XC + k * (half(z) - 0.25);
    b.beam([x(z0), at(z0) + 0.95, z0], [x(z1), at(z1) + 0.95, z1], 0.06, 0.06);
    b.beam([x(z0), at(z0) + 0.5, z0], [x(z1), at(z1) + 0.5, z1], 0.05, 0.05);
    for (let z = z0; z <= z1 + 0.01; z += 2.83) b.beam([x(z), at(z), z], [x(z), at(z) + 0.97, z], 0.06, 0.06);
  }
}

// A box of white concrete with a dark canopy over it that curls up at the front, as along the whole front of the museum.
function planter(t, x0, x1, z0, z1, top, plain) {
  const { b } = t;
  b.use(WHITE, KIND.concrete, { night: 0.5 });
  block(t, x0, x1, z0, z1, top, 'xXYZ');
  b.use(GRANITE, KIND.stone, { night: 0.35 });
  const a = x0 - 0.5, c = x1 + 0.5, zf = z1 + 1.1, y = top + 0.9, thick = 0.32; // the canopy is fixed to the wall and floats about a metre over the box
  b.box(a, c, y, y + thick, z0 - 0.1, zf, 'xXyYzZ');
  if (plain) return;
  // The front edge rises in a curl, drawn as a profile (z, height) that is closed.
  const curl = [[zf, y], [zf + 0.4, y + 0.3], [zf + 0.62, y + 0.78], [zf + 0.4, y + 0.78 + thick * 0.5], [zf + 0.18, y + 0.42], [zf, y + thick]];
  const mz = curl.reduce((sum, p) => sum + p[0], 0) / curl.length, my = curl.reduce((sum, p) => sum + p[1], 0) / curl.length;
  for (const [x, k] of [[a, -1], [c, 1]]) flat(b, curl.map(([z, h]) => [x, h, z]), [k, 0, 0]);
  curl.forEach((p, i) => {
    const q = curl[(i + 1) % curl.length];
    flat(b, [[a, p[1], p[0]], [c, p[1], p[0]], [c, q[1], q[0]], [a, q[1], q[0]]], [0, (p[1] + q[1]) / 2 - my, (p[0] + q[0]) / 2 - mz]);
  });
}

// One of the three white canopies over the doors: a folded plate like a Rumah Gadang gable, about 4 m high, the two ends crossed over the top.
function canopy(t, x, top, z0, z1) {
  const { b, plain } = t, w = 1.6, y0 = top + 2.5, y1 = top + 5.4;
  b.use(0xf1efe8, KIND.paint, { night: 0.7, lit: 0.04 });
  for (const k of [-1, 1]) {
    const q = [[x + k * w, y0, z1], [x, y1, z1], [x, y1, z0], [x + k * w, y0, z0]];
    flat(b, q, [k * 0.6, 1, 0.5]);
    flat(b, q, [-k * 0.6, -1, -0.5]);
    flat(b, [[x + k * w, y0, z1], [x + k * w, y0 - 0.25, z1], [x, y1 - 0.25, z1], [x, y1, z1]], [0, 0, 1]); // the front edge has a thickness
    if (!plain) b.beam([x + k * w, y0, z1], [x, y1, z1], 0.14, 0.2);
  }
  if (plain) return;
  for (const k of [-1, 1]) b.beam([x - k * 0.3, y1 - 0.05, z1], [x + k * 0.4, y1 + 0.85, z1], 0.08, 0.12); // the horns, crossed
}

// The porch: floor, pylons, the screens, the fins, the three canopies, the gable with the coat of arms, and the steep roof. The measures
// come from the road view of March 2024, put next to the same view in the game: the tower is 15.5 m wide, its roof tips 20 m, and the
// heights over the floor of the porch are beam 12, wall top 15.2, roof tips 12, ridge 24.9, horns 27.8.
const HALF = 7.75, INNER = 4.6, BAY = 3.05;
function* porch(t, L) {
  const { b, plain } = t, T = L.top, x0 = XC - HALF, x1 = XC + HALF, wall = wallZ(XC), rec = wall + 0.06;
  const beam = T + 11.9, deck = T + 12.9, side = T + 15.2, apex = T + 24.9, tipY = T + 12.0, tipX = 10.1, back = 2226, zf = ZP + 1.0, zb = back - 0.3;
  // The floor of the porch, solid down to the ground.
  b.use(0xa89a8a, KIND.tile, { night: 0.5 });
  block(t, x0, x1, wall, STAIR.z0, T, 'xXzZ');
  flat(b, [[x0, T, wall], [x1, T, wall], [x1, T, STAIR.z0], [x0, T, STAIR.z0]], UP);
  yield;
  // Two heavy pylons of white concrete.
  b.use(WHITE, KIND.concrete, { night: 0.55, lit: 0.04 });
  for (const k of [-1, 1]) block(t, Math.min(XC + k * HALF, XC + k * INNER), Math.max(XC + k * HALF, XC + k * INNER), wall, ZP, deck, 'xXYzZ');
  // The back of the porch: three doors of dark glass, the screens above them.
  b.use(0x2a2d30, KIND.paint, { night: 0.3 });
  b.box(XC - INNER, XC + INNER, T, beam, rec - 0.02, rec, 'Z');
  b.use(0x33444c, KIND.glass, { night: 0.5, glow: 0.12 });
  for (const k of [-1, 0, 1]) b.box(XC + k * BAY - 1.3, XC + k * BAY + 1.3, T, T + 2.4, rec, rec + 0.03, 'Z');
  b.use(0xffe7b0, 0, { glow: 0.55 });
  b.box(XC - 0.5, XC + 0.5, T + 1.7, T + 2.2, rec + 0.03, rec + 0.04, 'Z');
  board(t, 'jali', [[XC - INNER, T + 2.6, rec + 0.04], [XC + INNER, T + 2.6, rec + 0.04], [XC + INNER, beam - 0.1, rec + 0.04], [XC - INNER, beam - 0.1, rec + 0.04]]);
  yield;
  // The slim fins in front of the screens, and the beam above them.
  b.use(WHITE, KIND.paint, { night: 0.6, lit: 0.04 });
  for (const k of [-1, 1]) b.box(XC + k * BAY / 2 - 0.2, XC + k * BAY / 2 + 0.2, T, beam, ZP - 0.9, ZP - 0.1, 'xXzZ');
  b.box(x0, x1, beam, deck, wall, ZP + 0.15, 'xXYyzZ');
  for (const k of [-1, 0, 1]) canopy(t, XC + k * BAY, T, rec + 0.1, ZP - 0.3);
  yield;
  // The gable above them: a white wall with the coat of arms, under the big roof.
  b.use(WHITE, KIND.concrete, { night: 0.55, lit: 0.04 });
  flat(b, [[x0, deck, ZP], [x1, deck, ZP], [x1, side, ZP], [XC, apex - 0.4, ZP], [x0, side, ZP]], [0, 0, 1]);
  board(t, 'arms', [[XC - 0.85, T + 13.4, ZP + 0.03], [XC + 0.85, T + 13.4, ZP + 0.03], [XC + 0.85, T + 15.1, ZP + 0.03], [XC - 0.85, T + 15.1, ZP + 0.03]]);
  for (const k of [-1, 1]) flat(b, [[XC + k * HALF, T + 5, wall], [XC + k * HALF, T + 5, back], [XC + k * HALF, side, back], [XC + k * HALF, side, wall]], [k, 0, 0]);
  flat(b, [[x0, T + 5, back], [x1, T + 5, back], [x1, side, back], [XC, apex - 0.4, back], [x0, side, back]], [0, 0, -1]);
  yield;
  // The steep roof with its horns: two planes of dark tiles, white boards along the edges, the tips a little beyond the walls.
  for (const k of [-1, 1]) {
    const x = XC + k * tipX;
    b.use(TILES, KIND.louver, { night: 0.35 });
    tiles(b, [[x, tipY, zf], [x, tipY, zb], [XC, apex, zb], [XC, apex, zf]], [k * 0.8, 1, 0]);
    b.use(0xd8d3c8, KIND.paint, { night: 0.5 });
    b.beam([x, tipY, zf], [XC, apex, zf], 0.25, 0.55);
    b.beam([x, tipY, zb], [XC, apex, zb], 0.25, 0.4);
    b.beam([x, tipY, zf], [x, tipY, zb], 0.3, 0.4);
  }
  b.use(0x3b2f2b, KIND.paint, { night: 0.3 });
  b.beam([XC, apex + 0.05, zf + 0.1], [XC, apex + 0.05, zb], 0.45, 0.5); // the ridge
  b.use(0x3b2f2b, KIND.tile, { night: 0.3 });
  flat(b, [[XC - tipX, tipY, zb], [XC, apex, zb], [XC + tipX, tipY, zb]], [0, 0, -1]);
  if (!plain) {
    b.use(0xd8d3c8, KIND.paint, { night: 0.5 }); // the two horns on the front of the ridge, crossed
    for (const k of [-1, 1]) b.beam([XC - k * 0.6, apex - 0.1, zf + 0.15], [XC + k * 0.8, apex + 2.9, zf + 0.15], 0.14, 0.24);
  }
}

// The wings: a low roof of dark tiles on each, hipped at the far end, with a timber edge. [wall at the tower, far end, front, back].
function* roofs(t, L) {
  const { b } = t, y = L.eave, rise = 5.2, ov = 1.3;
  for (const [near, far, z0, z1] of [[-2697.3, -2746.3, 2245.7, 2221.3], [-2683.7, -2637.6, 2244.9, 2219.8]]) {
    const dir = Math.sign(far - near), ridge = (z0 + z1) / 2, half = (z0 - z1) / 2, slope = rise / half, low = y - ov * slope, top = y + rise;
    const end = far + dir * ov, hip = far - dir * half * 0.6, front = z0 + ov, back = z1 - ov;
    b.use(TILES, KIND.louver, { night: 0.35 });
    tiles(b, [[end, low, front], [near, low, front], [near, top, ridge], [hip, top, ridge]], [0, 1, 1]);
    tiles(b, [[near, low, back], [end, low, back], [hip, top, ridge], [near, top, ridge]], [0, 1, -1]);
    tiles(b, [[end, low, back], [end, low, front], [hip, top, ridge]], [dir, 0.6, 0]);
    b.use(TIMBER, KIND.paint, { night: 0.3 });
    for (const z of [front, back]) b.beam([end, low - 0.2, z], [near, low - 0.2, z], 0.5, 0.6);
    b.beam([end, low - 0.2, front], [end, low - 0.2, back], 0.5, 0.6);
    yield;
  }
}

// Boxes with canopies: at the flanks of the stair, stepping down with it, and along the front of the wings, lower towards the ends.
function* planters(t, L) {
  const { plain } = t;
  for (const k of [-1, 1]) {
    const list = plain ? [[5.8, 9.6, 2249.2, 2253.2, L.top + 0.8]] : [[5.8, 9.6, 2249.2, 2253.2, L.top + 0.8], [7.8, 11.6, 2254, 2258, L.top - 1.6], [9.9, 13.7, 2258.6, 2262.2, L.top - 3.6]];
    for (const [a, c, z0, z1, top] of list) planter(t, Math.min(XC + k * a, XC + k * c), Math.max(XC + k * a, XC + k * c), z0, z1, top, plain);
    yield;
    for (let i = 0; i < (plain ? 2 : 4); i++) {
      const a = 14 + i * 8.2, xa = XC + k * a, xc = XC + k * (a + 4.8), w = wallZ((xa + xc) / 2), ground = t.ground((xa + xc) / 2, w + 3);
      planter(t, Math.min(xa, xc), Math.max(xa, xc), w + 0.4, w + 3.4, ground + 3.1 - i * 0.28, plain);
    }
    yield;
  }
}

// ---------- everything ----------

export function* museum(t) {
  const L = levels(t), { b } = t;
  // The two murals on the long walls of the wings, in a dark frame, with a dark band of shade under the eaves above them.
  const ink = 0x35221a, y = L.top + 0.3, high = 4.1;
  nameOn(t, 'muralHistory', WINGS.west[0], WINGS.west[1], [-2720, 2235], y, 43.5, high, { s: 0.515, off: 0.16, color: ink });
  nameOn(t, 'muralCrafts', WINGS.east[0], WINGS.east[1], [-2660, 2235], y, 42.5, high, { s: 0.5, off: 0.16, color: ink });
  yield;
  // Under the murals the walls are plain, cream; above them dark.
  for (const [[x0, z0], [x1, z1]] of [WINGS.west, WINGS.east]) {
    b.use(CREAM, KIND.concrete, { night: 0.45 });
    flat(b, [[x0, t.ground(x0, z0) - 0.5, z0 + 0.1], [x1, t.ground(x1, z1) - 0.5, z1 + 0.1], [x1, y, z1 + 0.1], [x0, y, z0 + 0.1]], [0, 0, 1]);
    b.use(0x3a2a22, KIND.paint, { night: 0.3 });
    flat(b, [[x0, y + high + 0.1, z0 + 0.1], [x1, y + high + 0.1, z1 + 0.1], [x1, L.eave, z1 + 0.1], [x0, L.eave, z0 + 0.1]], [0, 0, 1]);
  }
  yield* planters(t, L);
  yield* stair(t, L);
  yield* porch(t, L);
  yield* roofs(t, L);
}
