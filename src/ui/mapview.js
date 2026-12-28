// The drawing of the big map: paper coloured streets, the train lines, stations, names and the chosen
// route, on one canvas. It draws only when something changed. It also does dragging and zooming.

import { LANDMARKS } from '../../shared/landmarks.js';
import { TILE, WORLD, inWorld, tileKey } from '../../shared/geo.js';
import { toPaper } from '../../shared/paper.js';
import { dataUrl } from '../load.js';
import { bitmapOf } from '../world/canvas.js';
import { Pictures } from '../world/pictures.js';
import { textOn } from './dom.js';

const INK = '#12212c', LAND = '#f0ede4', GO = '#ffc62b', WHITE = '#ffffff';
export const FONT = '"Signika Variable", "Trebuchet MS", sans-serif';
const CLOSE = 0.22; // pixels per metre from which the sharp tile pictures are used
const HELD = 80; // tile pictures kept at most
const AT_ONCE = 2; // tile pictures asked for at the same time
const NEAREST = 3; // largest zoom, pixels per metre
const CELL = 8; // size of the squares that remember where lines run
export const HEAVY = 9; // ms for a drawing from which the map only shifts the last one while it moves
const REST = 120; // ms without a move after which such a map is drawn anew
const ROUND = 12; // pixels: the round corners of the panel, where the map can be seen

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

// A paper coloured copy of a picture that the city has made for the small map.
async function paperCopy(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  const dots = g.getImageData(0, 0, canvas.width, canvas.height);
  toPaper(dots.data);
  g.putImageData(dots, 0, 0);
  // The canvas that was read from stays in main memory; a bitmap draws much faster.
  const out = await bitmapOf(canvas);
  if (out !== canvas) canvas.width = canvas.height = 0;
  return out;
}

// A line colour paled towards the paper, for lines that are not of interest just now.
function pale(color, t) {
  const to = [245, 242, 234];
  const rgb = [1, 3, 5].map((i, c) => Math.round(mix(parseInt(color.slice(i, i + 2), 16), to[c], t)));
  return `rgb(${rgb.join(' ')})`;
}

// ---------- fewer points for the lines ----------

// Which points of a line are needed to stay within 'tolerance' metres of it (Douglas and Peucker).
// The points in 'keep' are always taken.
export function simplify(x, z, tolerance, keep) {
  const wanted = new Uint8Array(x.length);
  for (const i of keep) wanted[i] = 1;
  const stack = [];
  let from = 0;
  for (let i = 1; i < x.length; i++) {
    if (!wanted[i] && i < x.length - 1) continue;
    wanted[from] = wanted[i] = 1;
    stack.push(from, i);
    from = i;
  }
  while (stack.length) {
    const b = stack.pop(), a = stack.pop();
    const dx = x[b] - x[a], dz = z[b] - z[a], long = dx * dx + dz * dz || 1;
    let worst = -1, far = tolerance * tolerance;
    for (let i = a + 1; i < b; i++) {
      const t = clamp(((x[i] - x[a]) * dx + (z[i] - z[a]) * dz) / long, 0, 1);
      const d = (x[a] + dx * t - x[i]) ** 2 + (z[a] + dz * t - z[i]) ** 2;
      if (d > far) [worst, far] = [i, d];
    }
    if (worst < 0) continue;
    wanted[worst] = 1;
    stack.push(a, worst, worst, b);
  }
  const out = [];
  for (let i = 0; i < wanted.length; i++) if (wanted[i]) out.push(i);
  return out;
}

// ---------- small drawings for the landmarks, on a square of 16 ----------

const TOWER = 'M8 2v2M6.5 14l.8-10h1.4l.8 10M4.5 14h7';
const MOSQUE = 'M3 14V9.5a4 4 0 0 1 8 0V14M2 14h12M7 5.5V4M13 14V4';
const GLYPHS = {
  petronas: 'M4.8 2v2M11.2 2v2M3.3 14l.6-8.5.9-1.5.9 1.5.6 8.5M9.7 14l.6-8.5.9-1.5.9 1.5.6 8.5M6 8.5h4',
  kltower: 'M8 1.5v4M6 6.5h4l-.8 2.500H6.800zM7.300 9l-.6 5h2.600l-.6-5M4.500 14h7',
  merdeka118: TOWER,
  exchange106: 'M5.500 14V4.500l2.500-2 2.500 2V14M4 14h8M8 6v8',
  batucaves: 'M2 14l4-10 2.500 3.500L11 5l3 9zM6.500 14v-2.500a1.500 1.800 0 0 1 3 0V14',
  abdulsamad: 'M2 14V9h12v5M6 9V5.500a2 2 0 0 1 4 0V9M8 3.500V2M2 14h12M4.500 14v-2M11.500 14v-2',
  negara: MOSQUE,
  putra: MOSQUE,
  bluemosque: MOSQUE,
  theanhou: 'M2 7.500C5 7 7 5 8 3c1 2 3 4 6 4.500M3.500 11c2.500-.3 3.700-1.500 4.500-3 .8 1.500 2 2.700 4.500 3M5 11v3M11 11v3M3.500 14h9',
  stadium: 'M2 7c0-1.700 2.700-3 6-3s6 1.300 6 3-2.700 3-6 3-6-1.300-6-3zM2 7v3c0 1.700 2.700 3 6 3s6-1.300 6-3V7',
  pyramid: 'M8 2.5L14.5 13.5h-13zM8 2.5v11',
  suria: 'M3.8 5.8h8.4l.8 8.2H3zM5.8 7.6V4.7a2.2 2.2 0 0 1 4.4 0v2.9',
  convention: 'M1.5 8.5L4.8 4 8 8.5 11.2 4l3.3 4.5M2.8 9v5M13.2 9v5M1.5 14h13M6.5 14v-2.5h3V14',
};

// ---------- the map ----------

export class MapView {
  // onTap({ x, z, station }) is called for a click or tap on the map.
  constructor(canvas, game, { onTap, onMove } = {}) {
    this.canvas = canvas;
    this.game = game;
    this.onTap = onTap;
    this.onMove = onMove;
    this.g = canvas.getContext('2d', { alpha: false });
    this.g.fillStyle = LAND; // not black while the train lines are loading
    this.g.fillRect(0, 0, canvas.width, canvas.height);
    this.view = { x: 0, z: 0, k: 0.12 };
    this.insets = { left: 0, right: 0, top: 0, bottom: 0 };
    this.w = this.h = 0;
    this.ratio = 1;
    this.dirty = true;
    this.shown = null; // the view of the last drawing
    this.last = { x: 0, z: 0, k: 0 }; // the view a picture ago
    this.off = { x: 0, y: 0 }; // how far the last drawing is shifted
    this.moved = this.beat = this.cost = 0; // see watch() and shift()
    this.anim = null;
    this.marks = { route: null, start: null, end: null, line: null, station: null };
    this.roads = null; // while the tab "Traffic" is open: src/roads/layer.js
    this.tinted = false; // only the roads have got other colours
    this.kept = false; // the sheets fit the map as it is shown, see tint()
    this.under = this.over = null; // sheets with all that lies under the roads, and above them
    this.player = { x: 0, z: 0, turn: 0 };
    this.tiles = new Map(); // key -> { picture, used, asking, retry, fails }
    this.asking = 0;
    this.frame = 0;
    this.areas = [];
    this.spots = []; // stations on screen, for clicks
    this.boxes = []; // taken by names and dots while drawing
    this.widths = new Map(); // text widths already measured
    this.stamps = new Map(); // names already painted
    this.pointers = new Map();
    this.glyphs = new Map(Object.entries(GLYPHS).map(([id, d]) => [id, new Path2D(d)]));
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.gestures();
    document.fonts?.load(`600 13px ${FONT}`).then(() => {
      this.widths.clear();
      this.stamps.clear();
      this.dirty = true;
    });
  }

  // ---------- what is shown ----------

  setNetwork(network) {
    if (this.network === network) return;
    this.network = network;
    this.lines = network.lines.map((line) => this.shape(line));
    this.hubs = [...network.hubs.values()];
    this.stations = network.stations.map((st) => this.describe(st));
    this.ends = this.lineEnds();
    this.dirty = true;
  }

  // Town and quarter names: { name, x, z, rank }, rank 0 is a city.
  setAreas(areas) {
    this.areas = areas.sort((a, b) => a.rank - b.rank);
    this.dirty = true;
  }

  setMarks(marks) {
    Object.assign(this.marks, marks);
    if (marks.route !== undefined) this.routeShape = marks.route && this.shapeRoute(marks.route);
    this.dirty = true;
  }

  setInsets(insets) {
    Object.assign(this.insets, insets);
    this.dirty = true;
  }

  // Behind a route, a line or the roads the rest of the map steps back.
  get back() {
    return !!(this.routeShape || this.roads || this.marks.line != null);
  }

  setPlayer(x, z, turn) {
    const p = this.player, k = this.view.k;
    if (Math.abs(x - p.x) * k < 0.7 && Math.abs(z - p.z) * k < 0.7 && Math.abs(turn - p.turn) < 0.05) return;
    Object.assign(p, { x, z, turn });
    this.dirty = true;
  }

  // One line as points, with the sideways shift where Ampang and Sri Petaling share their track.
  shape(line) {
    const path = line.paths[0];
    const n = path.x.length;
    const nx = new Float32Array(n), nz = new Float32Array(n);
    const shared = line.stops[0].filter((q) => q.station.codes.AG && q.station.codes.SP);
    if (shared.length > 1 && (line.id === 'AG' || line.id === 'SP')) {
      const from = shared[0].s, to = shared[shared.length - 1].s;
      // Both lines must move to their own side, whichever way their points run.
      const south = shared[shared.length - 1].station.z > shared[0].station.z ? 1 : -1;
      const side = (line.id === 'AG' ? -0.5 : 0.5) * south;
      for (let i = 0; i < n; i++) {
        const s = path.s[i];
        const share = clamp(1 - Math.max(from - s, s - to) / 260, 0, 1);
        if (!share) continue;
        const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2);
        const dx = path.x[b] - path.x[a], dz = path.z[b] - path.z[a], len = Math.hypot(dx, dz) || 1;
        nx[i] = (-dz / len) * side * share;
        nz[i] = (dx / len) * side * share;
      }
    }
    // Tunnel mouths and the ends of the sideways shift must not be left out.
    const keep = path.deep.flatMap(([a, b]) => [path.index(a), Math.min(n - 1, path.index(b) + 1)]);
    for (let i = 1; i < n; i++) {
      const was = Math.hypot(nx[i - 1], nz[i - 1]), is = Math.hypot(nx[i], nz[i]);
      if ((was === 0) !== (is === 0) || (was > 0.499) !== (is > 0.499)) keep.push(i);
    }
    return { line, path, nx, nz, keep, levels: new Map(), sx: [], sy: [], at: [], pale: pale(line.color, 0.7) };
  }

  describe(st) {
    const hub = this.network.hubs.get(st.hub);
    const lines = new Set(hub.flatMap((o) => o.stops.map((q) => this.network.lines[q.l].id)));
    const trunk = !!(st.codes.AG && st.codes.SP);
    const interchange = lines.size > (lines.has('AG') && lines.has('SP') ? 2 : 1);
    const stop = this.network.lines[st.stops[0].l].stops[st.stops[0].d];
    const i = stop.findIndex((q) => q.station === st);
    const a = stop[Math.max(0, i - 1)].station, b = stop[Math.min(stop.length - 1, i + 1)].station;
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
    // On the map a station sits on its line, not between the two tracks.
    const on = this.network.lines[st.stops[0].l];
    const first = on.stops[0].find((q) => q.station === st);
    const [wx, , wz] = first ? on.paths[0].at(first.s, [0, 0, 0]) : [st.x, st.y, st.z];
    const end = this.network.lines.some((l) => [l.stops[0][0], l.stops[0][l.stops[0].length - 1]].some((q) => q.station === st));
    return { st, wx, wz, interchange, trunk, end, tx: dx / len, tz: dz / len, x: 0, y: 0, seen: false };
  }

  // Where each line starts and stops, and which way is outwards there.
  lineEnds() {
    return this.network.lines.flatMap((line) => {
      const list = line.stops[0];
      return [[list[0], list[1]], [list[list.length - 1], list[list.length - 2]]].map(([end, before]) => {
        const dx = end.station.x - before.station.x, dz = end.station.z - before.station.z, len = Math.hypot(dx, dz) || 1;
        return { line, st: end.station, dx: dx / len, dz: dz / len };
      });
    });
  }

  // The parts of a route as points in the world.
  shapeRoute(route) {
    const rides = [], walks = [], marks = new Set(), stations = new Set();
    const at = [0, 0, 0];
    for (const leg of route.legs) {
      if (leg.kind === 'ride') {
        const line = this.network.lines[leg.line];
        // Drawn along the same track as the line itself, whichever way the train goes.
        const way = line.paths[0];
        const ends = [leg.stations[0], leg.stations[leg.stations.length - 1]];
        const [a, b] = ends.map((id) => line.stops[0].find((q) => q.station.id === id).s).sort((p, q) => p - q);
        way.at(a, at);
        const pts = [at[0], at[2]];
        for (let i = way.index(a) + 1; i < way.s.length && way.s[i] < b; i++) pts.push(way.x[i], way.z[i]);
        way.at(b, at);
        pts.push(at[0], at[2]);
        const xs = pts.filter((_, i) => !(i % 2)), zs = pts.filter((_, i) => i % 2);
        rides.push({ color: line.color, pts: simplify(xs, zs, 4, []).flatMap((i) => [xs[i], zs[i]]) });
        marks.add(leg.stations[0]).add(leg.stations[leg.stations.length - 1]);
        for (const id of leg.stations) stations.add(id);
      } else if (leg.from && leg.to) {
        walks.push([leg.from.x, leg.from.z, leg.to.x, leg.to.z]);
      }
    }
    return { rides, walks, marks, stations };
  }

  // ---------- moving the view ----------

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const ratio = Math.min(2.5, window.devicePixelRatio || 1);
    if (!w || !h || (w === this.w && h === this.h && ratio === this.ratio)) return;
    Object.assign(this, { w, h, ratio });
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
    this.cover = new Uint8Array(Math.ceil(w / CELL) * Math.ceil(h / CELL));
    this.dirty = true;
  }

  // The middle of the part of the map that no panel covers.
  get middle() {
    const { left, right, top, bottom } = this.insets;
    return { x: left + (this.w - left - right) / 2, y: top + (this.h - top - bottom) / 2 };
  }

  toWorld(px, py) {
    const { x, z, k } = this.view;
    return { x: x + (px - this.w / 2) / k, z: z + (py - this.h / 2) / k };
  }

  toScreen(x, z) {
    const v = this.view;
    return { x: this.w / 2 + (x - v.x) * v.k, y: this.h / 2 + (z - v.z) * v.k };
  }

  // Far enough out to see every line.
  get farthest() {
    const w = this.w - this.insets.left - this.insets.right, h = this.h - this.insets.top - this.insets.bottom;
    return clamp(Math.min(w / 52000, h / 62000), 0.004, 0.02);
  }

  limit(v) {
    v.k = clamp(v.k, this.farthest, NEAREST);
    v.x = clamp(v.x, WORLD.x0, WORLD.x1);
    v.z = clamp(v.z, WORLD.z0, WORLD.z1);
    return v;
  }

  // The view that puts a world point at a screen point.
  holding(world, k, at) {
    k = clamp(k, this.farthest, NEAREST);
    return { x: world.x - (at.x - this.w / 2) / k, z: world.z - (at.y - this.h / 2) / k, k };
  }

  set(view, glide = false) {
    const to = this.limit(view);
    if (glide && !this.still && this.w) this.anim = { from: { ...this.view }, to, t: 0 };
    else {
      this.anim = null;
      Object.assign(this.view, to);
    }
    this.dirty = true;
  }

  zoom(factor, at = this.middle, glide = false) {
    const base = this.anim?.to ?? this.view;
    const world = { x: base.x + (at.x - this.w / 2) / base.k, z: base.z + (at.y - this.h / 2) / base.k };
    this.set(this.holding(world, base.k * factor, at), glide);
  }

  pan(dx, dy, glide = false) {
    const v = this.anim?.to ?? this.view;
    this.set({ x: v.x - dx / v.k, z: v.z - dy / v.k, k: v.k }, glide);
  }

  // Brings a place to the middle of the free part.
  show(x, z, k = this.view.k, glide = true) {
    this.set(this.holding({ x, z }, k, this.middle), glide);
    if (!this.anim) Object.assign(this.last, this.view); // a jump is no movement: the map is drawn for it at once, see shift()
  }

  // Shows all of these points, [x, z, x, z, ...].
  fit(points, glide = true, closest = 0.8) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
      x0 = Math.min(x0, points[i]);
      x1 = Math.max(x1, points[i]);
      z0 = Math.min(z0, points[i + 1]);
      z1 = Math.max(z1, points[i + 1]);
    }
    const { left, right, top, bottom } = this.insets;
    const wide = Math.max(80, this.w - left - right - 120), high = Math.max(80, this.h - top - bottom - 110);
    const k = Math.min(closest, wide / Math.max(1, x1 - x0), high / Math.max(1, z1 - z0));
    this.show((x0 + x1) / 2, (z0 + z1) / 2, k, glide);
  }

  fitRoute(route, glide = true) {
    const shape = this.shapeRoute(route);
    const points = [route.start.x, route.start.z, route.end.x, route.end.z, ...shape.walks.flat()];
    for (const ride of shape.rides) points.push(...ride.pts);
    this.fit(points, glide);
  }

  // ---------- drag, pinch, wheel ----------

  gestures() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this.down(e));
    c.addEventListener('pointermove', (e) => this.move(e));
    c.addEventListener('pointerup', (e) => this.up(e));
    c.addEventListener('pointercancel', (e) => this.pointers.delete(e.pointerId));
    c.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    // Safari on a Mac reports a pinch on the trackpad with events of its own, not as a wheel. With
    // fingers on a screen they come as well, next to the pointers.
    let spread = 1;
    c.addEventListener('gesturestart', (e) => {
      e.preventDefault();
      spread = 1;
    });
    c.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      if (!this.pointers.size) this.zoom(e.scale / spread, this.local(e));
      spread = e.scale;
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('blur', () => c.classList.remove('kv-by-pointer'));
  }

  local(e) {
    const box = this.canvas.getBoundingClientRect();
    return { x: e.clientX - box.left + this.off.x, y: e.clientY - box.top + this.off.y };
  }

  down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    // A ring around the whole map is only wanted when it was reached with the keyboard.
    this.canvas.classList.add('kv-by-pointer');
    this.canvas.focus({ preventScroll: true });
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // the pointer is already gone
    }
    const p = this.local(e);
    this.pointers.set(e.pointerId, p);
    this.anim = null;
    if (this.pointers.size === 1) this.press = { ...p, at: performance.now(), moved: false };
    else this.press = null;
  }

  move(e) {
    const last = this.pointers.get(e.pointerId);
    const p = this.local(e);
    if (!last) {
      const at = this.toWorld(p.x, p.y);
      this.canvas.style.cursor = this.stationAt(p.x, p.y, 12) || this.roads?.roadAt(at.x, at.z, 12) >= 0 ? 'pointer' : '';
      return;
    }
    if (this.pointers.size === 2) this.pinch(e.pointerId, p);
    else if (this.press && !this.press.moved && Math.hypot(p.x - this.press.x, p.y - this.press.y) < 6) return;
    else {
      if (this.press) this.press.moved = true;
      this.canvas.style.cursor = 'grabbing';
      this.pan(p.x - last.x, p.y - last.y);
      this.onMove?.();
    }
    this.pointers.set(e.pointerId, p);
  }

  pinch(id, p) {
    const [a, b] = [...this.pointers];
    const other = a[0] === id ? b[1] : a[1], mine = this.pointers.get(id);
    const before = Math.hypot(mine.x - other.x, mine.y - other.y), after = Math.hypot(p.x - other.x, p.y - other.y);
    const mid = { x: (mine.x + other.x) / 2, y: (mine.y + other.y) / 2 };
    const world = this.toWorld(mid.x, mid.y);
    const now = { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 };
    this.set(this.holding(world, this.view.k * (after / Math.max(10, before)), now));
  }

  up(e) {
    if (!this.pointers.delete(e.pointerId)) return;
    this.canvas.style.cursor = '';
    const press = this.press;
    this.press = null;
    if (!press || press.moved || performance.now() - press.at > 600) return;
    const p = this.local(e);
    const tapped = this.tapped;
    clearTimeout(this.waiting);
    // A second tap right after the first zooms in, so a single tap waits a moment.
    if (tapped && performance.now() - tapped.at < 300 && Math.hypot(p.x - tapped.x, p.y - tapped.y) < 30) {
      this.tapped = null;
      this.zoom(2, p, true);
      return;
    }
    this.tapped = { ...p, at: performance.now() };
    const reach = e.pointerType === 'mouse' ? 12 : 22;
    this.waiting = setTimeout(() => {
      const hit = this.stationAt(p.x, p.y, reach);
      this.onTap?.({ ...this.toWorld(p.x, p.y), station: hit, reach });
    }, 260);
  }

  wheel(e) {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1;
    // Trackpads report a pinch as a wheel with the control key and small steps.
    const step = e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0017);
    this.zoom(Math.exp(-clamp(step, -0.7, 0.7)), this.local(e));
  }

  stationAt(px, py, reach) {
    let best = null, near = reach;
    for (const s of this.spots) {
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < near) [best, near] = [s.st, d];
    }
    return best;
  }

  // Stops a waiting tap, when the screen is closed.
  rest() {
    clearTimeout(this.waiting);
    this.pointers.clear();
    this.tapped = null;
    this.anim = null;
  }

  // ---------- pictures ----------

  // The whole valley, seen from far. A small phone without the city gets it a little smaller: that is
  // sharp enough there, and needs only half of the memory.
  loadBase() {
    if (this.baseAsked) return;
    this.baseAsked = true;
    fetch(dataUrl('map.webp'))
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((blob) => bitmapOf(blob, this.game.lite && Math.min(innerWidth, innerHeight) < 500 ? 2000 : 0))
      .then((image) => {
        this.base = image;
        this.dirty = true;
      })
      .catch((e) => {
        console.warn('map picture', e.message);
        this.baseAsked = false;
      });
  }

  // The tiles in view, the middle ones first. Gives the ones that have a picture.
  gather() {
    this.frame++;
    if (this.view.k < CLOSE) return [];
    const a = this.toWorld(0, 0), b = this.toWorld(this.w, this.h);
    const want = [];
    for (let tx = Math.floor(a.x / TILE); tx <= Math.floor(b.x / TILE); tx++) {
      for (let tz = Math.floor(a.z / TILE); tz <= Math.floor(b.z / TILE); tz++) if (inWorld(tx, tz)) want.push([tx, tz]);
    }
    const mid = this.toWorld(this.middle.x, this.middle.y);
    const gap = ([tx, tz]) => Math.hypot((tx + 0.5) * TILE - mid.x, (tz + 0.5) * TILE - mid.z);
    want.sort((p, q) => gap(p) - gap(q));
    const out = [];
    for (const [tx, tz] of want.slice(0, HELD)) {
      const key = tileKey(tx, tz);
      let tile = this.tiles.get(key);
      if (!tile) this.tiles.set(key, (tile = { tx, tz, key, picture: null, used: 0, asking: false, retry: 0, fails: 0 }));
      tile.used = this.frame;
      if (tile.picture) out.push(tile);
      else if (!tile.asking && this.asking < AT_ONCE && tile.retry < performance.now()) this.ask(tile);
    }
    this.missing = want.length - out.length;
    return out;
  }

  async ask(tile) {
    const { game } = this;
    // The city keeps a picture of every tile close by; that one costs nothing. Without a city the
    // map has a helper of its own.
    const ready = game.world?.tiles?.get?.(tile.key)?.image;
    const maker = game.world?.near?.length ? game.world : (game.pictures ??= new Pictures());
    tile.asking = true;
    this.asking++;
    try {
      const image = ready?.width ? await paperCopy(ready) : await maker.mapImage(tile.tx, tile.tz, 512, true);
      if (image) {
        tile.picture = image;
        this.dirty = true;
        this.forget();
      } else {
        // The workers were busy, or there is no such tile.
        tile.retry = performance.now() + Math.min(4000, 150 * ++tile.fails);
      }
    } catch {
      tile.retry = performance.now() + 5000;
    }
    tile.asking = false;
    this.asking--;
  }

  forget() {
    const held = [...this.tiles.values()].filter((t) => t.picture);
    if (held.length <= HELD) return;
    held.sort((a, b) => a.used - b.used);
    for (const t of held.slice(0, held.length - HELD)) {
      t.picture.close?.(); // gives the memory back at once
      this.tiles.delete(t.key);
    }
  }

  // ---------- drawing ----------

  update(dt) {
    this.watch(performance.now());
    this.resize();
    if (!this.w || !this.network) return;
    if (this.anim) this.glide(dt);
    this.loadBase();
    // Tiles that were refused are asked for again, although nothing else changed.
    if (this.view.k >= CLOSE && this.missing && this.asking < AT_ONCE && (this.again = (this.again ?? 0) - dt) <= 0) {
      this.again = 0.25;
      this.gather();
    }
    const now = performance.now();
    if (this.dirty && !this.shift(now)) {
      this.dirty = this.tinted = false;
      this.draw(now - this.moved > REST);
      this.drew = performance.now() - now;
    } else if (this.tinted && !this.dirty) {
      this.tinted = false;
      if (this.kept) this.tint();
      else this.draw(true);
    }
    this.roads?.move(dt);
  }

  // How long a drawing holds up the page: its own time, or how late the picture after it came.
  watch(now) {
    const gap = now - this.seenAt;
    this.seenAt = now;
    if (!(gap < 700)) this.beat = 17;
    else if (this.drew === undefined) this.beat += (Math.min(gap, 70) - this.beat) * 0.1;
    else this.cost += (Math.max(this.drew, gap - this.beat - 6) - this.cost) * 0.3;
    this.drew = undefined;
  }

  // On a slow device a moving map is not drawn anew for every picture: the last drawing is moved and
  // stretched, until the map rests or too little of it is left to see. Gives true if that was done.
  shift(now) {
    const { shown, view, last, w, h } = this;
    if (view.x !== last.x || view.z !== last.z || view.k !== last.k) this.moved = now;
    Object.assign(last, view);
    if (this.cost < HEAVY || !shown || now - this.moved > REST) return false;
    const s = view.k / shown.k;
    const x = (w / 2) * (1 - s) + (shown.x - view.x) * view.k, y = (h / 2) * (1 - s) + (shown.z - view.z) * view.k;
    const left = Math.max(0, Math.min(w, x + w * s) - Math.max(0, x)) * Math.max(0, Math.min(h, y + h * s) - Math.max(0, y));
    if (left < w * h * (this.cost > 30 ? 0.62 : 0.78) || s > 2.1) return false;
    this.off = { x, y };
    this.canvas.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    return true;
  }

  glide(dt) {
    const a = this.anim;
    a.t = Math.min(1, a.t + dt / 0.32);
    const t = 1 - (1 - a.t) ** 3;
    const k = a.from.k * (a.to.k / a.from.k) ** t;
    // While zooming, the place moves in step with the size of the view, so it does not swing out.
    const zooming = Math.abs(a.to.k / a.from.k - 1) > 0.02;
    const u = zooming ? (1 / a.from.k - 1 / k) / (1 / a.from.k - 1 / a.to.k) : t;
    Object.assign(this.view, { x: mix(a.from.x, a.to.x, u), z: mix(a.from.z, a.to.z, u), k });
    if (a.t >= 1) this.anim = null;
    this.dirty = true;
  }

  // Sizes that grow with the zoom.
  sizes() {
    const zoom = Math.log2(this.view.k / 0.02);
    const line = clamp(3.1 + 1.25 * zoom, 2.2, 9);
    const dot = clamp(2.4 + 0.85 * zoom, 1.8, 6);
    return { line, dot };
  }

  // rests: the map does not move just now. Then it can be that soon only the roads get other colours.
  draw(rests) {
    const { g, w, h } = this;
    this.shown = { ...this.view };
    if (this.off.x || this.off.y || this.canvas.style.transform) {
      this.off = { x: 0, y: 0 };
      this.canvas.style.transform = '';
    }
    g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    g.fillStyle = LAND;
    g.fillRect(0, 0, w, h);
    this.drawGround();
    const size = this.sizes();
    this.cover.fill(0);
    this.boxes.length = 0;
    this.drawLines(size);
    if (this.routeShape) this.drawRoute(size);
    this.roads?.prepare();
    this.kept = rests && this.roads?.kind === 'jams';
    if (this.kept) this.emptySheet('under').drawImage(this.canvas, 0, 0);
    this.roads?.paint();
    if (this.kept) this.g = this.emptySheet('over');
    this.drawStations(size);
    this.drawMarks();
    this.drawNames(size);
    this.drawPlayer();
    this.drawScale();
    this.g = g;
    if (this.kept) this.lay(this.over);
    else if (!this.roads && this.under) this.dropSheets();
  }

  // The time of day plays or is dragged: the roads get other colours, all the rest stays. Drawing the whole map for that would take many times as long.
  tint() {
    const { g, w, h, insets: { left, bottom } } = this;
    g.save();
    g.beginPath();
    g.rect(left, 0, w - left, h - bottom + ROUND); // nobody sees what the panel covers
    g.clip();
    this.lay(this.under);
    this.roads.paint();
    this.lay(this.over);
    g.restore();
  }

  // A sheet as large as the map. Gives the brush for it.
  emptySheet(name) {
    const { width, height } = this.canvas;
    const g = (this[name] ??= document.createElement('canvas').getContext('2d', { alpha: name === 'over' }));
    if (g.canvas.width !== width || g.canvas.height !== height) Object.assign(g.canvas, { width, height });
    else if (name === 'over') {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, width, height);
    }
    if (name === 'over') g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    // What the parts of the map find on the big canvas when it is their turn
    return Object.assign(g, { lineJoin: 'round', lineCap: 'round', textAlign: 'center', textBaseline: 'middle' });
  }

  lay(sheet) {
    const { g } = this;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(sheet.canvas, 0, 0);
    g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
  }

  // Gives the memory of the sheets back.
  dropSheets() {
    for (const { canvas } of [this.under, this.over]) canvas.width = canvas.height = 0;
    this.under = this.over = null;
  }

  drawGround() {
    const { g, view } = this;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'medium';
    if (this.base) {
      const a = this.toScreen(WORLD.x0, WORLD.z0);
      // Close up the far picture is only a faint stand-in until the sharp ones arrive.
      g.globalAlpha = clamp(1.3 - view.k * 1.8, 0.4, 1);
      g.drawImage(this.base, a.x, a.y, (WORLD.x1 - WORLD.x0) * view.k, (WORLD.z1 - WORLD.z0) * view.k);
      g.globalAlpha = 1;
    }
    const snap = (v) => Math.round(v * this.ratio) / this.ratio; // on whole dots, so no seams show
    for (const tile of this.gather()) {
      const a = this.toScreen(tile.tx * TILE, tile.tz * TILE), b = this.toScreen((tile.tx + 1) * TILE, (tile.tz + 1) * TILE);
      const x = snap(a.x), y = snap(a.y);
      g.drawImage(tile.picture, x, y, snap(b.x) - x, snap(b.y) - y);
    }
    if (this.back) {
      g.fillStyle = 'rgb(245 242 234 / 0.45)';
      g.fillRect(0, 0, this.w, this.h);
    }
  }

  // Screen points of a line, and the squares it covers, so that names keep off it.
  project(shape, width) {
    const { path, nx, nz, sx, sy } = shape;
    const { x, z, k } = this.view;
    const cx = this.w / 2, cy = this.h / 2;
    // Fewer points when far out; worked out once for each step of zoom.
    const level = Math.ceil(Math.log2(k) * 2);
    let at = shape.levels.get(level);
    if (!at) shape.levels.set(level, (at = simplify(path.x, path.z, 0.7 / 2 ** (level / 2), shape.keep)));
    shape.at = at;
    for (let j = 0; j < at.length; j++) {
      const i = at[j];
      sx[j] = cx + (path.x[i] - x) * k + nx[i] * width;
      sy[j] = cy + (path.z[i] - z) * k + nz[i] * width;
      if (j) this.mark(sx[j - 1], sy[j - 1], sx[j], sy[j]);
    }
  }

  mark(x0, y0, x1, y1) {
    const across = Math.ceil(this.w / CELL), down = Math.ceil(this.h / CELL);
    const steps = Math.min(400, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / CELL) || 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.floor(mix(x0, x1, i / steps) / CELL), y = Math.floor(mix(y0, y1, i / steps) / CELL);
      if (x >= 0 && y >= 0 && x < across && y < down) this.cover[y * across + x] = 1;
    }
  }

  // Adds the points from..to of a line to the path. Pieces off the screen are left out.
  trace(shape, from = 0, to = shape.at.length - 1) {
    const { g, w, h } = this;
    const { sx, sy } = shape;
    const edge = 20;
    let drawing = false;
    for (let j = from + 1; j <= to; j++) {
      const x0 = sx[j - 1], y0 = sy[j - 1], x1 = sx[j], y1 = sy[j];
      if ((x0 < -edge && x1 < -edge) || (y0 < -edge && y1 < -edge) || (x0 > w + edge && x1 > w + edge) || (y0 > h + edge && y1 > h + edge)) {
        drawing = false;
        continue;
      }
      if (!drawing) g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      drawing = true;
    }
  }

  drawLines({ line: width }) {
    const { g, marks } = this;
    const faded = (i) => this.back && marks.line !== i;
    // The picked line is drawn last, on top of the others.
    const order = [...this.lines].sort((a, b) => (a.line.index === marks.line) - (b.line.index === marks.line));
    g.lineJoin = 'round';
    g.lineCap = 'round';
    for (const shape of order) this.project(shape, width);
    for (const shape of order) {
      const i = shape.line.index;
      const wide = marks.line === i ? width + 1.5 : width;
      g.beginPath();
      this.trace(shape);
      g.strokeStyle = WHITE;
      g.lineWidth = wide + (this.view.k > 0.03 ? 3 : 2);
      // Where two lines run side by side, a thinner edge keeps both colours whole.
      if (shape.line.id === 'AG' || shape.line.id === 'SP') g.lineWidth = wide + 1.6;
      if (shape.line.id !== 'SP') g.stroke();
    }
    for (const shape of order) {
      const i = shape.line.index;
      g.beginPath();
      this.trace(shape);
      g.strokeStyle = faded(i) ? shape.pale : shape.line.color;
      g.lineWidth = marks.line === i ? width + 1.5 : width;
      g.stroke();
      this.drawTunnels(shape, width);
    }
  }

  // Under ground the line carries a dashed white thread.
  drawTunnels(shape, width) {
    const { g } = this;
    const { path } = shape;
    if (!path.deep.length || width < 3) return;
    g.beginPath();
    for (const [a, b] of path.deep) {
      // The tunnel mouths are among the points that were kept.
      const from = shape.at.indexOf(path.index(a)), to = shape.at.indexOf(Math.min(path.s.length - 1, path.index(b) + 1));
      this.trace(shape, from, to);
    }
    g.setLineDash([width * 0.7, width * 1.5]);
    g.lineCap = 'butt';
    g.strokeStyle = 'rgb(255 255 255 / 0.85)';
    g.lineWidth = Math.max(1, width * 0.3);
    g.stroke();
    g.setLineDash([]);
    g.lineCap = 'round';
  }

  polyline(points) {
    const { g } = this;
    for (let i = 0; i < points.length; i += 2) {
      const p = this.toScreen(points[i], points[i + 1]);
      g[i ? 'lineTo' : 'moveTo'](p.x, p.y);
    }
  }

  drawRoute({ line: width }) {
    const { g, routeShape: shape } = this;
    const wide = Math.max(5, width + 1);
    for (const [extra, color] of [[7, INK], [4, WHITE], [0, null]]) {
      for (const ride of shape.rides) {
        g.beginPath();
        this.polyline(ride.pts);
        g.strokeStyle = color ?? ride.color;
        g.lineWidth = wide + extra;
        g.stroke();
      }
    }
    // Walks are dotted.
    for (const [extra, color] of [[4, WHITE], [0, INK]]) {
      g.beginPath();
      for (const walk of shape.walks) this.polyline(walk);
      g.setLineDash([0.1, 9]);
      g.strokeStyle = color;
      g.lineWidth = 5 + extra;
      g.stroke();
      g.setLineDash([]);
    }
    for (const ride of shape.rides) {
      for (let i = 2; i < ride.pts.length; i += 2) {
        const a = this.toScreen(ride.pts[i - 2], ride.pts[i - 1]), b = this.toScreen(ride.pts[i], ride.pts[i + 1]);
        this.mark(a.x, a.y, b.x, b.y);
      }
    }
  }

  seen(x, y, edge = 30) {
    return x > -edge && y > -edge && x < this.w + edge && y < this.h + edge;
  }

  // A round dot, or a short bar where two lines stop side by side.
  drawStations({ line, dot }) {
    const { g, marks, routeShape: route } = this;
    const small = this.roads && this.view.k < 0.04; // from so far away the dots would only hide the roads
    this.spots.length = 0;
    for (const s of this.stations) {
      const p = this.toScreen(s.wx, s.wz);
      s.x = p.x;
      s.y = p.y;
      s.seen = !small && this.seen(p.x, p.y);
      s.on = route ? route.stations.has(s.st.id) : !this.back || s.st.stops.some((q) => q.l === marks.line);
      s.key = !!route?.marks.has(s.st.id) || !!marks.station?.includes(s.st.id);
      s.r = s.key ? Math.max(4.5, dot + 2) : s.interchange ? Math.max(3.2, dot + 1.3) : dot;
    }
    if (small) return;
    this.drawHubs(dot);
    for (const s of [...this.stations].sort((a, b) => a.on - b.on || a.key - b.key || a.interchange - b.interchange)) {
      if (!s.seen) continue;
      const half = s.trunk ? line / 2 : 0;
      const nx = -s.tz * half, ny = s.tx * half;
      const ring = s.interchange || s.key ? Math.max(1.6, s.r * 0.42) : Math.max(1.1, s.r * 0.32);
      g.globalAlpha = s.on || s.key ? 1 : 0.4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(s.x - nx, s.y - ny);
      g.lineTo(s.x + nx + 0.01, s.y + ny);
      g.strokeStyle = INK;
      g.lineWidth = s.r * 2 + ring;
      g.stroke();
      g.strokeStyle = WHITE;
      g.lineWidth = Math.max(1, s.r * 2 - ring);
      g.stroke();
      g.globalAlpha = 1;
      this.spots.push(s);
      const r = s.r + ring / 2;
      this.boxes.push([s.x - r - Math.abs(nx), s.y - r - Math.abs(ny), s.x + r + Math.abs(nx), s.y + r + Math.abs(ny)]);
      if (marks.station?.includes(s.st.id)) this.ring(s.x, s.y, s.r + 7);
    }
  }

  ring(x, y, r) {
    const { g } = this;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.stroke();
  }

  // Joins the parts of a station that are some steps apart.
  drawHubs(dot) {
    const { g } = this;
    g.lineCap = 'round';
    for (const hub of this.hubs) {
      if (hub.length < 2) continue;
      g.globalAlpha = hub.some((st) => this.stations[st.id].on) ? 1 : 0.3;
      g.beginPath();
      for (let i = 1; i < hub.length; i++) {
        const a = this.stations[hub[i - 1].id], b = this.stations[hub[i].id];
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
      }
      g.strokeStyle = INK;
      g.lineWidth = dot + 2.4;
      g.stroke();
      g.strokeStyle = WHITE;
      g.lineWidth = Math.max(1, dot - 1);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  // ---------- landmarks and pins ----------

  drawMarks() {
    const { g, view } = this;
    this.shownLandmarks = [];
    if (view.k >= 0.028) {
      const half = view.k > 0.12 ? 10 : 8;
      for (const m of LANDMARKS) {
        const p = this.toScreen(m.x, m.z);
        if (!this.seen(p.x, p.y)) continue;
        g.globalAlpha = this.routeShape || this.roads ? 0.6 : 1;
        g.fillStyle = INK;
        g.strokeStyle = WHITE;
        g.lineWidth = 1.5;
        g.beginPath();
        g.roundRect(p.x - half, p.y - half, half * 2, half * 2, 5);
        g.fill();
        g.stroke();
        g.save();
        g.translate(p.x - half * 0.8, p.y - half * 0.8);
        g.scale(half / 10, half / 10);
        g.lineWidth = 1.35;
        g.stroke(this.glyphs.get(m.id) ?? this.glyphs.get('merdeka118'));
        g.restore();
        g.globalAlpha = 1;
        this.boxes.push([p.x - half, p.y - half, p.x + half, p.y + half]);
        this.shownLandmarks.push({ m, x: p.x, y: p.y, r: half });
      }
    }
    this.pins = [];
    const { start, end } = this.marks;
    if (start && !start.here) this.pin(start, false);
    if (end) this.pin(end, true);
  }

  // A drop shaped pin for the destination, a round one for the start.
  pin(place, isEnd) {
    const { g } = this;
    const { x, y } = this.toScreen(place.x, place.z);
    const top = isEnd ? y - 26 : y;
    g.beginPath();
    if (isEnd) {
      g.moveTo(x, y);
      g.bezierCurveTo(x - 4, y - 10, x - 12, y - 16, x - 12, top);
      g.arc(x, top, 12, Math.PI, 0);
      g.bezierCurveTo(x + 12, y - 16, x + 4, y - 10, x, y);
    } else g.arc(x, y, 9, 0, Math.PI * 2);
    g.fillStyle = isEnd ? INK : WHITE;
    g.fill();
    g.strokeStyle = isEnd ? WHITE : INK;
    g.lineWidth = isEnd ? 2 : 3;
    g.stroke();
    g.beginPath();
    g.arc(x, top, isEnd ? 4.5 : 3.5, 0, Math.PI * 2);
    g.fillStyle = isEnd ? WHITE : INK;
    g.fill();
    this.boxes.push(isEnd ? [x - 13, y - 39, x + 13, y] : [x - 11, y - 11, x + 11, y + 11]);
    this.pins.push({ place, x, y: top, r: isEnd ? 13 : 11 });
  }

  // ---------- names ----------

  widthOf(text, font) {
    const key = `${font}|${text}`;
    let w = this.widths.get(key);
    if (w === undefined) {
      this.g.font = font;
      this.widths.set(key, (w = this.g.measureText(text).width));
    }
    return w;
  }

  free(box) {
    if (box[0] < 2 || box[1] < 2 || box[2] > this.w - 2 || box[3] > this.h - 2) return false;
    for (const b of this.boxes) if (box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]) return false;
    return true;
  }

  // How much of a box lies on lines.
  covered([x0, y0, x1, y1]) {
    const across = Math.ceil(this.w / CELL);
    let n = 0;
    for (let y = Math.max(0, Math.floor(y0 / CELL)); y * CELL < y1; y++) {
      for (let x = Math.max(0, Math.floor(x0 / CELL)); x * CELL < x1 && x < across; x++) n += this.cover[y * across + x] ?? 0;
    }
    return n;
  }

  // The best free place for a box of w x h next to a point of radius r. side: 1 if the line there
  // runs up and down (names go left or right of it), else above or below.
  place(x, y, r, w, h, side) {
    const gap = r + 4, d = r * 0.7 + 2;
    const right = [x + gap, y - h / 2], left = [x - gap - w, y - h / 2], below = [x - w / 2, y + gap - 2], above = [x - w / 2, y - gap - h + 2];
    const corners = [[x + d, y - d - h], [x + d, y + d], [x - d - w, y - d - h], [x - d - w, y + d]];
    const spots = side ? [right, left, ...corners, below, above] : [below, above, ...corners, right, left];
    let best = null, least = Infinity;
    for (let i = 0; i < spots.length; i++) {
      const [px, py] = spots[i];
      const box = [px, py, px + w, py + h];
      if (!this.free(box)) continue;
      const score = this.covered(box) * 2 + i * 0.7;
      if (score < least) [best, least] = [box, score];
    }
    return best;
  }

  // A name with its paper edge is painted once and then stamped; painting it anew is slow.
  label(text, box, font, color = INK, halo = 4) {
    const key = `${text}|${font}|${color}|${this.ratio}`;
    let stamp = this.stamps.get(key);
    if (!stamp) {
      if (this.stamps.size > 700) this.stamps.clear();
      const size = Number(/([\d.]+)px/.exec(font)[1]);
      const w = Math.ceil(this.widthOf(text, font)) + 10, h = Math.ceil(size) + 10;
      stamp = document.createElement('canvas');
      stamp.width = Math.ceil(w * this.ratio);
      stamp.height = Math.ceil(h * this.ratio);
      const g = stamp.getContext('2d');
      g.scale(this.ratio, this.ratio);
      g.font = font;
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.strokeStyle = 'rgb(248 246 239 / 0.94)';
      g.lineWidth = halo;
      g.strokeText(text, 5, h / 2 + 0.5);
      g.fillStyle = color;
      g.fillText(text, 5, h / 2 + 0.5);
      this.stamps.set(key, stamp);
    }
    const x = box[0] - 4, y = (box[1] + box[3] - stamp.height / this.ratio) / 2;
    this.g.drawImage(stamp, Math.round(x * this.ratio) / this.ratio, Math.round(y * this.ratio) / this.ratio,
      stamp.width / this.ratio, stamp.height / this.ratio);
  }

  stationName(s, strong) {
    if (!s.seen || this.named.has(s.named)) return;
    const size = strong ? 13.5 : 12;
    const font = `${strong ? 700 : 500} ${size}px ${FONT}`;
    const codes = this.view.k >= 0.35 ? Object.keys(s.st.codes) : [];
    const code = codes.length ? Object.values(s.st.codes).join(' ') : '';
    const codeFont = `600 10px ${FONT}`;
    const extra = code ? this.widthOf(code, codeFont) + 11 : 0;
    const w = this.widthOf(s.st.name, font) + 3 + extra;
    let box = this.place(s.x, s.y, s.r + (s.trunk ? 3 : 0), w, size + 3, Math.abs(s.tz) >= Math.abs(s.tx));
    // The ends of the chosen route are always named.
    if (!box && s.key) box = [s.x + s.r + 4, s.y - 8, s.x + s.r + 4 + w, s.y + 8];
    if (!box) return;
    this.boxes.push(box);
    this.named.add(s.named);
    this.label(s.st.name, box, font, s.on || s.key ? INK : '#66737c');
    if (code) this.codeTag(code, codes[0], box[2] - extra + 4, (box[1] + box[3]) / 2, codeFont, extra - 4);
  }

  codeTag(code, lineId, x, y, font, w) {
    const { g } = this;
    const color = this.network.lines.find((l) => l.id === lineId)?.color ?? INK;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y - 7, w, 14, 4);
    g.fill();
    g.font = font;
    g.fillStyle = textOn(color);
    g.textAlign = 'center';
    g.fillText(code, x + w / 2, y + 0.5);
  }

  // The line codes beside both ends of every line.
  lineTags(size) {
    const { g, marks } = this;
    const font = `700 11px ${FONT}`;
    for (const end of this.ends) {
      const s = this.stations[end.st.id];
      if (!s.seen) continue;
      const w = this.widthOf(end.line.id, font) + 10, h = 16;
      let box = null;
      for (const turn of [0, 0.9, -0.9, Math.PI / 2, -Math.PI / 2, 2.3, -2.3]) {
        const c = Math.cos(turn), sn = Math.sin(turn);
        const dx = end.dx * c - end.dz * sn, dz = end.dx * sn + end.dz * c;
        const away = size.dot + 6 + Math.abs(dx) * (w / 2) + Math.abs(dz) * (h / 2);
        const x = s.x + dx * away, y = s.y + dz * away;
        const at = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
        if (this.free(at)) {
          box = at;
          break;
        }
      }
      if (!box) continue;
      this.boxes.push(box);
      g.globalAlpha = this.back && marks.line !== end.line.index ? 0.45 : 1;
      g.fillStyle = end.line.color;
      g.strokeStyle = WHITE;
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(box[0], box[1], w, h, 4);
      g.fill();
      g.stroke();
      g.font = font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = textOn(end.line.color);
      g.fillText(end.line.id, box[0] + w / 2, box[1] + h / 2 + 0.5);
      g.globalAlpha = 1;
    }
  }

  // The order decides who gets room first.
  drawNames(size) {
    const k = this.view.k;
    this.named = new Set();
    for (const s of this.stations) s.named ??= `${s.st.hub} ${s.st.name}`;
    for (const s of this.stations) if (s.key) this.stationName(s, true);
    this.pinNames();
    this.roads?.names();
    this.lineTags(size);
    for (const s of this.stations) if (s.interchange && s.on && k >= 0.014) this.stationName(s, true);
    for (const s of this.stations) if (s.end && s.on && k >= 0.012) this.stationName(s, false);
    if (this.back) for (const s of this.stations) if (s.on && k >= 0.03) this.stationName(s, false);
    this.landmarkNames();
    for (const s of this.stations) if ((s.interchange || s.end) && k >= 0.014) this.stationName(s, s.interchange);
    if (k >= 0.045) for (const s of this.stations) this.stationName(s, false);
    this.areaNames();
  }

  // The destination is named under its pin, unless a station name says it already.
  pinNames() {
    for (const pin of this.pins) {
      const name = pin.place.name;
      if (!name || pin.place.station != null) continue;
      const font = `700 13.5px ${FONT}`;
      const w = this.widthOf(name, font) + 3;
      const box = this.place(pin.x, pin.y, pin.r, w, 17, true);
      if (!box) continue;
      this.boxes.push(box);
      this.label(name, box, font);
    }
  }

  landmarkNames() {
    if (this.view.k < 0.05 || this.routeShape) return;
    const font = `italic 600 12px ${FONT}`;
    for (const { m, x, y, r } of this.shownLandmarks) {
      const second = m.second && `italic 500 10px ${FONT}`;
      let box = second && this.place(x, y, r, Math.max(this.widthOf(m.name, font), this.widthOf(m.second, second)) + 4, 27, true);
      const both = !!box; // where only one name has room, it is the first
      box ||= this.place(x, y, r, this.widthOf(m.name, font) + 4, 15, true);
      if (!box) continue;
      this.boxes.push(box);
      this.label(m.name, both ? [box[0], box[1], box[2], box[1] + 15] : box, font, '#3d4d59');
      if (both) this.label(m.second, [box[0], box[1] + 14, box[2], box[3]], second, '#3d4d59');
    }
  }

  // Towns and quarters, faintly, where nothing else is.
  areaNames() {
    const k = this.view.k;
    if (k > 0.6) return;
    const most = k < 0.022 ? 1 : k < 0.07 ? 2 : 3; // cities first, then towns, then quarters
    for (const a of this.areas) {
      if (a.rank > most) break;
      const p = this.toScreen(a.x, a.z);
      if (!this.seen(p.x, p.y, 0)) continue;
      const font = `${a.rank ? 500 : 600} ${a.rank === 0 ? 17 : a.rank === 1 ? 15 : 13}px ${FONT}`;
      const w = this.widthOf(a.name, font) + 4;
      const box = [p.x - w / 2, p.y - 9, p.x + w / 2, p.y + 9];
      if (!this.free(box) || this.covered(box) > 1) continue;
      this.boxes.push(box);
      this.label(a.name, box, font, '#697680', 3);
    }
  }

  // ---------- you, and the scale ----------

  drawPlayer() {
    const { g } = this;
    if (this.nobody) return;
    const { x, y } = this.toScreen(this.player.x, this.player.z);
    if (!this.seen(x, y)) return;
    g.beginPath();
    g.arc(x, y, 19, 0, Math.PI * 2);
    g.fillStyle = 'rgb(255 198 43 / 0.33)';
    g.fill();
    g.strokeStyle = 'rgb(18 33 44 / 0.45)';
    g.lineWidth = 1;
    g.stroke();
    g.save();
    g.translate(x, y);
    g.rotate(this.player.turn);
    g.beginPath();
    g.moveTo(14, 0);
    g.lineTo(-9, -10);
    g.lineTo(-4, 0);
    g.lineTo(-9, 10);
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 3.5;
    g.strokeStyle = INK;
    g.stroke();
    g.fillStyle = GO;
    g.fill();
    g.restore();
  }

  // A bar that says how far things are.
  drawScale() {
    const { g, view, insets } = this;
    const most = 110 / view.k;
    const unit = 10 ** Math.floor(Math.log10(most));
    const metres = [5, 2, 1].map((n) => n * unit).find((v) => v <= most) ?? unit;
    const long = metres * view.k;
    // Bottom right; where a sheet covers the bottom, top left instead.
    const low = !insets.bottom;
    const x = low ? this.w - 16 - long : insets.left + 14;
    const y = low ? this.h - 28 : 28;
    const text = metres >= 1000 ? `${metres / 1000} km` : `${metres} m`;
    g.beginPath();
    g.moveTo(x, y - 5);
    g.lineTo(x, y);
    g.lineTo(x + long, y);
    g.lineTo(x + long, y - 5);
    g.lineCap = 'butt';
    g.lineJoin = 'miter';
    g.strokeStyle = WHITE;
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.stroke();
    this.label(text, [x + 4, y - 17, x + 60, y - 3], `600 11px ${FONT}`);
  }
}
