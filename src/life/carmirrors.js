// The pictures in the mirrors of a car that somebody looks at from near by. Each is drawn as the eye sees it that stands just as far behind the glass as the real one stands before it: the car and all around it once more, through a hole as big as the glass.
// So the doors, the ground, the trees and the seats in it are the real ones, and they move when one moves.
//
//   const mirrors = new CarMirrors(picture, car);   picture: a Picture. car: a MovingCar with joints.mirrors, see glassOf() in sagamirrors.js
//   mirrors.draw(scene, camera);   before picture.draw(scene, camera)
//
// It draws only the glasses that the eye can see, with as many dots as they have in the picture, and no shadows of its own: they are those of the picture before. So there has to be one.

import * as THREE from 'three';
import { fixed } from '../world/shortway.js';

// All pictures lie in one: those of the doors side by side, that of the cabin, which is wide and low, above them. Where each begins, and its size
const CELLS = [[0, 0, 512, 336], [512, 0, 512, 336], [0, 336, 1024, 288]], WIDE = 1024, HIGH = 624;
const LEAST = 9; // dots: a glass that is narrower in the picture gets none, and the shader makes up something for it
const FINER = 1.4; // so many dots for each that is seen
const AHEAD = 0.72; // metres in front of the middle of the car: nothing of it that lies further ahead can be seen in a mirror
const CLOSE = 0.0015; // metres: how far from its glass a mirror begins to show things

const EMPTY = new THREE.DataTexture(new Uint8Array(4), 1, 1); // while the pictures are drawn nobody may read them
EMPTY.needsUpdate = true;

// The eye that stands behind a glass and looks out through it, as through a hole in a wall
export class Behind extends THREE.PerspectiveCamera {
  constructor() {
    super();
    this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false;
    this.spot = new THREE.Vector3();
    this.hole = [-1, 1, 1, -1]; // where its edges are at the distance near: left, right, top, bottom
  }

  // eye: the real one. at, out, up, right: the middle of the glass and its directions. box: how far it reaches from there. bent: as in glassOf()
  stand(eye, { at, out, up, right, box: [l, r, b, t], bent }, far) {
    const { spot } = this;
    spot.copy(eye).sub(at);
    // In a glass that is bent outwards things look smaller, as if the eye stood closer to it
    const k = 1 / (1 + (bent ? (2 * spot.length()) / bent : 0));
    spot.addScaledVector(out, -2 * spot.dot(out)).multiplyScalar(k);
    const d = -spot.dot(out), near = d + CLOSE, s = near / d, u = -spot.dot(right), v = -spot.dot(up);
    this.matrixWorld.makeBasis(right, up, out).setPosition(spot.add(at));
    for (let i = 8; i < 11; i++) this.matrixWorld.elements[i] *= -1; // a camera looks along its own -z
    this.matrixWorldInverse.copy(this.matrixWorld).invert();
    this.hole[0] = (u + l) * s;
    this.hole[1] = (u + r) * s;
    this.hole[2] = (v + t) * s;
    this.hole[3] = (v + b) * s;
    this.near = near;
    this.far = far;
    this.updateProjectionMatrix();
  }

  updateProjectionMatrix() { // three.js also calls this one, when it finds out how the graphics chip counts the depth
    if (!this.hole) return;
    const [l, r, t, b] = this.hole;
    this.projectionMatrix.makePerspective(l, r, t, b, this.near, this.far, this.coordinateSystem, this.reversedDepth);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}

export class CarMirrors {
  constructor(picture, car) {
    this.picture = picture;
    this.car = car;
    const { uniforms, joints: { mirrors } } = car, body = car.body.geometry, { index, attributes: { position } } = body;
    const own = (g) => ({ at: new THREE.Vector3(...g.at), out: new THREE.Vector3(...g.out), up: new THREE.Vector3(...g.up), right: new THREE.Vector3(...g.right) });
    this.glasses = mirrors.map((g) => ({ ...g, ...own(g), now: { ...g, ...own(g) } })); // now: where it is just now, with doors that open and a car that drives
    this.target = new THREE.WebGLRenderTarget(WIDE, HIGH, { ...picture.kind, samples: picture.samples });
    this.target.scissorTest = true;
    uniforms.uMirrorGain.value = picture.boost;
    this.glasses.forEach(({ at, right, up, box: [l, r, b, t] }, i) => {
      // How far a place on the glass is from its left and from its lower edge, 0 to 1
      uniforms.uGlass.value[i * 2].set(right.x, right.y, right.z, -at.dot(right) - l).divideScalar(r - l);
      uniforms.uGlass.value[i * 2 + 1].set(up.x, up.y, up.z, -at.dot(up) - b).divideScalar(t - b);
    });
    // The car without its front: two fifths of its triangles less
    const some = [], x = (k) => position.getX(index.array[k]);
    for (let k = 0; k < index.count; k += 3) if (Math.min(x(k), x(k + 1), x(k + 2)) < AHEAD) some.push(index.array[k], index.array[k + 1], index.array[k + 2]);
    const rest = fixed(new THREE.BufferGeometry());
    for (const [name, list] of Object.entries(body.attributes)) rest.setAttribute(name, list);
    rest.setIndex(new THREE.BufferAttribute(new index.array.constructor(some), 1));
    rest.boundingSphere = body.boundingSphere;
    this.rest = new THREE.Mesh(rest, car.body.material);
    this.rest.receiveShadow = car.body.receiveShadow;
    this.rest.visible = false;
    car.group.add(this.rest);
    this.view = new Behind();
    this.eye = new THREE.Vector3();
    this.spot = new THREE.Vector3();
    this.moved = new THREE.Matrix4();
    this.cells = this.glasses.map(() => new THREE.Vector4());
  }

  draw(scene, camera) {
    const { picture: { renderer, h: high }, car, target, glasses, cells, rest, view, eye, spot, moved } = this, { uMirrors, uMirrorAt } = car.uniforms;
    const { autoUpdate } = renderer.shadowMap, tall = Math.tan((camera.fov * Math.PI) / 360);
    let begun = false;
    for (let i = 0; i < cells.length; i++) uMirrorAt.value[i].copy(cells[i].set(0, 0, 0, 0)); // a mirror that is seen in another one shows what the shader makes up
    camera.updateMatrixWorld();
    car.group.updateMatrixWorld();
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (let i = 0; i < glasses.length; i++) {
      const g = glasses[i], { at, out, up, right } = g.now, [x, y, w, h] = CELLS[i], a = car.apart, wide = g.box[1] - g.box[0];
      if (a[g.part * 4 + 3] === 0) continue; // taken apart, and not shown
      at.copy(g.at).applyMatrix4(moved.fromArray(car.bones, g.bone * 16));
      at.x += a[g.part * 4];
      at.y += a[g.part * 4 + 1];
      at.z += a[g.part * 4 + 2];
      at.applyMatrix4(car.group.matrixWorld);
      moved.premultiply(car.group.matrixWorld);
      out.copy(g.out).transformDirection(moved);
      up.copy(g.up).transformDirection(moved);
      right.copy(g.right).transformDirection(moved);
      // Is it to be seen, and how big?
      const before = spot.copy(eye).sub(at).dot(out), away = spot.length();
      if (before < 0.02) continue;
      spot.copy(at).applyMatrix4(camera.matrixWorldInverse);
      const deep = -spot.z, dots = ((wide * high) / (2 * tall * deep)) * Math.min(1, (before / away) * 1.5);
      if (deep < 0.05 || dots < LEAST || Math.abs(spot.y) > deep * tall + wide || Math.abs(spot.x) > deep * tall * camera.aspect + wide) continue;
      view.stand(eye, g.now, camera.far);
      if (!begun) {
        begun = true;
        uMirrors.value = EMPTY;
        car.body.visible = false;
        rest.visible = true;
        renderer.shadowMap.autoUpdate = false;
      }
      const share = Math.min(1, Math.max(0.06, (dots * FINER) / w)), cw = Math.ceil(w * share), ch = Math.ceil(h * share);
      target.viewport.set(x, y, cw, ch);
      target.scissor.set(x, y, cw, ch);
      renderer.setRenderTarget(target);
      renderer.render(scene, view);
      cells[i].set((x + 0.5) / WIDE, (y + 0.5) / HIGH, (cw - 1) / WIDE, (ch - 1) / HIGH);
    }
    if (!begun) return;
    for (let i = 0; i < cells.length; i++) uMirrorAt.value[i].copy(cells[i]);
    uMirrors.value = target.texture;
    car.body.visible = true;
    rest.visible = false;
    renderer.shadowMap.autoUpdate = autoUpdate;
    renderer.setRenderTarget(null);
  }

  dispose() {
    this.car.uniforms.uMirrors.value = EMPTY;
    for (const at of this.car.uniforms.uMirrorAt.value) at.set(0, 0, 0, 0);
    this.target.dispose();
    this.rest.geometry.dispose();
    this.rest.removeFromParent();
  }
}
