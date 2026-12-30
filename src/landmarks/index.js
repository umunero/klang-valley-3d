// Famous buildings modelled by hand: a simple version for far away, a detailed one close by.
// Every file here with the name of a building is one landmark, see README.md. models.js builds them.

import * as THREE from 'three';
import { LANDMARKS } from '../../shared/landmarks.js';
import { meshOf } from '../world/built.js';
import { CAST } from '../world/citylight.js';
import { famousOf } from '../world/detail.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import Maker from './worker.js?worker';

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

// What needs neither the ground nor the network: the surface, and the helper that builds the models. Its code is half a megabyte, so it sets
// out long before it is needed.
export function landmarkTools() {
  const tools = { glass: glassMaterial('model'), maker: null };
  try {
    const maker = (tools.maker = new Maker());
    maker.onerror = (e) => {
      console.error('landmarks', e.message);
      tools.maker = null; // before it had anything to do
    };
  } catch (err) {
    console.warn('landmarks', err);
  }
  return tools;
}

export class Landmarks {
  // tools: see landmarkTools().
  constructor(world, tools = landmarkTools()) {
    this.world = world;
    this.glass = tools.glass;
    this.list = LANDMARKS.map((l) => {
      const y = l.y ?? world.terrain.at(l.x, l.z);
      for (const [ax, az, bx, bz, width] of l.bare ?? []) world.keepClear(ax, az, bx, bz, width);
      return { ...l, y, shown: null, want: null };
    });
    this.waits = new Map(); // what was asked for: name -> { job, done }
    this.employ(tools.maker);
    this.loaded = this.load();
  }

  employ(maker) {
    const { world } = this;
    if (!maker) return void this.stay();
    this.ask = (job) => maker.postMessage(job);
    maker.postMessage({ grid: world.grid, heights: world.terrain.h });
    maker.onmessage = ({ data }) => this.answer(data);
    maker.onerror = (e) => {
      console.error('landmarks', e.message);
      maker.terminate();
      maker.onerror = null;
      this.stay();
    };
  }

  // Without a background helper the page builds the models itself.
  stay() {
    const { grid, terrain } = this.world;
    const models = import('./models.js').then(({ Models }) => new Models(grid, terrain.h));
    this.ask = (job) => void models.then((m) => this.answer({ id: job.id, detail: job.detail, ...m.make(job) }));
    for (const { job } of this.waits.values()) this.ask(job);
  }

  make(l, detail) {
    const job = { id: l.id, detail, x: l.x, y: l.y, z: l.z };
    return new Promise((done) => {
      this.waits.set(`${l.id} ${detail}`, { job, done });
      this.ask(job);
    });
  }

  answer(data) {
    const key = `${data.id} ${data.detail}`, wait = this.waits.get(key);
    this.waits.delete(key);
    wait?.done(data);
  }

  // First of all what people bump into, and the look of each building.
  async load() {
    await Promise.all(this.list.map(async (l) => {
      const s = await this.make(l, 'solids');
      l.material = richMaterial(`model-${l.id}`, { surfaces: s.surfaces, color: s.color, top: s.top });
      l.material.userData.later = true; // its program is made when somebody comes near, see update()
      l.solid = this.world.solids.add(l.x, l.z, s.r, s.walls, s.floors);
    }));
    this.ready = true;
  }

  // Asks for one building at a time. Until it is there, the old version stays. dots: see famousOf(), soon: see come(). Is something still missing?
  update(x, z, dots, soon) {
    if (!this.ready || this.busy) return true;
    const { quality } = this.world;
    let next = null, close = Infinity;
    for (const l of this.list) {
      const d = Math.hypot(l.x - x, l.z - z) - l.r;
      l.want = famousOf(quality, l, d, l.shown, dots);
      if (l.want !== l.shown && d < close) [next, close] = [l, d];
    }
    if (!next) return false;
    const { want } = next;
    if (want) {
      this.busy = true;
      Promise.all([this.make(next, want), this.prepare?.(next.material, soon)]).then(([data]) => {
        this.busy = false;
        this.show(next, want, data);
      });
    } else this.show(next, null, null);
    return true;
  }

  // Brings all that one sees from the place of the player, and not one with every look around. The programs are asked for side by side, that of the closest
  // building first. soon: before all other programs. Resolves when all is there, or after so many ms.
  async come({ player, dots }, most, soon = false) {
    const until = performance.now() + most, away = (l) => Math.hypot(l.x - player.x, l.z - player.z) - l.r;
    const wanted = this.list.filter((l) => l.material && !l.shown && famousOf(this.world.quality, l, away(l), null, dots)).sort((a, b) => away(a) - away(b));
    if (soon) wanted.reverse(); // the last one that is asked for is the first one then
    for (const l of wanted) this.prepare?.(l.material, soon);
    while (this.update(player.x, player.z, dots, soon) && performance.now() < until) await pause(20);
  }

  // The buildings that somebody at this place has in front of them.
  around(x, z) {
    return this.list.filter((l) => Math.hypot(l.x - x, l.z - z) - l.r < 500);
  }

  show(l, detail, data) {
    const old = l.group;
    l.shown = detail;
    l.group = data && this.group(l, detail, data);
    if (l.group) {
      this.world.surface.add(l.group);
      this.world.finished(l.group);
    }
    if (this.world.light) this.world.light.stale = true;
    if (l.underfoot) this.world.solids.remove(l.underfoot);
    l.underfoot = data?.raised.length || data?.steps.length ? this.world.solids.add(l.x, l.z, l.r, [], [], [], [], [], data.raised, data.steps) : null;
    if (!old) return;
    this.world.surface.remove(old);
    old.traverse((o) => o.geometry?.dispose());
  }

  group(l, detail, { solid, glass }) {
    const group = new THREE.Group();
    group.position.set(l.x, l.y, l.z);
    const add = (data, material) => {
      const m = meshOf(data, material);
      m.matrixAutoUpdate = false;
      group.add(m);
      return m;
    };
    if (solid) {
      const body = add(solid, l.material);
      body.layers.enable(CAST);
      body.castShadow = body.receiveShadow = detail === 'near';
    }
    if (glass) add(glass, this.glass).renderOrder = 6;
    return group;
  }
}
