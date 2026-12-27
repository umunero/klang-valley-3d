// The signs and pictures of the ticket hall of the MRT station Maluri, and where its signs hang. The words, the arrows and the places of the signs
// are those of the real hall as photos show them (docs/places/maluri.md): white boards in a dark case with three rows, the English words in orange,
// an empty row where there is nothing more to say. Not in any photo are the backs of the signs, those at the gates to Pintu D, the one in the free
// aisle and those before the stairs to the street: they say what lies that way. The names of all boards here begin with "hall", so that they do not
// meet those of the other files of Maluri.

import { FITTINGS, MALURI, notice, plate } from '../hall/plates.js';

const NW = 0, SE = Math.PI, EAST = Math.PI / 2, WEST = -Math.PI / 2; // the way people walk who read the front
const size = (w, h, dots = 110) => ({ w: Math.round(w * dots), h: Math.round(h * dots) }), FINE = 140; // dots on a metre, and on one of a sign

const go = (way, row) => ({ way, ...row }), NONE = {};
const A = { text: 'Pintu A', at: 'AEON' }, B = { text: 'Pintu B', at: 'Jln Cheras' }, D = { text: 'Pintu D', at: 'Park & Ride' }, BOTH = { text: 'Pintu A', at: 'Pintu B' };
const TRAINS = { icon: 'train', text: 'Platforms', end: 'KG' }, LRT = { icon: 'lrt', text: 'Maluri LRT' }, BUS = { icon: 'bus', text: 'Bas Perantara', sub: 'Feeder Bus' }, TICKET = { text: 'Tiket', sub: 'Ticket' };

// at: [along the hall, across it], walks: see above, ahead: the rows of its front, behind: those for who comes from the other side.
export const SIGN = { w: 2.5, h: 0.6 }; // metres. The real ones are about 2.2 m wide
export const SIGNS = [
  // Before the gates in the north, and for those who come up on the escalator behind them
  { at: [26.2, 0.45], walks: NW, ahead: [go('aheadright', A), go('aheadleft', B), NONE], behind: [go('up', TRAINS), go('up', LRT), NONE] },
  { at: [0.4, 0], walks: SE, ahead: [go('right', { text: 'Keluar', sub: 'Way Out' }), go('upright', LRT), NONE], behind: [go('up', BOTH), go('backleft', LRT), NONE] },
  // On the way to the LRT, west of the columns, and at the mouth of the arm for those who come from there
  { at: [-20.4, -8.2], walks: SE, ahead: [go('upright', LRT), go('left', BUS), go('left', { text: 'Park & Ride' })], behind: [go('up', BOTH), NONE, NONE] },
  { at: [-32.5, -13.4], walks: EAST, ahead: [go('left', TRAINS), go('left', BOTH), go('up', BUS)], behind: [go('up', LRT), NONE, NONE] },
  // At the gates in the south, on their free side
  { at: [-25.27, 5.7], walks: EAST, ahead: [go('up', D), go('up', BUS), NONE], behind: [go('up', TRAINS), go('upleft', LRT), go('right', TICKET)] },
  // The free aisle, and the ways to A and B
  { at: [19, 9.8], walks: SE, ahead: [go('up', D), go('up', BUS), NONE], behind: [go('up', A), go('up', B), go('up', TICKET)] },
  { at: [35.5, 19.4], walks: EAST, ahead: [go('up', A), go('up', { icon: 'lift' }), NONE], behind: [go('upleft', TRAINS), go('up', B), go('right', TICKET)] },
  { at: [41, -14.6], walks: WEST, ahead: [go('upright', B), go('right', { text: 'Pintu B', icon: 'lift' }), NONE], behind: [go('aheadright', TRAINS), go('up', A), go('aheadleft', TICKET)] },
  // Before the stairs to the street, and for those who come down from there. Over those to AEON its name shines.
  { at: [39.5, 34.5], walks: NW, ahead: [go('up', A), go('up', { text: 'Jln Cheras', at: 'Jln Jejaka' }), NONE], behind: [go('right', TRAINS), go('right', TICKET), go('left', { text: 'AEON' })] },
  { at: [45, -20], walks: NW, ahead: [go('up', B), NONE, NONE], behind: [go('left', TRAINS), go('left', TICKET), NONE] },
  { at: [-29, 17.4], walks: SE, ahead: [go('up', D), go('up', BUS), NONE], behind: [go('left', TRAINS), go('left', TICKET), NONE] },
].map((sign, i) => ({ ...sign, front: `hallSign${i}`, back: `hallSign${i}Back` }));

const fill = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
// max: a longer text gets smaller letters
function words(g, text, x, y, px, color, { align = 'left', weight = 600, max = Infinity } = {}) {
  const font = (s) => { g.font = `${weight} ${s}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`; };
  font(px);
  const long = g.measureText(text).width;
  if (long > max) font((px * max) / long);
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
}

// The wall beside the free aisle: upright tiles of glass in columns, half a metre to a metre high. The last column fits to the first one.
const TILES = ['#c9a11c', '#c9a11c', '#b27d12', '#1c4aa6', '#1c4aa6', '#6fa07c', '#8fb48a', '#cfcfca', '#cfcfca', '#a4aaa8'], HEIGHTS = [0.62, 0.95, 0.5, 0.78, 1.05, 0.56, 0.86];
export const MOSAIC = { w: 49 / 6, h: 3.2 }; // metres
const mosaic = { ...size(MOSAIC.w, MOSAIC.h, 40), paint(g, w, h) {
  const n = 23, wide = w / n, metre = h / MOSAIC.h;
  for (let i = 0; i < n; i++) {
    for (let y = -((i * 5) % 4) * 0.17 * metre, k = 0; y < h; k++) {
      const high = HEIGHTS[(i * 3 + k * 2) % HEIGHTS.length] * metre;
      fill(g, TILES[(i * 7 + k * 3 + ((i * k) % 5)) % TILES.length], Math.round(i * wide), Math.round(y), Math.ceil(wide), Math.ceil(high));
      fill(g, 'rgba(20, 24, 28, 0.35)', Math.round(i * wide), Math.round(y), Math.ceil(wide), 0.8);
      y += high;
    }
    fill(g, 'rgba(20, 24, 28, 0.35)', Math.round(i * wide), 0, 0.8, h);
  }
} };

// The blue screens on the columns: where the next trains go. No times: they would be wrong.
const trains = { ...size(0.98, 0.56, 125), paint(g, w, h) {
  fill(g, '#0f5fc4', 0, 0, w, h);
  fill(g, '#0a2c63', 0, 0, w, h * 0.22);
  words(g, 'Tren / Trains', w * 0.05, h * 0.12, h * 0.14, '#ffffff');
  words(g, 'KG22', w * 0.95, h * 0.12, h * 0.12, '#bcd6ff', { align: 'right' });
  [['1', 'KAJANG'], ['2', 'KWASA DAMANSARA']].forEach(([n, to], i) => {
    const y = h * (0.43 + i * 0.35);
    words(g, n, w * 0.05, y, h * 0.2, '#cfe2ff');
    words(g, to, w * 0.17, y, h * 0.16, '#ffffff', { max: w * 0.79 });
  });
} };

// What lies around the station, on a dark board: roads, the river and the park only as they run, the station and its arm to the LRT in green.
const around = { ...size(1.1, 1.05), paint(g, w, h) {
  const top = h * 0.15, k = (h - top) / 560, at = ([x, z]) => [w / 2 + (x - 1730) * k, top + (h - top) / 2 + (z - 3690) * k]; // 560 m from north to south
  const way = (color, wide, ...points) => {
    g.strokeStyle = color;
    g.lineWidth = wide * k;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    points.map(at).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  fill(g, '#23262c', 0, 0, w, h);
  g.save();
  g.beginPath();
  g.rect(w * 0.05, top + h * 0.04, w * 0.9, h - top - h * 0.09);
  g.clip();
  fill(g, '#4d4f5a', 0, top, w, h);
  way('#7f9a6d', 130, [2030, 3760], [1960, 3960]);
  way('#8db6d6', 24, [1400, 4000], [1700, 3930], [1850, 3790], [2080, 3560]);
  way('#15161a', 26, [1440, 3420], [1640, 3560], [1730, 3680], [1850, 3880], [1880, 4000]);
  way('#15161a', 16, [1610, 3390], [1690, 3600]);
  way('#15161a', 16, [1722, 3640], [1830, 3590], [2050, 3440]);
  way('#15161a', 20, [1440, 3990], [1700, 3900], [1850, 3860]);
  way('#3aa85a', 34, [1704, 3631], [1753, 3709]);
  way('#3aa85a', 9, [1753, 3709], [1728, 3760], [1700, 3812]);
  g.restore();
  fill(g, '#1c7f43', 0, 0, w, top);
  words(g, 'Maluri', w * 0.07, top * 0.54, top * 0.68, '#ffffff', { weight: 700 });
  words(g, 'KG 22', w * 0.94, top * 0.54, top * 0.56, '#ffffff', { align: 'right' });
} };

const PATTERNS = [['#7c1d52', '#f2e6d8', '#d99a2b'], ['#e7e2d6', '#2f6a52', '#b9452c'], ['#c98a2a', '#f7f1e4', '#5a2140']];
// Posters in the entrance of the mall: only patterns, no words of anybody.
const poster = ([ground, light, dot]) => ({ ...size(0.9, 1.25, 56), paint(g, w, h) {
  fill(g, ground, 0, 0, w, h);
  fill(g, light, w * 0.1, h * 0.08, w * 0.8, h * 0.12);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? light : dot;
    g.beginPath();
    g.arc(w * (0.27 + (i % 2) * 0.46), h * (0.34 + Math.floor(i / 2) * 0.2), w * 0.15, 0, 7);
    g.fill();
  }
  fill(g, light, w * 0.1, h * 0.88, w * 0.55, h * 0.05);
} });

const need = ({ ticketLine, ticketScreen, wheelchair, blank, fire, wayOut }) => ({ ticketLine, ticketScreen, wheelchair, blank, fire, wayOut }); // what the things from ../hall ask for

export const boards = {
  ...need(FITTINGS),
  ...Object.fromEntries(SIGNS.flatMap(({ front, back, ahead, behind }) => [[front, plate(ahead, size(SIGN.w, SIGN.h, FINE))], [back, plate(behind, size(SIGN.w, SIGN.h, FINE))]])),
  hallMosaic: mosaic,
  hallTrains: trains,
  hallAround: around,
  hallLines: notice('lines', { ...size(1.1, 1.05), here: MALURI }),
  hallToilets: plate([{ icon: 'toilet', text: 'Tandas' }], size(0.62, 0.32)),
  hallToilet: plate([{ icon: 'toilet', text: 'Tandas', sub: 'Toilet' }], size(1.1, 0.24)),
  // The board on two feet beside the wide gate
  hallStand: { ...size(1.05, 0.66), paint(g, w, h) {
    fill(g, '#dfe1e0', 0, 0, w, h);
    fill(g, '#f3f4f2', w * 0.03, h * 0.05, w * 0.94, h * 0.9);
    words(g, 'PINTU B', w * 0.26, h * 0.3, h * 0.17, '#17181b', { align: 'center', weight: 700, max: w * 0.4 });
    words(g, 'SUNWAY VELOCITY', w * 0.71, h * 0.3, h * 0.15, '#a3222a', { align: 'center', weight: 700, max: w * 0.44 });
    fill(g, '#17181b', w * 0.22, h * 0.62, w * 0.6, h * 0.11);
    g.beginPath();
    g.moveTo(w * 0.1, h * 0.675);
    g.lineTo(w * 0.24, h * 0.52);
    g.lineTo(w * 0.24, h * 0.83);
    g.fill();
  } },
  ...Object.fromEntries(PATTERNS.map((colors, i) => [`hallPoster${i}`, poster(colors)])),
};
