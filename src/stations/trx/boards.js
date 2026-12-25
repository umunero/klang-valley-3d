// The boards of Tun Razak Exchange. The wording comes from the walking videos and Street View (docs/places/trx.md, 25 December 2026):
// the hanging signs of the lower concourse, the plates of the platforms, the bus stop at Entrance B. Words only: the signs of the
// sponsors and shops that were on the walls at the time are not painted.

const NIGHT = '#15181d', WHITE = '#f1f1ee', GREEN = '#1c9b4a', YELLOW = '#f2b705', GREY = '#4a4d50';

const words = (g, text, x, y, size, color, align = 'left', weight = 600) => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
};

// The sign that hangs in the lower concourse over the gates: two platforms, one under the other, each with its number and the
// colour of its line (video "Exploring Walk", about 2023).
const platforms = (rows, high = 230) => ({ w: 600, h: high, paint(g, w, h) {
  g.fillStyle = WHITE;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d4d5d2';
  g.fillRect(0, 0, w, h * 0.04);
  g.fillRect(0, h * 0.96, w, h * 0.04);
  rows.forEach(([n, to, color, ink], i) => {
    const y = h * (0.27 + i * 0.4);
    g.fillStyle = color;
    g.fillRect(w * 0.04, y - h * 0.16, w * 0.92, h * 0.32);
    words(g, `Platform ${n}`, w * 0.08, y, h * 0.17, ink, 'left', 700);
    words(g, to, w * 0.4, y, h * 0.17, ink, 'left', 700);
    g.strokeStyle = ink;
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

// The sign over the stairs to the street: the letter of the exit in a square, and where it leads.
const exit = (letter, text, text2) => ({ w: 640, h: 150, paint(g, w, h) {
  g.fillStyle = WHITE;
  g.fillRect(0, 0, w, h);
  g.fillStyle = YELLOW;
  g.fillRect(w * 0.03, h * 0.14, h * 0.72, h * 0.72);
  words(g, letter, w * 0.03 + h * 0.36, h * 0.52, h * 0.55, NIGHT, 'center', 800);
  words(g, 'Keluar  Exit', h * 0.9 + w * 0.04, h * 0.25, h * 0.2, GREY, 'left', 500);
  words(g, text, h * 0.9 + w * 0.04, h * 0.5, h * 0.25, NIGHT, 'left', 700);
  words(g, text2, h * 0.9 + w * 0.04, h * 0.77, h * 0.2, GREY, 'left', 600);
} });

// What the glass of the platform doors shows: dark, with a band of the colour of the line below. No words, no signs of the sponsors.
const door = (band) => ({ w: 130, h: 250, paint(g, w, h) {
  g.fillStyle = '#1b2326';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255, 255, 255, 0.05)';
  g.fillRect(w * 0.12, h * 0.06, w * 0.18, h * 0.38);
  g.fillStyle = band;
  g.fillRect(0, h * 0.78, w, h * 0.22);
} });

export const boards = {
  doorGreen: door(GREEN),
  doorYellow: door(YELLOW),
  // the gates, the machines, the desk
  platformsKG: platforms([['1', 'Kajang', GREEN, '#ffffff'], ['2', 'Kwasa Damansara', GREEN, '#ffffff']]),
  platformsPY: platforms([['3', 'Putrajaya Sentral', YELLOW, NIGHT], ['4', 'Kwasa Damansara', YELLOW, NIGHT]]),
  // the same, flat, for the back of the "Way out" signs of the paid area: those who come in from the gates read it
  platformsKGflat: platforms([['1', 'Kajang', GREEN, '#ffffff'], ['2', 'Kwasa Damansara', GREEN, '#ffffff']], 178),
  platformsPYflat: platforms([['3', 'Putrajaya Sentral', YELLOW, NIGHT], ['4', 'Kwasa Damansara', YELLOW, NIGHT]], 178),
  wayOut: { lines: [['A', 'Jalan Delima  MRT Plaza', 'up'], ['B', 'Jalan Tun Razak  Persiaran TRX Timur', 'up']], w: 640, h: 190, back: WHITE, ink: NIGHT },
  wayOutBack: { lines: [[null, 'Platform  Platform', 'down']], w: 400, h: 90, back: WHITE, ink: NIGHT },
  toMall: { lines: [[null, 'The Exchange TRX', 'left'], [null, 'Pintu A  Exit A', 'up']], w: 520, h: 160, back: WHITE, ink: NIGHT },
  fromMall: { lines: [[null, 'Stesen MRT  MRT station', 'right']], w: 480, h: 90, back: WHITE, ink: NIGHT },
  ticket: { lines: [[null, 'Tiket  Ticket', 'down']], w: 330, h: 90, back: WHITE, ink: NIGHT },
  customer: { lines: [[null, 'Khidmat Pelanggan'], [null, 'Customer Service']], w: 330, h: 92, back: WHITE, ink: NIGHT },
  pintuA: exit('A', 'MRT Plaza', 'Jalan Delima'),
  pintuB: exit('B', 'Jalan Tun Razak', 'Persiaran TRX Timur  Bas  Teksi'),
  // over the ways down: the platform, its number and where its trains go
  down1: { lines: [['1', 'Kajang', 'down']], w: 480, h: 104, back: GREEN },
  down2: { lines: [['2', 'Kwasa Damansara', 'down']], w: 480, h: 104, back: GREEN },
  down3: { lines: [['3', 'Putrajaya Sentral', 'down']], w: 480, h: 104, back: '#c99700' },
  down4: { lines: [['4', 'Kwasa Damansara', 'down']], w: 480, h: 104, back: '#c99700' },
  // the street
  plaza: { text: 'MRT Tun Razak Exchange', ink: '#e4e7e8', back: '#4d5459', w: 560, h: 64, weight: 600 },
  stopB: { text: 'MRT Tun Razak Exchange Entrance B', back: '#1d4f91', w: 640, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  // The name over the doors of the mall, on the corner block that faces the plaza: letters only.
  mall: { text: 'THE EXCHANGE TRX', ink: '#e9dccb', back: '#3b2a25', w: 760, h: 100, weight: 600 },
  link: { lines: [[null, 'MRT Tun Razak Exchange', 'right']], w: 440, h: 80, back: '#4d5459', ink: '#e4e7e8' },
};
