// The Exchange 106 (2019), 453.6 m, in the middle of the Tun Razak Exchange. A straight dark
// blue-grey glass tower: four flat curtain walls with fine steel fins, corners stepped back and
// rounded so the plan looks like a thick cross, a darker plant floor every nine floors and a
// 48 m crown of four clear glass screens that glow white at night. The plan follows OpenStreetMap.

import { KIND } from '../world/build.js';

// The tower is drawn in its own frame: p towards east-north-east, q towards south-south-east
// (it is turned 26.6 degrees). The main doors are on the -p side, facing west.
const C = 0.8944, S = 0.4472;
const CX = 0.25, CZ = 0.27;
const move = (p, y, q) => [CX + p * C + q * S, y, CZ - p * S + q * C];
const place = (p, q) => [CX + p * C + q * S, CZ - p * S + q * C];
const turned = (n) => [n[0] * C + n[1] * S, 0, -n[0] * S + n[1] * C];

const W = 30.6, D = 34.6; // half width along p and along q
const LOBBY = 12, FLOOR = 4.5, CROWN = 405.6, TOP = 453.6, DIP = 430, SLOT = 416;
const PLAZA = 0.55; // height of the granite base
const CEIL = LOBBY - 0.9; // underside of the tower above the lobby

// Own surfaces (see paint below).
const WALL = 20, CORNER = 21, SCREEN = 22, INSIDE = 23, FRAME = 24, GRANITE = 25, SOFFIT = 26;

const COL = {
  glass: 0x283745, corner: 0x2b3c4c, screen: 0x8ea6ba, steel: 0xa3aaaf, frame: 0xbcc3c8,
  stone: 0xb7b0a3, granite: 0x99948b, darkStone: 0x4b4a48, pane: 0x6f8a96, dark: 0x2c3238,
  roof: 0x6f757a, plant: 0x565d63, leaf: 0x3f5a34, soil: 0x40362b, lamp: 0xf0e2bd, wood: 0x6b5138,
};

// ---------- the plan ----------

// Corner of the plan: how far in from the next face (a) and from this face (b).
const E1 = 14.5, E2 = 10.5, STEP = 2.1;
const RADIUS = E2 - STEP * 2;
// The four faces in the order they are walked: which way each looks, (p, q).
const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]];

// The outline as a list of edges, with the way each end looks and metres along it for the paint.
function outline(w, d, round = 10) {
  const half = (n) => (n[0] ? w : d);
  const edges = [];
  const list = [];
  FACES.forEach((n, i) => {
    const m = FACES[(i + 1) % 4];
    // a point of this corner, and the same point seen from the next face
    const at = (a, b) => [n[0] * (half(n) - b) + m[0] * (half(m) - a), n[1] * (half(n) - b) + m[1] * (half(m) - a)];
    const span = half(m); // half length of this face
    const next = half(n); // half length of the next face
    // side: the short return of a step
    const line = (a0, b0, a1, b1, out, u0, u1, side = false) =>
      list.push({ p: at(a0, b0), q: at(a1, b1), np: out, nq: out, u0, u1, kind: WALL, side, face: i });
    line(E1, 0, E1, STEP, m, 0, STEP, true);
    line(E1, STEP, E2, STEP, n, span - E1, span - E2);
    line(E2, STEP, E2, STEP * 2, m, STEP, STEP * 2, true);
    for (let k = 0; k < round; k++) {
      const t0 = (k / round) * (Math.PI / 2), t1 = ((k + 1) / round) * (Math.PI / 2);
      const point = (t) => [E2 - RADIUS * Math.sin(t), E2 - RADIUS * Math.cos(t)];
      const look = (t) => [n[0] * Math.cos(t) + m[0] * Math.sin(t), n[1] * Math.cos(t) + m[1] * Math.sin(t)];
      const [a0, b0] = point(t0), [a1, b1] = point(t1);
      list.push({ p: at(a0, b0), q: at(a1, b1), np: look(t0), nq: look(t1), u0: t0 * RADIUS, u1: t1 * RADIUS, kind: CORNER, face: i });
    }
    const back = [-n[0], -n[1]];
    line(STEP * 2, E2, STEP, E2, n, STEP * 2, STEP, true);
    line(STEP, E2, STEP, E1, m, -(next - E2), -(next - E1));
    line(STEP, E1, 0, E1, back, STEP, 0, true);
  });
  // the flat middle of each face lies between two corners
  const per = list.length / 4;
  for (let i = 0; i < 4; i++) {
    const from = list[i * per + per - 1], to = list[((i + 1) % 4) * per];
    const n = FACES[(i + 1) % 4], h = half(FACES[(i + 2) % 4]) - E1;
    edges.push(...list.slice(i * per, i * per + per), { p: from.q, q: to.p, np: n, nq: n, u0: -h, u1: h, kind: WALL, face: (i + 1) % 4, middle: true });
  }
  return edges;
}

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// An upright strip along one edge; the tops may differ at both ends.
function strip(b, e, y0, y1, y2 = y1, flip = false) {
  const pts = [[e.p[0], y0, e.p[1]], [e.q[0], y0, e.q[1]], [e.q[0], y2, e.q[1]], [e.p[0], y1, e.p[1]]];
  let normals = [turned(e.np), turned(e.nq), turned(e.nq), turned(e.np)];
  const uvs = [[e.u0, y0], [e.u1, y0], [e.u1, y2], [e.u0, y1]];
  if (flip) {
    pts.reverse();
    uvs.reverse();
    normals = normals.reverse().map((n) => [-n[0], -n[1], -n[2]]);
  }
  b.face(pts, normals, uvs);
}

// A level area inside an outline; every point of the plan can be seen from the middle.
function lid(b, edges, y, up = true) {
  for (const e of edges) {
    const tri = [[0, y, 0], [e.p[0], y, e.p[1]], [e.q[0], y, e.q[1]]];
    b.face(up ? tri : tri.reverse());
  }
}

// ---------- the shaft ----------

function shaft(b, edges, from) {
  for (const e of edges) {
    b.use(e.kind === CORNER ? COL.corner : COL.glass, e.kind);
    strip(b, e, from, CROWN);
  }
}

// Steel posts on every outer corner of the steps: the lines people see from far away.
function posts(b, edges) {
  b.use(COL.steel, KIND.steel);
  for (const e of edges) {
    if (!e.middle) continue;
    for (const [p, side] of [[e.p, -1], [e.q, 1]]) {
      const n = e.np, t = [n[1], -n[0]];
      const x = p[0] + n[0] * 0.1 - t[0] * side * 0.12, z = p[1] + n[1] * 0.1 - t[1] * side * 0.12;
      b.box(x - 0.2, x + 0.2, LOBBY, CROWN, z - 0.2, z + 0.2, 'xXzZ');
    }
  }
}

// Real fins on the lower floors, where they can be seen from the street; above they are painted.
function fins(b, edges) {
  b.use(COL.steel, KIND.steel);
  const top = LOBBY + FLOOR * 8;
  for (const e of edges) {
    if (!e.middle) continue;
    const len = e.u1 - e.u0, n = e.np, t = [n[1], -n[0]];
    for (let u = Math.ceil((e.u0 + 0.6) / 3) * 3; u < e.u1 - 0.5; u += 3) {
      const [x, z] = lerp(e.p, e.q, (u - e.u0) / len);
      const at = (o, s) => [x + n[0] * o + t[0] * s, z + n[1] * o + t[1] * s];
      const a = at(-0.02, -0.06), c = at(0.34, 0.06);
      b.box(Math.min(a[0], c[0]), Math.max(a[0], c[0]), LOBBY, top, Math.min(a[1], c[1]), Math.max(a[1], c[1]));
    }
  }
}

// The steel rim where the floors end and the crown begins, and the one above the lobby.
function belts(b, w, d, round) {
  for (const [y0, y1, out] of [[CEIL, LOBBY + 0.15, 0.35], [CROWN - 1.2, CROWN + 0.1, 0.3]]) {
    const big = outline(w + out, d + out, round), small = outline(w - 0.2, d - 0.2, round);
    b.use(COL.steel, y0 > LOBBY ? FRAME : KIND.steel);
    big.forEach((e, i) => {
      strip(b, e, y0, y1);
      const s = small[i];
      b.face([[e.p[0], y1, e.p[1]], [e.q[0], y1, e.q[1]], [s.q[0], y1, s.q[1]], [s.p[0], y1, s.p[1]]]);
      b.face([[s.p[0], y0, s.p[1]], [s.q[0], y0, s.q[1]], [e.q[0], y0, e.q[1]], [e.p[0], y0, e.p[1]]]);
    });
  }
}

// ---------- the crown ----------

// Cuts the outline into short pieces, with the height of the screen top at both ends.
// Each screen wraps one corner: highest there, scooping down to a slot in the middle of each side.
function screens(outer, inner, piece) {
  const length = (e) => Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]);
  // metres round the outline, not counting the returns of the steps, so the top line stays smooth
  const run = (e) => (e.side ? 0 : length(e));
  const start = [], total = outer.reduce((s, e) => { start.push(s); return s + run(e); }, 0);
  const middles = [], peaks = [];
  const per = outer.length / 4;
  outer.forEach((e, i) => {
    if (e.middle) middles.push(start[i] + length(e) / 2);
    if (e.kind === CORNER && outer[i - 1].kind !== CORNER) {
      let n = i, len = 0;
      while (outer[n].kind === CORNER) len += length(outer[n++]);
      peaks[Math.floor(i / per)] = start[i] + len / 2;
    }
  });
  const around = (a) => ((a % total) + total) % total;
  const near = (a, b) => Math.min(around(a - b), around(b - a));
  const height = (s) => {
    let k = 0;
    for (let i = 1; i < 4; i++) if (near(s, peaks[i]) < near(s, peaks[k])) k = i;
    // the middle of the side this point lies on, towards which the top falls
    const ahead = around(s - peaks[k]) < total / 2;
    let span = total;
    for (const m of middles) {
      const d = ahead ? around(m - peaks[k]) : around(peaks[k] - m);
      span = Math.min(span, d);
    }
    const t = Math.max(0, 1 - near(s, peaks[k]) / span);
    return DIP + (TOP - DIP) * t ** 1.6;
  };
  const out = [];
  outer.forEach((e, i) => {
    const f = inner[i], len = length(e);
    let cuts = [0, 1];
    if (e.middle) {
      // leave the slot open in the middle of the side
      const gap = 2.6 / len;
      const n = Math.max(1, Math.ceil((len / 2 - 2.6) / piece));
      const left = Array.from({ length: n + 1 }, (_, k) => (k / n) * (0.5 - gap));
      cuts = [...left, ...left.map((t) => 1 - t).reverse()];
    }
    const part = (edge, t0, t1) => ({
      p: lerp(edge.p, edge.q, t0), q: lerp(edge.p, edge.q, t1), np: edge.np, nq: edge.nq, kind: edge.kind, side: edge.side,
      u0: edge.u0 + (edge.u1 - edge.u0) * t0, u1: edge.u0 + (edge.u1 - edge.u0) * t1,
    });
    for (let k = 1; k < cuts.length; k++) {
      const t0 = cuts[k - 1], t1 = cuts[k];
      if (t0 < 0.5 && t1 > 0.5 && e.middle) continue; // the slot
      out.push({
        e: part(e, t0, t1), f: part(f, t0, t1),
        h0: height(start[i] + run(e) * t0), h1: height(start[i] + run(e) * t1),
        ends: e.middle ? [t0 > 0.5 && cuts[k - 2] < 0.5, t1 < 0.5 && cuts[k + 1] > 0.5] : [false, false],
        face: e.face,
      });
    }
  });
  return out;
}

function crown(b, detail) {
  const fine = detail === 'near';
  const outer = outline(W, D, fine ? 10 : 3), inner = outline(W - 0.9, D - 0.9, fine ? 10 : 3);
  const parts = screens(outer, inner, fine ? 2.6 : 8);
  for (const s of parts) {
    const { e, f, h0, h1 } = s;
    b.use(COL.screen, SCREEN);
    strip(b, e, CROWN, h0, h1);
    b.use(COL.screen, INSIDE);
    strip(b, f, CROWN, h0, h1, true);
    // steel rim along the top
    b.use(COL.frame, FRAME);
    b.face([[e.p[0], h0, e.p[1]], [e.q[0], h1, e.q[1]], [f.q[0], h1, f.q[1]], [f.p[0], h0, f.p[1]]]);
    if (fine) {
      const lift = (p, n, h) => [p[0] + n[0] * 0.12, h - 0.2, p[1] + n[1] * 0.12];
      b.beam(lift(e.p, e.np, h0), lift(e.q, e.nq, h1), 0.45, 0.6);
    }
    // the sides of the slots
    s.ends.forEach((open, k) => {
      if (!open) return;
      const o = k ? e.q : e.p, n = k ? f.q : f.p, h = k ? h1 : h0;
      const side = [[o[0], CROWN, o[1]], [n[0], CROWN, n[1]], [n[0], h, n[1]], [o[0], h, o[1]]];
      b.face(k ? side : side.reverse());
      if (fine) b.beam([o[0] + e.np[0] * 0.1, CROWN, o[1] + e.np[1] * 0.1], [o[0] + e.np[0] * 0.1, h, o[1] + e.np[1] * 0.1], 0.45, 0.45);
    });
  }
  roofTop(b, detail);
}

// Plant rooms in the middle of the roof and the steel that holds the screens.
function roofTop(b, detail) {
  b.use(COL.roof, KIND.concrete);
  lid(b, outline(W - 0.4, D - 0.4, detail === 'near' ? 10 : 3), CROWN - 0.05);
  b.use(COL.plant, KIND.louver, { night: 0.25 });
  b.box(-13, 13, CROWN - 0.1, 421, -15, 15, 'xXzZ');
  b.use(COL.roof, KIND.ribs);
  b.box(-13.3, 13.3, 421, 421.8, -15.3, 15.3);
  b.use(COL.plant, KIND.panel, { night: 0.35 });
  b.box(-7, 7, 421.8, 428, -8, 8, 'xXzZY');
  b.use(COL.frame, FRAME);
  const thick = detail === 'near' ? 0.6 : 1.1;
  for (const sp of [-1, 1]) {
    for (const sq of [-1, 1]) {
      // to the peak of each corner: two struts and a long brace
      const peak = (y) => [sp * (W - 6.6), y, sq * (D - 6.6)];
      b.beam([sp * 13, CROWN, sq * 15], peak(436), thick);
      b.beam([sp * 13, 421.4, sq * 15], peak(421.4), thick);
      b.beam(peak(CROWN), peak(447), thick + 0.2);
      if (detail !== 'near') continue;
      b.beam([sp * 13, 421.4, sq * 15], peak(447), 0.4);
      b.beam(peak(436), [sp * 7, 428, sq * 8], 0.4);
      // to the sides of the slots
      for (const y of [414, 424]) {
        b.beam([sp * 13, y, sq * 3], [sp * (W - 0.9), y, sq * 3], 0.35);
        b.beam([sp * 3, y, sq * 15], [sp * 3, y, sq * (D - 0.9)], 0.35);
      }
    }
  }
  if (detail !== 'near') return;
  // the window cleaners' crane
  b.use(0x9a9f9f, KIND.paint);
  b.box(-2.5, 2.5, 428, 430.2, -2, 2);
  b.tube([0, 430, 0], [0, 433, 0], 0.8, 0.8, 12);
  b.beam([-4, 433, 0], [13, 437.5, 0], 0.7, 0.9);
  b.beam([13, 437.5, 0], [13, 434, 0], 0.15);
  b.box(-5.4, -3.4, 431.6, 433.6, -1.2, 1.2);
  b.use(0xb13c32, KIND.paint, { glow: 0.35 });
  b.box(-0.3, 0.3, 433.4, 434.2, -0.3, 0.3);
}

// ---------- the foot ----------

const LW = W - 3, LD = D - 3, CUT = 9; // the lobby glass stands back behind the columns
const LOBBY_PLAN = [
  [-LW + CUT, LD], [LW - CUT, LD], [LW, LD - CUT], [LW, -LD + CUT],
  [LW - CUT, -LD], [-LW + CUT, -LD], [-LW, -LD + CUT], [-LW, LD - CUT],
];
const COLUMNS = [
  ...[-13.5, -4.5, 4.5, 13.5].flatMap((p) => [[p, D - 1.3], [p, -D + 1.3]]),
  ...[-16.5, -8.2, 0, 8.2, 16.5].flatMap((q) => [[W - 1.3, q], [-W + 1.3, q]]),
  ...[1, -1].flatMap((sp) => [1, -1].map((sq) => [sp * (W - 7), sq * (D - 7)])),
];
const DOORS = [-4.1, 4.1]; // revolving doors in the west wall, by q

function lobby(b, glass) {
  // ceiling under the tower
  b.use(0xc0beb6, SOFFIT, { night: 1, lit: 0.08 });
  lid(b, outline(W - 0.1, D - 0.1, 10), CEIL, false);
  // round columns clad in steel, with a stone foot
  for (const [p, q] of COLUMNS) {
    b.use(0x92999e, KIND.steel, { night: 0.7 });
    b.tube([p, PLAZA, q], [p, CEIL, q], 0.6, 0.6, 20, false);
    b.use(COL.darkStone, KIND.tile);
    b.tube([p, -1.5, q], [p, PLAZA + 0.45, q], 0.72, 0.72, 20);
  }
  lobbyGlass(b, glass);
  lobbyRoom(b);
  for (const q of DOORS) revolving(b, glass, -LW, q);
  // glass double doors on the other three sides
  for (const [p, q, n] of [[LW, 0, [1, 0]], [0, LD, [0, 1]], [0, -LD, [0, -1]]]) doors(b, p, q, n);
}

// Tall clear panes on thin steel posts.
function lobbyGlass(b, glass) {
  LOBBY_PLAN.forEach((p, i) => {
    const q = LOBBY_PLAN[(i + 1) % LOBBY_PLAN.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.round(len / 2.4));
    const out = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len];
    glass.use(COL.pane);
    for (let k = 0; k < n; k++) {
      const a = lerp(p, q, k / n), c = lerp(p, q, (k + 1) / n), m = lerp(a, c, 0.5);
      const door = m[0] < -LW + 0.1 && DOORS.some((d) => Math.abs(m[1] - d) < 2.2);
      const low = door ? 3.6 : PLAZA;
      glass.face([[a[0], low, a[1]], [c[0], low, c[1]], [c[0], CEIL, c[1]], [a[0], CEIL, a[1]]]);
    }
    b.use(COL.steel, KIND.steel);
    for (let k = 0; k <= n; k++) {
      const a = lerp(p, q, k / n);
      if (a[0] < -LW + 0.1 && DOORS.some((d) => Math.abs(a[1] - d) < 1.8)) continue;
      b.beam([a[0] + out[0] * 0.08, PLAZA, a[1] + out[1] * 0.08], [a[0] + out[0] * 0.08, CEIL, a[1] + out[1] * 0.08], 0.09, 0.24);
    }
    for (const [y, h] of [[PLAZA + 0.1, 0.2], [3.7, 0.16], [7.6, 0.1]]) b.beam([p[0] + out[0] * 0.1, y, p[1] + out[1] * 0.1], [q[0] + out[0] * 0.1, y, q[1] + out[1] * 0.1], 0.12, h);
  });
}

// What is seen through the glass: the stone core with its lifts, the desk and the lamps.
function lobbyRoom(b) {
  // its own polished floor, which stays bright after dark
  b.use(0xaaa498, KIND.tile, { night: 0.75 });
  b.face(LOBBY_PLAN.map(([p, q]) => [p * 0.995, PLAZA + 0.04, q * 0.995]));
  b.use(COL.stone, KIND.stone, { night: 1, lit: 0.14 });
  b.box(-13, 13, PLAZA, CEIL - 0.05, -17, 17, 'xXzZ');
  b.use(COL.darkStone, KIND.tile, { night: 0.2 });
  b.box(-13.15, 13.15, PLAZA, PLAZA + 1, -17.15, 17.15, 'xXzZY');
  // lift doors on the west and east side of the core
  for (const side of [-1, 1]) {
    for (let q = -11.2; q <= 11.3; q += 4.48) {
      b.use(COL.darkStone, KIND.tile, { night: 0.25 });
      b.box(side * 13.02, side * 13.14, PLAZA, 4.1, q - 1.25, q + 1.25);
      b.use(COL.steel, KIND.steel, { night: 0.55 });
      b.box(side * 13.1, side * 13.2, PLAZA, 3.6, q - 0.86, q - 0.02);
      b.box(side * 13.1, side * 13.2, PLAZA, 3.6, q + 0.02, q + 0.86);
    }
  }
  // tall dark recesses with lit edges in the other two walls of the core
  for (const side of [-1, 1]) {
    for (const p of [-8.4, -2.8, 2.8, 8.4]) {
      b.use(COL.darkStone, KIND.tile, { night: 0.5 });
      b.box(p - 1.3, p + 1.3, PLAZA + 1, 9.2, side * 17.02, side * 17.14);
      b.use(COL.lamp, KIND.plain, { glow: 0.3 });
      b.box(p - 1.42, p - 1.34, PLAZA + 1, 9.2, side * 17.02, side * 17.1);
      b.box(p + 1.34, p + 1.42, PLAZA + 1, 9.2, side * 17.02, side * 17.1);
    }
  }
  // wooden reception desk with a stone top, facing the doors
  b.use(COL.wood, KIND.louver, { night: 0.5 });
  b.box(-19.4, -18.2, PLAZA, 1.6, -5, 5);
  b.use(COL.stone, KIND.tile, { night: 0.5 });
  b.box(-19.6, -18, 1.6, 1.72, -5.2, 5.2);
  // a screen of timber slats behind the desk, gates before the lifts and trees in pots
  b.use(COL.wood, KIND.plain, { night: 1, lit: 0.14 });
  for (let q = -6.4; q <= 6.41; q += 0.64) b.box(-13.45, -13.18, PLAZA + 1, 8.2, q - 0.11, q + 0.11, 'xzZyY');
  b.use(COL.darkStone, KIND.tile, { night: 0.3 });
  b.box(-13.3, -13.14, 8.2, 8.55, -6.8, 6.8, 'xzZyY');
  for (const q of [-12.4, -10.9, -9.4, 9.4, 10.9, 12.4]) {
    b.use(COL.steel, KIND.steel, { night: 0.45 });
    b.box(-17, -15.6, PLAZA, PLAZA + 1, q - 0.14, q + 0.14, 'xXzZY');
  }
  for (const [p, q] of [[-19, -22], [-19, 22], [19, -22], [19, 22]]) {
    b.use(COL.darkStone, KIND.tile, { night: 0.3 });
    b.tube([p, PLAZA, q], [p, PLAZA + 0.9, q], 0.7, 0.85, 16);
    b.use(COL.soil, KIND.cloth, { night: 0.3 });
    b.tube([p, PLAZA + 0.9, q], [p, PLAZA + 2.6, q], 0.09, 0.07, 8, false);
    b.use(COL.leaf, KIND.cloth, { night: 0.45 });
    shrub(b, p, PLAZA + 2.4, q, 1.1);
  }
  // rows of lamps in the ceiling
  b.use(COL.lamp, KIND.plain, { glow: 0.55 });
  for (let p = -23; p <= 23; p += 3.8) {
    for (let q = -27; q <= 27; q += 3.8) {
      if ((Math.abs(p) < 13.6 && Math.abs(q) < 17.6) || Math.abs(p) + Math.abs(q) > LW + LD - CUT - 1.5) continue;
      b.face([[p - 0.22, CEIL - 0.03, q - 0.22], [p + 0.22, CEIL - 0.03, q - 0.22], [p + 0.22, CEIL - 0.03, q + 0.22], [p - 0.22, CEIL - 0.03, q + 0.22]]);
    }
  }
}

// Two pairs of doors in steel frames under a small hood; n points out of the wall.
function doors(b, p, q, n) {
  const t = [n[1], -n[0]];
  const box = (s0, s1, y0, y1, o0, o1) => {
    const a = [p + t[0] * s0 + n[0] * o0, q + t[1] * s0 + n[1] * o0], c = [p + t[0] * s1 + n[0] * o1, q + t[1] * s1 + n[1] * o1];
    b.box(a[0], c[0], y0, y1, a[1], c[1]);
  };
  b.use(COL.dark, KIND.steel);
  for (const s of [-2.3, -1.15, 0, 1.15, 2.3]) box(s - 0.05, s + 0.05, PLAZA, 3.1, 0.02, 0.24);
  box(-2.35, 2.35, 2.95, 3.12, 0.02, 0.26);
  b.use(COL.steel, KIND.steel);
  for (const s of [-1.28, -1.02, 1.02, 1.28]) box(s - 0.025, s + 0.025, PLAZA + 0.75, PLAZA + 1.45, 0.24, 0.32);
  b.use(COL.frame, KIND.panel, { night: 0.5 });
  box(-3, 3, 3.45, 3.7, 0, 1.6);
  b.use(COL.lamp, KIND.plain, { glow: 0.55 });
  box(-2.6, 2.6, 3.43, 3.46, 1.15, 1.35);
}

// A round bush of two cones, tip to tip.
function shrub(b, p, y, q, r, sides = 10) {
  b.tube([p, y, q], [p, y + r * 0.7, q], r * 0.8, r, sides, false);
  b.tube([p, y + r * 0.7, q], [p, y + r * 1.25, q], r, r * 0.25, sides);
}

// A revolving door: a glass drum with four wings under a steel cap.
function revolving(b, glass, p, q) {
  const r = 1.7, n = 20;
  glass.use(COL.pane);
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2;
    if (Math.abs(Math.cos((t0 + t1) / 2)) > 0.72) continue; // the way in and out
    const a = [p + r * Math.cos(t0), q + r * Math.sin(t0)], c = [p + r * Math.cos(t1), q + r * Math.sin(t1)];
    glass.face([[c[0], PLAZA, c[1]], [a[0], PLAZA, a[1]], [a[0], 3.2, a[1]], [c[0], 3.2, c[1]]]);
  }
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * Math.PI * 2 + 0.6, x = p + (r - 0.08) * Math.cos(t), z = q + (r - 0.08) * Math.sin(t);
    glass.face([[p, PLAZA, q], [x, PLAZA, z], [x, 3.1, z], [p, 3.1, q]]);
    b.use(COL.steel, KIND.steel);
    b.beam([x, PLAZA, z], [x, 3.1, z], 0.07);
    b.beam([p, 1.55, q], [x, 1.55, z], 0.05, 0.1);
  }
  b.use(COL.steel, KIND.steel);
  b.tube([p, PLAZA, q], [p, 3.2, q], 0.1, 0.1, 8, false);
  b.tube([p, 3.2, q], [p, 3.65, q], r + 0.12, r + 0.12, 24);
  for (const t of [0.76, 2.38, 3.9, 5.52]) b.beam([p + r * Math.cos(t), PLAZA, q + r * Math.sin(t)], [p + r * Math.cos(t), 3.2, q + r * Math.sin(t)], 0.12);
}

// ---------- the porte cochère ----------

// Steel canopy over the drive on the west side, from the map's outline of the entrance.
const CANOPY = [
  [-27.7, -16.2], [-41, -19.1], [-51, -9.4], [-63, 7.6], [-69.2, 21.6],
  [-56, 25.8], [-44.4, 25.6], [-37.3, 25.2], [-27.7, 22.8],
];
const PROPS = [[-35.5, -13.5], [-35.5, 2], [-35.5, 18.5], [-48.5, -8], [-57, 2], [-64, 20], [-50, 21.5]];
const EAVE = 7.4;

function canopy(b) {
  const mid = [-44, 8];
  const inner = CANOPY.map((p) => lerp(p, mid, 0.09));
  CANOPY.forEach((p, i) => {
    const j = (i + 1) % CANOPY.length, q = CANOPY[j];
    // fascia, a sloping soffit edge and the roof deck
    b.use(COL.steel, KIND.panel);
    b.face([[p[0], EAVE + 0.45, p[1]], [q[0], EAVE + 0.45, q[1]], [q[0], EAVE + 1.05, q[1]], [p[0], EAVE + 1.05, p[1]]]);
    b.use(COL.frame, KIND.steel, { night: 0.2 });
    const a = inner[i], c = inner[j];
    b.face([[p[0], EAVE + 0.45, p[1]], [q[0], EAVE + 0.45, q[1]], [c[0], EAVE, c[1]], [a[0], EAVE, a[1]]].reverse());
    b.use(COL.roof, KIND.ribs);
    b.face([[mid[0], EAVE + 1.02, mid[1]], [p[0], EAVE + 1.02, p[1]], [q[0], EAVE + 1.02, q[1]]]);
    b.use(0xaeaca4, SOFFIT, { night: 0.65 });
    b.face([[mid[0], EAVE, mid[1]], [c[0], EAVE, c[1]], [a[0], EAVE, a[1]]]);
    // lamp strip just inside the edge
    b.use(COL.lamp, KIND.plain, { glow: 0.6 });
    const s = lerp(a, mid, 0.05), t = lerp(c, mid, 0.05), u = lerp(c, mid, 0.075), v = lerp(a, mid, 0.075);
    b.face([[v[0], EAVE - 0.03, v[1]], [u[0], EAVE - 0.03, u[1]], [t[0], EAVE - 0.03, t[1]], [s[0], EAVE - 0.03, s[1]]]);
  });
  canopyRoof(b);
  for (const [p, q] of PROPS) {
    b.use(COL.steel, KIND.steel, { night: 0.3 });
    b.tube([p, -2, q], [p, EAVE, q], 0.3, 0.24, 16, false);
    b.use(COL.darkStone, KIND.tile);
    b.tube([p, -2, q], [p, 0.35, q], 0.48, 0.48, 16);
    b.use(COL.lamp, KIND.plain, { glow: 0.45 });
    b.tube([p, EAVE - 0.14, q], [p, EAVE - 0.02, q], 0.7, 0.7, 16);
  }
}

// The top of the canopy, seen from the floors above and from the park.
function canopyRoof(b) {
  const y = EAVE + 1.05;
  // where the line at q crosses the outline
  const across = (q) => {
    const ps = [];
    CANOPY.forEach((a, i) => {
      const c = CANOPY[(i + 1) % CANOPY.length];
      if ((a[1] - q) * (c[1] - q) < 0) ps.push(a[0] + ((c[0] - a[0]) * (q - a[1])) / (c[1] - a[1]));
    });
    return [Math.min(...ps), Math.max(...ps)];
  };
  b.use(COL.frame, KIND.steel);
  CANOPY.forEach((a, i) => {
    if (i === CANOPY.length - 1) return; // the side against the tower
    const c = CANOPY[i + 1];
    b.beam([a[0], y + 0.08, a[1]], [c[0], y + 0.08, c[1]], 0.45, 0.2);
  });
  for (let q = -16; q <= 24; q += 4) {
    const [a, c] = across(q);
    b.beam([a + 0.2, y + 0.04, q], [c, y + 0.04, q], 0.22, 0.14);
    if (q >= 24) continue;
    // a long light of dark glass between two seams
    const [d, e] = across(q + 4);
    const from = Math.max(a, d) + 3, to = Math.min(c, e) - 3.5;
    if (to - from < 4) continue;
    b.use(0x3a4d58, KIND.glass);
    b.box(from, to, y - 0.03, y + 0.02, q + 1.2, q + 2.8, 'Y');
    b.use(COL.frame, KIND.steel);
    for (let p = from; p <= to + 0.01; p += (to - from) / Math.round((to - from) / 2.5)) b.box(p - 0.05, p + 0.05, y - 0.03, y + 0.07, q + 1.2, q + 2.8);
  }
}

// ---------- the plaza ----------

const PW = W + 3.2, PD = D + 3.2, STEPS = 7, RISE = 0.16, TREAD = 0.34;
const SIGN = 11.5; // where the number stands, by q

function plaza(b) {
  b.use(COL.granite, GRANITE, { night: 0.1 });
  b.box(-PW, PW, PLAZA - RISE, PLAZA, -PD, PD, 'Y');
  for (let i = 0; i < STEPS; i++) {
    const o = i * TREAD, y = PLAZA - i * RISE;
    // riser and the tread below it
    b.box(-PW - o, PW + o, y - RISE, y, -PD - o, PD + o, 'xXzZ');
    const a = o, c = o + TREAD, h = y - RISE;
    const ring = (k) => [[-PW - k, PD + k], [PW + k, PD + k], [PW + k, -PD - k], [-PW - k, -PD - k]];
    const x = ring(a), z = ring(c);
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      b.face([[x[k][0], h, x[k][1]], [z[k][0], h, z[k][1]], [z[j][0], h, z[j][1]], [x[j][0], h, x[j][1]]]);
    }
  }
  b.box(-PW - STEPS * TREAD, PW + STEPS * TREAD, -2, PLAZA - STEPS * RISE, -PD - STEPS * TREAD, PD + STEPS * TREAD, 'xXzZ');
  gardens(b);
}

// Planters with shrubs, lit posts along the edge and the number by the doors.
function gardens(b) {
  for (const sp of [-1, 1]) {
    for (const sq of [-1, 1]) {
      const p = sp * (PW - 4.2), q = sq * (PD - 4.4);
      b.use(COL.darkStone, KIND.tile);
      b.tube([p, PLAZA, q], [p, PLAZA + 0.55, q], 2.6, 2.6, 24, false);
      b.use(COL.soil, KIND.plain);
      b.tube([p, PLAZA, q], [p, PLAZA + 0.46, q], 2.35, 2.35, 24);
      b.use(COL.leaf, KIND.cloth);
      for (const [dp, dq, r] of [[0, 0, 1.25], [1.2, 0.4, 0.8], [-1.1, 0.7, 0.85], [-0.3, -1.3, 0.75]]) {
        shrub(b, p + dp, PLAZA + 0.4, q + dq, r);
      }
    }
  }
  const post = (p, q) => {
    b.use(COL.dark, KIND.steel);
    b.tube([p, PLAZA, q], [p, PLAZA + 0.8, q], 0.11, 0.11, 8, false);
    b.use(COL.lamp, KIND.plain, { glow: 0.5 });
    b.tube([p, PLAZA + 0.8, q], [p, PLAZA + 0.94, q], 0.11, 0.11, 8);
  };
  // none in front of the doors or the number
  for (let q = -PD + 6; q <= PD - 6; q += 4) if (Math.abs(q) > 9 && (q < SIGN - 1 || q > SIGN + 5.2)) post(-PW + 0.6, q);
  for (let p = -PW + 9; p <= PW - 9; p += 5.4) for (const q of [-PD + 0.6, PD - 0.6]) post(p, q);
  sign(b, -PW + 1.4, SIGN);
}

// A low stone block that carries the number 106 in steel.
function sign(b, p, q) {
  b.use(COL.darkStone, KIND.tile, { night: 0.15 });
  b.box(p - 0.35, p + 0.35, PLAZA, PLAZA + 1.5, q, q + 4.2);
  b.use(0xd8d4c8, KIND.steel, { night: 0.7 });
  const x = p - 0.39, y0 = PLAZA + 0.35, y1 = PLAZA + 1.2, ym = (y0 + y1) / 2, t = 0.13;
  // seen from the west, the text runs towards +q
  const bar = (q0, q1, a, c) => b.box(x, x + 0.06, a, c, q0, q1);
  const one = q + 0.7, zero = q + 1.35, six = q + 2.55;
  bar(one + 0.14, one + 0.14 + t, y0, y1);
  bar(one + 0.07, one + 0.14, y1 - t * 1.2, y1);
  bar(one, one + 0.07, y1 - t * 2, y1 - t * 0.8);
  bar(one + 0.02, one + 0.39, y0, y0 + t * 0.7);
  bar(zero, zero + t, y0, y1);
  bar(zero + 0.62, zero + 0.62 + t, y0, y1);
  bar(zero + t, zero + 0.62, y0, y0 + t);
  bar(zero + t, zero + 0.62, y1 - t, y1);
  bar(six, six + t, y0, y1);
  bar(six + t, six + 0.75, y1 - t, y1);
  bar(six + t, six + 0.62, y0, y0 + t);
  bar(six + t, six + 0.62, ym - t / 2, ym + t / 2);
  bar(six + 0.62, six + 0.75, y0, ym + t / 2);
}

export default {
  id: 'exchange106',
  surfaces: ['tile', 'ribs', 'concrete', 'steel', 'panel', 'louver', 'glass', 'cloth', 'paint', 'stone'],

  near(b, { glass }) {
    b.move = glass.move = move;
    const edges = outline(W, D);
    shaft(b, edges, LOBBY);
    posts(b, edges);
    fins(b, edges);
    belts(b, W, D, 10);
    crown(b, 'near');
    lobby(b, glass);
    canopy(b);
    plaza(b);
    b.move = glass.move = null;
  },

  far(b) {
    b.move = move;
    const edges = outline(W, D, 3);
    shaft(b, edges, -3);
    b.use(COL.steel, FRAME);
    for (const e of outline(W + 0.3, D + 0.3, 3)) strip(b, e, CROWN - 1.2, CROWN + 0.1);
    crown(b, 'far');
    b.use(COL.steel, KIND.panel);
    b.box(-60, -27.7, EAVE, EAVE + 1, -14, 22);
    b.move = null;
  },

  solids({ wall, floor }) {
    wall(LOBBY_PLAN.map(([p, q]) => place(p, q)), -2, TOP);
    const post = (p, q, r, top) => wall([[p - r, q - r], [p + r, q - r], [p + r, q + r], [p - r, q + r]].map(([x, z]) => place(x, z)), -2, top);
    for (const [p, q] of COLUMNS) post(p, q, 0.55, LOBBY);
    for (const [p, q] of PROPS) post(p, q, 0.35, EAVE);
    for (const sp of [-1, 1]) for (const sq of [-1, 1]) post(sp * (PW - 4.2), sq * (PD - 4.4), 2.2, 2);
    wall([[-PW + 1.05, SIGN], [-PW + 1.75, SIGN], [-PW + 1.75, SIGN + 4.2], [-PW + 1.05, SIGN + 4.2]].map(([p, q]) => place(p, q)), -2, 2.05);
    // the base and a slope over its steps on all four sides
    const out = STEPS * TREAD, low = PLAZA - STEPS * RISE;
    const at = (p, y, q) => move(p, y, q);
    floor([at(-PW, PLAZA, -PD), at(PW, PLAZA, -PD), at(PW, PLAZA, PD), at(-PW, PLAZA, PD)]);
    const ring = (k) => [[-PW - k, PD + k], [PW + k, PD + k], [PW + k, -PD - k], [-PW - k, -PD - k]];
    const a = ring(0), c = ring(out);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      floor([at(a[i][0], PLAZA, a[i][1]), at(c[i][0], low, c[i][1]), at(c[j][0], low, c[j][1]), at(a[j][0], PLAZA, a[j][1])]);
    }
  },

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  if (own >= 20 && own <= 26) {
    vec2 w = max(fwidth(vM), 0.0004);
    vec3 base = lin(vPaint.rgb);
    vec3 dir = normalize(vFar);
    vec3 nw = normalize(transpose(mat3(viewMatrix)) * normalize(vNormal));
    if (own <= 21) {
      // curtain wall: floors of 4.5 m, panes 1.5 m wide with a fine steel fin at each joint
      float fl = (vM.y - 12.0) / 4.5, wf = w.y / 4.5, u = vM.x / 1.5, wu = w.x / 1.5;
      float storey = floor(fl);
      float far = smoothstep(0.3, 1.0, max(wf, wu));
      vec2 cell = vec2(floor(u), storey);
      float pane = mix(hash(vec3(cell, 3.0)), 0.5, far);
      // every ninth floor holds machines behind slats
      float plant = mix(once(mod(vM.y - 12.0, 40.5), 36.0, 40.5, w.y), 0.11, smoothstep(8.0, 20.0, w.y));
      float spandrel = band(fl, 0.0, 0.17, wf);
      float transom = max(band(fl, 0.0, 0.022, wf), band(fl, 0.17, 0.184, wf));
      float fin = own == 20 ? band(u + 0.03, 0.0, 0.07, wu) : band(u + 0.015, 0.0, 0.035, wu);
      float shadow = own == 20 ? band(u - 0.04, 0.0, 0.05, wu) : 0.0;
      // blinds drawn part of the way behind some panes
      float blind = step(0.86, hash(vec3(cell, 11.0))) * (1.0 - far);
      float drop = 0.3 + 0.55 * hash(vec3(cell, 13.0));
      blind *= band(fl, 1.0 - drop * 0.8, 0.999, wf);
      vec3 glass = base * (0.9 + 0.2 * pane);
      glass = mix(glass, lin(vec3(0.52, 0.55, 0.57)), blind * 0.3);
      vec3 col = mix(glass, lin(vec3(0.35, 0.43, 0.51)) * (0.95 + 0.1 * pane), spandrel);
      float slat = band(vM.y / 0.45, 0.0, 0.5, w.y / 0.45);
      col = mix(col, lin(vec3(0.17, 0.21, 0.26)) * (0.75 + 0.5 * slat), plant);
      vec3 steel = lin(vec3(0.62, 0.66, 0.69));
      col *= 1.0 - 0.35 * shadow;
      col = mix(col, steel, max(fin * 0.8, transom * 0.6));
      diffuseColor.rgb = col;
      float metal = max(fin, transom);
      float open = (1.0 - metal) * (1.0 - plant);
      gloss = mix(0.25, mix(0.5, 0.36, spandrel), open);
      // what the glass mirrors: each pane sits a little differently, the town is darker than the sky
      float bend = (hash(vec3(cell, 17.0)) - 0.5) * (1.0 - far);
      vec3 r = reflect(dir, normalize(nw + vec3(bend, bend * 0.6, -bend) * 0.035));
      vec3 sky = skyLight(vec3(r.x, max(r.y, 0.02), r.z));
      float ground = smoothstep(-0.25, 0.12, r.y);
      sky *= mix(0.32, 1.0, ground);
      sky = mix(sky, vec3(dot(sky, vec3(0.3, 0.55, 0.15))), 0.45);
      float soft = textureLod(uNoise, vec2(atan(r.x, r.z) * 0.16, r.y * 0.35) + 0.31, 3.0).g;
      float cloud = 0.55 + 0.9 * smoothstep(0.32, 0.68, soft);
      glow += sky * cloud * mix(vec3(0.030, 0.044, 0.062), vec3(0.07, 0.085, 0.105), spandrel) * (1.0 - 0.7 * metal) * (1.0 - 0.7 * plant);
      // night: offices lit here and there, a few whole floors busier
      vec2 room = vec2(floor(vM.x / 4.5) + nw.x * 7.0 + nw.z * 13.0, storey);
      room.x = floor(room.x + 0.5);
      float busy = step(0.82, hash(vec3(storey, 4.0, 9.0)));
      float share = 0.07 + 0.38 * busy;
      float lit = mix(step(hash(vec3(room, 7.0)), share), share * 0.75, far);
      vec3 lamp = mix(vec3(1.0, 0.82, 0.56), vec3(0.8, 0.9, 1.0), mix(step(0.5, hash(vec3(room, 4.0))), 0.5, far));
      float window = open * (1.0 - spandrel);
      glow += uNight * window * lamp * lit * (0.22 + 0.2 * pane);
      glow += uNight * vec3(0.004, 0.008, 0.016);
    } else if (own == 22 || own == 23) {
      // the crown: clear glass on a steel frame, the sky shows through the upper part
      float h = vM.y - 405.6;
      float u = vM.x / 3.0, wu = w.x / 3.0, v = h / 4.5, wv = w.y / 4.5;
      float frame = max(band(u + 0.02, 0.0, 0.045, wu), band(v, 0.0, 0.035, wv));
      float bw = (w.x / 6.0 + w.y / 9.0);
      float brace = max(band(vM.x / 6.0 + h / 9.0, 0.0, 0.04, bw), band(vM.x / 6.0 - h / 9.0, 0.0, 0.04, bw));
      float far = smoothstep(0.3, 1.0, max(wu, wv));
      float pane = mix(hash(vec3(floor(u), floor(v), 21.0)), 0.5, far);
      vec3 r = reflect(dir, nw);
      vec3 sky = skyLight(vec3(r.x, max(r.y, 0.02), r.z)) * mix(0.45, 1.0, smoothstep(-0.2, 0.15, r.y));
      vec3 through = skyLight(vec3(dir.x, max(dir.y, 0.03), dir.z));
      float clear = smoothstep(2.0, 24.0, h);
      vec3 steel = lin(vec3(0.72, 0.75, 0.78));
      vec3 col = base * (0.2 + 0.1 * pane) * (1.0 - 0.35 * clear);
      col = mix(col, steel * 0.45, brace * 0.7);
      col = mix(col, steel, frame * 0.85);
      diffuseColor.rgb = col;
      float open = (1.0 - frame) * (1.0 - 0.7 * brace);
      gloss = own == 22 ? mix(0.35, 0.75, open) : 0.25;
      glow += open * (sky * vec3(0.10, 0.14, 0.19) * (0.8 + 0.4 * pane) + through * clear * (own == 22 ? 0.36 : 0.30));
      // at night the whole lantern shines, white with a little blue
      vec3 light = vec3(0.72, 0.89, 1.15);
      float rise = 0.62 + 0.38 * smoothstep(0.0, 40.0, h) + 0.5 * (1.0 - smoothstep(0.0, 7.0, h));
      float side = own == 22 ? 1.0 : 0.5;
      glow += uNight * light * 1.15 * side * rise * (0.86 + 0.28 * pane) * (1.0 - 0.6 * frame) * (1.0 - 0.3 * brace);
    } else if (own == 24) {
      // steel of the crown and its rims
      diffuseColor.rgb = base * (0.94 + 0.12 * texture2D(uNoise, vM * 0.3).g);
      gloss = 0.5;
      glow += uNight * vec3(0.68, 0.83, 1.0) * 0.55;
    } else if (own == 25) {
      // granite paving in big squares with darker bands
      float pw = max(fwidth(at.x), fwidth(at.z));
      vec2 p = vec2(at.x * 0.8944 - at.z * 0.4472, at.x * 0.4472 + at.z * 0.8944);
      vec2 g = p / 1.2, gw = vec2(pw / 1.2);
      float joint = 1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y);
      float stripe = max(band(p.x / 7.2, 0.0, 0.085, pw / 7.2), band(p.y / 7.2, 0.0, 0.085, pw / 7.2));
      float grain = texture2D(uNoise, p * 0.9).r, patchy = texture2D(uNoise, p * 0.04).b;
      float tone = mix(hash(vec3(floor(g), 6.0)), 0.5, smoothstep(0.3, 1.2, pw / 1.2));
      diffuseColor.rgb = base * (0.82 + 0.12 * tone + 0.2 * (grain - 0.5) + 0.2 * (patchy - 0.5) + 0.08) * (1.0 - 0.36 * stripe) * (1.0 - 0.3 * joint);
      gloss = 0.16;
    } else {
      // ceilings of the lobby and the canopy: long panels with shadow gaps
      float gap = band(vM.x / 1.8, 0.0, 0.05, w.x / 1.8);
      diffuseColor.rgb = base * (0.93 + 0.1 * texture2D(uNoise, vM * 0.2).g) * (1.0 - 0.4 * gap);
      gloss = 0.08;
    }
  }
  `,
};
