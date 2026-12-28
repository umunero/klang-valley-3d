// Draws only what can be seen of a shape whose triangles are sorted into squares, see sorting.js. Around what is in a square lies a box. When a box is partly
// in the picture, the smaller ones in it are looked at, too. What follows each other in the list of corners is drawn in one go, and so is what has only a
// little between that nobody sees. For the shadows of the sun the same is done with what the sun sees. All of this happens at every picture.

import * as THREE from 'three';

const GAP = 900; // so many corners are rather drawn in vain, because one more call takes as long
const TRIANGLES = 4, SHORT = 5123, INT = 5125; // numbers of WebGL
const AIR = 0.1; // metres, see sorting.js
const SOME = 1, GONE = 2; // what leaveOut() says about a square

const all = new THREE.Matrix4(), view = new THREE.Frustum(), ORDER = [0, 1, 5, 2, 3, 4]; // the sides of a view that leave out most come first
const sides = new Float64Array(6 * 7); // of the view: direction, place, and the direction without its signs
const place = new Float64Array(6); // the places of the sides, seen from the shape
const cut = new Uint8Array(1024).fill(63); // for every square, a bit for each side that cuts through the one it lies in: only those are asked
let eye = null, turn = -1; // the camera and the picture that this view belongs to

function look(camera, now) {
  eye = camera;
  turn = now;
  view.setFromProjectionMatrix(all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
  for (let i = 0; i < 6; i++) {
    const { normal: { x, y, z }, constant } = view.planes[ORDER[i]], k = i * 7;
    sides[k] = x;
    sides[k + 1] = y;
    sides[k + 2] = z;
    sides[k + 3] = constant;
    sides[k + 4] = Math.abs(x);
    sides[k + 5] = Math.abs(y);
    sides[k + 6] = Math.abs(z);
  }
}

// Finds the parts of a shape that can be seen. at: the matrix that says where it is. Shapes with squares are only put somewhere, never turned.
function choose(renderer, camera, shape, at) {
  const now = renderer.info.render.frame, { squares: { from, to, next, box, off }, parts, drawRange } = shape;
  if (eye !== camera || turn !== now) look(camera, now);
  for (let i = 0, k = 0; i < 6; i++, k += 7) place[i] = sides[k] * at[12] + sides[k + 1] * at[13] + sides[k + 2] * at[14] + sides[k + 3];
  const many = next.length;
  let n = 0, end = -Infinity;
  for (let i = 0; i < many;) {
    const b = i * 6, x = box[b], y = box[b + 1], z = box[b + 2], w = box[b + 3], h = box[b + 4], d = box[b + 5], some = off ? off[i] : 0;
    let seen = some !== GONE, cuts = 0;
    for (let ask = cut[i], s = 0, k = 0; ask; ask >>= 1, s++, k += 7) {
      if (!(ask & 1)) continue;
      const far = sides[k] * x + sides[k + 1] * y + sides[k + 2] * z + place[s], wide = sides[k + 4] * w + sides[k + 5] * h + sides[k + 6] * d;
      if (far < -wide) {
        seen = false;
        break;
      }
      if (far < wide) cuts |= 1 << s;
    }
    if (seen && (cuts || some) && next[i] > i + 1) { // on to the smaller squares in it
      const last = next[i++];
      for (let k = i; k < last; k = next[k]) cut[k] = cuts;
      continue;
    }
    if (seen) {
      if (from[i] - end <= GAP) parts.at[n * 2 - 1] = to[i] - parts.at[n * 2 - 2];
      else {
        parts.at[n * 2] = from[i];
        parts.at[n * 2 + 1] = to[i] - from[i];
        n++;
      }
      end = to[i];
    } else if (some) end = -Infinity; // what is left out must not be drawn along
    i = next[i];
  }
  parts.n = n;
  drawRange.start = n ? parts.at[0] : 0;
  drawRange.count = n ? parts.at[1] : 0;
}

// Leaves out squares altogether, like the simple towers of a map tile that is there with all its houses. gone(i): is this one of the smallest squares to go?
export function leaveOut({ next, off }, gone) {
  for (let i = next.length - 1; i >= 0; i--) {
    let most = 0, least = GONE;
    if (next[i] === i + 1) most = least = gone(i) ? GONE : 0;
    for (let k = i + 1; k < next[i]; k = next[k]) {
      most = Math.max(most, off[k]);
      least = Math.min(least, off[k]);
    }
    off[i] = least || (most ? SOME : 0);
  }
}

// squares: from sorting.js. Without them there is one around the whole shape.
export function squared(shape, squares = whole(shape)) {
  const { next, box } = squares;
  let n = 0;
  for (let i = 0; i < next.length; i++) if (next[i] === i + 1) n++;
  shape.squares = squares;
  shape.parts = { n: 0, at: new Uint32Array(n * 2) }; // what can be seen: start and number of corners of each part
  shape.boundingSphere ??= next.length ? new THREE.Sphere(new THREE.Vector3(box[0], box[1], box[2]), Math.hypot(box[3], box[4], box[5])) : new THREE.Sphere();
  return shape;
}

// The ball around a shape is the same one as computeBoundingSphere() of three.js finds, in a tenth of the time: that one held up a picture on weak phones.
function whole(shape) {
  const { index, attributes: { position: { array: p } } } = shape;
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
  shape.boundingSphere = new THREE.Sphere(new THREE.Vector3(mx, my, mz), Math.sqrt(far));
  return { from: Uint32Array.of(0), to: Uint32Array.of(index.count), next: Uint16Array.of(1), box: Float32Array.of(mx, my, mz, (x1 - x0) / 2 + AIR, (y1 - y0) / 2 + AIR, (z1 - z0) / 2 + AIR) };
}

// three.js calls these for a mesh before and after it is drawn, for the picture and for the shadows.
function before(renderer, scene, camera, shape) {
  choose(renderer, camera, shape, this.matrixWorld.elements);
}

function beforeShadow(renderer, thing, camera, light, shape) {
  choose(renderer, light, shape, this.matrixWorld.elements);
}

// The first part is drawn like any shape. Then everything is set up, and the others only need a call.
function after(renderer, scene, camera, { parts: { n, at }, index }) {
  if (n < 2) return;
  const gl = renderer.getContext(), { info } = renderer, bytes = index.array.BYTES_PER_ELEMENT, type = bytes === 4 ? INT : SHORT;
  for (let i = 1; i < n; i++) {
    gl.drawElements(TRIANGLES, at[i * 2 + 1], type, at[i * 2] * bytes);
    info.update(at[i * 2 + 1], TRIANGLES, 1);
  }
}

const afterShadow = (renderer, thing, camera, light, shape) => after(renderer, null, light, shape);

// From now on only what can be seen of this mesh is drawn. Its shape comes from squared().
export function watch(mesh) {
  mesh.onBeforeRender = before;
  mesh.onBeforeShadow = beforeShadow;
  mesh.onAfterRender = after;
  mesh.onAfterShadow = afterShadow;
  return mesh;
}
