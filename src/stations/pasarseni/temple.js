// The Sri Maha Mariamman Temple on Jalan Tun H.S. Lee (Pasar Seni). Its own file, so that it can grow without touching the rest.
// What it has to look like is written in docs/places/pasarseni.md. `boards` are merged into the boards of the station.

import { KIND } from '../../world/build.js';
import { UP, flat, mix } from '../../world/fronts.js';
import { boardAcross, standing } from '../parts.js';

export const boards = {
  temple: { text: 'SRI MAHA MARIAMMAN TEMPLE', ink: '#7a1d12', back: '#f3e6c4', w: 760, h: 70, weight: 700 },
};

// The Sri Maha Mariamman Temple: a gate tower of five storeys in many colours, facing the road.
export function* temple(t) {
  const x = -1680.4, z = 1598.6, tiers = [[13, 9, 6.2, 0xe5a07c], [11, 7.6, 3.2, 0xe08f68], [9.2, 6.4, 3, 0xe5a07c], [7.4, 5.2, 2.8, 0xdc8a63], [5.6, 4, 2.6, 0xe5a07c], [3.8, 3, 2.4, 0xd98159]];
  standing(t, x, t.ground(x, z), z, 0, (o) => {
    const { b, plain } = o;
    let y = -0.4;
    for (const [i, [w, d, h, colour]] of tiers.entries()) {
      b.use(colour, KIND.paint, { night: 0.5, lit: 0.03 }).box(-d, 0, y, y + h + (i ? 0 : 0.4), -w / 2, w / 2, 'xXyYzZ');
      b.use(0xd9a82b, KIND.paint, { night: 0.7 }).box(-d - 0.1, 0.3, y + h + (i ? 0 : 0.4) - 0.1, y + h + (i ? 0 : 0.4) + 0.12, -w / 2 - 0.15, w / 2 + 0.15);
      // Small figures of the gods along the front of every storey.
      if (i && !plain) {
        const n = Math.round(w / 1.3);
        for (let k = 0; k < n; k++) {
          const v = mix(-w / 2 + 0.6, w / 2 - 0.6, (k + 0.5) / n);
          b.use([0xf2e6c8, 0x2f6fb5, 0xc23a3a, 0x3d9a6b][(k + i) % 4], KIND.paint, { night: 0.6 }).box(0.0, 0.35, y + 0.3, y + h - 0.5, v - 0.28, v + 0.28);
        }
      }
      y += h + (i ? 0 : 0.4);
    }
    // The gold crown with its three finials, and the dark doorway.
    b.use(0xd9a82b, KIND.gold ?? KIND.paint, { night: 0.8 });
    for (const v of [-1.1, 0, 1.1]) b.tube([-1.2, y, v], [-1.2, y + 1.6, v], 0.32, 0.05, plain ? 4 : 8);
    b.use(0x1b1512, KIND.paint, { night: 0.1 }).box(-0.1, 0.12, -0.4, 4.4, -1.7, 1.7);
    b.use(0xd9a82b, KIND.paint, { night: 0.7 }).box(-0.12, 0.15, 4.4, 4.8, -2.0, 2.0).box(-0.12, 0.15, -0.4, 4.4, -2.0, -1.7).box(-0.12, 0.15, -0.4, 4.4, 1.7, 2.0);
    o.wall(-9, -6.5, 0, -6.5, -0.5, 8);
    o.wall(0, -6.5, 0, -1.9, -0.5, 8);
    o.wall(0, 1.9, 0, 6.5, -0.5, 8);
    o.wall(-9, 6.5, 0, 6.5, -0.5, 8);
    boardAcross(o, 'temple', 0.18, 4.9, 0, 4.2, 0.4, 1);
  });
  yield;
  // The courtyard behind the gate, the prayer hall with its gold roof, and the white wall along the road.
  const y = t.ground(-1705, 1599), { b, plain } = t;
  b.use(0xd8d0bd, KIND.tile, { night: 0.5 });
  flat(b, [[-1730, y + 0.05, 1578], [-1680, y + 0.05, 1578], [-1680, y + 0.05, 1620], [-1730, y + 0.05, 1620]], UP);
  b.use(0xe5a07c, KIND.paint, { night: 0.5, lit: 0.04 }).box(-1722, -1700, y - 0.3, y + 6.5, 1590, 1608, 'xXyYzZ');
  b.use(0xe8a4b8, KIND.paint, { night: 0.5 }).box(-1722.2, -1699.8, y + 6.5, y + 7.2, 1589.8, 1608.2);
  b.use(0xd9a82b, KIND.gold ?? KIND.paint, { night: 0.8 });
  for (const [x, z] of plain ? [[-1711, 1599]] : [[-1716, 1595], [-1706, 1595], [-1716, 1603], [-1706, 1603], [-1711, 1599]]) b.tube([x, y + 7.2, z], [x, y + 9.4, z], 1.2, 0.1, plain ? 6 : 10);
  t.wall(-1722, 1590, -1700, 1590, y - 0.5, y + 7);
  t.wall(-1700, 1590, -1700, 1608, y - 0.5, y + 7);
  t.wall(-1700, 1608, -1722, 1608, y - 0.5, y + 7);
  t.wall(-1722, 1608, -1722, 1590, y - 0.5, y + 7);
  b.use(0xe5a07c, KIND.paint, { night: 0.5, lit: 0.04 });
  for (const [z0, z1] of [[1578, 1596.7], [1600.5, 1620]]) b.box(-1681.2, -1680.6, y - 0.3, y + 5.2, z0, z1, 'xXyYzZ');
  for (const [z0, z1] of [[1578, 1596.7], [1600.5, 1620]]) t.wall(-1681, z0, -1681, z1, y - 0.5, y + 3);
}
