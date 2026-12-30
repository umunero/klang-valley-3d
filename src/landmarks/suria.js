// Suria KLCC, the mall in front of the twin towers, seen from the park: two long fronts of cream stone,
// and between them a block of glass with three bays under a sign with a purple wheel. The city draws the
// rest of the mall. This stands just in front of its walls. Heights and colours were read off photos.

import { KIND } from '../world/build.js';
import { DOWN, UP, back, flat, front, mix, slab } from '../world/fronts.js';

// Own surfaces, see paint below.
const CREAM = 20, PANES = 21, SHOPS = 22;

const COL = {
  stone: 0xd5ccb9, ledge: 0xe1dacb, metal: 0xdfe2df, steel: 0xaab0b2, white: 0xeceeec, glass: 0x5c9a92, fin: 0x9ba1a6, purple: 0x5b3f9c, letter: 0xf2f2ee, side: 0xc6cbc8,
};

const ORIGIN = [96, 94]; // as in shared/landmarks.js
const P = ([x, z]) => [x - ORIGIN[0], z - ORIGIN[1]];
const [EAST, NORTH, WEST, SOUTH] = [[173.9, 80.6], [116.5, 76.9], [75.9, 110.0], [73.2, 164.6]].map(P); // the corners on the map
const RIGHT = front(EAST, NORTH), CENTRE = front(NORTH, WEST), LEFT = front(WEST, SOUTH);

const FIRST = 5.7, TOP = 30.2; // heights: above the shops, and of the roof
const MID = CENTRE.long / 2, HALF = 13.5; // the glass block
const BLOCK = { low: 6.2, floors: 6.7, high: 21.4, roof: 25.4, out: 8.7 };

// ---------- the long fronts ----------

function wing(b, w, bays, last, all) {
  const bay = w.long / bays, n = bays * 6; // on the surface every bay is 6 wide
  const strip = (o, y0, y1) => flat(b, [w.at(0, y0, o), w.at(w.long, y0, o), w.at(w.long, y1, o), w.at(0, y1, o)], w.out, [[0, y0], [n, y0], [n, y1], [0, y1]]);
  b.use(COL.glass, SHOPS);
  strip(0.3, -3, FIRST);
  b.use(COL.stone, CREAM, { night: 0.3 });
  strip(1.3, FIRST, 22);
  strip(0.8, 22, TOP);
  // the end of the front, where the city goes on
  const s = last ? w.long : 0, to = last ? w.along : back(w.along);
  flat(b, [w.at(s, -3, 0), w.at(s, -3, 1.3), w.at(s, 22, 1.3), w.at(s, 22, 0)], to, [[-9, -3], [-7.7, -3], [-7.7, 22], [-9, 22]]);
  flat(b, [w.at(s, 22, 0), w.at(s, 22, 0.8), w.at(s, TOP, 0.8), w.at(s, TOP, 0)], to, [[-9, 22], [-8.2, 22], [-8.2, TOP], [-9, TOP]]);

  b.use(COL.ledge, KIND.stone, { night: 0.3 });
  slab(b, w, 0, w.long, 6.3, 6.7, 1.3, 1.7);
  slab(b, w, 0, w.long, 20, 20.8, 1.3, 2.4);
  slab(b, w, 0, w.long, TOP - 0.7, TOP, -2.5, 1.3);
  flat(b, [w.at(0, 22, 0.8), w.at(w.long, 22, 0.8), w.at(w.long, 22, 1.3), w.at(0, 22, 1.3)], UP);
  if (!all) return;
  b.use(COL.ledge, KIND.panel, { night: 0.8 });
  flat(b, [w.at(0, FIRST, 0.3), w.at(w.long, FIRST, 0.3), w.at(w.long, FIRST, 1.3), w.at(0, FIRST, 1.3)], DOWN);

  // white blades that keep the sun off the windows
  b.use(COL.metal, KIND.paint, { night: 0.25 });
  for (let i = 0; i < bays; i++) {
    const m = (i + 0.5) * bay;
    slab(b, w, m - 1.85, m + 1.85, 10.75, 10.9, 1.3, 2.1);
    slab(b, w, m - 2.6, m + 2.6, 19.3, 19.45, 1.3, 2.05);
  }
  // pairs of columns, and a roof over the pavement
  b.use(COL.ledge, KIND.concrete, { night: 0.5 });
  for (let i = 0; i <= bays; i++) for (const side of [-0.45, 0.45]) b.beam(w.at(i * bay + side, -2, 1.05), w.at(i * bay + side, FIRST, 1.05), 0.42);
  b.use(COL.steel, KIND.steel, { night: 0.5 });
  const c = [[1.3, 4.5], [4.4, 5.05]], edge = c.map(([o, y]) => [w.at(1, y, o), w.at(w.long - 1, y, o)]);
  flat(b, [edge[0][0], edge[0][1], edge[1][1], edge[1][0]], UP);
  flat(b, [edge[0][0], edge[0][1], edge[1][1], edge[1][0]], DOWN);
  slab(b, w, 1, w.long - 1, 4.95, 5.15, 4.35, 4.45);
}

// ---------- the glass block ----------

function glass(b, all) {
  const w = CENTRE, { low, floors, high, roof, out } = BLOCK, a = MID - HALF, z = MID + HALF;
  const plain = (s0, s1, y0, y1) => flat(b, [w.at(s0, y0, 1.3), w.at(s1, y0, 1.3), w.at(s1, y1, 1.3), w.at(s0, y1, 1.3)], w.out, [[s0 - 900, y0], [s1 - 900, y0], [s1 - 900, y1], [s0 - 900, y1]]);
  b.use(COL.stone, CREAM, { night: 0.35 });
  plain(0, a, -3, TOP);
  plain(z, w.long, -3, TOP);
  plain(a, z, roof, TOP);
  b.use(COL.ledge, KIND.stone, { night: 0.3 });
  slab(b, w, 0, w.long, TOP - 0.7, TOP, -2.5, 1.8);
  slab(b, w, 0, a, 21.4, 22, 1.3, 1.9);
  slab(b, w, z, w.long, 21.4, 22, 1.3, 1.9);

  // the entrance below, set back between tall columns
  b.use(COL.glass, SHOPS, { night: 0.3 });
  flat(b, [w.at(a, -3, 1.4), w.at(z, -3, 1.4), w.at(z, low, 1.4), w.at(a, low, 1.4)], w.out, [[0, -3], [27, -3], [27, low], [0, low]]);
  b.use(COL.white, KIND.panel, { night: 0.9 });
  flat(b, [w.at(a, low, 1.3), w.at(z, low, 1.3), w.at(z, low, out), w.at(a, low, out)], DOWN);

  b.use(COL.glass, PANES);
  const panes = (o, y0, y1, v) => flat(b, [w.at(a, y0, o), w.at(z, y0, o), w.at(z, y1, o), w.at(a, y1, o)], w.out, [[0, v], [27, v], [27, v + y1 - y0], [0, v + y1 - y0]]);
  panes(out, floors, high, 0);
  panes(out - 1, high, roof, 30);
  for (const [s, to] of [[a, back(w.along)], [z, w.along]]) {
    b.use(COL.side, KIND.panel, { night: 0.35 });
    flat(b, [w.at(s, low, 1.3), w.at(s, low, out), w.at(s, high, out), w.at(s, roof, out - 1), w.at(s, roof, 1.3)], to);
    if (!all) continue;
    b.use(COL.glass, PANES);
    const e = s + (s === a ? -0.06 : 0.06);
    flat(b, [w.at(e, floors, 3.6), w.at(e, floors, 6.6), w.at(e, high, 6.6), w.at(e, high, 3.6)], to, [[0, 0], [3, 0], [3, high - floors], [0, high - floors]]);
  }
  b.use(COL.white, KIND.panel, { night: 0.45 });
  slab(b, w, a - 0.6, z + 0.6, low, floors, out - 0.1, out + 1.4);
  for (let i = 0; i < 3; i++) {
    slab(b, w, a + i * 9 + 0.5, a + i * 9 + 8.5, high, high + 0.4, out - 1, out + 1.8);
    slab(b, w, a + i * 9 + 0.35, a + i * 9 + 8.65, roof, roof + 0.75, 4.5, out + 2.2);
  }
  flat(b, [w.at(a, roof + 0.4, 1.3), w.at(z, roof + 0.4, 1.3), w.at(z, roof + 0.4, out - 1), w.at(a, roof + 0.4, out - 1)], UP);
  b.use(COL.steel, KIND.steel, { night: 0.4 });
  for (let i = 0; i < 4; i++) b.tube(w.at(a + i * 9, -2, out + 0.6), w.at(a + i * 9, roof + 1.7, out + 0.6), 0.6, 0.6, all ? 14 : 6);
  sign(b, w, all);
}

// Grey fins, a wheel of curved blades and the name.
function sign(b, w, all) {
  const y0 = BLOCK.roof + 0.7;
  b.use(COL.fin, KIND.steel, { night: 0.3 });
  if (!all) {
    slab(b, w, MID - 6.4, MID + 6.4, y0, y0 + 9.4, 8.6, 9.5);
    return;
  }
  // The fins stand on a beam above the name, so the letters stay easy to read.
  for (let i = 0; i < 11; i++) slab(b, w, MID - 6.3 + i * 1.22, MID - 5.8 + i * 1.22, y0 + 2.6, y0 + 9.8 - i * 0.13, 8.6, 9.5);
  slab(b, w, MID - 6.5, MID + 6.6, y0 + 2.35, y0 + 2.6, 8.6, 9.5);
  for (const s of [MID - 6.5, MID + 6.35]) slab(b, w, s, s + 0.25, y0, y0 + 2.35, 8.6, 9.5);

  // x and y count in metres from the middle of the wheel, x to the right for people in the park
  const at = (x, y, o) => w.at(MID - x, y0 + 6 + y, o);
  wheel(b, (x, y) => at(x, y, 9.65), w.out);
  b.use(COL.letter, KIND.paint, { night: 1 });
  write(b, 'SURIA KLCC', 0.27, (x, y) => at(x, y - 5.4, 10.2));
}

// The wheel of twelve curved blades, 3.5 m from its middle to its tips (times `size`). at(x, y) gives the place of a point of it,
// x to the right and y up for people who look at it. to: where its face looks. The same wheel is on the entrance from Jalan Ampang.
export function wheel(b, at, to, size = 1) {
  b.use(COL.purple, KIND.paint, { night: 1 });
  const blades = 12, parts = 4;
  for (let i = 0; i < blades; i++) {
    const side = (q, k) => {
      const r = mix(0.95, 3.5, q) * size, turn = (i / blades) * Math.PI * 2 - 1.2 * q + k * mix(0.2, 0.025, q);
      return at(Math.cos(turn) * r, Math.sin(turn) * r);
    };
    for (let j = 0; j < parts; j++) flat(b, [side(j / parts, -1), side(j / parts, 1), side((j + 1) / parts, 1), side((j + 1) / parts, -1)], to);
  }
}

// Letters made of straight bars, on a grid 4 wide and 6 high.
const LETTERS = {
  S: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 4, 1, 3.1, 3, 2.9, 4, 2, 4, 1, 3, 0, 1, 0, 0, 1]],
  U: [[0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 6]],
  R: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3], [2, 3, 4, 0]],
  I: [[0, 0, 0, 6]],
  A: [[0, 0, 2, 6, 4, 0], [0.7, 2, 3.3, 2]],
  K: [[0, 0, 0, 6], [4, 6, 0, 2.6], [1.5, 3.9, 4, 0]],
  L: [[0, 6, 0, 0, 3.6, 0]],
  C: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1]],
};

// at(x, y): the place of a point, x to the right and y up for people who look at it, in metres from the middle of the first line.
// thick: the width of the bars.
export function write(b, text, size, at, thick = 0.22) {
  const wide = (c) => (c === 'I' ? 1.6 : c === ' ' ? 3 : 5.6), long = [...text].reduce((sum, c) => sum + wide(c), -1.6);
  let x = -long / 2;
  for (const c of text) {
    for (const line of LETTERS[c] ?? []) {
      for (let i = 2; i < line.length; i += 2) b.beam(at((x + line[i - 2]) * size, line[i - 1] * size), at((x + line[i]) * size, line[i + 1] * size), thick);
    }
    x += wide(c);
  }
}

export default {
  id: 'suria',
  surfaces: ['concrete', 'steel', 'panel', 'paint', 'stone'],

  near(b) {
    wing(b, RIGHT, 10, false, true);
    wing(b, LEFT, 9, true, true);
    glass(b, true);
  },

  far(b) {
    wing(b, RIGHT, 10, false, false);
    wing(b, LEFT, 9, true, false);
    glass(b, false);
  },

  // The walls behind it belong to the city. Only the four tall columns stand free.
  solids({ wall }) {
    for (let i = 0; i < 4; i++) {
      const [x, , z] = CENTRE.at(MID - HALF + i * 9, 0, BLOCK.out + 0.6), r = 0.5;
      wall([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], -2, 25);
    }
  },

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  if (own >= 20 && own <= 22) {
    vec2 w = max(fwidth(vM), 0.0004);
    vec3 base = lin(vPaint.rgb);
    vec4 big = texture2D(uNoise, vM * 0.021 + 0.37);
    float x = vM.x, y = vM.y;
    const vec3 LAMP = vec3(1.0, 0.82, 0.58);
    if (own == 20) {
      // Cream stone. Every bay is 6 wide, and left of 0 there are no windows. y: height.
      float id = floor(x / 6.0), bx = x - id * 6.0 - 3.0, has = step(0.0, x);
      vec2 g = vec2(x / 1.2, y / 0.62), gw = w / vec2(1.2, 0.62);
      float tone = mix(hash(vec3(floor(g) + 1000.0, 4.0)), 0.5, smoothstep(0.3, 1.2, max(gw.x, gw.y)));
      float joint = 1.0 - band(g.x, 0.014, 1.0, gw.x) * band(g.y, 0.024, 1.0, gw.y);
      vec3 col = base * (0.88 + 0.13 * tone + (big.b - 0.5) * 0.12) * (1.0 - joint * 0.26);
      // a few slabs of a warmer stone, high up and between the lower windows
      float warm = max(once(y, 24.4, 26.9, w.y) * band(x / 6.0, 0.12, 0.88, w.x / 6.0), has * once(y, 8.7, 9.9, w.y) * once(abs(bx), 1.7, 9.0, w.x) * 0.8);
      col *= mix(vec3(1.0), vec3(0.97, 0.82, 0.62), warm * 0.4);
      col *= 1.0 - 0.5 * (once(y, 12.95, 13.08, w.y) + once(y, 14.3, 14.43, w.y));
      // slats in the shade of the upper edge
      float slats = once(y, 20.8, 22.0, w.y);
      col = mix(col, vec3(0.13, 0.13, 0.12) * (0.4 + 0.7 * band(y / 0.2, 0.3, 1.0, w.y / 0.2)), slats);
      float small = has * once(abs(bx), -1.0, 1.6, w.x) * once(y, 8.0, 10.6, w.y);
      float row = has * once(abs(bx), -1.0, 2.7, w.x) * once(y, 16.2, 19.2, w.y);
      float hole = max(small, row);
      if (hole > 0.0) {
        float bars = max(max(once(abs(abs(bx) - 1.35), -1.0, 0.045, w.x), once(abs(bx), -1.0, 0.045, w.x)), max(once(y, 16.2, 16.3, w.y), max(once(y, 18.35, 18.44, w.y), once(y, 9.75, 9.83, w.y))));
        float r = hash(vec3(id, row > 0.5 ? 2.0 : 5.0, floor((bx + 3.0) / 1.35)));
        vec3 pane = mix(vec3(0.045, 0.115, 0.110), vec3(0.10, 0.21, 0.195), r);
        pane = mix(pane, vec3(0.45, 0.48, 0.46), bars);
        col = mix(col, pane, hole);
        gloss = mix(gloss, 0.7, hole * (1.0 - bars));
        glow += hole * (1.0 - bars) * LAMP * (0.02 + uNight * (r > 0.35 ? 0.55 : 0.07));
      }
      diffuseColor.rgb = col;
    } else if (own == 21) {
      // The glass block: three storeys with a green band of glass at each floor, and above 30 the top storey.
      float top = step(25.0, y), v = top > 0.5 ? y - 28.0 : mod(y, 4.9), id = floor(y / 4.9);
      float bandGreen = (1.0 - top) * once(v, 0.0, 1.6, w.y);
      float bars = max(band(x / 1.5, 0.0, 0.05, w.x / 1.5), max(once(v, 2.45, 2.53, w.y), once(v, 4.02, 4.10, w.y)));
      float fine = band(v / 0.4, 0.0, 0.11, w.y / 0.4);
      float r = hash(vec3(floor(x / 3.0), id, 6.0));
      vec3 green = mix(base * (0.52 + 0.12 * big.b), vec3(0.55, 0.70, 0.64), fine * 0.8);
      vec3 room = vec3(0.045, 0.068, 0.066) * (0.6 + 0.8 * r);
      float lamps = once(v, 4.1, 4.45, w.y) * band(x / 1.5, 0.2, 0.85, w.x / 1.5);
      vec3 col = mix(mix(room, vec3(0.42, 0.47, 0.46), bars), green, bandGreen);
      gloss = mix(0.75, 0.45, max(bars, bandGreen));
      float open = (1.0 - bars) * (1.0 - bandGreen);
      glow += open * LAMP * (0.035 + 0.10 * lamps + uNight * (0.20 + 0.26 * r + 0.75 * lamps)) + bandGreen * base * uNight * 0.10;
      diffuseColor.rgb = col;
    } else {
      // Shops and restaurants on the ground floor.
      float id = floor(x / 3.0), bx = x - id * 3.0, r = hash(vec3(id, 3.0, 8.0)), q = hash(vec3(id, 9.0, 1.0));
      float bars = max(once(bx, 0.0, 0.10, w.x), max(once(bx, 1.45, 1.53, w.x), once(y, 2.95, 3.1, w.y)));
      float name = once(y, 3.35, 4.05, w.y) * once(bx, 0.35, 2.65, w.x);
      vec3 room = mix(vec3(0.10, 0.075, 0.05), vec3(0.13, 0.12, 0.10), r) * (0.6 + 0.5 * big.g);
      vec3 col = mix(room, vec3(0.20, 0.21, 0.20), bars);
      vec3 sign = q < 0.34 ? vec3(0.34, 0.10, 0.07) : q < 0.67 ? vec3(0.07, 0.17, 0.15) : vec3(0.32, 0.25, 0.12);
      col = mix(col, sign, name);
      float open = (1.0 - bars) * (1.0 - name) * step(y, 4.6);
      gloss = mix(0.12, 0.6, open);
      glow += open * LAMP * (0.08 + 0.10 * r + uNight * (0.35 + 0.35 * r)) + name * sign * (0.2 + 1.3 * uNight);
      diffuseColor.rgb = col;
    }
  }
`,
};
