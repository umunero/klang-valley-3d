// The monorail station of Hang Tuah as seen from the street: a long box of grey concrete over the two carriageways, dark steel ribs under it,
// and in the median a few big round piers. At both ends the blue board with the name and the codes of the three lines that meet here.
// After Street View (Jun 2024), see docs/places/hangtuah.md. It is the `shell` of the station for src/transit/stations.js, see
// src/stations/README.md. Only the deck and the legs are drawn here: the ways down are the usual ones, the vault over the platforms is that of the line,
// see ../hangtuah.js.
// Places are along the platform to the north-east (u), up from the rails (y) and across it to the south-east (v).

import { KIND } from '../../world/build.js';
import { lid } from '../monorail/lid.js';
import { boardAcross } from '../parts.js';

const CONCRETE = 0x9a9b97, RIB = 0x3a3d40, PIER = 0xb4b6b3, RUST = 0xa9522a, LAMP = 0xfff4dc;
const MEDIAN = -0.3; // across the platform: the piers stand in the planted strip between the two carriageways
export const PIERS = [-24, -12, 0, 12, 24];
const REACH = 26; // the box reaches this far along the platform to each side

export const BOARDS = {
  // The board at the ends of the box: a pale part with the three codes, and the name on blue.
  hangTuah: { w: 768, h: 120, paint(g, w, h) {
    g.fillStyle = '#e9eaea';
    g.fillRect(0, 0, w, h);
    const chips = [['MR4', '#79b843'], ['AG9', '#e8801f'], ['SP9', '#9a2840']], cw = w * 0.1;
    chips.forEach(([text, color], i) => {
      g.fillStyle = color;
      g.fillRect(w * 0.025 + i * (cw + w * 0.012), h * 0.2, cw, h * 0.6);
      g.fillStyle = '#ffffff';
      g.font = `700 ${h * 0.26}px "Segoe UI", Arial, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, w * 0.025 + i * (cw + w * 0.012) + cw / 2, h * 0.52);
    });
    g.fillStyle = '#2a3f8f';
    g.fillRect(w * 0.4, h * 0.08, w * 0.595, h * 0.84);
    g.fillStyle = '#ffffff';
    g.font = `700 ${h * 0.44}px "Segoe UI", Arial, sans-serif`;
    g.fillText('BBCC - Hang Tuah', w * 0.4 + (w * 0.595) / 2, h * 0.52);
  } },
};

export const shell = {
  // The box under the hall and the platforms: a slab, steel ribs across with braces to the edges, and the board at each end.
  *deck(t) {
    const { b, L, plain } = t, y = L.hall.y, V0 = L.v0 - 1.0, V1 = L.v1 + 0.5, U = REACH;
    lid(b, L);
    b.use(CONCRETE, KIND.concrete, { night: 0.3 }).box(-U, U, y - 1.0, y - 0.02, V0, V1, 'xXyzZ');
    b.use(0x9c9e9a, KIND.concrete, { night: 0.25 });
    for (const [from, to] of [[-U, -L.hall.u], [L.hall.u, U]]) b.box(from, to, y - 0.05, y - 0.02, V0, V1, 'Y');
    yield;
    // The ribs under it: dark steel across, every 3 m, and V braces from the edge to the middle.
    b.use(RIB, KIND.paint, { night: 0.25 });
    const step = plain ? 6 : 3, ribs = [];
    for (let u = -U + 1.5; u < U; u += step) {
      ribs.push(u);
      b.box(u - 0.14, u + 0.14, y - 1.45, y - 1.0, V0 + 0.3, V1 - 0.3, 'xXyzZ');
      if (!plain) for (const [v, k] of [[V0 + 0.4, 1], [V1 - 0.4, -1]]) b.beam([u, y - 1.0, v], [u + 1.5, y - 1.45, v + k * 4.5], 0.1, 0.14);
    }
    for (const v of [V0 + 0.6, MEDIAN - 1.2, MEDIAN + 1.2, V1 - 0.6]) b.box(-U, U, y - 1.7, y - 1.45, v - 0.2, v + 0.2, 'xXyzZ');
    yield;
    // The lamps under it: every second rib has a strip lamp, hung on its underside (in both forms, so none stays in the air).
    b.use(LAMP, 0, { glow: 0.85 });
    for (const u of ribs.filter((r, i) => i % 2 === 1 && r + 0.8 < U - 0.2)) for (const v of [V0 + 2.2, V1 - 2.2]) b.box(u - 0.8, u + 0.8, y - 1.47, y - 1.45, v - 0.1, v + 0.1, 'y');
    // The board at both ends, over the middle of the street.
    boardAcross(t, 'hangTuah', U + 0.03, y - 0.97, MEDIAN, 6.4, 0.9, 1);
    boardAcross(t, 'hangTuah', -U - 0.03, y - 0.97, MEDIAN, 6.4, 0.9, -1);
  },

  // Big round piers of concrete in the median, with a T of concrete on top and a rust-coloured duct up the side of the end ones.
  *legs({ b, L, plain, wall, ground }) {
    const y = L.hall.y;
    for (const u of PIERS) {
      yield;
      const low = ground(u, MEDIAN) - 0.4, top = y - 1.7, r = 1.05;
      b.use(PIER, KIND.concrete, { night: 0.2 }).tube([u, low, MEDIAN], [u, top, MEDIAN], r, r, plain ? 8 : 16, false);
      b.box(u - 1.6, u + 1.6, top - 0.01, top + 0.26, MEDIAN - 1.41, MEDIAN + 1.41, 'xXyYzZ'); // 1 cm bigger than the beams on it, no common plane
      for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(u + p * 0.95, MEDIAN + q * 0.95, u + q * 0.95, MEDIAN - p * 0.95, low, top);
      if (Math.abs(u) > 20) b.use(RUST, KIND.paint, { night: 0.2 }).box(u + r - 0.05, u + r + 0.2, low, top - 0.6, MEDIAN - 0.18, MEDIAN + 0.18, 'xXzZ');
    }
  },
};
