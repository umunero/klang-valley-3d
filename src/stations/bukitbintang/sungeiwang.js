// Sungei Wang Plaza, the long front along the road, from the south: the coloured triangles of Jumpa, the orange portal, the gold
// wall with its big screen, the pale green tower over the main entrance, a small gold wing and the dark wall of a steel grid.
// Along the whole front runs the covered way, with a roof of dark ribbed metal and a strip of glass at the road.
// Made from chapter 8 of docs/handover/bukitbintang.md; heights are scaled from photos, +- 1.5 m. All advertisements are made up.

import { KIND } from '../../world/build.js';
import { DOWN, UP, back, flat, front, mix, slab } from '../../world/fronts.js';
import { standing } from '../parts.js';
import { cladding as clad } from './helpers.js';

// ---------- pictures ----------
// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const rect = (g, color, x, y, w, h) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};
const ramp = (g, w, h, ...colors) => {
  const c = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((color, i) => c.addColorStop(i / Math.max(1, colors.length - 1), color));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
const words = (g, text, x, y, size, max, color, align = 'center', weight = 800) => {
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 2) > 6);
  g.fillText(text, x, y);
};
const disc = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};

// The pale glass of the tower, from the height H0 to H1 (the tower reaches from 7.6 to 27.4 m above the street): panes 1.3 m wide
// and 3.3 m high, a little lighter higher up.
const TOWER_LOW = 7.6, TOWER_HIGH = 27.4;
function glass(g, w, h, H0, H1) {
  const at = (H) => ((H1 - H) / (H1 - H0)) * h, tone = (H) => { const k = (H - TOWER_LOW) / (TOWER_HIGH - TOWER_LOW); return `rgb(${Math.round(mix(198, 222, k))},${Math.round(mix(222, 240, k))},${Math.round(mix(208, 228, k))})`; };
  const c = g.createLinearGradient(0, 0, 0, h);
  c.addColorStop(0, tone(H1));
  c.addColorStop(1, tone(H0));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.12)';
  for (const x of [0.18, 0.5, 0.78]) {
    g.beginPath();
    g.moveTo(w * x, 0);
    g.lineTo(w * (x + 0.09), 0);
    g.lineTo(w * (x - 0.14), h);
    g.lineTo(w * (x - 0.23), h);
    g.fill();
  }
  g.fillStyle = 'rgba(86,122,104,0.32)';
  for (let i = 1; i < 10; i++) g.fillRect((w * i) / 10 - 0.5, 0, 1, h);
  g.fillStyle = 'rgba(86,122,104,0.5)';
  for (let H = TOWER_LOW; H <= TOWER_HIGH + 0.1; H += 3.3) g.fillRect(0, at(H) - 0.75, w, 1.5);
}

// A plain gold letter S in a thin ring, r dots wide (the name in plain letters, not the mark of the mall).
function emblem(g, x, y, r) {
  g.lineWidth = r * 0.12;
  g.strokeStyle = '#c8902e';
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  words(g, 'S', x, y + r * 0.04, r * 1.3, r * 1.2, '#c8902e', 'center', 800);
}

// The windows of the steel grid: 9 across and 11 up. The lit boards over them: [left, top, right, bottom, colour, name, ink], in windows.
const GRID = { cols: 9, rows: 11 };
const GRID_BOARDS = [
  [0, 2, 4, 3, '#0a8f8f', 'Watsons'], [5, 3, 9, 5, '#17c4e6', 'Mobile & Tech', '#06303a'], [1, 5, 4, 6, '#d6791f', 'CAMP 5'],
  [4, 7, 7, 8, '#e0402a', 'TOYS'], [0, 8, 3, 9, '#1b9a4a', 'BEAST PARK'], [6, 9, 9, 10, '#f0b21c', 'Hobbies', '#3a2a05'],
];

export const PICTURES = {
  // A sheet of gold metal with a diamond pattern of fine holes: 4 sheets across (1.22 m each) and 2 up (2.44 m each) on 4.88 m.
  sw_gold: { w: 160, h: 160, paint(g, w, h) {
    const tones = ['#dfb03b', '#dcae3a', '#e2b43e', '#daab38', '#ddb03b', '#e0b13c', '#d9aa37', '#dfb23d'];
    tones.forEach((color, i) => rect(g, color, (i % 4) * (w / 4), Math.floor(i / 4) * (h / 2), w / 4, h / 2));
    g.fillStyle = 'rgba(120,82,14,0.72)';
    const p = w / 40;
    for (let r = 0; r * (p / 2) < h; r++) for (let c = 0; c * p < w + p; c++) g.fillRect(c * p + (r % 2 ? p / 2 : 0) - 0.7, r * (p / 2) - 0.7, 1.5, 1.5);
    g.fillStyle = 'rgba(140,98,20,0.85)';
    for (let i = 1; i < 4; i++) g.fillRect((w * i) / 4 - 0.5, 0, 1, h);
    g.fillRect(0, h / 2 - 0.5, w, 1);
    g.fillStyle = 'rgba(255,235,160,0.35)';
    for (let i = 1; i < 4; i++) g.fillRect((w * i) / 4 + 0.5, 0, 1, h);
  } },
  // The big screen: an advertisement that is made up.
  sw_screen: { w: 240, h: 160, paint(g, w, h) {
    const c = g.createLinearGradient(0, 0, w, h);
    ['#241058', '#b5207c', '#ff8d3a'].forEach((color, i) => c.addColorStop(i / 2, color));
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    disc(g, w * 0.8, h * 0.4, h * 0.24, '#ffe39a');
    g.fillStyle = '#1d0b42';
    for (let i = 0; i < 18; i++) g.fillRect((w * i) / 18, h * (0.84 - (((i * 37) % 11) / 11) * 0.2), w / 18 + 1, h);
    for (let i = 0; i < 60; i++) disc(g, ((i * 73) % 100) * w / 100, ((i * i * 19) % 60) * h / 100, 0.8 + (i % 3) * 0.5, i % 2 ? '#ffd35a' : '#ffffff');
    words(g, 'JOM BELI-BELAH', w * 0.06, h * 0.26, h * 0.2, w * 0.7, '#ffffff', 'left');
    words(g, 'Jualan besar, 3 hari sahaja', w * 0.06, h * 0.5, h * 0.09, w * 0.6, '#ffe07a', 'left', 600);
    rect(g, '#ffe07a', w * 0.06, h * 0.6, w * 0.3, h * 0.012);
  } },
  // The tower, in three pieces: the S at the top, the name in the middle, glass at the foot.
  sw_towerA: { w: 144, h: 74, paint(g, w, h) {
    glass(g, w, h, 20.8, TOWER_HIGH);
    emblem(g, w / 2, h * 0.45, h * 0.3);
  } },
  sw_towerB: { w: 260, h: 124, paint(g, w, h) {
    glass(g, w, h, 14.6, 20.8);
    rect(g, '#d6eadd', w * 0.04, h * 0.06, w * 0.92, h * 0.88);
    words(g, 'P L A Z A', w * 0.5, h * 0.2, h * 0.17, w * 0.4, '#0e7a62', 'center', 700);
    words(g, 'Sungei Wang', w * 0.5, h * 0.62, h * 0.46, w * 0.88, '#0e7a62', 'center', 800);
  } },
  sw_towerC: { w: 144, h: 78, paint(g, w, h) { glass(g, w, h, TOWER_LOW, 14.6); } },
  // Over the triangles.
  sw_jumpa: { w: 440, h: 64, paint(g, w, h) {
    ramp(g, w, h, '#f9f7f1', '#ece9e0');
    rect(g, '#e8803a', 0, h * 0.9, w, h * 0.1);
    const text = 'Jumpa @ Sungei Wang', colors = ['#d9382b', '#f0b21c', '#2f9a4a', '#2a68c0'];
    let size = h * 0.78, total;
    g.textBaseline = 'middle';
    do {
      g.font = `800 ${size}px ${FONT}`;
      total = [...text].reduce((sum, ch) => sum + g.measureText(ch).width + 2, 0);
    } while (total > w * 0.94 && (size -= 2) > 8);
    let x = (w - total) / 2, k = 0;
    g.textAlign = 'left';
    for (const ch of text) {
      g.fillStyle = ch === ' ' ? '#000' : colors[k++ % 4];
      g.fillText(ch, x, h * 0.46);
      x += g.measureText(ch).width + 2;
    }
  } },
  // The dark wall of a steel grid: 9 by 11 windows, 30 dots each, and lit boards over it. It reaches from 6.6 to 27.4 m.
  sw_grid: { w: GRID.cols * 30, h: GRID.rows * 30, paint(g, w, h) {
    rect(g, '#15171a', 0, 0, w, h);
    for (let r = 0; r < GRID.rows; r++) {
      for (let c = 0; c < GRID.cols; c++) {
        const x = c * 30 + 3, y = r * 30 + 3, lit = (r * 7 + c * 3) % 13 === 0, d = g.createLinearGradient(0, y, 0, y + 24);
        d.addColorStop(0, lit ? '#f3e3b8' : '#3b4b56');
        d.addColorStop(1, lit ? '#c9aa6a' : '#222d35');
        g.fillStyle = d;
        g.fillRect(x, y, 24, 24);
        if (!lit) rect(g, 'rgba(255,255,255,0.07)', x + 2, y + 2, 9, 2);
      }
    }
    for (const [c0, r0, c1, r1, color, text, ink = '#ffffff'] of GRID_BOARDS) {
      rect(g, '#0b0c0e', c0 * 30, r0 * 30, (c1 - c0) * 30, (r1 - r0) * 30);
      rect(g, color, c0 * 30 + 3, r0 * 30 + 3, (c1 - c0) * 30 - 6, (r1 - r0) * 30 - 6);
      words(g, text, ((c0 + c1) * 30) / 2, ((r0 + r1) * 30) / 2, (r1 - r0) * 30 * 0.5, (c1 - c0) * 30 * 0.86, ink);
    }
  } },
  // Shop windows under the roof of the covered way (6 m by 3.6 m) and a ribbon of windows above it (6 m by 4.4 m).
  sw_bay1: { w: 120, h: 72, paint(g, w, h) {
    rect(g, '#23262a', 0, 0, w, h);
    const glassTop = h * 0.16, glassHigh = h * 0.78;
    const c = g.createLinearGradient(0, glassTop, 0, glassTop + glassHigh);
    ['#f4e3bb', '#d8bd86', '#8d7a58'].forEach((color, i) => c.addColorStop(i / 2, color));
    g.fillStyle = c;
    g.fillRect(0, glassTop, w, glassHigh);
    g.fillStyle = '#fffbe9';
    for (let i = 0; i < 6; i++) g.fillRect(w * (0.07 + i * 0.16), glassTop + 2, w * 0.08, 2);
    for (const y of [0.4, 0.58, 0.76]) rect(g, '#6f5a3c', w * 0.06, h * y, w * 0.4, 1.5);
    for (let i = 0; i < 10; i++) rect(g, ['#9a4a3a', '#4c6a80', '#e6dccb', '#6d7d5f'][i % 4], w * (0.08 + i * 0.04), h * 0.46, w * 0.03, h * 0.12);
    rect(g, '#17191c', w * 0.5, glassTop, w * 0.02, h);
    rect(g, '#17191c', 0, h * 0.94, w, h * 0.06);
  } },
  sw_bay2: { w: 120, h: 72, paint(g, w, h) {
    rect(g, '#1e2124', 0, 0, w, h);
    ramp(g, w, h, '#2b3135', '#58666b');
    rect(g, '#2a2d30', 0, 0, w, h * 0.16);
    for (let i = 0; i < 4; i++) rect(g, '#eef3f0', w * (0.08 + i * 0.22), h * 0.2, w * 0.14, h * 0.7);
    for (let i = 0; i < 4; i++) rect(g, ['#d8472f', '#2f6fb3', '#f0b21c', '#3a9a5a'][i], w * (0.1 + i * 0.22), h * 0.3, w * 0.1, h * 0.4);
    rect(g, '#101214', 0, h * 0.94, w, h * 0.06);
    for (const x of [0.04, 0.5, 0.96]) rect(g, '#101214', w * x - 1, h * 0.16, 2, h);
  } },
  sw_up: { w: 120, h: 88, paint(g, w, h) {
    rect(g, '#3d434a', 0, 0, w, h);
    const d = g.createLinearGradient(0, h * 0.17, w, h * 0.83);
    ['#1d2a33', '#4a6070', '#1d2a33'].forEach((color, i) => d.addColorStop(i / 2, color));
    g.fillStyle = d;
    g.fillRect(3, h * 0.17, w - 6, h * 0.66);
    rect(g, '#14171a', w * 0.5 - 1, h * 0.17, 2, h * 0.66);
    rect(g, '#14171a', 3, h * 0.5, w - 6, 1.5);
  } },
  // Inside the main entrance: a white wall with the S and the name, and the pattern of the ceiling.
  sw_hall: { w: 238, h: 82, paint(g, w, h) {
    ramp(g, w, h, '#f4f4f0', '#e6e6e0');
    g.fillStyle = 'rgba(0,0,0,0.07)';
    for (let i = 1; i < 14; i++) g.fillRect((w * i) / 14, 0, 1, h);
    emblem(g, w * 0.3, h * 0.46, h * 0.3);
    words(g, 'Sungei Wang', w * 0.66, h * 0.44, h * 0.24, w * 0.4, '#b98424', 'center', 700);
    words(g, 'PLAZA', w * 0.66, h * 0.68, h * 0.09, w * 0.2, '#8a6a2a', 'center', 600);
    rect(g, '#cfcfc8', 0, h * 0.94, w, h * 0.06);
  } },
  sw_soffit: { w: 160, h: 48, paint(g, w, h) {
    rect(g, '#8a4a28', 0, 0, w, h);
    g.strokeStyle = '#c97a3c';
    g.lineWidth = 2;
    for (let i = -h; i < w + h; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.moveTo(i + h, 0);
      g.lineTo(i, h);
      g.stroke();
    }
  } },
};

// ---------- the front ----------

// The front from north to south. The road is to the left of the way, so every wall looks east.
const SUNGEI = [[-30.1, 1366.8], [-26, 1371], [-21.4, 1379.7], [-18.2, 1388.5], [-9.1, 1406], [2.2, 1438.2], [6.3, 1446.8], [17, 1478.9]];
const SEG = SUNGEI.slice(1).map((q, i) => front(SUNGEI[i], q));
const INSIDE = [-35, 1438];
// The place on wall i, s metres from its start.
const pt = (i, s) => { const [x, , z] = SEG[i].at(s, 0); return [x, z]; };

// A line of corners with the walls between them. mitre(i, o): corner i moved out by o metres, so that the parts join.
function track(points) {
  const walls = points.slice(1).map((q, i) => front(points[i], q));
  const mitre = (i, o) => {
    const a = walls[Math.max(0, i - 1)].out, c = walls[Math.min(walls.length - 1, i)].out, x = a[0] + c[0], z = a[2] + c[2], l = x * x + z * z;
    return [points[i][0] + (x * 2 * o) / l, points[i][1] + (z * 2 * o) / l];
  };
  return { points, walls, mitre };
}

// The parts of the front, and the height of the dark foot of each (metres above the street).
const PARTS = {
  grid: { line: [pt(0, 2.3), SUNGEI[1], SUNGEI[2], pt(2, 3.36)], foot: 6.6 },
  wing: { line: [pt(2, 3.36), SUNGEI[3]], foot: 12 },
  tower: { line: [SUNGEI[3], SUNGEI[4]], foot: 12 },
  gold: { line: [SUNGEI[4], SUNGEI[5]], foot: 12 },
  triangles: { line: SUNGEI.slice(5), foot: 12 },
};
const TOP = 27.4, CAP = { color: 0x9fa3a6, kind: KIND.paint, night: 0.3, out: 0.2 };
const LAMP = 0xfff4dc;

// A picture on wall w, from s0 to s1 metres along it and from y0 to y1, o metres out. The part of the picture: left, top, right, bottom
// as shares from 0 to 1. flip: the picture the other way round.
function hang(t, w, name, s0, s1, y0, y1, o, [fl, ft, fr, fb] = [0, 0, 1, 1], flip = false) {
  const [u0, v0, u1, v1, on] = t.part(name);
  let left = mix(u0, u1, fl), right = mix(u0, u1, fr);
  if (flip) [left, right] = [right, left];
  // The reader sees the beginning of the wall on the right.
  t.signs.add([w.at(s1, y0, o), w.at(s0, y0, o), w.at(s0, y1, o), w.at(s1, y1, o)].map((p) => t.move(...p)), [left, mix(v0, v1, ft), right, mix(v0, v1, fb), on]);
}

// A frame in front of a wall, th thick, from oa to ob metres out; it has a hole in the middle.
function frame(b, w, s0, s1, y0, y1, th, oa, ob) {
  const [i0, i1, j0, j1] = [s0 + th, s1 - th, y0 + th, y1 - th], p = (s, y, o) => w.at(s, y, o);
  flat(b, [p(s0, y0, ob), p(s1, y0, ob), p(s1, j0, ob), p(s0, j0, ob)], w.out);
  flat(b, [p(s0, j1, ob), p(s1, j1, ob), p(s1, y1, ob), p(s0, y1, ob)], w.out);
  flat(b, [p(s0, j0, ob), p(i0, j0, ob), p(i0, j1, ob), p(s0, j1, ob)], w.out);
  flat(b, [p(i1, j0, ob), p(s1, j0, ob), p(s1, j1, ob), p(i1, j1, ob)], w.out);
  flat(b, [p(s0, y0, oa), p(s1, y0, oa), p(s1, y0, ob), p(s0, y0, ob)], DOWN);
  flat(b, [p(s0, y1, oa), p(s1, y1, oa), p(s1, y1, ob), p(s0, y1, ob)], UP);
  flat(b, [p(s0, y0, oa), p(s0, y0, ob), p(s0, y1, ob), p(s0, y1, oa)], back(w.along));
  flat(b, [p(s1, y0, oa), p(s1, y0, ob), p(s1, y1, ob), p(s1, y1, oa)], w.along);
  flat(b, [p(i0, j0, oa), p(i0, j0, ob), p(i0, j1, ob), p(i0, j1, oa)], w.along);
  flat(b, [p(i1, j0, oa), p(i1, j0, ob), p(i1, j1, ob), p(i1, j1, oa)], back(w.along));
  flat(b, [p(i0, j0, oa), p(i0, j0, ob), p(i1, j0, ob), p(i1, j0, oa)], UP);
  flat(b, [p(i0, j1, oa), p(i0, j1, ob), p(i1, j1, ob), p(i1, j1, oa)], DOWN);
}

export function sungei(t, street) {
  const D = street([...SUNGEI, [-82.7, 1554.7], [-158.4, 1458.2], [-33.7, 1362.2]]), { b, plain } = t;
  const low = Math.min(...SUNGEI.map(([x, z]) => t.ground(x, z))) - 0.5;
  // The ground at the wall, s metres along wall i and o metres out.
  const gr = (i, s, o = 0.5) => { const [x, , z] = SEG[i].at(s, 0, o); return t.ground(x, z); };

  // The dark foot, with windows under the roof of the covered way and a ribbon of windows above it.
  for (const { line, foot } of Object.values(PARTS)) clad(t, line, INSIDE, low, [{ to: D + foot, color: 0x4a5058, kind: KIND.panel, night: 0.3 }, { to: D + foot + 0.3, color: 0x33383e, kind: KIND.paint, night: 0.3, out: 0.5 }], { off: 0.12 });
  const bays = (i, s0, s1, upper) => {
    const n = Math.max(1, Math.round((s1 - s0) / (plain ? 12 : 6))), long = (s1 - s0) / n;
    for (let k = 0; k < n; k++) {
      const a = s0 + k * long + 0.25, c = s0 + (k + 1) * long - 0.25, g0 = Math.min(gr(i, a), gr(i, c)), name = upper ? 'sw_up' : (i + k) % 2 ? 'sw_bay1' : 'sw_bay2';
      if (upper) {
        // The window lies deep in a frame that stands 0.45 m out of the wall.
        const y0 = g0 + 7.2, y1 = Math.min(g0 + 11.6, D + 11.7);
        hang(t, SEG[i], name, a, c, y0, y1, 0.16);
        if (plain) continue;
        b.use(0x353b41, KIND.paint, { night: 0.3 });
        frame(b, SEG[i], a - 0.12, c + 0.12, y0 - 0.12, y1 + 0.12, 0.34, 0.1, 0.45);
      } else hang(t, SEG[i], name, a, c, g0 + 0.3, g0 + 3.9, 0.16, [0, 0, 1, 1], (i + k) % 3 === 0);
    }
  };
  for (const [i, s0, s1] of [[0, 3.9, 5.87], [1, 0, 9.84], [2, 0, 9.36], [4, 0.3, 33.8], [5, 0.2, 9.3], [6, 0.4, 33.4]]) bays(i, s0, s1, false);
  for (const [i, s0, s1] of [[2, 3.36, 9.36], [4, 0.3, 33.8], [6, 0.4, 33.4]]) bays(i, s0, s1, true);

  grid(t, D);
  goldWall(t, 2, 3.36, 9.36, D + 12, D + TOP);
  clad(t, PARTS.wing.line, INSIDE, D + 12, [{ to: D + TOP, color: 0xddae3a, kind: KIND.gold, night: 0.4, lit: 0.05 }, { to: D + TOP + 0.3, ...CAP }]);
  entrance(t, D, gr);
  clad(t, PARTS.gold.line, INSIDE, D + 12, [{ to: D + TOP, color: 0xddae3a, kind: KIND.gold, night: 0.4, lit: 0.05 }, { to: D + TOP + 0.3, ...CAP }]);
  goldWall(t, 4, 0, SEG[4].long, D + 12, D + TOP);
  screen(t, D);
  triangles(t, D);
  portal(t, gr(5, 4.77));
  walkway(t, NORTH);
  walkway(t, SOUTH);
}

// The dark wall of a steel grid in the north, with lit boards over it: one picture cut in three, along the three walls. In front of
// the picture stand the steel members of the grid.
function grid(t, D) {
  const { line, foot } = PARTS.grid, pieces = [[0, 2.3, SEG[0].long], [1, 0, SEG[1].long], [2, 0, 3.36]], total = pieces.reduce((s, [, a, c]) => s + c - a, 0);
  clad(t, line, INSIDE, D + foot, [{ to: D + TOP, color: 0x2a2d31, kind: KIND.paint, night: 0.3 }, { to: D + TOP + 0.3, ...CAP }]);
  let gone = 0;
  for (const [i, s0, s1] of pieces) {
    const share = [1 - (gone + s1 - s0) / total, 0, 1 - gone / total, 1];
    gone += s1 - s0;
    hang(t, SEG[i], 'sw_grid', s0, s1, D + foot, D + TOP, 0.5, share);
  }
  if (t.plain) return;
  // The members: 0.3 m wide, 0.35 m out of the picture, along every border between the windows, except inside a board.
  const { b } = t, { cols, rows } = GRID, y0 = D + foot, y1 = D + TOP, step = total / cols, high = (y1 - y0) / rows;
  // The strip is counted from the north, the picture from the south: window c of the strip is window cols - 1 - c of the picture.
  const board = (c, p) => (c < 0 || p < 0 || c >= cols || p >= rows ? -1 : GRID_BOARDS.findIndex(([c0, r0, c1, r1]) => cols - 1 - c >= c0 && cols - 1 - c < c1 && p >= r0 && p < r1));
  const inside = (a, c) => a >= 0 && a === c;
  // The part of the strip from a to c metres, on each wall: fn(wall, from, to).
  const cut = (a, c, fn) => {
    let at = 0;
    for (const [i, s0, s1] of pieces) {
      const lo = Math.max(a, at), hi = Math.min(c, at + s1 - s0);
      if (hi > lo + 0.01) fn(SEG[i], s0 + lo - at, s0 + hi - at);
      at += s1 - s0;
    }
  };
  b.use(0x121417, KIND.steel, { night: 0.2 });
  for (let q = 0; q <= rows; q++) {
    const y = y1 - q * high, lo = Math.max(y0, y - 0.15), hi = Math.min(y1, y + 0.15);
    for (let c = 0, from = -1; c <= cols; c++) {
      const free = c < cols && !inside(board(c, q - 1), board(c, q));
      if (free && from < 0) from = c;
      if (!free && from >= 0) { cut(from * step, c * step, (w, a, e) => slab(b, w, a, e, lo, hi, 0.5, 0.85, false)); from = -1; }
    }
  }
  for (let k = 0; k <= cols; k++) {
    for (let p = 0, from = -1; p <= rows; p++) {
      const free = p < rows && !inside(board(k - 1, p), board(k, p));
      if (free && from < 0) from = p;
      if (!free && from >= 0) { cut(k * step - 0.15, k * step + 0.15, (w, a, e) => slab(b, w, a, e, y1 - p * high, y1 - from * high, 0.5, 0.85)); from = -1; }
    }
  }
}

// Plates of gold with holes on wall i from s0 to s1, from y0 to y1: pieces of the same picture, 4.88 m wide.
function goldWall(t, i, s0, s1, y0, y1) {
  const columns = Math.max(1, Math.round((s1 - s0) / 4.88)), rows = Math.max(1, Math.round((y1 - y0) / 4.88)), wide = (s1 - s0) / columns, share = Math.min(1, wide / 4.88);
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows; r++) {
      hang(t, SEG[i], 'sw_gold', s0 + c * wide, s0 + (c + 1) * wide, y0 + ((y1 - y0) * r) / rows, y0 + ((y1 - y0) * (r + 1)) / rows, 0.5, [0, 0, share, 1], (c + r) % 2 === 1);
    }
  }
}

// The big screen on the gold wall, in a black frame.
function screen(t, D) {
  const w = SEG[4], s0 = 9.6, s1 = 24.6, y0 = D + 14.2, y1 = D + 24.2;
  t.b.use(0x101214, KIND.paint, { night: 0.2 });
  frame(t.b, w, s0 - 0.45, s1 + 0.45, y0 - 0.45, y1 + 0.45, 0.45, 0.45, 1.1);
  hang(t, w, 'sw_screen', s0, s1, y0, y1, 0.58);
}

// The triangles of Jumpa: two rows of big triangles in four colours. They go on behind the orange portal and its dark glass.
function triangles(t, D) {
  const { b } = t, y0 = D + 12, y1 = D + TOP, rows = 2;
  const colours = [[0xe6b33c, 0xe8803a], [0xececec, 0xb8c2ce]];
  const wall = (i, s0, s1, columns) => {
    const w = SEG[i], c = (s1 - s0) / columns, p = (s, y) => w.at(s, y, 0.5);
    for (let r = 0; r < rows; r++) {
      const ya = y0 + ((y1 - y0) * r) / rows, yb = y0 + ((y1 - y0) * (r + 1)) / rows;
      const up = (j) => { b.use(colours[0][(j + r) % 2], KIND.paint, { night: 0.4, lit: 0.03 }); flat(b, [p(s0 + j * c, ya), p(s0 + (j + 1) * c, ya), p(s0 + (j + 0.5) * c, yb)], w.out); };
      const down = (j) => {
        const a = Math.max(0, j - 0.5), e = Math.min(columns, j + 0.5);
        b.use(colours[1][(j + r) % 2], KIND.paint, { night: 0.4, lit: 0.03 });
        flat(b, j === 0 ? [p(s0, ya), p(s0 + e * c, yb), p(s0, yb)] : j === columns ? [p(s1, ya), p(s1, yb), p(s0 + a * c, yb)] : [p(s0 + a * c, yb), p(s0 + e * c, yb), p(s0 + j * c, ya)], w.out);
      };
      for (let j = 0; j < columns; j++) up(j);
      for (let j = 0; j <= columns; j++) down(j);
    }
  };
  clad(t, PARTS.triangles.line, INSIDE, y0, [{ to: y1, color: 0xece9e0, kind: KIND.paint, night: 0.4 }, { to: y1 + 0.3, ...CAP }]);
  wall(5, 0, SEG[5].long, 2);
  wall(6, 0, SEG[6].long, 6);
  // The name over them, on a white band.
  hang(t, SEG[6], 'sw_jumpa', 5.5, 27.5, D + 16.9, D + 19.9, 0.56);
}

// The orange portal: a thick square frame with dark glass in it, a thin ledge of glass below, and small lamps.
function portal(t, g0) {
  const { b, g } = t, w = SEG[5], s0 = 0.2, s1 = w.long - 0.2, y0 = g0 + 6.8, y1 = g0 + 17.3;
  b.use(0x1b262c, KIND.glass, { night: 0.15 });
  flat(b, [w.at(s0 + 1.1, y0 + 1.1, 0.7), w.at(s1 - 1.1, y0 + 1.1, 0.7), w.at(s1 - 1.1, y1 - 1.1, 0.7), w.at(s0 + 1.1, y1 - 1.1, 0.7)], w.out);
  b.use(0xe59a4c, KIND.paint, { night: 0.5, lit: 0.05 });
  frame(b, w, s0, s1, y0, y1, 1.1, 0.12, 1.5);
  if (!t.plain) {
    // Thin dark bars in the glass: one upright and one across.
    const mid = (s0 + s1) / 2, ya = y0 + 1.1, yb = y1 - 1.1, cross = mix(ya, yb, 0.4);
    b.use(0x20272b, KIND.steel, { night: 0.2 });
    slab(b, w, mid - 0.07, mid + 0.07, ya, yb, 0.7, 0.92);
    slab(b, w, s0 + 1.1, mid - 0.07, cross - 0.07, cross + 0.07, 0.7, 0.92, false);
    slab(b, w, mid + 0.07, s1 - 1.1, cross - 0.07, cross + 0.07, 0.7, 0.92, false);
  }
  g.use(0xb8d8d0, KIND.glass, { glow: 0.08 });
  flat(g, [w.at(s0 - 0.5, y0 - 0.12, 0.12), w.at(s1 + 0.5, y0 - 0.12, 0.12), w.at(s1 + 0.5, y0 - 0.12, 2.1), w.at(s0 - 0.5, y0 - 0.12, 2.1)], UP);
  b.use(LAMP, 0, { glow: 1 });
  const lamps = t.plain ? 3 : 8;
  for (let i = 0; i < lamps; i++) {
    const s = mix(s0 + 0.4, s1 - 0.4, (i + 0.5) / lamps);
    flat(b, [w.at(s - 0.07, y0 - 0.1, 1.9), w.at(s + 0.07, y0 - 0.1, 1.9), w.at(s + 0.07, y0 - 0.1, 2.05), w.at(s - 0.07, y0 - 0.1, 2.05)], DOWN);
  }
}

// The main entrance at the foot of the tower: a white-grey portal with a ceiling of brown and orange, seven dark steps and a white
// wall with the name inside. Over it stands the pale green tower; at night it is a box of white light.
function entrance(t, D, gr) {
  const { b, plain } = t, w = SEG[3], long = w.long, g3 = gr(3, long / 2), deep = 4.3, sA = 0.9, sB = long - 0.9, pier = 1.5, lintel = g3 + 7.6, soffit = g3 + 6.2;
  const p = (s, y, o) => w.at(s, y, o);
  b.use(0xe3e4e0, KIND.panel, { night: 0.5, lit: 0.05 });
  slab(b, w, sA, sA + pier, g3 - 0.6, lintel, 0.12, deep);
  slab(b, w, sB - pier, sB, g3 - 0.6, lintel, 0.12, deep);
  slab(b, w, sA + pier, sB - pier, soffit, lintel, 0.12, deep, false);
  // The ceiling, and the wall inside.
  t.signs.add([p(sB - pier, soffit - 0.03, 0.2), p(sA + pier, soffit - 0.03, 0.2), p(sA + pier, soffit - 0.03, deep - 0.05), p(sB - pier, soffit - 0.03, deep - 0.05)].map((q) => t.move(...q)), t.part('sw_soffit'));
  // Steps: seven, each 0.17 high and 0.33 deep, rising to the wall. The ground before them is the street.
  const g0 = (gr(3, sA + pier, deep) + gr(3, long / 2, deep) + gr(3, sB - pier, deep)) / 3, rise = 0.17, tread = 0.33, a = sA + pier, c = sB - pier;
  b.use(0x2d2e31, KIND.tile, { night: 0.4 });
  for (let k = 0; k < 7; k++) {
    const o1 = deep - 0.3 - k * tread, o0 = o1 - tread, top = g0 + rise * (k + 1);
    flat(b, [p(a, top, o0), p(c, top, o0), p(c, top, o1), p(a, top, o1)], UP);
    flat(b, [p(a, k ? top - rise : g0 - 0.4, o1), p(c, k ? top - rise : g0 - 0.4, o1), p(c, top, o1), p(a, top, o1)], w.out);
  }
  const floor = g0 + rise * 7, oTop = deep - 0.3 - 7 * tread;
  flat(b, [p(a, floor, 0.12), p(c, floor, 0.12), p(c, floor, oTop), p(a, floor, oTop)], UP);
  hang(t, w, 'sw_hall', a, c, floor, soffit, 0.3);
  b.use(0xe3e4e0, KIND.panel, { night: 0.5, lit: 0.05 });
  for (const s of [a, c]) flat(b, [p(s, floor, 0.12), p(s, floor, 0.3), p(s, soffit, 0.3), p(s, soffit, 0.12)], s === a ? w.along : back(w.along));
  // Walls to bump into.
  const [x0, , z0] = p(sA, 0, deep), [x1, , z1] = p(sB, 0, deep), [x2, , z2] = p(sA, 0, 0.12), [x3, , z3] = p(sB, 0, 0.12);
  t.wall(x0, z0, x1, z1, g0 - 1, g0 + 3);
  t.wall(x0, z0, x2, z2, g0 - 1, g0 + 3);
  t.wall(x1, z1, x3, z3, g0 - 1, g0 + 3);

  // The tower stands a little forward of the wall, 13 m wide, with three pictures one above the other.
  const s0 = (long - 13) / 2, s1 = s0 + 13, top = D + TOP;
  hang(t, w, 'sw_towerC', s0, s1, lintel, g3 + 14.6, 1.0);
  hang(t, w, 'sw_towerB', s0, s1, g3 + 14.6, g3 + 20.8, 1.0);
  hang(t, w, 'sw_towerA', s0, s1, g3 + 20.8, top, 1.0);
  if (!plain) {
    // Slim bars of pale metal between the panes, every 1.3 m, on the lower and the upper picture; the middle one has the name.
    b.use(0xaec3b6, KIND.steel, { night: 0.9, lit: 0.1 });
    for (let i = 1; i < 10; i++) {
      const s = s0 + (13 * i) / 10;
      slab(b, w, s - 0.05, s + 0.05, lintel, g3 + 14.6, 1.0, 1.14);
      slab(b, w, s - 0.05, s + 0.05, g3 + 20.8, top, 1.0, 1.14);
    }
  }
  b.use(0xc5dccd, KIND.paint, { night: 0.9, lit: 0.1 });
  for (const [s, dir] of [[s0, back(w.along)], [s1, w.along]]) flat(b, [p(s, lintel, 0.45), p(s, lintel, 1.0), p(s, top, 1.0), p(s, top, 0.45)], dir);
  flat(b, [p(s0, top, 0.45), p(s1, top, 0.45), p(s1, top, 1.0), p(s0, top, 1.0)], UP);
  b.use(0x9fa3a6, KIND.paint, { night: 0.3 });
  flat(b, [p(0, top, 0.45), p(long, top, 0.45), p(long, top + 0.3, 0.45), p(0, top + 0.3, 0.45)], w.out);
  // Gold on both sides of the tower, as on the wall beside it.
  clad(t, [pt(3, 0), pt(3, s0)], INSIDE, lintel, [{ to: top, color: 0xddae3a, kind: KIND.gold, night: 0.4, lit: 0.05 }]);
  clad(t, [pt(3, s1), pt(3, long)], INSIDE, lintel, [{ to: top, color: 0xddae3a, kind: KIND.gold, night: 0.4, lit: 0.05 }]);
  goldWall(t, 3, 0, s0, lintel, top);
  goldWall(t, 3, s1, long, lintel, top);
}

// ---------- the covered way ----------

// Its two runs, from the north: the corners, and how far the roof reaches from the wall at each corner. The porch of the main entrance
// stands between them.
const NORTH = { points: [pt(0, 3.6), SUNGEI[1], SUNGEI[2], SUNGEI[3]], R: [9.4, 9.4, 9.0, 8.6] };
const SOUTH = { points: SUNGEI.slice(4), R: [8.0, 7.6, 7.0, 6.4] };
const GLASS = 3.4, CEILING = 4.4, INNER = 0.12;

// The shape of one run. P(i, o, h) is corner i, moved o metres out and h metres above the street there: the roof follows the street downhill.
function shape(t, { points, R }) {
  const { walls, mitre } = track(points), n = walls.length;
  const gv = Array.from({ length: n + 1 }, (_, i) => { const [x, z] = mitre(i, 2); return t.ground(x, z); });
  return { walls, mitre, n, R, gv, column: (i) => R[i] - GLASS, P: (i, o, h) => { const [x, z] = mitre(i, o); return [x, gv[i] + h, z]; } };
}

// A roof of dark ribbed metal that rises to the wall, a strip of glass at the road, columns clad in white on a foot of grey stone.
function walkway(t, run) {
  const { b, g, plain } = t, { walls, mitre, n, R, gv, column, P } = shape(t, run);
  for (let k = 0; k < n; k++) {
    const w = walls[k], long = w.long;
    b.use(0x4b5056, KIND.ribs, { night: 0.25 });
    flat(b, [P(k, INNER, 6.6), P(k + 1, INNER, 6.6), P(k + 1, column(k + 1), 5.1), P(k, column(k), 5.1)], UP, [[0, INNER], [long, INNER], [long, column(k + 1)], [0, column(k)]]);
    b.use(0xe9eae6, KIND.paint, { night: 0.5, lit: 0.16 });
    flat(b, [P(k, INNER, CEILING), P(k + 1, INNER, CEILING), P(k + 1, column(k + 1), CEILING), P(k, column(k), CEILING)], DOWN);
    b.use(0x9ea3a6, KIND.paint, { night: 0.4 });
    flat(b, [P(k, column(k), CEILING), P(k + 1, column(k + 1), CEILING), P(k + 1, column(k + 1), 5.15), P(k, column(k), 5.15)], w.out);
    g.use(0xa8cbc2, KIND.glass, { glow: 0.06 });
    flat(g, [P(k, column(k), 5.1), P(k + 1, column(k + 1), 5.1), P(k + 1, R[k + 1], 4.7), P(k, R[k], 4.7)], UP);
    b.use(0x9ea3a6, KIND.paint, { night: 0.4 });
    const rim = [P(k, R[k], 4.2), P(k + 1, R[k + 1], 4.2), P(k + 1, R[k + 1], 4.8), P(k, R[k], 4.8)];
    flat(b, rim, w.out);
    flat(b, rim, back(w.out));
    // A curtain of small lamps hangs from the edge, one every 0.8 m.
    if (!plain) {
      const count = Math.max(1, Math.round(long / 0.8)), a = w.along.map((v) => v * 0.07), na = a.map((v) => -v);
      b.use(LAMP, 0, { glow: 0.8 });
      for (let j = 0; j < count; j++) {
        const c = lerp3(P(k, R[k] + 0.03, 4.08), P(k + 1, R[k + 1] + 0.03, 4.08), (j + 0.5) / count), lamp = [add(add(c, na), [0, -0.07, 0]), add(add(c, a), [0, -0.07, 0]), add(add(c, a), [0, 0.07, 0]), add(add(c, na), [0, 0.07, 0])];
        flat(b, lamp, w.out);
        flat(b, lamp, back(w.out));
      }
    }
    // The floor: tiles of cream, laid on the ground, and on each side a band of fine pebbles.
    const pieces = plain ? 1 : Math.max(1, Math.round(long / 8));
    const at = (f, o, lift) => {
      const [x0, z0] = mitre(k, mix(INNER, R[k], o)), [x1, z1] = mitre(k + 1, mix(INNER, R[k + 1], o)), x = mix(x0, x1, f), z = mix(z0, z1, f);
      return [x, t.ground(x, z) + lift, z];
    };
    for (let j = 0; j < pieces; j++) {
      const a = j / pieces, c = (j + 1) / pieces, strip = (o0, o1, lift) => flat(b, [at(a, o0, lift), at(c, o0, lift), at(c, o1, lift), at(a, o1, lift)], UP, [[long * a, o0 * 8], [long * c, o0 * 8], [long * c, o1 * 8], [long * a, o1 * 8]]);
      b.use(0xe3d9c3, KIND.tile, { night: 0.5 });
      strip(0, 1, 0.045);
      if (!plain) {
        b.use(0xa8a297, KIND.bumps, { night: 0.5 });
        strip(0, 0.05, 0.052);
        strip(0.95, 1, 0.052);
      }
    }
  }
  b.use(0x9ea3a6, KIND.paint, { night: 0.4 });
  for (const [i, dir] of [[0, back(walls[0].along)], [n, walls[n - 1].along]]) flat(b, [P(i, INNER, CEILING), P(i, column(i), CEILING), P(i, column(i), 5.1), P(i, INNER, 6.6)], dir);
  // The columns, about every 8 m.
  for (let k = 0; k < n; k++) {
    const w = walls[k], count = Math.floor(w.long / 6);
    for (let j = 0; j < count; j++) {
      const s = ((j + 0.5) * w.long) / count, [px, , pz] = w.at(s, 0, mix(column(k), column(k + 1), s / w.long)), ground = t.ground(px, pz), top = mix(gv[k], gv[k + 1], s / w.long) + CEILING;
      standing(t, px, ground, pz, Math.atan2(w.out[2], w.out[0]), (q) => {
        q.b.use(0xf1f1ef, KIND.panel, { night: 0.5, lit: 0.06 }).box(-0.28, 0.28, 0.5, top - ground, -0.28, 0.28, 'xXzZ');
        q.b.use(0x8c8f8f, KIND.stone, { night: 0.5 }).box(-0.38, 0.38, -0.2, 0.55, -0.38, 0.38, plain ? 'xXzZ' : 'xXzZY');
        q.wall(-0.3, 0, 0.3, 0, -0.5, 4.4);
        q.wall(0, -0.3, 0, 0.3, -0.5, 4.4);
      });
    }
  }
}

// ---------- seen from close ----------
// Built when somebody is near: rafters under the glass, the steel posts of the entrance and the planted bed.

const add = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]], sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], lerp3 = (p, q, f) => [mix(p[0], q[0], f), mix(p[1], q[1], f), mix(p[2], q[2], f)];

// Steel rafters under the strip of glass, one about every 2.2 m: 0.1 m wide and 0.14 m deep.
function rafters(t, run) {
  const { b } = t, { walls, n, R, column, P } = shape(t, run), half = 0.05, drop = [0, -0.14, 0];
  b.use(0x575d63, KIND.steel, { night: 0.3 });
  for (let k = 0; k < n; k++) {
    const w = walls[k], count = Math.max(1, Math.round(w.long / 2.2)), a = w.along.map((v) => v * half), na = a.map((v) => -v);
    for (let j = 0; j < count; j++) {
      const f = (j + 0.5) / count, top = lerp3(P(k, column(k), 5.1), P(k + 1, column(k + 1), 5.1), f), end = lerp3(P(k, R[k], 4.7), P(k + 1, R[k + 1], 4.7), f);
      const [t0, e0] = [add(top, drop), add(end, drop)];
      flat(b, [add(t0, na), add(t0, a), add(e0, a), add(e0, na)], DOWN);
      flat(b, [add(t0, a), add(top, a), add(end, a), add(e0, a)], w.along);
      flat(b, [add(t0, na), add(top, na), add(end, na), add(e0, na)], back(w.along));
    }
  }
}

// Seven steel posts, 0.9 m high, in a row before the main entrance.
function posts(t) {
  const { b } = t, w = SEG[3], from = 1.6, to = w.long - 1.6, count = 7;
  b.use(0x9aa1a6, KIND.steel, { night: 0.4 });
  for (let i = 0; i < count; i++) {
    const [x, , z] = w.at(mix(from, to, i / (count - 1)), 0, 5.4), y = t.ground(x, z);
    b.tube([x, y, z], [x, y + 0.9, z], 0.055, 0.055, 6);
  }
}

// Joins rings of points (from the foot up, all with the same number of points) into a round lump, with a flat top if cap is true.
// Every piece looks away from the middle x, y, z.
function lump(b, [x, y, z], rings, cap = true) {
  const away = (pts) => [0, 1, 2].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length - [x, y, z][k]);
  for (let r = 1; r < rings.length; r++) {
    const n = rings[r].length;
    for (let i = 0; i < n; i++) {
      const q = [rings[r - 1][i], rings[r - 1][(i + 1) % n], rings[r][(i + 1) % n], rings[r][i]];
      flat(b, q, away(q));
    }
  }
  if (cap) flat(b, rings[rings.length - 1], UP);
}

// A round shrub, r metres wide and h high: a barrel with a domed top, in a darker and a lighter green or in red.
function shrub(t, x, y, z, r, h, turn, i) {
  const { b } = t, corners = t.plain ? 6 : 8, ring = (k, scale, up) => Array.from({ length: corners }, (_, j) => {
    const q = turn + (j / corners) * Math.PI * 2, e = r * scale * (1 + 0.09 * Math.sin(j * 2.3 + k + i));
    return [x + Math.cos(q) * e, y + up, z + Math.sin(q) * e];
  });
  const foot = ring(0, 1, 0), belly = ring(1, 1.05, h * 0.55), crown = ring(2, 0.62, h);
  b.use([0x2a5221, 0x244a1d, 0x2f5c25][i % 3], KIND.cloth, { night: 0.5 });
  lump(b, [x, y + h * 0.4, z], [foot, belly], false);
  // Some are red with flowers on the top.
  if (!t.plain && i % 3 === 0) b.use(0xc9262d, KIND.cloth, { night: 0.6, lit: 0.04 });
  else b.use([0x3f7a2e, 0x4a8434, 0x37702a][i % 3], KIND.cloth, { night: 0.5 });
  lump(b, [x, y + h * 0.4, z], [belly, crown]);
}

// A rock of a few pieces, r metres wide: five corners round the foot, a ring in the middle and a top that is not in the middle.
function rock(b, x, y, z, r, seed) {
  const jig = (i, k) => 0.78 + 0.44 * Math.abs(Math.sin(seed * 12.9898 + i * 78.233 + k * 37.719)), ring = (up, scale, turn) => Array.from({ length: 5 }, (_, i) => {
    const q = ((i + turn) / 5) * Math.PI * 2, e = r * scale * jig(i, up * 10);
    return [x + Math.cos(q) * e, y + up * r * jig(i, 9), z + Math.sin(q) * e];
  });
  const foot = ring(-0.1, 1, 0), mid = ring(0.6, 0.85, 0.3), top = [x + r * 0.12, y + r * 1.05, z - r * 0.1];
  const centre = [x, y + r * 0.4, z], away = (pts) => [0, 1, 2].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length - centre[k]);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5, q = [foot[i], foot[j], mid[j], mid[i]], c = [mid[i], mid[j], top];
    flat(b, q, away(q));
    flat(b, c, away(c));
  }
}

// A palm: a leaning trunk and fronds that hang over like a fountain.
function palm(t, x, z, high, turn) {
  const { b, plain } = t, y = t.ground(x, z), top = [x + 0.3 * Math.cos(turn), y + high, z + 0.3 * Math.sin(turn)];
  b.use(0x80705a, KIND.bumps, { night: 0.4 }).tube([x, y, z], top, 0.15, 0.1, plain ? 4 : 6, false);
  const fronds = plain ? 4 : 9;
  for (let i = 0; i < fronds; i++) {
    const q = turn + ((i + (i % 2) * 0.35) / fronds) * Math.PI * 2, d = [Math.cos(q), 0, Math.sin(q)], len = 2.3 + (i % 3) * 0.25, w = [-d[2] * 0.17, 0, d[0] * 0.17];
    const tip = add(top, [d[0] * len, -1.0 - (i % 2) * 0.3, d[2] * len]), mid = add(top, [d[0] * len * 0.5, 0.35, d[2] * len * 0.5]);
    b.use(i % 2 ? 0x2f6d2c : 0x3b7b30, KIND.cloth, { night: 0.5 });
    flat(b, [top, add(mid, w), tip, sub(mid, w)], UP);
    flat(b, [top, add(mid, w), tip, sub(mid, w)], DOWN);
  }
}

// The planted bed before the north part of the covered way, 2 m wide, in a low border of grey stone: shrubs, red flowers, three palms
// and some big grey rocks. It begins and ends 1 m from the roof, and leaves 2 m to the road.
function* bed(t) {
  const { b, plain } = t, { walls, mitre } = track([SUNGEI[1], SUNGEI[2], pt(2, 7)]), n = walls.length, IN = [10.8, 10.2, 10.0], OUT = [13.0, 12.0, 11.8];
  const ends = (i) => { const [x0, z0] = mitre(i, IN[i]), [x1, z1] = mitre(i, OUT[i]); return [[x0, z0], [x1, z1]]; };
  const corner = (i, f) => { const [[x0, z0], [x1, z1]] = ends(i); return [mix(x0, x1, f), mix(z0, z1, f)]; };
  const gy = Array.from({ length: n + 1 }, (_, i) => t.ground(...corner(i, 0.5)));
  const point = (k, s, f, lift) => { const [ax, az] = corner(k, f), [bx, bz] = corner(k + 1, f), x = mix(ax, bx, s), z = mix(az, bz, s); return [x, mix(gy[k], gy[k + 1], s) + lift, z]; };
  const border = 0.22, top = 0.42, soil = 0.3;
  // Stone border: the top and two sides of each of the long pieces, and a cap at each end.
  b.use(0xa7a9a5, KIND.stone, { night: 0.5 });
  for (let k = 0; k < n; k++) {
    for (const [f0, f1, out] of [[0, border / 2.2, -1], [1 - border / 2.2, 1, 1]]) {
      flat(b, [point(k, 0, f0, top), point(k, 1, f0, top), point(k, 1, f1, top), point(k, 0, f1, top)], UP);
      flat(b, [point(k, 0, out < 0 ? f0 : f1, -0.05), point(k, 1, out < 0 ? f0 : f1, -0.05), point(k, 1, out < 0 ? f0 : f1, top), point(k, 0, out < 0 ? f0 : f1, top)], walls[k].out.map((v) => v * out));
      flat(b, [point(k, 0, out < 0 ? f1 : f0, -0.05), point(k, 1, out < 0 ? f1 : f0, -0.05), point(k, 1, out < 0 ? f1 : f0, top), point(k, 0, out < 0 ? f1 : f0, top)], walls[k].out.map((v) => v * -out));
    }
  }
  for (const [k, s, dir] of [[0, 0, back(walls[0].along)], [n - 1, 1, walls[n - 1].along]]) {
    flat(b, [point(k, s, 0, top), point(k, s, 1, top), point(k, s, 1, -0.05), point(k, s, 0, -0.05)], dir);
    flat(b, [point(k, s, 0, top), point(k, s, 1, top), point(k, s, 1, top - 0.01), point(k, s, 0, top - 0.01)], UP);
  }
  // The soil, with dark leaves over it.
  b.use(0x34462a, KIND.cloth, { night: 0.5 });
  for (let k = 0; k < n; k++) flat(b, [point(k, 0, 0.1, soil), point(k, 1, 0.1, soil), point(k, 1, 0.9, soil), point(k, 0, 0.9, soil)], UP);
  // Nobody walks through it.
  for (const f of [0, 1]) for (let k = 0; k < n; k++) t.wall(...point(k, 0, f, 0).filter((_, i) => i !== 1), ...point(k, 1, f, 0).filter((_, i) => i !== 1), gy[k] - 1, gy[k] + 1.1);
  for (const [k, s] of [[0, 0], [n - 1, 1]]) t.wall(...point(k, s, 0, 0).filter((_, i) => i !== 1), ...point(k, s, 1, 0).filter((_, i) => i !== 1), gy[k] - 1, gy[k] + 1.1);
  yield;

  // Shrubs, some with red flowers: [wall, along, across, wide]. The places are chosen by hand: bigger ones at the back, small ones at the road.
  const shrubs = plain ? [[0, 0.2, 0.4, 1.0], [0, 0.65, 0.65, 1.1], [1, 0.3, 0.4, 1.2], [1, 0.8, 0.55, 1.0]] : [
    [0, 0.08, 0.3, 0.55], [0, 0.2, 0.72, 0.4], [0, 0.4, 0.3, 0.65], [0, 0.52, 0.76, 0.42], [0, 0.72, 0.3, 0.6], [0, 0.9, 0.7, 0.45],
    [1, 0.1, 0.3, 0.6], [1, 0.26, 0.74, 0.42], [1, 0.46, 0.3, 0.55], [1, 0.62, 0.74, 0.4], [1, 0.8, 0.3, 0.62], [1, 0.94, 0.7, 0.45],
  ];
  for (const [i, [k, s, f, r]] of shrubs.entries()) {
    const [x, y, z] = point(k, s, f, soil - 0.05);
    shrub(t, x, y, z, plain ? r * 0.55 : r, plain ? 0.9 : 0.6 + ((i * 7) % 5) * 0.08, i * 0.7, i);
  }
  yield;

  // Three palms and the rocks, between the shrubs and the road.
  for (const [k, s, f, high, turn] of [[0, 0.3, 0.52, 5.2, 0.4], [0, 0.86, 0.5, 4.6, 2.1], [1, 0.55, 0.5, 5.6, 4.0]]) {
    const [x, , z] = point(k, s, f, 0);
    palm(t, x, z, high, turn);
  }
  if (!plain) {
    for (const [k, s, f, r, seed] of [[0, 0.5, 0.88, 0.55, 1], [0, 0.04, 0.85, 0.45, 2], [1, 0.14, 0.9, 0.6, 3], [1, 0.38, 0.88, 0.5, 4], [1, 0.9, 0.9, 0.45, 5]]) {
      const [x, y, z] = point(k, s, f, soil - 0.05);
      b.use(0x8f9290, KIND.stone, { night: 0.5 });
      rock(b, x, y, z, r, seed);
    }
  }
}

export function* sungeiNear(t) {
  if (!t.plain) {
    rafters(t, NORTH);
    rafters(t, SOUTH);
    yield;
    posts(t);
  }
  yield* bed(t);
}
