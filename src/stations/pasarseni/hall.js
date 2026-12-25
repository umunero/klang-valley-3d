// The ticket hall of the MRT station Pasar Seni (KG16), the station with the theme "Confluence" (the Gombak and the Klang meet
// next to it). Looked up on 25 December 2026 in walking videos of the MRT (platform to Petaling Street, MRT to LRT, a 4K walk of
// August 2026) and in OpenStreetMap; see docs/places/pasarseni.md. Three ways lead out of the hall: A in the east, towards
// Petaling Street, and B in the west, towards Jalan Sultan Mohamed and the bus hub, both behind ticket gates; and the long arm
// with Entrance C, which is the way to the LRT and needs no ticket. Station coordinates: u along the platform, it grows to the
// west (Jalan Sultan Mohamed); v grows to the north.
// Simplified: the map has no rooms in the hall, so its shops, the lift, the toilets and the customer service are missing, the
// hall is made of four plain rooms, and the long escalator and the bridge behind Entrance C are only a change of station (job 7a).

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { LAMP, board } from '../parts.js';

const NIGHT = '#15181d', SIGN = '#22262b', MRT = '#0b8a43';
const WHITE = 0xf1f2f0, STONE = 0xc9c7c2, BLACK = 0x15171a, TIMBER = 0x57402d, BLUES = [0x1d55c4, 0x3b78dc, 0x143f98, 0x2a68d6];
const HALF = 1.45, RUN = 6.72; // as in hall.js: half the width of the stairs, and how far they reach
// rect, patch, frame, onWall, machines and sides are also used by the hall of Merdeka (src/stations/merdeka/hall.js).

const exit = (letter, words) => ({ lines: [[letter, `Pintu ${letter}: ${words}`, 'up']], w: 600, h: 105, back: SIGN });

// Two rivers meet and run on as one: the pale green panels on the white walls.
function rivers(g, w, h) {
  g.fillStyle = '#d3e9dc';
  g.fillRect(0, 0, w, h);
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(0, h * (0.1 + i * 0.18));
    g.bezierCurveTo(w * 0.3, h * (-0.1 + i * 0.18), w * 0.6, h * (0.4 + i * 0.18), w, h * (0.05 + i * 0.18));
    g.stroke();
  }
  const river = (x0, y0, x1, y2, x2, width, color) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x0 * w, y0 * h);
    g.bezierCurveTo(x1 * w, y0 * h, x1 * w, y2 * h, x2 * w, y2 * h);
    g.stroke();
  };
  river(0.06, 0.12, 0.3, 0.55, 0.5, 15, '#2f6fd0');
  river(0.08, 0.92, 0.3, 0.55, 0.5, 15, '#4a96e4');
  g.strokeStyle = '#1d55c4';
  g.lineWidth = 24;
  g.beginPath();
  g.moveTo(0.5 * w, 0.55 * h);
  g.bezierCurveTo(0.7 * w, 0.55 * h, 0.78 * w, 0.2 * h, 0.96 * w, 0.28 * h);
  g.stroke();
}

export const boards = {
  pintuA: exit('A', 'Jalan Sultan, Petaling Street'), pintuB: exit('B', 'Jalan Sultan Mohamed, bus hub'), pintuC: exit('C', 'LRT Pasar Seni'),
  // For those who walk east, and on its back for those who walk west; and the same the other way round.
  goEast: { lines: [['A', 'Jalan Sultan, Petaling Street', 'up'], [null, 'B and C: behind you', 'down']], w: 510, h: 139, back: SIGN },
  toBC: { lines: [['B', 'Bus hub', 'left'], ['C', 'LRT', 'right']], w: 381, h: 118, back: SIGN },
  goWest: { lines: [['B', 'Jalan Sultan Mohamed, bus hub', 'left'], ['C', 'LRT Pasar Seni', 'right'], [null, 'A: behind you', 'down']], w: 510, h: 184, back: SIGN },
  toA: { lines: [['A', 'Jalan Sultan', 'up'], [null, 'Petaling Street']], w: 381, h: 118, back: SIGN },
  trains: { lines: [['1', 'to Kajang', 'up'], ['2', 'to Kwasa Damansara', 'up']], w: 381, h: 118, back: MRT },
  platform: { lines: [['1', 'to Kajang', 'down'], ['2', 'to Kwasa Damansara', 'down']], w: 600, h: 131, back: MRT },
  ...Object.fromEntries(['A', 'B', 'C'].map((k) => [`floor${k}`, { text: k, ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 }])),
  rivers: { w: 480, h: 120, paint: rivers },
};

const east = [-1, 0], west = [1, 0];

// Where the stairs of a well or an exit take room: [u from, to, v from, to].
export const rect = ({ at: [u, v], dir: [du, dv] }) => {
  const a = u + du * RUN, c = v + dv * RUN, p = Math.abs(dv) * HALF, q = Math.abs(du) * HALF;
  return [Math.min(u, a) - p, Math.max(u, a) + p, Math.min(v, c) - q, Math.max(v, c) + q];
};

// A flat piece of the floor, a little above it.
export const patch = (b, F, u0, u1, v0, v1) => flat(b, [[u0, F + 0.004, v0], [u1, F + 0.004, v0], [u1, F + 0.004, v1], [u0, F + 0.004, v1]], UP);
// A frame of black stone round a well.
export function frame(b, F, [u0, u1, v0, v1], m) {
  patch(b, F, u0 - m, u1 + m, v0 - m, v0);
  patch(b, F, u0 - m, u1 + m, v1, v1 + m);
  patch(b, F, u0 - m, u0, v0, v1);
  patch(b, F, u1, u1 + m, v0, v1);
}

// A board on a wall at v, from u = a to c, as somebody sees it who stands in the room. k: the room lies to the side of k.
export function onWall(t, name, a, c, y, h, v, k) {
  const [p, q] = k > 0 ? [a, c] : [c, a];
  board(t, name, [[p, y, v + k * 0.05], [q, y, v + k * 0.05], [q, y + h, v + k * 0.05], [p, y + h, v + k * 0.05]]);
}

// Big slanted pieces of blue on the white wall, with gaps where the river panels hang.
function* shards({ b }, { F, v, k, u0, u1, rows, skip, lit }) {
  const h = 1.3, lean = 0.9;
  for (let r = 0; r < rows; r++) {
    yield;
    const y0 = F + 0.9 + r * (h + 0.4), y1 = y0 + h, l = r % 2 ? -lean : lean;
    for (let u = u0 + (r ? 2.2 : 0.4), n = r * 3 + (k > 0 ? 1 : 0); u < u1 - 2.4; n++) {
      const to = Math.min(u1 - 1, u + 2.2 + ((n * 7) % 4) * 0.6);
      if (!skip(u, to + Math.abs(l))) {
        b.use(BLUES[(n * 3) % BLUES.length], KIND.paint, { lit });
        const c = [[u, y0], [to - 0.05, y0], [to - 0.05 + l, y1], [u + l, y1]];
        flat(b, c.map(([p, y]) => [Math.max(u0, Math.min(u1, p)), y, v + k * 0.03]), [0, 0, k]);
      }
      u = to + 1 + ((n * 5) % 3) * 0.9;
    }
  }
}

// White square columns with a blue stripe on each side.
function pillar({ b, wall, plain }, F, R, u, v, lit) {
  b.use(WHITE, KIND.panel, { lit }).box(u - 0.35, u + 0.35, F, R, v - 0.35, v + 0.35, 'xXzZ');
  if (!plain) {
    b.use(BLUES[0], KIND.paint, { lit }).box(u - 0.36, u + 0.36, F, R, v - 0.07, v + 0.07, 'xX').box(u - 0.07, u + 0.07, F, R, v - 0.36, v + 0.36, 'zZ');
    b.use(0x17171a, KIND.paint, { lit }).box(u - 0.37, u + 0.37, F, F + 0.18, v - 0.37, v + 0.37, 'xXzZ');
  }
  for (const k of [-0.35, 0.35]) {
    wall(u - 0.35, v + k, u + 0.35, v + k, F - 0.2, R);
    wall(u + k, v - 0.35, u + k, v + 0.35, F - 0.2, R);
  }
}

// Three ticket machines in a row at a wall at v. k: the room lies to the side of k.
export function machines({ b, wall }, F, v, k, u, lit) {
  const front = v + k * 0.63, [z0, z1] = k > 0 ? [v, front] : [front, v];
  for (const x of [u, u + 1.3, u + 2.6]) {
    b.use(0x1d4f91, KIND.paint, { lit }).box(x - 0.45, x + 0.45, F, F + 1.9, z0, z1, k > 0 ? 'xXYZ' : 'xXYz');
    b.use(0x9fd4ff, 0, { glow: 0.8 }).box(x - 0.28, x + 0.28, F + 1.15, F + 1.6, k > 0 ? front : front - 0.02, k > 0 ? front + 0.02 : front, k > 0 ? 'Z' : 'z');
  }
  wall(u - 0.45, front, u + 3.05, front, F - 0.2, F + 2);
}

// The ends of a row of ticket gates: a closed side, so that nobody tries the narrow gap between the last gate and the wall.
export function sides({ b, wall }, F, { u, v0, v1 }, lit) {
  for (const [a, c] of [[v0, v0 + 0.8], [v1 - 0.8, v1]]) {
    b.use(0xb9c1c6, KIND.steel, { lit }).box(u - 0.75, u + 0.75, F, F + 1.02, a, c, 'xXYzZ');
    for (const e of [a, c]) wall(u - 0.75, e, u + 0.75, e, F - 0.2, F + 1.2);
    for (const e of [-0.75, 0.75]) wall(u + e, a, u + e, c, F - 0.2, F + 1.2);
  }
}

// Over the halls the ceiling rolls like water: slats of dark timber in a wave, with small lights.
function wave({ b }, { R, u0, u1, v0, v1, plain }) {
  const y = (u) => R - 0.55 + 0.17 * Math.sin((u / 8) * Math.PI * 2), n = Math.round((u1 - u0) / (plain ? 2 : 1));
  b.use(TIMBER, KIND.louver, { lit: 0.6 });
  for (let i = 0; i < n; i++) {
    const a = u0 + ((u1 - u0) * i) / n, c = u0 + ((u1 - u0) * (i + 1)) / n;
    flat(b, [[a, y(a), v0], [c, y(c), v0], [c, y(c), v1], [a, y(a), v1]], [0, -1, 0]);
  }
  if (plain) return;
  b.use(LAMP, 0, { glow: 1 });
  for (let u = u0 + 1.5; u < u1; u += 3) for (let v = v0 + 3; v < v1; v += 5) b.box(u - 0.1, u + 0.1, y(u) - 0.03, y(u) - 0.005, v - 0.1, v + 0.1, 'y');
}

export const hall = {
  y: 9, high: 4.2,
  look: { floor: STONE, wall: WHITE, ceiling: 0x3b3f45 },
  // Unpaid, to A | the paid hall over the platform, with both wells | unpaid, the long way to B | paid, the long arm to C.
  // [from, to along the platform, from, to across it]
  rooms: [[-51, -24, 1, 11], [-24, 16, -10, 12], [16, 87, -10, 0], [16, 78, 3, 12]],
  wells: [
    { level: 0, at: [8, 5], dir: east, board: 'platform', way: [[9, 0.5]] },
    { level: 0, at: [-8, -5], dir: west, board: 'platform', way: [[-12, -1]] },
  ],
  exits: [
    { name: 'A', at: [-51, 6], dir: east, board: 'pintuA', way: [[-17, 6], [-30, 6]] },
    { name: 'B', at: [87, -5], dir: west, board: 'pintuB', way: [[10, -5], [22, -5]] },
  ],
  // The way to the LRT: no street, no ticket. For now the stairs change the station.
  links: [{ name: 'C', at: [78, 7.5], dir: west, board: 'pintuC', way: [[10, 7.5], [30, 7.5]] }],
  // Places from which one sees into the wings and the arm: in front of the gates and behind them.
  corners: [[-17, 6], [-30, 6], [0, 0], [9, 0.5], [10, -5], [22, -5], [10, 7.5], [30, 7.5]],
  // Six gates at each end; the way to A and B leads through the third of them.
  gates: [{ u: -24, v0: 1, v1: 11 }, { u: 16, v0: -10, v1: 0 }],
  boards: [
    { at: [-13, 1.6], dir: east, board: 'goEast', w: 3.6, h: 0.98, rear: 'toBC' },
    { at: [11, 1.6], dir: west, board: 'goWest', w: 3.6, h: 1.3, rear: 'toA' },
    { at: [-40, 6], dir: west, board: 'trains', w: 2.9, h: 0.9 }, { at: [60, -5], dir: east, board: 'trains', w: 2.9, h: 0.9 }, { at: [62, 7.5], dir: east, board: 'trains', w: 2.9, h: 0.9 },
  ],
  marks: [
    { at: [12.5, 5], dir: west, letters: ['floorB', 'floorC'] }, { at: [38, 7.5], dir: west, letters: ['floorC'] }, { at: [30, -5], dir: west, letters: ['floorB'] }, { at: [75, -5], dir: west, letters: ['floorB'] },
    { at: [-12, -1], dir: east, letters: ['floorA'] }, { at: [-29, 6], dir: east, letters: ['floorA'] }, { at: [-46, 6], dir: east, letters: ['floorA'] },
  ],
  // The black stone, the blue shards and the river panels, the white columns, the wave of timber over the paid halls, ticket machines.
  *more(t, { F, R, lit, plain }) {
    const { b } = t;
    b.use(BLACK, KIND.tile, { lit });
    patch(b, F, -24, 16, -3.15, 3.15);
    for (const w of hall.wells) frame(b, F, rect(w), 1);
    for (const g of hall.gates) sides(t, F, g, lit);
    yield;
    // The columns stand near both long walls, and in the arm.
    for (const [u, v] of [[-18, -8.4], [-10, -8.4], [9, -8.4], [-18, 9.6], [-10, 9.6], [0, 9.6], [9, 9.6], [30, 4.4], [46, 4.4], [62, 4.4], [30, 10.6], [46, 10.6], [62, 10.6]]) pillar(t, F, R, u, v, lit);
    yield;
    // Each long wall has river panels, 6 m wide, between the shards.
    for (const [v, k, u0, u1, panels] of [[-10, 1, -23, 15, [[-9, -3], [3, 9]]], [12, -1, -23, 15, [[-9, -3], [3, 9]]], [3, 1, 18, 76, [[50, 56]]], [12, -1, 18, 76, [[30, 36]]]]) {
      yield* shards(t, { F, v, k, u0, u1, rows: plain ? 1 : 2, skip: (a, c) => panels.some(([p, q]) => a < q + 0.5 && c > p - 0.5), lit });
      for (const [a, c] of panels) onWall(t, 'rivers', a, c, F + 1.25, 1.5, v, k);
    }
    yield;
    wave(t, { R, u0: -22, u1: 16, v0: -8, v1: 10, plain });
    wave(t, { R, u0: 16, u1: 76, v0: 4.5, v1: 10.5, plain });
    yield;
    // Ticket machines before the gates, on the wall of each wing.
    machines(t, F, 11, -1, -35, lit);
    machines(t, F, -10, 1, 19, lit);
  },
};
