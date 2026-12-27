// Turns what a Build has collected into something three.js can draw.

import * as THREE from 'three';
import { fixed } from './shortway.js';

// built: a Build, or the lists it gave.
export function geometryOf(built) {
  const { pos, dir, paint, info, uv, more, idx, groups = [] } = built.data ? built.data() : built;
  const g = fixed(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(dir, 4, true));
  g.setAttribute('aPaint', new THREE.BufferAttribute(paint, 4, true));
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
  if (more) g.setAttribute('aMore', new THREE.BufferAttribute(more, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  groups.reduce((from, count, i) => (g.addGroup(from, count, i), from + count), 0); // see divide() in build.js
  return g;
}

export const meshOf = (built, material) => new THREE.Mesh(surround(geometryOf(built)), material);

// The same in pieces, for work in the background.
export function* meshing(built, material) {
  const lists = yield* built.lists();
  yield;
  return meshOf(lists, material);
}

// Puts the ball around a shape that says whether it can be seen. The same one as computeBoundingSphere() of three.js
// finds, in a tenth of the time: that one held up a picture on weak phones.
export function surround(g) {
  const { array: p } = g.attributes.position;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  if (!p.length) x0 = y0 = z0 = x1 = y1 = z1 = 0;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2;
  let far = 0;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] - mx, y = p[i + 1] - my, z = p[i + 2] - mz, d = x * x + y * y + z * z;
    if (d > far) far = d;
  }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(mx, my, mz), Math.sqrt(far));
  return g;
}
