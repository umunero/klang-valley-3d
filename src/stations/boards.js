// Boards with names, for stations and what is around them. A file of a station lists them:
//   boards: { mall: { text: 'Name', ink: '#fff', back: '#0a7', w: 512, h: 96, sub: 'smaller line' or a list of them on a tall board, code: ['KG18A', '#0b8a43'], bar: '#f00' } }
// All boards of one file share one picture. arrange() needs no browser, so the tests can check it.

const WIDTH = 1024, GAP = 4;

// Finds a place for every board: { W, H, at: { name: [x, y, w, h] } }, in dots.
export function arrange(boards) {
  const list = Object.entries(boards).map(([name, { w = 512, h = 96 }]) => ({ name, w: Math.min(w, WIDTH), h })).sort((a, b) => b.h - a.h || b.w - a.w);
  const at = {}, rows = [];
  let H = 0;
  for (const { name, w, h } of list) {
    let row = rows.find((r) => r.h >= h && r.h <= h * 1.6 && r.x + w <= WIDTH);
    if (!row) {
      rows.push((row = { x: 0, y: H, h }));
      H += h + GAP;
    }
    at[name] = [row.x, row.y, w, h];
    row.x += w + GAP;
  }
  return { W: WIDTH, H, at };
}

// The part of the picture a board takes, from 0 to 1, as Signs.add wants it.
export const partOf = ({ W, H, at }, name) => {
  const [x, y, w, h] = at[name];
  return [x / W, y / H, (x + w) / W, (y + h) / H];
};

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

function write(g, text, x, y, max, size, weight, align) {
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 2) > 10);
  g.textAlign = align;
  g.fillText(text, x, y);
}

export function draw(boards, { W, H, at }) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.textBaseline = 'middle';
  for (const [name, { text, sub, code, bar, lines, ink = '#ffffff', back = '#15181d', weight = 700 }] of Object.entries(boards)) {
    const [x, y, w, h] = at[name], pad = Math.min(w, h) * 0.16;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = back;
    g.fillRect(x, y, w, h);
    if (bar) {
      g.fillStyle = bar;
      g.fillRect(x, y + h * 0.92, w, h * 0.08);
    }
    g.fillStyle = ink;
    if (lines) {
      // A list: [mark, words] in rows.
      const step = h / lines.length;
      lines.forEach(([mark, words], i) => {
        const my = y + step * (i + 0.5);
        g.fillStyle = '#f2c417';
        g.fillRect(x + pad * 0.4, my - step * 0.38, step * 0.76, step * 0.76);
        g.fillStyle = '#15181d';
        write(g, mark, x + pad * 0.4 + step * 0.38, my + 2, step * 0.7, step * 0.6, 800, 'center');
        g.fillStyle = ink;
        write(g, words, x + pad * 0.4 + step, my + 2, w - step - pad, step * 0.52, weight, 'left');
      });
    } else {
      let right = x + w - pad;
      if (code) {
        const cw = h * 1.5;
        right -= cw;
        g.fillStyle = code[1];
        g.beginPath();
        g.roundRect(right, y + h * 0.2, cw, h * 0.6, h * 0.14);
        g.fill();
        g.fillStyle = '#ffffff';
        write(g, code[0], right + cw / 2, y + h * 0.52, cw - 10, h * 0.42, 700, 'center');
        g.fillStyle = ink;
        right -= pad;
      }
      const mid = (x + pad + right) / 2, max = right - x - pad;
      if (Array.isArray(sub)) {
        // A tall board: one large letter, small words below it.
        write(g, text, mid, y + w * 0.6, w * 0.8, w * 0.95, 800, 'center');
        sub.forEach((words, i) => write(g, words, mid, y + h - (sub.length - i - 0.3) * w * 0.27, w * 0.9, w * 0.23, 600, 'center'));
      } else if (sub) {
        write(g, text, mid, y + h * 0.36, max, h * 0.44, weight, 'center');
        write(g, sub, mid, y + h * 0.74, max, h * 0.27, 500, 'center');
      } else write(g, text, mid, y + h * (bar ? 0.49 : 0.52), max, h * 0.62, weight, 'center');
    }
    g.restore();
  }
  return c;
}
