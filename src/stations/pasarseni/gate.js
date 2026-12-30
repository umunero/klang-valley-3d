// The south gate of Petaling Street at Jalan Sultan, and the high curved roof that goes from there along the whole street to the north gate. Like a photo of about 2025, measured in
// docs/places/jalansultan.md: red pillars, a blue board with golden letters, golden tiles; behind it a white vault with panels in four colours, on slanting columns.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, eaves, facing, soft } from '../kit/shapes.js';
import { HAN, SERIF, dice, lantern, sign } from '../kit/things.js';

// The middles of its two front pillars, left and right as one sees them from Jalan Sultan. The gate stands square to the street.
export const SOUTH = [[-1529.2, 1693.7], [-1522.15, 1692.87]];
const RED = 0x7e2528, DEEP = 0x4a1a1b, GOLD = 0xc7a14a, TILES = 0xbd9f55, MOUTH = 0xdcc878;
const BACK = -1; // where the two pillars behind stand
const EAVE = { over: 1.55, out: 0.95, rear: -1.95, y: 6.95 }, TOP = { over: 0.35, front: -0.3, rear: -0.7, y: 8.1 }, RIDGE = 8.62; // the roof: its lower edge, its upper edge, the golden pipe on it

export function south(t) {
  facing(t, SOUTH, (o) => {
    const { b, plain, wide: w } = o, n = plain ? 6 : 12;
    for (const x of [0, w]) {
      const foot = o.low(x, 0) - 0.4;
      b.use(RED, KIND.paint, { night: 0.26 });
      for (const z of [0, BACK]) {
        b.tube([x, foot, z], [x, EAVE.y - 0.1, z], 0.24, 0.24, n, false);
        o.wall(x - 0.24, z, x + 0.24, z, foot, 7);
        o.wall(x, z - 0.24, x, z + 0.24, foot, 7);
      }
      b.box(x - 0.09, x + 0.09, 6.5, 6.78, BACK, 0, 'xXyY');
      b.use(0x8c8a86, KIND.stone, { night: 0.25 }).tube([x, foot, 0], [x, foot + 0.75, 0], 0.33, 0.3, n, true);
      b.use(GOLD, KIND.gold, { night: 0.5 }).tube([x, 5.92, 0], [x, 6.3, 0], 0.255, 0.255, n, false);
    }
    // Beams, and a red wall between them that carries the boards.
    b.use(RED, KIND.paint, { night: 0.26 }).box(-0.4, w + 0.4, 6.52, 6.92, -0.13, 0.13, 'xXyzZ').box(0.2, w - 0.2, 3.72, 6.52, -0.06, 0.06, 'xXyzZ').box(0.1, w - 0.1, 3.66, 3.86, -0.12, 0.12, 'yYzZ');
    face(o);
    sign(o, 'pillarLeft', -0.16, 0.16, 2.65, 5.4, { z: 0.2, thick: 0.08, frame: GOLD, rim: 0.02 });
    sign(o, 'pillarRight', w - 0.16, w + 0.16, 2.65, 5.4, { z: 0.2, thick: 0.08, frame: GOLD, rim: 0.02 });
    beside(o, [w, 0], [0, 0], face);
    roof(o);
    for (const x of [-0.78, w + 0.78]) {
      lantern(o, x, 5.72, 0.45, 0.46, 0xb1231f);
      b.use(0x2a2523).beam([x, 6.6, 0.45], [x, 6.9, 0.45], 0.02);
    }
    // A lamp below the eaves lights the board.
    b.use(0xdfdcd2, 0, { glow: 0.45 }).box(0.5, w - 0.5, 6.79, 6.83, 0.62, 0.67, 'xXyYzZ');
  });
}

// The boards, the same on both sides. What the side to Petaling Street looks like is a guess.
function face(o) {
  const w = o.wide;
  sign(o, 'south', 0.33, w - 0.33, 4.8, 6.42, { z: 0.06, thick: 0.08, frame: GOLD, rim: 0.045 });
  sign(o, 'welcome', 0.26, w - 0.26, 3.93, 4.7, { z: 0.06, thick: 0.05, frame: 0xcfc6a6, rim: 0.02 });
}

// Golden tiles on all four sides, round ends along the eaves, a pipe of gold on the top, tails that curl up at the corners.
function roof(o) {
  const { b, plain, wide: w } = o, l = -EAVE.over, r = w + EAVE.over, l1 = -TOP.over, r1 = w + TOP.over, { out: f, rear: k, y: y0 } = EAVE, { front: f1, rear: k1, y: y1 } = TOP, long = Math.hypot(f - f1, y1 - y0), side = Math.hypot(l1 - l, y1 - y0);
  b.use(TILES, KIND.clay, { night: 0.27 });
  b.face([[l, y0, f], [r, y0, f], [r1, y1, f1], [l1, y1, f1]], null, [[l, 0], [r, 0], [r1, long], [l1, long]]);
  b.face([[r, y0, k], [l, y0, k], [l1, y1, k1], [r1, y1, k1]], null, [[r, 0], [l, 0], [l1, long], [r1, long]]);
  b.face([[r, y0, f], [r, y0, k], [r1, y1, k1], [r1, y1, f1]], null, [[0, 0], [f - k, 0], [f - k1, side], [f - f1, side]]);
  b.face([[l, y0, k], [l, y0, f], [l1, y1, f1], [l1, y1, k1]], null, [[k, 0], [f, 0], [f1, side], [k1, side]]);
  if (!plain) {
    const ends = { every: 0.3, long: 0.55, mouth: MOUTH, r: 0.105 }, deep = f - k;
    eaves(b, l + 0.05, r - 0.05, f + 0.02, y0, f1, y1, TILES, ends);
    beside(o, [r, 0], [l, 0], (s) => eaves(s.b, 0.05, r - l - 0.05, -k + 0.02, y0, -k1, y1, TILES, ends));
    beside(o, [r, f], [r, k], (s) => eaves(s.b, 0.05, deep - 0.05, 0.02, y0, r1 - r, y1, TILES, ends));
    beside(o, [l, k], [l, f], (s) => eaves(s.b, 0.05, deep - 0.05, 0.02, y0, l - l1, y1, TILES, ends));
  }
  b.use(GOLD, KIND.paint, { night: 0.36 });
  for (const [x, z, x1, z1] of [[l, f, l1, f1], [r, f, r1, f1], [l, k, l1, k1], [r, k, r1, k1]]) b.tube([x, y0 + 0.09, z], [x1, y1 + 0.06, z1], 0.09, 0.09, plain ? 4 : 6, false);
  b.box(l1 - 0.06, r1 + 0.06, y1 - 0.03, y1 + 0.1, k1 - 0.06, f1 + 0.06, 'xXYzZ').box(l1 + 0.04, r1 - 0.04, y1 + 0.1, y1 + 0.24, k1 + 0.04, f1 - 0.04, 'xXYzZ');
  const mid = (f1 + k1) / 2;
  b.use(GOLD, KIND.gold, { night: 0.36 }).tube([-0.2, RIDGE, mid], [w + 0.2, RIDGE, mid], 0.11, 0.11, plain ? 5 : 10, true);
  b.use(0x8a6d2a, KIND.paint, { night: 0.35 });
  for (let i = 0; i <= 5; i += plain ? 5 : 1) b.beam([0.1 + ((w - 0.2) * i) / 5, y1 + 0.2, mid], [0.1 + ((w - 0.2) * i) / 5, RIDGE, mid], 0.07);
  // The tails.
  b.use(GOLD, KIND.paint, { night: 0.36 });
  tail(b, l1 + 0.02, y1 + 0.17, mid, -1, 0, 1);
  tail(b, r1 - 0.02, y1 + 0.17, mid, 1, 0, 1);
  const s = Math.SQRT1_2;
  for (const [x, z, dx, dz] of [[l, f, -s, s], [r, f, s, s], ...(plain ? [] : [[l, k, -s, -s], [r, k, s, -s]])]) tail(b, x - dx * 0.35, y0 + 0.2, z - dz * 0.35, dx, dz, 0.75);
  // From below: dark red boards, a red edge below the tiles, two arms at each end.
  b.use(DEEP, KIND.ribs, { night: 0.24 });
  soft(b, [[l + 0.06, y0 - 0.09, k + 0.06], [r - 0.06, y0 - 0.09, k + 0.06], [r - 0.06, y0 - 0.09, f - 0.06], [l + 0.06, y0 - 0.09, f - 0.06]], [0.8, 0.8, 1, 1]);
  b.use(RED, KIND.paint, { night: 0.24 });
  b.box(l + 0.05, r - 0.05, y0 - 0.2, y0 - 0.04, f - 0.13, f - 0.05, 'xXyzZ').box(l + 0.05, r - 0.05, y0 - 0.2, y0 - 0.04, k + 0.05, k + 0.13, 'xXyzZ');
  for (const x of [l + 0.05, r - 0.13]) b.box(x, x + 0.08, y0 - 0.2, y0 - 0.04, k + 0.13, f - 0.13, 'xXy');
  for (const [x, far] of [[0, l + 0.2], [w, r - 0.2]]) b.beam([x, 6.3, 0], [far, 6.8, 0], 0.12).beam([x, 6.5, 0], [x, 6.8, f - 0.1], 0.1);
}

// A tail of gold that swings out and up from a corner of the roof: a flat band, seen from both sides. dx, dz: which way it goes; size 1 is 0.75 m high.
const TAIL = [[-0.1, 0, 0.09], [0.2, 0.03, 0.08], [0.39, 0.19, 0.07], [0.47, 0.42, 0.075], [0.4, 0.63, 0.1], [0.25, 0.76, 0.015]];
function tail(b, x, y, z, dx, dz, size) {
  const at = (i, k) => {
    const [u, v, r] = TAIL[i], p = TAIL[Math.max(0, i - 1)], q = TAIL[Math.min(TAIL.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = (u - (k * r * (q[1] - p[1])) / l) * size;
    return [x + dx * a, y + (v + (k * r * (q[0] - p[0])) / l) * size, z + dz * a];
  };
  for (let i = 1; i < TAIL.length; i++) { const ring = [at(i - 1, -1), at(i, -1), at(i, 1), at(i - 1, 1)]; b.face(ring).face([...ring].reverse()); }
}

// ---------- the roof over the street ----------

const HALF = 5.7, EDGE = 11.4, CROWN = 13.7, TRUNK = [3.4, 3.75, 4.7]; // metres: half its width, its height at the edge and in the middle; a column: how far from the middle at its foot and at its head, how high
const FRAME = 0xd9dcda, PALE = 0x8f8987, COLOURS = [0x2a3b55, 0x7c2c38, 0xa87c38, 0x285a50];
const arch = (s) => CROWN - (CROWN - EDGE) * s * s;

// line: the middle of the street, [x, z]. clear: places [x, z, r] where no column can stand, because another road crosses there.
export function* vault(t, line, clear = []) {
  const { b, plain } = t, n = plain ? 4 : 6, spans = [];
  // Places along the line, about 10 m from each other, with the way across.
  const long = line.slice(1).map((q, i) => Math.hypot(q[0] - line[i][0], q[1] - line[i][1])), all = long.reduce((a, c) => a + c, 0), count = Math.round(all / (plain ? 18 : 9.6));
  const place = (s) => { let i = 0; while (i < long.length - 1 && s > long[i]) s -= long[i++]; const k = s / long[i]; return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k]; };
  for (let i = 0; i <= count; i++) {
    const s = (all * i) / count, [x, z] = place(s), p = place(Math.max(0, s - 5)), q = place(Math.min(all, s + 5)), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // Its height follows the street, but without its small waves.
    const y = [-8, 0, 8].reduce((a, d) => { const g = place(Math.min(all, Math.max(0, s + d))); return a + t.ground(...g) / 3; }, 0);
    spans.push({ x, y, z, ax: (q[0] - p[0]) / l, az: (q[1] - p[1]) / l });
  }
  const at = (q, u, y, along = 0) => [q.x - q.az * u + q.ax * along, q.y + y, q.z + q.ax * u + q.az * along]; // u: metres to the right of somebody who walks along the line
  const chance = dice(6);
  for (let i = 1; i <= count; i++) {
    const p = spans[i - 1], q = spans[i], deep = Math.hypot(q.x - p.x, q.z - p.z);
    for (let j = 0; j < n; j++) {
      const s0 = -1 + (2 * j) / n, s1 = s0 + 2 / n, ring = (d) => [at(p, s0 * HALF, arch(s0) + d), at(p, s1 * HALF, arch(s1) + d), at(q, s1 * HALF, arch(s1) + d), at(q, s0 * HALF, arch(s0) + d)], wide = (2 * HALF) / n;
      b.use(0xc6cbca, KIND.ribs, { night: 0.1 }).face(ring(0.06), null, [[0, 0], [wide, 0], [wide, deep], [0, deep]]);
      const [c0, c1, c2, c3] = ring(0);
      if (!plain) { board(t, `panels${(i * 2 + j) % 3}`, (i + j) % 2 ? [c0, c3, c2, c1] : [c2, c1, c0, c3], true); continue; }
      b.use(PALE, 0, { night: 0.12 }).face([c0, c3, c2, c1]);
      // Weak devices get one coloured panel in each field.
      const k = 0.15 + chance(0, 0.6), mix = (a, d, f) => a.map((v, m) => v + (d[m] - v) * f - (m === 1 ? 0.03 : 0));
      b.use(COLOURS[(i * 3 + j) % 4], 0, { night: 0.12 }).face([mix(c0, c3, k), mix(c0, c3, k + 0.2), mix(c1, c2, k + 0.2), mix(c1, c2, k)]);
    }
    // White beams along both edges and in the middle, and an arch where two fields meet.
    b.use(FRAME, KIND.paint, { night: 0.17 });
    for (const s of plain ? [-1, 1] : [-1, 0, 1]) b.tube(at(p, s * HALF, arch(s) - 0.06), at(q, s * HALF, arch(s) - 0.06), 0.1, 0.1, plain ? 3 : 5, false);
    if (!plain) for (let j = 0; j < n; j++) { const s0 = -1 + (2 * j) / n, s1 = s0 + 2 / n; b.tube(at(q, s0 * HALF, arch(s0) - 0.08), at(q, s1 * HALF, arch(s1) - 0.08), 0.075, 0.075, 4, false); }
    yield;
  }
  for (const q of [spans[0], spans[count]]) for (let j = 0; j < n; j++) { const s0 = -1 + (2 * j) / n, s1 = s0 + 2 / n; b.use(FRAME, KIND.paint, { night: 0.17 }).tube(at(q, s0 * HALF, arch(s0)), at(q, s1 * HALF, arch(s1)), 0.12, 0.12, plain ? 3 : 6, false); }
  // The columns: a trunk on each side in the middle of a field, from its head slanting pipes to the edge and up to the vault.
  for (let i = 1; i <= count; i++) {
    const p = spans[i - 1], q = spans[i], m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2, ax: q.ax + p.ax, az: q.az + p.az }, l = Math.hypot(m.ax, m.az), [foot, head, high] = TRUNK, reach = plain ? 0 : 3.1;
    m.ax /= l;
    m.az /= l;
    if (clear.some(([x, z, r]) => Math.hypot(m.x - x, m.z - z) < r)) continue;
    for (const k of [-1, 1]) {
      const from = at(m, k * foot, 0), low = t.ground(from[0], from[2]) - 0.2, top = at(m, k * head, high);
      b.use(FRAME, KIND.paint, { night: 0.26 }).tube([from[0], low, from[2]], top, 0.15, 0.13, plain ? 4 : 8, false);
      for (const along of plain ? [0] : [-reach, reach]) {
        b.tube(top, at(m, k * (HALF - 0.08), EDGE - 0.1, along), 0.085, 0.075, plain ? 3 : 5, false);
        b.tube(top, at(m, k * 1.7, arch(1.7 / HALF) - 0.1, along * 0.75), 0.085, 0.075, plain ? 3 : 5, false);
      }
      t.wall(from[0] - 0.15, from[2], from[0] + 0.15, from[2], low, low + 5);
      t.wall(from[0], from[2] - 0.15, from[0], from[2] + 0.15, low, low + 5);
      // A lamp at the head of each column.
      b.use(0xfff0d2, 0, { glow: 0.9 }).beam(at(m, k * (head - 0.35), high - 0.35, -0.55), at(m, k * (head - 0.35), high - 0.35, 0.55), 0.1, 0.05);
    }
    if (i % 3 === 0) yield;
  }
}

// ---------- the boards ----------

const back = (g, w, h, color) => { g.fillStyle = color; g.fillRect(0, 0, w, h); };
const middle = (g, font, ink) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font; g.fillStyle = ink; };
// Letters like cut out of gold: a dark one behind, a bright one before it.
function golden(g, text, x, y, wide, font) {
  middle(g, font, '#1a1f3c');
  g.fillText(text, x + 3, y + 3, wide);
  g.fillStyle = '#e0c474';
  g.fillText(text, x, y, wide);
}
// Four letters below each other. The real pillars have seven; only the first four can be read on both in the photo.
const pillar = (letters) => ({
  w: 72, h: 620,
  paint(g, w, h) {
    back(g, w, h, '#a51d22');
    g.fillStyle = '#c9a24a';
    for (const y of [0, h - 44]) { g.fillRect(0, y, w, 44); g.fillStyle = '#7d5f22'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(8 + (i % 5) * 14, y + 12 + Math.floor(i / 5) * 18, 5, 0, 7); g.fill(); } g.fillStyle = '#c9a24a'; }
    [...letters].forEach((c, i) => { middle(g, `700 56px ${HAN}`, '#f0d793'); g.fillText(c, w / 2, 112 + i * 132); });
  },
});
// A field of the vault from below: pale panels in white frames, about every third one has a colour.
const panels = (seed) => ({
  w: 352, h: 72,
  paint(g, w, h) {
    back(g, w, h, '#bfc1bf');
    const chance = dice(seed), n = 11;
    for (let i = 0; i < n; i++) {
      const c = chance(0, 1);
      g.fillStyle = c < 0.62 ? ['#8a8482', '#948e8c', '#7f7a79'][i % 3] : ['#2a3b55', '#7c2c38', '#a87c38', '#285a50'][Math.floor(chance(0, 4))];
      g.fillRect((w * i) / n + 2, 4, w / n - 4, h - 8);
    }
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.fillRect(0, h * 0.5 - 1, w, 2);
  },
});
export const boards = {
  // The Chinese name is written from right to left. The real board has a coat of arms on both sides; here a plain field stands for it.
  south: {
    w: 1024, h: 252,
    paint(g, w, h) {
      back(g, w, h, '#23418a');
      g.strokeStyle = '#e8e3cf';
      g.lineWidth = 6;
      g.strokeRect(6, 6, w - 12, h - 12);
      golden(g, 'JALAN PETALING', w / 2, 62, 850, `700 92px ${SERIF}`);
      golden(g, '街　廠　茨', w / 2, 136, 420, `700 62px ${HAN}`);
      golden(g, 'PETALING STREET', w / 2, 206, 620, `700 64px ${SERIF}`);
      for (const x of [44, w - 172]) {
        g.fillStyle = '#d9d8cc'; g.fillRect(x, 112, 128, 122);
        g.fillStyle = '#b9b7a8'; g.fillRect(x + 5, 117, 118, 112);
        g.fillStyle = '#a2323a'; g.beginPath(); g.moveTo(x + 36, 142); g.lineTo(x + 92, 142); g.lineTo(x + 92, 178); g.quadraticCurveTo(x + 90, 204, x + 64, 216); g.quadraticCurveTo(x + 38, 204, x + 36, 178); g.fill();
        g.fillStyle = '#d9d8cc'; g.fillRect(x + 36, 166, 56, 10);
      }
    },
  },
  welcome: {
    w: 1024, h: 120,
    paint(g, w, h) {
      const s = g.createLinearGradient(0, 0, w, 0);
      [[0, '#e9dfae'], [0.2, '#f2efe4'], [0.8, '#f0ede2'], [1, '#e6dcb0']].forEach(([t, c]) => s.addColorStop(t, c));
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
      middle(g, '700 50px Arial, sans-serif', '#2b2f63');
      g.fillText('SELAMAT DATANG', 262, h * 0.5, 420);
      g.fillStyle = '#a3263a';
      g.fillText('WELCOME', 652, h * 0.5, 240);
      g.fillStyle = '#55524e';
      g.font = `700 42px ${HAN}`;
      g.fillText('欢迎光临', 904, h * 0.5, 170);
      g.fillStyle = '#2b2f63';
      for (const x of [502, 796]) { g.beginPath(); g.arc(x, h * 0.5, 5, 0, 7); g.fill(); }
    },
  },
  pillarLeft: pillar('萬客雲聚'), pillarRight: pillar('千檔並列'),
  panels0: panels(4), panels1: panels(15), panels2: panels(23),
};
