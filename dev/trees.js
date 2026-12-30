// The trees around the yard of the garage. They are those of the city, drawn once, all around, into one long picture. The yard shows it behind the car, and the paint, the glass and the chrome of the car
// mirror it: a car that stands before nothing but sky looks like clay.

import * as THREE from 'three';
import { TREE_WALL } from '../src/life/carshine.js';
import { leafPicture } from '../src/world/leaves.js';
import { plantMaterials } from '../src/world/materials.js';
import { shared } from '../src/world/shade.js';
import { TREES, fillLeaves, leafTexture, paintTrees, treePictures } from '../src/world/treeshapes.js';

const WIDE = 4096, HIGH = 256, SLICES = 16;
const { away, low, top, eye } = TREE_WALL;

let seed = 7;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff), span = (a, b) => a + (b - a) * rnd();

// Rows of trees around the yard: [metres away, metres from one to the next, how big]. In front bushes, behind them the tall ones.
const ROWS = [[84, 7, [1.25, 1.75]], [73, 6.5, [0.96, 1.5]], [64, 5.5, [0.6, 1.1]], [56, 3.2, [0.22, 0.42]]];
function ring() {
  const rows = [];
  seed = 7;
  for (const [far, gap, size] of ROWS) {
    for (let way = 0; way < Math.PI * 2 - gap / far / 2; way += (gap / far) * span(0.7, 1.3)) {
      const r = far + span(-3, 3);
      rows.push(Math.cos(way) * r, 0, Math.sin(way) * r, span(...size), span(0, 6.28), rnd());
    }
  }
  return new Float32Array(rows);
}

export class Trees {
  constructor(renderer) {
    this.renderer = renderer;
    this.target = new THREE.WebGLRenderTarget(WIDE, HIGH, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace });
    this.texture = this.target.texture; // empty until draw(): then nothing stands around
    this.scene = null;
    // The wall on which the yard shows the picture. It is a little out of focus, as on a photo of a car.
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(away, away, top - low, 72, 1, true).translate(0, (top + low) / 2, 0), new THREE.ShaderMaterial({
      uniforms: { uTrees: { value: this.texture }, uShown: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uTrees; uniform float uShown; varying vec3 vAt;
        void main() {
          vec2 uv = vec2(atan(vAt.z, vAt.x) / 6.2831853 + 0.5, (vAt.y - ${low.toFixed(1)}) / ${(top - low).toFixed(1)});
          vec4 sum = vec4(0.0);
          for (int i = 0; i < 12; i++) {
            float r = sqrt((float(i) + 0.5) / 12.0), a = float(i) * 2.39996;
            sum += textureLod(uTrees, uv + vec2(cos(a), sin(a)) * r * vec2(0.0011, 0.0011 * ${((Math.PI * 2 * away) / (top - low)).toFixed(3)}), 0.0);
          }
          gl_FragColor = sum / 12.0 * uShown;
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
    const { renderer, target, scene } = this, hemi = sky.hemi.clone(), sun = sky.sun.clone();
    sun.castShadow = false;
    sun.position.copy(sky.dir);
    sun.target.position.set(0, 0, 0);
    const lights = new THREE.Group().add(hemi, sun, sun.target);
    scene.add(lights);
    scene.fog = sky.fog; // the haze also brings the light of the sun into the leaves
    const wide = WIDE / SLICES, up = top - eye, high = (HIGH * 2 * up) / (top - low);
    const cam = new THREE.PerspectiveCamera((Math.atan(up / away) * 360) / Math.PI, (Math.tan(Math.PI / SLICES) * away) / up, 1, 600), was = { eye: shared.uEye.value.clone(), leaves: shared.uLeaves.value };
    cam.setViewOffset(wide, high, 0, 0, wide, HIGH);
    cam.aspect = (Math.tan(Math.PI / SLICES) * away) / up; // setViewOffset() has set it to that of the picture
    cam.updateProjectionMatrix();
    cam.position.set(0, eye, 0);
    shared.uEye.value.set(0, 0, 0);
    shared.uLeaves.value = 1;
    const { autoUpdate } = renderer.shadowMap, clear = renderer.getClearAlpha(), tint = renderer.getClearColor(new THREE.Color());
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    target.scissorTest = true;
    for (let i = 0; i < SLICES; i++) {
      const a = ((i + 0.5) / SLICES - 0.5) * Math.PI * 2;
      cam.lookAt(Math.cos(a), eye, Math.sin(a));
      target.viewport.set(i * wide, 0, wide, HIGH);
      target.scissor.set(i * wide, 0, wide, HIGH);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, cam);
    }
    target.scissorTest = false;
    renderer.setRenderTarget(null);
    renderer.setClearColor(tint, clear);
    renderer.shadowMap.autoUpdate = autoUpdate;
    shared.uEye.value.copy(was.eye);
    shared.uLeaves.value = was.leaves;
    lights.removeFromParent();
    this.wall.material.uniforms.uShown.value = 1;
  }
}
