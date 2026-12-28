// The inside of the cars: ceiling and lamps, walls, benches, poles, what one holds on to, the doors from inside, the maps over them and the way
// into the next car. What a line has of its own stands in ROOMS, by eye from photos of the real trains (docs/handover/trains.md names them).
// Right is +z. Both sides of a car are alike, so most places are told as [x along the car, y over the floor, d metres from the wall into the car].
// `plain` is the form for cars some way off: the same colours, long benches, straight poles, nothing small.

import { KIND } from '../world/build.js';
import { rrect, wallWithHole } from './noses.js';

export const DECK = 1.05; // floor of the car, level with the platform
export const CEIL = 3.2;
export const DOOR = 0.7; // half of a doorway
export const HEAD = 2.95; // top of the doorway
export const SILL = 1.78, TOPW = 2.74; // windows
export const WALL = 0.13; // how thick a side of the car is
const SLANT = 2.86, IN = 0.34; // between wall and ceiling lies a slanted panel: it begins at this height and goes this far in, and as far up

const BESIDE = DOOR + 0.08; // the poles at the ends of the benches: so far from the middle of the doorway
const HAND = 1.3; // height over the floor at which a hand takes a pole
const RAIL_HIGH = 1.87; // the rails with the straps
const HANG = 0.53; // and how far they are from the wall, where a line does not say something else
const FAR = 99; // out of reach: a car without rails

const INSIDE = { lit: 0.52 }, BAR = { lit: 0.56 }, STEEL = 0xb4babd, RUBBER = 0x17191b, TAU = Math.PI * 2; // BAR: what is round and shines, see trainSurfaces() in trains.js

// What a line has of its own.
//   wall, floor, floorBand (at the doors), seats (colours one after the other), first (the seats at both ends of a bench), benches (whole benches in turn).
//   top: the ceiling from the middle outwards, [how far it goes (metres from the middle), what, colour, how far apart the slats are]. 'panel', 'slats' along
//     the car or 'cross' over it. The last strip runs on to the edge. holes: groups of dark openings, { from, to, long, every }.
//   slant: the colour of the slanted panel between ceiling and wall. cove: a strip of coloured light along its upper edge.
//   lamp: { from, to, long, gap, round, color }: lamps in a row, or one band with thin joints. Places beyond the edge of the ceiling lie on the slanted panel.
//   hatch: what the ceiling has over the doorways instead, { color, spots, light, beam }: a panel full of small holes, with spot lights or a frame of light round it.
//   posters: colours of the pictures on the slanted panel over the windows. surround: a coloured edge round the windows.
//   frame: the rubber round the windows. bar: windows with a part that opens, so high on the pane (0 to 1).
//   pillar: what one holds beside a door: ['bar', 'bow' or 'none', colour, a round pillar]. warn: black and yellow stripes on it. board: the map or the screen over the doors, see board().
//   bench: 'shell' (seats of plastic), 'steel', 'moulded' (white boxes with seats in them) or 'rows': seats that look along the car, see groups(); foot: a strip of light below it.
//   screen: what stands at the end of a bench: 'glass', 'shield', 'panel', 'box', 'side' or 'arch'; print: what is printed on the glass, 'dots' in bands or 'cells'. post: the pole there, see POSTS: { kind, sleeve, thick, fin }.
//   middle: poles in the aisle, at every door and between the doors: { door: [kind, colour], bay: [kind, colour, how many] }, see MIDDLE. ring: a frame to hold on to round those at the doors.
//   rail: 'bay' (one over every bench), 'oval' (round the middle of the car) or 'frame' (small frames under the ceiling). strap: see STRAPS. rack: for luggage, over the windows.
//   door: { color, frame, edge, kick, sticker }. gate: the way into the next car: { half, high, corner: its size, cut: also narrow at the bottom, fold, ribs, edge, sign }.
//   tv: screens over the aisle, in the middle ('aisle') or beside the doorways ('doors'), or beside the doors over the first seats ('door').
export const ROOMS = {
  // Kelana Jaya, from photos of 2021 to 2024: white walls and bench ends, a red bench (for those who need it) beside every blue one, stainless poles
  // with a knee, a pole with a long loop in the aisle, red drops to hold on to, a lit map over the doors.
  KJ: {
    wall: 0xe6e6e3, floor: 0x63666a, benches: [0x2a3f9d, 0xc5232c], bench: 'shell',
    top: [[0.38, 'panel', 0xa5a49f], [0.5, 'slats', 0x84857f, 0.04], [9, 'panel', 0xb5b4ae]], slant: 0xdcdcd8, lamp: { from: 0.93, to: 1.12, long: 1.3, gap: 0.16 },
    bar: 0.68, pillar: ['bar', STEEL], board: { back: 0xd9dad7, line: 0xe0242c, dots: 0xffb3a8, t: [0.08, 0.44], half: 0.6 },
    screen: 'panel', post: { kind: 'knee' }, middle: { door: ['loop', STEEL] }, rail: 'bay', strap: 'drop', grip: 0xa62f3c, every: 0.5, tv: 'aisle',
    door: { color: 0xe2e1dc, frame: RUBBER, kick: 0x8f9598, sticker: 0xd6d22a }, gate: { fold: 0x3c4043 },
  },
  // Ampang and Sri Petaling: white moulded walls, benches of brushed steel with dark sides, yellow-green sleeves on all poles, square lamps with round
  // corners, clear cards to hold on to, folds that are cut at the bottom.
  AG: {
    wall: 0xe9ebec, floor: 0x474c4d, seats: [0x8b9195], bench: 'steel', side: 0x4a5257,
    top: [[0.32, 'panel', 0xdcdfdf], [0.46, 'slats', 0x7c8285, 0.032], [9, 'panel', 0xdcdfdf]], slant: 0xe6e8e6, holes: { from: 0.35, to: 0.43, long: 0.5, every: 1.1 },
    lamp: { from: 0.53, to: 0.8, long: 0.46, gap: 0.24, round: 0.06 },
    pillar: ['bow', 0xd3d63a, true], board: { back: 0xb4babd, line: 0xc8602c, dots: 0xf2f2ee, t: [0.16, 0.78], half: 0.5, box: 0xb3262c },
    screen: 'shield', post: { kind: 'knob', sleeve: 0xd3d63a }, middle: { door: ['fork', 0xd3d63a] }, rail: 'bay', strap: 'card', band: 0x2a2d30, grip: 0xdfe8ea, every: 0.45,
    door: { color: 0xe4e6e6, frame: RUBBER, edge: 0xd9502a, sticker: 0xd6d22a }, gate: { cut: true, fold: 0x1d1f22, sign: 0x15181a },
  },
  // Shah Alam, from photos of November 2026: silver ceiling with fine slats, long lamps with round ends, a frame of light over every doorway, a blue strip of
  // light along the edges, thick stainless frames with three clear cards each, a dark floor, white boxes at the ends of the benches. Lilac round the windows
  // and on the doors; black and yellow stripes beside them. In the photos people hide the seats: a report of the first day says that they are pale purple too.
  SA: {
    wall: 0xe8e8e6, floor: 0x4b4d53, seats: [0xa796ba], bench: 'shell',
    top: [[0.26, 'panel', 0xaaa6a7], [0.5, 'slats', 0xa09d9f, 0.036], [9, 'panel', 0xb4b0b1]], slant: 0xe6e5e2, holes: { from: 0.3, to: 0.44, long: 0.3, every: 0.62 },
    lamp: { from: 0.56, to: 0.8, long: 0.95, gap: 0.42, round: 0.1 }, cove: 0x1f45ff, hatch: { color: 0xb3a9b1, light: 0xf6f8f0 }, surround: 0xa390b8,
    pillar: ['bar', STEEL], warn: 0xe8c81e, board: { kind: 'loop', back: 0xb9dccb, rim: 0x3a4648, dots: 0x2c8a48, t: [0.2, 0.8], half: 0.52, box: 0xb3262c },
    screen: 'box', post: { kind: 'cane', thick: 0.021 }, middle: { door: ['fork', STEEL] }, ring: true, rail: 'frame', strap: 'card', band: 0x25282b, grip: 0xe6eef0,
    door: { color: 0xa793bb, frame: RUBBER, sticker: 0xd6d22a }, gate: { fold: 0x2b2f33 },
  },
  // Kajang: a dark grille in the middle of a grey ceiling, a band of light on both sides, blue seats in two tones with light on the floor below them, blue
  // poles that open like a Y at the doors and steel ones between them, a dark speckled floor at the doors.
  KG: {
    wall: 0xe4e8e0, floor: 0x9b9893, floorBand: 0x2b2f38, seats: [0x3f98d0, 0x2b7fc0, 0x3f98d0, 0x5cacdb], bench: 'shell', foot: 0xf2f4ff,
    top: [[0.24, 'cross', 0x5c6266, 0.036], [0.56, 'panel', 0x999fa3], [0.8, 'slats', 0x8a9094, 0.06], [9, 'panel', 0xa3a8ab]], slant: 0xe0e2da,
    lamp: { from: 0.86, to: 1.01, long: 1.9, gap: 0.012 }, bar: 0.72,
    pillar: ['bow', 0xe9b020, true], board: { kind: 'loop', back: 0xd9d5bd, rim: RUBBER, line: 0x4b3b52, dots: 0xe9e6d8, t: [0.16, 0.84], half: 0.5 },
    screen: 'glass', print: 'cells', post: { kind: 'hook' }, middle: { door: ['wye', 0x1d74bb], bay: ['wye', STEEL] }, rail: 'bay', strap: 'grip', grip: 0x2b7fd0, every: 0.56,
    door: { color: 0x2163a6, frame: RUBBER, sticker: 0xe8ebec }, gate: { fold: 0x8b9194 },
  },
  // Putrajaya: a silver panel with ribs on both sides, a band of light, dark screens over the doors, yellow sleeves, poles in the aisle that open into three
  // yellow bars, three-cornered blue handles, a yellow seat at both ends of every bench.
  PY: {
    wall: 0xe9ebec, floor: 0x86837e, floorBand: 0x1f3a62, seats: [0x1f4fb8, 0x62b0ef, 0x62b0ef, 0x1f4fb8], first: 0xefab1d, bench: 'shell',
    top: [[0.5, 'panel', 0xaaadaf], [0.8, 'slats', 0xa0a4a6, 0.036], [9, 'panel', 0xb0b3b5]], slant: 0xd6d9da, holes: { from: 0.6, to: 0.71, long: 0.26, every: 0.6 },
    lamp: { from: 0.86, to: 1.03, long: 1.25, gap: 0.03 }, bar: 0.72,
    pillar: ['bow', 0xefa91d], board: { kind: 'screen', back: 0x343b40, rim: 0x22272b, dots: 0xf4f6f7, t: [0.14, 0.82], half: 0.47 },
    screen: 'glass', print: 'dots', post: { kind: 'hook', sleeve: 0xefa91d }, middle: { door: ['spindle', 0xefa91d], bay: ['spindle', 0xefa91d] }, rail: 'bay', strap: 'three', grip: 0x2b4fc0, every: 0.5,
    door: { color: 0x1c398f, frame: RUBBER, kick: 0xa9afb2, sticker: 0xe8ebec }, gate: { fold: 0x565c60 },
  },
  // KLIA Transit, the older trains: one seat on each side between the doors, every two face each other, and pairs on a grey box at the gangways. Purple cloth
  // in pale shells, poles that lean to the ceiling, green glass from the floor to the ceiling with a dark red wing, wide warm lamps, racks for the luggage.
  KT: {
    wall: 0xe0e3c4, floor: 0x90908c, seats: [0x84568c], bench: 'rows', shell: 0xd9d9d0, box: 0x85888b,
    top: [[0.2, 'panel', 0x98979a], [0.39, 'slats', 0x7f7e83, 0.05], [9, 'panel', 0xc4c4aa]], slant: 0xdddfc2, lamp: { from: 0.41, to: 0.92, long: 0.6, gap: 0.014, color: 0xffd994 }, posters: [0x647f8e, 0xa98872, 0xcdc3a6],
    hatch: { color: 0x9da09c, spots: 0xffd9a0, beam: true }, bar: 0.68, pillar: ['bar', STEEL], board: { back: 0xe6e3d6, line: 0x8a3e93, dots: 0xffffff, t: [0.12, 0.5], half: 0.6 },
    screen: 'arch', pane: 0x9fd0b2, post: { kind: 'lean', fin: 0x7c1f38 }, strap: 'none', rack: 0xc9ccca, tv: 'door',
    door: { color: 0xbdd6c2, frame: RUBBER }, gate: { fold: 0x6e7472 },
  },
  // KLIA Transit, the newer trains: the same places to sit, but white walls, a dark floor, dark purple cloth in grey shells, poles in the aisle that open into
  // four bars, screens over the aisle, white lamps beside dark grilles, and a wide way into the next car with black folds and bright ribs.
  KTE: {
    wall: 0xe9eae8, floor: 0x4c5258, seats: [0x5e3050], bench: 'rows', shell: 0xc6c9cc, grab: 0xb9bdc0, box: 0x8d9296,
    top: [[0.4, 'panel', 0xc6c7c5], [0.58, 'slats', 0x777a7c, 0.04], [9, 'panel', 0xc7c8c6]], slant: 0xe2e2e0, holes: { from: 0.43, to: 0.55, long: 0.5, every: 0.58 },
    lamp: { from: 0.62, to: 0.9, long: 1.15, gap: 0.1, round: 0.04, color: 0xfffaf0 }, posters: [0x7fa3a8, 0x94829a, 0xd3cfc4], hatch: { color: 0xbfc1c0, spots: 0xfffaf0 },
    pillar: ['none'], board: { back: 0xe9e6ea, line: 0x7a2a4c, dots: 0xf6f2f4, t: [0.14, 0.62], half: 0.62, base: 0x7a2a4c },
    screen: 'none', post: { kind: 'stand' }, middle: { door: ['cage', STEEL], bay: ['cage', STEEL, 3] }, strap: 'none', rack: 0xc6cac9, tv: 'doors',
    door: { color: 0xdddfdf, frame: RUBBER }, gate: { half: 1.0, high: 2.05, corner: 0.26, fold: 0x1a1c1f, ribs: 0xaeb3b6, edge: 0xcdd0d1 },
  },
  // Monorail: white moulded benches with green shells and red ones, poles that stand on their corners and bend over the aisle, a pole with a loop in the
  // middle, clear cards on green bands along an oval rail.
  MR: {
    wall: 0xeeefec, floor: 0x59605b, benches: [0x62b22c, 0xc02a30], bench: 'moulded',
    top: [[9, 'panel', 0xb0b4b1]], slant: 0xdfe2df, lamp: { from: 0.9, to: 1.14, long: 1.05, gap: 0.2 }, bar: 0.68,
    pillar: ['bar', STEEL], board: { back: 0xeef2ec, line: 0x5cb531, dots: 0xffffff, t: [0.05, 0.45], half: 0.62 },
    screen: 'side', post: { kind: 'arch', thick: 0.021 }, middle: { bay: ['loop', STEEL] }, rail: 'oval', hang: 0.92, strap: 'card', band: 0x4aa52f, grip: 0xc5d63c, every: 0.5,
    door: { color: 0xe6e8e6, frame: RUBBER }, gate: { cut: true, fold: 0x596064, sign: 0x15181a },
  },
};

// ---------- tools ----------

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mixOf = (all) => [16, 8, 0].reduce((sum, by) => (sum << 8) | Math.round(all.reduce((a, c) => a + ((c >> by) & 255), 0) / all.length), 0);
const shade = (hex, k) => [16, 8, 0].reduce((all, by) => (all << 8) | Math.min(255, Math.round(((hex >> by) & 255) * k)), 0);

// A flat piece that looks to where `to` points, whichever way round its corners are given. dirs: a direction for every corner, for what is round.
function put(b, pts, to, dirs = null, uvs = null) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    s += (p[1] - q[1]) * (p[2] + q[2]) * to[0] + (p[2] - q[2]) * (p[0] + q[0]) * to[1] + (p[0] - q[0]) * (p[1] + q[1]) * to[2];
  }
  if (s >= 0) b.face(pts, dirs, uvs);
  else b.face([...pts].reverse(), dirs && [...dirs].reverse(), uvs && [...uvs].reverse());
}

// A round bar through several places: one ring of corners at each, so its bends are closed and smooth. r: how thick, one number or one for every place.
// closed: the last place is joined to the first.
export function pipe(b, path, r, sides = 6, closed = false) {
  const n = path.length, way = path.map((p, i) => (i < n - 1 || closed ? unit(minus(path[(i + 1) % n], p)) : null));
  if (!closed) way[n - 1] = way[n - 2];
  let u = null, last = null, along = 0;
  const rings = path.map((p, i) => {
    const back = i ? way[i - 1] : closed ? way[n - 1] : way[0], d = unit([back[0] + way[i][0], back[1] + way[i][1], back[2] + way[i][2]]);
    if (last) { // the ring turns with the bar, and not round it
      const k = dot(u, d) / (1 + dot(last, d));
      u = unit([u[0] - (last[0] + d[0]) * k, u[1] - (last[1] + d[1]) * k, u[2] - (last[2] + d[2]) * k]);
      along += Math.hypot(...minus(p, path[i - 1]));
    } else {
      const a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], k = dot(a, d);
      u = unit([a[0] - d[0] * k, a[1] - d[1] * k, a[2] - d[2] * k]);
    }
    last = d;
    const v = cross(d, u), thick = Array.isArray(r) ? r[i] : r, ring = [];
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a), dir = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
      ring.push({ dir, at: [p[0] + dir[0] * thick, p[1] + dir[1] * thick, p[2] + dir[2] * thick], uv: [along, (j / sides) * 0.12] });
    }
    return ring;
  });
  for (let i = 1; i < (closed ? n + 1 : n); i++) {
    const p = rings[i - 1], q = rings[i % n];
    for (let j = 0; j < sides; j++) {
      const m = (j + 1) % sides, four = [p[j], p[m], q[m], q[j]];
      b.face(four.map((c) => c.at), four.map((c) => c.dir), four.map((c) => c.uv));
    }
  }
}

// A flat ribbon that is seen from both sides, like the band of a strap.
const ribbon = (b, pts) => { b.face(pts); b.face([...pts].reverse()); };

// Places in one side of a car: s is 1 for the right one and -1 for the left one, d is measured from the wall.
const sideOf = (s, iw) => ([x, y, d]) => [x, DECK + y, s * (iw - d)];

// The slanted panel over the doors and windows: t runs from the wall (0) to the ceiling (1), out: so far in front of it.
const slantOf = (s, iw) => (x, t, out = 0) => [x, SLANT + t * IN - out * 0.7071, s * (iw - t * IN - out * 0.7071)];

// The parts between the doors, [[from, to], ...], and whether a bench stands there.
const partsOf = ({ x0, x1, doors }) => { const c = [x0, ...doors.flatMap((d) => [d - DOOR, d + DOOR]), x1]; return doors.concat(0).map((_, i) => [c[i * 2], c[i * 2 + 1]]); };

// ---------- ceiling and floor ----------

// A ceiling looks down at the warm ground, and the lamps are warm too: by day a pale ceiling turns beige (measured in the studio: it shows
// 0.90 of its red, 0.85 of its green and 0.78 of its blue). So the colours here are what one wants to see, and the paint is a little cooler.
// The blue cannot go above 255, so the colour one sees can be at most 199 in its strongest part: a pale grey, never white.
const CAST = [0.9, 0.854, 0.78], SEEN_MOST = 199;
function ceilPaint(hex) {
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], k = Math.min(1, SEEN_MOST / Math.max(...c));
  return c.reduce((all, v, i) => (all << 8) | Math.min(255, Math.round((v * k) / CAST[i])), 0);
}

// car: { b, g, room, W, iw, x0, x1, doors, onWall, plain }, see buildCar() in cars.js.
export function ceiling({ b, room, iw, x0, x1, doors, plain }) {
  const { top, slant, lamp, holes, cove, hatch } = room, edge = iw - IN, far = edge + IN * Math.SQRT2, over = { lit: 0.9 };
  // A place on the ceiling: u metres from the middle, along the ceiling and then down the slanted panel. out: so far in front of it.
  const at = (s, x, u, out = 0) => (u <= edge ? [x, CEIL - out, s * u] : slantOf(s, iw)(x, 1 - (u - edge) / (far - edge), out));
  const down = (s, u) => (u < edge - 1e-6 ? [0, -1, 0] : [0, -0.7071, -s * 0.7071]);
  for (const s of [-1, 1]) {
    // One strip from u0 to u1 between two places along the car. fine: how far apart its slats are, over: they lie across the car.
    const strip = (u0, u1, xa = x0, xb = x1, out = 0, fine = 0, across = false) => {
      const four = [[xa, u0], [xb, u0], [xb, u1], [xa, u1]];
      put(b, four.map(([x, u]) => at(s, x, u, out)), down(s, (u0 + u1) / 2), null, fine ? four.map(([x, u]) => (across ? [u, (x * 0.2) / fine] : [x, (u * 0.2) / fine])) : null);
    };
    let from = 0;
    for (const [to, what, color, fine] of top) {
      const end = Math.min(to, edge);
      b.use(ceilPaint(color), what === 'panel' ? KIND.paint : KIND.louver, over);
      strip(from, end, x0, x1, 0, what === 'panel' ? 0 : fine, what === 'cross');
      from = end;
    }
    b.use(ceilPaint(slant), KIND.paint, over);
    strip(edge, far);
    if (holes && !plain) {
      b.use(ceilPaint(holes.color ?? 0xa9aeb1), KIND.slots, over);
      for (let x = x0 + 0.5; x < x1 - holes.long; x += holes.every) strip(holes.from, holes.to, x, x + holes.long, 0.003, 0.2);
    }
    // The lamps: a row of them, or a band with thin joints.
    const { from: u0, to: u1, long, gap, round = 0, color = 0xfff8ea } = lamp, m = Math.max(1, Math.round((x1 - x0 - 0.2) / (long + gap))), step = (x1 - x0 - 0.2) / m;
    b.use(color, 0, { glow: 0.85 });
    if (plain && gap < 0.1) strip(u0, u1, x0 + 0.1, x1 - 0.1, 0.006);
    else for (let k = 0; k < m; k++) {
      const xa = x0 + 0.1 + k * step + gap / 2, xb = xa + step - gap;
      if (!round || plain) strip(u0, u1, xa, xb, 0.006);
      else put(b, rrect((xb - xa) / 2, (u1 - u0) / 2, round, 2).map(([x, u]) => at(s, (xa + xb) / 2 + x, (u0 + u1) / 2 + u, 0.006)), [0, -1, 0]);
    }
    if (cove !== undefined) {
      b.use(cove, 0, { glow: 1 });
      strip(edge, edge + 0.024, x0 + 0.05, x1 - 0.05, 0.004);
    }
  }
  if (hatch) for (const d of doors) {
    const { color, spots, light, beam } = hatch, down = [0, -1, 0], y = CEIL - 0.012, flat = (pts, out = 0) => put(b, pts.map(([x, z]) => [d + x, y - out, z]), down);
    const l = light === undefined ? DOOR + 0.12 : 0.62, w = light === undefined ? edge - 0.005 : 0.56;
    if (light !== undefined) { // a frame of light with round corners
      const outer = rrect(l, w, 0.12, 2), inner = rrect(l - 0.12, w - 0.12, 0.05, 2), square = (q) => [[-l + q, -w + q], [l - q, -w + q], [l - q, w - q], [-l + q, w - q]];
      b.use(light, 0, { glow: 0.85 });
      if (plain) flat(square(0));
      else outer.forEach((p, i) => { const j = (i + 1) % outer.length; flat([p, outer[j], inner[j], inner[i]]); });
      b.use(ceilPaint(color), plain ? KIND.paint : KIND.mesh, over);
      flat(plain ? square(0.12) : inner, 0.003);
      continue;
    }
    b.use(ceilPaint(shade(color, 1.12)), KIND.paint, over);
    flat([[-l, -w], [l, -w], [l, w], [-l, w]]);
    if (plain) continue;
    b.use(ceilPaint(color), KIND.mesh, over);
    flat([[-l + 0.1, -w * 0.62], [l - 0.1, -w * 0.62], [l - 0.1, w * 0.62], [-l + 0.1, w * 0.62]], 0.003);
    // Spot lights: four at the corners between two flat beams that are thicker in the middle, or a row of three at both ends.
    b.use(spots, 0, { glow: 0.95 });
    const spot = (x, z, r) => flat(Array.from({ length: 8 }, (_, i) => [x + Math.cos((i / 8) * TAU) * r, z + Math.sin((i / 8) * TAU) * r]), 0.006);
    if (!beam) { for (const x of [-1, 1]) for (const z of [-0.42, 0, 0.42]) spot(x * (l - 0.05), z, 0.045); continue; }
    for (const x of [-0.55, 0.55]) for (const z of [-0.8, 0.8]) spot(x * l, z * w, 0.032);
    b.use(shade(color, 0.86), KIND.paint, { lit: 0.6 });
    for (const k of [-1, 1]) {
      const at = [[-w, 0.03], [-w * 0.4, 0.13], [w * 0.4, 0.13], [w, 0.03]];
      put(b, [[l * k, y - 0.045, -w], ...at.map(([z, q]) => [(l + q) * k, y - 0.045, z]), [l * k, y - 0.045, w]].map(([x, h, z]) => [d + x, h, z]), down);
      put(b, [[-w, 0], [w, 0], [w, 0.045], [-w, 0.045]].map(([z, h]) => [d + (l - 0.001) * k, y - h, z]), [-k, 0, 0]);
      for (let i = 1; i < at.length; i++) put(b, [[at[i - 1], 0.045], [at[i], 0.045], [at[i], 0], [at[i - 1], 0]].map(([[z, q], h]) => [d + (l + q) * k, y - h, z]), [k, 0, 0]);
    }
  }
}

export function floor({ b, room, iw, x0, doors, plain, ...car }, to) {
  b.use(room.floor, KIND.vinyl, INSIDE).box(x0, to, DECK - 0.02, DECK, -iw, iw, 'Y');
  if (room.floorBand !== undefined) {
    b.use(room.floorBand, KIND.vinyl, INSIDE);
    for (const d of doors) b.box(d - 0.92, d + 0.92, DECK - 0.012, DECK + 0.004, -iw, iw, 'Y');
  }
  if (plain) return;
  // Less light gets below the benches, least at the wall.
  for (const [xa, xb] of partsOf({ ...car, x0, doors })) if (row(xa, xb).n) for (const [k, d0, d1] of [[0.62, 0, 0.24], [0.82, 0.24, 0.42]]) for (const s of [-1, 1]) {
    b.use(shade(room.floor, k), KIND.vinyl, INSIDE).box(xa + 0.2, xb - 0.2, DECK, DECK + 0.006, s * (iw - d0), s * (iw - d1), 'Y');
  }
}

// ---------- the wall between two doors ----------

// panes: the windows in it, [{ cx, cy, w, h, r }] with half of their width and height. Round each a dark rubber edge leads from the wall to the glass, at zo.
export function wall({ b, room, iw, plain }, s, xa, xb, panes, zo) {
  const flat = (q) => put(b, q.map(([x, y]) => [x, y, s * iw]), [0, 0, -s]), quad = (p, q, y0, y1) => flat([[p, y0], [q, y0], [q, y1], [p, y1]]);
  b.use(room.wall, KIND.paint, INSIDE);
  if (!panes.length) return void quad(xa, xb, DECK, SLANT);
  if (plain) {
    const { cy, h } = panes[0];
    quad(xa, xb, DECK, cy - h);
    quad(xa, xb, cy + h, SLANT);
    panes.forEach(({ cx, w }, i) => quad(i ? panes[i - 1].cx + panes[i - 1].w : xa, cx - w, cy - h, cy + h));
    return void quad(panes.at(-1).cx + panes.at(-1).w, xb, panes[0].cy - h, panes[0].cy + h);
  }
  const holes = panes.map(({ w, h, r, ...at }) => ({ ...at, w: w + 0.018, h: h + 0.018, r: Math.max(r, 0.08) + 0.018 })), last = holes.length - 1;
  const half = (i) => (holes[i].cx + holes[i].w + holes[i + 1].cx - holes[i + 1].w) / 2; // the middle between two windows
  holes.forEach((h, i) => wallWithHole(flat, i ? half(i - 1) : xa, i < last ? half(i) : xb, DECK, SLANT, h, 2));
  if (room.surround !== undefined) {
    b.use(room.surround, KIND.paint, INSIDE);
    for (const { cx, cy, w, h, r } of holes) {
      const a = rrect(w + 0.055, h + 0.05, r + 0.05, 2), c = rrect(w, h, r, 2);
      a.forEach((p, i) => { const j = (i + 1) % a.length; put(b, [p, a[j], c[j], c[i]].map(([x, y]) => [cx + x, cy + y, s * (iw - 0.004)]), [0, 0, -s]); });
    }
  }
  if (room.posters) {
    const n = Math.floor((xb - xa - 0.4) / 1.45), at = slantOf(s, iw), piece = (x, w, t0, t1, out) => put(b, [[x - w, t0], [x + w, t0], [x + w, t1], [x - w, t1]].map(([q, t]) => at(q, t, out)), [0, -1, -s]);
    for (let i = 0; i < n; i++) {
      const x = (xa + xb) / 2 + (i - (n - 1) / 2) * 1.45, k = i + (s > 0 ? 1 : 0), [one, two] = [room.posters[k % 3], room.posters[(k + 1) % 3]];
      b.use(one, KIND.paint, { lit: 0.8 });
      piece(x, 0.64, 0.12, 0.88, 0.006);
      b.use(two, KIND.paint, { lit: 0.8 });
      piece(x + 0.3, 0.26, 0.2, 0.8, 0.01);
      b.use(shade(one, 1.5), KIND.paint, { lit: 0.8 });
      piece(x - 0.32, 0.24, 0.58, 0.72, 0.01);
      piece(x - 0.38, 0.18, 0.34, 0.42, 0.01);
    }
  }
  b.use(room.frame ?? RUBBER, KIND.paint, { lit: 0.4 });
  for (const h of holes) {
    edging(b, h, s * iw, s * (zo + 0.018), 0.03); // a little past the pane, or one sees past its end between the glass and the wall outside
    if (!room.bar) continue; // the upper part of the window can be opened: a bar runs across
    const y = h.cy - h.h + h.h * 2 * room.bar;
    for (const [z, way] of [[zo - 0.012, -s], [zo + 0.006, s]]) put(b, [[h.cx - h.w, y - 0.016, s * z], [h.cx + h.w, y - 0.016, s * z], [h.cx + h.w, y + 0.016, s * z], [h.cx - h.w, y + 0.016, s * z]], [0, 0, way]);
  }
}

// The rubber round a pane: from the hole in the wall at z0 to the glass at z1, where it is narrower by `wide`.
function edging(b, { cx, cy, w, h, r }, z0, z1, wide) {
  const a = rrect(w, h, r, 2), c = rrect(w - wide, h - wide, Math.max(0.01, r - wide), 2), s = Math.sign(z1);
  a.forEach(([x, y], i) => {
    const j = (i + 1) % a.length;
    if (Math.hypot(a[j][0] - x, a[j][1] - y) < 1e-6) return;
    put(b, [[cx + x, cy + y, z0], [cx + a[j][0], cy + a[j][1], z0], [cx + c[j][0], cy + c[j][1], z1], [cx + c[i][0], cy + c[i][1], z1]], [-x, -y, -s * 0.3]);
  });
}

// ---------- benches ----------

// A moulded seat: distance from the wall and height above the floor, from the top of the back over the hollow to the rounded front edge.
const SEAT = [[0.035, 0.90], [0.038, 0.845], [0.05, 0.72], [0.085, 0.54], [0.135, 0.455], [0.215, 0.428], [0.43, 0.442], [0.472, 0.42], [0.47, 0.352]];
const upOf = (profile) => profile.map(([d, y], i) => {
  const [a, b] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; // away from the wall, up
});
const SEAT_UP = upOf(SEAT);

// How many seats fit between two doors, and how wide each is.
export function row(xa, xb) {
  const l = xb - xa - 0.24, n = l < 0.9 ? 0 : Math.max(1, Math.floor(l / 0.46));
  return { n, w: l / n };
}

// One bench on the side s, from xa to xb. at: which of the parts between the doors it is. doorA, doorB: is there a door at this end of it?
export function bench(car, s, xa, xb, at, doorA, doorB) {
  if (car.room.bench === 'rows') return void chairs(car, s, xa, xb, doorA, doorB);
  const { b, g, room, iw, plain } = car, { n, w } = row(xa, xb), place = sideOf(s, iw), kind = room.bench;
  if (!n) return;
  const steel = kind === 'steel', moulded = kind === 'moulded', P = SEAT, U = SEAT_UP, x0 = xa + 0.12, x1 = xb - 0.12;
  const { seats, first, benches } = room, colours = Array.from({ length: n }, (_, i) => (benches ? benches[(at + (s > 0 ? 1 : 0)) % benches.length] : first !== undefined && (i === 0 || i === n - 1) ? first : seats[i % seats.length]));
  const flat = (four, to) => put(b, four.map(place), to);
  if (plain) { // from some way off: the seats between both ends in one piece, in the mean of their colours
    const line = [0, 4, 7].map((j) => P[j]), ends = first !== undefined && n > 2 ? 1 : 0, mean = benches ? colours[0] : mixOf(colours.slice(ends, n - ends));
    for (const [i, k, color] of [...(ends ? [[0, 1, first], [n - 1, n, first]] : []), [ends, n - ends, mean]]) {
      b.use(color, KIND.shell, INSIDE);
      for (let j = 1; j < line.length; j++) {
        const [p, q] = [line[j - 1], line[j]], four = [[x0 + i * w, p[1], p[0]], [x0 + k * w, p[1], p[0]], [x0 + k * w, q[1], q[0]], [x0 + i * w, q[1], q[0]]];
        put(b, four.map(place), [0, 0.5, -s], null, four.map(([x, , d]) => [x, s * (iw - d)]));
      }
    }
    b.use(moulded ? room.wall : 0x3f4549, KIND.paint, { lit: 0.35 });
    return void flat([[x0, 0.42, 0.47], [x1, 0.42, 0.47], [x1, 0, moulded ? 0.4 : 0.08], [x0, 0, moulded ? 0.4 : 0.08]], [0, 0, -s]);
  }
  // The upper corners of a back are round, and the light falls on every seat as on a dish.
  const gap = steel ? 0 : 0.005, lean = steel ? 0.34 : 0.24, dirOf = (j, l) => unit([l, U[j][1], -s * U[j][0]]), cut = (j) => (steel ? 0 : j === 0 ? 0.05 : j === 1 ? 0.012 : 0);
  for (let i = 0; i < n; i++) {
    const p = x0 + i * w + gap, q = x0 + (i + 1) * w - gap;
    b.use(colours[i], KIND.shell, INSIDE);
    for (let j = 1; j < P.length; j++) {
      const four = [[p + cut(j - 1), j - 1], [q - cut(j - 1), j - 1], [q - cut(j), j], [p + cut(j), j]].map(([x, k]) => [x, P[k][1], P[k][0]]);
      put(b, four.map(place), [0, U[j][1] + U[j - 1][1], -s * (U[j][0] + U[j - 1][0])], [dirOf(j - 1, lean), dirOf(j - 1, -lean), dirOf(j, -lean), dirOf(j, lean)], four.map(([x, , d]) => [x, s * (iw - d)]));
    }
  }
  if (!steel) { // a dark groove between two seats, just below them, and a dark edge round the top of every back
    const under = (k) => P.map(([d, y], j) => [y - U[j][1] * k, d - U[j][0] * k]), groove = under(0.004), rim = under(0.026);
    for (let i = 1; i < n; i++) {
      const x = x0 + i * w;
      b.use(shade(colours[i], 0.42), KIND.paint, INSIDE);
      for (let j = 3; j < P.length; j++) flat([[x - 0.02, ...groove[j - 1]], [x + 0.02, ...groove[j - 1]], [x + 0.02, ...groove[j]], [x - 0.02, ...groove[j]]], [0, U[j][1], -s * U[j][0]]);
    }
    b.use(moulded ? shade(room.wall, 0.8) : 0x25292c, KIND.paint, INSIDE);
    for (let i = 0; i < n; i++) {
      const p = x0 + i * w, q = p + w, top = P[0][1] + 0.012;
      flat([[p, P[2][1] - 0.02, 0.03], [p, P[1][1] + 0.004, 0.025], [p + 0.05, top, 0.025], [q - 0.05, top, 0.025], [q, P[1][1] + 0.004, 0.025], [q, P[2][1] - 0.02, 0.03]], [0, 0, -s]);
    }
    if (!moulded) for (const [x, k] of [[x0, -1], [x1, 1]]) { // the ends show how thick the shell is
      b.use(shade(colours[k < 0 ? 0 : n - 1], 0.7), KIND.paint, INSIDE);
      for (let j = 2; j < P.length; j++) flat([[x - k * 0.004, P[j - 1][1], P[j - 1][0]], [x - k * 0.004, P[j][1], P[j][0]], [x - k * 0.004, ...rim[j]], [x - k * 0.004, ...rim[j - 1]]], [k, 0, 0]);
      b.use(0x3a3f43, KIND.paint, { lit: 0.3 }); // and below it the end is closed
      flat([[0.29, 0.02], [0.352, 0.47], rim[7], rim[5], rim[4], rim[3], rim[2]].map(([y, d]) => [x - k * 0.006, y, d]), [k, 0, 0]);
    }
  }
  // Below it: a white box that stands on the floor, or nothing but the wall, a strip of steel at its foot and with some lines a light.
  if (moulded) {
    b.use(shade(room.wall, 0.94), KIND.paint, { lit: 0.45 });
    flat([[x0, 0.36, 0.466], [x1, 0.36, 0.466], [x1, 0.012, 0.4], [x0, 0.012, 0.4]], [0, 0, -s]);
  } else {
    b.use(0x3a3f43, KIND.paint, { lit: 0.25 });
    flat([[x0, 0.352, 0.47], [x1, 0.352, 0.47], [x1, 0.29, 0.02], [x0, 0.29, 0.02]], [0, -1, 0]);
    if (room.foot) { b.use(room.foot, 0, { glow: 0.5 }); flat([[x0 + 0.25, 0.19, 0.006], [x1 - 0.25, 0.19, 0.006], [x1 - 0.25, 0.135, 0.006], [x0 + 0.25, 0.135, 0.006]], [0, 0, -s]); }
    b.use(STEEL, KIND.steel, { lit: 0.35 });
    flat([[x0, 0.11, 0.01], [x1, 0.11, 0.01], [x1, 0, 0.09], [x0, 0, 0.09]], [0, 0.5, -s]);
  }
  for (const [x, k, door] of [[x0, -1, doorA], [x1, 1, doorB]]) {
    if (steel) side(b, place, s, room.side, P.map(([d, y]) => [d + 0.02, y + 0.022]), x, k, 0.05, [[0.42, 0.3], [0.1, 0.12]], [0.05, 0.36]);
    else if (moulded) side(b, place, s, room.wall, CURVE, x, k, 0.09, [[0.5, 0.01]], [0.1, 0.3]);
    if (door && !moulded) screen(b, g, room, s, iw, x + k * 0.06, k);
  }
}

// ---------- seats that look along the car ----------

// A chair: metres ahead of the hips and height above the floor, from the top of its back down to the front edge, and the outside of its shell.
const CHAIR = [[-0.335, 1.21], [-0.292, 1.165], [-0.262, 0.95], [-0.235, 0.76], [-0.185, 0.57], [-0.105, 0.47], [0.06, 0.442], [0.195, 0.456], [0.246, 0.438], [0.262, 0.4]];
const SHELL = [[-0.335, 1.21], [-0.372, 1.13], [-0.352, 0.93], [-0.32, 0.72], [-0.27, 0.52], [-0.17, 0.4], [0.06, 0.355], [0.19, 0.345], [0.225, 0.35], [0.24, 0.36]];
const CHAIR_UP = upOf(CHAIR), SHELL_UP = upOf(SHELL), SEATS = [[0.05, 0.49], [0.5, 0.94]]; // SEATS: from the wall to the aisle, the one at the window and the one beside it

// Where they stand between xa and xb: seats: [x of the hips, the way they look (1: +x), two side by side]. poles: beside two backs. boxes: what the pairs stand on.
function groups(xa, xb, doorA, doorB) {
  if (doorA && doorB) { // in fours: two on each side of the aisle, who look at each other
    const a = xa + 0.14, m = Math.max(1, Math.round((xb - xa - 0.28) / 1.78)), l = (xb - xa - 0.28) / m, each = Array.from({ length: m }, (_, i) => a + i * l);
    return { seats: each.flatMap((x) => [[x + 0.37, 1, false], [x + l - 0.37, -1, false]]), poles: each.slice(1), boxes: [] };
  }
  const k = doorA ? 1 : -1, end = doorA ? xb : xa, at = (q) => end - k * q; // k: the way from the door to the end of the car
  if (xb - xa < 2.4) return { seats: [[at(0.44), -k, false]], poles: [], boxes: [] };
  return { seats: [[at(0.44), -k, true], [at(1.42), k, true], [at(2.16), -k, true]], poles: [], boxes: [[at(0), at(0.68)], [at(1.18), at(2.4)]] };
}

function chairs({ b, room, iw, plain }, s, xa, xb, doorA, doorB) {
  const place = sideOf(s, iw), { seats, boxes } = groups(xa, xb, doorA, doorB), color = room.seats[0], dark = shade(color, 0.86);
  for (const [x, f, two] of seats) {
    const at = (u, y, d) => place([x + f * u, y, d]), D = SEATS[two ? 1 : 0][1], use = (paint, soft) => b.use(paint, soft ? KIND.fabric : KIND.paint, INSIDE);
    if (plain) {
      const strip = (p, q, paint, to) => { use(paint); put(b, [[...p, SEATS[0][0]], [...p, D], [...q, D], [...q, SEATS[0][0]]].map((c) => at(...c)), to); };
      strip([-0.32, 1.2], [-0.13, 0.47], color, [f, 0.2, 0]);
      strip([-0.13, 0.47], [0.25, 0.44], color, [0, 1, 0]);
      strip([-0.34, 1.2], [-0.25, 0.4], room.shell, [-f, 0, 0]);
      use(room.shell);
      put(b, [[-0.32, 1.2], [-0.13, 0.48], [0.25, 0.45], [0.25, 0.38], [-0.25, 0.4]].map(([u, y]) => at(u, y, D)), [0, 0, -s]);
      continue;
    }
    // The cloth of each seat: the light falls on it as on a dish, the upper corners are round.
    for (const [d0, d1] of two ? SEATS : [SEATS[0]]) for (let j = 1; j < CHAIR.length; j++) {
      const cut = (i) => (i === 0 ? 0.05 : i === 1 ? 0.012 : 0), dir = (i, lean) => unit([f * CHAIR_UP[i][0], CHAIR_UP[i][1], s * lean]);
      use(j < 3 ? dark : color, true);
      put(b, [[j - 1, d0 + cut(j - 1)], [j - 1, d1 - cut(j - 1)], [j, d1 - cut(j)], [j, d0 + cut(j)]].map(([i, d]) => at(...CHAIR[i], d)), [f * (CHAIR_UP[j][0] + CHAIR_UP[j - 1][0]), CHAIR_UP[j][1] + CHAIR_UP[j - 1][1], 0],
        [dir(j - 1, -0.22), dir(j - 1, 0.22), dir(j, 0.22), dir(j, -0.22)]);
      if (j === 2) { use(shade(color, 0.5)); put(b, [[0, d0 + 0.02], [0, d1 - 0.02], [1, d1 - 0.02], [1, d0 + 0.02]].map(([i, d]) => at(CHAIR[2][0] + 0.004 + i * 0.002, 0.957 - i * 0.012, d)), [f, 0, 0]); } // the seam below the part for the head
    }
    if (two) { // what one sees between the two: the notch between their heads, and the slit from there to the front edge
      use(dark);
      put(b, [[0.94, 0.42], [0.94, 0.57], [1.205, 0.57], [1.205, 0.42]].map(([y, d]) => at(-0.338, y, d)), [f, 0, 0]);
      use(shade(color, 0.4));
      for (let j = 2; j < CHAIR.length; j++) put(b, [[j - 1, 0.478], [j - 1, 0.512], [j, 0.512], [j, 0.478]].map(([i, d]) => at(CHAIR[i][0] - 0.007 * CHAIR_UP[i][0], CHAIR[i][1] - 0.007 * CHAIR_UP[i][1], d)), [f * (CHAIR_UP[j][0] + CHAIR_UP[j - 1][0]), CHAIR_UP[j][1] + CHAIR_UP[j - 1][1], 0]);
    }
    // Its shell from behind, and the side to the aisle.
    for (let j = 1; j < CHAIR.length; j++) {
      use(j < 3 ? dark : room.shell, j < 3);
      const cut = (i) => (i === 0 ? 0.05 : i === 1 ? 0.012 : 0), dir = (i) => [-f * SHELL_UP[i][0], -SHELL_UP[i][1], 0];
      if (j < 6) put(b, [[j - 1, SEATS[0][0] + cut(j - 1)], [j - 1, D - cut(j - 1)], [j, D - cut(j)], [j, SEATS[0][0] + cut(j)]].map(([i, d]) => at(...SHELL[i], d)), [-f, -0.1, 0], [dir(j - 1), dir(j - 1), dir(j), dir(j)]);
      put(b, [[CHAIR[j - 1], j - 1], [CHAIR[j], j], [SHELL[j], j], [SHELL[j - 1], j - 1]].map(([[u, y], i]) => at(u, y, D - cut(i))), [0, 0, -s]);
      if (j < 5) put(b, [[CHAIR[j - 1], j - 1], [CHAIR[j], j], [SHELL[j], j], [SHELL[j - 1], j - 1]].map(([[u, y], i]) => at(u, y, SEATS[0][0] + cut(i))), [0, 0, s]);
    }
    use(room.shell);
    put(b, [[CHAIR.at(-1), SEATS[0][0]], [CHAIR.at(-1), D], [SHELL.at(-1), D], [SHELL.at(-1), SEATS[0][0]]].map(([[u, y], d]) => at(u, y, d)), [f, -0.2, 0]);
    // A handle at the upper corner, and a leg.
    b.use(room.grab ?? shade(room.shell, 1.05), KIND.paint, INSIDE);
    pipe(b, [[D - 0.12, 1.2], [D - 0.015, 1.205], [D + 0.022, 1.165], [D + 0.022, 1.0], [D - 0.005, 0.93]].map(([d, y]) => at(-0.34, y, d)), 0.012, 4);
    if (two) continue;
    b.use(room.box, KIND.paint, { lit: 0.42 });
    const [p, q] = [at(-0.13, 0, D - 0.16), at(0.11, 0.39, D - 0.05)];
    b.box(p[0], q[0], p[1], q[1], p[2], q[2], s > 0 ? 'xXz' : 'xXZ');
  }
  b.use(room.box, KIND.paint, { lit: 0.42 });
  for (const [p, q] of boxes) b.box(p, q, DECK, DECK + 0.375, s * iw, s * (iw - SEATS[1][1] + 0.015), s > 0 ? 'xXYz' : 'xXYZ');
}

// Every seat of a car: { x, z, face }. face: the way somebody looks who sits there, 0 is +x.
export function places({ room, iw, ...car }) {
  return partsOf(car).flatMap(([xa, xb], i, parts) => [-1, 1].flatMap((s) => {
    if (room.bench === 'rows') return groups(xa, xb, i > 0, i < parts.length - 1).seats.flatMap(([x, f, two]) => (two ? SEATS : [SEATS[0]]).map(([d0, d1]) => ({ x, z: s * (iw - (d0 + d1) / 2), face: f > 0 ? 0 : Math.PI })));
    const { n, w } = row(xa, xb);
    return Array.from({ length: n }, (_, k) => ({ x: xa + 0.12 + (k + 0.5) * w, z: s * (iw - 0.29), face: (-s * Math.PI) / 2 }));
  }));
}

// Racks for the luggage over the windows: a rail along the wall, a clear shelf and a tube in front of it, whose ends bend back to the wall.
export function racks(car) {
  const { b, g, room, iw, plain } = car;
  if (room.rack === undefined) return;
  partsOf(car).forEach(([xa, xb], i, all) => {
    const p = xa + (i ? 0.3 : 0.12), q = xb - (i < all.length - 1 ? 0.3 : 0.12), n = Math.max(1, Math.round((q - p) / 1.8));
    if (q - p < (plain ? 4 : 0.6)) return;
    for (const s of [-1, 1]) {
      const place = sideOf(s, iw);
      if (plain) { b.use(room.rack, KIND.steel, BAR); pipe(b, [[p, 1.82, 0.4], [q, 1.82, 0.4]].map(place), 0.02, 3); continue; }
      b.use(shade(room.rack, 0.72), KIND.paint, INSIDE);
      put(b, [[p, 1.725, 0.012], [q, 1.725, 0.012], [q, 1.79, 0.05], [p, 1.79, 0.05]].map(place), [0, -0.3, -s]);
      b.use(room.rack, KIND.steel, BAR);
      pipe(b, [[p, 1.77, 0.03], [p, 1.8, 0.3], [p + 0.03, 1.815, 0.375], [p + 0.1, 1.82, 0.4], [q - 0.1, 1.82, 0.4], [q - 0.03, 1.815, 0.375], [q, 1.8, 0.3], [q, 1.77, 0.03]].map(place), 0.018, 5);
      for (let k = 1; k < n; k++) { const x = p + ((q - p) * k) / n; pipe(b, [[x, 1.765, 0.03], [x, 1.81, 0.39]].map(place), 0.011, 4); }
      g.use(0xdfe8e4, KIND.glass, { glow: 0.05 });
      g.face([[p + 0.02, 1.795, 0.055], [q - 0.02, 1.795, 0.055], [q - 0.02, 1.832, 0.39], [p + 0.02, 1.832, 0.39]].map(place));
    }
  });
}

// The side of a moulded bench, from the wall down to its front corner: [[metres from the wall, height], ...].
const CURVE = [[0.02, 1.1], [0.1, 1.05], [0.17, 0.93], [0.24, 0.76], [0.33, 0.6], [0.43, 0.5], [0.52, 0.45]];

// A thick side of a bench: line is its upper edge, below: what closes it further down, mid: a place in it from which one sees all its corners.
// k: the way it looks away from the bench.
function side(b, place, s, color, line, x, k, thick, below, mid) {
  const ring = [[0, line[0][1]], ...line, ...below, [0, below.at(-1)[1]]], U = upOf(line), out = x + k * thick;
  b.use(color, KIND.paint, INSIDE);
  for (const [at, way] of [[out, k], [x, -k]]) ring.forEach((p, i) => put(b, [mid, p, ring[(i + 1) % ring.length]].map(([d, y]) => place([at, y, d])), [way, 0, 0]));
  const edge = (p, q, dirs, to) => put(b, [[x, p[1], p[0]], [out, p[1], p[0]], [out, q[1], q[0]], [x, q[1], q[0]]].map(place), to, dirs);
  for (let j = 1; j < line.length; j++) {
    const [m, n] = [j - 1, j].map((i) => [0, U[i][1], -s * U[i][0]]);
    edge(line[j - 1], line[j], [m, m, n, n], [0, U[j][1] + 0.01, -s * U[j][0]]);
  }
  edge(line.at(-1), below[0], null, [0, 0, -s]);
}

// What stands between the end of a bench and the door. k: the way to the door.
function screen(b, g, room, s, iw, x) {
  const place = sideOf(s, iw), pane = (pts, print = 0, to = x) => { if (!print) g.use(room.pane ?? 0xcfdfe4, KIND.glass, { glow: 0.03 }); g.face(pts.map(([y, d]) => place([to, y, d])), null, print ? pts.map(([y, d]) => [d, y]) : null); };
  // A thick panel: pts its outline, the last `open` of its edges are not made.
  const panel = (pts, color, edge, thick = 0.012, open = 2) => {
    b.use(color, KIND.paint, INSIDE);
    for (const way of [-1, 1]) put(b, pts.map(([y, d]) => place([x + way * thick, y, d])), [way, 0, 0]);
    b.use(edge, KIND.paint, INSIDE);
    for (let i = 0; i < pts.length - open; i++) { const [p, q] = [pts[i], pts[i + 1]]; put(b, [[x - thick, ...p], [x + thick, ...p], [x + thick, ...q], [x - thick, ...q]].map(place), [0, Math.abs(q[1] - p[1]), -s * Math.abs(p[0] - q[0]) - s * 1e-3]); }
  };
  if (room.screen === 'glass') {
    const shape = [[0.36, 0.03], [0.36, 0.4], [0.42, 0.45], [1.5, 0.45], [1.68, 0.4], [1.8, 0.26], [1.8, 0.03]];
    pane(shape);
    if (room.print === 'cells') { g.use(0x3d5a5c, KIND.cells, { glow: 0.35 }); pane(shape, 1, x + 0.002); }
    if (room.print === 'dots') { // bands that sweep from the wall down to the pole, each a little steeper
      g.use(0x8d9a93, KIND.dots, { glow: 0.55 });
      for (const [y0, y1, y2, wide] of [[1.72, 1.42, 1.3, 0.07], [1.36, 0.98, 0.78, 0.16], [1.12, 0.74, 0.52, 0.16], [0.88, 0.54, 0.38, 0.14]]) {
        pane([[y0, 0.03], [y0 - wide, 0.03], [y1 - wide, 0.22], [y1, 0.22]], 1, x + 0.002);
        pane([[y1, 0.22], [y1 - wide, 0.22], [Math.max(0.42, y2 - wide), 0.45], [y2, 0.45]], 1, x + 0.002);
      }
    }
  }
  else if (room.screen === 'panel') { // a white panel down to the floor, glass above it
    panel([[0.92, 0], [0.92, 0.05], [0.8, 0.28], [0.73, 0.47], [0.02, 0.47], [0.02, 0]], 0xe2e2de, 0xc3c7c8);
    pane([[0.93, 0.01], [0.81, 0.28], [0.74, 0.46], [1.33, 0.4], [1.33, 0.01]]);
  } else if (room.screen === 'box') { // a white box with a field in it, clear glass on it that the pole holds
    const box = 0xe9e8e4, field = [[0.44, 0.09], [0.44, 0.37], [0.4, 0.41], [0.12, 0.41], [0.12, 0.09]];
    panel([[0.56, 0], [0.56, 0.43], [0.53, 0.48], [0.02, 0.48], [0.02, 0]], box, shade(box, 0.93), 0.035);
    b.use(shade(box, 0.88), KIND.paint, INSIDE);
    for (const way of [-1, 1]) put(b, field.map(([y, d]) => place([x + way * 0.037, y, d])), [way, 0, 0]);
    pane([[0.57, 0.02], [0.57, 0.42], [1.55, 0.42], [1.68, 0.36], [1.84, 0.14], [1.84, 0.02]]);
    b.use(0x8b9194, KIND.paint, INSIDE);
    for (const y of [0.8, 1.3]) { const [p, q] = [place([x - 0.01, y, 0.38]), place([x + 0.01, y + 0.035, 0.44])]; b.box(p[0], q[0], p[1], q[1], p[2], q[2], 'xXY'); }
  } else if (room.screen === 'shield') { // the wall stands out here like a wing, clear glass between it and the pole
    panel([[1.92, 0.02], [1.6, 0.045], [1.36, 0.13], [1.18, 0.21], [0.92, 0.24], [0.7, 0.2], [0.5, 0.1], [0.3, 0.06], [0.3, 0], [1.92, 0]], 0xeef0f0, 0xd6dada);
    pane([[0.55, 0.12], [0.92, 0.24], [1.18, 0.21], [1.36, 0.13], [1.62, 0.05], [1.6, 0.34], [1.42, 0.45], [0.55, 0.45]]);
  }
}

// The panes beside the doors of KLIA Transit fill the space between the wall, the ceiling and the leaning pole.
export function arches(car) {
  const { g, room, iw } = car;
  if (room.screen !== 'arch') return;
  for (const [x] of postsAt(car)) for (const s of [-1, 1]) {
    const line = POSTS.lean.path.map(([y, q]) => [Math.max(y, 0.05), q - 0.012]);
    g.use(room.pane, KIND.glass, { glow: 0.03 }).face([[0.05, 0.01], ...line, [1.82, 0.01]].map(([y, q]) => sideOf(s, iw)([x, y, q])));
  }
}

// ---------- poles ----------

// The pole at the end of a bench: [height over the floor, metres from the wall], from below upwards. low, high: where a coloured sleeve begins and ends.
const POSTS = {
  hook: { path: [[0.33, 0], [0.33, 0.38], [0.36, 0.44], [0.46, 0.47], [1.62, 0.47], [1.95, 0.5], [2.15, 0.52]], low: 0.6, high: 1.5 }, // below it bends to the wall, nothing stands on the floor
  knob: { path: [[0.42, 0.4], [0.5, 0.44], [0.66, 0.47], [1.4, 0.47], [1.6, 0.39], [1.93, 0.12]], low: 0.66, high: 1.36, foot: true }, // from a knob at the corner of the seat up to the slanted panel
  knee: { path: [[0, 0.47], [0.95, 0.47], [1.36, 0.4], [1.55, 0.4], [1.74, 0.47], [1.87, 0.52], [2.15, 0.53]], bar: 1.36, foot: 0.04 }, // its knee leaves room for a head; a bar runs to the wall
  arch: { path: [[0.45, 0.46], [0.75, 0.45], [1.15, 0.45], [1.5, 0.48], [1.75, 0.57], [1.95, 0.72], [2.1, 0.92], [2.17, 1.06]], bar: 1.72 }, // from the corner of the bench in a wide curve over the aisle
  floor: { path: [[0, 0.47], [2.15, 0.47]], foot: 0.04 },
  lean: { path: [[0, 0.54], [1.3, 0.54], [1.58, 0.515], [1.8, 0.465], [1.98, 0.4], [2.15, 0.325]], foot: 0.028 }, // up to the edge of the lamps
  cane: { path: [[0.55, 0.45], [1.55, 0.45], [1.66, 0.425], [1.74, 0.36], [1.92, 0.08]] }, // from a white box, then bent to the wall
  stand: { path: [[0.12, 0.05], [0.15, 0.17], [1.5, 0.17], [1.53, 0.05]] }, // along the pillar beside the door
};
// How far from the wall such a pole is at a height.
const across = (path, y) => { const i = Math.max(1, path.findIndex(([h]) => h >= y)), [h0, q0] = path[i - 1], [h1, q1] = path[i]; return q0 + ((q1 - q0) * (y - h0)) / (h1 - h0 || 1); };
// Where these poles stand: [x, which end of its bench it is, is there a bench at all]
const postsAt = (car) => partsOf(car).flatMap(([xa, xb], i, all) => {
  const seats = car.room.bench === 'rows' || row(xa, xb).n > 0;
  return [...(i ? [[xa + BESIDE - DOOR, -1, seats]] : []), ...(i < all.length - 1 ? [[xb - BESIDE + DOOR, 1, seats]] : [])];
});

// And those between two backs, where the seats look along the car: x.
const betweenOf = (car) => (car.room.post.kind === 'lean' ? partsOf(car).flatMap(([xa, xb], i, all) => groups(xa, xb, i > 0, i < all.length - 1).poles) : []);

export function posts(car) {
  const { b, room, iw, plain } = car, { sleeve, thick = 0.018, fin } = room.post;
  for (const [x, at, seat] of [...postsAt(car), ...betweenOf(car).map((q) => [q, 0, true])]) for (const s of [-1, 1]) {
    const { path, low, high, bar, foot } = seat ? POSTS[room.post.kind] : POSTS.floor, place = sideOf(s, iw);
    const go = (pts, color = STEEL, r = thick, sides = 5) => { b.use(color, KIND.steel, BAR); pipe(b, pts.map(([y, q]) => place([x, y, q])), r, plain ? 3 : sides); };
    if (plain) { go(room.post.kind === 'stand' ? path.slice(1, 3) : [path[0][1] < 0.3 ? path[3] : path[0], path.at(-1)], sleeve); continue; }
    if (sleeve && seat) {
      go([...path.filter(([y]) => y < low), [low, across(path, low)]]);
      go([[low, across(path, low)], [(low + high) / 2, across(path, (low + high) / 2) - 0.006], [high, across(path, high)]], sleeve, thick * 1.25);
      go([[high, across(path, high)], ...path.filter(([y]) => y > high)]);
    } else go(path);
    if (foot === true) { // a round knob
      b.use(STEEL, KIND.steel, BAR);
      pipe(b, [-0.02, 0.02].map((k) => place([x + k, ...path[0]])), 0.032, 8);
      for (const k of [-1, 1]) put(b, Array.from({ length: 8 }, (_, i) => place([x + k * 0.02, path[0][0] + Math.sin((i / 8) * TAU) * 0.032, path[0][1] + Math.cos((i / 8) * TAU) * 0.032])), [k, 0, 0]);
    } else if (foot) go([[0, path[0][1]], [0.02, path[0][1]], [0.03, path[0][1]]], STEEL, [foot, foot, thick]);
    if (bar) go([[bar, 0], [bar, across(path, bar)]], STEEL, thick * 0.85, 5);
    if (fin !== undefined && at) { // a wing that holds the glass
      b.use(fin, KIND.paint, INSIDE);
      const wing = [[0.055, 0.57], [0.05, 0.43], [0.028, 0.3], [0, 0.22], [-0.028, 0.3], [-0.05, 0.43], [-0.055, 0.57]], way = (k, [y, q]) => place([x + k * 0.02, HAND + 0.04 + y, q]);
      for (const k of [-1, 1]) put(b, wing.map((p) => way(k, p)), [k, 0, 0]);
      wing.forEach((p, i) => { const q = wing[(i + 1) % wing.length]; put(b, [way(-1, p), way(1, p), way(1, q), way(-1, q)], i < 3 ? [0, 1, 0] : i < 6 ? [0, -1, 0] : [0, 0, -s]); });
    }
  }
}

// The poles in the aisle. Each stands on the floor and goes up to the ceiling.
const MIDDLE = {
  // Opens like a Y, across the car.
  wye(b, x, color) {
    b.use(color, KIND.steel, BAR);
    pipe(b, [[x, DECK + 0.08, 0], [x, DECK + 1.42, 0]], 0.021, 7);
    for (const k of [-1, 1]) pipe(b, [[0, 1.4], [0.045, 1.52], [0.15, 1.72], [0.2, 1.86], [0.22, 2.0]].map(([z, y]) => [x, DECK + y, k * z]), 0.018, 5);
    b.use(STEEL, KIND.steel, BAR);
    for (const k of [-1, 1]) pipe(b, [[x, DECK + 2.0, k * 0.22], [x, CEIL, k * 0.225]], 0.021, 5);
    pipe(b, [[x, DECK, 0], [x, DECK + 0.09, 0]], 0.027, 7);
  },
  // Opens into three bars with sleeves and closes again.
  spindle(b, x, color) {
    b.use(STEEL, KIND.steel, BAR);
    pipe(b, [[x, DECK, 0], [x, DECK + 0.05, 0], [x, DECK + 0.13, 0], [x, DECK + 0.44, 0]], [0.05, 0.036, 0.02, 0.02], 7);
    pipe(b, [[x, DECK + 1.82, 0], [x, DECK + 2.03, 0], [x, CEIL, 0]], [0.02, 0.022, 0.042], 7);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + 0.5, at = ([r, y]) => [x + r * Math.cos(a), DECK + y, r * Math.sin(a)];
      b.use(STEEL, KIND.steel, BAR);
      pipe(b, [[0.004, 0.42], [0.055, 0.64]].map(at), 0.012, 4);
      pipe(b, [[0.055, 1.6], [0.004, 1.85]].map(at), 0.012, 4);
      b.use(color, KIND.steel, BAR);
      pipe(b, [[0.055, 0.64], [0.088, 0.95], [0.09, 1.25], [0.055, 1.6]].map(at), 0.018, 5);
    }
  },
  // Three bars with sleeves that come out of one pole and go back into it, one of them on it.
  fork(b, x, color) {
    const more = color === STEEL ? 0 : 0.004; // a sleeve is thicker than the pole
    b.use(STEEL, KIND.steel, BAR);
    pipe(b, [[x, DECK, 0], [x, DECK + 0.02, 0], [x, DECK + 0.025, 0], [x, DECK + 0.76, 0]], [0.04, 0.04, 0.019, 0.019], 7);
    pipe(b, [[x, DECK + 1.56, 0], [x, CEIL, 0]], 0.019, 7);
    b.use(color, KIND.steel, BAR);
    pipe(b, [[x, DECK + 0.76, 0], [x, DECK + 1.56, 0]], 0.019 + more, 7);
    for (const k of [-1, 1]) {
      const at = ([z, y]) => [x, DECK + y, k * z];
      b.use(STEEL, KIND.steel, BAR);
      pipe(b, [[0.004, 0.5], [0.07, 0.64], [0.1, 0.76]].map(at), 0.016, 5);
      pipe(b, [[0.1, 1.56], [0.07, 1.74], [0.004, 1.92]].map(at), 0.016, 5);
      b.use(color, KIND.steel, BAR);
      pipe(b, [[0.1, 0.76], [0.107, 1.15], [0.1, 1.56]].map(at), 0.016 + more, 5);
    }
  },
  // Opens into four bars and closes again below the ceiling, on a round foot.
  cage(b, x, color) {
    b.use(color, KIND.steel, BAR);
    pipe(b, [[x, DECK, 0], [x, DECK + 0.06, 0], [x, DECK + 0.07, 0], [x, DECK + 0.74, 0]], [0.04, 0.03, 0.02, 0.02], 7);
    pipe(b, [[x, DECK + 1.86, 0], [x, CEIL, 0]], 0.02, 7);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.4;
      pipe(b, [[0.005, 0.7], [0.075, 0.95], [0.1, 1.3], [0.075, 1.64], [0.005, 1.9]].map(([r, y]) => [x + r * Math.cos(a), DECK + y, r * Math.sin(a)]), 0.0125, 4);
    }
  },
  // A straight pole with a long closed loop round it.
  loop(b, x, color) {
    b.use(color, KIND.steel, BAR);
    pipe(b, [[x, DECK, 0], [x, DECK + 0.02, 0], [x, DECK + 0.025, 0], [x, CEIL, 0]], [0.045, 0.045, 0.019, 0.019], 7);
    pipe(b, rrect(0.16, 0.47, 0.06, 2).map(([z, y]) => [x, DECK + 1.2 + y, z]), 0.016, 5, true);
  },
};

// How far a pole of each kind reaches from its middle at the height of a body.
const BROAD = { wye: 0.02, spindle: 0.11, fork: 0.125, cage: 0.115, loop: 0.175 };

// Where the poles in the aisle stand: [x, kind, colour].
function middlesOf({ door, bay } = {}, doors) {
  const [kind, color, n = 1] = bay ?? [];
  return [...(door ? doors.map((d) => [d, ...door]) : []), ...(bay ? doors.slice(1).flatMap((d, i) => Array.from({ length: n }, (_, k) => [doors[i] + ((d - doors[i]) * (k + 1)) / (n + 1), kind, color])) : [])];
}

export function middle({ b, room, doors, plain }) {
  for (const [x, kind, color] of middlesOf(room.middle, doors)) {
    if (!plain) { MIDDLE[kind](b, x, color); continue; }
    b.use(color, KIND.steel, BAR);
    pipe(b, [[x, DECK, 0], [x, CEIL, 0]], 0.022, 3);
  }
}

// ---------- rails and straps ----------

// Where the rails run and the straps hang along the car, on both sides alike: { rails: [[from, to], ...], frames: [[from, to], ...], straps: [x, ...] }.
function hanging({ room, x0, x1, doors }) {
  const { rail, every = 0.5 } = room, rails = [], frames = [], straps = [];
  const fill = (a, b) => { const l = b - a - 0.6, n = l < 0 ? 0 : Math.floor(l / every) + 1; for (let i = 0; i < n; i++) straps.push((a + b) / 2 + (i - (n - 1) / 2) * every); };
  if (rail === 'oval') { rails.push([x0 + 0.7, x1 - 0.7]); fill(...rails[0]); }
  if (rail === 'bay' || rail === 'frame') partsOf({ x0, x1, doors }).forEach(([xa, xb], i, all) => {
    const a = xa + (i ? BESIDE - DOOR : 0.3), b = xb - (i < all.length - 1 ? BESIDE - DOOR : 0.3), n = Math.max(1, Math.round((b - a) / 1.9));
    if (b - a < 0.9) return;
    if (rail === 'bay') { rails.push([a, b]); fill(a, b); return; }
    for (let k = 0; k < n; k++) { const m = a + ((k + 0.5) * (b - a)) / n; frames.push([m - 0.46, m + 0.46]); straps.push(m - 0.28, m, m + 0.28); }
  });
  return { rails, frames, straps };
}

const LOW = 1.6; // the lower end of every handle, over the floor
// b, g: solid and glass, x along the car, z across it. All hang across the car, so that one sees their shape on the way along the aisle.
const STRAPS = {
  // A handle with four corners on a dark band with a coloured clip.
  grip(b, g, x, z, { grip }) {
    b.use(0x1d2023, KIND.cloth, INSIDE);
    ribbon(b, [[x, DECK + 1.79, z - 0.014], [x, DECK + 1.79, z + 0.014], [x, DECK + 1.875, z + 0.014], [x, DECK + 1.875, z - 0.014]]);
    b.use(grip, KIND.paint, INSIDE);
    b.box(x - 0.009, x + 0.009, DECK + 1.755, DECK + 1.8, z - 0.02, z + 0.02, 'xXzZ');
    pipe(b, [[-0.044, 1.755], [0.044, 1.755], [0.064, 1.66], [0.046, 1.61], [-0.046, 1.61], [-0.064, 1.66]].map(([q, y]) => [x, DECK + y, z + q]), 0.0105, 3, true);
  },
  // Three corners.
  three(b, g, x, z, { grip }) {
    b.use(0x1d2023, KIND.cloth, INSIDE);
    ribbon(b, [[x, DECK + 1.75, z - 0.012], [x, DECK + 1.75, z + 0.012], [x, DECK + 1.875, z + 0.012], [x, DECK + 1.875, z - 0.012]]);
    b.use(grip, KIND.paint, INSIDE);
    pipe(b, [[-0.014, 1.755], [0.014, 1.755], [0.07, 1.64], [0.05, 1.61], [-0.05, 1.61], [-0.07, 1.64]].map(([q, y]) => [x, DECK + y, z + q]), 0.0105, 3, true);
  },
  // A thin loop like a drop, with a clip at the rail.
  drop(b, g, x, z, { grip }) {
    b.use(0x23306f, KIND.paint, INSIDE).box(x - 0.012, x + 0.012, DECK + 1.79, DECK + 1.85, z - 0.013, z + 0.013, 'xXzZ');
    b.use(grip, KIND.paint, INSIDE);
    pipe(b, [[0, 1.8], [0.034, 1.71], [0.05, 1.65], [0.03, 1.612], [-0.03, 1.612], [-0.05, 1.65], [-0.034, 1.71]].map(([q, y]) => [x, DECK + y, z + q]), 0.008, 3, true);
  },
  // A clear card on a short band, with a bar for the hand at its lower edge.
  card(b, g, x, z, { band, grip }) {
    b.use(band, KIND.cloth, INSIDE);
    ribbon(b, [[x, DECK + 1.775, z - 0.013], [x, DECK + 1.775, z + 0.013], [x, DECK + 1.875, z + 0.013], [x, DECK + 1.875, z - 0.013]]);
    g.use(0xdce8ec, KIND.glass, { glow: 0.14 });
    g.face([[x, DECK + 1.615, z - 0.056], [x, DECK + 1.615, z + 0.056], [x, DECK + 1.785, z + 0.048], [x, DECK + 1.785, z - 0.048]]);
    b.use(grip, KIND.paint, INSIDE);
    pipe(b, [[-0.054, 1.67], [-0.05, 1.612], [0.05, 1.612], [0.054, 1.67]].map(([q, y]) => [x, DECK + y, z + q]), 0.0065, 3);
  },
};

export function rails(car) {
  const { b, g, room, iw, doors, plain } = car, { rails: long, frames, straps } = hanging(car), z = iw - (room.hang ?? HANG), y = DECK + RAIL_HIGH;
  b.use(STEEL, KIND.steel, BAR);
  if (room.ring && !plain) for (const d of doors) {
    pipe(b, rrect(0.52, 0.19, 0.07, 1).map(([x, w]) => [d + x, DECK + 1.93, w]), 0.017, 5, true);
    for (const x of [-0.4, 0.4]) for (const w of [-0.19, 0.19]) pipe(b, [[d + x, DECK + 1.93, w], [d + x, CEIL, w]], 0.013, 3);
  }
  if (room.rail === 'oval') for (const [p, q] of long) {
    const l = (q - p) / 2, m = (p + q) / 2;
    pipe(b, rrect(l, z, 0.3, plain ? 1 : 3).map(([x, w]) => [m + x, y, w]), 0.016, plain ? 3 : 6, true);
    for (let i = 0; i < 4; i++) { const x = p + 0.5 + ((q - p - 1) * i) / 3; pipe(b, [[x, y, -z], [x, y, z]], 0.013, plain ? 3 : 5); if (!plain) pipe(b, [[x, y, 0], [x, CEIL, 0]], 0.013, 5); }
  }
  for (const s of [-1, 1]) {
    b.use(STEEL, KIND.steel, BAR);
    if (room.rail === 'bay') for (const [p, q] of long) {
      if (plain) { pipe(b, [[p, y, s * z], [q, y, s * z]], 0.016, 3); continue; }
      // Its ends go into the poles beside the doors, where these stand up to the ceiling, or up to the ceiling themselves.
      const { path } = POSTS[room.post.kind], tall = path.at(-1)[1] > 0.45 && room.post.kind !== 'arch', pole = s * (iw - across(path, RAIL_HIGH));
      const tip = (x, k) => (tall && doors.some((d) => Math.abs(Math.abs(d - x) - BESIDE) < 1e-6) ? [[x, y, pole], [x + k * 0.1, y, s * z]] : [[x + k * 0.04, CEIL, s * z], [x + k * 0.04, y + 0.07, s * z], [x + k * 0.1, y, s * z]]);
      pipe(b, [...tip(p, 1), ...tip(q, -1).reverse()], 0.016, 5);
      const n = Math.max(1, Math.round((q - p) / 1.7));
      for (let i = 0; i < n; i++) { const x = p + ((q - p) * (i + 0.5)) / n; pipe(b, [[x, y, s * z], [x, CEIL, s * z]], 0.013, 4); }
    }
    for (const [p, q] of frames) {
      if (plain) { pipe(b, [[p, y, s * z], [q, y, s * z]], 0.02, 3); continue; }
      // A long loop that leans: its lower bar carries the cards, two posts hold the upper one.
      pipe(b, rrect((q - p) / 2, 0.09, 0.055, 1).map(([x, v]) => [(p + q) / 2 + x, y + 0.045 + v * 0.5, s * (z - v * 0.86 - 0.0774)]), 0.017, 5, true);
      for (const x of [p + 0.24, q - 0.24]) pipe(b, [[x, y + 0.09, s * (z - 0.155)], [x, CEIL, s * (z - 0.155)]], 0.017, 5);
    }
    if (!plain && STRAPS[room.strap]) for (const x of straps) STRAPS[room.strap](b, g, x, s * z, room);
  }
}

// What people who stand in such a car can hold on to: straps: where they hang along both rails, high: how high over the floor a hand holds them, rail: how
// far from the middle the rails are, poles: x along the car and z across it, one after the other, middle: those of them that stand in the aisle (only x).
export function holds(car) {
  const { room, iw, doors } = car, aisle = middlesOf(room.middle, doors).map(([x]) => x), kindOf = (seat) => POSTS[seat ? room.post.kind : 'floor'].path;
  return {
    straps: STRAPS[room.strap] ? hanging(car).straps : [], high: LOW, rail: room.rail ? iw - (room.hang ?? HANG) : FAR, middle: aisle,
    poles: [...[...postsAt(car), ...betweenOf(car).map((x) => [x, 0, true])].flatMap(([x, , seat]) => { const z = iw - across(kindOf(seat), HAND); return [x, z, x, -z]; }), ...aisle.flatMap((x) => [x, 0])],
  };
}

// Where one can walk in such a car. side: so far from the middle, beside the benches or the single seats; tight: beside two seats next to each other, which stand
// at narrow: [[from, to], ...]; poles: x of those in the aisle; clear: so far from them one goes past.
export function ways(car) {
  const { room, iw, doors } = car, rows = room.bench === 'rows', poles = middlesOf(room.middle, doors);
  const narrow = rows ? partsOf(car).flatMap(([xa, xb], i, all) => { const { boxes } = groups(xa, xb, i > 0, i < all.length - 1), x = boxes.flat(); return x.length ? [[Math.min(...x) - 0.2, Math.max(...x) + 0.2]] : []; }) : [];
  return { side: iw - (rows ? 0.55 : 0.47) - 0.25, tight: iw - SEATS[1][1] - 0.24, narrow, poles: poles.map(([x]) => x), clear: poles.length ? 0.19 + BROAD[poles[0][1]] : 0 };
}

// ---------- doors ----------

// Round the doorway in the middle of d: the white pillars on both sides, a bar to hold on to, the threshold and the map over it.
export function doorway({ b, room, W, iw, onWall, plain }, s, d) {
  const place = sideOf(s, iw), [kind, color, round] = room.pillar;
  // The threshold: dark, with fine grooves. Above, a piece from the edge of the slanted panel out to the wall outside.
  b.use(0x74797c, KIND.louver, { lit: 0.4 });
  put(b, [[d - DOOR, DECK + 0.002, s * iw], [d + DOOR, DECK + 0.002, s * iw], [d + DOOR, DECK + 0.002, s * W], [d - DOOR, DECK + 0.002, s * W]], [0, 1, 0], null, [[0, 0], [1.4, 0], [1.4, 0.9], [0, 0.9]]);
  b.use(shade(room.wall, 0.9), KIND.paint, INSIDE);
  put(b, [[d - DOOR, SLANT, s * iw], [d + DOOR, SLANT, s * iw], [d + DOOR, HEAD, s * onWall(HEAD)], [d - DOOR, HEAD, s * onWall(HEAD)]], [0, -1, 0]);
  for (const k of [-1, 1]) {
    // A pillar: the side of the doorway, then round its corner to the wall. o: metres from the door, q: metres from the wall.
    const line = round ? [[0, 0], [0, 0.03], [0.018, 0.058], [0.05, 0.07], [0.085, 0.058], [0.108, 0]] : [[0, 0], [0, 0.025], [0.02, 0.045], [0.085, 0.045], [0.108, 0]], x = d + k * DOOR, deep = round ? 0.07 : 0.045;
    b.use(shade(room.wall, 0.985), KIND.paint, INSIDE);
    put(b, [[DECK, W], [SILL, W], [TOPW, onWall(TOPW)], [HEAD, onWall(HEAD)], [SLANT, iw], [DECK, iw]].map(([y, z]) => [x, y, s * z]), [-k, 0, 0]);
    if (plain) continue;
    for (let i = 1; i < line.length; i++) {
      const [[o0, q0], [o1, q1]] = [line[i - 1], line[i]], [p, q] = [x + k * o0, x + k * o1], high = (v) => SLANT - DECK + v;
      put(b, [[p, 0, q0], [q, 0, q1], [q, high(q1), q1], [p, high(q0), q0]].map(place), [-k * (q1 - q0), 0, -s * (o1 - o0) - s * 1e-6]);
    }
    if (room.warn !== undefined) { // yellow and black stripes
      b.use(room.warn, KIND.warning, INSIDE);
      put(b, [[x + k * 0.022, 0.3, 0.048], [x + k * 0.084, 0.3, 0.048], [x + k * 0.084, 1.78, 0.048], [x + k * 0.022, 1.78, 0.048]].map(place), [0, 0, -s]);
    }
    // Its foot of steel, and the bar.
    const m = x + k * 0.05;
    b.use(STEEL, KIND.steel, BAR);
    put(b, [[m - k * 0.05, 0, deep + 0.004], [m + k * 0.04, 0, deep + 0.004], [m + k * 0.04, 0.11, deep + 0.004], [m - k * 0.05, 0.11, deep + 0.004]].map(place), [0, 0, -s]);
    if (kind === 'bow') {
      const bow = [[0.74, deep], [0.8, deep + 0.045], [1.1, deep + 0.062], [1.4, deep + 0.045], [1.46, deep]].map(([y, q]) => place([m, y, q]));
      pipe(b, bow.slice(0, 2), 0.013, 4);
      pipe(b, bow.slice(3), 0.013, 4);
      b.use(color, KIND.steel, BAR);
      pipe(b, bow.slice(1, 4), 0.016, 5);
    } else if (kind === 'bar') pipe(b, [[0.72, deep], [0.72, deep + 0.05], [0.76, deep + 0.065], [1.42, deep + 0.065], [1.46, deep + 0.05], [1.46, deep]].map(([y, q]) => place([m, y, q])), 0.013, 5);
  }
  if (!plain && room.board) board(b, s, iw, d, room.board);
}

// The map or the screen on the slanted panel over a door. kind: 'loop' (the line there and back) or 'screen'; line: another colour than that of the line.
function board(b, s, iw, d, { kind, back, rim, line, dots, t: [t0, t1], half, box, base }) {
  const at = slantOf(s, iw), to = [0, -0.7071, -s * 0.7071], piece = (pts, out) => put(b, pts.map(([x, t]) => at(d + x, t, out)), to);
  const flat = (xa, xb, ta, tb, out) => piece([[xa, ta], [xb, ta], [xb, tb], [xa, tb]], out);
  const plate = (w, ta, tb, out, cut) => piece([[-w, ta + cut], [-w + cut * 0.5, ta], [w - cut * 0.5, ta], [w, ta + cut], [w - cut * 0.4, tb], [-w + cut * 0.4, tb]], out); // round at the bottom, a little narrower at the top
  if (rim !== undefined) { b.use(rim, KIND.screen, INSIDE); plate(half + 0.022, t0 - 0.05, t1 + 0.05, 0.008, 0.14); }
  b.use(back, KIND.screen, { lit: kind === 'screen' ? 0.6 : 0.8 });
  plate(half, t0, t1, 0.012, 0.12);
  const tinted = () => (line === undefined ? b.use(0xffffff, KIND.paint, { tint: 1, lit: 0.85 }) : b.use(line, KIND.paint, { lit: 0.8 })), high = t1 - t0, l = half * 0.86;
  const stops = (a, z, t, n) => { b.use(dots, KIND.paint, { lit: 1 }); for (let i = 0; i < n; i++) { const x = a + ((z - a) * i) / (n - 1); piece([[x - 0.011, t], [x, t - 0.034], [x + 0.011, t], [x, t + 0.034]], 0.02); } };
  if (kind === 'loop') {
    const [a, z] = [t0 + high * 0.28, t0 + high * 0.74];
    tinted();
    for (const t of [a, z]) flat(-l, l, t - 0.028, t + 0.028, 0.016);
    flat(l - 0.02, l, a, z, 0.016);
    for (const t of [a, z]) stops(-l, l * 0.94, t, 8);
  } else {
    const t = t0 + high * 0.36;
    tinted();
    flat(-l, l, t - 0.03, t + 0.03, 0.016);
    if (kind === 'screen') flat(-l, l * 0.1, t1 - high * 0.3, t1 - high * 0.18, 0.016); // what comes next
    stops(-l, l, t, 10);
  }
  if (base !== undefined) { b.use(base, KIND.paint, INSIDE); flat(-half, half, t0 - 0.1, t0 + 0.02, 0.014); } // a band of colour along the lower edge
  if (box !== undefined) { b.use(box, KIND.paint, INSIDE); piece([[half + 0.1, t0], [half + 0.38, t0], [half + 0.36, t1 - 0.12], [half + 0.12, t1 - 0.12]], 0.012); }
}

// One leaf of a door from inside, from a to c. k: 1 for the leaf that slides to +x, so its free edge is at a. m: how wide its frame is outside, zo: where its pane stands.
export function leaf({ b, room, W, onWall, plain }, s, a, c, k, m, zo) {
  const z = s * (W - 0.055), { color, frame, edge, kick, sticker } = room.door, flat = (q, out = 0) => put(b, q.map(([x, y]) => [x, y, z - s * out]), [0, 0, -s]);
  const quad = (xa, xb, ya, yb, out) => flat([[xa, ya], [xb, ya], [xb, yb], [xa, yb]], out);
  b.use(color, KIND.paint, INSIDE);
  if (plain) return void quad(a, c, DECK, HEAD);
  const half = (c - a) / 2, hole = { cx: (a + c) / 2, cy: (SILL + 0.02 + TOPW) / 2, w: half - m + 0.022, h: (TOPW - SILL - 0.02) / 2 + 0.022, r: Math.min(0.15, half - m) };
  wallWithHole(flat, a, c, DECK, HEAD, hole, 2);
  b.use(frame, KIND.paint, { lit: 0.4 });
  edging(b, hole, z, s * zo, 0.04);
  // The rubber where the two leaves meet closes the slit between them. Then a strip of colour, a plate where the shoes knock, a note at the height of the eyes.
  const free = k > 0 ? a : c, on = k > 0 ? c : a;
  quad(free - k * (k > 0 ? 0.008 : 0), free + k * 0.02, DECK, HEAD, 0.004);
  put(b, [[DECK, W - 0.055], [DECK, W + 0.02], [SILL, W + 0.02], [TOPW, onWall(TOPW) + 0.02], [HEAD, onWall(HEAD) + 0.02], [HEAD, W - 0.055]].map(([y, w]) => [free, y, s * w]), [-k, 0, 0]);
  if (edge !== undefined) { b.use(edge, KIND.paint, INSIDE); quad(free + k * 0.02, free + k * 0.05, DECK, HEAD, 0.004); }
  if (kick !== undefined) { b.use(kick, KIND.steel, INSIDE); quad(free + k * 0.02, on, DECK, DECK + 0.13, 0.004); }
  if (sticker !== undefined) { b.use(sticker, KIND.paint, INSIDE); quad(hole.cx - 0.07, hole.cx + 0.07, SILL - 0.2, SILL - 0.11, 0.004); }
}

// ---------- the ends of the car ----------

// The end of the room at x, where the next car follows (k: 1 at +x, -1 at -x): the wall round the opening, its folds and the plate on the floor.
export function gate({ b, room, iw, plain }, x, k) {
  const { half = 0.68, high = 2, corner = 0.12, cut, fold, ribs, edge = RUBBER, sign } = room.gate, w = k > 0 ? half : half - 0.006, top = k > 0 ? high : high - 0.006, at = x - k * 0.02, on = x + k * 0.2, peak = CEIL - DECK; // those of two cars reach into each other: one is a little smaller
  // Half of the opening, from the floor up: [half of its width, height].
  const line = cut ? [[w - 0.26, 0], [w, 0.42], [w, top - 0.1], [w - 0.12, top]] : [[w, 0], [w, top - corner], [w - corner, top]];
  const flat = (pts, out = 0) => put(b, pts.map(([z, y]) => [at - k * out, DECK + y, z]), [-k, 0, 0]), each = (todo) => { for (const s of [-1, 1]) for (let i = 1; i < line.length; i++) todo(s, line[i - 1], line[i]); };
  // The same line, so many metres further out.
  const out = [...line.slice(1).map(([z1, y1], i) => { const [z0, y0] = line[i], l = Math.hypot(z1 - z0, y1 - y0); return [(y1 - y0) / l, (z0 - z1) / l]; }), [0, 1]];
  const wider = (by) => line.map(([v, h], i) => { const [p, q] = [out[Math.max(0, i - 1)], out[i]], m = by / (1 + p[0] * q[0] + p[1] * q[1]); return [v + (p[0] + q[0]) * m, i ? h + (p[1] + q[1]) * m : h]; });
  b.use(room.wall, KIND.paint, INSIDE);
  // Beside the opening, and from its corner up to the ceiling. What lies over the slanted panel is hidden by it. The wall ends below the dark edge:
  // where it ended at the folds, white dots shone through between them.
  const hole = plain ? line : wider(0.012);
  for (const s of [-1, 1]) for (let i = 1; i < hole.length; i++) { const [[z0, y0], [z1, y1]] = [hole[i - 1], hole[i]]; flat([[s * z0, y0], [s * iw, y0], [s * iw, y1], [s * z1, y1]]); }
  flat([[-iw, hole.at(-1)[1]], [iw, hole.at(-1)[1]], [iw, peak], [-iw, peak]]);
  // The folds, a flat plate on the floor between them. They begin at the dark edge.
  const rim = at - k * 0.004;
  b.use(fold, KIND.louver, { lit: 0.42 });
  each((s, [z0, y0], [z1, y1]) => put(b, [[rim, DECK + y0, s * z0], [on, DECK + y0, s * z0], [on, DECK + y1, s * z1], [rim, DECK + y1, s * z1]], [0, z1 - z0, -s * (y1 - y0)], null, [[0, 0], [0, 1.4], [1, 1.4], [1, 0]]));
  const [z, y] = line.at(-1), end = (h, v, to, uvs = null) => put(b, [[rim, h, -v], [rim, h, v], [on, h, v], [on, h, -v]], to, null, uvs);
  end(DECK + y, z, [0, -1, 0], [[0, 0], [1, 0], [1, 1.4], [0, 1.4]]);
  b.use(0x8b9194, KIND.steel, { lit: 0.4 });
  end(DECK + 0.003, line[0][0], [0, 1, 0]);
  if (plain) return;
  // A dark edge round it, 35 mm wide, also at its corners.
  const wide = wider(0.035), [zw, yw] = wide.at(-1);
  if (ribs !== undefined) { // bright bows between the folds
    b.use(ribs, KIND.steel, { lit: 0.5 });
    for (let j = 0; j < 4; j++) {
      const [p, q] = [rim + k * (0.03 + j * 0.05), rim + k * (0.044 + j * 0.05)], near = (v) => v - 0.004;
      for (const s of [-1, 1]) for (let i = 1; i < line.length; i++) { const [[z0, y0], [z1, y1]] = [line[i - 1], line[i]]; put(b, [[p, DECK + y0, s * near(z0)], [q, DECK + y0, s * near(z0)], [q, DECK + near(y1), s * near(z1)], [p, DECK + near(y1), s * near(z1)]], [0, z0 - z1 && -1, -s]); }
      put(b, [[p, DECK + near(y), -z], [q, DECK + near(y), -z], [q, DECK + near(y), z], [p, DECK + near(y), z]], [0, -1, 0]);
    }
  }
  b.use(edge, KIND.paint, { lit: 0.4 });
  for (const s of [-1, 1]) for (let i = 1; i < line.length; i++) flat([line[i - 1], line[i], wide[i], wide[i - 1]].map(([v, h]) => [s * v, h]), 0.004);
  flat([[-z, y], [z, y], [zw, yw], [-zw, yw]], 0.004);
  b.use(0x8b9194, KIND.steel, INSIDE); // the edge of the plate lies on the floor of the car
  const m = line[0][0] - 0.06;
  put(b, [[at, DECK + 0.007, -m], [at, DECK + 0.007, m], [at - k * 0.24, DECK + 0.007, m], [at - k * 0.24, DECK + 0.007, -m]], [0, 1, 0]);
  if (sign === undefined) return;
  b.use(sign, KIND.screen, INSIDE); // the dark panel with the name of the last stop
  flat([[-0.36, top + 0.045], [0.36, top + 0.045], [0.36, peak - 0.02], [-0.36, peak - 0.02]], 0.006);
  b.use(0xff9a2e, 0, { glow: 0.45 });
  flat([[-0.24, top + 0.07], [0.18, top + 0.07], [0.18, peak - 0.045], [-0.24, peak - 0.045]], 0.01);
}

// The front end of the first and the last car, below and round the window to the front, in the wall at x: a dark frame, and a white desk with two small doors
// that somebody can lean on. open: the window, see `face` in LOOKS.
export function desk({ b, room, iw, plain }, x, { cx, cy, w, h, r }) {
  const top = cy - h - 0.05 - DECK, color = room.wall, flat = (pts, to) => put(b, pts.map(([u, y, z]) => [x - u, DECK + y, z]), to);
  const line = plain ? [[0, top], [0.3, top], [0.3, 0]] : [[0, top], [0.27, top], [0.3, top - 0.03], [0.3, top - 0.13], [0.24, top - 0.2], [0.22, 0.1], [0.17, 0.09], [0.17, 0]]; // from the wall, over the edge and down to the floor
  for (let i = 1; i < line.length; i++) {
    const [[u, p], [v, q]] = [line[i - 1], line[i]];
    b.use(i === line.length - 1 && !plain ? 0x4a4f53 : shade(color, i > 3 ? 0.9 : 1), KIND.paint, INSIDE);
    flat([[u, p, -iw], [u, p, iw], [v, q, iw], [v, q, -iw]], [q - p || 1e-6, v > u ? 1 : v < u ? -1 : 0, 0]);
  }
  if (plain) return;
  const at = (y) => 0.24 - (0.02 * (top - 0.2 - y)) / (top - 0.3) + 0.004; // the front of its lower part
  for (const [c, half] of [[-iw / 2, iw / 2 - 0.14], [iw / 2, iw / 2 - 0.14]]) { // two doors: a groove round each, and a lock
    const [y0, y1] = [0.17, top - 0.25], box = (z0, z1, p, q) => flat([[at(p), p, z0], [at(p), p, z1], [at(q), q, z1], [at(q), q, z0]], [-1, 0, 0]);
    b.use(shade(color, 0.55), KIND.paint, INSIDE);
    for (const z of [c - half, c + half]) box(z - 0.004, z + 0.004, y0, y1);
    for (const y of [y0, y1]) box(c - half, c + half, y - 0.004, y + 0.004);
    b.use(STEEL, KIND.steel, BAR);
    box(c + half - 0.09, c + half - 0.055, y1 - 0.09, y1 - 0.055);
  }
  b.use(RUBBER, KIND.paint, { lit: 0.4 });
  const a = rrect(w + 0.045, h + 0.045, r + 0.04, 2), c = rrect(w - 0.012, h - 0.012, r, 2); // it covers the edge of the wall
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    put(b, [p, a[j], c[j], c[i]].map(([z, y]) => [x - 0.006, cy + y, cx + z]), [-1, 0, 0]);
    put(b, [c[i], c[j]].flatMap(([z, y], n) => (n ? [[x + 0.06, cy + y, cx + z], [x - 0.006, cy + y, cx + z]] : [[x - 0.006, cy + y, cx + z], [x + 0.06, cy + y, cx + z]])), [0, -c[i][1], -c[i][0]]);
  });
}

// Screens: over the aisle in the middle between two doors, seen from both ends of the car, or beside the doors, over the first seats.
export function screens({ b, room, iw, doors, plain }) {
  if (!room.tv || plain) return;
  // One side of a screen in the plane x, that looks to k: `half` wide on both sides of z, from y0 to y1 over the floor.
  const picture = (x, k, z, half, y0, y1) => {
    const pane = (za, zb, ya, yb, out) => put(b, [[ya, za], [ya, zb], [yb, zb], [yb, za]].map(([y, q]) => [x + k * out, DECK + y0 + (y1 - y0) * y, z + half * q]), [k, 0, 0]);
    b.use(0x15181b, KIND.screen, INSIDE);
    pane(-1, 1, 0, 1, 0.003);
    b.use(room.tv === 'door' ? 0x8fb6c9 : 0x2f6fc4, 0, { glow: 0.3 });
    pane(-0.92, 0.92, 0.2, 0.93, 0.006);
    b.use(0xf2f5f7, 0, { glow: 0.32 });
    pane(-0.92, 0.92, 0.07, 0.2, 0.006);
    pane(-0.5, 0.5, 0.48, 0.66, 0.009);
  };
  doors.forEach((d, i) => {
    for (const x of room.tv === 'aisle' ? (i ? [(doors[i - 1] + d) / 2] : []) : room.tv === 'doors' ? [d + (i ? -1 : 1) * 1.05] : []) {
      b.use(0xd4d5d1, KIND.paint, { lit: 0.6 }).box(x - 0.05, x + 0.05, CEIL - 0.3, CEIL, -0.25, 0.25, 'xXyzZ');
      for (const k of [-1, 1]) picture(x + k * 0.05, k, 0, 0.19, CEIL - DECK - 0.27, CEIL - DECK - 0.04);
    }
    if (room.tv === 'door') for (const k of [...(i ? [-1] : []), ...(i < doors.length - 1 ? [1] : [])]) for (const s of [-1, 1]) {
      const x = d + k * (BESIDE + 0.05), z = s * (iw - 0.29);
      b.use(0xdedcca, KIND.paint, { lit: 0.6 }).box(x, x + k * 0.05, DECK + 1.46, DECK + 1.76, z - 0.235, z + 0.235, 'yYzZ' + (k > 0 ? 'X' : 'x'));
      picture(x + k * 0.05, k, z, 0.2, 1.49, 1.73);
      b.use(0x8d9089, KIND.paint, INSIDE).box(x, x + k * 0.05, DECK + 1.46, DECK + 1.76, z - 0.235, z + 0.235, k > 0 ? 'x' : 'X');
    }
  });
}
