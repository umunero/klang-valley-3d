// The shape of the train cars from outside. What is in them stands in inside.js, their noses in noses.js. Forward is +x, right is +z, y = 0 is the
// top of the rails. End cars have their nose at +x.

import { Build, KIND } from '../world/build.js';
import * as inside from './inside.js';
import { CEIL, DECK, DOOR, HEAD, ROOMS, SILL, TOPW, WALL } from './inside.js';
import { DOORWAYS } from './network.js';
import { bulkhead, nose as faceNose, rrect, wallWithHole } from './noses.js';

export { CEIL, DECK };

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
//   room: what is in the car, see ROOMS in inside.js
//   paneW: the distance between panes of a window band; pitch: the distance between round windows; lineRise: the lines of an end car start this much
//   lower at the nose and climb in an S behind it, cabWhite: how long the white panel next to the nose is, skirtWave: the red of an end car goes down in
//   a long curve over a white skirt; endBody: another colour for the sides of the end cars; wedge: { color, len } for red wedges at the ends of the cars;
//   lines: thin stripes along the body [[colour or 'line', from y, to y], ...]; cab: { w, y0, y1, rake, gap }, a small black window in the side of an end
//   car just behind the nose.
//   roofStripes: { color, len, z: [[from, to], ...] } stripes over the roof of an end car from its nose backwards, measured from the middle (right half, mirrored);
//   roofLine: { color, from, to } a stripe along the shoulder of the roof over the whole length of every car, from one height to another (both inside the
//   slanted part of the outline, between 3.03 m and the height minus 0.24 m). It stops where the nose begins: the face goes on with a painted area of its own;
//   nose: how long the nose of an end car is, high: the height of the car. face: the nose with its painted areas and bulges, see noses.js.
export const LOOKS = {
  // Kelana Jaya Line, Innovia ART 200: white, a round nose with a wide black window, a swoosh in the colour of the line across the face, a blue
  // edge.
  KJ: {
    room: ROOMS.KJ, body: 0xeceff0, mask: 0x14171b, lines: [[0x1d3f93, 0.82, 0.95], ['line', 0.99, 1.04]], nose: 1.35, high: 3.62,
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
  // blue and line-coloured stripes.
  AG: {
    room: ROOMS.AG, body: 0xe9ecee, mask: 0x15181c, lines: [[0x2e4fa3, 0.95, 1.02], ['line', 1.05, 1.12]], lineRise: 0.5, nose: 1.0, high: 3.72, cab: { w: 0.9, y0: 1.95, y1: 3.05, rake: 0 },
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
  // colour of the line under the windows.
  SA: {
    room: ROOMS.SA, body: 0xb7b4ae, mask: 0x101418, lines: [[0x23418c, 1.5, 1.57], ['line', 1.6, 1.72]], nose: 1.7, high: 3.68,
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
  // with a big black window.
  KG: {
    room: ROOMS.KG, body: 0xe1e4e6, mask: 0x14181b, door: 0x2b3136, doorGlass: 0.07, windows: 'round', pitch: 1.5, lines: [[0xd3242f, 1.16, 1.2], ['line', 1.23, 1.3]], nose: 1.5, high: 3.82,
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
  // Putrajaya Line, Hyundai Rotem: a red face with a black shield, yellow doors, a red band over the windows.
  PY: {
    room: ROOMS.PY, body: 0xe4e7e8, mask: 0x101317, band: 0xc8102e, door: 'line', doorFrame: 'door', doorGlass: 0.19, stripe: false, windows: 'round',
    cab: { w: 0.36, y0: 2.1, y1: 2.8, rake: 0.2 }, nose: 1.5, high: 3.82,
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
  // of the line at the bottom. The newer kind with the oval black face is LOOKS.KTE, below.
  KT: {
    room: ROOMS.KT, body: 0xe9ebed, mask: 0x14171b, paneW: 0.78, lines: [['line', 1.0, 1.08]], roofLine: { color: 0x8d3b94, from: 3.17, to: 3.47 }, nose: 2.6, high: 3.86,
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
  // at the joints, a thin blue stripe over the windows, a short round nose with a wide black window in a blue frame.
  MR: {
    room: ROOMS.MR, body: 0xf2f3f2, endBody: 0xd3262c, cabWhite: 1, skirtWave: true, wedge: { color: 0xd3262c, len: 2.4 }, roofStripes: { color: 0xd3262c, len: 4, z: [[0, 0.3], [0.42, 0.72]] }, mask: 0x171c1a, lines: [[0x2d50a8, 2.78, 2.86]], windows: 'round', pitch: 1.5, nose: 1.15, high: 3.62, low: -1.05,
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
  room: ROOMS.KTE,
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

const OUTSIDE = { night: 0.12 }, INSIDE = { lit: 0.52 };

// The outline of the body from the floor to the middle of the roof, for the right side.
export const outline = (W, H, low = 0.34) => [[W * 0.93, low], [W, 0.78], [W, SILL], [W * 0.985, TOPW], [W * 0.95, HEAD + 0.08], [W * 0.82, H - 0.24], [W * 0.5, H - 0.06], [0, H]];

// plain: the simple form for cars some way off, inside and out. far: only what can be seen from far away, with painted windows.
export function buildCar({ len, width, doors: n, look, end, plain = false, far = false }) {
  const b = new Build(), g = new Build();
  const W = width / 2, H = look.high, X = len / 2 - 0.16, iw = W - WALL; // iw: the wall inside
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
  const round = look.windows === 'round' && !plain && !far, steps = 3, glassAt = onWall(2.2) - 0.03;
  const car = { b, g, room: look.room, W, iw, x0, x1, doors: doorXs, onWall, plain }; // for inside.js

  // Windows as a black band with panes in it. Both ways give back the outlines of the panes, see wall() in inside.js.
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
    g.use(0x9ab4ba, KIND.glass, { glow: 0.02 });
    for (const [p0, p1] of list) g.face([[p0, SILL + 0.07, s * glassAt], [p1, SILL + 0.07, s * glassAt], [p1, TOPW - 0.08, s * glassAt], [p0, TOPW - 0.08, s * glassAt]]);
    return list.map(([p0, p1]) => ({ cx: (p0 + p1) / 2, cy: (SILL + TOPW - 0.01) / 2, w: (p1 - p0) / 2, h: (TOPW - SILL - 0.15) / 2, r: 0 }));
  };

  // Windows with round corners in a plain panel: a frame, and glass in it.
  const windows = (s, xa, xb) => {
    const m = Math.max(1, Math.round((xb - xa - 0.3) / (look.pitch ?? 2.1))), pitch = (xb - xa) / m, cy = (SILL + TOPW) / 2;
    const out = (pts) => side(s, pts.map(([x, y]) => [x, y, s * (onWall(y) - 0.012)]));
    const panel = (pts) => side(s, pts.map(([x, y]) => [x, y, s * onWall(y)])), panes = [];
    for (let k = 0; k < m; k++) {
      const c0 = xa + k * pitch, c1 = c0 + pitch, cx = (c0 + c1) / 2, w = pitch / 2 - 0.17, h = (TOPW - SILL) / 2 - 0.07, t = 0.05;
      if (w < 0.3) { b.use(paintOf(c1), KIND.paint, OUTSIDE); wall(s, c0, c1, SILL, TOPW); continue; }
      b.use(paintOf(c1), KIND.paint, OUTSIDE);
      wallWithHole(panel, c0, c1, SILL, TOPW, { cx, cy, w, h, r: 0.2 }, steps);
      const a = rrect(w, h, 0.2, steps), c = rrect(w - t, h - t, 0.2 - t, steps);
      b.use(look.mask, KIND.glass, OUTSIDE);
      for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; out([[cx + a[i][0], cy + a[i][1]], [cx + a[j][0], cy + a[j][1]], [cx + c[j][0], cy + c[j][1]], [cx + c[i][0], cy + c[i][1]]]); }
      g.use(0x9ab4ba, KIND.glass, { glow: 0.02 });
      g.face(c.map(([x, y]) => [cx + x, cy + y, s * glassAt]));
      panes.push({ cx, cy, w: w - t, h: h - t, r: 0.2 - t });
    }
    return panes;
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
        inside.wall(car, s, xa, xb, (round ? windows : band)(s, xa, xb), glassAt);
        inside.bench(car, s, xa, xb, i / 2, i > 0, i < cuts.length - 2);
      }
      for (const d of doorXs) {
        // Above and below the doorway
        b.use(skin, KIND.paint, OUTSIDE);
        wall(s, d - DOOR, d + DOOR, 0.78, DECK - 0.02);
        b.use(look.band ?? look.body, KIND.paint, OUTSIDE);
        wall(s, d - DOOR, d + DOOR, HEAD, HEAD + 0.08);
        inside.doorway(car, s, d);
        // Two leaves that slide apart, in front of the wall
        for (const k of [-1, 1]) {
          b.more = g.more = [k * 0.68, s, 0, 0];
          const a = k < 0 ? d - DOOR : d + 0.004, c = k < 0 ? d - 0.004 : d + DOOR;
          const o = 0.02, m = look.doorGlass ?? 0.1, zo = onWall(2.2);
          inside.leaf(car, s, a, c, k, m, zo);
          paintDoor();
          if (plain) { // from afar a leaf is a plate with a dark window
            wall(s, a, c, DECK - 0.05, HEAD, o);
            if (look.door !== 'line') stripe(s, a, c, o + 0.006);
            b.use(look.mask, KIND.glass, OUTSIDE);
            wall(s, a + m, c - m, SILL + 0.02, TOPW, o + 0.004);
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
          g.use(0x9ab4ba, KIND.glass, { glow: 0.02 }).face([[a + m, SILL + 0.02, s * zo], [c - m, SILL + 0.02, s * zo], [c - m, TOPW, s * zo], [a + m, TOPW, s * zo]]);
        }
        b.more = g.more = [0, 0, 0, 0];
      }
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
    inside.floor(car, x1 + nose * 0.55);
    for (const part of [inside.ceiling, inside.posts, inside.middle, inside.rails, inside.racks, inside.screens, inside.arches]) part(car);
    inside.gate(car, x0, -1);
    if (!end) inside.gate(car, X, 1);
  }
  // Ends
  const { half = 0.68, high = 2 } = look.room.gate, hole = [half + 0.04, DECK + high + 0.06];
  gangway(b, x0, -1, W, H, line, hole, far);
  if (!end) gangway(b, X, 1, W, H, line, hole, far);
  else if (look.face) {
    faceNose(b, { f: look.face, xa: x1, L: nose, line, detail });
    if (!far) {
      b.use(look.room.wall, KIND.paint, INSIDE);
      bulkhead(b, { x: x1 + 0.02, W: iw + 0.06, floor: DECK, ceil: CEIL + 0.05, open: look.face.open, detail });
      inside.desk(car, x1 + 0.02, look.face.open);
    }
  } else front(b, look, x1, X + 0.16, W, H, line, far, plain);
  return { solid: b.data(), glass: far ? null : g.data() };
}

// The doors of a car, and where the parts between them begin and end: [from, to, from, to, ...], measured along it.
// end: the first or last car, with its nose at +x.
export function layoutOf(line, end) {
  const len = line.carLen, n = DOORWAYS[line.id];
  const doors = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * (len / n));
  return { doors, cuts: [0.16 - len / 2, ...doors.flatMap((d) => [d - DOOR, d + DOOR]), len / 2 - (end ? LOOKS[line.family].nose : 0.16)] };
}

// What people who stand in such a car can hold on to, see holds() in inside.js.
export const holdsOf = (line, end, look) => inside.holds(roomOf(line, end, look));

// look: that of the kind of train, where a line has two.
function roomOf(line, end, look = LOOKS[line.family]) {
  const X = line.carLen / 2 - 0.16;
  return { room: look.room, iw: line.width / 2 - WALL, x0: -X, x1: X - (end ? look.nose - 0.16 : 0), doors: layoutOf(line).doors };
}

// Every seat in such a car: { x, z, face }, see places() in inside.js.
export const seatsOf = (line, end, look) => inside.places(roomOf(line, end, look));
export const waysOf = (line, end, look) => inside.ways(roomOf(line, end, look));

// The end of a car that joins the next one, from outside: a wall with an opening and dark folds around it.
// hole: half of the width of the opening, and how high it is.
function gangway(b, x, k, W, H, line, [w, top], far) {
  const out = (pts) => b.face(k > 0 ? pts : [...pts].reverse());
  b.use(0x33383c, KIND.plain);
  const ring = [...line.map(([z, y]) => [z, y])];
  if (far) {
    out([...ring.map(([z, y]) => [x, y, -z]).reverse(), ...ring.map(([z, y]) => [x, y, z])].reverse().filter((_, i, a) => i !== a.length));
    return;
  }
  for (const s of [-1, 1]) {
    const pts = [[x, ring[0][1], s * w], ...ring.slice(0, -1).map(([z, y]) => [x, y, s * z]), [x, H - 0.03, s * w]];
    b.face((k > 0) === (s > 0) ? [...pts].reverse() : pts);
  }
  out([[x, top, w], [x, top, -w], [x, H - 0.03, -w], [x, H - 0.03, w]]);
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
