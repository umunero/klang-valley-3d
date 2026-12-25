// Light of the whole district: the shadows of all buildings, and how much of the sky each place sees.

import * as THREE from 'three';
import { Pass } from './picture.js';
import { shared } from './shade.js';

export const CAST = 2; // drawing layer of everything that throws long shadows

const DOTS = 2048, REACH = 720; // the shadow picture: dots, metres to each side
const GRID = 2048, CELL = 4; // the sky picture repeats every 8.2 km, one dot per 4 m
export const CELLS = 250; // dots per tile

const OPEN = /* glsl */ `
uniform sampler2D uHigh;
void main() {
  // Looks around in 12 directions and finds how high the surroundings reach.
  vec2 at = gl_FragCoord.xy / ${GRID}.0;
  float open = 0.0, tall = 0.0, w = 0.001;
  for (int i = 0; i < 12; i++) {
    float a = (float(i) + 0.5) * 0.5235988;
    vec2 d = vec2(cos(a), sin(a));
    float most = 0.0, h1 = 0.0, s = 1.3;
    for (int k = 0; k < 6; k++) {
      float h = texture2D(uHigh, at + d * s / ${GRID}.0).r * 255.0, far = s * ${CELL}.0;
      float v = h * h / (h * h + far * far);
      if (v > most) { most = v; h1 = h; }
      s *= 1.9;
    }
    open += 1.0 - most;
    tall += h1 * most;
    w += most;
  }
  gl_FragColor = vec4(open / 12.0, tall / w / 255.0, 0.0, 1.0);
}`;

export class CityLight {
  constructor(renderer, scene, { shadows = true } = {}) {
    Object.assign(this, { renderer, scene, shadows });
    this.high = new THREE.DataTexture(new Uint8Array(GRID * GRID), GRID, GRID, THREE.RedFormat);
    this.high.wrapS = this.high.wrapT = THREE.RepeatWrapping;
    this.high.minFilter = this.high.magFilter = THREE.LinearFilter;
    this.high.needsUpdate = true;
    this.open = new THREE.WebGLRenderTarget(GRID, GRID, { format: THREE.RGFormat, depthBuffer: false });
    this.open.texture.wrapS = this.open.texture.wrapT = THREE.RepeatWrapping;
    this.pass = new Pass(OPEN, { uHigh: { value: this.high } });
    this.slots = new Map(); // which tile is where in the sky picture
    this.todo = [];
    shared.uOpen.value = this.open.texture;

    if (!shadows) {
      // Nobody looks at it then, but the programs want something in its place, see shortway.js.
      const none = shared.uFarShadow.value = new THREE.DepthTexture(1, 1);
      none.compareFunction = THREE.AlwaysCompare;
      none.needsUpdate = true;
      return;
    }
    const reversed = (this.reversed = renderer.capabilities.reversedDepthBuffer);
    const depth = new THREE.DepthTexture(DOTS, DOTS, THREE.FloatType);
    depth.compareFunction = reversed ? THREE.GreaterEqualCompare : THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.map = new THREE.WebGLRenderTarget(DOTS, DOTS, { format: THREE.RedFormat, depthTexture: depth });
    this.camera = new THREE.OrthographicCamera(-REACH, REACH, REACH, -REACH, 10, 5200);
    this.camera.layers.set(CAST);
    this.black = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide });
    this.sun = new THREE.Vector3();
    this.at = new THREE.Vector3(1e9, 0, 0);
    this.age = 0;
  }

  // A new tile: high has the height of everything on it, one number per cell.
  add(tx, tz, high) {
    const key = `${((tx * CELLS) % GRID + GRID) % GRID}_${((tz * CELLS) % GRID + GRID) % GRID}`;
    if (this.slots.get(key) === `${tx}_${tz}`) return;
    this.slots.set(key, `${tx}_${tz}`);
    const from = new THREE.DataTexture(high, CELLS, CELLS, THREE.RedFormat);
    from.unpackAlignment = 1;
    from.needsUpdate = true;
    const pieces = (start) => {
      const a = ((start % GRID) + GRID) % GRID;
      const n = Math.min(CELLS, GRID - a);
      return n < CELLS ? [[a, 0, n], [0, n, CELLS - n]] : [[a, 0, n]];
    };
    for (const [x, sx, w] of pieces(tx * CELLS)) {
      for (const [y, sy, h] of pieces(tz * CELLS)) {
        this.renderer.copyTextureToTexture(from, this.high, new THREE.Box2(new THREE.Vector2(sx, sy), new THREE.Vector2(sx + w, sy + h)), new THREE.Vector2(x, y));
      }
    }
    from.dispose();
    this.todo.push([tx, tz]);
    this.stale = true;
  }

  // Works out the open sky for a new tile and a strip around it.
  look([tx, tz]) {
    const edge = 34, { renderer, open } = this;
    const cut = (start) => {
      let a = (((start * CELLS - edge) % GRID) + GRID) % GRID, left = CELLS + edge * 2;
      const out = [];
      while (left > 0) {
        const n = Math.min(left, GRID - a);
        out.push([a, n]);
        left -= n;
        a = 0;
      }
      return out;
    };
    const auto = renderer.shadowMap.autoUpdate, clear = renderer.autoClear;
    renderer.shadowMap.autoUpdate = renderer.autoClear = false;
    open.scissorTest = true;
    for (const [x, w] of cut(tx)) {
      for (const [y, h] of cut(tz)) {
        open.scissor.set(x, y, w, h);
        this.pass.draw(renderer, open);
      }
    }
    renderer.shadowMap.autoUpdate = auto;
    renderer.autoClear = clear;
    renderer.setRenderTarget(null);
  }

  update(x, y, z, sun, dt) {
    if (this.todo.length) this.look(this.todo.shift());
    if (!this.shadows) return;
    this.age += dt;
    const moved = Math.hypot(this.at.x - x, this.at.z - z);
    const turned = this.sun.distanceTo(sun);
    if (!(moved > 90 || turned > 0.03 || (this.age > 1 && (turned > 0.0022 || this.stale || moved > 45)))) return;
    this.age = 0;
    this.stale = false;
    this.at.set(x, y, z);
    this.sun.copy(sun);
    const { renderer, scene, camera } = this;
    const d = sun.clone();
    if (d.y < 0.06) d.setY(0.06).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = new THREE.Vector3().crossVectors(d, right);
    // Whole dots only, so the edges stay where they are while the player moves.
    const step = (REACH * 2) / DOTS;
    const p = new THREE.Vector3(x, y, z);
    const u = Math.round(p.dot(right) / step) * step, v = Math.round(p.dot(up) / step) * step, w = p.dot(d);
    p.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(d, w + 2600);
    camera.position.copy(p);
    camera.matrixAutoUpdate = false;
    camera.matrix.makeBasis(right, up, d).setPosition(p);
    camera.updateMatrixWorld(true);
    const auto = renderer.shadowMap.autoUpdate, over = scene.overrideMaterial;
    renderer.shadowMap.autoUpdate = false;
    scene.overrideMaterial = this.black;
    renderer.setRenderTarget(this.map);
    renderer.render(scene, camera);
    scene.overrideMaterial = over;
    renderer.shadowMap.autoUpdate = auto;
    renderer.setRenderTarget(null);
    const m = shared.uFarMatrix.value;
    m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, this.reversed ? 1 : 0.5, this.reversed ? 0 : 0.5, 0, 0, 0, 1);
    m.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    shared.uFarShadow.value = this.map.depthTexture;
    shared.uFarInfo.value.set(step, this.reversed ? 1 : -1, 1);
    this.draws = (this.draws ?? 0) + 1;
  }
}
