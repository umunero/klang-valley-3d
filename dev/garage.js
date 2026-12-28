// The garage: one real car on a yard, and a button for everything that moves. Drag to look around, wheel or two fingers to come closer,
// arrow keys or W A S D to drive. In the console: garage.

import * as THREE from 'three';
import { LEVELS } from '../src/core/settings.js';
import { CarMotion } from '../src/life/carmotion.js';
import { canMove, movingShape } from '../src/life/carparts.js';
import { MODELS, MODEL_IDS } from '../src/life/carshapes.js';
import { MovingCar } from '../src/life/movingcar.js';
import { CityLight } from '../src/world/citylight.js';
import { Picture } from '../src/world/picture.js';
import { shared, tune, useNoise } from '../src/world/shade.js';
import { makeShopArt } from '../src/world/shopart.js';
import { Sky } from '../src/world/sky.js';
import { noise } from '../src/world/spots.js';

const quality = LEVELS.medium, holder = document.querySelector('#view'), desk = document.querySelector('#desk');
const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, reversedDepthBuffer: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
holder.append(renderer.domElement);
renderer.shadowMap.enabled = true;
const picture = new Picture(renderer, quality), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.05, 70000);
useNoise(noise());
makeShopArt();
const sky = new Sky(scene, renderer, quality);
sky.view = quality.view;
const light = new CityLight(renderer, scene, { shadows: false }), open = new THREE.DataTexture(Uint8Array.of(255, 20, 0, 255), 1, 1);
open.needsUpdate = true;
shared.uOpen.value = open;
shared.uReach.value = quality.reach;

// A yard of concrete with joints every 5 m, and a painted bay
const land = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), tune(new THREE.MeshLambertMaterial(), 'garage-yard', {
  vertexTop: 'varying vec2 vP;', vertex: 'vP = position.xz;', top: 'varying vec2 vP;',
  color: `vec2 w = fwidth(vP);
    float joint = max(band(vP.x / 5.0 + 0.5, -0.003, 0.003, w.x / 5.0), band(vP.y / 5.0 + 0.5, -0.003, 0.003, w.y / 5.0));
    float bay = max(once(abs(vP.y), 1.5, 1.6, w.y) * step(abs(vP.x), 2.8), once(vP.x, -2.8, -2.7, w.x) * step(abs(vP.y), 1.6));
    vec3 stone = vec3(0.27, 0.262, 0.245) * (0.72 + 0.4 * texture2D(uNoise, vP * 0.21).r + 0.2 * texture2D(uNoise, vP * 0.031).b);
    diffuseColor.rgb = mix(stone * (1.0 - joint * 0.5), vec3(0.6), bay * 0.8);`,
}));
land.receiveShadow = true;
scene.add(land);

const NAMES = { kancil: 'Kancil', saga: 'Saga', wira: 'Wira', myvi: 'Myvi', bezza: 'Bezza', axia: 'Axia', viva: 'Viva', savvy: 'Savvy', gen2: 'Gen-2', waja: 'Waja', inspira: 'Inspira', kenari: 'Kenari', neo: 'Satria Neo', rusa: 'Rusa', arena: 'Arena', newsaga: 'Saga 2025' }, IDS = MODEL_IDS.filter(canMove).reverse();
const shapes = {}, keys = new Set();
let car, motion, hours = 15, tour = null, round = null, buttons = [];
const eye = { turn: 0.75, up: 0.26, far: 6.6, aim: 0.7, along: 0, inside: false }; // along: how far in front of the middle of the car one looks

function take(id) {
  const color = car?.model.id === id ? car.hex : MODELS[id].colors[id === 'saga' ? 1 : id === 'wira' ? 2 : id === 'kancil' ? 2 : 0][0];
  car?.dispose();
  motion = new CarMotion(id);
  car = new MovingCar(scene, (shapes[id] ??= movingShape({ id })), { color, shadows: true });
  car.hex = color;
  tour = round = null;
  build();
}
const paint = (hex) => { car.color(hex); car.hex = hex; };

// ---------- buttons ----------

function build() {
  desk.textContent = '';
  buttons = [];
  const group = (name, ...list) => {
    const set = document.createElement('fieldset'), title = document.createElement('legend');
    title.textContent = name;
    set.append(title);
    for (const [label, press, on, more] of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.addEventListener('click', () => { press(); mark(); });
      if (more?.hex !== undefined) {
        b.className = 'paint';
        b.style.background = `#${more.hex.toString(16).padStart(6, '0')}`;
        b.setAttribute('aria-label', label);
      } else b.textContent = label;
      if (more?.id) b.id = more.id;
      if (on) buttons.push([b, on]);
      set.append(b);
    }
    desk.append(set);
  };
  const w = motion.want, flip = (o, k) => [() => { tour = null; o[k] = o[k] > 0.5 ? 0 : 1; }, () => o[k] > 0.5], all = (list) => [() => { tour = null; list.fill(list.every((v) => v > 0.5) ? 0 : 1); }, () => list.every((v) => v > 0.5)];
  const look = (name, set) => [name, () => Object.assign(eye, { inside: false, aim: 0.7, along: 0 }, set)];
  group('Car', ...IDS.map((id) => [NAMES[id] ?? id, () => take(id), () => car.model.id === id]));
  group('Colour', ...car.model.colors.map(([hex], i) => [`Colour ${i + 1}`, () => paint(hex), () => car.hex === hex, { hex }]));
  group('Show', ['Show everything', () => { tour = tour ? null : show(); }, () => !!tour, { id: 'tour' }], ['Drive a round', () => { tour = null; round = round ? null : circuit(); }, () => !!round]);
  const sides = ['Front right', 'Front left', 'Rear right', 'Rear left'].slice(0, car.joints.doors.length * 2); // a car with three doors has none at the back
  group('Doors', ['All doors', ...all(w.doors)], ...sides.map((name, i) => [name, ...flip(w.doors, i)]));
  group('Windows', ['All windows', ...all(w.windows)], ...sides.slice(0, car.joints.glass.length * 2).map((name, i) => [name, ...flip(w.windows, i)]));
  group('Open', ['Bonnet', ...flip(w, 'bonnet')], [car.joints.hatch || car.joints.bed ? 'Tailgate' : 'Boot', ...flip(w, 'lid')], ['Petrol flap', ...flip(w, 'flap')], ['Fold mirrors', ...flip(w, 'mirrors')]);
  const s = motion.state;
  group('Lamps and wipers', ['Wipers', () => { motion.wiping = !motion.wiping; }, () => motion.wiping], ['Lamps', () => { s.lights = s.lights ? 0 : 1; }, () => !!s.lights], ['Left', () => { motion.signal = motion.signal === -1 ? 0 : -1; }, () => motion.signal === -1], ['Right', () => { motion.signal = motion.signal === 1 ? 0 : 1; }, () => motion.signal === 1],
    ['Driver', () => { motion.pose.driver = motion.pose.driver ? 0 : 1; }, () => !!motion.pose.driver], ['Night', () => { hours = hours === 15 ? 21 : 15; }, () => hours === 21]);
  group('Look', look('Front', { turn: 0.6, up: 0.2, far: 6.4 }), look('Side', { turn: Math.PI / 2, up: 0.12, far: 7 }), look('Back', { turn: 2.6, up: 0.2, far: 6.4 }), look('Engine', { turn: 0.45, up: 0.62, far: 3.4, aim: 0.75, along: 0.9 }), look('Boot', { turn: Math.PI - 0.25, up: 0.42, far: 3.8, aim: 0.85, along: -0.9 }), ['Driver’s seat', () => { eye.inside = !eye.inside; eye.turn = 0; eye.up = 0.08; }, () => eye.inside]);
  mark();
}
const mark = () => { for (const [b, on] of buttons) if (b.getAttribute('aria-pressed') !== String(on())) b.setAttribute('aria-pressed', String(on())); };

// ---------- the tour and the round ----------

// Everything once, one after the other: [seconds from the start, what happens].
function show() {
  const w = motion.want;
  motion.ready();
  w.windows.fill(0);
  eye.inside = false;
  const list = [
    [0.4, () => { w.doors[0] = 1; }], [1.0, () => { w.doors[2] = 1; }], [1.6, () => { w.doors[1] = 1; }], [2.2, () => { w.doors[3] = 1; }],
    [4.2, () => w.windows.fill(1)], [7.4, () => w.windows.fill(0)], [10.2, () => { w.doors[2] = w.doors[3] = 0; }], [10.7, () => { w.doors[0] = w.doors[1] = 0; }],
    [12.2, () => { w.bonnet = 1; }], [16.4, () => { w.bonnet = 0; }], [18.2, () => { w.lid = 1; }], [21.8, () => { w.lid = 0; }], [23.4, () => { w.flap = w.mirrors = 1; }], [25.4, () => { w.flap = w.mirrors = 0; }],
    [27, () => { motion.wiping = true; motion.state.lights = 1; }], [29.6, () => { motion.wiping = false; }], [30.4, () => { round = circuit(); }],
  ];
  const views = [[0, 0.95, 0.24, 6.6, 0.7], [6, 1.5, 0.2, 6, 0.75], [11.4, 0.45, 0.4, 5, 0.8], [13.5, 0.4, 0.6, 3.5, 0.75, 0.9], [17, 0.6, 0.35, 5.4, 0.8], [18.4, 2.8, 0.4, 4, 0.85, -0.8], [22.5, 2.6 * Math.sign(car.joints.flap?.side ?? 1), 0.25, 5.4, 0.8], [26, 0.45, 0.22, 5, 0.9], [30, 0.8, 0.3, 9, 0.6]];
  return { t: 0, next: 0, list, views };
}
function guide(dt) {
  tour.t += dt;
  while (tour.next < tour.list.length && tour.list[tour.next][0] <= tour.t) tour.list[tour.next++][1]();
  const { views } = tour, i = views.findLastIndex((v) => v[0] <= tour.t), k = 1 - Math.exp(-dt * 1.6);
  for (const [n, name] of ['turn', 'up', 'far', 'aim', 'along'].entries()) eye[name] += ((views[i][n + 1] ?? 0) - eye[name]) * k;
  if (tour.next === tour.list.length && !round) tour = null;
}

// A round over the yard, back to the painted bay: straight on, a circle to the right, and a stop. First everything is shut.
const circuit = () => ({ stage: 0, from: 0 });
function drive() {
  const m = motion;
  if (round.stage === 0) {
    if (!m.ready()) return;
    m.pose.driver = 1;
    round = { stage: 1, x: m.x, z: m.z, turn: m.turn };
  }
  // The way: 14 m ahead, half a circle of 7 m, 28 m back, another half circle, and 14 m to where it began.
  const R = 7, L = 14, c = Math.cos(round.turn), s = Math.sin(round.turn), dx = m.x - round.x, dz = m.z - round.z, a = dx * c + dz * s, b = dz * c - dx * s, head = m.turn - round.turn;
  const legs = [[a > L, 0, 0], [a < L && b > R, 1, 0], [a < -L, Math.PI, 2 * R], [a > -L && b < R, 1, 0], [a > -0.75, Math.PI * 2, 0]], [done, to, line] = legs[round.stage - 1];
  if (round.stage % 2 === 0) m.steer = Math.atan(m.base / R) / 0.58 * (1 + (m.speed / 8) ** 2) * 1.04;
  else { const off = (round.stage === 3 ? -(b - line) : b - line); m.steer = Math.max(-1, Math.min(1, ((to - head) - Math.atan(off * 0.35)) * 2.2)); }
  const bend = round.stage % 2 === 0, near = round.stage === 5 ? Math.max(0, -0.35 - a) : 99, top = Math.min(bend ? 5.6 : 9, Math.sqrt(near * 2 * 2.6), round.stage === 1 && a > 6 ? 6 : 99, round.stage === 3 && a < -6 ? 6 : 99);
  m.gas = m.speed < top - 0.3 ? 1 : 0;
  m.brake = m.speed > top + 0.2 ? Math.min(0.75, (m.speed - top) * 0.6) : 0;
  if (done) round.stage++;
  if (round.stage > 5 || (round.stage === 5 && near < 0.02)) {
    m.gas = m.steer = 0;
    m.brake = 1;
    if (m.speed < 0.01) { m.brake = 0; m.turn = round.turn; round = null; }
    else round.stage = 5;
  }
}

function hands() {
  const on = (...names) => names.some((k) => keys.has(k)), go = on('arrowup', 'w'), back = on('arrowdown', 's'), left = on('arrowleft', 'a'), right = on('arrowright', 'd');
  motion.steer = right - left;
  motion.gas = 0;
  motion.brake = on(' ') ? 1 : 0;
  if ((go || back) && motion.ready()) motion.gas = go - back;
}

// ---------- looking ----------

function place() {
  const { x, z, turn, pose } = motion, w = holder.clientWidth, h = holder.clientHeight;
  car.group.position.set(x, 0, z);
  car.group.rotation.y = -turn;
  const c = Math.cos(turn), s = Math.sin(turn);
  if (eye.inside) {
    const e = car.model.eye, a = turn - eye.turn;
    camera.position.set(x + e.x * c - e.z * s, e.y + pose.lift, z + e.x * s + e.z * c);
    camera.fov = 62;
    camera.lookAt(camera.position.x + Math.cos(a) * Math.cos(eye.up), camera.position.y - Math.sin(eye.up), camera.position.z + Math.sin(a) * Math.cos(eye.up));
  } else {
    const px = x + c * eye.along, pz = z + s * eye.along, a = turn + eye.turn, far = eye.far * Math.max(1, 1.25 / Math.max(0.3, w / h)), flat = Math.cos(eye.up) * far;
    camera.fov = 38;
    camera.position.set(px + Math.cos(a) * flat, Math.max(0.15, eye.aim + Math.sin(eye.up) * far), pz + Math.sin(a) * flat);
    camera.lookAt(px, eye.aim, pz);
  }
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

let wide = 0, high = 0, shownHours = -1;
function draw() {
  const w = holder.clientWidth, h = holder.clientHeight;
  if (w !== wide || h !== high) {
    [wide, high] = [w, h];
    renderer.setSize(w, h);
    picture.resize(w, h);
  }
  place();
  if (hours !== shownHours) sky.set(shownHours = hours);
  shared.uEye.value.set(motion.x, 0, motion.z);
  shared.uTime.value = motion.time;
  // At the wheel the driver would sit in front of the eye.
  const driver = motion.pose.driver;
  if (eye.inside) motion.pose.driver = 0;
  car.show(motion.pose, motion.state);
  motion.pose.driver = driver;
  light.stale = true;
  light.age = 9;
  light.update(motion.x, 0, motion.z, sky.dir, 1);
  sky.follow(motion.x, 0, motion.z);
  picture.draw(scene, camera);
}
function step(dt) {
  if (tour) guide(dt);
  if (round) drive(); else if (!tour || keys.size) hands();
  motion.engine = !!round || Math.abs(motion.speed) > 0.05;
  motion.update(dt);
  sky.clouds.update(dt, 40, -0.02);
}

const fingers = new Map();
holder.addEventListener('pointerdown', (e) => { holder.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); });
holder.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId);
  if (!was) return;
  const gap = () => { const [p, q] = [...fingers.values()]; return Math.hypot(p[0] - q[0], p[1] - q[1]); }, before = fingers.size > 1 ? gap() : 0;
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size > 1) { closer(before / Math.max(1, gap())); return; }
  if (tour && !round) tour = null;
  eye.turn += (e.clientX - was[0]) * 0.006;
  eye.up = Math.max(eye.inside ? -0.6 : -0.05, Math.min(1.45, eye.up + (e.clientY - was[1]) * 0.005));
});
for (const name of ['pointerup', 'pointercancel']) holder.addEventListener(name, (e) => fingers.delete(e.pointerId));
const closer = (k) => { eye.far = Math.max(2, Math.min(30, eye.far * k)); };
holder.addEventListener('wheel', (e) => { e.preventDefault(); closer(Math.exp(e.deltaY * 0.001)); }, { passive: false });
const DRIVING = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.target instanceof HTMLButtonElement && k === ' ') return;
  if (![...DRIVING, ' '].includes(k)) return;
  e.preventDefault();
  if (DRIVING.includes(k)) tour = round = null;
  keys.add(k);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

take(new URLSearchParams(location.search).get('car') in NAMES ? new URLSearchParams(location.search).get('car') : 'kancil');
document.querySelector('#wait').remove();
let last = 0, still = new URLSearchParams(location.search).has('still');
if (still) document.body.classList.add('bare');
function frame(now) {
  if (!still) {
    step(Math.min(0.1, (now - last) / 1000));
    draw();
    mark();
  }
  last = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// For tests and films: ?still stops the clock, step() and draw() move it by hand
window.garage = { eye, take, paint, step, draw, get motion() { return motion; }, get car() { return car; }, get busy() { return !!(tour || round); }, tour: () => { tour = show(); }, round: () => { round = circuit(); }, night: (on) => { hours = on ? 21 : 15; } };
window.ready = true;
