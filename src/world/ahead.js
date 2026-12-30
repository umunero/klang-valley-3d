// Sends what is hidden just now to the graphics chip: the rooms below the ground while somebody is in the street, and the streets while they are down
// there. One thing goes over with every picture. Without this all of it goes over with the first picture that shows it, up to 38 MB, and the city stands
// still for a moment. Mostly the screen is dark then, but not where one walks down the stairs of a station and is there. Nothing waits for it: what was
// not sent in time comes with the picture that shows it, as everywhere else.

import * as THREE from 'three';

const AGAIN = 60; // pictures until it looks once more for what is new
const NONE = new THREE.BufferGeometry(), NOTHING = [];

export class Ahead {
  // world: the group whose children are shown and hidden as a whole.
  constructor(renderer, world) {
    Object.assign(this, { renderer, world });
    this.sent = new WeakSet(); // shapes
    this.list = []; // things that still have to go
    this.wait = 0;
    this.thing = null; // the last one that went
    this.map = null; // and the last picture: one that does not get there is not tried for ever
    // It draws the shape of another thing, but nothing of it: that sends the lists of the shape.
    const porter = (this.porter = new THREE.Mesh(NONE));
    let start = 0, count = Infinity;
    porter.frustumCulled = porter.matrixAutoUpdate = porter.visible = false;
    porter.onBeforeRender = (renderer, scene, camera, { drawRange }) => {
      start = drawRange.start;
      count = drawRange.count;
      drawRange.start = drawRange.count = 0;
    };
    porter.onAfterRender = (renderer, scene, camera, { drawRange }) => {
      drawRange.start = start;
      drawRange.count = count;
      porter.visible = false;
    };
    world.add(porter);
  }

  // Once per picture, where one could soon see what is hidden now. unseen: groups that are there, but were not in the last picture.
  next(unseen = NOTHING) {
    const { list, porter } = this;
    if (porter.visible && porter.geometry === this.thing.geometry && this.there(this.thing)) return; // there was no picture since then
    porter.visible = false;
    if (!list.length) {
      if (this.wait-- > 0) return;
      this.wait = AGAIN;
      const { children } = this.world;
      for (let i = 0; i < children.length; i++) if (!children[i].visible || unseen.includes(children[i])) for (const thing of children[i].children) this.find(thing);
    }
    while (list.length) {
      const thing = list[list.length - 1];
      if (this.there(thing)) {
        if (this.paint(thing.material)) return;
        if (!this.sent.has(thing.geometry) && this.ready(thing)) {
          this.sent.add(thing.geometry);
          this.thing = list.pop();
          porter.geometry = thing.geometry;
          porter.material = thing.material;
          porter.visible = true;
          return;
        }
      }
      list.pop();
    }
  }

  // Nobody is near such a place any more.
  clear() {
    this.list.length = this.wait = 0;
    this.thing = this.map = null;
    this.porter.visible = false;
    this.porter.geometry = NONE;
  }

  find(o) {
    if (!o.visible) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !this.sent.has(o.geometry)) this.list.push(o);
    for (const child of o.children) this.find(child);
  }

  // Is it still a part of the world? Its lists may be thrown away already.
  there(o) {
    while (o && o !== this.world) o = o.parent;
    return !!o;
  }

  // Is it drawn at all, and is there a program for that? Without one it would have to wait for it, and the page with it.
  ready({ geometry: { groups }, material }) {
    if (!Array.isArray(material)) return this.made(material);
    for (const m of material) if (!this.made(m)) return false;
    return groups.length > 0;
  }

  made(material) {
    return material.visible && !!this.renderer.properties.get(material).currentProgram;
  }

  // Sends the picture on a surface. false: there is none, or the chip has it.
  paint(material) {
    if (Array.isArray(material)) {
      for (const m of material) if (this.paint(m)) return true;
      return false;
    }
    const { map } = material, { renderer } = this;
    if (!map?.version || !map.image || map === this.map || renderer.properties.get(map).__version === map.version) return false;
    this.map = map;
    renderer.initTexture(map);
    return true;
  }
}
