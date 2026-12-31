// The trees around the yard of the garage. They are those of the city, drawn once, all around, into one long picture. The yard shows it behind the car, and the paint, the glass and the chrome of the car
// mirror it: a car that stands before nothing but sky looks like clay.

import * as THREE from 'three';
import { TREE_WALL } from '../src/life/carshine.js';
import { leafPicture } from '../src/world/leaves.js';
import { plantMaterials } from '../src/world/materials.js';
import { Pass } from '../src/world/picture.js';
import { shared } from '../src/world/shade.js';
import { TREES, fillLeaves, leafTexture, paintTrees, treePictures } from '../src/world/treeshapes.js';

// The long picture lies in two rows, half the way around in each. It is drawn in slices, each twice as fine and a little wider than it is needed, so that it can be put out of focus on the way.
// OVER: how much of its width a slice also reaches over each neighbour, and fades there: a tree is a flat picture that turns to the eye, so two slices never meet exactly.
const WIDE = 4096, HIGH = 512, ROWS_OF = 2, SLICES = 32, MORE = 1.25, OVER = 0.1, SOFT = 2048; // dots. SOFT: how wide the one is that the car mirrors
const { away, low, top, eye } = TREE_WALL, AROUND = Math.PI * 2 * away, METRES = (top - low).toFixed(2);

let seed = 7;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff), span = (a, b) => a + (b - a) * rnd();

// Rows of trees around the yard: [metres away, metres from one to the next, how big, how deep their trunks are in the ground]. In front a hedge, behind it ever taller ones, so close that no sky shows between their trunks.
const ROWS = [[94, 6.4, [2.6, 3.7], 0], [81, 5.6, [2.0, 2.9], 0.8], [71, 4.6, [1.35, 2.1], 2], [63, 3.2, [0.8, 1.3], 2.6], [57, 1.8, [0.36, 0.62], 1.5]];
function ring() {
  const rows = [];
  seed = 7;
  for (const [far, gap, size, deep] of ROWS) {
    for (let way = 0; way < Math.PI * 2 - gap / far / 2; way += (gap / far) * span(0.7, 1.3)) {
      const r = far + span(-3, 3);
      const big = span(...size);
      rows.push(Math.cos(way) * r, -deep * big, Math.sin(way) * r, big, span(0, 6.28), rnd());
    }
  }
  return new Float32Array(rows);
}

// Where a place of the whole picture (x around, y up, 0 to 1) lies in the two rows
const ROW = /* glsl */ `
vec4 rowAt(sampler2D from, vec2 at, float lod) {
  float x = fract(at.x) * ${ROWS_OF}.0, row = floor(x);
  return textureLod(from, vec2(x - row, (row + clamp(at.y, 0.004, 0.996)) / ${ROWS_OF}.0), lod);
}`;

// Out of focus, as behind a car on a photo, and as dark as a wood is that one looks into: the trees of the city are painted for a bright street. In one place a tree with red leaves.
const BLUR = /* glsl */ `
uniform sampler2D tFrom;
uniform float uFrom, uLevel; // where the slice begins in the whole. How bright the leaves are that are neither in the sun nor deep in the shade
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float knots(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.0), f.x), f.y); }
void main() {
  float s = vUv.x * ${(1 + 2 * OVER).toFixed(3)} - ${OVER.toFixed(3)}, shown = min(1.0, min(s, 1.0 - s) / ${(2 * OVER).toFixed(3)} + 0.5);
  vec2 at = vec2((s - 0.5) * ${(1 / MORE).toFixed(4)} + 0.5, vUv.y), whole = vec2(uFrom + s * ${(1 / SLICES).toFixed(6)}, vUv.y);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 20; i++) {
    float r = sqrt((float(i) + 0.5) / 20.0), a = float(i) * 2.39996;
    sum += textureLod(tFrom, at + vec2(cos(a) * ${(SLICES / MORE).toFixed(4)}, sin(a) * ${(AROUND / (top - low)).toFixed(3)}) * r * 0.00026, 0.0);
  }
  sum /= 20.0;
  // Deep between the leaves, bright and yellow where the sun gets to them. The trees of the city are made of big leaves: here each breaks up into small twigs.
  vec2 place = whole * vec2(${AROUND.toFixed(1)}, ${METRES});
  float twigs = knots(place * 1.7) * 0.4 + knots(place * 3.9 + 7.0) * 0.35 + knots(place * 8.3 + 3.0) * 0.25;
  float light = dot(sum.rgb, vec3(0.2126, 0.7152, 0.0722)) / uLevel, deep = pow(light, 1.9) * uLevel * 4.5 * (0.35 + 2.6 * pow(twigs, 2.0)) * (0.8 + 0.35 * sin(whole.x * 97.0 + 3.0 * sin(whole.y * 5.0)) * sin(whole.x * 41.0 + whole.y * 7.0)), glow = smoothstep(4.1, 13.0, deep / uLevel);
  float side = min(abs(whole.x - 0.066), abs(whole.x - 0.47)), red = 1.0 - smoothstep(0.02, 0.03, side + (light - 1.0) * 0.012 + 0.05 * abs(whole.y - 0.42) + 0.02 * smoothstep(0.24, 0.16, whole.y));
  vec3 wood = deep * mix(vec3(0.052, 0.058, 0.026), vec3(0.075, 0.078, 0.023), glow);
  wood = mix(wood, deep * vec3(0.078, 0.05, 0.034), 0.5 * smoothstep(0.5, 0.8, knots(place * 0.13 + 5.0)) * smoothstep(0.3, 0.65, twigs)); // here and there young leaves, reddish brown
  gl_FragColor = vec4(mix(wood, deep * vec3(0.095, 0.043, 0.032), red * 0.85) * vec3(0.93, 0.98, 1.16), sum.a) * shown;
}`;
// The same once more for what the car mirrors: the two rows become one, and it is much softer.
const SOFTER = /* glsl */ `
uniform sampler2D tFrom;
${ROW}
void main() {
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 24; i++) {
    float r = sqrt((float(i) + 0.5) / 24.0), a = float(i) * 2.39996;
    sum += rowAt(tFrom, vUv + vec2(cos(a), sin(a) * ${(AROUND / (top - low)).toFixed(3)}) * r * 0.0013, 2.0);
  }
  gl_FragColor = sum / 24.0;
}`;

export class Trees {
  constructor(renderer) {
    this.renderer = renderer;
    const { capabilities: { maxTextureSize } } = renderer, wide = Math.min(WIDE, maxTextureSize), long = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, colorSpace: THREE.SRGBColorSpace };
    this.slice = new THREE.WebGLRenderTarget(((wide * ROWS_OF) / SLICES) * MORE * 2, HIGH * 2, { colorSpace: THREE.SRGBColorSpace });
    this.sharp = new THREE.WebGLRenderTarget(wide, HIGH * ROWS_OF, long);
    this.target = new THREE.WebGLRenderTarget(SOFT, 256, { ...long, wrapS: THREE.RepeatWrapping });
    this.blur = new Pass(BLUR, { tFrom: { value: this.slice.texture }, uFrom: { value: 0 }, uLevel: { value: 0.17 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.softer = new Pass(SOFTER, { tFrom: { value: this.sharp.texture } });
    this.texture = this.target.texture; // empty until draw(): then nothing stands around
    this.scene = null;
    // The wall on which the yard shows the picture
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(away, away, top - low, 72, 1, true).translate(0, (top + low) / 2, 0), new THREE.ShaderMaterial({
      uniforms: { uTrees: { value: this.sharp.texture }, uShown: { value: 0 }, uGain: { value: new THREE.Vector3(1, 1, 1) } }, side: THREE.BackSide, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uTrees; uniform float uShown; uniform vec3 uGain; varying vec3 vAt;
        ${ROW}
        void main() {
          vec3 k = fwidth(vAt) * ${(HIGH / (top - low)).toFixed(2)};
          gl_FragColor = rowAt(uTrees, vec2(atan(vAt.z, vAt.x) / 6.2831853 + 0.5, (vAt.y - ${low.toFixed(1)}) / ${METRES}), max(0.0, log2(max(max(k.x, k.z), k.y)))) * uShown;
          gl_FragColor.rgb *= uGain;
        }`,
    }));
    this.wall.renderOrder = -5; // behind the panes of the car
    this.wall.frustumCulled = false;
  }

  // Paints the leaves and one picture of each kind of tree. Takes a moment.
  async make() {
    const map = leafTexture(), pictures = this.pictures = treePictures(), shapes = TREES.map((t) => t.make());
    fillLeaves(map, leafPicture());
    await paintTrees(this.renderer, pictures, shapes, map);
    map.dispose();
    for (const s of shapes) s.dispose();
    const g = new THREE.InstancedBufferGeometry(), rows = ring(), at = new THREE.InstancedInterleavedBuffer(rows, 6);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(at, 4, 0));
    g.setAttribute('aTurn', new THREE.InterleavedBufferAttribute(at, 2, 4));
    g.instanceCount = rows.length / 6;
    const crowns = new THREE.Mesh(g, plantMaterials(map, pictures.texture, { soft: false }).far);
    crowns.frustumCulled = false;
    const grass = new THREE.Mesh(new THREE.RingGeometry(50, 400, 64, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4d6428 }));
    this.scene = new THREE.Scene();
    this.scene.add(grass, crowns);
  }

  // Draws the long picture in the light that sky has now.
  draw(sky) {
    if (!this.scene) return;
    const { renderer, slice, sharp, blur, scene } = this, hemi = sky.hemi.clone(), sun = sky.sun.clone();
    sun.castShadow = false;
    sun.position.copy(sky.dir);
    sun.target.position.set(0, 0, 0);
    const light = (l) => (l.color.r * 0.2126 + l.color.g * 0.7152 + l.color.b * 0.0722) * l.intensity;
    blur.uniforms.uLevel.value = 0.0217 * (light(hemi) + light(sun));
    const lights = new THREE.Group().add(hemi, sun, sun.target);
    scene.add(lights);
    scene.fog = sky.fog; // the haze also brings the light of the sun into the leaves
    // One slice: from low to top on the wall. The eye is far below its middle, so it is the upper part of a higher picture.
    const up = top - eye, cam = new THREE.PerspectiveCamera((Math.atan(up / away) * 360) / Math.PI, 1, 1, 600), was = { eye: shared.uEye.value.clone(), leaves: shared.uLeaves.value };
    cam.setViewOffset(1, (2 * up) / (top - low), 0, 0, 1, 1);
    cam.aspect = (Math.tan(Math.PI / SLICES) * away * MORE) / up; // setViewOffset() has set another one
    cam.updateProjectionMatrix();
    cam.position.set(0, eye, 0);
    shared.uEye.value.set(0, 0, 0);
    shared.uLeaves.value = 1;
    const { autoClear } = renderer, { autoUpdate } = renderer.shadowMap, clear = renderer.getClearAlpha(), tint = renderer.getClearColor(new THREE.Color()), perRow = SLICES / ROWS_OF, wide = sharp.width / perRow;
    const put = (at, row) => {
      sharp.viewport.set((at - OVER) * wide, row * HIGH, wide * (1 + 2 * OVER), HIGH);
      sharp.scissor.set(0, row * HIGH, sharp.width, HIGH);
      blur.draw(renderer, sharp);
    };
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(sharp);
    renderer.clear();
    sharp.scissorTest = true;
    renderer.autoClear = false;
    for (let i = 0; i < SLICES; i++) {
      const a = ((i + 0.5) / SLICES - 0.5) * Math.PI * 2, at = i % perRow, row = Math.floor(i / perRow);
      cam.lookAt(Math.cos(a), eye, Math.sin(a));
      renderer.setRenderTarget(slice);
      renderer.clear();
      renderer.render(scene, cam);
      blur.uniforms.uFrom.value = i / SLICES;
      put(at, row);
      if (at === 0) put(perRow, (row + ROWS_OF - 1) % ROWS_OF); // the first of a row also reaches over the last one of the other
      if (at === perRow - 1) put(-1, (row + 1) % ROWS_OF);
    }
    renderer.autoClear = autoClear;
    sharp.scissorTest = false;
    sharp.viewport.set(0, 0, sharp.width, sharp.height);
    this.softer.draw(renderer, this.target);
    renderer.setRenderTarget(null);
    renderer.setClearColor(tint, clear);
    renderer.shadowMap.autoUpdate = autoUpdate;
    shared.uEye.value.copy(was.eye);
    shared.uLeaves.value = was.leaves;
    lights.removeFromParent();
    this.wall.material.uniforms.uShown.value = 1;
  }
}
