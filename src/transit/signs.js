// The text in stations: name boards, platform signs, exits, posters and the "next train" display.

import * as THREE from 'three';
import { clamp, time } from '../core/math.js';
import { brushFor } from '../world/canvas.js';
import { tune } from '../world/shade.js';
import { fixed } from '../world/shortway.js';
import { squared, watch } from '../world/squares.js';
import { ROW, platformNo } from './passage.js';

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const BOARD = '#15181d';

// glow: how much they shine by day too, as boards below ground do. aGone: how much of a board is left out, see Hanging. cut: dots of the picture that are
// clearer than this are left out: letters on a wall without a board behind them. A board with aGone = -1 has no lamp of its own: leaves, the front of an air-con box.
export function signMaterial(map, glow = 0, cut = 0) {
  const material = tune(new THREE.MeshLambertMaterial({ map }), 'sign', {
    uniforms: { uShine: { value: glow }, uCut: { value: cut } }, top: 'uniform float uShine, uCut; varying float vGone;',
    vertexTop: 'attribute float aGone; varying float vGone;', vertex: 'vGone = aGone;',
    color: 'if (diffuseColor.a < uCut || vGone > 0.0 && vGone > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;',
    light: 'totalEmissiveRadiance += diffuseColor.rgb * (vGone < -0.5 ? 0.12 + 0.12 * uNight : max(uShine, 0.22 + 0.62 * uNight));',
  });
  material.kin = `sign ${glow} ${cut}`; // they differ only in their picture, see shortway.js
  return material;
}

export const texture = (canvas) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export const inkOn = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150 ? '#101114' : '#ffffff';
};

function fit(g, text, max, size, weight = 600) {
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 2) > 12);
}

const round = (g, x, y, w, h, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, h * 0.24);
  g.fill();
};

const pill = (g, x, y, w, h, color, text, size) => {
  round(g, x, y, w, h, color);
  g.fillStyle = inkOn(color);
  fit(g, text, w - 16, size, 700);
  g.textAlign = 'center';
  g.fillText(text, x + w / 2, y + h / 2 + 2);
  g.textAlign = 'left';
};

// A smaller second line on the name boards of a station, by its code: the sponsor of the LRT station of KL Sentral. The place is still
// called KL Sentral, everywhere (the owner, 27 December 2026).
export const SPONSORS = { KJ15: 'sponsored by redONE' };

// One picture per station, cut into named pieces: [x0, y0, x1, y1] from 0 to 1.
export const PART = {
  name: [0, 0, 1, 0.2], dir0: [0, 0.2, 1, 0.4], dir1: [0, 0.4, 1, 0.6], front: [0, 0.6, 1, 0.8],
  exit0: [0, 0.8, 0.25, 1], exit1: [0.25, 0.8, 0.5, 1], exit2: [0.5, 0.8, 0.75, 1], exit3: [0.75, 0.8, 1, 1],
};

// back, ink, soft: the colours of the boards, their words and the small words; exit: those of the exit boards, see
// src/stations/README.md. words: what the file writes on the boards that say where the trains go, by the end of the line that the train
// goes to: { Kajang: { to: 'Kajang', small: 'via Bukit Bintang' } }. The number of the platform stays that of the guide.
export function stationSigns(st, lines, { back = BOARD, ink = '#fff', soft = '#b9c0c8', words = {}, exit: { back: exitBack = '#f2c417', ink: exitInk = '#15181d' } = {} } = {}) {
  const W = 1024, H = 640, R = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.textBaseline = 'middle';
  g.fillStyle = back;
  g.fillRect(0, 0, W, H);
  const codes = Object.entries(st.codes);
  const colorOf = (id) => lines.find((l) => l.id === id)?.color ?? '#888';

  // Name board
  codes.forEach(([id], i) => {
    g.fillStyle = colorOf(id);
    g.fillRect((W / codes.length) * i, R - 12, W / codes.length, 12);
  });
  let x = 26;
  for (const [id, code] of codes) {
    pill(g, x, 28, 150, 62, colorOf(id), code, 44);
    x += 166;
  }
  g.fillStyle = ink;
  const sponsor = codes.map(([, code]) => SPONSORS[code]).find(Boolean);
  fit(g, st.name, W - x - 30, sponsor ? 62 : 76);
  g.fillText(st.name, x + 6, sponsor ? 46 : 60);
  if (sponsor) {
    fit(g, sponsor, W - x - 30, 30, 500);
    g.fillText(sponsor, x + 8, 96);
  }

  // Which train stops at this side
  for (const d of [0, 1]) {
    const y = R * (1 + d);
    const stops = st.stops.filter((s) => s.d === d);
    const ends = [...new Set(stops.map((s) => lines[s.l].ends[d]))];
    g.fillStyle = stops.length ? lines[stops[0].l].color : '#444';
    g.fillRect(0, y, 18, R);
    g.fillStyle = ink;
    g.beginPath();
    g.arc(86, y + 64, 40, 0, 7);
    g.fill();
    g.fillStyle = back;
    g.textAlign = 'center';
    g.font = `700 56px ${FONT}`;
    g.fillText(String(platformNo(st, d)), 86, y + 67);
    g.textAlign = 'left';
    g.fillStyle = soft;
    g.font = `400 26px ${FONT}`;
    const said = ends.map((end) => words[end]).find(Boolean) ?? {}, to = said.to ?? ends.join('  /  ');
    g.fillText(said.small ?? 'Trains to  ·  Tren ke', 156, y + 32);
    g.fillStyle = ink;
    fit(g, to, W - 190, 58);
    g.fillText(to, 154, y + 82);
  }

  // Above the street, with the numbers of all lines that stop here at its end
  const type = [...new Set(st.stops.map((s) => lines[s.l].type))];
  const color = colorOf(codes[0][0]);
  g.fillStyle = color;
  g.fillRect(0, R * 3, W, R);
  g.fillStyle = inkOn(color);
  g.font = `800 66px ${FONT}`;
  const kind = type.join(' ');
  g.fillText(kind, 30, R * 3 + 66);
  const kw = g.measureText(kind).width + 60;
  g.globalAlpha = 0.5;
  g.fillRect(kw, R * 3 + 28, 4, R - 56);
  g.globalAlpha = 1;
  let end = W - 24;
  for (const [id, code] of [...codes].reverse()) {
    end -= 142;
    round(g, end - 5, R * 3 + 27, 152, 74, '#ffffff');
    pill(g, end, R * 3 + 32, 142, 64, colorOf(id), code, 44);
    end -= 20;
  }
  g.fillStyle = inkOn(color);
  fit(g, st.name, end - kw - 50, sponsor ? 58 : 66);
  g.fillText(st.name, kw + 30, R * 3 + (sponsor ? 49 : 66));
  if (sponsor) {
    fit(g, sponsor, end - kw - 50, 30, 500);
    g.fillText(sponsor, kw + 32, R * 3 + 103);
  }

  st.exits.slice(0, 4).forEach((e, i) => {
    const ex = i * 256, y = R * 4;
    g.fillStyle = exitBack;
    g.fillRect(ex, y, 256, R);
    g.fillStyle = exitInk;
    g.fillRect(ex + 18, y + 18, 92, 92);
    g.fillStyle = exitBack;
    g.textAlign = 'center';
    g.font = `800 74px ${FONT}`;
    g.fillText(e.name, ex + 64, y + 68);
    g.textAlign = 'left';
    g.fillStyle = exitInk;
    g.font = `700 40px ${FONT}`;
    g.fillText('Exit', ex + 126, y + 44);
    g.font = `400 32px ${FONT}`;
    g.fillText('Keluar', ex + 126, y + 88);
  });
  // Over a door to a footbridge, in the place of a fourth exit: a bridge on two columns, and what it is
  if (st.doors?.length) {
    const x = 768, y = R * 4;
    g.fillStyle = exitBack;
    g.fillRect(x, y, 256, R);
    g.fillStyle = exitInk;
    g.fillRect(x + 78, y + 16, 100, 10);
    for (const k of [92, 154]) g.fillRect(x + k, y + 26, 10, 22);
    g.textAlign = 'center';
    g.font = `700 38px ${FONT}`;
    g.fillText('Footbridge', x + 128, y + 70);
    g.font = `400 30px ${FONT}`;
    g.fillText('Jejantas', x + 128, y + 106);
    g.textAlign = 'left';
  }
  return texture(c);
}

// The blue boards along a way on foot: one row for every goal and arrow, two columns of them.
export function passageSigns(signs, boards, lines) {
  const keys = [...new Set(signs.flatMap((s) => s.rows.map((r) => `${r.goal} ${r.arrow}`)))];
  const c = document.createElement('canvas'), high = Math.ceil(keys.length / 2);
  c.width = ROW.w * 2;
  c.height = ROW.h * high;
  const g = brushFor(c), parts = new Map();
  g.textBaseline = 'middle';
  keys.forEach((key, i) => {
    const [goal, arrow] = key.split(' '), { lines: numbers, exit, title, text } = boards[goal];
    const x = (i % 2) * ROW.w, y = Math.floor(i / 2) * ROW.h;
    parts.set(key, [(i % 2) / 2, y / c.height, (i % 2) / 2 + 0.5, (y + ROW.h) / c.height]);
    g.fillStyle = '#1c3f8e';
    g.fillRect(x, y, ROW.w, ROW.h);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x, y + ROW.h - 2, ROW.w, 2);
    signArrow(g, x + 60, y + ROW.h / 2, arrow);
    let at = x + 122;
    for (const no of numbers) {
      pill(g, at, y + 22, 66, 74, lines.find((l) => l.no === no)?.color ?? '#888', String(no), 58);
      at += 76;
    }
    if (exit) {
      pill(g, at, y + 22, 74, 74, '#f2c417', exit, 58);
      at += 84;
    }
    if (numbers.length) at += 8;
    g.fillStyle = '#fff';
    const max = x + ROW.w - at - 16;
    fit(g, title, max, 50, 700);
    g.fillText(title, at, y + 40);
    fit(g, text, max, 36, 500);
    g.fillText(text, at, y + 86);
  });
  return { map: texture(c), part: (r) => parts.get(`${r.goal} ${r.arrow}`) };
}

// A white arrow. Up and down stand next to small steps, back is a turn on the spot.
function signArrow(g, x, y, way) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = '#fff';
  g.lineWidth = 13;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  if (way === 'back') {
    g.moveTo(-22, 34);
    g.lineTo(-22, -8);
    g.arc(0, -8, 22, Math.PI, 0);
    g.lineTo(22, 26);
    g.moveTo(4, 10);
    g.lineTo(22, 30);
    g.lineTo(40, 10);
  } else {
    // On the stairs it leans, as on real signs: up to the right, down to the right.
    g.rotate({ ahead: 0, right: Math.PI / 2, left: -Math.PI / 2, up: Math.PI / 4, down: (Math.PI * 3) / 4 }[way]);
    g.moveTo(0, 36);
    g.lineTo(0, -34);
    g.moveTo(-26, -8);
    g.lineTo(0, -36);
    g.lineTo(26, -8);
  }
  g.stroke();
  g.restore();
}

// The display with the next trains, only for the station you are in.
export class Display {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.map = texture(this.canvas);
  }

  // rows: for both directions the next trains, [{ to, wait }], wait in seconds. now: the time of day. own: a display that the station has
  // of its own, like AMBER below. It is painted anew only when it says something else.
  draw(rows, own = AMBER, now = '') {
    const { canvas, map } = this, { w, h } = own, says = own.says(rows, now), text = JSON.stringify(says);
    if (text === this.text) return;
    this.text = text;
    if (canvas.width !== w || canvas.height !== h) {
      Object.assign(canvas, { width: w, height: h });
      map.dispose(); // on the graphics chip a picture keeps its size
    }
    const g = canvas.getContext('2d');
    g.textBaseline = 'middle';
    own.paint(g, w, h, says);
    map.needsUpdate = true;
  }
}

const AMBER = {
  w: 512, h: 256, next: 2, // so many trains of each direction
  says: (rows) => rows.map((list) => list.map(({ to, wait }) => [to, wait < 1 ? 'here' : time(wait)])),
  paint(g, w, h, rows) {
    g.fillStyle = '#0a0b0c';
    g.fillRect(0, 0, w, h);
    rows.forEach((list, d) => {
      list.slice(0, 2).forEach(([to, when], i) => {
        const y = d * 128 + 34 + i * 60;
        g.fillStyle = '#ffb12a';
        g.textAlign = 'left';
        fit(g, to, 340, 40, 600);
        g.fillText(to, 18, y);
        g.textAlign = 'right';
        g.fillStyle = when === 'here' ? '#7dff8a' : '#ffb12a';
        g.font = `600 40px ${FONT}`;
        g.fillText(when, 494, y);
      });
    });
  },
};

// Posters for the walls, all in one picture: 4 across, 2 down.
let posters;
export function posterMap() {
  if (posters) return posters;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const list = [
    ['#0f5c4a', '#f5d76e', ['Nasi', 'lemak'], 'since breakfast', (g) => { g.fillStyle = '#f3efe2'; disc(g, 128, 330, 92); g.fillStyle = '#e8e2cf'; disc(g, 128, 320, 50); g.fillStyle = '#b3261e'; disc(g, 170, 352, 24); g.fillStyle = '#fff6d8'; disc(g, 88, 352, 22); g.fillStyle = '#f0a51e'; disc(g, 88, 352, 11); }],
    ['#d9482b', '#fff1dc', ['272', 'steps'], 'Batu Caves', (g) => { g.fillStyle = '#e9b949'; for (let i = 0; i < 9; i++) g.fillRect(70 + i * 7, 420 - i * 24, 120 - i * 14, 24); g.fillStyle = '#fff1dc'; disc(g, 128, 190, 14); }],
    ['#1d3b8b', '#ffffff', ['Hold', 'the rail'], 'Pegang susur tangan', (g) => { g.strokeStyle = '#ffd23f'; g.lineWidth = 16; g.beginPath(); g.moveTo(50, 430); g.lineTo(206, 250); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = '#ffffff'; g.fillRect(40 + i * 30, 452 - i * 32, 34, 10); } }],
    ['#f2c417', '#1b1b1b', ['Teh', 'tarik'], 'kurang manis', (g) => { g.fillStyle = '#b5652b'; g.fillRect(84, 270, 88, 130); g.fillStyle = '#f6e3c2'; g.fillRect(84, 256, 88, 30); g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; g.strokeRect(84, 256, 88, 146); }],
    ['#5b2a86', '#ffe9ff', ['Pasar', 'malam'], 'every Tuesday', (g) => { for (let i = 0; i < 7; i++) { g.fillStyle = ['#ffcf3f', '#ff6f59', '#43d9ad'][i % 3]; disc(g, 40 + i * 30, 270 + (i % 2) * 26, 13); } g.fillStyle = '#ffe9ff'; g.fillRect(40, 340, 176, 90); g.fillStyle = '#ff6f59'; for (let i = 0; i < 4; i++) g.fillRect(40 + i * 44, 340, 22, 30); }],
    ['#0b7a99', '#ffffff', ['Mind', 'the gap'], 'Awas ruang platform', (g) => { g.fillStyle = '#ffd23f'; g.fillRect(30, 350, 86, 80); g.fillStyle = '#ffffff'; g.fillRect(146, 300, 80, 130); g.fillStyle = '#0b7a99'; g.fillRect(164, 322, 44, 46); }],
    ['#101820', '#f2aa4c', ['452 m', 'up'], 'Kuala Lumpur at night', (g) => { g.fillStyle = '#c8d3dc'; for (const x of [84, 172]) { g.fillRect(x - 17, 270, 34, 160); g.fillRect(x - 11, 236, 22, 40); g.fillRect(x - 2, 206, 4, 40); } g.fillRect(100, 342, 56, 9); }],
    ['#e9e4d8', '#234f32', ['Rain at', 'four'], 'Take an umbrella', (g) => { g.fillStyle = '#c8372d'; g.beginPath(); g.arc(128, 350, 82, Math.PI, 0); g.fill(); g.fillStyle = '#234f32'; g.fillRect(125, 346, 6, 84); for (let i = 0; i < 8; i++) g.fillRect(36 + i * 26, 236 + (i % 3) * 18, 4, 20); }],
  ];
  list.forEach(([back, ink, words, small, art], i) => {
    g.save();
    g.translate((i % 4) * 256, Math.floor(i / 4) * 512);
    g.beginPath();
    g.rect(0, 0, 256, 512);
    g.clip();
    g.fillStyle = back;
    g.fillRect(0, 0, 256, 512);
    art(g);
    g.fillStyle = ink;
    words.forEach((w, k) => {
      fit(g, w, 220, 66, 800);
      g.fillText(w, 128, 60 + k * 62);
    });
    fit(g, small, 220, 24, 500);
    g.fillText(small, 128, 472);
    g.restore();
  });
  posters = texture(c);
  return posters;
}
const disc = (g, x, y, r) => {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};

// Boards that hang freely, such as those over a way. One that comes between the camera and the player hides them, and
// on a phone it fills the whole picture. So it fades out while it is in the way: all of it, also its case and its rods.
class Hanging {
  constructor(boards, gone) {
    this.boards = boards;
    this.gone = gone;
  }

  // e: the camera, p: where the player stands, both from the middle of the station. on: is the camera behind them?
  update(dt, on, ex, ey, ez, px, py, pz) {
    for (const b of this.boards) {
      const want = on && inTheWay(b, ex, ey, ez, px, py, pz);
      if (b.gone === (want ? 1 : 0)) continue;
      b.gone = clamp(b.gone + (want ? 7 : -5) * dt, 0, 1);
      this.gone.array.fill(b.gone, b.from, b.to);
      this.gone.needsUpdate = true;
    }
  }
}

function inTheWay(b, ex, ey, ez, px, py, pz) {
  const dx = px - ex, dz = pz - ez;
  // Where the line of sight goes through the board: 0 is at the camera, 1 at the player. It has a case, so the camera
  // has to be well through it.
  const t = ((b.z - ez) * b.ax - (b.x - ex) * b.az) / (dz * b.ax - dx * b.az);
  if (!(t * Math.hypot(dx, dz) > -0.25 && t < 0.97)) return false;
  const room = 0.15 + 0.5 * (1 - t); // the nearer to the camera, the more of the picture it takes
  if (Math.abs((ex + dx * t - b.x) * b.ax + (ez + dz * t - b.z) * b.az) > b.half + room) return false;
  return b.low < ey + (py + 1.8 - ey) * t + room && b.top > ey + (py + 0.5 - ey) * t - room;
}

// Flat pictures placed in the world, all from one texture.
export class Signs {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.dir = [];
    this.idx = [];
    this.boards = []; // those that hang freely
    this.dull = []; // the first corners of those without a lamp
  }

  // Corners: bottom left, bottom right, top right, top left, as seen by the reader.
  // out: only for pictures on what is no sign and has no lamp of its own after dark: the way they look for the light. Leaves get it from above on both sides; true: like a wall.
  add(points, [x0, y0, x1, y1], out = null) {
    this.face(points, x0, 1 - y1, x1, 1 - y0, out);
  }

  face(points, u0, v0, u1, v1, out = null) {
    const n = this.pos.length / 3;
    const [a, b, , d] = points;
    const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...c) || 1;
    for (const p of points) {
      this.pos.push(...p);
      this.dir.push(...(out && out !== true ? out : c.map((v) => v / l)));
    }
    if (out) this.dull.push(n);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  // The case of a board, in the colour that a piece of the picture has in its corner. move: into the world.
  case(move, x0, x1, y0, y1, z0, z1, [u, v]) {
    const put = (...points) => this.face(points.map((p) => move(...p)), u + 0.002, 0.996 - v, u + 0.002, 0.996 - v);
    put([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    put([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    put([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    put([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    put([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    put([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }

  // What draw() adds is one board that hangs freely. It begins with a picture. rods() adds what it hangs on: that goes
  // with it, but alone it is not in the way.
  hang(draw, rods) {
    const { pos } = this, n = pos.length;
    draw();
    const end = pos.length;
    rods?.();
    const dx = pos[n + 3] - pos[n], dz = pos[n + 5] - pos[n + 2], l = Math.hypot(dx, dz), ax = dx / l, az = dz / l; // along its lower edge
    let from = Infinity, to = -Infinity, near = Infinity, far = -Infinity, low = Infinity, top = -Infinity;
    for (let i = n; i < end; i += 3) {
      const x = pos[i] - pos[n], z = pos[i + 2] - pos[n + 2], d = x * ax + z * az, q = z * ax - x * az; // along it and across
      [from, to, near, far, low, top] = [Math.min(from, d), Math.max(to, d), Math.min(near, q), Math.max(far, q), Math.min(low, pos[i + 1]), Math.max(top, pos[i + 1])];
    }
    const d = (from + to) / 2, q = (near + far) / 2;
    this.boards.push({ from: n / 3, to: pos.length / 3, x: pos[n] + ax * d - az * q, z: pos[n + 2] + az * d + ax * q, ax, az, half: (to - from) / 2, low, top, gone: 0 });
  }

  mesh(material) {
    if (!this.idx.length) return null;
    const g = fixed(new THREE.BufferGeometry()), gone = new THREE.Float32BufferAttribute(new Float32Array(this.pos.length / 3), 1);
    for (const n of this.dull) gone.array.fill(-1, n, n + 4);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.dir, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aGone', gone);
    g.setIndex(this.idx);
    const mesh = watch(new THREE.Mesh(squared(g), material));
    if (this.boards.length) mesh.userData.hanging = new Hanging(this.boards, gone);
    return mesh;
  }
}
