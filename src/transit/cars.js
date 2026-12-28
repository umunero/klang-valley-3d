// The shape of the train cars, inside and out. Forward is +x, right is +z, y = 0 is the top of
// the rails. End cars have their nose at +x.

import { Build, KIND } from '../world/build.js';
import { DOORWAYS } from './network.js';
import { bulkhead, nose as faceNose, rrect, wallWithHole } from './noses.js';

export const DECK = 1.05; // floor of the car, level with the platform
export const CEIL = 3.2;
const DOOR = 0.7; // half of a doorway
export const RAIL = 0.52; // the rails above the aisle, with the straps: so far from the middle
const HEAD = 2.95; // top of the doorway
const SILL = 1.78, TOPW = 2.74; // windows

// The number printed on a face, as black bars in the shape of a seven-segment display (a 1 is one bar in the middle). text: the digits as one reads
// them from the front, c: the middle of the number [z, y], h: the height of a digit. Right of the car (+z) is left of the picture, so the first digit
// has the largest z. Every bar is a painted area of its own (lod 0: only near, a bar is a few centimetres).
const BARS = { 0: 'abcdef', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
export function numberDecals(text, [cz, cy], h, color, extra = {}) {
  const w = h * 0.5, t = h * 0.14, pitch = w + h * 0.2, out = [];
  const bar = (u0, u1, y0, y1) => out.push({ s: 'poly', pts: [[cz - u1, y0], [cz - u0, y0], [cz - u0, y1], [cz - u1, y1]], color, lod: 0, ...extra });
  [...text].forEach((ch, k) => {
    const u = (k - (text.length - 1) / 2) * pitch, [l, r, lo, hi] = [u - w / 2, u + w / 2, cy - h / 2, cy + h / 2];
    if (ch === '1') { bar(u - t / 2, u + t / 2, lo, hi); return; }
    const set = BARS[ch] ?? '', mid = set.includes('g');
    const seg = { a: [l, r, hi - t, hi], g: [l, r, cy - t / 2, cy + t / 2], d: [l, r, lo, lo + t], b: [r - t, r, cy + t / 2, hi - t], c: [r - t, r, lo + t, cy - t / 2], f: [l, l + t, cy + t / 2, hi - t], e: [l, l + t, lo + t, cy - t / 2] };
    if (!mid) { seg.b = [r - t, r, lo + t, hi - t]; seg.f = [l, l + t, lo + t, hi - t]; } // without the middle bar the two verticals of a side are one
    for (const name of set) {
      if (!mid && ((name === 'c' && set.includes('b')) || (name === 'e' && set.includes('f')))) continue; // joined with the bar above it
      bar(...seg[name]);
    }
  });
  return out;
}

// Looks of each family of trains. Colours are 0xrrggbb. What a line has of its own, and where it shows:
//   body, mask, band, door, doorFrame, doorGlass, stripe, windows: the outside (mask: windows and frames; band: the strip above the windows;
//   door: 'line' for the colour of the line; doorGlass: the width of the frame beside the window of a door leaf; windows: 'round' for round
//   corners in a plain panel; stripe: false for no stripe in the colour of the line)
//   seat, seat2, pattern, ends, floor, floorBand, wall, ceil, doorIn, pole, poles, grip: the inside (pattern: colours of the seats one after the
//   other; ends: the seats at the ends of a car; poles: 2 for a pair; grip: the handle of a strap; strap: 'ring' or 'loop' for a flat handle;
//   paneW: the distance between panes of a window band; lampW and lampColor: the ceiling lamps; every: the distance between straps ('none': no straps); rail: the colour of the rail they hang from; yPoles: the colour of a pole in the aisle that splits in two; vent: a louvre in the middle of the ceiling; cove: the colour of a lit strip along both edges of the ceiling; lampZ: where the lamps hang;
//   pitch: the distance between round windows; lineRise: the lines of an end car start this much lower at the nose and climb in an S behind it, cabWhite: how long the white panel next to the nose is, skirtWave: the red of an end car goes down in a long curve over a white skirt; endBody: another colour for the sides of the end cars; wedge: { color, len } for red wedges at
//   the ends of the cars; lines: thin stripes along the body [[colour or 'line', from y, to y], ...])
//   bays: the colour of the first and the last seat of every bench; screens: { glass, pole } for clear screens with a bent pole at the ends of a
//   bench, in place of white panels; ceilLit: how much of its own colour the ceiling shows (0 to 1, default 0.9; the walls have 0.52. A
//   ceiling looks down, so the ground would tint it beige); cab: { w, y0, y1, rake, gap }, a small black window in the side of an end car just behind the nose.
//   roofStripes: { color, len, z: [[from, to], ...] } stripes over the roof of an end car from its nose backwards, measured from the middle (right half, mirrored);
//   roofLine: { color, from, to } a stripe along the shoulder of the roof over the whole length of every car, from one height to another (both inside the
//   slanted part of the outline, between 3.03 m and the height minus 0.24 m). It stops where the nose begins: the face goes on with a painted area of its own;
//   tall: the colour of a headrest, and the seat backs are high; screens: { kind: 'glass' | 'shield' | 'low', glass, pole, color }, see seats();
//   nose: how long the nose of an end car is, high: the height of the car. face: the nose with its painted areas and bulges, see noses.js.
export const LOOKS = {
  // Kelana Jaya Line, Innovia ART 200: white, a round nose with a wide black window, a swoosh in the colour of the line across the face, a blue
  // edge. Inside: stainless steel, navy seats with red ones at the ends, red loops to hold on to.
  KJ: {
    body: 0xeceff0, mask: 0x14171b, lines: [[0x1d3f93, 0.82, 0.95], ['line', 0.99, 1.04]],
    seat: 0xc5283a, seat2: 0xc5283a, floor: 0x5d6368, wall: 0xe8ebed, ceil: 0xd3d8db, grip: 0x16191c, screens: { kind: 'low', color: 0x3d4348 }, strap: 'loop', nose: 1.35, high: 3.62,
    face: {
      skin: 0xeceff0, c: [0, 2.0], flat: 0.3, edge: 2.1, lean: 0.14, bumps: [{ z: 0, y: 0.95, w: 0.8, h: 0.3, amp: 0.15 }],
      open: { cx: 0, cy: 2.4, w: 0.7, h: 0.46, r: 0.1 },
      decals: [
        { s: 'poly', pts: [[-0.84, 2.97], [0.84, 2.97], [0.92, 2.88], [0.64, 1.86], [0.54, 1.78], [-0.54, 1.78], [-0.64, 1.86], [-0.92, 2.88]], color: 0xa9b0b5, lod: 1 }, // the silver frame of the window
        { s: 'poly', pts: [[-0.8, 2.93], [0.8, 2.93], [0.88, 2.84], [0.6, 1.87], [0.5, 1.82], [-0.5, 1.82], [-0.6, 1.87], [-0.88, 2.84]], color: 0x1f262b, kind: 'glass', off: 0.014 }, // the window: wide at the top, narrow at the bottom
        { s: 'poly', pts: [[1.27, 2.8], [1.27, 1.8], [0.66, 1.5]], color: 0x14181c, mirror: true, off: 0.01 }, // black three-cornered windows round the corners; the white posts between make a V
        { s: 'poly', pts: [[-0.46, 1.74], [-0.46, 1.36], [-0.16, 1.2], [0.12, 1.42], [-0.1, 1.62]], color: 0xffffff, tint: true, off: 0.012, lod: 1 }, // the red brush stroke, in the colour of the line: two pieces
        { s: 'poly', pts: [[-0.16, 1.2], [-0.02, 0.97], [0.32, 0.97], [0.26, 1.2], [0.12, 1.42]], color: 0xffffff, tint: true, off: 0.012, lod: 1 },
        { s: 'rrect', c: [0.92, 1.08], w: 0.3, h: 0.13, r: 0.06, color: 0x14171a, mirror: true, off: 0.01, lod: 1 }, // one black housing for two lamps on each side
        { s: 'ellipse', c: [0.8, 1.08], a: 0.075, b: 0.075, color: 0xfff1c9, lamp: true, mirror: true, off: 0.016 },
        { s: 'ellipse', c: [1.04, 1.08], a: 0.075, b: 0.075, color: 0xfff1c9, lamp: true, mirror: true, off: 0.016 },
        { s: 'rrect', c: [0, 0.68], w: 0.7, h: 0.3, r: 0.08, color: 0x101215, lod: 1 }, // the black hole for the coupler, 1.4 m wide
        { s: 'poly', pts: [[0.72, 0.52], [1.3, 0.72], [1.3, 0.6], [0.72, 0.4]], color: 0x1d3f93, mirror: true, off: 0.012, lod: 1 }, // blue only at the lowest edge
        ...numberDecals('167', [0, 3.36], 0.2, 0x1a1d20), // the number of the train, printed in black on the white above the window (the photos show no box)
        { s: 'ellipse', c: [0.96, 3.3], a: 0.052, b: 0.052, color: 0x2a1a1c, mirror: true, off: 0.01, lod: 1 }, // a small lamp in each upper corner: a dark ring...
        { s: 'ellipse', c: [0.96, 3.3], a: 0.034, b: 0.034, color: 0xd3262c, glow: 0.5, mirror: true, off: 0.014, lod: 1 }, // ...with a red lens
      ],
    },
  },
  // Ampang and Sri Petaling Lines, CRRC: white, a flat upright face with a big black window over a white panel, red sides of the face, thin
  // blue and line-coloured stripes. Inside: grey seats, white walls, yellow-green poles and rails, nothing to hang from.
  AG: {
    body: 0xe9ecee, mask: 0x15181c, lines: [[0x2e4fa3, 0.95, 1.02], ['line', 1.05, 1.12]], lineRise: 0.5,
    seat: 0x959ca1, seat2: 0x959ca1, floor: 0x3f4348, wall: 0xe9ebec, ceil: 0xe8eaeb, pole: 0xd6da3a, rail: 0xd6da3a, strap: 'none', lampZ: 0.5, nose: 1.0, high: 3.72, cab: { w: 0.9, y0: 1.95, y1: 3.05, rake: 0 }, screens: { kind: 'shield', color: 0xf2f4f5, pole: 0xe8c51a },
    face: {
      skin: 0xdde1e3, c: [0, 2.05], flat: 0.72, edge: 3.6, lean: 0.06,
      open: { cx: 0, cy: 2.69, w: 0.9, h: 0.5, r: 0.1 },
      bulges: [{ s: 'rrect', c: [0.95, 0.7], w: 0.16, h: 0.11, r: 0.04, out: 0.14, q: 5, color: 0x15181b, lod: 0 }, { s: 'rrect', c: [-0.95, 0.7], w: 0.16, h: 0.11, r: 0.04, out: 0.14, q: 5, color: 0x15181b, lod: 0 }], // two black buffers that stick out
      decals: [
        { s: 'poly', pts: [[-1.08, 2.03], [1.08, 2.03], [1.08, 3.35], [0.95, 3.5], [-0.95, 3.5], [-1.08, 3.35]], color: 0x101316 }, // black up to the roof
        { s: 'rrect', c: [0, 2.69], w: 0.95, h: 0.55, r: 0.07, color: 0x3b444b, kind: 'glass', off: 0.014, lod: 1 }, // the window
        { s: 'rrect', c: [0, 3.38], w: 0.7, h: 0.05, r: 0.025, color: 0x3d444b, off: 0.012, lod: 1 }, // a lighter band for the destination
        { s: 'rrect', c: [0, 3.38], w: 0.3, h: 0.022, r: 0.01, color: 0xffa930, glow: 0.5, off: 0.02, lod: 0 }, // the way
        { s: 'ellipse', c: [1.0, 3.38], a: 0.045, b: 0.045, color: 0xff3a44, glow: 0.8, mirror: true, off: 0.02, lod: 1 }, // a small red lamp in each upper corner
        { s: 'poly', pts: [[1.1, 3.3], [1.38, 3.3], [1.38, 1.9], [1.16, 1.9]], color: 0xd02632, mirror: true }, // the red corner: a straight upright band with a waist
        { s: 'poly', pts: [[1.16, 1.9], [1.38, 1.9], [1.38, 0.9], [1.06, 0.9], [1.1, 1.4]], color: 0xd02632, mirror: true },
        { s: 'poly', pts: [[-0.9, 3.66], [0.9, 3.66], [0.95, 3.52], [-0.95, 3.52]], color: 0xd02632, lod: 1 }, // at the top it runs on along the roof edge
        { s: 'rrect', c: [0, 1.58], w: 0.5, h: 0.06, r: 0.03, color: 0x2a4aa0, off: 0.012, lod: 0 }, // the name on the white panel
        { s: 'ellipse', c: [0.9, 1.68], a: 0.12, b: 0.12, color: 0xffffff, lamp: true, mirror: true, off: 0.016 }, // white lamp: red at the back
        { s: 'ellipse', c: [0.9, 1.36], a: 0.13, b: 0.13, color: 0xd0222c, glow: 0.7, mirror: true, off: 0.016, lod: 1 }, // red lamp
      ],
    },
  },
  // Shah Alam Line (LRT3): silver-grey, a long sleek nose with a wide black window, curved lamps at the sides, a dark blue stripe and one in the
  // colour of the line under the windows. Inside (one photo): a silver ceiling with dark louvres and a blue lit strip along both edges, thick stainless poles, clear loops on stainless
  // bars. No seat was to be seen, so they keep their blue.
  SA: {
    body: 0xb7b4ae, mask: 0x101418, lines: [[0x23418c, 1.5, 1.57], ['line', 1.6, 1.72]],
    seat: 0x3b7fae, seat2: 0x86b7d3, floor: 0x81878b, nose: 1.7, high: 3.68,
    ceil: 0xcdd2d6, wall: 0xe6e9ea, vent: true, cove: 0x2f9dff, screens: { pole: 0xd2d7db }, lampColor: 0xffffff, pole: 0xd2d7db, rail: 0xd2d7db, grip: 0xdfe8ee, strap: 'loop', every: 0.9,
    face: {
      skin: 0xb3b0aa, c: [0, 2.05], flat: 0.45, edge: 2.4, lean: 0.2,
      open: { cx: 0, cy: 2.35, w: 0.85, h: 0.5, r: 0.12 },
      bulges: [{ s: 'rrect', c: [0, 0.52], w: 1.22, h: 0.17, r: 0.1, out: 0.12, q: 4, lod: 1 }], // the lowest part sticks out like a lip
      decals: [
        { s: 'poly', pts: [[-1.02, 3.2], [1.02, 3.2], [1.1, 3.12], [1.08, 2.05], [0.68, 1.32], [-0.68, 1.32], [-1.08, 2.05], [-1.1, 3.12]], color: 0x101418 }, // the black shield: straight at the sides, narrow to the bottom
        { s: 'poly', pts: [[-0.96, 2.96], [0.96, 2.96], [1, 2.1], [0.62, 1.62], [-0.62, 1.62], [-1, 2.1]], color: 0x232a31, kind: 'glass', off: 0.014, lod: 1 }, // the window
        { s: 'rrect', c: [0, 3.07], w: 0.625, h: 0.05, r: 0.03, color: 0xff7a2d, glow: 0.45, off: 0.02, lod: 1 }, // the display, 1.25 m wide
        { s: 'rrect', c: [0.82, 3.07], w: 0.07, h: 0.05, r: 0.02, color: 0xff9d24, glow: 0.7, mirror: true, off: 0.02, lod: 1 }, // small orange lamps in the upper corners
        { s: 'poly', pts: [[1.12, 2.03], [1.22, 1.97], [0.9, 1.38], [0.79, 1.44]], color: 0xffe9b8, lamp: true, mirror: true, off: 0.016 }, // lamps along the slanted lower edges, outside the black
        { s: 'rrect', c: [0, 1.17], w: 0.42, h: 0.05, r: 0.025, color: 0x2a4aa0, off: 0.012, lod: 0 }, // the name
      ],
    },
  },
  // Kajang Line, Siemens Inspiro: silver-white with a thin red stripe and one in the colour of the line, dark doors, small windows, a boxy face
  // with a big black window. Inside: blue seats and doors, yellow poles at the doors, a blue pole that splits in two, blue loops to hold on to.
  KG: {
    body: 0xe1e4e6, mask: 0x14181b, door: 0x2b3136, doorGlass: 0.07, windows: 'round', pitch: 1.5, lines: [[0xd3242f, 1.16, 1.2], ['line', 1.23, 1.3]],
    seat: 0x2b86c5, seat2: 0x2b86c5, floor: 0x83888c, floorBand: 0x3a3e43, wall: 0xe8ebec, ceil: 0xdde2e5, doorIn: 0x1f66b5, pole: 0xe5b523,
    grip: 0x2b7fd0, strap: 'loop', every: 0.75, yPoles: 0x2d84d4, vent: true, lampZ: 0.8, nose: 1.5, high: 3.82, screens: { pole: 0xe5b523 },
    face: {
      skin: 0xdfe2e4, c: [0, 2.05], flat: 0.62, edge: 3.4, lean: 0.2,
      open: { cx: 0, cy: 2.6, w: 0.85, h: 0.48, r: 0.15 },
      bulges: [{ s: 'taper', rows: [[1.25, 0.5], [1.12, 0.66], [0.9, 0.7], [0.62, 0.6], [0.55, 0.45]], c: [0, 0.9], out: 0.14, q: 4, lod: 1 }], // the white chin that sticks out
      decals: [
        { s: 'poly', pts: [[-0.76, 3.7], [0.76, 3.7], [0.88, 2.9], [1, 1.9], [0.72, 1.27], [-0.72, 1.27], [-1, 1.9], [-0.88, 2.9]], color: 0x0f1215 }, // the black shield: flat faces, clear edges, up to the roof
        { s: 'poly', pts: [[-0.72, 3.62], [0.72, 3.62], [0.8, 3.14], [-0.8, 3.14]], color: 0x333a40, off: 0.011, lod: 1 }, // dark grey above the window
        { s: 'poly', pts: [[-0.8, 3.08], [0.8, 3.08], [0.92, 2.14], [-0.92, 2.14]], color: 0x2a3138, kind: 'glass', off: 0.014 }, // the window
        { s: 'poly', pts: [[0.98, 1.95], [0.88, 1.95], [0.7, 1.38], [0.76, 1.38]], color: 0xffffff, lamp: true, mirror: true, off: 0.016 }, // slanted bars of light inside the lower edges of the shield
        { s: 'rrect', c: [0, 1.45], w: 0.2, h: 0.05, r: 0.03, color: 0xff9d24, glow: 0.5, off: 0.014, lod: 0 }, // the number of the train
        { s: 'poly', pts: [[0.62, 1.2], [1.52, 1.2], [1.5, 0.6], [0.72, 0.6]], color: 0x6f7682, mirror: true, off: 0.01, lod: 1 }, // blue-grey cheeks round both corners
        { s: 'rrect', c: [0, 0.5], w: 1.25, h: 0.1, r: 0.06, color: 0x2b2f33, lod: 0 }, // the dark skirt
        { s: 'rrect', c: [1.43, 2.3], w: 0.07, h: 0.45, r: 0.04, color: 0x14181b, mirror: true, lod: 1 }, // the narrow window by the face
      ],
    },
  },
  // Putrajaya Line, Hyundai Rotem: a red face with a black shield, yellow doors, a red band over the windows, blue and yellow inside.
  PY: {
    body: 0xe4e7e8, mask: 0x101317, band: 0xc8102e, door: 'line', doorFrame: 'door', doorGlass: 0.19, stripe: false, windows: 'round',
    cab: { w: 0.36, y0: 2.1, y1: 2.8, rake: 0.2 },
    seat: 0x2457c5, seat2: 0xf2b21d, pattern: [0x1f4fb8, 0x62b0ef, 0x62b0ef, 0x1f4fb8], bays: 0xf2b21d, floor: 0x8e9398, floorBand: 0x294ba3,
    screens: { glass: 0xcfe3ec, pole: 0xf2b705 },
    wall: 0xe9ebec, ceil: 0xdbe2e6, doorIn: 0x1f46a8, pole: 0xf2b705, poles: 2, grip: 0x2b4fc0, nose: 1.5, high: 3.82, strap: 'ring',
    // The face, from a photo (measured by eye, about 10 cm): a black shield that starts on the roof and narrows to a round point; slanted black
    // lamps in the red beside it, the white light in the upper end; a red bill that stands out in front; white at the lower corners with the number.
    face: {
      skin: 0xcc1a2d, c: [0, 2.0], flat: 0.35, edge: 2.2, lean: 0.45,
      bulges: [{ s: 'taper', rows: [[1.2, 0.45], [1.14, 0.68], [0.98, 0.84], [0.75, 0.93], [0.5, 0.96]], c: [0, 0.83], out: 0.25, q: 3 }],
      open: { cx: 0, cy: 2.62, w: 0.85, h: 0.4, r: 0.15 },
      decals: [
        { s: 'taper', rows: [[3.95, 1.2], [3.3, 1.175], [2.4, 1.05], [1.85, 0.75], [1.6, 0.46], [1.47, 0.27], [1.39, 0.12], [1.35, 0]], smooth: 1, color: 0x0b0d10 }, // the black shield
        { s: 'rrect', c: [0, 2.62], w: 0.88, h: 0.42, r: 0.15, color: 0x4a545e, kind: 'glass', off: 0.014 }, // the window
        { s: 'rrect', c: [-0.25, 3.31], w: 0.34, h: 0.04, r: 0.02, color: 0xffd03a, glow: 0.5, off: 0.02, lod: 0 }, // the board with the destination: yellow
        { s: 'rrect', c: [0.3, 3.25], w: 0.28, h: 0.035, r: 0.02, color: 0x5fe08a, glow: 0.5, off: 0.02, lod: 0 }, // and green
        { s: 'ellipse', c: [1.03, 1.7], a: 0.375, b: 0.14, ang: 1.0, color: 0x0b0d10, mirror: true, off: 0.012, lod: 1 }, // the lamps: slanted black almonds
        { s: 'ellipse', c: [1.17, 1.93], a: 0.11, b: 0.07, ang: 1.0, color: 0xffffff, lamp: true, mirror: true, off: 0.02 }, // with the light in the upper end
        { s: 'poly', pts: [[1.52, 1.3], [1.36, 1.3], [0.94, 0.72], [1.08, 0.5]], color: 0xeceff1, mirror: true, lod: 1 }, // the white corners
        { s: 'poly', pts: [[-1.7, 0.3], [1.7, 0.3], [1.7, 0.5], [-1.7, 0.5]], color: 0x2d3135, lod: 1 }, // dark under the bill
        { s: 'rrect', c: [1.28, 1.42], w: 0.1, h: 0.035, r: 0.01, color: 0xf4f6f7, mirror: true, lod: 0 }, // the number of the train
        { s: 'ellipse', c: [0, 1.6], a: 0.17, b: 0.065, color: 0xf2f4f5, off: 0.014, lod: 0 }, // the sign of the line
      ],
    },
  },
  // KLIA Transit, Siemens Desiro: white with tall narrow dark windows, a long wedge nose with a black visor that leans back, a stripe in the colour
  // of the line at the bottom. Inside: purple seats, pale green walls, warm lamps, stainless poles. (The real seats stand in rows that face the
  // front; here they keep the places of the benches.) The newer kind with the oval black face is LOOKS.KTE, below.
  KT: {
    body: 0xe9ebed, mask: 0x14171b, paneW: 0.78, lines: [['line', 1.0, 1.08]], roofLine: { color: 0x8d3b94, from: 3.17, to: 3.47 },
    seat: 0x7a2c8a, seat2: 0x7a2c8a, floor: 0x9a9fa2, wall: 0xc9d5c7, ceil: 0xe9e4d3, lampZ: 0.62, lampW: 0.2, lampColor: 0xffe7a8, strap: 'none', screens: { glass: 0xa6d3b4, pole: 0xd2d7db }, tall: 0xcfd2d6,
    nose: 2.6, high: 3.86,
    face: {
      skin: 0xe9ebed, c: [0, 1.3], flat: 0.3, edge: 1.3, lean: 0.6, bumps: [{ z: 0, y: 0.8, w: 0.9, h: 0.5, amp: 0.3 }],
      open: { cx: 0, cy: 2.78, w: 0.85, h: 0.5, r: 0.15 },
      decals: [
        { s: 'poly', pts: [[-1.07, 3.47], [1.07, 3.47], [0.78, 1.44], [-0.78, 1.44]], color: 0x8d3b94 }, // the purple stripe round the visor
        { s: 'poly', pts: [[1.0, 3.47], [1.211, 3.47], [1.308, 3.17], [1.0, 3.17]], color: 0x8d3b94, mirror: true }, // ...and on, over the shoulder of the nose, into the stripe along the roof edge (roofLine)
        { s: 'poly', pts: [[-1, 3.4], [1, 3.4], [0.72, 1.5], [-0.72, 1.5]], color: 0x0c0e11, off: 0.011 }, // the black visor: narrower at the bottom, white cheeks of 0.4 m
        { s: 'poly', pts: [[-0.93, 3.3], [0.93, 3.3], [0.8, 2.25], [-0.8, 2.25]], color: 0x4c565f, kind: 'glass', off: 0.014, lod: 1 }, // the glass
        { s: 'rrect', c: [0, 2.05], w: 0.42, h: 0.035, r: 0.015, color: 0xff9d24, glow: 0.5, off: 0.016, lod: 0 }, // orange text
        { s: 'ellipse', c: [0.44, 1.72], a: 0.05, b: 0.05, color: 0xffffff, lamp: true, mirror: true, off: 0.016 }, // lamps in pairs
        { s: 'ellipse', c: [0.56, 1.72], a: 0.05, b: 0.05, color: 0xffffff, lamp: true, mirror: true, off: 0.016 },
        { s: 'rrect', c: [0, 0.78], w: 0.45, h: 0.28, r: 0.1, color: 0x131518, lod: 1 }, // the hole for the coupler, only 0.9 m wide
      ],
    },
  },
  // KL Monorail, Scomi SUTRA, on its beam: the body reaches down on both sides of it and hides the wheels. White, red end cars, big red wedges
  // at the joints, a thin blue stripe over the windows, a short round nose with a wide black window in a blue frame. Inside: white moulded walls,
  // green seats with red ones at the ends, stainless poles, green hangers to hold on to.
  MR: {
    body: 0xf2f3f2, endBody: 0xd3262c, cabWhite: 1, skirtWave: true, wedge: { color: 0xd3262c, len: 2.4 }, roofStripes: { color: 0xd3262c, len: 4, z: [[0, 0.3], [0.42, 0.72]] }, mask: 0x171c1a, lines: [[0x2d50a8, 2.78, 2.86]], windows: 'round', pitch: 1.5,
    seat: 0x69c24a, seat2: 0x69c24a, ends: 0xd0302f, floor: 0x50565b, wall: 0xf1f2f0, ceil: 0xf0f1f0, grip: 0x7fcf5a, strap: 'loop', nose: 1.15, high: 3.62, low: -1.05,
    face: {
      skin: 0xf2f3f2, c: [0, 1.5], flat: 0.2, edge: 1.3, lean: 0.4,
      open: { cx: 0, cy: 2.64, w: 1.1, h: 0.5, r: 0.2 },
      decals: [
        { s: 'rrect', c: [0, 2.68], w: 1.3, h: 0.625, r: 0.3, color: 0x1b2126, kind: 'glass' }, // the window, 2.6 x 1.25 m, almost as wide as the car
        { s: 'rrect', c: [0, 2.02], w: 1.22, h: 0.016, r: 0.008, color: 0x2d50a8, off: 0.012, lod: 1 }, // only a thin blue line under it
        { s: 'ellipse', c: [1.12, 1.5], a: 0.23, b: 0.08, ang: 0.45, color: 0x15181b, mirror: true, off: 0.01 }, // slanted black almonds at the outer corners of the white chin
        { s: 'ellipse', c: [1.12, 1.5], a: 0.15, b: 0.04, ang: 0.45, color: 0xffffff, lamp: true, mirror: true, off: 0.016 }, // and the lamps in them: at every distance, or the train comes out of the dark without light
        { s: 'poly', pts: [[-0.75, 1.22], [0.75, 1.22], [0.7, 0.8], [-0.7, 0.8]], color: 0x15181b, off: 0.01 }, // under the chin: a black opening 1.5 m wide with the coupler
        { s: 'poly', pts: [[-0.54, 0.8], [0.54, 0.8], [0.54, -1.2], [-0.54, -1.2]], color: 0x15181b, lod: 1 }, // the beam goes through: white legs stand on both sides
        { s: 'rrect', c: [0, 3.02], w: 0.2, h: 0.04, r: 0.02, color: 0xf3f5f6, off: 0.02, lod: 0 }, // the number of the train, white above the window
        { s: 'rrect', c: [0, 1.74], w: 0.4, h: 0.045, r: 0.02, color: 0x2d50a8, off: 0.014, lod: 0 }, // the name, on the white chin between the lamps
        { s: 'poly', pts: [[-0.3, 3.62], [0.3, 3.62], [0.3, 3.3], [-0.3, 3.3]], color: 0xd3262c, off: 0.01, lod: 1 }, // three red stripes over the roof from the window backwards: the middle one is 0.6 m wide
        { s: 'poly', pts: [[0.42, 3.6], [0.72, 3.6], [0.72, 3.26], [0.42, 3.24]], color: 0xd3262c, mirror: true, off: 0.01, lod: 1 },
      ],
    },
  },
};
export const familyOf = (id) => ({ KJ: 'KJ', AG: 'AG', SP: 'AG', SA: 'SA', KG: 'KG', PY: 'PY', KT: 'KT', MR: 'MR' })[id];

// The newer kind of the two lines that have two. It is the first kind with another face, so doors, seats, straps and the
// length of the nose are the same: whoever rides or walks in it does not have to know which kind it is (travel.js, crowd.js).

// Kelana Jaya, Innovia Metro 300 ("the one with the blue wedges"): a flatter front, blue wedges round the window.
LOOKS.KJ300 = {
  ...LOOKS.KJ,
  face: {
    skin: 0xeceff0, c: [0, 2.0], flat: 0.7, edge: 3.6, lean: 0.07,
    open: { cx: 0, cy: 2.45, w: 0.72, h: 0.55, r: 0.1 },
    decals: [
      { s: 'rrect', c: [0, 2.48], w: 0.86, h: 0.68, r: 0.14, color: 0x14181c }, // the black field, upright and wide
      { s: 'rrect', c: [0, 2.45], w: 0.76, h: 0.58, r: 0.11, color: 0x1f262b, kind: 'glass', off: 0.014, lod: 1 }, // the window: far away the black field says it
      { s: 'poly', pts: [[0.9, 3.16], [1.04, 3.16], [1.4, 1.2], [0.96, 1.2]], color: 0x1d3f93, mirror: true, off: 0.012 }, // the blue wedges: thin at the top, wide at the bottom
      { s: 'poly', pts: [[-0.86, 1.66], [0.86, 1.66], [0.86, 1.56], [-0.86, 1.56]], color: 0xffffff, tint: true, off: 0.012, lod: 1 }, // a thin line in the colour of the line
      { s: 'rrect', c: [0.7, 1.08], w: 0.26, h: 0.12, r: 0.05, color: 0x14171a, mirror: true, off: 0.01, lod: 1 }, // one black housing for two lamps on each side
      { s: 'ellipse', c: [0.6, 1.08], a: 0.07, b: 0.07, color: 0xfff1c9, lamp: true, mirror: true, off: 0.016 },
      { s: 'ellipse', c: [0.8, 1.08], a: 0.07, b: 0.07, color: 0xfff1c9, lamp: true, mirror: true, off: 0.016 },
      { s: 'rrect', c: [0, 0.68], w: 0.7, h: 0.3, r: 0.08, color: 0x101215, lod: 1 }, // the black hole for the coupler
      { s: 'poly', pts: [[0.72, 0.52], [1.3, 0.72], [1.3, 0.6], [0.72, 0.4]], color: 0x1d3f93, mirror: true, off: 0.012, lod: 1 }, // blue at the lowest edge
      ...numberDecals('285', [0, 3.38], 0.18, 0x1a1d20),
      { s: 'ellipse', c: [0.8, 3.32], a: 0.052, b: 0.052, color: 0x2a1a1c, mirror: true, off: 0.01, lod: 1 }, // the small red lamps
      { s: 'ellipse', c: [0.8, 3.32], a: 0.034, b: 0.034, color: 0xd3262c, glow: 0.5, mirror: true, off: 0.014, lod: 1 },
    ],
  },
};

// KLIA Transit, CRRC Equator: the same white train with an oval black face and a purple line round it, which goes on over
// the shoulder into the stripe along the roof edge.
LOOKS.KTE = {
  ...LOOKS.KT,
  face: {
    skin: 0xe9ebed, c: [0, 1.3], flat: 0.15, edge: 1.7, lean: 0.55,
    open: { cx: 0, cy: 2.75, w: 0.7, h: 0.4, r: 0.2 },
    decals: [
      { s: 'ellipse', c: [0, 2.4], a: 1.1, b: 1.16, color: 0x8d3b94 }, // the purple line round the face
      { s: 'poly', pts: [[0.55, 3.47], [1.211, 3.47], [1.308, 3.17], [0.8, 3.17]], color: 0x8d3b94, mirror: true }, // ...and on into the stripe along the roof edge (roofLine)
      { s: 'ellipse', c: [0, 2.4], a: 1.02, b: 1.08, color: 0x0c0e11, off: 0.011 }, // the oval black face
      { s: 'ellipse', c: [0, 2.75], a: 0.78, b: 0.52, color: 0x4c565f, kind: 'glass', off: 0.014, lod: 1 }, // the glass
      { s: 'rrect', c: [0, 2.05], w: 0.36, h: 0.035, r: 0.015, color: 0xff9d24, glow: 0.5, off: 0.016, lod: 0 }, // orange text
      { s: 'ellipse', c: [0.55, 1.72], a: 0.13, b: 0.055, ang: 0.35, color: 0xffffff, lamp: true, mirror: true, off: 0.016 }, // one slanted lamp on each side
      { s: 'rrect', c: [0, 0.78], w: 0.45, h: 0.24, r: 0.1, color: 0x131518, lod: 1 }, // the hole for the coupler
    ],
  },
};

// Lines with two kinds of trains: every second train of such a line is of the newer one. k: the train of its line, which it
// stays for its whole trip and back (network.train()).
export const SECOND = { KJ: 'KJ300', KT: 'KTE' };
export const kindsOf = (family) => (SECOND[family] ? [family, SECOND[family]] : [family]);
export const kindOf = (family, k) => (k % 2 ? SECOND[family] ?? family : family);

const OUTSIDE = { night: 0.12 };
const INSIDE = { lit: 0.52 };

// A ceiling looks down at the warm ground, and the lamps are warm too: by day a pale ceiling turns beige (measured in the studio: it shows
// 0.90 of its red, 0.85 of its green and 0.78 of its blue). So `ceil` is the colour one wants to see, and the paint is a little cooler.
// The blue cannot go above 255, so the colour one sees can be at most 199 in its strongest part: a pale grey, never white.
const CAST = [0.9, 0.854, 0.78];
const SEEN_MOST = 199;
function ceilPaint(hex) {
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], k = Math.min(1, SEEN_MOST / Math.max(...c));
  return c.reduce((all, v, i) => (all << 8) | Math.min(255, Math.round(v * k / CAST[i])), 0);
}

// The outline of the body from the floor to the middle of the roof, for the right side.
export const outline = (W, H, low = 0.34) => [[W * 0.93, low], [W, 0.78], [W, SILL], [W * 0.985, TOPW], [W * 0.95, HEAD + 0.08], [W * 0.82, H - 0.24], [W * 0.5, H - 0.06], [0, H]];

// The poles beside a doorway: from its middle along the car, and from the side of the car inwards.
const BESIDE = DOOR + 0.08, INWARD = 0.6;
// Where the straps hang along the rail of a car whose sides reach from x0 to x1.
const straps = (look, x0, x1) => (look.strap === 'none' ? [] : Array.from({ length: Math.max(0, Math.ceil((x1 - x0 - 1.4) / (look.every ?? 0.55))) }, (_, i) => x0 + 0.9 + i * (look.every ?? 0.55)));

// A strap that hangs from the rail, with a handle at its end. Most are three bars; look.strap 'ring' is a flat triangle and 'loop' a flat
// rounded loop, a quarter of the pieces.
function strap(b, look, x, z) {
  if (!look.strap) {
    b.use(0x33383d, KIND.cloth, INSIDE).box(x - 0.011, x + 0.011, 2.775, 2.93, z - 0.002, z + 0.002, 'xXzZ');
    b.use(look.grip ?? 0xd9a92c, KIND.paint, INSIDE);
    for (const k of [-1, 1]) b.beam([x + k * 0.006, 2.782, z], [x + k * 0.05, 2.7, z], 0.011);
    b.beam([x - 0.054, 2.7, z], [x + 0.054, 2.7, z], 0.013);
    return;
  }
  b.use(look.grip, KIND.paint, INSIDE);
  const both = (q) => { b.face(q); b.face([...q].reverse()); };
  const ring = (out, inn) => { for (let i = 0; i < out.length; i++) { const j = (i + 1) % out.length; both([out[i], out[j], inn[j], inn[i]].map(([px, py]) => [px, py, z])); } };
  if (look.strap === 'ring') {
    both([[x - 0.011, 2.782, z], [x + 0.011, 2.782, z], [x + 0.011, 2.93, z], [x - 0.011, 2.93, z]]);
    const out = [[x, 2.785], [x - 0.058, 2.69], [x + 0.058, 2.69]], cy = 2.721;
    ring(out, out.map(([px, py]) => [x + (px - x) * 0.5, cy + (py - cy) * 0.5]));
  } else {
    both([[x - 0.011, 2.8, z], [x + 0.011, 2.8, z], [x + 0.011, 2.93, z], [x - 0.011, 2.93, z]]);
    ring([[x - 0.052, 2.655], [x + 0.052, 2.655], [x + 0.052, 2.8], [x - 0.052, 2.8]], [[x - 0.034, 2.673], [x + 0.034, 2.673], [x + 0.034, 2.782], [x - 0.034, 2.782]]);
  }
}

// plain: without straps to hold on to and with benches in place of single seats. far: only what can be seen
// from far away, with painted windows.
export function buildCar({ len, width, doors: n, look, end, plain = false, far = false }) {
  const b = new Build(), g = new Build();
  const W = width / 2, H = look.high, X = len / 2 - 0.16, iw = W - 0.13; // iw: the wall inside
  const low = look.low ?? 0.34; // lower edge of the body
  const line = outline(W, H, look.low);
  const nose = end ? look.nose : 0;
  const skin = end && look.endBody !== undefined ? look.endBody : look.body; // the colour of the sides: the end cars may differ
  const x1 = X - nose + (end ? 0.16 : 0), x0 = -X;
  // The panel next to the nose is white where look.cabWhite (a length in metres) says so: the red of the end car begins behind the cab door.
  const cabWhite = end && look.cabWhite ? look.cabWhite : 0, paintOf = (xb) => (cabWhite && xb > x1 - 0.01 ? look.body : skin);
  const detail = far ? 'far' : plain ? 'plain' : 'near';
  b.more = g.more = [0, 0, 0, 0];
  const doorXs = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * (len / n));
  // Side by side: s is 1 for the right side, -1 for the left. Points are [x, y, z].
  const side = (s, pts) => b.face(s > 0 ? pts : [...pts].reverse());
  const onWall = (y) => { // how far out the wall is at a height
    for (let i = 1; i < line.length; i++) if (y <= line[i][1] + 1e-6) { const [za, ya] = line[i - 1], [zb, yb] = line[i]; return za + ((zb - za) * (y - ya)) / (yb - ya || 1); }
    return 0;
  };
  const wall = (s, xa, xb, ya, yb, out = 0) => side(s, [[xa, ya, s * (onWall(ya) + out)], [xb, ya, s * (onWall(ya) + out)], [xb, yb, s * (onWall(yb) + out)], [xa, yb, s * (onWall(yb) + out)]]);
  const inner = (s, p, q, ya, yb, za = iw, zb = iw) => side(-s, [[p, ya, s * za], [q, ya, s * za], [q, yb, s * zb], [p, yb, s * zb]]);
  const tinted = () => b.use(0xffffff, KIND.paint, { tint: 1, night: 0.12 }); // in the colour of the line
  const paintDoor = () => (look.door === 'line' ? tinted() : b.use(look.door ?? skin, KIND.paint, OUTSIDE));
  // The lines along the sides. On the panel next to the nose of an end car they may start low and climb in an S towards the rear (look.lineRise: how low).
  const stripe = (s, xa, xb, out) => {
    const rise = end && !far && look.lineRise && xb > x1 - 0.01 ? look.lineRise : 0;
    const one = (c, y0, y1) => {
      if (c === 'line') tinted(); else b.use(c, KIND.paint, OUTSIDE);
      if (!rise) return wall(s, xa, xb, y0, y1, out);
      const n = plain ? 4 : 8, z = (y) => s * (onWall(y) + out), drop = (x) => { const t = (x - xa) / (xb - xa); return rise * t * t * (3 - 2 * t); };
      for (let i = 0; i < n; i++) {
        const p = xa + ((xb - xa) * i) / n, q = xa + ((xb - xa) * (i + 1)) / n, [dp, dq] = [drop(p), drop(q)];
        side(s, [[p, y0 - dp, z(y0 - dp)], [q, y0 - dq, z(y0 - dq)], [q, y1 - dq, z(y1 - dq)], [p, y1 - dp, z(y1 - dp)]]);
      }
    };
    if (look.lines) for (const [c, y0, y1] of look.lines) one(c, y0, y1);
    else if (look.stripe !== false) { tinted(); wall(s, xa, xb, 1.28, 1.52, out); }
  };
  const round = look.windows === 'round' && !plain && !far, steps = 3;

  // Windows as a black band with panes in it.
  const band = (s, xa, xb) => {
    const m = Math.max(1, Math.round((xb - xa - 0.3) / (look.paneW ?? 1.9)));
    const pane = (xb - xa - 0.24 - (m - 1) * 0.16) / m;
    let x = xa;
    b.use(look.mask, KIND.glass, OUTSIDE);
    const list = [];
    for (let k = 0; k < m; k++) {
      const p0 = xa + 0.12 + k * (pane + 0.16);
      if (pane < 0.35) continue;
      list.push([p0, p0 + pane]);
    }
    for (const [p0, p1] of list) {
      wall(s, x, p0, SILL, TOPW);
      wall(s, p0, p1, SILL, SILL + 0.07);
      wall(s, p0, p1, TOPW - 0.08, TOPW);
      x = p1;
    }
    wall(s, x, xb, SILL, TOPW);
    b.use(look.wall ?? 0xd4d8da, KIND.plain, INSIDE);
    x = xa;
    for (const [p0, p1] of list) {
      inner(s, x, p0, SILL + 0.05, TOPW - 0.06);
      x = p1;
      g.use(0x9ab4ba, KIND.glass, { glow: 0.02 });
      const zo = onWall(2.2) - 0.03;
      g.face([[p0, SILL + 0.07, s * zo], [p1, SILL + 0.07, s * zo], [p1, TOPW - 0.08, s * zo], [p0, TOPW - 0.08, s * zo]]);
    }
    inner(s, x, xb, SILL + 0.05, TOPW - 0.06);
  };

  // Windows with round corners in a plain panel: a frame, and glass in it.
  const windows = (s, xa, xb) => {
    const m = Math.max(1, Math.round((xb - xa - 0.3) / (look.pitch ?? 2.1))), pitch = (xb - xa) / m, cy = (SILL + TOPW) / 2;
    const out = (pts) => side(s, pts.map(([x, y]) => [x, y, s * (onWall(y) - 0.012)]));
    const panel = (pts) => side(s, pts.map(([x, y]) => [x, y, s * onWall(y)]));
    const behind = (pts) => side(-s, pts.map(([x, y]) => [x, y, s * iw]));
    for (let k = 0; k < m; k++) {
      const c0 = xa + k * pitch, c1 = c0 + pitch, cx = (c0 + c1) / 2, w = pitch / 2 - 0.17, h = (TOPW - SILL) / 2 - 0.07, t = 0.05;
      if (w < 0.3) { b.use(paintOf(c1), KIND.paint, OUTSIDE); wall(s, c0, c1, SILL, TOPW); b.use(look.wall ?? 0xd4d8da, KIND.plain, INSIDE); inner(s, c0, c1, SILL + 0.05, TOPW - 0.06); continue; }
      b.use(paintOf(c1), KIND.paint, OUTSIDE);
      wallWithHole(panel, c0, c1, SILL, TOPW, { cx, cy, w, h, r: 0.2 }, steps);
      const a = rrect(w, h, 0.2, steps), c = rrect(w - t, h - t, 0.2 - t, steps);
      b.use(look.mask, KIND.glass, OUTSIDE);
      for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; out([[cx + a[i][0], cy + a[i][1]], [cx + a[j][0], cy + a[j][1]], [cx + c[j][0], cy + c[j][1]], [cx + c[i][0], cy + c[i][1]]]); }
      b.use(look.wall ?? 0xd4d8da, KIND.plain, INSIDE);
      wallWithHole(behind, c0, c1, SILL + 0.05, TOPW - 0.06, { cx, cy, w: w - t, h: h - t, r: 0.2 - t }, steps);
      g.use(0x9ab4ba, KIND.glass, { glow: 0.02 });
      const zo = onWall(2.2) - 0.03;
      g.face(c.map(([x, y]) => [cx + x, cy + y, s * zo]));
    }
  };

  for (const s of [-1, 1]) {
    if (end && look.skirtWave && !far) {
      // A white skirt under the red: the red reaches far down at the cab end and rises in a long curve towards the joint.
      b.use(look.body, KIND.paint, OUTSIDE);
      wall(s, x0, x1, low, 0.78);
      b.use(skin, KIND.paint, OUTSIDE);
      const xr = x1 - cabWhite, n = plain ? 5 : 10, dip = low + 0.45, bottom = (t) => dip + (0.78 - dip) * t * t * (3 - 2 * t); // t: 0 at the cab end, 1 at the joint
      const z = (y) => s * (onWall(y) + 0.006); // 6 mm out of the white wall
      for (let i = 0; i < n; i++) {
        const xa = x0 + ((xr - x0) * i) / n, xb = x0 + ((xr - x0) * (i + 1)) / n, ya = bottom(1 - i / n), yb = bottom(1 - (i + 1) / n);
        side(s, [[xa, ya, z(ya)], [xb, yb, z(yb)], [xb, 0.78, z(0.78)], [xa, 0.78, z(0.78)]]);
      }
    } else {
      b.use(look.low ? skin : 0x3d4247, KIND.paint, OUTSIDE);
      wall(s, x0, x1, low, 0.78);
    }
    if (far) {
      b.use(skin, KIND.paint, OUTSIDE);
      wall(s, x0, x1, 0.78, SILL);
      b.more = [0, 0, 0, 1]; // windows that shine at night
      b.use(0x14181c, KIND.glass, OUTSIDE);
      wall(s, x0, x1, SILL, TOPW);
      b.more = [0, 0, 0, 0];
      b.use(look.band ?? look.body, KIND.paint, OUTSIDE);
      wall(s, x0, x1, TOPW, HEAD + 0.08);
      stripe(s, x0, x1, 0.012);
      if (look.door) for (const d of doorXs) { paintDoor(); wall(s, d - DOOR, d + DOOR, DECK - 0.04, HEAD, 0.02); }
    } else {
      // Panels between the doors
      const cuts = [x0, ...doorXs.flatMap((d) => [d - DOOR, d + DOOR]), x1];
      for (let i = 0; i < cuts.length; i += 2) {
        const [xa, xb] = [cuts[i], cuts[i + 1]];
        if (xb - xa < 0.05) continue;
        b.use(paintOf(xb), KIND.paint, OUTSIDE);
        wall(s, xa, xb, 0.78, SILL);
        b.use(look.band ?? look.body, KIND.paint, OUTSIDE);
        wall(s, xa, xb, TOPW, HEAD + 0.08);
        stripe(s, xa, xb, 0.006);
        // Inside of the wall, below and above the windows
        b.use(look.wall ?? 0xd4d8da, KIND.plain, INSIDE);
        inner(s, xa, xb, DECK, SILL + 0.05);
        inner(s, xa, xb, TOPW - 0.06, 2.86);
        (round ? windows : band)(s, xa, xb);
        b.use(ceilPaint(look.ceil ?? 0xeef0f0), KIND.paint, { lit: look.ceilLit ?? 0.9 });
        inner(s, xa, xb, 2.86, CEIL, iw, iw - 0.34);
        // Door posts
        b.use(0xb9bfc3, KIND.plain, INSIDE);
        for (const [q, k] of [[xa, -1], [xb, 1]]) {
          if (Math.abs(q - x0) < 0.01 || Math.abs(q - x1) < 0.01) continue;
          const f = [[q, DECK, s * iw], [q, DECK, s * W], [q, HEAD, s * onWall(HEAD)], [q, HEAD, s * iw]];
          b.face((k > 0) === (s > 0) ? f.reverse() : f);
        }
        (plain ? bench : seats)(b, look, xa, xb, s, iw, xa > x0 + 0.01, xb < x1 - 0.01, g);
      }
      for (const d of doorXs) {
        // Above and below the doorway
        b.use(skin, KIND.paint, OUTSIDE);
        wall(s, d - DOOR, d + DOOR, 0.78, DECK - 0.02);
        b.use(look.band ?? look.body, KIND.paint, OUTSIDE);
        wall(s, d - DOOR, d + DOOR, HEAD, HEAD + 0.08);
        b.use(0xc9ced1, KIND.steel, INSIDE).face([[d - DOOR, DECK, s * (W - 0.14)], [d + DOOR, DECK, s * (W - 0.14)], [d + DOOR, DECK, s * W], [d - DOOR, DECK, s * W]].reverse().slice(0, 4));
        b.use(look.wall ?? 0xe3e6e6, KIND.plain, INSIDE);
        side(-s, [[d - DOOR, HEAD - 0.1, s * iw], [d + DOOR, HEAD - 0.1, s * iw], [d + DOOR, CEIL, s * (iw - 0.34)], [d - DOOR, CEIL, s * (iw - 0.34)]]);
        // A line map above the door
        b.use(0xffffff, KIND.paint, { tint: 1, lit: 0.6 });
        side(-s, [[d - 0.6, HEAD + 0.02, s * (iw - 0.155)], [d + 0.6, HEAD + 0.02, s * (iw - 0.155)], [d + 0.6, HEAD + 0.07, s * (iw - 0.22)], [d - 0.6, HEAD + 0.07, s * (iw - 0.22)]]);
        // Two leaves that slide apart, in front of the wall
        for (const k of [-1, 1]) {
          b.more = g.more = [k * 0.68, s, 0, 0];
          const a = k < 0 ? d - DOOR : d + 0.004, c = k < 0 ? d - 0.004 : d + DOOR;
          const o = 0.02, m = look.doorGlass ?? 0.1;
          paintDoor();
          if (plain) { // from afar a leaf is a plate with a dark window
            wall(s, a, c, DECK - 0.05, HEAD, o);
            if (look.door !== 'line') stripe(s, a, c, o + 0.006);
            b.use(look.mask, KIND.glass, OUTSIDE);
            wall(s, a + m, c - m, SILL + 0.02, TOPW, o + 0.004);
            b.use(look.doorIn ?? 0xc2c8cb, look.doorIn ? KIND.paint : KIND.steel, INSIDE);
            side(-s, [[a, DECK, s * (W - 0.05)], [c, DECK, s * (W - 0.05)], [c, HEAD, s * (W - 0.06)], [a, HEAD, s * (W - 0.06)]]);
            continue;
          }
          wall(s, a, c, DECK - 0.05, SILL - 0.05, o);
          if (look.door !== 'line') stripe(s, a, c, o + 0.006);
          if (look.doorFrame === 'door') paintDoor();
          else b.use(look.mask, KIND.glass, OUTSIDE);
          wall(s, a, a + m, SILL - 0.05, HEAD, o);
          wall(s, c - m, c, SILL - 0.05, HEAD, o);
          wall(s, a + m, c - m, TOPW, HEAD, o);
          wall(s, a + m, c - m, SILL - 0.05, SILL + 0.02, o);
          b.use(look.doorIn ?? 0xc2c8cb, look.doorIn ? KIND.paint : KIND.steel, INSIDE);
          const back = (p, q, ya, yb) => side(-s, [[p, ya, s * (W - 0.05)], [q, ya, s * (W - 0.05)], [q, yb, s * (W - 0.06)], [p, yb, s * (W - 0.06)]]);
          back(a, c, DECK, SILL + 0.02);
          back(a, c, TOPW, HEAD);
          back(a, a + m, SILL + 0.02, TOPW);
          back(c - m, c, SILL + 0.02, TOPW);
          const zo = onWall(2.2);
          g.use(0x9ab4ba, KIND.glass, { glow: 0.02 }).face([[a + m, SILL + 0.02, s * zo], [c - m, SILL + 0.02, s * zo], [c - m, TOPW, s * zo], [a + m, TOPW, s * zo]]);
        }
        b.more = g.more = [0, 0, 0, 0];
        // Poles beside the doorway, and one in the middle
        b.use(look.pole ?? 0xc9ced2, KIND.steel, INSIDE);
        for (const k of [-1, 1]) for (const o of look.poles === 2 && !plain ? [-0.04, 0.04] : [0]) b.tube([d + k * BESIDE + o, DECK, s * (W - INWARD)], [d + k * BESIDE + o, CEIL - 0.02, s * (W - INWARD)], 0.018, 0.018, plain ? 3 : 6, false);
      }
      b.use(look.rail ?? 0xc9ced2, KIND.steel, INSIDE);
      b.tube([x0 + 0.5, 2.92, s * RAIL], [x1 - 0.3, 2.92, s * RAIL], 0.016, 0.016, plain ? 3 : 5, false);
      if (!plain) for (const x of straps(look, x0, x1)) strap(b, look, x, s * RAIL);
    }
    // Wedges at the ends of the car, tall at the end and thin where they stop
    if (look.wedge) {
      b.use(look.wedge.color, KIND.paint, OUTSIDE);
      const ya = 0.82, yb = SILL - 0.05, n = 4, put = (pts) => side(s, pts.map(([x, y]) => [x, y, s * (onWall(y) + 0.007)]));
      for (const [xe, k] of end ? [[x0, 1]] : [[x0, 1], [x1, -1]]) {
        for (let i = 0; i < n; i++) {
          const y0 = ya + ((yb - ya) * i) / n, y1 = ya + ((yb - ya) * (i + 1)) / n, w0 = look.wedge.len * (1 - (i + 1) / n), w1 = look.wedge.len * (1 - i / n);
          // w1 is the width at the lower edge of the strip, w0 at the upper edge; a wedge is widest at the bottom
          put(k > 0 ? [[xe, y0], [xe + w1, y0], [xe + w0, y1], [xe, y1]] : [[xe - w1, y0], [xe, y0], [xe, y1], [xe - w0, y1]]);
        }
      }
    }
    // A small black window in the side of the nose end, slanted back at the top
    if (end && look.cab && !far) {
      const { w = 0.5, y0 = 2.05, y1 = 2.78, rake = 0.2, gap = 0.04 } = look.cab, xe = x1 - gap, xs = xe - w;
      b.use(look.mask, KIND.glass, OUTSIDE);
      side(s, [[xs, y0], [xe, y0], [xe - rake, y1], [xs - rake, y1]].map(([x, y]) => [x, y, s * (onWall(y) + 0.012)]));
    }
    // Roof
    b.use(far ? 0xb4babd : 0xb9bfc2, KIND.paint, OUTSIDE);
    for (let i = 4; i < line.length - 1; i++) {
      const [za, ya] = line[i], [zb, yb] = line[i + 1];
      side(s, [[x0, ya, s * za], [x1, ya, s * za], [x1, yb, s * zb], [x0, yb, s * zb]]);
    }
    // A stripe along the shoulder of the roof, the whole length of the car (between two heights on the slanted part of the outline)
    if (look.roofLine) {
      const { color, from, to } = look.roofLine;
      if (color === 'line') tinted(); else b.use(color, KIND.paint, OUTSIDE);
      wall(s, x0, x1, from, to, 0.006);
    }
    // Stripes over the roof of an end car, from the window backwards: on the flat of the roof, [from the middle, to the side] for the right half
    if (look.roofStripes && end && !far) {
      const { color, len, z } = look.roofStripes, zr = W * 0.5, rise = (q) => H - 0.06 * (q / zr) + 0.006;
      b.use(color, KIND.paint, OUTSIDE);
      for (const [zi, zo] of z) side(s, [[x1 - len, rise(zo), s * zo], [x1, rise(zo), s * zo], [x1, rise(zi), s * zi], [x1 - len, rise(zi), s * zi]]);
    }
  }

  // A pole in the aisle at every door that splits in two at the top
  if (look.yPoles && !far) {
    b.use(look.yPoles, KIND.paint, INSIDE);
    for (const d of doorXs) {
      b.tube([d, DECK, 0], [d, 2.4, 0], 0.022, 0.022, plain ? 3 : 6, false);
      if (!plain) for (const k of [-1, 1]) b.beam([d, 2.4, 0], [d, CEIL - 0.02, k * 0.36], 0.02);
    }
  }
  // Under the floor and on the roof
  b.use(0x2a2d30, KIND.plain);
  b.box(x0 + 0.6, X - 0.6, 0.36, 0.42, -W * 0.92, W * 0.92, 'y');
  if (look.low) {
    // The inner sides of the skirts, and tyres that hold the beam from both sides.
    for (const k of [-1, 1]) {
      const zi = k * (W * 0.93 - 0.3), zo = k * W * 0.93;
      b.use(0x23272a, KIND.plain);
      b.box(x0, x1, low, 0.4, Math.min(zi, zo), Math.max(zi, zo), k > 0 ? 'z' : 'Z');
      b.use(0x3d4247, KIND.paint).box(x0, x1, low, low + 0.01, Math.min(zi, zo), Math.max(zi, zo), 'y');
      if (!far) for (const x of [-len * 0.3, len * 0.3]) for (const q of [-0.5, 0.5]) b.use(0x15171a, KIND.plain).tube([x + q, -0.72, k * 0.63], [x + q, -0.42, k * 0.63], 0.22, 0.22, plain ? 7 : 12);
    }
  } else for (const k of [-1, 1]) {
    const x = k * len * 0.34;
    b.box(x - 1.25, x + 1.25, 0.12, 0.6, -W * 0.72, W * 0.72, 'xXzZy');
    if (!far) for (const q of [-0.9, 0.9]) for (const z of [-0.75, 0.75]) b.tube([x + q, 0.4, z - 0.05], [x + q, 0.4, z + 0.05], 0.4, 0.4, plain ? 8 : 14);
  }
  b.use(0xa2a9ad, KIND.paint);
  for (const k of [-0.27, 0.27]) b.box(k * len - 1.6, k * len + 1.6, H - 0.1, H + 0.14, -0.82, 0.82, 'xXYzZ');
  if (!far) {
    // Floor, ceiling, lamps
    b.use(look.floor, KIND.cloth, INSIDE).box(x0, x1 + nose * 0.55, DECK - 0.02, DECK, -W + 0.13, W - 0.13, 'Y');
    if (look.floorBand) {
      b.use(look.floorBand, KIND.cloth, INSIDE);
      for (const d of doorXs) b.box(d - 0.95, d + 0.95, DECK - 0.012, DECK + 0.004, -iw, iw, 'Y');
    }
    b.use(ceilPaint(look.ceil ?? 0xe9ebeb), KIND.paint, { lit: look.ceilLit ?? 0.9 }).box(x0, x1, CEIL, CEIL + 0.01, -(W - 0.47), W - 0.47, 'y');
    if (look.vent) b.use(0x585e63, KIND.louver, INSIDE).box(x0 + 0.3, x1 - 0.2, CEIL - 0.008, CEIL, -0.12, 0.12, 'y');
    b.use(look.lampColor ?? 0xfff8ea, 0, { glow: 0.85 });
    const lz = look.lampZ ?? 0.42, lw = look.lampW ?? 0.07;
    for (const z of [-lz, lz]) b.box(x0 + 0.3, x1 - 0.2, CEIL - 0.012, CEIL, z - lw, z + lw, 'y');
    if (look.cove && !plain) {
      b.use(look.cove, 0, { glow: 1 });
      for (const z of [-(W - 0.47), W - 0.47]) b.box(x0 + 0.1, x1 - 0.1, CEIL - 0.016, CEIL, z - 0.03, z + 0.03, 'y');
    }
  }
  // Ends
  gangway(b, x0, -1, W, H, line, far);
  if (!end) gangway(b, X, 1, W, H, line, far);
  else if (look.face) {
    faceNose(b, { f: look.face, xa: x1, L: nose, line, detail });
    if (!far) {
      b.use(look.wall ?? 0xd4d8da, KIND.plain, INSIDE);
      bulkhead(b, { x: x1 + 0.02, W: iw, floor: DECK, ceil: CEIL + 0.05, open: look.face.open, detail });
      b.use(0x2b3035, KIND.plain, INSIDE).box(x1 - 0.3, x1 + 0.02, look.face.open.cy - look.face.open.h - 0.05, look.face.open.cy - look.face.open.h, -iw, iw, 'yY');
    }
  } else front(b, look, x1, X + 0.16, W, H, line, far, plain);
  return { solid: b.data(), glass: far ? null : g.data() };
}

// A moulded seat: distance from the wall and height above the floor, from the top of the back
// over the hollow to the rounded front edge.
const SEAT = [[0.035, 0.90], [0.05, 0.72], [0.085, 0.54], [0.135, 0.455], [0.215, 0.428], [0.35, 0.432], [0.43, 0.442], [0.468, 0.428], [0.482, 0.392], [0.47, 0.352]];
const upOf = (profile) => profile.map(([d, y], i) => {
  const [a, b] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; // away from the wall, up
});
const SEAT_UP = upOf(SEAT);
const SEAT_TALL = [[0.035, 1.22], [0.05, 0.96], ...SEAT.slice(2)]; // a high back, with room for a headrest
const SEAT_TALL_UP = upOf(SEAT_TALL);

// How many seats fit between two doors, and how wide each is.
function row(xa, xb) {
  const l = xb - xa - 0.24, n = l < 0.9 ? 0 : Math.max(1, Math.floor(l / 0.46));
  return { n, w: l / n };
}

// The doors of a car, and where the parts between them begin and end: [from, to, from, to, ...], measured along it.
// end: the first or last car, with its nose at +x.
export function layoutOf(line, end) {
  const len = line.carLen, n = DOORWAYS[line.id];
  const doors = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * (len / n));
  return { doors, cuts: [0.16 - len / 2, ...doors.flatMap((d) => [d - DOOR, d + DOOR]), len / 2 - (end ? LOOKS[line.family].nose : 0.16)] };
}

// What people who stand in such a car can hold on to: straps: where they hang along both rails, high: how high over the floor a hand holds
// them, poles: x along the car and z across it, one after the other.
export function holdsOf(line, end) {
  const look = LOOKS[line.family], X = line.carLen / 2 - 0.16, W = line.width / 2 - INWARD;
  return {
    straps: straps(look, -X, X - (end ? look.nose - 0.16 : 0)), high: ({ loop: 2.664, ring: 2.698 }[look.strap] ?? 2.7) - DECK,
    poles: layoutOf(line).doors.flatMap((d) => [...[-1, 1].flatMap((k) => [d + k * BESIDE, W, d + k * BESIDE, -W]), ...(look.yPoles ? [d, 0] : [])]),
  };
}

// The middles of all seats on one side of such a car.
export function seatsOf(line, end) {
  const { cuts } = layoutOf(line, end), all = [];
  for (let i = 0; i < cuts.length; i += 2) {
    const { n, w } = row(cuts[i], cuts[i + 1]);
    for (let k = 0; k < n; k++) all.push(cuts[i] + 0.12 + (k + 0.5) * w);
  }
  return all;
}

function seats(b, look, xa, xb, s, iw, screenA, screenB, g) {
  const { n, w } = row(xa, xb);
  if (!n) return;
  const PROFILE = look.tall ? SEAT_TALL : SEAT, UP = look.tall ? SEAT_TALL_UP : SEAT_UP;
  for (let i = 0; i < n; i++) {
    const x = xa + 0.12 + i * w;
    const first = i === 0, last = i === n - 1;
    const colour = look.bays !== undefined && (first || last) ? look.bays
      : look.ends !== undefined && ((first && !screenA) || (last && !screenB)) ? look.ends
      : look.pattern ? look.pattern[i % look.pattern.length] : i % 4 === 3 ? look.seat2 : look.seat;
    b.use(colour, KIND.paint, INSIDE);
    // The sides of a seat stand up a little.
    const across = [[x + 0.01, 0.016, -0.35], [x + 0.06, 0, -0.1], [x + w - 0.06, 0, 0.1], [x + w - 0.01, 0.016, 0.35]];
    for (let c = 1; c < across.length; c++) {
      const [p, q] = [across[c - 1], across[c]];
      for (let k = 1; k < PROFILE.length; k++) {
        const at = ([px, lift], j) => [px, DECK + PROFILE[j][1] + UP[j][1] * lift, s * (iw - PROFILE[j][0] - UP[j][0] * lift)];
        const up = ([, , lean], j) => { const m = Math.hypot(1, lean); return [-lean / m, UP[j][1] / m, (-s * UP[j][0]) / m]; };
        const f = [at(p, k - 1), at(q, k - 1), at(q, k), at(p, k)], d = [up(p, k - 1), up(q, k - 1), up(q, k), up(p, k)];
        if (s > 0) b.face(f, d);
        else b.face(f.reverse(), d.reverse());
      }
    }
  }
  if (look.tall) { // a headrest on every seat
    b.use(look.tall, KIND.cloth, INSIDE);
    for (let i = 0; i < n; i++) b.box(xa + 0.12 + i * w + 0.08, xa + 0.12 + (i + 1) * w - 0.08, DECK + 0.98, DECK + 1.2, s * (iw - 0.115), s * (iw - 0.02), s > 0 ? 'xXyYz' : 'xXyYZ');
  }
  b.use(0x9aa1a6, KIND.steel, INSIDE).box(xa + 0.12, xb - 0.12, DECK, DECK + 0.36, s * (iw - 0.3), s * (iw - 0.3) + 0.01, s > 0 ? 'z' : 'Z');
  b.use(0x8d959b, KIND.steel, INSIDE).box(xa + 0.1, xb - 0.1, DECK + 0.335, DECK + 0.36, s * (iw - 0.46), s * iw, 'yY');
  // Small screens at the ends of a bench: white panels, or clear glass with a pole that bends at the top
  if (look.screens) {
    const { kind = 'glass', glass = 0xcfe3ec, pole = 0xf2b705, color = 0xf2f4f5 } = look.screens, z0 = s * (iw - 0.5), z1 = s * iw;
    for (const [q, on] of [[xa + 0.06, screenA], [xb - 0.06, screenB]]) {
      if (!on) continue;
      if (kind === 'shield') { // a tall white shield, moulded round at the top towards the aisle, with a bar that follows its edge
        const rim = [[0.5, 0.25], [0.5, 1.25], [0.45, 1.5], [0.33, 1.66], [0.15, 1.73], [0, 1.76]]; // [distance from the wall, height]
        const pane = [[0, 0.25], ...rim].map(([u, v]) => [q, DECK + v, s * (iw - u)]);
        b.use(color, KIND.paint, INSIDE);
        b.face(s > 0 ? pane : [...pane].reverse());
        b.face(s > 0 ? [...pane].reverse() : pane);
        b.use(pole, KIND.steel, INSIDE);
        for (let k = 1; k < rim.length; k++) b.tube([q, DECK + rim[k - 1][1], s * (iw - rim[k - 1][0])], [q, DECK + rim[k][1], s * (iw - rim[k][0])], 0.02, 0.02, 5, false);
      } else if (kind === 'low') { // a low bench end in dark grey
        b.use(color, KIND.paint, INSIDE).box(q - 0.03, q + 0.03, DECK + 0.05, DECK + 0.78, s * (iw - 0.5), s * iw, s > 0 ? 'xXzY' : 'xXZY');
      } else { // clear glass with a pole that bends at the top
        const pane = [[q, DECK + 0.3, z0], [q, DECK + 0.3, z1], [q, DECK + 1.3, z1], [q, DECK + 1.3, z0]];
        g.use(glass, KIND.glass, { glow: 0.03 });
        g.face(pane);
        g.face([...pane].reverse());
        b.use(pole, KIND.steel, INSIDE);
        const bend = [[q, DECK, z0], [q, DECK + 1.2, z0], [q, DECK + 1.7, z0 + s * 0.05], [q, DECK + 2.05, z0 + s * 0.2]];
        for (let k = 1; k < bend.length; k++) b.tube(bend[k - 1], bend[k], 0.02, 0.02, 5, false);
      }
    }
    return;
  }
  b.use(0xd9dddf, KIND.steel, INSIDE);
  for (const [q, on] of [[xa + 0.06, screenA], [xb - 0.06, screenB]]) if (on) b.box(q - 0.012, q + 0.012, DECK + 0.25, DECK + 1.35, s * (iw - 0.5), s * iw, s > 0 ? 'xXzY' : 'xXZY');
}

// The same place taken by one long seat.
function bench(b, look, xa, xb, s, iw) {
  if (!row(xa, xb).n) return;
  const at = ([out, up], x) => [x, DECK + up, s * (iw - out)];
  b.use(look.pattern ? look.pattern[0] : look.seat, KIND.paint, INSIDE);
  const line = [SEAT[0], SEAT[3], SEAT[7], SEAT[9]];
  for (let k = 1; k < line.length; k++) {
    const f = [at(line[k - 1], xa + 0.12), at(line[k - 1], xb - 0.12), at(line[k], xb - 0.12), at(line[k], xa + 0.12)];
    b.face(s > 0 ? f : f.reverse());
  }
  b.use(0x9aa1a6, KIND.steel, INSIDE).box(xa + 0.12, xb - 0.12, DECK, DECK + 0.36, s * (iw - 0.3), s * (iw - 0.3) + 0.01, s > 0 ? 'z' : 'Z');
}

// The end of a car that joins the next one: a wall with an opening and dark folds around it.
function gangway(b, x, k, W, H, line, far) {
  const out = (pts) => b.face(k > 0 ? pts : [...pts].reverse());
  b.use(0x33383c, KIND.plain);
  const w = 0.66, top = DECK + 2.02;
  const ring = [...line.map(([z, y]) => [z, y])];
  if (far) {
    out([...ring.map(([z, y]) => [x, y, -z]).reverse(), ...ring.map(([z, y]) => [x, y, z])].reverse().filter((_, i, a) => i !== a.length));
    return;
  }
  for (const s of [-1, 1]) {
    const pts = [[x, ring[0][1], s * w], ...ring.slice(0, -1).map(([z, y]) => [x, y, s * z]), [x, H - 0.03, s * w]];
    b.face((k > 0) === (s > 0) ? [...pts].reverse() : pts);
    // inner side
    b.use(0xd4d8da, KIND.plain, INSIDE);
    const f = [[x - k * 0.02, DECK, s * w], [x - k * 0.02, DECK, s * (W - 0.13)], [x - k * 0.02, CEIL, s * (W - 0.13)], [x - k * 0.02, CEIL, s * w]];
    b.face((k > 0) === (s > 0) ? f : f.reverse());
    b.use(0x24282b, KIND.louver, { lit: 0.4 });
    const g = [[x - k * 0.02, DECK, s * w], [x + k * 0.2, DECK, s * w], [x + k * 0.2, top, s * w], [x - k * 0.02, top, s * w]];
    b.face((k > 0) === (s > 0) ? g.reverse() : g);
    b.face([...g]);
    b.use(0x33383c, KIND.plain);
  }
  out([[x, top, w], [x, top, -w], [x, H - 0.03, -w], [x, H - 0.03, w]]);
  b.use(0xd4d8da, KIND.plain, INSIDE);
  const f = [[x - k * 0.02, top, -w], [x - k * 0.02, top, w], [x - k * 0.02, CEIL, w], [x - k * 0.02, CEIL, -w]];
  b.face(k > 0 ? f.reverse() : f);
  b.use(0x3a3f44, KIND.ribs, { lit: 0.4 }).box(Math.min(x, x + k * 0.2), Math.max(x, x + k * 0.2), DECK - 0.01, DECK, -w, w, 'Y');
  b.use(0x24282b, KIND.plain, { lit: 0.3 }).box(Math.min(x, x + k * 0.2), Math.max(x, x + k * 0.2), top, top + 0.01, -w, w, 'y');
  // Folds around the outside
  b.use(0x17191b, KIND.louver);
  b.box(Math.min(x, x + k * 0.2), Math.max(x, x + k * 0.2), 0.8, H - 0.35, -W * 0.8, W * 0.8, 'zZY');
}

// The rounded nose with the big black window.
function front(b, look, xa, xb, W, H, line, far, plain) {
  const l = xb - xa;
  const N = far ? 2 : plain ? 3 : 5;
  const full = [...line.slice(0, -1).map(([z, y]) => [y, -z]), [H, 0], ...line.slice(0, -1).reverse().map(([z, y]) => [y, z])];
  const ring = (t) => {
    const w = 1 - 0.2 * t ** 2.2, roof = 1 - 0.13 * t ** 2.4;
    return full.map(([y, z]) => {
      const up = y > 2 ? 2 + (y - 2) * (roof - (1 - roof) * 0.9) : y;
      // The nose is longest a little above the floor and leans back above it.
      const lean = l * (t - Math.max(0, up - 1.3) * 0.17 * t ** 1.5 - Math.max(0, 0.9 - up) * 0.22 * t);
      return [xa + lean, up, z * w];
    });
  };
  const rings = Array.from({ length: N + 1 }, (_, i) => ring(i / N));
  const M = full.length;
  for (let r = 1; r <= N; r++) {
    for (let i = 0; i < M - 1; i++) {
      const y = (full[i][0] + full[i + 1][0]) / 2;
      const roofish = y > HEAD;
      if (y < 0.78) b.use(look.low ? look.body : 0x3d4247, KIND.paint, OUTSIDE);
      else if (y > SILL && y < HEAD + 0.05) b.use(look.mask, KIND.glass, OUTSIDE);
      else b.use(roofish ? (r > N * 0.55 ? look.mask : 0xb9bfc2) : look.body, roofish && r > N * 0.55 ? KIND.glass : KIND.paint, OUTSIDE);
      const q = [rings[r - 1][i], rings[r - 1][i + 1], rings[r][i + 1], rings[r][i]];
      b.face(q);
    }
  }
  // The face: body colour below, window above. From inside you look straight through it.
  const last = rings[N];
  const at = (y) => {
    for (let i = 1; i < M / 2; i++) if (last[i][1] >= y) { const p = last[i - 1], q = last[i], t = (y - p[1]) / (q[1] - p[1] || 1); return [p[0] + (q[0] - p[0]) * t, y, Math.abs(p[2] + (q[2] - p[2]) * t)]; }
    return last[Math.floor(M / 2)];
  };
  const rows = [...(look.low ? [look.low, 0] : [0.34]), 0.78, 1.28, 1.52, 1.62, 2.1, 2.55, 2.9, 3.1, Math.max(...last.map((p) => p[1]))];
  for (let i = 1; i < rows.length; i++) {
    const p = at(rows[i - 1]), q = at(rows[i]);
    const y = (rows[i - 1] + rows[i]) / 2;
    if (y < 0.78) b.use(look.low ? (y < 0 ? 0x23272a : look.body) : 0x3d4247, KIND.paint, OUTSIDE);
    else if (y > 1.28 && y < 1.52) b.use(0xffffff, KIND.paint, { tint: 1, night: 0.12 });
    else if (y < 1.62) b.use(look.body, KIND.paint, OUTSIDE);
    else b.use(look.mask, KIND.glass, OUTSIDE);
    const zq = i === rows.length - 1 ? 0.05 : q[2];
    b.face([[p[0], p[1], p[2]], [p[0], p[1], -p[2]], [q[0], q[1], -zq], [q[0], q[1], zq]]);
  }
  // Head lamps (white in front, red at the back) and the orange destination display
  const y = 1.06, p = at(y);
  for (const s of [-1, 1]) {
    b.more = [0, 0, 1, 0];
    b.use(0xffffff, 0, { glow: 1 });
    const z = s * (p[2] - 0.34);
    b.face([[p[0] + 0.03, y - 0.09, z + 0.22], [p[0] + 0.03, y - 0.09, z - 0.22], [p[0] + 0.03, y + 0.09, z - 0.2], [p[0] + 0.03, y + 0.09, z + 0.2]]);
  }
  b.more = [0, 0, 0, 0];
  const d = at(2.72);
  b.use(0xff9d24, 0, { glow: 0.5 }).face([[d[0] + 0.05, 2.66, 0.42], [d[0] + 0.05, 2.66, -0.42], [d[0] + 0.03, 2.8, -0.42], [d[0] + 0.03, 2.8, 0.42]]);
  if (!far) {
    // A little desk below the front window, and the inner walls beside it.
    b.use(0x2b3035, KIND.plain, INSIDE);
    b.box(xa + l * 0.42, xa + l * 0.62, DECK, DECK + 0.62, -W * 0.8, W * 0.8, 'xY');
    for (const s of [-1, 1]) {
      b.use(0xd4d8da, KIND.plain, INSIDE);
      const f = [[xa, DECK, s * (W - 0.13)], [xa + l * 0.62, DECK, s * (W - 0.32)], [xa + l * 0.62, SILL - 0.1, s * (W - 0.32)], [xa, SILL, s * (W - 0.13)]];
      b.face(s > 0 ? f.reverse() : f);
      const c = [[xa, CEIL, 0], [xa + l * 0.5, CEIL - 0.22, 0], [xa + l * 0.5, CEIL - 0.3, s * (W - 0.6)], [xa, CEIL, s * (W - 0.47)]];
      b.use(0xe9ebeb, KIND.plain, INSIDE).face(s > 0 ? c : c.reverse());
    }
  }
}
