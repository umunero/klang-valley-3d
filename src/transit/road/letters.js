// Letters for the vehicles, as lines of one width: words on the sides, number plates, and the dots of the route displays. The names of the companies are written with them, their
// logos are not copied.

import { stroke } from './skin.js';

// Every letter: how wide it is, and its lines. Two signs are a point, across and up, in eighths of the height of a capital letter. a, b: 1 and 2 below the line.
const GLYPHS = {
  A: [6, '00 38 60', '13 53'], B: [5, '00 08 48 57 55 44 04', '44 53 51 40 00'], C: [5, '57 48 18 07 01 10 40 51'], D: [5, '00 08 38 56 52 30 00'], E: [5, '50 00 08 58', '04 44'],
  F: [5, '00 08 58', '04 44'], G: [5, '57 48 18 07 01 10 40 51 54 34'], H: [5, '00 08', '50 58', '04 54'], I: [0, '00 08'], J: [4, '01 10 30 41 48'],
  K: [5, '00 08', '58 03', '25 50'], L: [4, '08 00 40'], M: [6, '00 08 34 68 60'], N: [5, '00 08 50 58'], O: [5, '10 01 07 18 48 57 51 40 10'], P: [5, '00 08 48 57 55 44 04'],
  Q: [5, '10 01 07 18 48 57 51 40 10', '32 60'], R: [5, '00 08 48 57 55 44 04', '34 50'], S: [5, '57 48 18 07 05 14 44 53 51 40 10 01'], T: [6, '08 68', '30 38'],
  U: [5, '08 01 10 40 51 58'], V: [6, '08 30 68'], W: [8, '08 20 46 60 88'], X: [5, '00 58', '08 50'], Y: [6, '08 34 68', '34 30'], Z: [5, '08 58 00 50'],
  a: [4, '10 01 05 16 36 45 41 30 10', '46 40'], b: [4, '08 00', '05 16 36 45 41 30 10 01'], c: [4, '45 36 16 05 01 10 30 41'], d: [4, '10 01 05 16 36 45 41 30 10', '48 40'],
  e: [4, '03 43 45 36 16 05 01 10 30 41'], f: [3, '38 28 17 10', '06 36'], g: [4, '10 01 05 16 36 45 41 30 10', '46 4a 3b 1b 0a'], h: [4, '08 00', '05 16 36 45 40'], i: [0, '05 00', '08'],
  j: [1, '15 1a 0b', '18'], k: [4, '08 00', '46 02', '24 40'], l: [0, '08 00'], m: [6, '06 00', '05 16 26 35 30', '35 46 56 65 60'], n: [4, '06 00', '05 16 36 45 40'],
  o: [4, '10 01 05 16 36 45 41 30 10'], p: [4, '06 0b', '05 16 36 45 41 30 10 01'], q: [4, '10 01 05 16 36 45 41 30 10', '46 4b'], r: [3, '06 00', '04 16 36'],
  s: [4, '45 36 16 05 04 13 33 42 41 30 10 01'], t: [3, '18 11 20 30', '06 36'], u: [4, '06 01 10 30 41', '46 40'], v: [4, '06 20 46'], w: [6, '06 10 34 50 66'], x: [4, '06 40', '00 46'],
  y: [4, '06 20', '46 1b'], z: [4, '06 46 00 40'],
  0: [4, '10 01 07 18 38 47 41 30 10'], 1: [2, '06 28 20'], 2: [4, '07 18 38 47 45 00 40'], 3: [4, '07 18 38 47 45 34 14', '34 43 41 30 10 01'], 4: [4, '38 02 42', '38 30'],
  5: [4, '48 08 05 35 44 41 30 10 01'], 6: [4, '47 38 18 07 01 10 30 41 43 34 14 03'], 7: [4, '08 48 10'], 8: [4, '14 05 07 18 38 47 45 34 14 03 01 10 30 41 43 34'],
  9: [4, '01 10 30 41 47 38 18 07 05 14 34 45'], '-': [3, '04 34'], '.': [0, '00'], ',': [0, '00 0a'], ':': [0, '01', '05'], '/': [3, '00 38'], '#': [5, '10 18', '40 48', '02 52', '06 56'], '+': [4, '04 44', '22 26'],
};
const HIGH = { a: -1, b: -2 };
const LINES = Object.fromEntries(Object.entries(GLYPHS).map(([ch, [wide, ...lines]]) => [ch, { wide, lines: lines.map((l) => l.split(' ').map(([x, y]) => [+x, HIGH[y] ?? +y])) }]));

// A word as flat pieces for Skin.lay(). at: where it begins on the line it stands on, high: the height of a capital letter. bold: how wide its lines are, as a share of the height.
// slant: how far it leans. narrow: less than 1 makes the letters slimmer. gap: between letters. from: the side it is on, see Skin; on the left side and in front it runs the other way.
// On the 'top' it is read from behind, and "at" is [x, z] of its lower left corner. middle: "at" is its middle, end: "at" is its end.
export function word(from, text, [a, b], high, { bold = 0.17, slant = 0, narrow = 1, gap = 0.1, middle = false, end = false } = {}) {
  const wide = high * bold, size = (high - wide) / 8, way = from === 'left' || from === 'front' ? -1 : 1, out = [];
  let x = 0;
  for (const ch of text) {
    const g = LINES[ch];
    if (!g) { x += high * 0.36 * narrow; continue; }
    for (const line of g.lines) {
      const own = line.map(([u, v]) => [x + wide / 2 + u * size * narrow, wide / 2 + v * size]), [p, q] = [own[0], own.at(-1)], closed = own.length > 3 && p[0] === q[0] && p[1] === q[1];
      if (own.length === 1 && line[0][1] > 7) out.push([[p[0] - wide / 2, p[1] - wide * 0.18], [p[0] + wide / 2, p[1] - wide * 0.18], [p[0] + wide / 2, p[1] + wide / 2], [p[0] - wide / 2, p[1] + wide / 2]]); // the dot of an i
      else out.push(...stroke(closed ? own.slice(0, -1) : own, wide, { closed, ends: wide / 2 }));
    }
    x += g.wide * size * narrow + wide + high * gap;
  }
  x -= high * gap;
  const start = middle ? -x / 2 : end ? -x : 0;
  return out.map((ring) => ring.map(([u, v]) => (from === 'top' ? [a + v, b + u + start + slant * v] : [a + way * (u + start + slant * v), b + v])));
}
export function wordWidth(text, high, { bold = 0.17, narrow = 1, gap = 0.1 } = {}) {
  return [...text].reduce((x, ch) => x + (LINES[ch] ? ((LINES[ch].wide * high * (1 - bold)) / 8) * narrow + high * (bold + gap) : high * 0.36 * narrow), -high * gap);
}

// The letters of a route display: how many lamps wide, and its seven rows from the top. Every row is one sign, a number to the base of 32 whose bits are the lamps.
const LAMPS = {
  0: [4, '6999996'], 1: [3, '2622227'], 2: [4, '691248f'], 3: [4, '6916196'], 4: [4, '26aaf22'], 5: [4, 'f8e1196'], 6: [4, '698e996'], 7: [4, 'f112244'], 8: [4, '6996996'], 9: [4, '6997196'],
  A: [5, 'ehhvhhh'], B: [5, 'uhhuhhu'], C: [5, 'ehggghe'], D: [5, 'uhhhhhu'], E: [5, 'vgguggv'], F: [5, 'vgguggg'], G: [5, 'ehgnhhe'], H: [5, 'hhhvhhh'], I: [1, '1111111'], J: [4, '1111196'],
  K: [5, 'hikokih'], L: [4, '888888f'], M: [5, 'hrllhhh'], N: [5, 'hhpljhh'], O: [5, 'ehhhhhe'], P: [5, 'uhhuggg'], Q: [5, 'ehhhlid'], R: [5, 'uhhukih'], S: [5, 'ehge1he'], T: [5, 'v444444'],
  U: [5, 'hhhhhhe'], V: [5, 'hhhhha4'], W: [5, 'hhhllla'], X: [5, 'hha4ahh'], Y: [5, 'hhha444'], Z: [5, 'v1248gv'], '-': [3, '0007000'], '.': [1, '0000001'], '/': [5, '01248g0'],
};
const known = new Map();
// rows: from the top, each a list of [row, first lamp, last lamp] that are on.
function dots(ch, rows = 7) {
  const key = ch + rows;
  if (!known.has(key)) {
    const [columns, lines] = LAMPS[ch.toUpperCase()] ?? [2, ''], list = [];
    for (let r = 0; lines && r < rows; r++) {
      const on = parseInt(lines[Math.round((r * 6) / (rows - 1))], 32), lit = (c) => c < columns && (on >> (columns - 1 - c)) & 1;
      for (let c = 0; c < columns; c++) {
        if (!lit(c)) continue;
        const from = c;
        while (lit(c + 1)) c++;
        list.push([r, from, c]);
      }
    }
    known.set(key, { columns, list });
  }
  return known.get(key);
}

// A text on a display of lamps, as flat pieces for Skin.lay(). at: the lower end of its middle line (middle), or where it begins. dot: how wide a dot is, high: how high the text is.
// plain: only one bar for each letter, for further away.
export const displayWidth = (text, dot, rows = 7) => [...text].reduce((x, ch) => x + (dots(ch, rows).columns + 1) * dot, -dot);
export function display(from, text, [a, b], high, dot, { middle = false, plain = false, rows = 7 } = {}) {
  const way = from === 'left' || from === 'front' ? -1 : 1, step = high / rows, out = [];
  let x = 0;
  for (const ch of text) {
    const { columns, list } = dots(ch, rows);
    if (plain) { if (list.length) out.push([[x, 0], [x + (columns - 0.4) * dot, 0], [x + (columns - 0.4) * dot, high], [x, high]]); } else {
      for (const [r, c0, c1] of list) {
        const y = high - (r + 1) * step;
        out.push([[x + c0 * dot, y + step * 0.1], [x + (c1 + 0.86) * dot, y + step * 0.1], [x + (c1 + 0.86) * dot, y + step * 0.9], [x + c0 * dot, y + step * 0.9]]);
      }
    }
    x += (columns + 1) * dot;
  }
  const start = middle ? -(x - dot) / 2 : 0;
  return out.map((ring) => ring.map(([u, v]) => [a + way * (u + start), b + v]));
}
