// Boards for a ticket hall that paint themselves, for `boards: {}` of a station's file (see ../README.md): { w, h, paint(g, w, h) {} }.
// All sizes are in dots, about 110 for a metre. All boards of a station share one picture, so none is larger than it has to be.
// Nothing here needs three.js or a browser.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const INK = '#17181b', SOFT = '#d9742b', LINE = '#0b8a43';

// Writes one line of text around the height y, as large as `size` or smaller, so that it is no wider than max. Returns how wide it is.
function write(g, text, x, y, size, max, { weight = 600, ink = INK, align = 'left' } = {}) {
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 0.5) > 5);
  g.fillStyle = ink;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y + size * 0.04); // the middle of a font lies a little above the middle of its letters
  return g.measureText(text).width;
}

// A small coloured box with white letters: the line or the code of the station, the letter of an exit.
function mark(g, text, x, y, w, h, back = LINE) {
  g.fillStyle = back;
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(w, h) * 0.14);
  g.fill();
  write(g, text, x + w / 2, y + h / 2, h * 0.72, w * 0.84, { weight: 700, ink: '#ffffff', align: 'center' });
}

// Somebody in a wheelchair, in a square of s dots around x, y.
function wheelchair(g, x, y, s, ink) {
  g.save();
  g.translate(x, y);
  g.scale(s / 48, s / 48);
  g.fillStyle = g.strokeStyle = ink;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  g.arc(-3, -16.5, 4.2, 0, 7);
  g.fill();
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
  g.restore();
}

// ---------- the boards that the things in fittings.js ask for by themselves ----------

export const FITTINGS = {
  // On the ticket gate of the wide lane
  wheelchair: { w: 44, h: 44, paint(g, w, h) {
    g.fillStyle = '#1d5fb4';
    g.fillRect(0, 0, w, h);
    wheelchair(g, w / 2, h / 2, w * 0.98, '#ffffff');
  } },
  // On the band of the round desk
  desk: { w: 330, h: 50, paint(g, w, h) {
    g.fillStyle = '#dededa';
    g.fillRect(0, 0, w, h);
    const size = h * 0.56, name = 'Bukit Bintang', y = h * 0.33;
    g.font = `600 ${size}px ${FONT}`;
    const wide = g.measureText(name).width, code = h * 1.02, x = (w - wide - code - h * 0.16) / 2;
    mark(g, 'KG18A', x, y - h * 0.2, code, h * 0.4);
    write(g, name, x + code + h * 0.16, y, size, w - x - code - h * 0.16);
    write(g, 'Perkhidmatan Pelanggan', w / 2, h * 0.78, h * 0.33, w * 0.9, { ink: SOFT, align: 'center' });
  } },
};
