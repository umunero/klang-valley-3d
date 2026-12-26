// The red wall of the MRT station Bukit Bintang. It is one wall from the ticket hall down to the lower platform, with one pattern
// that repeats exactly, measured in photos: slanted at 30 degrees like the escalators in front of it, rows of 0.2855 m, cells of
// 1.239 m. Eight cells are one piece of the pattern: a dark sheet of glass of 2 cells in one row, a red panel of 2 cells in two rows
// and one of 1 cell in two rows. Nothing here needs three.js.

import { KIND } from '../../world/build.js';

const ROW = 0.2855, CELL = 1.239, SLANT = 0.4945; // how high a row is, how long a cell, and how much further east the next row begins
const FROM = 32.45, LOW = 0.225; // where the first cell begins on the floor of the upper platform, and the first row above it
const JOINT = 0.006;
export const PATTERN = { row: ROW, cell: CELL, slant: SLANT, from: FROM, low: LOW }; // for mirror.js

// Corners of the pattern: j cells to the east, k rows up. Gives [along the platform, up from the floor of the upper platform].
const corner = (j, k) => [FROM - CELL * j - (SLANT / ROW) * LOW - SLANT * k, LOW + ROW * k];

// The three kinds of panel: where in the piece of the pattern they begin, how many cells and rows they have, their colour, and how far
// their four corners stand out from the wall: low east, low west, high west, high east. The wall is folded forward and back.
const PANELS = [
  { j: 3, k: 0, cells: 2, rows: 1, color: 0x331210, out: [0.012, 0.012, 0.012, 0.012], glass: true },
  { j: 5, k: 0, cells: 2, rows: 2, color: 0x8c2724, out: [0.075, 0.045, 0.03, 0.06] },
  { j: 7, k: 0, cells: 1, rows: 2, color: 0x9e322f, out: [0.035, 0.075, 0.085, 0.045] },
];

// Cuts an outline of [u, y, out] at a line: keeps what lies on the side where at() is not negative.
function cut(ring, at) {
  const kept = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], a = at(p), b = at(q);
    if (a >= 0) kept.push(p);
    if (a < 0 !== b < 0) { const s = a / (a - b); kept.push(p.map((x, n) => x + (q[n] - x) * s)); }
  });
  return kept;
}

// The panels between u0 and u1 along the platform and y0 and y1 up from the floor of the upper platform: { ring, color, glass },
// the ring as [u, y, out]. keep: more lines that cut the wall, each a function of such a point, and only where it is not negative
// something is left. The tests look at them too.
export function* panels(u0, u1, y0, y1, keep = []) {
  const k0 = Math.floor((y0 - LOW) / ROW) - 2, k1 = Math.ceil((y1 - LOW) / ROW) + 1;
  // Every place of the pattern: 3 cells on and 1 row down, or 1 cell back and 3 rows up.
  for (let n = Math.floor((k0 - 60) / 3); n <= Math.ceil((k1 + 60) / 3); n++) {
    for (let m = 3 * n - k1; m <= 3 * n - k0; m++) {
      for (const panel of PANELS) {
        const j = panel.j + 3 * m - n, k = panel.k - m + 3 * n, east = j + panel.cells, top = k + panel.rows;
        const low = corner(j, k), high = corner(east, top);
        if (high[0] > u1 + 2 || low[0] < u0 - 2 || low[1] > y1 || high[1] < y0) continue;
        const [a, b, c, d] = [corner(east, k), corner(j, k), corner(j, top), corner(east, top)], lean = SLANT / ROW;
        let ring = [
          [a[0] + JOINT + lean * -JOINT, a[1] + JOINT / 2, panel.out[0]], [b[0] - JOINT + lean * -JOINT, b[1] + JOINT / 2, panel.out[1]],
          [c[0] - JOINT + lean * JOINT, c[1] - JOINT / 2, panel.out[2]], [d[0] + JOINT + lean * JOINT, d[1] - JOINT / 2, panel.out[3]],
        ];
        for (const at of [(p) => p[0] - u0, (p) => u1 - p[0], (p) => p[1] - y0, (p) => y1 - p[1], ...keep]) if (ring.length) ring = cut(ring, at);
        if (ring.length > 2) yield { ring, color: panel.color, glass: panel.glass, id: [m, n] };
      }
    }
  }
}

// Draws them. put(points, towards): lays one flat piece, its points as [u, y, metres out from the wall]. towards: 'out', or a direction.
// dim(u, y): how much light a place of the wall gets, 1 is as usual, y here in metres above the lower rails.
export function* redWall(k, { u0, u1, y0, y1, put, keep = [], dim = null }) {
  const { b, lit, plain } = k, lay = dim ? (...piece) => k.shade(dim, () => put(...piece)) : put;
  b.use(0x160908, KIND.plain, { lit: 0.5 });
  put(keep.reduce((ring, at) => cut(ring, at), [[u0, y0, 0], [u1, y0, 0], [u1, y1, 0], [u0, y1, 0]]), 'out');
  let n = 0;
  for (const { ring, color, glass } of panels(u0, u1, y0, y1, keep)) {
    if (++n % 60 === 0) yield;
    b.use(color, glass ? KIND.glass : KIND.paint, { lit });
    lay(ring, 'out');
    if (plain || glass) continue;
    // The edges of the red panels, which stand out a little. Where the wall is cut they lie 4 mm further in: there a ceiling may end in the same plane.
    b.use(0x5d120d, KIND.paint, { lit: lit * 0.7 });
    const mu = ring.reduce((s, p) => s + p[0], 0) / ring.length, my = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], n = [q[1] - p[1], p[0] - q[0]], away = n[0] * (p[0] - mu) + n[1] * (p[1] - my) < 0 ? -1 : 1;
      const ends = (u) => Math.abs(p[0] - u) < 1e-6 && Math.abs(q[0] - u) < 1e-6, off = ends(u0) ? 0.004 : ends(u1) ? -0.004 : 0;
      if (keep.some((at) => at(p) < 1e-6 && at(q) < 1e-6)) return; // what cuts it there lies on it
      lay([[p, 0], [q, 0], [q, q[2]], [p, p[2]]].map(([[u, y], out]) => [u + off, y, out]), [n[0] * away, n[1] * away, 0]);
    });
  }
}
