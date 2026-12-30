// The studio: one model on real terrain, with the light and materials of the game.
// studio.html?m=/src/landmarks/petronas.js then: await studio.look({ dist: 300, turn: 200, up: 2, aim: 150, hours: 16 })

import * as THREE from 'three';
import { LANDMARKS } from '../shared/landmarks.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { LEVELS } from '../src/core/settings.js';
import { shapes, solidParts } from '../src/landmarks/models.js';
import { Crowd, PLAYER_SHAPE, peopleMaterials } from '../src/life/people.js';
import { loadData, loadJson } from '../src/load.js';
import { meshOf } from '../src/world/built.js';
import { CAST, CityLight } from '../src/world/citylight.js';
import { glassMaterial, richMaterial } from '../src/world/materials.js';
import { Picture } from '../src/world/picture.js';
import { shared, tune, useNoise } from '../src/world/shade.js';
import { makeShopArt } from '../src/world/shopart.js';
import { Sky } from '../src/world/sky.js';
import { noise } from '../src/world/spots.js';

const ask = new URLSearchParams(location.search);
const quality = LEVELS.medium;
const holder = document.querySelector('#view');
const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, reversedDepthBuffer: true });
holder.append(renderer.domElement);
renderer.shadowMap.enabled = true;
const picture = new Picture(renderer, quality);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.12, 70000);
useNoise(noise());
makeShopArt();
const sky = new Sky(scene, renderer, quality);
sky.view = quality.view;
const light = new CityLight(renderer, scene, quality);
const open = new THREE.DataTexture(Uint8Array.of(255, 20, 0, 255), 1, 1);
open.needsUpdate = true;
shared.uOpen.value = open;
shared.uReach.value = quality.reach;

const file = ask.get('m') ?? '/src/landmarks/petronas.js';
const model = (await import(/* @vite-ignore */ file))[ask.get('name') ?? 'default'];
model.id ??= 'studio';
const spot = LANDMARKS.find((l) => l.id === model.id) ?? { x: 0, z: 0 };
const [grid, packed] = await Promise.all([loadJson('ground.json'), loadData('ground.bin', true)]);
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed), grid.cols));
const flat = ask.has('flat') || !LANDMARKS.some((l) => l.id === model.id);
const y0 = spot.y ?? terrain.at(spot.x, spot.z);
const ground = flat ? () => 0 : (x, z) => terrain.at(spot.x + x, spot.z + z) - y0;

// The ground, with a line every 10 metres and a thicker one every 100.
{
  const n = 160, size = 2400, pos = [], idx = [];
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * size, z = (j / n - 0.5) * size;
      pos.push(x, ground(x, z), z);
      if (i && j) {
        const k = j * (n + 1) + i;
        idx.push(k - n - 2, k - 1, k - n - 1, k, k - n - 1, k - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = tune(new THREE.MeshLambertMaterial(), 'studio-ground', {
    vertexTop: 'varying vec2 vP;', vertex: 'vP = position.xz;', top: 'varying vec2 vP;',
    color: `vec2 w = fwidth(vP);
      float thin = max(band(vP.x / 10.0, -0.004, 0.004, w.x / 10.0), band(vP.y / 10.0, -0.004, 0.004, w.y / 10.0)), bold = max(band(vP.x / 100.0, -0.002, 0.002, w.x / 100.0), band(vP.y / 100.0, -0.002, 0.002, w.y / 100.0));
      diffuseColor.rgb = vec3(0.20, 0.20, 0.19) * (0.8 + 0.4 * texture2D(uNoise, vP * 0.05).g) * (1.0 - 0.5 * thin - 0.7 * bold);`,
  });
  const land = new THREE.Mesh(g, m);
  land.receiveShadow = true;
  scene.add(land);
}

// People for size, 1.75 m tall.
const crowd = new Crowd(scene, PLAYER_SHAPE, 8, peopleMaterials());
let shown = null, kind = null, spent = 0;
const body = richMaterial('studio-model', { surfaces: model.surfaces, color: model.paint ?? '', top: model.paintTop ?? '', light: model.paintLight ?? '' }), pane = glassMaterial('model');
const show = (detail) => {
  if (kind === detail) return;
  if (shown) scene.remove(shown);
  const t = performance.now();
  const { solid, glass } = shapes(model, detail, ground);
  spent = performance.now() - t;
  shown = new THREE.Group();
  if (solid) {
    const m = meshOf(solid, body);
    m.layers.enable(CAST);
    m.castShadow = m.receiveShadow = true;
    shown.add(m);
  }
  if (glass) {
    const m = meshOf(glass, pane);
    m.renderOrder = 6;
    shown.add(m);
  }
  shown.userData.triangles = shown.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  shown.updateMatrixWorld(true);
  scene.add(shown);
  kind = detail;
  light.stale = true;
};

window.studio = {
  // dist: metres from the middle. turn: where the camera stands, in degrees like a compass (0 north of the model, 90 east, 180 south, 270 west).
  // up: camera height above the ground there. aim: height of the point it looks at. x, z: move that point sideways.
  async look({ dist = 100, turn = 200, up = 1.7, aim = 10, hours = 16, fov = 50, far = false, x = 0, z = 0 } = {}) {
    show(far ? 'far' : 'near');
    const a = (turn * Math.PI) / 180, cx = x + Math.sin(a) * dist, cz = z - Math.cos(a) * dist;
    camera.position.set(cx, ground(cx, cz) + up, cz);
    camera.fov = fov;
    const w = holder.clientWidth, h = holder.clientHeight;
    renderer.setSize(w, h);
    picture.resize(w, h);
    camera.aspect = w / h;
    camera.lookAt(x, ground(x, z) * (flat ? 0 : 1) + aim, z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    // People stand on the way from the camera to the model.
    for (let i = 0; i < 8; i++) {
      const d = 6 + i * i * 4, side = (i % 2 ? 1 : -1) * (1.5 + i * 0.6);
      const px = cx - Math.sin(a) * d + Math.cos(a) * side, pz = cz + Math.cos(a) * d + Math.sin(a) * side;
      crowd.dress(i, { top: 0xe8b23a, bottom: 0x2b3345, skin: 0xb98360, hair: 0x17120f });
      crowd.set(i, px, d < dist * 1.6 ? ground(px, pz) : -900, pz, i, i, 0);
    }
    crowd.show(8);
    sky.set(hours);
    const near = dist < 240 ? 0.55 : 0;
    const fx = cx + (x - cx) * near, fz = cz + (z - cz) * near;
    shared.uEye.value.set(fx, ground(fx, fz), fz);
    shared.uTime.value = 5;
    for (let i = 0; i < 3; i++) {
      light.stale = true;
      light.age = 9;
      light.update(x, ground(x, z), z, sky.dir, 1);
      sky.clouds.update(5, 40, -0.02);
      sky.follow(fx, ground(fx, fz), fz);
      picture.draw(scene, camera);
      await new Promise((r) => setTimeout(r, 30));
    }
    return { triangles: shown.userData.triangles, buildMs: Math.round(spent) };
  },
  // Checks the parts people bump into.
  solids() {
    const s = solidParts(model, 0, 0, 0, ground);
    return { walls: s.walls.length / 6, floors: s.floors.length / 9, radius: Math.round(s.r) };
  },
  model, scene, camera,
};
window.ready = true;
