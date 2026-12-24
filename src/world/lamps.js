// The street lamps around the player. They are all drawn in one go, and only those near enough to be seen.

import * as THREE from 'three';
import { lampMaterial } from './materials.js';
import { Solid } from './props.js';
import { fixed } from './shortway.js';

const MOST = 1200, STEP = 24; // so many lamps at most, looked up again after so many metres

export class Lamps {
  // quality.lamps: metres up to which they are drawn. quality.plain: with as few corners as possible.
  constructor(scene, quality) {
    this.quality = quality;
    const g = lamp(quality.plain), shape = fixed(new THREE.InstancedBufferGeometry());
    for (const k in g.attributes) shape.setAttribute(k, g.attributes[k]);
    shape.setIndex(g.index);
    this.rows = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    this.rows.setUsage(THREE.DynamicDrawUsage);
    shape.setAttribute('aAt', this.rows);
    shape.instanceCount = 0;
    this.mesh = new THREE.Mesh(shape, lampMaterial());
    this.mesh.frustumCulled = false; // they stand all around
    this.mesh.matrixAutoUpdate = this.mesh.visible = false;
    scene.add(this.mesh);
    this.last = null;
  }

  // tiles: with lamps as rows of x, y, z, turn, counted from the corner of the tile.
  update(x, z, tiles, force) {
    if (!force && this.last && Math.hypot(this.last[0] - x, this.last[1] - z) < STEP) return;
    this.last = [x, z];
    const { rows } = this, reach = this.quality.lamps, a = rows.array;
    let k = 0;
    for (const { ox, oz, lamps } of tiles) {
      const lx = x - ox, lz = z - oz;
      if (!lamps || lx < -reach || lz < -reach || lx > 1000 + reach || lz > 1000 + reach) continue;
      for (let i = 0; i < lamps.length && k < MOST * 4; i += 4) {
        const dx = lamps[i] - lx, dz = lamps[i + 2] - lz;
        if (dx * dx + dz * dz > reach * reach) continue;
        a[k++] = dx;
        a[k++] = lamps[i + 1];
        a[k++] = dz;
        a[k++] = lamps[i + 3];
      }
    }
    this.mesh.position.set(x, 0, z);
    this.mesh.updateMatrix();
    this.mesh.geometry.instanceCount = k / 4;
    this.mesh.visible = k > 0;
    rows.clearUpdateRanges();
    rows.addUpdateRange(0, k);
    rows.needsUpdate = true;
  }
}

function lamp(plain) {
  const s = new Solid(), sides = plain ? 3 : 5;
  s.use(0x8f979c).tube([0, 0, 0], [0, 7.6, 0], plain ? 0.09 : 0.085, 0.055, sides, false);
  s.tube([0, 7.5, 0], [1.9, 8.1, 0], 0.045, 0.035, 3, false);
  s.use(0x5b6166).box(1.5, 8.0, -0.13, 2.35, 8.14, 0.13);
  s.use(0xffd9a0, 1).face([[1.6, 7.985, -0.1], [2.28, 7.985, -0.1], [2.28, 7.985, 0.1], [1.6, 7.985, 0.1]], [0, -1, 0]);
  if (!plain) s.use(0x9a9a94).tube([0, 0, 0], [0, 0.35, 0], 0.19, 0.17, 5, false).tube([0, 0.35, 0], [0, 0.42, 0], 0.17, 0.07, 5, false);
  return s.geometry();
}
