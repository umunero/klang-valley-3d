// Kuala Lumpur Convention Centre beside the KLCC park: two wings under roofs like leaves, an oval hall
// of green glass between them, and at the street a hall on columns with a curved front. Where every
// roof stands comes from the map (OpenStreetMap). Shapes, heights and colours were read off photos.

import { KIND } from '../world/build.js';
import { DOWN, UP, area, back, dot, flat, front, middle, mix, sheet, slab, wall } from '../world/fronts.js';

// Own surfaces, see paint below.
const GRANITE = 20, BAND = 21, GREEN = 22, ARCH = 23;

const COL = {
  rose: 0xc6a798, sill: 0xd9c0b4, leaf: 0xdde4e0, rim: 0xb7c5c1, under: 0x8f9b99, slat: 0x565c60, wave: 0x5d5a55, soffit: 0x8b8a85,
  steel: 0xe3e7e8, glass: 0x2c3a3b, green: 0x5b9888, roof: 0xc9cdc9, slate: 0x79858b, beige: 0xbfae90, dark: 0x33383a, white: 0xe9ebe9, column: 0xb9bdbd,
};

const RAD = Math.PI / 180;
const ORIGIN = [178, 440]; // as in shared/landmarks.js
const P = ([x, z]) => [x - ORIGIN[0], z - ORIGIN[1]];

const STONE = 11; // the glass begins here
const VALLEY = 19, TIP = 26.2, END = 18.5, FLAT = 17.6; // roofs: between two leaves, their tips, their ends, the flat ones

// The wings, from west to east. n leaves stand in a row. tip and end: where the ridge of a leaf begins and
// ends, as a share of its width and in metres out to the park. deep, shift: the same for the gap between two.
const WINGS = [
  { ...front(P([70.2, 325.0]), P([169.0, 427.3])), n: 8, tip: [0.45, 5.4], end: [0.39, -35.7], deep: -33.8, shift: -1 },
  { ...front(P([199.0, 438.6]), P([304.7, 417.7])), n: 6, tip: [0.47, 7], end: [0.557, -35.4], deep: -33.1, shift: 0.9 },
];
const [WEST, EAST] = WINGS;
const BLOCK = { from: 14, to: 167, far: -50.5, inner: -42, low: 5.2 }; // the flat part behind the west wing, on columns

// The glass front of the hall between the wings, and the rest of its outline.
const LOBBY = [[169.0, 427.3], [174.5, 430.8], [182.5, 432.4], [191.0, 434.0], [199.0, 438.6]].map(P);
const MIDDLE = [...LOBBY, ...[[205.7, 471.3], [196, 474.5], [179.7, 477.5], [172.9, 471.2], [161.8, 468.9], [144.4, 451.0]].map(P)];

// The oval hall: its middle, the way it points, and how far it reaches along and across.
const OVAL = { at: P([179.5, 447]), ahead: [0.3, -0.954], side: [0.954, 0.3], foot: [15, 11], head: [25, 16], rim: [26.6, 17.3] };

// The hall at the street. Its front is part of a circle.
const ARC = { at: P([171.9, 472.2]), r: 55.1, from: 144.8, to: 89.6 };
const onArc = (deg, r = ARC.r) => [ARC.at[0] + Math.cos(deg * RAD) * r, ARC.at[1] + Math.sin(deg * RAD) * r];

// ---------- a wing ----------

// The dark edge below the leaves goes up and down like a wave: highest below their tips.
const crest = (w, s) => 0.5 + 0.5 * Math.cos((s * w.n / w.long - w.tip[0]) * Math.PI * 2);
const edge = (w, s) => { const c = crest(w, s); return { low: 17.4 + 1.9 * c, top: 18.65 + 1.9 * c, out: 2.1 + 1.6 * c }; };

// The skin of leaf number k. side 0 or 1: its two halves. v: from the ridge (0) down to the gap (1), t: from the
// tip above the park (0) to its end on the flat roof (1). thin: how much lower, for its underside.
function skin(w, k, side, v, t, thin = 0) {
  const wide = w.long / w.n, u = thin ? v * 0.9 : v;
  const ridge = [(k + mix(w.tip[0], w.end[0], t)) * wide, mix(TIP, END, t ** 1.35), mix(w.tip[1], w.end[1], t)];
  const gap = [(k + side) * wide + w.shift * t, mix(VALLEY, FLAT + 0.1, t), mix(0, w.deep, t)];
  return w.at(mix(ridge[0], gap[0], u), gap[1] + (ridge[1] - gap[1]) * (1 - 0.62 * v - 0.38 * v * v) - thin, mix(ridge[2], gap[2], u));
}

const GABLE = -1.8; // metres out: where the slats below the tip stand

function leaf(b, w, k, nv, nt, all) {
  const deepAt = (v) => { const first = mix(w.tip[1], 0, v * 0.9), last = mix(w.end[1], w.deep, v * 0.9); return (first - GABLE) / (first - last); };
  const wide = w.long / w.n;
  for (const side of [0, 1]) {
    b.use(COL.leaf, KIND.ribs);
    sheet(b, nv, nt, (v, t) => skin(w, k, side, v, t), UP, (v, t) => [t * 41, v * wide * 0.62]);
    // the thick edge around the front
    b.use(COL.rim, KIND.panel, { night: 0.25 });
    sheet(b, nv, 1, (v, t) => skin(w, k, side, v, 0, t * 1.15), w.out);
    b.use(COL.under, KIND.panel, { night: 0.35 });
    if (all) sheet(b, nv, 1, (v, t) => skin(w, k, side, v, t * deepAt(v), 1.15), DOWN);
    b.use(COL.rim, KIND.paint);
    sheet(b, nv, 1, (v, t) => { const p = skin(w, k, side, v, 1); return t ? [p[0], FLAT - 0.6, p[2]] : p; }, back(w.out));
  }
  // dark slats fill the pointed arch
  const arch = [];
  for (let i = nv; i >= 0; i--) arch.push(skin(w, k, 0, i / nv, deepAt(i / nv), 1));
  for (let i = 1; i <= nv; i++) arch.push(skin(w, k, 1, i / nv, deepAt(i / nv), 1));
  b.use(COL.slat, KIND.louver, { night: 0.2 });
  flat(b, arch, w.out, arch.map((p) => [dot(p, w.along), p[1]]));
}

function wing(b, w, ground, all) {
  const wide = w.long / w.n, fine = all ? 8 : 2;
  const level = (s, o) => { const p = w.at(s, 0, o); return ground(p[0], p[2]); };
  for (let k = 0; k < w.n; k++) {
    leaf(b, w, k, all ? 5 : 2, all ? 8 : 3, all);
    const s0 = k * wide, s1 = s0 + wide, peak = s0 + w.tip[0] * wide, g = level(peak, 1);
    const x = (s) => s - peak + k * 100; // the pattern counts from the middle of each bay
    b.use(COL.rose, GRANITE, { night: 0.28 });
    flat(b, [w.at(s0, g - 2.5, 0.3), w.at(s1, g - 2.5, 0.3), w.at(s1, STONE, 0.3), w.at(s0, STONE, 0.3)], w.out, [[x(s0), -2.5], [x(s1), -2.5], [x(s1), STONE - g], [x(s0), STONE - g]]);
    b.use(COL.glass, BAND);
    for (let j = 0; j < fine; j++) {
      const a = s0 + (j / fine) * wide, c = s0 + ((j + 1) / fine) * wide, ya = edge(w, a).low + 0.3, yc = edge(w, c).low + 0.3;
      flat(b, [w.at(a, STONE, 0), w.at(c, STONE, 0), w.at(c, yc, 0), w.at(a, ya, 0)], w.out, [[x(a), 0], [x(c), 0], [x(c), yc - STONE], [x(a), ya - STONE]]);
    }
    if (!all) continue;
    // a steel roof over the doors
    b.use(COL.steel, KIND.steel, { night: 0.4 });
    slab(b, w, peak - 5, peak + 5, g + 3, g + 3.2, 0.3, 2.7);
  }
  if (all) {
    b.use(COL.sill, KIND.stone, { night: 0.2 });
    flat(b, [w.at(0, STONE, 0), w.at(w.long, STONE, 0), w.at(w.long, STONE, 0.3), w.at(0, STONE, 0.3)], UP);
  }
  // the wave
  const s = (u) => mix(-1.4, w.long + 1.4, u);
  b.use(COL.wave, KIND.panel, { night: 0.12 });
  sheet(b, w.n * fine, 1, (u, v) => { const e = edge(w, s(u)); return w.at(s(u), v ? e.top : e.low, e.out); }, w.out, (u, v) => [s(u), v * 1.25]);
  sheet(b, w.n * fine, 1, (u, v) => { const e = edge(w, s(u)); return v ? w.at(s(u), e.top + 0.3, GABLE - 0.2) : w.at(s(u), e.top, e.out); }, UP, (u, v) => [s(u), v * 4]);
  if (!all) return;
  b.use(COL.soffit, KIND.panel, { night: 0.7 });
  sheet(b, w.n * fine, 1, (u, v) => { const e = edge(w, s(u)); return v ? w.at(s(u), e.low + 0.3, 0) : w.at(s(u), e.low, e.out); }, DOWN, (u, v) => [s(u), v * 3]);

  // Steel props between the bays: two legs meet at the top of the stone and open again.
  b.use(COL.steel, KIND.steel, { night: 0.35 });
  for (let k = 0; k <= w.n; k++) {
    const at = k * wide;
    if ((w === WEST && k === w.n) || (w === EAST && k === 0)) continue; // here the middle hall begins
    const rod = (p, q) => b.tube(p, q, 0.17, 0.17, 6, false);
    for (const side of [-1, 1]) {
      const knee = w.at(at + side * 0.95, 10.4, 1.7);
      rod(w.at(at + side * 3.8, level(at + side * 3.8, 3) - 0.3, 3), knee);
      rod(knee, w.at(at + side * 3.6, edge(w, at + side * 3.6).low + 0.1, 1.9));
    }
    rod(w.at(at - 1, 10.4, 1.7), w.at(at + 1, 10.4, 1.7));
  }
}

// The ends and the back of the wings, and the flat part behind the west wing.
function behind(b, ground, all) {
  const low = (w, s, o) => { const p = w.at(s, 0, o); return ground(p[0], p[2]) - 2; };
  const side = (w, s, to) => {
    const g = low(w, s, -15);
    b.use(COL.rose, KIND.stone, { night: 0.15 });
    flat(b, [w.at(s, g, 0.3), w.at(s, g, w.deep), w.at(s, FLAT, w.deep), w.at(s, VALLEY, 0.3)], to);
  };
  side(WEST, 0, back(WEST.along));
  side(EAST, EAST.long, EAST.along);
  b.use(COL.beige, KIND.panel, { night: 0.12 });
  const rear = (w, s0, s1) => flat(b, [w.at(s0, low(w, s0, w.deep), w.deep), w.at(s1, low(w, s1, w.deep), w.deep), w.at(s1, FLAT, w.deep), w.at(s0, FLAT, w.deep)], back(w.out));
  rear(WEST, -1, BLOCK.from);
  rear(EAST, 0, EAST.long + 0.9);

  const { from, to, far, inner, low: under } = BLOCK, w = WEST, away = back(w.out);
  flat(b, [w.at(from, under, far), w.at(to, under, far), w.at(to, FLAT + 0.5, far), w.at(from, FLAT + 0.5, far)], away, [[from, under], [to, under], [to, FLAT + 0.5], [from, FLAT + 0.5]]);
  flat(b, [w.at(from, under, far), w.at(from, under, w.deep), w.at(from, FLAT + 0.5, w.deep), w.at(from, FLAT + 0.5, far)], back(w.along));
  b.use(COL.roof, KIND.concrete);
  flat(b, [w.at(from, FLAT, far), w.at(to, FLAT, far), w.at(to, FLAT, w.deep), w.at(from, FLAT, w.deep)], UP);
  b.use(COL.soffit, KIND.panel, { night: 0.5 });
  flat(b, [w.at(from, under, far), w.at(to, under, far), w.at(to, under, inner), w.at(from, under, inner)], DOWN);
  b.use(COL.dark, KIND.panel, { night: 0.4 });
  flat(b, [w.at(from, low(w, from, inner), inner), w.at(to, low(w, to, inner), inner), w.at(to, under, inner), w.at(from, under, inner)], away);
  if (!all) return;
  b.use(COL.column, KIND.concrete, { night: 0.25 });
  for (const s of posts()) b.tube(w.at(s, low(w, s, far + 1.6), far + 1.6), w.at(s, under, far + 1.6), 0.65, 0.65, 10, false);
}
const posts = () => Array.from({ length: 16 }, (_, i) => BLOCK.from + 3 + i * 9.6);

// ---------- the hall between the wings ----------

const round = (reach, turn, y) => {
  const c = Math.cos(turn), s = Math.sin(turn), { at, ahead, side } = OVAL;
  return [at[0] + ahead[0] * reach[0] * c + side[0] * reach[1] * s, y, at[1] + ahead[1] * reach[0] * c + side[1] * reach[1] * s];
};
const brim = (turn) => 24.6 + 1.3 * Math.cos(turn); // the roof rises towards the park

function hall(b, ground, all) {
  const g = Math.min(...LOBBY.map((p) => ground(...p))), centre = middle(MIDDLE);
  let x = 0;
  for (let i = 1; i < LOBBY.length; i++) {
    const p = LOBBY[i - 1], q = LOBBY[i], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.use(COL.glass, BAND);
    wall(b, p, q, g - 2, FLAT - 0.7, centre, [[x, -2], [x + long, -2], [x + long, FLAT - 0.7 - g], [x, FLAT - 0.7 - g]].map(([u, v]) => [u - 16, v - 1]));
    b.use(COL.rim, KIND.panel, { night: 0.3 });
    wall(b, p, q, FLAT - 0.7, FLAT + 0.6, centre);
    x += long;
  }
  b.use(COL.beige, KIND.panel, { night: 0.12 });
  for (let i = LOBBY.length; i < MIDDLE.length - 1; i++) wall(b, MIDDLE[i], MIDDLE[i + 1], ground(...MIDDLE[i]) - 2, FLAT + 0.5, centre);
  b.use(COL.roof, KIND.concrete);
  area(b, MIDDLE, FLAT, UP);

  // The oval: glass that leans outwards, and a wide flat roof.
  const n = all ? 40 : 14, turn = (u) => u * Math.PI * 2;
  const outward = (u) => { const p = round([1, 1], turn(u), 0); return [p[0] - OVAL.at[0], 0, p[2] - OVAL.at[1]]; };
  b.use(COL.green, GREEN, { night: 0.2 });
  sheet(b, n, 1, (u, v) => (v ? round(OVAL.head, turn(u), brim(turn(u))) : round(OVAL.foot, turn(u), FLAT - 0.2)), outward, (u, v) => [u * 132, v * 9]);
  b.use(COL.rim, KIND.panel, { night: 0.3 });
  sheet(b, n, 1, (u, v) => round(v ? OVAL.rim : OVAL.head, turn(u), brim(turn(u))), DOWN);
  b.use(COL.white, KIND.panel, { night: 0.2 });
  sheet(b, n, 1, (u, v) => round(OVAL.rim, turn(u), brim(turn(u)) + v * 0.75), outward);
  b.use(0x93a096, KIND.ribs);
  sheet(b, n, 2, (u, v) => round([OVAL.rim[0] * (1 - v), OVAL.rim[1] * (1 - v)], turn(u), mix(brim(turn(u)) + 0.75, 26.4, 1 - (1 - v) ** 2)), UP);

  // Two white shells lie on it like eyelids: [ahead, across] of their ends, and how far the inner edge bends in.
  for (const [ends, bend, turns] of [[[[23.7, -8], [-23.7, -6.7]], 4.4, [-27, -157]], [[[22.4, 7.75], [-24, 6]], -4.8, [27, 160]]]) {
    const { at, ahead, side } = OVAL, long = all ? 10 : 4;
    const base = (t) => mix(26.7, 24.9, t); // the roof is higher at the park
    const inner = (t) => {
      const a = mix(ends[0][0], ends[1][0], t), c = mix(ends[0][1], ends[1][1], t) + bend * 4 * t * (1 - t);
      return [at[0] + ahead[0] * a + side[0] * c, base(t) + 4 * Math.sin(Math.PI * t) ** 0.8, at[1] + ahead[1] * a + side[1] * c];
    };
    const outer = (t) => { const q = mix(turns[0], turns[1], t) * RAD; return round(OVAL.rim, q, brim(q) + 0.8); };
    const lid = (v, t) => { const p = outer(t), q = inner(t); return [mix(p[0], q[0], v), mix(p[1], q[1], Math.sin((v * Math.PI) / 2)), mix(p[2], q[2], v)]; };
    b.use(COL.white, KIND.ribs, { night: 0.15 });
    sheet(b, all ? 3 : 1, long, lid, UP, (v, t) => [t * 48, v * 12]);
    const inward = [side[0] * Math.sign(bend), 0, side[1] * Math.sign(bend)];
    sheet(b, 1, long, (v, t) => { const p = inner(t); return v ? [p[0], base(t) - 0.35, p[2]] : p; }, inward);
  }
}

// ---------- the hall at the street ----------

const CORNER = onArc(ARC.from), LAST = onArc(ARC.to), BACK = [[179.7, 477.5], [172.9, 471.2]].map(P), HINGE = P([161.8, 468.9]);

// Heights that change evenly: given at the corner, the far end of the curve, and where it meets the other halls.
function slope(corner, last, hinge) {
  const [ax, az] = CORNER, ux = LAST[0] - ax, uz = LAST[1] - az, vx = HINGE[0] - ax, vz = HINGE[1] - az, det = ux * vz - uz * vx;
  return (x, z) => {
    const dx = x - ax, dz = z - az;
    return corner + ((dx * vz - dz * vx) / det) * (last - corner) + ((ux * dz - uz * dx) / det) * (hinge - corner);
  };
}
const under = slope(8, 7.2, 6.4), over = slope(24.6, 22.6, 20.6);

// All sides that are seen, as a row of bays about 5 m wide: two places each.
function bays() {
  const sides = [];
  const line = (p, q) => { for (let i = 0; i < 10; i++) sides.push([i / 10, (i + 1) / 10].map((t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)])); };
  line(HINGE, CORNER);
  for (let i = 0; i < 10; i++) sides.push([i / 10, (i + 1) / 10].map((t) => onArc(mix(ARC.from, ARC.to, t))));
  line(LAST, BACK[0]);
  return sides;
}

const FOOT = [[163.5, 474.5], [144.4, 497], [152.3, 503.6], [161.7, 507.8], [170.6, 509.2], [176, 480]].map(P); // the entrance below it
const PILLARS = [...[140, 128, 116, 104, 93].map((a) => onArc(a, 50.6)), ...[[137.2, 498.5], [145.6, 490], [154, 481.5], [175.4, 495]].map(P)];

function street(b, ground, all) {
  const list = bays(), ring = [...list.map(([p]) => p), BACK[0], BACK[1]], centre = middle(ring);
  for (const [p, q] of list) {
    b.use(COL.green, ARCH, { night: 0.12 });
    wall(b, p, q, [under(...p), under(...q)], [over(...p), over(...q)], centre, [[-2.5, 0], [2.5, 0], [2.5, 16], [-2.5, 16]]);
  }
  b.use(COL.beige, KIND.panel);
  wall(b, BACK[0], BACK[1], FLAT - 1, [over(...BACK[0]), over(...BACK[1])], centre);
  b.use(COL.slate, KIND.ribs);
  area(b, ring, (x, z) => over(x, z) - 0.35, UP);
  b.use(COL.white, KIND.panel, { night: 0.75 });
  area(b, ring, under, DOWN);
  b.use(COL.glass, BAND);
  const inside = middle(FOOT);
  FOOT.forEach((p, i) => {
    const q = FOOT[(i + 1) % FOOT.length], g = ground(...p), half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    wall(b, p, q, g - 1, [under(...p), under(...q)], inside, [[-half, -1], [half, -1], [half, 6.5], [-half, 6.5]]);
  });
  if (!all) return;
  b.use(COL.column, KIND.concrete, { night: 0.5 });
  for (const p of PILLARS) b.tube([p[0], ground(...p) - 0.5, p[1]], [p[0], under(...p), p[1]], 0.8, 0.8, 12, false);

  // White steel in front of the glass: a post between two bays, and arms that meet above the middle of each bay.
  const up = ([x, z], share, by = 0.5) => {
    const dx = x - centre[0], dz = z - centre[1], d = Math.hypot(dx, dz);
    return [x + (dx / d) * by, mix(under(x, z), over(x, z), share), z + (dz / d) * by];
  };
  b.use(COL.steel, KIND.steel, { night: 0.3 });
  list.forEach(([p, q], i) => {
    const top = up([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 1), split = 0.45;
    b.beam(up(p, 0.02), up(p, split), 0.2);
    b.beam(up(p, split), top, 0.17);
    b.beam(up(q, split), top, 0.17);
    if (i === list.length - 1) b.beam(up(q, 0.02), up(q, split), 0.2);
    b.beam(up(p, 1.005, 0.35), up(q, 1.005, 0.35), 0.5, 0.4); // the bright line along the roof
  });
  b.use(COL.white, KIND.paint, { night: 0.3 });
  for (const [p] of list) b.beam(up(p, -0.01, 0.45), up(p, 0.09, 0.45), 0.55);
}

export default {
  id: 'convention',
  surfaces: ['ribs', 'concrete', 'steel', 'panel', 'louver', 'paint', 'stone'],

  near(b, { ground }) {
    for (const w of WINGS) wing(b, w, ground, true);
    behind(b, ground, true);
    hall(b, ground, true);
    street(b, ground, true);
  },

  far(b, { ground }) {
    for (const w of WINGS) wing(b, w, ground, false);
    behind(b, ground, false);
    hall(b, ground, false);
    street(b, ground, false);
  },

  solids({ wall: solid, ground }) {
    const plan = (p) => [p[0], p[2]];
    for (const w of WINGS) solid([w.at(0, 0, 0.3), w.at(w.long, 0, 0.3), w.at(w.long, 0, w.deep), w.at(0, 0, w.deep)].map(plan), -6, VALLEY);
    const { from, to, far, inner, low } = BLOCK, w = WEST;
    solid([w.at(from, 0, w.deep), w.at(to, 0, w.deep), w.at(to, 0, inner), w.at(from, 0, inner)].map(plan), -6, FLAT);
    solid([w.at(from, 0, w.deep), w.at(to, 0, w.deep), w.at(to, 0, far), w.at(from, 0, far)].map(plan), low, FLAT);
    solid(MIDDLE, -6, FLAT);
    solid(FOOT, -6, 8);
    solid(bays().map(([p]) => p), 6.4, 22);
    const post = ([x, z], r) => solid([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], ground(x, z) - 1, 8);
    for (const p of PILLARS) post(p, 0.7);
    for (const s of posts()) post(plan(w.at(s, 0, far + 1.6)), 0.55);
  },

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  if (own >= 20 && own <= 23) {
    vec2 w = max(fwidth(vM), 0.0004);
    vec3 base = lin(vPaint.rgb);
    vec4 big = texture2D(uNoise, vM * 0.021 + 0.37);
    float bay = floor((vM.x + 50.0) / 100.0), x = vM.x - bay * 100.0, y = vM.y;
    const vec3 LAMP = vec3(1.0, 0.80, 0.54);
    if (own == 20) {
      // Pink granite. x: metres from the middle of a bay, y: height above the ground.
      vec2 g = vec2(x / 1.4, y / 0.7), gw = w / vec2(1.4, 0.7);
      float tone = mix(hash(vec3(floor(g) + 40.0, bay + 7.0)), 0.5, smoothstep(0.3, 1.2, max(gw.x, gw.y)));
      float joint = 1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.022, 1.0, gw.y);
      vec3 col = base * (0.86 + 0.15 * tone + (big.b - 0.5) * 0.14) * (1.0 - joint * 0.35);
      col = mix(col, base * 1.22, once(y, 10.0, 10.8, w.y));
      // tall narrow windows, and an entrance in the middle
      float slit = once(abs(x), 5.6, 6.15, w.x) * once(y, 7.2, 9.7, w.y);
      float door = once(x, -4.6, 4.6, w.x) * once(y + abs(x) * 0.17, -20.0, 5.7, w.y);
      float bars = door * max(band(x / 1.15 + 0.5, 0.0, 0.075, w.x / 1.15), max(once(y, 2.4, 2.55, w.y), once(y, 3.0, 3.25, w.y)));
      float pane = max(slit, door) * (1.0 - bars);
      col = mix(col, vec3(0.36, 0.40, 0.40), bars);
      col = mix(col, vec3(0.030, 0.042, 0.042), pane);
      gloss = mix(0.10, 0.75, pane);
      glow += pane * LAMP * (0.03 + 0.55 * uNight) * (0.55 + 0.45 * hash(vec3(floor(x / 1.15 + 0.5), bay, 2.0)));
      diffuseColor.rgb = col;
    } else if (own == 21) {
      // Clear glass in front of a wide corridor. y: height above the stone.
      float bars = max(band(x / 1.78 + 0.5, 0.0, 0.055, w.x / 1.78), max(once(y, 0.0, 0.14, w.y), max(once(y, 1.45, 1.57, w.y), max(once(y, 4.0, 4.12, w.y), once(y, 6.55, 6.67, w.y)))));
      float r = hash(vec3(floor(x / 1.78 + 0.5), floor(y / 2.55), bay));
      vec3 col = mix(vec3(0.030, 0.042, 0.043) * (0.7 + 0.6 * r), vec3(0.16, 0.25, 0.23), once(y, 0.14, 1.45, w.y) * 0.8);
      float gold = once(x, -3.6, 0.9, w.x) * once(y, 1.57, 5.6, w.y) * step(0.5, hash(vec3(bay, 3.0, 1.0)));
      float weave = 0.6 + 0.4 * band(x / 0.36, 0.18, 0.82, w.x / 0.36);
      col = mix(col, vec3(0.30, 0.19, 0.055) * weave, gold * 0.7);
      col = mix(col, vec3(0.42, 0.46, 0.46), bars);
      float open = 1.0 - bars;
      gloss = mix(0.45, 0.85, open);
      glow += open * mix(LAMP * (0.02 + uNight * (0.16 + 0.05 * y) * (0.6 + 0.5 * r)), vec3(1.0, 0.66, 0.20) * (0.02 + 0.62 * uNight) * weave, gold);
      diffuseColor.rgb = col;
    } else if (own == 22) {
      // Green glass of the oval hall.
      float bars = max(band(vM.x / 1.65, 0.0, 0.05, w.x / 1.65), band(y / 1.5, 0.0, 0.045, w.y / 1.5));
      vec3 col = mix(base * (0.40 + 0.12 * big.b), vec3(0.50, 0.60, 0.56), bars);
      gloss = mix(0.75, 0.4, bars);
      glow += (1.0 - bars) * base * (0.03 + 0.85 * uNight);
      diffuseColor.rgb = col;
    } else {
      // The curved front: green glass in pointed arches, grey slats above and between them.
      float arm = mix(16.0, 7.2, abs(x) / 2.5);
      float between = smoothstep(-w.y, w.y, y - arm), high = once(y, 10.4, 40.0, w.y);
      float slats = max(between, high);
      float line = band(y / 0.34, 0.32, 1.0, w.y / 0.34);
      float joint = max(band(y / 1.15, 0.0, 0.055, w.y / 1.15), once(abs(x), 2.44, 2.6, w.x));
      vec3 pane = mix(base * (0.62 + 0.10 * big.b), vec3(0.55, 0.72, 0.66), joint * 0.7);
      vec3 col = mix(pane, mix(vec3(0.115, 0.125, 0.135), vec3(0.24, 0.26, 0.27), high * (1.0 - between)) * (0.45 + 0.6 * line), slats);
      float foot = once(y, -2.0, 1.25, w.y);
      col = mix(col, vec3(0.74, 0.76, 0.75), foot);
      float glass = (1.0 - slats) * (1.0 - foot);
      gloss = mix(0.12, 0.6, glass);
      glow += glass * base * (0.05 + 0.75 * uNight) * (0.75 + 0.25 * big.b);
      diffuseColor.rgb = col;
    }
  }
`,
};
