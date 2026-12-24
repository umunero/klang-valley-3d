// The covered walkway from the LRT station Plaza Rakyat to the bus terminal Pudu Sentral: about 150 m in real life, the only way in
// and out of that station. The map has it as plain footways on the ground (WALKWAY, 105 m, 2.2 m wide); this file puts the cover and
// the sides over them. The floor of the walkway is the ground: nobody is lifted, the map's ways stay where they are.
// Made from the pictures of a walking video ("Plaza Rakyat LRT to UTC Kuala Lumpur (Pudu Sentral)" by Jalan Jalan MRT, 2024/2025):
//  - the first stretch out of the station: a closed corridor with corrugated sides and roof (the video shows it under works; the look
//    after "revamp ahead" (The Star, December 2024) is NOT KNOWN, so it is plain);
//  - the main part: grey aluminium louvres to the roof on one side, louvres to the handrail and open wire mesh above on the other,
//    a shallow white roof on light grey steel trusses, tube lights, a post about every 3 m;
//  - the last 30 m beside the car park ramp of Pudu Sentral: a stainless railing with a yellow edge line on the car park side, a white
//    wall with grey columns on the other, a ceiling of dark brown slats under concrete beams, round lamps.
// NOT KNOWN (simplified): the real heights (the roof is taken 2.75 m above the floor at the posts, 3.1 m at the middle), the width
// (3 m inside), the lengths of the three stretches, the real sides of each stretch (taken from one picture of each), the colours
// (taken from the pictures), the mesh (a few wires stand for its small squares), the signs and the posters (none built: what they say is not known).
//
// WHERE: the station Plaza Rakyat has its exit stairs over the first 11 m of the map's footway (a covered stair that comes down at
// -1140.7, 1449.5, and the player is put 1.5 m beyond it). The cover therefore starts at START metres along the line, just beyond the foot of
// those stairs, and the first 3 m have a roof and posts only, so that people step in from the stairs.
// Walls that people bump into: BODY from the middle line, so the way is 2.6 m wide; none at the two ends (3 m each), none at the branch
// of the steps at (-1163, 1447) and none at the branch that leads on west at (-1193, 1401): 3 m on each side of those places, on the
// side where the branch leaves (the left, seen from the station). There is no post in those two openings either.
//
// Everything is built in bays of about 3 m along the line (10 m on weak devices); every bay and every cross-section knows its
// own ground, so the roof keeps its height above the floor and the floor strip, 2 cm above the ground, follows the land.
// The sides: left and right are seen walking from the station to Pudu Sentral.

import { KIND, cross } from '../../world/build.js';
import { UP, back, flat, mix } from '../../world/fronts.js';

export const boards = {}; // no names or pictures: what the signs there say is not known

// The middle line of the footways of the map: [x, z] in metres of the world.
export const WALKWAY = [[-1130, 1456], [-1134, 1455], [-1149, 1449], [-1158, 1453], [-1163, 1447], [-1181, 1419], [-1180, 1407], [-1187, 1403], [-1190, 1402], [-1193, 1401], [-1191, 1394]];

const HALF = 1.5; // from the middle line to the posts and the panels: 3 m inside
const BODY = 1.3; // from the middle line to the walls that people bump into: 2.6 m inside
const FLOOR_UP = 0.02; // the floor strip lies this high above the ground
const PATH = 1.15; // half the width of the map's footway (2.2 m, and a little more): the floor strip is not wider than this in an opening
const EAVE = 2.75, RIDGE = 3.1, OUT = 0.25; // roof under side at the posts and in the middle, above the floor; how far it reaches beyond the posts
const SLOPE = (RIDGE - EAVE) / HALF, HE = EAVE - OUT * SLOPE; // and its height at the edge
const RAIL = 1.1; // handrail height of the low louvres and of the railing
const CEILING = 2.72; // under side of the slats in the last stretch
const START = 15, PORCH = 3, HOLE = 3, END_STRETCH = 30; // metres: where the cover starts, open ends, openings at the branches, the slatted last stretch

// Lengths along the line.
const DIRS = WALKWAY.slice(1).map(([x, z], i) => {
  const l = Math.hypot(x - WALKWAY[i][0], z - WALKWAY[i][1]);
  return { l, tx: (x - WALKWAY[i][0]) / l, tz: (z - WALKWAY[i][1]) / l };
});
const CUM = DIRS.reduce((c, d) => [...c, c.at(-1) + d.l], [0]);
const LEN = CUM.at(-1);
const near = (s) => CUM.slice(1, -1).find((c) => Math.abs(c - s) < 0.5) ?? s; // places that are given meet the bends, if they lie close
const BRANCH = CUM[4], JUNCTION = CUM[9]; // the steps leave at (-1163, 1447); a footway leads on straight west at (-1193, 1401)
const B1 = near(BRANCH - HOLE), B2 = near(BRANCH + HOLE), J1 = near(JUNCTION - HOLE), SLATS = near(LEN - END_STRETCH), CAP = LEN - PORCH, OPEN1 = START + PORCH;

// What each side is in each part: closed: corrugated wall to the roof; low: louvres to the handrail and wire above; louvre: louvres to
// the roof; rail: a railing; wall: a white wall with columns; open: nothing. The first is the left side, the second the right.
const stretchOf = (s) => (s < B1 ? 'closed' : s < SLATS ? 'louvre' : 'slats');
const SIDES = { closed: ['closed', 'closed'], louvre: ['low', 'louvre'], slats: ['rail', 'wall'] };
const hole = (k, s) => s < OPEN1 || s > CAP || (k > 0 && ((s > B1 && s < B2) || s > J1));

// The colours, from the pictures. [colour, surface, night, lit]
const C = {
  floorClosed: [0x26282b, KIND.plain, 0.6], floorLouvre: [0x45484c, KIND.concrete, 0.6], floorSlats: [0x8d8c87, KIND.concrete, 0.45],
  wallOut: [0xd2c9b3, KIND.ribs, 0.4], wallIn: [0xc9c6bd, KIND.ribs, 0.6],
  roofClosed: [0x9a9ea1, KIND.ribs, 0.1], underClosed: [0x6f7377, KIND.ribs, 0.5, 0.06],
  roofLouvre: [0xe9ecec, KIND.ribs, 0.1], underLouvre: [0xeef0ef, KIND.ribs, 0.55, 0.12], roofSlats: [0x9d9c97, KIND.concrete, 0.1], underSlats: [0x8e8d89, KIND.concrete, 0.45],
  louvre: [0x8f979c, KIND.louver, 0.5], post: [0xb7bcbf, KIND.steel, 0.55], truss: [0xc9cdcf, KIND.steel, 0.55], wire: [0x2b3033, KIND.plain, 0.3],
  fascia: [0xaeb4b8, KIND.paint, 0.4], rail: [0xaeb4b8, KIND.steel, 0.55], steel: [0xc3c8cb, KIND.steel, 0.6],
  slats: [0x4a3425, KIND.louver, 0.55], beam: [0x9a9b97, KIND.concrete, 0.5], column: [0x8c8d89, KIND.concrete, 0.5], white: [0xdddcd6, KIND.concrete, 0.55],
  yellow: [0xe3b01e, KIND.paint, 0.6], lamp: 0xfff4dc,
};
const use = (b, [color, kind, night = 0, lit = 0]) => b.use(color, kind, { night, lit });

// ---------- the line: cross-sections every few metres ----------

// A cross-section of the walkway at s metres along the line. (mx, mz) is the mitre: a place d metres to the left of the middle is at
// x + d * mx, z + d * mz, also at a bend, where both sides stay d metres from their wall.
function section(ground, s) {
  const bend = CUM.findIndex((c, i) => i > 0 && i < DIRS.length && Math.abs(c - s) < 1e-6), found = DIRS.findIndex((_, i) => s < CUM[i + 1] - 1e-9);
  const c = bend > 0 ? bend : found < 0 ? DIRS.length - 1 : found, a = bend > 0 ? bend - 1 : c, d = DIRS[c], [px, pz] = WALKWAY[c];
  const x = px + d.tx * (s - CUM[c]), z = pz + d.tz * (s - CUM[c]);
  const na = [DIRS[a].tz, -DIRS[a].tx], nc = [d.tz, -d.tx], q = 1 + na[0] * nc[0] + na[1] * nc[1];
  return { s, x, z, mx: (na[0] + nc[0]) / q, mz: (na[1] + nc[1]) / q, y: ground(x, z), seg: c, tx: d.tx, tz: d.tz };
}

// The cross-sections and the bays between them. A bay has one stretch and one kind of side on each side.
function layout(ground, plain) {
  const step = plain ? 10 : 3.2;
  const raw = [START, LEN, OPEN1, B1, B2, SLATS, J1, CAP, ...CUM.slice(1, -1).filter((c) => c > START + 0.5)].sort((a, b) => a - b);
  const cuts = raw.filter((s, i) => !i || s - raw[i - 1] > 1e-6), ss = [cuts[0]];
  for (let i = 1; i < cuts.length; i++) {
    const n = Math.max(1, Math.ceil((cuts[i] - cuts[i - 1]) / step - 1e-6));
    for (let k = 1; k <= n; k++) ss.push(mix(cuts[i - 1], cuts[i], k / n));
  }
  const V = ss.map((s) => section(ground, s));
  const bays = V.slice(1).map((B, j) => {
    const A = V[j], sm = (A.s + B.s) / 2, stretch = stretchOf(sm), kinds = SIDES[stretch].map((kind, i) => (hole(i ? -1 : 1, sm) ? 'open' : kind));
    // (nx, nz): across the bay to the left, (tx, tz): along it
    const l = Math.hypot(B.x - A.x, B.z - A.z);
    return { j, A, B, sm, stretch, kinds, seg: A.seg, nx: (B.z - A.z) / l, nz: -(B.x - A.x) / l, tx: (B.x - A.x) / l, tz: (B.z - A.z) / l };
  });
  return { V, bays };
}

// ---------- small helpers ----------

const pt = (v, d, h) => [v.x + d * v.mx, v.y + h, v.z + d * v.mz];
const land = (t, v, d) => t.ground(v.x + d * v.mx, v.z + d * v.mz);
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const minus = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const both = (b, pts, to, uvs = null) => { flat(b, pts, to, uvs); flat(b, pts, back(to), uvs); };

// A thin flat strip from p to q, w wide, in the plane that has the direction `nrm` as its normal: seen from both sides.
function strip(b, p, q, w, nrm) {
  const e = norm(cross(nrm, minus(q, p))).map((v) => (v * w) / 2);
  both(b, [[p[0] + e[0], p[1] + e[1], p[2] + e[2]], [q[0] + e[0], q[1] + e[1], q[2] + e[2]], [q[0] - e[0], q[1] - e[1], q[2] - e[2]], [p[0] - e[0], p[1] - e[1], p[2] - e[2]]], nrm);
}

// An upright post with a square foot, on the ground at x, z. (tx, tz): the way along the walkway there. a, n: half its length along and across.
function post(b, x, z, tx, tz, a, n, y0, y1) {
  const p = (i, k, y) => [x + tx * a * i + tz * n * k, y, z + tz * a * i - tx * n * k];
  const ring = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (let i = 0; i < 4; i++) {
    const [[i0, k0], [i1, k1]] = [ring[i], ring[(i + 1) % 4]], mi = i0 + i1, mk = k0 + k1; // the middle of the side, seen from the middle of the post
    flat(b, [p(i0, k0, y0), p(i1, k1, y0), p(i1, k1, y1), p(i0, k0, y1)], [mi * tx + mk * tz, 0, mi * tz - mk * tx]);
  }
}

// ---------- the pieces ----------

// The floor: a dark strip 2 cm over the ground, 3 m wide (the map's footway is only 2.2 m wide). Where a side is open, the strip is
// only as wide as the footway, so that the steps and the footways of the map that leave there stay as they are.
// It is cut every 3 m, also on weak devices: the ground may not hide a strip that lies only 2 cm over it.
function floorOf(t, bay) {
  const { A, B } = bay, wl = bay.kinds[0] === 'open' ? PATH : HALF + 0.02, wr = bay.kinds[1] === 'open' ? PATH : HALF + 0.02;
  const n = Math.max(1, Math.ceil((B.s - A.s) / 3.2 - 1e-6)), c = (v, d, up = FLOOR_UP) => { const x = v.x + d * v.mx, z = v.z + d * v.mz; return [x, t.ground(x, z) + up, z]; };
  for (let i = 0; i < n; i++) {
    const P = i ? section(t.ground, mix(A.s, B.s, i / n)) : A, Q = i < n - 1 ? section(t.ground, mix(A.s, B.s, (i + 1) / n)) : B;
    use(t.b, bay.stretch === 'closed' ? C.floorClosed : bay.stretch === 'louvre' ? C.floorLouvre : C.floorSlats);
    // The joints of the concrete lie across the walkway: u runs along it, v across.
    flat(t.b, [c(P, wl), c(P, -wr), c(Q, -wr), c(Q, wl)], UP, [[P.s, wl], [P.s, -wr], [Q.s, -wr], [Q.s, wl]]);
    // The last stretch has a yellow line along the railing, as in the picture.
    if (bay.stretch === 'slats' && !t.plain) {
      use(t.b, C.yellow);
      flat(t.b, [c(P, 1.2, FLOOR_UP + 0.01), c(P, 1.08, FLOOR_UP + 0.01), c(Q, 1.08, FLOOR_UP + 0.01), c(Q, 1.2, FLOOR_UP + 0.01)], UP);
    }
  }
}

// The roof: two shallow slopes with their edge, corrugated in the first stretch, white sheet over the main part, concrete over the last.
// Its under side is seen from the street where it reaches beyond the posts.
function roofOf(t, bay) {
  const { A, B, stretch } = bay, { b } = t, E = HALF + OUT;
  const [top, under] = stretch === 'closed' ? [C.roofClosed, C.underClosed] : stretch === 'louvre' ? [C.roofLouvre, C.underLouvre] : [C.roofSlats, C.underSlats]; // over the slats the soffit is seen from the side only
  for (const k of [-1, 1]) {
    const face = (h) => [pt(A, k * E, HE + h), pt(A, 0, RIDGE + h), pt(B, 0, RIDGE + h), pt(B, k * E, HE + h)], uv = [[A.s, E], [A.s, 0], [B.s, 0], [B.s, E]]; // the folds run down the slope
    use(b, top);
    flat(b, face(0.06), UP, uv);
    if (under) {
      use(b, under);
      flat(b, face(0), [0, -1, 0], uv);
    }
    if (!t.plain) {
      use(b, C.fascia);
      flat(b, [pt(A, k * E, HE - 0.07), pt(B, k * E, HE - 0.07), pt(B, k * E, HE + 0.07), pt(A, k * E, HE + 0.07)], [k * bay.nx, 0, k * bay.nz]);
    }
  }
}

// A side of the bay: left k = 1, right k = -1.
function sideOf(t, bay, k, kind) {
  const { A, B } = bay, { b } = t, out = [k * bay.nx, 0, k * bay.nz], inside = back(out);
  const low = (v) => land(t, v, k * HALF) - 0.12, at = (v, y) => [v.x + k * HALF * v.mx, y, v.z + k * HALF * v.mz];
  const panel = (hi) => [at(A, low(A)), at(B, low(B)), at(B, hi(B)), at(A, hi(A))];
  if (kind === 'closed') {
    const pts = panel((v) => v.y + EAVE), uv = [[A.s, 0], [B.s, 0], [B.s, 1], [A.s, 1]];
    use(b, C.wallOut);
    flat(b, pts, out, uv);
    use(b, C.wallIn);
    flat(b, pts, inside, uv);
  } else if (kind === 'louvre' || kind === 'low') {
    // The slats run level: a new one every 10 cm of height, which is the same height on every bay.
    const hi = (v) => v.y + (kind === 'low' ? RAIL : EAVE);
    use(b, C.louvre);
    both(b, panel(hi), out, [[A.s, 2 * low(A)], [B.s, 2 * low(B)], [B.s, 2 * hi(B)], [A.s, 2 * hi(A)]]);
  } else if (kind === 'wall') {
    use(b, C.white);
    const hi = (v) => v.y + EAVE;
    both(b, panel(hi), out, [[A.s, low(A)], [B.s, low(B)], [B.s, hi(B)], [A.s, hi(A)]]);
  }
}

// Lamps under the roof: tubes in the first two stretches, round lamps (eight corners) in the last.
function lampOf(t, bay) {
  const { A, B, stretch } = bay, { b } = t;
  const x = (A.x + B.x) / 2, z = (A.z + B.z) / 2, y = (A.y + B.y) / 2;
  b.use(C.lamp, 0, { glow: 0.9 });
  if (stretch === 'slats') {
    const ring = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [x + 0.16 * Math.cos((i * Math.PI) / 4), y + CEILING - 0.01, z + 0.16 * Math.sin((i * Math.PI) / 4)]);
    flat(b, ring, [0, -1, 0]);
    return;
  }
  const la = 0.6, lw = 0.07, n = [bay.nx, bay.nz], c = (i, k) => [x + bay.tx * la * i + n[0] * lw * k, y + RIDGE - 0.1, z + bay.tz * la * i + n[1] * lw * k];
  flat(b, [c(1, 1), c(1, -1), c(-1, -1), c(-1, 1)], [0, -1, 0]);
}

// The ceiling of dark slats in the last stretch.
function slatsOf(t, bay) {
  const { A, B } = bay, { b } = t;
  use(b, C.slats);
  flat(b, [pt(A, HALF, CEILING), pt(B, HALF, CEILING), pt(B, -HALF, CEILING), pt(A, -HALF, CEILING)], [0, -1, 0], [[A.s, 2 * HALF], [B.s, 2 * HALF], [B.s, -2 * HALF], [A.s, -2 * HALF]]);
}

// A truss across: two rafters, a tie, a king post and two struts, flat strips of light grey steel.
function trussAt(t, v) {
  const { b } = t, L = pt(v, HALF, EAVE - 0.05), R = pt(v, -HALF, EAVE - 0.05), T = pt(v, 0, RIDGE - 0.05), M = pt(v, 0, EAVE - 0.05);
  const nrm = norm(cross(minus(R, L), UP));
  use(b, C.truss);
  for (const [p, q, w] of [[L, T, 0.08], [T, R, 0.08], [L, R, 0.07], [M, T, 0.06], [pt(v, 0.75, EAVE - 0.05), T, 0.05], [pt(v, -0.75, EAVE - 0.05), T, 0.05]]) strip(b, p, q, w, nrm);
}

// A concrete beam across the last stretch, under the ceiling of slats.
function beamAt(t, v) {
  const { b } = t, L = pt(v, HALF, 0), R = pt(v, -HALF, 0), nrm = norm(cross(minus(R, L), UP)), w = 0.16, low = CEILING - 0.34;
  use(b, C.beam);
  const c = (p, i, y) => [p[0] + nrm[0] * w * i, v.y + y, p[2] + nrm[2] * w * i];
  flat(b, [c(L, -1, low), c(R, -1, low), c(R, 1, low), c(L, 1, low)], [0, -1, 0]);
  for (const i of [-1, 1]) flat(b, [c(L, i, low), c(R, i, low), c(R, i, CEILING), c(L, i, CEILING)], [nrm[0] * i, 0, nrm[2] * i]);
}

// The posts of both sides at a cross-section. a, c: what the side is before and after it.
function postsAt(t, j, v, k, a, c) {
  const { b } = t, same = a === c;
  if (same && a === 'closed') return;
  if (k > 0 && (Math.abs(v.s - BRANCH) < 1e-6 || Math.abs(v.s - JUNCTION) < 1e-6)) return; // the steps and the footway leave here
  const x = v.x + k * HALF * v.mx, z = v.z + k * HALF * v.mz, y0 = t.ground(x, z) - 0.1, rail = a === 'rail' || c === 'rail';
  if (rail) {
    use(b, C.steel);
    post(b, x, z, v.tx, v.tz, 0.03, 0.03, y0, v.y + RAIL);
  }
  if (same && a === 'wall') {
    if (j % 2) return;
    use(b, C.column);
    post(b, x - k * 0.05 * v.mx, z - k * 0.05 * v.mz, v.tx, v.tz, 0.25, 0.22, y0, v.y + EAVE);
    return;
  }
  if (same && rail && j % 2) return;
  use(b, C.post);
  post(b, x, z, v.tx, v.tz, 0.055, 0.055, y0, v.y + EAVE + 0.02);
}

// Rails along a run of bays that lie on one straight piece of the line.
function railsOf(t, run, k) {
  const { b } = t, { from, to, kind } = run, seg = DIRS[from.seg], nrm = [k * seg.tz, 0, -k * seg.tx];
  const at = (v, d, h) => pt(v, k * d, h);
  if (kind === 'low') {
    use(b, C.rail);
    b.beam(at(from, HALF, RAIL + 0.03), at(to, HALF, RAIL + 0.03), 0.07, 0.05);
    if (!t.plain) {
      // The open wire mesh above the louvres: four wires along and thin upright wires about every 0.6 m (the real mesh has small squares,
      // about 12 cm: simplified).
      use(b, C.wire);
      for (const h of [1.45, 1.8, 2.15, 2.5]) strip(b, at(from, HALF, h), at(to, HALF, h), 0.014, nrm);
      const a = at(from, HALF, 0), c = at(to, HALF, 0), n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 0.6));
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n, x = mix(a[0], c[0], f), z = mix(a[2], c[2], f), y = mix(a[1], c[1], f);
        strip(b, [x, y + RAIL + 0.07, z], [x, y + EAVE - 0.04, z], 0.014, nrm);
      }
    }
  } else if (kind === 'louvre' && !t.plain) {
    use(b, C.rail);
    b.beam(at(from, HALF - 0.12, 1.0), at(to, HALF - 0.12, 1.0), 0.05, 0.05);
  } else if (kind === 'rail') {
    use(b, C.steel);
    b.beam(at(from, HALF, RAIL), at(to, HALF, RAIL), 0.05, 0.05);
    if (!t.plain) for (const h of [0.38, 0.74]) strip(b, at(from, HALF, h), at(to, HALF, h), 0.03, nrm);
  }
}

// The walls that people bump into, from 0.2 m below the ground to 2.4 m above it.
function wallsOf(t, bay, k) {
  const { A, B } = bay, x0 = A.x + k * BODY * A.mx, z0 = A.z + k * BODY * A.mz, x1 = B.x + k * BODY * B.mx, z1 = B.z + k * BODY * B.mz;
  const g0 = t.ground(x0, z0), g1 = t.ground(x1, z1);
  t.wall(x0, z0, x1, z1, Math.min(g0, g1) - 0.2, Math.max(g0, g1) + 2.4);
}

// Which stretch and which sides do the neighbours of a cross-section have?
const around = (bays, j, i) => {
  const before = bays[j - 1], after = bays[j];
  return [(before ?? after).kinds[i], (after ?? before).kinds[i]];
};

// Rails and wires run straight from one end to the other. A run of bays is cut where the ground leaves that line by more than 3 cm
// (the ground along the long piece sags by 11 cm), so that the rails keep their place on the panels. Gives pairs of cross-sections.
function straight(bays, list) {
  const from = bays[list[0]].A, to = bays[list.at(-1)].B;
  let worst = 0, cut = -1;
  for (let i = 0; i < list.length - 1; i++) {
    const v = bays[list[i]].B, d = Math.abs(v.y - mix(from.y, to.y, (v.s - from.s) / (to.s - from.s)));
    if (d > worst) [worst, cut] = [d, i];
  }
  if (worst <= 0.03) return [[from, to]];
  return [...straight(bays, list.slice(0, cut + 1)), ...straight(bays, list.slice(cut + 1))];
}

export function* walkway(t) {
  const { plain } = t, { V, bays } = layout(t.ground, plain);
  let n = 0;
  for (const bay of bays) {
    floorOf(t, bay);
    roofOf(t, bay);
    if (bay.stretch === 'slats') slatsOf(t, bay);
    bay.kinds.forEach((kind, i) => {
      sideOf(t, bay, i ? -1 : 1, kind);
      if (kind !== 'open') wallsOf(t, bay, i ? -1 : 1);
    });
    if (!plain) lampOf(t, bay);
    if (++n % 5 === 0) yield;
  }
  yield;
  for (const [j, v] of V.entries()) {
    for (const k of [1, -1]) postsAt(t, j, v, k, ...around(bays, j, k > 0 ? 0 : 1));
    const stretches = [bays[j - 1]?.stretch, bays[j]?.stretch];
    if (!plain && stretches.includes('louvre')) trussAt(t, v);
    if (stretches.includes('slats') && !plain) beamAt(t, v);
    if (j % 10 === 9) yield;
  }
  yield;
  for (const i of [0, 1]) {
    const k = i ? -1 : 1, runs = [];
    for (const bay of bays) {
      const last = runs.at(-1);
      if (last && last.seg === bay.seg && last.kind === bay.kinds[i] && last.bays.at(-1) === bay.j - 1) last.bays.push(bay.j);
      else runs.push({ seg: bay.seg, kind: bay.kinds[i], bays: [bay.j] });
    }
    for (const run of runs) {
      for (const [from, to] of straight(bays, run.bays)) {
        railsOf(t, { seg: run.seg, kind: run.kind, from, to }, k);
        if (run.kind === 'low') yield; // the mesh has many wires
      }
    }
  }
  yield;
}
