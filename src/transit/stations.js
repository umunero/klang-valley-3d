// Builds the stations: platforms, roofs, ticket halls, walkways to the street and, for the
// underground ones, street entrances and the halls below. Everything is made in station
// coordinates (x along the platform, y above the rails, z to the right) and appears nearby only.

import * as THREE from 'three';
import { resting } from '../core/settle.js';
import { CUT, DOOR, EXIT, FLOOR, GATES, RUN, STAIR, STEPS, exitShape, galleriesOf, onFloor, onWay, pastHead, stationLayout, toWorld, tubesAt } from '../../shared/station.js';
import { LANDINGS } from '../../shared/links.js';
import { TILE, tileKey } from '../../shared/geo.js';
import { clamp, time } from '../core/math.js';
import { CAST } from '../world/citylight.js';
import { Build, KIND } from '../world/build.js';
import { geometryOf, meshing } from '../world/built.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import { fixed } from '../world/shortway.js';
import { underfoot } from '../world/underfoot.js';
import { build as hallBelow } from '../stations/hall.js';
import { entranceOf, holeOf, tunnelOf } from '../stations/hall/climb.js';
import { Streets, ownOf } from '../stations/index.js';
import { pieces } from '../stations/hall/outline.js';
import { siteOf } from '../../shared/stations.js';
import * as jamek from './jamekrooms.js';
import { InView } from './inview.js';
import { Late } from './late.js';
import * as walks from './walks/rooms.js';
import { doorsOf } from './network.js';
import { passages } from './passage.js';
import { ROOF, Rooms, roofFrom, roomsOf, stairRoofFrom, waysOut } from './rooms.js';
import { Display, PART, Signs, passageSigns, posterMap, signMaterial, stationSigns } from './signs.js';
import { DECK, SHELL, TOP, wallRound } from './tube.js';
import { HALF, LANE as WAY, MACHINES, RAIL, SHOP, THICK, bridgeDoors, doorOf, endsOf, gatesOf, passes, planOf, shopAt, ticketsOf, turnsBetween } from './turns.js';

const LOW = 2.15; // people cannot walk under anything lower
const ENTRY = { w: 4.4, l: 9 }; // street entrance of an underground station
const ROOM = 3.9; // height of an underground platform hall
const SIGN = 2.3; // the sign over the stairs from the street hangs so high
const CROWN = 6; // metres from a raised station to the closest tree: the widest crowns reach 5.5 m
const AHEAD = 16; // so far in front of the stairs to the street no tree stands in the way, or hides them from the street
const ON = 1.7; // metres from the middle of a footbridge that belong to it
const BEFORE = 7; // the same at the stations that were built after photos: their trees stay as they were approved
const LID = 0.6; // metres: so high is what closes the openings of stairs whose station has not come yet
const PIECE = 6; // metres, see coverHall()
const DOWN = 60; // metres from an entrance: so far one sees from the street that its stairs lead down

const C = {
  floor: 0xbdb7ab, hall: 0xc9c3b7, edge: 0x8f8b84, yellow: 0xe9b220, concrete: 0xb9b6ae, dark: 0x3c4147, steel: 0xb4bbc0, frame: 0x5d666d,
  roof: 0xe3e6e7, under: 0xeef0ef, glass: 0xa9c8d0, panel: 0xdadddc, lamp: 0xfff4dc, seat: 0x9aa3a9, red: 0xb3261e, granite: 0xa39e95,
};

const LEAF_VERTEX = `attribute vec4 aAt; attribute float aOpen; attribute vec4 aMore;`;
const LEAF = `transformed.x += aMore.x * aOpen;
  { float tc = cos(aAt.w), ts = sin(aAt.w); transformed = vec3(transformed.x * tc - transformed.z * ts, transformed.y, transformed.z * tc + transformed.x * ts) + aAt.xyz; }`;
const LEAF_NORMAL = `{ float nc = cos(aAt.w), ns = sin(aAt.w); objectNormal = vec3(objectNormal.x * nc - objectNormal.z * ns, objectNormal.y, objectNormal.z * nc + objectNormal.x * ns); }`;
const MOVING = { vertexTop: LEAF_VERTEX, vertex: LEAF, normal: LEAF_NORMAL };

// The surfaces of stations, made before there is a station, see trackSurfaces() in track.js.
export const stationSurfaces = () => ({
  solid: richMaterial('station'), room: richMaterial('room', { options: { side: THREE.DoubleSide } }), glass: glassMaterial('station'),
  leaf: richMaterial('leaf', { surfaces: ['steel', 'screen'], ...MOVING }), leafGlass: glassMaterial('leaf', MOVING), poster: signMaterial(posterMap()),
});

export class Stations {
  constructor(network, world, tracks, quality, surfaces = stationSurfaces()) {
    Object.assign(this, { network, world, tracks, quality, shadows: quality.shadows }, surfaces);
    this.open = resting(new THREE.Group());
    this.deep = resting(new THREE.Group());
    this.ways = resting(new THREE.Group()); // seen from the street and from below, see waysUp()
    this.nearStairs = false; // is somebody near stairs that lead from the street into the rooms below in one piece, or down there?
    world.surface.add(this.open);
    world.group.add(this.deep, this.ways);
    this.ready = null; // makes the programs of surfaces that come later, see city.js
    this.display = new Display();
    this.led = signMaterial(this.display.map);
    this.bright = signMaterial(this.display.map, 1.25); // for the screens that a station has of its own
    this.leaves = { full: leafShape(2.25), half: leafShape(1.32) };
    this.passages = passages(network.stations); // ways on foot between two stations, see passage.js
    this.stops = new Map(network.stations.map((st) => [st, []])); // of each station, line by line
    for (const l of network.lines) for (const q of l.stops.flat()) this.stops.get(q.station).push(q);
    this.list = network.stations.map((st) => this.prepare(st));
    for (const strip of LANDINGS) tracks.keepClear(...strip);
    this.insides = []; // those of them whose inside is there, in the same order: a few of many, and every picture asks for them again and again
    this.streets = new Streets(this);
    this.late = new Late(this); // the places that are loaded when they are needed
  }

  prepare(st) {
    const L = stationLayout(st);
    const { terrain } = this.world;
    const s = { st, L, id: st.id, name: st.name, x: st.x, z: st.z, kind: st.kind, lines: [...new Set(st.stops.map((q) => q.l))].map((l) => this.network.lines[l]) };
    s.passage = this.passages.get(st.id) ?? null;
    s.others = this.network.hubs.get(st.hub)?.filter((o) => o !== st) ?? []; // the other stations to change to, on foot
    s.style = s.lines[0].id;
    s.vault = ['KG', 'PY', 'SA', 'MR'].includes(s.style);
    s.color = parseInt(s.lines[0].color.slice(1), 16);
    // Which trains stop at which platform edge. side -1 is the edge at a, 1 the edge at b.
    s.edges = L.platforms.flatMap((p, i) => [-1, 1].map((side, k) => ({ p, platform: i, side, track: p.edges[k] })))
      .filter((e) => e.track >= 0)
      .map((e) => ({ ...e, y: st.stacked ? st.ys[e.platform] : st.y, stops: this.stops.get(st).filter((q) => q.track === e.track) }));
    for (const e of s.edges) {
      e.doors = e.stops.length ? doorsOf(e.stops[0].line) : [];
      for (const q of e.stops) q.edge = e;
    }
    s.galleries = []; // to exits beyond the ends of the hall
    let r = L.long + 12;
    const ahead = siteOf(st) ? BEFORE : AHEAD;
    if (st.kind === 'under') {
      // Where the ways from the street down to the hall are built, the entrances know from them where they are.
      s.exits = st.exits.map((e, i) => {
        if (s.passage?.plan.climbs) return joined(s.passage, e, i);
        return { ...e, y: terrain.at(e.x, e.z), sx: e.x - Math.cos(e.a) * (ENTRY.l / 2 + 1.6), sz: e.z - Math.sin(e.a) * (ENTRY.l / 2 + 1.6), out: e.a + Math.PI };
      });
      if (s.passage?.plan.climbs) {
        const { climbs, hall } = s.passage.plan;
        s.inView = new InView(st, climbs.flat());
        this.coverHall(st, hall);
      }
      for (const e of s.exits) {
        r = Math.max(r, Math.hypot(e.x - st.x, e.z - st.z) + 8);
        const c = Math.cos(e.a), q = Math.sin(e.a);
        const view = Math.max(ahead === AHEAD ? 6 + AHEAD : 6, 4 - (e.ways?.[0].door ?? 0));
        this.tracks.keepClear(e.x - c * view, e.z - q * view, e.x + c * 5, e.z + q * 5, 8);
        if (e.mouth) this.tracks.keepClear(e.x - c * 21, e.z - q * 21, e.x + c * 14, e.z + q * 14, 10);
        if (e.ways) this.cutWays(e, c, q);
        else this.cutGround(e, c, q);
      }
    } else {
      const floor = st.y + L.hall.y;
      s.exits = st.exits.map((e, i) => {
        let drop = floor - terrain.at(...toWorld(st, e.u, (e.side > 0 ? L.v1 : L.v0) + e.side * (e.out + EXIT / 2)));
        let shape = exitShape(L, e, Math.max(0, drop));
        for (let i = 0; i < 4; i++) {
          drop = Math.max(0, floor - terrain.at(...toWorld(st, ...shape.foot)));
          shape = exitShape(L, e, drop);
        }
        const [sx, sz] = toWorld(st, shape.foot[0] + shape.step[0] * 1.5, shape.foot[1] + shape.step[1] * 1.5);
        const [ax, az] = toWorld(st, ...shape.start), [bx, bz] = toWorld(st, ...shape.corner), [cx, cz] = toWorld(st, ...shape.top);
        r = Math.max(r, Math.hypot(sx - st.x, sz - st.z) + 4, Math.hypot(bx - st.x, bz - st.z) + 4); // where stairs lead back the bridge is farther out
        this.tracks.keepClear(ax, az, bx, bz, 8);
        const out = Math.atan2(st.tz * shape.step[0] + st.tx * shape.step[1], st.tx * shape.step[0] - st.tz * shape.step[1]);
        this.tracks.keepClear(cx, cz, sx + Math.cos(out) * ahead, sz + Math.sin(out) * ahead, 8);
        return { ...e, station: s.id, i, u: shape.corner[0], shape, drop, sx, sz, out };
      });
      s.galleries = galleriesOf(s.exits);
      const m = (L.v0 + L.v1) / 2;
      if (st.sunken) {
        const [x, z] = toWorld(st, 0, m);
        this.world.solids.pits.push({ x, z, c: st.tx, s: st.tz, x0: -L.long - 1.4, x1: L.long + 1.4, w: (L.v1 - L.v0) / 2 + 0.1, r: L.long + 12 });
      }
      this.tracks.keepClear(...toWorld(st, Math.min(-L.long, L.hall.u0), m), ...toWorld(st, Math.max(L.long, L.hall.u1), m), L.v1 - L.v0 + CROWN * 2);
    }
    s.r = r;
    this.wear(s);
    // Where its look puts something beside the station, no tree grows: [u, v, to u, to v, wide]. Only from files that are there at the
    // start, like those of the lines: a place that is loaded later says it with `bare`, which the game knows before.
    for (const [u0, v0, u1, v1, wide] of s.own?.file.shell?.bare ?? []) this.tracks.keepClear(...toWorld(st, u0, v0), ...toWorld(st, u1, v1), wide);
    if (s.passage?.stations[1]) { // of a way through a single station nothing is drawn: it builds its rooms itself
      if (st.kind !== 'under') s.passage.beside(st, waysOut(s, s.passage.stations.indexOf(st)));
      drawn(s.passage).prepare(this, s, s.passage);
    }
    return s;
  }

  // What the file of a station decides about it. Once more when that file is loaded later, see late.js.
  wear(s) {
    const { st } = s;
    s.own = ownOf(st); // what only this station has, see src/stations/README.md
    // Colours of walls and seats for this station alone, from a file that is for several (`colors`, by the code of the station)
    s.tint = Object.values(st.codes).map((c) => s.own?.file.colors?.[c]).find(Boolean) ?? null;
    s.tinted = s.tint && { ...s.own.file.room, ...s.tint };
    // The circle round it, in which what people bump into is looked up, holds all rooms of its hall below ground, see stations/hall.js.
    for (const [u0, u1, v0, v1] of s.own?.file.hall?.rooms ?? []) for (const [u, v] of [[u0, v0], [u0, v1], [u1, v0], [u1, v1]]) s.r = Math.max(s.r, Math.hypot(u, v));
    s.rooms = new Rooms([st], roomsOf(s));
    s.plan = s.lanes = null;
  }

  // Opens the ground where stairs lead down from the street. The cut ends under the slab in front and in the walls around.
  cutGround(e, c, q) {
    this.hole(e.x, e.z, c, q, -4.4, 4.2, 1.8);
    this.world.solids.pits.push({ x: e.x, z: e.z, c, s: q, x0: -3.3, x1: 4.3, w: 1.6, stairs: true });
  }

  // The same over stairs and escalators that go on down to the hall in one piece, see hall/climb.js. Where the ground is whole again they go on close below it. Before
  // the stairs their glass house has a floor of its own: no pavement of the map lies on that.
  cutWays({ x, z, ways }, c, q) {
    const { world } = this, [{ door, w }] = ways, holes = ways.map((way) => holeOf(way));
    const cut = ({ x0, x1, z0, z1 }, what, pit) => {
      const m = (x0 + x1) / 2, k = (z0 + z1) / 2, wide = (z1 - z0) / 2, px = x + c * m - q * k, pz = z + q * m + c * k;
      this.hole(px, pz, c, q, x0 - m, x1 - m, wide, what);
      if (pit) world.solids.pits.push({ x: px, z: pz, c, s: q, x0: x0 - m, x1: x1 - m, w: wide, r: Math.hypot(x1 - m, wide), ...pit });
    };
    for (const hole of holes) cut(hole, world.holes, { stairs: true });
    for (const way of ways) cut(tunnelOf(way), world.under);
    cut({ x0: door, x1: Math.max(...holes.map((hole) => hole.x1)), z0: -w, z1: w }, world.bare, { bare: true });
  }

  // The ground has a curtain at the edges of a map tile that hangs far down. Where one sees the street and the hall below at the same time it would stand in the hall like
  // a wall, so over that it ends below the ground too: in small pieces, for the ground is not level.
  coverHall(st, [u0, u1, v0, v1]) {
    const [n, m] = [u1 - u0, v1 - v0].map((long) => Math.ceil(long / PIECE)), a = (u1 - u0) / n / 2, b = (v1 - v0) / m / 2, whole = (at) => Math.floor((at - a - b) / TILE) === Math.floor((at + a + b) / TILE);
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const [x, z] = toWorld(st, u0 + a * (2 * i + 1), v0 + b * (2 * k + 1));
      if (!whole(x) || !whole(z)) this.hole(x, z, st.tx, st.tz, -a, a, b, this.world.under);
    }
  }

  // The same in station coordinates, for stairs of a way on foot or inside a house: from u0 to u1 the ground is gone, up to
  // end nobody stands on it.
  openGround(st, u0, u1, v, w, from, end) {
    const [x, z] = toWorld(st, (u0 + u1) / 2, v), m = (u0 + u1) / 2;
    this.hole(x, z, st.tx, st.tz, u0 - m, u1 - m, w, this.world.cuts);
    this.world.solids.pits.push({ x, z, c: st.tx, s: st.tz, x0: from - m, x1: end - m, w: w + 0.02, r: 16, stairs: true });
  }

  // Streets, paths and pavements of the map are gone from u0 to u1 and v0 to v1, the ground stays: for what a station paves itself.
  clearStreet(st, u0, u1, v0, v1) {
    const u = (u0 + u1) / 2;
    this.hole(...toWorld(st, u, (v0 + v1) / 2), st.tx, st.tz, u0 - u, u1 - u, (v1 - v0) / 2, this.world.bare);
  }

  hole(x, z, c, q, l0, l1, w, holes = this.world.holes) {
    const ring = [[l0, -w], [l1, -w], [l1, w], [l0, w]].flatMap(([l, k]) => [x + c * l - q * k, z + q * l + c * k]);
    const r = Math.hypot(Math.max(-l0, l1), w) + 1;
    for (let tx = Math.floor((x - r) / TILE); tx <= Math.floor((x + r) / TILE); tx++) {
      for (let tz = Math.floor((z - r) / TILE); tz <= Math.floor((z + r) / TILE); tz++) {
        const key = tileKey(tx, tz);
        if (!holes.has(key)) holes.set(key, []);
        holes.get(key).push(ring.map((v, i) => v - (i % 2 ? tz : tx) * TILE));
      }
    }
  }

  // ---------- what is shown ----------

  // Starts to build what is missing, one part at a time. The inside of a station close by comes first. walk: the way on foot
  // that somebody is on, if any: it needs both of its stations, however far away they are.
  update(x, z, walk = null) {
    const idle = !this.job || this.job.over;
    this.walk = walk;
    const { shells, halls } = this.quality; // metres from which the outside and the inside are shown
    let best = null, near = Infinity, part = '';
    this.late.update(x, z);
    for (const s of this.list) {
      s.away = Math.hypot(s.x - x, s.z - z) - s.r;
      const d = walk && s.passage === walk ? Math.min(0, s.away) : s.away;
      if (!s.outer && d < shells && d < near) [best, near, part] = [s, d, 'outer'];
      else if (s.outer && !s.inner && d < halls && d - 2000 < near) [best, near, part] = [s, d - 2000, 'inner'];
      if (s.inner && d > halls + 90) this.drop(s, 'inner');
      if (s.outer && d > shells + 200) this.drop(s, 'outer');
    }
    if (best && idle) this.begin(best, part);
    this.streets.update(x, z);
    const { showDeep } = this.world;
    this.deep.visible = showDeep;
    this.nearStairs = false;
    for (const { inner } of this.insides) if (inner?.ways) for (const w of inner.ways) if ((w.mesh.visible = showDeep || Math.hypot(w.x - x, w.z - z) < DOWN)) this.nearStairs = true;
  }

  begin(s, part) {
    const made = (s[part] = { objects: [], entries: [], ready: false });
    const work = part === 'outer' ? this.outside(s) : this.inside(s);
    this.job = made.job = this.world.chores.add(work, { rank: part === 'inner' ? 0 : 1, done: () => {
      made.ready = true;
      if (part === 'inner' && !this.insides.includes(s)) this.insides = this.list.filter((q) => q === s || this.insides.includes(q));
    } });
  }

  // Makes sure everything of a station is there, right now.
  need(s) {
    for (const part of ['outer', 'inner']) {
      if (!s[part]) this.begin(s, part);
      this.world.chores.finish(s[part].job);
    }
    s.away = -1;
  }

  drop(s, part) {
    this.world.chores.cancel(s[part].job);
    for (const o of s[part].objects) {
      o.parent?.remove(o);
      o.geometry.dispose();
    }
    s[part].entries?.forEach((e) => this.world.solids.remove(e));
    s[part].map?.dispose();
    s[part].material?.dispose();
    s[part].boards?.map.dispose();
    s[part].boards?.dispose();
    if (part === 'inner') {
      s.gates = null;
      this.insides = this.insides.filter((q) => q !== s);
    }
    s[part] = null;
  }

  put(s, part, mesh, group, shadows = this.shadows) {
    if (!mesh) return null;
    mesh.position.set(s.x, s.st.y, s.z);
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = mesh.receiveShadow = shadows;
    if (shadows && group === this.open) {
      mesh.layers.enable(CAST);
      if (this.world.light) this.world.light.stale = true;
    }
    group.add(mesh);
    this.world.finished(mesh);
    s[part].objects.push(mesh);
    return mesh;
  }

  // Station coordinates to metres from the middle of the station.
  frame(st) {
    return (x, y, z) => [st.tx * x - st.tz * z, y, st.tz * x + st.tx * z];
  }

  *outside(s) {
    if (s.kind === 'under') return;
    const { st, L } = s, { terrain } = this.world, mine = s.own?.file.shell ?? {}; // what the station builds itself
    const b = new Build(), g = new Build(), signs = new Signs(), walls = [], thins = [];
    b.move = g.move = this.frame(st);
    // Which station this is, for a file that is for several: its code (that of the file's own line), its name, and boards with the
    // pictures of the station (`station.signs.add(corners, station.part('name'))`), which are only painted when a file hangs one up.
    let named = null;
    const file = s.own?.file ?? {}, codes = Object.values(st.codes);
    const station = {
      code: codes.find((c) => file.codes?.includes(c)) ?? file.lines?.map((id) => st.codes[id]).find(Boolean) ?? codes[0],
      codes, name: st.name, get signs() { return (named ??= new Signs()); }, part: (name) => PART[name],
    };
    const tools = {
      station, b, g, signs, move: b.move, plain: this.quality.plain, part: s.own?.part, L, exits: s.exits, galleries: s.galleries, columns: st.columns, posts: evenly(s), roofs: roofs(s), color: s.color,
      wall: (u0, v0, u1, v1, lo, hi) => walls.push(...toWorld(st, u0, v0), ...toWorld(st, u1, v1), st.y + lo, st.y + hi),
      // A post on a platform, half: half as thick as it is. People walk around it, see `thin` in solids.js.
      post(u, v, half, foot = FLOOR) {
        for (const [a, c] of [[half, 0], [0, half]]) thins.push(...toWorld(st, u - a, v - c), ...toWorld(st, u + a, v + c), st.y + foot, st.y + FLOOR + 2.4);
      },
      ground: (u, v) => terrain.at(...toWorld(st, u, v)) - st.y,
    };
    const usual = {
      roof: () => (s.vault ? vaultRoof(b, s, mine.vault) : wingRoof(b, s, tools.post)),
      deck: () => hallShell(b, s),
      legs: () => legs(tools, s),
      ways: () => waysShell(b, s, b.move),
    };
    b.roofed = true;
    yield* platformShell(b, s);
    b.roofed = false;
    for (const name in usual) {
      yield;
      if (mine[name]) yield* mine[name]({ ...tools, usual: usual[name] });
      else if (mine[name] !== false) yield* usual[name]();
      if (name === 'deck') s.roofAt = roofOver([b, g]); // what the boards over the platforms hang from
    }
    // Beyond the ends of the platforms a longer hall has nothing over it: it gets a flat roof.
    if (L.raised) {
      for (const [from, to] of [[L.hall.u0 + 0.012, -L.long], [L.long, L.hall.u1 - 0.012]]) { // a little short of the end walls, or they flicker
        if (to - from > 0.05) b.use(C.roof, KIND.ribs, { night: 0.08 }).box(from, to, -1.8, -1.62, L.v0, L.v1, 'xXYzZ');
      }
    }
    if (st.sunken) cutWalls(b, s);
    b.roofed = true;
    if (L.stairs.length) yield* stairShafts(b, s);
    b.roofed = false;
    yield;
    if (s.passage) yield* drawn(s.passage).shell(b, s, s.passage, terrain, { g, signs, walls, part: s.own?.part, plain: this.quality.plain });
    this.put(s, 'outer', yield* meshing(b, this.solid), this.open);
    if (signs.idx.length) this.put(s, 'outer', signs.mesh(s.own.material), this.open, false);
    if (named?.idx.length) {
      s.outer.map = stationSigns(st, this.network.lines, file.signs);
      s.outer.material = signMaterial(s.outer.map);
      this.put(s, 'outer', named.mesh(s.outer.material), this.open, false);
    }
    if (g.idx.length) this.put(s, 'outer', yield* meshing(g, this.glass), this.open, false).renderOrder = 5;
    if (walls.length || thins.length) s.outer.entries.push(this.world.solids.add(s.x, s.z, s.r + 5, walls, [], [], [], thins));
  }

  *inside(s) {
    const { st } = s;
    const signed = s.own?.file.signs; // below the ground a file may want other colours, `below`
    const map = stationSigns(st, this.network.lines, s.kind === 'under' && signed?.below ? { ...signed, ...signed.below } : signed);
    yield;
    s.inner.map = map;
    s.inner.material = signMaterial(map);
    const b = new Build(), g = new Build(), signs = new Signs(), ads = new Signs(), led = new Signs(), boards = new Signs(), rooms = new Signs();
    // own: the rooms of a station with surfaces of its own on strong devices, see `surfaces` in src/stations/README.md
    const own = this.ready && !this.quality.plain && roomOf(s)?.surfaces ? new Build() : b;
    b.move = g.move = own.move = this.frame(st);
    // boards, rooms: the station's own boards, those that hang only in its rooms below ground have a picture of their own
    const tools = { plain: this.quality.plain, b, g, own, signs, ads, led, boards, rooms, s, walls: [], floors: [], over: [], low: [], thins: [], steps: [], move: b.move, st };
    s.stands = []; // what people walk around in the ticket hall
    s.plan = null;
    tools.wall = (x0, z0, x1, z1, lo, hi) => tools.walls.push(...toWorld(st, x0, z0), ...toWorld(st, x1, z1), st.y + lo, st.y + hi);
    tools.lintel = (x0, z0, x1, z1, lo) => tools.over.push(...toWorld(st, x0, z0), ...toWorld(st, x1, z1), st.y + lo); // above a door
    tools.floor = (p) => {
      const q = p.map(([x, y, z]) => [...toWorld(st, x, z), st.y + y]);
      for (let i = 2; i < q.length; i++) tools.floors.push(...q[0], ...q[i - 1], ...q[i]);
    };
    const under = s.kind === 'under';
    b.roofed = !under;
    if (under) {
      yield* this.entrances(s);
      yield* underRooms(tools);
      yield* this.waysUp(s, tools);
      if (s.own?.file.hall) yield* hallBelow({ ...tools, signs: boards, part: s.own.part, escalator, side }, s.own.file.hall);
    } else {
      yield* platformInside(tools);
      yield* hallInside(tools);
      if (s.passage && s.stands.length) s.passage.furnish(st, s.stands);
      if (st.sunken) cutWalls(null, s, tools.wall);
      for (const e of s.exits) {
        yield;
        walkwayInside(tools, e, this.frame(st));
      }
      for (const g of s.galleries) {
        yield;
        galleryInside(tools, g);
      }
    }
    yield;
    if (s.passage?.stations[1]) yield* this.wayOnFoot(s, tools);
    yield* this.steps(tools, b);
    if (own !== b) yield* this.steps(tools, own);
    yield;
    const group = under ? this.deep : this.open;
    this.put(s, 'inner', yield* meshing(b, under ? this.room : this.solid), group, this.shadows && !under);
    if (own !== b) {
      const { parts } = roomOf(s);
      if (parts) yield* own.divide(st.ys[0] - st.y + parts.at, parts.of);
      s.inner.own = [this.put(s, 'inner', yield* meshing(own, this.room), group, false)];
    }
    this.put(s, 'inner', signs.mesh(s.inner.material), group, false);
    if (boards.idx.length) this.put(s, 'inner', boards.mesh(under ? s.own.lit : s.own.material), group, false);
    if (rooms.idx.length) this.put(s, 'inner', rooms.mesh(s.own.below), group, false);
    this.put(s, 'inner', ads.mesh(this.poster), group, false);
    s.ledMesh = this.put(s, 'inner', led.mesh(roomOf(s)?.display ? this.bright : this.led), group, false);
    if (s.ledMesh) s.ledMesh.visible = s === this.here; // there is only one display, see tick()
    const pane = this.put(s, 'inner', yield* meshing(g, this.glass), group, false);
    if (pane) pane.renderOrder = 5;
    yield;
    s.inner.entries.push(this.world.solids.add(s.x, s.z, s.r + 5, tools.walls, tools.floors, tools.over, tools.low, tools.thins, [], tools.steps));
    this.platformDoors(s, group);
    if (own !== b) this.dress(s);
  }

  // The ways between the street and a hall that are built in one piece, see hall/climb.js. From the street one sees down into them, from the hall up to the light, so
  // each entrance has meshes of its own for them.
  *waysUp(s, tools) {
    const { way: draw } = roomOf(s) ?? {};
    if (!draw) return;
    s.inner.ways = [];
    for (const { x, z, ways } of s.exits) {
      yield;
      const b = new Build(), g = new Build(), signs = new Signs(), t = { ...tools, b, g, own: b, signs, part: s.own.part };
      b.always = 0.6;
      b.move = g.move = tools.move;
      for (const way of ways) yield* draw(t, way);
      yield* this.steps(tools, b);
      for (const mesh of [this.put(s, 'inner', yield* meshing(b, this.room), this.ways), signs.idx.length ? this.put(s, 'inner', signs.mesh(s.own.below), this.ways, false) : null, g.idx.length ? this.put(s, 'inner', yield* meshing(g, this.glass), this.ways, false) : null]) {
        if (mesh) s.inner.ways.push({ mesh, x, z });
      }
    }
  }

  // Puts the surfaces of its own on the rooms and the platform doors of a station. Until their programs are made it has the usual ones,
  // and for good where the graphics chip refuses one.
  async dress(s) {
    const { inner } = s, { room, pane } = await s.own.surfaces(s.st, this.ready, MOVING);
    if (s.inner !== inner) return;
    inner.own.forEach((mesh, i) => {
      const own = i ? pane : room, usual = mesh.material;
      mesh.material = Array.isArray(own) ? own.map((m) => m || usual) : own || usual;
    });
  }

  // The steps that a Build has drawn on the stairs of a station, for the shoes.
  *steps({ s, floors, steps }, b) {
    for (const v of (yield* underfoot(b, s.x, s.st.y, s.z, { floors })).steps) steps.push(v);
  }

  // The rooms of a way on foot to another station: what is below the ground belongs to the lower one.
  *wayOnFoot(s, tools) {
    const under = s.kind === 'under', group = under ? this.deep : this.open, { passage } = s;
    const mine = passage.signs.filter((q) => { const p = passage.parts.find((o) => o.id === q.part); return !!p.deep === under && (under || passage.raised(p) === s.st); });
    const { map, part } = passageSigns(mine, passage.plan.boards, this.network.lines);
    s.inner.boards = signMaterial(map);
    // own: the boards of the station's file, for what it puts there itself
    // over: what roofOver() gave
    const kit = { railing, sign, bench, poster, escalator, side, over: s.roofAt };
    Object.assign(tools, { kit, own: tools.boards, part: s.own?.part, boards: new Signs(), partOf: part });
    yield;
    const { below, above, outline } = drawn(passage);
    if (under) yield* below(tools, passage);
    else {
      const rooms = new Build();
      rooms.roofed = true;
      yield* above(tools, rooms, tools.g, passage, this.world.terrain);
      outline(tools, passage, this.world.terrain);
      yield;
      yield* this.steps(tools, rooms);
      const mesh = this.put(s, 'inner', yield* meshing(rooms, this.room), group, false);
      if (mesh) mesh.receiveShadow = this.shadows; // through panes the sun comes in, and the long shadows alone are too coarse for a room
    }
    this.put(s, 'inner', tools.boards.mesh(s.inner.boards), group, false);
    yield;
  }

  // Sliding doors at the platform edge, which open together with the doors of the train.
  platformDoors(s, group) {
    const under = s.kind === 'under';
    if (s.style === 'KT' || (!under && !['KG', 'PY'].includes(s.style))) return;
    const { leaf } = roomOf(s) ?? {}, color = (under ? roomOf(s)?.screens : s.own?.file.platform?.doors)?.leaf; // of the frames of the doors
    const usual = under ? this.leaves.full : this.leaves.half;
    const shape = leaf ? (s.own.leaves ??= leafOf(leaf, this.quality.plain)) : color === undefined ? usual : (under ? (s.own.paintedBelow ??= leafShape(2.25, color)) : (s.own.painted ??= leafShape(1.32, color)));
    s.gates = s.edges.filter((e) => e.stops.length).map((e) => {
      const n = e.doors.length;
      const rows = new Float32Array(n * 4);
      const dir = Math.atan2(s.st.tz, s.st.tx);
      e.doors.forEach((u, i) => {
        const v = e.side < 0 ? e.p.a(u) - 0.03 : e.p.b(u) + 0.03;
        const [x, z] = toWorld(s.st, u, v);
        rows.set([x - s.x, e.y - s.st.y + FLOOR, z - s.z, dir], i * 4);
      });
      const open = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
      open.setUsage(THREE.DynamicDrawUsage);
      const at = new THREE.InstancedBufferAttribute(rows, 4);
      for (const [k, material] of [['solid', this.leaf], ['glass', this.leafGlass]]) {
        const g = fixed(new THREE.InstancedBufferGeometry());
        g.index = shape[k].index;
        for (const a in shape[k].attributes) g.setAttribute(a, shape[k].attributes[a]);
        g.setAttribute('aAt', at);
        g.setAttribute('aOpen', open);
        g.instanceCount = n;
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), s.L.long + 10);
        const m = this.put(s, 'inner', new THREE.Mesh(g, material), group, false);
        if (k !== 'glass') continue;
        m.renderOrder = 6;
        s.inner.own?.push(m);
      }
      return { edge: e, open, now: 0 };
    });
  }

  // Opens and closes platform doors and shows the next trains.
  // at: the station somebody is in, if any, y: how high they are, hours: the time of day.
  tick(dt, trains, at, y = 0, hours = 12) {
    let here = null, near = Infinity;
    for (const s of this.insides) {
      if (!s.inner?.ready) continue;
      // At KL Sentral one station is above the other.
      const d = s === at ? -Infinity : s.away + Math.abs(s.st.y - y) * 3;
      if (d < near) [here, near] = [s, d];
      for (const g of s.gates ?? []) {
        const want = trains.openAt(g.edge);
        if (Math.abs(want - g.now) < 0.004) continue;
        g.now = want;
        g.open.array.fill(want);
        g.open.needsUpdate = true;
      }
    }
    if (here !== this.here) {
      if (this.here?.ledMesh) this.here.ledMesh.visible = false;
      this.here = here;
      this.shown = -1;
    }
    if (here?.ledMesh) here.ledMesh.visible = true;
    const now = Math.floor(this.network.clock);
    if (here && now !== this.shown) {
      this.shown = now;
      const look = roomOf(here)?.display;
      this.display.draw([0, 1].map((d) => here.st.stops.filter((q) => q.d === d).flatMap((q) => {
        const stop = here.edges.flatMap((e) => e.stops).find((k) => k.l === q.l && k.d === q.d);
        return stop && stop.i < stop.line.stops[d].length - 1 ? this.network.waits(stop, look?.next ?? 2).map((wait) => ({ to: stop.line.ends[d], wait })) : [];
      }).sort((a, b) => a.wait - b.wait)), look, time(hours * 60));
    }
  }

  // Boards that hang between the camera and the player get out of the way. eye: where the camera is, or null when it
  // is not behind the player: in a train, or when they look through their own eyes.
  aside(dt, eye, { x, y, z }) {
    for (const s of this.insides) {
      // Some boards of a way on foot hang far from the station they belong to.
      if (!s.inner?.ready || (s.away > 40 && !(this.walk && s.passage === this.walk))) continue;
      for (const { userData: { hanging } } of s.inner.objects) {
        if (eye) hanging?.update(dt, true, eye.x - s.x, eye.y - s.st.y, eye.z - s.z, x - s.x, y - s.st.y, z - s.z);
        else hanging?.update(dt, false);
      }
    }
  }

  // Where in a station somebody is: the platform, its coordinates and the edges with trains, or the ticket hall. The stairs
  // between the two belong to the hall.
  locate(x, y, z) {
    for (const s of this.insides) {
      if (!s.inner?.ready || s.away > 0) continue;
      const { st, L } = s;
      const dx = x - st.x, dz = z - st.z;
      const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
      if (Math.abs(u) > Math.max(L.long, L.hall.u) + 6 || v < L.v0 - 14 || v > L.v1 + 14) continue;
      for (const [i, p] of L.platforms.entries()) {
        const base = st.stacked ? st.ys[i] : st.y;
        if (Math.abs(y - base - FLOOR) < 0.9 && v > p.a(u) - 2 && v < p.b(u) + 2 && Math.abs(u) < L.end) return { s, u, v, platform: i, on: true, edges: s.edges.filter((e) => e.platform === i) };
      }
      if (st.kind === 'under') continue;
      const hall = st.y + L.hall.y;
      if (Math.abs(y - hall) < 1 && u > L.hall.u0 && u < L.hall.u1 && v > L.v0 && v < L.v1) return { s, u, v, hall: true };
      for (const q of L.stairs) {
        const t = (u - q.u0) / (q.u1 - q.u0), floor = (st.stacked ? st.ys[q.platform] : st.y) + FLOOR;
        if (t > -0.1 && t < 1.1 && Math.abs(v - q.v) < STAIR / 2 && Math.abs(y - hall - (floor - hall) * t) < 1) return { s, u, v, hall: true };
      }
    }
    return null;
  }

  // The exit on whose gallery, bridge or stairs to the street somebody stands, or null. Only of stations above the ground. more:
  // see onWay() in shared/station.js. mine: the one to take where two share a gallery.
  descent(x, y, z, more, mine) {
    let found = null;
    for (const s of this.list) {
      if (s.kind === 'under' || s.away > 0) continue;
      const { st, L } = s, dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx, up = y - st.y - L.hall.y;
      for (const e of s.exits) {
        if (!onWay(e.shape, u, v, up, more)) continue;
        if (e.i === mine?.exit && s.id === mine.station) return e;
        found ??= e;
      }
    }
    return found;
  }

  // The way from the street up to a platform: points to walk to, one after the other, and how close to each people have to
  // come. who: somebody at u, v on that platform, for the way back. Underground stations have none, their stairs lead there
  // by themselves.
  way(s, exit, platform, who = null) {
    return [...this.approach(s, exit), ...this.fromDoor(s, this.doorway(s, exit), platform, who)];
  }

  // The part of that way that begins at a door of the hall.
  fromDoor(s, e, platform, who) {
    const { st, L } = s, gallery = e.shape?.gallery, { at, k = 1 } = doorOf(s, e), stairs = this.stairs(s, platform, e.u + k * WAY, who), foot = this.foot(s, stairs);
    // Through the end wall they come in between the platforms, and go along the side where their stairs are.
    const side = gallery && !st.island ? Math.sign(stairs.v - (L.v0 + L.v1) / 2) : e.side, wall = side > 0 ? L.v1 : L.v0, lane = wall - side * 4;
    const behind = at(k * WAY, 3.7), gates = [[...at(k * WAY, 1.2), 0.3], [...behind, 0.3], ...(gallery || st.kind === 'high' ? [[behind[0], lane, 1.3]] : [])];
    // So early they may turn to the stairs: beside the gates of a door not before their railing ends.
    const early = gallery ? 1.5 : clamp(Math.abs(foot[0] - e.u) - RAIL - 0.05, 0.3, 1.5);
    return [...this.inHall(s, [...gates, [foot[0], lane, early], [...foot, 0.7]], 1, stairs), ...this.climb(s, stairs, who)];
  }

  // The way in for somebody who needs a ticket: before the gates they come to a machine first. That point is marked.
  wayIn(s, exit, platform) {
    const { st, L } = s, way = this.way(s, exit, platform), { stand } = doorOf(s, this.doorway(s, exit));
    if (stand) way[this.approach(s, exit).length] = { ...spot(st, ...stand, st.y + L.hall.y, 0.3), tickets: true };
    return way;
  }

  // The same for somebody who is in the hall already, at u, v: to the machine and through the lane beside it. Null where they do not stand
  // between a door and its gates.
  shop(s, { u, v }) {
    const door = shopAt(s, u, v), y = s.st.y + s.L.hall.y;
    if (!door) return null;
    const [a, b] = door.at(door.k * WAY, 3.7);
    return { points: [{ ...spot(s.st, ...door.stand, y, 0.3), tickets: true }, spot(s.st, a, b, y, 0.3)], u: a, v: b };
  }

  // Through the ticket hall from point to point, [u, v, near]. If a station or a line has put something in the way, or the gates of
  // another door are there: around it, from the point with the number `from` to the last one. Who only brushes a railing slips past it.
  // up, down: the stairs they go up after it, and those they come down before it. There they turn before they are at the foot.
  inHall(s, points, from, up, down) {
    const { st, L, stands } = s, { gates } = (s.plan ??= planOf(s)), last = points.at(-1);
    const top = (q) => (q ? [[q.u1, q.v + STEPS, 0]] : []), all = [...top(down), ...points, ...top(up)];
    const led = () => [points[from], ...turnsBetween(s, points[from], last)].map(([u, v]) => [u, v, 0.3]);
    const way = passes(stands, all) && passes(gates, all, 0.2) ? points : [...points.slice(0, from), ...led(), last];
    return way.map(([u, v, near]) => spot(st, u, v, st.y + L.hall.y, near));
  }

  // The footbridge that an exit is, see shared/footways.js: those come after the exits with stairs. Else undefined.
  footway({ st, exits }, exit) {
    return st.footways[exit - exits.length];
  }

  // The door of the hall that an exit leads to.
  doorway(s, exit) {
    const bridge = this.footway(s, exit);
    return bridge ? [...s.st.doors, ...s.exits].find((d) => d.u === bridge.u && d.side === bridge.side) : s.exits[exit];
  }

  // The number of the exit of a station on whose footbridge somebody stands, or -1. only: this one or none.
  onFootway({ st, exits }, x, y, z, only) {
    for (let i = 0; i < st.footways.length; i++) {
      if (only !== undefined && only !== i + exits.length) continue;
      const { way } = st.footways[i];
      for (let k = 1; k < way.length; k++) {
        const a = way[k - 1], b = way[k], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
        if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < ON && Math.abs(this.world.terrain.at(x, z) + a[2] + (b[2] - a[2]) * t - y) < 1) return i + exits.length;
      }
    }
    return -1;
  }

  // The part of that way before the ticket hall: up the stairs from the street and along the bridge and the gallery.
  approach(s, exit) {
    const bridge = this.footway(s, exit);
    if (bridge) return bridge.way.map(([x, z, up], i, { length }) => ({ x, y: this.world.terrain.at(x, z) + up, z, near: 0.8, low: i === length - 1 })).reverse();
    const { st, L } = s, e = s.exits[exit], y = st.y + L.hall.y, { foot, top, corner, start, gallery, step: [a, c] } = e.shape, point = (u, v) => spot(st, u, v, y);
    // On the half of the stairs with the steps: before the first one, not beside it, and at the top.
    const street = spot(st, foot[0] + a * 1.5 - c * STEPS, foot[1] + c * 1.5 + a * STEPS, 0, 0.7);
    street.y = this.world.terrain.at(street.x, street.z);
    street.low = true;
    return [street, point(top[0] - c * STEPS, top[1] + a * STEPS), point(...corner), point(...start), ...(gallery ? [point(e.u, gallery.v)] : [])];
  }

  // The way out for somebody at u, v in the ticket hall or on its stairs.
  out(s, exit, who) {
    if (this.footway(s, exit)) {
      const { u, side } = this.doorway(s, exit);
      return [...this.around(s, who, [u, side > 0 ? s.L.v1 : s.L.v0]), ...this.approach(s, exit).reverse()];
    }
    const { shape: { start, gallery } } = s.exits[exit], y = s.st.y + s.L.hall.y, door = gallery ? [gallery.u0, gallery.v] : start;
    const rest = this.approach(s, exit).reverse();
    return [...this.around(s, who, door), ...(gallery ? [spot(s.st, ...door, y)] : []), ...rest];
  }

  // The way out through a door that leads to a mall (shared/doors.js), over its bridge: from a platform, or for somebody at u, v in the
  // hall. back: another door like it, for somebody on the bridge there. Null while the look of the station is not there.
  toMall(s, { u, side, way }, platform, who = null, back = null) {
    const { st } = s, e = s.own?.file.doors?.find((d) => d.u === u && d.side === side);
    if (!e) return null;
    const over = (line) => line.map(([x, z, up]) => ({ x, y: this.world.terrain.at(x, z) + up, z, near: 0.8 })), bridge = over(way);
    const at = ({ x, z }) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
    if (back) {
      const here = over(back.way), [a, b] = at(here[0]);
      return [...here.reverse(), ...this.around(s, { u: a, v: b }, at(bridge[0])), ...bridge];
    }
    if (platform !== null) return [...this.fromDoor(s, e, platform, who).reverse(), ...bridge];
    return [...this.around(s, who, at(bridge[0])), ...bridge];
  }

  // The way through the ticket hall to a place there, but without that place: from where somebody stands, down from the stairs if
  // they are on some, and around everything in between.
  around(s, who, to) {
    const { st, L } = s, hall = st.y + L.hall.y, on = this.flight(s, who), from = on ? this.foot(s, on) : [who.u, who.v];
    const rise = on ? ((st.stacked ? st.ys[on.platform] : st.y) + FLOOR - hall) * ((who.u - on.u0) / (on.u1 - on.u0)) : 0;
    return [spot(st, who.u, who.v, hall + rise), ...(on ? [spot(st, ...from, hall, 0.7)] : []), ...turnsBetween(s, from, to).map((p) => spot(st, ...p, hall, 0.3))];
  }

  // The stairs between hall and platform on which somebody at u, v in the hall stands.
  flight({ L }, { u, v }) {
    return L.stairs.find((q) => Math.abs(v - q.v) < STAIR / 2 && (u - q.u0) * (u - q.u1) < 0);
  }

  // The upper end of the stairs on which somebody at u, v stands who is almost up on a platform, or null. Their side wall is between
  // them and the train until there.
  head(s, who) {
    const q = s.kind === 'under' ? null : this.flight(s, who);
    return q ? this.climb(s, q)[0] : null;
  }

  // Where people stand in the hall before they go up some stairs.
  foot({ st }, q) {
    return [q.u0 - Math.sign(q.u1 - q.u0) * (st.kind === 'high' ? 1.2 : 1.4), q.v + STEPS];
  }

  // The stairs of a platform with the shortest way to a place u in the hall.
  stairs({ L }, platform, u, who) {
    const far = (q) => Math.abs(q.u0 - u) + (who ? Math.abs(q.u1 - who.u) : 0);
    return L.stairs.filter((q) => q.platform === platform).reduce((a, q) => (far(q) < far(a) ? q : a));
  }

  // Up some stairs from their foot in the hall, and around them to somebody who stands behind them.
  climb(s, q, who) {
    const { st } = s, floor = (st.stacked ? st.ys[q.platform] : st.y) + FLOOR, up = Math.sign(q.u1 - q.u0), head = (u) => spot(st, u, q.v + STEPS, floor, 0.5);
    if (!who || (who.u - q.u1) * up > 0) return [head(q.u1 + up * 0.8)];
    const { v, turn } = this.lane(s, q, this.passing(s, q, who), floor), points = [head(turn), spot(st, turn, v, floor)];
    if ((who.u - q.u0) * up < 0) points.push(spot(st, q.u0 - up * 0.7, v, floor));
    return points;
  }

  // Where to walk along some stairs on their platform, on the one side or the other, and where to turn to their head: right beside them,
  // or as close to them as posts and other things there leave room.
  lane(s, q, side, floor) {
    const lanes = (s.lanes ??= new Map()), key = `${s.L.stairs.indexOf(q)} ${side}`;
    if (lanes.has(key)) return lanes.get(key);
    const { st } = s, up = Math.sign(q.u1 - q.u0), from = q.u0 - up * 0.7, usual = { v: q.v + side * (STAIR / 2 + 0.7), turn: q.u1 + up * 0.8 };
    const free = (u0, v0, u1, v1) => {
      const [x0, z0, x1, z1] = [...toWorld(st, u0, v0), ...toWorld(st, u1, v1)], y = floor + 0.5; // above that people touch everything
      return this.world.solids.sweep(x0, y, z0, x1, y, z1, 0.4) === 1;
    };
    let lane = null;
    for (let aside = 0; !lane && aside < 2.2; aside += 0.3) for (let on = 0; !lane && on < 1.8; on += 0.5) {
      const v = usual.v + side * aside, turn = usual.turn + up * on;
      if (free(from, v, turn, v) && free(turn, v, turn, q.v + STEPS)) lane = { v, turn };
    }
    lanes.set(key, (lane ??= usual));
    return lane;
  }

  // To a platform for somebody at u, v on another one or in the hall, without going out.
  across(s, who, to) {
    if (who.level === undefined) {
      const on = this.flight(s, who), up = on?.platform === to ? on : this.stairs(s, to, who.u), foot = this.foot(s, up), way = this.around(s, who, foot);
      return [...(on === up ? way.slice(0, 1) : [...way, ...this.inHall(s, [[...foot, 0.7]], 0)]), ...this.climb(s, up)];
    }
    const down = this.stairs(s, who.level, who.u, who), up = this.stairs(s, to, down.u0);
    const lane = (q) => q.v + this.passing(s, q, who) * (STAIR / 2 + 1.4), [a, b] = [down, up].map((q) => this.foot(s, q));
    return [...this.climb(s, down, who).reverse(), ...this.inHall(s, [[...a, 0.7], [a[0], lane(down), 1.5], [b[0], lane(up), 1.5], [...b, 0.7]], 0, up, down), ...this.climb(s, up)];
  }

  // On which side somebody can walk past some stairs: where they are, or where the track is.
  passing({ st, L }, q, who) {
    return Math.sign(st.island ? who.v - q.v : (L.v0 + L.v1) / 2 - q.v) || 1;
  }

  // What the camera behind somebody has to know about the rooms of a station around them, or null where there are none.
  view(x, y, z) {
    for (const s of this.insides) {
      if (!s.inner?.ready || s.away > 0) continue;
      const part = s.rooms.part(x, y, z);
      if (part) return s.rooms.from(part, x, z);
    }
    return null;
  }

  // How far the camera may go sideways on a platform: glass screens and trains are in its way.
  sides(at, trains) {
    if (!at?.on) return null;
    const { st, kind } = at.s;
    let v0 = -Infinity, v1 = Infinity;
    for (const e of at.edges) {
      const shut = (kind === 'under' && at.s.style !== 'KT') || trains?.near(e);
      if (!shut) continue;
      if (e.side < 0) v0 = Math.max(v0, e.p.a(at.u) + 0.3);
      else v1 = Math.min(v1, e.p.b(at.u) - 0.3);
    }
    return v0 > -Infinity || v1 < Infinity ? { x: st.x, z: st.z, tx: st.tx, tz: st.tz, v0, v1 } : null;
  }

  // A good place to stand on the platform of a stop.
  standAt(stop, u = 0) {
    const { edge } = stop;
    const { st } = stop.station ? { st: stop.station } : {};
    const v = edge.side < 0 ? edge.p.a(u) + 1.5 : edge.p.b(u) - 1.5;
    const [x, z] = toWorld(st, u, v);
    const face = Math.atan2(st.tz, st.tx) + (edge.side < 0 ? -Math.PI / 2 : Math.PI / 2);
    return { x, z, y: edge.y + FLOOR, turn: face };
  }

  // ---------- street entrances of underground stations ----------

  *entrances(s) {
    const b = new Build(), g = new Build(), signs = new Signs(), boards = new Signs();
    const walls = [], floors = [], thins = [], look = s.own?.file.entrances;
    const { terrain } = this.world;
    for (const [i, e] of s.exits.entries()) {
      yield;
      const c = Math.cos(e.a), q = Math.sin(e.a);
      const base = e.y - s.st.y;
      const at = (x, y, z) => [e.x - s.x + c * x - q * z, base + y, e.z - s.z + q * x + c * z];
      b.move = g.move = at;
      const mine = look?.[e.name] ?? look?.all, stone = look?.stone, l0 = -ENTRY.l / 2, l1 = ENTRY.l / 2, w = mine?.w ?? ENTRY.w / 2, inner = 1.36;
      const wp = (x, z) => [e.x + c * x - q * z, e.z + q * x + c * z];
      const build = () => {
        const wall = (x0, z0, x1, z1, lo, hi) => walls.push(...wp(x0, z0), ...wp(x1, z1), e.y + lo, e.y + hi);
        const hold = (x0, z0, x1, z1, lo, hi) => thins.push(...wp(x0, z0), ...wp(x1, z1), e.y + lo, e.y + hi);
        const station = { signs, part: (name) => PART[name === 'exit' ? `exit${Math.min(3, i)}` : name] }; // the boards of the station, not those of the file
        const floor = (p) => { const q = p.map(([x, y, z]) => [...wp(x, z), e.y + y]); for (let k = 2; k < q.length; k++) floors.push(...q[0], ...q[k - 1], ...q[k]); };
        mine.build({ b, g, signs: boards, move: at, wall, hold, floor, exit: e.name, station, color: s.color, plain: this.quality.plain, part: s.own.part, ways: e.ways, high: (x, z) => terrain.at(...wp(x, z)) - e.y });
      };
      // Where the stairs go on down to the hall in one piece, the house knows from them where its openings are, see hall/climb.js.
      if (e.ways) {
        if (mine) build();
        else for (const { x0, x1, z0, z1 } of e.ways.map((way) => holeOf(way, 0.3))) {
          // The file of the station has not come yet, see late.js. Until then a slab closes them, or people would fall in.
          b.use(0xa8a297, KIND.stone, { night: 0.5 }).box(x0, x1, -1, LID, z0, z1, 'xXYzZ');
          for (const [a, c, d, f] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) walls.push(...wp(a, c), ...wp(d, f), e.y - 1, e.y + 2);
        }
        continue;
      }
      const low = Math.min(...[[l0, w], [l0, -w], [l1, w], [l1, -w]].map(([x, z]) => terrain.at(e.x + c * x - q * z, e.z + q * x + c * z))) - e.y - 0.3;
      // The walls around the stairs, wide enough to cover the edge of the opening.
      b.use(stone ?? 0xa8a297, stone === undefined ? KIND.stone : KIND.tile, { night: 0.5, lit: stone === undefined ? 0.1 : 0.02 });
      for (const k of [-1, 1]) {
        b.box(l0 + 1.2, l1, low, 0.95, Math.min(k * inner, k * w), Math.max(k * inner, k * w), 'xXYzZ');
        b.box(l0 + 1.2, l1, -5, low, k * inner, k * w, k > 0 ? 'z' : 'Z');
      }
      b.box(l1 - 0.7, l1, low, 0.95, -inner, inner, 'xXY');
      b.use(0x8d8a84, KIND.panel, { lit: 0.4 }).face([[l1 - 0.7, -5, -inner], [l1 - 0.7, -5, inner], [l1 - 0.7, low, inner], [l1 - 0.7, low, -inner]]);
      // Next to the stairs an escalator, where the look is a real one.
      const moving = mine && !mine.stairs; // stairs: a real entrance with no escalator
      if (moving) escalator({ b, s }, l0 + 1.2, l1 - 0.7, 0.02, -(ENTRY.l - 1.9) / RUN, -inner, -0.12);
      b.use(0xa8a297, KIND.stone, { night: 0.7, lit: 0.12 }).steps(l0 + 1.2, l1 - 0.7, 0.02, -(ENTRY.l - 1.9) / RUN, moving ? -0.12 : -inner, inner);
      b.use(0x77736b, KIND.tile).box(l0 - 0.8, l0 + 1.2, low, 0.03, -w, w, 'xXYzZ');
      // Light at the bottom of the stairs.
      b.use(C.lamp, 0, { glow: 0.8 }).box(l1 - 2.6, l1 - 0.72, -2.1, -2.0, -0.5, 0.5);
      // Walls to bump into and the stairs to walk on.
      for (const k of [-1, 1]) for (const z of [inner, w]) walls.push(...wp(l0 + 1.2, k * z), ...wp(l1, k * z), e.y - 6, e.y + 3);
      walls.push(...wp(l1, -w), ...wp(l1, w), e.y - 6, e.y + 3);
      for (const k of [-1, 1]) walls.push(...wp(l0 + 1.2, k * inner), ...wp(l0 + 1.2, k * w), e.y - 1, e.y + 3);
      const deep = -(ENTRY.l - 1.9) / RUN;
      const f4 = [[...wp(l0 + 1.1, -inner), e.y], [...wp(l0 + 1.1, inner), e.y], [...wp(l1 - 0.7, inner), e.y + deep], [...wp(l1 - 0.7, -inner), e.y + deep]];
      floors.push(...f4[0], ...f4[1], ...f4[2], ...f4[0], ...f4[2], ...f4[3]);
      if (mine) {
        build();
        continue;
      }
      // Glass box and roof.
      b.use(C.frame, KIND.steel);
      for (const x of [l0 + 1.3, l0 + 3.8, l0 + 6.3, l1 - 0.35]) for (const k of [-1, 1]) b.box(x - 0.05, x + 0.05, 0.95, 3.0, k * (w - 0.42) - 0.05, k * (w - 0.42) + 0.05, 'xXzZ');
      g.use(C.glass, KIND.glass, { glow: 0.05 });
      for (const k of [-1, 1]) g.face([[l0 + 1.3, 0.95, k * (w - 0.42)], [l1 - 0.35, 0.95, k * (w - 0.42)], [l1 - 0.35, 2.95, k * (w - 0.42)], [l0 + 1.3, 2.95, k * (w - 0.42)]]);
      g.face([[l1 - 0.35, 0.95, -w + 0.42], [l1 - 0.35, 0.95, w - 0.42], [l1 - 0.35, 2.95, w - 0.42], [l1 - 0.35, 2.95, -w + 0.42]]);
      const arch = (x, lift) => Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [x, 2.98 + Math.sin(t * Math.PI) * 0.62 + lift, (t * 2 - 1) * (w + 0.15)]; });
      b.use(s.color, KIND.paint, { night: 0.3 }).skin([arch(l0 - 0.2, 0.1), arch(l1 + 0.2, 0.1)].reverse(), { closed: false });
      b.use(C.under, 0, { night: 0.45, lit: 0.27 }).skin([arch(l0 - 0.2, 0), arch(l1 + 0.2, 0)], { closed: false });
      b.use(s.color, KIND.paint);
      const lip = arch(l0 - 0.2, 0), lip2 = arch(l0 - 0.2, 0.1);
      for (let k = 0; k < 8; k++) b.face([lip[k], lip[k + 1], lip2[k + 1], lip2[k]].map((p) => [p[0], p[1], p[2]]));
      b.use(C.lamp, 0, { glow: 0.7 }).box(l0 + 1, l1 - 1, 3.38, 3.42, -0.09, 0.09, 'y');
      // Signs: name above the opening, also for those who come out, and the exit letter on a post.
      const place = (pts) => pts.map((p) => at(...p));
      b.use(0x22262b).box(l0 - 0.12, l0 - 0.02, 2.5, 3.02, -2.1, 2.1);
      for (const [x, k] of [[l0 - 0.14, 2.08], [l0, -2.08]]) signs.add(place([[x, 2.52, -k], [x, 2.52, k], [x, 3.0, k], [x, 3.0, -k]]), PART.front);
      b.use(C.frame, KIND.steel).box(l0 - 0.62, l0 - 0.5, low, 3.3, w + 0.2, w + 0.32);
      const f = PART[`exit${Math.min(3, i)}`];
      signs.add(place([[l0 - 0.64, 2.7, w - 0.3], [l0 - 0.64, 2.7, w + 0.82], [l0 - 0.64, 3.26, w + 0.82], [l0 - 0.64, 3.26, w - 0.3]]), f);
      signs.add(place([[l0 - 0.48, 2.7, w + 0.82], [l0 - 0.48, 2.7, w - 0.3], [l0 - 0.48, 3.26, w - 0.3], [l0 - 0.48, 3.26, w + 0.82]]), f);
    }
    if (!b.idx.length) return;
    const { raised, steps } = yield* underfoot(b, s.x, s.st.y, s.z, { land: (x, z) => terrain.at(x, z), floors, high: 0.6 }); // also what lies before the stairs. Here are no benches
    this.put(s, 'inner', yield* meshing(b, this.solid), this.open);
    this.put(s, 'inner', signs.mesh(s.inner.material), this.open, false);
    if (boards.idx.length) this.put(s, 'inner', boards.mesh(s.own.material), this.open, false);
    const pane = this.put(s, 'inner', yield* meshing(g, this.glass), this.open, false);
    pane.renderOrder = 5;
    s.inner.entries.push(this.world.solids.add(s.x, s.z, s.r + 5, walls, floors, [], [], thins, raised, steps));
  }
}

// Masjid Jamek has rooms of its own. All other ways on foot are drawn from the pieces of their plan.
const drawn = ({ plan }) => (plan.legs ? walks : jamek);
// What the file of a station gives for its rooms below ground. A raised station beside it can have the same file, and has nothing of that.
const roomOf = (s) => (s.kind === 'under' ? s.tinted ?? s.own?.file.room : undefined);

// ---------- parts of a station above the ground ----------

// A place people walk to, and how close they have to come to it before they turn to the next one.
function spot(st, u, v, y, near = 1.3) {
  const [x, z] = toWorld(st, u, v);
  return { x, y, z, near };
}

// How far the end of a footbridge stands off the wall of a hall: metres, at a place so many metres along the wall from the middle of its door at u, v. It is one of `links` in
// shared/stations.js. The bridges of the map come at a right angle.
function offOf(st, u, v, side) {
  const [x, z] = toWorld(st, u, v), ends = siteOf(st)?.links?.flatMap((l) => [[l[0], l[1]], [l.at(-1), l.at(-2)]]);
  const [from, to] = ends?.find(([p]) => Math.hypot(p[0] - x, p[1] - z) < 0.5) ?? [];
  if (!from) return () => 0;
  const local = (dx, dz) => [dx * st.tx + dz * st.tz, side * (dz * st.tx - dx * st.tz)], [along, out] = local(from[0] - x, from[1] - z), [du, dv] = local(to[0] - from[0], to[1] - from[1]);
  return (a) => out - ((a - along) * du) / dv;
}

// A place of an entrance, x down its stairs and z to the right, in the world.
const besides = (e, [x, z]) => [e.x + Math.cos(e.a) * x - Math.sin(e.a) * z, e.z + Math.sin(e.a) * x + Math.cos(e.a) * z];

// An entrance whose stairs go on down to the hall in one piece: those know where they are, see hall/climb.js. y is the level floor in its glass house. ways: all that
// lead up into it. stairs: the point at the head of the one people go down. mouth: its opening is in the long side, and its floor higher than the street, see
// bukitbintang/pintud.js: people come out at the foot of the steps there.
function joined({ stations: [st], plan, at }, e, i) {
  const ways = plan.climbs[i], [way] = ways, y = st.ys[0] + way.street, own = { ...e, ...entranceOf(st, way), y, ways, stairs: at.get(`o${i}k`) ?? at.get(`o${i}h`) }, { mouth } = e;
  const [sx, sz] = besides(own, mouth?.foot ?? [way.door - 1.3, 0]);
  const more = mouth && { way: [mouth.front, mouth.inside].map((p) => { const [x, z] = besides(own, p); return { x, y, z }; }) };
  return { ...own, sx, sz, out: own.a + Math.PI, ...more };
}

const range = (from, to, step) => {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};
const span = (q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)];

function* platformShell(b, s) {
  const { L } = s, { floor = C.floor, edge = C.edge, line = C.yellow } = s.own?.file.platform ?? {};
  const raised = s.kind === 'high';
  const low = raised ? -1.9 : -1.6;
  for (const [i, p] of L.platforms.entries()) {
    const holes = raised ? L.stairs.filter((q) => q.platform === i) : [];
    const cuts = [...new Set([...range(-L.long, L.long, 6), ...holes.flatMap(span)])].sort((x, y) => x - y);
    for (let k = 1; k < cuts.length; k++) {
      if (k % 5 === 0) yield;
      const u0 = cuts[k - 1], u1 = cuts[k];
      const mid = (u0 + u1) / 2;
      const a = (u) => p.a(u), c = (u) => p.b(u);
      const strip = (color, kind, f0, f1) => {
        if (color !== false) b.use(color, kind, { night: 0.85 }).face([[u0, FLOOR, f0(u0)], [u0, FLOOR, f1(u0)], [u1, FLOOR, f1(u1)], [u1, FLOOR, f0(u1)]]);
      };
      const A = p.edges[0] >= 0 ? 0.8 : 0, B = p.edges[1] >= 0 ? 0.8 : 0;
      const hole = holes.find((q) => mid > span(q)[0] && mid < span(q)[1]);
      if (hole) {
        if (hole.v - STAIR / 2 - a(mid) - A > 0.05) strip(floor, KIND.tile, (u) => a(u) + A, () => hole.v - STAIR / 2);
        if (c(mid) - B - hole.v - STAIR / 2 > 0.05) strip(floor, KIND.tile, () => hole.v + STAIR / 2, (u) => c(u) - B);
      } else strip(floor, KIND.tile, (u) => a(u) + A, (u) => c(u) - B);
      // Along the track: a stone edge, then yellow dots.
      if (A) {
        strip(edge, KIND.concrete, a, (u) => a(u) + 0.42);
        strip(line, KIND.bumps, (u) => a(u) + 0.42, (u) => a(u) + 0.8);
      }
      if (B) {
        strip(edge, KIND.concrete, (u) => c(u) - 0.42, c);
        strip(line, KIND.bumps, (u) => c(u) - 0.8, (u) => c(u) - 0.42);
      }
      b.use(C.concrete, KIND.concrete, { night: 0.25 });
      b.face([[u1, low, a(u1)], [u0, low, a(u0)], [u0, FLOOR, a(u0)], [u1, FLOOR, a(u1)]]);
      b.face([[u0, low, c(u0)], [u1, low, c(u1)], [u1, FLOOR, c(u1)], [u0, FLOOR, c(u0)]]);
      if (raised && !(mid > L.hall.u0 && mid < L.hall.u1)) b.face([[u1, low, a(u1)], [u1, low, c(u1)], [u0, low, c(u0)], [u0, low, a(u0)]]);
    }
    b.use(C.concrete, KIND.concrete);
    for (const e of [-L.long, L.long]) {
      const pts = [[e, low, p.a(e)], [e, low, p.b(e)], [e, FLOOR, p.b(e)], [e, FLOOR, p.a(e)]];
      b.face(e < 0 ? pts : pts.reverse());
    }
  }
}

// The roofs over the platforms, from where to where along them, and where the posts of each stand. On the ground the ticket hall is
// between two of them.
const roofs = ({ L }) => (L.raised ? [[-L.long + 1.5, L.long - 1.5]] : [[-L.long + 1.5, -roofFrom(L)], [roofFrom(L), L.long - 1.5]]).map(([from, to]) => ({ from, to, posts: range(from + 2, to - 2, 9) }));
// Where the usual roof has its posts on a platform. At the side of the street the stairs of some stations reach below them: there a post stands
// on the floor beside the opening, up at the head of the stairs between that and the sign of the exit. Between two tracks none stands right before
// the head of the stairs.
function footing({ L }, platform, u) {
  const p = L.platforms[platform], [a, b] = p.edges;
  if (a >= 0 && b >= 0) return pastHead(L.stairs, platform, u);
  if (!L.raised) return u;
  return onFloor(L.stairs.filter((q) => Math.abs((b >= 0 ? p.a(q.u0) + 0.16 : p.b(q.u0) - 0.16) - q.v) < STAIR / 2 + 0.17), platform, u, 0.11);
}
// The even places. A file that draws the roof itself gets them, and looks after the stairs on its own, with onFloor() and pastHead().
const evenly = (s) => (s.vault ? [] : roofs(s).flatMap((q) => q.posts)); // a vault stands beside the platforms
// Where the posts are, for what has to keep clear of them. A file that stands posts of its own says where with `shell.posts`:
// places along the platforms, or a function of the sizes of the station that gives them.
const postsOf = (s) => {
  const own = !!s.own?.file.shell?.roof, more = s.own?.file.shell?.posts ?? [];
  const usual = s.L.platforms.flatMap((p, i) => evenly(s).map((u) => (own && p.edges.some((v) => v < 0) ? u : footing(s, i, u))));
  return [...new Set([...usual, ...(typeof more === 'function' ? more(s.L) : more)])].sort((a, b) => a - b);
};

// Curved roofs over each platform, held by a row of posts.
function* wingRoof(b, s, solid) {
  const { L } = s;
  for (const [i, p] of L.platforms.entries()) {
    const island = p.edges[0] >= 0 && p.edges[1] >= 0;
    for (const { from, to, posts } of roofs(s)) {
      yield;
      const us = range(from, to, 6);
      const N = 8;
      const curve = (u) => {
        const a = p.a(u), c = p.b(u);
        return Array.from({ length: N + 1 }, (_, k) => {
          const t = k / N;
          if (island) return [u, FLOOR + 3.55 + Math.abs(t * 2 - 1) ** 1.6 * 1.05, a - 0.1 + (c - a + 0.2) * t];
          const o = p.edges[1] >= 0 ? t : 1 - t; // 0 at the outer side, 1 above the train
          return [u, FLOOR + 3.2 + Math.sin(o * Math.PI * 0.5) * 1.35, p.edges[1] >= 0 ? a - 0.9 + (c - a + 1.0) * t : a - 0.1 + (c - a + 1.0) * t];
        });
      };
      const rings = us.map(curve);
      const lifted = rings.map((r) => r.map(([x, y, z]) => [x, y + 0.14, z]));
      const uv = (r, k) => [[k * 0.8, us[r - 1]], [k * 0.8 + 0.8, us[r - 1]], [k * 0.8 + 0.8, us[r]], [k * 0.8, us[r]]].map(([v, u]) => [u, v]);
      b.use(C.roof, KIND.ribs, { night: 0.06 }).skin(lifted, { closed: false, uvs: uv });
      b.use(C.under, 0, { night: 0.45, lit: 0.27 }).skin([...rings].reverse(), { closed: false });
      b.use(s.color, KIND.paint, { night: 0.3 });
      for (let r = 1; r < us.length; r++) {
        for (const [k, flip] of [[0, true], [N, false]]) {
          const q = [rings[r - 1][k], rings[r][k], lifted[r][k], lifted[r - 1][k]];
          b.face(flip ? q.reverse() : q);
        }
      }
      for (const [r, flip] of [[0, false], [us.length - 1, true]]) {
        for (let k = 0; k < N; k++) {
          const q = [rings[r][k], rings[r][k + 1], lifted[r][k + 1], lifted[r][k]];
          b.face(flip ? q.reverse() : q);
        }
      }
      // Posts, arms and lamps.
      const busy = L.stairs.filter((q) => q.platform === i).map(span);
      for (const place of posts) {
        yield;
        const u = footing(s, i, place);
        const c = curve(u);
        b.use(C.steel, 0, { night: 0.4 });
        if (island) {
          const m = (p.a(u) + p.b(u)) / 2;
          if (busy.some(([x, y]) => u > x - 0.6 && u < y + 0.6)) {
            for (const k of [-1, 1]) {
              b.box(u - 0.11, u + 0.11, FLOOR, c[N / 2][1] + 0.1, m + k * (STAIR / 2 + 0.2) - 0.11, m + k * (STAIR / 2 + 0.2) + 0.11, 'xXzZ');
              b.beam([u, FLOOR + 2.9, m + k * (STAIR / 2 + 0.2)], [u, c[k < 0 ? 1 : N - 1][1] - 0.06, c[k < 0 ? 1 : N - 1][2]], 0.13, 0.2);
              solid(u, m + k * (STAIR / 2 + 0.2), 0.11);
            }
          } else {
            b.tube([u, FLOOR, m], [u, FLOOR + 3.6, m], 0.19, 0.17, 12, false);
            for (const k of [1, N - 1]) b.beam([u, FLOOR + 2.8, m], [u, c[k][1] - 0.06, c[k][2]], 0.13, 0.2);
            solid(u, m, 0.18);
          }
        } else {
          const out = p.edges[1] >= 0 ? 0 : N, side = p.edges[1] >= 0 ? 1 : -1;
          const v = (p.edges[1] >= 0 ? p.a(u) : p.b(u)) + side * 0.16;
          b.box(u - 0.12, u + 0.12, FLOOR, c[out === 0 ? 1 : N - 1][1], v - 0.15, v + 0.15, 'xXzZ');
          solid(u, v, 0.15);
          b.beam([u, FLOOR + 2.7, v], [u, c[N / 2][1] - 0.08, c[N / 2][2]], 0.12, 0.2);
          b.beam([u, c[N / 2][1] - 0.08, c[N / 2][2]], [u, c[N - out - (out ? -1 : 1)][1] - 0.06, c[N - out - (out ? -1 : 1)][2]], 0.1, 0.14);
        }
      }
      b.use(C.lamp, 0, { glow: 0.9 });
      for (let u = from + 1.5; u < to - 2; u += 3.6) {
        const c = curve(u);
        for (const k of island ? [2, N - 2] : [N / 2]) b.box(u, u + 1.5, c[k][1] - 0.09, c[k][1] - 0.04, c[k][2] - 0.07, c[k][2] + 0.07, 'yxXzZ');
      }
    }
  }
}

// One big vault over tracks and platforms, as on the MRT.
// colors: of a vault, what a file gives with `shell.vault`: the tin outside, its pale inside, the steel, the slats at the sides.
function* vaultRoof(b, s, { outside = C.roof, inside = 0xe9e6df, steel = C.steel, slats = 0xc7cccd } = {}) {
  const { L } = s;
  const parts = s.kind === 'high' ? [[-L.long, L.long]] : [[-L.long, -roofFrom(L)], [roofFrom(L), L.long]];
  const w0 = L.v0 - 1.1, w1 = L.v1 + 1.1, m = (w0 + w1) / 2, half = (w1 - w0) / 2;
  const base = FLOOR + (s.st.sunken ? 4.9 : 3.3), rise = Math.min(5.2, half * 0.42);
  const N = 14;
  const arch = (u, lift = 0) => Array.from({ length: N + 1 }, (_, k) => {
    const t = Math.PI * (k / N);
    return [u, base + Math.sin(t) ** 0.8 * rise + lift, m - Math.cos(t) * (half + lift * 0.6)];
  });
  for (const [from, to] of parts) {
    yield;
    const us = range(from, to, 12);
    const inner = us.map((u) => arch(u)), outer = us.map((u) => arch(u, 0.22));
    let len = [0];
    for (let k = 1; k <= N; k++) len.push(len[k - 1] + Math.hypot(inner[0][k][1] - inner[0][k - 1][1], inner[0][k][2] - inner[0][k - 1][2]));
    const uvs = (r, k) => [[us[r - 1], len[k]], [us[r - 1], len[k + 1]], [us[r], len[k + 1]], [us[r], len[k]]];
    b.use(outside, KIND.ribs, { night: 0.05 }).skin(outer, { closed: false, uvs });
    b.use(inside, KIND.ribs, { night: 0.55 }).skin([...inner].reverse(), { closed: false, uvs: (r, k) => uvs(us.length - r, k) });
    b.use(steel, 0, { night: 0.3 });
    for (const [r, flip] of [[0, false], [us.length - 1, true]]) {
      for (let k = 0; k < N; k++) {
        const q = [inner[r][k], inner[r][k + 1], outer[r][k + 1], outer[r][k]];
        b.face(flip ? q.reverse() : q);
      }
    }
    // Ribs, leaning posts, and slats that keep the rain out.
    for (const u of range(from + 0.5, to - 0.5, 8)) {
      yield;
      const r = arch(u, -0.12);
      b.use(steel, 0, { night: 0.35 });
      for (let k = 0; k < N; k++) b.beam(r[k], r[k + 1], 0.16, 0.26);
      for (const k of [-1, 1]) {
        const z = k < 0 ? L.v0 : L.v1;
        b.beam([u, -0.9, z - k * 0.1], [u, base + 0.1, m + k * half], 0.24, 0.34);
      }
    }
    b.use(slats, KIND.louver, { night: 0.3 });
    for (const k of [-1, 1]) {
      const z0 = (k < 0 ? L.v0 : L.v1) + k * 0.62, z1 = m + k * half;
      const q = [[from, base - 1.0, z0], [to, base - 1.0, z0], [to, base + 0.15, z1], [from, base + 0.15, z1]];
      b.face(k > 0 ? q : q.slice().reverse()).face(k > 0 ? q.slice().reverse() : q);
    }
    b.use(C.lamp, 0, { glow: 0.95 });
    for (const p of L.platforms) {
      yield;
      for (let u = from + 2; u < to - 3; u += 4.5) {
        const v = (p.a(u) + p.b(u)) / 2;
        const lamps = p.edges[0] >= 0 && p.edges[1] >= 0 ? [p.a(u) + 1.6, p.b(u) - 1.6] : [v];
        for (const z of lamps) b.box(u, u + 2.4, FLOOR + 3.3, FLOOR + 3.36, z - 0.08, z + 0.08);
      }
    }
    b.use(steel, 0, { night: 0.4 });
    for (const p of L.platforms) {
      yield;
      for (const u of range(from + 4, to - 4, 16)) {
        const lamps = p.edges[0] >= 0 && p.edges[1] >= 0 ? [p.a(u) + 1.6, p.b(u) - 1.6] : [(p.a(u) + p.b(u)) / 2];
        for (const z of lamps) {
          const t = Math.acos(Math.max(-1, Math.min(1, (m - z) / half)));
          b.box(u - 0.02, u + 0.02, FLOOR + 3.36, base + Math.sin(t) ** 0.8 * rise, z - 0.02, z + 0.02, 'xXzZ');
        }
      }
    }
  }
}

// The walls that hold back the ground around a half-sunken station, with a low wall at street level.
// Without b it only lists what people bump into.
function cutWalls(b, s, wall = null) {
  const { L } = s;
  const X = L.long + 1.5, low = -1.6, top = CUT + 0.95;
  const put = (x0, x1, y0, y1, z0, z1, sides) => {
    if (b) b.box(x0, x1, y0, y1, z0, z1, sides);
    else if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) wall(x0, (z0 + z1) / 2, x1, (z0 + z1) / 2, y0, y1);
    else wall((x0 + x1) / 2, z0, (x0 + x1) / 2, z1, y0, y1);
  };
  b?.use(C.concrete, KIND.concrete, { night: 0.45 });
  for (const k of [-1, 1]) {
    const z = k < 0 ? L.v0 - 0.15 : L.v1 + 0.15;
    put(-X, X, low, CUT - 0.1, z - 0.13, z + 0.13, k < 0 ? 'Z' : 'z');
    for (const [x0, x1] of [[-X, -L.hall.u], [L.hall.u, X]]) put(x0, x1, CUT - 0.6, top, z - 0.13, z + 0.13, 'YzZ');
  }
  // The ends, open where the tracks come through.
  for (const e of [-X, X]) {
    const lanes = s.st.lanes.map((_, i) => L.at(s.st.lanes[i], e)).sort((p, q) => p - q);
    let from = L.v0 - 0.28;
    for (const v of [...lanes, null]) {
      const to = v === null ? L.v1 + 0.28 : v - 2.55;
      if (to - from > 0.15) put(e - 0.13, e + 0.13, low, top, from, to, 'xXYzZ');
      if (v !== null) from = v + 2.55;
    }
  }
}

// The ticket hall: under the platforms of raised stations, a bridge above the tracks elsewhere.
const ceilingOf = ({ L: { raised, hall } }) => (raised ? -2 : hall.y + 3.3);
function* hallShell(b, s) {
  const { L } = s;
  const { u0, u1, y } = L.hall;
  const raised = s.kind === 'high';
  const top = ceilingOf(s);
  b.use(C.concrete, KIND.concrete, { night: 0.2 });
  b.box(u0, u1, y - 0.45, y - 0.02, L.v0, L.v1, 'xXyzZ');
  b.use(s.color, KIND.paint, { night: 0.35 });
  b.box(u0 - 0.03, u1 + 0.03, y - 0.34, y - 0.12, L.v0 - 0.03, L.v1 + 0.03, 'xXzZ');
  if (raised) {
    b.use(C.concrete, KIND.concrete, { night: 0.2 }).box(u0, u1, top, -1.6, L.v0, L.v1, 'xXzZ');
  } else {
    b.use(C.roof, KIND.ribs).box(u0 - 0.8, u1 + 0.8, top, top + 0.25, L.v0 - 0.8, L.v1 + 0.8, 'xXYzZ');
    b.use(C.under, KIND.panel, { night: 0.45, lit: 0.27 }).box(u0 - 0.8, u1 + 0.8, top, top + 0.25, L.v0 - 0.8, L.v1 + 0.8, 'y');
  }
}

// Columns down to the ground, with a beam across every pair.
function* legs({ b, wall, ground }, s) {
  const { st, L } = s, w = 0.65;
  const rows = new Map();
  for (const [u, v] of st.columns ?? []) {
    const k = u.toFixed(1);
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k).push([u, v]);
  }
  for (const row of rows.values()) {
    yield;
    const u = row[0][0];
    const top = u > L.hall.u0 - 0.8 && u < L.hall.u1 + 0.8 ? L.hall.y - 0.44 : -1.9;
    const beam = s.galleries.some((g) => g.u0 * u > 0 && Math.abs(u) < Math.abs(g.u1) + EXIT / 2 + 1) ? 0.6 : 1; // flat above the ceiling of a gallery
    b.use(C.concrete, KIND.concrete, { night: 0.15 });
    for (const [, v] of row) {
      const g = ground(u, v) - 0.4;
      if (g > top - 0.8) continue;
      b.tube([u, g, v], [u, top - beam + 0.1, v], 0.72, 0.72, 14, false);
      for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(u + p * w, v + q * w, u + q * w, v - p * w, g, top - beam + 0.1);
    }
    const vs = row.map((q) => q[1]);
    b.box(u - 0.75, u + 0.75, top - beam, top, Math.min(...vs, L.v0 + 1.5) - 0.9, Math.max(...vs, L.v1 - 1.5) + 0.9, 'xXyzZ');
  }
}

// A roof that follows stairs from x0 to x1, with y0 and y1 as the heights of the steps there. o: how far it reaches to each side of z.
function slopingRoof(b, s, x0, x1, y0, y1, z, o) {
  const top = [[x0, y0 + ROOF + 0.12, z - o], [x0, y0 + ROOF + 0.12, z + o], [x1, y1 + ROOF + 0.12, z + o], [x1, y1 + ROOF + 0.12, z - o]];
  b.use(C.roof, KIND.ribs).face(top);
  b.use(C.under, 0, { night: 0.45, lit: 0.27 }).face(top.map(([p, q, r]) => [p, q - 0.12, r]).reverse());
  b.use(s.color, KIND.paint, { night: 0.35 });
  for (const k of [-1, 1]) {
    const f = [[x0, y0 + ROOF, z + k * o], [x1, y1 + ROOF, z + k * o], [x1, y1 + ROOF + 0.12, z + k * o], [x0, y0 + ROOF + 0.12, z + k * o]];
    b.face(k > 0 ? f : f.reverse());
  }
}

// The roof over the stairs of a station on the ground: from where to where, and how high the steps are there. It goes from the
// hall to a little below the roof of the platform.
function stairRoof(L, q) {
  const far = Math.sign(q.u1) * stairRoofFrom(L), h = (u) => FLOOR + ((q.u1 - u) / (q.u1 - q.u0)) * (L.hall.y - FLOOR);
  const [x0, x1] = [q.u0, far].sort((p, r) => p - r);
  return { x0, x1, y0: h(x0), y1: h(x1), far, h };
}

// The walls around the stairs, where they pass through floors.
function* stairShafts(b, s) {
  const { L } = s, color = s.own?.file.inside?.stairs ?? C.panel;
  const raised = s.kind === 'high';
  for (const q of L.stairs) {
    yield;
    const [x0, x1] = span(q);
    const z0 = q.v - STAIR / 2, z1 = q.v + STAIR / 2;
    const hall = L.hall.y;
    b.use(color, KIND.panel, { night: 0.7 });
    if (raised) {
      b.box(x0, x1, -2.05, FLOOR, z0, z1 + 0.001, '');
      b.face([[x0, -2.05, z0], [x1, -2.05, z0], [x1, FLOOR, z0], [x0, FLOOR, z0]]);
      b.face([[x1, -2.05, z1], [x0, -2.05, z1], [x0, FLOOR, z1], [x1, FLOOR, z1]]);
      const e = q.u0, k = q.u1 > q.u0 ? 1 : -1;
      const f = [[e, -2.05, z0], [e, -2.05, z1], [e, FLOOR, z1], [e, FLOOR, z0]];
      b.face(k > 0 ? f.reverse() : f);
    }
    // Closed sides below the steps.
    const lo = Math.min(hall, FLOOR), hi = Math.max(hall, FLOOR);
    const foot = raised ? q.u0 : q.u1, head = raised ? q.u1 : q.u0;
    b.use(color, KIND.panel, { night: 0.55 });
    for (const [z, k] of [[z0, -1], [z1, 1]]) {
      const thin = 0.35;
      // Beside the front of the building it stands behind the windows, not in the same plane as the front: there the two would flicker.
      const at = Math.abs(z - (k < 0 ? L.v0 : L.v1)) < 0.08 ? z - k * 0.08 : z;
      const f = raised
        ? [[foot, lo, at], [head, lo, at], [head, hi - 0.02, at], [foot, lo + 0.02, at]]
        : [[foot, lo, at], [foot + Math.sign(head - foot) * thin * RUN, lo, at], [head, hi - thin, at], [head, hi, at]];
      const ccw = (head > foot) === (k > 0);
      b.face(ccw ? f : f.reverse());
    }
    if (!raised) {
      // The underside, seen from the platform.
      const t = 0.35;
      const f = [[foot + Math.sign(head - foot) * t * RUN, lo, z0], [head, hi - t, z0], [head, hi - t, z1], [foot + Math.sign(head - foot) * t * RUN, lo, z1]];
      b.use(C.under, 0, { night: 0.4, lit: 0.22 }).face(head > foot ? f : f.reverse());
      const { x0: from, x1: to, y0, y1, h } = stairRoof(L, q);
      slopingRoof(b, s, from, to, y0, y1, q.v, STAIR / 2 + 0.2);
      b.use(C.frame, 0, { night: 0.4 });
      for (const u of range(from + 0.6, to - 0.6, 3.4)) for (const z of [z0, z1]) b.box(u - 0.05, u + 0.05, h(u), h(u) + ROOF + 0.05, z - 0.05, z + 0.05, 'xXzZ');
    } else {
      const f = [[head, lo, z0], [head, lo, z1], [head, -2.05, z1], [head, -2.05, z0]];
      b.use(color, KIND.panel, { night: 0.6 }).face(head > foot ? f.reverse() : f);
    }
  }
}

// Turns a frame so that x runs down the stairs of an exit.
function stairFrame(frame, shape) {
  const [sx, sz] = shape.step, [tx, tz] = shape.top;
  return (a, y, c) => frame(tx + sx * a - sz * c, y, tz + sz * a + sx * c);
}

// A covered bridge as high as the ticket hall, along z from z0 to z1 with its middle at x. gaps: where another one leaves at
// its side, there are no posts: from z, to z and the side.
function bridge(b, s, x, z0, z1, gaps = []) {
  const { y } = s.L.hall, w = EXIT / 2, on = z1 > z0, [lo, hi] = on ? [z0, z1] : [z1, z0];
  b.use(C.concrete, KIND.concrete, { night: 0.3 }).box(x - w - 0.15, x + w + 0.15, y - 0.42, y - 0.02, lo, hi, on ? 'xXyZ' : 'xXyz');
  b.use(C.hall, KIND.tile, { night: 0.75 }).box(x - w, x + w, y - 0.1, y, lo, hi, 'Y');
  // Roof
  b.use(C.roof, KIND.ribs).box(x - w - 0.35, x + w + 0.35, y + ROOF, y + ROOF + 0.12, lo - (on ? 0 : 0.35), hi + (on ? 0.35 : 0), 'xXYzZ');
  b.use(C.under, 0, { night: 0.45, lit: 0.27 }).box(x - w - 0.35, x + w + 0.35, y + ROOF, y + ROOF + 0.12, lo - (on ? 0 : 0.35), hi + (on ? 0.35 : 0), 'y');
  b.use(C.frame, 0, { night: 0.4 });
  for (const z of range(lo + 0.3, hi - 0.3, 3.5)) {
    for (const k of [-1, 1]) if (!gaps.some((g) => g[2] === k && z > g[0] && z < g[1])) b.box(x + k * w - 0.05, x + k * w + 0.05, y, y + ROOF, z - 0.05, z + 0.05, 'xXzZ');
  }
}

// The gallery to exits beyond the end of the hall: from there along the platforms.
function galleryShell(b, s, { u0, u1, v, exits }, frame) {
  const k = Math.sign(u0), w = EXIT / 2;
  b.move = (x, y, z) => frame(u0 + k * z, y, v - k * x);
  bridge(b, s, 0, 0, Math.abs(u1 - u0) + w, exits.map((e) => [Math.abs(e.u - u0) - w, Math.abs(e.u - u0) + w, -k * e.side]));
  b.move = frame;
}

// All ways from the hall to the street.
function* waysShell(b, s, frame) {
  for (const e of s.exits) {
    yield;
    walkwayShell(b, s, e, frame);
  }
  for (const g of s.galleries) {
    yield;
    galleryShell(b, s, g, frame);
  }
}

function walkwayShell(b, s, e, frame) {
  const { L } = s;
  const { shape, drop, side } = e;
  const y = L.hall.y, w = EXIT / 2;
  b.move = frame;
  bridge(b, s, e.u, shape.start[1], shape.corner[1] + side * w);
  if (drop < 0.4) return;
  b.move = stairFrame(frame, shape);
  const run = shape.run;
  // The slab under the steps, side panels and a roof that follows the stairs.
  b.use(C.concrete, KIND.concrete, { night: 0.25 });
  b.face([[0, y - 0.42, -w], [run, y - drop - 0.3, -w], [run, y - drop - 0.3, w], [0, y - 0.42, w]].reverse());
  for (const k of [-1, 1]) {
    const z = k * (w + 0.01); // just outside the slab of the bridge
    const f = [[0, y - 0.42, z], [run, y - drop - 0.5, z], [run, y - drop + 0.95, z], [0, y + 0.95, z]];
    b.use(C.panel, KIND.panel, { night: 0.35 }).face(k > 0 ? f : f.slice().reverse());
    const g = f.map(([p, q, r]) => [p, q, r - k * 0.09]);
    b.face(k > 0 ? g.reverse() : g);
    b.use(C.steel, KIND.steel, { night: 0.3 }).beam([0, y + 0.99, z - k * 0.05], [run, y - drop + 0.99, z - k * 0.05], 0.11, 0.08);
    b.use(C.frame, 0, { night: 0.4 });
    for (const q of range(0.3, run - 0.2, 3.4)) b.box(q - 0.05, q + 0.05, y - (q / run) * drop, y - (q / run) * drop + 2.8, z - 0.05, z + 0.05, 'xXzZ');
  }
  slopingRoof(b, s, -0.2, run + 0.3, y, y - drop, 0, w + 0.35);
  b.move = frame;
}

// ---------- details, seen from close by ----------

// A railing with posts and glass. Points are [x, y, z] on the floor.
function railing(t, a, c, { high = 1.08, glass = true, wall = true, night = 0.5 } = {}) {
  const { b, g } = t;
  const l = Math.hypot(c[0] - a[0], c[2] - a[2]);
  if (l < 0.05) return;
  const n = Math.max(1, Math.round(l / 1.7));
  b.use(C.steel, KIND.steel, { night });
  b.beam([a[0], a[1] + high, a[2]], [c[0], c[1] + high, c[2]], 0.07, 0.055);
  for (let i = 0; i <= n; i++) {
    const p = a.map((v, k) => v + ((c[k] - v) * i) / n);
    b.box(p[0] - 0.025, p[0] + 0.025, p[1], p[1] + high, p[2] - 0.025, p[2] + 0.025, 'xXzZ');
  }
  if (glass) g.use(C.glass, KIND.glass, { glow: 0.03 }).face([[a[0], a[1] + 0.08, a[2]], [c[0], c[1] + 0.08, c[2]], [c[0], c[1] + high - 0.08, c[2]], [a[0], a[1] + high - 0.08, a[2]]]);
  if (wall) t.wall(a[0], a[2], c[0], c[2], Math.min(a[1], c[1]) - 0.2, Math.max(a[1], c[1]) + high);
}

// A sign. facing: which way it looks: 'x', 'X', 'z' or 'Z' (capital is towards higher numbers). slope: on a wall that
// does not run straight along x, how much z grows with every metre.
function sign(t, list, part, [x, y, z], w, h, facing, slope = 0) {
  const k = facing === 'Z' || facing === 'x' ? 1 : -1, r = (k * w) / 2;
  const pts = facing === 'z' || facing === 'Z'
    ? [[x - r, y, z - r * slope], [x + r, y, z + r * slope], [x + r, y + h, z + r * slope], [x - r, y + h, z - r * slope]]
    : [[x, y, z - (k * w) / 2], [x, y, z + (k * w) / 2], [x, y + h, z + (k * w) / 2], [x, y + h, z - (k * w) / 2]];
  list.add(pts.map((p) => t.move(...p)), part);
}

// How high the roof is over a place on a platform: gives (x, y, z) => the height of the lowest piece of the shell straight above it,
// or null under the open sky. builds: what the shell is made of. Heights from the rails, x and z from the middle of the station.
function roofOver(builds) {
  const list = [];
  for (const { pos, idx } of builds) {
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
      if (Math.max(pos[a + 1], pos[b + 1], pos[c + 1]) < FLOOR + 2.5) continue;
      if (Math.abs((pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) - (pos[c] - pos[a]) * (pos[b + 2] - pos[a + 2])) < 1e-3) continue; // stands upright
      for (const k of [a, b, c]) list.push(pos[k], pos[k + 1], pos[k + 2]);
    }
  }
  const p = Float32Array.from(list);
  return (x, y, z) => {
    let best = Infinity;
    for (let i = 0; i < p.length; i += 9) {
      const bx = p[i + 3] - p[i], bz = p[i + 5] - p[i + 2], cx = p[i + 6] - p[i], cz = p[i + 8] - p[i + 2], d = bx * cz - cx * bz, px = x - p[i], pz = z - p[i + 2];
      const m = (px * cz - cx * pz) / d, n = (bx * pz - px * bz) / d;
      if (m < 0 || n < 0 || m + n > 1) continue;
      const h = p[i + 1] + m * (p[i + 4] - p[i + 1]) + n * (p[i + 7] - p[i + 1]);
      if (h > y && h < best) best = h;
    }
    return best < Infinity ? best : null;
  };
}

// A board hanging from the roof, readable from both sides, or from one of them (face: 1 or -1) with a dark back. over(x, y, z): how
// high the roof or the ceiling is there, see roofOver(): its rods end at it. Without it, or under the open sky, they are 1.1 m long.
function hanging(t, part, [x, y, z], w, h, axis, list = t.signs, { over = null, face = 0 } = {}) {
  const dark = list === t.signs ? PART.name : part, l = w / 2 + 0.03;
  list.hang(() => {
    for (const k of face ? [face] : [-1, 1]) {
      const f = axis === 'x' ? (k < 0 ? 'x' : 'X') : k < 0 ? 'z' : 'Z';
      sign(t, list, part, axis === 'x' ? [x + k * 0.058, y, z] : [x, y, z + k * 0.058], w, h, f);
    }
    if (axis === 'x') list.case(t.move, x - 0.05, x + 0.05, y - 0.03, y + h + 0.03, z - l, z + l, dark);
    else list.case(t.move, x - l, x + l, y - 0.03, y + h + 0.03, z - 0.05, z + 0.05, dark);
  }, () => {
    for (const k of [-0.38, 0.38]) {
      const p = axis === 'x' ? [x, z + k * w] : [x + k * w, z], [mx, , mz] = t.move(p[0], 0, p[1]);
      list.case(t.move, p[0] - 0.015, p[0] + 0.015, y + h, over?.(mx, y + h + 0.05, mz) ?? y + h + 1.1, p[1] - 0.015, p[1] + 0.015, dark);
    }
  });
}

function bench(t, x, y, z, along = 'x', wide = 1.9) {
  const { b } = t;
  const box = (x0, x1, y0, y1, z0, z1, f) => (along === 'x' ? b.box(x + x0, x + x1, y + y0, y + y1, z + z0, z + z1, f) : b.box(x + z0, x + z1, y + y0, y + y1, z + x0, z + x1, f));
  b.use(t.s?.tint?.seat ?? t.s?.own?.file.seat ?? C.seat, KIND.steel, { night: 0.7 });
  const n = Math.round(wide / 0.48);
  for (let i = 0; i < n; i++) {
    const p = -wide / 2 + (i * wide) / n;
    box(p + 0.03, p + wide / n - 0.03, 0.42, 0.46, -0.22, 0.22);
  }
  b.use(C.frame, 0, { night: 0.4 });
  box(-wide / 2, wide / 2, 0.36, 0.42, -0.04, 0.04);
  for (const p of [-wide * 0.36, wide * 0.36]) box(p - 0.03, p + 0.03, 0, 0.37, -0.03, 0.03);
  if (along === 'x') {
    t.wall(x - wide / 2, z, x + wide / 2, z, y, y + 0.55);
  } else t.wall(x, z - wide / 2, x, z + wide / 2, y, y + 0.55);
}

// A part of a hall or a platform as its station or its line wants it: drawn by its file, the usual one, perhaps in another colour, or
// nothing at all.
function* part(t, mine, at, to, facts, usual) {
  if (typeof mine === 'function') yield* piece(t, mine, at, to, facts, usual);
  else if (mine !== false) usual(mine);
}

// Lets a file draw something in its place: x to the right for whoever looks at it, y up from [u, y, v], z towards them. to: the way
// to where they stand, along the platforms and across them. facts: how much room there is. usual: draws what stands there at all stations.
function* piece(t, draw, [u, y, v], [a, c], facts, usual) {
  const { b, g, s } = t, before = t.move, { file } = s.own;
  const at = (x, z) => [u + x * c + z * a, v - x * a + z * c], move = (x, h, z) => { const [p, q] = at(x, z); return before(p, y + h, q); };
  const wall = (x0, z0, x1, z1, low, high) => t.wall(...at(x0, z0), ...at(x1, z1), y + low, y + high);
  const same = function* (color) { // for a file that only adds something to it
    b.move = g.move = before;
    usual(color);
    b.move = g.move = move;
  };
  // A name from the boards of the file, one of the station as in PART, or a number for an advert of the game: where its picture is.
  const board = (what) => (file.boards?.[what] ? [t.boards, s.own.part(what)] : typeof what === 'number' ? [t.ads, poster(what)] : [t.signs, PART[what]]);
  b.move = g.move = move;
  yield* draw({
    ...t, move, at, wall, signs: t.boards, part: s.own.part, L: s.L, color: s.color, usual: usual && same,
    // Something people bump into, and that the arrow of the guide leads around in a hall.
    stand(x0, x1, z0, z1, high = 1.1) {
      const [p, q] = [at(x0, z0), at(x1, z1)];
      for (const [k, l, m, n] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) wall(k, l, m, n, 0, high);
      if (!t.hall) return;
      s.stands.push([Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])]);
      s.plan = null;
    },
    // A board on it with its lower middle at x, h, z.
    sign(what, x, h, z, wide, high) {
      const [list, picture] = board(what);
      list.add([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([k, l]) => move(x + (k * wide) / 2, h + l * high, z)), picture);
    },
    // The same, but it hangs from the ceiling: it fades out while it is between the camera and the player.
    hang(what, x, h, z, wide, high) {
      const [list, picture] = board(what), [p, q] = at(x, z), along = Math.abs(a) > 0.5;
      hanging(t, picture, [p, y + h, q], wide, high, along ? 'x' : 'z', list, { over: y === s.L.hall.y ? () => ceilingOf(s) : s.roofAt, face: Math.sign(along ? a : c) });
    },
  }, facts);
  b.move = g.move = before;
}

const poster = (i) => [(i % 4) / 4, Math.floor((i % 8) / 4) / 2, (i % 4) / 4 + 0.25, Math.floor((i % 8) / 4) / 2 + 0.5];

// Where something wide metres long can stand on a platform, about every 9 m: between the posts of the roof, not beside the stairs nor up
// to 3 m before them.
function standsOn(s, platform, wide) {
  const { long, stairs } = s.L, taken = [...postsOf(s).map((u) => [u - 0.4, u + 0.4]), [long - 1.5, Infinity]], out = [];
  for (const q of stairs) if (q.platform === platform) taken.push(q.u1 > 0 ? [q.u0 - 0.4, q.u1 + 3.4] : [q.u1 - 3.4, q.u0 + 0.4]);
  let from = -long + 1.5;
  for (const [a, c] of taken.sort((p, q) => p[0] - q[0])) {
    const n = a - from < wide ? 0 : Math.max(1, Math.round((a - from) / 9));
    for (let i = 0; i < n; i++) out.push(from + ((a - from) * (i + 0.5)) / n);
    from = Math.max(from, c);
  }
  return out;
}

function* platformInside(t) {
  const { s, b, g, st } = t;
  const { L } = s, look = s.own?.file.platform ?? {}; // what the station or its line draws itself
  const raised = s.kind === 'high';
  let stands = 0;
  const mrt = ['KG', 'PY'].includes(s.style);
  for (const [i, p] of L.platforms.entries()) {
    const holes = raised ? L.stairs.filter((q) => q.platform === i) : [];
    const cuts = [...new Set([...range(-L.long, L.long, 6), ...holes.flatMap(span)])].sort((x, y) => x - y);
    for (let k = 1; k < cuts.length; k++) {
      if (k % 3 === 0) yield;
      const u0 = cuts[k - 1], u1 = cuts[k], mid = (u0 + u1) / 2;
      const hole = holes.find((q) => mid > span(q)[0] && mid < span(q)[1]);
      if (hole) {
        t.floor([[u0, FLOOR, p.a(u0)], [u0, FLOOR, hole.v - STAIR / 2], [u1, FLOOR, hole.v - STAIR / 2], [u1, FLOOR, p.a(u1)]]);
        t.floor([[u0, FLOOR, hole.v + STAIR / 2], [u0, FLOOR, p.b(u0)], [u1, FLOOR, p.b(u1)], [u1, FLOOR, hole.v + STAIR / 2]]);
      } else t.floor([[u0, FLOOR, p.a(u0)], [u0, FLOOR, p.b(u0)], [u1, FLOOR, p.b(u1)], [u1, FLOOR, p.a(u1)]]);
      // The low screens of the MRT, with openings where the doors stop.
      if (mrt) {
        for (const [e, f] of [[0, p.a], [1, p.b]]) {
          if (p.edges[e] < 0) continue;
          const doors = s.edges.find((q) => q.platform === i && q.track === p.edges[e])?.doors ?? [];
          screen(t, u0, u1, f, doors, e ? 1 : -1, 1.32, FLOOR, look.doors);
        }
      }
    }
    // Ends and backs
    for (const e of [-L.long, L.long]) railing(t, [e, FLOOR, p.a(e)], [e, FLOOR, p.b(e)], { high: 1.2 });
    const back = p.edges[0] < 0 ? p.a(0) : p.edges[1] < 0 ? p.b(0) : null;
    const from = -L.long, to = L.long;
    if (back !== null) {
      const k = p.edges[0] < 0 ? 1 : -1; // towards the train
      const z = back + k * 0.04;
      yield* part(t, look.back, [0, FLOOR, back], [0, k], { wide: to - from }, (color = C.panel) => {
        b.use(color, KIND.panel, { night: 0.6 });
        b.box(from, to, FLOOR, FLOOR + 1.05, z - 0.05, z + 0.05, 'YzZ');
        b.use(s.color, KIND.paint, { night: 0.6 }).box(from, to, FLOOR + 0.82, FLOOR + 0.92, z - 0.058, z + 0.058, 'zZ');
        b.use(C.steel, KIND.steel, { night: 0.5 }).beam([from, FLOOR + 1.1, z], [to, FLOOR + 1.1, z], 0.08, 0.06);
      });
      t.wall(from, back + k * 0.1, to, back + k * 0.1, FLOOR - 0.3, FLOOR + 3.3); // up to the roof, for the camera
      const own = L.stairs.filter((q) => q.platform === i), busy = own.map(span);
      const clear = (u, r) => !busy.some(([x, y]) => u > x - r && u < y + r), arrive = (u) => own.some(({ u0, u1 }) => Math.abs(u - u1 - Math.sign(u1 - u0)) < 1.95); // is a bench there in the way of people who come up?
      let n = i * 3;
      for (const place of look.stands === undefined ? range(from + 5, to - 5, 9) : []) {
        if (!clear(place, 2)) continue;
        const post = n % 3 !== 1 && (!s.own?.file.shell?.roof || s.own.file.shell.posts) ? postsOf(s).find((q) => Math.abs(q - place) < 0.75) : undefined; // no post of the usual roof before a poster
        const u = post === undefined ? place : Math.max(place + 1.1, post + 0.7); // the post and half the poster are 0.6 m wide
        const f = k > 0 ? 'Z' : 'z';
        if (n % 3 === 1) {
          b.use(0x1b1e22, 0, { night: 0.3 }).box(u - 2.14, u + 2.14, FLOOR + 1.38, FLOOR + 2.08, z - 0.045, z + 0.045); // the sides of the posts are at 0.03 and 0.04
          sign(t, t.signs, PART.name, [u, FLOOR + 1.42, z + k * 0.05], 4.2, 0.62, f);
        }
        else {
          b.use(0x2a2e33).box(u - 0.55, u + 0.55, FLOOR + 1.2, FLOOR + 3.02, z - 0.04, z + 0.04);
          sign(t, t.ads, poster(n + st.id), [u, FLOOR + 1.25, z + k * 0.05], 0.88, 1.72, f);
          const seat = u + (arrive(u + 2.6) ? -2.6 : 2.6);
          if (!(s.own?.file.shell?.posts && postsOf(s).some((q) => Math.abs(q - seat) < 1.35))) bench(t, seat, FLOOR, back + k * 0.55);
        }
        n++;
      }
    } else {
      // Island: benches and boards along the middle.
      const m = (u) => (p.a(u) + p.b(u)) / 2;
      const busy = L.stairs.map(span);
      let n = st.id;
      for (const u of look.stands === undefined ? range(from + 6, to - 6, 8) : []) {
        if (busy.some(([x, y]) => u > x - 4 && u < y + 4)) continue; // the place before the stairs stays free
        if (s.own?.file.shell?.posts && postsOf(s).some((q) => Math.abs(q - u) < 1.35)) continue; // a post of the file stands there
        if (n % 2) bench(t, u, FLOOR, m(u), 'z', 1.9);
        else {
          b.use(0x2a2e33, 0, { night: 0.4 }).box(u - 0.09, u + 0.09, FLOOR, FLOOR + 2.1, m(u) - 0.55, m(u) + 0.55);
          sign(t, t.ads, poster(n), [u - 0.1, FLOOR + 0.3, m(u)], 0.86, 1.68, 'x');
          sign(t, t.ads, poster(n + 3), [u + 0.1, FLOOR + 0.3, m(u)], 0.86, 1.68, 'X');
          t.wall(u, m(u) - 0.55, u, m(u) + 0.55, FLOOR, FLOOR + 2);
        }
        n++;
      }
    }
    if (typeof look.stands === 'function') {
      const island = back === null, wide = island ? 2.4 : 3.8, deep = island ? 1.2 : 0.9;
      for (const u of standsOn(s, i, wide)) {
        yield;
        yield* piece(t, look.stands, [u, FLOOR, island ? (p.a(u) + p.b(u)) / 2 : back], [0, back === p.b(0) ? -1 : 1], { n: stands++, wide, deep, island });
      }
    }
    if (look.more) yield* piece(t, look.more, [0, FLOOR, 0], [0, 1], { p, end: L.long, level: i });
    // Boards above: where the trains go and when the next ones come.
    for (const [e, f] of [[0, p.a], [1, p.b]]) {
      yield;
      if (p.edges[e] < 0) continue;
      const edge = s.edges.find((q) => q.platform === i && q.track === p.edges[e]);
      if (!edge?.stops.length) continue;
      const dirs = [...new Set(edge.stops.map((q) => q.d))];
      const k = e ? -1 : 1;
      for (const [n, u] of [-26, -17, 17, 26].entries()) {
        if (Math.abs(u) > L.long - 6) continue;
        const d = dirs[n % dirs.length];
        const z = f(u) + k * 1.75;
        const y = FLOOR + 2.42;
        if (n % 3 === 0) hanging(t, PART[`dir${d}`], [u, y, z], 2.7, 0.34, 'x', t.signs, { over: s.roofAt });
        else hanging(t, d ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5], [u, y - 0.05, z], 1.8, 0.45, 'x', t.led, { over: s.roofAt });
      }
      for (const u of [0, -34, 34]) if (Math.abs(u) < L.long - 3) hanging(t, PART.name, [u, FLOOR + 2.45, f(u) + k * 1.2], 2.7, 0.34, 'z', t.signs, { over: s.roofAt });
    }
  }
  // Stairs between the levels
  for (const q of L.stairs) {
    yield;
    const [x0, x1] = span(q);
    const z0 = q.v - STAIR / 2, z1 = q.v + STAIR / 2;
    const hall = L.hall.y;
    const up = q.u1 > q.u0;
    const [ya, yb] = up ? [hall, FLOOR] : [FLOOR, hall];
    // Half steps, half escalator, with no slit between them through which one looks down.
    b.use(0xa8a39a, KIND.concrete, { night: 0.8 }).steps(x0, x1, ya, yb, z0, q.v + 0.28);
    escalator(t, x0, x1, ya, yb, q.v + 0.24, z1 - 0.08);
    side(t, x0, x1, ya, yb, q.v + 0.28);
    t.floor([[x0, ya, z0], [x0, ya, z1], [x1, yb, z1], [x1, yb, z0]]);
    const slope = (yb - ya) / (x1 - x0);
    const h = (x) => ya + (x - x0) * slope;
    b.use(C.steel, KIND.steel, { night: 0.6 });
    for (const z of [z0 + 0.09, z1 - 0.05]) b.beam([x0, h(x0) + 0.92, z], [x1, h(x1) + 0.92, z], 0.05);
    if (raised) {
      for (const z of [z0, z1]) {
        railing(t, [x0, FLOOR, z], [x1, FLOOR, z], { wall: false });
        t.wall(x0, z, x1, z, hall, FLOOR + 1.1);
      }
      railing(t, [q.u0, FLOOR, z0], [q.u0, FLOOR, z1], { wall: false });
      t.wall(q.u0, z0, q.u0, z1, FLOOR - 0.3, FLOOR + 1.1);
      t.wall(q.u1, z0, q.u1, z1, hall, 0.1);
      // Where a way on foot begins, its signs show the exit too.
      if (!s.passage) hanging(t, PART[`exit${Math.min(3, Math.max(0, st.exits.length - 1))}`], [q.u1, FLOOR + 2.5, q.v], 1.5, 0.75, 'x', t.signs, { over: s.roofAt, face: up ? 1 : -1 });
    } else {
      // The steps stand on the platform. One walks below the high part, and nobody gets under the low one.
      const thin = 0.35, from = q.u1 + Math.sign(q.u0 - q.u1) * (LOW + thin) * RUN, y = (x) => FLOOR + Math.abs(x - q.u1) / RUN;
      for (const z of [z0, z1]) {
        t.wall(q.u1, z, from, z, FLOOR, y(from) + 1.1);
        for (let k = 0; k < 6; k++) {
          const a = from + ((q.u0 - from) * k) / 6, c = from + ((q.u0 - from) * (k + 1)) / 6;
          t.wall(a, z, c, z, Math.min(y(a), y(c)) - thin, Math.max(y(a), y(c)) + 1.1);
        }
      }
      t.wall(from, z0, from, z1, FLOOR, FLOOR + LOW);
      const r = stairRoof(L, q), o = STAIR / 2 + 0.2;
      t.floor([[r.x0, r.y0 + ROOF, q.v - o], [r.x0, r.y0 + ROOF, q.v + o], [r.x1, r.y1 + ROOF, q.v + o], [r.x1, r.y1 + ROOF, q.v - o]]);
      t.lintel(r.far, q.v - o, r.far, q.v + o, r.h(r.far) + ROOF);
    }
  }
  void g;
}

function escalator(t, x0, x1, y0, y1, z0, z1) {
  const { b } = t;
  const sides = [z0 + 0.04, z1 - 0.09]; // the second one stays clear of the wall of the hall, which is up to 0.15 thick
  b.use(0x2b2e31, KIND.ribs, { night: 0.6 }).steps(x0, x1, y0, y1, z0 + 0.08, z1 + 0.01, 0.21); // on behind it, or one looks down beside it
  b.use(t.s?.own?.file.escalator ?? 0x9aa1a6, KIND.steel, { night: 0.6 });
  for (const z of sides) {
    const f = [[x0, y0, z], [x1, y1, z], [x1, y1 + 0.82, z], [x0, y0 + 0.82, z]];
    b.face(f).face(f.slice().reverse());
  }
  b.use(0x17181a, 0, { night: 0.4 });
  for (const z of sides) b.beam([x0, y0 + 0.86, z], [x1, y1 + 0.86, z], 0.09, 0.06);
}

// The side of an escalator at z, next to steps or to another escalator: nobody walks across it, and the camera does not look
// through it. A wall that rises with it in short pieces. At its ends it lies a little to one side, so that whoever comes right
// at it gets past. at: turns a place along and across it into station coordinates.
function side(t, x0, x1, y0, y1, z, at = (x, q) => [x, q]) {
  const n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / 0.7));
  for (let i = 0; i < n; i++) {
    const a = i / n, c = (i + 1) / n, ya = y0 + (y1 - y0) * a, yc = y0 + (y1 - y0) * c;
    t.wall(...at(x0 + (x1 - x0) * a, z - (i ? 0 : 0.1)), ...at(x0 + (x1 - x0) * c, z + (i < n - 1 ? 0 : 0.1)), Math.min(ya, yc) - 0.3, Math.max(ya, yc) + 0.9);
  }
}

// Glass screens along the platform edge between two places, leaving the doorways open. look: the colour of their frames, and
// what hangs on the glass between the doors: names of boards, or true for the adverts of the game. rail: the bar on top, if it differs
// from the rest.
function screen(t, u0, u1, f, doors, side, high, y = FLOOR, { frame = 0xb9c1c6, rail = frame, ads = null } = {}) {
  const { b, g } = t;
  const W = 0.98; // half of a doorway
  let from = u0;
  const gaps = doors.map((d) => [d - W, d + W]).filter(([x, c]) => c > u0 && x < u1).sort((p, q) => p[0] - q[0]);
  const parts = [];
  for (const [x, c] of gaps) {
    if (x > from + 0.05) parts.push([from, x]);
    from = Math.max(from, c);
  }
  if (from < u1 - 0.05) parts.push([from, u1]);
  const past = rail === frame ? 0 : 0.006; // two colours in one plane would flicker: the bar stands out over the posts and past them
  for (const [x, c] of parts) {
    const za = f(x) - side * 0.1, zb = f(c) - side * 0.1;
    b.use(frame, KIND.steel, { night: 0.6, lit: t.lit ?? 0 });
    for (const [q, z] of [[x + 0.06, za], [c - 0.06, zb]]) b.box(q - 0.06, q + 0.06, y, y + high - past, z - 0.07, z + 0.07, 'xXYzZ');
    b.use(rail, KIND.steel, { night: 0.6, lit: t.lit ?? 0 });
    b.beam([x - past, y + high - 0.05, za], [c + past, y + high - 0.05, zb], 0.12, 0.1);
    b.use(frame, KIND.steel, { night: 0.6, lit: t.lit ?? 0 });
    b.beam([x, y + 0.12, za], [c, y + 0.12, zb], 0.12, 0.24);
    g.use(C.glass, KIND.glass, { glow: 0.03, lit: t.lit ?? 0 }).face([[x, y + 0.24, za], [c, y + 0.24, zb], [c, y + high - 0.1, zb], [x, y + high - 0.1, za]]);
    if (ads) adverts(t, ads, x + 0.14, c - 0.14, (q) => za + ((zb - za) * (q - x)) / (c - x) - side * 0.03, side, y + 0.3, high - 0.46);
  }
}

// Adverts side by side on the glass from x0 to x1, h high, as many as have room. They face the platform.
function adverts(t, ads, x0, x1, at, side, y, h) {
  const own = ads === true ? null : ads, w = h * 0.52, n = Math.floor((x1 - x0) / (w + 0.12)), slope = (at(x1) - at(x0)) / (x1 - x0);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n, k = Math.abs(Math.round(x)) + i;
    sign(t, own ? t.boards : t.ads, own ? t.s.own.part(own[k % own.length]) : poster(k + t.st.id), [x, y, at(x)], w, h, side > 0 ? 'z' : 'Z', slope);
  }
}

function* hallInside(t) {
  const { s, b, g, st } = t;
  const { L } = s;
  const { u0: U0, u1: U1, y } = L.hall, end = (k) => (k > 0 ? U1 : U0); // the ends of the hall along the platforms
  const raised = s.kind === 'high';
  const top = raised ? -2.05 : y + 3.28, high = top - y;
  const look = s.own?.file.inside ?? {}, mid = [0, y, 0], ahead = [0, 1]; // what the station or its line draws itself
  t.hall = true;
  // Floor and ceiling, with openings for the stairs.
  const holes = L.stairs.map((q) => ({ x: span(q), z: [q.v - STAIR / 2, q.v + STAIR / 2] }));
  const cuts = [...new Set([U0, U1, ...(raised ? holes.flatMap((h) => h.x) : [])].filter((x) => x >= U0 && x <= U1))].sort((p, q) => p - q);
  const room = { x0: U0, x1: U1, z0: L.v0, z1: L.v1, high, holes: raised ? holes.map((h) => [...h.x, ...h.z]) : [], split: !!s.passage?.plan.split };
  // Between z0 and z1: from where to where along the hall there is no opening.
  room.clear = (z0, z1) => {
    const out = [];
    let from = U0;
    for (const [a, c] of [...room.holes.filter((h) => h[2] < z1 && h[3] > z0).sort((p, q) => p[0] - q[0]), [U1, U1]]) {
      if (a > from) out.push([from, a]);
      from = Math.max(from, c);
    }
    return out;
  };
  yield* part(t, look.floor, mid, ahead, room, (color = C.hall) => b.use(color, KIND.tile, { night: 0.85 }).box(U0, U1, y - 0.02, y, L.v0, L.v1, 'Y'));
  t.floor([[U0, y, L.v0], [U0, y, L.v1], [U1, y, L.v1], [U1, y, L.v0]]);
  yield* part(t, look.ceiling, mid, ahead, room, (color = 0xd5d8d8) => {
    for (let i = 1; raised && i < cuts.length; i++) {
      const [u0, u1] = [cuts[i - 1], cuts[i]], mid = (u0 + u1) / 2;
      const open = holes.filter((h) => mid > h.x[0] && mid < h.x[1]).sort((p, q) => p.z[0] - q.z[0]);
      let z = L.v0;
      b.use(color, KIND.panel, { night: 0.62, lit: look.ceilingLight ?? 0 });
      for (const h of open) {
        if (h.z[0] > z + 0.02) b.face([[u0, top, z], [u1, top, z], [u1, top, h.z[0]], [u0, top, h.z[0]]]);
        z = h.z[1];
      }
      if (z < L.v1 - 0.02) b.face([[u0, top, z], [u1, top, z], [u1, top, L.v1], [u0, top, L.v1]]);
    }
    b.use(C.lamp, 0, { glow: 0.85 });
    for (const z of range(L.v0 + 2.6, L.v1 - 2.6, 3.2)) {
      if (raised && holes.some((h) => z > h.z[0] - 0.2 && z < h.z[1] + 0.2)) {
        // A longer hall than the usual one has lamps all along, past the openings.
        const along = s.st.hall ? range(U0 + 2.5, U1 - 4.5, 4.5).filter((u) => !holes.some((h) => z > h.z[0] - 0.2 && z < h.z[1] + 0.2 && u + 2 > h.x[0] && u < h.x[1])) : [-18.5, -1, 16];
        for (const u of along) b.box(u, u + 2, top - 0.05, top, z - 0.09, z + 0.09, 'yxXzZ');
      } else for (let u = U0 + 1; u < U1 - 1.5; u += 4) b.box(u, u + 2, top - 0.05, top, z - 0.09, z + 0.09, 'yxXzZ');
    }
  });
  // Outer walls: a low solid part, glass above, and doorways to the walkways.
  const all = [...s.exits, ...bridgeDoors(s)], ways = all.filter((e) => !e.shape?.gallery); // to the street, and to bridges of its own
  const { doors: more = [], ends: through = [] } = s.passage?.openings(s.st) ?? {}; // on the way on foot to another station
  const doorsAt = (side) => [...ways.filter((e) => e.side === side).map(({ u, wide = EXIT }) => [u - wide / 2, u + wide / 2]), ...more.filter((d) => d[0] === side).map((d) => d.slice(1))];
  for (const side of [-1, 1]) {
    yield;
    const z = side < 0 ? L.v0 + 0.06 : L.v1 - 0.06;
    const open = doorsAt(side);
    // From x to c, seen from the hall. door: how high it is.
    const wall = (x, c, door, usual) => part(t, look.walls, [(x + c) / 2, y, side < 0 ? L.v0 : L.v1], [0, -side], { wide: c - x, high, door, end: false }, usual);
    let from = U0;
    const parts = [];
    for (const [x, c] of [...open].sort((p, q) => p[0] - q[0])) {
      parts.push([from, x]);
      from = c;
      yield* wall(x, c, DOOR, () => {
        b.use(s.color, KIND.paint, { night: 0.8 });
        for (const q of [x, c]) b.box(q - 0.12, q + 0.12, y, top, z - 0.14, z + 0.14, 'xXzZ');
        b.box(x, c, y + DOOR, top, z - 0.12, z + 0.12, 'yzZ');
      });
      t.lintel(x, z, c, z, y + DOOR);
    }
    parts.push([from, U1]);
    for (const [x, c] of parts) {
      yield;
      if (c - x < 0.3) continue;
      yield* wall(x, c, 0, (color = C.panel) => {
        b.use(color, KIND.panel, { night: 0.8 }).box(x, c, y, y + 0.95, z - 0.06, z + 0.06, 'YzZ');
        b.use(C.frame, 0, { night: 0.5 });
        for (const q of range(x, c, 2.4)) b.box(q - 0.035, q + 0.035, y + 0.95, top, z - 0.05, z + 0.05, 'xXzZ');
        b.box(x, c, top - 0.28, top, z - 0.05, z + 0.05, 'yzZ');
        g.use(C.glass, KIND.glass, { glow: 0.04 }).face([[x, y + 0.95, z], [c, y + 0.95, z], [c, top - 0.28, z], [x, top - 0.28, z]]);
      });
      t.wall(x, z, c, z, y - 0.3, top);
    }
    // Name on the outside
    for (const u of raised ? [-9, 9] : [0]) {
      if (open.some(([x, c]) => u > x - 3 && u < c + 3)) continue;
      const w = raised ? 8 : 5;
      b.use(0x1b1e22, 0, { night: 0.3 }).box(u - w / 2 - 0.05, u + w / 2 + 0.05, top - 1.02, top + 0.06, z + side * 0.16, z + side * 0.24);
      sign(t, t.signs, PART.front, [u, top - 0.98, z + side * 0.25], w, 1.0, side > 0 ? 'Z' : 'z');
    }
  }
  // End walls with posters.
  let n = st.id;
  for (const k of [-1, 1]) {
    yield;
    const x = end(k) - k * 0.06;
    let from = L.v0 + 0.002; // the ends of these walls stay a little behind the long ones, whatever colours a line gives them
    // Open to the galleries of raised stations, and to the stairs of the others.
    const wide = raised ? EXIT : STAIR, clear = raised ? DOOR : ROOF;
    const wall = (z0, z1, door, usual) => part(t, look.walls, [end(k), y, (z0 + z1) / 2], [-k, 0], { wide: z1 - z0, high, door, end: true }, usual);
    const gaps = [...(raised ? s.galleries : L.stairs).filter((q) => Math.sign(q.u0) === k).map(({ v }) => [v - wide / 2, v + wide / 2]), ...through.filter((d) => d[0] === k).map((d) => d.slice(1))].sort((p, q) => p[0] - q[0]);
    for (const q of [...gaps, null]) {
      const to = q ? q[0] : L.v1, z0 = from;
      if (to - z0 > 0.1) {
        const z1 = q ? to : to - 0.002;
        yield* wall(z0, z1, 0, (color = C.panel) => b.use(color, KIND.panel, { night: 0.8 }).box(x - 0.06, x + 0.06, y, top, z0, z1, 'xXzZ'));
        t.wall(x, z0, x, to, y - 0.3, top);
      }
      if (!q) break;
      from = q[1];
      yield* wall(to, from, clear, (color = C.panel) => {
        if (raised) {
          b.use(s.color, KIND.paint, { night: 0.8 });
          for (const z of [to, from]) b.box(x - 0.14, x + 0.14, y, top, z - 0.12, z + 0.12, 'xXzZ');
        } else b.use(color, KIND.panel, { night: 0.8 });
        b.box(x - 0.06, x + 0.06, y + clear, top, to, from, 'xXy');
      });
      t.lintel(x, to, x, from, y + clear);
      t.wall(x, to, x, from, y + clear, top);
    }
    if (typeof look.ends === 'function' || look.ends === false) continue;
    const f = k > 0 ? 'x' : 'X';
    for (const z of range(L.v0 + 1.6, L.v1 - 1.6, 2.1)) {
      if (gaps.some(([a, c]) => z > a - 1 && z < c + 1)) continue;
      b.use(look.ends ?? 0x2a2e33).box(x - k * 0.07 - 0.03, x - k * 0.07 + 0.03, y + 0.7, y + 2.6, z - 0.5, z + 0.5);
      sign(t, t.ads, poster(n++ * 5 + 1), [x - k * 0.12, y + 0.76, z], 0.9, 1.78, f);
    }
  }
  if (typeof look.ends === 'function') {
    for (const [n, { k, from, to, deep }] of endsOf(s).entries()) {
      yield;
      yield* piece(t, look.ends, [end(k) - k * 0.12, y, (from + to) / 2], [-k, 0], { n, wide: to - from, deep });
    }
  }
  if (look.more) yield* piece(t, look.more, mid, ahead, room);
  const up = { over: () => ceilingOf(s) };
  if (!raised) {
    // Openings in the end walls for the stairs down to the platforms are left by the stairs' walls.
    for (const q of L.stairs) hanging(t, PART[`dir${s.edges.find((e) => e.platform === q.platform)?.stops[0]?.d ?? 0}`], [end(Math.sign(q.u0)) - Math.sign(q.u0) * 0.7, y + 2.45, q.v], 2.4, 0.3, 'x', t.signs, up);
  } else if (!s.passage) {
    for (const q of L.stairs) {
      const e = s.edges.filter((k) => k.platform === q.platform).flatMap((k) => k.stops);
      const d = e[q.u0 > 0 ? 0 : e.length - 1]?.d ?? 0;
      hanging(t, PART[`dir${d}`], [q.u0 - Math.sign(q.u0) * 0.5, y + 2.5, q.v], 2.4, 0.3, 'x', t.signs, up);
    }
  }
  // Ticket gates in front of every exit, with its sign.
  const name = (list, at, axis) => list.forEach((e, n) => {
    const own = s.own?.file.boards?.[e.board], most = (EXIT - 0.1 * (list.length - 1)) / list.length, [w, h] = own ? [2.9, 0.5] : [1.6, 0.64], small = Math.min(1, most / w);
    const [x, z] = at((n - (list.length - 1) / 2) * (most + 0.1), 0.6), part = own ? s.own.part(e.board) : PART[e.bridge ? 'exit3' : `exit${Math.min(3, all.indexOf(e))}`];
    hanging(t, part, [x, y + (own ? 2.42 : 2.35), z], w * small, h * small, axis, own ? t.boards : t.signs, up);
  });
  for (const { exits, at, axis } of gatesOf(s)) {
    yield;
    const [u, v] = at(0, 0), [u1, v1] = at(0, 1);
    yield* part(t, look.gates, [u, y, v], [u1 - u, v1 - v], { wide: RAIL * 2, lanes: [-WAY, WAY], from: GATES - HALF, to: GATES + HALF }, (color) => gates(t, at, color));
    // Whatever is drawn there, people walk through the same two lanes.
    for (const k of [-1, 1]) t.wall(...at(k * RAIL, 0), ...at(k * RAIL, GATES + HALF), y - 0.2, y + 1.08);
    for (const a of MACHINES) for (const k of [-THICK, THICK]) t.wall(...at(a + k, GATES - HALF), ...at(a + k, GATES + HALF), y, y + 1);
    name(exits, at, axis);
  }
  // A footbridge meets the wall nearly, but not quite, at a right angle: a little floor and wall outside, so that nobody falls between them. One that comes at a slant
  // stands off at one side: they reach that far, and one sees a plate of steel there, 1 cm below both floors.
  for (const { u, side, wide = EXIT } of raised ? bridgeDoors(s) : []) {
    const w = wide / 2, z = side < 0 ? L.v0 : L.v1, off = offOf(s.st, u, z, side), at = (a, o) => [u + a, y - 0.012, z + side * o], far = [-w, w].map((a) => Math.max(0.45, off(a) + 0.15));
    const out = z + side * Math.max(...far);
    t.floor([[u - w, y, z], [u - w, y, out], [u + w, y, out], [u + w, y, z]]);
    for (const k of [-1, 1]) {
      const a = k * w, under = 0.03; // so far the plate reaches below the floors
      t.wall(u + a, z - side * 0.06, u + a, z + side * far[(k + 1) / 2], y - 0.4, y + 1.05);
      if (off(a) < 0.1) continue;
      const plate = [at(a, -under), at(a, off(a) + under), at((a * (off(0) + 2 * under)) / (off(0) - off(a)), -under)];
      b.use(C.steel, KIND.steel, { night: 0.7 }).face(k * side > 0 ? plate.reverse() : plate);
    }
  }
  // The ticket machines stand before the gates. People walk around the whole place, whatever is drawn there. The camera looks over it
  // when they turn to the stairs behind the gates, so nothing but a board that hangs freely may be higher.
  for (const { at, k, box: [u0, u1, v0, v1] } of ticketsOf(s)) {
    yield;
    const { from, to, front, back } = SHOP, [u, v] = at(k * back, (from + to) / 2), [u2, v2] = at(k * (back - 1), (from + to) / 2);
    yield* part({ ...t, hall: false }, look.tickets, [u, y, v], [u2 - u, v2 - v], { wide: to - from, deep: back - front }, (color) => shop(t, at, k, color));
    for (const [a, c, d, e] of [[u0, v0, u1, v0], [u1, v0, u1, v1], [u1, v1, u0, v1], [u0, v1, u0, v0]]) {
      t.wall(a, c, d, e, y - 0.2, y + 1.8);
      t.low.push(...toWorld(s.st, a, c), ...toWorld(s.st, d, e), s.st.y + y + 1.8);
    }
  }
  t.hall = false;
}

// Ticket gates behind a door of the hall, between two railings. at(a, d): the place a metres along the wall from the middle of
// the door and d metres into the hall.
function gates(t, at, color = 0xc9ced1) {
  const { b, s: { L: { hall: { y } } } } = t;
  const box = (a, wide, y0, y1, d0, d1) => {
    const [p, q] = [at(a - wide, d0), at(a + wide, d1)];
    b.box(Math.min(p[0], q[0]), Math.max(p[0], q[0]), y + y0, y + y1, Math.min(p[1], q[1]), Math.max(p[1], q[1]));
  };
  for (const k of [-1, 1]) {
    const [p, q] = [at(k * RAIL, 0), at(k * RAIL, GATES + HALF)];
    railing(t, [p[0], y, p[1]], [q[0], y, q[1]], { wall: false, night: 0.8 });
  }
  for (const a of MACHINES) {
    b.use(color, KIND.steel, { night: 0.8 });
    box(a, THICK, 0, 1, GATES - HALF, GATES + HALF);
    b.use(0x1d6fd1, KIND.screen, { glow: 0.5 });
    box(a, 0.1, 1, 1.03, GATES + 0.4, GATES + 0.7);
    b.use(0x2fd06a, KIND.screen, { glow: 0.7 });
    box(a, 0.06, 0.7, 0.82, GATES + 0.748, GATES + 0.756);
  }
}

// The usual ticket machines: two side by side, as tall as people. at: as for the gates, k: on which side of the door.
function shop(t, at, k, color = 0x28508c) {
  const { b, s: { L: { hall: { y } } } } = t, { from, to, front, back } = SHOP, half = (to - from - 0.04) / 4;
  const box = (a0, a1, y0, y1, d0, d1) => {
    const [p, q] = [at(k * a0, d0), at(k * a1, d1)];
    b.box(Math.min(p[0], q[0]), Math.max(p[0], q[0]), y + y0, y + y1, Math.min(p[1], q[1]), Math.max(p[1], q[1]));
  };
  for (const d of [from + half, to - half]) {
    b.use(color, KIND.paint, { night: 0.7 });
    box(front, back, 0, 1.85, d - half, d + half);
    b.use(0x9fd8ff, KIND.screen, { glow: 0.55 });
    box(front - 0.01, front, 1.05, 1.5, d - 0.2, d + 0.2);
    b.use(0x14161a);
    box(front - 0.01, front, 0.55, 0.75, d - 0.15, d + 0.15);
  }
}

// The gallery from close by: its floor, railings and lamps. Its sides are open where the walkways leave.
function galleryInside(t, { u0, u1, v, exits }) {
  const { b, s } = t, { y } = s.L.hall, w = EXIT / 2, o = w + 0.35, k = Math.sign(u0), end = u1 + k * w;
  t.floor([[u0, y, v - w], [u0, y, v + w], [end, y, v + w], [end, y, v - w]]);
  t.floor([[u0, y + ROOF, v - o], [u0, y + ROOF, v + o], [end + k * 0.35, y + ROOF, v + o], [end + k * 0.35, y + ROOF, v - o]]);
  const look = { high: 1.15, night: 0.7 };
  for (const side of [-1, 1]) {
    let from = u0;
    for (const e of exits.filter((q) => q.side === side).sort((p, q) => Math.abs(p.u) - Math.abs(q.u))) {
      railing(t, [from, y, v + side * w], [e.u - k * w, y, v + side * w], look);
      from = e.u + k * w;
    }
    railing(t, [from, y, v + side * w], [end, y, v + side * w], look);
  }
  railing(t, [end, y, v - w], [end, y, v + w], look);
  b.use(C.lamp, 0, { glow: 0.85 });
  for (const u of range(Math.min(u0, end) + 1.2, Math.max(u0, end) - 1.2, 4)) b.box(u - 0.08, u + 0.08, y + 2.68, y + 2.74, v - 0.6, v + 0.6, 'yxXzZ');
}

function walkwayInside(t, e, frame) {
  const { s, b, signs } = t;
  const { L } = s;
  const { shape, drop, side: out, dir } = e;
  const y = L.hall.y, w = EXIT / 2;
  const z0 = shape.start[1], z1 = shape.corner[1] + out * w;
  t.floor([[e.u - w, y, z0], [e.u - w, y, z1], [e.u + w, y, z1], [e.u + w, y, z0]]);
  const end = z1 + out * 0.35;
  t.floor([[e.u - w - 0.35, y + ROOF, z0], [e.u - w - 0.35, y + ROOF, end], [e.u + w + 0.35, y + ROOF, end], [e.u + w + 0.35, y + ROOF, z0]]);
  const turnAt = shape.corner[1] - out * w;
  for (const k of [-1, 1]) railing(t, [e.u + k * w, y, z0], [e.u + k * w, y, dir === k ? turnAt : z1], { high: 1.15, night: 0.7 });
  // open: from where to where along the platforms a footbridge meets this end
  const gap = e.open ?? [e.u + w, e.u + w];
  if (dir) for (const [a, c] of [[e.u - w, gap[0]], [gap[1], e.u + w]]) if (c - a > 0.05) railing(t, [a, y, z1], [c, y, z1], { high: 1.15, night: 0.7 });
  b.use(C.lamp, 0, { glow: 0.85 });
  for (const z of range(Math.min(z0, z1) + 1.2, Math.max(z0, z1) - 1.2, 4)) b.box(e.u - 0.6, e.u + 0.6, y + 2.68, y + 2.74, z - 0.08, z + 0.08, 'yxXzZ');
  const run = shape.run;
  const turn = stairFrame(frame, shape);
  const local = (a, h, c) => { const [sx, sz] = shape.step; return [shape.top[0] + sx * a - sz * c, h, shape.top[1] + sz * a + sx * c]; };
  if (drop > 0.4) {
    b.move = turn;
    b.use(0xa8a39a, KIND.concrete, { night: 0.75 }).steps(0, run, y, y - drop, -w, 0.64); // from the wall to the escalator, with no slit
    escalator({ ...t, b }, 0, run, y, y - drop, 0.6, w - 0.1);
    side(t, 0, run, y, y - drop, 0.64, (a, c) => { const [u, , v] = local(a, 0, c); return [u, v]; });
    b.use(C.steel, KIND.steel, { night: 0.5 });
    b.beam([0, y + 0.95, -w + 0.16], [run, y - drop + 0.95, -w + 0.16], 0.05);
    b.use(C.lamp, 0, { glow: 0.85 });
    for (const q of range(1.5, run - 1.5, 4)) {
      const h = y - (q / run) * drop + 2.7;
      b.box(q - 0.08, q + 0.08, h - 0.08, h - 0.03, -0.6, 0.6, 'yxXzZ');
    }
    t.floor([[0, y, -w], [run, y - drop, -w], [run, y - drop, w], [0, y, w]].map((p) => local(...p)));
    for (const k of [-1, 1]) {
      // Walls that go down with the stairs, in short pieces.
      const n = Math.max(1, Math.ceil(run / 2));
      for (let i = 0; i < n; i++) {
        const q0 = (run * i) / n, q1 = (run * (i + 1)) / n;
        const a = local(q0, 0, k * w), c = local(q1, 0, k * w);
        t.wall(a[0], a[2], c[0], c[2], y - (q1 / run) * drop - 2.4, y - (q0 / run) * drop + 1.1);
      }
    }
    const o = w + 0.35;
    t.floor([[-0.2, y + ROOF, -o], [-0.2, y + ROOF, o], [run + 0.3, y - drop + ROOF, o], [run + 0.3, y - drop + ROOF, -o]].map((r) => local(...r)));
    // Too low to walk under near the bottom.
    const near = Math.min(run, LOW * RUN);
    const a = local(run - near, 0, -w), c = local(run - near, 0, w);
    t.wall(a[0], a[2], c[0], c[2], y - drop - 1, y - drop + near / RUN - 0.4);
    b.move = frame;
  }
  // The sign on the street. Where each platform has a hall of its own, another one below it says which trains leave there.
  const i = Math.min(3, s.exits.indexOf(e)), only = s.passage?.plan.split && s.edges.find((q) => q.platform === (out < 0 ? 0 : 1)), more = only ? 0.47 : 0;
  const p = (a, h, c) => frame(...local(a, h, c));
  const g = y - drop, low = (drop > 0.4 ? g : y) + SIGN, left = local(run + 0.36, 0, -w - 0.35), right = local(run + 0.36, 0, w + 0.35);
  t.lintel(left[0], left[2], right[0], right[2], low); // the camera passes below it, and below the edge of the roof behind it
  t.wall(left[0], left[2], right[0], right[2], low, low + more + 0.57);
  const over = (h, part) => signs.add([p(run + 0.36, h, w + 0.2), p(run + 0.36, h, -w - 0.2), p(run + 0.36, h + 0.46, -w - 0.2), p(run + 0.36, h + 0.46, w + 0.2)], part);
  over(low + more, PART.front);
  if (only) over(low, PART[`dir${only.stops[0].d}`]);
  b.move = turn;
  // Where the street is level with the hall there are no walls nor roof of stairs beside the name board: a bar behind it and a post
  // at each end carry it.
  if (drop <= 0.4) {
    b.use(0x2b2f33, KIND.steel, { night: 0.5 }).box(run + 0.22, run + 0.34, low - 0.03, low + more + 0.5, -w - 0.36, w + 0.36);
    for (const k of [-1, 1]) {
      b.box(run + 0.22, run + 0.34, g - 0.3, low - 0.03, k * (w + 0.24), k * (w + 0.36), 'xXzZ');
      const a = local(run + 0.22, 0, k * (w + 0.3)), c = local(run + 0.34, 0, k * (w + 0.3));
      t.wall(a[0], a[2], c[0], c[2], g - 0.3, low);
    }
  }
  b.use(C.frame, KIND.steel, { night: 0.5 }).box(run + 0.5, run + 0.62, g - 0.3, g + 3.2, w + 0.6, w + 0.72);
  b.move = frame;
  for (const [x, k] of [[run + 0.64, 1], [run + 0.48, -1]]) signs.add([p(x, g + 2.6, w + 0.66 + k * 0.56), p(x, g + 2.6, w + 0.66 - k * 0.56), p(x, g + 3.16, w + 0.66 - k * 0.56), p(x, g + 3.16, w + 0.66 + k * 0.56)], PART[`exit${i}`]);
}

// ---------- underground platforms ----------

function* underRooms(t) {
  const { s, b, g, st } = t;
  const { L } = s;
  const lit = 0.84;
  t.lit = lit;
  b.always = t.own.always = 0.6;
  s.lifts = [];
  const { end } = L;
  const bare = s.style === 'KT'; // the airport trains have no platform doors
  // thick: how far its wall stands out. whole: the station draws the whole room itself, here it only gets what people stand on and bump into.
  // behind: it also sets the wall behind the platform. tunnel: how much light is in the tunnel behind the glass, if it is darker than usual
  const look = roomOf(s) ?? {}, thick = look.thick ?? 0, { screens = {}, column = {}, whole = false } = look;
  const paint = look.wall ?? [0x7f9aa8, 0xb08a4a, 0x8a5a68, 0x5f8a72, 0x6d6fa3, 0xa8653f][st.id % 6];
  const levels = st.stacked ? [0, 1] : [0];
  for (const lv of levels) {
    const p = L.platforms[st.stacked ? lv : 0];
    const dy = (st.stacked ? st.ys[lv] : st.y) - st.y;
    const F = FLOOR + dy, R = F + ROOM;
    const island = p.edges[0] >= 0 && p.edges[1] >= 0;
    // Where a hall lies above, the escalators lead up through the ceiling.
    const well = s.passage?.stations[1] ? { u0: 8.4, u1: 17.5, w: 1.1 } : null;
    const us = [...new Set([...range(-end, end, 6), ...(well ? [-well.u1, -well.u0, well.u0, well.u1] : [])])].sort((q, r) => q - r);
    const track = (e) => (e ? L.right : L.left);
    if (whole) {
      const rim = [...us.map((u) => [u, p.a(u)]), ...[...us].reverse().map((u) => [u, p.b(u)])];
      for (const q of pieces([rim, ...(look.openings?.[lv] ?? [])])) t.floor(q.map(([u, v]) => [u, F, v]));
    }
    for (let k = 1; k < us.length; k++) {
      if (k % 2 === 0) yield;
      const u0 = us[k - 1], u1 = us[k];
      for (const [e, f] of [[0, p.a], [1, p.b]]) {
        const out = e ? 0.05 : -0.05;
        if (p.edges[e] < 0) { if (!look.behind) t.wall(u0, f(u0) - out, u1, f(u1) - out, F - 0.5, R); }
        // Up to there the rule of the platform edge holds people back, behind it the wall.
        else if (!bare && Math.max(Math.abs(u0), Math.abs(u1)) > L.long + 0.5) t.wall(u0, f(u0) - 2 * out, u1, f(u1) - 2 * out, F - 0.4, F + 2.6);
      }
      if (whole) continue;
      const quad = (f0, f1, h, up = true) => {
        const q = [[u0, h, f0(u0)], [u0, h, f1(u0)], [u1, h, f1(u1)], [u1, h, f0(u1)]];
        b.face(up ? q : q.reverse());
      };
      const A = p.edges[0] >= 0 ? 0.9 : 0, B = p.edges[1] >= 0 ? 0.9 : 0;
      b.use(look.floor ?? 0xb3aea4, KIND.tile, { lit });
      quad((u) => p.a(u) + A, (u) => p.b(u) - B, F);
      t.floor([[u0, F, p.a(u0)], [u0, F, p.b(u0)], [u1, F, p.b(u1)], [u1, F, p.a(u1)]]);
      b.use(C.yellow, KIND.bumps, { lit });
      if (A) quad((u) => p.a(u) + 0.45, (u) => p.a(u) + 0.9, F);
      if (B) quad((u) => p.b(u) - 0.9, (u) => p.b(u) - 0.45, F);
      b.use(0x77736c, KIND.tile, { lit });
      if (A) quad(p.a, (u) => p.a(u) + 0.45, F);
      if (B) quad((u) => p.b(u) - 0.45, p.b, F);
      // Ceiling: a white middle with dark sides
      if (look.ceiling) b.use(look.ceiling, KIND.louver, { lit: 0.5 });
      else b.use(0xe4e4df, KIND.panel, { lit: 0.78 });
      const w = (u) => p.b(u) - p.a(u);
      const mid = Math.abs(u0 + u1) / 2;
      if (well && mid > well.u0 && mid < well.u1) {
        quad((u) => p.a(u) + w(u) * 0.16, () => -well.w, R, false);
        quad(() => well.w, (u) => p.b(u) - w(u) * 0.16, R, false);
      } else quad((u) => p.a(u) + w(u) * 0.16, (u) => p.b(u) - w(u) * 0.16, R, false);
      if (look.edge) b.use(look.edge, KIND.panel, { lit: 0.78 });
      else b.use(0x555a5f, KIND.louver, { lit: 0.5 });
      quad(p.a, (u) => p.a(u) + w(u) * 0.16, look.edge ? R : R - 0.25, false);
      quad((u) => p.b(u) - w(u) * 0.16, p.b, look.edge ? R : R - 0.25, false);
      b.use(C.lamp, 0, { glow: 0.95 });
      for (const f of island ? [0.3, 0.7] : [0.5]) {
        const z = p.a(u0) + w(u0) * f;
        b.box(u0 + 0.4, u1 - 0.4, R - 0.06, R - 0.01, z - 0.07, z + 0.07, 'yxXzZ');
      }
      for (const [e, f] of [[0, p.a], [1, p.b]]) {
        const k1 = e ? 1 : -1;
        if (p.edges[e] < 0) {
          // The wall behind the platform
          b.use(paint, KIND.panel, { lit });
          const q = [[u0, F, f(u0)], [u1, F, f(u1)], [u1, R, f(u1)], [u0, R, f(u0)]];
          b.face(k1 < 0 ? q : q.reverse());
          continue;
        }
        // Screens with doors, a header above them, and the lit tunnel wall behind.
        const doors = s.edges.find((q) => q.platform === (st.stacked ? lv : 0) && q.track === p.edges[e])?.doors ?? [];
        if (bare) {
          if (Math.abs((u0 + u1) / 2) > L.long) railing(t, [u0, F, f(u0) - k1 * 0.1], [u1, F, f(u1) - k1 * 0.1], { night: 0.8 });
          continue;
        }
        if (Math.abs((u0 + u1) / 2) < L.long + 2) screen(t, u0, u1, f, doors, k1, 2.25, F, screens);
        else {
          b.use(screens.frame ?? 0xb9c1c6, KIND.steel, { lit });
          const q = [[u0, F, f(u0)], [u1, F, f(u1)], [u1, F + 2.3, f(u1)], [u0, F + 2.3, f(u0)]];
          b.face(k1 < 0 ? q : q.slice().reverse());
        }
        b.use(screens.header ?? 0x2b3036, KIND.paint, { lit });
        const h = [[u0, F + 2.25, f(u0) - k1 * 0.18], [u1, F + 2.25, f(u1) - k1 * 0.18], [u1, R, f(u1) - k1 * 0.18], [u0, R, f(u0) - k1 * 0.18]];
        b.face(k1 < 0 ? h : h.slice().reverse());
        b.use(screens.strip ?? s.color, KIND.paint, { lit });
        const c = h.map(([x, y, z], i) => [x, i < 2 ? F + 2.3 : F + 2.42, z - k1 * 0.006]);
        b.face(k1 < 0 ? c : c.reverse());
      }
    }
    // The space for the trains, up to where the round tubes begin.
    const dim = look.tunnel ?? 0.3, far = tubesAt(st);
    b.always = Math.min(0.6, look.tunnel ?? 0.6);
    for (const e of [0, 1]) {
      yield;
      if (p.edges[e] < 0) continue;
      const lane = track(p.edges[0] >= 0 && p.edges[1] >= 0 ? e : p.edges[e]);
      const k1 = e ? 1 : -1;
      const long = range(-far, far, 6), z = (u, d) => L.at(lane, u) + d, wall = 2.35 * k1, near = -(st.width / 2 + 0.12) * k1; // from the track to the wall behind it, and to the one below the platform
      for (let k = 1; k < long.length; k++) {
        const [u0, u1] = [long[k - 1], long[k]];
        b.use(0x6f7376, KIND.concrete, { lit: dim });
        b.face([[u0, dy - 0.4, z(u0, wall)], [u1, dy - 0.4, z(u1, wall)], [u1, R, z(u1, wall)], [u0, R, z(u0, wall)]]);
        b.face([[u0, R - 0.1, z(u0, wall)], [u1, R - 0.1, z(u1, wall)], [u1, R - 0.1, z(u1, near)], [u0, R - 0.1, z(u0, near)]]);
        b.face([[u0, dy - 0.4, z(u0, near)], [u1, dy - 0.4, z(u1, near)], [u1, F, z(u1, near)], [u0, F, z(u0, near)]]);
        if (!whole && Math.abs((u0 + u1) / 2) < L.long && k % 2) {
          const u = (u0 + u1) / 2;
          sign(t, t.ads, poster(k + st.id), [u, F + 0.35, z(u, wall - k1 * 0.05)], 1.0, 1.95, k1 > 0 ? 'z' : 'Z');
        }
      }
      b.use(0x6f7376, KIND.concrete, { lit: dim });
      // A room that ends before the tunnel begins: from its end wall on there is a wall beside the track.
      if (end < far) for (const [u0, u1] of [[-far, -end], [end, far]]) b.face([[u0, dy - 0.4, z(u0, near)], [u1, dy - 0.4, z(u1, near)], [u1, R, z(u1, near)], [u0, R, z(u0, near)]]);
      // The wall round the opening of the tube, and beside it what closes the rest of the tube for those who come along it.
      const [v0, v1] = [near, wall].sort((p, q) => p - q);
      for (const k of [-1, 1]) {
        const u = far * k, on = (piece, more) => b.face(piece.map(([v, y]) => [u + more * k, dy + y, z(u, v)]));
        for (const piece of wallRound(v0, v1, DECK - 0.05, R - dy)) on(piece, 0);
        for (const [p, q] of [[-SHELL, v0], [v1, SHELL]]) on([[p, DECK - 0.1], [q, DECK - 0.1], [q, TOP + 0.2], [p, TOP + 0.2]], 0.03); // not where the end wall of the platform stands
      }
    }
    b.always = 0.6;
    // End walls
    b.use(paint, KIND.panel, { lit });
    for (const e of [-end, end]) {
      t.wall(e * 0.997, p.a(e) - 1, e * 0.997, p.b(e) + 1, F - 0.5, R);
      if (whole) continue;
      const q = [[e, F, p.a(e)], [e, F, p.b(e)], [e, R, p.b(e)], [e, R, p.a(e)]];
      b.face(q);
      sign(t, t.signs, PART.name, [e * 0.996, F + 2.2, (p.a(e) + p.b(e)) / 2], Math.min(4, p.b(e) - p.a(e) - 0.6), 0.6, e < 0 ? 'X' : 'x');
    }
    // Columns, benches, boards
    const m = (u) => (p.a(u) + p.b(u)) / 2;
    let n = st.id;
    const spots = whole ? [] : range(-end + 5, end - 5, 9).filter((u) => Math.abs(Math.abs(u) - 13) >= 7.5); // not beside the escalators
    for (const u of spots) {
      yield;
      if (island) {
        if (column) pillar(t, column, u, m(u), F, R);
        if (!well || Math.abs(Math.abs(u + 2.2) - well.u1) > 4) bench(t, u + 2.2, F, m(u), 'z', 1.9);
      } else {
        const back = p.edges[0] < 0 ? p.a(u) : p.b(u), k = p.edges[0] < 0 ? 1 : -1;
        if (n % 2) sign(t, t.signs, PART.name, [u, F + 1.5, back + k * (0.03 + thick)], 3.6, 0.52, k > 0 ? 'Z' : 'z');
        else sign(t, t.ads, poster(n), [u, F + 0.8, back + k * (0.03 + thick)], 1.0, 1.95, k > 0 ? 'Z' : 'z');
        bench(t, u + 3, F, back + k * 0.5);
      }
      n++;
    }
    for (const [e, f] of [[0, p.a], [1, p.b]]) {
      yield;
      if (whole || p.edges[e] < 0) continue;
      const edge = s.edges.find((q) => q.platform === (st.stacked ? lv : 0) && q.track === p.edges[e]);
      const d = edge?.stops[0]?.d ?? 0, k = e ? -1 : 1;
      // On every second piece of the wall over the doors a board. The pieces are flat, also where the platform is curved.
      if (!bare) {
        const flat = us.slice(1).map((u1, i) => [us[i], u1]).filter(([u0, u1]) => u1 - u0 > 4.5 && Math.abs(u0 + u1) / 2 < L.long - 3);
        for (const [i, [u0, u1]] of flat.entries()) if (i % 2 === 0) sign(t, t.signs, i % 4 ? PART.name : PART[`dir${d}`], [(u0 + u1) / 2, F + 2.62, (f(u0) + f(u1)) / 2 + k * 0.2], 4.0, 0.5, k > 0 ? 'Z' : 'z', (f(u1) - f(u0)) / (u1 - u0));
      }
      else for (const u of [-30, -12, 12, 30]) hanging(t, u % 4 ? PART.name : PART[`dir${d}`], [u, F + 2.5, f(u) + k * 1.4], 2.7, 0.34, 'z', t.signs, { over: () => R });
      for (const u of [-24, 0, 24]) if (Math.abs(u) < L.long - 3) hanging(t, d ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5], [u, F + 2.55, f(u) + k * 1.6], 1.8, 0.45, 'x', t.led, { over: () => R });
    }
    if (look.build) yield* look.build({ ...t, signs: t.boards, part: s.own.part }, { p, F, R, end, level: lv, columns: island && column ? spots : [] });
    // Escalators up to the street
    if (!whole) for (const k of [-1, 1]) {
      yield;
      // Straight below the openings of the hall above, also where the platform is curved.
      const z = well ? 0 : island ? m(k * 13) : p.edges[0] < 0 ? p.a(0) + 1.15 : p.b(0) - 1.15;
      const w = 1.05, x0 = k * 17.5, x1 = k * 8.4;
      const up = (Math.abs(x0) - Math.abs(x1)) / RUN;
      const [xa, xb, ya, yb] = k > 0 ? [x1, x0, F + up, F] : [x0, x1, F, F + up];
      escalator(t, xa, xb, ya, yb, z - w, z - 0.06);
      escalator(t, xa, xb, ya, yb, z + 0.06, z + w);
      t.floor([[xa, ya, z - w], [xa, ya, z + w], [xb, yb, z + w], [xb, yb, z - w]]);
      side(t, x0, x1, F, F + up, z); // whoever comes along the middle gets to their own side, see LANE
      // Below them it is closed, or one looks down between the two.
      b.use(0x2b2e31, KIND.steel, { lit: 0.4 }).face([[xa, ya - 0.05, z - w - 0.04], [xa, ya - 0.05, z + w + 0.04], [xb, yb - 0.05, z + w + 0.04], [xb, yb - 0.05, z - w - 0.04]]);
      // The shaft: closed sides, and light from above.
      b.use(0xe7e4dc, KIND.panel, { lit: 0.75 });
      for (const q of [z - w - 0.04, z + w + 0.04]) {
        b.box(xa, xb, F, F + 0.01, q - 0.05, q + 0.05, '');
        const f = [[xa, F, q], [xb, F, q], [xb, k > 0 ? F + 0.9 : R + 0.02, q], [xa, k > 0 ? R + 0.02 : F + 0.9, q]];
        b.face(f);
        t.wall(xa, q, xb, q, F - 0.4, Math.max(R + 2, F + up + 1)); // also at the head
        b.use(0xe7e4dc, KIND.panel, { lit: 0.85 });
      }
      b.box(Math.min(x1, x1 + k * 0.05), Math.max(x1, x1 + k * 0.05), F, R, z - w, z + w, 'xX');
      t.wall(x1, z - w, x1, z + w, F - 0.4, F + 2.6);
      if (!well) b.use(C.lamp, 0, { glow: 0.8 }).face([[x1 + k * 0.06, R - 1.4, z - w], [x1 + k * 0.06, R - 1.4, z + w], [x1 + k * 0.06, R - 0.02, z + w], [x1 + k * 0.06, R - 0.02, z - w]]);
      s.lifts.push({ x: x0, z, k, y: F, platform: st.stacked ? lv : 0 });
      const f = [0, 1, 2, 3].slice(0, Math.max(1, Math.min(2, s.exits.length)));
      if (!well && !s.own?.file.hall) f.forEach((i) => hanging(t, PART[`exit${i}`], [x0 + k * 0.4, F + 2.5, z + (i - (f.length - 1) / 2) * 1.15], 1.06, 0.53, 'x', t.signs, { over: () => R }));
    }
  }
  // What leads up from the platforms where a station draws all itself: escalators, stairs, the hall. It has the usual surfaces.
  if (look.above) yield* look.above({ ...t, signs: t.boards, part: s.own.part });
  void g;
}

// A column in the middle of an island platform: round and white with a ring in the colour of the line, or as its station has it.
function pillar(t, { wide, deep = wide, color = 0xe7e4dc, foot }, u, v, F, R) {
  const { b, s, lit } = t;
  b.use(color, KIND.panel, { lit });
  if (!wide) {
    b.tube([u, F, v], [u, R, v], 0.42, 0.42, 18, false);
    b.use(s.color, KIND.paint, { lit }).tube([u, F + 2.1, v], [u, F + 2.5, v], 0.43, 0.43, 18, false);
  } else {
    b.box(u - wide / 2, u + wide / 2, F, R, v - deep / 2, v + deep / 2, 'xXzZ');
    if (foot) b.use(foot, KIND.paint, { lit }).box(u - wide / 2 - 0.01, u + wide / 2 + 0.01, F, F + 0.2, v - deep / 2 - 0.01, v + deep / 2 + 0.01, 'xXYzZ');
  }
  const ring = wide ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [(p * wide) / 2, (q * deep) / 2]) : Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * 0.42, Math.sin(k * Math.PI / 4) * 0.42]);
  ring.forEach(([p, q], k) => {
    const [p2, q2] = ring[(k + 1) % ring.length];
    t.wall(u + p, v + q, u + p2, v + q2, F, R);
  });
}

// The doors that a station has of its own, see `leaf` in src/stations/README.md.
function leafOf(draw, plain) {
  const b = new Build(), g = new Build(), moves = (k) => (b.more = g.more = [k * 0.94, 0, 0, 0]);
  draw({ b, g, plain, moves, stays: () => moves(0) });
  return { solid: geometryOf(b), glass: geometryOf(g) };
}

function leafShape(high, color = 0x3a4046) {
  const b = new Build(), g = new Build();
  for (const k of [-1, 1]) {
    b.more = g.more = [k * 0.94, 0, 0, 0];
    const x0 = k < 0 ? -0.97 : 0.01, x1 = k < 0 ? -0.01 : 0.97;
    b.use(color, KIND.steel, { night: 0.6, lit: high > 2 ? 0.6 : 0 });
    b.box(x0, x0 + 0.05, 0.02, high, -0.02, 0.02).box(x1 - 0.05, x1, 0.02, high, -0.02, 0.02);
    b.box(x0, x1, high - 0.07, high, -0.02, 0.02).box(x0, x1, 0.02, 0.14, -0.02, 0.02);
    g.use(C.glass, KIND.glass, { glow: 0.04, lit: high > 2 ? 0.6 : 0 }).face([[x0 + 0.05, 0.14, 0], [x1 - 0.05, 0.14, 0], [x1 - 0.05, high - 0.07, 0], [x0 + 0.05, high - 0.07, 0]]);
  }
  return { solid: geometryOf(b), glass: geometryOf(g) };
}
