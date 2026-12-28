// Draws the roads of the tab "Traffic" on the big map: the roads together with the map, only when a colour changes, and on a canvas
// of its own above it dots that move with the traffic. The dots are not single cars: they show where it flows and where it crawls.

import { el } from '../ui/dom.js';
import { FONT, HEAVY, simplify } from '../ui/mapview.js';
import { extra, placeOf, slowness, stepOf, weightOf } from './day.js';
import { OLD, ROADS } from './lists.js';

// Free, slow, jam, bad jam; and the number of lists that name a road for accidents: one, two, three or more.
export const JAM = ['#8996a0', '#ee8b76', '#cf3a27', '#7d110f'], CRASH = ['#b48ad0', '#8447b0', '#46176e'];
export const ONLY_OLD = CRASH.length; // only a list from long ago names it: drawn dashed
const NONE = 9; // a piece that is not drawn

const FAR = 0.045; // pixels per metre up to which the courses with fewer points do
const DOTS = 300, FEW = 150; // at most, and on slow devices
const ROOM = 800, MORE = 1300; // square pixels of the open map for each of them, at least, and on slow devices
const SHARP = 2, SOFT = 1.25; // points of their canvas for each pixel, at most, and on slow devices
const BEAT = 0.028; // seconds: 30 pictures of the dots a second, on screens with 60, 90 or 120 as well
const GAP = 34, SPEED = 46; // on a free road: pixels between two dots, and pixels that a dot moves in a second
const GROW = 0.4; // seconds in which a dot appears and goes
const CELL = 8; // pixels: size of the squares that remember where names and stations are
const INK = '#12212c', WHITE = '#ffffff';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// How many lists name a road for accidents, as a step of CRASH
export function crashStep(road) {
  const n = road.crashes.filter((id) => !OLD.includes(id)).length;
  return n ? Math.min(n, CRASH.length) - 1 : ONLY_OLD;
}

// All courses as one long list of points, road after road, cut into pieces of at most "longest" metres. A piece goes from its point to the
// next one; the last point of a course has the length 0. first: where each road begins in the list. run: metres from the start of the course.
function piecesOf(courses, tolerance, longest) {
  const x = [], z = [], long = [], run = [], place = [], road = [], first = [];
  const add = (r, px, pz, l, at, share) => {
    x.push(px);
    z.push(pz);
    long.push(l);
    run.push(at);
    place.push(share);
    road.push(r);
  };
  ROADS.forEach((entry, r) => {
    first.push(x.length);
    const lines = courses.get(entry.id) ?? [];
    const total = Math.max(0, ...lines.map((c) => c.x.reduce((sum, v, i) => sum + (i ? Math.hypot(v - c.x[i - 1], c.z[i] - c.z[i - 1]) : 0), 0)));
    for (const c of lines) {
      const kept = simplify(c.x, c.z, tolerance, []);
      let at = 0;
      for (let j = 1; j < kept.length; j++) {
        const a = kept[j - 1], b = kept[j], dx = c.x[b] - c.x[a], dz = c.z[b] - c.z[a], n = Math.ceil(Math.hypot(dx, dz) / longest), l = Math.hypot(dx, dz) / n;
        for (let k = 0; k < n; k++, at += l) {
          add(r, c.x[a] + (dx * k) / n, c.z[a] + (dz * k) / n, l, at, entry.jams ? placeOf(entry, total, c.x[a] + (dx * (k + 0.5)) / n, c.z[a] + (dz * (k + 0.5)) / n) : 0);
        }
      }
      add(r, c.x[c.x.length - 1], c.z[c.z.length - 1], 0, at, 0);
    }
  });
  first.push(x.length);
  const n = x.length, floats = (list) => Float32Array.from(list);
  return {
    n, first, x: floats(x), z: floats(z), long: floats(long), run: floats(run), place: floats(place), road: Uint8Array.from(road),
    sx: new Float32Array(n), sy: new Float32Array(n), step: new Uint8Array(n),
  };
}

export class RoadLayer {
  constructor(view) {
    this.view = view;
    this.canvas = el('canvas.kv-map-dots', { hidden: true, 'aria-hidden': 'true' });
    this.g = this.canvas.getContext('2d');
    this.kind = 'jams'; // or 'crashes'
    this.picked = -1; // number of the road that is looked at
    this.minute = this.more = 0; // the time of day, and extra() for it
    this.weights = Float32Array.from(ROADS, (r) => (r.jams ? weightOf(r) : 0));
    this.crash = Uint8Array.from(ROADS, (r) => (r.crashes ? crashStep(r) : NONE));
    // The numbers of the roads of each kind, the most important ones first
    const ranked = (shown, value) => ROADS.map((_, r) => r).filter((r) => shown(ROADS[r])).sort((a, b) => value(b) - value(a) || a - b);
    this.order = { jams: ranked((r) => r.jams, (r) => this.weights[r]), crashes: ranked((r) => r.crashes, (r) => (this.crash[r] + 1) % (ONLY_OLD + 1)) };
    this.dots = { n: 0, piece: new Uint16Array(DOTS), at: new Float32Array(DOTS), age: new Float32Array(DOTS), life: new Float32Array(DOTS) };
    this.seed = 0;
    this.clock = this.settled = 0; // seconds, and when the map was last zoomed
    this.late = 0; // seconds since the last picture of the dots
    this.drawn = { x: 0, z: 0, k: 0 }; // the view of that picture
    this.shifted = this.empty = false; // the canvas is moved along with the map; nothing is on it
    this.slow = false; // a slow device: fewer dots, and less sharp
    this.covered = false; // the panel hides the map
  }

  setRoads(courses) {
    this.near = piecesOf(courses, 0, 250);
    this.far = piecesOf(courses, 30, 600);
    const { n } = this.near;
    this.seen = new Uint16Array(n); // pieces on the open map, where dots can appear
    this.sum = new Float32Array(n); // how many dots belong on them, added up
  }

  // Another kind, road or minute of the day. The map is drawn anew with its next picture.
  set(changes) {
    Object.assign(this, changes);
    this.more = extra(this.minute);
    this.view.dirty = true;
  }

  // Another minute of the day. Only if a road changes its colour by that, the roads are painted anew, and nothing else of the map.
  setMinute(minute) {
    const { shown: p, view } = this;
    this.minute = minute;
    this.more = extra(minute);
    if (!p || view.dirty) return; // the map is drawn anew in any case
    for (let i = 0; i < p.n; i++) {
      const step = p.step[i] === NONE ? NONE : this.stepAt(p, i);
      if (step === p.step[i]) continue;
      p.step[i] = step;
      view.tinted = true;
    }
    this.count();
  }

  get moving() {
    return this.kind === 'jams' && !this.view.still && !!this.near && !this.covered;
  }

  // How a piece is drawn: a step of the colours, or NONE
  stepAt(p, i) {
    const r = p.road[i];
    if (!p.long[i]) return NONE;
    if (this.kind === 'crashes') return this.crash[r];
    return this.weights[r] ? stepOf(slowness(this.minute, this.weights[r], p.place[i], this.more)) : NONE;
  }

  // ---------- the roads, a part of the drawing of the map ----------

  // Where the roads lie on the screen, and all of them that does not change with the time of day: their white edge
  prepare() {
    const { view } = this, { w, h } = view, { x, z, k } = view.view;
    const p = (this.shown = k < FAR ? this.far : this.near), { sx, sy, step } = p;
    this.wide = clamp(3 + 1.15 * Math.log2(k / 0.012), 3, 9);
    for (let i = 0; i < p.n; i++) {
      sx[i] = w / 2 + (p.x[i] - x) * k;
      sy[i] = h / 2 + (p.z[i] - z) * k;
    }
    for (let i = 0; i < p.n; i++) {
      step[i] = p.long[i] && this.onScreen(sx[i], sy[i], sx[i + 1], sy[i + 1]) ? this.stepAt(p, i) : NONE;
      if (step[i] !== NONE) view.mark(sx[i], sy[i], sx[i + 1], sy[i + 1]);
    }
    view.g.lineJoin = 'round';
    view.g.lineCap = 'round';
    if (this.picked < 0) this.stroke(p, this.order[this.kind].filter((r) => !this.old(r)), WHITE, this.wide + 2.6);
    this.lookAround();
    this.masked = false;
  }

  // The roads in the colours of now
  paint() {
    const { picked, wide } = this, rest = picked < 0 ? 1 : 0.32;
    this.color(this.order[this.kind].filter((r) => r !== picked), wide, rest);
    if (picked >= 0) {
      this.stroke(this.shown, [picked], INK, wide + 6);
      this.stroke(this.shown, [picked], WHITE, wide + 3);
      this.color([picked], wide + 1, 1);
    }
    this.spots(wide, rest);
  }

  old(r) {
    return this.kind === 'crashes' && this.crash[r] === ONLY_OLD;
  }

  onScreen(x0, y0, x1, y1, left = 0, h = this.view.h) {
    const { w } = this.view, edge = 12;
    return !((x0 < left - edge && x1 < left - edge) || (y0 < -edge && y1 < -edge) || (x0 > w + edge && x1 > w + edge) || (y0 > h + edge && y1 > h + edge));
  }

  // Some roads in their colours. The worst come last, so that they lie on top.
  color(roads, wide, alpha) {
    const p = this.shown;
    if (this.kind === 'crashes') {
      this.view.g.setLineDash([wide * 1.2, wide * 1.9]);
      this.stroke(p, roads, CRASH[0], wide * 0.8, alpha, ONLY_OLD);
      this.view.g.setLineDash([]);
    }
    (this.kind === 'crashes' ? CRASH : JAM).forEach((color, step) => this.stroke(p, roads, color, wide, alpha, step));
  }

  // One stroke along all pieces of a step. Without a step: along all that are drawn.
  stroke(p, roads, color, wide, alpha = 1, step = -1) {
    const { g } = this.view, { sx, sy } = p;
    let last = -1;
    g.beginPath();
    for (const r of roads) {
      for (let i = p.first[r]; i < p.first[r + 1]; i++) {
        if (step < 0 ? p.step[i] === NONE : p.step[i] !== step) continue;
        if (last !== i) g.moveTo(sx[i], sy[i]);
        g.lineTo(sx[i + 1], sy[i + 1]);
        last = i + 1;
      }
    }
    if (last < 0) return;
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.lineWidth = wide;
    g.stroke();
    g.globalAlpha = 1;
  }

  // Where a list names only one place, not a road
  spots(wide, rest) {
    if (this.kind !== 'crashes') return;
    const { view, picked } = this, { g } = view;
    ROADS.forEach(({ spot }, r) => {
      if (!spot) return;
      const { x, y } = view.toScreen(spot[0], spot[1]), size = wide + 2;
      if (!view.seen(x, y)) return;
      g.globalAlpha = picked < 0 || picked === r ? 1 : rest;
      for (const [color, more] of [[picked === r ? INK : WHITE, 3], [CRASH[this.crash[r]], 0]]) {
        g.beginPath();
        g.arc(x, y, size + more, 0, Math.PI * 2);
        g.fillStyle = color;
        g.fill();
      }
      g.globalAlpha = 1;
      view.boxes.push([x - size - 3, y - size - 3, x + size + 3, y + size + 3]);
    });
  }

  // The names of the roads, each beside a part of it that can be seen. The most important ones choose first.
  names() {
    const p = this.shown;
    if (!p) return;
    const { view, picked, wide } = this, font = `700 ${view.view.k < 0.02 ? 12 : 13}px ${FONT}`;
    this.keepOff();
    for (const r of picked >= 0 ? [picked] : this.order[this.kind]) {
      const { name, spot } = ROADS[r], w = view.widthOf(name, font) + 3;
      let box = null;
      if (spot) {
        const at = view.toScreen(spot[0], spot[1]);
        if (view.seen(at.x, at.y, 0)) box = view.place(at.x, at.y, wide + 4, w, 16, true);
      } else {
        const own = [];
        for (let i = p.first[r]; i < p.first[r + 1]; i++) if (p.step[i] !== NONE && this.open((p.sx[i] + p.sx[i + 1]) / 2, (p.sy[i] + p.sy[i + 1]) / 2)) own.push(i);
        for (const share of own.length ? [0.5, 0.35, 0.65, 0.2, 0.8, 0.08, 0.92] : []) {
          const i = own[Math.floor(own.length * share)], dx = p.sx[i + 1] - p.sx[i], dy = p.sy[i + 1] - p.sy[i];
          box = view.place(p.sx[i] + dx / 2, p.sy[i] + dy / 2, wide / 2 + 2, w, 16, Math.abs(dy) > Math.abs(dx));
          if (box) break;
        }
      }
      if (!box) continue;
      view.boxes.push(box);
      view.label(name, box, font);
    }
  }

  // Is this point of the screen in the part of the map that no panel covers?
  open(x, y) {
    const { insets, w, h } = this.view;
    return x > insets.left && x < w && y > 0 && y < h - insets.bottom;
  }

  // No name belongs under the panel, the buttons, the time, the scale and the credit.
  keepOff() {
    const { boxes, insets: { left, right, bottom }, w, h } = this.view, jams = this.kind === 'jams';
    boxes.push(bottom ? [0, h - bottom, w, h] : [0, 0, left, h]);
    boxes.push(right ? [w - 64, 0, w, 172] : [w - 164, 0, w, 64]);
    boxes.push(bottom ? [w - 172, h - bottom - 20, w, h] : [w - 172, h - 48, w, h]);
    if (bottom) boxes.push([0, 0, jams ? 215 : 130, jams ? 76 : 34]);
    else if (jams) boxes.push([left, 0, left + 215, 48]);
  }

  // The road next to a point of the world, at most "reach" pixels away: its number, or -1
  roadAt(x, z, reach) {
    const p = this.near, { k } = this.view.view;
    let best = -1, least = reach / k;
    if (!p) return best;
    for (const r of this.order[this.kind]) {
      const { spot } = ROADS[r];
      if (spot && Math.hypot(spot[0] - x, spot[1] - z) - 6 / k < least) [best, least] = [r, Math.hypot(spot[0] - x, spot[1] - z) - 6 / k];
      for (let i = p.first[r]; i < p.first[r + 1]; i++) {
        if (!p.long[i]) continue;
        const dx = p.x[i + 1] - p.x[i], dz = p.z[i + 1] - p.z[i], t = clamp(((x - p.x[i]) * dx + (z - p.z[i]) * dz) / (dx * dx + dz * dz), 0, 1);
        const d = Math.hypot(p.x[i] + dx * t - x, p.z[i] + dz * t - z);
        if (d < least) [best, least] = [r, d];
      }
    }
    return best;
  }

  // The points of a road, for the view that shows all of it: [x, z, x, z, ...]
  pointsOf(r) {
    const p = this.far;
    if (ROADS[r].spot) return ROADS[r].spot;
    return p ? Array.from({ length: (p.first[r + 1] - p.first[r]) * 2 }, (_, i) => (i % 2 ? p.z : p.x)[p.first[r] + (i >> 1)]) : [];
  }

  // ---------- the dots, at every picture: no new lists or objects ----------

  // Where dots can appear: the pieces that no panel covers
  lookAround() {
    this.parts = 0;
    if (this.moving) {
      const { near: p, view, seen, picked } = this, { w, h, insets: { left, bottom } } = view, { x, z, k } = view.view;
      const at = (v, middle, size) => size / 2 + (v - middle) * k;
      this.slow ||= view.cost > HEAVY || view.game.lite;
      for (const r of picked < 0 ? this.order.jams : [picked]) {
        for (let i = p.first[r]; i < p.first[r + 1]; i++) {
          if (p.long[i] && this.onScreen(at(p.x[i], x, w), at(p.z[i], z, h), at(p.x[i + 1], x, w), at(p.z[i + 1], z, h), left, h - bottom)) seen[this.parts++] = i;
        }
      }
    }
    this.count();
  }

  // How many dots belong there at this time of day. In a jam it is more of them on the same length.
  count() {
    const { near: p, seen, sum, parts, slow, view } = this, { left, bottom } = view.insets, open = (view.w - left) * (view.h - bottom);
    let all = 0;
    for (let j = 0; j < parts; j++) sum[j] = all += p.long[seen[j]] * this.paceOn(seen[j]) ** 2;
    // Early in the morning and late in the evening fewer cars are on the road.
    const crowd = 0.3 + 0.7 * Math.min(1, this.more / 0.4);
    this.wanted = Math.round(Math.min(slow ? FEW : DOTS, open / (slow ? MORE : ROOM), ((all * view.view.k) / GAP) * crowd));
  }

  // How many times as long as on an empty road a drive takes on a piece now
  paceOn(i) {
    const { near: p } = this;
    return slowness(this.minute, this.weights[p.road[i]], p.place[i], this.more);
  }

  // Puts a dot on one of the pieces that can be seen. Steps of the golden cut spread them evenly. age: how much of its life is over
  put(j, age) {
    const { dots, sum, seen, near } = this;
    this.seed = (this.seed + 0.6180339887) % 1;
    const goal = this.seed * sum[this.parts - 1];
    let a = 0, b = this.parts - 1;
    while (a < b) {
      const mid = (a + b) >> 1;
      if (sum[mid] < goal) a = mid + 1;
      else b = mid;
    }
    const i = seen[a], before = a ? sum[a - 1] : 0;
    dots.piece[j] = i;
    dots.at[j] = near.long[i] * clamp((goal - before) / (sum[a] - before || 1), 0, 0.999);
    dots.life[j] = 5 + 7 * ((this.seed * 13.7) % 1);
    dots.age[j] = age * dots.life[j];
  }

  // Takes a dot away: the last one gets its number.
  drop(j) {
    const { dots } = this, last = --dots.n;
    dots.piece[j] = dots.piece[last];
    dots.at[j] = dots.at[last];
    dots.age[j] = dots.age[last];
    dots.life[j] = dots.life[last];
  }

  // Remembers the squares with names, stations and buttons: the dots run under them.
  mask() {
    const { w, h, boxes } = this.view, across = Math.ceil(w / CELL), size = across * Math.ceil(h / CELL);
    if (this.taken?.length === size) this.taken.fill(0);
    else this.taken = new Uint8Array(size);
    this.across = across;
    this.masked = true;
    for (const [x0, y0, x1, y1] of boxes) {
      const a = Math.max(0, Math.round(x0 / CELL)), b = Math.min(across, Math.round(x1 / CELL)), end = Math.min(h / CELL, Math.round(y1 / CELL));
      for (let y = Math.max(0, Math.round(y0 / CELL)); y < end; y++) this.taken.fill(1, y * across + a, y * across + Math.max(a, b));
    }
  }

  // The canvas lies only over the open part of the map: the smaller it is, the less there is to paint and to show.
  resize() {
    const { canvas, view } = this, { insets: { left, bottom } } = view, ratio = Math.min(this.slow ? SOFT : SHARP, view.ratio);
    const w = Math.max(1, view.w - left), h = Math.max(1, view.h - bottom), width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (canvas.width === width && canvas.height === height && this.left === left && this.ratio === ratio) return;
    this.left = left; // where it begins and ends, in pixels of the map
    this.end = h;
    this.ratio = ratio;
    Object.assign(canvas, { width, height });
    Object.assign(canvas.style, { left: `${left}px`, width: `${w}px`, height: `${h}px` });
    this.empty = true;
  }

  // Moves the dots and draws them.
  move(dt) {
    const on = this.moving && !!this.shown;
    if (this.canvas.hidden === on) this.canvas.hidden = !on;
    if (!on) return;
    const { g, canvas, near: p, dots, view, drawn } = this, { w, h } = view, { x: vx, z: vz, k } = view.view;
    this.clock += dt;
    this.late += dt;
    // Between two pictures the dots only go along with the map.
    if (this.late < BEAT && k === drawn.k) {
      if (vx === drawn.x && vz === drawn.z) return;
      this.shifted = true;
      canvas.style.transform = `translate(${(drawn.x - vx) * k}px, ${(drawn.z - vz) * k}px)`;
      return;
    }
    if (this.shifted) canvas.style.transform = '';
    this.shifted = false;
    this.resize();
    if (!this.masked) this.mask();
    if (!this.empty) g.clearRect(0, 0, canvas.width, canvas.height);
    this.empty = true;
    // While the map is zoomed the dots would be too dense or too thin. They wait until it rests, then all of them appear anew.
    if (Math.abs(k / (drawn.k || k) - 1) > 0.01) {
      this.settled = this.clock + 0.15;
      dots.n = 0;
    }
    const gone = Math.min(this.late, 0.1), { left, ratio, end } = this;
    this.late = 0;
    Object.assign(drawn, view.view);
    if (this.clock < this.settled || !this.parts) return;
    while (dots.n < this.wanted) this.put(dots.n++, 0.03);
    const free = SPEED / k, size = this.wide * 0.24 + 0.7, side = Math.max(0, this.wide * 0.25 - k * 10);
    g.fillStyle = WHITE;
    for (let j = 0; j < dots.n; j++) {
      if ((dots.age[j] += gone) > dots.life[j]) {
        if (dots.n > this.wanted) { // more dots than there is traffic now
          this.drop(j--);
          continue;
        }
        this.put(j, 0);
      }
      let i = dots.piece[j];
      const s = this.paceOn(i), stop = clamp((s - 1.5) * 1.5, 0, 0.85);
      // In a jam cars stop and go, in waves that run against the traffic.
      const wave = stop ? 1 + stop * Math.sin((p.run[i] + dots.at[j]) * k * 0.09 + this.clock * 1.6) : 1;
      dots.at[j] += (free / (s * s)) * wave * gone;
      while (p.long[i] && dots.at[j] >= p.long[i]) dots.at[j] -= p.long[i++];
      dots.piece[j] = i;
      if (!p.long[i]) { // the end of the road
        this.put(j, 0);
        continue;
      }
      const l = p.long[i], t = dots.at[j] / l, dx = p.x[i + 1] - p.x[i], dz = p.z[i + 1] - p.z[i];
      // Traffic keeps to the left. From far both directions lie on each other, so each keeps a little to its side.
      const x = w / 2 + (p.x[i] + dx * t - vx) * k + (dz / l) * side, y = h / 2 + (p.z[i] + dz * t - vz) * k - (dx / l) * side;
      if (x < left - 12 || y < -12 || x > w + 12 || y > end + 12) {
        dots.age[j] = dots.life[j]; // comes back where it can be seen
        continue;
      }
      const r = size * Math.min(1, dots.age[j] / GROW, (dots.life[j] - dots.age[j]) / GROW);
      if (r < 0.2 || this.taken[Math.floor(y / CELL) * this.across + Math.floor(x / CELL)]) continue;
      g.beginPath(); // each for itself: one shape made of all dots would be as large as the map
      g.arc((x - left) * ratio, y * ratio, r * ratio, 0, Math.PI * 2);
      g.fill();
      this.empty = false;
    }
  }

  // The tab is left: no dots any more.
  rest() {
    this.canvas.hidden = true;
    this.dots.n = 0;
    this.shown = null;
    this.slow = false;
  }
}
