// Stadium Negara, the round indoor arena beside Merdeka MRT (Jalan Hang Jebat). Its own file; far() of the station calls negara().
// `boards` are merged into the boards of the station.
//
// Made from four pictures (an aerial one from June 2024, the front about 2018, the east side behind trees, the view from exit B)
// and the two outlines of OpenStreetMap: a ring of 26 corners for the round building and a curved front block with a canopy.
// What the pictures show is built. HEIGHTS ARE ESTIMATED from the pictures, nothing writes them down (a storey of the front block is
// about 4.5 m; the map says 7.8 m for the ring and 9.9 m for the front). What no picture shows is left out: the back and the inside.
//
// Seen from the front (north-north-east), the way a visitor comes from the MRT: a shallow dome of grey metal in rows of sheets, with
// a small flat cap, a drum of golden timber slats under it, a flat ring roof of concrete, steel struts leaning against the drum, and
// in front the curved block with its long canopy, the red plates with the white letters, dark windows, and white screens of triangle
// blocks at both ends. The struts are in the pictures of 2024; they may be temporary props of the repair work (not known).
//
// Bearings: az is the compass bearing from the middle of the ring (0 north, 90 east); r the distance from the middle, in metres.
// Heights are above F0, the ground in front of the glass wall; they are not measures of the real building.

import { KIND, cross } from '../../world/build.js';
import { DOWN, UP, area, dot, flat, front, minus, slab } from '../../world/fronts.js';
import { board, boardAcross, standing } from '../parts.js';

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

// ---------- the boards ----------

// The pictures are small and their colours dim: a board glows after dark like a sign, and a wall should not.

// A red plate with a white letter, as on the canopy (the pictures show red plates with white letters, not the other way round).
// The plates are not all as wide: the I is narrow, the M is wide.
const WIDTH = { I: 0.62, M: 1.16 };
const plate = (ch) => ({
  w: Math.round(66 * (WIDTH[ch] ?? 1)), h: 96,
  paint(g, w, h) {
    g.fillStyle = '#b4262c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2eee4';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = `800 ${h * 0.78}px ${FONT}`;
    g.fillText(ch, w / 2, h / 2 + h * 0.78 * 0.358, w * 0.86);
  },
});

const hash = (i, j) => (Math.imul(i + 11, 73856093) ^ Math.imul(j + 7, 19349663)) >>> 0;

// The windows of the upper floor: dark panes in a grid of pale metal, six across and six up in each bay (a bay is 6.25 m wide, 2.75 m high),
// and a few that catch the sky. The real ones look like louvres; how many panes there are is not known.
function windows(g, w, h) {
  g.fillStyle = '#868b8c';
  g.fillRect(0, 0, w, h);
  const cols = 6, rows = 6, cw = w / cols, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      g.fillStyle = ['#1c262e', '#212c35', '#27323d', '#182027', '#33424f'][hash(c, r) % 5];
      g.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 3);
      g.fillStyle = 'rgba(160, 185, 205, 0.18)';
      g.fillRect(c * cw + 2, r * rh + 2, cw - 4, (rh - 3) * 0.3);
    }
  }
}

// The ground floor: a row of small panes over four tall glass doors in pale frames (a bay is 6.25 m wide and about 3 m high). With `gate`
// the middle doors are shut behind a brass folding gate (some bays have one in the picture; which ones is not known).
const doors = (gate) => (g, w, h) => {
  g.fillStyle = '#a9a48f';
  g.fillRect(0, 0, w, h);
  const top = h * 0.26, cw = w / 4;
  for (let c = 0; c < 8; c++) {
    g.fillStyle = ['#1d272d', '#222c33', '#182025'][hash(c, 1) % 3];
    g.fillRect(c * (w / 8) + 2, 2, w / 8 - 4, top - 4);
  }
  for (let c = 0; c < 4; c++) {
    g.fillStyle = ['#1b242a', '#202a31', '#26323b'][hash(c, 2) % 3];
    g.fillRect(c * cw + 3, top + 2, cw - 6, h - top - 3);
  }
  if (gate) {
    g.fillStyle = '#12161a';
    g.fillRect(cw + 3, top + 2, cw * 2 - 6, h - top - 3);
    g.strokeStyle = '#a07f35';
    g.lineWidth = 2;
    g.beginPath();
    for (let x = cw; x < cw * 3; x += 11) { g.moveTo(x, top + 2); g.lineTo(x + 15, h); g.moveTo(x + 15, top + 2); g.lineTo(x, h); }
    g.stroke();
  }
};

// The white screens at both ends: blocks of 0.6 m with a dark triangle (pointing down) in each, 6 across and 4 up on a face of 3.6 by 2.7 m.
// The triangles are holes: dark where the wind goes through.
function screen(g, w, h) {
  g.fillStyle = '#b9b5a8';
  g.fillRect(0, 0, w, h);
  const cols = 6, rows = 4, cw = w / cols, rh = h / rows, mx = cw * 0.1, my = rh * 0.1;
  g.fillStyle = '#4d5054';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      g.beginPath();
      g.moveTo(c * cw + mx, r * rh + my);
      g.lineTo((c + 1) * cw - mx, r * rh + my);
      g.lineTo((c + 0.5) * cw, (r + 1) * rh - my);
      g.closePath();
      g.fill();
    }
  }
}

export const boards = {
  ...Object.fromEntries([...'STADIUMNEGR'].map((c) => ['negLetter' + c, plate(c)])), // the letters of STADIUM NEGARA, each once
  negWindows: { w: 252, h: 110, paint: windows },
  negDoors: { w: 248, h: 122, paint: doors(false) },
  negGate: { w: 248, h: 122, paint: doors(true) },
  negScreen: { w: 192, h: 144, paint: screen },
};

// ---------- measures and helpers ----------

const MID = [-971.76, 1895.25]; // the middle: a circle fitted to the 26 corners of the map (radius 52.8 m)
const N = 26, A0 = -9.88; // corners of the ring and the bearing of the first; the back of the map's ring is as regular as this
const rad = (d) => (d * Math.PI) / 180;
const spot = (r, az) => [MID[0] + r * Math.sin(rad(az)), MID[1] - r * Math.cos(rad(az))];
const pt = (r, az, y) => { const [x, z] = spot(r, az); return [x, y, z]; };
const AZ = Array.from({ length: N + 1 }, (_, k) => A0 + (k * 360) / N);
const out = (az) => [Math.sin(rad(az)), 0, -Math.cos(rad(az))];
const place = (t, r, az, y, make) => { const [x, z] = spot(r, az); standing(t, x, y, z, rad(az) - Math.PI / 2, make); };

// Radii: the edge of the ring roof, the wall under it, the drum with the slats, the rim of the dome.
const R_OUT = 52.6, R_WALL = 50.2, R_DRUM = 44.8, R_RIM = 45.8;
// Heights (estimated), above F0: the ring roof, its slab, the drum, the rise of the dome from its rim to the flat cap.
const H_ROOF = 10.2, H_SLAB = 0.7, H_DRUM = 4.65, RISE = 14.0, CAP = 5.0;

const C = {
  dome: 0x70767d, panel: 0x3a4756, rib: 0x8d9298, cap: 0xb4b6b3, fascia: 0xcbcac3, slat: 0xc4a063, post: 0xdedbd2,
  roof: 0x686b6e, rim: 0xa6a69f, wall: 0xb5b2a7, shade: 0x55585a, steel: 0xb9bec1,
  sheet: 0x474c52, soffit: 0xcdb78c, cream: 0xdccfab, floor: 0xa39e92, kerb: 0xb7b0a0, ochre: 0xd8a43c, beam: 0xcb9556,
  pink: 0xd6957c, wing: 0xcf9f8a, dark: 0x1c2228, red: 0x8b5446, lamp: 0xfff4dc, white: 0xf3f0e8,
};

// A flat piece whose corners have their own directions (a smooth roof). It looks along them.
function smooth(b, pts, nrm, uvs) {
  const c = cross(minus(pts[1], pts[0]), minus(pts[3], pts[0])), d = [0, 1, 2].map((i) => nrm.reduce((s, v) => s + v[i], 0));
  if (dot(c, d) < 0) { pts = [...pts].reverse(); nrm = [...nrm].reverse(); uvs = uvs && [...uvs].reverse(); }
  b.face(pts, nrm, uvs);
}

// The pieces between two circles, one for each corner of the ring. to: where they look, a function of the corner.
function ring(b, r0, y0, r1, y1, to, uv = null) {
  for (let k = 0; k < N; k++) {
    const pts = [pt(r0, AZ[k], y0), pt(r0, AZ[k + 1], y0), pt(r1, AZ[k + 1], y1), pt(r1, AZ[k], y1)];
    flat(b, pts, typeof to === 'function' ? to(k) : to, uv && uv(k, pts));
  }
}
const faces = (k) => out((AZ[k] + AZ[k + 1]) / 2);
const chord = (p) => Math.hypot(p[1][0] - p[0][0], p[1][2] - p[0][2]);

// ---------- the round building ----------

// The dome: a piece of a sphere with a flat cap, in rows of straight pieces. Smooth light over the pieces, a darker glossy band at the rim,
// thin ribs along the corners of the ring (full version only).
function dome(t, F0) {
  const { b, plain } = t, Yd = F0 + H_ROOF + 0.4 + H_DRUM, Y0 = Yd + 0.5;
  const rows = plain ? 3 : 5, yc = (CAP * CAP + RISE * RISE - R_RIM * R_RIM) / (2 * RISE), S = Math.hypot(R_RIM, yc);
  const t0 = Math.asin(R_RIM / S), t1 = Math.asin(CAP / S);
  // The rows are not all as wide: the first is the band of dark panels.
  const cut = [0, 0.08, ...Array.from({ length: rows - 1 }, (_, j) => 0.08 + (0.92 * (j + 1)) / (rows - 1))].slice(0, rows + 1);
  const prof = cut.map((f) => { const a = t0 + (t1 - t0) * f; return { r: S * Math.sin(a), y: Y0 + yc + S * Math.cos(a), s: S * (a - t0) }; });
  const norm = (p, az) => { const h = p.r / S, o = out(az); return [o[0] * h, (p.y - Y0 - yc) / S, o[2] * h]; };
  for (let j = 0; j < rows; j++) {
    const [p, q] = [prof[j], prof[j + 1]];
    if (j === 0) b.use(C.panel, KIND.glass, { night: 0.1 });
    else b.use(C.dome, KIND.ribs, { night: 0.1 });
    for (let k = 0; k < N; k++) {
      const a = [AZ[k], AZ[k + 1]];
      smooth(b, [pt(p.r, a[0], p.y), pt(p.r, a[1], p.y), pt(q.r, a[1], q.y), pt(q.r, a[0], q.y)],
        [norm(p, a[0]), norm(p, a[1]), norm(q, a[1]), norm(q, a[0])],
        [[p.s * 0.4, rad(a[0]) * 7.44], [p.s * 0.4, rad(a[1]) * 7.44], [q.s * 0.4, rad(a[1]) * 7.44], [q.s * 0.4, rad(a[0]) * 7.44]]);
    }
  }
  // Ribs: thin light strips on the corners of the ring, from the dark band to the cap.
  if (!plain) {
    b.use(C.rib, KIND.steel, { night: 0.1 });
    for (let k = 0; k < N; k++) {
      const tan = [Math.cos(rad(AZ[k])), 0, Math.sin(rad(AZ[k]))];
      for (let j = 1; j < rows; j++) {
        const [p, q] = [prof[j], prof[j + 1]], w = 0.2;
        const at = (e, s) => { const o = pt(e.r, AZ[k], e.y), n = norm(e, AZ[k]); return [o[0] + n[0] * 0.08 + tan[0] * s, o[1] + n[1] * 0.08, o[2] + n[2] * 0.08 + tan[2] * s]; };
        flat(b, [at(p, -w), at(p, w), at(q, w), at(q, -w)], norm(p, AZ[k]));
      }
    }
  }
  // The flat cap on top: a short drum of light concrete with a lid.
  const top = prof[rows], lift = plain ? 0 : 0.9;
  b.use(C.cap, KIND.concrete, { night: 0.1 });
  if (!plain) ring(b, top.r, top.y, top.r, top.y + lift, faces);
  flat(b, Array.from({ length: N }, (_, k) => pt(top.r, AZ[k], top.y + lift)), UP);
  // The rim: a band of light concrete that stands out over the slats.
  b.use(C.fascia, KIND.concrete, { night: 0.15 });
  ring(b, R_RIM, Yd - 0.55, R_RIM, Y0, faces);
  if (!plain) ring(b, R_RIM, Yd - 0.55, R_DRUM, Yd - 0.55, DOWN);
}

// The drum: vertical slats of golden timber, with a light post at every corner of the ring, standing on the ring roof.
function drum(t, F0) {
  const { b, plain } = t, Yr = F0 + H_ROOF, Yd = Yr + 0.4 + H_DRUM;
  b.use(C.slat, KIND.louver, { night: 0.2, lit: 0.03 });
  // The pattern of this surface runs along the second number of the picture, so that is the way along the wall: slats of 0.3 m.
  ring(b, R_DRUM, Yr, R_DRUM, Yd - 0.55, faces, (k, p) => {
    const w = (chord(p) * 0.2) / 0.3, h = Yd - 0.55 - Yr;
    return [[0, 0], [0, w], [h, w], [h, 0]];
  });
  if (plain) return;
  b.use(C.post, KIND.concrete, { night: 0.2 });
  for (let k = 0; k < N; k++) place(t, R_DRUM + 0.12, AZ[k], Yr, (o) => o.b.box(-0.14, 0.14, 0, Yd - 0.55 - Yr, -0.17, 0.17, 'XzZ'));
}

// The ring roof of grey concrete with a low rim, and the wall under it.
function base(t, F0) {
  const { b, plain } = t, Yr = F0 + H_ROOF, g = t.ground;
  b.use(C.roof, KIND.concrete, { night: 0.15 });
  ring(b, R_DRUM, Yr, R_OUT, Yr, UP);
  b.use(C.rim, KIND.concrete, { night: 0.25 });
  ring(b, R_OUT, Yr - H_SLAB, R_OUT, Yr + 0.45, faces);
  if (!plain) {
    ring(b, R_OUT, Yr + 0.45, R_OUT - 0.35, Yr + 0.45, UP);
    ring(b, R_OUT - 0.35, Yr + 0.45, R_OUT - 0.35, Yr, (k) => faces(k).map((v) => -v));
  }
  // The underside of the overhang, and the wall: pale concrete with a dark band under the roof.
  b.use(C.shade, KIND.concrete, { night: 0.3, lit: 0.05 });
  if (!plain) ring(b, R_WALL, Yr - H_SLAB, R_OUT, Yr - H_SLAB, DOWN);
  for (let k = 0; k < N; k++) {
    const [x0, z0] = spot(R_WALL, AZ[k]), [x1, z1] = spot(R_WALL, AZ[k + 1]), low = Math.min(g(x0, z0), g(x1, z1)) - 1.3;
    b.use(C.wall, KIND.concrete, { night: 0.45, lit: 0.04 });
    flat(b, [[x0, low, z0], [x1, low, z1], [x1, Yr - H_SLAB - 1.6, z1], [x0, Yr - H_SLAB - 1.6, z0]], faces(k));
    b.use(C.shade, KIND.concrete, { night: 0.3, lit: 0.04 });
    flat(b, [[x0, Yr - H_SLAB - 1.6, z0], [x1, Yr - H_SLAB - 1.6, z1], [x1, Yr - H_SLAB, z1], [x0, Yr - H_SLAB, z0]], faces(k));
  }
}

// Steel struts around the building, except in front: two legs from the ground that meet over the edge of the ring roof, and an arm
// that leans on the rim of the dome. Their feet stand 10 m from the roof, clear of the footpath on the east. On the full version
// there are two rungs between the legs. The tubes are about half a metre wide in the pictures (estimated).
function* struts(t, F0) {
  const { b, plain } = t, Yr = F0 + H_ROOF, Yd = Yr + 0.4 + H_DRUM, g = t.ground;
  b.use(C.steel, KIND.steel, { night: 0.35 });
  const list = [];
  for (let az = 93; az < 335; az += 21.2) list.push(az);
  let n = 0;
  for (const az of plain ? list.filter((_, i) => i % 2 === 0) : list) {
    if (n++ % 6 === 5) yield; // the work is cut in pieces: one for every six struts
    const knee = pt(51.0, az, Yr + 2.2), top = pt(R_RIM - 0.4, az, Yd - 0.4);
    const feet = (plain ? [0] : [-1, 1]).map((s) => { const foot = pt(63, az + s * 1.0, 0); foot[1] = g(foot[0], foot[2]) - 0.3; return foot; });
    for (const foot of feet) b.beam(foot, knee, 0.34, 0.44);
    b.beam(knee, top, 0.3, 0.4);
    if (!plain) {
      for (const f of [0.34, 0.68]) b.beam(...feet.map((foot) => foot.map((v, k) => v + (knee[k] - v) * f)), 0.12, 0.12);
    }
  }
}

// ---------- the front block ----------

// The outline of the front block on the map, along its outer side from west to east: the west wing (W), the canopy (J) and the
// east wing (E). The wings end in plain walls; the canopy has steps in its outline. The ground floor behind it has glass doors.
const CORNERS = [[-982.1, 1843.6], [-971.1, 1842.6], [-958.3, 1844.3], [-943.1, 1851.0], [-931.5, 1861.1], [-925.1, 1870.3], [-921.1, 1880.0], [-918.9, 1892.4], [-919.7, 1905.0], [-923.5, 1917.0], [-930.1, 1927.8], [-939.1, 1936.7], [-950.0, 1943.2], [-962.2, 1947.0], [-974.9, 1947.8], [-987.4, 1945.5], [-999.0, 1940.4], [-1009.0, 1932.7], [-1016.9, 1922.8], [-1022.2, 1911.3], [-1024.6, 1898.9], [-1024.0, 1886.3], [-1020.3, 1874.2], [-1013.8, 1863.3], [-1005.0, 1854.3], [-994.2, 1847.6]];
const W = [[-983.0, 1834.2], [-972.3, 1833.3], [-963.7, 1833.8], [-956.3, 1835.4]];
const J = [[-954.8, 1829.8], [-948.8, 1831.6], [-947.6, 1827.5], [-942.9, 1829.3], [-934.2, 1833.7], [-925.1, 1839.2], [-920.4, 1842.8], [-923.6, 1846.7], [-919.5, 1850.0]];
const E = [[-923.3, 1854.7], [-919.0, 1860.1], [-915.3, 1866.9], [-911.8, 1876.8]];
const GR = 60.6, G0 = 14.5, G1 = 50.1; // the glass wall (and the window wall over it) is an arc of this radius between these bearings
const LEN = GR * rad(G1 - G0), PIER = 1.8, POST = 0.7, BAYS = 5, BAY = (LEN - 2 * PIER - (BAYS - 1) * POST) / BAYS;
const azAt = (s) => G0 + (s / GR) * (180 / Math.PI); // bearing of a place s metres along the glass wall from its west end
const inside = ([x, z], d) => { const r = Math.hypot(x - MID[0], z - MID[1]); return [MID[0] + ((x - MID[0]) * (r - d)) / r, MID[1] + ((z - MID[1]) * (r - d)) / r]; };

// What stands between two places on the glass wall (s0 to s1 metres from its west end), as a frame that looks out of the wall.
// In it x goes out, y up (0 is F0), z to the right: so to the east, which is the reader's left.
function piece(t, F0, s0, s1, make) {
  const [p, q] = [spot(GR, azAt(s0)), spot(GR, azAt(s1))], dx = q[0] - p[0], dz = q[1] - p[1], hw = Math.hypot(dx, dz) / 2;
  standing(t, (p[0] + q[0]) / 2, F0, (p[1] + q[1]) / 2, Math.atan2(-dx, dz), (o) => make(o, hw));
}

// The pieces along the glass wall, from west to east: [from, to, what]. what: 'end' (a pier), 'post', or the number of the bay.
const PLAN = (() => {
  const list = [[0, PIER, 'end']];
  let s = PIER;
  for (let i = 0; i < BAYS; i++) {
    list.push([s, s + BAY, i]);
    s += BAY;
    if (i < BAYS - 1) { list.push([s, s + POST, 'post']); s += POST; }
  }
  list.push([s, s + PIER, 'end']);
  return list;
})();

// The canopy: a long flat slab over the porch, with the outline of the map (steps at both ends), a dark metal top, a pale underside
// with square lights, and a cream band along the edge. The porch floor is under it.
function canopy(t, F0) {
  const { b, plain } = t, g = t.ground, top = F0 + 4.85, low = F0 + 4.3, lip = F0 + 5.15;
  const edge = [W[3], ...J, E[0]];
  const poly = [...edge, ...[50.1, 45, 40, 35, 30, 25, 20, 14.5].map((az) => spot(GR, az))];
  b.use(C.floor, KIND.tile, { night: 0.55, lit: 0.03 });
  area(b, poly, (x, z) => g(x, z) + 0.12, UP);
  b.use(C.sheet, KIND.ribs, { night: 0.1 });
  area(b, poly, top, UP);
  b.use(C.soffit, KIND.paint, { night: 0.5, lit: 0.14 });
  area(b, poly, low, DOWN);
  for (let i = 1; i < edge.length; i++) {
    const [p, q] = [edge[i - 1], edge[i]], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), n = [dz / l, 0, -dx / l];
    const inn = (v, d) => [v[0] - n[0] * d, v[1] - n[2] * d];
    b.use(C.cream, KIND.paint, { night: 0.45, lit: 0.05 });
    flat(b, [[p[0], low - 0.1, p[1]], [q[0], low - 0.1, q[1]], [q[0], lip, q[1]], [p[0], lip, p[1]]], n);
    const [pi, qi] = [inn(p, 0.28), inn(q, 0.28)];
    flat(b, [[p[0], lip, p[1]], [q[0], lip, q[1]], [qi[0], lip, qi[1]], [pi[0], lip, pi[1]]], UP);
    if (!plain) {
      flat(b, [[pi[0], lip, pi[1]], [qi[0], lip, qi[1]], [qi[0], top, qi[1]], [pi[0], top, pi[1]]], n.map((v) => -v));
      // The step at the edge of the porch: a kerb a little over the ground.
      const [lo0, lo1] = [g(...p), g(...q)];
      b.use(C.kerb, KIND.concrete, { night: 0.5 });
      flat(b, [[p[0], Math.min(lo0, lo1) - 0.3, p[1]], [q[0], Math.min(lo0, lo1) - 0.3, q[1]], [q[0], lo1 + 0.12, q[1]], [p[0], lo0 + 0.12, p[1]]], n);
    }
  }
  // Flat light boxes under the canopy, in rows along it (the pictures show them about 1.2 by 0.6 m, every 4 m or so; how they are
  // arranged is not known). They glow after dark.
  if (!plain) {
    b.use(C.lamp, 0, { glow: 0.9 });
    for (const [r, list] of [[68.0, [24, 28.5, 33, 37.5, 42]], [65.0, [19.5, 24, 28.5, 33, 37.5, 42, 46.5]], [62.4, [18, 22.5, 27, 31.5, 36, 40.5, 45]]]) {
      for (const az of list) place(t, r, az, low - 0.12, (o) => o.b.box(-0.3, 0.3, 0, 0.12, -0.6, 0.6, 'xXzZy'));
    }
  }
}

// The ground floor: glass doors in pale frames between posts of ochre, with a darker beam over them.
function ground(t, F0) {
  const g = t.ground;
  for (const [s0, s1, what] of PLAN) {
    if (what === 'end') continue; // the piers are made with the upper wall
    const [cx, cz] = spot(GR, azAt((s0 + s1) / 2)), floor = g(cx, cz) + 0.12 - F0;
    piece(t, F0, s0, s1, (o, hw) => {
      const { b } = o;
      if (what === 'post') {
        b.use(C.ochre, KIND.paint, { night: 0.5, lit: 0.04 }).box(-0.3, 0.3, floor - 0.5, 4.3, -hw, hw, 'XzZ');
        return;
      }
      // The glass wall: a dark box with the picture of the doors on it. Where the ground is higher, the foot of the picture is under it.
      b.use(C.dark, KIND.paint, { night: 0.1 }).box(-0.4, 0, floor - 0.5, 3.3, -hw, hw, 'X');
      boardAcross(o, what === 1 || what === 3 ? 'negGate' : 'negDoors', 0.04, floor, 0, hw * 2, 3.3 - floor, 1);
      b.use(C.beam, KIND.paint, { night: 0.5, lit: 0.05 }).box(-0.3, 0.28, 3.3, 4.3, -hw, hw, 'Xy');
    });
  }
}

// The upper floor over the canopy: the window wall in bays between pink posts, a cream fascia that leans back, and at both ends the
// tall pink piers that stand out in front of the glass wall as far as the outline of the map.
function upper(t, F0) {
  const g = t.ground;
  for (const [s0, s1, what] of PLAN) {
    const [cx, cz] = spot(GR, azAt((s0 + s1) / 2));
    piece(t, F0, s0, s1, (o, hw) => {
      const { b } = o;
      if (what === 'end') {
        const east = s0 > 1;
        b.use(C.pink, KIND.paint, { night: 0.5, lit: 0.05 }).box(-3.2, east ? 2.4 : 1.1, g(cx, cz) - F0 - 0.5, 9.9, -hw, hw, 'XzZY');
        return;
      }
      b.use(C.pink, KIND.paint, { night: 0.5, lit: 0.05 });
      if (what === 'post') b.box(-0.2, 0.4, 4.85, 7.6, -hw, hw, 'XzZ');
      else {
        b.use(C.dark, KIND.paint, { night: 0.1 }).box(-0.3, 0, 4.85, 7.6, -hw, hw, 'X');
        boardAcross(o, 'negWindows', 0.04, 4.85, 0, hw * 2, 2.75, 1);
      }
      // The fascia: a smooth cream band that leans back as it goes up. Its top is the top of the front block.
      b.use(C.cream, KIND.paint, { night: 0.45, lit: 0.05 });
      flat(b, [[1.0, 7.6, -hw], [1.0, 7.6, hw], [0, 9.9, hw], [0, 9.9, -hw]], [1, 0.6, 0]);
      if (!o.plain) {
        flat(b, [[0, 7.6, -hw], [1.0, 7.6, -hw], [1.0, 7.6, hw], [0, 7.6, hw]], DOWN);
        flat(b, [[0, 9.9, -hw], [0, 9.9, hw], [-0.5, 9.9, hw], [-0.5, 9.9, -hw]], UP);
      }
    });
  }
}

// A screen at an end of the front block: a low wall of salmon pink, and over it a wall of white blocks with triangles (the aerial picture
// shows the pink foot on the east side; on the west side it is low). Between two corners of the outline of the map. The blocks are
// pictures (boards) in rows of 2.7 m; the top is a cream cap.
function screens(t, F0, pts) {
  const { b, plain } = t, g = t.ground, top = F0 + 7.2;
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]], w = front(p, q), lo = Math.min(g(...p), g(...q)) - 0.3, mid = Math.max(lo + 1.9, F0 + 1.9);
    const rows = Math.max(1, Math.round((top - mid) / 2.7)), rh = (top - mid) / rows, n = Math.max(1, Math.round(w.long / 3.6)), tw = w.long / n;
    const at = (s, y) => w.at(s, y, 0.04);
    b.use(C.wing, KIND.paint, { night: 0.5, lit: 0.05 });
    flat(b, [w.at(0, lo, 0), w.at(w.long, lo, 0), w.at(w.long, mid, 0), w.at(0, mid, 0)], w.out);
    for (let r = 0; r < rows; r++) {
      // Out is to the left of the way, so the reader sees its beginning on the right.
      for (let k = 0; k < n; k++) board(t, 'negScreen', [at(tw * (k + 1), mid + rh * r), at(tw * k, mid + rh * r), at(tw * k, mid + rh * (r + 1)), at(tw * (k + 1), mid + rh * (r + 1))]);
    }
    b.use(C.cream, KIND.paint, { night: 0.45, lit: 0.04 });
    slab(b, w, 0, w.long, top, top + 0.8, -0.7, 0.12, !plain);
  }
}

// The plain end walls of the front block, between the ring and the first and last corner of the outline.
function ends(t, F0) {
  const { b } = t, g = t.ground;
  b.use(C.cream, KIND.paint, { night: 0.45, lit: 0.04 });
  for (const [p, q] of [[CORNERS[0], W[0]], [E[3], CORNERS[6]]]) {
    const w = front(p, q);
    slab(b, w, 0, w.long, Math.min(g(...p), g(...q)) - 0.3, F0 + 8.0, -0.5, 0, true);
  }
}

// The roofs of the front block: rusty metal, level, behind the screens and behind the fascia. The middle part stands higher than the wings.
function roofs(t, F0) {
  const { b, plain } = t, arc = (r, a0, a1, n) => Array.from({ length: n }, (_, i) => spot(r, a0 + ((a1 - a0) * i) / (n - 1)));
  b.use(C.red, KIND.ribs, { night: 0.2 });
  area(b, [...arc(GR - 0.5, G0, G1, plain ? 4 : 8), ...arc(R_WALL + 0.2, G1, G0, plain ? 4 : 8)], F0 + 9.35, UP);
  area(b, [...W, ...arc(R_WALL + 0.2, G0, -10.9, 5)], F0 + 7.6, UP);
  area(b, [...E, ...arc(R_WALL + 0.2, 72.9, G1, 5)], F0 + 7.6, UP);
  // The sides of the tall middle part, above the roofs of the wings.
  b.use(C.cream, KIND.paint, { night: 0.45, lit: 0.04 });
  flat(b, [pt(R_WALL, G0, F0 + 7.6), pt(GR - 0.5, G0, F0 + 7.6), pt(GR - 0.5, G0, F0 + 9.9), pt(R_WALL, G0, F0 + 9.9)], [-1, 0, 0.3]);
  flat(b, [pt(R_WALL, G1, F0 + 7.6), pt(GR - 0.5, G1, F0 + 7.6), pt(GR - 0.5, G1, F0 + 9.9), pt(R_WALL, G1, F0 + 9.9)], [1, 0, -0.6]);
}

// The big letters: red plates with white letters on the canopy, along the main edge of it, as the pictures show. S stands at the east end,
// so that the name reads from the street. The edge has four straight pieces, so the plates stand a little turned, as on the curve.
// A plate is about 1.9 m high and 1.35 m wide (the I is narrower, the M wider), a white box behind it; there is 0.45 m between them
// and 2.2 m between the words. These measures come from the pictures: they are estimated.
const WORDS = 'STADIUM NEGARA';
function letters(t, F0) {
  const { plain } = t, line = [J[6], J[5], J[4], J[3], J[2]]; // from the east corner (-920.4, 1842.8) to the west one (-947.6, 1827.5)
  const lens = line.slice(1).map((q, i) => Math.hypot(q[0] - line[i][0], q[1] - line[i][1])), base = F0 + 4.85, h = 1.9, gap = 0.45, up = 0.15;
  const wide = (ch) => (ch === ' ' ? 2.2 - gap : 1.35 * (WIDTH[ch] ?? 1));
  const total = [...WORDS].reduce((s, ch) => s + wide(ch) + gap, -gap);
  let at = (lens.reduce((s, l) => s + l, 0) - total) / 2;
  for (const ch of WORDS) {
    const w = wide(ch), mid = at + w / 2;
    at += w + gap;
    if (ch === ' ') continue;
    let s = mid, i = 0;
    while (i < lens.length - 1 && s > lens[i]) s -= lens[i++];
    const [p, q] = [line[i], line[i + 1]], d = [(q[0] - p[0]) / lens[i], (q[1] - p[1]) / lens[i]], n = [-d[1], d[0]];
    // Going west the street is on the right: that is the way out. The plates stand 0.35 m inside the edge, on the slab.
    standing(t, p[0] + d[0] * s - n[0] * 0.35, base, p[1] + d[1] * s - n[1] * 0.35, Math.atan2(n[1], n[0]), (o) => {
      if (!plain) o.b.use(C.white, KIND.paint, { night: 0.5, lit: 0.05 }).box(-0.28, 0, up, up + h, -w / 2, w / 2, 'zZY');
      boardAcross(o, 'negLetter' + ch, 0.04, up, 0, w, h, 1);
    });
  }
}

// What people bump into: the ring of the map, a little inside it, and the outline of the front block. The canopy is open: the wall
// there stands along the glass and round the two end piers.
function walls(t, F0) {
  const g = t.ground, hi = F0 + H_ROOF + 2;
  const chain = (pts) => {
    for (let i = 1; i < pts.length; i++) t.wall(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], Math.min(g(...pts[i - 1]), g(...pts[i])) - 2, hi);
  };
  // The ring, from the east end of the front block round the back to its west end.
  chain(Array.from({ length: N - 5 }, (_, i) => inside(CORNERS[(6 + i) % N], 0.4)));
  // The front block, from its west end round to its east end.
  const glass = [PIER, LEN / 4, LEN / 2, (LEN * 3) / 4, LEN - PIER].map((s) => spot(GR - 0.5, azAt(s)));
  chain([inside(CORNERS[0], 0.3), ...W.map((p) => inside(p, 0.3)), spot(61.4, G0), spot(61.4, azAt(PIER)), ...glass, spot(62.7, azAt(LEN - PIER)), spot(62.7, G1),
    ...E.map((p) => inside(p, 0.3)), inside(CORNERS[6], 0.3)]);
}

export function* negara(t) {
  const g = (x, z) => t.ground(x, z);
  // The ground in front of the glass wall.
  const F0 = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55].reduce((s, az) => s + g(...spot(GR, az)), 0) / 10;
  dome(t, F0);
  yield;
  drum(t, F0);
  yield;
  base(t, F0);
  yield;
  yield* struts(t, F0);
  yield;
  canopy(t, F0);
  yield;
  ground(t, F0);
  yield;
  upper(t, F0);
  yield;
  screens(t, F0, W);
  screens(t, F0, E);
  ends(t, F0);
  roofs(t, F0);
  yield;
  letters(t, F0);
  walls(t, F0);
  yield;
}
