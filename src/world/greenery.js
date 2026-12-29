// Trees and grass: detailed ones near the player, flat pictures of the same trees further away.

import * as THREE from 'three';
import { plantMaterials } from './materials.js';
import { LEAFY, PALM } from './plants.js';
import { shared } from './shade.js';
import { highest } from './solids.js';
import { fixed } from './shortway.js';
import { TREES, fillLeaves, leafTexture, paintTrees, treePictures, tuft } from './treeshapes.js';

// Which kind of tree stands somewhere, from its size and random number. The far trees use the same rule.
export const kindOf = (type, size, random) => (type === PALM ? (random < 0.5 ? 3 : 4) : size > 0.95 ? (random < 0.42 ? 0 : 1) : random < 0.3 ? 2 : 1);

const TUFTS = 30, GAP = 0.8; // grass blades: reach and distance in metres

export class Greenery {
  // quality.leaves: metres up to which trees are drawn with all their leaves. Until paint() they are empty.
  constructor(scene, renderer, quality) {
    const { trees, shadows, samples } = quality;
    this.renderer = renderer;
    this.quality = quality;
    this.map = leafTexture();
    this.pictures = treePictures();
    const shapes = this.shapes = TREES.map((t) => t.make());
    this.materials = plantMaterials(this.map, this.pictures.texture, { soft: samples > 0 });
    const room = trees >= 1 ? 420 : 260;
    const make = (g, n, material, shade) => {
      const rows = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 6), 6);
      rows.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(rows, 4, 0));
      g.setAttribute('aTurn', new THREE.InterleavedBufferAttribute(rows, 2, 4));
      const mesh = new THREE.Mesh(fixed(g), material);
      if (shade) {
        mesh.customDepthMaterial = this.materials.shadow;
        mesh.castShadow = shadows;
      }
      mesh.receiveShadow = shadows;
      mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.visible = false;
      if (shade) {
        const first = new THREE.Mesh(g, this.materials.first);
        first.frustumCulled = first.matrixAutoUpdate = false;
        first.renderOrder = -3;
        mesh.renderOrder = 1;
        mesh.add(first);
      }
      scene.add(mesh);
      return { mesh, rows, n, k: 0 };
    };
    this.near = shapes.map((g) => make(g, room, this.materials.near, true));
    const side = Math.ceil((TUFTS * 2) / GAP) + 1;
    this.tufts = trees >= 0.8 ? make(tuft(), side * side, this.materials.grass, false) : null;
    // One upright picture that turns to the camera.
    const q = (this.flat = new THREE.InstancedBufferGeometry());
    q.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    q.setIndex([0, 1, 2, 0, 2, 3]);
    this.last = this.lastGrass = null;
    this.known = 0; // the version of the solids when the grass was placed
    this.paved = []; // what has laid ground there
  }

  // leaves: the picture from leaves.js, in all sizes. Resolves when the trees have it, near and far.
  paint(leaves) {
    fillLeaves(this.map, leaves);
    return paintTrees(this.renderer, this.pictures, this.shapes, this.map);
  }

  // Far trees of one tile: one list for all of them. The turn of palms is 10 too much, to know them.
  tile(lists) {
    if (!lists?.some((l) => l.length)) return null;
    const rows = new Float32Array(lists[LEAFY].length + lists[PALM].length), palms = lists[LEAFY].length;
    rows.set(lists[LEAFY]);
    rows.set(lists[PALM], palms);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < rows.length; i += 6) {
      if (i >= palms) rows[i + 4] += 10;
      lo = Math.min(lo, rows[i + 1]);
      hi = Math.max(hi, rows[i + 1]);
    }
    const g = fixed(new THREE.InstancedBufferGeometry());
    g.index = this.flat.index;
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, this.flat.attributes[k]);
    const b = new THREE.InstancedInterleavedBuffer(rows, 6);
    g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(b, 4, 0));
    g.setAttribute('aTurn', new THREE.InterleavedBufferAttribute(b, 2, 4));
    g.instanceCount = rows.length / 6;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(500, (lo + hi) / 2, 500), 724 + (hi - lo) / 2);
    return new THREE.Mesh(g, this.materials.far);
  }

  // Collects the trees near a place from the loaded tiles.
  update(x, z, tiles, force, terrain, solids) {
    if (this.tufts && (force || !this.lastGrass || this.known !== solids.version || Math.hypot(this.lastGrass[0] - x, this.lastGrass[1] - z) > 2.5)) this.grass(x, z, tiles, terrain, solids);
    if (!force && this.last && Math.hypot(this.last[0] - x, this.last[1] - z) < 6) return;
    this.last = [x, z];
    const { leaves } = this.quality, reach = leaves + 6;
    shared.uLeaves.value = leaves - 1;
    for (const m of this.near) m.k = 0;
    for (const type of [LEAFY, PALM]) {
      for (const t of tiles) {
        const list = t.trees?.[type];
        if (!list) continue;
        const lx = x - t.ox, lz = z - t.oz;
        if (lx < -reach || lz < -reach || lx > 1000 + reach || lz > 1000 + reach) continue;
        for (let i = 0; i < list.length; i += 6) {
          const dx = list[i] - lx, dz = list[i + 2] - lz;
          if (dx * dx + dz * dz > (leaves + 4) * (leaves + 4)) continue;
          const m = this.near[kindOf(type, list[i + 3], list[i + 5])];
          if (m.k >= m.n) continue;
          const a = m.rows.array, k = m.k++ * 6;
          a[k] = dx;
          a[k + 1] = list[i + 1];
          a[k + 2] = dz;
          a[k + 3] = list[i + 3];
          a[k + 4] = list[i + 4];
          a[k + 5] = list[i + 5];
        }
      }
    }
    for (const m of this.near) this.show(m, x, z);
  }

  show({ mesh, rows, k }, x, z) {
    mesh.position.set(x, 0, z);
    mesh.updateMatrix();
    mesh.geometry.instanceCount = k;
    mesh.visible = k > 0;
    rows.clearUpdateRanges();
    rows.addUpdateRange(0, k * 6);
    rows.needsUpdate = true;
  }

  // Grass blades on every lawn around the player, but not through the paving that a street or a landmark has laid there.
  grass(x, z, tiles, terrain, solids) {
    this.lastGrass = [x, z];
    this.known = solids.version;
    const paved = solids.laid(x, z, TUFTS, this.paved);
    const m = this.tufts, a = m.rows.array;
    m.k = 0;
    const i0 = Math.floor((x - TUFTS) / GAP), i1 = Math.ceil((x + TUFTS) / GAP), j0 = Math.floor((z - TUFTS) / GAP), j1 = Math.ceil((z + TUFTS) / GAP);
    let t = null;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h = (h ^ (h >>> 16)) >>> 0;
        const px = (i + (h & 255) / 255) * GAP, pz = (j + ((h >> 8) & 255) / 255) * GAP;
        const dx = px - x, dz = pz - z;
        if (dx * dx + dz * dz > TUFTS * TUFTS || m.k >= m.n) continue;
        if (!t || px < t.ox || pz < t.oz || px >= t.ox + 1000 || pz >= t.oz + 1000) t = tiles.find((q) => q.lawn && px >= q.ox && pz >= q.oz && px < q.ox + 1000 && pz < q.oz + 1000);
        if (!t) continue;
        const lawn = t.lawn[Math.floor((pz - t.oz) / 2) * 500 + Math.floor((px - t.ox) / 2)];
        const r = ((h >> 16) & 255) / 255;
        if (lawn < 90 + r * 60) continue;
        const land = terrain.at(px, pz);
        let free = true;
        for (let n = 0; n < paved.length && free; n++) free = highest(paved[n], 'raised', px, pz, Infinity) < land;
        if (!free) continue;
        const k = m.k++ * 6;
        a[k] = dx;
        a[k + 1] = land;
        a[k + 2] = dz;
        a[k + 3] = (0.55 + r * 0.6) * Math.min(1, (TUFTS - Math.sqrt(dx * dx + dz * dz)) / 9);
        a[k + 4] = r * 6.28;
        a[k + 5] = ((h >> 24) & 255) / 255;
      }
    }
    this.show(m, x, z);
  }
}
