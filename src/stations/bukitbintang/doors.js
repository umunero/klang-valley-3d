// The glass doors between the platforms and the tracks at the MRT station Bukit Bintang: dark glass, on every leaf half of a white diamond
// and small round signs. One opening with its two leaves that move and the fixed glass to both sides, up to the middle between two doors.
// Places as in transit/stations.js: x along the platform from the middle of the opening, y up from the platform, z towards the tracks from
// the leaves. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { DOOR, GLASS } from './kit.js';
import { DOORS as EVERY, PLATFORM } from './plan.js';

const ROOM = [0, 0, -1], LEAVES = PLATFORM.doors + 0.03; // where the game has the leaves
const RUBBER = 0x101214, WHITE = 0xe9eae8, RED = 0xc8281f, BLUE = 0x1f58b4, GLASSY = 0x07090b;

const round = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]);

export function leaf({ b, g, moves, stays, plain }) {
  const put = (color, points, z, kind = KIND.screen, lit = 0.8) => { b.use(color, kind, { lit }); flat(b, points.map(([x, y]) => [x, y, z]), ROOM); };
  const pane = (x0, x1, y0, y1, z) => { g.use(GLASSY, KIND.glass, { glow: 0.42, lit: 0.6 }); flat(g, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ROOM); };
  for (const k of [-1, 1]) {
    moves(k);
    const x = (d) => k * d, high = DOOR.high;
    pane(Math.min(x(0.012), x(0.98)), Math.max(x(0.012), x(0.98)), 0.05, high, 0);
    // The rubber where both leaves meet, and the edge on the other side.
    b.use(RUBBER, KIND.steel, { lit: 0.6 });
    for (const [p, q] of [[0.004, 0.03], [0.955, 0.985]]) b.box(x(p), x(q), 0.02, high, -0.018, 0.018);
    b.box(x(0.03), x(0.955), 0.02, 0.075, -0.016, 0.016);
    // The diamond, split by a thin gap, and signs of what one may not do.
    const c = 0.535, w = 0.118, h = 0.107, y = 1.115;
    for (const s of [-1, 1]) put(WHITE, [[x(c) + s * 0.006, y - h], [x(c) + s * w, y], [x(c) + s * 0.006, y + h]], -0.004);
    if (plain) continue;
    for (const [u, v, color] of k < 0 ? [[-0.29, 1.36, RED], [-0.29, 1.12, RED]] : [[0.305, 1.36, RED], [0.305, 1.12, BLUE]]) {
      put(color, round(u, v, 0.074), -0.004);
      if (color === BLUE) {
        // Somebody in a wheelchair may go first.
        put(WHITE, round(u, v + 0.034, 0.013, 8), -0.006);
        put(WHITE, [[u - 0.012, v - 0.022], [u + 0.008, v - 0.022], [u + 0.008, v + 0.014], [u - 0.012, v + 0.014]], -0.006);
        put(WHITE, [[u - 0.012, v - 0.04], [u + 0.032, v - 0.04], [u + 0.032, v - 0.022], [u - 0.012, v - 0.022]], -0.006);
        continue;
      }
      put(WHITE, round(u, v, 0.055), -0.006);
      put(0x232425, [[u - 0.026, v - 0.022], [u + 0.026, v - 0.022], [u + 0.026, v + 0.02], [u - 0.026, v + 0.02]], -0.008);
      const p = 0.052 * Math.SQRT1_2, q = 0.008 * Math.SQRT1_2;
      put(RED, [[u - p - q, v + p - q], [u + p - q, v - p - q], [u + p + q, v - p + q], [u - p + q, v + p + q]], -0.01);
    }
  }
  stays();
  const z = GLASS - LEAVES; // the fixed glass stands a little further into the room
  for (const k of [-1, 1]) pane(Math.min(k * DOOR.half, (k * EVERY) / 2), Math.max(k * DOOR.half, (k * EVERY) / 2), 0.1, DOOR.high, z);
}
