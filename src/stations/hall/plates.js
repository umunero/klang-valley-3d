// Boards for a ticket hall that paint themselves, for `boards: {}` of a station's file (see ../README.md): { w, h, paint(g, w, h) {} }.
// They look like the signs of the MRT: light grey plates with black letters, the English words smaller and orange, and green for the line.
//   plate(rows, { w, h }): a sign, for example to hang from the ceiling. list(title, rows, { w, h }): a white list of exits or places on a wall.
//   notice(kind, { w, h }): a map of the 'lines', a map of the 'area' or a timetable ('times'), for a frame on a wall.
//   FITTINGS: the boards that the things in fittings.js ask for by themselves.
// All sizes are in dots, about 110 for a metre. All boards of a station share one picture, so none is larger than it has to be.
// Nothing here needs three.js or a browser.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const INK = '#17181b', SOFT = '#d9742b', LINE = '#0b8a43', PLATE = '#e4e6e3', PAPER = '#f4f5f3', WHITE = '#ffffff';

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
  write(g, text, x + w / 2, y + h / 2, h * 0.72, w * 0.84, { weight: 700, ink: WHITE, align: 'center' });
}

// An arrow, r dots to each side of its middle. It is drawn, because phones show some arrows as pictures.
const WAYS = { up: 0, upright: 0.25, right: 0.5, down: 1, left: -0.5, upleft: -0.25 };
function arrow(g, x, y, r, way) {
  if (WAYS[way] === undefined) throw new Error(`There is no way "${way}"`);
  g.save();
  g.translate(x, y);
  g.rotate(WAYS[way] * Math.PI);
  g.strokeStyle = INK;
  g.lineWidth = r * 0.32;
  g.lineJoin = 'miter';
  g.lineCap = 'butt';
  g.beginPath();
  g.moveTo(0, r);
  g.lineTo(0, -r * 0.7);
  g.moveTo(-r * 0.78, -r * 0.02);
  g.lineTo(0, -r * 0.78);
  g.lineTo(r * 0.78, -r * 0.02);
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

// How large the letters of a sign are, the same in all its rows: { size, small: of the English words, beside: these stand beside the others and not
// below them }, whatever makes them larger. rows: [{ text, sub, room: how wide the words can be }, ...], h: how high a row is.
const BESIDE = { size: 0.76, small: 0.5, gap: 0.3 }, BELOW = { size: 0.56, small: 0.34 };
function letters(g, rows, h) {
  const least = (part) => Math.min(1, ...rows.map(part));
  const next = least(({ text, sub, room }) => room / (long(g, text, h * BESIDE.size) + (sub ? h * BESIDE.gap + long(g, sub, h * BESIDE.small, 500) : 0)));
  const over = least(({ text, room }) => room / long(g, text, h * BELOW.size));
  if (!rows.some((r) => r.sub) || next * BESIDE.size > over * BELOW.size * 1.12) return { size: h * BESIDE.size * next, small: h * BESIDE.small * next, gap: h * BESIDE.gap * next, beside: true };
  return { size: h * BELOW.size * over, small: h * BELOW.small * least(({ sub, room }) => (sub ? room / long(g, sub, h * BELOW.small, 500) : 1)), beside: false };
}

// rows: [{ way: 'up', 'down', 'left', 'right', 'upleft', 'upright' or null, text: 'Keluar', sub: 'Way Out', mark: 'KG' or null,
// icon: 'toilet', 'lift', 'wheelchair' or null }, ...]
export function plate(rows, { w, h }) {
  return { w, h, paint(g, W = w, H = h) {
    const edge = ground(g, W, H, PLATE), high = (H - edge * 2) / rows.length, x0 = edge + high * 0.24, end = W - x0;
    const all = rows.map((r) => ({ ...r, x: before(g, r, x0, 0, high, false) })), set = letters(g, all.filter((r) => r.text).map((r) => ({ ...r, room: end - r.x })), high), soft = { weight: 500, ink: SOFT };
    all.forEach((r, i) => {
      const y = edge + high * i, m = y + high / 2, max = end - r.x;
      if (i) fill(g, '#bcbfbb', edge, y - 0.5, W - edge * 2, 1);
      before(g, r, x0, m, high);
      if (!r.text) return;
      if (!r.sub || set.beside) {
        const next = r.x + write(g, r.text, r.x, m, set.size, max) + set.gap;
        if (r.sub) write(g, r.sub, next, m + set.size * 0.066, set.small, end - next, soft);
      } else {
        write(g, r.text, r.x, y + high * 0.33, set.size, max);
        write(g, r.sub, r.x, y + high * 0.77, set.small, max, soft);
      }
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
  places.forEach((place, i) => {
    const text = place + (i < places.length - 1 ? ',' : '');
    if (fits(text)) put(text);
    else text.split(' ').forEach(put);
  });
  return out;
}

// A white list on a wall. rows: 'a place', or [letter or null, 'a place', 'another one', ...], or { mark, text, sub }. The letter stands in a green square.
export function list(title, rows, { w, h }) {
  const all = rows.map((r) => {
    if (typeof r === 'string') return { places: [r] };
    if (Array.isArray(r)) return { letter: r[0], places: r.slice(1).flat() };
    return { letter: r.mark ?? r.letter, places: [r.text ?? r.places, r.sub].flat().filter(Boolean) };
  });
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

// ---------- what hangs in the frames on the walls ----------

// Lines as one could draw them on a napkin, not to scale: [colour, code, where the code stands, corners from 0 to 1].
const MAP = [
  ['#5bb4ea', 'SA', [0.05, 0.64], [[0.05, 0.72], [0.26, 0.72], [0.34, 0.8], [0.62, 0.8]]],
  ['#8e2434', 'SP', [0.36, 0.95], [[0.47, 0.18], [0.57, 0.3], [0.57, 0.68], [0.4, 0.9]]],
  ['#fe8e10', 'AG', [0.94, 0.34], [[0.49, 0.14], [0.6, 0.27], [0.6, 0.42], [0.93, 0.42]]],
  ['#7dba00', 'MR', [0.42, 0.66], [[0.47, 0.6], [0.63, 0.6], [0.7, 0.5], [0.66, 0.34]]],
  ['#e0115f', 'KJ', [0.94, 0.12], [[0.93, 0.2], [0.76, 0.2], [0.42, 0.62], [0.16, 0.62], [0.1, 0.9]]],
  ['#f7c600', 'PY', [0.05, 0.32], [[0.05, 0.4], [0.24, 0.4], [0.36, 0.28], [0.74, 0.28], [0.79, 0.6], [0.79, 0.95]]],
  ['#0b8a43', 'KG', [0.05, 0.12], [[0.05, 0.2], [0.3, 0.2], [0.5, 0.48], [0.74, 0.48], [0.94, 0.84]]],
];

// What is around the station, in metres from the middle of its platforms: x to the east, y to the south. The exits, where one gets out; the
// two big streets as a place and the way they run: Jalan Bukit Bintang over the station and Jalan Sultan Ismail; the station of the monorail.
// E is drawn 7 m too far north, so that its letter does not lie on that of D.
const AROUND = {
  exits: [['A', -76, 14], ['C', -2, 19], ['D', 107, -65], ['E', 107, -96], ['F', 43, -68]],
  along: -0.663, crossing: [67, -53, 1.265], monorail: [91, 22], middle: [15, -35], wide: 236, high: 156,
};

const NOTICES = {
  // A map of the lines: coloured lines with white dots on a dark ground
  lines(g, W, H) {
    ground(g, W, H, '#121922', '#0b0f14');
    const head = Math.min(H * 0.16, W * 0.13), pad = W * 0.05, at = ([x, y]) => [pad + x * (W - pad * 2), head + y * (H - head) * 0.97];
    write(g, 'Peta Laluan', pad, head * 0.6, head * 0.58, W * 0.5, { ink: WHITE });
    write(g, 'Route Map', W - pad, head * 0.62, head * 0.44, W * 0.34, { weight: 500, ink: '#f0a35e', align: 'right' });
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
    for (const p of [[0.42, 0.62], [0.57, 0.48], [0.68, 0.48], [0.76, 0.48], [0.57, 0.3], [0.6, 0.28]]) {
      dot(g, '#0b0f14', ...at(p), wide * 1.15);
      dot(g, WHITE, ...at(p), wide * 0.82);
    }
    dot(g, WHITE, ...at([0.68, 0.48]), wide * 1.5); // here
    dot(g, '#e3261c', ...at([0.68, 0.48]), wide * 1.1);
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

export function notice(kind, { w, h }) {
  if (!NOTICES[kind]) throw new Error(`There is no notice "${kind}"`);
  return { w, h, paint(g, W = w, H = h) { NOTICES[kind](g, W, H); } };
}

// ---------- the boards that the things in fittings.js ask for by themselves ----------

const YELLOW = '#f4c21b';
function sign(g, w, h) {
  fill(g, '#101114', 0, 0, w, h);
  round(g, YELLOW, w * 0.03, h * 0.03, w * 0.94, h * 0.94, w * 0.05);
  dot(g, '#101114', w / 2, h / 2, w * 0.39);
}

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
    write(g, 'Perkhidmatan Pelanggan', w / 2, h * 0.78, h * 0.33, w * 0.9, { ink: SOFT, align: 'center' });
  } },
  // Over the ticket machines
  tickets: { w: 176, h: 28, paint(g, w, h) {
    fill(g, '#dededa', 0, 0, w, h);
    const a = long(g, 'Tiket', h * 0.74), c = long(g, 'Tickets', h * 0.56, 500), x = (w - a - c - h * 0.4) / 2;
    write(g, 'Tiket', x, h * 0.5, h * 0.74, w);
    write(g, 'Tickets', x + a + h * 0.4, h * 0.54, h * 0.56, w, { weight: 500, ink: SOFT });
  } },
  // The back of a sign that is read from one side only
  quiet: { w: 8, h: 8, paint(g, w, h) { fill(g, '#8c8e8b', 0, 0, w, h); } },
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
  // Over the gates: here one goes through, and here not. The corners are dark, for the case of the board.
  go: { w: 40, h: 40, paint(g, w, h) {
    sign(g, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(w / 40, h / 40);
    fill(g, YELLOW, -2.6, -10, 5.2, 11);
    area(g, YELLOW, [[-8.6, 0], [8.6, 0], [0, 10.4]]);
    g.restore();
  } },
  stop: { w: 40, h: 40, paint(g, w, h) {
    sign(g, w, h);
    fill(g, YELLOW, w * 0.27, h * 0.425, w * 0.46, h * 0.15);
  } },
};
