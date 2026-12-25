// Hang Tuah, the LRT station (AG9 of the Ampang line, SP9 of the Sri Petaling line): the station on the ground with its platforms in a
// cutting, the red ribbed roof over its entrance, and the white building of the link next to it. See docs/places/hangtuah.md.
// The monorail station (MR4), the bridge to LaLaport and LaLaport itself are in hangtuah.js: one station has one look, so each has a file.

import { BOARDS as AT_HUB, hub, hubNear } from './hangtuah/hub.js';
import { KIND } from '../world/build.js';
import { LAMP, boardAcross, standing } from './parts.js';

const boards = {
  ...AT_HUB,
  lrtEntrance: { text: 'LRT Hang Tuah', back: '#1d4f91', w: 640, h: 80 },
};

// The entrance of the LRT on the east side of the street: a wide flat roof of red ribbed metal on white posts, with the name along its front.
// x runs out from the hall, z to the right.
function entrance(t, x, z) {
  const { plain } = t, turn = Math.atan2(-0.81047, 0.58578);
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b } = o, y = 4.3, post = (px, pz) => {
      b.box(px - 0.16, px + 0.16, 0, y, pz - 0.16, pz + 0.16, 'xXyzZ');
      o.wall(px - 0.16, pz - 0.16, px + 0.16, pz + 0.16, -0.3, y);
    };
    b.use(0xf1f1ee, KIND.paint, { night: 0.55 });
    for (const px of [1, 8]) for (const pz of plain ? [-5.2, 5.2] : [-5.2, -1.7, 1.7, 5.2]) post(px, pz);
    b.use(0xb3322a, KIND.ribs, { night: 0.3 }).box(-1, 9.4, y, y + 0.34, -6.4, 6.4, 'xXYzZ');
    b.use(0xe9eae6, 0, { night: 0.5, lit: 0.2 }).box(-1, 9.4, y, y + 0.34, -6.4, 6.4, 'y');
    b.use(0x8a2018, KIND.paint, { night: 0.3 }).box(9.4, 9.55, y - 0.35, y + 0.4, -6.45, 6.45, 'xXyYzZ');
    if (!plain) {
      b.use(LAMP, 0, { glow: 0.9 });
      for (const pz of [-4, 0, 4]) b.box(2.5, 6.5, y - 0.03, y, pz - 0.14, pz + 0.14, 'y');
    }
    boardAcross(o, 'lrtEntrance', 9.58, y - 0.3, 0, 7.4, 0.9, 1);
  });
}

export default {
  id: 'hangtuahlrt', x: -615, z: 1955, r: 70,
  boards,
  *far(t) {
    yield* hub(t);
  },
  *near(t) {
    yield* hubNear(t);
    entrance(t, -597.6, 1982);
  },
};
