// Stations with a look of their own, and the street around them. Every file here with the name of a station is one place,
// see README.md. transit/stations.js asks ownOf() while it builds a station; the street is built by Streets. In the built
// game a place is loaded when somebody comes near, see transit/late.js. Until then it has the usual look.

import { SITES } from '../../shared/stations.js';
import { Build } from '../world/build.js';
import { meshing } from '../world/built.js';
import { underfoot } from '../world/underfoot.js';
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
    return (this.day ??= signMaterial(this.sheets[0].map(this.plain), 0, this.file.cut));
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
    const { own, x, z, st } = s, b = new Build(), g = new Build(), boards = [new Signs(), new Signs()], walls = [], floors = [];
    const move = (px, y, pz) => [px - x, y - st.y, pz - z];
    b.move = g.move = move;
    yield* own.file[part]({
      b, g, signs: { add: (corners, part, out) => boards[part[4] ?? 0].add(corners, part, out) }, move, plain: quality.plain, part: own.part, ground: (px, pz) => world.terrain.at(px, pz),
      wall: (x0, z0, x1, z1, lo, hi) => walls.push(x0, z0, x1, z1, lo, hi),
      // The floor of a bridge or a slope with steps on it: the corners of a flat piece, [x, y, z]. What lies on the ground is found by itself, see underfoot.js.
      floor: (corners) => { for (let k = 2; k < corners.length; k++) for (const [px, y, pz] of [corners[0], corners[k - 1], corners[k]]) floors.push(px, pz, y); },
    });
    yield;
    const { raised, steps } = yield* underfoot(b, x, st.y, z, { land: (px, pz) => world.terrain.at(px, pz), floors });
    if (b.idx.length) stations.put(s, part, yield* meshing(b, stations.solid), stations.open);
    yield;
    stations.put(s, part, boards[0].mesh(own.material), stations.open, false);
    if (own.file.pictures) stations.put(s, part, boards[1].mesh(own.houses), stations.open, false);
    if (g.idx.length) stations.put(s, part, yield* meshing(g, stations.glass), stations.open, false).renderOrder = 5;
    if (walls.length || floors.length || raised.length) s[part].entries.push(world.solids.add(x, z, s.r, walls, floors, [], [], [], raised, steps));
  }
}
