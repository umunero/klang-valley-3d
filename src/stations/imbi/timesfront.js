// Berjaya Times Square: the front on Jalan Imbi, 146 m between the two towers. Deep brown pilasters with dark beams between them, a band
// of panels, a heavy ledge, bands of dark windows above it, and in the middle a porch with round white columns and the main doors.
// See docs/places/timessquare.md.

import { KIND } from '../../world/build.js';
import { DOWN, flat, front, slab } from '../../world/fronts.js';
import { board } from '../parts.js';
import { C, footAt, ledge, pier, sheet } from './timesparts.js';
import { BAYS, FRONT, PARTS, PORCH, WIDE, at, pilaster } from './timesplan.js';

const DEEP = 2.4; // a pilaster is as deep as the lower wall is recessed
const BEAM = [14, 16]; // the dark beams between the pilasters, metres above the street
const ORDER = 20; // the pilasters end under the heavy ledge at this height
const LEDGE = 1.8; // the heavy ledge is this high and stands out 2.2 m
const TOP = 46; // the roof of the front block
const UPPER = 1; // the wall of the upper floors is recessed this far
const IN = 6.5; // the porch is this deep
const FIN = 0xa68a7a; // the pale strip on the face of a pilaster, high up

export function* northFront(t, lv) {
  const { b, plain } = t, ys = lv.of(PARTS[0]).ys, w = front(at(0, 0), at(FRONT, 0)), gr = (s) => footAt(t, w, s);
  const at0 = pilaster, y1 = ys + ORDER, inPorch = (k) => k >= PORCH[0] && k < PORCH[1];
  const bay = (k) => [at0(k) + WIDE / 2, at0(k + 1) - WIDE / 2]; // the space between pilaster k and the next
  const ends = (k) => (k === 0 ? 2 : k === BAYS ? 1 : 3);
  // The windows of a bay: whole ones, 1.5 m of the picture each.
  const windows = (s0, s1) => (Math.max(1, Math.round((s1 - s0) / 1.45)) * 1.5) / (s1 - s0);

  // The dark foot, 1.2 m, along the bays and under the pilasters of the porch.
  b.use(C.dark, KIND.stone, { night: 0.25 });
  for (let k = 0; k < BAYS; k++) {
    if (inPorch(k)) continue;
    const [s0, s1] = [Math.max(0, at0(k) - WIDE / 2), Math.min(FRONT, at0(k + 1) + WIDE / 2)];
    ledge(b, w, s0, s1, [gr(s0) - 0.4, gr(s1) - 0.4], [gr(s0) + 1.2, gr(s1) + 1.2], -DEEP, 0.3);
  }
  for (const k of [PORCH[0] + 1, PORCH[1] - 1]) pier(b, w, at0(k) - 1.2, at0(k) + 1.2, gr(at0(k)) - 0.4, gr(at0(k)) + 1.2, -DEEP, 0.3);

  // The lower wall, between the pilasters and under the beams: dark windows in bands. The porch has its own wall.
  b.use(C.ribbon, KIND.tower, { night: 0.2 });
  for (let k = 0; k < BAYS; k++) {
    if (inPorch(k)) continue;
    const [s0, s1] = bay(k);
    sheet(b, w, s0, s1, [gr(s0) + 1.2, gr(s1) + 1.2], ys + BEAM[0], -DEEP, ys, windows(s0, s1), s0);
  }

  // The beams between the pilasters, dark underneath, and over them a band of stone panels up to the heavy ledge.
  for (let k = 0; k < BAYS; k++) {
    const [s0, s1] = bay(k);
    b.use(C.stone, KIND.stone, { night: 0.2 });
    ledge(b, w, s0, s1, ys + BEAM[0], ys + BEAM[1], -DEEP, -0.2, { under: true });
    b.use(C.stone, KIND.panel, { night: 0.2 });
    sheet(b, w, s0, s1, ys + BEAM[1], y1, -0.9, ys);
  }

  // The pilasters of brown stone, each with a pale strip on its face up high. Round white columns stand between those of the porch.
  for (let k = 0; k <= BAYS; k++) {
    const s = at0(k);
    b.use(C.pier, KIND.stone, { night: 0.2 });
    pier(b, w, s - WIDE / 2, s + WIDE / 2, gr(s) + 0.6, y1, -DEEP, 0, ends(k));
    if (plain) continue;
    b.use(FIN, KIND.stone, { night: 0.2 });
    pier(b, w, s - 0.4, s + 0.4, ys + BEAM[0] - 1, y1, 0, 0.3, ends(k));
  }

  // The heavy ledge over the whole front: 2.2 m out, and over the porch back to its wall.
  b.use(C.pier, KIND.stone, { night: 0.2 });
  slab(b, w, 0, FRONT, y1, y1 + LEDGE, -DEEP, 2.2, false);
  const [p0, p1] = PORCH.map((k) => at0(k)), [a0, a1] = [p0 + WIDE / 2, p1 - WIDE / 2];
  flat(b, [w.at(a0, y1, -IN), w.at(a1, y1, -IN), w.at(a1, y1, -DEEP), w.at(a0, y1, -DEEP)], DOWN);

  // The upper floors: bands of dark windows between piers over the pilasters, and a ledge on the roof.
  for (let k = 0; k < BAYS; k++) {
    const [s0, s1] = [at0(k) + 0.55, at0(k + 1) - 0.55];
    b.use(C.ribbon, KIND.tower, { night: 0.2 });
    sheet(b, w, s0, s1, y1 + LEDGE, ys + TOP - 1.4, -UPPER, ys, windows(s0, s1), s0);
  }
  b.use(C.pier, KIND.stone, { night: 0.2 });
  for (let k = 0; k <= BAYS; k++) {
    const s = at0(k);
    pier(b, w, Math.max(0, s - 0.55), Math.min(FRONT, s + 0.55), y1 + LEDGE, ys + TOP - 1.4, -UPPER, -0.1, ends(k));
  }
  slab(b, w, 0, FRONT, ys + TOP - 1.4, ys + TOP, -UPPER, 0.8, false);

  // The porch: its side walls, the back wall with the glass doors (a picture of the lobby), dark windows above them, the floor and
  // a row of lamps under the ceiling.
  const foot = (s) => gr(s) + 0.1;
  b.use(C.stone, KIND.stone, { night: 0.2 });
  for (const [s, face] of [[a0, 1], [a1, -1]]) flat(b, [w.at(s, gr(s), -IN), w.at(s, gr(s), -DEEP), w.at(s, y1, -DEEP), w.at(s, y1, -IN)], [w.along[0] * face, 0, w.along[2] * face]);
  const doors = Math.round((a1 - a0) / 6.5), run = (a1 - a0) / doors, tall = run / 1.2308; // the picture of the lobby is 256 × 208
  b.use(C.ribbon, KIND.tower, { night: 0.2 });
  sheet(b, w, a0, a1, [foot(a0) + tall, foot(a1) + tall], y1, -IN, ys, windows(a0, a1), a0);
  b.use(C.floor, KIND.tile, { night: 0.5 });
  flat(b, [w.at(a0, foot(a0), -IN), w.at(a1, foot(a1), -IN), w.at(a1, foot(a1), 0.5), w.at(a0, foot(a0), 0.5)], [0, 1, 0]);
  for (let k = 0; k < doors; k++) {
    const s0 = a0 + k * run, s1 = s0 + run;
    board(t, 'timesLobby', [w.at(s1, foot(s1), -IN + 0.05), w.at(s0, foot(s0), -IN + 0.05), w.at(s0, foot(s0) + tall, -IN + 0.05), w.at(s1, foot(s1) + tall, -IN + 0.05)]);
  }
  b.use(C.lamp, KIND.paint, { glow: 0.9, night: 0.5 });
  flat(b, [w.at(a0 + 1, y1 - 0.05, -IN + 0.6), w.at(a1 - 1, y1 - 0.05, -IN + 0.6), w.at(a1 - 1, y1 - 0.05, -IN + 1.6), w.at(a0 + 1, y1 - 0.05, -IN + 1.6)], DOWN);
  for (let k = PORCH[0]; k < PORCH[1]; k++) {
    const s = (at0(k) + at0(k + 1)) / 2, [x, , z] = w.at(s, 0, -1.6), y0 = gr(s);
    b.use(C.white, KIND.paint, { night: 0.3, lit: 0.05 });
    b.tube([x, y0 + 0.5, z], [x, y1 - 0.8, z], 0.55, 0.55, plain ? 6 : 12, false);
    pier(b, w, s - 0.85, s + 0.85, y0 - 0.2, y0 + 0.5, -2.45, -0.75, 3);
    if (!plain) pier(b, w, s - 0.85, s + 0.85, y1 - 0.8, y1, -2.45, -0.75, 3);
  }

  // The name of the mall, in cream letters, on the front of the heavy ledge over the porch.
  const cx = (p0 + p1) / 2, half = 7.25;
  board(t, 'timesName', [w.at(cx + half, y1 + 0.1, 2.3), w.at(cx - half, y1 + 0.1, 2.3), w.at(cx - half, y1 + LEDGE - 0.1, 2.3), w.at(cx + half, y1 + LEDGE - 0.1, 2.3)]);
  yield;
}
