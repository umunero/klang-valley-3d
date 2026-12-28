// Pavilion Kuala Lumpur, the big mall on the north side of Jalan Bukit Bintang, and the crystal fountain before it.
// From west to east: the corner of the tall tower with the golden fields and the very large screen, the two flat canopies,
// the two blocks with upright fins and the high glass gate between them, then the long wall of grey stone with the shops.
// Sizes: docs/handover/bukitbintang.md, chapter 11. The pictures on the screens and boards are made up, and have no logos.

import { KIND } from '../../world/build.js';
import { DOWN, UP, back, flat, front, mix, slab } from '../../world/fronts.js';
import { board, standing } from '../parts.js';
import { cladding as clad, outside, screen } from './helpers.js';

// ---------------------------------------------------------------------------------------------------------------------
// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so they begin with pv_.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const box = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
// From the top to the bottom, in colours.
const ramp = (g, w, h, ...colors) => {
  const c = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((k, i) => c.addColorStop(i / Math.max(1, colors.length - 1), k));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
const disc = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
// Letters with room between them, as on the big signs.
const type = (g, text, x, y, size, color, { gap = 0, weight = 600, align = 'center', max = 1e9 } = {}) => {
  const long = () => { g.font = `${weight} ${size}px ${FONT}`; return [...text].reduce((s, c) => s + g.measureText(c).width + gap, -gap); };
  while (long() > max && size > 7) size--;
  let at = align === 'center' ? x - long() / 2 : align === 'right' ? x - long() : x;
  g.fillStyle = color;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  for (const c of text) { g.fillText(c, at, y); at += g.measureText(c).width + gap; }
};

// One shop of the long wall: a wall above, a band for the name, and below it the windows and the door.
// Every shop has its own look. The name is a board of its own, so the letters stay sharp.
function shop(g, w, h, { wall, style, fascia, glass = '#6d6a5c', trim = '#1d2023' }) {
  const top = h * 0.55;
  box(g, wall, 0, 0, w, h);
  if (style === 'pleat') for (let x = 0; x < w; x += 4) box(g, x % 8 ? '#a98440' : '#ccaa5c', x, 0, 4, h * 0.4);
  if (style === 'marble') {
    for (let x = 5; x < w; x += 16) box(g, '#b8933f', x, 0, 1.2, h * 0.4);
    for (let i = 0; i < 9; i++) box(g, '#2a2a2e', (i * 37) % w, (i * 53) % (h * 0.4), 14, 1);
  }
  if (style === 'rib') for (let x = 0; x < w; x += 3) box(g, x % 6 ? '#0e0f10' : '#27292c', x, 0, 1.5, h * 0.4);
  if (style === 'mint') {
    for (let i = 0; i < 3; i++) { box(g, '#e9f6f3', w * (0.1 + i * 0.3), h * 0.05, w * 0.2, h * 0.3); box(g, '#4a9e92', w * (0.12 + i * 0.3), h * 0.07, w * 0.16, h * 0.26); }
  }
  if (style === 'arch') {
    for (let i = 0; i < 3; i++) {
      const x = w * (0.1 + i * 0.3), a = w * 0.2;
      for (const [grow, color] of [[0, '#6c4f2c'], [2, '#2e3a40']]) {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(x + grow, h * 0.36); g.lineTo(x + grow, h * 0.16); g.arc(x + a / 2, h * 0.16, a / 2 - grow, Math.PI, 0); g.lineTo(x + a - grow, h * 0.36);
        g.fill();
      }
    }
  }
  if (style === 'gold') { box(g, '#c4a24d', 0, 0, 3, top); box(g, '#c4a24d', w - 3, 0, 3, top); }
  if (style === 'grey') box(g, '#7f8386', w * 0.12, h * 0.06, w * 0.76, h * 0.28);
  // The band for the name, and the awning of one shop.
  box(g, fascia, 0, h * 0.4, w, top - h * 0.4);
  if (style === 'awning') {
    box(g, '#0f1012', 0, top - 2, w, h * 0.07);
    g.fillStyle = '#0f1012';
    for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, top + h * 0.07 - 2); g.lineTo(x + 8, top + h * 0.07 - 2); g.lineTo(x + 4, top + h * 0.12 - 2); g.fill(); }
  }
  // The windows are lit from inside: pale shelves, dark figures, and a glass door in the middle.
  box(g, trim, 0, top, w, h - top);
  const lit = g.createLinearGradient(0, top, 0, h);
  lit.addColorStop(0, '#4a4d49'); lit.addColorStop(0.3, glass); lit.addColorStop(1, '#8d7f60');
  g.fillStyle = lit;
  g.fillRect(w * 0.03, top + 2, w * 0.94, h - top - 3);
  for (const x of [0.07, 0.2, 0.68, 0.81]) { box(g, '#f1e1b5', w * x, top + h * 0.1, w * 0.1, h * 0.05); box(g, '#2c2a26', w * (x + 0.045), top + h * 0.17, w * 0.012, h * 0.16); }
  box(g, trim, w * 0.4, top + 2, w * 0.2, h - top - 2);
  box(g, '#a9bdc3', w * 0.415, top + 4, w * 0.082, h - top - 6);
  box(g, '#a9bdc3', w * 0.503, top + 4, w * 0.082, h - top - 6);
}
// The name of a shop on its band: 128 × 16 dots for 7.2 × 0.9 m.
const sign = (g, w, h, { fascia, ink, name }) => {
  box(g, fascia, 0, 0, w, h);
  type(g, name, w / 2, h * 0.54, h * 0.66, ink, { gap: 3, weight: 600, max: w * 0.92 });
};

// What each shop looks like, from the west to the east. fascia: colour of the band, and the letters on it.
const SHOPS = {
  cartier: { wall: '#bc9a52', style: 'pleat', fascia: '#2b2113', ink: '#dcbb6a', name: 'CARTIER' },
  balenciaga: { wall: '#9a9ca0', style: 'grey', fascia: '#e9e9e8', ink: '#111214', name: 'BALENCIAGA' },
  richardmille: { wall: '#17171a', style: 'marble', fascia: '#101012', ink: '#d1b25d', name: 'RICHARD MILLE', trim: '#101012' },
  burberry: { wall: '#cdbfa4', fascia: '#b9a988', ink: '#3b2f22', name: 'BURBERRY' },
  tiffany: { wall: '#7fd0c0', style: 'mint', fascia: '#7fd0c0', ink: '#ffffff', name: 'TIFFANY & CO.', trim: '#2f6b62' },
  celine: { wall: '#d9d5cc', fascia: '#e7e3da', ink: '#1b1c1e', name: 'CELINE' },
  gucci: { wall: '#e7ddc2', style: 'gold', fascia: '#4a3a22', ink: '#e6cf8f', name: 'GUCCI' },
  prada: { wall: '#101113', style: 'rib', fascia: '#101113', ink: '#e8e9ea', name: 'PRADA', trim: '#0a0a0b' },
  bvlgari: { wall: '#b9a88f', style: 'arch', fascia: '#3a2c1c', ink: '#e6cf9a', name: 'BVLGARI', trim: '#3a2c1c' },
  chopard: { wall: '#efefeb', style: 'awning', fascia: '#efefeb', ink: '#101113', name: 'CHOPARD' },
  loewe: { wall: '#f1f0ed', fascia: '#f1f0ed', ink: '#1a1b1d', name: 'LOEWE' },
};

export const PICTURES = {
  // The foot of the left block: pale stone with thin lines that cross, a window and a pair of grey doors 5 m high.
  pv_dior: { w: 256, h: 176, paint(g, w, h) {
    ramp(g, w, h, '#eff0f0', '#e2e4e5');
    g.strokeStyle = '#b9bdc3';
    g.lineWidth = 1.2;
    g.beginPath();
    for (let x = -h; x < w + h; x += 24) { g.moveTo(x, h); g.lineTo(x + h * 0.8, 0); g.moveTo(x + h * 0.8, h); g.lineTo(x, 0); }
    g.stroke();
    box(g, '#5a6066', w * 0.05, h * 0.76, w * 0.5, h * 0.24);
    box(g, '#2b3237', w * 0.06, h * 0.78, w * 0.48, h * 0.22);
    box(g, '#6a7075', w * 0.62, h * 0.54, w * 0.26, h * 0.46);
    box(g, '#8d9398', w * 0.635, h * 0.56, w * 0.105, h * 0.44);
    box(g, '#8d9398', w * 0.76, h * 0.56, w * 0.105, h * 0.44);
    box(g, '#d9dcde', w * 0.1, h * 0.06, w * 0.8, h * 0.11);
    type(g, 'DIOR', w * 0.5, h * 0.115, h * 0.1, '#2d3135', { gap: h * 0.05, weight: 500 });
  } },
  // The foot of the right block: white metal with rings that overlap, a strip of clear glass under the top, and the name.
  pv_lv: { w: 288, h: 176, paint(g, w, h) {
    ramp(g, w, h, '#e9e7e0', '#dddbd3');
    g.strokeStyle = '#c9bc96';
    g.lineWidth = 1.3;
    for (let row = 0; row * 14 < h + 20; row++) {
      for (let col = -1; col * 28 < w + 28; col++) { g.beginPath(); g.arc(col * 28 + (row % 2) * 14, row * 14, 19, 0, 6.2832); g.stroke(); }
    }
    box(g, '#9db0b8', 0, 0, w, h * 0.06);
    box(g, '#5a6066', w * 0.04, h * 0.76, w * 0.52, h * 0.24);
    box(g, '#2b3237', w * 0.05, h * 0.78, w * 0.5, h * 0.22);
    box(g, '#6a7075', w * 0.64, h * 0.64, w * 0.2, h * 0.36);
    box(g, '#2b3237', w * 0.65, h * 0.66, w * 0.18, h * 0.34);
    box(g, '#e9e7e0', w * 0.2, h * 0.14, w * 0.64, h * 0.1);
    type(g, 'LOUIS VUITTON', w * 0.52, h * 0.19, h * 0.07, '#141517', { gap: 5.5, weight: 500, max: w * 0.62 });
  } },
  // PAVILION on the dark edge of the roof of the gate.
  pv_name: { w: 264, h: 36, paint(g, w, h) {
    ramp(g, w, h, '#30343a', '#25282c');
    type(g, 'PAVILION', w / 2, h * 0.53, h * 0.66, '#e1e4e6', { gap: h * 0.42, weight: 500, max: w * 0.94 });
  } },
  // The high glass wall at the back of the gate, with the floors and lamps behind it. 10 dots for each metre.
  pv_glass: { w: 168, h: 300, paint(g, w, h) {
    ramp(g, w, h, '#667f8c', '#475b65', '#323f46');
    for (const m of [0, 7.5, 15, 22.5, 30]) {
      const y = h - m * 10, warm = g.createLinearGradient(0, y - 64, 0, y);
      warm.addColorStop(0, 'rgba(244,214,150,0)');
      warm.addColorStop(1, 'rgba(244,214,150,0.55)');
      g.fillStyle = warm;
      g.fillRect(0, y - 64, w, 64);
      box(g, '#b6bec2', 0, y - 3, w, 4);
      box(g, '#262d31', 0, y + 1, w, 5);
      for (let x = 6; x < w; x += 10) disc(g, x, y - 62, 1.5, '#fff1c4');
    }
    g.fillStyle = '#1c2428';
    for (let x = 0; x < w; x += 15) g.fillRect(x, 0, 1.4, h);
    for (let y = 0; y < h; y += 20) g.fillRect(0, y, w, 1);
    box(g, '#e6d8b0', w * 0.3, h - 52, w * 0.4, 52);
    for (const x of [0.3, 0.5, 0.7]) box(g, '#2a3034', w * x - 1, h - 52, 2.5, 52);
    box(g, '#2a3034', w * 0.3, h - 54, w * 0.4, 3);
    type(g, 'PAVILION', w / 2, h - 120, 9, '#f3f5f6', { gap: 4, max: w * 0.4 });
  } },
  // MAIN ENTRANCE on a dark beam.
  pv_main: { w: 128, h: 12, paint(g, w, h) {
    box(g, '#25282c', 0, 0, w, h);
    type(g, 'MAIN ENTRANCE', w / 2, h * 0.54, h * 0.62, '#dfe2e4', { gap: 2, max: w * 0.9 });
  } },
  // One field of golden glass bricks in a black frame, 5 × 4 m.
  pv_gold: { w: 80, h: 64, paint(g, w, h) {
    ramp(g, w, h, '#dca653', '#c98a3e', '#b4772e');
    g.fillStyle = '#a56a28';
    for (let x = 8; x < w; x += 8) g.fillRect(x, 0, 1, h);
    for (let y = 8; y < h; y += 8) g.fillRect(0, y, w, 1);
    g.fillStyle = 'rgba(255,236,170,0.3)';
    g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.4, 0); g.lineTo(w * 0.6, 0); g.lineTo(w * 0.3, h); g.fill();
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = 6;
    g.strokeRect(0, 0, w, h);
  } },
  // The very large screen round the corner, 61 × 20 m. Made up.
  pv_screen: { w: 480, h: 160, paint(g, w, h) {
    const c = g.createLinearGradient(0, 0, w, h);
    c.addColorStop(0, '#1b0b3a'); c.addColorStop(0.45, '#9b2278'); c.addColorStop(1, '#ff8a3d');
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    disc(g, w * 0.3, h * 0.46, h * 0.34, '#ffd27d');
    disc(g, w * 0.3, h * 0.46, h * 0.26, '#ffb35c');
    g.fillStyle = '#2a0e4a';
    for (let i = 0; i < 40; i++) { const k = 0.1 + (((i * 37) % 17) / 17) * 0.3; g.fillRect((w * i) / 40, h * (1 - k), w / 40 + 1, h * k); }
    // The corner is at 54 % of the width: the words stay on one side of it.
    type(g, 'LIVE THE LIGHT', w * 0.04, h * 0.17, h * 0.2, '#ffffff', { gap: 5, weight: 800, align: 'left', max: w * 0.46 });
    type(g, 'ECLAT', w * 0.95, h * 0.36, h * 0.3, '#fff3d6', { gap: 10, weight: 700, align: 'right', max: w * 0.3 });
    type(g, 'new in KL', w * 0.95, h * 0.6, h * 0.12, '#ffd9a8', { weight: 500, align: 'right' });
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 2;
    g.strokeRect(w * 0.62, h * 0.12, w * 0.34, h * 0.56);
  } },
  // Under the canopy PAVILION SUITES: 12 × 4 golden lamp fields with dark lines.
  pv_lamps: { w: 168, h: 56, paint(g, w, h) {
    box(g, '#2a2217', 0, 0, w, h);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { box(g, '#f1c26b', i * 14 + 1.5, j * 14 + 1.5, 11, 11); box(g, '#ffe3a0', i * 14 + 4, j * 14 + 4, 6, 6); }
  } },
  pv_suites: { w: 192, h: 18, paint(g, w, h) {
    box(g, '#d6d9db', 0, 0, w, h);
    type(g, 'PAVILION SUITES', w / 2, h * 0.54, h * 0.7, '#4b5258', { gap: 5, weight: 500, max: w * 0.94 });
  } },
  pv_elite: { w: 96, h: 12, paint(g, w, h) {
    box(g, '#2b2d31', 0, 0, w, h);
    type(g, 'ELITE ENTRANCE', w / 2, h * 0.54, h * 0.62, '#d8dcdf', { gap: 2, max: w * 0.92 });
  } },
  pv_entrance: { w: 192, h: 18, paint(g, w, h) {
    box(g, '#eadfc0', 0, 0, w, h);
    box(g, '#c79a4a', 0, h - 3, w, 3);
    type(g, 'BUKIT BINTANG ENTRANCE', w / 2, h * 0.46, h * 0.5, '#5c4524', { gap: 2, weight: 600, max: w * 0.94 });
  } },
  // The glass doors of the Bukit Bintang entrance, in frames of gold-brown metal.
  pv_doors: { w: 128, h: 52, paint(g, w, h) {
    ramp(g, w, h, '#3b4a52', '#26303a');
    for (let i = 0; i < 8; i++) box(g, '#8f6a3a', i * 16, 0, 2, h);
    box(g, '#8f6a3a', 0, 0, w, 3);
    box(g, '#8f6a3a', 0, h * 0.62, w, 2);
    box(g, '#f0d9a2', 0, h * 0.64, w, h * 0.36 - 1);
    for (let i = 0; i < 8; i++) box(g, '#8f6a3a', i * 16, h * 0.64, 2, h * 0.36);
  } },
  // The black sign over the stone wall.
  pv_watch: { w: 200, h: 28, paint(g, w, h) {
    box(g, '#0f0f10', 0, 0, w, h);
    type(g, 'ROLEX', w / 2, h * 0.54, h * 0.62, '#d8c98f', { gap: 12, weight: 600 });
  } },
  // The white board high on the wall, 20 × 13 m. Made up.
  pv_ad: { w: 120, h: 78, paint(g, w, h) {
    ramp(g, w, h, '#fdfdfc', '#ecedee');
    disc(g, w * 0.7, h * 0.46, h * 0.3, '#f3c9c4');
    disc(g, w * 0.7, h * 0.46, h * 0.18, '#e69a94');
    type(g, 'NEW', w * 0.08, h * 0.28, h * 0.2, '#16181b', { weight: 800, align: 'left' });
    type(g, 'SEASON', w * 0.08, h * 0.52, h * 0.2, '#16181b', { weight: 800, align: 'left' });
    box(g, '#16181b', w * 0.08, h * 0.7, w * 0.3, 2);
  } },
  // Dark vents in rows. 3 × 1.5 m, 4.8 dots for each metre.
  pv_vents: { w: 512, h: 16, paint(g, w, h) {
    box(g, '#a9a398', 0, 0, w, h);
    for (let x = 12; x < w - 14; x += 36) {
      box(g, '#4f5358', x, 1, 14, h - 2);
      for (let y = 4; y < h - 2; y += 3) box(g, '#3a3e42', x, y, 14, 1);
    }
  } },
  // The black boxes with screens on the pavement, 1.2 × 2.2 m. Made up.
  pv_box: { w: 48, h: 88, paint(g, w, h) {
    ramp(g, w, h, '#0c1a33', '#1f4f8f', '#e8a23a');
    disc(g, w / 2, h * 0.38, w * 0.3, '#ffe2a0');
    box(g, '#0c1a33', 0, h * 0.62, w, h * 0.38);
    type(g, 'KL', w / 2, h * 0.76, w * 0.34, '#ffffff', { gap: 2, weight: 800 });
    type(g, 'WALK', w / 2, h * 0.9, w * 0.2, '#ffd27d', { gap: 2, weight: 600 });
  } },
  // The shops of the long wall: 96 × 84 dots for each front, and a board of 128 × 16 for each name.
  ...Object.fromEntries(Object.entries(SHOPS).flatMap(([name, look]) => [
    [`pv_${name}`, { w: 96, h: 84, paint: (g, w, h) => shop(g, w, h, look) }],
    [`pv_n_${name}`, { w: 128, h: 16, paint: (g, w, h) => sign(g, w, h, look) }],
  ])),
};

// ---------------------------------------------------------------------------------------------------------------------
// The shape. Every outline is from the map, [x, z] in metres.

const P0 = [145.1, 1042.8], P5 = [187.6, 1070.9], P6 = [195.7, 1058.5];
// One line for the two blocks and the gate between them. s: metres from the east end to the west end, o: metres out to the street.
const F = front(P5, P0);
const xz = (f, s, o = 0) => { const p = f.at(s, 0, o); return [p[0], p[2]]; };
const GATE = [18.1, 35], DEEP = 20.1;
// The west side of the left block.
const WEST = [P0, [142.5, 1032.9]];
// The corner of the tall tower: its two walls to the east, then the wall that looks to the road.
const TOWER = [[114.6, 1045.5], [133.6, 1069.7], [135.1, 1070], [127.3, 1077.8], [107.8, 1093.6]];
// The long wall, from the gate to the east end. It looks south. It is cut into pieces of about the same angle.
const LONG = [[199.4, 1063.6], [304.8, 1053.8], [318.9, 1052.1], [381.7, 1042.1]];
const PIECES = [0, 1, 2].map((i) => front(LONG[i + 1], LONG[i]));
const TOP = 82.6;
// The middle of Jalan Bukit Bintang. Its north kerb is 7 m to the left.
const ROAD = [[170.4, 1089], [177.6, 1088.3], [181.7, 1087.9], [188.3, 1087.2], [214.9, 1084.6], [223.7, 1083.7], [243.1, 1081.8], [281.9, 1077.9], [295.3, 1076.6], [318.7, 1075], [353.2, 1072.4], [361.5, 1071.8], [365.9, 1071.4], [394.9, 1070]];

// A block: a foot of pale stone 11 m high, a dark ledge, grey panels, a band of dark windows, a light cap.
// Weak devices get the foot, the panels and the cap.
const block = (foot, y, fold, plain = false) => (plain ? [
  { to: y + 11, color: foot, kind: KIND.paint, night: 0.5, lit: 0.04 },
  { to: y + 29.8, color: 0x8a9096, kind: KIND.ribs, night: 0.3 },
  { to: y + 30.6, color: 0xb4b9bd, kind: KIND.paint, night: 0.5, out: 0.3 },
] : [
  { to: y + 11, color: foot, kind: KIND.paint, night: 0.5, lit: 0.04 },
  { to: y + 11.8, color: 0x2e3135, kind: KIND.paint, night: 0.4, out: 0.3 },
  { to: y + 26.4, color: 0x676c72, kind: fold ? KIND.ribs : KIND.panel, night: 0.3, out: 0.05 },
  { to: y + 29.8, color: 0x20262b, kind: KIND.glass, night: 0.5, lit: 0.12, out: 0.05 },
  { to: y + 30.6, color: 0xb4b9bd, kind: KIND.paint, night: 0.5, out: 0.3 },
]);

// Upright steel fins from s0 to s1 on a front, one every `gap` metres, standing 0.5 m out from the face at o.
// At night every fin is a thin line of white light.
function fins(t, f, s0, s1, y0, y1, o, gap = 1.25) {
  const { b } = t, n = Math.max(1, Math.round((s1 - s0) / gap)), h = 0.07, d = 0.5, at = Array.from({ length: n + 1 }, (_, i) => mix(s0, s1, i / n));
  b.use(0xc9ced2, KIND.steel, { night: 1 });
  for (const s of at) flat(b, [f.at(s - h, y0, o + d), f.at(s + h, y0, o + d), f.at(s + h, y1, o + d), f.at(s - h, y1, o + d)], f.out);
  b.use(0x7d838a, KIND.steel, { night: 0.2 });
  for (const s of at) for (const k of [-1, 1]) flat(b, [f.at(s + k * h, y0, o), f.at(s + k * h, y0, o + d), f.at(s + k * h, y1, o + d), f.at(s + k * h, y1, o)], f.along.map((v) => v * k));
}

// The two blocks, and the walls beside the gate.
function blocks(t, y) {
  const { b, g, plain } = t, inside = xz(F, 26, -40), up = y + 10.9;
  const feet = (name, s0, s1) => board(t, name, [F.at(s1, y - 0.2, 0.5), F.at(s0, y - 0.2, 0.5), F.at(s0, up, 0.5), F.at(s1, up, 0.5)]);
  // Left: DIOR. Right: LOUIS VUITTON. Both are 11 m of pale stone, then the same grey fins.
  clad(t, [xz(F, GATE[1]), xz(F, 50.9)], inside, y - 1, block(0xe8e9ea, y, false, plain));
  clad(t, [xz(F, 0), xz(F, GATE[0])], inside, y - 1, block(0xe3e1da, y, false, plain));
  feet('pv_dior', GATE[1] + 0.2, 50.7);
  feet('pv_lv', 0.2, GATE[0] - 0.2);
  // The east side of the right block, the west side of the left one.
  clad(t, [P5, P6], xz(F, 9, -8), y - 1, block(0xe3e1da, y, false, plain));
  clad(t, WEST, xz(F, 43, -10), y - 1, block(0xe8e9ea, y, false, plain));
  // The two walls of the gate look at each other.
  clad(t, [xz(F, GATE[1]), xz(F, GATE[1], -DEEP)], xz(F, 45, -10), y - 1, block(0xe8e9ea, y, true, plain), { off: 0.3 });
  clad(t, [xz(F, GATE[0]), xz(F, GATE[0], -DEEP)], xz(F, 8, -10), y - 1, block(0xe3e1da, y, true, plain), { off: 0.3 });
  // A low box of glass at the right foot of the right block, 4 m high and 6 m wide.
  const [e0, e1, d0, d1] = [-6.3, -0.3, -0.5, -4.5];
  g.use(0xa9c8d0, KIND.glass, { glow: 0.1 });
  flat(g, [F.at(e0, y, d0), F.at(e1, y, d0), F.at(e1, y + 4, d0), F.at(e0, y + 4, d0)], F.out);
  flat(g, [F.at(e0, y, d0), F.at(e0, y, d1), F.at(e0, y + 4, d1), F.at(e0, y + 4, d0)], back(F.along));
  flat(g, [F.at(e0, y + 4, d0), F.at(e1, y + 4, d0), F.at(e1, y + 4, d1), F.at(e0, y + 4, d1)], UP);
  b.use(0x2a2d31, KIND.steel, { night: 0.5 });
  for (const [s, o] of plain ? [[e0, d0]] : [[e0, d0], [e1, d0], [e0, d1]]) b.beam(F.at(s, y - 0.2, o), F.at(s, y + 4.1, o), 0.14);
  if (!plain) slab(b, F, e0 - 0.1, e1, y + 4, y + 4.25, d1, d0 + 0.1);
  if (plain) return;
  fins(t, F, GATE[1] + 0.6, 50.3, y + 11.8, y + 29.8, 0.5);
  fins(t, F, 0.7, GATE[0] - 0.6, y + 11.8, y + 29.8, 0.5);
  fins(t, front(P6, P5), 1, 13.8, y + 11.8, y + 29.8, 0.5, 1.3);
  fins(t, front(...outside(WEST, xz(F, 43, -10), 0).line), 1, 9.2, y + 11.8, y + 29.8, 0.5, 1.3);
}

// The gate: a high wall of glass at the back with floors and lamps, a roof of glass and steel, and the name on its front edge.
function gate(t, y) {
  const { b, g, plain } = t, [s0, s1] = GATE, o = -DEEP + 0.3, roof = (k) => y + mix(20.7, 17.7, k);
  board(t, 'pv_glass', [F.at(s1 - 0.2, y - 0.2, o), F.at(s0 + 0.2, y - 0.2, o), F.at(s0 + 0.2, y + 29.8, o), F.at(s1 - 0.2, y + 29.8, o)]);
  b.use(0x2a2d31, KIND.steel, { night: 0.5 });
  if (!plain) for (const m of [7.5, 15, 22.5]) slab(b, F, s0 + 0.2, s1 - 0.2, y + m - 0.3, y + m + 0.2, o, o + 0.7, false);
  // The roof slants down to the glass wall. Slats and cross beams hold the glass.
  const edge = -0.9, hind = -DEEP + 0.5, glass = [F.at(s0, roof(0) + 0.2, edge), F.at(s1, roof(0) + 0.2, edge), F.at(s1, roof(1) + 0.2, hind), F.at(s0, roof(1) + 0.2, hind)];
  g.use(0xa9c8d0, KIND.glass, { glow: 0.12 });
  flat(g, glass, UP);
  flat(g, glass, DOWN);
  b.use(0xc9cdcf, KIND.steel, { night: 0.5, lit: 0.04 });
  for (let i = 0, n = plain ? 4 : 13; i <= n; i++) { const s = mix(s0 + 0.3, s1 - 0.3, i / n); b.beam(F.at(s, roof(0), edge), F.at(s, roof(1), hind), 0.14, 0.45); }
  if (!plain) for (const k of [0.25, 0.5, 0.75]) b.beam(F.at(s0, roof(k), mix(edge, hind, k)), F.at(s1, roof(k), mix(edge, hind, k)), 0.4, 0.3);
  // Two dark posts and the dark edge, with the name.
  b.use(0x2a2d31, KIND.paint, { night: 0.4 });
  for (const s of [s0 + 0.7, s1 - 0.7]) b.beam(F.at(s, y - 0.3, -0.5), F.at(s, y + 18.6, -0.5), 0.8);
  slab(b, F, s0, s1, y + 18.4, y + 21.3, -0.9, 0);
  const m = mix(s0, s1, 0.5);
  board(t, 'pv_name', [F.at(m + 5.5, y + 19.15, 0.04), F.at(m - 5.5, y + 19.15, 0.04), F.at(m - 5.5, y + 20.65, 0.04), F.at(m + 5.5, y + 20.65, 0.04)]);
  // MAIN ENTRANCE over the doors.
  b.use(0x25282c, KIND.paint, { night: 0.4 });
  slab(b, F, m - 4.5, m + 4.5, y + 6, y + 6.9, o, o + 0.5, false);
  board(t, 'pv_main', [F.at(m + 4.3, y + 6.05, o + 0.54), F.at(m - 4.3, y + 6.05, o + 0.54), F.at(m - 4.3, y + 6.85, o + 0.54), F.at(m + 4.3, y + 6.85, o + 0.54)]);
}

// The corner of the tall tower: black frames with golden fields, the very large screen above them, and two flat canopies.
function corner(t, y) {
  const { b, plain } = t, inside = [108, 1072], ne = front(TOWER[0], TOWER[1]), chamfer = front(TOWER[2], TOWER[3]), road = front(TOWER[3], TOWER[4]);
  // The two walls that look east have dark glass below.
  clad(t, TOWER.slice(0, 4), inside, y - 1.2, [
    { to: y + 4.4, color: 0x14181b, kind: KIND.glass, night: 0.6, lit: 0.14 },
    { to: y + 12.9, color: 0x1b1b1b, kind: KIND.paint, night: 0.3 },
    { to: y + 15, color: 0x151515, kind: KIND.paint, night: 0.3, out: 0.25 },
  ], { off: 0.5 });
  // The wall to the road: dark marble, then black.
  clad(t, TOWER.slice(3), inside, y - 1.2, [
    { to: y + 8, color: 0x35383d, kind: KIND.stone, night: 0.6, lit: 0.1 },
    { to: y + 14.7, color: 0x1b1b1b, kind: KIND.paint, night: 0.3 },
    { to: y + 15, color: 0x151515, kind: KIND.paint, night: 0.3, out: 0.25 },
  ], { off: 0.5 });
  const field = (f, s, ya) => board(t, 'pv_gold', [f.at(s + 5, ya, 0.55), f.at(s, ya, 0.55), f.at(s, ya + 4, 0.55), f.at(s + 5, ya + 4, 0.55)]);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 4; i++) field(ne, 6 + i * 5.6, y + 4.7 + r * 4.2);
    for (let i = 0; i < 2; i++) field(chamfer, 0.35 + i * 5.3, y + 4.7 + r * 4.2);
  }
  if (!plain) for (let i = 0; i < 4; i++) field(road, 1.8 + i * 5.6, y + 10.3);
  // 61 m of screen: 28 m on the right wall, and 33 m on the left.
  screen(t, 'pv_screen', [[116.3, 1047.7], TOWER[1], TOWER[2], TOWER[3], [111.4, 1090.7]], inside, y + 15.3, y + 35.7, { out: 0.9, deep: 0.5, edge: 0.3, frame: 0x1b1b1b });
  // PAVILION SUITES: flat, a pale edge 2 m high, 9 m over the road and 12 m out. Under it golden lamp fields.
  b.use(0xd5d8da, KIND.paint, { night: 0.5, lit: 0.04 });
  slab(b, road, 9.5, 25.1, y + 7, y + 9, 0.3, 12);
  board(t, 'pv_suites', [road.at(23.3, y + 7.45, 12.04), road.at(11.3, y + 7.45, 12.04), road.at(11.3, y + 8.55, 12.04), road.at(23.3, y + 8.55, 12.04)]);
  board(t, 'pv_lamps', [road.at(9.8, y + 6.96, 11.7), road.at(24.8, y + 6.96, 11.7), road.at(24.8, y + 6.96, 0.6), road.at(9.8, y + 6.96, 0.6)]);
  b.use(0x3a3d40, KIND.steel, { night: 0.5 });
  for (const s of plain ? [10.2, 24.4] : [10.2, 17.3, 24.4]) b.beam(road.at(s, y - 0.3, 11.4), road.at(s, y + 7, 11.4), 0.45);
  // ELITE ENTRANCE: dark, with silver slats under it, on two columns of polished grey stone.
  b.use(0x2b2d31, KIND.paint, { night: 0.4 });
  slab(b, road, 1, 9, y + 8.2, y + 9.4, 0.3, 6);
  board(t, 'pv_elite', [road.at(7.7, y + 8.4, 6.04), road.at(2.3, y + 8.4, 6.04), road.at(2.3, y + 9.15, 6.04), road.at(7.7, y + 9.15, 6.04)]);
  b.use(0xc5c9cc, KIND.louver, { night: 0.6, lit: 0.05 });
  flat(b, [road.at(1, y + 8.18, 0.3), road.at(9, y + 8.18, 0.3), road.at(9, y + 8.18, 6), road.at(1, y + 8.18, 6)], DOWN, [[1, 0.3], [9, 0.3], [9, 6], [1, 6]]);
  b.use(0x6a6d71, KIND.tile, { night: 0.6 });
  for (const s of [1.7, 8.3]) b.beam(road.at(s, y - 0.3, 5.5), road.at(s, y + 8.2, 5.5), 0.8);
}

// The long wall of grey stone with the shops. [name, from, to]: metres from the east end of each piece.
const SHOP_LIST = [
  [['tiffany', 0, 12], ['burberry', 12, 24], ['richardmille', 24, 36], ['balenciaga', 36, 48], ['cartier', 48, 60]],
  [['celine', 0.4, 13.8]],
  [['loewe', 0, 12.7], ['chopard', 12.7, 25.4], ['bvlgari', 25.4, 38.1], ['prada', 38.1, 50.8], ['gucci', 50.8, 63.5]],
];
// The floor of a shop: the shops stand higher towards the east, up to 1.4 m above the pavement.
const floorOf = (t, f, s) => { const [x, , z] = f.at(s, 0, 0.5); return t.ground(x, z) + mix(0.3, 1.4, Math.min(1, Math.max(0, (x - 245) / 136))); };

function wall(t) {
  const { b, plain } = t;
  clad(t, LONG, [260, 1000], 43.5, [
    { to: TOP - 0.8, color: 0xa9a398, kind: KIND.stone, night: 0.3, lit: 0.02 },
    { to: TOP, color: 0x9b958b, kind: KIND.stone, night: 0.3, out: 0.35 },
  ]);
  // The shops are 10.5 to 10.8 m high. Each has its name on a board of its own, and a post and a cornice of stone.
  for (const [i, list] of SHOP_LIST.entries()) {
    const f = PIECES[i];
    for (const [name, a, c] of list) {
      const m = (a + c) / 2, y0 = floorOf(t, f, m), y1 = y0 + 10.5 + (name.length % 3) * 0.15, n0 = y0 + (y1 - y0) * 0.485;
      board(t, `pv_${name}`, [f.at(c - 0.15, y0, 0.5), f.at(a + 0.15, y0, 0.5), f.at(a + 0.15, y1, 0.5), f.at(c - 0.15, y1, 0.5)]);
      board(t, `pv_n_${name}`, [f.at(m + 3.6, n0, 0.55), f.at(m - 3.6, n0, 0.55), f.at(m - 3.6, n0 + 0.9, 0.55), f.at(m + 3.6, n0 + 0.9, 0.55)]);
      // A plinth of stone under the shop: its top is the floor. The steps in front of it are in pavilionNear.
      const low = Math.min(...[a, m, c].map((k) => { const [px, , pz] = f.at(k, 0, 1); return t.ground(px, pz); }));
      b.use(0xa9a398, KIND.stone, { night: 0.35 });
      slab(b, f, a, c, low - 0.3, y0, 0.4, 1.3, false);
      if (plain) continue;
      b.use(0x9b958b, KIND.stone, { night: 0.35 });
      slab(b, f, a, c, y1, y1 + 0.5, 0.4, 1.1, false);
      slab(b, f, a - 0.15, a + 0.15, y0, y1 + 0.5, 0.4, 0.85, false);
    }
  }
  // The Bukit Bintang entrance: glass doors in frames of gold-brown metal, under a flat canopy of cream and gold.
  const e = PIECES[0], [x, , z] = e.at(80.2, 0, 3), y = t.ground(x, z), top = y + 6.4;
  board(t, 'pv_doors', [e.at(88.2, y, 0.55), e.at(72.2, y, 0.55), e.at(72.2, y + 6.5, 0.55), e.at(88.2, y + 6.5, 0.55)]);
  b.use(0xe9ddbe, KIND.paint, { night: 0.5, lit: 0.05 });
  slab(b, e, 71.2, 89.2, top, top + 0.9, 0.5, 7);
  board(t, 'pv_entrance', [e.at(85, top, 7.04), e.at(75.4, top, 7.04), e.at(75.4, top + 0.9, 7.04), e.at(85, top + 0.9, 7.04)]);
  b.use(0x8f6a3a, KIND.steel, { night: 0.5 });
  for (let i = 0; i < (plain ? 2 : 4); i++) { const s = mix(72, 88.4, i / (plain ? 1 : 3)); b.beam(e.at(s, y - 0.3, 6.6), e.at(s, top, 6.6), 0.5); }
  // Dark vents near the top, in two rows.
  const [u0, v0, u1, v1, on] = t.part('pv_vents');
  for (const f of PIECES) {
    for (const yy of plain ? [TOP - 3.6] : [TOP - 3.6, TOP - 7]) t.signs.add([f.at(f.long, yy, 0.5), f.at(0, yy, 0.5), f.at(0, yy + 1.5, 0.5), f.at(f.long, yy + 1.5, 0.5)].map((p) => t.move(...p)), [u0, v0, mix(u0, u1, Math.min(1, f.long / 105.9)), v1, on]);
  }
  // The black sign with a name, and a white board 20 × 13 m, both high on the wall.
  const r = PIECES[0], [rx, , rz] = r.at(42, 0, 0.5), ry = t.ground(rx, rz) + 18.5;
  b.use(0x101010, KIND.paint, { night: 0.4 });
  slab(b, r, 29.6, 55, ry - 0.2, ry + 3.7, 0.45, 0.62, false);
  board(t, 'pv_watch', [r.at(54.8, ry, 0.66), r.at(29.8, ry, 0.66), r.at(29.8, ry + 3.5, 0.66), r.at(54.8, ry + 3.5, 0.66)]);
  const w = PIECES[2], [wx, , wz] = w.at(36.7, 0, 0.5), wy = t.ground(wx, wz) + 18;
  b.use(0xf4f4f2, KIND.paint, { night: 0.6, lit: 0.05 });
  slab(b, w, 26.5, 46.9, wy - 0.2, wy + 13.2, 0.45, 0.62, false);
  board(t, 'pv_ad', [w.at(46.7, wy, 0.66), w.at(26.7, wy, 0.66), w.at(26.7, wy + 13, 0.66), w.at(46.7, wy + 13, 0.66)]);
}

export function pavilion(t, street) {
  const y = street([P0, P5, P6]);
  blocks(t, y);
  gate(t, y);
  corner(t, street([TOWER[0], TOWER[2], TOWER[4]]));
  wall(t);
}

// ---------------------------------------------------------------------------------------------------------------------
// Seen only from close by: steel posts along the kerb, steps with hedges before the shops, black benches, boxes with
// screens, and lamps. The file of the station has to call it, for example in `near`.

// A point on the north kerb of the road at x, o metres towards the shops.
function kerb(x, o) {
  let i = 1;
  while (i < ROAD.length - 1 && x > ROAD[i][0]) i++;
  const [p, q] = [ROAD[i - 1], ROAD[i]], f = front(p, q);
  return f.at(((x - p[0]) / (q[0] - p[0])) * f.long, 0, 7 + o);
}
// Where a thing stands on the pavement, and which way it looks (0 is east).
const onKerb = (t, x, o, turn, make) => { const [px, , pz] = kerb(x, o); standing(t, px, t.ground(px, pz), pz, turn, make); };

export function* pavilionNear(t) {
  const { b, plain } = t;
  // Steel posts along the kerb, every 3.5 m.
  b.use(0x9aa0a6, KIND.steel, { night: 0.6 });
  for (let x = 172; x < 382; x += plain ? 15 : 3.5) { const [px, , pz] = kerb(x, 0.7), y = t.ground(px, pz); b.tube([px, y, pz], [px, y + 1, pz], 0.05, 0.05, 3, false); }
  yield;
  // Steps up to every shop, between two hedges of 1 m.
  for (const [i, list] of SHOP_LIST.entries()) {
    const f = PIECES[i];
    for (const [, a, c] of list) {
      const m = (a + c) / 2, [x, , z] = f.at(m, 0, 0.5), y = t.ground(x, z), h = floorOf(t, f, m) - y;
      standing(t, x, y, z, Math.atan2(-f.out[2], -f.out[0]), (o) => {
        const { b: q } = o;
        q.use(0xa9a398, KIND.stone, { night: 0.35 });
        q.steps(-3.1, -0.8, 0, h, -1.6, 1.6, plain ? 0.6 : 0.3);
        o.wall(-0.8, -5.8, -0.8, 5.8, -0.3, 2);
        if (plain) return;
        q.use(0x2f5a2a, KIND.cloth, { night: 0.3 });
        for (const k of [-1, 1]) q.box(-2.1, -0.9, 0, 0.85, k * 2.2, k * 5.6, 'xYzZ');
      });
    }
  }
  yield;
  // Lamps 10 m high with two heads, black benches and boxes with screens.
  for (const x of plain ? [235, 325] : [190, 235, 280, 325, 370]) {
    onKerb(t, x, 2.6, 0, (o) => {
      o.b.use(0x2d3034, KIND.steel, { night: 0.5 }).tube([0, 0, 0], [0, 10, 0], 0.11, 0.07, plain ? 4 : 5, false);
      o.b.use(0xfff4dc, 0, { glow: 0.9 });
      for (const k of plain ? [0] : [-1, 1]) o.b.box(k * 0.9 - 0.25, k * 0.9 + 0.25, 9.9, 10.05, -0.15, 0.15, 'yxXzZ');
      if (!plain) o.b.use(0x2d3034, KIND.steel, { night: 0.5 }).tube([-0.9, 9.8, 0], [0.9, 9.8, 0], 0.05, 0.05, 3, false);
    });
  }
  if (plain) return;
  for (const x of [215, 280, 342]) {
    onKerb(t, x, 1.4, Math.PI / 2, (o) => {
      o.b.use(0x1b1c1e, KIND.paint, { night: 0.4 });
      o.b.box(-1.5, 1.5, 0.42, 0.48, -0.25, 0.25, 'xXYzZ').box(-1.5, 1.5, 0.5, 0.95, 0.21, 0.27, 'xXYZ').box(-1.35, -1.2, 0, 0.42, -0.2, 0.2, 'xXzZ').box(1.2, 1.35, 0, 0.42, -0.2, 0.2, 'xXzZ');
      o.wall(-1.5, 0, 1.5, 0, -0.3, 1);
    });
  }
  for (const x of [235, 280, 322, 362]) {
    onKerb(t, x, 3.4, Math.PI / 2, (o) => {
      o.b.use(0x1b1c1e, KIND.paint, { night: 0.4 }).box(-0.15, 0.15, 0, 2.2, -0.6, 0.6, 'xXyzZ');
      board(o, 'pv_box', [[0.16, 0.35, 0.5], [0.16, 0.35, -0.5], [0.16, 2.1, -0.5], [0.16, 2.1, 0.5]]);
    });
  }
  yield;
  // Pillars of light 8 m high, every 40 m or so. In 2026 they were lit every night.
  b.use(0xfff1d0, KIND.plain, { night: 1.4, lit: 0.1 });
  for (const x of [225, 270, 311, 352]) { const [px, , pz] = kerb(x, 2), y = t.ground(px, pz); b.box(px - 0.25, px + 0.25, y, y + 8, pz - 0.25, pz + 0.25, 'xXzZY'); }
  // Square black boxes with hedges along the dark wall under PAVILION SUITES, 1 m high and 0.8 m wide.
  const road = front(TOWER[3], TOWER[4]);
  for (let i = 0; i < 5; i++) {
    const [px, , pz] = road.at(11 + i * 3, 0, 1.4);
    standing(t, px, t.ground(px, pz), pz, 0, (o) => {
      o.b.use(0x1b1c1e, KIND.stone, { night: 0.4 }).box(-0.4, 0.4, 0, 0.7, -0.4, 0.4, 'xXzZ');
      o.b.use(0x2f5a2a, KIND.cloth, { night: 0.3 }).box(-0.38, 0.38, 0.7, 1.05, -0.38, 0.38, 'xXzZY');
      o.wall(-0.4, 0, 0.4, 0, -0.3, 1);
    });
  }
}

// The crystal fountain before the gate, at (165, 1066): three bowls with flowers, a round pool with a black edge, thin jets
// and a ring of posts with a red rope.
export function crystalFountain(t, x, z) {
  standing(t, x, t.ground(x, z), z, 0, (o) => {
    const { b, g, plain } = o, n = plain ? 12 : 24, nb = plain ? 8 : 16, ring = (r, h, m = n) => Array.from({ length: m }, (_, i) => [Math.cos((i / m) * 6.2832) * r, h, Math.sin((i / m) * 6.2832) * r]);
    // The pool: a black edge 0.5 m wide, water, and a dark floor.
    b.use(0x1b1c1e, KIND.stone, { night: 0.5 }).tube([0, -0.3, 0], [0, 0.42, 0], 5, 5, n, false);
    const a = ring(5, 0.42), c = ring(4.5, 0.42);
    for (let i = 0; i < n; i++) flat(b, [a[i], a[(i + 1) % n], c[(i + 1) % n], c[i]], UP);
    b.use(0x15191c, KIND.plain, { night: 0.3 });
    flat(b, ring(4.5, 0.05), UP);
    g.use(0x8fc7d6, KIND.glass, { night: 0.6, lit: 0.25 });
    flat(g, ring(4.5, 0.3), UP);
    // The stem and the three bowls: dark red-brown outside, amber inside, flowers round the rim.
    b.use(0x3b1d15, KIND.paint, { night: 0.5 }).tube([0, 0, 0], [0, 3.4, 0], 0.55, 0.3, plain ? 6 : 8, false);
    for (const [y0, y1, r0, r1] of [[0.9, 1.9, 0.7, 3], [2, 2.8, 0.5, 2], [2.55, 3.25, 0.4, 1.15]]) {
      b.use(0x5a2a1e, KIND.paint, { night: 0.6, lit: 0.04 });
      if (r1 > 2.5 && !plain) b.tube([0, y0, 0], [0, y0 + 0.5, 0], r0, 1.6, nb, false).tube([0, y0 + 0.5, 0], [0, y1, 0], 1.6, r1, nb, false);
      else b.tube([0, y0, 0], [0, y1, 0], r0, r1, nb, false);
      b.use(0xd2461e, KIND.paint, { night: 0.8, lit: 0.14 });
      flat(b, ring(r1, y1 + 0.02, nb), UP);
      if (plain) continue;
      b.use(0xd9892b, KIND.paint, { night: 0.9, lit: 0.2, glow: 0.1 });
      flat(b, ring(r1 - 0.18, y1 + 0.04, nb), UP);
      b.use(0xe0521f, KIND.paint, { night: 0.8, lit: 0.2 });
      for (let i = 0; i < 12; i++) {
        const q = (i / 12) * 6.2832, [u, v] = [Math.cos(q), Math.sin(q)], w = 0.26, r = r1 * 0.97;
        flat(b, [[u * r - v * w, y1 + 0.02, v * r + u * w], [u * r + v * w, y1 + 0.02, v * r - u * w], [u * (r + 0.1), y1 + 0.5, v * (r + 0.1)]], [u, 0.2, v]);
      }
    }
    // Water in thin arcs, from a ring in the pool up to 5 m and down on the top bowl.
    g.use(0xeaf6fa, KIND.jet, { glow: 0.3, night: 0.5 });
    const jets = plain ? 6 : 22, steps = plain ? 2 : 3;
    for (let i = 0; i < jets; i++) {
      const q = (i / jets) * 6.2832, [u, v] = [Math.cos(q), Math.sin(q)], p = (k) => [u * (4.2 - 3.6 * k), 0.4 + 3.2 * k + 12.8 * k * (1 - k), v * (4.2 - 3.6 * k)];
      for (let k = 0; k < steps; k++) g.tube(p(k / steps), p((k + 1) / steps), 0.035, 0.035, 3, false);
    }
    // A ring of steel posts with a red rope, 1 m high.
    const posts = plain ? 10 : 26, at = ring(6, 0, posts);
    b.use(0x9aa0a6, KIND.steel, { night: 0.6 });
    for (const [px, , pz] of at) b.tube([px, 0, pz], [px, 1, pz], 0.045, 0.045, plain ? 3 : 4, false);
    if (!plain) {
      b.use(0xb3202a, KIND.cloth, { night: 0.5 });
      at.forEach(([px, , pz], i) => { const [qx, , qz] = at[(i + 1) % posts], rope = [[px, 0.92, pz], [qx, 0.92, qz], [qx, 0.98, qz], [px, 0.98, pz]]; b.face(rope); b.face([...rope].reverse()); });
    }
    ring(5.4, 0, 10).forEach(([u, , v], i, all) => { const [p, , q] = all[(i + 1) % 10]; o.wall(u, v, p, q, -1, 1.4); });
  });
}
