// The showroom for the road vehicles, see road.html. It draws only when something changes, so a phone stays cool.

import '../src/core/old.js';
import '@fontsource-variable/signika/index.css';
import '../src/ui/ui.css';
import * as THREE from 'three';
import { LEVELS, handheld } from '../src/core/settings.js';
import { LOOKS } from '../src/life/avatar-dress.js';
import { Avatar } from '../src/life/avatar.js';
import { Fleet } from '../src/life/fleet.js';
import { peopleMaterials } from '../src/life/people.js';
import { MODELS, MODEL_IDS, carShape } from '../src/transit/road/index.js';
import { CityLight } from '../src/world/citylight.js';
import { Picture } from '../src/world/picture.js';
import { shared, tune, useNoise } from '../src/world/shade.js';
import { makeShopArt } from '../src/world/shopart.js';
import { Sky } from '../src/world/sky.js';
import { noise } from '../src/world/spots.js';
import Maker from './road-worker.js?worker';
import { ABOUT } from './road-about.js';

const $ = (what) => document.querySelector(what), holder = $('#view');
const quality = { ...(handheld() ? { ...LEVELS.low, shadows: true, plain: false } : LEVELS.medium), inside: 1e4, shape: 1e4 };
const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, reversedDepthBuffer: true });
holder.append(renderer.domElement);
renderer.shadowMap.enabled = true;
const picture = new Picture(renderer, quality), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 70000);
useNoise(noise());
makeShopArt();
const sky = new Sky(scene, renderer, quality), light = new CityLight(renderer, scene, { shadows: false });
sky.view = quality.view;
const open = new THREE.DataTexture(Uint8Array.of(255, 20, 0, 255), 1, 1);
open.needsUpdate = true;
shared.uOpen.value = open;
shared.uReach.value = quality.reach;

// A street with a pavement at the left of the vehicle, and a depot for all of them: two rows, one behind the other.
const GAP = 3.7, ROW = Math.ceil(MODEL_IDS.length / 2), BAYS = (ROW * GAP) / 2, BACK = -2.5, FRONT = 14.5, GRAIN = 'texture2D(uNoise, vP * 0.21).r';
const flat = (geometry, key, color) => {
  const mesh = new THREE.Mesh(geometry, tune(new THREE.MeshLambertMaterial(), key, { vertexTop: 'varying vec2 vP;', vertex: 'vP = position.xz;', top: 'varying vec2 vP;', color: `vec2 w = fwidth(vP); ${color}` }));
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
};
const plane = () => new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2);
const street = [
  flat(plane(), 'showroom-road', `float line = band((vP.y - 1.75) / 3.5, -0.012, 0.012, w.y / 3.5) * band(vP.x / 9.0, 0.0, 0.4, w.x / 9.0);
    diffuseColor.rgb = mix(vec3(0.09) * (0.8 + 0.4 * ${GRAIN}), vec3(0.6), line);`),
  flat(new THREE.BoxGeometry(600, 0.14, 300).translate(0, 0.07, -151.75), 'showroom-kerb', `float edge = step(-1.95, vP.y), joint = max(band(vP.x / 0.6, -0.01, 0.01, w.x / 0.6), band(vP.y / 0.6, -0.01, 0.01, w.y / 0.6) * (1.0 - edge));
    diffuseColor.rgb = mix(mix(vec3(0.3, 0.29, 0.27), vec3(0.5, 0.36, 0.05), step(-2.55, vP.y)), vec3(0.42), edge) * (0.82 + 0.36 * ${GRAIN}) * (1.0 - 0.35 * joint);`),
];
const depot = [flat(plane(), 'showroom-depot', `float x = vP.x < 0.0 ? vP.x + ${(FRONT - BACK).toFixed(1)} : vP.x;
  float bay = band((vP.y + ${BAYS.toFixed(2)}) / ${GAP.toFixed(1)}, -0.014, 0.014, w.y / ${GAP.toFixed(1)}) * step(${(FRONT - 12.5).toFixed(1)}, x) * step(x, ${(FRONT + 0.3).toFixed(1)}) * step(abs(vP.y), ${(BAYS + 0.1).toFixed(2)});
  diffuseColor.rgb = mix(vec3(0.17, 0.168, 0.16) * (0.8 + 0.4 * ${GRAIN}), vec3(0.62, 0.52, 0.12), bay);`)];
// Where one of them stands in the depot.
const bay = (id, i) => [(i < ROW ? BACK : FRONT) - MODELS[id].length / 2, 0, ((i % ROW) + 0.5) * GAP - BAYS];
const man = new Avatar(scene, peopleMaterials().light, { look: LOOKS.traveller, shadows: true });

// What is seen: one vehicle or all, and from where. yaw 0 is straight ahead of the vehicle, its left side is at the left of the picture then.
// inside: 0 is outside, 1 inside. In a double decker 1 is upstairs and 2 downstairs.
const fleets = {}, now = { id: '', all: false, inside: 0, night: false, lamps: false, yaw: -0.75, pitch: 0.14, near: 1, turning: !matchMedia('(prefers-reduced-motion: reduce)').matches };
let stale = true, last = 0, slow = 0;
const redraw = () => { stale = true; }, decks = () => (MODELS[now.id].height > 3.8 ? 2 : 1);

// head, foot: the free space of the page, dots from above.
function place(w, h, head, foot) {
  const { length = 12, height = 3 } = MODELS[now.id], wide = w / h;
  camera.fov = now.inside ? 68 : 38;
  camera.aspect = wide;
  const tan = Math.tan((camera.fov / 360) * Math.PI);
  if (now.inside) {
    // Somebody stands in the bus, or sits in the car, and looks around.
    const tall = height > 2.4, up = now.inside < decks(), y = up ? 3.5 : tall ? 2.05 : height * 0.74, x = length * (up ? 0.22 : tall ? 0.16 : -0.05);
    camera.position.set(x, y, 0);
    camera.lookAt(x + Math.cos(now.yaw), y - Math.sin(now.pitch - 0.1), Math.sin(now.yaw));
    return [0, 0, 0];
  }
  // So far away that every corner of the box around it fits between the panel above and the buttons below.
  const beside = length < 7, long = now.all ? FRONT : length / 2 + (beside ? 0.2 : 0), half = now.all ? BAYS : MODELS[now.id].width / 2 + (beside ? 1.1 : 0), tall = now.all ? 4.3 : height;
  const cy = Math.cos(now.yaw), sy = Math.sin(now.yaw), cp = Math.cos(now.pitch), sp = Math.sin(now.pitch), free = foot - head;
  let far = 2;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? long : -long, y = i & 2 ? tall / 2 : -tall / 2, z = i & 4 ? half : -half;
    const near = x * cy * cp + y * sp + z * sy * cp, right = Math.abs(z * cy - x * sy), up = Math.abs(y * cp - (x * cy + z * sy) * sp);
    far = Math.max(far, near + right / (tan * wide * 0.95), near + up / (tan * (free / h) * 0.95));
  }
  far *= now.near;
  // The middle of the free space is not the middle of the picture.
  const at = [0, tall / 2, 0], lift = (((head + foot) / 2 - h / 2) / (h / 2)) * tan * far;
  camera.position.set(far * cp * cy, Math.max(0.3, at[1] + far * sp), far * cp * sy);
  camera.lookAt(-lift * sp * cy, at[1] + lift * cp, -lift * sp * sy);
  return at;
}

function draw(time) {
  const w = holder.clientWidth, h = holder.clientHeight, dots = Math.min(window.devicePixelRatio || 1, handheld() ? 1.6 : 2);
  if (!w || !h || !now.id) return;
  renderer.setPixelRatio(dots);
  renderer.setSize(w, h);
  picture.resize(renderer.domElement.width, renderer.domElement.height);
  const narrow = w < 900 || h < 500, at = place(w, h, narrow ? $('.about').getBoundingClientRect().bottom : 24, $('.foot').getBoundingClientRect().top);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  sky.set(now.night ? 20.5 : 15);
  shared.uEye.value.set(...at);
  shared.uTime.value = time / 1000;
  for (const m of street) m.visible = !now.all;
  for (const m of depot) m.visible = now.all;
  const lit = now.night || now.lamps ? 1 : 0, state = { lights: lit, brake: now.lamps ? 1 : 0, signal: now.lamps ? (Math.floor(time / 2400) % 2 ? 1 : -1) : 0, driver: !now.all };
  MODEL_IDS.forEach((id, i) => {
    const fleet = fleets[id];
    if (!fleet) return;
    if (now.all) fleet.add(id, ...bay(id, i), 0, 0, { ...state, color: MODELS[id].colors[0][0] });
    else if (id === now.id) fleet.add(id, 0, 0, 0, 0, 0, state);
    fleet.show(camera);
  });
  man.mesh.visible = !now.inside;
  // He stands at the front door of a bus, and behind a small car, not to hide it.
  const { length, width } = MODELS[now.id];
  man.draw(now.all ? { x: FRONT + 2.2, y: 0, z: 0, turn: Math.PI, step: 0, stride: 0, sit: 0, air: 0, speed: 0, vy: 0, high: 0 } : { x: length < 7 ? 0.1 - length / 2 : length / 2 + 0.3, y: 0.14, z: -width / 2 - (length < 7 ? 1.05 : 1.25), turn: -0.5, step: 0, stride: 0, sit: 0, air: 0, speed: 0, vy: 0, high: 0 }, 0.016);
  light.stale = true;
  light.age = 9;
  light.update(0, 0, 0, sky.dir, 1);
  sky.clouds.update(5, 40, -0.02);
  sky.follow(0, 0, 0);
  picture.draw(scene, camera);
}

function loop(time) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (time - last) / 1000), blinks = now.lamps && !document.hidden;
  if (now.turning && now.id) { now.yaw -= dt * 0.22; stale = true; }
  if (!stale && !(blinks && time - last > 120)) return void (now.turning && (last = time));
  // A slow device does not turn the vehicle by itself.
  if (now.turning && last) { slow = slow * 0.8 + (time - last) * 0.2; if (slow > 90) now.turning = false; }
  last = time;
  stale = false;
  draw(time);
}

// ---------- the vehicles ----------

let maker = null;
const asked = new Map();
try {
  maker = new Maker();
  maker.onmessage = ({ data: { id, lod, made } }) => asked.get(`${id} ${lod}`)?.(made);
  maker.onerror = () => { maker = null; for (const [key, done] of asked) { const [id, lod] = key.split(' '); done(carShape({ id, lod: +lod })); } };
} catch { /* then the page makes them */ }
const shapeOf = (id, lod) => maker ? new Promise((done) => { asked.set(`${id} ${lod}`, done); maker.postMessage({ id, lod }); }) : Promise.resolve(carShape({ id, lod }));
const making = {};
const make = (id) => (making[id] ??= Promise.all([0, 1, 2].map((lod) => shapeOf(id, lod))).then((shapes) => { fleets[id] = new Fleet(scene, quality, shapes, 2, { [id]: MODELS[id] }); redraw(); }));

function tell() {
  const [title, size, where] = document.querySelectorAll('.about > *'), m = MODELS[now.id], about = ABOUT[now.id] ?? {}, metres = (v) => v.toFixed(2).replace(/0$/, '');
  title.textContent = now.all ? 'All together' : about.name ?? m.name;
  size.textContent = now.all ? `${MODEL_IDS.length} vehicles of public transport, all in the same scale.` : `${metres(m.length)} m long, ${metres(m.width)} m wide, ${metres(m.height)} m high`;
  where.textContent = now.all ? 'Tap one of them to see it alone. Made for Klang Valley 3D, not by Rapid KL.' : [about.where, about.guess].filter(Boolean).join(' ');
  for (const b of document.querySelectorAll('.strip button')) b.setAttribute('aria-pressed', !now.all && b.dataset.id === now.id);
  for (const key of ['night', 'lamps', 'inside', 'all']) $(`#${key}`).setAttribute('aria-pressed', !!now[key]);
  $('#inside').textContent = !now.inside || decks() < 2 ? 'Inside' : now.inside < 2 ? 'Upstairs' : 'Downstairs';
  redraw();
}
let wish = 0;
async function show(id) {
  const mine = ++wish;
  await make(id);
  if (mine !== wish) return; // something else was chosen meanwhile
  for (const b of document.querySelectorAll('.tools button')) b.disabled = false;
  Object.assign(now, { id, all: false });
  now.inside = Math.min(now.inside, decks());
  history.replaceState(null, '', `#${id}`);
  document.querySelector(`.strip [data-id="${id}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  tell();
}

$('.strip').innerHTML = MODEL_IDS.map((id) => `<button data-id="${id}">${ABOUT[id]?.short ?? id}</button>`).join('');
$('.strip').onclick = ({ target }) => target.dataset.id && show(target.dataset.id);
for (const b of document.querySelectorAll('.tools button')) b.disabled = true; // until there is a vehicle
$('#night').onclick = () => { now.night = !now.night; tell(); };
$('#lamps').onclick = () => { now.lamps = !now.lamps; tell(); };
$('#inside').onclick = () => { wish++; const inside = (now.inside + 1) % (decks() + 1); Object.assign(now, { inside, all: false, turning: false, yaw: inside ? 0.15 : -0.75, pitch: 0.14 }); tell(); };
$('#all').onclick = async () => { wish++; Object.assign(now, { all: !now.all, inside: 0, turning: false, near: 1, yaw: now.all ? -0.75 : -0.5, pitch: now.all ? 0.14 : 0.5 }); tell(); for (const id of MODEL_IDS) await make(id); };

// ---------- fingers, mouse and keys ----------

const down = new Map(), point = new THREE.Vector3();
let wide = 0, moved = 0;
holder.onpointerdown = (e) => { holder.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]); now.turning = false; wide = 0; if (down.size === 1) moved = 0; };
holder.onpointercancel = (e) => { down.delete(e.pointerId); wide = 0; };
holder.onpointerup = (e) => {
  down.delete(e.pointerId);
  wide = 0;
  if (!now.all || down.size || moved > 8) return;
  const id = under(e.clientX, e.clientY);
  if (id) show(id);
};
// The vehicle in the depot under the finger: the first one whose box a ray from the camera meets. A finger is wide, so if there is none, the boxes grow a little.
const ray = new THREE.Raycaster(), box = new THREE.Box3(), touch = new THREE.Vector2();
function under(px, py, more = 0) {
  ray.setFromCamera(touch.set((px / holder.clientWidth) * 2 - 1, 1 - (py / holder.clientHeight) * 2), camera);
  let best = '', near = Infinity;
  MODEL_IDS.forEach((id, i) => {
    const { length, width, height } = MODELS[id], [x, , z] = bay(id, i), l = length / 2 + more, w = width / 2 + more;
    box.min.set(x - l, 0, z - w);
    box.max.set(x + l, height + more, z + w);
    if (!ray.ray.intersectBox(box, point)) return;
    const d = point.distanceTo(camera.position);
    if (d < near) [best, near] = [id, d];
  });
  return best || (more ? '' : under(px, py, 0.5));
}
// The middle of a vehicle in the depot, on the page: for tests.
const spot = (i) => {
  point.set(...bay(MODEL_IDS[i], i)).setY(MODELS[MODEL_IDS[i]].height / 2).project(camera);
  return [((point.x + 1) / 2) * holder.clientWidth, ((1 - point.y) / 2) * holder.clientHeight];
};
holder.onpointermove = (e) => {
  const was = down.get(e.pointerId);
  if (!was) return;
  const dx = e.clientX - was[0], dy = e.clientY - was[1];
  down.set(e.pointerId, [e.clientX, e.clientY]);
  moved += Math.abs(dx) + Math.abs(dy);
  if (down.size > 1) {
    const [a, b] = down.values(), d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (wide) zoom(wide / d);
    wide = d;
    return;
  }
  turn(dx * (now.inside ? -0.004 : -0.008), dy * (now.inside ? -0.004 : 0.006));
};
holder.onwheel = (e) => { e.preventDefault(); now.turning = false; zoom(Math.exp(e.deltaY * 0.0012)); };
const zoom = (k) => { now.near = Math.min(1.8, Math.max(0.28, now.near * k)); redraw(); };
const turn = (a, b) => { now.yaw += a; now.pitch = Math.min(now.inside ? 0.9 : 1.5, Math.max(now.inside ? -0.7 : -0.02, now.pitch + b)); redraw(); };
addEventListener('keydown', (e) => {
  const step = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
  if (step) { e.preventDefault(); now.turning = false; turn(...step); }
  if (e.key === '+' || e.key === '=') zoom(0.88);
  if (e.key === '-') zoom(1.14);
});
new ResizeObserver(redraw).observe(holder);

async function start() {
  const first = location.hash.slice(1);
  await show(MODELS[first] ? first : MODEL_IDS[0]);
  requestAnimationFrame(loop);
  for (const id of MODEL_IDS) await make(id); // the others, so that they are there at once
  window.showroom = { now, show, spot, under, idle: () => !stale }; // for tests
}
start();
