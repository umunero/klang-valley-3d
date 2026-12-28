// Stations with a look of their own, and the street around them. Every file here with the name of a station is one place,
// see README.md. transit/stations.js asks ownOf() while it builds a station; the street is built by Streets. In the built
// game a place is loaded when somebody comes near, see transit/late.js. Until then it has the usual look.

import { SITES } from '../../shared/stations.js';
import { Build } from '../world/build.js';
import { meshing } from '../world/built.js';
import { Signs, signMaterial, texture } from '../transit/signs.js';
import { arrange, draw, partOf } from './boards.js';
import files from './files/later.js';

// What has to be known of a place before it is loaded, by the name of its file: { id, x, z, r, bare }. See vite.config.js.
const PLACES = import.meta.env ? __PLACES__ : {};

// One picture with many boards, painted when the first one is needed.
class Sheet {
  constructor(boards) {
    Object.assign(this, { boards, plan: arrange(boards) });
  }

  map(plain) {
    return (this.paint ??= texture(draw(this.boards, this.plan, plain ? 0.5 : 1)));
  }
}

class Own {
  constructor(site, file) {
    this.site = site;
    this.take(file);
    // Its place in the picture; the fifth number says in which one.
    this.part = (name) => {
      const on = Math.max(0, this.sheets.findIndex(({ plan }) => name in plan.at));
      return [...partOf(this.sheets[on].plan, name), on];
    };
  }

  take(file) {
    // The names of the station and its street, the pictures on the houses around it, and the boards that hang only in its rooms below ground.
    Object.assign(this, { file, sheets: [file.boards, file.pictures, file.rooms].map((boards) => new Sheet(boards ?? {})) });
  }

  // The file of a place that was not there yet. load is gone with that.
  arrive(file) {
    this.take(file);
    this.load = null;
  }

  // The picture with the names, for those who ask for it alone.
  get map() {
    return this.sheets[0].map(this.plain);
  }

  get material() {
    return (this.day ??= signMaterial(this.sheets[0].map(this.plain)));
  }

  get houses() {
    return (this.front ??= signMaterial(this.sheets[1].map(this.plain)));
  }

  // Below ground.
  get lit() {
    return (this.deep ??= signMaterial(this.sheets[0].map(this.plain), 1.7));
  }

  get below() {
    return (this.under ??= signMaterial(this.sheets[2].map(this.plain), 1.25));
  }

  // The surfaces that the station brings for its rooms below ground, on strong devices: { room, pane }, pane for the glass of the platform
  // doors, which move. A list has one for each of its `parts`. Resolves when ready(material) has made their programs. One that the graphics
  // chip refuses is false: ready says so.
  surfaces(st, ready, moving) {
    const { surfaces, pictures } = this.file.room;
    return (this.dress ??= surfaces().then(async ({ roomSurface, paneSurface }) => {
      const place = { st, up: st.ys[0] - st.y, map: this.sheets[2].map(this.plain), ...pictures(this.part) }, room = roomSurface(place), pane = paneSurface(place, moving);
      const made = async (m) => (Array.isArray(m) ? Promise.all(m.map(made)) : (await ready(m)) !== false && m), [walls, glass] = await Promise.all([made(room), made(pane)]);
      return { room: walls, pane: glass };
    }));
  }
}
const list = [];
export const know = (file, site = SITES.find((s) => s.id === file.id)) => {
  if (!site) return void console.error(`The station file "${file.id}" has no entry in shared/stations.js`);
  const own = new Own(site, file);
  list.push(own);
  return own;
};
for (const [path, got] of Object.entries(files)) {
  if (typeof got !== 'function') know(got);
  else {
    const own = know(PLACES[path.slice(path.lastIndexOf('/') + 1)]);
    if (own) own.load = got;
  }
}

// The places that are not loaded yet: own.load() resolves with the file, own.arrive(file) puts it in.
export const waiting = () => list.filter((o) => o.load);
// At the start, before the game knows what it will show: the places around x, z set out with the other files.
export function preload(x, z, reach) {
  for (const { file, load } of waiting()) if (Math.hypot(file.x - x, file.z - z) - file.r < reach) load().catch(() => {});
}

// The looks of whole lines, see lines/README.md. Such a file says for which lines it is, or for which stations of a line.
const looks = import.meta.env ? import.meta.glob(['./lines/*.js', '!./lines/parts.js'], { eager: true, import: 'default' }) : {}, lines = [];
export const knowLine = (file) => lines.push(new Own(null, file));
Object.values(looks).forEach(knowLine);

// What a station has of its own, or the look of its line, or null. One for single stations goes before one for the whole line.
export function ownOf({ codes }) {
  const mine = Object.values(codes), some = (all) => all?.some((c) => mine.includes(c));
  return list.find((o) => !o.load && some(o.site.codes)) ?? lines.find((o) => some(o.file.codes))
    ?? Object.keys(codes).map((id) => lines.find(({ file }) => !file.codes && file.lines.includes(id))).find(Boolean) ?? null;
}

// With the shadows of the sun on, every triangle of a street part is drawn twice: in the picture and in the shadow. And one mesh for a whole place is drawn
// in every direction, also when the player looks away, because its ball reaches over all of it. So a part is cut into pieces of about this many triangles,
// and the graphics code leaves out the pieces that are in neither (issue 27). Nothing changes in the picture.
const PIECE = 2500;

// One big Build cut into pieces of at most `most` triangles that lie together: the triangles are halved again and again along the longer side of
// the place they cover. Every piece has its own vertices, so a piece is a Build of its own.
export function* cutUp(b, most) {
  const n = b.idx.length / 3;
  if (n <= most) return [b];
  const { pos, idx } = b, mid = new Float32Array(n * 2);
  for (let t = 0; t < n; t++) {
    const i = idx[t * 3] * 3, j = idx[t * 3 + 1] * 3, k = idx[t * 3 + 2] * 3;
    mid[t * 2] = (pos[i] + pos[j] + pos[k]) / 3;
    mid[t * 2 + 1] = (pos[i + 2] + pos[j + 2] + pos[k + 2]) / 3;
  }
  yield;
  const groups = [], todo = [Uint32Array.from({ length: n }, (_, t) => t)];
  while (todo.length) {
    const group = todo.pop();
    if (group.length <= most) { groups.push(group); continue; }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const t of group) { const x = mid[t * 2], z = mid[t * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const axis = x1 - x0 > z1 - z0 ? 0 : 1;
    group.sort((p, q) => mid[p * 2 + axis] - mid[q * 2 + axis]);
    todo.push(group.subarray(0, group.length >> 1), group.subarray(group.length >> 1));
    yield;
  }
  const pieces = [], at = new Int32Array(pos.length / 3);
  for (const group of groups) {
    const piece = new Build(), used = [];
    at.fill(-1);
    for (const t of group) {
      for (let c = 0; c < 3; c++) {
        const v = idx[t * 3 + c];
        if (at[v] < 0) {
          at[v] = piece.pos.length / 3;
          used.push(v);
          piece.pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
          piece.dir.push(b.dir[v * 4], b.dir[v * 4 + 1], b.dir[v * 4 + 2], b.dir[v * 4 + 3]);
          piece.paint.push(b.paint[v * 4], b.paint[v * 4 + 1], b.paint[v * 4 + 2], b.paint[v * 4 + 3]);
          piece.info.push(b.info[v * 4], b.info[v * 4 + 1], b.info[v * 4 + 2], b.info[v * 4 + 3]);
          piece.uv.push(b.uv[v * 2], b.uv[v * 2 + 1]);
          if (b.extra.length) piece.extra.push(b.extra[v * 4], b.extra[v * 4 + 1], b.extra[v * 4 + 2], b.extra[v * 4 + 3]);
        }
        piece.idx.push(at[v]);
      }
    }
    pieces.push(piece);
    yield;
  }
  return pieces;
}

// The streets around these stations, in two parts: what is seen from far away, and small things close by.
export class Streets {
  constructor(stations) {
    this.stations = stations;
    const { world } = stations;
    for (const own of lines) own.plain = stations.quality.plain;
    this.list = list.map((own) => {
      const { x, z, r, bare = [] } = own.file;
      own.plain = stations.quality.plain;
      for (const strip of bare) world.keepClear(...strip);
      return { own, x, z, r, st: { y: world.terrain.at(x, z) }, far: null, near: null };
    });
  }

  update(x, z) {
    const { quality, world } = this.stations;
    for (const s of this.list) {
      if (s.own.load) continue; // nothing to build before the file is there
      const away = Math.hypot(s.x - x, s.z - z) - s.r;
      for (const [part, reach] of [['far', quality.shells], ['near', quality.halls]]) {
        if (!s[part] && away < reach) {
          const made = (s[part] = { objects: [], entries: [], ready: false });
          made.job = world.chores.add(this.build(s, part), { rank: 1, done: () => (made.ready = true) });
        } else if (s[part] && away > reach + 90) this.stations.drop(s, part);
      }
    }
  }

  *build(s, part) {
    const { stations } = this, { world, quality } = stations;
    const { own, x, z, st } = s, b = new Build(), g = new Build(), boards = [new Signs(), new Signs()], walls = [];
    const move = (px, y, pz) => [px - x, y - st.y, pz - z];
    b.move = g.move = move;
    yield* own.file[part]({
      b, g, signs: { add: (corners, part) => boards[part[4] ?? 0].add(corners, part) }, move, plain: quality.plain, part: own.part, ground: (px, pz) => world.terrain.at(px, pz),
      wall: (x0, z0, x1, z1, lo, hi) => walls.push(x0, z0, x1, z1, lo, hi),
    });
    yield;
    if (b.idx.length) for (const piece of quality.shadows ? yield* cutUp(b, PIECE) : [b]) stations.put(s, part, yield* meshing(piece, stations.solid), stations.open);
    yield;
    stations.put(s, part, boards[0].mesh(own.material), stations.open, false);
    if (own.file.pictures) stations.put(s, part, boards[1].mesh(own.houses), stations.open, false);
    if (g.idx.length) stations.put(s, part, yield* meshing(g, stations.glass), stations.open, false).renderOrder = 5;
    if (walls.length) s[part].entries.push(world.solids.add(x, z, s.r, walls));
  }
}
