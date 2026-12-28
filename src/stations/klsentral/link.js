// The way on foot from Muzium Negara (MRT) to the LRT at KL Sentral, as it looks: the corridor with its mural, the lobby with its
// round columns, the walkway with its travelators, the red sign over the way into the building, the main hall with its stars and
// red columns, the red wall with the flag and the grey lobby behind the gates. Where the way runs is in src/transit/walks/klsentral.js;
// what is known of its look, and from where, in docs/places/klsentral.md. The sizes of the things are not known.
// In a piece's own coordinates: u along it, v to the right of somebody who walks to the LRT, heights in the world.

import { LIT } from '../../transit/walks/draw.js';
import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { board, boardAcross, travelator } from '../parts.js';

const BLACK = 0x17181a, WHITE = 0xf2f3f1, STEEL = 0xb6bcc1, YELLOW = 0xdaa21d, RED = 0xc04a2f, DARK = 0x2b2826;
const STONE = 0x9fa19c, OUTSIDE = 0xe9ebec; // grey floors, and the white walls seen from the street
const GRANITE = { floor: 0xcdb09c, wall: 0xc6a895 }; // pink-beige
const BEHIND = { floor: 0xa9a7a1, wall: 0x9a9b98 }; // grey stone, behind the gates
const PANELS = 0x7b3029, TIMBER = 0x9a6b42; // dark red and brown, like timber
const CEILING = 0.78; // the light on a ceiling that is always on, as on the usual one
const LINE = [-0.95, -0.65]; // the line for blind people, left of the middle
const WINDOWS = [0.45, 2.7]; // of the walkway: metres above the floor

// Two travelators side by side on the left and one on the right: in reality three run side by side, here the middle stays free.
// The arrow leads from the escalators to the end of the walkway on a slant that begins 1.1 m left of the middle, so the inner one
// on the left stays clear of that.
export const TRAVELATORS = [
  { leg: 'walkway', u0: 12, u1: 34, v0: -3.4, v1: -2.4 },
  { leg: 'walkway', u0: 12, u1: 34, v0: -2.35, v1: -1.35 },
  { leg: 'walkway', u0: 12, u1: 34, v0: 2.35, v1: 3.4 },
];

// ---------- the boards ----------

// The flag of Malaysia: 14 stripes, and in the blue corner a crescent and a star of 14 points.
function flag(g, w, h) {
  const stripe = h / 14, dot = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? '#ffffff' : '#cc0001';
    g.fillRect(0, i * stripe, w, stripe + 1);
  }
  g.fillStyle = '#010066';
  g.fillRect(0, 0, w / 2, stripe * 8);
  dot(w * 0.17, stripe * 4, stripe * 2.7, '#ffcc00');
  dot(w * 0.2, stripe * 4, stripe * 2.3, '#010066');
  g.fillStyle = '#ffcc00';
  g.beginPath();
  for (let i = 0; i < 28; i++) {
    const r = stripe * (i % 2 ? 1 : 2.3), a = (i * Math.PI) / 14 - Math.PI / 2;
    g.lineTo(w * 0.31 + r * Math.cos(a), stripe * 4 + r * Math.sin(a));
  }
  g.closePath();
  g.fill();
}

// Those of the pieces above the ground, for the file of KL Sentral. The wording is ours, there are no logos.
export const boards = {
  klRed: { text: 'KL SENTRAL', ink: '#ffffff', back: '#c4161c', w: 480, h: 48 },
  klia: { text: 'KLIA Transit', sub: 'Tiket · Tickets', ink: '#ffffff', back: '#c42f78', w: 448, h: 84 },
  service: { text: 'Khidmat Pelanggan', sub: 'Customer Service', ink: '#ffffff', back: '#b3261e', w: 448, h: 80 },
  flag: { w: 400, h: 200, paint: flag },
};
// And of those below it, for the file of Muzium Negara: the sign in the lobby, both ways.
const SIGN = { back: '#2b3038', ink: '#ffffff', weight: 600 };
export const deepBoards = {
  klLobby: { ...SIGN, w: 640, h: 128, lines: [[null, 'Platinum Sentral · Q Sentral', 'up'], [null, 'Menara CIMB · Hilton · Meridien', 'up']] },
  klBack: { ...SIGN, w: 640, h: 72, lines: [[null, 'MRT Muzium Negara', 'up']] },
};

// ---------- flat shapes ----------

// From where to where a piece reaches at v: at a bend one side is longer.
const ends = ({ long, start, end }, v) => [v * start, long + v * end];
const quad = (a0, a1, c0, c1) => [[a0, c0], [a1, c0], [a1, c1], [a0, c1]];
const square = (u, v, r, turn) => [0, 1, 2, 3].map((i) => [u + r * Math.cos(turn + (i * Math.PI) / 2), v + r * Math.sin(turn + (i * Math.PI) / 2)]);
// A round thing, n corners, around u, h: from angle a to c (0 is along u, a quarter up)
const disc = (u, h, r, n, a = 0, c = 2 * Math.PI) => Array.from({ length: c - a > 6 ? n : n + 1 }, (_, i) => [u + r * Math.cos(a + ((c - a) * i) / n), h + r * Math.sin(a + ((c - a) * i) / n)]);

// On the floor: corners [u, v] at the height y.
const onFloor = (b, y, corners) => flat(b, corners.map(([u, v]) => [u, y, v]), UP);
// On the wall of one side (s: 1 right, -1 left), off metres in front of it: corners [u, y].
const onWall = (b, leg, s, off, corners) => flat(b, corners.map(([u, y]) => [u, y, s * (leg.half - off)]), [0, 0, -s]);

// A black band along the foot of both walls.
function skirting(b, leg) {
  b.use(BLACK, KIND.paint, { lit: LIT });
  for (const s of [-1, 1]) {
    const [a, c] = ends(leg, s * (leg.half - 0.012));
    onWall(b, leg, s, 0.012, quad(a, c, leg.y, leg.y + 0.17));
  }
}

// The line that blind people follow, from u = from to u = to, or from end to end.
function guide(b, leg, color, from = null, to = null) {
  const [v0, v1] = LINE, [a, c] = ends(leg, v0), [d, e] = ends(leg, v1);
  b.use(color, KIND.bumps, { lit: LIT });
  onFloor(b, leg.y + 0.006, [[from ?? a, v0], [to ?? c, v0], [to ?? e, v1], [from ?? d, v1]]);
}

// A board on the wall of one side (s), facing the middle, with its lower middle at u, y, v.
function onSide(t, name, s, u, y, v, w, h) {
  const l = u + (s * w) / 2, r = u - (s * w) / 2;
  board(t, name, [[l, y, v], [r, y, v], [r, y + h, v], [l, y + h, v]]);
}

// A round column of n faces, with a wall of six around it.
function pillar(t, u, v, y0, y1, r, hex, n) {
  t.b.use(hex, KIND.paint, { lit: LIT }).tube([u, y0, v], [u, y1, v], r, r, n, false);
  const at = (i) => [u + r * Math.cos((i * Math.PI) / 3), v + r * Math.sin((i * Math.PI) / 3)];
  for (let i = 0; i < 6; i++) t.wall(...at(i), ...at(i + 1), y0 - 0.2, y1);
}

// ---------- the corridor behind the gates of the MRT, and the lobby ----------

// The mural on the left wall: the real one shows people and markets. Ours is a pattern of its own of big simple shapes, in scenes
// of SCENE metres. put(color, layer, corners): u from the start of the scene, heights above the floor; a higher layer lies in front.
const SCENE = 4.6;
const PAINT = { red: 0xd8432f, orange: 0xf08a24, yellow: 0xf2c12e, green: 0x2f9e5b, teal: 0x1d9a9e, blue: 0x2a6fc9, purple: 0x7a4fb3, pink: 0xe0577f, navy: 0x1f2f5f, brown: 0x8a5a3b, chalk: 0xf7f5ef };

function hills(put, fine) {
  put(PAINT.orange, 0, disc(1.1, 1.9, 0.55, fine ? 12 : 8));
  put(PAINT.teal, 1, [[0.1, 0.35], [3.3, 0.35], [1.7, 1.75]]);
  put(PAINT.green, 2, [[1.9, 0.35], [4.3, 0.35], [3.1, 1.35]]);
  if (!fine) return;
  for (const [u, h] of [[2.4, 2.45], [3.2, 2.15]]) {
    put(PAINT.navy, 0, [[u, h], [u + 0.22, h + 0.14], [u + 0.2, h + 0.03]]);
    put(PAINT.navy, 0, [[u + 0.22, h + 0.14], [u + 0.44, h], [u + 0.24, h + 0.03]]);
  }
}

function umbrellas(put, fine) {
  for (const [u, h, top, table] of [[0.75, 1.8, PAINT.red, PAINT.teal], [2.2, 1.55, PAINT.yellow, PAINT.pink], [3.65, 1.95, PAINT.blue, PAINT.orange]]) {
    put(PAINT.brown, 0, quad(u - 0.03, u + 0.03, 0.75, h));
    put(top, 1, disc(u, h, 0.62, fine ? 8 : 4, 0, Math.PI));
    put(table, 1, quad(u - 0.42, u + 0.42, 0.35, 0.75));
    if (fine) for (const k of [-0.22, 0.02, 0.26]) put(PAINT.green, 2, disc(u + k, 0.86, 0.11, 6));
  }
}

function houses(put, fine) {
  const arch = (a, w, top, n) => [[a, 0.35], [a + w, 0.35], ...disc(a + w / 2, top, w / 2, n, 0, Math.PI)];
  for (const [u, h, wall, door] of [[0.15, 1.35, PAINT.pink, PAINT.navy], [1.6, 1.85, PAINT.blue, PAINT.yellow], [3.05, 1.15, PAINT.yellow, PAINT.green]]) {
    put(wall, 0, arch(u, 1.15, h, fine ? 8 : 4));
    put(door, 1, arch(u + 0.32, 0.5, h - 0.65, fine ? 6 : 3));
    if (fine) for (const k of [0.2, 0.74]) put(PAINT.chalk, 1, quad(u + k, u + k + 0.21, h - 0.12, h + 0.14));
  }
}

function waves(put, fine) {
  const n = fine ? 12 : 6, band = (color, layer, base, high, thick) => {
    const at = (i) => [(i * 4.4) / n, base + high * Math.sin((i * 4.4 * 2 * Math.PI) / (n * 2.9))];
    for (let i = 0; i < n; i++) {
      const [a, p] = at(i), [c, q] = at(i + 1);
      put(color, layer, [[a, p], [c, q], [c, q + thick], [a, p + thick]]);
    }
  };
  put(PAINT.purple, 0, disc(2.2, 2.3, 0.35, fine ? 10 : 6));
  band(PAINT.blue, 1, 1.35, 0.3, 0.35);
  band(PAINT.teal, 2, 0.75, 0.2, 0.3);
}

function diamonds(put, fine) {
  const list = [[0.55, 1.1, 0.55, PAINT.purple], [1.35, 1.9, 0.65, PAINT.orange], [2.25, 1.05, 0.6, PAINT.navy], [3.05, 2.1, 0.45, PAINT.red], [3.75, 1.2, 0.62, PAINT.green], [2, 2.45, 0.22, PAINT.yellow]];
  list.slice(0, fine ? 6 : 4).forEach(([u, h, r, color], i) => put(color, i % 2, square(u, h, r, 0)));
}

function circles(put, fine) {
  const n = fine ? 14 : 8;
  put(PAINT.pink, 0, disc(1.1, 1.55, 0.85, n));
  put(PAINT.yellow, 1, disc(2.25, 1.15, 0.7, n));
  put(PAINT.blue, 0, disc(3.35, 1.7, 0.8, n));
  if (!fine) return;
  put(PAINT.chalk, 2, disc(2.25, 1.15, 0.28, 10));
  put(PAINT.red, 1, disc(1.1, 1.55, 0.36, 10));
  put(PAINT.orange, 1, disc(3.35, 1.7, 0.32, 10));
}

function leaves(put, fine) {
  const leaf = (u, h, long, turn, color) => {
    const c = Math.cos(turn), s = Math.sin(turn), wide = long * 0.42;
    put(color, 1, [[-0.5, 0], [-0.25, -0.5], [0.25, -0.5], [0.5, 0], [0.25, 0.5], [-0.25, 0.5]].map(([a, b]) => [u + a * long * c - b * wide * s, h + a * long * s + b * wide * c]));
  };
  put(PAINT.brown, 0, [[2.15, 0.35], [2.3, 0.35], [2.34, 2.4], [2.27, 2.4]]);
  [[1.65, 0.95, 1.15, 2.6], [2.85, 1.15, 1.15, 0.5], [1.6, 1.55, 1.2, 2.75], [2.9, 1.8, 1.2, 0.45], [1.8, 2.15, 0.9, 2.45], [2.75, 2.4, 0.9, 0.7]].slice(0, fine ? 6 : 4).forEach(([u, h, long, turn], i) => leaf(u, h, long, turn, i % 2 ? PAINT.teal : PAINT.green));
  put(PAINT.orange, 2, [[1.9, 0.35], [2.55, 0.35], [2.75, 0.75], [1.7, 0.75]]); // the pot
  if (fine) for (const [u, h] of [[3.9, 1.9], [0.45, 2.3]]) put(PAINT.red, 0, disc(u, h, 0.24, 8));
}

function kites(put, fine) {
  const kite = (u, h, w, tall, color) => put(color, 0, [[u, h + tall], [u - w, h], [u, h - tall], [u + w, h]]);
  kite(1.7, 1.7, 0.8, 0.95, PAINT.red);
  put(PAINT.chalk, 1, quad(1.68, 1.72, 0.75, 2.65));
  put(PAINT.chalk, 2, quad(0.9, 2.5, 1.68, 1.72));
  kite(3.45, 1.95, 0.5, 0.65, PAINT.orange);
  if (!fine) return;
  for (const [u, h, k] of [[1.7, 0.75, -1], [3.45, 1.3, 1]]) {
    for (let i = 1; i <= 3; i++) {
      const a = u + k * 0.18 * i, c = h - 0.14 * i;
      put(i % 2 ? PAINT.yellow : PAINT.blue, 1, [[a - 0.12, c + 0.08], [a - 0.12, c - 0.08], [a + 0.12, c]]);
    }
  }
}

// The right wall has white panels (they are the wall itself), a few doors and lit frames for adverts, whose pictures are not known.
const DOORS = [10.5, 24.5, 33], ADVERTS = [[4, PAINT.blue], [7.2, PAINT.pink], [15, PAINT.yellow], [18.2, PAINT.teal], [28, PAINT.red]];

function* corridor(t, leg) {
  const { b, plain } = t, { y } = leg;
  skirting(b, leg);
  guide(b, leg, BLACK);
  for (const [i, scene] of [hills, umbrellas, houses, waves, diamonds, circles, leaves, kites].entries()) {
    const u0 = 1.6 + i * SCENE;
    scene((color, layer, corners) => {
      b.use(color, KIND.paint, { lit: LIT });
      onWall(b, leg, -1, 0.004 + layer * 0.003, corners.map(([u, h]) => [u0 + u, y + h]));
    }, !plain);
    yield;
  }
  for (const u of DOORS) {
    b.use(0x8f969b, KIND.steel, { lit: LIT });
    onWall(b, leg, 1, 0.006, quad(u - 0.56, u + 0.56, y, y + 2.22));
    b.use(0xb7c4cc, KIND.paint, { lit: LIT });
    onWall(b, leg, 1, 0.009, quad(u - 0.48, u + 0.48, y, y + 2.14));
    b.use(BLACK, KIND.paint, { lit: LIT });
    onWall(b, leg, 1, 0.012, quad(u - 0.38, u - 0.32, y + 0.95, y + 1.1));
  }
  for (const [u, color] of ADVERTS) {
    b.use(0x3a3f45, KIND.steel, { lit: LIT });
    onWall(b, leg, 1, 0.006, quad(u - 0.72, u + 0.72, y + 0.72, y + 2.28));
    b.use(color, KIND.screen, { glow: 0.3, lit: LIT });
    onWall(b, leg, 1, 0.009, quad(u - 0.64, u + 0.64, y + 0.8, y + 2.2));
  }
}

// Big white columns, black stripes in the floor and the sign to the towers and offices ahead, which hangs beside the way.
function* lobby(t, leg) {
  const { b, plain } = t, { y, high, half } = leg;
  skirting(b, leg);
  guide(b, leg, BLACK);
  b.use(BLACK, KIND.bumps, { lit: LIT });
  for (const u of [1.2, 5, 8.8]) onFloor(b, y + 0.004, quad(u - 0.15, u + 0.15, -half, half));
  yield;
  for (const u of [2.6, 7.4]) {
    for (const v of [-3.3, 3.3]) {
      pillar(t, u, v, y, y + high, 0.45, WHITE, plain ? 8 : 12);
      if (!plain) b.use(BLACK, KIND.paint, { lit: LIT }).tube([u, y, v], [u, y + 0.17, v], 0.462, 0.462, 12, false);
    }
    yield;
  }
  // The sign: two faces, a dark edge around them, and two rods. It hangs near enough the middle that no column stands before it.
  boardAcross(t, 'klLobby', 4.58, y + 2.45, 2.1, 2.3, 0.46, -1);
  boardAcross(t, 'klBack', 4.62, y + 2.55, 2.1, 2.3, 0.26, 1);
  b.use(0x23262b, KIND.paint, { lit: LIT }).box(4.585, 4.615, y + 2.43, y + 2.93, 0.92, 3.28, 'yYzZ');
  for (const v of [1.25, 2.95]) b.box(4.585, 4.615, y + 2.93, y + high, v - 0.015, v + 0.015, 'xXzZ');
}

function* landing(t, leg) {
  skirting(t.b, leg);
  guide(t.b, leg, BLACK);
  yield;
}

// ---------- the walkway ----------

// The glass on the right: white posts, thin steel braces in a zigzag, and here and there a white blind that is half down. The
// camera and people stay inside it: the glass and its wall are there already.
function* glazing(t, leg) {
  const { b, plain } = t, { y, half } = leg, [low, top] = WINDOWS;
  const [a, c] = ends(leg, half - 0.05), n = Math.round((c - a) / (plain ? 7.2 : 3.6)), step = (c - a) / n;
  for (let i = 0; i <= n; i++) {
    const u = a + i * step;
    b.use(WHITE, KIND.paint, { lit: LIT });
    onWall(b, leg, 1, 0.04, quad(u - 0.04, u + 0.04, y + low, y + top));
    if (i === n) break;
    const [p, q] = i % 2 ? [y + top, y + low] : [y + low, y + top];
    b.use(STEEL, KIND.steel, { lit: LIT });
    onWall(b, leg, 1, 0.05, [[u, p], [u + 0.09, p], [u + step, q], [u + step - 0.09, q]]);
    if ((i * 5 + 2) % 7 < 3) {
      const drop = [0.75, 1.25, 0.55][i % 3];
      b.use(0xf4f2ea, KIND.paint, { lit: LIT });
      onWall(b, leg, 1, 0.03, quad(u + 0.06, u + step - 0.06, y + top - drop, y + top));
      b.use(0xbdbab0, KIND.paint, { lit: LIT });
      onWall(b, leg, 1, 0.034, quad(u + 0.06, u + step - 0.06, y + top - drop - 0.05, y + top - drop));
    }
    if (i % 8 === 7) yield;
  }
}

// The ceiling: slats of timber across the way, in gentle waves. None near the signs, which hang from there (at SIGNS).
const SIGNS = [0.7, 36.3, 71.8, 107.4, 142.9];

function* slats(t, leg) {
  const { b, plain } = t, { y, high, half } = leg, R = y + high, every = plain ? 2.9 : 1, wide = plain ? 0.8 : 0.55;
  const last = Math.min(...[-half, half].map((v) => ends(leg, v)[1])) - 0.2;
  let n = 0;
  for (let u = 0.2; u + wide < last; u += every) {
    if (SIGNS.some((s) => Math.abs(u + wide / 2 - s) < 1.5 + wide / 2)) continue;
    const h = R - 0.17 - 0.09 * Math.sin((u * 2 * Math.PI) / 14);
    b.use(TIMBER, KIND.plain, { lit: CEILING });
    flat(b, [[u, h, -half], [u + wide, h, -half], [u + wide, h, half], [u, h, half]], [0, -1, 0]);
    if (!plain) for (const [x, k] of [[u, -1], [u + wide, 1]]) flat(b, [[x, h, -half], [x, h, half], [x, h + 0.08, half], [x, h + 0.08, -half]], [k, 0, 0]);
    if (++n % 16 === 0) yield;
  }
}

// Round red stickers that say caution, on the glass of the travelators beside the way; their words are too small to draw.
function stickers(t, leg) {
  const { b } = t, { y } = leg;
  for (const { u0, u1, v0, v1 } of TRAVELATORS.slice(1)) {
    const v = Math.abs(v0) < Math.abs(v1) ? v0 : v1, k = -Math.sign(v), at = (u, h) => [u, h, v + k * 0.012];
    for (const u of [u0 + 0.6, u1 - 0.6]) {
      b.use(0xc4161c, KIND.paint, { lit: LIT });
      flat(b, disc(u, y + 0.55, 0.14, 8).map(([x, h]) => at(x, h)), [0, 0, k]);
      b.use(WHITE, KIND.paint, { lit: LIT });
      flat(b, quad(u - 0.09, u + 0.09, y + 0.52, y + 0.58).map(([x, h]) => [x, h, v + k * 0.016]), [0, 0, k]);
    }
  }
}

// The video passes a big red advert after the travelators; what it says is not known.
function advert(t, leg) {
  const { b } = t, { y } = leg;
  b.use(0x3a3f45, KIND.steel, { lit: LIT });
  onWall(b, leg, -1, 0.006, quad(39.9, 50.1, y + 0.5, y + 2.5));
  b.use(0xb5222a, KIND.screen, { glow: 0.05, lit: LIT });
  onWall(b, leg, -1, 0.009, quad(40, 50, y + 0.6, y + 2.4));
}

function* walkway(t, leg) {
  skirting(t.b, leg);
  guide(t.b, leg, BLACK);
  advert(t, leg);
  yield;
  yield* glazing(t, leg);
  yield* slats(t, leg);
  for (const q of TRAVELATORS) yield* travelator(t, leg.y, q, LIT);
  if (!t.plain) stickers(t, leg);
}

// ---------- into the building ----------

// A red band with its name across the way, where the walkway bends into the building: along the bend, so seen face on from the
// walkway. It is a door frame and nothing bumps into it.
const BAND = 2.76; // its lower edge above the floor

function* entrance(t, leg) {
  const { b, lintel } = t, { y, high, half, start } = leg, k = Math.hypot(1, start), n = [1 / k, -start / k], d = [start / k, 1 / k];
  skirting(b, leg);
  guide(b, leg, BLACK);
  // A place s along the bend (-1 to 1), off metres into the building
  const at = (s, off) => [s * half * start + n[0] * off, s * half + n[1] * off];
  b.use(0xc4161c, KIND.paint, { lit: LIT });
  for (const [off, way] of [[-0.06, -1], [0.06, 1]]) {
    const [[ax, az], [cx, cz]] = [at(-1, off), at(1, off)];
    flat(b, [[ax, y + BAND, az], [cx, y + BAND, cz], [cx, y + high, cz], [ax, y + high, az]], [way * n[0], 0, way * n[1]]);
  }
  flat(b, [at(-1, -0.06), at(1, -0.06), at(1, 0.06), at(-1, 0.06)].map(([x, z]) => [x, y + BAND, z]), [0, -1, 0]);
  // The name on both faces, as the reader sees it: from its left to its right
  for (const way of [-1, 1]) {
    const c = [n[0] * way * 0.072, n[1] * way * 0.072], w = 3, p = (s, h) => [c[0] - way * d[0] * s, h, c[1] - way * d[1] * s];
    board(t, 'klRed', [p(-w / 2, y + BAND + 0.02), p(w / 2, y + BAND + 0.02), p(w / 2, y + BAND + 0.32), p(-w / 2, y + BAND + 0.32)]);
  }
  const [[ax, az], [cx, cz]] = [at(-1, 0), at(1, 0)];
  lintel(ax, az, cx, cz, y + BAND);
  yield;
}

// ---------- the main hall ----------

// Where the stars lie along the hall, with the columns beside them and the arches above them.
const STARS = [4.5, 13.5, 22.5, 31.5, 40.5];

// The floor: big eight-pointed stars in black and brown, orange diamonds between them and black stripes, a few millimetres above the
// granite. An eight-pointed star is two squares.
function* paving(t, leg) {
  const { b, plain } = t, { y, long } = leg;
  const put = (color, h, corners) => { b.use(color, KIND.tile, { lit: LIT }); onFloor(b, y + h, corners); };
  for (const v of plain ? [-2.9, 2.9] : [-7.15, -2.9, 2.9, 7.15]) put(DARK, 0.004, quad(0.2, long - 0.2, v - 0.12, v + 0.12));
  for (const u of STARS) {
    for (const turn of [0, Math.PI / 4]) put(DARK, 0.006, square(u, 0, 2.3, turn));
    for (const turn of [0, Math.PI / 4]) put(0x7d5141, 0.008, square(u, 0, 1.6, turn));
    if (!plain) put(GRANITE.floor, 0.01, square(u, 0, 0.75, Math.PI / 8));
  }
  if (plain) return;
  yield;
  for (const u of [9, 18, 27, 36]) {
    put(DARK, 0.004, quad(u - 0.12, u + 0.12, -2.78, 2.78));
    put(0xcf7d3c, 0.006, square(u, 0, 1, 0));
    for (const v of [-2, 2]) put(0xcf7d3c, 0.006, square(u, v, 0.45, 0));
  }
  yield;
  // The sides: smaller diamonds, dark red and grey in turn
  for (let i = 0; i < 10; i++) {
    for (const s of [-1, 1]) {
      const u = 2.25 + 4.5 * i;
      put((i + (s > 0 ? 1 : 0)) % 2 ? 0x8f4b3b : 0x8a8581, 0.006, square(u, s * 5.6, 0.85, 0));
      put(DARK, 0.008, square(u, s * 5.6, 0.24, 0));
    }
  }
}

// Round red columns in two rows. Above a steel collar, thin arms of steel reach up to a red ring around each.
function* columns(t, leg) {
  const { b, plain } = t, { y } = leg, n = plain ? 8 : 12, top = y + 4.4, ring = y + 5.7;
  for (const u of STARS) {
    for (const v of [-4.2, 4.2]) {
      pillar(t, u, v, y, top, 0.42, RED, n);
      b.use(STEEL, KIND.steel, { lit: LIT }).tube([u, top - 0.06, v], [u, top + 0.06, v], 0.48, 0.48, n, false);
      if (!plain) {
        b.tube([u, y, v], [u, y + 0.15, v], 0.45, 0.45, n, false);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = (r, h, k) => [u + r * c - k * s, h, v + r * s + k * c];
          flat(b, [p(0.45, top, -0.035), p(0.45, top, 0.035), p(1.55, ring, 0.035), p(1.55, ring, -0.035)], [c, -0.7, s]);
        }
        b.use(RED, KIND.paint, { lit: LIT });
        const at = (i) => [u + 1.6 * Math.cos((i * Math.PI) / 6), v + 1.6 * Math.sin((i * Math.PI) / 6)];
        for (let i = 0; i < 12; i++) {
          const [[ax, az], [cx, cz]] = [at(i), at(i + 1)];
          flat(b, [[ax, ring, az], [cx, ring, cz], [cx, ring + 0.16, cz], [ax, ring + 0.16, az]], [(ax + cx) / 2 - u, 0, (az + cz) / 2 - v]);
        }
      }
      yield;
    }
  }
}

// Under the roof: arches of white steel over the hall, three beams along it and two strips of daylight.
function* roof(t, leg) {
  const { b, plain } = t, { y, high, half, long } = leg, R = y + high, n = plain ? 6 : 10;
  const rise = (v) => y + 5.2 + 1.05 * (1 - (v / half) ** 2);
  b.use(0xeef0ec, KIND.steel, { lit: LIT });
  for (const u of STARS) {
    for (let i = 0; i < n; i++) {
      const p = -half + (2 * half * i) / n, q = -half + (2 * half * (i + 1)) / n;
      flat(b, [[u, rise(p), p], [u, rise(q), q], [u, rise(q) + 0.2, q], [u, rise(p) + 0.2, p]], [1, 0, 0]);
      if (!plain) flat(b, [[u - 0.09, rise(p), p], [u + 0.09, rise(p), p], [u + 0.09, rise(q), q], [u - 0.09, rise(q), q]], [0, -1, 0]);
    }
    yield;
  }
  if (!plain) for (const v of [-4.2, 0, 4.2]) flat(b, [[0, rise(v) + 0.02, v], [long, rise(v) + 0.02, v], [long, rise(v) + 0.14, v], [0, rise(v) + 0.14, v]], [0, 0, v > 0 ? -1 : 1]);
  // The light of day, as far as a room can show it: it stays on at night.
  b.use(0xd8e4f2, 0, { glow: 0.28 });
  for (const s of [-1, 1]) flat(b, [[1, R - 0.015, s * 1.5], [long - 1, R - 0.015, s * 1.5], [long - 1, R - 0.015, s * 2.8], [1, R - 0.015, s * 2.8]], [0, -1, 0]);
}

// Over both doors a band of darker stone. It also covers the edge of the roof that the piece beyond sticks into this wall.
function doorheads(t, leg) {
  const { b } = t, { y, long } = leg;
  b.use(0xb39585, KIND.panel, { lit: LIT });
  for (const [u, way] of [[0.015, 1], [long - 0.015, -1]]) flat(b, quad(-4.05, 4.05, y + 3.14, y + 3.58).map(([v, h]) => [u, h, v]), [way, 0, 0]);
}

// A gallery with dark windows along both walls, high up: what is up there is not known.
function gallery(t, leg) {
  const { b, plain } = t, { y, half, long } = leg;
  for (const s of [-1, 1]) {
    b.use(0xd9d6d0, KIND.panel, { lit: LIT });
    onWall(b, leg, s, 0.35, quad(0.2, long - 0.2, y + 3.4, y + 3.75));
    flat(b, [[0.2, y + 3.4, s * half], [long - 0.2, y + 3.4, s * half], [long - 0.2, y + 3.4, s * (half - 0.35)], [0.2, y + 3.4, s * (half - 0.35)]], [0, -1, 0]);
    b.use(0x2f404c, KIND.glass, { lit: LIT });
    onWall(b, leg, s, 0.008, quad(0.2, long - 0.2, y + 3.75, y + 4.9));
    b.use(STEEL, KIND.steel, { lit: LIT });
    onWall(b, leg, s, 0.33, quad(0.2, long - 0.2, y + 4.42, y + 4.5)); // the hand rail
    if (plain) continue;
    b.use(WHITE, KIND.paint, { lit: LIT });
    for (let u = 3; u < long - 1; u += 3) onWall(b, leg, s, 0.014, quad(u - 0.04, u + 0.04, y + 3.75, y + 4.9));
  }
}

// A coffee shop with a canopy of timber on the left, as the video shows there. Its name is left out.
function coffee(t, leg) {
  const { b, wall, plain } = t, { y, half } = leg, z = -half;
  b.use(TIMBER, KIND.ribs, { lit: LIT }).box(3, 9.5, y + 2.7, y + 2.95, z, z + 1.7, 'xXyZ');
  b.use(0x6b4630, KIND.ribs, { lit: LIT }).box(3.6, 8.9, y, y + 1.05, z, z + 0.8, 'xXYZ');
  b.use(0x23262b, KIND.paint, { lit: LIT });
  onWall(b, leg, -1, 0.012, quad(3.8, 8.7, y + 1.35, y + 2.45)); // what there is
  if (!plain) {
    b.use(0xf6d9a8, KIND.screen, { glow: 0.35 });
    for (const u of [4.1, 5.7, 7.3]) onWall(b, leg, -1, 0.018, quad(u, u + 1.2, y + 1.55, y + 2.25));
  }
  wall(3.6, z + 0.8, 8.9, z + 0.8, y - 0.2, y + 1.1);
  for (const u of [3.6, 8.9]) wall(u, z, u, z + 0.8, y - 0.2, y + 1.1);
}

// The counters of KLIA Transit on the right, with their pink sign: walking the other way the video shows it on the left.
function counters(t, leg) {
  const { b, g, wall, plain } = t, { y, half } = leg, u0 = 12, u1 = 24, v = half - 0.75;
  b.use(0xf1f1ee, KIND.panel, { lit: LIT }).box(u0, u1, y, y + 1.05, v, half, 'xXYz');
  b.use(0xc42f78, KIND.paint, { lit: LIT }).box(u0, u1, y + 2.3, y + 2.92, v - 0.05, half, 'xXyz');
  g.use(0xa9c8d0, KIND.glass, { glow: 0.05 }).face([[u0, y + 1.05, v + 0.05], [u1, y + 1.05, v + 0.05], [u1, y + 2.1, v + 0.05], [u0, y + 2.1, v + 0.05]]);
  if (!plain) {
    b.use(WHITE, KIND.paint, { lit: LIT });
    for (let u = u0; u <= u1 + 0.01; u += 2) b.box(u - 0.03, u + 0.03, y + 1.05, y + 2.3, v + 0.02, v + 0.08, 'xXz');
  }
  for (const u of [15, 21]) onSide(t, 'klia', 1, u, y + 2.33, v - 0.062, 2.8, 0.52);
  wall(u0, v, u1, v, y - 0.2, y + 1.2);
  for (const u of [u0, u1]) wall(u, v, u, half, y - 0.2, y + 1.2);
}

// Cash machines, and a yellow and green machine for recycling
function machines(t, leg) {
  const { b, wall, plain } = t, { y, half } = leg;
  for (const u of [25.6, 26.6, 27.6]) {
    b.use(0x3d4a5c, KIND.steel, { lit: LIT }).box(u, u + 0.75, y, y + 1.75, half - 0.45, half, 'xXYz');
    if (plain) continue;
    b.use(0x5aa0e6, KIND.screen, { glow: 0.5 });
    onWall(b, leg, 1, 0.456, quad(u + 0.12, u + 0.63, y + 1.1, y + 1.5));
  }
  b.use(0xa6cc2b, KIND.paint, { lit: LIT }).box(29, 30.2, y, y + 1.55, half - 0.6, half, 'xXz'); // up to its green head: in one place they flicker
  b.use(0x2f8a3c, KIND.paint, { lit: LIT }).box(29, 30.2, y + 1.55, y + 1.9, half - 0.62, half, 'xXYz');
  b.use(BLACK, KIND.paint, { lit: LIT });
  onWall(b, leg, 1, 0.612, quad(29.3, 29.9, y + 0.9, y + 1.2));
  wall(25.6, half - 0.45, 28.35, half - 0.45, y - 0.2, y + 1.8);
  wall(29, half - 0.6, 30.2, half - 0.6, y - 0.2, y + 1.9);
  for (const [u, v] of [[25.6, 0.45], [28.35, 0.45], [29, 0.6], [30.2, 0.6]]) wall(u, half - v, u, half, y - 0.2, y + 1.8);
}

// Plain red banners with a white band that hang between the columns and the walls
function banners(t, leg) {
  const { b } = t, { y, high } = leg;
  for (const u of [9, 18, 27, 36]) {
    for (const v of [-5.6, 5.6]) {
      const at = (x, k, h) => [u + x, h, v + k];
      b.use(0xc4161c, KIND.cloth, { lit: LIT });
      flat(b, [at(0, -0.45, y + 3.7), at(0, 0.45, y + 3.7), at(0, 0.45, y + 5.6), at(0, -0.45, y + 5.6)], [-1, 0, 0]);
      b.use(WHITE, KIND.cloth, { lit: LIT });
      for (const x of [-0.006, 0.006]) flat(b, [at(x, -0.45, y + 4.5), at(x, 0.45, y + 4.5), at(x, 0.45, y + 4.75), at(x, -0.45, y + 4.75)], [x, 0, 0]);
      b.use(STEEL, KIND.steel, { lit: LIT });
      for (const k of [-0.35, 0.35]) flat(b, [at(0, k - 0.012, y + 5.6), at(0, k + 0.012, y + 5.6), at(0, k + 0.012, y + high), at(0, k - 0.012, y + high)], [-1, 0, 0]);
    }
  }
}

function* hall(t, leg) {
  yield* paving(t, leg);
  yield* columns(t, leg);
  yield* roof(t, leg);
  gallery(t, leg);
  doorheads(t, leg);
  yield;
  coffee(t, leg);
  counters(t, leg);
  machines(t, leg);
  yield;
  if (!t.plain) banners(t, leg);
}

// ---------- the arcade to the stairs ----------

// Granite with a lattice of dark red lines and small black squares, a map of the lines on the left, and the white and red counter
// of customer service on the right.
function* arcade(t, leg) {
  const { b, g, wall, plain } = t, { y, half } = leg;
  for (const u of plain ? [] : [2, 6, 10]) {
    for (const v of [-1.75, 1.75]) {
      const out = square(u, v, 1.6, 0), inner = square(u, v, 1.4, 0);
      b.use(0x8f4b3b, KIND.tile, { lit: LIT });
      out.forEach((p, i) => onFloor(b, y + 0.004, [p, out[(i + 1) % 4], inner[(i + 1) % 4], inner[i]]));
      b.use(DARK, KIND.tile, { lit: LIT });
      onFloor(b, y + 0.006, square(u, v, 0.3, 0));
    }
    yield;
  }
  // The map: a white board with lines in the colours of the trains, dots where they stop
  b.use(0xf4f4f1, KIND.paint, { lit: LIT });
  onWall(b, leg, -1, 0.008, quad(2.5, 4.7, y + 0.95, y + 2.35));
  const line = (color, u0, h0, u1, h1) => { b.use(color, KIND.paint, { lit: LIT }); onWall(b, leg, -1, 0.012, [[u0, y + h0 - 0.03], [u1, y + h1 - 0.03], [u1, y + h1 + 0.03], [u0, y + h0 + 0.03]]); };
  line(0x0b8a43, 2.65, 1.25, 4.55, 1.25);
  line(0xb0176a, 2.65, 1.1, 4.55, 2.2);
  line(0x5fa52a, 2.65, 2, 3.7, 1.6);
  line(0x6a3fa0, 3.0, 2.2, 4.55, 1.55);
  if (!plain) {
    b.use(DARK, KIND.paint, { lit: LIT });
    for (const [u, h] of [[3.0, 1.25], [3.9, 1.25], [3.6, 1.65], [4.55, 2.2]]) onWall(b, leg, -1, 0.016, square(u, y + h, 0.07, Math.PI / 4));
  }
  // The counter
  const v = half - 0.75;
  b.use(0xf1f1ee, KIND.panel, { lit: LIT }).box(5, 8.8, y + 0.3, y + 1.1, v, half, 'xXYz');
  b.use(0xb3261e, KIND.paint, { lit: LIT }).box(5, 8.8, y, y + 0.3, v, half, 'xXz');
  b.box(5, 8.8, y + 2.25, y + 2.8, v - 0.05, half, 'xXyz');
  g.use(0xa9c8d0, KIND.glass, { glow: 0.05 }).face([[5, y + 1.1, v + 0.1], [8.8, y + 1.1, v + 0.1], [8.8, y + 2.15, v + 0.1], [5, y + 2.15, v + 0.1]]);
  onSide(t, 'service', 1, 6.9, y + 2.28, v - 0.062, 2.8, 0.5);
  wall(5, v, 8.8, v, y - 0.2, y + 1.3);
  for (const u of [5, 8.8]) wall(u, v, u, half, y - 0.2, y + 1.3);
}

// The wall one walks towards from the arcade is red, with a big flag on it.
function* corner(t, leg) {
  const { b } = t, { y, high, half } = leg;
  b.use(0xb8232a, KIND.paint, { lit: LIT });
  onWall(b, leg, 1, 0.006, quad(-half, half, y + 0.16, y + high));
  onSide(t, 'flag', 1, 0, y + 0.92, half - 0.016, 3.2, 1.6);
  yield;
}

// ---------- behind the gates ----------

// Dark red panels like timber on the wall of one side, from u0 to u1, with gaps between.
function timber(b, leg, s, u0, u1) {
  const { y } = leg, n = Math.max(1, Math.round((u1 - u0) / 2.4));
  b.use(PANELS, KIND.ribs, { lit: LIT });
  for (let i = 0; i < n; i++) onWall(b, leg, s, 0.012, quad(u0 + ((u1 - u0) * i) / n + 0.06, u0 + ((u1 - u0) * (i + 1)) / n - 0.06, y + 0.3, y + 2.6));
}

// Before the gates it is still the granite of the hall, behind them grey stone with red panels. The yellow line stops at the gates.
function* gateway(t, leg) {
  const { b } = t, { y, high, half, long, gates } = leg, u = gates + 0.9;
  guide(b, leg, YELLOW, 0.3, gates - 0.9);
  b.use(BEHIND.floor, KIND.tile, { lit: LIT });
  onFloor(b, y + 0.003, quad(u, long, -half, half));
  b.use(BEHIND.wall, KIND.stone, { lit: LIT });
  for (const s of [-1, 1]) onWall(b, leg, s, 0.004, quad(u, long, y + 0.16, y + high));
  timber(b, leg, -1, u + 0.2, long - 0.2);
  timber(b, leg, 1, u + 0.2, long - 0.2);
  guide(b, leg, YELLOW, u, null);
  yield;
}

// Red panels, two advert screens in pink and blue, a white kiosk for tickets on the left and grey round columns on the right.
function* toTrains(t, leg) {
  const { b, wall, plain } = t, { y, high, half } = leg, z = -half;
  guide(b, leg, YELLOW);
  timber(b, leg, -1, 9.2, ends(leg, -half)[1] - 0.6);
  for (const [u, color] of [[5.2, 0xd63384], [7.0, 0x2563c9]]) {
    b.use(0x2b2f34, KIND.steel, { lit: LIT });
    onWall(b, leg, -1, 0.006, quad(u - 0.06, u + 1.4 + 0.06, y + 0.74, y + 2.46));
    b.use(color, KIND.screen, { glow: 0.45, lit: LIT });
    onWall(b, leg, -1, 0.009, quad(u, u + 1.4, y + 0.8, y + 2.4));
  }
  b.use(0xf1f2f0, KIND.panel, { lit: LIT }).box(1.8, 4, y, y + 2.4, z, z + 0.9, 'xXYZ');
  b.use(0x23303a, KIND.glass, { lit: LIT });
  onWall(b, leg, -1, 0.906, quad(2.1, 3.7, y + 1.05, y + 1.85));
  b.use(0x2f62ad, KIND.paint, { lit: LIT });
  onWall(b, leg, -1, 0.906, quad(1.8, 4, y + 2.05, y + 2.25));
  wall(1.8, z + 0.9, 4, z + 0.9, y - 0.2, y + 2.4);
  for (const u of [1.8, 4]) wall(u, z, u, z + 0.9, y - 0.2, y + 2.4);
  for (const u of [3, 8]) pillar(t, u, half - 0.65, y, y + high, 0.3, 0x9ba0a3, plain ? 6 : 10);
  yield;
}

function* end(t, leg) {
  guide(t.b, leg, YELLOW);
  timber(t.b, leg, -1, ends(leg, -leg.half)[0] + 0.5, leg.long - 0.4);
  yield;
}

// ---------- all of it, for the walk in the station's file ----------

const indoors = { windows: null, posts: [] };
const granite = { ...indoors, floor: GRANITE.floor, wall: GRANITE.wall };
const grey = { wall: BEHIND.wall, floor: BEHIND.floor, only: 1 };

export const walk = {
  legs: {
    corridor: { floor: STONE, inside: corridor },
    lobby: { floor: STONE, inside: lobby },
    // No source shows the house over the escalators: white panels and glass, as for the walkway.
    escalators: { outside: OUTSIDE, windows: [0.5, 2.7] },
    landing: { floor: STONE, outside: OUTSIDE, windows: [0.5, 2.7], inside: landing },
    'escalators to the walkway': { outside: OUTSIDE, windows: [0.5, 2.7] },
    // The columns of the walkway keep clear of the two streets below it.
    walkway: { floor: 0x989b98, ceiling: 0x6e4c34, outside: OUTSIDE, windows: WINDOWS, only: 1, posts: [4.5, 25.5, 38.5, 52.5, 65.5, 84.5, 98.5, 112.5, 137.5], inside: walkway },
    entrance: { ...granite, inside: entrance },
    'main hall': { ...granite, ceiling: 0x8f959b, inside: hall },
    arcade: { ...granite, inside: arcade },
    corner: { ...granite, inside: corner },
    'stairs to the LRT': { ...granite },
    gates: { ...granite, inside: gateway },
    'way to the trains': { ...grey, inside: toTrains },
    end: { ...grey, inside: end },
  },
};
