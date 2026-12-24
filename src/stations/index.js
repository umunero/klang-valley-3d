// Stations with a look of their own, and the street around them. Every file here with the name of a station is one place,
// see README.md. transit/stations.js asks ownOf() while it builds a station; the street is built by Streets.

import { SITES, siteOf } from '../../shared/stations.js';
import { Build } from '../world/build.js';
import { meshing } from '../world/built.js';
import { Signs, signMaterial, texture } from '../transit/signs.js';
import { arrange, draw, partOf } from './boards.js';

// Vite puts the list of files in here. The tests run without it and add theirs with know().
const files = import.meta.env ? import.meta.glob(['./*.js', '!./index.js', '!./parts.js', '!./boards.js', '!./hall.js'], { eager: true, import: 'default' }) : {};

class Own {
  constructor(site, file) {
    Object.assign(this, { site, file, plan: arrange(file.boards ?? {}) });
    this.part = (name) => partOf(this.plan, name);
  }

  // The picture with all its boards, painted when the first one is needed.
  get map() {
    return (this.paint ??= texture(draw(this.file.boards, this.plan, this.plain ? 0.5 : 1)));
  }

  get material() {
    return (this.day ??= signMaterial(this.map));
  }

  // Below ground.
  get lit() {
    return (this.deep ??= signMaterial(this.map, 1.7));
  }
}
const list = [];
export const know = (file) => list.push(new Own(SITES.find((s) => s.id === file.id), file));
Object.values(files).forEach(know);

// What a station has of its own, or null.
export function ownOf(st) {
  const site = siteOf(st);
  return list.find((o) => o.site === site) ?? null;
}

// The streets around these stations, in two parts: what is seen from far away, and small things close by.
export class Streets {
  constructor(stations) {
    this.stations = stations;
    const { world } = stations;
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
    const { own, x, z, st } = s, b = new Build(), g = new Build(), signs = new Signs(), walls = [];
    const move = (px, y, pz) => [px - x, y - st.y, pz - z];
    b.move = g.move = move;
    yield* own.file[part]({
      b, g, signs, move, plain: quality.plain, part: own.part, ground: (px, pz) => world.terrain.at(px, pz),
      wall: (x0, z0, x1, z1, lo, hi) => walls.push(x0, z0, x1, z1, lo, hi),
    });
    yield;
    if (b.idx.length) stations.put(s, part, yield* meshing(b, stations.solid), stations.open);
    yield;
    stations.put(s, part, signs.mesh(own.material), stations.open, false);
    if (g.idx.length) stations.put(s, part, yield* meshing(g, stations.glass), stations.open, false).renderOrder = 5;
    if (walls.length) s[part].entries.push(world.solids.add(x, z, s.r, walls));
  }
}
