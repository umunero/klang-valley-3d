// The boards of Cochrane station. The wording comes from the walking videos (docs/places/cochrane.md, 25 December 2026): the hanging
// signs of the lower concourse, the plate of the platform, the plate of the bus stop at Entrance A. Words only.

const NIGHT = '#15181d', WHITE = '#f1f1ee', GREEN = '#1c9b4a';

// wide: so much place there is. A longer text gets smaller letters.
const words = (g, text, x, y, size, color, align = 'left', weight = 600, wide = Infinity) => {
  const font = (px) => { g.font = `${weight} ${px}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`; };
  g.fillStyle = color;
  font(size);
  const long = g.measureText(text).width;
  if (long > wide) font((size * wide) / long);
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
};

// The sign over the gates: the two platforms, one under the other, in the green of the Kajang Line.
const platformsOf = (high) => ({ w: 600, h: high, paint(g, w, h) {
  g.fillStyle = WHITE;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d4d5d2';
  g.fillRect(0, 0, w, h * 0.04);
  g.fillRect(0, h * 0.96, w, h * 0.04);
  [['1', 'Kajang'], ['2', 'Kwasa Damansara']].forEach(([n, to], i) => {
    const y = h * (0.27 + i * 0.4);
    g.fillStyle = GREEN;
    g.fillRect(w * 0.04, y - h * 0.16, w * 0.92, h * 0.32);
    words(g, `Platform ${n}`, w * 0.08, y, h * 0.17, '#ffffff', 'left', 700, w * 0.26);
    words(g, to, w * 0.38, y, h * 0.17, '#ffffff', 'left', 700, w * 0.46);
    g.strokeStyle = '#ffffff';
    g.lineWidth = h * 0.035;
    const x = w * 0.9;
    g.beginPath();
    g.moveTo(x, y - h * 0.1);
    g.lineTo(x, y + h * 0.1);
    g.moveTo(x - h * 0.07, y + h * 0.03);
    g.lineTo(x, y + h * 0.1);
    g.lineTo(x + h * 0.07, y + h * 0.03);
    g.stroke();
  });
} });
const platforms = platformsOf(230);
// the same, flat, for the back of the "Way out" signs of the paid area: those who come in from the gates read it
const platformsFlat = platformsOf(178);

const exit = (letter, text, text2) => ({ w: 640, h: 150, paint(g, w, h) {
  g.fillStyle = WHITE;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2b705';
  g.fillRect(w * 0.03, h * 0.14, h * 0.72, h * 0.72);
  words(g, letter, w * 0.03 + h * 0.36, h * 0.52, h * 0.55, NIGHT, 'center', 800);
  words(g, 'Keluar  Exit', h * 0.9 + w * 0.04, h * 0.25, h * 0.2, '#4a4d50', 'left', 500);
  words(g, text, h * 0.9 + w * 0.04, h * 0.5, h * 0.25, NIGHT, 'left', 700);
  words(g, text2, h * 0.9 + w * 0.04, h * 0.77, h * 0.2, '#4a4d50', 'left', 600);
} });

const letter = (ch) => ({ w: 128, h: 128, paint(g, w, h) {
  g.fillStyle = '#f2b705';
  g.fillRect(0, 0, w, h);
  words(g, ch, w / 2, h * 0.54, h * 0.8, NIGHT, 'center', 800);
} });

export const boards = {
  platforms,
  platformsFlat,
  down12: { lines: [['1', 'Kajang', 'down'], ['2', 'Kwasa Damansara', 'down']], w: 480, h: 150, back: GREEN },
  wayOut: { lines: [['A', 'Jalan Cochrane  MyTOWN', 'up'], ['B', 'Jalan Peel  Sunway Velocity', 'up']], w: 640, h: 190, back: WHITE, ink: NIGHT },
  wayOutBack: { lines: [[null, 'Platform  Platform', 'down']], w: 400, h: 90, back: WHITE, ink: NIGHT },
  toMyTown: { lines: [[null, 'MyTOWN  IKEA Cheras', 'up'], [null, 'Pintu A  Exit A', 'up']], w: 520, h: 160, back: WHITE, ink: NIGHT },
  fromMyTown: { lines: [[null, 'Stesen MRT  MRT station', 'up']], w: 480, h: 90, back: WHITE, ink: NIGHT },
  ticket: { lines: [[null, 'Tiket  Ticket', 'down']], w: 330, h: 90, back: WHITE, ink: NIGHT },
  pintuA: exit('A', 'Jalan Cochrane', 'MyTOWN  Bas  Teksi'),
  pintuB: exit('B', 'Jalan Peel', 'Sunway Velocity  Jalan Shelley'),
  // the street
  // on the dark band of the entrances: the line (KG21, green) and the name; and the letter of the exit on yellow
  plaza: { w: 640, h: 80, paint(g, w, h) {
    g.fillStyle = '#4d5459';
    g.fillRect(0, 0, w, h);
    g.fillStyle = GREEN;
    g.beginPath();
    g.roundRect(w * 0.035, h * 0.16, h * 1.9, h * 0.68, h * 0.16);
    g.fill();
    words(g, 'KG21', w * 0.035 + h * 0.95, h * 0.51, h * 0.4, '#ffffff', 'center', 700);
    words(g, 'MRT Cochrane', w * 0.035 + h * 2.15, h * 0.53, h * 0.5, '#e4e7e8', 'left', 600);
  } },
  letterA: letter('A'),
  letterB: letter('B'),
  stopA: { text: 'Stesen MRT Cochrane Pintu A', back: '#1d4f91', w: 640, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  myTown: { text: 'MyTOWN', ink: '#e6e7e8', back: '#3b3f44', w: 520, h: 80, weight: 700 },
  // Plain letters of the names, no logos: yellow on the blue wall of the store, dark on the white of the mall.
  ikea: { w: 640, h: 160, paint(g, w, h) {
    g.fillStyle = '#0a4fb4';
    g.fillRect(0, 0, w, h);
    words(g, 'IKEA', w / 2, h * 0.53, h * 0.86, '#ffd51a', 'center', 900);
  } },
  sunway: { text: 'Sunway Velocity Mall', ink: '#2b2d31', back: '#eceae5', w: 800, h: 90, weight: 700 },
};
