// Boards for a ticket hall that paint themselves, for `boards: {}` of a station's file (see ../README.md): { w, h, paint(g, w, h) {} }.
// They look like the signs of the MRT: light grey plates with black letters, the English words smaller and orange-red, and green for the line.
//   plate(rows, { w, h }): a sign, for example to hang from the ceiling. list(title, rows, { w, h }): a white list of exits or places on a wall.
//   notice(kind, { w, h, here }): a map of the 'lines', a map of the 'area' or a timetable ('times'), for a frame on a wall.
//   FITTINGS: the boards that the things in fittings.js ask for by themselves.
// All sizes are in dots, about 110 for a metre. All boards of a station share one picture, so none is larger than it has to be.
// Nothing here needs three.js or a browser.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
// Boards shine, so in the game all colours look lighter than they are painted here. Measured in pictures of the hall: SOFT looks like #e2705a
// there (thin letters, whose edges mix with the plate), LINE like #0b8a43, LIGHT like #8fce3c, CAP like #5b5e62.
const SOFT = '#ae4c3b', LINE = '#0e683a', LIGHT = '#6f9f3d', ORANGE = '#c9571f', CAP = '#47494d';
const INK = '#17181b', PLATE = '#e4e6e3', THIN = '#7d817e', PAPER = '#f4f5f3', WHITE = '#ffffff';

const font = (g, size, weight = 600) => { g.font = `${weight} ${size}px ${FONT}`; };
const long = (g, text, size, weight) => { font(g, size, weight); return g.measureText(text).width; };

// Writes one line of text around the height y, as large as `size` or smaller, so that it is no wider than max. Returns how wide it is.
function write(g, text, x, y, size, max, { weight = 600, ink = INK, align = 'left' } = {}) {
  while (long(g, text, size, weight) > max && size > 5) size -= 0.5;
  g.fillStyle = ink;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y + size * 0.04); // the middle of a font lies a little above the middle of its letters
  return g.measureText(text).width;
}

const fill = (g, colour, x, y, w, h) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };

// The ground of a board with a thin frame. Returns how thick the frame is.
function ground(g, w, h, colour, frame = '#2b2e32') {
  const edge = Math.max(1.5, Math.min(3, Math.min(w, h) * 0.035));
  fill(g, frame, 0, 0, w, h);
  fill(g, colour, edge, edge, w - edge * 2, h - edge * 2);
  return edge;
}

function round(g, colour, x, y, w, h, r) {
  g.fillStyle = colour;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function dot(g, colour, x, y, r) {
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

// A small coloured box with white letters: the line or the code of the station, the letter of an exit.
function mark(g, text, x, y, w, h, back = LINE) {
  round(g, back, x, y, w, h, Math.min(w, h) * 0.14);
  write(g, text, x + w / 2, y + h / 2, h * 0.72, w * 0.78, { weight: 700, ink: WHITE, align: 'center' });
}

// An arrow, r dots to each side of its middle, with an open head. It is drawn, because phones show some arrows as pictures.
// aheadleft, aheadright: go on, then turn. A stem goes up and bends to the side. backleft, backright: turn round, it goes up and down again.
const WAYS = { up: 0, upright: 0.25, right: 0.5, down: 1, left: -0.5, upleft: -0.25 }, BENT = { aheadleft: -1, aheadright: 1 }, ROUND = { backleft: -1, backright: 1 };
function arrow(g, x, y, r, way) {
  if (WAYS[way] === undefined && !BENT[way] && !ROUND[way]) throw new Error(`There is no way "${way}"`);
  const stroke = (...points) => points.forEach(([u, v], i) => (i ? g.lineTo(u * r, v * r) : g.moveTo(u * r, v * r)));
  g.save();
  g.translate(x, y);
  g.strokeStyle = INK;
  g.lineWidth = r * 0.32;
  g.lineJoin = 'miter';
  g.lineCap = 'butt';
  g.beginPath();
  if (BENT[way]) {
    g.scale(BENT[way], 1);
    stroke([-0.8, 1], [-0.8, -0.3], [0.7, -0.3]);
    stroke([0.16, -0.92], [0.78, -0.3], [0.16, 0.32]);
  } else if (ROUND[way]) {
    g.scale(ROUND[way], 1);
    stroke([-0.74, 1], [-0.74, -0.32]);
    g.arc(-0.24 * r, -0.32 * r, 0.5 * r, Math.PI, 0); // over the top, to the other side
    stroke([0.26, -0.32], [0.26, 0.7]);
    stroke([-0.36, 0.16], [0.26, 0.78], [0.88, 0.16]);
  } else {
    g.rotate(WAYS[way] * Math.PI);
    stroke([0, 1], [0, -0.7]);
    stroke([-0.78, -0.02], [0, -0.78], [0.78, -0.02]);
  }
  g.stroke();
  g.restore();
}

// ---------- small pictures, in a square of 48 dots around 0, 0 ----------

// Somebody in a wheelchair.
function wheelchair(g, ink) {
  g.fillStyle = g.strokeStyle = ink;
  g.lineJoin = g.lineCap = 'round';
  dot(g, ink, -3, -16.5, 4.2);
  g.lineWidth = 4.6;
  g.beginPath(); // back, seat, leg and foot
  g.moveTo(-2.6, -9);
  g.lineTo(-1.8, 3);
  g.lineTo(8.6, 3);
  g.lineTo(13, 14.6);
  g.lineTo(16.6, 13.4);
  g.stroke();
  g.lineWidth = 3.6;
  g.beginPath(); // the arm
  g.moveTo(-2.2, -4);
  g.lineTo(7, -4);
  g.stroke();
  g.beginPath(); // the wheel, open where the leg is
  g.arc(-3, 7.6, 11.2, 0.42, Math.PI * 1.36);
  g.stroke();
}

const area = (g, colour, points) => {
  g.fillStyle = colour;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};

function train(g, colour) {
  round(g, colour, -24, -24, 48, 48, 5);
  round(g, WHITE, -12.5, -19, 25, 28, 6);
  round(g, colour, -8.6, -13, 17.2, 10, 2);
  for (const x of [-6.6, 6.6]) dot(g, colour, x, 3.4, 2.5);
  for (const k of [-1, 1]) area(g, WHITE, [[k * 5, 11], [k * 9, 11], [k * 15, 20], [k * 10.6, 20]]);
  fill(g, WHITE, -10, 13.6, 20, 2.8);
}

const ICONS = {
  wheelchair(g) {
    round(g, '#1d5fb4', -24, -24, 48, 48, 5);
    g.save();
    g.scale(0.88, 0.88);
    wheelchair(g, WHITE);
    g.restore();
  },
  // A man and a woman
  toilet(g) {
    round(g, INK, -24, -24, 48, 48, 5);
    fill(g, WHITE, -0.7, -17, 1.4, 34);
    for (const x of [-11.5, 11.5]) dot(g, WHITE, x, -14.4, 3.4);
    round(g, WHITE, -17, -9.6, 11, 13.6, 2.4);
    fill(g, WHITE, -15, 0, 3, 17.6);
    fill(g, WHITE, -11, 0, 3, 17.6);
    area(g, WHITE, [[9.4, -9.6], [13.6, -9.6], [19, 7], [4, 7]]);
    fill(g, WHITE, 8.2, 6, 2.8, 11.6);
    fill(g, WHITE, 12, 6, 2.8, 11.6);
  },
  // The front of a train on its rails, on the light green of the MRT and on the orange of the LRT
  train: (g) => train(g, LIGHT),
  lrt: (g) => train(g, ORANGE),
  // The front of a bus
  bus(g) {
    round(g, INK, -19, -20, 38, 34, 6);
    round(g, WHITE, -14.4, -13, 28.8, 14, 2);
    fill(g, WHITE, -8, -17.6, 16, 2.4);
    for (const x of [-12.4, 12.4]) dot(g, WHITE, x, 7.4, 2.7);
    for (const x of [-16, 9]) round(g, INK, x, 12, 7, 8, 1.6);
  },
  // A cabin with people in it, and arrows up and down
  lift(g) {
    round(g, INK, -24, -24, 48, 48, 5);
    area(g, WHITE, [[-10, -20], [-4, -12.6], [-16, -12.6]]);
    area(g, WHITE, [[10, -12.6], [4, -20], [16, -20]]);
    fill(g, WHITE, -17, -9, 34, 28);
    fill(g, INK, -14.6, -6.6, 29.2, 23.2);
    for (const x of [-8.6, 0, 8.6]) {
      dot(g, WHITE, x, -1.8, 2.5);
      round(g, WHITE, x - 3.1, 1.8, 6.2, 14.8, 1.6);
    }
  },
};

function icon(g, name, x, y, s) {
  if (!ICONS[name]) throw new Error(`There is no picture "${name}"`);
  g.save();
  g.translate(x, y);
  g.scale(s / 48, s / 48);
  ICONS[name](g);
  g.restore();
}

// ---------- signs ----------

// What stands before the words of a row: an arrow, a mark, a small picture. h: how high the row is, m: its middle. Returns where the words begin.
// Without `show` it only measures.
function before(g, { way, mark: line, icon: picture }, x, m, h, show = true) {
  if (way) {
    if (show) arrow(g, x + h * 0.3, m, h * 0.31, way);
    x += h * 0.82;
  }
  if (line) {
    const wide = Math.max(h * 0.62, long(g, line, h * 0.45, 700) + h * 0.16);
    if (show) mark(g, line, x, m - h * 0.31, wide, h * 0.62);
    x += wide + h * 0.22;
  }
  if (picture) {
    if (show) icon(g, picture, x + h * 0.37, m, h * 0.74);
    x += h * 0.96;
  }
  return x;
}

// What stands at the end of a row: a train in a light green square, or the letters of a line on a dark green label. Returns where it begins.
function behind(g, what, x, m, h, show = true) {
  const s = h * 0.6, wide = what === 'train' ? s : Math.max(s, long(g, what, s * 0.72, 700) + h * 0.16);
  if (show && what === 'train') icon(g, what, x - s / 2, m, s);
  else if (show) mark(g, what, x - wide, m - s / 2, wide, s);
  return x - wide;
}

// How large the letters of a sign are, the same in all its rows, and where they stand, as parts of the height of a row.
// BESIDE: all in one line: the words, after a gap the English ones, then a thin line in the middle of some room, and the name of a place.
// BELOW: the English words under the others. LONG: the name of a place may be so much smaller than the words before it, if it is long. [M]
const BESIDE = { size: 0.84, small: 0.84, gap: 0.3, room: 0.56 }, BELOW = { size: 0.56, small: 0.34 }, LONG = 0.66;
// rows: [{ text, sub, at, x, stop: from where to where the words can go }, ...], h: how high a row is. Without names of places it takes what
// makes the letters larger. column: where the room before the names begins, for all rows, if that does not make the letters much smaller, or if
// a row has nothing but such a name.
function letters(g, rows, h) {
  const least = (list) => Math.min(1, ...list), room = ({ x, stop }) => stop - x;
  const words = rows.map(({ text, sub }) => (text ? long(g, text, h * BESIDE.size) : 0) + (sub ? h * BESIDE.gap + long(g, sub, h * BESIDE.small, 500) : 0));
  const names = rows.map(({ at }) => (at ? h * BESIDE.room + long(g, at, h * BESIDE.size * LONG, 500) : 0)), named = rows.map((r, i) => i).filter((i) => names[i]);
  const own = least(rows.map((r, i) => room(r) / (words[i] + names[i]))), table = least([own, ...named.flatMap((i) => named.map((k) => (rows[i].stop - rows[k].x) / (words[k] + names[i])))]);
  const together = table > own * 0.85 || rows.some((r) => !r.text), k = together ? table : own, beside = Object.fromEntries(Object.entries(BESIDE).map(([key, v]) => [key, v * h * k]));
  if (named.length) return { ...beside, beside: true, column: together ? Math.max(...named.map((i) => rows[i].x + words[i] * k)) : undefined };
  const over = least(rows.map((r) => room(r) / long(g, r.text, h * BELOW.size)));
  if (!rows.some((r) => r.sub) || own * BESIDE.size > over * BELOW.size * 1.12) return { ...beside, beside: true };
  return { size: h * BELOW.size * over, small: h * BELOW.small * least(rows.map((r) => (r.sub ? room(r) / long(g, r.sub, h * BELOW.small, 500) : 1))), beside: false };
}

// rows: [{ way: 'up', 'down', 'left', 'right', 'upleft', 'upright', 'aheadleft', 'aheadright', 'backleft', 'backright' or null, text: 'Keluar',
// sub: 'Way Out' (English words), at: 'Kajang' (the name of a place), mark: 'KG' or null, icon: 'toilet', 'lift', 'wheelchair', 'train', 'lrt', 'bus' or null, end: 'KG',
// 'train' or null (a small mark at the end of the row) }, ...]. {} is an empty row: the real signs have some too. { at } alone carries on the row
// above it: one more place there.
export function plate(rows, { w, h }) {
  return { w, h, paint(g, W = w, H = h) {
    // The light plate lies between two dark caps.
    const edge = ground(g, W, H, CAP), high = (H - edge * 2) / rows.length, side = edge + Math.min(high * 0.5, W * 0.07), x0 = side + high * 0.24;
    fill(g, PLATE, side, edge, W - side * 2, H - edge * 2);
    const all = rows.map((r) => ({ ...r, x: before(g, r, x0, 0, high, false), stop: r.end ? behind(g, r.end, W - x0, 0, high, false) - high * 0.26 : W - x0 }));
    for (const r of all) if (r.stop - r.x < high * 0.6) r.text = r.at = ''; // no room for words: only its pictures are left
    const set = letters(g, all.filter((r) => r.text || r.at), high), soft = { weight: 500, ink: SOFT };
    all.forEach((r, i) => {
      const y = edge + high * i, m = y + high / 2;
      if (i) fill(g, '#bcbfbb', side, y - 0.5, W - side * 2, 1);
      before(g, r, x0, m, high);
      if (r.end) behind(g, r.end, W - x0, m, high);
      if (!r.text && !r.at) return;
      if (!set.beside) {
        write(g, r.text, r.x, r.sub ? y + high * 0.33 : m, set.size, r.stop - r.x + 1);
        if (r.sub) write(g, r.sub, r.x, y + high * 0.77, set.small, r.stop - r.x + 1, soft);
        return;
      }
      let x = r.x + (r.text ? write(g, r.text, r.x, m, set.size, r.stop - r.x + 1) : 0);
      if (r.sub) x += set.gap + write(g, r.sub, x + set.gap, m, set.small, r.stop - x - set.gap + 1, soft);
      if (!r.at) return;
      x = set.column ?? x;
      fill(g, THIN, Math.round(x + set.room * 0.46), m - high * 0.3, 1, high * 0.6);
      write(g, r.at, x + set.room, m, set.size, r.stop - x - set.room + 1, { weight: 500 });
    });
  } };
}

// Places, one after the other, in as many lines as they need. size: of the letters, max: the width. A name is only cut if it is longer than a line.
function lines(g, places, size, max) {
  const out = [''], fits = (text) => long(g, text, size, 500) <= max;
  const put = (piece) => {
    const last = out[out.length - 1], next = last ? `${last} ${piece}` : piece;
    if (fits(next) || !last) out[out.length - 1] = next;
    else out.push(piece);
  };
  for (const place of places) {
    if (fits(place)) put(place);
    else place.split(' ').forEach(put);
  }
  return out;
}

// A white list on a wall. rows: 'a place', or [letter or null, 'a place', 'another one', ...], or { mark, text, sub }. The letter stands in a green square.
export function list(title, rows, { w, h }) {
  const all = rows.map((r) => {
    if (typeof r === 'string') return { places: [r] };
    if (Array.isArray(r)) return { letter: r[0], places: r.slice(1).flat() };
    return { letter: r.mark ?? r.letter, places: [r.text ?? r.places, r.sub].flat().filter(Boolean) };
  });
  for (const r of all) r.places = r.places.map((place, i) => (i < r.places.length - 1 ? `${place},` : place));
  return { w, h, paint(g, W = w, H = h) {
    const edge = ground(g, W, H, PAPER, '#8f9490'), pad = Math.min(W, H) * 0.06 + edge, head = Math.min(H * 0.2, W * 0.19), square = all.some((r) => r.letter);
    write(g, title, pad, edge + head * 0.52, head * 0.62, W - pad * 2, { weight: 700 });
    fill(g, LINE, pad, edge + head * 0.94, W - pad * 2, Math.max(1.5, head * 0.06));
    const top = edge + head * 1.12, room = H - pad * 0.7 - top, sum = (list) => list.reduce((a, c) => a + c, 0);
    // The letters are as large as it goes. whole: no name may be cut in two.
    const lay = (whole) => {
      for (let size = Math.min(head * 0.6, room / all.length / 1.3); ; size -= 0.25) {
        const left = square ? size * 1.75 : 0, max = W - pad * 2 - left, set = all.map((r) => lines(g, r.places, size, max)), high = set.map((r) => Math.max(square ? 1.5 : 1.25, r.length * 1.2 + 0.2) * size);
        const parts = whole ? all.flatMap((r) => r.places) : set.flat();
        if (size <= 5 || (sum(high) <= room && parts.every((l) => long(g, l, size, 500) <= max))) return { size, left, set, high };
      }
    };
    const one = lay(true), two = lay(false), { size, left, set, high } = one.size >= two.size * 0.85 ? one : two;
    const gap = Math.min(size * 0.7, (room - sum(high)) / all.length);
    let y = top + gap / 2;
    all.forEach(({ letter }, i) => {
      if (letter) mark(g, letter, pad, y + size * 0.1, size * 1.3, size * 1.3);
      const first = y + (letter && set[i].length === 1 ? size * 0.75 : size * 0.72);
      set[i].forEach((l, k) => write(g, l, pad + left, first + k * size * 1.2, size, W, { weight: 500 }));
      y += high[i] + gap;
    });
  } };
}

// What lies near one exit: a small grey plate with a dark cap on its left, a thin line below every name, and a small picture of each place.
export function nearby(title, places, { w = 172, h = 190 } = {}) {
  return { w, h, paint(g, W = w, H = h) {
    const cap = W * 0.2, x = cap + W * 0.045, side = W * 0.15, room = W * 0.94 - side - x, head = H * 0.19, row = Math.min(H * 0.2, (H * 0.97 - head) / places.length);
    fill(g, '#cdcfcd', 0, 0, W, H);
    fill(g, '#46484c', 0, 0, cap, H);
    write(g, title, x, head * 0.56, head * 0.62, W - x - 4, { weight: 700 });
    let size = Math.min(H * 0.07, row * 0.5);
    while (size > 6 && places.some((p) => long(g, p, size, 500) > room)) size -= 0.25;
    places.forEach((place, i) => {
      const y = head + row * i;
      write(g, place, x, y + row * 0.5, size, room, { weight: 500 });
      fill(g, '#9a9d9b', x, y + row - 1, W * 0.97 - x, 1);
      fill(g, '#a9b6bf', W * 0.97 - side, y + 2, side, row - 5);
      fill(g, ['#4d5258', '#6a5f55', '#3f4a52'][i % 3], W * 0.97 - side * (0.85 - (i % 2) * 0.2), y + 2 + row * (0.12 + (i % 3) * 0.1), side * 0.55, row * (0.88 - (i % 3) * 0.1) - 5);
    });
  } };
}

// ---------- what hangs in the frames on the walls ----------

// Lines as one could draw them on a napkin, not to scale: [colour, code, where the code stands, corners from 0 to 1].
const MAP = [
  ['#5bb4ea', 'SA', [0.05, 0.64], [[0.05, 0.72], [0.26, 0.72], [0.34, 0.8], [0.62, 0.8]]],
  ['#8e2434', 'SP', [0.36, 0.95], [[0.47, 0.18], [0.57, 0.3], [0.57, 0.68], [0.4, 0.9]]],
  ['#fe8e10', 'AG', [0.94, 0.34], [[0.49, 0.14], [0.6, 0.27], [0.6, 0.64], [0.65, 0.7], [0.86, 0.7], [0.93, 0.42]]],
  ['#7dba00', 'MR', [0.42, 0.66], [[0.47, 0.6], [0.63, 0.6], [0.7, 0.5], [0.66, 0.34]]],
  ['#e0115f', 'KJ', [0.94, 0.12], [[0.93, 0.2], [0.76, 0.2], [0.42, 0.62], [0.16, 0.62], [0.1, 0.9]]],
  ['#f7c600', 'PY', [0.05, 0.32], [[0.05, 0.4], [0.24, 0.4], [0.36, 0.28], [0.74, 0.28], [0.79, 0.6], [0.79, 0.95]]],
  ['#0b8a43', 'KG', [0.05, 0.12], [[0.05, 0.2], [0.3, 0.2], [0.5, 0.48], [0.74, 0.48], [0.94, 0.84]]],
];

export const MALURI = [0.86, 0.7]; // where the lines KG and AG cross for the second time

// What is around the station, in metres from the middle of its platforms: x to the east, y to the south. The exits, where one gets out; the
// two big streets as a place and the way they run: Jalan Bukit Bintang over the station and Jalan Sultan Ismail; the station of the monorail.
// E is drawn 7 m too far north, so that its letter does not lie on that of D.
const AROUND = {
  exits: [['A', -76, 14], ['C', -2, 19], ['D', 107, -65], ['E', 107, -96], ['F', 43, -68]],
  along: -0.663, crossing: [67, -53, 1.265], monorail: [91, 22], middle: [15, -35], wide: 236, high: 156,
};

const NOTICES = {
  // A map of the lines: coloured lines with white dots on a dark ground. here: where on it one is, at first Bukit Bintang.
  lines(g, W, H, { here = [0.68, 0.48] }) {
    ground(g, W, H, '#121922', '#0b0f14');
    const head = Math.min(H * 0.16, W * 0.13), pad = W * 0.05, at = ([x, y]) => [pad + x * (W - pad * 2), head + y * (H - head) * 0.97];
    write(g, 'Peta Laluan', pad, head * 0.6, head * 0.58, W * 0.5, { ink: WHITE });
    write(g, 'Route Map', W - pad, head * 0.62, head * 0.44, W * 0.34, { weight: 500, ink: SOFT, align: 'right' });
    const wide = Math.min(W, H - head) * 0.026;
    g.lineJoin = g.lineCap = 'round';
    for (const [colour, , , corners] of MAP) {
      g.strokeStyle = colour;
      g.lineWidth = wide;
      g.beginPath();
      corners.map(at).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
    for (const [, , , corners] of MAP) {
      const p = corners.map(at);
      for (let i = 1; i < p.length; i++) {
        const [[x, y], [x1, y1]] = [p[i - 1], p[i]], n = Math.max(1, Math.round(Math.hypot(x1 - x, y1 - y) / (wide * 3.4)));
        for (let k = 0; k < n; k++) dot(g, WHITE, x + ((x1 - x) * k) / n, y + ((y1 - y) * k) / n, wide * 0.36);
      }
    }
    for (const p of [[0.42, 0.62], [0.57, 0.48], [0.68, 0.48], [0.76, 0.51], [0.57, 0.3], [0.6, 0.28], [0.79, 0.7], MALURI]) {
      dot(g, '#0b0f14', ...at(p), wide * 1.15);
      dot(g, WHITE, ...at(p), wide * 0.82);
    }
    dot(g, WHITE, ...at(here), wide * 1.5);
    dot(g, '#e3261c', ...at(here), wide * 1.1);
    const s = Math.min(W * 0.1, (H - head) * 0.1);
    for (const [colour, code, p] of MAP) { const [x, y] = at(p); mark(g, code, Math.max(pad * 0.6, Math.min(W - pad * 0.6 - s, x - s / 2)), y - s * 0.4, s, s * 0.8, colour); }
  },

  // A map of what is around the station: white, with a green upper edge. The blocks of houses are only grey boxes, but the streets, the
  // station (green) and the exits lie as they do in real life, north is up.
  area(g, W, H) {
    const edge = ground(g, W, H, '#fbfbf9', '#8f9490'), head = Math.min(H * 0.17, W * 0.13), pad = W * 0.05, x0 = pad, y0 = edge + head + pad * 0.6, w = W - pad * 2, h = H - y0 - pad * 0.8;
    fill(g, LINE, edge, edge, W - edge * 2, head);
    write(g, 'Kawasan Sekitar', pad, edge + head * 0.52, head * 0.58, W * 0.55, { ink: WHITE });
    write(g, 'Local Area', W - pad, edge + head * 0.53, head * 0.44, W * 0.3, { weight: 500, ink: '#e2f3e8', align: 'right' });
    const { exits, along, crossing: [cx, cy, across], monorail, middle, wide, high } = AROUND, k = Math.min(w / wide, h / high), at = (x, y) => [x0 + w / 2 + (x - middle[0]) * k, y0 + h / 2 + (y - middle[1]) * k];
    // Something long that runs through x, y at an angle: from a to b metres along it, and c metres wide
    const strip = (colour, x, y, angle, a, b, c) => { g.save(); g.translate(...at(x, y)); g.rotate(angle); fill(g, colour, a * k, (-c / 2) * k, (b - a) * k, c * k); g.restore(); };
    g.save();
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    fill(g, '#eceeea', x0, y0, w, h);
    for (let i = -7; i < 7; i++) for (let j = -6; j < 6; j++) {
      const n = (i * 7 + j * 13 + 90) % 11, colour = n === 3 ? '#cfe3cb' : n % 3 ? '#c5c8c4' : '#b4b8b4', a = i * 38 + 4, c = j * 32 + 16;
      const from = [Math.cos(along) * a - Math.sin(along) * c, Math.sin(along) * a + Math.cos(along) * c];
      strip(colour, ...from, along, 0, n % 4 ? 30 : 19, 23);
      if (n % 4 === 0) strip('#d3d5d1', ...from, along, 21, 30, 23);
    }
    strip('#eceeea', cx, cy, across, -400, 400, 17);
    strip('#f7e6a8', cx, cy, across, -400, 400, 11);
    strip('#f7e6a8', 0, 0, along, -400, 400, 11);
    strip('#7dba00', cx, cy, across, -400, 400, 2.4); // the monorail runs over the street
    strip('#8ccaa4', 0, 0, along, -68, 140, 13);
    strip(LINE, 0, 0, along, -46, 46, 7);
    g.restore();
    const s = Math.min(w, h) * 0.118, sign = (text, x, y, wide, colour) => { const [px, py] = at(x, y); mark(g, text, px - wide / 2, py - s / 2, wide, s, colour); };
    for (const [letter, x, y] of exits) sign(letter, x, y, s);
    sign('MR', ...monorail, s * 1.35, '#5f8f00');
  },

  // A timetable: only its fine rows. The times themselves are not here, so that nobody learns wrong ones.
  times(g, W, H) {
    const edge = ground(g, W, H, '#fbfbf9', '#8f9490'), head = Math.min(H * 0.17, W * 0.13), pad = W * 0.05, top = edge + head + pad * 0.5, n = Math.max(6, Math.round((H - top) / 7)), step = (H - edge - top - pad * 0.7) / n;
    write(g, 'Jadual Tren', pad, edge + head * 0.56, head * 0.62, W * 0.5, { weight: 700 });
    if (W > 130) write(g, 'Train Times', W - pad, edge + head * 0.58, head * 0.44, W * 0.36, { weight: 500, ink: SOFT, align: 'right' });
    fill(g, LINE, pad, top, W - pad * 2, step);
    const cols = Math.max(4, Math.round(W / 22)), first = W * 0.24, wide = (W - pad * 2 - first) / cols;
    for (let i = 1; i < n; i++) {
      const y = top + i * step;
      if (i % 2) fill(g, '#e6e9e5', pad, y, W - pad * 2, step);
      fill(g, '#6d7270', pad + step * 0.4, y + step * 0.36, first * (0.45 + ((i * 5) % 7) * 0.06), step * 0.32);
      for (let k = 0; k < cols; k++) fill(g, (i + k) % 9 ? '#8c918e' : '#d8443a', pad + first + k * wide + wide * 0.18, y + step * 0.36, wide * 0.56, step * 0.32);
    }
    for (let k = 0; k <= cols; k++) fill(g, '#c9ccc8', pad + first + k * wide - 0.4, top, 0.8, step * n);
  },
};

export function notice(kind, { w, h, here }) {
  if (!NOTICES[kind]) throw new Error(`There is no notice "${kind}"`);
  return { w, h, paint(g, W = w, H = h) { NOTICES[kind](g, W, H, { here }); } };
}

// ---------- the boards that the things in fittings.js ask for by themselves ----------

// A donut from above, and a cup with its lid: x is its middle, y its top.
function donut(g, x, y, r, icing) {
  dot(g, '#c58a4c', x, y, r);
  dot(g, icing, x, y, r * 0.84);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * (0.45 + (i % 3) * 0.13); dot(g, ['#fff6e6', '#f0b43c', '#7fc4e8'][i % 3], x + Math.cos(a) * q, y + Math.sin(a) * q, r * 0.05); }
  dot(g, '#7d4c26', x, y, r * 0.27);
}
function cup(g, x, y, w, h, band) {
  area(g, WHITE, [[x - w * 0.42, y + h * 0.12], [x + w * 0.42, y + h * 0.12], [x + w * 0.31, y + h], [x - w * 0.31, y + h]]);
  area(g, band, [[x - w * 0.385, y + h * 0.4], [x + w * 0.385, y + h * 0.4], [x + w * 0.345, y + h * 0.72], [x - w * 0.345, y + h * 0.72]]);
  round(g, '#ece6dc', x - w / 2, y, w, h * 0.13, h * 0.04);
}

const YELLOW = '#f4c21b';
export const FITTINGS = {
  // On the ticket gate of the wide lane
  wheelchair: { w: 44, h: 44, paint(g, w, h) {
    fill(g, '#1d5fb4', 0, 0, w, h);
    g.translate(w / 2, h / 2);
    g.scale(w / 49, h / 49);
    wheelchair(g, WHITE);
  } },
  // On the band of the round desk. Its ground is also the colour of the whole band.
  desk: { w: 330, h: 50, paint(g, w, h) {
    fill(g, '#dededa', 0, 0, w, h);
    const size = h * 0.56, name = 'Bukit Bintang', y = h * 0.33, wide = long(g, name, size), code = h * 1.02, x = (w - wide - code - h * 0.16) / 2;
    mark(g, 'KG18A', x, y - h * 0.2, code, h * 0.4);
    write(g, name, x + code + h * 0.16, y, size, w - x - code - h * 0.16);
    const below = ['Perkhidmatan Pelanggan', 'Customer Service'], small = h * 0.3, all = below.map((text) => long(g, text, small, 500)), gap = h * 0.24, x1 = (w - all[0] - all[1] - gap) / 2;
    write(g, below[0], x1, h * 0.79, small, w, { weight: 500 });
    write(g, below[1], x1 + all[0] + gap, h * 0.79, small, w, { weight: 500, ink: SOFT });
  } },
  // On a ticket machine: the line of amber letters, and the screen with the map of the lines
  ticketLine: { w: 118, h: 18, paint(g, w, h) {
    fill(g, '#121316', 0, 0, w, h);
    write(g, 'NOTES & COINS', w / 2, h * 0.53, h * 0.74, w * 0.94, { weight: 700, ink: '#ffa21f', align: 'center' });
  } },
  ticketScreen: { w: 130, h: 70, paint(g, w, h) {
    fill(g, '#2b8df0', 0, 0, w, h);
    fill(g, '#1559b8', 0, 0, w, h * 0.2);
    write(g, 'Pilih stesen', w * 0.04, h * 0.105, h * 0.125, w * 0.44, { ink: WHITE });
    write(g, 'Select station', w * 0.96, h * 0.105, h * 0.125, w * 0.46, { ink: WHITE, align: 'right' });
    round(g, WHITE, w * 0.04, h * 0.27, w * 0.6, h * 0.65, 4);
    g.lineCap = g.lineJoin = 'round';
    for (const [ink, ...line] of [['#1f7a45', [0.08, 0.42], [0.3, 0.5], [0.44, 0.66], [0.6, 0.72]], ['#d2224a', [0.58, 0.34], [0.4, 0.5], [0.14, 0.72]], ['#e08a1e', [0.1, 0.84], [0.3, 0.74], [0.36, 0.36]], ['#7dba00', [0.2, 0.33], [0.3, 0.5], [0.26, 0.86]]]) {
      g.strokeStyle = ink; g.lineWidth = h * 0.035; g.beginPath(); for (const [x, y] of line) g.lineTo(w * x, h * y); g.stroke();
    }
    for (const [x, y] of [[0.3, 0.5], [0.44, 0.66], [0.4, 0.5]]) { g.fillStyle = '#26282c'; g.beginPath(); g.arc(w * x, h * y, h * 0.035, 0, Math.PI * 2); g.fill(); }
    for (const [i, ink] of ['#ffd24a', '#dff0ff', '#dff0ff'].entries()) round(g, ink, w * 0.69, h * (0.28 + i * 0.22), w * 0.27, h * 0.17, 3);
  } },
  // Over the ticket machines: somebody at a machine
  tickets: { w: 44, h: 44, paint(g, w, h) {
    fill(g, '#e3e5e2', 0, 0, w, h);
    const k = w / 44, ink = '#15181d';
    round(g, ink, 7 * k, 7 * k, 13 * k, 31 * k, 2 * k);
    fill(g, '#e3e5e2', 9.5 * k, 11 * k, 8 * k, 7 * k);
    fill(g, '#e3e5e2', 9.5 * k, 22 * k, 8 * k, 2.5 * k);
    g.fillStyle = ink; g.beginPath(); g.arc(30 * k, 10 * k, 3.6 * k, 0, Math.PI * 2); g.fill();
    round(g, ink, 25.5 * k, 15 * k, 9 * k, 13 * k, 2 * k);
    fill(g, ink, 26.5 * k, 26 * k, 3.2 * k, 12 * k);
    fill(g, ink, 30.6 * k, 26 * k, 3.2 * k, 12 * k);
    fill(g, ink, 20.5 * k, 18 * k, 7 * k, 2.6 * k);
  } },
  // The back of a sign that is read from one side only
  blank: { w: 8, h: 28, paint(g, w, h) { fill(g, '#8c8e8b', 0, 0, w, h); } },
  // For the fire service: beside doors and over the cabinets with a hose. An extinguisher and a flame
  fire: { w: 33, h: 33, paint(g, w, h) {
    fill(g, '#cc2019', 0, 0, w, h);
    g.translate(w / 2, h / 2);
    g.scale(w / 48, h / 48);
    round(g, WHITE, -15, -8, 14, 28, 4);
    fill(g, WHITE, -10.6, -14, 5.2, 7);
    fill(g, WHITE, -13, -17, 13, 3.4);
    g.strokeStyle = WHITE;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(-8, -15.6);
    g.quadraticCurveTo(-21, -14, -19.4, 6);
    g.stroke();
    g.fillStyle = WHITE;
    g.beginPath();
    g.moveTo(11, -14);
    g.quadraticCurveTo(21, 0, 19, 11);
    g.quadraticCurveTo(17, 20, 10.6, 20);
    g.quadraticCurveTo(3.4, 19, 3.4, 10);
    g.quadraticCurveTo(4, 4, 8, 0);
    g.quadraticCurveTo(8, 5, 11, 6);
    g.quadraticCurveTo(13.6, -4, 11, -14);
    g.fill();
  } },
  // On the doors of the fire service: a rolled up hose, a flame and what it is
  hoseReel: { w: 48, h: 66, paint(g, w, h) {
    fill(g, '#cc2019', 0, 0, w, h);
    g.strokeStyle = WHITE;
    for (const [r, wide] of [[0.27, 0.06], [0.17, 0.05], [0.07, 0.05]]) { g.lineWidth = w * wide; g.beginPath(); g.arc(w * 0.5, h * 0.33, w * r, 0, Math.PI * 2); g.stroke(); }
    fill(g, WHITE, w * 0.22, h * 0.57, w * 0.56, h * 0.025);
    for (const [text, y] of [['GELUNG HOS', 0.7], ['HOSE REEL', 0.85]]) { const size = Math.min(h * 0.12, (h * 0.12 * w * 0.86) / long(g, text, h * 0.12)); write(g, text, w / 2, h * y, size, w * 0.9, { ink: WHITE, align: 'center' }); }
  } },
  // Over the stand of the robot
  cafe: { w: 150, h: 30, paint(g, w, h) {
    fill(g, '#e07f1a', 0, 0, w, h);
    write(g, 'ROBOT CAFE', w / 2, h * 0.52, h * 0.74, w * 0.94, { weight: 800, ink: WHITE, align: 'center' });
  } },
  // Beside the ticket machines: two sheets with tables, two with rules, a long list with a sign before every line, and a blue foot with names.
  // Only fine rows, as on the timetables: nobody should learn wrong fares.
  fares: { w: 138, h: 142, paint(g, w, h) {
    fill(g, '#eceeec', 0, 0, w, h);
    const foot = h * 0.042, low = h - foot - 1, mid = low * 0.5, sheet = (x, y, sw, sh, cap) => { fill(g, '#b9bcba', x, y, sw, sh); fill(g, '#fdfdfb', x + 0.6, y + 0.6, sw - 1.2, sh - 1.2); fill(g, cap, x + 0.6, y + 0.6, sw - 1.2, sh * 0.075); };
    const sw = w * 0.325, two = w * 0.345, list = w * 0.69, lw = w - list;
    sheet(0, 0, sw, mid - 1.5, '#4a4d52');
    sheet(two, 0, sw, mid - 1.5, '#4a4d52');
    sheet(0, mid + 1, sw, low - mid - 2, '#4a4d52');
    sheet(two, mid + 1, sw, low - mid - 2, '#e0912e');
    sheet(list, 0, lw, low - 1, '#6b6e73');
    write(g, 'Tambang', sw * 0.06, mid * 0.13, mid * 0.07, sw * 0.8);
    write(g, 'Fares', two + sw * 0.06, mid * 0.13, mid * 0.07, sw * 0.8);
    for (let i = 0; i < 11; i++) {
      const y = mid * (0.21 + i * 0.066);
      if (i % 5 === 0) fill(g, '#a8303a', sw * 0.06, y, sw * 0.88, mid * 0.035);
      else for (const [x, l] of [[0.06, 0.3], [0.46, 0.1], [0.62, 0.1], [0.8, 0.12]]) fill(g, '#9a9d9f', sw * x, y, sw * l, mid * 0.022);
      for (const x of [0.06, 0.24, 0.42, 0.6, 0.78]) fill(g, i % 2 ? '#a4a7a9' : '#c3c6c6', two + sw * x, y, sw * 0.13, mid * 0.024);
    }
    for (const x of [0, two]) for (let i = 0; i < 17; i++) if (i % 6 !== 5) fill(g, '#a9acad', x + sw * 0.07, mid + (low - mid) * (0.13 + i * 0.048), sw * [0.86, 0.8, 0.84, 0.5, 0.82, 0][i % 6], mid * 0.018);
    for (let i = 0; i < 12; i++) {
      const y = low * (0.075 + i * 0.075), s = low * 0.036;
      fill(g, ['#d7393d', '#e9edf0', '#3d6fb4'][i % 3], list + lw * 0.07, y, s, s);
      fill(g, '#4a4d52', list + lw * 0.26, y + s * 0.1, lw * [0.5, 0.62, 0.42][i % 3], s * 0.34);
      fill(g, '#a9acad', list + lw * 0.26, y + s * 0.66, lw * [0.6, 0.46, 0.55][i % 3], s * 0.26);
    }
    fill(g, '#1c3f86', 0, h - foot, w, foot);
    for (const x of [0.03, 0.2, 0.37, 0.52]) { dot(g, WHITE, w * x, h - foot / 2, foot * 0.24); fill(g, '#dfe7f5', w * (x + 0.02), h - foot * 0.62, w * 0.1, foot * 0.24); }
    write(g, 'Rapid KL', w * 0.98, h - foot * 0.46, foot * 0.72, w * 0.25, { weight: 700, ink: WHITE, align: 'right' });
  } },
  // At the corner of the ticket machines
  sticker: { w: 22, h: 35, paint(g, w, h) {
    fill(g, '#2b62c4', 0, 0, w, h);
    fill(g, '#e2457a', 0, h * 0.62, w, h * 0.38);
    round(g, WHITE, w * 0.24, h * 0.16, w * 0.52, h * 0.44, 2);
    fill(g, '#2b62c4', w * 0.32, h * 0.23, w * 0.36, h * 0.26);
  } },
  // Beside the shop with the donuts
  donutsLeft: { w: 48, h: 113, paint(g, w, h) {
    fill(g, '#b3224c', 0, 0, w, h);
    write(g, 'DONUTS', w / 2, h * 0.075, h * 0.072, w * 0.84, { weight: 800, ink: WHITE, align: 'center' });
    donut(g, w * 0.34, h * 0.27, w * 0.27, '#f6e3c9');
    donut(g, w * 0.7, h * 0.4, w * 0.25, '#f08db4');
    cup(g, w * 0.36, h * 0.6, w * 0.5, h * 0.27, '#6b3a1f');
    donut(g, w * 0.72, h * 0.83, w * 0.24, '#6b3a1f');
    write(g, 'Manis!', w / 2, h * 0.955, h * 0.04, w * 0.8, { weight: 600, ink: WHITE, align: 'center' });
  } },
  donutsRight: { w: 78, h: 136, paint(g, w, h) {
    fill(g, '#d4602a', 0, 0, w, h);
    write(g, 'KOPI &', w / 2, h * 0.08, h * 0.075, w * 0.8, { weight: 800, ink: WHITE, align: 'center' });
    write(g, 'DONUTS', w / 2, h * 0.165, h * 0.075, w * 0.84, { weight: 800, ink: WHITE, align: 'center' });
    fill(g, '#b04a1c', 0, h * 0.86, w, h * 0.14);
    cup(g, w * 0.36, h * 0.38, w * 0.56, h * 0.44, '#f4ede0');
    donut(g, w * 0.7, h * 0.8, w * 0.27, '#f3cf9a');
  } },
  // Under the green lamps: the way out, and somebody who runs through a door
  wayOut: { w: 130, h: 42, paint(g, w, h) {
    fill(g, '#19a06c', 0, 0, w, h);
    const ink = '#e9fff2';
    write(g, 'KELUAR', w * 0.05, h * 0.53, h * 0.68, w * 0.68, { weight: 700, ink });
    round(g, ink, w * 0.77, h * 0.1, w * 0.19, h * 0.8, 2);
    g.translate(w * 0.86, h * 0.5);
    g.scale(h / 42, h / 42);
    g.fillStyle = g.strokeStyle = '#19a06c';
    g.beginPath(); g.arc(1.6, -10.5, 2.7, 0, Math.PI * 2); g.fill();
    g.lineWidth = 3; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0.8, -6); g.lineTo(-1.2, 1.5); g.lineTo(3.6, 5); g.lineTo(2.4, 12); g.moveTo(-1.2, 1.5); g.lineTo(-3.4, 7); g.lineTo(-8.4, 7.4); g.stroke();
    g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0.8, -5); g.lineTo(5.4, -1.2); g.lineTo(8, -3.4); g.moveTo(0.4, -5.2); g.lineTo(-5, -3.6); g.lineTo(-6.2, 0.4); g.stroke();
  } },
  // Over the gates, for who comes to them: at both ends one goes through, in the middle not. All four signs are on one yellow plate.
  lanes: { w: 180, h: 36, paint(g, w, h) {
    const black = '#101114', step = (w - h * 0.94) / 4, r = h * 0.36;
    fill(g, YELLOW, 0, 0, w, h);
    for (const i of [-1.5, -0.5, 0.5, 1.5]) {
      const x = w / 2 + i * step, y = h / 2;
      if (Math.abs(i) < 1) { dot(g, black, x, y, r); fill(g, '#e9ecef', x - r * 0.66, y - r * 0.2, r * 1.32, r * 0.4); continue; }
      round(g, black, x - r, y - r, r * 2, r * 2, r * 0.16);
      fill(g, '#f7f8f6', x - r * 0.17, y - r * 0.72, r * 0.34, r * 0.8);
      area(g, '#f7f8f6', [[x - r * 0.56, y], [x + r * 0.56, y], [x, y + r * 0.72]]);
    }
  } },
};
