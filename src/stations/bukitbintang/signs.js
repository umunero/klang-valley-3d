// The boards on the platforms of the MRT station Bukit Bintang, painted after photos: the green and grey ones over the platform doors,
// the light ones that hang from the ceiling, the plate with the list of stations, and adverts that we made up ourselves (no brands).
// They share one picture of their own, see `rooms` in ../README.md. The letters are Signika, much like the ones on the real boards.

const FONT = '"Signika Variable", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const GREEN = '#0a9a3f', GREY = '#6d6170', PLATE = '#c3c0ba', INK = '#1a1b1d', ORANGE = '#ee6b3c';

// One line of text, never wider than max.
function say(g, text, x, y, size, { max = Infinity, weight = 500, align = 'left', color = INK, style = '' } = {}) {
  do g.font = `${style} ${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 1) > 6);
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(text, x, y);
  return g.measureText(text).width;
}
const area = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
const shape = (g, color, ...points) => {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
const disc = (g, color, x, y, r) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };

function arrow(g, x, y, r, turn, color = INK) {
  g.save();
  g.translate(x, y);
  g.rotate(turn * Math.PI);
  g.strokeStyle = color;
  g.lineWidth = r * 0.26;
  g.beginPath();
  g.moveTo(0, r);
  g.lineTo(0, -r * 0.86);
  g.moveTo(-r * 0.62, -r * 0.2);
  g.lineTo(0, -r * 0.9);
  g.lineTo(r * 0.62, -r * 0.2);
  g.stroke();
  g.restore();
}

// A train from the front, for the boards that lead to one.
function train(g, x, y, s) {
  g.fillStyle = INK;
  g.beginPath();
  g.roundRect(x - s * 0.36, y - s * 0.44, s * 0.72, s * 0.74, s * 0.14);
  g.fill();
  area(g, PLATE, x - s * 0.26, y - s * 0.26, s * 0.52, s * 0.26);
  for (const k of [-1, 1]) {
    disc(g, PLATE, x + k * s * 0.2, y + s * 0.16, s * 0.06);
    shape(g, INK, [x + k * s * 0.12, y + s * 0.3], [x + k * s * 0.24, y + s * 0.3], [x + k * s * 0.38, y + s * 0.48], [x + k * s * 0.26, y + s * 0.48]);
  }
}

// Over a platform door: the name of the station, below it where the trains go.
const door = (number, to, way, sponsor) => ({
  w: 700, h: 137,
  paint(g) {
    const w = 860, h = 168;
    g.scale(700 / w, 137 / h);
    area(g, GREY, 0, 0, w, h);
    area(g, GREEN, 0, 0, w, h * 0.42);
    const top = h * 0.22, white = { color: '#ffffff' };
    if (sponsor) {
      say(g, 'PAVILION', w * 0.24, top - 6, 30, { ...white, weight: 400, align: 'center' });
      say(g, 'KUALA LUMPUR', w * 0.24, top + 16, 12, { ...white, weight: 500, align: 'center' });
    }
    const x = w * (sponsor ? 0.34 : 0.3), long = say(g, 'BUKIT BINTANG', x, top + 2, 50, { ...white, weight: 700, max: w * 0.42 });
    say(g, '18A', x + long + 20, top + 2, 46, { ...white, weight: 700 });
    // The frame with the end of the line, and arrows that point to where the train goes.
    const x0 = w * 0.135, x1 = w * 0.665, y0 = h * 0.52, y1 = h * 0.92, my = (y0 + y1) / 2 + 2;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 4;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < 3; i++) {
      const x = x1 - 26 - i * 23, k = way * 13;
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(x - k * 0.6, y0 + 8);
      g.lineTo(x + k * 0.6, my - 2);
      g.lineTo(x - k * 0.6, y1 - 8);
      g.stroke();
    }
    area(g, GREEN, x0 + 12, y0 + 9, 32, y1 - y0 - 18);
    say(g, 'KG', x0 + 28, my, 15, { ...white, weight: 700, align: 'center' });
    say(g, to, (x0 + 46 + x1 - 84) / 2, my, 38, { ...white, weight: 500, align: 'center', max: x1 - x0 - 150 });
    area(g, GREEN, w * 0.69, y0, w * 0.16, y1 - y0);
    say(g, 'Platform', w * 0.698, y0 + 17, 23, { ...white, weight: 600, style: 'italic', max: w * 0.1 });
    say(g, number, w * 0.828, my + 2, 62, { ...white, weight: 600, align: 'center' });
  },
});

// Boards that hang from the ceiling: three rows with thin lines between them, only the first one is in use. So each board is a
// picture of its first row (ROW: how much of the board that is), and all have the same picture of the two empty ones, `rows`.
const HIGH = 130, FIRST = 55, SCALE = 508 / 700;
export const ROW = FIRST / HIGH;
const between = (g, y) => area(g, '#a9a9a4', 0, y - 1, 700, 2);
const hanging = (write) => ({
  w: 508, h: FIRST,
  paint(g) {
    g.scale(SCALE, SCALE);
    area(g, PLATE, 0, 0, 700, 80);
    between(g, FIRST / SCALE);
    write(g, 40, 700);
  },
});
const empty = {
  w: 40, h: HIGH - FIRST,
  paint(g) {
    g.scale(SCALE, SCALE);
    area(g, PLATE, 0, 0, 700, 140);
    between(g, 0);
    between(g, 52);
  },
};
const wayOut = (turn) => hanging((g, y) => {
  arrow(g, 40, y, 24, turn);
  const long = say(g, 'Keluar', 80, y + 2, 58, { weight: 700 });
  say(g, 'Way Out', 80 + long + 18, y + 2, 58, { weight: 400, color: ORANGE, style: 'italic' });
});
const toTrain = (number, to, turn) => hanging((g, y, w) => {
  arrow(g, 38, y, 25, turn);
  train(g, 100, y, 52);
  const long = say(g, `Platform ${number}`, 136, y + 2, 58, { weight: 500 }), x = 136 + long + 16;
  area(g, INK, x, y - 28, 3, 56);
  say(g, to, x + 18, y + 3, 40, { weight: 600, max: w - x - 80 });
  area(g, GREEN, w - 48, y - 26, 30, 52);
  say(g, 'KG', w - 33, y + 2, 15, { weight: 700, color: '#ffffff', align: 'center' });
});

// left: which way its arrow points. Right over a way out it has none.
const exit = (left) => ({
  w: 230, h: 70,
  paint(g, w, h) {
    area(g, '#0f7a55', 0, 0, w, h);
    if (left === null) return say(g, 'KELUAR', w / 2, h / 2 + 3, 54, { weight: 600, color: '#ffffff', align: 'center', max: w - 20 });
    say(g, 'KELUAR', left ? w - 10 : 10, h / 2 + 3, 50, { weight: 600, color: '#ffffff', align: left ? 'right' : 'left', max: w - 66 });
    arrow(g, left ? 32 : w - 32, h / 2, 22, left ? -0.5 : 0.5, '#ffffff');
  },
});

// Where the lift is: an arrow, and people in a box. left: which way the arrow points, null: straight on.
const lift = (left) => ({
  w: 220, h: 110,
  paint(g, w, h) {
    area(g, '#26282b', 0, 0, w, h);
    const x = left ? h * 1.08 : h * 0.06, s = h * 0.88, y = h * 0.06;
    area(g, '#e9e9e4', x, y, s, s);
    arrow(g, left ? h * 0.52 : w - h * 0.52, h / 2, h * 0.24, left === null ? 0 : left ? -0.5 : 0.5, '#f2f2ee');
    for (const k of [0.27, 0.5, 0.73]) {
      disc(g, INK, x + s * k, y + s * 0.42, s * 0.07);
      area(g, INK, x + s * (k - 0.075), y + s * 0.51, s * 0.15, s * 0.36);
    }
    shape(g, INK, [x + s * 0.32, y + s * 0.26], [x + s * 0.4, y + s * 0.12], [x + s * 0.48, y + s * 0.26]);
    shape(g, INK, [x + s * 0.54, y + s * 0.12], [x + s * 0.7, y + s * 0.12], [x + s * 0.62, y + s * 0.26]);
  },
});

// Over the doors of the lift: it goes up to the way out.
const liftOut = {
  w: 380, h: 64,
  paint(g, w, h) {
    area(g, PLATE, 0, 0, w, h);
    const y = h / 2, x = 84;
    arrow(g, 30, y, 21, 0);
    // Somebody in a wheelchair
    disc(g, INK, x - 3, y - 22, 5);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x - 3, y - 15);
    g.lineTo(x - 3, y + 1);
    g.lineTo(x + 12, y + 1);
    g.lineTo(x + 18, y + 18);
    g.stroke();
    g.beginPath();
    g.arc(x - 1, y + 8, 14, 0.25, 4.2);
    g.stroke();
    const long = say(g, 'Keluar', 122, y + 2, 44, { weight: 700 });
    say(g, 'Way Out', 122 + long + 14, y + 2, 44, { weight: 400, color: ORANGE, style: 'italic', max: w - long - 146 });
  },
};

// The plate on the posts: which platform this is, and the stations one can get to from here.
const NORTH = ['Merdeka', 'Pasar Seni', 'Muzium Negara', 'Semantan', 'Pusat Bandar Damansara', 'Phileo Damansara', 'TTDI', 'Bandar Utama', 'Mutiara Damansara', 'Surian', 'Kota Damansara', 'Kwasa Sentral', 'Kwasa Damansara'];
const SOUTH = ['Tun Razak Exchange', 'Cochrane', 'Maluri', 'Taman Pertama', 'Taman Midah', 'Taman Mutiara', 'Taman Connaught', 'Taman Suntex', 'Sri Raya', 'Bandar Tun Hussein Onn', 'Batu 11 Cheras', 'Bukit Dukung', 'Sungai Jernih', 'Stadium Kajang', 'Kajang'];
// Where one changes to other lines, in the colours that these lines have in the game. At Muzium Negara: those of KL Sentral.
const KJ = '#e0115f', AG = '#fe8e10', PY = '#f7c600';
const CHANGE = {
  Merdeka: [AG, '#8e2434'], 'Pasar Seni': [KJ], 'Muzium Negara': [KJ, '#7dba00', '#139593'], 'Bandar Utama': ['#5bb4ea'], 'Kwasa Damansara': [PY],
  'Tun Razak Exchange': [PY], Maluri: [AG],
};
export const LISTS = { north: NORTH, south: SOUTH, change: CHANGE }; // the test compares them with the lines
const post = (number, to, stations) => ({
  w: 186, h: 744,
  paint(g) {
    const w = 236, h = 944;
    g.scale(186 / w, 744 / h);
    area(g, PLATE, 0, 0, w, h);
    say(g, 'Platform', w / 2, 56, 38, { weight: 500, align: 'center' });
    say(g, number, w / 2, 134, 112, { weight: 500, align: 'center' });
    area(g, GREEN, 0, 200, w, 20);
    say(g, to, w / 2, 211, 15, { weight: 600, color: '#ffffff', align: 'center' });
    const y0 = 262, step = 31.2, x = 26;
    area(g, INK, x - 1.5, y0, 3, step * (stations.length - 1));
    stations.forEach((name, i) => {
      const y = y0 + i * step;
      if (i % 2) area(g, '#c9c8c2', x + 14, y - step * 0.42, w - x - 28, step * 0.84);
      disc(g, INK, x, y, 5);
      say(g, name, x + 22, y + 1, 17, { weight: i === stations.length - 1 ? 700 : 500, max: 128 });
      (CHANGE[name] ?? []).forEach((color, k) => area(g, color, w - 32 - k * 18, y - 7, 14, 14));
    });
    say(g, 'Bukit Bintang  KG18A', w / 2, h - 182, 18, { weight: 600, align: 'center' });
    say(g, 'Anda di sini   You are here', w / 2, h - 158, 12, { weight: 400, align: 'center' });
    // Below it a small map of the way
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.strokeRect(40, h - 118, w - 80, 78);
    for (const [px, py, pw, ph] of [[48, 110, 140, 6], [48, 96, 60, 14], [122, 92, 66, 18], [48, 66, 34, 18], [94, 62, 94, 14]]) area(g, '#a9a8a2', px, h - py, pw, ph);
    disc(g, '#d3302a', w / 2, h - 80, 6);
  },
});

// ---------- the coach for women only ----------

// Half a woman from the front, for the edge of a door: from her middle to one side and from her head down, as shares of her height.
const HEAD = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI; return [Math.cos(a) * 0.105, 0.105 + Math.sin(a) * 0.105]; });
export const WOMAN = [...HEAD, [0.004, 0.225], [0.105, 0.23], [0.14, 0.265], [0.238, 0.575], [0.224, 0.612], [0.186, 0.6], [0.112, 0.38], [0.195, 0.715], [0.082, 0.715], [0.082, 0.965], [0.062, 0.995], [0.02, 0.995], [0.004, 0.965]];
// All of her. x: her middle, y: the top of her head, tall: how tall she is. She can lie, with a turn.
function woman(g, x, y, tall, color = '#ffffff') {
  shape(g, color, ...WOMAN.map(([p, q]) => [x + p * tall, y + q * tall]), ...WOMAN.map(([p, q]) => [x - p * tall, y + q * tall]).reverse());
}
const PINK = '#d24a78', WORDS = { color: '#ffffff' };
const women = {
  w: 544, h: 144,
  paint(g, w, h) {
    area(g, PINK, 0, 0, w, h);
    // Five of them, the ones outside paler
    for (const [i, share] of [[-2, 0.35], [2, 0.35], [-1, 0.6], [1, 0.6], [0, 1]]) woman(g, 56 + i * 17, 42 - share * 8, 62 + share * 16, `rgba(255, 255, 255, ${share})`);
    const x = 118, long = say(g, 'Koc ', x, 58, 38, { ...WORDS, weight: 600 });
    say(g, 'WANITA SAHAJA', x + long + 2, 58, 45, { ...WORDS, weight: 700, max: w - x - long - 12 });
    say(g, 'WOMEN ONLY Coach', x + 34, 99, 31, { ...WORDS, weight: 500, style: 'italic', max: w - x - 60 });
  },
};
// On the floor, for those who look at the doors. left: it lies to the left of a door, and the words are beside the door.
const sticker = (left) => ({
  w: 200, h: 208,
  paint(g, w, h) {
    area(g, PINK, 0, 0, w, h);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2.5;
    g.strokeRect(9, 9, w - 18, h - 18);
    const x = left ? w - 94 : 18, edge = left ? w - 9 : 9, to = left ? -1 : 1;
    woman(g, left ? 60 : w - 60, 24, 160);
    shape(g, '#ffffff', [edge, 9], [edge + to * 46, 9], [edge, 55]);
    say(g, 'Koc', x, 78, 16, { ...WORDS, weight: 500, max: 74 });
    say(g, 'WANITA', x, 97, 25, { ...WORDS, weight: 700, max: 76 });
    say(g, 'SAHAJA', x, 118, 17, { ...WORDS, weight: 500, max: 76 });
    area(g, '#ffffff', x, 130, 74, 2);
    say(g, 'WOMEN', x, 147, 25, { ...WORDS, weight: 700, max: 76 });
    say(g, 'ONLY Coach', x, 168, 16, { ...WORDS, weight: 500, max: 76 });
  },
});

// ---------- adverts of our own ----------

const fade = (g, w, h, ...colors) => {
  const c = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((color, i) => c.addColorStop(i / (colors.length - 1), color));
  area(g, c, 0, 0, w, h);
};

// The towers and houses of Kuala Lumpur against the evening sky, from x0 to x1 on the ground at y.
function skyline(g, x0, x1, y, high, color) {
  const at = (s) => x0 + (x1 - x0) * s;
  g.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    const w = (x1 - x0) * (0.03 + ((i * 7) % 5) * 0.006), up = high * (0.16 + ((i * 37) % 11) * 0.032);
    g.fillRect(at(i / 26), y - up, w, up);
  }
  for (const s of [0.44, 0.52]) {
    const w = (x1 - x0) * 0.024;
    for (const [k, up] of [[1, 0.62], [0.76, 0.76], [0.5, 0.86], [0.2, 0.98]]) g.fillRect(at(s) - w * k, y - high * up, w * 2 * k, high * up);
  }
  g.fillRect(at(0.44), y - high * 0.42, at(0.52) - at(0.44), high * 0.025);
  // The tower with its round head, on its hill.
  const t = at(0.74), w = (x1 - x0) * 0.008;
  g.fillRect(t - w, y - high * 0.8, w * 2, high * 0.8);
  shape(g, color, [t - w * 3, y - high * 0.74], [t + w * 3, y - high * 0.74], [t + w * 5, y - high * 0.66], [t + w * 2, y - high * 0.58], [t - w * 2, y - high * 0.58], [t - w * 5, y - high * 0.66]);
  g.fillRect(t - w * 0.35, y - high * 0.94, w * 0.7, high * 0.2);
}

// A pattern as on batik: flowers with many leaves.
function flower(g, x, y, r, leaves, colors) {
  colors.forEach((color, k) => {
    const s = r * (1 - k * 0.27);
    g.fillStyle = color;
    for (let i = 0; i < leaves; i++) {
      const a = ((i + k * 0.5) / leaves) * Math.PI * 2;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.48, s * 0.21, a, 0, Math.PI * 2);
      g.fill();
    }
  });
  disc(g, colors[0], x, y, r * 0.13);
}

const adverts = {
  // Wide ones over the three panes between two doors.
  evening: {
    w: 600, h: 383,
    paint(g) {
      const w = 690, h = 440;
      g.scale(600 / w, 383 / h);
      fade(g, w, h, '#1b2458', '#6a3a86', '#e8604c', '#ffc46b');
      disc(g, '#ffe3a1', w * 0.3, h * 0.62, 46);
      skyline(g, -10, w + 10, h * 0.86, h * 0.62, '#241a3c');
      area(g, '#160f28', 0, h * 0.86, w, h * 0.14);
      say(g, 'Naik tren, tiba awal.', 34, 62, 54, { weight: 700, color: '#ffffff' });
      say(g, 'Take the train, be there early.', 36, 106, 27, { weight: 400, color: '#ffe9c4' });
      say(g, 'Bukit Bintang to Muzium Negara: 7 minutes', w - 28, h * 0.935, 21, { weight: 500, color: '#ffc46b', align: 'right' });
    },
  },
  batik: {
    w: 600, h: 383,
    paint(g) {
      const w = 690, h = 440;
      g.scale(600 / w, 383 / h);
      area(g, '#0d4a56', 0, 0, w, h);
      for (let i = 0; i < 16; i++) flower(g, 40 + ((i * 97) % 690), 46 + ((i * 151) % 400), 46 + ((i * 5) % 4) * 15, 7 + (i % 3), [['#f2b544', '#c8452e', '#fbe7bd'], ['#e9785a', '#8d1f3c', '#ffd9a0'], ['#58b7a6', '#0b6a72', '#f4e3b2']][i % 3]);
      area(g, '#fbf3df', w * 0.24, h * 0.33, w * 0.52, h * 0.34);
      say(g, 'Batik', w / 2, h * 0.445, 76, { weight: 700, color: '#8d1f3c', align: 'center' });
      say(g, 'Khamis hari batik: every Thursday', w / 2, h * 0.585, 25, { weight: 400, color: '#0d4a56', align: 'center', max: w * 0.48 });
    },
  },
  food: {
    w: 600, h: 383,
    paint(g) {
      const w = 690, h = 440;
      g.scale(600 / w, 383 / h);
      area(g, '#f6c832', 0, 0, w, h);
      shape(g, '#e4482e', [w * 0.45, 0], [w, 0], [w, h], [w * 0.62, h]);
      disc(g, '#fdf8ea', w * 0.72, h * 0.55, 150);
      disc(g, '#e9e1cb', w * 0.72, h * 0.55, 118);
      disc(g, '#7a3b18', w * 0.7, h * 0.52, 74);
      for (let i = 0; i < 15; i++) disc(g, ['#c8452e', '#f2b544', '#3f8f3c'][i % 3], w * 0.7 + Math.cos(i * 2.4) * (18 + i * 3.4), h * 0.52 + Math.sin(i * 2.4) * (18 + i * 3.4), 10);
      say(g, 'Jalan Alor', 30, 78, 66, { weight: 700, color: '#7a1712' });
      say(g, 'opens when the sun sets', 32, 124, 25, { weight: 500, color: '#7a1712' });
      say(g, 'Pintu A', 30, h - 78, 44, { weight: 700, color: '#1a1b1d' });
      say(g, 'then a short walk', 32, h - 40, 24, { weight: 400, color: '#1a1b1d' });
    },
  },
  // Tall ones for the screens on the columns.
  gate: {
    w: 246, h: 437,
    paint(g) {
      const w = 270, h = 480;
      g.scale(246 / w, 437 / h);
      fade(g, w, h, '#1658c9', '#3b3fd0', '#7c3fd6');
      for (let i = 0; i < 7; i++) disc(g, `rgba(255, 255, 255, ${0.05 + i * 0.012})`, w * 0.82, h * 0.42, 200 - i * 26);
      say(g, 'Tap in,', 24, 62, 48, { weight: 700, color: '#ffffff' });
      say(g, 'tap out.', 24, 112, 48, { weight: 700, color: '#ffd84a' });
      g.save();
      g.translate(w * 0.55, h * 0.52);
      g.rotate(-0.22);
      g.fillStyle = '#f7f7f4';
      g.beginPath();
      g.roundRect(-84, -52, 168, 104, 14);
      g.fill();
      area(g, '#e4482e', -84, -18, 168, 22);
      disc(g, '#f6c832', 52, 28, 13);
      g.restore();
      say(g, 'The same card', 24, h - 112, 26, { weight: 500, color: '#ffffff' });
      say(g, 'at both gates.', 24, h - 80, 26, { weight: 500, color: '#ffffff' });
      say(g, 'Kad yang sama, dua kali', 24, h - 36, 18, { weight: 400, color: '#d6dcff' });
    },
  },
  silent: {
    w: 246, h: 437,
    paint(g) {
      const w = 270, h = 480;
      g.scale(246 / w, 437 / h);
      fade(g, w, h, '#0e8f8a', '#0c5f7d');
      for (const [i, color] of ['#f2b544', '#e4784f', '#f4e3b2'].entries()) flower(g, 60 + i * 78, 326 + (i % 2) * 44, 58, 8, [color, '#ffffff', '#0c5f7d']);
      say(g, 'Beri laluan', 24, 60, 42, { weight: 700, color: '#ffffff' });
      say(g, 'Let people out first,', 24, 108, 25, { weight: 400, color: '#e7fbf7' });
      say(g, 'then step in.', 24, 138, 25, { weight: 400, color: '#e7fbf7' });
      say(g, 'Terima kasih', 24, h - 30, 24, { weight: 600, color: '#ffe08a' });
    },
  },
  rain: {
    w: 246, h: 437,
    paint(g) {
      const w = 270, h = 480;
      g.scale(246 / w, 437 / h);
      fade(g, w, h, '#f7efe0', '#f3d9b6');
      g.fillStyle = '#d3302a';
      g.beginPath();
      g.arc(w / 2, h * 0.57, 92, Math.PI, 0);
      g.fill();
      for (const k of [-1, 0, 1]) { g.fillStyle = '#f3dfc0'; g.beginPath(); g.arc(w / 2 + k * 61, h * 0.57 + 2, 31, Math.PI, 0); g.fill(); }
      area(g, '#2a2f36', w / 2 - 3, h * 0.36, 6, 172);
      for (let i = 0; i < 22; i++) area(g, '#6aa6c8', 20 + ((i * 53) % 232), 172 + ((i * 37) % 58), 3, 15);
      say(g, 'Hujan?', 24, 62, 52, { weight: 700, color: '#d3302a' });
      say(g, 'The malls are close.', 24, 108, 25, { weight: 500, color: '#2a2f36' });
      say(g, 'Pusat beli-belah dekat.', 24, 138, 20, { weight: 400, color: '#2a2f36' });
      say(g, 'Pintu D: Lot 10', 24, h - 34, 24, { weight: 600, color: '#2a2f36' });
    },
  },
};

const small = {
  // At the hose reels in the walls, at doors for the staff, and the notice at the telephone.
  hose: {
    w: 76, h: 110,
    paint(g, w, h) {
      area(g, '#d62a22', 0, 0, w, h);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(w / 2, 34, 15, 0, Math.PI * 2);
      g.stroke();
      disc(g, '#ffffff', w / 2, 34, 5);
      say(g, 'HOSE REEL', w / 2, 76, 13, { weight: 600, color: '#ffffff', align: 'center' });
      say(g, 'GELUNG HOS', w / 2, 94, 11, { weight: 500, color: '#ffffff', align: 'center' });
    },
  },
  staff: {
    w: 150, h: 40,
    paint(g, w, h) {
      area(g, '#2a2b2e', 0, 0, w, h);
      disc(g, '#d62a22', 20, h / 2, 9);
      say(g, 'Staff only', 38, h / 2 + 1, 19, { weight: 500, color: '#e9e9e4' });
    },
  },
  help: {
    w: 120, h: 150,
    paint(g, w, h) {
      area(g, '#f3f3ef', 0, 0, w, h);
      area(g, '#1b3f8f', 0, 0, w, 40);
      say(g, 'SOS', w / 2, 22, 30, { weight: 700, color: '#ffffff', align: 'center' });
      ['Tekan untuk bantuan', 'Press for help'].forEach((text, i) => say(g, text, w / 2, 62 + i * 18, 12, { weight: 500, align: 'center' }));
      for (let i = 0; i < 4; i++) area(g, '#b9b9b4', 12, 100 + i * 11, w - 24 - (i % 2) * 20, 4);
    },
  },
};

export const rooms = {
  door1: door('1', 'Kajang', 1, false), door2: door('2', 'Kwasa Damansara', -1, true),
  rows: empty, keluar: wayOut(0), outLeft: wayOut(-0.5), outRight: wayOut(0.5), rightTo1: toTrain('1', 'Kajang', 0.5), rightTo2: toTrain('2', 'Kwasa Damansara', 0.5), leftTo1: toTrain('1', 'Kajang', -0.5), leftTo2: toTrain('2', 'Kwasa Damansara', -0.5),
  upTo1: toTrain('1', 'Kajang', 0), downTo2: toTrain('2', 'Kwasa Damansara', 1),
  exitLeft: exit(true), exitRight: exit(false), exitHere: exit(null), liftOut, liftLeft: lift(true), liftRight: lift(false), liftAhead: lift(null),
  post1: post('1', 'Kajang', SOUTH), post2: post('2', 'Kwasa Damansara', NORTH),
  women, womanLeft: sticker(true), womanRight: sticker(false), pink: { w: 8, h: 8, paint: (g, w, h) => area(g, PINK, 0, 0, w, h) },
  ...adverts, ...small,
};
export const WIDE = ['evening', 'batik', 'food'], TALL = ['gate', 'silent', 'rain'];

// The displays over the platforms, for `display` in the rooms of the station: blue, with the next three trains of one platform. Both platforms
// share one picture, side by side.
export const display = {
  w: 1024, h: 256, next: 3,
  // Direction 0 is Kwasa Damansara, platform 2.
  says: ([two, one], now) => [one, two].map((trains) => [now, ...trains.map(({ to, wait }) => [to.toUpperCase(), wait < 20 ? 'now' : `${Math.max(1, Math.round(wait / 60))} min.`])]),
  paint(g, w, h, both) {
    both.forEach(([now, ...trains], i) => {
      const x = (i * w) / 2, long = w / 2, line = (text, at, y, size, align, color = '#ffffff', weight = 500) => {
        do g.font = `${weight} ${size}px ${FONT}`;
        while (g.measureText(text).width > long * 0.62 && (size -= 1) > 8);
        g.textAlign = align;
        g.fillStyle = color;
        g.fillText(text, x + at * long, y);
      };
      area(g, '#0c1016', x, 0, long, h);
      area(g, '#1f63d8', x, h * 0.2, long, h * 0.8);
      line(`Platform ${i + 1}`, 0.5, h * 0.085, h * 0.1, 'center', '#d7e3c0');
      line(now, 0.97, h * 0.085, h * 0.075, 'right');
      for (const [text, at, align] of [['Train', 0.03, 'left'], ['Destination', 0.2, 'left'], ['Time', 0.97, 'right']]) line(text, at, h * 0.155, h * 0.062, align, '#b9c4d6');
      ['1st', '2nd', '3rd'].forEach((place, k) => {
        if (!trains[k]) return;
        const y = h * (0.32 + k * 0.25), [to, when] = trains[k];
        line(place, 0.03, y, h * 0.115, 'left');
        line(to, 0.2, y, h * 0.105, 'left');
        line(when, 0.97, y, h * 0.105, 'right', when === 'now' ? '#ffe45a' : '#ffffff');
      });
    });
  },
};
