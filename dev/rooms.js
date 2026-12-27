// The studio for rooms below the ground, see rooms.html. It builds the platforms of one station without the city, with the light
// and the materials of the game, so a change can be seen after a second or two.
//
//   await studio.show({ at: [38.3, 1.52, -4.1], to: 'east', turn: 5, tilt: -1, level: 1 })
//
// at: [along the platform, metres above its floor, across it] as in the files of the stations. to: 'east' looks along u to the smaller
// numbers, 'west' to the larger ones; turn: degrees to the right of that, tilt: degrees up, lean: how much the camera is held at an angle.
// fov: degrees from top to bottom. level: which platform, 0 is the lowest. plain: as on weak devices. train: metres from its place, 0: it stands there.

import * as THREE from 'three';
import { FLOOR } from '../shared/station.js';
import { LEVELS } from '../src/core/settings.js';
import { loadData } from '../src/load.js';
import { ownOf } from '../src/stations/index.js';
import { DOORS, PLATFORM, RAILS, RED } from '../src/stations/bukitbintang/plan.js';
import { room } from '../src/stations/bukitbintang/room.js';
import { roomSurface, paneSurface } from '../src/stations/bukitbintang/mirror.js';
import { rooms } from '../src/stations/bukitbintang/signs.js';
import { arrange } from '../src/stations/boards.js';
import { Network } from '../src/transit/network.js';
import { Signs, posterMap, signMaterial, texture } from '../src/transit/signs.js';
import { Trains, trainShapes } from '../src/transit/trains.js';
import { Build, KIND } from '../src/world/build.js';
import { geometryOf, meshOf } from '../src/world/built.js';
import { CityLight } from '../src/world/citylight.js';
import { glassMaterial, richMaterial } from '../src/world/materials.js';
import { Picture } from '../src/world/picture.js';
import { shared, useNoise } from '../src/world/shade.js';
import { makeShopArt } from '../src/world/shopart.js';
import { Sky } from '../src/world/sky.js';
import { noise } from '../src/world/spots.js';
import { Workshop } from '../src/workshop/index.js';

const quality = { ...LEVELS.high };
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
sky.inside = 1;
const light = new CityLight(renderer, scene, quality);
const open = new THREE.DataTexture(Uint8Array.of(255, 20, 0, 255), 1, 1);
open.needsUpdate = true;
shared.uOpen.value = open;
shared.uReach.value = quality.reach;

// The doors move as in transit/stations.js.
const LEAF_VERTEX = 'attribute vec4 aAt; attribute float aOpen; attribute vec4 aMore;';
const LEAF = `transformed.x += aMore.x * aOpen;
  { float tc = cos(aAt.w), ts = sin(aAt.w); transformed = vec3(transformed.x * tc - transformed.z * ts, transformed.y, transformed.z * tc + transformed.x * ts) + aAt.xyz; }`;
const LEAF_NORMAL = '{ float nc = cos(aAt.w), ns = sin(aAt.w); objectNormal = vec3(objectNormal.x * nc - objectNormal.z * ns, objectNormal.y, objectNormal.z * nc + objectNormal.x * ns); }';
const moving = { vertexTop: LEAF_VERTEX, vertex: LEAF, normal: LEAF_NORMAL };
const canvas = Object.assign(document.createElement('canvas'), { width: room.display.w, height: room.display.h }), blue = texture(canvas);
{
  const g = canvas.getContext('2d');
  g.textBaseline = 'middle';
  room.display.paint(g, canvas.width, canvas.height, room.display.says([[{ to: 'Kwasa Damansara', wait: 0 }, { to: 'Kwasa Damansara', wait: 420 }, { to: 'Kwasa Damansara', wait: 840 }], [{ to: 'Kajang', wait: 200 }, { to: 'Kajang', wait: 620 }]], '15:04'));
}
const materials = {
  room: richMaterial('room', { options: { side: THREE.DoubleSide } }), glass: glassMaterial('station'),
  poster: signMaterial(posterMap()), led: signMaterial(blue, 1.25), leaf: richMaterial('leaf', moving), leafGlass: glassMaterial('leaf', moving),
};

const network = new Network(await loadData('transit.bin'));
const st = network.stations.find((s) => s.codes.KG === 'KG18A' || Object.values(s.codes).includes('KG18A'));
const own = ownOf(st), line = network.lines.find((l) => l.id === 'KG');
if (!own.file.rooms) Object.assign(own.sheets[2], { boards: rooms, plan: arrange(rooms) });

// The platforms as they will stand in the game: both behind the same track, one above the other.
const HIGH = [RAILS.lower, RAILS.upper], EDGE = PLATFORM.doors, BACK = RED, LONG = PLATFORM.u1;
const middles = Array.from({ length: 16 }, (_, i) => (i - 7.5) * DOORS);

let made = null;
function build(plain) {
  if (made?.plain === plain) return;
  for (const m of made?.list ?? []) { scene.remove(m); m.geometry.dispose(); }
  const b = new Build(), g = new Build(), boards = new Signs(), ads = new Signs(), led = new Signs(), below = new Signs(), move = (x, y, z) => [x, y, z];
  b.always = 0.6;
  const s = { edges: [0, 1].map((platform) => ({ platform, side: 1, doors: middles })), st, L: { long: 45.2 } };
  const t = { b, g, plain, boards, signs: boards, rooms: below, ads, led, move, s, st, lit: 0.84, part: own.part, walls: 0, wall() { this.walls++; }, floor() {}, lintel() {} };
  const from = performance.now();
  const tunnel = new Build();
  tunnel.always = 0;
  for (const level of [0, 1]) {
    const F = HIGH[level] + FLOOR;
    for (const _ of room.build(t, { p: { a: () => BACK, b: () => EDGE, edges: [-1, 0] }, F, R: F + 3.9, end: LONG + 0.0, level, columns: [] })) void _;
    // What the game itself builds: the tunnel.
    tunnel.use(0x6f7376, KIND.concrete, { lit: room.tunnel });
    const z = 2.35, near = -1.72, y = HIGH[level];
    tunnel.face([[-70, y - 0.4, z], [70, y - 0.4, z], [70, F + 3.9, z], [-70, F + 3.9, z]].reverse()).face([[-70, F + 3.8, near], [70, F + 3.8, near], [70, F + 3.8, z], [-70, F + 3.8, z]]);
    tunnel.face([[-70, y - 0.4, near], [70, y - 0.4, near], [70, F, near], [-70, F, near]]).face([[-70, y - 0.4, z], [70, y - 0.4, z], [70, y - 0.4, near], [-70, y - 0.4, near]]);
  }
  const ms = performance.now() - from, list = [];
  const put = (m, order = 0) => { if (m) { m.renderOrder = order; scene.add(m); list.push(m); } };
  const place = { st: { x: 0, y: 0, z: 0, tx: 1, tz: 0 }, up: 0, map: own.sheets[2].map(false), ...room.pictures(own.part) };
  put(meshOf(b, plain ? materials.room : (materials.mirror ??= roomSurface(place))));
  put(meshOf(tunnel, materials.room));
  put(boards.mesh(own.lit));
  if (below.idx.length) put(below.mesh(own.below));
  put(ads.mesh(materials.poster));
  put(led.mesh(materials.led));
  if (g.idx.length) put(meshOf(g, materials.glass), 5);
  // The doors, closed. open: metres.
  const solid = new Build(), panes = new Build(), more = (k) => { solid.more = panes.more = [k * 0.94, 0, 0, 0]; };
  room.leaf({ b: solid, g: panes, plain, moves: more, stays: () => more(0) });
  const rows = Float32Array.from([0, 1].flatMap((level) => middles.flatMap((u) => [u, HIGH[level] + FLOOR, EDGE + 0.03, 0])));
  doors = new THREE.InstancedBufferAttribute(new Float32Array(32), 1);
  for (const [made2, material, order] of [[solid, materials.leaf, 0], [panes, plain ? materials.leafGlass : (materials.pane ??= paneSurface(place, moving)), 6]]) {
    const q = geometryOf(made2), i = new THREE.InstancedBufferGeometry();
    i.index = q.index;
    for (const a in q.attributes) i.setAttribute(a, q.attributes[a]);
    i.setAttribute('aAt', new THREE.InstancedBufferAttribute(rows, 4));
    i.setAttribute('aOpen', doors);
    i.instanceCount = 32;
    const m = new THREE.Mesh(i, material);
    m.frustumCulled = false;
    put(m, order);
  }
  made = { plain, list, ms: +ms.toFixed(1), triangles: b.idx.length / 3, glass: g.idx.length / 3, walls: t.walls };
}
let doors = null;

let trains = null;
async function train(level, away, ey) {
  if (!trains) {
    const shop = new Workshop();
    trains = new Trains(network, { group: scene }, quality, await trainShapes(network, shop));
    shop.close();
  }
  trains.group.position.copy(ey);
  const f = trains.fleets[line.family];
  for (let c = 0; c < line.cars; c++) {
    const x = (c - (line.cars - 1) / 2) * line.carLen + away, last = c === 0, first = c === line.cars - 1, group = (last || first ? f.end : f.mid)[0];
    const at = [x - ey.x, HIGH[level] - ey.y, -ey.z], doors = away === 0 ? 1 : 0;
    if (last) group.add(...at, Math.PI, 0, doors, 0, -1, line.tint);
    else group.add(...at, 0, 0, 0, doors, 1, line.tint);
  }
  for (const k of Object.values(trains.fleets)) for (const l of Object.values(k)) for (const one of l) one.show();
}

async function show(v) {
  const { at = [38.3, 1.55, -4.1], to = 'east', turn = 0, tilt = 0, lean = 0, fov = 50, w = 960, h = 720, level = 1, hours = 15, plain = false } = v;
  build(plain);
  camera.position.set(at[0], HIGH[level] + FLOOR + at[1], at[2]);
  camera.fov = fov;
  camera.aspect = w / h;
  renderer.setSize(w, h);
  picture.resize(w, h);
  // u is x here and v is z: 'east' looks along -x.
  const a = (turn * Math.PI) / 180, e = (tilt * Math.PI) / 180, k = to === 'east' ? -1 : 1, ahead = [k * Math.cos(a), k * Math.sin(a)];
  camera.up.set(0, 1, 0);
  camera.lookAt(at[0] + ahead[0] * Math.cos(e), camera.position.y + Math.sin(e), at[2] + ahead[1] * Math.cos(e));
  camera.rotateZ((-lean * Math.PI) / 180);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  doors.array.fill(v.open ?? 0);
  doors.needsUpdate = true;
  sky.set(hours);
  shared.uEye.value.copy(camera.position);
  if (v.train !== undefined) await train(level, v.train, camera.position);
  else if (trains) for (const k2 of Object.values(trains.fleets)) for (const l of Object.values(k2)) for (const one of l) one.show();
  for (let i = 0; i < 3; i++) {
    shared.uTime.value = 5;
    light.stale = true;
    light.age = 9;
    light.update(0, 0, 0, sky.dir, 1);
    picture.draw(scene, camera);
  }
  return renderer.domElement.toDataURL('image/jpeg', v.quality ?? 0.9);
}

window.studio = {
  camera, scene, renderer, own, network,
  show: async (v) => (await show(v)).length,
  picture: show,
  info: () => ({ ...made, list: made?.list.length, calls: renderer.info.render.calls }),
};
window.ready = true;
