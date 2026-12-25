// Boards with names, for stations and what is around them. A file of a station lists them:
//   boards: { mall: { text: 'Name', ink: '#fff', back: '#0a7', w: 512, h: 96, sub: 'smaller line' or a list of them on a tall board, code: ['KG18A', '#0b8a43'], bar: '#f00', slant: true for leaning letters } }
//   or a picture instead, paint(g, w, h): it draws on a canvas with its corner at 0, 0;
//   or a list instead of the text, lines: [[letter in a square or null, 'words', 'up', 'down', 'left', 'right' or nothing], ...]
// All boards of one file share one picture. arrange() needs no browser, so the tests can check it.

import { brushFor } from '../world/canvas.js';

const NARROW = 1024, WIDE = 2048, GAP = 4;

// Finds a place for every board: { W, H, at: { name: [x, y, w, h] } }, in dots.
export function arrange(boards) {
  const plan = place(boards, NARROW);
  return plan.H <= WIDE ? plan : place(boards, WIDE);
}

// The high ones first, each where the least height is left over. What stays free beside it and below it is for the next ones.
function place(boards, WIDTH) {
  const list = Object.entries(boards).map(([name, { w = 512, h = 96 }]) => ({ name, w: Math.min(w, WIDTH), h })).sort((a, b) => b.h - a.h || b.w - a.w);
  const at = {}, free = [[0, 0, WIDTH, Infinity]];
  let H = 0;
  for (const { name, w, h } of list) {
    let best = 0;
    for (let i = 1; i < free.length; i++) {
      const [, , wide, high] = free[i], [, , least, over] = free[best];
      if (w <= wide && h <= high && (high < over || (high === over && wide < least))) best = i;
    }
    const [x, y, wide, high] = free[best], beside = wide - w - GAP, below = high - h - GAP, whole = [];
    at[name] = [x, y, w, h];
    H = Math.max(H, y + h + GAP);
    if (below > 0) whole.push([x, y + h + GAP, wide, below]);
    if (beside > 0) whole.push([x + w + GAP, y, beside, h]);
    // The rest of the picture stays the first one: there everything fits.
    free.splice(best, 1);
    if (high === Infinity) free.unshift(...whole);
    else free.push(...whole);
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

// An arrow of r dots to each side. It is drawn, because phones show some arrows as pictures.
const TURNS = { up: 0, right: 0.5, down: 1, left: -0.5 };
function arrow(g, x, y, r, way) {
  g.save();
  g.translate(x, y);
  g.rotate(TURNS[way] * Math.PI);
  g.lineWidth = r * 0.34;
  g.strokeStyle = g.fillStyle;
  g.beginPath();
  g.moveTo(0, r);
  g.lineTo(0, -r * 0.85);
  g.moveTo(-r * 0.75, -r * 0.1);
  g.lineTo(0, -r * 0.85);
  g.lineTo(r * 0.75, -r * 0.1);
  g.stroke();
  g.restore();
}

// scale: weak devices get a smaller picture.
export function draw(boards, { W, H, at }, scale = 1) {
  const c = document.createElement('canvas');
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const g = brushFor(c);
  g.scale(c.width / W, c.height / H);
  g.textBaseline = 'middle';
  for (const [name, { text, sub, code, bar, lines, paint, slant, ink = '#ffffff', back = '#15181d', weight = 700 }] of Object.entries(boards)) {
    const [x, y, w, h] = at[name], pad = Math.min(w, h) * 0.16;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    if (paint) {
      g.translate(x, y);
      paint(g, w, h);
      g.restore();
      continue;
    }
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
      lines.forEach(([mark, words, way], i) => {
        const my = y + step * (i + 0.5), next = pad * 0.4 + step * (mark ? 1 : 0.1);
        g.fillStyle = ink;
        if (way) arrow(g, x + next + step * 0.42, my, step * 0.34, way);
        const left = next + (way ? step * 0.95 : 0);
        write(g, words, x + left, my + 2, w - left - pad, step * 0.52, weight, 'left');
        if (!mark) return;
        g.fillStyle = '#f2c417';
        g.fillRect(x + pad * 0.4, my - step * 0.38, step * 0.76, step * 0.76);
        g.fillStyle = '#15181d';
        write(g, mark, x + pad * 0.4 + step * 0.38, my + 2, step * 0.7, step * 0.6, 800, 'center');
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
      } else write(g, text, mid, y + h * (bar ? 0.49 : 0.52), max, h * (slant ? 0.8 : 0.62), slant ? `italic ${weight}` : weight, 'center');
    }
    g.restore();
  }
  return c;
}
