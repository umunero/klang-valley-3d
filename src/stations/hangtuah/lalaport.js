// LaLaport Bukit Bintang City Centre ("Mitsui Shopping Park"), the big mall east of Hang Tuah station, on the old Pudu Jail site.
// What is real and what is a guess: docs/places/lalaport.md. The shape is the outline of OpenStreetMap (25 December 2026, way 1113555095).
// The looks are from Street View of 2024: a round west end of vertical bronze slats, a dark bronze box with the name of the city
// centre at the door of the link, blue-green glass along the Grand Steps, and long walls of taupe louvres with orange stripes
// along Jalan Pudu. The map has the mall as three plain boxes and two flat roofs: they are hidden (HIDE) and drawn here.
// The pictures are made up. Names are plain letters: no logos, no shop names.

import { KIND } from '../../world/build.js';
import { DOWN, UP, area, flat, front, mix } from '../../world/fronts.js';
import { board } from '../parts.js';
import { BOARDS, PICTURES } from './lalapictures.js';

export { BOARDS, PICTURES };

// Buildings of the map that this file draws itself, as circles [x, z, radius] round the middle of their corners (`hide` in
// shared/stations.js): the main part (60 corners), the east part, the part by the Grand Steps, and the two round roofs of the atriums.
export const HIDE = [[-421.2, 1950.8, 3], [-372.2, 1910.8, 3], [-410.3, 1864.6, 3], [-483.5, 1916.3, 3], [-404, 1935.6, 3]];

// The door of the link in the west end: 3 m wide, 3 m high, its floor 6.5 m above the street. x, z: the middle of the door in
// the face of the porch, which looks to the west. The porch is the dark box that sticks out of the wall by about 5 m.
export const DOOR = { x: -529, z: 1922, up: 6.5, wide: 3, high: 3 };
const PORCH = { z0: 1915.9, z1: 1928.1, high: 6 };

// ---------- the outline: OpenStreetMap, [x, z] in metres, 64 corners, clockwise seen from above (out is to the left) ----------

const RING = [
  [-523.5, 1924.4], [-524.5, 1915.9], [-523.6, 1911.9], [-522.2, 1909.3], [-519.9, 1906.3], [-516.7, 1903.0], [-512.7, 1901.1], [-500.5, 1898.9],
  [-487.1, 1895.4], [-470.8, 1893.0], [-461.3, 1890.0], [-450.3, 1884.2], [-441.3, 1877.5], [-434.0, 1862.0], [-429.3, 1861.7], [-416.1, 1903.2],
  [-411.4, 1900.7], [-416.1, 1888.4], [-420.3, 1876.2], [-422.2, 1866.5], [-422.7, 1854.8], [-421.8, 1844.9], [-419.8, 1835.5], [-412.4, 1814.3],
  [-407.1, 1815.8], [-401.7, 1817.3], [-407.0, 1836.4], [-405.0, 1836.8], [-402.7, 1837.1], [-397.9, 1819.4], [-387.8, 1796.3], [-363.6, 1836.3],
  [-358.7, 1833.7], [-334.9, 1873.5], [-284.8, 1959.9], [-300.2, 1974.7], [-306.2, 1979.7], [-316.2, 1987.6], [-329.7, 1995.4], [-344.0, 2001.2],
  [-355.3, 2004.5], [-372.5, 2008.3], [-387.2, 2009.6], [-400.8, 2009.5], [-406.4, 2009.2], [-406.2, 2005.1], [-406.8, 2002.8], [-407.9, 2000.4],
  [-409.4, 1998.2], [-411.4, 1996.3], [-413.8, 1994.8], [-416.4, 1993.8], [-419.2, 1993.4], [-422.5, 1993.6], [-425.6, 1994.6], [-428.4, 1996.2],
  [-430.8, 1998.5], [-432.4, 2001.0], [-433.4, 2003.7], [-454.0, 1993.5], [-473.8, 1979.0], [-500.7, 1956.5], [-517.0, 1938.9], [-521.6, 1931.9],
];
const N = RING.length;

// The two parts of the map with five levels (the others have four): the east part and the part by the Grand Steps. They get a higher roof.
const WING = [
  [-406.5, 1864.1], [-405.6, 1850.7], [-402.7, 1837.1], [-397.9, 1819.4], [-387.8, 1796.3], [-363.6, 1836.3], [-358.7, 1833.7], [-334.9, 1873.5],
  [-284.8, 1959.9], [-300.2, 1974.7], [-306.2, 1979.7], [-314.5, 1969.6], [-320.3, 1968], [-326.1, 1964.1], [-340.8, 1968.1], [-357, 1969.6],
  [-389.6, 1971.5], [-390.4, 1952.5], [-388.5, 1941.7], [-380.6, 1924.5], [-382.7, 1917], [-389.5, 1919.9], [-393.9, 1919.4], [-396.8, 1918.3],
  [-400.1, 1915.8], [-402.6, 1912.5], [-404.2, 1908], [-404.2, 1903.3], [-402.6, 1898.9], [-398.4, 1893.6], [-402.5, 1881.1], [-405.4, 1872.7],
];
const STRIP = [
  [-401.7, 1817.3], [-407.1, 1815.8], [-412.4, 1814.3], [-419.8, 1835.5], [-421.8, 1844.9], [-422.7, 1854.8], [-422.2, 1866.5], [-420.3, 1876.2],
  [-416.1, 1888.4], [-411.4, 1900.7], [-404.2, 1908], [-404.2, 1903.3], [-402.6, 1898.9], [-398.4, 1893.6], [-402.5, 1881.1], [-405.4, 1872.7],
  [-406.5, 1864.1], [-405.6, 1850.7], [-402.7, 1837.1], [-405, 1836.8], [-407, 1836.4],
];
// Where the higher roof meets the lower one: a wall of the height of one step.
const STEPS = [
  [-306.2, 1979.7], [-314.5, 1969.6], [-320.3, 1968], [-326.1, 1964.1], [-340.8, 1968.1], [-357, 1969.6], [-389.6, 1971.5], [-390.4, 1952.5],
  [-388.5, 1941.7], [-380.6, 1924.5], [-382.7, 1917], [-389.5, 1919.9], [-393.9, 1919.4], [-396.8, 1918.3], [-400.1, 1915.8], [-402.6, 1912.5],
  [-404.2, 1908], [-411.4, 1900.7],
];

// How each wall looks, by the corner it begins at.
const STYLE = Array.from({ length: N }, (_, i) => {
  if (i >= 62 || i <= 2) return 'box'; // the dark bronze louvres at the door of the link
  if (i <= 14) return 'drum'; // the round front of vertical slats, round into the Grand Steps
  if (i === 15) return 'slot';
  if (i <= 22) return 'glass'; // the blue-green glass wall along the Grand Steps
  if (i <= 24) return 'north'; // the north door
  if (i <= 28) return 'slot';
  if (i <= 43) return 'taupe'; // the east wall along Jalan Pudu and the south front
  if (i <= 57) return 'glass'; // the round bay at the south door
  return 'drum';
});
// Corners that stay on weak devices.
const KEEP = [0, 2, 3, 5, 7, 9, 12, 13, 14, 15, 16, 18, 20, 22, 23, 24, 25, 26, 28, 29, 30, 31, 33, 34, 35, 36, 38, 40, 42, 43, 44, 46, 49, 52, 55, 58, 59, 61, 62, 63];

// ---------- heights: metres above sea level ----------

const STEP = 5.1; // from floor to floor
const GAP = 0.35; // thickness of a floor plate

// The levels of the model; the first floor is 6.5 m above the street at the door of the link.
function levels(t) {
  const P1 = t.ground(DOOR.x, DOOR.z) + DOOR.up;
  return { P1, BOX: P1 + 2 * STEP, ROOF: P1 + 4 * STEP, R1: P1 + 4 * STEP + 2.8 };
}

// ---------- colours ----------

const TAUPE = [0xa89c8c, 0x9d9181, 0xb0a494];
const STRIPES = [0xd9822b, 0xe3a53a, 0xc4552f, 0xe3a53a, 0xd9822b];
const CONCRETE = 0x8e8b86, PALE = 0xdedad2, WHITE = 0xe9e7e2, DARK = 0x3d4044, STORE = 0x2f4249, GLASS = 0x5f8f96;
const BRONZE = 0x8a6a4b, DEEP = 0x5c4636, WARM = 0xf3e6c6, MULLION = 0x2c3a3f;
const SHOPS = ['lalaShopA', 'lalaShopB', 'lalaShopC'];

// ---------- walls along the outline ----------

// Every wall of the outline (a weak device gets fewer corners) with what is needed to build on it.
function edges(plain) {
  const ids = plain ? KEEP : Array.from({ length: N }, (_, i) => i);
  const list = ids.map((i, k) => {
    const p = RING[i], q = RING[ids[(k + 1) % ids.length]];
    return { ...front(p, q), i, p, q, style: STYLE[i], tall: i >= 16 && i <= 35 };
  });
  list.forEach((e, k) => { e.prev = list[(k + list.length - 1) % list.length]; e.next = list[(k + 1) % list.length]; });
  return list;
}

// A corner pushed out by o metres along both walls that meet there.
function miter(a, b, o) {
  const x = a[0] + b[0], z = a[2] + b[2], l = x * x + z * z;
  return l < 0.3 ? [b[0] * o, b[2] * o] : [(x * 2 * o) / l, (z * 2 * o) / l];
}

// A point on a wall: f from 0 to 1 along it, y up, o metres out.
function at(e, f, y, o = 0) {
  if (!o) return [mix(e.p[0], e.q[0], f), y, mix(e.p[1], e.q[1], f)];
  const a = miter(e.prev.out, e.out, o), c = miter(e.out, e.next.out, o);
  return [mix(e.p[0] + a[0], e.q[0] + c[0], f), y, mix(e.p[1] + a[1], e.q[1] + c[1], f)];
}

// A piece of wall looking out, with the metres along the wall as its picture.
function face(b, e, f0, f1, y0, y1, o = 0) {
  if (y1 - y0 < 0.01) return;
  flat(b, [at(e, f0, y0, o), at(e, f1, y0, o), at(e, f1, y1, o), at(e, f0, y1, o)], e.out, [[f0 * e.long, y0], [f1 * e.long, y0], [f1 * e.long, y1], [f0 * e.long, y1]]);
}

// A floor plate along a wall, from o0 to o1 metres out: its edge, and its top and underside if asked.
function slab(b, e, f0, f1, y0, y1, o0, o1, { top = true, under = true } = {}) {
  face(b, e, f0, f1, y0, y1, o1);
  if (top) flat(b, [at(e, f0, y1, o0), at(e, f1, y1, o0), at(e, f1, y1, o1), at(e, f0, y1, o1)], UP);
  if (under) flat(b, [at(e, f0, y0, o0), at(e, f1, y0, o0), at(e, f1, y0, o1), at(e, f0, y0, o1)], DOWN);
}

// The lowest ground along a piece of wall.
function lowest(t, e, f0, f1) {
  let y = Infinity;
  for (let k = 0; k <= 4; k++) { const [x, , z] = at(e, mix(f0, f1, k / 4), 0); y = Math.min(y, t.ground(x, z)); }
  return y;
}

// A wall cut into pieces of at most `most` metres: [[f0, f1], ...].
function pieces(e, most) {
  const n = Math.max(1, Math.ceil(e.long / most));
  return Array.from({ length: n }, (_, k) => [k / n, (k + 1) / n]);
}

// The tops of the floors above the ground floor: the first one that is at least 3 m above the ground, then every STEP.
function stack(L, ground) {
  let j = -2;
  while (j < 0 && L.P1 + j * STEP < ground + 3) j++;
  const plates = [];
  for (; j <= 3; j++) plates.push(L.P1 + j * STEP);
  return plates;
}

// Words and signs that go over several walls. `list` is [[wall, from, to], ...], the right end of the sign first (as the reader sees it).
function sign(t, name, list, y0, y1, o) {
  const [u0, v0, u1, v1, sheet] = t.part(name), total = list.reduce((s, [e, a, c]) => s + (c - a) * e.long, 0);
  let gone = 0;
  for (const [e, a, c] of list) {
    const part = ((c - a) * e.long) / total, right = 1 - gone / total, left = right - part, P = (f, y) => t.move(...at(e, f, y, o));
    gone += (c - a) * e.long;
    t.signs.add([P(c, y0), P(a, y0), P(a, y1), P(c, y1)], [mix(u0, u1, left), v0, mix(u0, u1, right), v1, sheet]);
  }
}

// A sign of `width` metres on one wall, its middle at s metres along it, its top at ytop. Its height follows from its picture.
function across(t, name, e, s, width, ytop, o) {
  const { w, h } = BOARDS[name], high = (width * h) / w, a = (s - width / 2) / e.long, c = (s + width / 2) / e.long;
  if (a < 0 || c > 1) return;
  sign(t, name, [[e, a, c]], ytop - high, ytop, o);
}

// ---------- the parts of a wall ----------

// The shop floor: dark glass set back a little, warm shops behind it, and a white deck over it that sticks out and has a lit underside.
function shops(t, e, f0, f1, ground, first, deck = 2.4) {
  const { b, plain } = t, deep = ground - 0.6;
  // Weak devices have no pictures of shops: the glass is lighter and warm at night.
  b.use(plain ? 0x7f8f93 : STORE, KIND.glass, { night: 0.5, lit: plain ? 0.3 : 0.2 });
  face(b, e, f0, f1, deep, first - GAP, -0.5);
  if (!plain) {
    const n = Math.max(1, Math.round(((f1 - f0) * e.long) / 6.2));
    for (let k = 0; k < n; k++) {
      const a = mix(f0, f1, k / n), c = mix(f0, f1, (k + 1) / n), y0 = ground + 0.4, y1 = first - 0.9;
      board(t, SHOPS[(e.i + k) % 3], [at(e, c, y0, -0.45), at(e, a, y0, -0.45), at(e, a, y1, -0.45), at(e, c, y1, -0.45)]);
    }
  }
  b.use(WHITE, KIND.paint, { night: 0.55, lit: 0.04 });
  slab(b, e, f0, f1, first - GAP, first, -0.4, deck, { under: false });
  b.use(WARM, KIND.plain, { night: 0.6, lit: 0.4 });
  flat(b, [at(e, f0, first - GAP - 0.01, deck), at(e, f1, first - GAP - 0.01, deck), at(e, f1, first - GAP - 0.01, -0.4), at(e, f0, first - GAP - 0.01, -0.4)], DOWN);
}

// Floor lines, thin plates that stick out of the wall a little.
function lines(t, e, f0, f1, ys, o = 0.35, color = WHITE) {
  t.b.use(color, KIND.paint, { night: 0.55, lit: 0.04 });
  for (const y of ys) slab(t.b, e, f0, f1, y - 0.2, y + 0.1, 0, o, { under: false });
}

// The top edge of a wall: a pale band that stands a little over the roof.
function cap(t, e, f0, f1, top) {
  t.b.use(PALE, KIND.concrete, { night: 0.5, lit: 0.03 });
  face(t.b, e, f0, f1, top - 0.8, top + 0.5, 0.02);
}

// The round front: the shop floor with its deck, then slats of bronze from floor to floor with white lines between.
function drum(t, e, L) {
  const { b, plain } = t, top = e.tall ? L.R1 : L.ROOF;
  for (const [f0, f1] of pieces(e, plain ? 40 : 14)) {
    const ground = lowest(t, e, f0, f1), plates = stack(L, ground);
    shops(t, e, f0, f1, ground, plates[0]);
    plates.forEach((y0, k) => {
      const y1 = k + 1 < plates.length ? plates[k + 1] : top - 0.8;
      if (k === 0) {
        b.use(0x2c3a40, KIND.glass, { night: 0.5, lit: 0.22 });
        face(b, e, f0, f1, y0 + 0.2, y0 + 2.5, -0.1);
        b.use(BRONZE, KIND.ribs, { night: 0.35 });
        face(b, e, f0, f1, y0 + 2.5, y1, 0);
      } else {
        b.use(k % 2 ? 0x7e5f43 : BRONZE, KIND.ribs, { night: 0.35 });
        face(b, e, f0, f1, y0 + 0.1, y1, 0);
      }
    });
    if (!plain) lines(t, e, f0, f1, plates.slice(1));
    cap(t, e, f0, f1, top);
  }
}

// Long walls of taupe louvres with orange stripes: Jalan Pudu and the south front. Along Jalan Pudu the louvres stand on a grey
// podium with a terrace behind a glass rail, and a dark canopy runs along the second floor.
function taupe(t, e, L, n) {
  const { b, g, plain } = t, top = e.tall ? L.R1 : L.ROOF, east = e.i >= 30 && e.i <= 34;
  for (const [f0, f1] of pieces(e, plain ? 70 : 22)) {
    const ground = lowest(t, e, f0, f1), plates = stack(L, ground), first = plates[0], s0 = f0 * e.long, s1 = f1 * e.long;
    if (east) {
      b.use(CONCRETE, KIND.concrete, { night: 0.35 });
      face(b, e, f0, f1, ground - 0.6, first, 0);
      if (!plain) {
        g.use(0xbfdadc, KIND.glass, { glow: 0.05 });
        face(g, e, f0, f1, first, first + 1.1, 0.3);
        b.use(0x4b4e51, KIND.steel, { night: 0.5 });
        face(b, e, f0, f1, first + 1.05, first + 1.18, 0.3);
        b.use(DARK, KIND.paint, { night: 0.4 });
        slab(b, e, f0, f1, first + 3.6, first + 3.95, 0.05, 2.2);
      }
    } else shops(t, e, f0, f1, ground, first);
    b.use(TAUPE[(n + Math.floor(s0 / 12)) % 3], KIND.ribs, { night: 0.3 });
    face(b, e, f0, f1, first, top - 1.4, 0.05);
    // Stripes of orange, amber and red-orange from the second floor up, 0.6 to 3.8 m wide.
    if (!plain || !east) {
      for (let k = Math.ceil(s0 / 9); k * 9 < s1; k++) {
        const c = k * 9 + ((k * 7) % 5) - 2, w = 0.5 + ((k * 3) % 5) * 0.7;
        if (c < s0 + 0.3 || c + w > s1 - 0.3) continue;
        b.use(STRIPES[k % 5], KIND.paint, { night: 0.35 });
        face(b, e, c / e.long, (c + w) / e.long, plates[Math.min(1, plates.length - 1)], top - 1.4, 0.12);
      }
    }
    if (!plain) {
      b.use(0x5f5a52, KIND.paint, { night: 0.3 });
      for (const y of plates.slice(1)) slab(b, e, f0, f1, y - 0.15, y + 0.12, 0.05, 0.3, { under: false });
    }
    b.use(PALE, KIND.concrete, { night: 0.5, lit: 0.03 });
    face(b, e, f0, f1, top - 1.4, top + 0.5, 0.05);
  }
}

// Where the porch is, as fractions of a wall: the walls 63 and 0 are open there (the porch is a box in front of them).
function zone(e) {
  if (e.i !== 63 && e.i !== 0) return null;
  const fz = (z) => Math.min(1, Math.max(0, (z - e.p[1]) / (e.q[1] - e.p[1])));
  const a = fz(PORCH.z0), c = fz(PORCH.z1);
  return [Math.min(a, c), Math.max(a, c)];
}

// A wall cut into pieces of at most `most` metres, with the part of the porch left out: [[f0, f1, free], ...] (free: no porch there).
function slices(e, most, open) {
  const marks = open ? [0, open[0], open[1], 1] : [0, 1], list = [];
  for (let k = 0; k + 1 < marks.length; k++) {
    const m0 = marks[k], m1 = marks[k + 1];
    if (m1 - m0 < 0.001) continue;
    const free = !open || m1 <= open[0] + 0.001 || m0 >= open[1] - 0.001, n = Math.max(1, Math.ceil(((m1 - m0) * e.long) / most));
    for (let i = 0; i < n; i++) list.push([mix(m0, m1, i / n), mix(m0, m1, (i + 1) / n), free]);
  }
  return list;
}

// The dark bronze box at the west end: shop floor, louvres up to the edge of the box, then the round part set back above it.
function corner(t, e, L) {
  const { b, plain } = t, top = L.ROOF, porch = L.P1 + PORCH.high;
  for (const [f0, f1, free] of slices(e, plain ? 40 : 10, zone(e))) {
    const ground = lowest(t, e, f0, f1), first = stack(L, ground)[0];
    b.use(DEEP, KIND.louver, { night: 0.4 });
    if (free) {
      shops(t, e, f0, f1, ground, first);
      b.use(DEEP, KIND.louver, { night: 0.4 });
      face(b, e, f0, f1, first, porch, 0);
    }
    face(b, e, f0, f1, porch, L.BOX, 0);
    b.use(0xcfc6b8, KIND.paint, { night: 0.5 });
    slab(b, e, f0, f1, L.BOX - 0.1, L.BOX + 0.3, 0, 0.35, { under: false });
    // The round part above the box stands 2.2 m back.
    b.use(BRONZE, KIND.ribs, { night: 0.35 });
    face(b, e, f0, f1, L.BOX + 0.3, top - 0.8, -2.2);
    b.use(0x9b968c, KIND.concrete, { night: 0.3 });
    flat(b, [at(e, f0, L.BOX + 0.3, -2.2), at(e, f1, L.BOX + 0.3, -2.2), at(e, f1, L.BOX + 0.3, 0), at(e, f0, L.BOX + 0.3, 0)], UP);
    b.use(PALE, KIND.concrete, { night: 0.5, lit: 0.03 });
    face(b, e, f0, f1, top - 0.8, top + 0.5, -2.1);
  }
}

// Curtain walls of blue-green glass between dark mullions and floor plates, under a white edge: along the Grand Steps and round the bay in the south.
function glass(t, e, L) {
  const { b, plain } = t, top = e.tall ? L.R1 : L.ROOF;
  for (const [f0, f1] of pieces(e, plain ? 60 : 20)) {
    const ground = lowest(t, e, f0, f1), plates = stack(L, ground), first = plates[0];
    b.use(0x77736c, KIND.concrete, { night: 0.35 });
    face(b, e, f0, f1, ground - 0.6, ground + 0.7, 0);
    b.use(0x3f6a72, KIND.glass, { night: 0.5, lit: 0.24 });
    face(b, e, f0, f1, ground + 0.7, first - GAP, 0.12);
    b.use(GLASS, KIND.glass, { night: 0.5, lit: 0.18 });
    face(b, e, f0, f1, first - GAP, top - 0.8, 0.12);
    if (!plain) {
      b.use(MULLION, KIND.paint, { night: 0.45, lit: 0.02 });
      const per = Math.max(2, Math.round(((f1 - f0) * e.long) / 3.2));
      for (let k = 0; k <= per; k++) { const f = mix(f0, f1, k / per), h = 0.1 / e.long; face(b, e, f - h, f + h, ground + 0.7, top - 0.8, 0.2); }
      lines(t, e, f0, f1, plates, 0.34, MULLION);
    }
    cap(t, e, f0, f1, top);
  }
}

// The north door at the end of the Grand Steps: a glass prow in a white frame, with the name over it.
function north(t, e, L) {
  const { b, plain } = t, top = e.tall ? L.R1 : L.ROOF, ground = lowest(t, e, 0, 1), plates = stack(L, ground), first = plates[0];
  b.use(0xd9d6cf, KIND.concrete, { night: 0.4 });
  face(b, e, 0, 1, ground - 0.6, first - GAP, 0);
  b.use(GLASS, KIND.glass, { night: 0.5, lit: 0.2 });
  face(b, e, 0, 1, first - GAP, top - 0.8, 0.1);
  if (!plain) lines(t, e, 0, 1, plates, 0.45);
  cap(t, e, 0, 1, top);
}

// Plain pale concrete: the narrow slots and the pocket by the north door.
function slot(t, e, L) {
  const top = e.tall ? L.R1 : L.ROOF, ground = lowest(t, e, 0, 1);
  t.b.use(0xcfcbc3, KIND.concrete, { night: 0.35 });
  face(t.b, e, 0, 1, ground - 0.6, top + 0.5, 0);
}

const STYLES = { drum, box: corner, glass, north, slot, taupe };

// ---------- the porch at the door of the link, the roof, the signs ----------

// The porch: a dark box with a door in its west face, a floor and a lit ceiling inside, a picture of a hall at its back, and
// a canopy over the door. Nothing of it is further west than x = -531.5.
function porch(t, L, ring) {
  const { b } = t, { x, z, wide, high } = DOOR, { z0, z1 } = PORCH, P1 = L.P1, up = P1 + PORCH.high, d0 = z - wide / 2, d1 = z + wide / 2;
  const e0 = ring.find((e) => e.i === 0), e63 = ring.find((e) => e.i === 63);
  const ground = Math.min(t.ground(x, z0), t.ground(x, z), t.ground(x, z1)), deep = ground - 0.6;
  // Where the side walls of the porch meet the wall of the mall: at z0 on the wall 0, at z1 on the wall 63.
  const xAt = (e, zz) => mix(e.p[0], e.q[0], (zz - e.p[1]) / (e.q[1] - e.p[1]));
  const back = [[xAt(e0, z0), z0], RING[0], [xAt(e63, z1), z1]];
  // A base of grey stone up to the floor of the link.
  b.use(0x9a958c, KIND.stone, { night: 0.35 });
  flat(b, [[x, deep, z0], [x, deep, z1], [x, P1, z1], [x, P1, z0]], [-1, 0, 0]);
  flat(b, [[x, deep, z0], [back[0][0], deep, z0], [back[0][0], P1, z0], [x, P1, z0]], [0, 0, -1]);
  flat(b, [[x, deep, z1], [x, P1, z1], [back[2][0], P1, z1], [back[2][0], deep, z1]], [0, 0, 1]);
  // The walls above it: louvres, the west one with the door cut out.
  b.use(DEEP, KIND.louver, { night: 0.4 });
  flat(b, [[x, P1, z0], [x, P1, d0], [x, up, d0], [x, up, z0]], [-1, 0, 0]);
  flat(b, [[x, P1, d1], [x, P1, z1], [x, up, z1], [x, up, d1]], [-1, 0, 0]);
  flat(b, [[x, P1 + high, d0], [x, P1 + high, d1], [x, up, d1], [x, up, d0]], [-1, 0, 0]);
  flat(b, [[x, P1, z0], [back[0][0], P1, z0], [back[0][0], up, z0], [x, up, z0]], [0, 0, -1]);
  flat(b, [[x, P1, z1], [x, up, z1], [back[2][0], up, z1], [back[2][0], P1, z1]], [0, 0, 1]);
  // Inside: a pale floor, a lit ceiling, and the sides.
  b.use(0xd8d2c6, KIND.tile, { night: 0.6, lit: 0.3 });
  flat(b, [[x, P1, z0], [back[0][0], P1, z0], [back[1][0], P1, back[1][1]], [back[2][0], P1, z1], [x, P1, z1]], UP);
  b.use(WARM, KIND.plain, { night: 0.6, lit: 0.5 });
  flat(b, [[x, up - 0.05, z0], [back[0][0], up - 0.05, z0], [back[1][0], up - 0.05, back[1][1]], [back[2][0], up - 0.05, z1], [x, up - 0.05, z1]], DOWN);
  b.use(0xcdbfa5, KIND.plain, { night: 0.6, lit: 0.4 });
  flat(b, [[x, P1, z0 + 0.02], [back[0][0], P1, z0 + 0.02], [back[0][0], up, z0 + 0.02], [x, up, z0 + 0.02]], [0, 0, 1]);
  flat(b, [[x, P1, z1 - 0.02], [x, up, z1 - 0.02], [back[2][0], up, z1 - 0.02], [back[2][0], P1, z1 - 0.02]], [0, 0, -1]);
  // The roof of the porch and the canopy over the door, 2.2 m out, with a lit underside.
  b.use(0x9b968c, KIND.concrete, { night: 0.3 });
  flat(b, [[x, up, z0], [back[0][0], up, z0], [back[1][0], up, back[1][1]], [back[2][0], up, z1], [x, up, z1]], UP);
  const c0 = z - 3.4, c1 = z + 3.4, cy = P1 + high + 0.15;
  b.use(0xcfc6b8, KIND.paint, { night: 0.5 });
  flat(b, [[x - 2.2, cy, c0], [x - 2.2, cy, c1], [x - 2.2, cy + 0.35, c1], [x - 2.2, cy + 0.35, c0]], [-1, 0, 0]);
  flat(b, [[x - 2.2, cy + 0.35, c0], [x, cy + 0.35, c0], [x, cy + 0.35, c1], [x - 2.2, cy + 0.35, c1]], UP);
  flat(b, [[x - 2.2, cy, c0], [x - 2.2, cy, c1], [x, cy, c1], [x, cy, c0]], DOWN);
  b.use(WARM, KIND.plain, { night: 0.6, lit: 0.5 });
  flat(b, [[x - 2.2, cy - 0.01, c0], [x - 2.2, cy - 0.01, c1], [x, cy - 0.01, c1], [x, cy - 0.01, c0]], DOWN);
  // The name over the canopy, and the picture of a hall behind the door on the wall of the mall.
  // Seen from the west the north is on the left: bottom left, bottom right, top right, top left.
  board(t, 'lalaDoor', [[x - 0.05, up - 1.55, z - 3.45], [x - 0.05, up - 1.55, z + 3.45], [x - 0.05, up - 0.25, z + 3.45], [x - 0.05, up - 0.25, z - 3.45]]);
  const [h63, h0] = [zone(e63), zone(e0)];
  sign(t, 'lalaHall', [[e63, h63[0], h63[1]], [e0, h0[0], h0[1]]], P1, up - 0.05, 0.03);
  // Nobody walks through: the door looks into a wall.
  t.wall(x, z0, x, z1, deep - 0.5, up + 0.5);
  t.wall(x, z0, back[0][0], z0, deep - 0.5, up + 0.5);
  t.wall(x, z1, back[2][0], z1, deep - 0.5, up + 0.5);
}

// The skylight over an atrium: a low white ring and three rings of glass that rise to a small flat top.
function skylight(t, x, z, r, y) {
  const { b, g, plain } = t, seg = plain ? 8 : 18;
  b.use(WHITE, KIND.paint, { night: 0.5 });
  b.tube([x, y, z], [x, y + 0.9, z], r + 0.4, r + 0.4, seg, false);
  g.use(0xa7ccd2, KIND.glass, { glow: 0.12 });
  const rings = [[0.9, r, 1.7, r * 0.86], [1.7, r * 0.86, 2.5, r * 0.6], [2.5, r * 0.6, 3.1, r * 0.2]];
  for (const [a, ra, c, rc] of plain ? rings.slice(0, 2) : rings) g.tube([x, y + a, z], [x, y + c, z], ra, rc, seg, false);
  b.use(0xcdd0d0, KIND.steel, { night: 0.5 });
  b.tube([x, y + 3.1, z], [x, y + 3.2, z], r * 0.2, r * 0.2, seg, true);
}

// Whether a place is under the higher roof.
function inside(ring, px, pz) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if (az > pz !== bz > pz && px < ((bx - ax) * (pz - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
}

// The roof: flat, with a higher part over the east wing and the strip by the Grand Steps, a green strip with trees along the round
// front, machines in grey, and the two skylights.
function roof(t, L, ring) {
  const { b, plain } = t;
  b.use(0xb4b3ae, KIND.concrete, { night: 0.2 });
  area(b, RING, L.ROOF, UP);
  area(b, WING, L.R1, UP);
  area(b, STRIP, L.R1, UP);
  // The step between the roofs.
  b.use(0xc2c0ba, KIND.concrete, { night: 0.25 });
  for (let i = 1; i < STEPS.length; i++) {
    const w = front(STEPS[i - 1], STEPS[i]);
    flat(b, [w.at(0, L.ROOF, 0), w.at(w.long, L.ROOF, 0), w.at(w.long, L.R1, 0), w.at(0, L.R1, 0)], w.out);
  }
  const round = ring.filter((e) => e.style === 'drum' && e.i >= 6 && e.i <= 11);
  b.use(0x5a8446, KIND.cloth, { night: 0.2 });
  for (const e of round) flat(b, [at(e, 0, L.ROOF + 0.05, -0.8), at(e, 1, L.ROOF + 0.05, -0.8), at(e, 1, L.ROOF + 0.05, -7), at(e, 0, L.ROOF + 0.05, -7)], UP);
  if (!plain) {
    for (const e of round) {
      for (let s = 2; s < e.long - 1; s += 5.5) {
        const [x, , z] = at(e, s / e.long, 0, -3.4), k = Math.round(x * 3 + z);
        b.use(0x5b4632, KIND.plain, { night: 0.2 });
        b.tube([x, L.ROOF, z], [x, L.ROOF + 2.4, z], 0.13, 0.1, 5, false);
        b.use(k % 2 ? 0x3f7a3a : 0x4f8a3f, KIND.cloth, { night: 0.2 });
        const h = (k % 3) * 0.4;
        b.tube([x, L.ROOF + 1.5, z], [x, L.ROOF + 3.3 + h, z], 0.5, 2.1, 7, false);
        b.tube([x, L.ROOF + 3.3 + h, z], [x, L.ROOF + 5.2 + h, z], 2.1, 0.5, 7, true);
      }
    }
  }
  // Machines of grey metal.
  b.use(0x9ea3a5, KIND.steel, { night: 0.3 });
  const machines = [[-345, 1930, 9, 6, 2.6], [-372, 1965, 8, 4, 2.4], [-445, 1950, 8, 6, 2.2], [-335, 1950, 7, 5, 2.2], [-455, 1930, 6, 4, 3], [-395, 1990, 6, 5, 2.4], [-330, 1900, 5, 5, 2.2], [-360, 1985, 10, 5, 2.4]];
  for (const [x, z, w, d, h] of plain ? machines.slice(0, 3) : machines) {
    const y = inside(WING, x, z) || inside(STRIP, x, z) ? L.R1 : L.ROOF;
    b.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 'xXyYzZ');
  }
  skylight(t, -483.5, 1916.3, 9, L.ROOF);
  skylight(t, -404, 1935.6, 9.5, L.ROOF);
}

// ---------- the parts ----------

// Seen from far away: the walls, the roof, the signs.
export function* lalaport(t) {
  const L = levels(t), ring = edges(t.plain);
  let n = 0;
  for (const e of ring) {
    STYLES[e.style](t, e, L, n++);
    // What people bump into: the whole wall, from below the ground to above the roof.
    t.wall(e.p[0], e.p[1], e.q[0], e.q[1], lowest(t, e, 0, 1) - 1.5, L.R1 + 2);
    if (n % 8 === 0) yield;
  }
  yield;
  roof(t, L, ring);
  yield;
  porch(t, L, ring);
  // The words: the name of the city centre round the bronze box, the name of the mall on the round front, on the north door
  // and on the east wall.
  const wall = (...ids) => ids.map((i) => ring.find((e) => e.i === i)).find(Boolean);
  const [w63, w0, w1] = [63, 0, 1].map((i) => ring.find((e) => e.i === i));
  if (w1) sign(t, 'lalaCity', [[w63, 0, 1], [w0, 0, 1], [w1, 0, 1]], L.BOX - 2.7, L.BOX - 1.15, 0.06);
  else sign(t, 'lalaCity', [[w0, 0, 1]], L.BOX - 2.7, L.BOX - 1.8, 0.06);
  const front8 = wall(8, 7), north24 = wall(24), east30 = wall(30);
  if (front8) across(t, 'lalaName', front8, front8.long / 2, Math.min(15.5, front8.long - 1), L.ROOF - 2.4, 0.55);
  if (north24) across(t, 'lalaName', north24, north24.long / 2, Math.min(5, north24.long - 0.4), L.R1 - 1.8, 0.5);
  if (east30) across(t, 'lalaName', east30, 14, 16, L.R1 - 3.1, 0.5);
}

// Only close by: posts along the shop floors of the round front and the south front, and planters at the corners.
export function* lalaportNear(t) {
  const { b, plain } = t, ring = edges(plain), wall = (e) => (e.style === 'drum' && e.i >= 6 && e.i <= 11) || (e.style === 'taupe' && e.i >= 36);
  b.use(0x9aa0a6, KIND.steel, { night: 0.6 });
  for (const e of ring) {
    if (!wall(e)) continue;
    for (let s = 1.5; s < e.long - 1; s += plain ? 8 : 3.5) {
      const [x, , z] = at(e, s / e.long, 0, 0.9), y = t.ground(x, z);
      b.tube([x, y, z], [x, y + 0.9, z], 0.06, 0.06, plain ? 3 : 5, false);
    }
  }
  yield;
  // Round planters with a bush, in a row before the round front, beyond the footpath that runs along it.
  for (const e of ring) {
    if (!(e.style === 'drum' && e.i >= 8 && e.i <= 11)) continue;
    for (let s = 3; s < e.long - 1; s += plain ? 14 : 7) {
      const [x, , z] = at(e, s / e.long, 0, 4.3), y = t.ground(x, z);
      b.use(0x8a8781, KIND.concrete, { night: 0.4 }).tube([x, y, z], [x, y + 0.55, z], 0.7, 0.7, plain ? 5 : 10, true);
      b.use(0x3f7a3a, KIND.cloth, { night: 0.3 }).tube([x, y + 0.5, z], [x, y + 1.5, z], 0.65, 0.3, plain ? 4 : 7, true);
    }
  }
}
