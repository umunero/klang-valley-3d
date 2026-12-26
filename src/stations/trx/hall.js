// The lower concourse of Tun Razak Exchange (B4 of the real station), as a hall for both lines. Made from the walking videos of
// 2023 and 2026 (docs/places/trx.md): a paid area with the ways down to the platforms, a row of gates at each end, and behind them
// a free hall with ticket machines, a desk of customer service, and the stairs to the street. The way to The Exchange TRX leaves the
// north hall to the west. Each line has a hall of its own in the game (two files), side by side with a wall of 3 m between them.
//
// Places are written for one line as [n, e]: n towards Entrance A (north), e to the east. plan() turns them into [along, across]
// for the line it makes: along = n and across = e for the Kajang Line, the other way round for the Putrajaya Line, whose platform
// points south.

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { boardAcross, standing } from '../parts.js';

const W = 8; // half the width of the halls: 16 m, so that a lane between two gates lies in the middle
const GATE = 10; // the gates stand 10 m from the middle, in the north and the south
const LONG = 38; // the free halls reach 38 m from the middle
const MOUTH = [17, 26]; // where the way to the mall leaves the north hall, along the platform
const MALL = -60; // and where it ends, across: 52 m west of the wall of the hall

// The look of the lower concourse: pale grey floor of the free halls, white walls, grey ceiling with lines of light. The paid area has a black floor (in `more`).
const look = { floor: 0xc9c8c4, wall: 0xdcdbd7, ceiling: 0x6c7073 };

export function plan({ y, k, west, east, boardsFor, mall }) {
  const rm = ([n0, n1, e0, e1]) => (k > 0 ? [n0, n1, e0, e1] : [-n1, -n0, -e1, -e0]);
  const P = ([n, e]) => [k * n, k * e];
  const D = ([n, e]) => [k * n, k * e];
  const wells = [
    { level: west, at: P([1.5, -4]), dir: D([-1, 0]), board: boardsFor.west, way: [P([22, 0]), P([10, 0]), P([5, -1])] },
    { level: east, at: P([1.5, 4]), dir: D([-1, 0]), board: boardsFor.east, way: [P([22, 0]), P([10, 0]), P([5, 1])] },
  ];
  const exits = [
    { name: 'A', at: P([30.5, 0]), dir: D([1, 0]), board: 'pintuA', way: [P([5, 0]), P([10, 0]), P([22, 0])] },
    { name: 'B', at: P([-30.5, 0]), dir: D([-1, 0]), board: 'pintuB', way: [P([-5, 0]), P([-10, 0]), P([-22, 0])] },
  ];
  // The wells and the exits are stairs of 6.7 m: they have to stay inside their rooms.
  const rooms = [rm([-GATE, GATE, -W, W]), rm([GATE, LONG, -W, W]), rm([-LONG, -GATE, -W, W])];
  if (mall) rooms.push(rm([MOUTH[0], MOUTH[1], MALL, -W]));
  return {
    y, high: 4.4, look,
    rooms,
    wells,
    exits,
    corners: [P([0, 0]), P([22, 0]), P([-22, 0])],
    gates: [{ u: k * GATE, v0: -W, v1: W }, { u: -k * GATE, v0: -W, v1: W }],
    shops: [{ at: P([13.7, -W + 1.2]), way: [P([22, 0])] }, { at: P([-13.7, -W + 1.2]), way: [P([-22, 0])] }],
    boards: [
      // Over the gates, for those who come from the street: the two platforms, one under the other (video "Exploring Walk").
      { at: P([GATE + 1.5, 0]), dir: D([-1, 0]), board: boardsFor.sign, w: 3.6, h: 1.38, rear: 'wayOutBack' },
      { at: P([-GATE - 1.5, 0]), dir: D([1, 0]), board: boardsFor.sign, w: 3.6, h: 1.38, rear: 'wayOutBack' },
      // In the paid area, for those who walk out: the two exits.
      { at: P([7.5, 0]), dir: D([1, 0]), board: 'wayOut', w: 3.8, h: 1.13, rear: boardsFor.flat },
      { at: P([-7.5, 0]), dir: D([-1, 0]), board: 'wayOut', w: 3.8, h: 1.13, rear: boardsFor.flat },
      // Over the machines, on the west wall.
      { at: P([13.3, -W + 0.05]), dir: D([0, -1]), board: 'ticket', w: 2.4, h: 0.65, low: 2.15 },
      { at: P([-13.3, -W + 0.05]), dir: D([0, -1]), board: 'ticket', w: 2.4, h: 0.65, low: 2.15 },
      ...(mall ? [{ at: P([21.5, -W + 0.4]), dir: D([0, -1]), board: 'toMall', w: 3.4, h: 1.05, rear: 'fromMall' }] : []),
    ],
    marks: [],
    *more(t, { F, R, lit, plain }) {
      const { b, wall } = t;
      // A box from [n0, n1] and [e0, e1] (the line's own way round) between two heights, with all faces but the lower one.
      const box = (n0, n1, e0, e1, y0, y1, faces = 'xXYzZ') => {
        const [a, c] = [k * n0, k * n1].sort((p, q) => p - q), [d, f] = [k * e0, k * e1].sort((p, q) => p - q);
        return b.box(a, c, y0, y1, d, f, faces);
      };
      const blocks = (n0, n1, e0, e1, low, high) => { // what people bump into
        const [a, c] = [k * n0, k * n1].sort((p, q) => p - q), [d, f] = [k * e0, k * e1].sort((p, q) => p - q);
        wall(a, d, c, d, low, high); wall(c, d, c, f, low, high); wall(c, f, a, f, low, high); wall(a, f, a, d, low, high);
      };
      yield;
      // The floor of the paid area: black, polished, as in the videos (the free halls are pale grey).
      b.use(0x1f2226, KIND.tile, { lit });
      flat(b, [[-GATE, F + 0.004, -W], [GATE, F + 0.004, -W], [GATE, F + 0.004, W], [-GATE, F + 0.004, W]], UP);
      // Square columns clothed in white panels with a black foot, and blue panels on the side walls.
      yield;
      b.use(0xe7e7e3, KIND.panel, { lit });
      for (const n of [-7, 7]) for (const e of [-6.8, 6.8]) {
        box(n - 0.45, n + 0.45, e - 0.45, e + 0.45, F + 0.25, R);
        blocks(n - 0.45, n + 0.45, e - 0.45, e + 0.45, F - 0.2, R);
      }
      b.use(0x25282c, KIND.tile, { lit });
      for (const n of [-7, 7]) for (const e of [-6.8, 6.8]) box(n - 0.47, n + 0.47, e - 0.47, e + 0.47, F, F + 0.25);
      b.use(0x2147a5, KIND.paint, { lit, glow: 0.04 });
      for (const n of [-8.5, -3, 3, 8.5]) for (const s of [-1, 1]) box(n - 0.6, n + 0.6, s * (W - 0.04), s * W, F + 0.1, R - 0.3, 'xXYzZ');
      // Ticket machines against the west wall of both free halls, in a row: grey, with a blue screen and a yellow slot.
      yield;
      const machines = [[11.1, 12.4, 13.7, 15], [27.6, 28.9, 30.2, 31.5, 32.8], [-15, -13.7, -12.4, -11.1]];
      for (const row of machines) for (const n of row) {
        b.use(0x8d949a, KIND.steel, { lit });
        box(n - 0.3, n + 0.3, -W, -W + 0.5, F, F + 1.75);
        b.use(0x9fd4ff, 0, { glow: 0.7 });
        box(n - 0.2, n + 0.2, -W + 0.5, -W + 0.51, F + 1.05, F + 1.45, 'xXzZ');
        b.use(0xe9b220, KIND.paint, { lit });
        box(n - 0.1, n + 0.1, -W + 0.5, -W + 0.52, F + 0.85, F + 0.93, 'xXzZ');
        blocks(n - 0.3, n + 0.3, -W, -W + 0.5, F - 0.2, F + 1.8);
      }
      // The desk of customer service in the north hall, against the east wall: a counter with glass and a dark roof.
      yield;
      {
        const n0 = 13, n1 = 21, e0 = 5.2;
        b.use(0x7d868b, KIND.paint, { lit });
        box(n0, n1, e0, W, F, F + 0.95);
        b.use(0xdde5e6, KIND.paint, { lit, glow: 0.1 });
        box(n0 + 0.02, n1 - 0.02, e0 + 0.02, W - 0.02, F + 0.95, F + 2.5, 'xXzZ');
        b.use(0x2c3135, KIND.paint, { lit });
        box(n0 - 0.04, n1 + 0.04, e0 - 0.04, W, F + 2.5, F + 2.7, 'xXyYzZ');
        blocks(n0, n1, e0, W, F - 0.2, F + 2.7);
        // the name on the roof, one face to each side along the platform
        const mid = k * ((n0 + n1) / 2);
        standing(t, mid, F + 2.74, k * (e0 - 0.06), k > 0 ? Math.PI / 2 : -Math.PI / 2, (o) => boardAcross(o, 'customer', 0, 0, 0, 2.4, 0.67, 1));
      }
      if (!mall) return;
      // The way to The Exchange TRX: a wide corridor with a floor of cream stone, warm walls with strips of brass, and the glass doors at the end.
      yield;
      const [m0, m1] = MOUTH;
      b.use(0xd8cdb6, KIND.tile, { lit });
      flat(b, [[k * m0, F + 0.004, k * MALL], [k * m1, F + 0.004, k * MALL], [k * m1, F + 0.004, -k * W], [k * m0, F + 0.004, -k * W]], UP);
      b.use(0xcdb994, KIND.panel, { lit });
      for (const n of [m0, m1]) box(n + (n === m0 ? 0.02 : -0.06), n + (n === m0 ? 0.06 : -0.02), MALL, -W - 0.2, F, F + 2.4, 'xXzZ');
      b.use(0xb8924a, KIND.steel, { lit });
      for (let e = MALL + 1.5; e < -W - 1; e += plain ? 6 : 3) {
        box(m0 + 0.06, m0 + 0.09, e - 0.05, e + 0.05, F, R - 0.2, 'xXzZ');
        box(m1 - 0.09, m1 - 0.06, e - 0.05, e + 0.05, F, R - 0.2, 'xXzZ');
      }
      yield;
      b.use(0xf3dcb4, 0, { glow: 0.5 });
      box(m0, m1, MALL, MALL + 0.04, F + 0.1, F + 2.9, 'zZ');
      b.use(0x6d7377, KIND.steel, { lit });
      for (let i = 0; i <= 5; i++) { const n = m0 + ((m1 - m0) * i) / 5; box(n - 0.05, n + 0.05, MALL, MALL + 0.1, F, F + 3, 'xXzZ'); }
      box(m0, m1, MALL, MALL + 0.1, F + 2.9, F + 3.05, 'xXyYzZ');
      blocks(m0, m1, MALL - 0.05, MALL, F - 0.2, R);
    },
  };
}
