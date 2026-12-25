// The platforms of Tun Razak Exchange, one look for each line (docs/places/trx.md): a ceiling of square bronze panels with white lines
// of light, pale polished floor with a dark guiding line, beige panels on the walls, black screen doors with a band of the colour of
// the line. The wall over the doors is cream at the Kajang Line and grey-blue at the Putrajaya Line (videos of 2023 and 2026).

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { LAMP } from '../parts.js';

export const platform = ({ wall, header, strip, ads }) => ({
  wall, floor: 0xd2cdc4, thick: 0.05,
  screens: { frame: 0x26292c, header, strip, ads },
  *build(t, { p, F, R, end }) {
    const { b, plain } = t;
    yield;
    // The bronze ceiling over the whole width, in pieces of 6 m (the platform bends), with two lines of light. It lies below the
    // white panels and the dark slats of the shared code, which stay hidden behind it.
    const pieces = Math.max(1, Math.round((2 * end) / 6)), cuts = Array.from({ length: pieces + 1 }, (_, i) => -end + (2 * end * i) / pieces);
    for (let i = 1; i < cuts.length; i++) {
      const [u0, u1] = [cuts[i - 1], cuts[i]], y = R - 0.4;
      b.use(0x8e6d45, KIND.panel, { lit: 0.62 });
      flat(b, [[u0, y, p.a(u0) - 0.1], [u0, y, p.b(u0) + 0.1], [u1, y, p.b(u1) + 0.1], [u1, y, p.a(u1) - 0.1]], DOWN);
      b.use(LAMP, 0, { glow: 0.95 });
      for (const f of plain ? [0.5] : [0.3, 0.7]) {
        const z0 = p.a(u0) + (p.b(u0) - p.a(u0)) * f, z1 = p.a(u1) + (p.b(u1) - p.a(u1)) * f;
        flat(b, [[u0 + 0.3, y - 0.01, z0 - 0.07], [u0 + 0.3, y - 0.01, z0 + 0.07], [u1 - 0.3, y - 0.01, z1 + 0.07], [u1 - 0.3, y - 0.01, z1 - 0.07]], DOWN);
      }
      if (i % 5 === 0) yield;
    }
    // The guiding line for the blind in the middle of the platform: dark tiles, a little raised.
    b.use(0x2a2c2f, KIND.tile, { lit: 0.8 });
    for (let i = 1; i < cuts.length; i++) {
      const [u0, u1] = [cuts[i - 1], cuts[i]], m = (u) => (p.a(u) + p.b(u)) / 2;
      if (Math.abs(u0 + u1) / 2 > end - 3) continue;
      flat(b, [[u0, F + 0.004, m(u0) - 0.25], [u1, F + 0.004, m(u1) - 0.25], [u1, F + 0.004, m(u1) + 0.25], [u0, F + 0.004, m(u0) + 0.25]], UP);
    }
  },
});

// The Kajang Line: cream above the doors, green band.
export const kajang = platform({ wall: 0xd9d2c1, header: 0xddd6c6, strip: 0x1c9b4a, ads: ['doorGreen'] });
// The Putrajaya Line: grey-blue above the doors, yellow band.
export const putrajaya = platform({ wall: 0xc6ccd0, header: 0x8f9ca7, strip: 0xf2b705, ads: ['doorYellow'] });
