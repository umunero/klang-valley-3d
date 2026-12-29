// Lot 10: the green house on the south-east corner of the crossing, with the glass tower behind its food houses, and the square
// before its corner with the box of screens.
// Looked up on 24 December 2026 in Google Street View of 2024 and in photos, see docs/handover/bukitbintang.md, chapter 5.
// All heights are H of that chapter, over the street: y = Y0 + H.

import { KIND } from '../../world/build.js';
import { DOWN, UP, back, flat, front, mix } from '../../world/fronts.js';
import { board, standing } from '../parts.js';
import { DARK, bar, cladding as clad, outside, round, screen } from './helpers.js';
import { PICTURES as AT_DOOR, lot10Door, lot10DoorNear } from './lot10door.js';

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {
  ...AT_DOOR,
  // Over the glass house before the west wall: blue letters with a golden GO.
  lot10Pay: { w: 340, h: 48, paint(g, w, h) {
    g.fillStyle = '#16181b';
    g.fillRect(0, 0, w, h);
    g.font = `700 ${h * 0.7}px sans-serif`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    const parts = [['PAY', '#3b8fe0'], ['GO', '#e8b64a'], ['PLUS', '#3b8fe0']];
    let x = (w - parts.reduce((sum, [text]) => sum + g.measureText(text).width, 0)) / 2;
    for (const [text, ink] of parts) {
      g.fillStyle = ink;
      g.fillText(text, x, h / 2);
      x += g.measureText(text).width;
    }
  } },
  // On the green frame at the end of the wide bridge from the station.
  lot10Welcome: { text: 'Welcome', ink: '#ffffff', back: '#0e6b45', w: 340, h: 44, weight: 700 },
  // White letters on the green wall, above the folded metal.
  lot10Isetan: { text: 'ISETAN', sub: 'The Japan Store', ink: '#ffffff', back: '#2f8a68', w: 340, h: 100, weight: 700 },
  // The glass front of the corner: 2 panes wide and 4 rows high. The two upper rows are dark glass with the sky in it, the two lower ones show a
  // warm shop behind them. The frames are thin and pale.
  lot10Glass: { w: 128, h: 256, paint(g, w, h) {
    const row = h / 4;
    for (let r = 0; r < 4; r++) {
      const y = r * row, fill = g.createLinearGradient(0, y, 0, y + row);
      (r > 1 ? ['#f0dcae', '#c9aa74'] : r ? ['#5d8aa3', '#34596f'] : ['#8fb4c8', '#5b8098']).forEach((color, i) => fill.addColorStop(i, color));
      g.fillStyle = fill;
      g.fillRect(0, y, w, row);
      if (r > 1) {
        // Rails with clothes, shelves and a row of lamps at the top of the shop.
        g.fillStyle = '#fff8e2';
        for (let i = 0; i < 4; i++) g.fillRect(w * (0.08 + i * 0.24), y + row * 0.06, w * 0.14, row * 0.04);
        for (let i = 0; i < 12; i++) {
          g.fillStyle = ['#8a5a4a', '#5f6f7d', '#e6dfd0', '#6b7466', '#c3a068', '#3f4a58'][(i * 5) % 6];
          g.fillRect(w * (0.07 + i * 0.075), y + row * (r > 2 ? 0.36 : 0.5), w * 0.05, row * (r > 2 ? 0.5 : 0.28));
        }
        g.fillStyle = 'rgba(70,50,30,0.55)';
        g.fillRect(0, y + row * (r > 2 ? 0.3 : 0.44), w, row * 0.025);
      } else {
        g.fillStyle = 'rgba(255,255,255,0.16)';
        g.beginPath();
        g.moveTo(w * 0.1, y + row);
        g.lineTo(w * 0.36, y);
        g.lineTo(w * 0.5, y);
        g.lineTo(w * 0.24, y + row);
        g.fill();
        g.beginPath();
        g.moveTo(w * 0.62, y + row);
        g.lineTo(w * 0.8, y);
        g.lineTo(w * 0.88, y);
        g.lineTo(w * 0.7, y + row);
        g.fill();
      }
    }
    g.fillStyle = '#d7dadd';
    for (const x of [0, w / 2 - 1.5, w - 3]) g.fillRect(x, 0, 3, h);
    for (let r = 1; r < 4; r++) g.fillRect(0, r * row - 1.5, w, 3);
  } },
};

// The ground of the game lies a little lower than H says, so H 0 is here.
const Y0 = 48.4;
const high = (h) => Y0 + h;
const INSIDE = [33, 1278];

// The north front, 7.3 m away from Pintu D, and the round corner, up to where the west side begins. In its middle the front is open: the bay before the
// door is in lot10door.js. The map has them up to 3.5 m further out: `corners` in shared/stations.js puts its house here. Measured in two photos of 2017,
// see chapter 13 of the handover.
export const TURN = [[30.21, 1211.3], [13.83, 1223.8], [9.16, 1227.36], [5.57, 1230.64], [2.61, 1234.5], [0.39, 1238.83], [-1.04, 1243.48], [-1.62, 1248.31], [-1.34, 1253.17], [-0.2, 1257.9]];
// The outline, from the south end of the steps to the north front.
export const LOT10 = [[30.9, 1341], [27.4, 1336.3], [19.7, 1321], [14.9, 1306], [14.6, 1301.9], ...[...TURN].reverse()];
// The north front and the corner, then the long west side with the folded metal and ISETAN.
const UPPER = [...TURN, [8.2, 1283]];
// The corner at the crossing (the round part that looks at the crossing) and the west side, in the order of UPPER. The corner begins beside the round
// glass tower at the end of the north front; that front itself is in lot10door.js, up to the green of the upper floors.
const START = TURN[3].map((v, k) => mix(v, TURN[4][k], 0.402)), CORNER = [START, ...UPPER.slice(4, 8)], WEST = UPPER.slice(7);
// The glass front of the corner and the canopy band over it, in H (2.2 at the corner): 8.8 and 9.2 m over the street. And where the green begins on the
// north front.
const GLASS_TOP = 11, BAND_TOP = 11.4, GREEN_FROM = 19.95;
// Where the name hangs.
const NAME = [[4.07, 1232.6], TURN[4], TURN[5], TURN[5].map((v, k) => mix(v, TURN[6][k], 0.46))];
// The same side further south: a tall field of windows with silver blinds.
const BLINDS = [[8.2, 1283], [14.6, 1301.9], [14.9, 1306]];
// The green and pink steps, seen from the walkways and the monorail.
const STEPS = [[14.9, 1306], [19.7, 1321], [27.4, 1336.3], [30.9, 1341]];

const GREEN = [0x2f8a68, 0x2c8564, 0x338f6c], STEP = [0x2a9055, 0x27884f, 0x2e965a], PINK = 0xd08a8c, RED = 0xc8333a, WHITE = 0xe6e7ea, FOLD = 0xc9ccd1;
const pick = (colors) => (n) => colors[n % colors.length];
const red = (to) => ({ to: high(to), color: RED, kind: KIND.paint, night: 0.5, lit: 0.1, out: 0.35 });
const paint = (to, color, out = 0.1, kind = KIND.panel, more = {}) => ({ to: high(to), color, kind, night: 0.45, out, ...more });

// Places along a line, every `step` metres from `first`, as [x, z, out x, out z], on the side that looks away from the house.
function spots(line, step, first = step / 2) {
  const s = outside(line, INSIDE, 0), out = [];
  let gone = 0, next = first;
  for (let i = 1; i < s.line.length; i++) {
    const w = front(s.line[i - 1], s.line[i]);
    for (; next < gone + w.long; next += step) { const [x, , z] = w.at(next - gone); out.push([x, z, s.outs[i - 1][0], s.outs[i - 1][2]]); }
    gone += w.long;
  }
  return out;
}

// The shop windows of the ground floor: two pictures, each also mirrored, so that no window is like its neighbours.
function windows(t, line, top) {
  const s = outside(line, INSIDE, 0).line;
  for (let i = 1; i < s.length; i++) {
    const w = front(s[i - 1], s[i]), n = Math.max(1, Math.round(w.long / 6.4));
    for (let k = 0; k < n; k++) {
      const a = (w.long * k) / n, c = (w.long * (k + 1)) / n, low = (at) => { const [x, , z] = w.at(at, 0, 0.13); return t.ground(x, z) + 0.45; };
      const [u0, v0, u1, v1, on] = t.part((i + k) % 2 ? 'window' : 'window2');
      t.signs.add([w.at(c, low(c), 0.13), w.at(a, low(a), 0.13), w.at(a, top, 0.13), w.at(c, top, 0.13)].map((p) => t.move(...p)), (i + (k >> 1)) % 2 ? [u1, v0, u0, v1, on] : [u0, v0, u1, v1, on]);
    }
  }
}

// Upright folds of white metal with a broken upper edge: their widths and heights go round in a pattern. shut: with a side at the end of the line.
function folds(t, line, y0, tops, widths, off, { k = 0, shut = false } = {}) {
  const { b, plain } = t, s = outside(line, INSIDE, 0), p = s.push(off), scale = plain ? 2.6 : 1;
  for (let i = 1; i < s.line.length; i++) {
    const [a, c] = [p[i - 1], p[i]], long = Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (let at = 0; at < long - 0.05; k++) {
      const w = Math.min(long - at, widths[k % widths.length] * scale), top = high(tops[k % tops.length]);
      const x0 = mix(a[0], c[0], at / long), z0 = mix(a[1], c[1], at / long), x1 = mix(a[0], c[0], (at + w) / long), z1 = mix(a[1], c[1], (at + w) / long);
      b.use(k % 2 ? WHITE : FOLD, KIND.ribs, { night: 0.5, lit: 0.04 });
      flat(b, [[x0, y0, z0], [x1, y0, z1], [x1, top, z1], [x0, top, z0]], s.outs[i - 1]);
      at += w;
    }
  }
  if (shut) {
    const [x, z] = s.line.at(-1), [u, v] = p.at(-1), top = high(tops[(k - 1) % tops.length]);
    flat(b, [[x, y0, z], [u, y0, v], [u, top, v], [x, top, z]], front(s.line.at(-2), s.line.at(-1)).along);
  }
  return k;
}

// Lot 10: high shop windows, folded white metal above them, and at the top the wide green band with two red lines.
function house(t) {
  const { b, plain } = t;
  // The ground floor, up to the north front. The names of the shops hang 0.16 in front of the wall, so the windows stay behind them.
  clad(t, [...LOT10.slice(0, -4), START], INSIDE, high(0.3), [{ to: high(6.7), color: 0x4a4b4c, kind: KIND.stone, night: 0.6 }], { off: 0.1 });
  windows(t, [...WEST, ...BLINDS.slice(1)], high(6.6));
  windows(t, STEPS, high(5.9));
  // The west side up to the blinds: a dark ledge, white metal with its broken edge, green with two red strips. The corner has none of that below its
  // canopy band: its glass front stands there. (A little light of its own keeps the ledge from mirroring the sky.)
  const ledge = paint(7.5, 0x3b3d41, 0.9, KIND.paint, { night: 0.5, lit: 0.03 });
  clad(t, WEST, INSIDE, high(6.7), [ledge, paint(BAND_TOP, GREEN[0])], { panel: 4.5 });
  // On the north front the green begins higher, over the panels of lot10door.js.
  clad(t, [START, ...UPPER.slice(4)], INSIDE, high(BAND_TOP), [paint(GREEN_FROM, GREEN[0])], { panel: 4.5 });
  clad(t, UPPER, INSIDE, high(GREEN_FROM), [paint(22.2, pick(GREEN)), red(23.2), paint(31.6, pick(GREEN)), red(32.6), paint(35.2, pick(GREEN))], { panel: 4.5 });
  // The metal starts 9.2 m over the street at the corner, above the canopy band, and 5 m over it at the west side.
  const tops = [19.8, 20.5, 20.1, 19.4, 20.3, 19.9], widths = [1.4, 0.9, 2.1, 1.1, 1.7, 1.0, 2.4];
  const k = folds(t, CORNER, high(BAND_TOP), tops, widths, 0.85, { shut: true });
  folds(t, WEST, high(7.5), tops, widths, 0.85, { k });
  // The screen and the name above the folded metal.
  screen(t, 'festive', [[-1.5, 1254.2], [0.8, 1260.7]], INSIDE, high(9), high(18.1), { out: 1.2, deep: 0.5, edge: 0.25, frame: DARK });
  screen(t, 'lot10Isetan', [[-0.4, 1255.6], [4, 1268.9]], INSIDE, high(25.4), high(29.6), { out: 1.5, deep: 0.3, edge: 0, frame: 0x2f8a68 });
  // The name in red, bent like the wall: 10 m long, over the round corner and nowhere else (a photo of 30 October 2021).
  screen(t, 'lot10', NAME, INSIDE, high(25.65), high(29.95), { out: 0.95, deep: 0.3, edge: 0, frame: 0x1b8a5d });
  // Further south: a field of windows with silver blinds under the green.
  clad(t, BLINDS, INSIDE, high(6.7), [
    ledge, paint(21.6, 0xaeb4bb, 0.15, KIND.louver, { night: 0.5, lit: 0.08 }), paint(22.2, pick(GREEN)), red(23.2), paint(31.6, pick(GREEN)), red(32.6), paint(35.2, pick(GREEN)),
  ], { panel: 4.5 });
  steps(t);
  // Bushes on the roof.
  b.use(0x3f7a35, KIND.cloth, { night: 0.2 });
  for (let i = 1; i < LOT10.length; i += plain ? 3 : 1) { const [p, q] = [LOT10[i - 1], LOT10[i]], w = front(p, q); if (w.long > 2) b.beam([p[0] + 2, high(35.3), p[1] + 1], [q[0] + 2, high(35.7), q[1] + 1], 1.6, 1.4); }
}

// The steps: below, an open walk with white columns; then the white edge of the first floor, a red strip, green steps with salmon pink
// bands, a dark terrace with plants, and the green band of the roof on round columns.
function steps(t) {
  const { b, plain } = t, sides = plain ? 5 : 9;
  clad(t, STEPS, INSIDE, high(0.3), [
    paint(6, 0x4a4b4c, 0.05, KIND.stone, { night: 0.6 }),
    paint(10.2, 0x2c343c, 0.1, KIND.glass, { night: 0.5, lit: 0.12 }),
    paint(11.2, WHITE, 1.0, KIND.paint, { night: 0.5, lit: 0.04 }),
    red(12.3), { ...paint(15.4, pick(STEP), 0.5), night: 0.4 }, paint(17.2, PINK, 0.5, KIND.paint),
    paint(19.6, pick(STEP), 0.45), paint(21.2, PINK, 0.45, KIND.paint),
    paint(33.3, 0x25405a, 0.1, KIND.glass, { night: 0.4, lit: 0.08 }),
    paint(33.5, 0xc9c7c1, 2.0, KIND.paint, { night: 0.4 }), paint(35.5, 0x3f9a78, 2.0, KIND.panel, { night: 0.4 }),
  ], { panel: 4.5 });
  // White round columns under the first floor, and green ones under the band of the roof.
  for (const [x, z, nx, nz] of spots(STEPS, 9, 3)) {
    const cx = x + nx * 1.4, cz = z + nz * 1.4, g = t.ground(cx, cz);
    b.use(WHITE, KIND.paint, { night: 0.5 }).tube([cx, g - 0.2, cz], [cx, high(10.2), cz], 0.3, 0.3, sides, false); // its ends are in the ground and under the floor
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) t.wall(cx + ax * 0.3, cz + az * 0.3, cx + bx * 0.3, cz + bz * 0.3, g - 0.5, g + 3.2);
    b.use(0x2f9a66, KIND.paint, { night: 0.45 }).tube([x + nx * 1.1, high(21.2), z + nz * 1.1], [x + nx * 1.1, high(33.3), z + nz * 1.1], 0.34, 0.34, sides, false);
  }
  if (plain) return;
  // Plants on the top of the second step, and hanging from the band of the roof.
  b.use(0x3f7a35, KIND.cloth, { night: 0.25 });
  for (const [x, z, nx, nz] of spots(STEPS, 2.6, 1)) {
    b.beam([x + nx * 0.8, high(21.4), z + nz * 0.8], [x + nx * 0.8 + nz * 1.8, high(21.6), z + nz * 0.8 - nx * 1.8], 0.7, 0.8);
    b.beam([x + nx * 1.6, high(32.7), z + nz * 1.6], [x + nx * 1.6 + nz * 1.2, high(32.9), z + nz * 1.6 - nx * 1.2], 0.6, 0.9);
  }
}

// The part of Lot 10 behind the food houses: the round glass tower, 33.6 m of blue glass in rows, a band round its roof.
const ANNEX = [[30.9, 1341], [31, 1345.3], [34.4, 1357.6], [39.5, 1365.6], [49.9, 1370.1], [58.4, 1371.3], [64.5, 1369.9]];
// [to, colour]: strong blue rows 1.7 to 1.8 m high and pale rows of 2.1 to 2.4 m in turn; the lower floors look nearly black.
const ROWS = [[9.6, 0x14344c], [11, 0x12324a], [14.5, 0x15384f], [16.4, 0x3f7fc0], [18.6, 0x9cc3d6], [20.4, 0x3f7fc0], [22.8, 0x9cc3d6], [24.6, 0x3f7fc0], [27, 0x9cc3d6], [28.7, 0x3f7fc0], [31, 0x9cc3d6], [32.9, 0x3f7fc0], [33.6, 0x9cc3d6]];
function annex(t) {
  const rows = t.plain ? ROWS.filter((_, i) => i % 2 || i === ROWS.length - 1) : ROWS;
  clad(t, t.plain ? ANNEX : round(ANNEX, 1), [45, 1352], high(0), [
    paint(1.4, 0x2a6a4a, 0.1, KIND.tile), paint(5.4, 0x8a6a4a, 0.05, KIND.glass, { night: 0.45, lit: 0.1 }), paint(7.9, 0x8d9298, 0.1, KIND.louver),
    ...rows.map(([to, color]) => paint(to, color, 0, KIND.glass, { night: 0.35, lit: 0.06 })),
    paint(33.8, 0xc9c7c1, 0.7, KIND.paint, { night: 0.4 }), paint(35.6, 0x3f9a78, 0.7, KIND.panel, { night: 0.4 }),
  ], { panel: 1.6 });
}

// The corner at the crossing, as everybody knows it until June 2026 (chapters 5.3 and 5.4 of the handover): a glass front of four rows of panes, 9 m
// high, a white square column at its north end, a wide flat canopy band of dark grey over it, and above that the white folded metal and the green with
// the red strips. The real corner is being rebuilt (hoarding, then white cloth and cream panels), so it looks different now. The owner chose the old
// look on 25 December 2026.
function corner(t) {
  const { b, plain } = t, s = outside(CORNER, INSIDE, 0), glass = s.push(0.2), edge = s.push(2.5), wall = s.push(0), top = high(GLASS_TOP), roof = high(BAND_TOP);
  const low = ([x, z]) => t.ground(x, z) - 0.3;
  // The glass: one picture for each piece of wall, with 2 panes in it. The first corner of the picture is the one at the left of the reader.
  const [u0, v0, u1, v1, on] = t.part('lot10Glass');
  for (let i = 1; i < glass.length; i++) {
    const [a, c] = [glass[i - 1], glass[i]];
    t.signs.add([[c[0], low(c) + 0.4, c[1]], [a[0], low(a) + 0.4, a[1]], [a[0], top, a[1]], [c[0], top, c[1]]].map((p) => t.move(...p)), i % 2 ? [u0, v0, u1, v1, on] : [u1, v0, u0, v1, on]);
    t.wall(a[0], a[1], c[0], c[1], low(a) - 0.2, low(a) + 3.2);
  }
  // The canopy band: dark grey, 0.4 m thick, from the wall to 2.5 m out. No line of light under it: that belongs to the new cream frame. The glass stands on the line of the wall, or it
  // would take away the place that people have between Lot 10 and Pintu D.
  b.use(0x4b4e53, KIND.paint, { night: 0.5, lit: 0.03 });
  const flatAt = (y, a, c, d, e, to) => flat(b, [[a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [e[0], y, e[1]]], to);
  for (let i = 1; i < glass.length; i++) {
    flatAt(roof, wall[i - 1], wall[i], edge[i], edge[i - 1], UP);
    flatAt(top, wall[i - 1], wall[i], edge[i], edge[i - 1], DOWN);
    flat(b, [[edge[i - 1][0], top, edge[i - 1][1]], [edge[i][0], top, edge[i][1]], [edge[i][0], roof, edge[i][1]], [edge[i - 1][0], roof, edge[i - 1][1]]], s.outs[i - 1]);
  }
  for (const [i, k] of [[0, -1], [glass.length - 1, 1]]) {
    const f = front(s.line[Math.max(0, i - 1)], s.line[Math.min(s.line.length - 1, i + 1)]);
    flat(b, [[wall[i][0], top, wall[i][1]], [edge[i][0], top, edge[i][1]], [edge[i][0], roof, edge[i][1]], [wall[i][0], roof, wall[i][1]]], [f.along[0] * k, 0, f.along[2] * k]);
  }
  // Posts of pale steel where the pieces meet (not on weak devices), and the white square column at the north end of the glass.
  if (!plain) {
    b.use(0xd5d8db, KIND.steel, { night: 0.5 });
    for (let i = 1; i < glass.length - 1; i++) b.beam([glass[i][0], low(glass[i]), glass[i][1]], [glass[i][0], top, glass[i][1]], 0.16, 0.16);
  }
  const north = glass[0][1] < glass.at(-1)[1] ? 0 : glass.length - 1, next = glass[north ? north - 1 : 1], [cx, cz] = glass[north];
  standing(t, cx, low(glass[north]), cz, Math.atan2(next[1] - cz, next[0] - cx), (o) => {
    o.b.use(0xeeeeec, KIND.paint, { night: 0.55, lit: 0.05 }).box(-0.5, 0.5, 0, roof - low(glass[north]), -0.5, 0.5);
    o.wall(-0.5, -0.5, 0.5, -0.5, -0.5, 3.4);
    o.wall(0.5, -0.5, 0.5, 0.5, -0.5, 3.4);
    o.wall(0.5, 0.5, -0.5, 0.5, -0.5, 3.4);
    o.wall(-0.5, 0.5, -0.5, -0.5, -0.5, 3.4);
  });
}

// The glass house before the west wall (chapter 5.7 of the handover): a white frame, a flat glass roof in a steel grid, and on the street side a dark
// frame with seven screens and the name PAYGOPLUS. At its south end a grey block with a flat black roof. The front and the heights are measured; how
// deep it is, is a guess (3 m, clear of the columns of Lot 10).
export const GLASS_HOUSE = [[11.5, 1313.5], [17.9, 1334.5], [18.5, 1336.1]];
const DEEP = 3, ROOF = 5.7;
// The screens as [from z, to z]: three, then four.
const SCREENS_Z = [[1313.6, 1315.6], [1315.65, 1317.65], [1317.7, 1319.7], [1320.8, 1322.55], [1322.6, 1324.35], [1324.4, 1326.15], [1326.2, 1328]];
const ADVERTS = ['festive', 'drink', 'bloom', 'malaysia', 'rent', 'durian', 'fashion'];
function glassHouse(t) {
  const { b, plain } = t, [p, q, r] = GLASS_HOUSE;
  // along: metres from the north end. out: towards the street (under 0: towards Lot 10).
  const side = (a, c) => { const w = front(a, c), k = w.out[0] < 0 ? 1 : -1; return { long: w.long, out: [k * w.out[0], 0, k * w.out[2]], at: (s, y, o = 0) => w.at(s, y, k * o) }; };
  const house = side(p, q), block = side(q, r), L = house.long, z = (pz) => ((pz - p[1]) / (q[1] - p[1])) * L, top = high(ROOF);
  const low = (s, o) => { const [x, , pz] = house.at(s, 0, o); return t.ground(x, pz); };
  const posts = plain ? 3 : 6, quad = (w, s0, s1, y0, y1, o) => [w.at(s0, y0, o), w.at(s1, y0, o), w.at(s1, y1, o), w.at(s0, y1, o)];
  // The white frame: posts and a beam round the top.
  b.use(0xe9ebec, KIND.paint, { night: 0.55, lit: 0.04 });
  // Weak devices have the posts at the street side only.
  for (const o of [0, -DEEP]) {
    if (o === 0 || !plain) for (let i = 0; i <= posts; i++) { const s = (L * i) / posts; bar(b, house.at(s, low(s, o) - 0.1, o), house.at(s, top, o), 0.14); }
    bar(b, house.at(0, top, o), house.at(L, top, o), 0.16, 0.2);
  }
  for (const s of [0, L]) bar(b, house.at(s, top, 0), house.at(s, top, -DEEP), 0.16, 0.2);
  // The steel grid of the roof, and the glass in it.
  b.use(0x8d959a, KIND.steel, { night: 0.45 });
  for (let i = 1; i < posts && !plain; i++) { const s = (L * i) / posts; bar(b, house.at(s, top, 0), house.at(s, top, -DEEP), 0.07); }
  if (!plain) bar(b, house.at(0, top, -DEEP / 2), house.at(L, top, -DEEP / 2), 0.07);
  // In the solid mesh: a mesh of its own for the glass would be one more draw call of the street.
  b.use(0x9cc0c6, KIND.glass, { night: 0.6, lit: 0.18 });
  flat(b, [house.at(0, top, 0), house.at(L, top, 0), house.at(L, top, -DEEP), house.at(0, top, -DEEP)], UP);
  flat(b, [house.at(0, low(0, 0), 0), house.at(L, low(L, 0), 0), house.at(L, high(3), 0), house.at(0, high(3), 0)], house.out);
  flat(b, [house.at(0, low(0, -DEEP), -DEEP), house.at(L, low(L, -DEEP), -DEEP), house.at(L, top, -DEEP), house.at(0, top, -DEEP)], back(house.out));
  flat(b, [house.at(0, low(0, 0), 0), house.at(0, low(0, -DEEP), -DEEP), house.at(0, top, -DEEP), house.at(0, top, 0)], [-house.out[2], 0, house.out[0]]);
  // The dark frame of the screens, seen from both sides, and the screens in it.
  b.use(DARK, KIND.paint, { night: 0.4 });
  const frame = quad(house, 0, L, high(3), top - 0.05, 0.02);
  flat(b, frame, house.out);
  flat(b, frame, back(house.out));
  SCREENS_Z.forEach(([from, to], i) => board(t, ADVERTS[i], quad(house, z(from), z(to), high(3.2), high(4.8), 0.05)));
  board(t, 'lot10Pay', quad(house, z(1328.2), z(1334.4), high(4.9), high(5.6), 0.05));
  // The grey block with its flat black roof.
  const roof = high(4.6), [gx, , gz] = block.at(block.long / 2, 0, 0), foot = t.ground(gx, gz) - 0.1;
  b.use(0x8f9294, KIND.concrete, { night: 0.45 });
  flat(b, quad(block, 0, block.long, foot, roof, 0), block.out);
  flat(b, quad(block, 0, block.long, foot, roof, -DEEP), back(block.out));
  flat(b, [block.at(block.long, foot, 0), block.at(block.long, foot, -DEEP), block.at(block.long, roof, -DEEP), block.at(block.long, roof, 0)], [block.out[2], 0, -block.out[0]]);
  b.use(0x1c1d1f, KIND.paint, { night: 0.3 });
  flat(b, [block.at(0, roof, 0), block.at(block.long, roof, 0), block.at(block.long, roof, -DEEP), block.at(0, roof, -DEEP)], UP);
  // Nobody walks through it.
  for (const [w, from, to] of [[house, 0, L], [block, 0, block.long]]) {
    for (const o of [0, -DEEP]) { const [x0, , z0] = w.at(from, 0, o), [x1, , z1] = w.at(to, 0, o); t.wall(x0, z0, x1, z1, low(0, 0) - 1, low(0, 0) + 3.2); }
  }
  for (const [w, s] of [[house, 0], [block, block.long]]) { const [x0, , z0] = w.at(s, 0, 0), [x1, , z1] = w.at(s, 0, -DEEP); t.wall(x0, z0, x1, z1, low(0, 0) - 1, low(0, 0) + 3.2); }
}

export function lot10(t) {
  // Seen from across the street too, so it is with the houses.
  glassHouse(t);
  house(t);
  lot10Door(t);
  corner(t);
  annex(t);
}

// ---------- the ground before the south half ----------

// The wavy canopies before the food houses: cream, on round grey columns, one bow for each column. [x, z] of the columns, which in
// reality stand 2 m further east: the footpath of the map runs where they are, so they stand beside it and the roof covers it.
export const WAVES = [[12.9, 1349.8], [13.2, 1355.1], [14.3, 1360], [16.5, 1365.6], [18, 1370.7], [18.7, 1375.2], [21.5, 1379.9], [24.7, 1384.7]];
// Dark glass screens beside the columns, and the foot of the big grey roof at the corner of Jalan Walter Grenier.
const SCREENS = [[[17.1, 1371.2], [19, 1375.3]], [[19.4, 1375.7], [21.2, 1379.9]]];
export const ROYAL = [[17, 1347.9], [17.3, 1353.7], [18.5, 1363]];
export const CORNER_FOOT = [27, 1386.4];

function waves(t) {
  const { b, plain } = t, sides = WAVES.slice(1).map((q, i) => front(WAVES[i], q));
  const bow = (u) => 2.75 + 0.7 * Math.cos(Math.PI * u) ** 2; // 3.45 m over a column, 2.75 m between two
  for (const w of sides) {
    const n = plain ? 2 : 4, base = (u) => { const [x, , z] = w.at(w.long * u, 0, 0); return t.ground(x, z); };
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1) / n, y0 = base(u0), y1 = base(u1), h0 = y0 + bow(u0), h1 = y1 + bow(u1), at = (u, y, o) => w.at(w.long * u, y, o);
      b.use(0xcfc7b4, KIND.paint, { night: 0.4 });
      flat(b, [at(u0, h0 + 0.12, -2.5), at(u1, h1 + 0.12, -2.5), at(u1, h1 + 0.12, 4), at(u0, h0 + 0.12, 4)], UP);
      b.use(0xd9d1be, KIND.ribs, { night: 0.45 });
      flat(b, [at(u0, h0, -2.5), at(u1, h1, -2.5), at(u1, h1, 4), at(u0, h0, 4)], DOWN);
      b.use(0xb9b19e, KIND.paint, { night: 0.4 });
      flat(b, [at(u0, h0, -2.5), at(u1, h1, -2.5), at(u1, h1 + 0.12, -2.5), at(u0, h0 + 0.12, -2.5)], back(w.out));
    }
  }
  for (const [x, z] of WAVES) {
    const g = t.ground(x, z);
    b.use(0x6f6e6a, KIND.concrete, { night: 0.4 }).tube([x, g - 0.2, z], [x, g + 3.5, z], 0.22, 0.2, plain ? 5 : 8);
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) t.wall(x + ax * 0.22, z + az * 0.22, x + bx * 0.22, z + bz * 0.22, g - 0.4, g + 3.4);
  }
  for (const [p, q] of SCREENS) {
    const w = front(p, q), y = t.ground(...p);
    b.use(0x1c2a35, KIND.glass, { night: 0.4, lit: 0.04 });
    const four = [w.at(0, y + 0.3, 0), w.at(w.long, y + 0.3, 0), w.at(w.long, y + 2.5, 0), w.at(0, y + 2.5, 0)];
    flat(b, four, w.out);
    flat(b, four, back(w.out));
    t.wall(...p, ...q, y - 0.4, y + 2.6);
  }
}

// A royal palm: a pale trunk and a crown of long leaves.
function palm(t, x, z, tall) {
  const { b, plain } = t, g = t.ground(x, z), top = [x + 0.3, g + tall, z];
  b.use(0x9a8f7a, KIND.concrete, { night: 0.3 }).tube([x, g - 0.2, z], top, 0.3, 0.17, plain ? 5 : 7);
  b.use(0x3f7d34, KIND.cloth, { night: 0.25 });
  for (let i = 0, n = plain ? 5 : 8; i < n; i++) {
    const a = (i / n) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), [cx, cy, cz] = top;
    const leaf = [[cx, cy, cz], [cx + dx * 1.7 - dz * 0.45, cy + 0.4, cz + dz * 1.7 + dx * 0.45], [cx + dx * 3.5, cy - 1.1, cz + dz * 3.5], [cx + dx * 1.7 + dz * 0.45, cy + 0.4, cz + dz * 1.7 - dx * 0.45]];
    flat(b, leaf, UP);
    flat(b, leaf, DOWN);
  }
  t.wall(x - 0.3, z - 0.3, x + 0.3, z - 0.3, g - 0.4, g + 3);
  t.wall(x + 0.3, z - 0.3, x + 0.3, z + 0.3, g - 0.4, g + 3);
  t.wall(x + 0.3, z + 0.3, x - 0.3, z + 0.3, g - 0.4, g + 3);
  t.wall(x - 0.3, z + 0.3, x - 0.3, z - 0.3, g - 0.4, g + 3);
}

// The big flat roof of grey steel on one column with branches. It reaches over Jalan Walter Grenier.
function bigRoof(t) {
  const [x, z] = CORNER_FOOT;
  standing(t, x, t.ground(x, z), z, 0.3, (o) => {
    const { b, plain } = o, high = 4.7;
    b.use(0x7d848a, KIND.steel, { night: 0.45 }).tube([0, -0.2, 0], [0, high - 0.3, 0], 0.3, 0.22, plain ? 5 : 8, false);
    b.use(0x8d959a, KIND.steel, { night: 0.45 }).box(-5.5, 8, high - 0.3, high, -5.5, 6, 'xXyYzZ');
    for (const [a, r] of plain ? [[-4.5, -4.5], [6.5, 5]] : [[-4.5, -4.5], [-4.5, 4.5], [6.5, -4.5], [6.5, 5], [1, -5], [1, 5.5]]) b.beam([0, high - 0.9, 0], [a, high - 0.3, r], 0.16, 0.16);
    o.wall(-0.3, -0.3, 0.3, -0.3, -0.4, 3);
    o.wall(0.3, -0.3, 0.3, 0.3, -0.4, 3);
    o.wall(0.3, 0.3, -0.3, 0.3, -0.4, 3);
    o.wall(-0.3, 0.3, -0.3, -0.3, -0.4, 3);
  });
}

// A kiosk of the police with dark blue boards, and a sign post with a red slanted cap.
function kiosk(t) {
  standing(t, 25.35, t.ground(25.35, 1382.35), 1382.35, 0.45, (o) => {
    const { b } = o;
    b.use(0x1e3a5f, KIND.paint, { night: 0.4 }).box(-1.4, 1.4, 0, 2.5, -0.7, 0.7, 'xXzZ');
    b.use(0xe9ecee, KIND.paint, { night: 0.5 }).box(-1.5, 1.5, 2.5, 2.7, -0.8, 0.8).box(-1.45, -1.35, 0, 2.5, -0.75, -0.65).box(1.35, 1.45, 0, 2.5, 0.65, 0.75);
    o.wall(-1.5, -0.8, 1.5, -0.8, -0.4, 2.7);
    o.wall(1.5, -0.8, 1.5, 0.8, -0.4, 2.7);
    o.wall(1.5, 0.8, -1.5, 0.8, -0.4, 2.7);
    o.wall(-1.5, 0.8, -1.5, -0.8, -0.4, 2.7);
  });
}
export const POSTS = [[11.1, 1345.6, -0.35], [21.6, 1382.5, -0.45]];
function posts(t) {
  for (const [x, z, turn] of POSTS) {
    standing(t, x, t.ground(x, z), z, turn, (o) => {
      const { b } = o;
      b.use(0x3d4247, KIND.paint, { night: 0.4 }).box(-0.05, 0.05, 0, 3, -0.45, 0.45);
      b.use(0xc8333a, KIND.paint, { night: 0.5 }).beam([0, 2.92, -0.5], [0, 3.22, 0.5], 0.14, 0.1);
      o.wall(-0.1, -0.45, 0.1, -0.45, -0.4, 2.5);
      o.wall(0.1, -0.45, 0.1, 0.45, -0.4, 2.5);
      o.wall(0.1, 0.45, -0.1, 0.45, -0.4, 2.5);
      o.wall(-0.1, 0.45, -0.1, -0.45, -0.4, 2.5);
    });
  }
}

// What stands before the door across from Pintu D, and on the pavement before the food houses and the glass tower.
export function* lot10Near(t) {
  yield* lot10DoorNear(t);
  waves(t);
  yield;
  for (const [x, z] of ROYAL.slice(0, t.plain ? 1 : 3)) palm(t, x, z, 9.5);
  yield;
  bigRoof(t);
  if (t.plain) return;
  kiosk(t);
  posts(t);
}

// The cube with screens on its sides. It stands on one edge in a round piece of grass.
export function cube(t, x, z) {
  standing(t, x, t.ground(x, z), z, 2.55, (o) => {
    const { b, plain } = o, n = plain ? 8 : 20, r = 3.4, tilt = 0.3, c = Math.cos(tilt), s = Math.sin(tilt), a = 2.1;
    const ring = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r]);
    b.use(0x3f7d2e, KIND.cloth, { night: 0.5 });
    flat(b, ring.map(([u, v]) => [u, 0.3, v]), UP);
    b.use(0xb9b4a9, KIND.stone, { night: 0.5 });
    ring.forEach(([u, v], i) => { const [p, q] = ring[(i + 1) % n]; flat(b, [[u, -0.3, v], [p, -0.3, q], [p, 0.3, q], [u, 0.3, v]], [u + p, 0, v + q]); });
    // p(i, j, k): a corner of the cube, from -1 to 1.
    const p = (i, j, k) => { const u = i * a, h = j * a; return [u * c - h * s, 0.45 + a * (c + s) + u * s + h * c, k * a]; };
    const sides = [[[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]], [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]];
    for (const [[i, j, k], corners] of sides) {
      b.use(DARK, KIND.paint, { night: 0.4 });
      flat(b, corners.map((q) => p(...q)), [i * c - j * s, i * s + j * c, k]);
      if (!j) board(o, 'cube', corners.map((q) => { const [u, h, v] = p(...q.map((v2, m) => ([i, j, k][m] ? v2 * 1.012 : v2 * 0.94))); return [u, h, v]; }));
    }
    for (let i = 0; i < 8; i++) { const [u, v] = [Math.cos((i / 8) * 6.2832) * r, Math.sin((i / 8) * 6.2832) * r], [p2, q] = [Math.cos(((i + 1) / 8) * 6.2832) * r, Math.sin(((i + 1) / 8) * 6.2832) * r]; o.wall(u, v, p2, q, -1, 5); }
  });
}
