// Fahrenheit 88: glass over the pavement, screens on both sides of the name, a round corner with a high picture.

import { KIND } from '../../world/build.js';
import { flat, front } from '../../world/fronts.js';
import { clad, nameOn } from '../parts.js';
import { outside, round, screen } from './helpers.js';

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {};

const FAHRENHEIT = [[79.2, 1171.7], [135.5, 1127.8], [139.5, 1126.2], [144.2, 1126], [148, 1127.4], [150.7, 1129.6], [177.5, 1163.6]];

// Fahrenheit 88: glass over the pavement, screens on both sides of the name, a round corner with a high picture.
export function fahrenheit(t, street) {
  const y = street(FAHRENHEIT);
  const inside = [130, 1202], open = [117.5, 1141.8], { b, g, plain } = t, w = outside([open, FAHRENHEIT[1]], inside, 0), f = front(w.line[0], w.line[1]);
  g.use(0xbcd6da, KIND.glass, { glow: 0.12 });
  for (const dir of [1, -1]) flat(g, [f.at(0, y + 6.7, 0.4), f.at(f.long, y + 6.7, 0.4), f.at(f.long, y + 7.5, 5.2), f.at(0, y + 7.5, 5.2)], [0, dir, 0]);
  b.use(0xe9ecec, KIND.paint, { night: 0.6, lit: 0.06 });
  for (let i = 0, n = plain ? 4 : 11; i <= n; i++) b.beam(f.at((f.long * i) / n, y + 6.6, 0.3), f.at((f.long * i) / n, y + 7.4, 5.3), 0.12, 0.26);
  for (const [o, h] of [[0.4, 6.6], [5.2, 7.4]]) b.beam(f.at(0, y + h, o), f.at(f.long, y + h, o), 0.16, 0.3);
  clad(t, [[95, 1159.4], FAHRENHEIT[1]], inside, y + 9.4, [{ to: y + 27.6, color: 0xe6e8e6, kind: KIND.panel, night: 0.4 }, { to: y + 28.3, color: 0xffffff, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 3 });
  clad(t, FAHRENHEIT.slice(1), inside, y + 6.2, [{ to: y + 8.8, color: 0xe9ecec, kind: KIND.paint, night: 0.5, lit: 0.05, out: 1.2 }, { to: y + 28, color: 0xe6e8e6, kind: KIND.panel, night: 0.35 }, { to: y + 28.8, color: 0xffffff, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 2.4, off: 0.35 });
  nameOn(t, 'fahrenheit', open, FAHRENHEIT[1], inside, y + 8, 19, 2.8, { off: 5.4, color: 0xf2f3f1 });
  const bend = round([[133.5, 1129.4], [139.5, 1126.2], [144.2, 1126], [150.7, 1129.6], [156, 1136.3]], plain ? 1 : 2);
  screen(t, 'fashion', bend, inside, y + 10, y + 22.6, { out: 1.1 });
  nameOn(t, 'fahrenheit', [139.5, 1126.2], [144.2, 1126], inside, y + 23.4, 15, 2.2, { off: 2.4, color: 0xf2f3f1 });
  screen(t, 'malaysia', [[99, 1156.2], [115, 1143.7]], inside, y + 13, y + 21, { out: 1 });
  screen(t, 'durian', [[119, 1140.7], [131.6, 1130.8]], inside, y + 13.4, y + 21, { out: 1 });
}
