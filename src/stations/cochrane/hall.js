// The lower concourse of Cochrane (B3 of the real station): a paid area with gates at both ends, free halls with ticket machines, the
// stairs up to both entrances, and in the north a long way to MyTOWN and IKEA Cheras that ends at glass doors. Made from the walking
// videos of 2025 and 2026 (docs/places/cochrane.md): white glossy walls, columns with an orange stripe, black floor in the paid area, a
// pale floor outside it, ceilings of dark slats with lines of light.

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';

// The way to MyTOWN: the real footway "To MyTOWN" (OpenStreetMap) is 120 to 180 m long. Here it is 110 m behind the free hall, which is as far as the
// rooms can go to stay near the real way. (The walls and floors of a hall are looked up in a circle round the station: src/stations/hall.js raises it.)
const W = 8, GATE = 10, LONG = 40, TUNNEL = [1, 8], END = 150;

// The look of the halls: pale beige floor, white walls, ceiling of dark brown slats.
const look = { floor: 0xd3cbb9, wall: 0xe9e8e4, ceiling: 0x4d413a };

export const hall = {
  y: 8, high: 4.4, look,
  // [from, to along the platform, from, to across it]
  rooms: [[-GATE, GATE, -W, W], [GATE, LONG, -W, W], [-LONG, -GATE, -W, W], [LONG, END, TUNNEL[0], TUNNEL[1]]],
  // Two ways down to the one island platform, one each side of the lane through the middle of the paid area.
  wells: [
    { level: 0, at: [1.5, -4], dir: [-1, 0], board: 'down12', way: [[22, 0], [10, 0], [5, -1]] },
    { level: 0, at: [1.5, 4], dir: [-1, 0], board: 'down12', way: [[22, 0], [10, 0], [5, 1]] },
  ],
  exits: [
    { name: 'A', at: [30.5, 0], dir: [1, 0], board: 'pintuA', way: [[5, 0], [10, 0], [22, 0]] },
    { name: 'B', at: [-30.5, 0], dir: [-1, 0], board: 'pintuB', way: [[-5, 0], [-10, 0], [-22, 0]] },
  ],
  corners: [[0, 0], [22, 0], [-22, 0]],
  gates: [{ u: GATE, v0: -W, v1: W }, { u: -GATE, v0: -W, v1: W }],
  shops: [{ at: [13.7, -W + 1.2], way: [[22, 0]] }, { at: [-13.7, -W + 1.2], way: [[-22, 0]] }],
  boards: [
    { at: [GATE + 1.5, 0], dir: [-1, 0], board: 'platforms', w: 3.6, h: 1.38, rear: 'wayOutBack' },
    { at: [-GATE - 1.5, 0], dir: [1, 0], board: 'platforms', w: 3.6, h: 1.38, rear: 'wayOutBack' },
    { at: [7.5, 0], dir: [1, 0], board: 'wayOut', w: 3.8, h: 1.13, rear: 'platformsFlat' },
    { at: [-7.5, 0], dir: [-1, 0], board: 'wayOut', w: 3.8, h: 1.13, rear: 'platformsFlat' },
    { at: [13.3, -W + 0.05], dir: [0, -1], board: 'ticket', w: 2.4, h: 0.65, low: 2.15 },
    { at: [-13.3, -W + 0.05], dir: [0, -1], board: 'ticket', w: 2.4, h: 0.65, low: 2.15 },
    { at: [LONG + 0.4, 4.5], dir: [1, 0], board: 'toMyTown', w: 3.4, h: 1.05, rear: 'fromMyTown' },
  ],
  marks: [],
  *more(t, { F, R, lit, plain }) {
    const { b, wall } = t;
    yield;
    // The floor of the paid area: black and polished.
    b.use(0x1f2226, KIND.tile, { lit });
    flat(b, [[-GATE, F + 0.004, -W], [GATE, F + 0.004, -W], [GATE, F + 0.004, W], [-GATE, F + 0.004, W]], UP);
    // Columns clothed in white, with an orange stripe on the two sides along the hall, and a black foot.
    yield;
    for (const n of [-7, 7]) for (const e of [-6.8, 6.8]) {
      b.use(0xf0f0ed, KIND.panel, { lit }).box(n - 0.45, n + 0.45, F + 0.25, R, e - 0.45, e + 0.45, 'xXYzZ');
      b.use(0x25282c, KIND.tile, { lit }).box(n - 0.47, n + 0.47, F, F + 0.25, e - 0.47, e + 0.47, 'xXYzZ');
      b.use(0xe8801c, KIND.paint, { lit, glow: 0.04 });
      for (const s of [-1, 1]) b.box(n + s * 0.455 - 0.01, n + s * 0.455 + 0.01, F + 0.25, R, e - 0.12, e + 0.12, 'xXzZ');
      wall(n - 0.45, e - 0.45, n + 0.45, e - 0.45, F - 0.2, R); wall(n + 0.45, e - 0.45, n + 0.45, e + 0.45, F - 0.2, R);
      wall(n + 0.45, e + 0.45, n - 0.45, e + 0.45, F - 0.2, R); wall(n - 0.45, e + 0.45, n - 0.45, e - 0.45, F - 0.2, R);
    }
    // Ticket machines against the west wall of both free halls: silver, with a blue screen.
    yield;
    for (const row of [[11.1, 12.4, 13.7, 15], [27.6, 28.9, 30.2, 31.5], [-15, -13.7, -12.4, -11.1]]) {
      for (const n of row) {
        b.use(0x8d949a, KIND.steel, { lit }).box(n - 0.3, n + 0.3, F, F + 1.75, -W, -W + 0.5, 'xXYzZ');
        b.use(0x9fd4ff, 0, { glow: 0.7 }).box(n - 0.2, n + 0.2, F + 1.05, F + 1.45, -W + 0.5, -W + 0.51, 'xXzZ');
        wall(n - 0.3, -W, n + 0.3, -W, F - 0.2, F + 1.8); wall(n + 0.3, -W, n + 0.3, -W + 0.5, F - 0.2, F + 1.8);
        wall(n + 0.3, -W + 0.5, n - 0.3, -W + 0.5, F - 0.2, F + 1.8); wall(n - 0.3, -W + 0.5, n - 0.3, -W, F - 0.2, F + 1.8);
      }
    }
    // The way to MyTOWN: a wide corridor, white panels with the posters left out, and at its end the glass doors of the mall.
    yield;
    b.use(0xe0d8c6, KIND.tile, { lit });
    flat(b, [[LONG, F + 0.004, TUNNEL[0]], [END, F + 0.004, TUNNEL[0]], [END, F + 0.004, TUNNEL[1]], [LONG, F + 0.004, TUNNEL[1]]], UP);
    b.use(0x2c2f33, KIND.tile, { lit });
    for (let n = LONG + 6; n < END - 3; n += plain ? 24 : 12) flat(b, [[n, F + 0.006, TUNNEL[0] + 0.3], [n + 0.6, F + 0.006, TUNNEL[0] + 0.3], [n + 0.6, F + 0.006, TUNNEL[1] - 0.3], [n, F + 0.006, TUNNEL[1] - 0.3]], UP);
    yield;
    b.use(0xf3dcb4, 0, { glow: 0.5 }).box(END - 0.04, END, F + 0.1, F + 2.9, TUNNEL[0], TUNNEL[1], 'x');
    b.use(0x6d7377, KIND.steel, { lit });
    for (let i = 0; i <= 4; i++) { const e = TUNNEL[0] + ((TUNNEL[1] - TUNNEL[0]) * i) / 4; b.box(END - 0.1, END, F, F + 3, e - 0.05, e + 0.05, 'xXzZ'); }
    b.box(END - 0.1, END, F + 2.9, F + 3.05, TUNNEL[0], TUNNEL[1], 'xXyYzZ');
    wall(END, TUNNEL[0], END, TUNNEL[1], F - 0.2, R);
  },
};
