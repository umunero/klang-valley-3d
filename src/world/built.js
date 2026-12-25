// Turns what a Build has collected into something three.js can draw.

import * as THREE from 'three';
import { fixed } from './shortway.js';

// built: a Build, or the lists it gave.
export function geometryOf(built) {
  const { pos, dir, paint, info, uv, more, idx } = built.data ? built.data() : built;
  const g = fixed(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(dir, 4, true));
  g.setAttribute('aPaint', new THREE.BufferAttribute(paint, 4, true));
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
  if (more) g.setAttribute('aMore', new THREE.BufferAttribute(more, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export function meshOf(built, material) {
  const m = new THREE.Mesh(geometryOf(built), material);
  m.geometry.computeBoundingSphere();
  return m;
}
