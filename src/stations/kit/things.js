// Small things at the fronts of houses, made in code: air-con boxes, awnings, lanterns, pipes and cables, grilles, signs that stand out, plants. See README.md.
// The same frame as in shapes.js: x along the front, y up, z out to the street. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { ledge, soft, stepped, strip } from './shapes.js';

// Numbers that look like chance but are the same every time.
export function dice(seed) {
  let s = Math.imul(Math.round(seed * 1000) + 1, 2654435761) >>> 0;
  return (from = 0, to = 1) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return from + ((to - from) * s) / 4294967296;
  };
}

// The front of an air-con box, painted: a round grille with a fan behind it. A file that uses aircon() lists it in its boards as `fan: FAN`.
export const FAN = {
  w: 176, h: 124,
  paint(g, w, h) {
    g.fillStyle = '#dcdad2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(90,80,60,0.16)';
    for (let i = 0; i < 26; i++) g.fillRect((i * 37) % w, (i * 53) % h, 3 + (i % 4), 14 + ((i * 7) % 30));
    const x = w * 0.41, y = h * 0.5, r = h * 0.42;
    g.fillStyle = '#4b4b48';
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.fillStyle = '#2a2a29';
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, r * 0.86, k * 2.094, k * 2.094 + 1.05);
      g.fill();
    }
    g.strokeStyle = '#c4c2ba';
    g.lineWidth = 1.5;
    for (let k = 1; k < 9; k++) {
      g.beginPath();
      g.arc(x, y, (r * k) / 8, 0, 7);
      g.stroke();
    }
    g.lineWidth = 2.5;
    for (let k = 0; k < 8; k++) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos((k * Math.PI) / 4) * r, y + Math.sin((k * Math.PI) / 4) * r);
      g.stroke();
    }
    g.fillStyle = '#d8d6ce';
    g.beginPath();
    g.arc(x, y, r * 0.16, 0, 7);
    g.fill();
    g.strokeStyle = '#a5a39b';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    for (let i = 0; i < 5; i++) g.fillRect(w * 0.8, h * 0.2 + i * 9, w * 0.13, 3);
  },
};

// An air-con box on the wall, x its left edge, y its foot. near: its picture, its bracket and its pipe instead of the box itself. foot: how far the bracket reaches down.
// bare: no bracket and no pipe, but a back, where it hangs on something else.
export function aircon(o, x, y, { w = 0.82, z = 0, deep = 0.3, near = false, color = 0xdcdad2, foot = 0.26, bare = false } = {}) {
  const { b } = o, h = w * 0.7, z0 = z + 0.12, z1 = z0 + deep;
  if (!near) {
    b.use(color, 0, { night: 0.18 }).box(x, x + w, y, y + h, z0, z1, bare ? 'xXYzZ' : 'xXYZ');
    b.use(0x5c5a55, 0, { night: 0.12 }).box(x, x + w, y, y + h, z0, z1, 'y');
    return;
  }
  board(o, 'fan', [[x, y, z1 + 0.01], [x + w, y, z1 + 0.01], [x + w, y + h, z1 + 0.01], [x, y + h, z1 + 0.01]], true);
  if (bare) return;
  b.use(0x4a4844, 0, { night: 0.12 });
  for (const s of [0.12, w - 0.12]) {
    b.box(x + s - 0.015, x + s + 0.015, y - 0.03, y, z, z1 - 0.03, 'xXyZ');
    b.beam([x + s, y - foot, z + 0.01], [x + s, y - 0.02, z1 - 0.06], 0.02);
  }
  b.use(0xc9c6bd, 0, { night: 0.18 });
  pipe(b, [[x + w, y + 0.12, z0 + 0.12], [x + w + 0.1, y + 0.1, z0 + 0.05], [x + w + 0.12, y - 0.1, z + 0.03], [x + w + 0.12, y + h + 0.35, z + 0.03]], 0.022, 5);
}

// A pipe or a cable through several places. At a bend its pieces are a little longer, so that they meet on the outer side as well.
export function pipe(b, line, r, sides = 6) {
  const way = line.slice(1).map((q, i) => { const d = q.map((v, k) => v - line[i][k]), l = Math.hypot(...d) || 1; return d.map((v) => v / l); });
  const more = (i) => { const p = way[i - 1], q = way[i]; return p && q ? r * Math.tan(Math.acos(Math.max(-0.5, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) / 2) : 0; };
  way.forEach((d, i) => b.tube(line[i].map((v, k) => v - d[k] * more(i)), line[i + 1].map((v, k) => v + d[k] * more(i + 1)), r, r, sides, false));
}

// A wire that hangs between two places, sagging by `down` metres in its middle.
export function wire(b, p, q, down, r = 0.014, n = 6) {
  const at = (t) => [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t - (k === 1 ? down * 4 * t * (1 - t) : 0));
  for (let i = 0; i < n; i++) b.beam(at(i / n), at((i + 1) / n), r * 2);
}

// An awning of cloth: from y1 at the wall down to y0, `out` metres before it, with a hem that is wavy or straight. stripe: a second colour, `every` metres wide.
export function awning(b, x0, x1, y0, y1, out, color, { hem = 0.2, wavy = true, every = 0.42, stripe = color, z = 0, plain = false, night = 0.22 } = {}) {
  const n = plain ? 1 : Math.max(1, Math.round((x1 - x0) / every)), step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const l = x0 + step * i, r = l + step;
    b.use(i % 2 ? stripe : color, KIND.cloth, { night });
    soft(b, [[l, y0, z + out], [r, y0, z + out], [r, y1, z], [l, y1, z]], [1, 1, 0.86, 0.86]);
    soft(b, [[r, y0, z + out - 0.01], [l, y0, z + out - 0.01], [l, y1 - 0.01, z], [r, y1 - 0.01, z]], [0.55, 0.55, 0.4, 0.4]);
    if (!hem) continue;
    const k = plain || !wavy ? 1 : 5, foot = Array.from({ length: k + 1 }, (_, j) => [l + (step * j) / k, y0 - hem * (!wavy ? 1 : plain ? 0.8 : 0.55 + 0.45 * Math.sin((Math.PI * j) / k)), z + out + 0.012]);
    b.face([...foot, [r, y0, z + out], [l, y0, z + out]]);
    b.face([[l, y0, z + out - 0.004], [r, y0, z + out - 0.004], ...foot.map(([p, q, s]) => [p, q, s - 0.004]).reverse()]);
  }
  b.use(color, KIND.cloth, { night });
  for (const [x, turn] of [[x0, false], [x1, true]]) {
    const side = [[x, y1, z], [x, y0, z], [x, y0, z + out]];
    b.face(turn ? [...side].reverse() : side);
    b.face(turn ? side : [...side].reverse());
  }
}

// A round thing that is turned, such as a lantern: rings of [how high, how wide] from below to the top.
export function turned(b, x, y, z, rings, sides = 8) {
  const at = ([h, r], k) => { const a = (k / sides) * Math.PI * 2; return [x + Math.cos(a) * r, y + h, z - Math.sin(a) * r]; };
  for (let i = 1; i < rings.length; i++) {
    const [h0, r0] = rings[i - 1], [h1, r1] = rings[i], l = Math.hypot(h1 - h0, r1 - r0) || 1, up = -(r1 - r0) / l, side = (h1 - h0) / l;
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2, c = ((k + 1) / sides) * Math.PI * 2, n = (v) => [Math.cos(v) * side, up, -Math.sin(v) * side];
      const turn = b.move ? (v) => { const p = b.move(...v), q = b.move(0, 0, 0); return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; } : (v) => v, p = turn(n(a)), q = turn(n(c));
      if (r0 < 0.001) b.face([at(rings[i - 1], k), at(rings[i], k + 1), at(rings[i], k)], [p, q, p]);
      else if (r1 < 0.001) b.face([at(rings[i - 1], k), at(rings[i - 1], k + 1), at(rings[i], k)], [p, q, p]);
      else b.face([at(rings[i - 1], k), at(rings[i - 1], k + 1), at(rings[i], k + 1), at(rings[i], k)], [p, q, q, p]);
    }
  }
}

// A red lantern of paper with gold ends and a gold band, as the printed signs look from the street. y: its middle.
export function lantern(o, x, y, z, r = 0.2, color = 0xab2a20) {
  const { b, plain } = o, n = plain ? 6 : 10;
  b.use(color, KIND.cloth, { night: 0.9, lit: 0.05 });
  turned(b, x, y, z, [[-0.86, 0.42], [-0.6, 0.86], [-0.2, 1.08], [0.2, 1.08], [0.6, 0.86], [0.86, 0.42]].map(([h, w]) => [h * r, w * r]), n);
  b.use(0xd8a030, KIND.gold, { night: 0.6 });
  turned(b, x, y, z, [[-1.02, 0], [-1.02, 0.4], [-0.84, 0.44]].map(([h, w]) => [h * r, w * r]), n);
  turned(b, x, y, z, [[0.84, 0.44], [1.02, 0.4], [1.02, 0]].map(([h, w]) => [h * r, w * r]), n);
  if (plain) return;
  b.use(0xc08a34, KIND.cloth, { night: 0.9, lit: 0.05 });
  turned(b, x, y, z, [[-0.13, 1.095], [0.13, 1.095]].map(([h, w]) => [h * r, w * r]), n);
  b.use(0xd8a030, KIND.gold, { night: 0.6 });
  b.tube([x, y - r * 1.9, z], [x, y - r, z], 0.012, 0.03, 5, false);
  b.use(0x2a2523).beam([x, y + r, z], [x, y + r * 2.1, z], 0.012);
}

// The head of a flat pillar from x0 to x1 whose front is at z: two rows of leaves between a thin ring and three steps, a scroll at each upper corner. y: its foot, 0.6 m below its top.
export function capital(b, x0, x1, y, z) {
  const line = [[x0, z - 0.1], [x0, z], [x1, z], [x1, z - 0.1]], w = x1 - x0;
  ledge(b, line, stepped(y, [[0.03, 0.02], [0.03, 0.035]]), true);
  ledge(b, line, stepped(y + 0.44, [[0.05, 0.05], [0.06, 0.085], [0.05, 0.115]]), true);
  // A leaf: it leans out and curls over at its tip.
  const leaf = (x, foot, s, out) => {
    const [a, c] = [foot + 0.15 * s, foot + 0.2 * s], [p, q] = [0.075 * s, 0.05 * s], front = z + out;
    soft(b, [[x - p, foot, z + 0.005], [x + p, foot, z + 0.005], [x + p, a, front], [x - p, a, front]], [0.7, 0.7, 1.05, 1.05]);
    soft(b, [[x - p, a, front], [x + p, a, front], [x + q, c, front - 0.02], [x - q, c, front - 0.02]], [1.05, 1.05, 0.72, 0.72]);
    for (const k of [1, -1]) {
      const side = [[x + p * k, a, front], [x + p * k, foot, z + 0.005], [x + p * k, a, z]];
      soft(b, k > 0 ? side : side.reverse(), [0.75, 0.6, 0.6]);
    }
  };
  for (let i = 0; i < 3; i++) leaf(x0 + (w * (i + 0.5)) / 3, y + 0.06, 1, 0.05);
  for (let i = 0; i < 2; i++) leaf(x0 + (w * (i + 1)) / 3, y + 0.21, 1.1, 0.06);
  for (const [x, k] of [[x0 + 0.02, 1], [x1 - 0.02, -1]]) {
    b.tube([x, y + 0.35, z - 0.02], [x, y + 0.35, z + 0.085], 0.075, 0.075, 10, true).tube([x, y + 0.35, z + 0.08], [x, y + 0.35, z + 0.105], 0.035, 0.03, 8, true);
    b.beam([x + 0.05 * k, y + 0.41, z + 0.05], [x + 0.17 * k, y + 0.37, z + 0.04], 0.03);
  }
}

// A small black lamp that stands on a ledge and shines up the wall.
export function lamp(o, x, y, z) {
  const { b } = o;
  b.use(0x1a1a1b, 0, { night: 0.12 }).tube([x, y, z], [x, y + 0.09, z], 0.043, 0.034, 7, false);
  b.use(0xffe2ae, 0, { glow: 0.35 }).face(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return [x + Math.cos(a) * 0.034, y + 0.09, z - Math.sin(a) * 0.034]; }));
}

// Thin bars before a window. up, level: where they are, as parts of the opening from 0 to 1. rings: [how far along, how far up, how big in metres], a little higher than wide.
export function bars(b, { x0, x1, y0, y1, z, up = [], level = [], rings = [], color, bar = 0.02 }) {
  const x = (f) => x0 + (x1 - x0) * f, y = (f) => y0 + (y1 - y0) * f, n = 10;
  b.use(color, 0, { night: 0.18 });
  for (const f of up) strip(b, x(f) - bar / 2, x(f) + bar / 2, y0, y1, z);
  for (const f of level) strip(b, x0, x1, y(f) - bar / 2, y(f) + bar / 2, z + 0.002);
  for (const [f, g, r] of rings) {
    const at = (i, q) => { const a = (i / n) * Math.PI * 2; return [x(f) + Math.cos(a) * q, y(g) + Math.sin(a) * (q + r * 0.35), z + 0.004]; };
    for (let i = 0; i < n; i++) b.face([at(i, r - bar), at(i, r), at(i + 1, r), at(i + 1, r - bar)]);
  }
}
// The same with nx even fields across and ny up.
export function grille(b, x0, x1, y0, y1, z, nx, ny, color, bar = 0.02) {
  const even = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
  bars(b, { x0, x1, y0, y1, z, up: even(nx), level: even(ny), color, bar });
}

// A flat sign: a box with a name on its front. The frame is the colour of its sides.
export function sign(o, name, x0, x1, y0, y1, { z = 0, thick = 0.08, frame = 0x3a3a3a, rim = 0.03, night = 0.6 } = {}) {
  const { b } = o, f = z + thick;
  b.use(frame, KIND.paint, { night }).box(x0, x1, y0, y1, z, f);
  board(o, name, [[x0 + rim, y0 + rim, f + 0.006], [x1 - rim, y0 + rim, f + 0.006], [x1 - rim, y1 - rim, f + 0.006], [x0 + rim, y1 - rim, f + 0.006]]);
}

// A box that hangs across the front, with a name on both sides: it is read along the street. x: its middle, from z0 to z1.
export function across(o, name, x, y0, y1, z0, z1, { thick = 0.16, frame = 0x6d6a3a, night = 0.7, arms = true } = {}) {
  const { b } = o, h = thick / 2, r = 0.03;
  b.use(frame, KIND.paint, { night }).box(x - h, x + h, y0, y1, z0, z1);
  board(o, name, [[x - h - 0.006, y0 + r, z0 + r], [x - h - 0.006, y0 + r, z1 - r], [x - h - 0.006, y1 - r, z1 - r], [x - h - 0.006, y1 - r, z0 + r]]);
  board(o, name, [[x + h + 0.006, y0 + r, z1 - r], [x + h + 0.006, y0 + r, z0 + r], [x + h + 0.006, y1 - r, z0 + r], [x + h + 0.006, y1 - r, z1 - r]]);
  if (arms) {
    b.use(0x3b3a38, 0, { night: 0.12 });
    for (const y of [y0 + 0.25, y1 - 0.25]) b.box(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, z0, 'xXyY');
  }
}

// The paint of a board with lines of letters in its middle, on one colour. rows: [text, how far down (0 to 1), size in dots, colour, and its own font if it needs one].
export const words = (back, rows, font = 'Arial, sans-serif') => (g, w, h) => {
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [text, y, size, ink, own = font] of rows) {
    g.fillStyle = ink;
    g.font = `700 ${size}px ${own}`;
    g.fillText(text, w / 2, h * y, w * 0.92);
  }
};
export const SERIF = 'Georgia, serif', HAN = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'; // HAN: for Chinese letters

// ---------- plants ----------
// Leaves are painted by code on see-through pictures and stand crosswise. A file that uses them has `cut` (see README.md) and lists LEAVES among its boards.

const GREENS = ['#1c2915', '#28381d', '#364926', '#465a30', '#5a6c3d', '#758252'];

// One leaf from x, y in the direction a, `long` and `wide` dots, whose tip hangs down by `drop` of its length.
function leaf(g, x, y, a, long, wide, drop, color) {
  const c = Math.cos(a) * long, s = Math.sin(a) * long, nx = (-s / long) * wide, ny = (c / long) * wide;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + c * 0.5 + nx, y + s * 0.5 + ny, x + c, y + s + drop * long);
  g.quadraticCurveTo(x + c * 0.5 - nx, y + s * 0.5 - ny, x, y);
  g.fill();
}

// The clear ground of such a picture has the green of its leaves, or their edges would get dark.
function clear(g, w, h, green = 'rgba(78,116,54,0.2)') {
  g.clearRect(0, 0, w, h);
  g.fillStyle = green;
  g.fillRect(0, 0, w, h);
  g.lineCap = 'round';
}

// Small leaves in rosettes, in an oval that is `size` of the picture to each side.
const SHRUB = ['#1d2f10', '#2f481a', '#496528', '#637f33', '#829a43', '#a5b663'];
function shrub(g, w, h, chance, n, size) {
  const at = Array.from({ length: n }, () => { const a = chance(0, 6.28), r = Math.sqrt(chance(0, 1)); return [w * (0.5 + size * r * Math.cos(a)), h * (0.5 + size * r * Math.sin(a)), chance(0, 1)]; }).sort((p, q) => p[2] - q[2]);
  for (const [x, y, t] of at) for (let k = 0, a = chance(0, 1.2); k < 6; k++) leaf(g, x, y, a + k * 1.05 + chance(-0.2, 0.2), chance(10, 17), chance(3.4, 4.8), 0.06, SHRUB[Math.min(5, Math.max(0, Math.floor(t * 3.6 + chance(-0.3, 1.5) + (0.5 - y / h) * 1.2)))]);
}

export const LEAVES = {
  // Thin stems that bend over, with long narrow leaves that hang down in bunches.
  bamboo: {
    w: 360, h: 500,
    paint(g, w, h) {
      clear(g, w, h, 'rgba(66,88,46,0.2)');
      const chance = dice(3);
      for (let i = 0; i < 9; i++) {
        const x0 = w * chance(0.4, 0.6), x1 = w * chance(0.1, 0.9), y1 = h * chance(0.03, 0.3), bend = w * chance(-0.1, 0.1);
        const at = (t) => [x0 + (x1 - x0) * t * t + bend * t * (1 - t), h + (y1 - h) * t];
        g.strokeStyle = ['#4d5832', '#5e6840', '#3f4a28'][i % 3];
        for (let k = 0; k < 10; k++) { // thinner and thinner towards the tip
          g.lineWidth = 2.6 - k * 0.17;
          g.beginPath();
          g.moveTo(...at(k / 10));
          g.lineTo(...at((k + 1) / 10));
          g.stroke();
        }
        // Bunches on thin twigs, five leaves in each. A twig leaves the stem in its direction and bends over; towards the tip they get shorter.
        for (let t = 0.2; t < 1.02; t += 0.032) {
          const [x, y] = at(t), [nx, ny] = at(t + 0.05), n = Math.hypot(nx - x, ny - y), a = chance(-0.5, 3.6), l = chance(4, 40) * (1.12 - t * 0.7), px = x + Math.cos(a) * l, py = y + Math.sin(a) * l * 0.6;
          g.lineWidth = 1.1;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + ((nx - x) / n) * l * 0.7, y + ((ny - y) / n) * l * 0.7, px, py);
          g.stroke();
          for (let k = 0; k < 5; k++) leaf(g, px + chance(-5, 5), py + chance(-5, 5), chance(-0.35, 3.5), chance(16, 31), chance(2, 3), chance(0.05, 0.4), GREENS[Math.min(5, Math.floor(chance(0, 3) + t * 2))]);
        }
      }
    },
  },
  // A small palm of pots: fans of long thin leaves on thin stems, their tips hang down.
  palm: {
    w: 224, h: 224,
    paint(g, w, h) {
      clear(g, w, h, 'rgba(66,88,46,0.2)');
      const chance = dice(8), fans = Array.from({ length: 15 }, (_, i) => [w * (0.5 + 0.36 * Math.sin(i * 2.4) * chance(0.4, 1)), h * chance(0.16, 0.66)]).sort((a, b) => a[1] - b[1]);
      for (const [x, y] of fans) {
        g.strokeStyle = '#55652f';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(w * 0.5, h);
        g.quadraticCurveTo(w * 0.5, (y + h) / 2, x, y);
        g.stroke();
      }
      for (const [i, [x, y]] of fans.entries()) for (let k = 0; k < 11; k++) leaf(g, x, y, -Math.PI / 2 + (k - 5) * 0.42 + (x / w - 0.5) * 1.6, chance(34, 56), 4, chance(0.14, 0.34), GREENS[((i + k) % 5) + (k % 5 ? 0 : 1)]);
    },
  },
  // Low green in a bed: arching blades, bright.
  grass: {
    w: 256, h: 144,
    paint(g, w, h) {
      clear(g, w, h, 'rgba(72,104,50,0.2)');
      const chance = dice(5), greens = ['#25391a', '#314822', '#3e5929', '#4c6931', '#5d7a3a', '#718b48'];
      for (let i = 0; i < 260; i++) {
        const x = w * chance(0.08, 0.92), a = -Math.PI / 2 + chance(-0.95, 0.95);
        leaf(g, x, h + 4, a, h * chance(0.45, 0.98) * (1 - 0.3 * Math.abs(x / w - 0.5)), chance(3, 5.5), chance(0.05, 0.42), greens[Math.min(5, 1 + Math.floor((i / 260) * 3 + chance(0, 2)))]);
      }
    },
  },
  // A piece of the crown of a tree: bunches of long leaves that hang down a little, dark below them, lighter at the top.
  branch: {
    w: 300, h: 280,
    paint(g, w, h) {
      clear(g, w, h, 'rgba(58,80,56,0.2)');
      const chance = dice(21), greens = ['#141e14', '#202f21', '#304632', '#465e44', '#627a59', '#8d9d73'];
      const bunches = Array.from({ length: 58 }, () => { const a = chance(0, 6.28), r = Math.sqrt(chance(0, 1)); return [w * (0.5 + 0.38 * r * Math.cos(a)), h * (0.45 + 0.36 * r * Math.sin(a)), chance(0, 1)]; }).sort((p, q) => p[2] - q[2]);
      for (let i = 0; i < 150; i++) leaf(g, w * chance(0.2, 0.8), h * chance(0.18, 0.78), chance(-0.4, 3.5), chance(22, 38), 6.5, 0.12, greens[i % 2]);
      for (const [x, y, t] of bunches) for (let k = 0; k < 9; k++) leaf(g, x, y, chance(-0.75, 3.9), chance(20, 38), chance(3.6, 5.6), chance(0.02, 0.3), greens[Math.min(5, Math.max(0, Math.floor(t * 3 + chance(-0.4, 1.6) + (0.5 - y / h) * 2.4)))]);
    },
  },
  // Leaves of a clipped hedge: the picture for the box under it, and a bunch that sticks out.
  hedge: {
    w: 256, h: 128,
    paint(g, w, h) {
      g.fillStyle = '#17260d';
      g.fillRect(0, 0, w, h);
      shrub(g, w, h, dice(12), 260, 0.52);
    },
  },
  shrub: {
    w: 300, h: 230,
    paint(g, w, h) {
      clear(g, w, h, 'rgba(88,122,50,0.2)');
      shrub(g, w, h, dice(14), 230, 0.4);
    },
  },
};

// A picture of leaves that is seen from one side only. sun: the way it looks for the light, in the frame of the house. It has no lamp of its own after dark.
// low, top: which part of the picture's height it shows.
export function foliage(o, name, corners, sun = [0.3, 0.9, 0.3], low = 0, top = 1) {
  const zero = o.move(0, 0, 0), out = o.move(...sun).map((v, i) => v - zero[i]), l = Math.hypot(...out), all = o.part(name), [u0, v0, u1, v1, ...sheet] = all, high = v1 - v0;
  o.signs.add(corners.map((v) => o.move(...v)), low === 0 && top === 1 ? all : [u0, v1 - top * high, u1, v1 - low * high, ...sheet], out.map((v) => v / l));
}

// A card with leaves, seen from both sides: its foot in the middle at x, y, z, `turn` round the upright, leaning back by `lean` metres at the top.
export function card(o, name, x, y, z, wide, high, turn = 0, lean = 0) {
  const c = (Math.cos(turn) * wide) / 2, s = (-Math.sin(turn) * wide) / 2, bx = Math.sin(turn) * lean, bz = Math.cos(turn) * lean;
  const p = [x - c, y, z - s], q = [x + c, y, z + s], r = [x + c - bx, y + high, z + s - bz], t = [x - c - bx, y + high, z - s - bz], sun = [Math.sin(turn) * 0.72, 0.7, Math.cos(turn) * 0.72];
  foliage(o, name, [p, q, r, t], sun);
  foliage(o, name, [q, p, t, r], sun);
}

// A palm in a pot. high: metres of its leaves, y: where the pot stands.
export function palm(o, x, z, high, turn = 0, color = 0x8c877c, y = 0) {
  const r = 0.2, rim = y + 0.36;
  o.b.use(color, 0, { night: 0.18 }).tube([x, y - 0.12, z], [x, rim, z], r * 0.72, r, 9, false);
  o.b.use(0x3b2f26).face(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return [x + Math.cos(a) * r, rim - 0.002, z - Math.sin(a) * r]; })); // earth up to the rim, or one looks through its other side
  for (let i = 0; i < 3; i++) card(o, 'palm', x, y + 0.32, z, high * 1.05, high, turn + (i * Math.PI) / 3, 0.04);
}

// Bamboo in a trough of 0.6 by 0.36 m, y: where that stands.
export function bamboo(o, x, z, high, turn = 0, y = 0) {
  o.b.use(0x55504a, 0, { night: 0.18 }).box(x - 0.3, x + 0.3, y - 0.15, y + 0.42, z - 0.18, z + 0.18, 'xXYzZ');
  for (let i = 0; i < 3; i++) card(o, 'bamboo', x + (i - 1) * 0.08, y + 0.38, z, (high - 0.38) * 0.72, high - 0.38, turn + (i * Math.PI) / 3, -0.12);
}

// A young tree with several thin stems, y the ground: a small dark heart (on weak devices two cards instead), and cards with leaves round it, widest a little below the middle. high: metres to its top,
// wide: across its crown, from: where the leaves begin. more: only the cards that make it denser for somebody who stands close.
export function tree(o, x, y, z, { high = 5.4, wide = 3, from = 1.1, seed = 1, more = false } = {}) {
  const { b, plain } = o, chance = dice(seed + (more ? 50 : 0)), up = (high - from) / 2, mid = from + up * 0.9, n = plain ? 11 : 18;
  if (!more) {
    b.use(0x5a4a3a, 0, { night: 0.15 });
    for (let i = 0; i < (plain ? 2 : 4); i++) {
      const a = i * 1.7 + seed, p = [x + Math.cos(a) * 0.14, y - 0.2, z + Math.sin(a) * 0.14], q = [x + Math.cos(a) * wide * 0.16, y + mid + up * 0.3, z + Math.sin(a) * wide * 0.16];
      b.tube(p, q, 0.05, 0.025, 5, false);
    }
    if (plain) for (const a of [0.4, 1.9]) card(o, 'branch', x, y + mid - up * 0.7, z, wide * 0.62, up * 1.3, a); // too few cards to hide a heart
    else {
      b.use(0x1a271b, 0, { night: 0.12 });
      turned(b, x, y + mid, z, [[-0.6, 0], [-0.3, 0.32], [0.1, 0.38], [0.45, 0.24], [0.66, 0]].map(([h, r]) => [h * up, r * wide * 0.5]), 6);
    }
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, a = i * 2.4 + seed * 1.3 + (more ? 1.2 : 0), k = Math.sqrt(1 - ((t - 0.4) / 0.66) ** 2), size = wide * chance(0.44, 0.6) * (plain ? 1.3 : 1), tall = size * 0.93, r = (wide / 2) * k * chance(0.42, 0.78);
    card(o, 'branch', x + Math.cos(a) * r, y + from + (2 * up - tall * 0.8) * t, z + Math.sin(a) * r, size, tall, Math.PI / 2 - a + chance(-0.6, 0.6), chance(0.1, 0.6));
  }
}

// Low plants along a line from x0 to x1, `deep` metres wide: bunches of grass, or a hedge. foot(x): the height they grow from.
export function bed(o, name, x0, x1, z, deep, high, wide, { foot = () => 0, seed = 1 } = {}) {
  const chance = dice(seed), n = Math.max(1, Math.round((x1 - x0) / (wide * 0.72)));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    card(o, name, x, foot(x) - 0.03, z + chance(-0.5, 0.5) * deep, wide, high * chance(0.8, 1.1), chance(-0.5, 0.5) + (i % 2 ? 0.45 : -0.45), chance(-0.1, 0.15));
  }
}

// A long box with earth on the pavement, `high` metres, and a bed in it that is `tall`, see there.
export function planter(o, name, x0, x1, z, tall, wide, { deep = 0.32, high = 0.34, color = 0x55504a, seed = 1 } = {}) {
  o.b.use(color, 0, { night: 0.18 }).box(x0, x1, -0.15, high, z - deep / 2, z + deep / 2, 'xXZ');
  o.b.use(0x3b2f26).box(x0, x1, high - 0.02, high - 0.01, z - deep / 2, z + deep / 2, 'Y');
  bed(o, name, x0 + wide * 0.2, x1 - wide * 0.2, z, deep * 0.3, tall, wide, { foot: () => high - 0.02, seed });
}

// A round post with a foot, such as a street lamp or a pole of a sign.
export function post(b, x, z, y0, y1, r, color, kind = KIND.steel) {
  b.use(color, kind, { night: 0.21 }).tube([x, y0, z], [x, y1, z], r, r * 0.75, 8, true);
}

