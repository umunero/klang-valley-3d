// The boards of KLCC. The wording comes from photos of the real signs (Wikimedia Commons, 31 October 2021 and 1 January 2026,
// see docs/places/klcc.md). Letters A and B for the two street stairs are ours: no sign shows letters.

const NIGHT = '#15181d', WHITE = '#f4f4f2', RED = '#e0115f';
const GREY = '#4a4d50';
const RED_SIGN = '#d3202a';

// Small words in a fixed place of a painted board.
const words = (g, text, x, y, size, color, align = 'left', weight = 600) => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
};
const arrow = (g, x, y, r, color) => {
  g.strokeStyle = color;
  g.lineWidth = r * 0.3;
  g.beginPath();
  g.moveTo(x, y + r);
  g.lineTo(x, y - r * 0.85);
  g.moveTo(x - r * 0.7, y - r * 0.1);
  g.lineTo(x, y - r * 0.85);
  g.lineTo(x + r * 0.7, y - r * 0.1);
  g.stroke();
};

// What hangs on the glass of the platform doors (video of 2022): dark glass above and a printed panel below it, in the colours of
// the sponsor's wraps, teal into purple or green. Colours and dots only: no words and no signs of the sponsors.
const print = (top, bottom, dots) => ({ w: 130, h: 250, paint(g, w, h) {
  g.fillStyle = '#1a2327';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255, 255, 255, 0.05)';
  g.fillRect(w * 0.12, h * 0.06, w * 0.18, h * 0.38);
  const y = h * 0.5, gradient = g.createLinearGradient(0, y, 0, h);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  g.fillStyle = gradient;
  g.fillRect(0, y, w, h - y);
  g.fillStyle = dots;
  for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) {
    g.beginPath();
    g.arc(w * (0.1 + c * 0.16 + (r % 2) * 0.08), y + h * (0.2 + r * 0.05), 2.6, 0, Math.PI * 2);
    g.fill();
  }
} });

export const boards = {
  station: { text: 'KLCC', ink: NIGHT, back: WHITE, code: ['KJ10', RED], w: 520, h: 96 },
  // The small white plate on the wall of the street stairs, with the red LRT sign.
  lrt: { text: 'LRT', ink: NIGHT, back: WHITE, w: 220, h: 84, weight: 800 },
  // The name over the doors of Suria KLCC, on the grey wall under the canopy (Street View, July 2019).
  suriaPlate: { text: 'SURIA KLCC', ink: '#dcdfe0', back: '#5c6266', w: 420, h: 72, weight: 600 },
  // The tall purple post of Suria KLCC near the stairs.
  suriaPost: { w: 150, h: 420, paint(g, w, h) {
    g.fillStyle = '#3b2a68';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e0115f';
    g.beginPath();
    g.arc(w / 2, h * 0.13, w * 0.26, 0, Math.PI * 2);
    g.fill();
    words(g, 'LRT', w / 2, h * 0.13, w * 0.2, '#ffffff', 'center', 800);
    words(g, 'Stesen', w / 2, h * 0.34, w * 0.2, '#ffffff', 'center');
    words(g, 'KLCC', w / 2, h * 0.44, w * 0.28, '#ffffff', 'center', 800);
    arrow(g, w / 2, h * 0.7, w * 0.26, '#ffffff');
    words(g, 'Suria KLCC', w / 2, h * 0.92, w * 0.17, '#d9d2ee', 'center');
  } },
  busRule: { w: 160, h: 256, paint(g, w, h) {
    g.fillStyle = '#e8801c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1d20';
    g.fillRect(w * 0.2, h * 0.08, w * 0.6, h * 0.22);
    words(g, 'Bas', w / 2, h * 0.52, w * 0.3, '#1b1d20', 'center', 800);
    words(g, 'sahaja', w / 2, h * 0.64, w * 0.2, '#1b1d20', 'center', 700);
    words(g, 'Buses', w / 2, h * 0.8, w * 0.2, '#1b1d20', 'center', 600);
    words(g, 'only', w / 2, h * 0.9, w * 0.2, '#1b1d20', 'center', 600);
  } },
  busKlcc: { text: 'KLCC', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  stopUtara: { text: 'KLCC (Utara)', back: '#1d4f91', w: 508, h: 54 },
  stopOpp: { text: 'KLCC (Opp)', back: '#1d4f91', w: 508, h: 54 },
  // In the hall, as on the real signs: a white board with dark words.
  exitSign: { w: 640, h: 180, paint(g, w, h) {
    g.fillStyle = '#e9ebe9';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8cbc8';
    g.fillRect(0, 0, w, h * 0.04);
    g.fillRect(0, h * 0.96, w, h * 0.04);
    arrow(g, 44, h * 0.5, 30, GREY);
    arrow(g, w * 0.6, h * 0.5, 30, GREY);
    words(g, 'Keluar ke  Exit to', 90, h * 0.14, 22, GREY, 'left', 500);
    ['Suria KLCC', 'KLCC Convention Centre', 'Hotel Mandarin Oriental', 'Menara Berkembar Petronas'].forEach((t, i) => words(g, t, 90, h * (0.34 + i * 0.19), 27, '#26292c', 'left', 600));
    words(g, 'Keluar ke  Exit to', w * 0.6 + 44, h * 0.14, 22, GREY, 'left', 500);
    ['Menara Maxis', 'Aquaria', 'Bas  Bus'].forEach((t, i) => words(g, t, w * 0.6 + 44, h * (0.34 + i * 0.19), 27, '#26292c', 'left', 600));
  } },
  keluar: { text: 'KELUAR', ink: '#ffffff', back: '#2f7d4f', w: 200, h: 64, weight: 700 },
  ticketGo: { lines: [[null, 'Tiket  Ticket', 'left'], [null, 'LRT', 'up']], w: 330, h: 120, back: WHITE, ink: NIGHT },
  ticketBack: { lines: [[null, 'LRT', 'up']], w: 330, h: 72, back: WHITE, ink: NIGHT },
  // Over the stairs at the junction of the tunnel.
  junction: { lines: [['A', 'Jalan Ampang', 'left'], ['B', 'Jalan Ampang', 'right'], [null, 'Suria KLCC', 'up']], w: 510, h: 184, back: WHITE, ink: NIGHT },
  junctionBack: { lines: [[null, 'LRT KLCC', 'up']], w: 381, h: 82, back: WHITE, ink: NIGHT },
  // At the mouth of the tunnel, for those who come from it: the gates are on the right.
  toLrt: { lines: [[null, 'LRT KLCC', 'right']], w: 330, h: 100, back: WHITE, ink: NIGHT },
  // The glass cabin between the two rows of gates.
  customer: { lines: [[null, 'Khidmat Pelanggan'], [null, 'Customer Service']], w: 330, h: 92, back: WHITE, ink: NIGHT },
  pintuA: { lines: [['A', 'Keluar A: Jalan Ampang', 'up']], w: 510, h: 89, back: WHITE, ink: NIGHT },
  pintuB: { lines: [['B', 'Keluar B: Jalan Ampang', 'up']], w: 510, h: 89, back: WHITE, ink: NIGHT },
  floorA: { text: 'A', ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 },
  floorB: { text: 'B', ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 },
  platformDown: { lines: [['1', 'Gombak', 'down'], ['2', 'Putra Heights', 'down']], w: 381, h: 118, back: RED },
  platformSign: { w: 640, h: 120, paint(g, w, h) {
    g.fillStyle = '#4b4e52';
    g.fillRect(0, 0, w, h);
    g.fillStyle = RED;
    g.fillRect(w * 0.04, h * 0.2, 86, h * 0.6);
    g.fillRect(w * 0.55, h * 0.2, 110, h * 0.6);
    words(g, 'KJ1', w * 0.04 + 43, h * 0.5, 36, '#ffffff', 'center', 800);
    words(g, 'KJ37', w * 0.55 + 55, h * 0.5, 36, '#ffffff', 'center', 800);
    words(g, 'Gombak', w * 0.04 + 104, h * 0.5, 44, '#ffffff', 'left', 700);
    words(g, 'Putra Heights', w * 0.55 + 128, h * 0.5, 44, '#ffffff', 'left', 700);
  } },
  // The tall white panel on the columns of the platform: five red circles, each with a bar across and a small dark shape.
  safety: { w: 64, h: 256, paint(g, w, h) {
    g.fillStyle = '#f3f3f0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = RED_SIGN;
    g.fillStyle = '#2b2d30';
    for (let k = 0; k < 5; k++) {
      const x = w / 2, y = h * (0.1 + k * 0.18), r = w * 0.36;
      g.lineWidth = w * 0.09;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.moveTo(x - r * 0.7, y - r * 0.7);
      g.lineTo(x + r * 0.7, y + r * 0.7);
      g.stroke();
      g.fillRect(x - r * 0.38, y - r * 0.1, r * 0.76, r * 0.2);
    }
  } },
  adTeal: print('#0f8187', '#2aa79b', 'rgba(255,255,255,0.18)'),
  adPurple: print('#6a3f9c', '#2f9a96', 'rgba(255,255,255,0.2)'),
  adGreen: print('#1f8a6b', '#4cb487', 'rgba(255,255,255,0.16)'),
  toSuria: { text: 'Suria KLCC', ink: '#ffffff', back: '#3b2a68', w: 400, h: 90, weight: 700 },
  // The entrance of Avenue K, seen from the free hall: the name in pink neon on a cream wall.
  avenueK: { w: 640, h: 190, paint(g, w, h) {
    g.fillStyle = '#ece3d0';
    g.fillRect(0, 0, w, h);
    g.save();
    g.shadowColor = '#ff2d95';
    g.shadowBlur = h * 0.07;
    words(g, 'AVENUE K', w / 2, h * 0.38, h * 0.52, '#ff4fa6', 'center', 800);
    words(g, 'S H O P P I N G   M A L L', w / 2, h * 0.8, h * 0.17, '#ff4fa6', 'center', 600);
    g.restore();
    words(g, 'AVENUE K', w / 2, h * 0.38, h * 0.52, 'rgba(255,214,236,0.35)', 'center', 800);
  } },
  // The flag of Malaysia: 14 stripes, the blue corner with a crescent and a star of 14 points.
  flag: { w: 240, h: 120, paint(g, w, h) {
    const s = h / 14;
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 2 ? '#f4f4f2' : '#cc1b2a';
      g.fillRect(0, i * s, w, s + 0.6);
    }
    g.fillStyle = '#14246b';
    g.fillRect(0, 0, w / 2, s * 8);
    const cx = w * 0.16, cy = s * 4;
    g.fillStyle = '#f6c81c';
    g.beginPath();
    g.arc(cx, cy, s * 2.7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#14246b';
    g.beginPath();
    g.arc(cx + s * 0.8, cy, s * 2.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f6c81c';
    g.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14 - Math.PI / 2, r = i % 2 ? s * 0.85 : s * 2;
      g.lineTo(cx + s * 2 + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  } },
  // A shop in the free hall, only its name, as a plain board.
  shopCu: { text: 'CU', ink: '#ffffff', back: '#2e3438', w: 200, h: 70, weight: 800 },
  avenueK2: { text: 'avenue K', ink: '#e23a78', back: '#1c1e21', w: 640, h: 76, weight: 700 },
};
