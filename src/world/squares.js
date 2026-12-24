// Shapes of a map tile come sorted into 16 squares, see make.js. This draws them in one go, but only from
// the first square that can be seen to the last one. Squares that follow each other are neighbours, so
// little is drawn in vain.

import * as THREE from 'three';
import { fixed } from './shortway.js';

const all = new THREE.Matrix4(), view = new THREE.Frustum();
let eye = null, turn = -1; // the camera and the picture that this view belongs to

// from: where each square starts in the list of corners, and where the last one ends. balls: x, y, z and
// radius of a ball around each. x, z: where the tile is.
export function squares(shape, { from, balls }, material, x, z) {
  const g = fixed(new THREE.BufferGeometry());
  for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]);
  g.setIndex(shape.index);
  g.boundingSphere = around(from, balls);
  const mesh = new THREE.Mesh(g, material);
  const choose = (renderer, camera) => {
    const now = renderer.info.render.frame;
    if (eye !== camera || turn !== now) {
      eye = camera;
      turn = now;
      view.setFromProjectionMatrix(all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    }
    let first = -1, last = 0;
    for (let i = 0; i < 16; i++) {
      if (from[i] === from[i + 1] || !sees(balls[i * 4] + x, balls[i * 4 + 1], balls[i * 4 + 2] + z, balls[i * 4 + 3])) continue;
      if (first < 0) first = from[i];
      last = from[i + 1];
    }
    g.setDrawRange(Math.max(0, first), Math.max(0, last - first));
  };
  // Call this when the shape may be seen.
  mesh.userData.start = () => {
    mesh.onBeforeRender = (renderer, scene, camera) => choose(renderer, camera);
    mesh.onBeforeShadow = (renderer, object, camera, light) => choose(renderer, light);
  };
  return mesh;
}

function sees(x, y, z, r) {
  for (const { normal: n, constant } of view.planes) if (n.x * x + n.y * y + n.z * z + constant < -r) return false;
  return true;
}

function around(from, balls) {
  const box = new THREE.Box3(), at = new THREE.Vector3();
  for (let i = 0; i < 16; i++) {
    if (from[i] === from[i + 1]) continue;
    const r = balls[i * 4 + 3];
    at.fromArray(balls, i * 4);
    box.expandByPoint(at.addScalar(r)).expandByPoint(at.addScalar(-2 * r));
  }
  return box.getBoundingSphere(new THREE.Sphere());
}
