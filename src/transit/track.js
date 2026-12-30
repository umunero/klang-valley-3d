// Builds the tracks: viaducts, walls beside cuttings, tunnels, rails and overhead wires. The line
// is cut into pieces of a few hundred metres that appear when you come near.

import * as THREE from 'three';
import { clamp, sum } from '../core/math.js';
import { resting } from '../core/settle.js';
import { TILE, ringInTiles } from '../../shared/geo.js';
import { topAt } from '../../shared/overtracks.js';
import { stationLayout, toWorld, tubesAt } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { CAST } from '../world/citylight.js';
import { richMaterial } from '../world/materials.js';
import { Grow } from '../world/mesh.js';
import { fixed } from '../world/shortway.js';
import { intoSquares } from '../world/sorting.js';
import { squared, watch } from '../world/squares.js';
import { coverOf, within, withPoints } from './cover.js';
import { crossingsOf, openWalls, tracksBeside } from './crossing.js';
import { BED, DECK, beforeTwin, ringOf, wallRound } from './tube.js';

const OPEN = 2.15; // from the middle of a track to its parapet
const PIECE = 36; // points per piece
const WALL = [2.55, 3.45]; // from the middle of a track to the wall beside it in a cutting, its inside and its outside
const BANK = 0.95; // so high it stands over the ground
const SLAB = 0.3, THIN = 0.1, ROOM = 3.85; // a street over a cutting: its slab, how thin that may be where little room is left, and so high over the rails its underside is. The highest train there has 3.72 m
const OUT = 2.9, RIM = 1.05; // where such a slab comes out of the ground: its outside from the middle of a track, and the low walls on it
const SEEN = 400; // so far into a tunnel one can see from outside, or from it to its mouth
const BEHIND = 0.4; // the ground is open so far beyond the middle between two tracks, or a line of grass is left there
const LIP = 2.4; // metres: so far the bed goes on beside the end of a wall
const OVER = 0.05; // metres: what goes across two tracks is made in two halves, and each reaches so far over the middle
const ASIDE = 2.75, HIGH = 4.9; // the wide hall where trains change the track: its walls from the middle of the track beside them, and its ceiling over the rails
// What is over the rails from one point to the next, besides the sky and a tunnel
const STREET = 1, SUNKEN = 2, HALL = 3, WIDE = 4;

// Colour and surface of every part.
const C = {
  deck: [150, 148, 142, KIND.concrete], side: [188, 186, 179, KIND.concrete], under: [152, 151, 146, KIND.concrete], rail: [104, 88, 76, 0], shiny: [190, 190, 190, KIND.steel],
  tube: [104, 106, 108, KIND.concrete], dark: [58, 60, 63, 0], shade: [104, 102, 97, KIND.concrete], slab: [84, 83, 80, KIND.concrete], path: [158, 152, 143, KIND.concrete], wall: [172, 169, 160, KIND.concrete], steel: [120, 126, 130, 0], plate: [168, 172, 174, KIND.steel], stones: [140, 130, 120, KIND.ballast],
  red: [196, 38, 32, 0], white: [236, 234, 228, 0], lid: [157, 154, 146, KIND.concrete],
};
const LID = -1.6, UNDER = -2.0; // the top of the slab under the beams of a monorail station, as the ring round its hall has it, and its bottom

// Where the other track is from point i to the next: how far to the right at both, and on which side. Zeros if it is too far away to share the bed.
function twin(t, i) {
  const a = t.nb[i], b = t.nb[i + 1];
  return a && b && Math.abs(a) < 7 ? [a, b, Math.sign(a) === Math.sign(b) ? Math.sign(a) : 0] : [0, 0, 0];
}

// Flat pieces with four corners. Their numbers go into lists that can be drawn as they are, because turning long lists
// into such ones at the end held up a picture on weak phones.
export class Shape {
  constructor(ox, oy, oz) {
    Object.assign(this, { ox, oy, oz });
    this.pos = new Grow(Float32Array);
    this.dir = new Grow(Int8Array);
    this.paint = new Grow(Uint8Array);
    this.info = new Grow(Uint8Array);
    this.uv = new Grow(Float32Array);
    this.idx = new Grow(Uint16Array);
    this.count = 0;
    this.s0 = this.s1 = 0; // where along the line the next pieces start and end
    this.lit = 0;
  }

  corner(p, nx, ny, nz, color, glow, s, w) {
    const { pos, dir, paint, info, uv, lit } = this;
    pos.a[pos.n++] = p[0] - this.ox;
    pos.a[pos.n++] = p[1] - this.oy;
    pos.a[pos.n++] = p[2] - this.oz;
    dir.a[dir.n++] = nx * 127;
    dir.a[dir.n++] = ny * 127;
    dir.a[dir.n++] = nz * 127;
    dir.a[dir.n++] = 0;
    paint.a[paint.n++] = color[0];
    paint.a[paint.n++] = color[1];
    paint.a[paint.n++] = color[2];
    paint.a[paint.n++] = glow * 255;
    info.a[info.n++] = color[3];
    info.a[info.n++] = 0;
    info.a[info.n++] = lit * 255;
    info.a[info.n++] = 0;
    uv.a[uv.n++] = s;
    uv.a[uv.n++] = w;
  }

  quad(a, b, c, d, color, glow = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const { idx, s0, s1, count: n } = this;
    const w = Math.sqrt(ux * ux + uy * uy + uz * uz) / 2;
    this.pos.room(12);
    this.dir.room(16);
    this.paint.room(16);
    this.info.room(16);
    this.uv.room(8);
    this.corner(a, nx, ny, nz, color, glow, s0, -w);
    this.corner(b, nx, ny, nz, color, glow, s0, w);
    this.corner(c, nx, ny, nz, color, glow, s1, w);
    this.corner(d, nx, ny, nz, color, glow, s1, -w);
    idx.room(6);
    idx.a[idx.n++] = n;
    idx.a[idx.n++] = n + 1;
    idx.a[idx.n++] = n + 2;
    idx.a[idx.n++] = n;
    idx.a[idx.n++] = n + 2;
    idx.a[idx.n++] = n + 3;
    this.count += 4;
  }

  *mesh(material) {
    if (!this.count) return null;
    const g = fixed(new THREE.BufferGeometry()), pos = this.pos.done(), idx = this.idx.done();
    const squares = yield* intoSquares({ pos, idx });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.dir.done(), 4, true));
    g.setAttribute('aPaint', new THREE.BufferAttribute(this.paint.done(), 4, true));
    g.setAttribute('aInfo', new THREE.BufferAttribute(this.info.done(), 4));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.uv.done(), 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = watch(new THREE.Mesh(squared(g, squares), material));
    m.position.set(this.ox, this.oy, this.oz);
    m.updateMatrix();
    m.matrixAutoUpdate = false;
    return m;
  }
}

// Where two tunnels begin beside each other, their mouths stand in one line, half way between the places where each would begin. A roof that goes on there moves with them.
// And so do the ends of roofs.
function sideBySide(lines, part = 'tunnels') {
  const same = (a, b) => Math.abs(a - b) < 0.01, isMouth = (line, s) => part !== 'tunnels' && line.tunnels.some((way) => same(way[0], s) || same(way[1], s));
  const mouths = lines.flatMap((line) => line[part].flatMap((way) => [0, 1].filter((end) => way[end] > 1 && way[end] < line.s.at(-1) - 1 && !isMouth(line, way[end])).map((end) => {
    const s = way[end], i = line.s.findIndex((v) => v >= s), f = (s - line.s[i - 1]) / (line.s[i] - line.s[i - 1]), k = end ? -1 : 1; // k: which way it goes in
    const [x, z, y, dx, dz] = ['x', 'z', 'y', 'dx', 'dz'].map((key) => line[key][i - 1] + (line[key][i] - line[key][i - 1]) * f);
    return { line, way, end, x, z, y, dx: dx * k, dz: dz * k, k, move: 0 };
  })));
  for (const m of mouths) for (const o of mouths) {
    const x = o.x - m.x, z = o.z - m.z, u = x * m.dx + z * m.dz;
    if (o.line !== m.line && Math.abs(u) < 12 && Math.abs(z * m.dx - x * m.dz) < 7 && Math.abs(o.y - m.y) < 2 && o.dx * m.dx + o.dz * m.dz > 0.9) m.move = (u / 2) * m.k;
  }
  for (const { line, way, end, move } of mouths) {
    for (const roof of part === 'tunnels' ? line.roofs : []) for (const e of [0, 1]) if (same(roof[e], way[end])) roof[e] += move;
    way[end] += move;
  }
  if (part === 'tunnels') sideBySide(lines, 'roofs');
}

// Does a track run straight from one point to another, and the one beside it, too? off: so many metres beside the line are still straight.
const LONG = 120, APART = 0.3; // metres: how far that other one is away is known to 0.1 m
function straight({ x, z, nb }, a, b, off) {
  const ux = x[b] - x[a], uz = z[b] - z[a], l = Math.hypot(ux, uz);
  if (l > LONG) return false;
  for (let i = a + 1; i < b; i++) {
    const vx = x[i] - x[a], vz = z[i] - z[a], f = (vx * ux + vz * uz) / (l * l);
    if (Math.abs(vx * uz - vz * ux) > off * l || Math.abs(nb[a] + (nb[b] - nb[a]) * f - nb[i]) > APART) return false;
  }
  return true;
}

// The surfaces of tracks. Their programs take long, so city.js begins with them before there is a track.
export const trackSurfaces = () => ({ material: richMaterial('track'), inside: richMaterial('tunnel', { options: { side: THREE.DoubleSide } }) });

export class Tracks {
  // later: whoever makes them goes through plan() piece by piece, because all of it at once would hold up the page.
  constructor(network, world, quality, surfaces = trackSurfaces(), later = false) {
    this.world = world;
    this.quality = quality;
    this.shadows = quality.shadows;
    this.beam = network.lines.findIndex((l) => l.type === 'Monorail');
    Object.assign(this, surfaces);
    this.open = resting(new THREE.Group()); // seen from outside
    this.deep = resting(new THREE.Group()); // seen only underground
    this.dark = resting(new THREE.Group()); // seen only while the tunnels are not
    world.surface.add(this.open, this.dark);
    world.group.add(this.deep);
    this.deep.visible = false;
    this.pieces = [];
    this.at = { x: Infinity, z: Infinity }; // where the pieces were last looked at from
    // Tunnels leave room for the halls of stations, up to the walls at their ends. Half-sunken stations bring their own walls.
    const place = (st, long) => ({ x: st.x, z: st.z, tx: st.tx, tz: st.tz, ys: st.ys, long, st });
    this.halls = network.stations.filter((s) => s.kind === 'under').map((s) => place(s, tubesAt(s)));
    this.cuts = network.stations.filter((s) => s.sunken).map((s) => place(s, stationLayout(s).long + 1.5));
    if (!later) for (const _ of this.plan(network));
  }

  // Works out what lies over and beside all tracks, opens the ground, and lists the pieces that update() builds.
  *plan(network) {
    const { world } = this;
    const lines = network.tracks.map((t) => {
      const line = { l: t.l, d: t.d, x: sum(t.x), y: sum(t.y), z: sum(t.z), nb: sum(t.nb, 10) }, { x, y, z } = line, n = x.length;
      const s = (line.s = new Float64Array(n)), dx = (line.dx = new Float32Array(n)), dz = (line.dz = new Float32Array(n)), ground = (line.ground = new Float32Array(n)), depth = new Float32Array(n);
      for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
        const l = Math.hypot(x[b] - x[a], z[b] - z[a]) || 1;
        dx[i] = (x[b] - x[a]) / l;
        dz[i] = (z[b] - z[a]) / l;
        ground[i] = world.terrain.at(x[i], z[i]);
        depth[i] = ground[i] - y[i];
      }
      return Object.assign(line, t.l === this.beam ? { tunnels: [], roofs: [], stations: [] } : coverOf(line, depth, this.cuts));
    });
    yield;
    sideBySide(lines);
    lines.push(...crossingsOf(network, lines, world.terrain));
    yield;
    openWalls(lines.filter((line) => line.l !== this.beam));
    yield;
    this.tracks = lines.map((line) => this.lay(line));
    yield;
    yield* this.openGround();
    for (const t of this.tracks) {
      for (let i = 0; i < t.x.length - 1; i += PIECE) {
        const to = Math.min(t.x.length - 1, i + PIECE);
        const m = (i + to) >> 1;
        this.pieces.push({ t, from: i, to, x: t.x[m], z: t.z[m], r: (t.s[to] - t.s[i]) / 2 });
      }
    }
    // The monorail has one beam for each track and nothing between them, so from above one would look through the track into the
    // ticket hall of a raised station. The piece of track nearest to it brings a lid.
    for (const st of network.stations) {
      if (!('MR' in st.codes) || st.kind !== 'high') continue;
      let best = null, near = Infinity;
      for (const p of this.pieces) {
        const d = p.t.l === this.beam ? Math.hypot(p.x - st.x, p.z - st.z) : Infinity;
        if (d < near) [best, near] = [p, d];
      }
      if (best) (best.covers ??= []).push(st);
    }
    yield;
    // Trees and street lamps keep away from the tracks.
    for (const t of this.tracks) {
      for (let i = 1; i < t.x.length; i++) {
        if (t.kind[i] === 2) continue;
        this.keepClear(t.x[i - 1], t.z[i - 1], t.x[i], t.z[i], 11, t.y[i - 1], t.y[i]);
      }
    }
  }

  // Metres up to which tracks are there.
  get reach() {
    return Math.min(3200, this.quality.view * 0.45) * this.quality.lines;
  }

  keepClear(...strip) {
    this.world.keepClear(...strip);
  }

  // A track as it is built: with a point wherever something over it begins or ends. line: as for withPoints(), with what coverOf() gives.
  lay(line) {
    const { tunnels, roofs, stations, gaps = [], wides = [] } = line, halls = [], walls = wides.flatMap(([, , wall]) => (wall ? [wall] : []));
    const between = (list, hall, way) => {
      if (!way) return;
      list.push(way);
      for (const p of way) walls.push([p, [hall.tx, hall.tz]]);
    };
    if (tunnels.length) for (const hall of this.halls) if (hall.st.stops.some((q) => q.l === line.l)) between(halls, hall, within(line, hall)); // not one beside it
    if (stations.length) for (const cut of this.cuts) between([], cut, within(line, cut));
    const t = withPoints(line, [...walls, ...[...tunnels, ...roofs, ...gaps].flatMap(([a, b]) => [[a], [b]])]), { s, y, ground } = t, n = s.length, last = n - 1;
    t.kind = new Uint8Array(n); // 0 raised, 1 cutting, 2 tunnel. From one point to the next the higher number counts, so the point at a mouth has a 1
    t.part = new Uint8Array(n); // what is over the rails from here to the next point: STREET, SUNKEN, HALL, WIDE or nothing
    for (let i = 0; i < n; i++) t.kind[i] = y[i] - ground[i] < 0.15 ? 1 : 0;
    for (const [a, b] of tunnels) for (let i = 0; i < n; i++) if ((s[i] > a + 0.02 || (!i && a <= s[0])) && (s[i] < b - 0.02 || (i === last && b >= s[last]))) t.kind[i] = 2;
    for (const [list, what] of [[wides, WIDE], [roofs, STREET], [stations, SUNKEN], [halls, HALL]]) {
      for (const [a, b] of list) for (let i = 0; i < last; i++) if (s[i] + s[i + 1] > 2 * a && s[i] + s[i + 1] < 2 * b) t.part[i] = what;
    }
    if (line.crossing && wides.length) t.beside = tracksBeside(t);
    return t;
  }

  // The wall beside a track from point i to the next: 0 none, 1 the low one of a bridge, 2 that of a cutting. There is none where the other track shares the bed, or where another
  // one runs into this one, see openWalls().
  wallAt(t, i, side) {
    const { s, kind, gaps } = t, both = s[i] + s[i + 1], what = Math.max(kind[i], kind[i + 1]);
    if (what === 2 || twin(t, i)[2] === side || gaps?.some(([a, b, on]) => on === side && both > 2 * a && both < 2 * b)) return 0;
    return what === 0 ? 1 : this.walled(t, i) ? 2 : 0;
  }

  // Which roof is over a track from point i to the next.
  roofAt({ s, roofs }, i) {
    return roofs.find(([a, b]) => s[i] + s[i + 1] > 2 * a && s[i] + s[i + 1] < 2 * b)[2];
  }

  // How far to both sides of a track the ground is open from point i to the next, or 0 where it stays whole. That is in the middle of the walls beside the track.
  gapAt(t, i) {
    const kind = Math.max(t.kind[i], t.kind[i + 1]), part = t.part[i];
    if (kind === 2 || part === SUNKEN) return 0;
    if (part === STREET) return this.roofAt(t, i).roof ? (WALL[0] + OUT) / 2 : 0;
    if (kind === 1) return (WALL[0] + WALL[1]) / 2;
    // On its way down a track is still raised where the ground already lies over its concrete.
    for (const k of [i, i + 1]) {
      if (t.y[k] - t.ground[k] > 1.5) continue;
      for (const v of [-OPEN, 0, OPEN]) if (this.world.terrain.at(t.x[k] - t.dz[k] * v, t.z[k] + t.dx[k] * v) > t.y[k] + DECK - 0.04) return OPEN + 0.12;
    }
    return 0;
  }

  // Cuts the ground and the streets open over the tracks, in stretches that are straight. A see-through place in the picture of the ground would have a soft edge, and that
  // looks like water.
  *openGround() {
    const { rails, under } = this.world;
    // from, to: points of the track. side: where the other track is. wide: how far to a side without one. more: so many metres more at both ends
    const cut = (list, t, from, to, side, wide, more) => {
      const at = (k, s, u) => { const v = s * (s === side ? Math.abs(t.nb[k]) / 2 + BEHIND : wide); return [t.x[k] + t.dx[k] * u - t.dz[k] * v, t.z[k] + t.dz[k] * u + t.dx[k] * v]; };
      ringInTiles(list, [...at(from, -1, -more[0]), ...at(to, -1, more[1]), ...at(to, 1, more[1]), ...at(from, 1, -more[0])]);
    };
    for (const [n, t] of this.tracks.entries()) {
      if (t.l === this.beam) continue;
      if (n % 6 === 5) yield;
      const last = t.s.length - 1, walled = (i) => i < 0 || i === last || Math.max(t.kind[i], t.kind[i + 1]) === 2 || t.part[i] === STREET; // a wall stands across there
      const ramp = (i) => t.part[i] === STREET && !!this.roofAt(t, i).roof;
      let from = 0, wide = 0, side = 0;
      for (let i = 0; i <= last; i++) {
        const w = i < last ? this.gapAt(t, i) : 0, k = w && twin(t, i)[2];
        if (wide && (w !== wide || k !== side || !straight(t, from, i + 1, wide > OUT ? 0.25 : 0.06))) { // the wall of a cutting is 0.9 m thick, others less
          // Where a roof only just comes out of the ground, that goes on for a bit.
          const more = (q) => (!walled(q) || ramp(q) ? 0.05 : ramp(from) ? -0.5 : 0.2);
          cut(rails, t, from, i, side, wide, [more(from - 1), more(i)]);
          wide = 0;
        }
        if (w && !wide) [from, wide, side] = [i, w, k];
      }
      // The ground has a curtain at the edges of a map tile that hangs far down. Where one looks into a tunnel or out of it, it must not hang into that.
      const apart = (list, i) => Math.floor((Math.min(list[i], list[i + 1]) - 4) / TILE) !== Math.floor((Math.max(list[i], list[i + 1]) + 4) / TILE);
      for (const [a, b] of t.tunnels) for (let i = 0; i < last; i++) {
        if (t.kind[i] !== 2 && t.kind[i + 1] !== 2) continue;
        if (Math.min(Math.abs(t.s[i] - a), Math.abs(t.s[i] - b)) < SEEN && (apart(t.x, i) || apart(t.z, i))) cut(under, t, i, i + 1, 0, 3.3, [0.1, 0.1]);
      }
    }
    for (const { st, long } of this.cuts) {
      const L = stationLayout(st);
      ringInTiles(rails, [[-long, L.v0 - 0.2], [long, L.v0 - 0.2], [long, L.v1 + 0.2], [-long, L.v1 + 0.2]].flatMap(([u, v]) => toWorld(st, u, v)));
    }
  }

  // Looks what is near now and then, and builds the closest piece that is missing.
  update(x, z) {
    this.deep.visible = this.world.showDeep;
    this.dark.visible = !this.world.showDeep;
    if (this.job && !this.job.over) return;
    if (!this.missing && Math.hypot(x - this.at.x, z - this.at.z) < 40) return;
    this.at = { x, z };
    let best = null, near = this.reach;
    for (const p of this.pieces) {
      const d = Math.hypot(p.x - x, p.z - z) - p.r;
      if (p.built) {
        if (d > this.reach + 300) this.drop(p);
      } else if (d < near) [best, near] = [p, d];
    }
    this.missing = !!best;
    if (best) this.job = this.world.chores.add(this.build(best), { rank: near < 300 ? 0 : 3 });
  }

  drop(p) {
    for (const m of p.built) {
      m.parent?.remove(m);
      m.geometry.dispose();
    }
    if (p.walls) this.world.solids.remove(p.walls);
    p.walls = p.built = null;
  }

  *build(p) {
    const { t, from, to } = p;
    const m = (from + to) >> 1;
    const [open, deep, dark] = [0, 1, 2].map(() => new Shape(t.x[m], t.y[m], t.z[m]));
    p.built = [];
    const walls = []; // nobody walks onto tracks at street level
    // A place beside the track: v metres to the right, y above the rails.
    const at = (i, v, y) => [t.x[i] - t.dz[i] * v, t.y[i] + y, t.z[i] + t.dx[i] * v];
    const land = (i, v, y) => {
      const x = t.x[i] - t.dz[i] * v, z = t.z[i] + t.dx[i] * v;
      return [x, this.world.terrain.at(x, z) + y, z];
    };
    const band = (g, i, a0, b0, a1, b1, color, glow) => g.quad(a0, b0, b1, a1, color, glow);
    deep.lit = 0.2;
    // Where a wall ends, the bed goes on beside it for a bit, [from, to, side, wide]: that of the other track may begin somewhat later there. But not into the way of its trains: where
    // that one lies much higher or lower, nobody knows here how far away it is, and the bed goes on for a narrow strip only.
    const lips = [];
    for (let i = Math.max(1, from - 4); i < Math.min(t.s.length - 1, to + 4) && t.l !== this.beam; i++) for (const side of [-1, 1]) {
      const [a, b] = [this.wallAt(t, i - 1, side), this.wallAt(t, i, side)], far = t.nb[i] * side;
      if (!a !== !b) lips.push([t.s[i] - (a ? LIP : 0), t.s[i] + (b ? LIP : 0), side, far > 0 ? Math.min(1.5, Math.max(0.1, far - 1.7 - OPEN)) : 0.7]);
    }
    for (let i = from; i < to; i++) {
      const j = i + 1;
      if ((i - from) % 4 === 3) yield;
      for (const g of [open, deep]) [g.s0, g.s1] = [t.s[i], t.s[j]];
      if (t.l === this.beam) {
        this.monorail(open, i, at, band);
        continue;
      }
      const kind = Math.max(t.kind[i], t.kind[j]), part = t.part[i];
      const g = kind === 2 ? deep : open;
      const side = twin(t, i)[2], wall = (s) => this.wallAt(t, i, s);
      const tube = kind === 2 && part !== HALL && part !== WIDE;
      const floor = DECK - (t.crossing ? (kind === 2 ? 0.01 : 0.02) : kind !== 2 && t.d ? 0.01 : 0); // where two beds lie on each other, one has to be lower
      const shared = (s) => kind !== 2 && !wall(s) && (side === s || !part); // the bed of another track lies there
      // How far the bed goes to a side: in a tube up to its wall, in a hall up to that of the hall, else under the wall beside it. Beside another track it goes on a bit beyond the
      // middle, or up to below the wall of that one, because the two do not meet exactly everywhere: through a slit one would see the sky.
      const edge = (k, s) => {
        const far = Math.sign(t.nb[i + k]) === s ? Math.abs(t.nb[i + k]) : 0;
        if (kind === 2) return tube ? BED : side === s ? far / 2 : 2.4;
        const own = kind ? 2.7 : shared(s) ? OPEN + 0.24 : OPEN;
        return !far || wall(s) ? own : Math.max(far / 2 + 0.25, far - (kind ? 3.2 : 2.2), side === s ? 0 : own);
      };
      const L = [-edge(0, -1), -edge(1, -1)], R = [edge(0, 1), edge(1, 1)];
      const stones = (t.l === 1 || t.l === 2 || t.l === 6) && kind !== 2 && t.y[i] - t.ground[i] < 2.6;
      band(g, i, at(i, L[0], floor), at(i, R[0], floor), at(j, L[1], floor), at(j, R[1], floor), stones ? C.stones : C.deck);
      // Of two tracks beside each other the one is often a bit higher. That step is closed, for those who look at it from the train and for those below a bridge.
      const high = t.y[i] - t.ground[i] >= 2.6, foot = kind === 0 && high ? -1.9 : -1.2;
      if (shared(1)) band(g, i, at(i, R[0], floor), at(i, R[0], foot), at(j, R[1], floor), at(j, R[1], foot), C.side);
      if (shared(-1)) band(g, i, at(i, L[0], foot), at(i, L[0], floor), at(j, L[1], foot), at(j, L[1], floor), C.side);
      for (const [a, b, s, wide] of kind === 2 ? [] : lips) {
        const long = t.s[j] - t.s[i], p0 = Math.max(0, (a - t.s[i]) / long), p1 = Math.min(1, (b - t.s[i]) / long), v = (kind ? 2.7 : OPEN) * s;
        if (p0 >= p1) continue;
        const on = (f) => (s > 0 ? [v, v + wide] : [v - wide, v]).map((w) => { const p = at(i, w, floor), q = at(j, w, floor); return p.map((c, n) => c + (q[n] - c) * f); });
        band(g, i, ...on(p0), ...on(p1), stones ? C.stones : C.deck);
      }
      // Rails, the slabs below them, and the metal plate that pulls Kelana Jaya trains along.
      for (const r of [-0.75, 0.75]) {
        if (!stones) {
          band(g, i, at(i, r - 0.24, DECK + 0.13), at(i, r + 0.24, DECK + 0.13), at(j, r - 0.24, DECK + 0.13), at(j, r + 0.24, DECK + 0.13), C.under);
          band(g, i, at(i, r - 0.24, DECK), at(i, r - 0.24, DECK + 0.13), at(j, r - 0.24, DECK), at(j, r - 0.24, DECK + 0.13), C.under);
          band(g, i, at(i, r + 0.24, DECK + 0.13), at(i, r + 0.24, DECK), at(j, r + 0.24, DECK + 0.13), at(j, r + 0.24, DECK), C.under);
        }
        band(g, i, at(i, r - 0.036, 0), at(i, r + 0.036, 0), at(j, r - 0.036, 0), at(j, r + 0.036, 0), C.shiny);
        band(g, i, at(i, r - 0.05, DECK + 0.13), at(i, r - 0.036, 0), at(j, r - 0.05, DECK + 0.13), at(j, r - 0.036, 0), C.rail);
        band(g, i, at(i, r + 0.036, 0), at(i, r + 0.05, DECK + 0.13), at(j, r + 0.036, 0), at(j, r + 0.05, DECK + 0.13), C.rail);
      }
      if (t.l === 0) band(g, i, at(i, -0.16, -0.09), at(i, 0.16, -0.09), at(j, -0.16, -0.09), at(j, 0.16, -0.09), C.plate);

      if (kind === 0) {
        for (const s of [-1, 1]) {
          if (!wall(s)) continue;
          const v = OPEN * s, w = (OPEN + 0.24) * s, hi = 0.72;
          const flip = s > 0;
          const strip = (a, b, color) => (flip ? band(g, i, a(i), b(i), a(j), b(j), color) : band(g, i, b(i), a(i), b(j), a(j), color));
          strip((k) => at(k, v, floor), (k) => at(k, v, hi), C.side);
          strip((k) => at(k, v, hi), (k) => at(k, w, hi), C.side);
          // The end of the wall, where the next piece has none like it on this side. The wall of a cutting stands a bit further away from the rails: the end reaches over to it.
          // Between the two one looked below the ground, into the sky.
          for (const [k, q, turn] of [[i, i - 1, 1], [j, j, -1]]) {
            const next = q < 0 || q > t.s.length - 2 || Math.max(t.kind[q], t.kind[q + 1]) === 2 ? 1 : this.wallAt(t, q, s), x = next === 2 ? (WALL[0] + 0.01) * s : w;
            if (next === 1) continue;
            const end = [at(k, x, floor), at(k, x, hi), at(k, v, hi), at(k, v, floor)], back = [at(k, w, -1.2), at(k, w, hi), at(k, x, hi), at(k, x, -1.2)];
            g.quad(...(s * turn > 0 ? end : end.reverse()), C.side);
            if (next === 2) g.quad(...(s * turn > 0 ? back : back.reverse()), C.side);
          }
          const low = (k) => t.y[k] - t.ground[k] < 2.6;
          if (low(i) || low(j)) {
            strip((k) => at(k, w, hi), (k) => { const q = land(k, w, -0.4); q[1] = Math.min(q[1], t.y[k] - 0.5); return q; }, C.side);
            const a = at(i, w, hi), b = at(j, w, hi);
            walls.push(a[0], a[2], b[0], b[2], Math.min(a[1], b[1]) - 3.4, Math.max(a[1], b[1]));
          }
          else {
            strip((k) => at(k, w, hi), (k) => at(k, w, -0.95), C.side);
            strip((k) => at(k, w, -0.95), (k) => at(k, 1.25 * s, -1.9), C.under);
          }
        }
        if (high) {
          const [a, b] = [wall(-1) ? [-1.25, -1.25] : L, wall(1) ? [1.25, 1.25] : R];
          band(g, i, at(i, b[0], -1.9), at(i, a[0], -1.9), at(j, b[1], -1.9), at(j, a[1], -1.9), C.under);
        }
      } else {
        for (const s of [-1, 1]) {
          if (wall(s) !== 2) continue;
          const [v, w] = WALL.map((q) => q * s);
          const strip = (a, b, color) => (s > 0 ? band(g, i, a(i), b(i), a(j), b(j), color) : band(g, i, b(i), a(i), b(j), a(j), color));
          const top = (k, q) => { const p0 = land(k, q, BANK); p0[1] = Math.max(p0[1], t.y[k] + 0.7); return p0; };
          strip((k) => at(k, v, floor), (k) => top(k, v), C.wall);
          strip((k) => top(k, v), (k) => top(k, w), C.side);
          strip((k) => top(k, w), (k) => land(k, w, -0.4), C.wall);
          // The end of the wall, where the next piece has none on this side. A tunnel closes it with the wall round its mouth, a street with the one across.
          for (const [k, q, turn] of [[i, i - 1, 1], [j, j, -1]]) {
            if (q < 0 || q > t.kind.length - 2 || Math.max(t.kind[q], t.kind[q + 1]) === 2 || t.part[q] === STREET || this.wallAt(t, q, s) === 2) continue;
            const end = [at(k, w, floor), top(k, w), top(k, v), at(k, v, floor)];
            g.quad(...(s * turn > 0 ? end : end.reverse()), C.wall);
          }
          const a = land(i, w, 0), b = land(j, w, 0);
          walls.push(a[0], a[2], b[0], b[2], Math.min(a[1], b[1]) - 1, Math.max(a[1], b[1]) + 1.1);
        }
      }

      if (part === STREET) this.box(open, t, i, at, land, band, walls);
      if (part === WIDE && t.crossing) this.wide(deep, t, i, at, band);

      // Tunnels: a tube with a lamp and cables. The first part is also drawn for people outside.
      if (tube) {
        const mouth = this.mouth(t, i);
        for (const h of mouth < 5 ? [deep, open] : [deep]) this.tube(h, t, i, j, at, band, h === open);
        if (mouth === 0) this.portal(open, t, i, at, land, walls);
        if (mouth === 4) this.plug(dark, t, i, at);
      }
      if (t.l === 6 && kind !== 2 && t.no[i] % 5 === 0 && !t.crossing) this.mast(open, t, i, at, side);
      if (t.l === 6) {
        const wire = 5.35;
        band(kind === 2 ? deep : open, i, at(i, -0.02, wire), at(i, 0.02, wire), at(j, -0.02, wire), at(j, 0.02, wire), C.dark);
        band(kind === 2 ? deep : open, i, at(i, 0, wire + 0.03), at(i, 0, wire), at(j, 0, wire + 0.03), at(j, 0, wire), C.dark);
      }
    }
    for (const i of [0, t.x.length - 1]) if ((i === from || i === to) && this.isEnd(t, i)) this.ending(open, deep, t, i, land, walls);
    for (const st of p.covers ?? []) this.lid(open, st);
    if (walls.length) p.walls = this.world.solids.add(p.x, p.z, p.r + 10, walls);
    for (const [shape, group, material] of [[open, this.open, this.material], [deep, this.deep, this.inside], [dark, this.dark, this.material]]) {
      const mesh = yield* shape.mesh(material);
      if (!mesh) continue;
      mesh.castShadow = mesh.receiveShadow = this.shadows && group === this.open;
      if (mesh.castShadow) {
        mesh.layers.enable(CAST);
        if (this.world.light) this.world.light.stale = true;
      }
      group.add(mesh);
      this.world.finished(mesh);
      p.built.push(mesh);
    }
  }

  // The concrete beam that the monorail rides on, with the rails for its electricity on both sides.
  monorail(g, i, at, band) {
    const j = i + 1, w = 0.4, deep = -1.5;
    const strip = (v0, y0, v1, y1, color) => band(g, i, at(i, v0, y0), at(i, v1, y1), at(j, v0, y0), at(j, v1, y1), color);
    strip(-w, 0, w, 0, C.deck);
    strip(w, 0, w, deep, C.side);
    strip(-w, deep, -w, 0, C.side);
    strip(w, deep, -w, deep, C.under);
    for (const s of [-1, 1]) {
      const v = s * (w + 0.07);
      if (s > 0) strip(v, -0.62, v, -0.76, C.plate);
      else strip(v, -0.76, v, -0.62, C.plate);
      if (s > 0) strip(w, -0.62, v, -0.62, C.steel);
      else strip(v, -0.62, -w, -0.62, C.steel);
    }
  }

  // A slab of concrete under the beams of a station, from the edge of one platform to the edge of the other (at an end station to
  // the far edge of the hall), as long as the hall, in pieces of 6 m so that it follows a curving track.
  lid(g, st) {
    const L = stationLayout(st), H = L.hall.u, n = Math.ceil((2 * H) / 6), [p, q] = L.platforms;
    const edge = (u) => [p.b(u), q ? q.a(u) : L.v1];
    const at = (u, v, y) => { const [x, z] = toWorld(st, u, v); return [x, st.y + y, z]; };
    g.s0 = 0;
    g.s1 = 1;
    for (let i = 0; i < n; i++) {
      const u0 = -H + (2 * H * i) / n, u1 = -H + (2 * H * (i + 1)) / n, [a0, c0] = edge(u0), [a1, c1] = edge(u1);
      g.quad(at(u0, a0, LID), at(u0, c0, LID), at(u1, c1, LID), at(u1, a1, LID), C.lid);
    }
    for (const e of [-H, H]) {
      const [a, c] = edge(e), pts = [at(e, a, UNDER), at(e, c, UNDER), at(e, c, LID), at(e, a, LID)];
      g.quad(...(e < 0 ? pts : pts.reverse()), C.lid);
    }
  }

  // Does a line end at this end of a track? Not where another track goes on.
  isEnd(t, i) {
    for (const o of this.tracks) {
      for (let k = 1; o !== t && k < o.x.length; k++) {
        const ax = o.x[k - 1] - t.x[i], az = o.z[k - 1] - t.z[i];
        if (Math.abs(ax) > 60 || Math.abs(az) > 60 || Math.abs(o.y[k] - t.y[i]) > 3) continue;
        const ux = o.x[k] - o.x[k - 1], uz = o.z[k] - o.z[k - 1], f = clamp(-(ax * ux + az * uz) / (ux * ux + uz * uz || 1), 0, 1);
        if (Math.hypot(ax + ux * f, az + uz * f) < 1.2) return false;
      }
    }
    return true;
  }

  // The end of a line: a buffer stop on the rails, and a wall that closes the viaduct, the cutting or the tunnel.
  ending(open, deep, t, i, land, walls) {
    const into = i ? -1 : 1, k = i ? i - 1 : 0, kind = Math.max(t.kind[k], t.kind[k + 1]), g = kind === 2 ? deep : open;
    // u metres along the rails from their end, v to the right, y above the rails
    const at = (u, v, y) => [t.x[i] + t.dx[i] * u * into - t.dz[i] * v, t.y[i] + y, t.z[i] + t.dz[i] * u * into + t.dx[i] * v];
    const face = (a, b, c, d, color, glow) => (into > 0 ? g.quad(a, b, c, d, color, glow) : g.quad(b, a, d, c, color, glow));
    // lean: how much further along its upper end lies
    const box = (u0, u1, v0, v1, y0, y1, color, lean = 0, glow = 0) => {
      const a = u0 + lean, b = u1 + lean;
      face(at(a, v0, y1), at(a, v1, y1), at(b, v1, y1), at(b, v0, y1), color, glow);
      face(at(u1, v0, y0), at(b, v0, y1), at(b, v1, y1), at(u1, v1, y0), color, glow);
      face(at(u0, v0, y0), at(u0, v1, y0), at(a, v1, y1), at(a, v0, y1), color, glow);
      face(at(u0, v1, y0), at(u1, v1, y0), at(b, v1, y1), at(a, v1, y1), color, glow);
      face(at(u0, v0, y0), at(a, v0, y1), at(b, v0, y1), at(u1, v0, y0), color, glow);
    };
    // A beam in red and white, and a red lamp on it
    const board = (u, w, y0, y1, parts) => {
      for (let q = 0; q < parts; q++) box(u, u + 0.14, w * ((2 * q) / parts - 1), w * ((2 * q + 2) / parts - 1), y0, y1, q % 2 ? C.white : C.red);
      box(u + 0.02, u + 0.14, -0.08, 0.08, y1, y1 + 0.17, C.red, 0, 1);
    };
    g.s0 = 0;
    g.s1 = 1;
    if (t.l === this.beam) {
      face(at(0, -0.4, -1.5), at(0, 0.4, -1.5), at(0, 0.4, 0), at(0, -0.4, 0), C.side);
      box(0.1, 0.5, -0.3, 0.3, 0, 0.8, C.steel);
      board(0.5, 0.56, 0.36, 0.76, 4);
      return;
    }
    for (const v of [-0.75, 0.75]) {
      box(1.3, 1.46, v - 0.08, v + 0.08, DECK, 1.16, C.steel);
      box(0.4, 0.54, v - 0.06, v + 0.06, DECK, 0.92, C.steel, 0.78);
    }
    board(1.46, 1.26, 0.72, 1.1, 6);

    const other = t.nb[k] && t.nb[k + 1] && Math.abs(t.nb[k]) < 7 ? t.nb[i] : 0; // where the other track is
    const edge = (s, own) => s * (Math.sign(other) === s ? Math.abs(other) / 2 : own);
    if (kind === 2) {
      if (t.part[k] === HALL) return;
      const ring = ringOf(t.nb[i]).map((p) => at(0, ...p));
      for (let q = 0; q < 11; q++) g.quad(at(0, 0, 1.95), ring[q], ring[(q + 1) % 11], ring[(q + 1) % 11], C.tube);
      return;
    }
    const low = t.y[i] - t.ground[i] < 2.6;
    const v0 = edge(-1, kind ? WALL[1] : OPEN + 0.24), v1 = edge(1, kind ? WALL[1] : OPEN + 0.24);
    const y0 = low ? Math.min(DECK, land(i, v0, -0.4)[1] - t.y[i], land(i, v1, -0.4)[1] - t.y[i]) : -0.95;
    const y1 = kind ? Math.max(0.7, land(i, v0, BANK)[1] - t.y[i], land(i, v1, BANK)[1] - t.y[i]) : 0.72;
    box(-0.24, 0, v0, v1, y0, y1, C.side);
    if (!low) face(at(0, edge(-1, 1.25), -1.9), at(0, edge(1, 1.25), -1.9), at(0, v1, -0.95), at(0, v0, -0.95), C.under);
    else {
      const a = at(-0.12, v0, y1), b = at(-0.12, v1, y1);
      walls.push(a[0], a[2], b[0], b[2], a[1] - Math.max(3.4, y1 + 1), a[1] + (kind ? 0.15 : 0));
    }
  }

  // Is the track in an open cutting with walls from point i to the next? Half-sunken stations bring their own.
  walled(t, i) {
    return Math.max(t.kind[i], t.kind[i + 1]) === 1 && !t.part[i];
  }

  // How many points it is from the nearest tunnel mouth.
  mouth(t, i) {
    for (let k = 0; k < 6; k++) {
      if (i - k < 0 || i + 1 + k >= t.kind.length) return 9;
      if (t.kind[i - k] !== 2 || t.kind[i + 1 + k] !== 2) return k;
    }
    return 9;
  }

  tube(g, t, i, j, at, band, outside) {
    const [here, next] = [i, j].map((k) => ringOf(t.nb[k]).map((p) => at(k, ...p))), side = (k, v, y) => at(k, beforeTwin(v, t.nb[k], 0.2), y);
    for (let q = 0; q < 10; q++) band(g, i, here[q], here[q + 1], next[q], next[q + 1], outside ? C.dark : q % 2 ? C.tube : [98, 100, 102, KIND.concrete]);
    if (outside) {
      // Its track is not drawn for people outside. Without a floor they would see the sky through it, in a bend also below the foot of its wall.
      const [r0, l0, r1, l1] = [here[0], here[10], next[0], next[10]], under = (p) => [p[0], p[1] - 0.09, p[2]];
      band(g, i, under(l0), under(r0), under(l1), under(r1), C.dark);
      band(g, i, l0, under(l0), l1, under(l1), C.dark);
      band(g, i, under(r0), r0, under(r1), r1, C.dark);
      return;
    }
    // Cables on one side, a walkway with a rail and lamps on the other.
    for (const [y0, y1] of [[1.0, 1.08], [1.2, 1.28], [1.4, 1.48]]) band(g, i, side(i, 2.6, y0), side(i, 2.6, y1), side(j, 2.6, y0), side(j, 2.6, y1), C.dark);
    const m = (p, q, f) => p.map((v, k) => v + (q[k] - v) * f);
    const l0 = m(side(i, -2.42, 2.75), side(j, -2.42, 2.75), 0.42), l1 = m(side(i, -2.42, 2.75), side(j, -2.42, 2.75), 0.55);
    const h0 = m(side(i, -2.34, 2.93), side(j, -2.34, 2.93), 0.42), h1 = m(side(i, -2.34, 2.93), side(j, -2.34, 2.93), 0.55);
    g.quad(h0, l0, l1, h1, [255, 240, 205, 0], 1);
  }

  // The wide hall below the ground where trains change the track, from point i to the next: a floor, a ceiling and two walls round all three tracks. At both ends a wall
  // stands round the openings of the two tubes.
  wide(g, t, i, at, band) {
    const j = i + 1, [left, right] = [0, 1].map((n) => (k, v, y) => at(k, t.beside[k][n].v + v, t.beside[k][n].up + y)); // beside the track on that side
    const strip = (a, b, color, glow) => band(g, i, a(i), b(i), a(j), b(j), color, glow), low = DECK - 0.02;
    for (const [a, b] of [[(k) => left(k, -ASIDE, low), (k) => left(k, 0, low)], [(k) => left(k, 0, low), (k) => right(k, 0, low)], [(k) => right(k, 0, low), (k) => right(k, ASIDE, low)]]) strip(a, b, C.deck);
    strip((k) => right(k, ASIDE, HIGH), (k) => left(k, -ASIDE, HIGH), C.dark);
    const sides = [(y, off) => (k) => left(k, off - ASIDE, y), (y, off) => (k) => right(k, ASIDE - off, y)];
    for (const [n, on] of sides.entries()) {
      const wall = (y0, y1, off, color) => strip(...(n ? [on(y0, off), on(y1, off)] : [on(y1, off), on(y0, off)]), color);
      wall(low, HIGH, 0, C.tube);
      for (const y of [1, 1.2, 1.4]) wall(y, y + 0.08, 0.06, C.dark); // cables
      const lamp = (y, off, f) => { const [p, q] = [i, j].map(on(y, off)); return p.map((c, k) => c + (q[k] - c) * f); };
      const [a, b] = n ? [2.75, 2.93] : [2.93, 2.75];
      g.quad(lamp(a, 0.1, 0.42), lamp(b, 0.1, 0.42), lamp(b, 0.1, 0.55), lamp(a, 0.1, 0.55), [255, 240, 205, 0], 1);
    }
    for (const [k, q, into] of [[i, i - 1, 1], [j, j, -1]]) {
      if (t.part[q] === WIDE) continue;
      const half = (t.beside[k][1].v - t.beside[k][0].v) / 2;
      for (const [on, v0, v1] of [[left, -ASIDE - 0.1, half], [right, -half, ASIDE + 0.1]]) for (const piece of wallRound(v0, v1, DECK - 0.1, HIGH + 0.1)) {
        const face = piece.map(([v, y]) => on(k, v, y));
        g.quad(...(into > 0 ? face : face.reverse()), C.tube);
      }
    }
  }

  // Where the part of a tunnel ends that people outside can see: it is dark there, or they would see daylight at the end of every tunnel.
  plug(g, t, i, at) {
    const back = t.kind[i - 4] !== 2 ? i + 1 : i, middle = at(back, 0, 1.95);
    const ring = ringOf(t.nb[back]).map((p) => at(back, ...p).map((c, k) => middle[k] + (c - middle[k]) * 1.06)); // a little bigger than the tube, or one sees a line of light at its foot
    for (let q = 0; q < 11; q++) {
      const [a, b] = [ring[q], ring[(q + 1) % 11]];
      g.quad(middle, ...(back > i ? [a, b, b] : [b, a, a]), C.dark);
    }
  }

  // The wall round the mouth of a tunnel. It stands where the tube begins, between the walls of the cutting. Where the cutting has a roof up to there it only closes what
  // is open between the two.
  portal(g, t, i, at, land, walls) {
    const into = t.kind[i] !== 2 ? 1 : -1, k = into > 0 ? i : i + 1, before = into > 0 ? i - 1 : i + 1;
    const ring = ringOf(t.nb[k]);
    if (t.part[before] !== STREET) this.across(g, t, k, into, ring, land, walls, { least: 5.6 });
    else this.across(g, t, k, into, ring, land, walls, { wide: WALL[0], flat: this.slab(t, k, this.roofAt(t, before)).under });
  }

  // A wall across the cutting that looks at the trains that come in. k: the point where it stands. into: 1 if they go in along the track, -1 against it. ring: the opening in it,
  // as [v, y] from its foot on the right over its top to its foot on the left. wide: how far to the sides it reaches. least: so high over the rails its top is at least. flat: only
  // up to there, below a roof. from, to: its front and its back, in metres further in. back: how high over the rails its back begins, where that is not in the ground.
  across(g, t, k, into, ring, land, walls, { wide = WALL[1], least = 0, flat = 0, from = 0, to = 0.5, back = null }) {
    const nb = Math.abs(t.nb[k]) < 7 ? t.nb[k] : 0, [L, R] = [-1, 1].map((s) => s * (Math.sign(nb) === s ? Math.abs(nb) / 2 + OVER : wide)); // beside another track it ends in the middle
    const over = (v, y) => land(k, v, y)[1] - t.y[k]; // so far over the rails is what lies y metres over the ground
    const l = flat || Math.max(over(L, BANK), least), r = flat || Math.max(over(R, BANK), least), top = (v) => l + ((r - l) * (v - L)) / (R - L);
    const { s0, s1 } = g;
    // d metres further in, v to the right, y over the rails. The corners of a face go against the clock, as one sees them who looks into the opening.
    const p = (d, v, y) => [t.x[k] + t.dx[k] * d * into - t.dz[k] * v, t.y[k] + y, t.z[k] + t.dz[k] * d * into + t.dx[k] * v];
    const face = (a, b, c, d, color) => (into > 0 ? g.quad(a, b, c, d, color) : g.quad(d, c, b, a, color));
    const strip = (v0, low0, high0, v1, low1, high1) => {
      const a = Math.max(v0, L), b = Math.min(v1, R), f = (v, p0, p1) => p0 + ((p1 - p0) * (v - v0)) / (v1 - v0);
      if (b - a < 0.001) return;
      [g.s0, g.s1] = into > 0 ? [b, a] : [a, b];
      face(p(from, b, f(b, low0, low1)), p(from, b, f(b, high0, high1)), p(from, a, f(a, high0, high1)), p(from, a, f(a, low0, low1)), C.wall);
    };
    const sides = ring.map((q) => q[0]);
    for (let q = 0; q < ring.length - 1; q++) {
      const [[v0, y0], [v1, y1]] = sides[q] < sides[q + 1] ? [ring[q], ring[q + 1]] : [ring[q + 1], ring[q]];
      if (v1 - v0 < 0.001) continue;
      if (y0 + y1 > 3.9) strip(v0, y0, top(v0), v1, y1, top(v1));
      else strip(v0, DECK, y0, v1, DECK, y1);
    }
    const a = Math.min(...sides), b = Math.max(...sides), low = (v) => over(v, -0.4), behind = (v) => back ?? low(v);
    strip(L, DECK, top(L), a, DECK, top(a));
    strip(b, DECK, top(b), R, DECK, top(R));
    [g.s0, g.s1] = [from, to];
    if (flat) {
      // The tube is wider than the way before it. Who comes out would look past the ends of the walls there.
      for (const s of [-1, 1]) {
        const v0 = s < 0 ? L - 0.35 : R, v1 = v0 + 0.35;
        if (Math.sign(nb) !== s) face(p(0, v0, DECK), p(0, v0, flat), p(0, v1, flat), p(0, v1, DECK), C.dark);
      }
      [g.s0, g.s1] = [s0, s1];
      return;
    }
    // Its underside before the point, its top, and what stands out of the ground behind it.
    const foot = ring[1][1];
    if (from < 0) face(p(from, a, foot), p(0, a, foot), p(0, b, foot), p(from, b, foot), C.slab);
    face(p(from, L, l), p(from, R, r), p(to, R, r), p(to, L, l), C.side);
    face(p(to, R, behind(R)), p(to, L, behind(L)), p(to, L, l), p(to, R, r), C.wall);
    // Its ends. Beside another track it goes on there.
    if (Math.sign(nb) !== -1) face(p(to, L, low(L)), p(from, L, low(L)), p(from, L, l), p(to, L, l), C.wall);
    if (Math.sign(nb) !== 1) face(p(from, R, low(R)), p(to, R, low(R)), p(to, R, r), p(from, R, r), C.wall);
    [g.s0, g.s1] = [s0, s1];
    const x = land(k, L, 0), z = land(k, R, 0);
    walls.push(x[0], x[2], z[0], z[2], Math.min(x[1], z[1]) - 1, Math.max(x[1] + 1.1, z[1] + 1.1, t.y[k] + l, t.y[k] + r)); // it may stand on a roof
  }

  // The slab of a roof at a point: how high over the rails its underside and its top are. A street stays where it is: the slab is thinner where little room is left.
  slab(t, k, roof) {
    const { x, y, z, dx, dz, nb } = t, other = Math.abs(nb[k]) < 7 ? nb[k] : 0, from = Math.min(other, 0) - WALL[0], step = (Math.abs(other) + 2 * WALL[0]) / 4;
    if (roof.roof) {
      const top = topAt(roof, x[k], z[k]) - y[k];
      return { top, under: top - SLAB };
    }
    let top = Infinity;
    for (let q = 0; q < 5; q++) top = Math.min(top, this.world.terrain.at(x[k] - dz[k] * (from + q * step), z[k] + dx[k] * (from + q * step)) - y[k]);
    return { top, under: Math.min(Math.max(top - SLAB, ROOM), top - THIN) };
  }

  // A street over the cutting from point i to the next, see shared/overtracks.js: the walls beside the tracks go up to its slab, and at its ends one stands across. The
  // ground and the street lie on it as everywhere. Only where the rails are too high for that, it stands out of the ground, with low walls along its edges.
  box(g, t, i, at, land, band, walls) {
    const j = i + 1, side = twin(t, i)[2], roof = this.roofAt(t, i), slabs = [i, j].map((k) => this.slab(t, k, roof)), of = (k) => slabs[k - i];
    const edge = (k, s, v, more = 0) => (side === s ? t.nb[k] / 2 + s * more : s * v);
    // On the side s, from a to b: upwards or outwards it looks at the track, else away from it.
    const strip = (s, a, b, color) => (s > 0 ? band(g, i, a(i), b(i), a(j), b(j), color) : band(g, i, b(i), a(i), b(j), a(j), color));
    for (const s of [-1, 1]) if (side !== s) strip(s, (k) => at(k, edge(k, s, WALL[0]), DECK), (k) => at(k, edge(k, s, WALL[0]), of(k).under), C.shade);
    const across = (y, v, color, k = 1, more = 0, up = 0) => band(g, i, ...[i, j].flatMap((q) => [-k, k].map((s) => at(q, edge(q, s, v, more), of(q)[y] + up))), color); // k: 1 it looks up, -1 down
    // The slab over the other track lies up to 4 cm higher or lower: the undersides reach over each other. An edge between them would shine through the ground, which is
    // drawn up to 0.2 m farther away than it is, see uPush in src/world/materials.js.
    across('under', WALL[0], C.slab, -1, OVER);
    across('top', WALL[0], C.slab, -1, OVER, -0.06); // unseen, for the shadow: that of the underside begins a bit below it, and the sun would shine on the top of the walls
    if (roof.roof) {
      across('top', OUT, C.path, 1, 0, -0.04); // the way on it has paving of its own, see `links` in shared/stations.js
      for (const s of [-1, 1]) if (side !== s) this.rim(g, t, i, s, roof, of, at, land, strip, walls);
    }
    for (const [k, q, into] of [[i, i - 1, 1], [j, j, -1]]) {
      if (q < 0 || q > t.s.length - 2 || t.part[q] === STREET || Math.max(t.kind[q], t.kind[q + 1]) === 2) continue; // another roof goes on there, or a tunnel
      const [L, R] = [-1, 1].map((s) => edge(k, s, WALL[0], OVER)), { under, top } = of(k), ring = [[R, DECK], [R, under], [L, under], [L, DECK]];
      this.across(g, t, k, into, ring, land, walls, t.part[q] === SUNKEN ? { wide: WALL[0], from: -0.13, to: 0.13 } : roof.roof ? { least: top + RIM, from: -0.02, back: top - 0.05 } : {}); // in line with the wall of the station
    }
  }

  // The outside of a roof that stands out of the ground, on the side s, with a low wall along the edge of what lies on it. Where a way leads on to it that has a gap.
  rim(g, t, i, s, roof, of, at, land, strip, walls) {
    const j = i + 1, l = t.s[j] - t.s[i], v = s * OUT, w = s * (OUT - 0.2), gaps = [];
    for (const [x, z, half] of roof.doors ?? []) {
      const u = (x - t.x[i]) * t.dx[i] + (z - t.z[i]) * t.dz[i], off = (z - t.z[i]) * t.dx[i] - (x - t.x[i]) * t.dz[i];
      if (off * s > 0 && u + half > 0 && u - half < l) gaps.push([Math.max(0, u - half) / l, Math.min(l, u + half) / l]);
    }
    strip(s, (k) => at(k, v, of(k).top), (k) => land(k, v, -0.4), C.wall);
    const place = (f, v, y) => at(i, v, of(i).top + y).map((c, k) => c + (at(j, v, of(j).top + y)[k] - c) * f), ground = Math.min(land(i, v, 0)[1], land(j, v, 0)[1]);
    let from = 0;
    for (const [a, b] of [...gaps.sort((p, q) => p[0] - q[0]), [1, 1]]) {
      if (a - from > 0.01) {
        const face = (p, q, color) => (s > 0 ? g.quad(p(from), q(from), q(a), p(a), color) : g.quad(q(from), p(from), p(a), q(a), color));
        face((f) => place(f, w, 0), (f) => place(f, w, RIM), C.wall);
        face((f) => place(f, w, RIM), (f) => place(f, v, RIM), C.side);
        face((f) => place(f, v, RIM), (f) => place(f, v, 0), C.wall);
        for (const [f, k] of [[from, 1], [a, -1]]) {
          const end = [place(f, v, 0), place(f, v, RIM), place(f, w, RIM), place(f, w, 0)];
          g.quad(...(s * k > 0 ? end : end.reverse()), C.wall);
        }
        const [p, q] = [place(from, v, RIM), place(a, v, RIM)];
        walls.push(p[0], p[2], q[0], q[2], ground - 1, Math.max(p[1], q[1]));
      }
      if (b > a) {
        const [p, q] = [place(a, v, -0.3), place(b, v, -0.3)];
        walls.push(p[0], p[2], q[0], q[2], ground - 1, Math.min(p[1], q[1]));
      }
      from = Math.max(from, b);
    }
  }

  // A post holding the electric wire of the airport line.
  mast(g, t, i, at, side) {
    const s = side === 1 ? -1 : 1;
    const v = 2.95 * s;
    const post = (v0, y0, v1, y1, w, color) => {
      const o = (q, y, du, dv) => { const p = at(i, q + dv, y); return [p[0] + t.dx[i] * du, p[1], p[2] + t.dz[i] * du]; };
      const up = Math.abs(y1 - y0) > Math.abs(v1 - v0);
      for (const [a, b] of [[-w, -w], [w, -w], [w, w], [-w, w]].map((p, q, l) => [p, l[(q + 1) % 4]])) {
        if (up) g.quad(o(v0, y0, b[0], b[1]), o(v0, y0, a[0], a[1]), o(v1, y1, a[0], a[1]), o(v1, y1, b[0], b[1]), color);
        else g.quad(o(v0, y0 + b[1], b[0], 0), o(v0, y0 + a[1], a[0], 0), o(v1, y1 + a[1], a[0], 0), o(v1, y1 + b[1], b[0], 0), color);
      }
    };
    post(v, DECK, v, 6.9, 0.1, C.steel);
    post(v, 6.1, 0, 5.5, 0.03, C.steel);
    post(v, 6.7, 0, 6.6, 0.03, C.steel);
  }
}
