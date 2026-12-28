// Loads the city around the player: full detail nearby, simpler further away, and beyond that
// only the land, the tallest towers and haze.

import * as THREE from 'three';
import { REGIONS, TILE, WORLD, inWorld, tileKey } from '../../shared/geo.js';
import { Chores } from '../core/chores.js';
import { handheld } from '../core/settings.js';
import { resting } from '../core/settle.js';
import { dataUrl } from '../load.js';
import { surround } from './built.js';
import { exactBitmapOf, paintsBehind } from './canvas.js';
import { CAST } from './citylight.js';
import { detailOf, hazeEnd } from './detail.js';
import { BLOCK, EVERY } from './distance.js';
import { Greenery } from './greenery.js';
import { Here } from './here.js';
import { farGroundMaterial, groundMaterial } from './materials.js';
import { Lamps } from './lamps.js';
import { LampLight, shared } from './shade.js';
import { fixed } from './shortway.js';
import { Solids } from './solids.js';
import { squares } from './squares.js';
import Builder from './worker.js?worker';

const COLS = (WORLD.x1 - WORLD.x0) / TILE, ROWS = (WORLD.z1 - WORLD.z0) / TILE;

// The points of the land that are used, see distance.js: all of them, or further away only every second or
// fourth. to: metres up to the block.
const GRIDS = [[1, 1000], [2, 6000], [4, Infinity]].map(([every, to]) => {
  const n = BLOCK / EVERY, index = [];
  for (let j = every; j <= n; j += every) {
    for (let i = every; i <= n; i += every) {
      const k = j * (n + 1) + i, above = k - every * (n + 1);
      index.push(above - every, k - every, above, k, above, k - every);
    }
  }
  return { to, index: new THREE.Uint16BufferAttribute(index, 1) };
});

// How many tiles are built at the same time. Every helper needs memory of its own.
function helpers() {
  const { hardwareConcurrency: cores = 4, deviceMemory: memory } = navigator;
  return Math.max(1, Math.min(memory <= 2 ? 1 : handheld() ? 2 : 4, cores - 2));
}

// A picture of all the land, for what is far away.
export const loadLand = () => fetch(dataUrl('far.webp')).then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`HTTP ${res.status}`)))).then(exactBitmapOf).catch((err) => {
  console.warn('far ground', err.message);
  return null;
});

export class World {
  // given: what was made or asked for before: the materials of buildings and roads, and the pieces.
  // leaves: the picture from leaves.js.
  constructor(scene, terrain, heights, quality, renderer, given, leaves) {
    this.scene = scene;
    this.renderer = renderer;
    this.terrain = terrain;
    this.quality = quality;
    this.chores = new Chores(); // everything that takes long and can be done bit by bit
    this.tiles = new Map(); // key -> what is on screen now
    this.pending = new Map(); // key -> detail being built, until it is on screen
    this.failed = new Map();
    this.partial = new Set(); // tiles that were made before all their neighbours were here
    this.ready = []; // finished tiles waiting for their turn
    this.jobs = new Map();
    this.nextId = 1;
    this.near = []; // tiles with full detail
    this.distant = []; // blocks of land and towers all the way to the horizon
    this.lookAt = { x: Infinity, z: Infinity, next: 0 }; // where and when the wanted tiles were last worked out
    const blank = this.blank = new THREE.DataTexture(Uint8Array.of(120, 134, 92, 255), 1, 1);
    blank.colorSpace = THREE.SRGBColorSpace;
    this.grounds = Array.from({ length: 4 }, () => groundMaterial(blank)); // materials for tiles, used again and again
    this.avoid = new Map(); // places where no tree may grow, by tile
    this.holes = new Map(); // openings in the ground for stairs from the street, by tile
    this.cuts = new Map(); // the same for ways on foot and stairs inside a house
    this.bare = new Map(); // openings only in the streets
    this.underground = false; // the player is below the ground
    this.showDeep = false; // tunnels are visible
    this.group = resting(new THREE.Group());
    scene.add(this.group);
    this.surface = resting(new THREE.Group()); // everything that is hidden while underground
    this.group.add(this.surface);

    Object.assign(this, given);
    this.lamps = new Lamps(this.surface, quality);
    this.lampLight = new LampLight();
    this.greenery = new Greenery(this.surface, renderer, quality, leaves);
    this.solids = new Solids(this);
    this.asked = null; // a way on foot somebody is waiting for
    this.lanes = []; // the same for the lanes of the cars in the jams
    this.mask = new THREE.DataTexture(new Uint8Array(COLS * ROWS), COLS, ROWS, THREE.RedFormat);
    this.mask.needsUpdate = true;

    const grid = this.grid = { x0: terrain.x0, z0: terrain.z0, step: terrain.step, cols: terrain.cols, rows: terrain.rows };
    this.workers = Array.from({ length: paintsBehind() ? helpers() : 1 }, () => {
      let w;
      try {
        if (paintsBehind()) w = new Builder();
      } catch (err) {
        console.warn('map helper', err);
      }
      if (!w) return this.employ(new Here(this.chores, terrain));
      w.postMessage({ start: true, grid, heights });
      // If the helper breaks down, the page does its work.
      w.onerror = (e) => {
        console.error('map helper', e.message);
        w.terminate();
        w.onerror = null;
        const here = this.employ(new Here(this.chores, terrain));
        this.workers[this.workers.indexOf(w)] = here;
        if (!w.busy) return;
        Object.assign(here, { busy: w.busy, job: w.job });
        if (w.job.packed || w.job.packs) here.postMessage(w.job);
      };
      return this.employ(w);
    });
  }

  employ(w) {
    w.onmessage = ({ data }) => this.receive(w, data);
    w.busy = null;
    return w;
  }

  // Marks a strip where no tree may grow, in every map tile it touches.
  keepClear(ax, az, bx, bz, width) {
    const { avoid } = this;
    const pad = width / 2;
    for (let tx = Math.floor((Math.min(ax, bx) - pad) / 1000); tx <= Math.floor((Math.max(ax, bx) + pad) / 1000); tx++) {
      for (let tz = Math.floor((Math.min(az, bz) - pad) / 1000); tz <= Math.floor((Math.max(az, bz) + pad) / 1000); tz++) {
        const key = `${tx}_${tz}`;
        if (!avoid.has(key)) avoid.set(key, []);
        avoid.get(key).push(ax - tx * 1000, az - tz * 1000, bx - tx * 1000, bz - tz * 1000, width);
      }
    }
  }

  // picture: what loadLand gives.
  paintLand(picture) {
    const area = new THREE.Vector4(WORLD.x0, WORLD.z0, WORLD.x1 - WORLD.x0, WORLD.z1 - WORLD.z0);
    const image = picture ? new THREE.Texture(picture) : new THREE.DataTexture(Uint8Array.of(120, 134, 92, 255), 1, 1);
    if (picture) {
      image.colorSpace = THREE.SRGBColorSpace;
      image.flipY = false;
      image.anisotropy = 4;
    }
    image.needsUpdate = true;
    this.renderer.initTexture(image);
    picture?.close?.(); // the graphics chip has it now
    this.land = farGroundMaterial(image, this.mask, area);
  }

  // land, towers: see distance.js.
  addDistance({ land, towers }) {
    for (const { x, z, pos, dir, uv } of land) {
      const lists = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(dir, 3), uv: new THREE.BufferAttribute(uv, 2) };
      const grids = GRIDS.map(({ index }) => {
        const g = fixed(new THREE.BufferGeometry());
        for (const k in lists) g.setAttribute(k, lists[k]);
        g.setIndex(index);
        return g;
      });
      const mesh = new THREE.Mesh(grids[0], this.land);
      this.surface.add(mesh);
      this.finished(mesh);
      this.distant.push({ mesh, grids, x, z });
    }
    this.towers = [];
    for (const { ox, oz, at, ...data } of towers) {
      const mesh = new THREE.Mesh(surround(this.buildingGeometry(data)), this.buildings);
      mesh.position.set(ox, 0, oz);
      this.surface.add(mesh);
      this.finished(mesh);
      this.distant.push({ mesh, x: ox + BLOCK / 2, z: oz + BLOCK / 2 });
      this.towers.push({ mesh, all: data.idx, at, shown: at.length });
    }
    this.towersOf = new Map(); // tile -> blocks with towers on it
    for (const t of this.towers) {
      for (const [key] of t.at) {
        if (!this.towersOf.has(key)) this.towersOf.set(key, new Set());
        this.towersOf.get(key).add(t);
      }
    }
    this.updateTowers(this.towers);
  }

  updateTowers(list) {
    for (const t of list ?? []) {
      const index = t.mesh.geometry.index;
      let n = 0, sum = 0;
      for (const [key, from, to] of t.at) {
        if (this.tiles.has(key)) continue;
        sum += from + 1;
        n += to - from;
      }
      if (sum === t.sum) continue;
      t.sum = sum;
      const a = index.array;
      let k = 0;
      for (const [key, from, to] of t.at) {
        if (this.tiles.has(key)) continue;
        a.set(t.all.subarray(from, to), k);
        k += to - from;
      }
      index.needsUpdate = true;
      t.mesh.geometry.setDrawRange(0, n);
    }
  }

  buildingGeometry(m) {
    const g = fixed(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.dir, 4, true));
    g.setAttribute('aUv', new THREE.BufferAttribute(m.a, 2));
    const b = new THREE.InterleavedBuffer(m.b, 8);
    g.setAttribute('aCol', new THREE.InterleavedBufferAttribute(b, 4, 0));
    g.setAttribute('aInfo', new THREE.InterleavedBufferAttribute(b, 4, 4));
    g.setIndex(new THREE.BufferAttribute(m.idx.slice(), 1));
    return g;
  }

  // ---------- choosing what to load ----------

  update(x, z) {
    shared.uEye.value.set(x, this.terrain.at(x, z), z);
    this.greenery.update(x, z, this.near, this.changed, this.terrain);
    this.lamps.update(x, z, this.near, this.changed);
    this.lampLight.update(x, z, this.near, this.changed, this.chores);
    this.changed = false;

    // What is needed only changes when the player has moved or a tile has arrived.
    const { lookAt } = this, now = performance.now();
    if (now < lookAt.next && Math.hypot(x - lookAt.x, z - lookAt.z) < 15) return;
    Object.assign(lookAt, { x, z, next: now + 1000 });
    const hidden = hazeEnd(this.quality);
    for (const { mesh, grids, x: bx, z: bz } of this.distant) {
      const away = Math.hypot(Math.max(0, Math.abs(bx - x) - BLOCK / 2), Math.max(0, Math.abs(bz - z) - BLOCK / 2));
      mesh.visible = away < hidden && mesh.geometry.drawRange.count > 0;
      if (grids) mesh.geometry = grids[GRIDS.findIndex((g) => away < g.to)];
    }

    const want = [];
    const reach = Math.ceil((this.quality.far + 200) / TILE);
    const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE);
    const seen = new Set();
    for (let tz = cz - reach; tz <= cz + reach; tz++) {
      for (let tx = cx - reach; tx <= cx + reach; tx++) {
        if (!inWorld(tx, tz)) continue;
        const key = tileKey(tx, tz);
        const has = this.tiles.get(key);
        const detail = detailOf(this.quality, tx, tz, x, z, has?.detail);
        if (detail < 0) continue;
        seen.add(key);
        if ((has?.detail === detail && !(detail === 2 && this.partial.has(key))) || this.pending.get(key) === detail) continue;
        if ((this.failed.get(key) ?? 0) > performance.now()) continue;
        const d = Math.hypot((tx + 0.5) * TILE - x, (tz + 0.5) * TILE - z);
        // Seeing something everywhere comes first, then better versions of what is there.
        want.push({ key, tx, tz, detail, rank: d - (has ? 0 : 900) - detail * 500 });
      }
    }
    for (const [key, t] of this.tiles) if (!seen.has(key)) this.drop(key, t);
    want.sort((a, b) => a.rank - b.rank);
    for (const w of this.workers) {
      if (w.busy || this.ready.length > 3) continue;
      const job = want.shift();
      if (!job) break;
      this.pending.set(job.key, job.detail);
      this.partial.delete(job.key);
      this.send(w, {
        tx: job.tx, tz: job.tz, detail: job.detail, key: job.key,
        paint: this.quality.paint[job.detail], trees: this.quality.trees, plain: this.quality.plain, avoid: this.avoid.has(job.key) ? Float32Array.from(this.avoid.get(job.key)) : null, holes: this.holes.get(job.key), cuts: this.cuts.get(job.key), bare: this.bare.get(job.key),
      }).then((out) => {
        const over = () => this.pending.get(job.key) === job.detail && this.pending.delete(job.key);
        if (out.error) {
          over();
          console.warn('tile', job.key, out.error);
          this.failed.set(job.key, performance.now() + 8000);
        } else {
          const tile = { ...job, out };
          this.ready.push(tile);
          this.chores.add(this.integrate(tile), { rank: job.detail === 2 ? 1 : 2, done: () => {
            this.ready.splice(this.ready.indexOf(tile), 1);
            over();
            lookAt.next = 0;
          } });
        }
      });
    }
    this.waiting = want.length + this.pending.size;
  }

  send(worker, job) {
    const id = this.nextId++;
    worker.busy = id;
    worker.job = { id, ...job };
    return new Promise((done) => {
      this.jobs.set(id, done);
      this.supply(job).then((parts) => {
        const w = this.workers.find((k) => k.busy === id); // another one if the first broke down meanwhile
        w.postMessage(Object.assign(w.job, parts));
      }).catch((err) => {
        const w = this.workers.find((k) => k.busy === id);
        if (w) this.receive(w, { id, error: String(err?.message ?? err) });
      });
    });
  }

  // The packed tiles for a job. The nearest tiles also get their neighbours, because houses and roads reach over
  // the edge. When some of them take longer than a second the tile is made without them, and once more later.
  async supply({ tx, tz, detail, way, tiles }) {
    const pack = ([x, z]) => this.pieces.get(x, z).then((packed) => ({ tx: x, tz: z, packed }), () => null);
    if (way) return { packs: (await Promise.all(tiles.map(pack))).filter(Boolean) };
    const packed = await this.pieces.get(tx, tz);
    if (detail !== 2) return { packed };
    const around = [];
    for (let x = tx - 1; x <= tx + 1; x++) for (let z = tz - 1; z <= tz + 1; z++) if ((x !== tx || z !== tz) && inWorld(x, z)) around.push([x, z]);
    const here = [], every = Promise.all(around.map((at) => pack(at).then((p) => p && here.push(p))));
    await Promise.race([every, new Promise((done) => setTimeout(done, 1000))]);
    const { length } = here;
    every.then(() => here.length > length && this.partial.add(tileKey(tx, tz)));
    return { packed, around: here.slice() };
  }

  // A way on foot along the streets to one of the places in a list, see ways.js. The next free helper
  // looks for it, before any map tile. Only the last question is answered.
  async findWay(from, to) {
    const turn = (this.turn = (this.turn ?? 0) + 1), way = await this.seekWay(from, to, 260, 12);
    if (way?.open !== false || turn !== this.turn) return way;
    // Nothing leads there: perhaps by a detour, around a railway for example.
    const far = await this.seekWay(from, to, 900, 20);
    return far?.open ? far : way;
  }

  // around: how many metres beside the straight line. most: more map tiles than this are too far to walk.
  seekWay(from, to, around, most) {
    const xs = [from, ...to].map((p) => p.x), zs = [from, ...to].map((p) => p.z), tiles = [];
    const x0 = Math.min(...xs) - around, x1 = Math.max(...xs) + around, z0 = Math.min(...zs) - around, z1 = Math.max(...zs) + around;
    for (let x = Math.floor(x0 / TILE); x <= Math.floor(x1 / TILE); x++) {
      for (let z = Math.floor(z0 / TILE); z <= Math.floor(z1 / TILE); z++) if (inWorld(x, z)) tiles.push([x, z]);
    }
    this.asked?.done(null);
    this.asked = null;
    if (tiles.length > most) return Promise.resolve(null);
    return new Promise((done) => {
      const way = { from: { x: from.x, z: from.z, lift: (from.y ?? 0) - this.terrain.at(from.x, from.z) }, to: to.map(({ x, z }) => ({ x, z })), box: { x0, x1, z0, z1 }, walls: this.solids.inStreet(x0, z0, x1, z1) };
      this.asked = { done: (out) => done(out?.way ?? null), job: { way, tiles } };
      this.ask();
    });
  }

  // For the cars in the jams: the lanes of the jammed roads in one tile, see src/roads/pieces.js. ways: which streets these are. It takes a moment only,
  // so it comes before any map tile too. Undefined if it did not work.
  jamPieces(tx, tz, ways) {
    return new Promise((done) => {
      this.lanes.push({ done: (out) => done(out.jams), job: { jam: ways, tx, tz } });
      this.ask();
    });
  }

  ask() {
    const { asked, lanes } = this, w = (asked || lanes.length) && this.workers.find((k) => !k.busy);
    if (!w) return;
    this.asked = null;
    const { job, done } = asked ?? lanes.shift();
    this.send(w, job).then(done);
  }

  // For the map screen: a picture of one tile.
  async mapImage(tx, tz, size, paper = false) {
    const w = this.workers.find((k) => !k.busy);
    if (!w) return null;
    const out = await this.send(w, { map: true, tx, tz, size, paper });
    return out.image ?? null;
  }

  receive(worker, out) {
    worker.busy = worker.job = null;
    this.ask();
    this.lookAt.next = 0;
    const done = this.jobs.get(out.id);
    this.jobs.delete(out.id);
    done?.(out);
  }

  // Puts a finished tile on screen. One thing after the other goes to the graphics chip, each with
  // a picture of its own, and only when all is there it takes the place of the old version.
  *integrate({ key, tx, tz, detail, out }) {
    const ox = tx * TILE, oz = tz * TILE;
    const group = new THREE.Group();
    group.position.set(ox, 0, oz);
    const near = detail === 2;
    const shadows = this.quality.shadows && near;
    const waits = [];
    const send = (mesh) => {
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      const { geometry: g } = mesh;
      waits.push([mesh, mesh.frustumCulled, g.drawRange.start, g.drawRange.count]);
      g.setDrawRange(0, 0); // drawn, but with nothing in it: that sends it over
      mesh.frustumCulled = false;
    };

    const map = new THREE.Texture(out.image);
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = near ? 8 : 4;
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.needsUpdate = true;
    this.renderer.initTexture(map);
    yield 'frame';
    this.surface.add(group);
    const g = fixed(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(out.ground.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(out.ground.dir, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(out.ground.uv, 2));
    g.setIndex(new THREE.BufferAttribute(out.ground.idx, 1));
    g.boundingSphere = ball(out.ground.ball);
    const ground = this.grounds.pop() ?? groundMaterial(map);
    ground.map = map;
    const land = new THREE.Mesh(g, ground);
    land.receiveShadow = shadows;
    send(land);

    if (out.buildings) {
      yield 'frame';
      const mesh = squares(this.buildingGeometry(out.buildings), out.buildings.lists[0], this.buildings, ox, oz);
      mesh.castShadow = mesh.receiveShadow = shadows;
      mesh.layers.enable(CAST);
      send(mesh);
    }
    if (out.roads) {
      yield 'frame';
      const r = out.roads;
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.BufferAttribute(r.pos, 3));
      rg.setAttribute('normal', new THREE.BufferAttribute(r.dir, 4, true));
      rg.setAttribute('aRoad', new THREE.BufferAttribute(r.a, 4));
      rg.setIndex(new THREE.BufferAttribute(r.idx, 1));
      r.lists.forEach((list, i) => {
        const mesh = squares(rg, list, this.roads, ox, oz);
        mesh.receiveShadow = shadows;
        // Only what stands up throws shadows, flat streets do not.
        if (!i && r.high) {
          mesh.castShadow = shadows;
          mesh.layers.enable(CAST);
        }
        send(mesh);
      });
    }
    yield 'frame';
    const trees = this.greenery.tile(out.trees);
    if (trees) send(trees);
    yield 'frame';

    for (const [mesh, culled, start, count] of waits) {
      mesh.geometry.setDrawRange(start, count);
      mesh.frustumCulled = culled;
      mesh.userData.start?.();
    }
    this.finished(group);
    const old = this.tiles.get(key);
    if (old) this.dispose(old);
    this.tiles.set(key, {
      key, tx, tz, ox, oz, detail, group, map, image: out.map ?? null, trees: out.trees, lawn: out.lawn, walls: out.walls, shores: out.shores, lifts: out.lifts, pavements: out.pavements,
      graph: out.graph, walks: out.walks, lamps: out.lamps, shine: out.buildings?.shine, names: out.names, places: out.places,
    });
    this.mask.image.data[(tz * TILE - WORLD.z0) / TILE * COLS + (tx * TILE - WORLD.x0) / TILE] = 255;
    this.mask.needsUpdate = true;
    if (!old) this.updateTowers(this.towersOf.get(key));
    if (near || old?.detail === 2) this.changed = true;
    this.near = this.nearTiles();
    this.light?.add(tx, tz, out.high);
    this.onTile?.(this.tiles.get(key));
  }

  // For things that never move again: nobody has to look at them for every picture, see settle.js.
  finished(group) {
    group.updateMatrixWorld(true);
    group.settled = true;
  }

  drop(key, t) {
    this.dispose(t);
    this.tiles.delete(key);
    this.near = this.nearTiles();
    this.mask.image.data[(t.tz * TILE - WORLD.z0) / TILE * COLS + (t.tx * TILE - WORLD.x0) / TILE] = 0;
    this.mask.needsUpdate = true;
    this.updateTowers(this.towersOf.get(key));
  }

  dispose(t) {
    this.surface.remove(t.group);
    t.group.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o.material.map !== t.map) return;
      o.material.map = this.blank;
      this.grounds.push(o.material);
    });
    t.map.image?.close?.();
    t.map.dispose();
    t.image?.close?.();
  }

  nearTiles() {
    const out = [];
    for (const t of this.tiles.values()) if (t.detail === 2) out.push(t);
    return out;
  }

  tileAt(x, z) {
    const t = this.tiles.get(tileKey(Math.floor(x / TILE), Math.floor(z / TILE)));
    return t?.detail === 2 ? t : null;
  }
}

export const inRegions = (x, z) => REGIONS.some((r) => x >= r.tx0 * TILE && x < (r.tx1 + 1) * TILE && z >= r.tz0 * TILE && z < (r.tz1 + 1) * TILE);

const ball = (b, i = 0) => new THREE.Sphere(new THREE.Vector3(b[i * 4], b[i * 4 + 1], b[i * 4 + 2]), b[i * 4 + 3]);
