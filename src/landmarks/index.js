// Famous buildings modelled by hand: a simple version for far away, a detailed one close by.
// Every file here with the name of a building is one landmark, see README.md. models.js builds them.

import * as THREE from 'three';
import { LANDMARKS } from '../../shared/landmarks.js';
import { meshOf } from '../world/built.js';
import { CAST } from '../world/citylight.js';
import { famousOf } from '../world/detail.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import Maker from './worker.js?worker';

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
      l.material = richMaterial(`model-${l.id}`, { color: s.color, top: s.top });
      l.material.userData.later = true; // its program is made when somebody comes near, see update()
      l.solid = this.world.solids.add(l.x, l.z, s.r, s.walls, s.floors);
    }));
    this.ready = true;
  }

  // Asks for one building at a time. Until it is there, the old version stays. dots: see famousOf().
  update(x, z, dots) {
    if (!this.ready || this.busy) return;
    const { quality } = this.world;
    let next = null, close = Infinity;
    for (const l of this.list) {
      const d = Math.hypot(l.x - x, l.z - z) - l.r;
      l.want = famousOf(quality, l, d, l.shown, dots);
      if (l.want !== l.shown && d < close) [next, close] = [l, d];
    }
    if (!next) return;
    if (!next.want) return void this.show(next, null, null);
    const { want } = next;
    this.busy = true;
    Promise.all([this.make(next, want), this.prepare?.(next.material)]).then(([data]) => {
      this.busy = false;
      this.show(next, want, data);
    });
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
