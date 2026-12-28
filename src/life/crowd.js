// Other people: walking in the streets, waiting on station platforms and riding in the trains.
// Everything here only moves people about. How they are drawn is in people.js.

import { LANDMARKS } from '../../shared/landmarks.js';
import { BRIDGE, COVERED, LINK, ONEWAY, PLACES, ROAD, ZEBRA } from '../../shared/kinds.js';
import { FLOOR, RUN, toWorld } from '../../shared/station.js';
import { clamp, ease, turnTo } from '../core/math.js';
import { DECK, layoutOf, seatsOf, waysOf } from '../transit/cars.js';
import { Crowd, FINE, PLAIN, SHAPES, SMALL, manyPeople } from './people.js';

// ---------- small helpers ----------

// The same number from 0 to 1 for the same input.
function hash(a, b = 0, c = 0, d = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683) ^ Math.imul(d | 0, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function numbers(seed) {
  let n = seed | 0;
  return () => hash(seed, n++);
}

// How busy the city is at an hour of the day, 0 to 1.
const DAY = [[0, 0.12], [1, 0.06], [5, 0.07], [6, 0.35], [7.2, 1], [9, 0.9], [10.3, 0.65], [12, 1], [14, 0.95], [15.3, 0.72], [17, 1], [19.5, 0.95], [21, 0.65], [22.5, 0.4], [24, 0.12]];

export function busyness(hours) {
  let i = 1;
  while (i < DAY.length - 1 && DAY[i][0] < hours) i++;
  const [a, b] = [DAY[i - 1], DAY[i]];
  return a[1] + ((b[1] - a[1]) * clamp(hours - a[0], 0, b[0] - a[0])) / (b[0] - a[0]);
}

const schoolTime = (h) => (h > 6.6 && h < 8.2) || (h > 12.4 && h < 14.4);
const officeTime = (h) => h > 7 && h < 19.5;

// ---------- the actors: bodies that can be borrowed ----------

const WHITE = 0xe6e3da, NAVY = 0x26324a, OLIVE = 0x58613f, TEAL = 0x2f6c80, KHAKI = 0x8d7e5e;

// Kinds: 0 man, 1 woman with headscarf, 2 woman with long hair, 3 shorts, 4 tourist, 5 backpack.
const EXTRA = [{ cap: true, bag: true, shorts: true }, { bag: true }];

// Bodies for some people. Every person on screen borrows one and keeps the clothes. Whoever is close
// gets a fine body as long as there are any, then come plain ones, and far away the simplest, of which
// there are only two kinds. near: how close is close, in metres. fine: how many fine ones of every kind.
class Cast {
  constructor(scene, max, materials, { shadows = false, spots = null, extra = 0, near = 13, fine = 8 } = {}) {
    const crowds = (level, shapes, room) => shapes.map((shape, k) => new Crowd(scene, shape, room(k), materials, { shadows, level }));
    const people = manyPeople(scene, max, materials, { shadows, level: PLAIN }), others = extra ? EXTRA : [];
    const plain = [...people, ...crowds(PLAIN, others, () => extra)], all = plain.reduce((n, c) => n + c.max, 0);
    this.levels = [crowds(FINE, fine ? [...SHAPES, ...others] : [], (k) => Math.min(plain[k].max, fine)), plain, crowds(SMALL, [{}, { dress: true }], () => all)];
    this.owners = this.levels.map((l) => l.map((c) => new Int16Array(c.max).fill(-1))); // who has a body
    this.top = this.levels.map((l) => l.map(() => 0)); // nobody has a body with this number or above
    this.reach = [near * near, (near * 1.6 + 10) ** 2];
    this.kinds = plain.length;
    this.used = plain.map((c) => new Uint8Array(c.max));
    this.looks = plain.map((c) => new Array(c.max).fill(null));
    this.level = plain.map((c) => new Int8Array(c.max).fill(-1)); // which body somebody has, -1: none
    this.slot = plain.map((c) => new Int16Array(c.max));
    this.outfits = people.map((c) => c.outfits);
    this.ox = this.oy = this.oz = 0;
    this.count = 0;
    this.spots = spots;
  }

  // Gives a number for somebody, or -1 when there are too many people.
  take(look) {
    let k = look.kind < this.kinds ? look.kind : 0;
    let i = this.used[k].indexOf(0);
    for (let other = 0; i < 0 && other < this.kinds; other++) i = this.used[(k = other)].indexOf(0);
    if (i < 0) return -1;
    this.used[k][i] = 1;
    this.count++;
    this.looks[k][i] = look;
    return k * 4096 + i;
  }

  release(h) {
    if (h < 0 || !this.used[h >> 12][h & 4095]) return;
    this.hide(h);
    this.used[h >> 12][h & 4095] = 0;
    this.count--;
  }

  // Everyone is placed relative to a point near the player, which keeps numbers small.
  origin(x, y, z) {
    this.ox = x;
    this.oy = y;
    this.oz = z;
  }

  set(h, x, y, z, turn, step, stride, sit) {
    if (h < 0) return;
    const k = h >> 12, i = h & 4095, [near, far] = this.reach;
    x -= this.ox;
    y -= this.oy;
    z -= this.oz;
    // A better body is kept a little longer, so that nobody changes back and forth.
    const d = x * x + y * y + z * z, had = this.level[k][i];
    const want = d < near * (had === FINE ? 1.3 : 1) ? FINE : d < far * (had === PLAIN || had === FINE ? 1.2 : 1) ? PLAIN : SMALL;
    if (want !== had) this.change(h, want);
    this.levels[this.level[k][i]][this.shape(k, this.level[k][i])].set(this.slot[k][i], x, y, z, turn, step % 6283.1853, stride, sit);
    this.spots?.add(x, y, z, turn, sit);
  }

  shape(k, level) {
    return level === SMALL ? (k === 1 ? 1 : 0) : k;
  }

  // Somebody gets a body of a level, or of a simpler one if none is free. There are simple ones for all.
  change(h, want) {
    const k = h >> 12, i = h & 4095, had = this.level[k][i];
    for (let level = want; level <= SMALL; level++) {
      if (level === had) return;
      const c = this.shape(k, level), slot = this.owners[level][c]?.indexOf(-1) ?? -1;
      if (slot < 0) continue;
      this.hide(h);
      this.owners[level][c][slot] = h;
      this.top[level][c] = Math.max(this.top[level][c], slot + 1);
      this.levels[level][c].dress(slot, this.looks[k][i]);
      this.level[k][i] = level;
      this.slot[k][i] = slot;
      return;
    }
  }

  hide(h) {
    if (h < 0) return;
    const k = h >> 12, i = h & 4095, had = this.level[k][i];
    if (had < 0) return;
    const c = this.shape(k, had), slot = this.slot[k][i];
    this.owners[had][c][slot] = -1;
    this.levels[had][c].hide(slot);
    this.level[k][i] = -1;
  }

  show() {
    this.levels.forEach((crowds, level) => crowds.forEach((c, k) => {
      const owners = this.owners[level][k], top = this.top[level];
      while (top[k] && owners[top[k] - 1] < 0) top[k]--;
      c.mesh.position.set(this.ox, this.oy, this.oz);
      c.show(top[k]);
    }));
  }
}

// What somebody looks like. where: 'street', 'station' or 'train'.
function lookFor(cast, seed, hours, { tourists = 0.03, school = 0.08 } = {}) {
  const r = (n) => hash(seed, n, 91);
  const k = r(1);
  let kind = k < 0.37 ? 0 : k < 0.68 ? 1 : k < 0.86 ? 2 : k < 0.94 ? 3 : 5;
  if (r(2) < tourists) kind = 4;
  const list = cast.outfits[kind === 4 ? 3 : kind === 5 ? 0 : kind];
  const base = list[Math.floor(r(3) * list.length)];
  const look = { kind, top: base.top, bottom: base.bottom, skin: base.skin, hair: base.hair };
  if (kind === 4) look.bottom = KHAKI;
  if (schoolTime(hours) && r(4) < school) uniform(look, r(5), r(6));
  else if (officeTime(hours) && r(4) < 0.45 && (kind === 0 || kind === 5)) {
    look.top = r(7) < 0.5 ? WHITE : r(7) < 0.8 ? 0xb9c9d8 : 0x8fa3bd;
    look.bottom = r(8) < 0.6 ? 0x23262d : NAVY;
  }
  return look;
}

// School uniforms: white shirts over navy or olive, girls often in white with a white headscarf.
function uniform(look, a, b) {
  look.top = WHITE;
  if (a < 0.45) {
    look.kind = 1;
    look.hair = WHITE;
    look.bottom = b < 0.6 ? TEAL : NAVY;
  } else {
    look.kind = a < 0.55 ? 2 : a < 0.8 ? 0 : 5;
    look.bottom = b < 0.5 ? NAVY : OLIVE;
  }
}

// ---------- where people can walk ----------

const GRID = 16; // metres, squares that roads are sorted into
const ENDS = 24; // metres, squares that line ends are sorted into
const STEP = 1.6; // metres between the points of a walking line
const AWAY = 1.1; // from the edge of a road to the middle of its walking line
const BAND = 0.32; // how far to either side of the line people walk
const REACH = 150; // lines are made this far from the player
const HOP = 23; // longest way from one line to the next, far enough to cross a wide road
// How many people like each class of road.
const LIKED = [0, 0, 1, 1, 0.9, 0.42, 0.1, 1.2, 0.7, 0.2, 0];

const cellKey = (i, j) => i * 100003 + j;

function put(map, key, value) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

// The walking lines beside the roads and along footpaths, made a few at a time near the player.
export class Walks {
  constructor(game) {
    this.game = game;
    this.tiles = new Map(); // key -> what was made from that tile
    this.roads = new Map(); // square -> pieces of road
    this.ends = new Map(); // square -> ends of walking lines
    this.lamps = new Map(); // square -> lamp posts, x and z
    this.lines = [];
    this.queue = []; // pieces of road that still need their lines
    this.version = 0;
    this.changed = new Map(); // square -> when a line end was last added there
    this.next = 1;
    this.at = { x: Infinity, z: Infinity };
    this.shops = []; // x, z of shops and places to eat
    this.schools = [];
    this.malls = [];
  }

  // Follows the tiles of the world: at most one new tile per call.
  sync(tiles) {
    for (const [key, made] of this.tiles) {
      let still = false;
      for (let i = 0; i < tiles.length; i++) if (tiles[i] === made.tile) still = true;
      if (!still) return this.remove(key);
    }
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (t.graph && !this.tiles.has(t.key)) return this.add(t);
    }
  }

  add(tile) {
    const made = { tile, roads: [], lamps: [], edges: [], lines: [], shops: [], schools: [], malls: [] };
    this.tiles.set(tile.key, made);
    for (const graph of [tile.graph, tile.walks]) if (graph) this.addGraph(made, graph);
    const L = tile.lamps;
    if (L) {
      for (let i = 0; i < L.length; i += 4) {
        const x = tile.ox + L[i], z = tile.oz + L[i + 2];
        const key = cellKey(Math.floor(x / GRID), Math.floor(z / GRID));
        const post = [x, z];
        put(this.lamps, key, post);
        made.lamps.push(key, post);
      }
    }
    const P = tile.places;
    if (P) {
      for (let i = 0; i < P.length; i += 4) {
        const kind = PLACES[P[i]];
        const list = kind === 'food' || kind === 'shop' ? made.shops : kind === 'school' ? made.schools : kind === 'mall' ? made.malls : null;
        list?.push(tile.ox + P[i + 2] / 10, tile.oz + P[i + 3] / 10);
      }
    }
    this.collect();
    this.at.x = Infinity;
  }

  addGraph(made, { edges: E, pts: P }) {
    for (let i = 0; i < E.length; i += 9) {
      const cls = E[i + 2], flags = E[i + 3], half = E[i + 5] / 20, first = E[i + 7], n = E[i + 8];
      const pts = P.subarray(first * 3, (first + n) * 3); // x, z, y
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let k = 0; k < n; k++) {
        x0 = Math.min(x0, pts[k * 3]); x1 = Math.max(x1, pts[k * 3]);
        z0 = Math.min(z0, pts[k * 3 + 1]); z1 = Math.max(z1, pts[k * 3 + 1]);
      }
      if (cls <= ROAD.service) this.addRoad(made, pts, n, half);
      // Nobody walks beside motorways, trunk roads or slip roads.
      if (cls > ROAD.trunk && cls <= ROAD.steps && !(flags & (LINK | COVERED))) made.edges.push({ cls, flags, half, pts, n, x0, z0, x1, z1, done: false, made });
    }
  }

  addRoad(made, pts, n, half) {
    for (let k = 1; k < n; k++) {
      const seg = { ax: pts[k * 3 - 3], az: pts[k * 3 - 2], ay: pts[k * 3 - 1], bx: pts[k * 3], bz: pts[k * 3 + 1], by: pts[k * 3 + 2], half };
      const pad = half + 1.5;
      for (let i = Math.floor((Math.min(seg.ax, seg.bx) - pad) / GRID); i <= Math.floor((Math.max(seg.ax, seg.bx) + pad) / GRID); i++) {
        for (let j = Math.floor((Math.min(seg.az, seg.bz) - pad) / GRID); j <= Math.floor((Math.max(seg.az, seg.bz) + pad) / GRID); j++) {
          const key = cellKey(i, j);
          put(this.roads, key, seg);
          made.roads.push(key, seg);
        }
      }
    }
  }

  remove(key) {
    const made = this.tiles.get(key);
    const drop = (map, list) => {
      for (let i = 0; i < list.length; i += 2) {
        const cell = map.get(list[i]);
        const at = cell?.indexOf(list[i + 1]) ?? -1;
        if (at >= 0) cell.splice(at, 1);
        if (cell && !cell.length) map.delete(list[i]);
      }
    };
    drop(this.roads, made.roads);
    drop(this.lamps, made.lamps);
    for (const line of made.lines) {
      line.alive = false;
      for (let end = 0; end < 2; end++) {
        const cell = this.ends.get(line.cells[end]);
        const at = cell?.findIndex((e) => e.line === line && e.end === end) ?? -1;
        if (at >= 0) cell.splice(at, 1);
      }
    }
    this.lines = this.lines.filter((l) => l.alive);
    this.queue = [];
    this.tiles.delete(key);
    this.collect();
    this.at.x = Infinity;
  }

  collect() {
    const all = [...this.tiles.values()];
    this.shops = all.flatMap((m) => m.shops);
    this.schools = all.flatMap((m) => m.schools);
    this.malls = all.flatMap((m) => m.malls);
  }

  // The road under a point, with `margin` metres to spare, or null.
  onRoad(x, z, y, margin) {
    const cell = this.roads.get(cellKey(Math.floor(x / GRID), Math.floor(z / GRID)));
    if (!cell) return null;
    for (let i = 0; i < cell.length; i++) {
      const s = cell[i];
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 ? clamp(((x - s.ax) * dx + (z - s.az) * dz) / l2, 0, 1) : 0;
      const ex = x - s.ax - dx * t, ez = z - s.az - dz * t;
      const near = s.half + margin;
      if (ex * ex + ez * ez < near * near && Math.abs(s.ay + (s.by - s.ay) * t - y) < 2.5) return s;
    }
    return null;
  }

  wall(x, z, r, y) {
    return this.game.world.solids.push(x, z, r, y + 0.45, y + 1.7).hit;
  }

  // Makes lines near the player until the time is used up. Gives true when nothing is left to do.
  work(x, z, until) {
    if (Math.hypot(x - this.at.x, z - this.at.z) > 25) {
      this.at.x = x;
      this.at.z = z;
      this.queue.length = 0;
      for (const made of this.tiles.values()) {
        for (const e of made.edges) if (!e.done && e.x1 > x - REACH && e.x0 < x + REACH && e.z1 > z - REACH && e.z0 < z + REACH) this.queue.push(e);
      }
      // Nearest last, because they are taken from the end.
      const far = (e) => Math.hypot((e.x0 + e.x1) / 2 - x, (e.z0 + e.z1) / 2 - z);
      this.queue.sort((a, b) => far(b) - far(a));
    }
    while (this.queue.length) {
      this.build(this.queue.pop());
      if (performance.now() > until) break;
    }
    return !this.queue.length;
  }

  build(e) {
    e.done = true;
    const walk = e.cls > ROAD.service;
    if (!walk) {
      this.side(e, -1);
      this.side(e, 1);
    } else this.side(e, 0);
  }

  // One side of a road (-1 left, 1 right), or the middle of a footpath (0).
  side(e, side) {
    const { pts, n, half } = e;
    const off = side * (half + AWAY);
    const points = [];
    // The road moved sideways, with the corners kept sharp.
    const moved = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let ux = pts[i * 3] - pts[a * 3], uz = pts[i * 3 + 1] - pts[a * 3 + 1], vx = pts[b * 3] - pts[i * 3], vz = pts[b * 3 + 1] - pts[i * 3 + 1];
      const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz);
      if (lu) (ux /= lu), (uz /= lu);
      if (lv) (vx /= lv), (vz /= lv);
      if (!lu) (ux = vx), (uz = vz);
      if (!lv) (vx = ux), (vz = uz);
      const l = Math.hypot(ux + vx, uz + vz) || 1;
      const mx = (ux + vx) / l, mz = (uz + vz) / l;
      const k = Math.min(1.8, 1 / Math.max(0.3, mx * ux + mz * uz)) * off;
      moved.push(pts[i * 3] - mz * k, pts[i * 3 + 1] + mx * k, pts[i * 3 + 2]);
    }
    for (let i = 1; i < n; i++) {
      const ax = moved[i * 3 - 3], az = moved[i * 3 - 2], ay = moved[i * 3 - 1];
      const dx = moved[i * 3] - ax, dz = moved[i * 3 + 1] - az, dy = moved[i * 3 + 2] - ay;
      const l = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.ceil(l / STEP));
      for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
        const t = k / steps;
        points.push(this.sample(e, side, ax + dx * t, az + dz * t, ay + dy * t, -dz / (l || 1), dx / (l || 1)));
      }
    }
    // A line of its own for every stretch, and for every crossing of a road.
    let run = [], cross = false;
    for (let i = 0; i <= points.length; i++) {
      const q = points[i];
      const on = q ? q.on : cross;
      if (!q || (run.length && on !== cross)) {
        if (q && cross) run.push(q);
        if (run.length > 1) this.line(e, side, run, cross);
        run = q && !cross ? [run[run.length - 1]] : [];
      }
      if (q) run.push(q);
      cross = on;
    }
  }

  // Checks one point of a line: not on a road, not in a wall, on firm ground.
  // (nx, nz) points to the right of the road. Gives [x, z, y, room to the sides] or null.
  sample(e, side, x, z, road, nx, nz) {
    const { terrain, solids } = this.game.world;
    const ground = terrain.at(x, z);
    const footpath = side === 0;
    if (!footpath && road - ground > 0.6) return null; // no walking on flyovers
    let y = footpath && road - ground > 0.3 ? road : solids.floor(x, z, ground + 0.3, 0.6);
    if (y === -Infinity) return null;
    const margin = footpath ? 0.15 : 0.62;
    // A marked crossing may be on the road, anything else must not.
    const crossing = footpath && !!(e.flags & ZEBRA) && !!this.onRoad(x, z, y, 0);
    let room = footpath ? clamp(e.half - 0.25, 0.05, 0.6) : BAND;
    if ((!crossing && this.onRoad(x, z, y, margin)) || this.wall(x, z, footpath ? 0.4 : 0.55, y)) {
      if (footpath) return null;
      // A narrow place, for example between a wall and the road: one behind the other.
      x -= nx * side * 0.25;
      z -= nz * side * 0.25;
      if (this.onRoad(x, z, y, 0.4) || this.wall(x, z, 0.3, y)) return null;
      room = 0.04;
    }
    const point = [x, z, y, room];
    point.on = crossing;
    return point;
  }

  line(e, side, run, cross) {
    const n = run.length;
    const pts = new Float32Array(n * 4);
    const s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pts.set(run[i], i * 4);
      if (i) s[i] = s[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
    }
    const len = s[n - 1];
    if (len < 2.5) return;
    const line = { id: this.next++, n, pts, s, len, side, cross, cls: e.cls, alive: true, links: [null, null], seen: [-1, -1], ways: new Map(), cells: [0, 0], mid: [0, 0], posts: [], weight: 0 };
    const m = n >> 1;
    line.mid[0] = pts[m * 4];
    line.mid[1] = pts[m * 4 + 1];
    line.weight = LIKED[e.cls] * this.liked(line.mid[0], line.mid[1]);
    this.posts(line);
    for (let end = 0; end < 2; end++) {
      const i = end ? n - 1 : 0;
      line.cells[end] = cellKey(Math.floor(pts[i * 4] / ENDS), Math.floor(pts[i * 4 + 1] / ENDS));
      put(this.ends, line.cells[end], { line, end });
      this.changed.set(line.cells[end], ++this.version);
    }
    this.lines.push(line);
    e.made.lines.push(line);
  }

  // Lamp posts on the line: how far along it, and on which side of its middle.
  posts(line) {
    const { pts, s, n } = line;
    for (let i = 1; i < n; i++) {
      const ax = pts[i * 4 - 4], az = pts[i * 4 - 3], dx = pts[i * 4] - ax, dz = pts[i * 4 + 1] - az;
      const l = s[i] - s[i - 1] || 1;
      const x = ax + dx / 2, z = az + dz / 2;
      const ci = Math.floor(x / GRID), cj = Math.floor(z / GRID);
      for (let a = ci - 1; a <= ci + 1; a++) {
        for (let b = cj - 1; b <= cj + 1; b++) {
          for (const [px, pz] of this.lamps.get(cellKey(a, b)) ?? []) {
            const u = ((px - ax) * dx + (pz - az) * dz) / l, v = ((pz - az) * dx - (px - ax) * dz) / l;
            if (u >= 0 && u < l && Math.abs(v) < 0.75) line.posts.push(s[i - 1] + u, v);
          }
        }
      }
    }
  }

  // How much more people like a place than an ordinary street: stations, sights, malls, shops.
  liked(x, z) {
    let w = 1;
    for (const st of this.game.network?.stations ?? []) {
      const d = Math.hypot(x - st.x, z - st.z);
      if (d < 220) w = Math.max(w, 2.6 - d / 140);
    }
    for (const m of LANDMARKS) if (Math.hypot(x - m.x, z - m.z) < m.r + 130) w = Math.max(w, 2);
    for (let i = 0; i < this.malls.length; i += 2) if (Math.hypot(x - this.malls[i], z - this.malls[i + 1]) < 110) w = Math.max(w, 2.2);
    let shops = 0;
    for (let i = 0; i < this.shops.length; i += 2) if (Math.abs(x - this.shops[i]) < 40 && Math.abs(z - this.shops[i + 1]) < 40) shops++;
    w += Math.min(0.8, shops * 0.1);
    return Math.hypot(x, z - 800) < 2600 ? w * 1.3 : w; // the middle of Kuala Lumpur
  }

  // Can one walk straight from here to there? Roads may be crossed, but not walked along.
  // Gives the metres of road on the way, or -1.
  way(ax, az, ay, bx, bz, by) {
    const dx = bx - ax, dz = bz - az;
    const l = Math.hypot(dx, dz);
    const steps = Math.ceil(l / 1.1);
    let on = 0, along = 0;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const road = this.onRoad(ax + dx * t, az + dz * t, ay + (by - ay) * t, 0.15);
      if (!road) continue;
      const rx = road.bx - road.ax, rz = road.bz - road.az;
      const cos = Math.abs(dx * rx + dz * rz) / (l * Math.hypot(rx, rz) || 1);
      on += l / steps;
      if (cos > 0.75) along += l / steps;
      if (along > 3 || on > 20) return -1;
    }
    // Three lines side by side must miss every wall.
    const nx = (-dz / l) * 0.3, nz = (dx / l) * 0.3;
    for (let k = -1; k <= 1; k++) {
      if (this.game.world.solids.clear(ax + nx * k, ay + 1, az + nz * k, bx + nx * k, by + 1, bz + nz * k) < 1) return -1;
    }
    return on;
  }

  // Where one can go on from the end of a line.
  links(line, end) {
    const i = end ? line.n - 1 : 0;
    const x = line.pts[i * 4], z = line.pts[i * 4 + 1], y = line.pts[i * 4 + 2];
    const ci = Math.floor(x / ENDS), cj = Math.floor(z / ENDS);
    let newest = 0;
    for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) newest = Math.max(newest, this.changed.get(cellKey(a, b)) ?? 0);
    const known = line.links[end];
    if (known && line.seen[end] >= newest && known.every(standing)) return known;
    const near = [];
    for (let a = ci - 1; a <= ci + 1; a++) {
      for (let b = cj - 1; b <= cj + 1; b++) {
        for (const o of this.ends.get(cellKey(a, b)) ?? []) {
          if (o.line === line || !o.line.alive) continue;
          const k = o.end ? o.line.n - 1 : 0;
          const d = Math.hypot(o.line.pts[k * 4] - x, o.line.pts[k * 4 + 1] - z);
          if (d < HOP && Math.abs(o.line.pts[k * 4 + 2] - y) < 2) near.push({ line: o.line, end: o.end, d, k, road: 0 });
        }
      }
    }
    near.sort((p, q) => p.d - q.d);
    const out = [];
    for (const o of near) {
      if (out.length >= 5) break;
      const { pts } = o.line;
      const key = o.line.id * 4 + o.end * 2 + end;
      let road = line.ways.get(key);
      if (road === undefined) line.ways.set(key, (road = o.d < 0.8 ? 0 : this.way(x, z, y, pts[o.k * 4], pts[o.k * 4 + 1], pts[o.k * 4 + 2])));
      o.road = road;
      if (road >= 0) out.push(o);
    }
    line.seen[end] = this.version;
    return (line.links[end] = out);
  }
}

const standing = (o) => o.line.alive;

// Writes the place and direction at s along a line into out: x, z, y, dx, dz, room.
function along(line, s, out) {
  const a = line.s;
  let lo = 0, hi = line.n - 2;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (a[m] <= s) lo = m;
    else hi = m - 1;
  }
  const p = line.pts, i = lo * 4;
  const l = a[lo + 1] - a[lo] || 1;
  const t = clamp((s - a[lo]) / l, 0, 1);
  const dx = p[i + 4] - p[i], dz = p[i + 5] - p[i + 1];
  out.x = p[i] + dx * t;
  out.z = p[i + 1] + dz * t;
  out.y = p[i + 2] + (p[i + 6] - p[i + 2]) * t;
  out.dx = dx / l;
  out.dz = dz / l;
  out.room = Math.min(p[i + 3], p[i + 7]);
  return out;
}

// ---------- people in the streets ----------

const WALK = 0, STAND = 1, KERBSIDE = 2, HOPPING = 3;
const NEAR = 110, GONE = 125, UNSEEN = 70; // metres
const BODY = 0.5; // room two people want between their middles

// A party is one to three people who walk or stand together.
const party = () => ({
  on: false, n: 1, h: [-1, -1, -1], phase: [0, 0, 0], x: 0, z: 0, y: 0, ex: 0, ez: 0, turn: 0,
  line: null, dir: 1, s: 0, r: 0, pace: 1.2, v: 0, step: 0, stride: 0, mode: WALK, timer: 0,
  x0: 0, z0: 0, y0: 0, x1: 0, z1: 0, y1: 0, len: 0, at: 0, road: false, next: null, end: 0, lights: null, need: 0,
  file: 0, narrow: 0, huddle: 0, face: 0, held: 0, ghost: 0, check: 0, spin: 0, roomOut: 0,
  kerb: 0, up: 0, // how high the pavement is below their feet, and how far they have stepped up to it
});

class Street {
  constructor(game, materials) {
    this.game = game;
    const max = game.quality.people;
    const parent = game.world.surface ?? game.scene;
    this.cast = new Cast(parent, Math.round(max * 1.5), materials, { shadows: !!game.quality.shadows, spots: game.spots, extra: Math.ceil(max * 0.15), near: game.quality.fine });
    this.max = max;
    this.walks = new Walks(game);
    this.parties = Array.from({ length: max }, party);
    this.count = 0; // people
    this.goal = 0;
    this.rand = numbers(4111);
    this.walkers = []; // people who are on a road right now, for the traffic
    this.marks = []; // the same objects, kept for the next frame
    this.dots = { x: new Float32Array(max * 3 + 8), z: new Float32Array(max * 3 + 8), own: new Int16Array(max * 3 + 8), n: 0 };
    this.near = [];
    this.sum = [];
    this.total = 0;
    this.sinceNear = 9;
    this.sinceSync = 9;
    this.shift = 0; // answers of avoid()
    this.meet = false;
    this.age = 0;
    this.settling = true;
    this.probe = { x: 0, z: 0, y: 0, dx: 1, dz: 0, room: BAND };
    this.seed = 0;
    this.turn = 0; // whose feet look for a pavement in this picture
  }

  clear() {
    for (const p of this.parties) if (p.on) this.drop(p);
    this.age = 0;
    this.settling = true;
    this.sinceNear = 9;
  }

  update(dt) {
    const { game, walks } = this;
    const { player } = game;
    this.age += dt;
    this.sinceSync += dt;
    if (this.settling || this.sinceSync > 0.3) {
      this.sinceSync = 0;
      walks.sync(game.world.nearTiles());
    }
    const done = walks.work(player.x, player.z, performance.now() + (this.settling ? 4 : 0.25));
    if (this.settling && ((done && walks.lines.length && this.age > 1) || this.age > 8)) this.settling = false;
    this.sinceNear += dt;
    if (this.sinceNear > 0.5 || (this.settling && this.sinceNear > 0.1)) this.look();
    this.mark();
    this.turn = (this.turn + 1) % 4;
    for (let i = 0; i < this.parties.length; i++) {
      const p = this.parties[i];
      if (!p.on) continue;
      this.move(p, i, dt);
      if (i % 4 === this.turn) p.kerb = game.world.solids.kerb(p.x, p.z, p.y);
      p.up = ease(p.up, p.kerb, 14, dt);
    }
    this.apart(dt);
    this.fill();
    this.draw();
  }

  // Which lines are close, and how many people there should be.
  look() {
    this.sinceNear = 0;
    const { x, z } = this.game.player;
    this.near.length = this.sum.length = 0;
    let total = 0, metres = 0;
    for (const line of this.walks.lines) {
      if (Math.hypot(line.mid[0] - x, line.mid[1] - z) > NEAR) continue;
      total += line.weight * line.len;
      metres += line.len;
      this.near.push(line);
      this.sum.push(total);
    }
    this.total = total;
    const h = this.game.hours;
    this.goal = Math.round(Math.min(Math.min(this.max, this.game.quality.people) * busyness(h) * clamp(total / 5200, 0, 1), metres / 7));
  }

  // Where everyone is at the start of the frame, so they can walk around each other.
  mark() {
    const d = this.dots;
    d.n = 0;
    for (let i = 0; i < this.parties.length; i++) {
      const p = this.parties[i];
      if (!p.on) continue;
      for (let k = 0; k < p.n; k++) this.dot(this.member(p, k), i);
    }
    const { player } = this.game;
    if (!this.game.mode) this.dot(player, -1);
  }

  dot(at, own) {
    const d = this.dots;
    d.x[d.n] = at.x;
    d.z[d.n] = at.z;
    d.own[d.n++] = own;
  }

  // Where member k of a party is.
  member(p, k, out = this.spot ?? (this.spot = { x: 0, z: 0, turn: 0 })) {
    const fx = Math.cos(p.turn), fz = Math.sin(p.turn);
    let side = 0, back = 0;
    if (p.n > 1) {
      side = k === 0 ? -0.31 : k === 1 ? 0.31 : 0;
      back = k === 2 ? 0.8 : 0;
      const f = Math.max(p.file, p.narrow);
      side *= 1 - f;
      back += (k * 0.7 - back) * f;
    }
    let x = p.x + p.ex - fz * side - fx * back, z = p.z + p.ez + fx * side - fz * back;
    let turn = p.turn;
    if (p.huddle > 0 && p.n > 1) {
      // Standing together: in a ring, facing each other.
      const a = p.face + (k / p.n) * Math.PI * 2;
      const r = p.n === 2 ? 0.4 : 0.5;
      x += (p.x + p.ex + Math.cos(a) * r - x) * p.huddle;
      z += (p.z + p.ez + Math.sin(a) * r - z) * p.huddle;
      turn += turnTo(turn, a + Math.PI) * p.huddle;
    }
    out.x = x;
    out.z = z;
    out.turn = turn;
    return out;
  }

  // Looks ahead for others. Gives how fast p may go (0 to 1) and how far to step to its right.
  avoid(p, i, fx, fz) {
    const d = this.dots;
    let go = 1, shift = 0, meet = false;
    const wide = p.n > 1 ? 0.31 * (1 - Math.max(p.file, p.narrow)) : 0;
    for (let k = 0; k < d.n; k++) {
      const own = d.own[k];
      if (own === i) continue;
      const rx = d.x[k] - p.x - p.ex, rz = d.z[k] - p.z - p.ez;
      if (rx > 3.2 || rx < -3.2 || rz > 3.2 || rz < -3.2) continue;
      const u = rx * fx + rz * fz, v = rz * fx - rx * fz; // ahead, to the right
      const you = own < 0;
      const room = BODY + wide + (you ? 0.25 : 0);
      if (u < -0.15 || Math.abs(v) > room + 0.1) continue;
      const o = you ? null : this.parties[own];
      const coming = o && Math.cos(o.turn - p.turn) < -0.3;
      if (coming && p.n > 1) meet = true;
      if (u > (you ? 2.6 : 1.9)) continue;
      // Keep left when somebody is straight ahead.
      shift += (v > -0.08 ? -1 : 1) * Math.max(0, room - Math.abs(v));
      if (Math.abs(v) < room - 0.12) go = Math.min(go, clamp((u - (you ? 0.85 : 0.6)) / 0.9, 0, 1));
    }
    this.meet = meet;
    this.shift = clamp(shift, -0.8, 0.8);
    return go;
  }

  move(p, i, dt) {
    if (p.line && !p.line.alive) return this.drop(p);
    const { player } = this.game;
    if (Math.abs(p.x - player.x) > GONE || Math.abs(p.z - player.z) > GONE || Math.hypot(p.x - player.x, p.z - player.z) > GONE) return this.drop(p);
    p.ex = ease(p.ex, 0, 1.5, dt);
    p.ez = ease(p.ez, 0, 1.5, dt);
    p.ghost -= dt;
    if (p.mode === STAND) this.stand(p, dt);
    else if (p.mode === KERBSIDE) this.wait(p, dt);
    else if (p.mode === HOPPING) this.hop(p, i, dt);
    else this.walk(p, i, dt);
    p.huddle = ease(p.huddle, p.mode === STAND ? 1 : 0, 2.5, dt);
    p.stride = ease(p.stride, p.v < 0.15 ? 0 : clamp(p.v / 2.4, 0.35, 1.25), 9, dt);
    if (p.v > 0.15) p.step += dt * (3.1 + p.v * 1.42);
  }

  speed(p, go, dt) {
    if (p.ghost > 0) go = 1;
    p.v = ease(p.v, p.pace * go, go < 0.5 ? 9 : 4, dt);
    p.held = go < 0.2 ? p.held + dt : Math.max(0, p.held - dt * 2);
  }

  walk(p, i, dt) {
    const at = along(p.line, p.s, this.probe);
    let fx = at.dx * p.dir, fz = at.dz * p.dir;
    let go = p.ghost > 0 ? 1 : this.avoid(p, i, fx, fz);
    if (p.ghost > 0) this.shift = 0;
    if (p.line.cross) go = Math.max(go, 0.25); // nobody stops in the middle of a road
    // Stuck behind somebody: turn round, and if that does not help, just squeeze past.
    if (p.held > 3) {
      if (p.spin > 0 || p.line.cross) p.ghost = 1.6;
      else {
        p.dir = -p.dir;
        p.spin = 8;
      }
      p.held = 0;
    }
    p.spin -= dt;
    this.speed(p, go, dt);
    p.narrow = ease(p.narrow, at.room < 0.1 ? 1 : 0, 3, dt);
    p.file = ease(p.file, this.meet ? 1 : 0, this.meet ? 3.5 : 0.8, dt);

    // Where across the line: a single person keeps left, people make room for others and posts.
    const lane = p.n > 1 && p.file < 0.5 ? 0 : -0.26 * p.dir;
    let want = clamp(lane + this.shift * p.dir, -at.room, at.room);
    // Away from the road there is often room to step further aside.
    const out = p.line.side;
    if (out && Math.sign(this.shift * p.dir) === out && Math.abs(this.shift) > 0.25 && at.room > 0.1) want = out * (at.room + p.roomOut);
    want = this.postAt(p, want);
    p.r = ease(p.r, want, 3.5, dt);

    p.s += p.v * dt * p.dir;
    if (p.s > p.line.len || p.s < 0) return this.arrive(p, p.s < 0 ? 0 : 1);
    const q = along(p.line, p.s, this.probe);
    fx = q.dx * p.dir;
    fz = q.dz * p.dir;
    p.x = q.x - q.dz * p.r;
    p.z = q.z + q.dx * p.r;
    p.y = q.y;
    p.turn += turnTo(p.turn, Math.atan2(fz, fx)) * (1 - Math.exp(-7 * dt));
    this.checks(p, dt);
  }

  // Round a lamp post: pass it on the side with more room.
  postAt(p, want) {
    const { posts } = p.line;
    for (let k = 0; k < posts.length; k += 2) {
      const ahead = (posts[k] - p.s) * p.dir;
      if (ahead < -0.5 || ahead > 1.8) continue;
      const v = posts[k + 1];
      p.file = Math.max(p.file, p.n > 1 ? 0.9 : 0);
      if (Math.abs(want - v) < 0.42) return v + (p.line.side || (v > 0 ? -1 : 1)) * 0.45;
    }
    return want;
  }

  // Now and then: is there still no wall, and is it time for a stop?
  checks(p, dt) {
    p.check -= dt;
    if (p.check > 0) return;
    p.check = 0.6 + hash(p.phase[0] * 997, (p.s * 10) | 0) * 0.4;
    const { world } = this.game;
    const hit = world.solids.push(p.x, p.z, 0.25, p.y + 0.45, p.y + 1.7);
    if (hit.hit) {
      // Something was built here since the line was made.
      if (Math.hypot(hit.x - p.x, hit.z - p.z) > 0.2) p.dir = -p.dir;
      p.x = hit.x;
      p.z = hit.z;
      return;
    }
    // Room on the outer side, for stepping aside and standing.
    const out = p.line.side, q = this.probe;
    p.roomOut = 0;
    if (out && !this.walks.wall(q.x - q.dz * out * 0.75, q.z + q.dx * out * 0.75, 0.45, p.y)) p.roomOut = 0.42;
    if (this.settling || p.roomOut === 0 || p.s < 3 || p.s > p.line.len - 3) return;
    const shops = this.shopNear(p.x, p.z);
    if (this.rand() < (shops ? 0.014 : 0.005)) this.stop(p, shops);
  }

  shopNear(x, z) {
    const s = this.walks.shops;
    for (let i = 0; i < s.length; i += 2) if (Math.abs(x - s[i]) < 14 && Math.abs(z - s[i + 1]) < 14) return true;
    return false;
  }

  // Stops at the side of the way: looking into a shop, waiting, or chatting.
  stop(p, shop) {
    p.mode = STAND;
    p.timer = 7 + this.rand() * 35;
    const q = along(p.line, p.s, this.probe);
    const out = p.line.side || 1;
    p.r = out * (q.room + p.roomOut);
    p.x1 = q.x - q.dz * p.r;
    p.z1 = q.z + q.dx * p.r;
    // Towards the buildings, towards the road, or along the way.
    const toOut = Math.atan2(q.dx * out, -q.dz * out);
    p.face = shop ? toOut : this.rand() < 0.4 ? toOut + Math.PI : p.turn + (this.rand() - 0.5);
  }

  stand(p, dt) {
    p.v = 0;
    p.x = ease(p.x, p.x1, 2.5, dt);
    p.z = ease(p.z, p.z1, 2.5, dt);
    if (p.n === 1) p.turn += turnTo(p.turn, p.face) * (1 - Math.exp(-4 * dt));
    p.timer -= dt;
    if (p.timer > 0) return;
    p.mode = WALK;
    if (this.rand() < 0.35) p.dir = -p.dir;
  }

  // The end of a line: pick where to go on.
  arrive(p, end) {
    p.s = end ? p.line.len : 0;
    const links = this.walks.links(p.line, end);
    const fx = Math.cos(p.turn), fz = Math.sin(p.turn);
    let total = 0;
    for (const o of links) total += this.appeal(o, fx, fz);
    let pick = this.rand() * total;
    for (const o of links) {
      pick -= this.appeal(o, fx, fz);
      if (pick <= 0) return this.leave(p, o);
    }
    p.dir = -p.dir; // a dead end
  }

  appeal(o, fx, fz) {
    const at = along(o.line, o.end ? o.line.len : 0, this.probe);
    const k = o.end ? -1 : 1;
    return Math.exp(1.6 * (at.dx * k * fx + at.dz * k * fz)) * (o.road > 0 ? 0.55 : 1) * (o.line.weight + 0.15) * Math.min(1, o.line.len / 12);
  }

  leave(p, o) {
    const dir = o.end ? -1 : 1;
    const at = along(o.line, o.end ? o.line.len : 0, this.probe);
    p.next = o.line;
    p.end = o.end;
    p.x0 = p.x;
    p.z0 = p.z;
    p.y0 = p.y;
    const r = clamp(-0.26 * dir, -at.room, at.room);
    p.x1 = at.x - at.dz * r;
    p.z1 = at.z + at.dx * r;
    p.y1 = at.y;
    p.len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0);
    p.at = 0;
    p.road = o.road > 1;
    // About to step on to a road: here or at the far end of this step.
    const crosses = p.road || (o.line.cross && !p.line.cross);
    p.mode = HOPPING;
    p.lights = null;
    if (!crosses) return;
    const mid = p.road ? null : along(o.line, o.line.len / 2, this.probe), mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2;
    p.lights = this.game.traffic?.lightsAt?.(mid?.x ?? mx, mid?.z ?? mz, p.y) ?? null;
    p.need = Math.min(17, (p.len + (mid ? o.line.len : 0)) / p.pace);
    if (p.lights || this.rand() < 0.45 || this.carComing(mx, mz)) {
      p.mode = KERBSIDE;
      p.timer = 1 + this.rand() * (p.lights ? 1 : 6);
    }
  }

  // Waiting at the edge of the road for a gap, or for the lights.
  wait(p, dt) {
    p.v = 0;
    p.turn += turnTo(p.turn, Math.atan2(p.z1 - p.z0, p.x1 - p.x0)) * (1 - Math.exp(-6 * dt));
    p.timer -= dt;
    if (p.timer > 0) return;
    if (p.timer > -60 && p.lights && !this.game.traffic.mayCross(p.lights, p.need)) return;
    if (p.timer > (p.lights ? -60 : -20) && this.carComing((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)) return;
    p.mode = HOPPING;
  }

  carComing(x, z) {
    const cars = this.game.traffic?.cars;
    if (!cars) return false;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (c.v < 1.5 || Math.abs(c.x - x) > 25 || Math.abs(c.z - z) > 25) continue;
      const ahead = (x - c.x) * c.c + (z - c.z) * c.sn, side = (z - c.z) * c.c - (x - c.x) * c.sn;
      if (ahead > 0 && ahead < 6 + c.v * 1.6 && Math.abs(side) < 5) return true;
    }
    return false;
  }

  // Straight from the end of one line to the start of the next, across the road if need be.
  hop(p, i, dt) {
    if (!p.next.alive) return this.drop(p);
    const l = p.len || 1;
    const fx = (p.x1 - p.x0) / l, fz = (p.z1 - p.z0) / l;
    let go = p.ghost > 0 ? 1 : this.avoid(p, i, fx, fz);
    if (p.held > 2) {
      p.ghost = 1.5;
      p.held = 0;
    }
    if (p.road) go = Math.max(go, 0.25); // nobody stops in the middle of a road
    this.speed(p, go, dt);
    p.file = ease(p.file, this.meet ? 1 : 0, 3, dt);
    p.at += p.v * dt;
    const t = Math.min(1, p.at / l);
    // A little to the left of people who come the other way, never far off the straight way.
    p.r = ease(p.r, p.ghost > 0 ? 0 : clamp(this.shift, -0.55, 0.55), 3, dt);
    const bend = Math.sin(t * Math.PI);
    p.x = p.x0 + (p.x1 - p.x0) * t - fz * p.r * bend;
    p.z = p.z0 + (p.z1 - p.z0) * t + fx * p.r * bend;
    p.y = p.y0 + (p.y1 - p.y0) * t;
    if (p.len > 0.3) p.turn += turnTo(p.turn, Math.atan2(fz, fx)) * (1 - Math.exp(-7 * dt));
    if (t < 1) return;
    p.line = p.next;
    p.dir = p.end ? -1 : 1;
    p.s = p.end ? p.line.len : 0;
    p.r = clamp(-0.26 * p.dir, -BAND, BAND);
    p.roomOut = 0;
    p.check = 0.3;
    p.mode = WALK;
  }

  // Nobody stands inside somebody else: push them apart a little.
  apart(dt) {
    const list = this.parties;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p.on) continue;
      for (let j = i + 1; j < list.length; j++) {
        const q = list[j];
        if (!q.on || Math.abs(p.x - q.x) > 2.6 || Math.abs(p.z - q.z) > 2.6 || p.ghost > 0 || q.ghost > 0) continue;
        for (let a = 0; a < p.n; a++) {
          for (let b = 0; b < q.n; b++) {
            const m = this.member(p, a);
            const mx = m.x, mz = m.z;
            const o = this.member(q, b);
            const dx = mx - o.x, dz = mz - o.z;
            const d = Math.hypot(dx, dz);
            if (d >= 0.42) continue;
            const push = Math.min((0.42 - d) / 2, dt * 0.9);
            const ux = d > 1e-3 ? dx / d : Math.cos(p.turn + 1.57), uz = d > 1e-3 ? dz / d : Math.sin(p.turn + 1.57);
            p.ex = clamp(p.ex + ux * push, -0.3, 0.3);
            p.ez = clamp(p.ez + uz * push, -0.3, 0.3);
            q.ex = clamp(q.ex - ux * push, -0.3, 0.3);
            q.ez = clamp(q.ez - uz * push, -0.3, 0.3);
          }
        }
      }
    }
  }

  // Is a place out of sight: behind the camera or far away?
  unseen(x, z) {
    const { camera, follow, player } = this.game;
    const eye = camera?.position ?? player;
    if (Math.hypot(x - eye.x, z - eye.z) > UNSEEN) return true;
    return (x - eye.x) * -Math.sin(follow.yaw) + (z - eye.z) * -Math.cos(follow.yaw) < -1.5;
  }

  fill() {
    let tries = this.settling ? 30 : 3;
    while (this.count < this.goal && tries-- > 0 && this.total > 0) this.spawn();
    if (this.count <= this.goal + 6) return;
    // Too many, for example late in the evening: one leaves where nobody sees it.
    for (let i = 0; i < this.parties.length; i++) {
      const p = this.parties[i];
      if (p.on && this.unseen(p.x, p.z)) return this.drop(p);
    }
  }

  spawn() {
    const pick = this.rand() * this.total;
    let lo = 0, hi = this.sum.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.sum[m] > pick) hi = m;
      else lo = m + 1;
    }
    const line = this.near[lo];
    if (!line?.alive) return;
    const s = this.rand() * line.len;
    const at = along(line, s, this.probe);
    const { player } = this.game;
    if (Math.hypot(at.x - player.x, at.z - player.z) > NEAR) return;
    if (!this.settling && !this.unseen(at.x, at.z)) return;
    for (let k = 0; k < this.dots.n; k++) if (Math.abs(this.dots.x[k] - at.x) < 1.6 && Math.abs(this.dots.z[k] - at.z) < 1.6) return;
    const p = this.parties.find(free);
    if (!p) return;
    this.start(p, line, s, at);
  }

  start(p, line, s, at) {
    const size = this.rand();
    const n = Math.min(this.goal - this.count, size < 0.74 ? 1 : size < 0.95 ? 2 : 3);
    Object.assign(p, { on: true, n, line, s, dir: this.rand() < 0.5 ? 1 : -1, mode: WALK, v: 0, stride: 0, file: 0, narrow: at.room < 0.1 ? 1 : 0, huddle: 0, held: 0, ghost: 0, spin: 0, ex: 0, ez: 0, check: this.rand(), roomOut: 0, next: null });
    p.pace = n === 1 ? 1 + this.rand() * 0.5 : 1 + this.rand() * 0.25;
    p.v = p.pace;
    p.r = clamp(n > 1 ? 0 : -0.26 * p.dir, -at.room, at.room);
    p.x = at.x - at.dz * p.r;
    p.z = at.z + at.dx * p.r;
    p.y = at.y;
    p.turn = Math.atan2(at.dz * p.dir, at.dx * p.dir);
    this.dress(p);
    this.count += n;
    // Some are already standing when the street first fills.
    if (line.side && at.room > 0.1 && s > 3 && s < line.len - 3 && this.rand() < 0.16) {
      p.roomOut = this.walks.wall(at.x - at.dz * line.side * 0.75, at.z + at.dx * line.side * 0.75, 0.45, at.y) ? 0 : 0.42;
      if (p.roomOut) {
        this.stop(p, this.shopNear(p.x, p.z));
        p.x = p.x1;
        p.z = p.z1;
        p.huddle = 1;
        if (n === 1) p.turn = p.face;
      }
    }
    p.up = p.kerb = this.game.world.solids.kerb(p.x, p.z, p.y);
  }

  dress(p) {
    const h = this.game.hours;
    const school = this.walks.schools;
    let young = 0.07;
    for (let i = 0; i < school.length; i += 2) if (Math.hypot(p.x - school[i], p.z - school[i + 1]) < 180) young = 0.4;
    const tourists = this.walks.liked(p.x, p.z) > 2.4 ? 0.12 : 0.025;
    const seed = (this.seed += 3);
    const uniformed = schoolTime(h) && hash(seed, 77) < young;
    for (let k = 0; k < p.n; k++) {
      // Friends in school uniform walk together.
      const look = lookFor(this.cast, seed * 3 + k, h, { tourists, school: uniformed ? 1 : 0 });
      p.h[k] = this.cast.take(look);
      p.phase[k] = hash(seed, k, 5) * 6.28;
    }
  }

  drop(p) {
    for (let k = 0; k < p.n; k++) this.cast.release(p.h[k]);
    this.count -= p.n;
    p.on = false;
    p.line = p.next = null;
  }

  draw() {
    const { cast, walkers, marks } = this;
    const { player } = this.game;
    cast.origin(player.x, player.y, player.z);
    walkers.length = 0;
    let n = 0;
    for (let i = 0; i < this.parties.length; i++) {
      const p = this.parties[i];
      if (!p.on) continue;
      const crossing = ((p.mode === HOPPING && p.road) || (p.mode === WALK && p.line.cross)) && !!this.walks.onRoad(p.x, p.z, p.y, 0.7);
      for (let k = 0; k < p.n; k++) {
        const m = this.member(p, k);
        const still = p.stride < 0.02;
        cast.set(p.h[k], m.x, p.y + p.up, m.z, m.turn, p.step + p.phase[k], still ? 0 : p.stride, 0);
        if (!crossing) continue;
        const w = (marks[n] ??= { x: 0, y: 0, z: 0 });
        n++;
        w.x = m.x;
        w.y = p.y;
        w.z = m.z;
        walkers.push(w);
      }
    }
    cast.show();
  }
}

const free = (p) => !p.on;

// ---------- people in stations ----------

const WAIT = 0, SIT = 1, MOVE = 2;
const ARRIVE = 0, LEAVE = 1, BOARD = 2; // what somebody on the move is going to do
const DEPTH = 0, ACROSS = 1; // how a point is given: depth from the platform edge, or station v
const POINTS = 7;

const passenger = () => ({
  on: false, h: -1, edge: null, mode: WAIT, goal: ARRIVE, spot: -1, seat: -1, u: 0, w: 0, frame: DEPTH, y: FLOOR,
  path: new Float32Array(POINTS * 4), n: 0, i: 0, turn: 0, step: 0, stride: 0, sit: 0, pace: 1.1, delay: 0, held: 0, ghost: 0, v: 0, timer: 0,
});

// Station coordinates v of a point at a depth d from an edge.
const acrossAt = (e, u, d) => (e.side < 0 ? e.p.a(u) + d : e.p.b(u) - d);

// Where the benches are. This follows platformInside and underRooms in transit/stations.js.
function benches(s) {
  const { st, L } = s;
  const out = []; // { platform, u, v, du, dv: the way the sitter faces }
  const under = s.kind === 'under';
  const span = (q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)];
  const range = (from, to, step) => {
    const n = Math.max(1, Math.round((to - from) / step));
    return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  };
  const along = (i, u, v, k) => { for (const q of [-0.62, 0, 0.62]) out.push({ platform: i, u: u + q, v, du: 0, dv: k }); };
  const across = (i, u, v, k) => { for (const q of [-0.62, 0, 0.62]) out.push({ platform: i, u, v: v + q, du: k, dv: 0 }); };
  const count = under && !st.stacked ? 1 : L.platforms.length;
  for (let i = 0; i < count; i++) {
    const p = L.platforms[i];
    const back = p.edges[0] < 0 ? p.a : p.edges[1] < 0 ? p.b : null;
    const k = p.edges[0] < 0 ? 1 : -1;
    const m = (u) => (p.a(u) + p.b(u)) / 2;
    let n = under ? st.id : back ? i * 3 : st.id;
    if (under) {
      const end = L.long + 5;
      for (const u of range(-end + 5, end - 5, 9)) {
        if (Math.abs(Math.abs(u) - 13) < 7.5) continue;
        if (!back) across(i, u + 2.2, m(u), n++ % 2 ? 1 : -1);
        else along(i, u + 3, back(u) + k * 0.5, k);
      }
    } else if (back) {
      const busy = L.stairs.filter((q) => q.platform === i).map(span);
      for (const u of range(-L.long + 5, L.long - 5, 9)) {
        if (busy.some(([x, y]) => u > x - 2 && u < y + 2)) continue;
        if (n % 3 !== 1) along(i, u + 2.6, back(0) + k * 0.52, k);
        n++;
      }
    } else {
      const busy = L.stairs.map(span);
      for (const u of range(-L.long + 6, L.long - 6, 8)) {
        if (busy.some(([x, y]) => u > x - 2 && u < y + 2)) continue;
        if (n % 2) across(i, u, m(u), n % 4 === 1 ? 1 : -1);
        n++;
      }
    }
  }
  return out;
}

class Station {
  constructor(game, materials, scene) {
    this.game = game;
    this.cast = new Cast(scene, 96, materials, { shadows: !!game.quality.shadows, spots: game.spots, near: game.quality.fine });
    this.people = Array.from({ length: 90 }, passenger);
    this.s = null;
    this.rand = numbers(977);
    this.edges = [];
    this.seats = [];
    this.since = 0;
    this.fresh = 0;
    this.seed = 0;
  }

  load(s) {
    this.clear();
    this.s = s;
    if (!s) return;
    const under = s.kind === 'under';
    this.under = under;
    this.seats = benches(s).map((q) => ({ ...q, used: false }));
    const count = under && !s.st.stacked ? 1 : s.L.platforms.length;
    this.edges = s.edges.filter((e) => e.stops.length && e.platform < count).map((e) => this.plan(e));
    for (const e of this.edges) {
      e.train = this.game.trains.standing(e.edge)?.k ?? -1;
      const goal = this.goal(e);
      for (let i = 0; i < goal; i++) this.settle(e);
    }
  }

  clear() {
    for (const p of this.people) if (p.on) this.drop(p);
    this.s = null;
    this.edges = [];
    this.cast.show();
  }

  // The places of one platform edge: where to wait, the lane to walk in, the stairs.
  plan(edge) {
    const { s } = this;
    const { L, st } = s;
    const under = this.under;
    const p = L.platforms[edge.platform];
    const island = p.edges[0] >= 0 && p.edges[1] >= 0;
    const floor = (st.stacked ? st.ys[edge.platform] - st.y : 0) + FLOOR;
    const mid = (u) => p.b(u) - p.a(u);
    // Room between the edge and whatever stands further back: stairs or escalators.
    const clear = under ? (island ? mid(13) / 2 - 1.05 : 2.6) : island ? mid(0) / 2 - 1.3 : mid(0) - 2.6;
    const lane = clamp(clear - 0.35, 1.7, island ? 2.4 : 1.85);
    const spots = [];
    const wait = under ? 1.15 : 1.08;
    for (const d of edge.doors) {
      for (let row = 0; row < 3; row++) {
        for (const k of [-1, 1]) {
          const u = d + k * (1.12 + row * 0.56);
          if (Math.abs(u) > L.long - 1.2 || spots.some((q) => Math.abs(q.u - u) < 0.5)) continue;
          spots.push({ u, d: wait + (row % 2) * 0.17, row, used: false });
        }
      }
    }
    const ways = under
      ? (s.lifts ?? []).filter((l) => l.platform === (st.stacked ? edge.platform : 0)).map((l) => ({ top: l.x, far: l.x - l.k * 6, k: l.k, v: l.z, up: 6 / RUN, down: -0.55, escalator: 0.55 }))
      : L.stairs.filter((q) => q.platform === edge.platform).map((q) => ({ top: q.u1, far: q.u0, k: Math.sign(q.u1 - q.u0), v: q.v, up: L.hall.y - FLOOR, down: -0.55, escalator: 0.72 }));
    const island2 = island && s.edges.filter((e) => e.platform === edge.platform && e.stops.length).length > 1;
    return { edge, floor, lane, clear, spots, ways, train: -1, share: island2 ? 0.55 : 1 };
  }

  // How many people wait at this edge.
  goal(e) {
    const h = this.game.hours;
    if (h >= 0.5 && h < 5.5) return 2;
    const big = this.under || (this.game.network.hubs.get(this.s.st.hub)?.length ?? 1) > 1 ? 1 : 0.75;
    const few = clamp(this.game.quality.people / 56, 0.6, 1);
    return Math.max(e.share < 1 ? 4 : 6, Math.round(clamp(6 + 18 * (busyness(h) - 0.3) * 1.4 * big * few, 6, 24) * e.share));
  }

  add(e) {
    let p = null;
    for (let i = 0; i < this.people.length; i++) {
      if (!this.people[i].on) {
        p = this.people[i];
        break;
      }
    }
    if (!p) return null;
    const seed = (this.seed += 7);
    const h = this.cast.take(lookFor(this.cast, seed + this.s.id * 131, this.game.hours));
    if (h < 0) return null;
    Object.assign(p, { on: true, h, edge: e, mode: WAIT, goal: ARRIVE, spot: -1, seat: -1, frame: DEPTH, y: e.floor, stride: 0, sit: 0, step: hash(seed, 3) * 6, pace: 1 + hash(seed, 4) * 0.4, delay: 0, held: 0, ghost: 0, v: 0, n: 0, i: 0, timer: 5 + hash(seed, 6) * 50 });
    return p;
  }

  drop(p) {
    this.cast.release(p.h);
    this.free(p);
    p.on = false;
    p.edge = null;
  }

  free(p) {
    if (p.spot >= 0) p.edge.spots[p.spot].used = false;
    if (p.seat >= 0) this.seats[p.seat].used = false;
    p.spot = p.seat = -1;
  }

  // A free waiting place, the ones next to the doors first.
  takeSpot(p) {
    const { spots } = p.edge;
    for (let i = 0; i < 8; i++) {
      const k = Math.floor(this.rand() * spots.length);
      if (!spots[k] || spots[k].used || (spots[k].row && i < 3)) continue;
      spots[k].used = true;
      p.spot = k;
      return spots[k];
    }
    return null;
  }

  takeSeat(p) {
    if (this.seats.length === 0) return null;
    for (let i = 0; i < 6; i++) {
      const k = Math.floor(this.rand() * this.seats.length);
      const q = this.seats[k];
      if (q.used || q.platform !== p.edge.edge.platform) continue;
      // Only benches on this side of an island platform.
      q.used = true;
      p.seat = k;
      return q;
    }
    return null;
  }

  // Somebody who is already there when the station appears.
  settle(e) {
    const p = this.add(e);
    if (!p) return;
    const r = this.rand();
    const seat = r < 0.22 ? this.takeSeat(p) : null;
    if (seat) {
      p.mode = SIT;
      p.sit = 1;
      p.frame = ACROSS;
      p.u = seat.u;
      p.w = seat.v;
      p.turn = this.heading(seat.du, seat.dv);
      return;
    }
    const spot = this.takeSpot(p);
    if (!spot) return this.drop(p);
    p.u = spot.u;
    p.w = spot.d;
    this.faceTrack(p);
    if (r > 0.9) this.stroll(p);
  }

  heading(du, dv) {
    const { st } = this.s;
    return Math.atan2(st.tz * du + st.tx * dv, st.tx * du - st.tz * dv);
  }

  faceTrack(p) {
    p.turn = this.heading(0, p.edge.edge.side < 0 ? -1 : 1) + (this.rand() - 0.5) * 0.7;
  }

  // ---------- ways to walk ----------

  to(p, u, w, frame = DEPTH, y = p.edge.floor) {
    if (p.n >= POINTS) return;
    const i = p.n++ * 4;
    p.path[i] = u;
    p.path[i + 1] = w;
    p.path[i + 2] = y;
    p.path[i + 3] = frame;
  }

  begin(p, goal) {
    p.mode = MOVE;
    p.goal = goal;
    p.n = p.i = 0;
  }

  // From where p is, along the lane, to the stairs and out of sight.
  wayOut(p) {
    const e = p.edge;
    const way = e.ways[Math.floor(this.rand() * e.ways.length)];
    this.free(p);
    if (!way) return this.drop(p);
    this.begin(p, LEAVE);
    const lane = this.laneFor(e, way.top + way.k * 0.8 - p.u);
    this.to(p, p.u, lane);
    this.to(p, way.top + way.k * 0.8, lane);
    const v = way.v + way.down;
    this.to(p, way.top + way.k * 0.8, v, ACROSS);
    this.to(p, way.top, v, ACROSS);
    this.to(p, way.far, v, ACROSS, e.floor + way.up);
  }

  // Up or down from the stairs to a waiting place. Standing still on the escalator.
  wayIn(p, way) {
    const e = p.edge;
    const spot = this.takeSpot(p);
    if (!spot) return this.drop(p);
    const v = way.v + way.escalator;
    p.frame = ACROSS;
    p.u = way.far;
    p.w = v;
    p.y = e.floor + way.up;
    this.begin(p, ARRIVE);
    this.to(p, way.top, v, ACROSS);
    this.to(p, way.top + way.k * 0.9, v, ACROSS);
    const lane = this.laneFor(e, spot.u - way.top);
    this.to(p, way.top + way.k * 0.9, lane);
    this.to(p, spot.u, lane);
    this.to(p, spot.u, spot.d);
    p.turn = this.heading(way.k, 0);
  }

  // People keep left, so the two directions walk a little apart.
  laneFor(e, du) {
    const left = Math.sign(du) * e.edge.side; // 1 when the edge is on the walker's left
    return clamp(e.lane + (left > 0 ? -0.22 : 0.22), 1.6, Math.max(1.65, e.clear - 0.2));
  }

  stroll(p) {
    const e = p.edge;
    const from = p.u;
    this.free(p);
    const spot = this.takeSpot(p);
    if (!spot) return void (p.mode = WAIT);
    this.begin(p, ARRIVE);
    const lane = this.laneFor(e, spot.u - from);
    this.to(p, from, lane);
    this.to(p, spot.u, lane);
    this.to(p, spot.u, spot.d);
  }

  // ---------- trains ----------

  // A train has opened its doors: people come out, others get ready to get in.
  arrived(e) {
    const h = this.game.hours;
    const out = h >= 0.5 && h < 5.5 ? 1 : Math.round((3 + 12 * busyness(h)) * (0.5 + this.rand() * 0.8) * e.share);
    const { doors } = e.edge;
    for (let i = 0; i < out; i++) {
      const p = this.add(e);
      if (!p) break;
      const d = doors[(Math.floor(this.rand() * doors.length) + i) % doors.length];
      p.u = d + (this.rand() - 0.5) * 0.4;
      p.w = -0.85;
      p.turn = this.heading(0, e.edge.side < 0 ? 1 : -1);
      this.wayOut(p);
      if (!p.on) continue;
      // Straight out of the door first.
      p.path[0] = p.u;
      p.delay = 0.3 + Math.floor(i / doors.length) * 1.1 + this.rand() * 0.8;
    }
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      if (p.on && p.edge === e && p.mode !== MOVE && this.rand() < 0.75) this.board(p, e);
    }
  }

  board(p, e) {
    let door = e.edge.doors[0];
    for (const d of e.edge.doors) if (Math.abs(d - p.u) < Math.abs(door - p.u)) door = d;
    const side = p.u < door ? -1 : 1;
    const seated = p.mode === SIT;
    const seatU = p.u;
    this.free(p);
    this.begin(p, BOARD);
    if (seated) this.to(p, seatU, e.lane);
    this.to(p, door + side * 0.3, 1);
    this.to(p, door + side * 0.15, -0.95);
    p.delay = 2 + this.rand() * 4.5;
  }

  // The doors are closing: who is not inside yet steps back.
  missed(e) {
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      if (!p.on || p.edge !== e || p.mode !== MOVE || p.goal !== BOARD) continue;
      if (p.w < 0.3 && p.frame === DEPTH) this.drop(p);
      else this.stroll(p);
    }
  }

  trains() {
    for (let k = 0; k < this.edges.length; k++) {
      const e = this.edges[k];
      const t = this.game.trains.standing(e.edge);
      if (!t) e.train = -1;
      else if (t.doors > 0.7 && t.k !== e.train) {
        e.train = t.k;
        this.arrived(e);
      } else if (t.k === e.train && t.left < 3.6) this.missed(e);
      e.here = !!t;
    }
  }

  // New people come up the stairs, and some leave again when the hour gets quiet.
  refill() {
    for (let k = 0; k < this.edges.length; k++) {
      const e = this.edges[k];
      let there = 0, last = null;
      for (let i = 0; i < this.people.length; i++) {
        const p = this.people[i];
        if (!p.on || p.edge !== e || p.goal === LEAVE) continue;
        there++;
        if (p.mode !== MOVE) last = p;
      }
      const goal = this.goal(e);
      if (there > goal + 2 && last) this.wayOut(last);
      if (there >= goal || e.here || !e.ways.length) continue;
      const p = this.add(e);
      if (p) this.wayIn(p, e.ways[Math.floor(this.rand() * e.ways.length)]);
    }
  }

  // ---------- every frame ----------

  update(dt) {
    if (!this.s) return;
    this.since -= dt;
    if (this.since <= 0) {
      this.since = 0.15;
      this.trains();
    }
    this.fresh -= dt;
    if (this.fresh <= 0) {
      this.fresh = 0.7;
      this.refill();
    }
    const { st } = this.s;
    const { player } = this.game;
    const dx = player.x - st.x, dz = player.z - st.z;
    this.youU = dx * st.tx + dz * st.tz;
    this.youV = -dx * st.tz + dz * st.tx;
    this.youY = this.game.mode ? -99 : player.y - st.y;
    this.cast.origin(player.x, player.y, player.z);
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      if (p.on) this.move(p, i, dt);
    }
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      if (p.on) this.draw(p);
    }
    this.cast.show();
  }

  v(p) {
    return p.frame === DEPTH ? acrossAt(p.edge.edge, p.u, p.w) : p.w;
  }

  move(p, i, dt) {
    if (p.mode !== MOVE) {
      p.stride = ease(p.stride, 0, 8, dt);
      p.sit = ease(p.sit, p.mode === SIT ? 1 : 0, 6, dt);
      p.timer -= dt;
      if (p.timer <= 0) {
        p.timer = 15 + this.rand() * 60;
        if (p.mode === WAIT && this.rand() < 0.45) this.stroll(p);
      }
      return;
    }
    p.sit = ease(p.sit, 0, 8, dt);
    if (p.delay > 0) {
      p.delay -= dt;
      p.stride = ease(p.stride, 0, 8, dt);
      p.sit = p.seat >= 0 ? 1 : p.sit;
      return;
    }
    this.advance(p, i, dt);
  }

  advance(p, i, dt) {
    const e = p.edge;
    const k = p.i * 4;
    const frame = p.path[k + 3];
    if (frame !== p.frame) {
      // Change the way the place is written down.
      p.w = frame === ACROSS ? this.v(p) : e.edge.side < 0 ? p.w - e.edge.p.a(p.u) : e.edge.p.b(p.u) - p.w;
      p.frame = frame;
    }
    const du = p.path[k] - p.u, dw = p.path[k + 1] - p.w, ty = p.path[k + 2];
    const d = Math.hypot(du, dw);
    const onStairs = Math.abs(ty - p.y) > 0.05;
    const riding = onStairs && p.goal === ARRIVE; // on the escalator
    const sign = frame === DEPTH ? (e.edge.side < 0 ? 1 : -1) : 1;
    const hu = du / (d || 1), hv = (dw * sign) / (d || 1);
    let go = 1;
    if (p.ghost > 0) p.ghost -= dt;
    else if (!onStairs) go = this.blocked(p, i, hu, hv);
    p.held = go < 0.3 ? p.held + dt : 0;
    if (p.held > 1.8) {
      p.ghost = 1.4;
      p.held = 0;
    }
    if (!riding && this.inside(p, i)) go = Math.min(go, 0.3);
    const top = riding ? 0.7 : onStairs ? 0.8 : p.pace;
    p.v = ease(p.v, top * go, 8, dt);
    const step = Math.min(d, p.v * dt);
    if (d > 1e-4) {
      p.u += (du / d) * step;
      p.w += (dw / d) * step;
      p.y += (ty - p.y) * (step / d);
      p.turn += turnTo(p.turn, this.heading(hu, hv)) * (1 - Math.exp(-8 * dt));
    }
    p.stride = ease(p.stride, riding || p.v < 0.15 ? 0 : clamp(p.v / 2.4, 0.35, 1.2), 9, dt);
    if (p.v > 0.15 && !riding) p.step += dt * (3.1 + p.v * 1.42);
    if (d - step > 0.03) return;
    p.y = ty;
    if (++p.i < p.n) return;
    if (p.goal !== ARRIVE) return this.drop(p);
    p.mode = WAIT;
    this.faceTrack(p);
  }

  // Two people who walk the same way at the same pace would stay inside each other: the second one falls behind.
  inside(p, i) {
    const v = this.v(p);
    for (let k = 0; k < i; k++) {
      const o = this.people[k];
      if (!o.on || o.mode !== MOVE || o.delay > 0 || Math.abs(o.u - p.u) > 0.4 || Math.abs(o.y - p.y) > 0.6 || o.edge.floor !== p.edge.floor) continue;
      if (Math.hypot(o.u - p.u, this.v(o) - v) < 0.4) return true;
    }
    return false;
  }

  // Is somebody in the way? Gives how fast p may go.
  blocked(p, i, hu, hv) {
    const u = p.u, v = this.v(p);
    let go = 1;
    for (let k = 0; k <= this.people.length; k++) {
      let ou, ov, room = 0.42, reach = 0.75;
      if (k === this.people.length) {
        if (Math.abs(this.youY - p.y) > 1.5) break;
        ou = this.youU;
        ov = this.youV;
        room = 0.65;
        reach = 1.3;
      } else {
        const o = this.people[k];
        if (k === i || !o.on || o.edge.floor !== p.edge.floor || (o.mode === MOVE && o.delay > 0 && o.w < 0)) continue;
        ou = o.u;
        if (Math.abs(ou - u) > 1.2) continue;
        ov = this.v(o);
        // Of two people walking, only one gives way.
        if (o.mode === MOVE && k > i && o.ghost <= 0) reach = 0.5;
      }
      const ru = ou - u, rv = ov - v;
      const ahead = ru * hu + rv * hv, side = Math.abs(rv * hu - ru * hv);
      if (ahead > 0.02 && ahead < reach && side < room) go = Math.min(go, clamp((ahead - room) / 0.35, 0, 1));
    }
    return go;
  }

  draw(p) {
    const { st } = this.s;
    const v = this.v(p), u = p.u;
    // Not yet out of the train: not drawn, the passengers inside are.
    if (p.mode === MOVE && p.delay > 0 && p.frame === DEPTH && p.w < 0) return this.cast.hide(p.h);
    this.cast.set(p.h, st.x + st.tx * u - st.tz * v, st.y + p.y, st.z + st.tz * u + st.tx * v, p.turn, p.step, p.stride < 0.02 ? 0 : p.stride, p.sit);
  }
}

// ---------- passengers in trains ----------

const SEATED = 1, STANDING = 2;
const COME = 1, LEAVING = 2;
const ROOM_SEATS = 96;
const CARS = 6; // cars that can have passengers at once
const SEEN = 48; // metres from the camera

// Where people can sit and stand in one car, measured like in transit/cars.js: nose at +x.
export function carPlan(line, end) {
  const W = line.width / 2, { doors, cuts } = layoutOf(line, end), x1 = cuts.at(-1);
  const { narrow } = waysOf(line, end), spots = seatsOf(line, end).map((at) => ({ type: SEATED, ...at, vestibule: false }));
  for (let i = 0; i < cuts.length; i += 2) {
    if (cuts[i + 1] - cuts[i] < 1.14) continue;
    // Standing under the straps, first one side then the other.
    const a = cuts[i] + 0.3, b = cuts[i + 1] - 0.3;
    for (let x = a, k = 0; x < b; x += 0.95, k++) if (!narrow.some(([p, q]) => x > p && x < q)) spots.push({ type: STANDING, x, z: (k % 2 ? 1 : -1) * 0.4, face: 0, vestibule: false });
  }
  for (const d of doors) {
    if (d + 0.7 > x1) continue;
    for (const s of [-1, 1]) for (const q of [-0.5, 0.5]) spots.push({ type: STANDING, x: d + q, z: s * (W - 0.52), face: 0, vestibule: true });
  }
  return { spots, doors, seats: spots.filter((q) => q.type === SEATED).length };
}

const rider = () => ({ on: false, h: -1, mode: 0, x: 0, z: 0, ex: 0, ez: 0, turn: 0, step: 0, stride: 0, i: 0, n: 0, path: new Float32Array(8), delay: 0, face: 0 });

const carSlot = () => ({ line: null, k: -1, p: -1, plan: null, epoch: -1, seen: 0, riders: Array.from({ length: ROOM_SEATS }, rider) });

class Passengers {
  constructor(game, materials) {
    this.game = game;
    const max = Math.round(game.quality.people * 2.4);
    this.cast = new Cast(game.scene, max, materials, { spots: game.spots, near: Math.min(7, game.quality.fine), fine: 10 });
    // Rather a few cars with enough people than many that are nearly empty.
    this.cars = clamp(Math.round(max / 36), 2, CARS);
    this.slots = Array.from({ length: this.cars }, carSlot);
    this.plans = new Map();
    this.trains = []; // trains with cars close enough
    this.since = 9;
    this.frame = 0;
    this.now = {};
    this.pose = {};
    this.point = [0, 0, 0];
    this.list = []; // cars to fill this round: { line, k, c, d }
  }

  clear() {
    for (const slot of this.slots) this.empty(slot);
    this.trains.length = 0;
    this.since = 9;
  }

  empty(slot) {
    for (const r of slot.riders) this.drop(r);
    slot.line = null;
    slot.k = slot.p = -1;
  }

  drop(r) {
    if (!r.on) return;
    this.cast.release(r.h);
    r.on = false;
  }

  update(dt) {
    const { game } = this;
    const eye = game.camera?.position ?? game.player;
    this.frame++;
    this.since += dt;
    if (this.since > 0.4) {
      this.since = 0;
      this.find(eye);
    }
    const { player } = game;
    this.cast.origin(player.x, player.y, player.z);
    // The cars chosen at the last look, each with its people.
    for (let i = 0; i < this.list.length; i++) {
      const want = this.list[i];
      const t = game.network.train(want.line, want.k, this.now);
      const c = t.d ? want.line.cars - 1 - want.p : want.p;
      this.car(want.slot, t, c, dt);
    }
    this.cast.show();
  }

  // Looks for cars near the camera, the player's own train first.
  find(eye) {
    const { game } = this;
    const { network, trains } = game;
    const ride = game.travel?.ride;
    const found = [];
    for (const line of network.lines) {
      const long = line.cars * line.carLen;
      for (let k = 0; k < line.count; k++) {
        const mine = ride && ride.line === line && ride.k === k;
        const t = network.train(line, k, this.now);
        const path = line.paths[t.d];
        path.at(t.s, this.point);
        const reach = SEEN + long / 2;
        if (!mine && (Math.abs(this.point[0] - eye.x) > reach || Math.abs(this.point[2] - eye.z) > reach || Math.abs(this.point[1] - eye.y) > 30)) continue;
        for (let c = 0; c < line.cars; c++) {
          const q = trains.car(line, t, c, this.pose);
          const d = Math.hypot(q.x - eye.x, q.z - eye.z, q.y + 2 - eye.y);
          // The player's own train: the cars one can see into.
          const near = mine ? Math.abs(c - ride.car) <= 2 || d < SEEN : d < SEEN;
          if (near) found.push({ line, k, p: t.d ? line.cars - 1 - c : c, rank: mine ? Math.abs(c - ride.car) : 100 + d, slot: null });
        }
      }
    }
    found.sort((a, b) => a.rank - b.rank);
    const most = clamp(Math.round((game.quality.people * 2.4) / 36), 2, this.cars); // fewer on a slow device
    if (found.length > most) found.length = most;
    // Cars that stay keep their people.
    for (const f of found) f.slot = this.slots.find((s) => s.line === f.line && s.k === f.k && s.p === f.p) ?? null;
    for (const s of this.slots) if (!found.some((f) => f.slot === s)) this.empty(s);
    for (const f of found) {
      if (f.slot) continue;
      const slot = this.slots.find((s) => !s.line);
      Object.assign(slot, { line: f.line, k: f.k, p: f.p, epoch: -1 });
      f.slot = slot;
    }
    this.list = found;
  }

  plan(line, p) {
    const end = p === 0 || p === line.cars - 1;
    const key = line.index * 2 + (end ? 1 : 0);
    let plan = this.plans.get(key);
    if (!plan) this.plans.set(key, (plan = carPlan(line, end)));
    return plan;
  }

  // Which stop the train is at, or has left last. The people change there.
  stopNumber(t) {
    const n = t.line.stops[0].length;
    const at = t.stop ? (t.doors > 0.5 || t.since > 4 ? t.stop.i : t.stop.i - 1) : t.next.i - 1;
    return t.d * n + at;
  }

  // Which person is in a place of a car, or null. The same for the same train, car and stop.
  who(slot, i, epoch) {
    const stops = slot.line.stops[0].length;
    if (epoch % stops === stops - 1) return null; // at the end of the line everybody gets off
    const spot = slot.plan.spots[i];
    const seed = slot.line.index * 1009 + slot.k * 31 + slot.p;
    // Every place keeps its person for about three stops.
    const turn = Math.floor((epoch + Math.floor(hash(seed, i, 3) * 3)) / 3);
    const h = this.game.hours;
    const load = 0.3 + 0.4 * clamp((busyness(h) - 0.55) / 0.45, 0, 1);
    const share = spot.type === SEATED ? load * 1.18 : spot.vestibule ? load * 0.6 : load * 0.45;
    return hash(seed, i, turn, 17) < share ? Math.floor(hash(seed, i, turn, 29) * 1e9) : null;
  }

  // Fills a car, or changes who is in it when the train has reached another stop.
  refill(slot, t, watched) {
    const epoch = this.stopNumber(t);
    if (epoch === slot.epoch) return;
    const first = slot.epoch < 0;
    slot.plan = this.plan(slot.line, slot.p);
    slot.epoch = epoch;
    for (let i = 0; i < slot.plan.spots.length && i < ROOM_SEATS; i++) {
      const r = slot.riders[i];
      const seed = this.who(slot, i, epoch);
      const stays = r.on && r.mode !== LEAVING;
      if (seed !== null && !stays) {
        this.sitDown(slot, r, i, seed);
        if (!first && watched && t.stop && r.on) this.enter(slot, r, i, t);
      } else if (seed === null && stays) {
        if (watched && t.stop) this.exit(slot, r, i, t);
        else this.drop(r);
      }
    }
  }

  sitDown(slot, r, i, seed) {
    this.drop(r);
    const h = this.cast.take(lookFor(this.cast, seed, this.game.hours, { school: 0.1 }));
    if (h < 0) return;
    const spot = slot.plan.spots[i];
    // The end car at the back has its nose the other way.
    const k = slot.p === 0 ? -1 : 1;
    Object.assign(r, { on: true, h, mode: 0, x: spot.x * k, z: spot.z * k, ex: 0, ez: 0, stride: 0, step: hash(seed, 1) * 6 });
    r.face = spot.type === SEATED ? spot.face + (k < 0 ? Math.PI : 0) : hash(seed, 2) < 0.55 ? (r.z > 0 ? -Math.PI / 2 : Math.PI / 2) : hash(seed, 3) < 0.5 ? 0 : Math.PI;
    if (spot.type === STANDING) r.face += (hash(seed, 4) - 0.5) * 0.8;
    r.turn = r.face;
  }

  // The door to use, and on which side of the train the platform is, in the car's own measure.
  door(slot, x, t) {
    const k = slot.p === 0 ? -1 : 1;
    let best = 0, d = Infinity;
    for (const q of slot.plan.doors) if (Math.abs(q * k - x) < d) [best, d] = [q * k, Math.abs(q * k - x)];
    this.doorX = best;
    this.doorSide = (t.stop.side || 1) * (t.d ? -1 : 1);
  }

  enter(slot, r, i, t) {
    const x = r.x, z = r.z;
    this.door(slot, x, t);
    const aisle = Math.sign(z) * 0.3;
    r.path.set([this.doorX, 0.2 * this.doorSide, x, aisle, x, z]);
    r.n = 3;
    r.i = 0;
    r.x = this.doorX;
    r.z = this.doorSide * (slot.line.width / 2 + 0.2);
    r.mode = COME;
    r.delay = 1.5 + hash(i, slot.k, slot.epoch) * 5;
  }

  exit(slot, r, i, t) {
    this.door(slot, r.x, t);
    const aisle = Math.sign(r.z) * 0.3;
    r.path.set([r.x, aisle, this.doorX, 0.2 * this.doorSide, this.doorX, this.doorSide * (slot.line.width / 2 + 0.2)]);
    r.n = 3;
    r.i = 0;
    r.mode = LEAVING;
    r.delay = 0.3 + hash(i, slot.k, slot.epoch) * 3.5;
  }

  walk(slot, r, dt) {
    if (r.delay > 0) {
      r.delay -= dt;
      return;
    }
    const tx = r.path[r.i * 2], tz = r.path[r.i * 2 + 1];
    const dx = tx - r.x, dz = tz - r.z;
    const d = Math.hypot(dx, dz);
    const step = Math.min(d, 1.1 * dt);
    if (d > 1e-4) {
      r.x += (dx / d) * step;
      r.z += (dz / d) * step;
      r.turn += turnTo(r.turn, Math.atan2(dz, dx)) * (1 - Math.exp(-9 * dt));
    }
    r.stride = 0.45;
    r.step += dt * 4.6;
    if (d - step > 0.03 || ++r.i < r.n) return;
    if (r.mode === LEAVING) return this.drop(r);
    r.mode = 0;
    r.stride = 0;
  }

  car(slot, t, c, dt) {
    if (!slot.line) return;
    const { game, cast } = this;
    const { line } = slot;
    const q = game.trains.car(line, t, c, this.pose);
    const ride = game.travel?.ride;
    const mine = !!ride && ride.line === line && ride.k === slot.k;
    this.refill(slot, t, mine && Math.abs(c - ride.car) <= 1);
    const flip = t.d ? -1 : 1;
    // The player, measured in this car's own directions.
    const yx = mine ? ((ride.car - c) * line.carLen + ride.x) * flip : 1e9;
    const yz = mine ? ride.z * flip : 0;
    const W = line.width / 2;
    // The same for the camera.
    const eye = mine ? game.camera?.position : null, ax = eye ? eye.x - q.x : 1e9, az = eye ? eye.z - q.z : 1e9;
    const cx = (ax * q.c + az * q.s) * flip, cz = (az * q.c - ax * q.s) * flip;
    for (let i = 0; i < slot.riders.length; i++) {
      const r = slot.riders[i];
      if (!r.on) continue;
      const seated = slot.plan.spots[i].type === SEATED && !r.mode;
      if (r.mode) {
        this.walk(slot, r, dt);
        if (!r.on) continue;
      } else {
        r.stride = 0;
        r.turn += turnTo(r.turn, r.face) * (1 - Math.exp(-6 * dt));
      }
      // Step aside for the player.
      let wx = 0, wz = 0, gone = false;
      const near = Math.hypot(r.x - yx, r.z - yz);
      if (near < 1) {
        if (seated) gone = near < 0.46;
        else if (near < 0.75) {
          const away = r.z === yz ? (i % 2 ? 1 : -1) : Math.sign(r.z - yz);
          const z = clamp(yz + away * 0.62, -(W - 0.45), W - 0.45);
          wz = z - r.z;
          if (Math.abs(z - yz) < 0.5) wx = yx + (r.x < yx ? -0.62 : 0.62) - r.x;
        }
      }
      r.ex = ease(r.ex, wx, 9, dt);
      r.ez = ease(r.ez, wz, 9, dt);
      const x = r.x + r.ex, z = r.z + r.ez;
      // Nobody stands inside the player, or right in front of the camera.
      gone ||= (!seated && Math.hypot(x - yx, z - yz) < 0.42) || Math.hypot(x - cx, z - cz) < 0.5;
      if (gone || (r.delay > 0 && r.mode === COME)) {
        cast.hide(r.h);
        continue;
      }
      const lx = x * flip, lz = z * flip;
      cast.set(r.h, q.x + q.c * lx - q.s * lz, q.y + DECK + Math.sin(q.slope) * lx, q.z + q.s * lx + q.c * lz, q.turn + r.turn + (flip < 0 ? Math.PI : 0), r.step, r.stride, seated ? 1 : 0);
    }
  }

  // A free seat near the player on one side of the car, so that sitting down does not mean sitting on somebody.
  freeSeat(ride, side = Math.sign(ride.z)) {
    const t = ride.now;
    const p = t.d ? ride.line.cars - 1 - ride.car : ride.car;
    const slot = this.slots.find((s) => s.line === ride.line && s.k === ride.k && s.p === p && s.plan);
    if (!slot) return null;
    const flip = t.d ? -1 : 1, k = p === 0 ? -1 : 1;
    let best = null, least = 2.5;
    for (let i = 0; i < slot.plan.spots.length; i++) {
      const spot = slot.plan.spots[i];
      const r = slot.riders[i];
      const x = spot.x * k * flip, z = spot.z * k * flip;
      if (spot.type !== SEATED || (r.on && r.mode !== LEAVING) || z * side < 0) continue;
      if (Math.abs(x - ride.x) < least) {
        least = Math.abs(x - ride.x);
        best = { x, z, face: spot.face + (k * flip < 0 ? Math.PI : 0) };
      }
    }
    return best;
  }
}

// ---------- all of it ----------

export class Passersby {
  constructor(game) {
    this.game = game;
    const materials = game.peopleMaterials;
    this.street = new Street(game, materials);
    this.stations = [new Station(game, materials, game.scene), new Station(game, materials, game.scene)];
    this.passengers = new Passengers(game, materials);
    this.sinceStations = 9;
    this.last = null;
  }

  // People in the streets who are on a road right now: { x, y, z }. The traffic brakes for them.
  get walkers() {
    return this.street.walkers;
  }

  clear() {
    this.street.clear();
    for (const s of this.stations) s.clear();
    this.passengers.clear();
    this.sinceStations = 9;
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    if (!(dt > 0)) return;
    const { game } = this;
    const { player } = game;
    // Brought somewhere else at once: start over there. A train never moves this far in one step.
    if (this.last && Math.hypot(player.x - this.last.x, player.z - this.last.z) > 60) this.clear();
    this.last ??= { x: 0, z: 0 };
    this.last.x = player.x;
    this.last.z = player.z;
    game.spots?.begin();
    if (!game.world.underground) this.street.update(dt);
    else this.street.walkers.length = 0;
    this.sinceStations += dt;
    if (this.sinceStations > 0.5) {
      this.sinceStations = 0;
      if (game.stations) this.choose();
    }
    if (game.trains && game.network) {
      for (const s of this.stations) s.update(dt);
      this.passengers.update(dt);
    }
  }

  // The two nearest stations that have their insides built get people.
  choose() {
    const { game } = this;
    const deep = game.world.underground;
    const room = game.travel?.room;
    const near = game.stations.list.filter((s) => s.inner && s.away < 140 && (s.kind === 'under' ? deep && s === room : !deep)).sort((a, b) => a.away - b.away).slice(0, 2);
    for (const slot of this.stations) if (slot.s && !near.includes(slot.s)) slot.clear();
    for (const s of near) {
      if (this.stations.some((slot) => slot.s === s)) continue;
      this.stations.find((slot) => !slot.s)?.load(s);
    }
  }

  // A free seat beside the player in a train, or null. { x, z } like Ride.seat().
  freeSeat(ride) {
    return this.passengers.freeSeat(ride);
  }
}
