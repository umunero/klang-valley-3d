// Every kind of surface needs its own program on the graphics chip, and making one can take the browser seconds.
// So they are made in the background while the city is loading, and later before something new is shown. Otherwise
// the picture would stand still at the moment the first thing of a kind comes into view.

import * as THREE from 'three';
import { rest } from '../core/chores.js';
import { kinds } from './shade.js';

// So many side by side. The browser has only a handful of helpers for this and needs them for its own drawing too:
// if all of them are busy, nothing at all moves on the page.
const LANES = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) >> 1));
const ALONE = 31; // drawing layer for the first use of a program
const OTHER = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };

// The same thing with another surface.
function dressed(thing, material) {
  const twin = Object.create(thing);
  twin.material = material;
  return twin;
}

// The surface that a thing has while its shadow is drawn.
function shadeOf(thing) {
  const { material, customDepthMaterial } = thing, depth = customDepthMaterial ?? new THREE.MeshDepthMaterial();
  depth.side = material.shadowSide ?? OTHER[material.side];
  depth.alphaTest = material.alphaToCoverage ? 0.5 : material.alphaTest;
  depth.alphaMap = material.alphaMap;
  depth.map = material.map;
  return dressed(thing, depth);
}

// While shadows are drawn, three.js gives everything other surfaces (getDepthMaterial in WebGLShadowMap.js).
// These need programs too, and they are the same for all things of one material. plain: a thing that stands for
// houses, stations and famous buildings, which come into the scene later.
function shades(scene, plain) {
  const all = new Map([THREE.FrontSide, THREE.DoubleSide].map((side) => [side, dressed(plain, new THREE.MeshDepthMaterial({ side: OTHER[side] }))]));
  scene.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    const own = o.customDepthMaterial ?? o.material;
    if (!all.has(own)) all.set(own, shadeOf(o));
  });
  return [...all.values()];
}

export class Programs {
  constructor({ renderer, scene, camera, picture, light, sky }) {
    Object.assign(this, { renderer, scene, picture, light, sky });
    this.jobs = [];
    this.lanes = 0;
    this.every = 10; // milliseconds between two looks whether a program is ready. Longer while somebody plays, see city.js
    this.used = new Set(); // programs that have been used once
    this.made = new Map(); // material -> resolves when it can be drawn
    this.eye = camera.clone();
    this.eye.layers.set(ALONE);
    // A triangle without any size: nothing to see, but the graphics chip has done it once.
    this.dot = new THREE.BufferGeometry();
    this.dot.setAttribute('position', new THREE.Float32BufferAttribute(new Array(9).fill(0), 3));
    this.dot.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  }

  // Does the page go on while programs are made? If not, all of them have to be ready before the start.
  get behind() {
    return this.renderer.extensions.has('KHR_parallel_shader_compile');
  }

  // Begins with every kind of surface that there is by now. Called again and again while the city is built.
  more() {
    for (const material of kinds.values()) if (!material.userData.later) this.make(material);
    kinds.clear();
  }

  // The rest for the first picture. Resolves when everything can be drawn.
  all() {
    const { renderer, picture, light, sky, scene } = this;
    this.more();
    scene.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) if (!m.isMeshDepthMaterial && !m.userData.later) this.make(m); });
    const waits = [...this.made.values()];
    for (const [pass, target] of [...picture.steps(), ...sky.clouds.steps(), [light.pass, light.open]]) waits.push(this.queue(() => pass.warm(renderer, target)));
    if (light.shadows) {
      const plain = new THREE.Mesh(this.dot);
      waits.push(this.queue(() => this.order(dressed(plain, light.black), light.map)));
      for (const thing of shades(scene, plain)) waits.push(this.shade(thing));
    }
    return Promise.all(waits);
  }

  // Resolves when things of this material can be drawn without a stop. With false, if the graphics chip refuses its program: then they would be black.
  make(material) {
    let wait = this.made.get(material);
    if (!wait) {
      const thing = new THREE.Mesh(this.dot, material);
      thing.frustumCulled = false;
      thing.layers.set(ALONE);
      wait = this.queue(() => this.order(thing, this.picture.scene), () => this.draw(thing)).then(() => this.works(material));
      this.made.set(material, wait);
    }
    return wait;
  }

  // For the shadow of a thing that comes into the scene after the start. Resolves when it can be drawn.
  shadow(thing) {
    return this.light.shadows ? this.shade(shadeOf(thing)) : Promise.resolve();
  }

  shade(thing) {
    const { scene } = this;
    return this.queue(() => this.order(thing, this.light.map, { traverseVisible: (fn) => scene.traverseVisible(fn) })); // shadows know no haze
  }

  works(material) {
    const { renderer } = this, gl = renderer.getContext(), { currentProgram: p } = renderer.properties.get(material);
    return !p || gl.getProgramParameter(p.program, gl.LINK_STATUS);
  }

  // Runs a few jobs side by side and the others after them. Nobody sees a hidden page, so there it is all at once.
  queue(job, then) {
    const wait = new Promise((done) => this.jobs.push(async () => {
      try {
        await job();
        await this.greet();
        then?.();
      } catch (err) {
        console.error(err);
      }
      done();
    }));
    if (this.lanes < LANES || document.hidden) this.run();
    return wait;
  }

  async run() {
    this.lanes++;
    for (let job; (job = this.jobs.shift()); await rest()) await job();
    this.lanes--;
  }

  // Asks the browser for the program of a thing. target: the picture it will be drawn into. where: what is around it.
  async order(thing, target, where = this.scene) {
    const { renderer } = this;
    renderer.setRenderTarget(target);
    const all = renderer.compile({ traverse: (fn) => fn(thing), traverseVisible() {} }, this.eye, where);
    renderer.setRenderTarget(null);
    for (const material of all) {
      const { currentProgram: program } = renderer.properties.get(material); // none if it is no longer needed
      while (program && !program.isReady()) await new Promise((done) => setTimeout(done, this.every));
    }
  }

  // Learns the names of what new programs want to know. Only a broken one is asked for its faults: that takes long.
  async greet() {
    const { renderer, used } = this, { debug } = renderer, gl = renderer.getContext();
    for (const p of [...renderer.info.programs]) {
      if (used.has(p) || !p.isReady()) continue;
      used.add(p);
      debug.checkShaderErrors = !gl.getProgramParameter(p.program, gl.LINK_STATUS);
      p.getUniforms();
      debug.checkShaderErrors = true;
      await rest();
    }
  }

  // The first use of a program: now its driver gets to work as well.
  draw(thing) {
    const { renderer, scene } = this, { shadowMap } = renderer, { autoUpdate, needsUpdate } = shadowMap;
    shadowMap.autoUpdate = shadowMap.needsUpdate = false;
    scene.add(thing);
    renderer.setRenderTarget(this.picture.scene);
    renderer.render(scene, this.eye);
    renderer.setRenderTarget(null);
    scene.remove(thing);
    Object.assign(shadowMap, { autoUpdate, needsUpdate });
    renderer.getContext().flush();
  }
}
