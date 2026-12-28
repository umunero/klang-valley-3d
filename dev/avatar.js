// The avatar on its own, in the light of the game. avatarView.sheet({...}) makes one picture of many views and gives it back as a JPEG.
// Open avatar.html, then in the console: await avatarView.sheet({ who: ['old', 'student'], views: ['front', 'back'] })

import * as THREE from 'three';
import { LEVELS } from '../src/core/settings.js';
import { Avatar } from '../src/life/avatar.js';
import { LOOKS } from '../src/life/avatar-dress.js';
import { STRAP } from '../src/life/rig.js';
import { Crowd, PLAYER_SHAPE, peopleMaterials } from '../src/life/people.js';
import { CityLight } from '../src/world/citylight.js';
import { Picture } from '../src/world/picture.js';
import { shared, tune, useNoise } from '../src/world/shade.js';
import { makeShopArt } from '../src/world/shopart.js';
import { Sky } from '../src/world/sky.js';
import { noise } from '../src/world/spots.js';

const ask = new URLSearchParams(location.search);
const quality = LEVELS[ask.get('level') ?? 'medium'];
const holder = document.querySelector('#view');
const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, reversedDepthBuffer: true, preserveDrawingBuffer: true });
holder.append(renderer.domElement);
renderer.shadowMap.enabled = true;
const picture = new Picture(renderer, quality);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.12, 70000);
useNoise(noise());
makeShopArt();
const sky = new Sky(scene, renderer, quality);
sky.view = quality.view;
const light = new CityLight(renderer, scene, quality);
const open = new THREE.DataTexture(Uint8Array.of(255, 20, 0, 255), 1, 1);
open.needsUpdate = true;
shared.uOpen.value = open;
shared.uReach.value = quality.reach;

// A pavement
{
  const g = new THREE.PlaneGeometry(400, 400, 1, 1);
  g.rotateX(-Math.PI / 2);
  const m = tune(new THREE.MeshLambertMaterial(), 'avatar-ground', {
    vertexTop: 'varying vec2 vP;', vertex: 'vP = position.xz;', top: 'varying vec2 vP;',
    color: `vec2 w = fwidth(vP);
      float tile = max(band(vP.x / 0.6, -0.01, 0.01, w.x / 0.6), band(vP.y / 0.6, -0.01, 0.01, w.y / 0.6));
      diffuseColor.rgb = vec3(0.30, 0.29, 0.27) * (0.82 + 0.36 * texture2D(uNoise, vP * 0.4).g) * (1.0 - 0.35 * tile);`,
  });
  const land = new THREE.Mesh(g, m);
  land.receiveShadow = true;
  scene.add(land);
}

const mats = peopleMaterials();
const people = {};
const slot = (k) => ({ x: 0, z: (k - 1.5) * 1.3 });
const names = ['old', ...Object.keys(LOOKS)];
names.forEach((name, k) => {
  const at = slot(k);
  if (name === 'old') {
    const crowd = new Crowd(scene, PLAYER_SHAPE, 1, mats);
    crowd.dress(0, { top: 0xe8b23a, bottom: 0x2b3345, skin: 0xb98360, hair: 0x17120f });
    people[name] = { at, old: crowd };
  } else {
    const avatar = new Avatar(scene, mats.light, { look: LOOKS[name], shadows: true, plain: ask.has('plain') });
    people[name] = { at, avatar };
  }
});

// Where somebody stands, and how: the same fields as the player. The pose is played for a while before the picture is taken: a train goes
// at 20 m/s, a phone comes out after five seconds, a stair goes up under the feet.
const TRAIN = 20 * 0.016;
const PLAY = {
  train: { frames: 150, tick: (p) => (p.x += TRAIN) },
  brake: { frames: 150, tick: (p, i) => (p.x += TRAIN - 1.2 * 0.016 * 0.016 * i) },
  start: { frames: 150, tick: (p, i) => (p.x += 1.2 * 0.016 * 0.016 * i) },
  phone: { frames: 480 },
  phonesit: { frames: 480, set: { sit: 1 } },
  up: { frames: 40, set: { stride: 1, step: 1, speed: 1.7 }, tick: (p) => (p.y += 0.96 * 0.016) },
  down: { frames: 40, set: { stride: 1, step: 1, speed: 1.7 }, tick: (p) => (p.y -= 0.96 * 0.016) },
};
const state = (named, at) => {
  const [pose, phase] = named.split('@'); // 'down@2.2': the pose, with the legs at another place in the step
  const p = { x: at.x, y: 0, z: at.z, turn: 0, step: 0, stride: 0, sit: 0, air: 0, speed: 0, vy: 0, high: 0 };
  if (pose === 'walk') Object.assign(p, { stride: 1, step: 1.0, speed: 1.4 });
  if (pose === 'run') Object.assign(p, { stride: 2, step: 0.6, speed: 5 });
  if (pose === 'sit') Object.assign(p, { sit: 1 });
  if (pose === 'jump') Object.assign(p, { air: 1, vy: 3, high: 0.4, y: 0.4 });
  const play = PLAY[pose] ?? { frames: 4 };
  Object.assign(p, play.set);
  if (phase) p.step = +phase;
  if (play.tick) {
    // Start far enough back that the picture is taken where the camera looks
    const d = { x: 0, y: 0 };
    for (let i = 0; i < play.frames; i++) play.tick(d, i);
    p.x -= d.x;
    p.y -= d.y;
  }
  return { p, ...play };
};
const VIEWS = {
  front: { dx: 3.6, dy: 1.15, dz: 0, aim: 0.9, fov: 32 },
  back: { dx: -3.6, dy: 1.15, dz: 0, aim: 0.9, fov: 32 },
  side: { dx: 0, dy: 1.15, dz: 3.6, aim: 0.9, fov: 32 },
  three: { dx: 2.6, dy: 1.3, dz: 2.6, aim: 0.9, fov: 32 },
  threeup: { dx: 2.6, dy: 1.6, dz: 2.6, aim: 1.2, fov: 36 },
  face: { dx: 1.0, dy: 1.66, dz: 0.28, aim: 1.64, fov: 28 },
  mouth: { dx: 0.7, dy: 1.575, dz: 0.12, aim: 1.565, fov: 12 },
  eyes: { dx: 0.8, dy: 1.65, dz: 0.1, aim: 1.65, fov: 20 },
  face25: { dx: 2.5, dy: 1.66, dz: 0.0, aim: 1.64, fov: 9 },
  chest: { dx: 3.0, dy: 1.35, dz: 0, aim: 1.2, fov: 26 },
  chest3: { dx: 2.2, dy: 1.4, dz: 1.4, aim: 1.2, fov: 28 },
  faceside: { dx: 0.3, dy: 1.66, dz: 1.0, aim: 1.64, fov: 28 },
  upper: { dx: 2.0, dy: 1.45, dz: 0.8, aim: 1.2, fov: 30 },
  hands: { dx: 1.3, dy: 0.9, dz: 0.9, aim: 0.85, fov: 30 },
  feet: { dx: 1.6, dy: 0.5, dz: 1.2, aim: 0.3, fov: 30 },
  back2: { dx: -2.2, dy: 1.5, dz: -1.0, aim: 1.2, fov: 30 },
  hip: { dx: 1.7, dy: 0.95, dz: 1.1, aim: 0.9, fov: 24 },
  hipback: { dx: -1.5, dy: 0.95, dz: 1.2, aim: 0.88, fov: 24 },
  hipback2: { dx: -1.9, dy: 1.0, dz: -0.6, aim: 0.88, fov: 24 },
  hipzoom: { dx: -1.5, dy: 0.95, dz: 1.2, aim: 0.93, fov: 9 },
  hipzoom2: { dx: -1.9, dy: 1.0, dz: -0.6, aim: 0.93, fov: 9 },
  neckf: { dx: 1.1, dy: 1.56, dz: 0.5, aim: 1.47, fov: 22 },
  necks: { dx: 0.2, dy: 1.52, dz: 1.2, aim: 1.47, fov: 22 },
  neckb: { dx: -1.1, dy: 1.58, dz: 0.55, aim: 1.47, fov: 22 },
  topf: { dx: 1.2, dy: 1.98, dz: 0.3, aim: 1.68, fov: 16 },
  m2: { dx: 2.0, dy: 1.15, dz: 0, aim: 1.0, fov: 44 },
  m2s: { dx: 0, dy: 1.15, dz: 2.0, aim: 1.0, fov: 44 },
  m2b: { dx: -2.0, dy: 1.15, dz: 0, aim: 1.0, fov: 44 },
  m2b3: { dx: -1.6, dy: 1.25, dz: 1.2, aim: 1.0, fov: 44 },
  m2b3u: { dx: -1.6, dy: 1.7, dz: 1.2, aim: 1.1, fov: 44 },
  m2f: { dx: 2.0, dy: 0.7, dz: 0.3, aim: 0.45, fov: 36 },
  vent: { dx: -0.5, dy: 0.88, dz: 1.3, aim: 0.82, fov: 24 },
  vent2: { dx: 0.3, dy: 0.88, dz: 1.3, aim: 0.82, fov: 24 },
  handup: { dx: 0.8, dy: 1.75, dz: 0.95, aim: 1.68, fov: 26 },
  handph: { dx: 0.9, dy: 1.45, dz: 0.5, aim: 1.15, fov: 26 },
};

// A strap in a train, at the place the right hand goes to, so that the grip can be seen
const strap = new THREE.Group();
{
  const dark = new THREE.MeshBasicMaterial({ color: 0x23272b }), yellow = new THREE.MeshBasicMaterial({ color: 0xd9a92c });
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.17, 0.006), dark);
  band.position.y = 0.085;
  band.rotation.y = 0;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.014), yellow);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2, 6), dark);
  rail.rotation.z = Math.PI / 2;
  rail.position.y = 0.17;
  strap.add(band, bar, rail);
  strap.position.y = 1.62;
  strap.visible = false;
  scene.add(strap);
}
const TITLES = { old: 'before (main)', traveller: 'after' };
async function tile(ctx, who, pose, view, hours, x0, y0, w, h, label) {
  const v = typeof view === 'string' ? VIEWS[view] : view, { at } = people[who];
  for (const k of names) {
    const p = people[k];
    if (p.old) p.old.hide(0), p.old.show(0);
    if (p.avatar) p.avatar.mesh.visible = false;
  }
  const { p, frames, tick } = state(pose, at), one = people[who];
  strap.visible = pose === 'train' || pose === 'brake' || pose === 'start';
  strap.position.set(at.x + STRAP[0], STRAP[1], at.z + STRAP[2]);
  if (one.old) {
    for (let i = 0; i < frames; i++) tick?.(p, i);
    one.old.set(0, p.x, p.y, p.z, p.turn, p.step, p.stride, p.sit, p.air);
    one.old.show(1);
  } else {
    one.avatar.reset();
    for (let i = 0; i < frames; i++) {
      tick?.(p, i);
      one.avatar.draw(p, 0.016);
    }
  }
  renderer.setSize(w, h);
  picture.resize(w, h);
  camera.aspect = w / h;
  camera.fov = v.fov;
  camera.position.set(at.x + v.dx, v.dy, at.z + v.dz);
  camera.lookAt(at.x, v.aim, at.z);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  sky.set(hours);
  shared.uEye.value.set(at.x, 0, at.z);
  shared.uTime.value = 5;
  for (let i = 0; i < 3; i++) {
    light.stale = true;
    light.age = 9;
    light.update(at.x, 0, at.z, sky.dir, 1);
    sky.clouds.update(5, 40, -0.02);
    sky.follow(at.x, 0, at.z);
    picture.draw(scene, camera);
    await new Promise((r) => setTimeout(r, 25));
  }
  ctx.drawImage(renderer.domElement, x0, y0, w, h);
  if (label) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x0, y0, ctx.measureText(label).width + 14, 20);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x0 + 7, y0 + 14);
  }
}

window.avatarView = {
  // who: names of people in the columns. rows: [{ view, pose }]. Gives back a JPEG as a data address.
  async sheet({ who = ['old', 'student'], rows = [{ view: 'front', pose: 'stand' }], hours = 11, w = 300, h = 420, quality = 0.88, labels = true } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = w * who.length;
    canvas.height = h * rows.length;
    const ctx = canvas.getContext('2d');
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < who.length; c++) {
        const { view, pose, h: hh = hours } = rows[r];
        await tile(ctx, who[c], pose, view, hh, c * w, r * h, w, h, labels ? `${TITLES[who[c]] ?? who[c]}  ${view}${pose === 'stand' ? '' : ` ${pose}`}` : '');
      }
    }
    return canvas.toDataURL('image/jpeg', quality);
  },
  // cells: [{ who, view, pose, h }] in a grid of `cols` columns (each cell can be a different view of the same person)
  async grid({ cells, cols = 4, w = 300, hgt = 420, quality = 0.88, labels = true } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = w * cols;
    canvas.height = hgt * Math.ceil(cells.length / cols);
    const ctx = canvas.getContext('2d');
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < cells.length; i++) {
      const { who = 'traveller', view, pose = 'stand', h: hh = 11, label } = cells[i];
      await tile(ctx, who, pose, view, hh, (i % cols) * w, Math.floor(i / cols) * hgt, w, hgt, labels ? label ?? `${TITLES[who] ?? who}  ${view}${pose === 'stand' ? '' : ` ${pose}`}` : '');
    }
    return canvas.toDataURL('image/jpeg', quality);
  },
  async save(name, data) {
    const r = await fetch(`/__save?name=${encodeURIComponent(name)}`, { method: 'POST', body: data });
    return r.text();
  },
  names, people, scene, camera, renderer,
};
window.ready = true;
