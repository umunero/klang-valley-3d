// Cochrane (KG21, Kajang Line): the station below Jalan Cochrane, and what lies on its ways. Made from walking videos, Street View and
// the map of OpenStreetMap, looked up on 25 December 2026; the list of sources and of what still differs is docs/places/cochrane.md.
//   Street: two white entrance buildings, between them the plaza with the glass pyramid over the upper concourse, MyTOWN across the road.
//   Station: from the island platform up into the lower concourse (paid area, gates at both ends, free halls with machines and the
//   stairs to both entrances) and from its north end the long way to MyTOWN and IKEA Cheras.

import { KIND } from '../world/build.js';
import { boards } from './cochrane/boards.js';
import { hall } from './cochrane/hall.js';
import { entrance, ikea, myTown, pyramid, stop, sunwayVelocity } from './cochrane/street.js';

// Where the shared code puts its columns: along the platform in equal steps, none beside the escalators (about 13 m out).
export const columns = (long) => {
  const n = Math.max(1, Math.round((2 * long) / 9));
  return Array.from({ length: n + 1 }, (_, i) => -long + (2 * long * i) / n).filter((u) => Math.abs(Math.abs(u) - 13) >= 7.5);
};

// The island platform: white columns with an orange stripe, platform doors with black frames, a ceiling of grey slats with white lines.
const room = {
  wall: 0xe0ddd5, floor: 0xd9d3c6, thick: 0.05, ceiling: 0x8d8a82,
  column: { wide: 1.1, deep: 0.8, color: 0xeeeeea, foot: 0x2a2c2f },
  screens: { frame: 0x24272a, header: 0xdad6cc, strip: 0x1c9b4a, ads: true },
  *build(t, { p, F, R, end }) {
    const { b } = t;
    yield;
    // The orange stripe on the two faces of each column that look along the platform.
    b.use(0xe8801c, KIND.paint, { lit: 0.8, glow: 0.03 });
    for (const u of columns(end - 5)) {
      const v = (p.a(u) + p.b(u)) / 2;
      for (const s of [-1, 1]) b.box(u + s * 0.555 - 0.01, u + s * 0.555 + 0.01, F + 0.2, R - 0.2, v - 0.14, v + 0.14, 'xXzZ');
    }
  },
};

const entrances = { stone: 0x77777a, A: { w: 2.4, build: (t) => entrance(t, 'A') }, B: { w: 2.4, build: (t) => entrance(t, 'B') } };

export default {
  id: 'cochrane', x: 1269, z: 2800, r: 160,
  bare: [[1232, 2760, 1262, 2770, 8], [1282, 2862, 1304, 2868, 8], [1260, 2790, 1285, 2812, 14], [1232, 2716, 1242, 2722, 6]],
  boards, entrances, room, hall, seat: 0x33363b, escalator: 0x9aa3a8,
  *far(t) { yield* pyramid(t); yield* myTown(t); yield* ikea(t); yield* sunwayVelocity(t); },
  *near(t) { yield* stop(t); },
};
