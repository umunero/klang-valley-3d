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
const MANY = 28; // about so many are needed for the first picture. At the beginning not all are asked for yet
const PATIENCE = 3000; // ms that the first use of a program waits for a good moment, see quiet()
const APART = 750; // ms from one of them to the next for somebody who never stops
const DUSK = 500; // ms after the beginning of a jump the screen is dark for sure, see places.js. So long nobody waits for a good moment
const OTHER = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };

// Resolves after a few pictures. Some drivers do nothing else while they make a program: without this the city would stand still until all are made.
const pictures = () => new Promise((done) => {
  let left = 3;
  const next = () => (--left ? requestAnimationFrame(next) : done());
  requestAnimationFrame(next);
  setTimeout(done, 400); // a hidden page gets no pictures
});

// Those that go through tune() in shade.js have a name there, and a number. The small ones that three.js brings have none.
const nameOf = (material) => /^([\w-]+) \d+$/.exec(material.customProgramCacheKey())?.[1];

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
// houses, stations and famous buildings, which come into the scene later. hidden: only for things with a surface that is not
// drawn yet, see later(), or only for the others.
function shades(scene, plain, hidden) {
  const all = new Map([THREE.FrontSide, THREE.DoubleSide].map((side) => [side, dressed(plain, new THREE.MeshDepthMaterial({ side: OTHER[side] }))]));
  scene.traverse((o) => {
    if (!o.isMesh || !o.castShadow || o.material.visible === hidden) return;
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
    this.calm = false; // somebody plays: some pictures between one program and the next
    this.unseen = null; // would nobody see it if the picture stood still for a moment? See city.js
    this.turn = null; // resolves when nobody waits any more before the next one, see quiet()
    this.dusk = 0; // until then the screen gets dark, because somebody jumps, see hurry()
    this.used = new Set(); // programs that have been used once
    this.uses = []; // the names of the surfaces and when each was used first, see met()
    this.made = new Map(); // material -> resolves when it can be drawn
    this.others = []; // surfaces that wait for the time after the start
    this.warmed = []; // the steps of the picture: resolves when they can be drawn
    this.spare = []; // and those that wait
    this.asked = this.done = 0;
    this.progress = null; // called with the share that is done, until the first picture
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

  // Surfaces that nobody sees right after the start. Until their programs are there, nothing is drawn with them: so neither the start nor
  // any picture has to wait for them. Where programs are not made in the background, all come before the start. What is named last comes first.
  later(...materials) {
    if (!this.behind) return;
    for (const material of materials) {
      material.visible = false;
      material.userData.later = true;
    }
    this.others.unshift(...materials);
  }

  // After the start it is their turn, and that of the steps for another quality.
  finish() {
    return Promise.all([...this.shadows(true), ...this.others.map((material) => this.make(material)), ...this.spare.map((ask) => ask())]);
  }

  // Somebody jumps to another place, where these surfaces may be all around. Meanwhile nobody sees a picture. So all that wait in quiet() come at once, too, also
  // when nothing is missing here. That calm is false does not tell them: it may be true again before they look.
  async hurry() {
    this.dusk = performance.now() + DUSK;
    const missing = this.others.filter((material) => !material.visible);
    if (!missing.length) return;
    this.calm = false;
    const first = ({ surface }) => missing.includes(surface);
    this.jobs = [...this.jobs.filter(first), ...this.jobs.filter((job) => !first(job))]; // before the fronts of the houses
    await Promise.all(missing.map((material) => this.made.get(material)));
    this.calm = true;
  }

  // Begins with every kind of surface that there is by now. Called again and again while the city is built. Those of shadows come in all().
  more() {
    for (const material of kinds.values()) if (!material.userData.later && !material.isMeshDepthMaterial) this.make(material);
    kinds.clear();
  }

  // The surfaces of everything that is in the scene by now.
  seen() {
    this.scene.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) if (!m.isMeshDepthMaterial && !m.userData.later) this.make(m); });
  }

  // The steps that turn the scene into the picture, the clouds and the light of the open sky. They need nothing that has to be loaded, so
  // they begin first of all. The picture may get another size before it is their turn, and with it other targets. Those that only another
  // quality needs come after the start.
  steps() {
    const { renderer, picture, light, sky } = this, list = () => [...picture.steps(), ...sky.clouds.steps(), [light.pass, light.open]];
    const warm = (i) => this.queue(() => {
      const [pass, target] = list()[i];
      return pass.warm(renderer, target);
    });
    list().forEach(([, , now = true], i) => (now || !this.behind ? this.warmed.push(warm(i)) : this.spare.push(() => warm(i))));
  }

  // The rest for the first picture. Resolves when everything can be drawn.
  all() {
    this.more();
    this.seen();
    return Promise.all([...this.made.values(), ...this.warmed, ...this.shadows(false)]);
  }

  // hidden: see shades().
  shadows(hidden) {
    const { light, scene } = this;
    if (!light.shadows) return [];
    const plain = new THREE.Mesh(this.dot), waits = [this.queue(() => this.order(dressed(plain, light.black), light.map))];
    for (const thing of shades(scene, plain, hidden)) waits.push(this.shade(thing));
    return waits;
  }

  // For the shadow of a thing that comes into the scene after the start. Resolves when it can be drawn.
  shadow(thing) {
    return this.light.shadows ? this.shade(shadeOf(thing)) : Promise.resolve();
  }

  shade(thing) {
    const { scene } = this;
    return this.queue(() => this.order(thing, this.light.map, { traverseVisible: (fn) => scene.traverseVisible(fn) })); // shadows know no haze
  }

  // Resolves when things of this material can be drawn without a stop. With false, if the graphics chip refuses its program: then they would be black.
  // soon: before all others, because somebody waits for it. That also counts when it has been asked for already.
  make(material, soon = false) {
    let wait = this.made.get(material);
    const place = wait && soon ? this.jobs.findIndex(({ surface }) => surface === material) : 0;
    if (place > 0) this.jobs.unshift(...this.jobs.splice(place, 1));
    if (!wait) {
      const thing = material.userData.many ? new THREE.InstancedMesh(this.dot, material, 1) : new THREE.Mesh(this.dot, material);
      thing.frustumCulled = false;
      thing.layers.set(ALONE);
      const first = () => {
        if (this.others.includes(material)) material.visible = true;
        this.draw(thing);
      };
      const use = () => (this.calm && nameOf(material) ? this.quiet(first) : first()); // the small ones take no time
      wait = this.queue(() => this.order(thing, this.picture.scene), use, soon, material).then(() => this.works(material));
      this.made.set(material, wait);
    }
    return wait;
  }

  works(material) {
    const { renderer } = this, gl = renderer.getContext(), { currentProgram: p } = renderer.properties.get(material);
    return !p || gl.getProgramParameter(p.program, gl.LINK_STATUS);
  }

  // Runs a few jobs side by side and the others after them. Nobody sees a hidden page, so there it is all at once. surface: see hurry().
  queue(job, then, soon = false, surface = null) {
    this.asked++;
    const wait = new Promise((done) => {
      // Whatever goes wrong with one step, the next one comes: otherwise a surface could stay invisible.
      const go = async (step) => {
        try {
          await step?.();
        } catch (err) {
          console.error(err);
        }
      };
      const work = async () => {
        await go(job);
        await go(() => this.greet());
        const over = go(then).then(() => {
          this.done++;
          this.progress?.(this.done / Math.max(this.asked, MANY));
          done();
        });
        if (!this.calm) await over; // else it may wait for a good moment, and the next program is made meanwhile, see quiet()
      };
      work.surface = surface;
      this.jobs[soon ? 'unshift' : 'push'](work);
    });
    if (this.lanes < LANES || document.hidden) this.run();
    return wait;
  }

  async run() {
    this.lanes++;
    for (let job; (job = this.jobs.shift()); await (this.calm ? pictures() : rest())) await job();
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
      while (program && !program.isReady()) await new Promise((done) => setTimeout(done, this.calm ? 90 : 10));
    }
  }

  // Learns the names of what new programs want to know. Only a broken one is asked for its faults: that takes long.
  async greet() {
    const { renderer, used } = this, { debug } = renderer, gl = renderer.getContext();
    for (const p of [...renderer.info.programs]) {
      if (!p.program || used.has(p) || !p.isReady()) continue; // some are gone again by now, such as the one for the pictures of trees
      used.add(p);
      debug.checkShaderErrors = !gl.getProgramParameter(p.program, gl.LINK_STATUS);
      p.getUniforms();
      debug.checkShaderErrors = true;
      await rest();
    }
  }

  // At the first use of a program its driver gets to work, and the picture stands still: for 0.1 to 0.8 s, with a driver that works slowly for more than 2 s. Who
  // walks around sees that. So it waits for a moment in which nobody does, but not for long. One comes after the other, and meanwhile the next programs are made:
  // where only one can be made at a time, the arrow and the trains would otherwise stand behind all that wait. A jump is a good moment from its beginning on, but only
  // until it is dark. Then unseen() knows it, and who still stands in the line when the light goes on waits again. use: uses it. Resolves after that.
  quiet(use) {
    const since = performance.now(), before = this.turn, turn = (async () => {
      await before;
      const until = Math.max(since + PATIENCE, performance.now() + APART);
      while (this.calm && performance.now() > this.dusk && this.unseen && !this.unseen() && performance.now() < until) await new Promise((done) => setTimeout(done, 60));
      use();
    })();
    this.turn = turn.catch(() => {}).then(() => (this.calm ? pictures() : rest()));
    return turn;
  }

  // The surfaces that the graphics chip met between these two moments, for "Check this device".
  met(from, to) {
    return this.uses.filter(([, at]) => at >= from && at <= to).map(([name]) => name);
  }

  // The first use of a program.
  draw(thing) {
    this.uses.push([nameOf(thing.material) ?? thing.material.type, performance.now()]);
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
