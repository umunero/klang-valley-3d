// What stands in the street around Tun Razak Exchange: the two entrances, the flat steel canopy of the MRT Plaza, the low glass
// building of Entrance B, the red-brown front of The Exchange TRX, bus stop, taxis and parked motorbikes. Places are from
// OpenStreetMap (25 December 2026), the shapes from the walking videos and Street View of October 2025 (docs/places/trx.md).

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { GRANITE, LAMP, STEEL, boardAcross, busStop, clad, crystal, motorbikes, nameOn } from '../parts.js';

// What people bump into: the four sides of a box of half-sizes a and c around x, z.
const block = (t, x, z, a, c, lo, hi) => {
  t.wall(x - a, z - c, x + a, z - c, lo, hi); t.wall(x + a, z - c, x + a, z + c, lo, hi);
  t.wall(x + a, z + c, x - a, z + c, lo, hi); t.wall(x - a, z + c, x - a, z - c, lo, hi);
};

// ---------- the two entrances (x runs down the stairs, z to the right) ----------

// Entrance A: the escalators go down under a flat steel canopy on four posts, with a skylight of glass at the top, and the name on the edge.
export function entranceA(t) {
  const { b, g, plain } = t, w = 2.6, x0 = -7, x1 = 2.2, y = 3.7;
  b.use(0xb7bdc1, KIND.steel, { night: 0.5 });
  for (const x of [x0 + 0.3, x1 - 0.3]) for (const z of [-w - 0.8, w + 0.8]) {
    b.box(x - 0.14, x + 0.14, -0.6, y, z - 0.14, z + 0.14, 'xXzZ');
    block(t, x, z, 0.14, 0.14, -0.5, y);
  }
  b.use(0xc9cdd0, KIND.panel, { night: 0.5, lit: 0.1 }).box(x0, x1, y, y + 0.22, -w - 1.1, w + 1.1, 'xXyYzZ');
  b.use(0x3c4146, KIND.paint, { night: 0.4 }).box(x0 - 0.04, x0, y - 0.35, y + 0.22, -w - 1.1, w + 1.1, 'xXYzZ');
  boardAcross(t, 'plaza', x0 - 0.05, y - 0.34, 0, 3.6, 0.41, -1);
  // The skylight: glass in a steel frame on the roof, at the head of the escalators.
  if (!plain) {
    g.use(0xa9c8d0, KIND.glass, { glow: 0.06 });
    for (const k of [-1, 1]) g.face([[x0 + 1.2, y + 0.22, k * (w - 0.3)], [x1 - 1.2, y + 0.22, k * (w - 0.3)], [x1 - 1.2, y + 1.1, k * 0.3], [x0 + 1.2, y + 1.1, k * 0.3]]);
    b.use(STEEL, KIND.steel, { night: 0.5 }).beam([x0 + 1.2, y + 1.1, 0.3], [x1 - 1.2, y + 1.1, 0.3], 0.1, 0.1);
  }
}

// Entrance B: a glass entrance of the shape of a crystal, in dark steel, with the name over the stairs.
export function entranceB(t) {
  crystal(t, { x0: -7.5, x1: 5, w: 2.9, h0: 4.6, h1: 3.6, slant: 0.5, name: 'plaza', down: 'pintuB', frame: 0x3b4046, high: t.high, tint: 0x9fb8c0 });
}

// ---------- the plaza in front of Entrance A ----------

// The canopy of the MRT Plaza: the outline of the map (OpenStreetMap way 775440115), 6.4 m over the paving, silver underneath, grey square posts.
const CANOPY = [[912.5, 1643.7], [916.3, 1644.4], [940.3, 1649.4], [931.9, 1604.4], [892.4, 1600.3], [892.9, 1601.3], [907.4, 1632.5]];
const inside = ([x, z]) => {
  let c = false;
  for (let i = 0, j = CANOPY.length - 1; i < CANOPY.length; j = i++) {
    const [xi, zi] = CANOPY[i], [xj, zj] = CANOPY[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};

export function* plaza(t) {
  const { b, plain } = t, y = t.ground(916, 1625) + 6.4;
  b.use(0xaeb4b8, KIND.steel, { night: 0.4, lit: 0.04 });
  flat(b, CANOPY.map(([x, z]) => [x, y + 0.25, z]), UP);
  b.use(0xcfd3d5, KIND.panel, { night: 0.5, lit: 0.12 });
  flat(b, CANOPY.map(([x, z]) => [x, y, z]), DOWN);
  b.use(0x3c4146, KIND.paint, { night: 0.4 });
  CANOPY.forEach(([x, z], i) => {
    const [qx, qz] = CANOPY[(i + 1) % CANOPY.length];
    const quad = [[x, y, z], [qx, y, qz], [qx, y + 0.25, qz], [x, y + 0.25, z]];
    flat(b, quad, [qz - z, 0, x - qx]);
    flat(b, quad, [z - qz, 0, qx - x]);
  });
  yield;
  // Grey square posts in rows about 11 m apart. Not where the stairs and the way from Entrance A lie.
  b.use(0x7f868b, KIND.steel, { night: 0.4 });
  const step = plain ? 16 : 11;
  for (let x = 896; x < 942; x += step) {
    for (let z = 1606; z < 1650; z += step) {
      const p = [x + ((z / step) % 2) * 0.01, z];
      if (!inside(p) || Math.hypot(p[0] - 905, p[1] - 1632) < 6) continue;
      const ground = t.ground(...p);
      b.box(p[0] - 0.28, p[0] + 0.28, ground - 0.2, y, p[1] - 0.28, p[1] + 0.28, 'xXzZ');
      block(t, p[0], p[1], 0.28, 0.28, ground - 0.5, y);
    }
    yield;
  }
  // Big planters of pale concrete with shrubs, in two rows.
  for (const [px, pz] of [[900, 1612], [913, 1616], [926, 1620], [902, 1624], [920, 1636], [930, 1640]].slice(0, plain ? 3 : 6)) {
    const ground = t.ground(px, pz);
    b.use(0xb9b6ad, KIND.concrete, { night: 0.4 }).box(px - 1.6, px + 1.6, ground, ground + 0.7, pz - 0.8, pz + 0.8, 'xXYzZ');
    b.use(0x3d7a3a, KIND.paint, { night: 0.3, lit: 0.05 }).box(px - 1.4, px + 1.4, ground + 0.7, ground + 1.3, pz - 0.6, pz + 0.6, 'xXYzZ');
    block(t, px, pz, 1.6, 0.8, ground - 0.2, ground + 1.3);
  }
}

// ---------- Entrance B: the low building of dark glass with a glass band on top ----------

// The outline of the map (way 775440117, 6.8 m high here, see shared/stations.js). Dark glass below, a steel band, a lighter glass band on top.
const BUILDING = [[944.4, 1716.9], [942.3, 1710.5], [948.4, 1704.3], [951.2, 1701.1], [957.9, 1696.6], [967.3, 1724.3], [956.9, 1736.6], [955.4, 1733.2]];
export function* building(t) {
  const y = t.ground(950, 1712);
  clad(t, BUILDING, [957, 1717], y, [
    { to: y + 0.7, color: GRANITE, kind: KIND.tile, night: 0.4 },
    { to: y + 4.7, color: 0x2a3a42, kind: KIND.paint, night: 0.7, lit: 0.04, glow: 0.3, out: 0.1 },
    { to: y + 5.2, color: 0x8f979b, kind: KIND.steel, night: 0.4, out: 0.4 },
    { to: y + 6.8, color: 0x6f8f9f, kind: KIND.paint, night: 0.7, lit: 0.06, glow: 0.35, out: 0.1 },
  ], { panel: 3, off: 0.3 });
  yield;
}

// ---------- The Exchange TRX: dark glass shopfronts below, red-brown fins above ----------

// The east front of the mall, from the corner on the plaza to the middle of the long side (OpenStreetMap way 863227716).
const MALL = [[794.8, 1626.4], [867.3, 1652.2], [874.8, 1686.3], [880.2, 1710.9]];
export function* mallFront(t) {
  const y = t.ground(870, 1665), top = y + 27.4;
  clad(t, MALL, [820, 1700], y, [
    { to: y + 0.6, color: 0x2e2a28, kind: KIND.tile, night: 0.4 },
    { to: y + 7.4, color: 0x20292f, kind: KIND.paint, night: 0.7, lit: 0.04, glow: 0.32, out: 0.1 },
    { to: y + 8.3, color: 0x3a2a25, kind: KIND.paint, night: 0.4, out: 1.0 },
    { to: top - 0.6, color: (n) => (n % 2 ? 0x7a4a36 : 0x6a3f2f), kind: KIND.panel, night: 0.3, lit: 0.03, out: 0.4 },
    { to: top, color: 0x3a2a25, kind: KIND.paint, night: 0.4, out: 0.5 },
  ], { panel: 1.7, off: 0.5 });
  yield;
  // The name on the corner block that faces the plaza.
  nameOn(t, 'mall', MALL[1], MALL[2], [820, 1700], y + 9.4, 14, 1.85, { s: 0.38, off: 1.5, color: 0x3b2a25 });
  yield;
}

// ---------- small things close by ----------

// Bus stop and parked motorbikes with their green boxes, around Entrance B, along Persiaran TRX Timur.
export function* stopAndBikes(t) {
  const { plain } = t;
  busStop(t, 944.5, 1668.9, Math.PI, 'stopB', { buses: 'bus' });
  yield;
  motorbikes(t, [931, 1707], [931, 1722]);
  if (!plain) motorbikes(t, [927.5, 1709], [927.5, 1722]);
  yield;
}

// Bollards at the crossing in front of Entrance B and lamp posts in front of the mall.
export function* kerbs(t) {
  const { b, plain } = t;
  // Grey bollards along the kerb at the crossing.
  b.use(0x6c7378, KIND.steel, { night: 0.4 });
  for (const [x, z] of [[936, 1686], [936, 1688.5], [936, 1691], [929, 1698], [931.5, 1698], [934, 1698]].slice(0, plain ? 3 : 6)) {
    const y = t.ground(x, z);
    b.tube([x, y, z], [x, y + 0.85, z], 0.09, 0.09, 6, true);
  }
  // Lamp posts on the pavement in front of the mall.
  for (const [x, z] of [[884, 1664], [886, 1690], [888, 1716]].slice(0, plain ? 1 : 3)) {
    const y = t.ground(x, z);
    b.use(0x596066, KIND.steel, { night: 0.4 }).tube([x, y - 0.2, z], [x, y + 7.5, z], 0.09, 0.06, 6, true);
    b.use(LAMP, 0, { glow: 0.9 }).box(x - 0.45, x + 0.45, y + 7.5, y + 7.58, z - 0.1, z + 0.1, 'yxXzZ');
  }
}
