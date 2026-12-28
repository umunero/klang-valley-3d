// Turns what a Build has collected into something three.js can draw.

import * as THREE from 'three';
import { fixed } from './shortway.js';
import { intoSquares } from './sorting.js';
import { squared, watch } from './squares.js';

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

// Only what can be seen of the mesh is drawn, see squares.js.
export const meshOf = (built, material) => watch(new THREE.Mesh(squared(geometryOf(built), built.squares), material));

// The same in pieces, for work in the background. Its triangles are sorted, but not those of glass, where it counts which one is drawn first, and not those
// of a thing with several surfaces.
export function* meshing(built, material) {
  const lists = yield* built.lists();
  yield;
  if (!material.transparent && !lists.groups?.length) lists.squares = yield* intoSquares(lists);
  yield;
  return meshOf(lists, material);
}
