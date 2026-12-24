// Prepares every kind of surface while the city is loading. Otherwise each would be prepared at the
// moment its first thing comes into view, and the picture would stand still for that long.

import * as THREE from 'three';
import { kinds } from './shade.js';

// Gives back what has to be in the scene for the first picture and can be removed after it.
export async function warmUp({ renderer, scene, camera, picture }) {
  const all = new Set(kinds.values());
  kinds.clear();
  scene.traverse((o) => {
    if (o.isMesh) all.add(o.material);
    if (o.customDepthMaterial) all.add(o.customDepthMaterial);
  });
  // A triangle without any size: nothing to see, but the graphics chip has done it once.
  const dot = new THREE.BufferGeometry();
  dot.setAttribute('position', new THREE.Float32BufferAttribute(new Array(9).fill(0), 3));
  dot.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const plain = new THREE.MeshBasicMaterial();
  const group = new THREE.Group();
  for (const material of all) {
    const shadow = material.isMeshDepthMaterial;
    const m = new THREE.Mesh(dot, shadow ? plain : material);
    if (shadow) m.customDepthMaterial = material;
    m.castShadow = renderer.shadowMap.enabled;
    m.frustumCulled = false;
    group.add(m);
  }
  group.position.copy(camera.position);
  scene.add(group);
  renderer.setRenderTarget(picture.scene);
  const scenery = renderer.compileAsync(group, camera, scene);
  renderer.setRenderTarget(null);
  await Promise.all([scenery, picture.warm(renderer)]);
  return group;
}
