// The studio for trains, see trains.html. A short train of the real size stands at a platform (right side, +z), pictured
// with the light and the materials of the game, by day or at night. Metres, the train runs along +x, its nose at x = tip.
//
//   await studio.show({ line: 'PY', view: 'platform' })                  one picture on the page
//   await studio.show({ line: 'PY', cam: [50, 2, 0], aim: [45, 2, 0], fov: 46, w: 800, h: 600, doors: 0 })     a camera of your own
//   await studio.send(studio.views('PY'), 'putrajaya/after')           all views of a line, posted to a small server of your own that saves them
//
// `send` is only for sheets of pictures. It posts every picture (a data URL of a jpeg) to POST http://127.0.0.1:5196/<tag>/<name>.jpg, so it
// needs a server that writes the body to that file. Such a server is not in the repository. Without it use `show` and look at the page.
//
// A view is { line, view: 'platform' | 'far' | 'side' | 'front' | 'inside' | 'across' | 'cab' | 'roof', hours, level, doors, cars, w, h },
// kind: the second kind of a line with two ('KJ300', 'KTE'), or the numbers themselves: { cam: [x, y, z], aim: [x, y, z], fov }. level 0, 1, 2 forces the kind of every car (as seen from near, some
// way off, far away); without it the distance chooses, as in the game.

import * as THREE from 'three';
import { LEVELS } from '../src/core/settings.js';
import { loadData } from '../src/load.js';
import { DECK } from '../src/transit/cars.js';
import { Network } from '../src/transit/network.js';
import { Trains, trainShapes } from '../src/transit/trains.js';
import { CityLight } from '../src/world/citylight.js';
import { Picture } from '../src/world/picture.js';
import { shared, tune, useNoise } from '../src/world/shade.js';
import { makeShopArt } from '../src/world/shopart.js';
import { Sky } from '../src/world/sky.js';
import { noise } from '../src/world/spots.js';
import { Workshop } from '../src/workshop/index.js';

const quality = { ...LEVELS[new URLSearchParams(location.search).get('level') ?? 'medium'] }; // dev/trains.html?level=lowest
const holder = document.querySelector('#view');
const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, reversedDepthBuffer: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
holder.append(renderer.domElement);
renderer.shadowMap.enabled = true;
const picture = new Picture(renderer, quality);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 70000);
useNoise(noise());
makeShopArt();
const sky = new Sky(scene, renderer, quality);
sky.view = quality.view;
const light = new CityLight(renderer, scene, quality);
const open = new THREE.DataTexture(Uint8Array.of(255, 20, 0, 255), 1, 1);
open.needsUpdate = true;
shared.uOpen.value = open;
shared.uReach.value = quality.reach;

// Ground with ballast, two rails, and a platform of 5 m at the right side. Its edge is 0.1 m from the widest part of the train.
const flat = (key, color, x0, x1, y0, y1, z0, z1, top = '') => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const m = new THREE.Mesh(g, tune(new THREE.MeshLambertMaterial({ color }), key, top ? { vertexTop: 'varying vec2 vP;', vertex: 'vP = position.xz;', top: 'varying vec2 vP;', color: top } : {}));
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
};
const staging = { platform: null };
function setStage(width) {
  for (const m of staging.list ?? []) { scene.remove(m); m.geometry.dispose(); }
  const edge = width / 2 + 0.1;
  staging.list = [
    flat('studio-ballast', 0x6e6a64, -400, 400, -0.9, -0.3, -60, 60, 'diffuseColor.rgb *= 0.8 + 0.4 * texture2D(uNoise, vP * 0.4).g;'),
    flat('studio-rail', 0x6d7073, -400, 400, -0.3, 0, -0.78, -0.66), flat('studio-rail2', 0x6d7073, -400, 400, -0.3, 0, 0.66, 0.78),
    flat('studio-slab', 0x9a9a95, -400, 400, -0.3, DECK, edge, edge + 5, 'diffuseColor.rgb *= 0.85 + 0.3 * texture2D(uNoise, vP * 0.8).g;'),
    flat('studio-line', 0xe6c431, -400, 400, DECK - 0.002, DECK + 0.004, edge + 0.04, edge + 0.7),
    flat('studio-ground', 0x77756d, -600, 600, -1.2, -0.9, -300, 300, 'diffuseColor.rgb *= 0.8 + 0.4 * texture2D(uNoise, vP * 0.05).g;'),
  ];
}

const shop = new Workshop();
const network = new Network(await loadData('transit.bin'));
const started = performance.now();
const shapes = await trainShapes(network, shop);
const buildMs = Math.round(performance.now() - started); // what the start of the game waits for: all kinds of trains
const trains = new Trains(network, { group: scene }, quality, shapes);
shop.close();
const lineOf = (id) => network.lines.find((l) => l.id === id);

// Where the camera stands for each kind of view. L: the size of the train.
const PRESET = {
  platform: (L) => ({ cam: [L.tip + 6, DECK + 1.65, L.edge + 2.4], aim: [L.tip - 3.5, DECK + 1.3, 0], fov: 62 }),
  close: (L) => ({ cam: [L.tip + 3.4, DECK + 1.6, L.edge + 1.5], aim: [L.tip - 0.4, DECK + 1.35, 0], fov: 62 }),
  far: (L) => ({ cam: [L.tip + 42, DECK + 1.65, L.edge + 20], aim: [L.tip - 14, 2.3, 0], fov: 36 }),
  side: (L) => ({ cam: [L.mid(1), DECK + 1.3, L.edge + 10.5], aim: [L.mid(1), 2.1, 0], fov: 40 }),
  front: (L) => ({ cam: [L.tip + 14, 2.4, 0], aim: [L.tip, 2.2, 0], fov: 26 }),
  roof: (L) => ({ cam: [L.tip + 6, DECK + 4.3, L.edge + 4.5], aim: [L.tip - 9, 3.5, 0], fov: 62 }),
  inside: (L) => ({ cam: [L.mid(1) - 4.2, DECK + 1.6, -0.15], aim: [L.mid(1) + 6, DECK + 1.2, 0], fov: 62 }),
  across: (L) => ({ cam: [L.mid(1) - 0.6, DECK + 1.55, -L.W * 0.5], aim: [L.mid(1) + 3.4, DECK + 0.95, L.W], fov: 62 }),
  cab: (L) => ({ cam: [L.tip - L.carLen * 0.55, DECK + 1.6, 0.1], aim: [L.tip, DECK + 1.2, 0], fov: 62 }),
};

function dims(line) {
  const carLen = line.carLen, tip = (line.cars * carLen) / 2, W = line.width / 2;
  return { carLen, tip, W, edge: W + 0.1, mid: (c) => (c - (line.cars - 1) / 2) * carLen };
}

// Draws one picture and returns it as a JPEG in a data URL.
async function render(v) {
  const line = lineOf(v.line ?? 'KG'), L = dims(line), { w = 640, h = 400, hours = 15 } = v;
  setStage(line.width);
  const p = v.cam ? v : PRESET[v.view ?? 'platform'](L);
  camera.position.set(...p.cam);
  camera.fov = p.fov ?? 60;
  renderer.setSize(w, h);
  picture.resize(w, h);
  camera.aspect = w / h;
  camera.lookAt(...p.aim);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  sky.set(hours);
  const ey = camera.position;
  shared.uEye.value.set(ey.x, ey.y, ey.z);
  trains.group.position.copy(ey);
  const f = trains.fleets[v.kind ?? line.family], door = v.doors ?? 0, tint = line.tint, only = v.cars ?? line.cars;
  for (let c = 0; c < line.cars; c++) {
    if (c >= only && c !== 0) continue;
    const x = L.mid(c), last = c === 0, first = c === line.cars - 1;
    const away = Math.max(0, Math.hypot(x - ey.x, ey.y, ey.z) - L.carLen / 2);
    const level = v.level ?? (away < quality.seats ? 0 : away < quality.windows ? 1 : 2);
    const group = (last || first ? f.end : f.mid)[level];
    if (last) group.add(x - ey.x, -ey.y, -ey.z, Math.PI, 0, door, 0, -1, tint);
    else group.add(x - ey.x, -ey.y, -ey.z, 0, 0, 0, door, 1, tint);
  }
  for (const fleet of trains.all) fleet.show(); // the others hide
  let data = null;
  for (let i = 0; i < 3; i++) {
    shared.uTime.value = 5;
    light.stale = true;
    light.age = 9;
    light.update(p.aim[0], 0, p.aim[2], sky.dir, 1);
    sky.clouds.update(5, 40, -0.02);
    sky.follow(p.aim[0], 0, p.aim[2]);
    picture.draw(scene, camera);
    if (i === 2) data = renderer.domElement.toDataURL('image/jpeg', 0.9);
    await new Promise((r) => setTimeout(r, 30));
  }
  return data;
}

// The standard set for one line, by day and at night: name -> view.
const SET = { outside: ['platform', 'close', 'far', 'side', 'front', 'roof'], inside: ['inside', 'across', 'cab'] };

window.studio = {
  network, trains, scene, camera,
  lines: network.lines.map((l) => l.id),
  views(line, { night = true, lods = true, doors = 1, kind } = {}) {
    const out = [];
    for (const [kind, names] of Object.entries(SET)) for (const view of names) out.push({ name: `${line}-${view}`, line, view, doors: kind === 'outside' ? doors : 0 });
    if (night) for (const view of ['platform', 'inside']) out.push({ name: `${line}-${view}-night`, line, view, hours: 19.6, doors: view === 'platform' ? doors : 0 });
    if (lods) for (const level of [1, 2]) out.push({ name: `${line}-close-lod${level}`, line, view: 'close', level, doors });
    return kind ? out.map((v) => ({ ...v, kind, name: v.name.replace(line, kind) })) : out;
  },
  // Draws the picture on the canvas of the page. It stays there until the next one.
  async show(v) {
    const data = await render(v);
    return data.length;
  },
  // Posts every picture to a small server of your own, which writes <tag>/<name>.jpg (see the top of this file).
  async send(list, tag, url = 'http://127.0.0.1:5196') {
    const sent = [];
    for (const v of list) {
      const data = await render(v);
      try {
        await fetch(`${url}/${tag}/${v.name ?? `${v.line}-${v.view}`}.jpg`, { method: 'POST', body: data });
      } catch (e) {
        throw new Error(`studio.send needs a server at ${url} that saves what it gets (it is not in the repository). Use studio.show instead.`);
      }
      sent.push(v.name);
    }
    return sent.length;
  },
  buildMs,
  // Triangles of every kind: { family: { end: [near, simple, far], mid: [...] } }, and the number of bytes.
  stats() {
    const out = {};
    for (const [family, kinds] of Object.entries(shapes)) {
      out[family] = {};
      for (const [key, list] of Object.entries(kinds)) out[family][key] = list.map((s) => Math.round(s.solid.idx.length / 3) + (s.glass ? Math.round(s.glass.idx.length / 3) : 0));
    }
    return out;
  },
  info() {
    return network.lines.map((l) => ({ id: l.id, family: l.family, cars: l.cars, carLen: l.carLen, width: l.width }));
  },
};
window.ready = true;
