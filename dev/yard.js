// The yard of the garage: one real car in 3D and everything that it can do. The page around it is garage.js.
//
//   const yard = openYard(holder);   throws where the browser cannot draw in 3D
//   yard.put('saga', movingShape({ id: 'saga' }), 0xe4e2dc);   yard.look('tail');   yard.night(true);
//
// It draws only when something has changed, so that a phone stays cool while somebody reads.

import * as THREE from 'three';
import { LEVELS } from '../src/core/settings.js';
import { middles, partsOf, takeApart } from '../src/life/apart.js';
import { CarMotion } from '../src/life/carmotion.js';
import { MODELS } from '../src/life/carshapes.js';
import { MovingCar } from '../src/life/movingcar.js';
import { CityLight } from '../src/world/citylight.js';
import { Picture } from '../src/world/picture.js';
import { CarMirrors } from '../src/life/carmirrors.js';
import { shared, tune, useNoise } from '../src/world/shade.js';
import { makeShopArt } from '../src/world/shopart.js';
import { Sky } from '../src/world/sky.js';
import { noise } from '../src/world/spots.js';
import { OPENS, PLACES, TILT, fit, outline, outside, slide } from './places.js';
import { Trees } from './trees.js';

const LATE = 4; // seconds that the engine still runs after the car has come to rest
const SIGHT = 24, INSIDE = 68; // degrees, of the whole height of the picture. Narrow, as somebody photographs a car who stands ten metres away: from near by its nose gets big and its tail small
const SHADE = 2.1; // how much brighter the picture is for somebody who sits in the car: the eye gets used to the shade there
const DAY = 10.7, NIGHT = 21; // hours
const LEFT = 0.4; // where the one who looks at the car has the sun: so far to the left behind the back, in radians. On the photos of the first Saga it stood there too
const GAP = 0.3; // metres: nearer than that nobody comes to the car
const ROOM = 26; // metres that the car may drive away from the middle of the yard before the trees come along
const WHITE = new THREE.Color(1, 1, 1);
const STONE = [0.18, 0.168, 0.163]; // how light the yard is
const AROUND = ['apart', 'pieces', 'corner', 'front', 'side', 'back', 'top']; // views of PLACES that also show a car in its pieces

// The edge of a shadow is looked up at five places. From near by, where the light only brushes a surface, that leaves teeth: here at fourteen.
const LOOKS = 14, { ShaderChunk } = THREE, five = /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5[\s\S]*?\) \* 0\.2;/;
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(five, `shadow = 0.0;
  for (int i = 0; i < ${LOOKS}; i++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, ${LOOKS}, phi) * radius, shadowCoord.z)) / ${LOOKS}.0;`);

export function openYard(holder, { still = false, calm = false, each = () => {}, drawn = () => {} } = {}) {
  // One car from near by: its shadow gets a dot every 7 mm instead of every 12 cm, or its edges are steps. For the same reason the shade in corners reaches less far, see picture.js.
  const quality = { ...LEVELS.medium, shadowSize: 2048, reach: 7, close: true }, renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, reversedDepthBuffer: true, preserveDrawingBuffer: still });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  holder.append(renderer.domElement);
  renderer.shadowMap.enabled = true;
  const picture = new Picture(renderer, quality), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(SIGHT, 1, 0.05, 70000);
  useNoise(noise());
  makeShopArt();
  const sky = new Sky(scene, renderer, quality);
  sky.view = quality.view;
  // The sun stands 350 m away, see Sky.follow(). Only what is near the car counts, so its depth is fine enough for a shadow that begins right where a thing stands.
  const { shadow } = sky.sun;
  Object.assign(shadow.camera, { near: 340, far: 360 }).updateProjectionMatrix();
  Object.assign(shadow, { bias: -0.0003, normalBias: 0.01, radius: 2.6 });
  const light = new CityLight(renderer, scene, { shadows: false }), open = new THREE.DataTexture(Uint8Array.of(255, 20, 0, 255), 1, 1);
  open.needsUpdate = true;
  shared.uOpen.value = open;
  shared.uReach.value = quality.reach;

  // A yard of old, light asphalt with joints every 5 m, as on the photos of the first Saga, and grass before the trees. Its triangles are small near the car and grow outwards: with two that reach over the whole
  // yard the depth was so coarse that the ground hid the lower part of the tyres when one looked from low down.
  const ground = new THREE.PlaneGeometry(2, 2, 24, 24).rotateX(-Math.PI / 2), spots = ground.attributes.position, middle = { value: new THREE.Vector2() }, stands = { value: new THREE.Vector4() }, big = { value: new THREE.Vector2() };
  for (let i = 0; i < spots.count; i++) spots.setXYZ(i, 1500 * spots.getX(i) ** 3, 0, 1500 * spots.getZ(i) ** 3);
  const land = new THREE.Mesh(ground, tune(new THREE.MeshLambertMaterial(), 'garage-yard', {
    uniforms: { uMiddle: middle, uStands: stands, uBig: big },
    vertexTop: 'varying vec2 vP;', vertex: 'vP = position.xz;', top: 'varying vec2 vP; uniform vec2 uMiddle, uBig; uniform vec4 uStands;',
    color: `vec2 w = fwidth(vP);
      float joint = max(band(vP.x / 5.0 + 0.5, -0.0024, 0.0024, w.x / 5.0), band(vP.y / 5.0 + 0.5, -0.0024, 0.0024, w.y / 5.0));
      float near = 1.0 - smoothstep(0.004, 0.02, max(w.x, w.y)), far = 1.0 - smoothstep(0.02, 0.12, max(w.x, w.y));
      vec4 wide = texture2D(uNoise, vP * 0.031), grain = texture2D(uNoise, vP * 1.7), dust = texture2D(uNoise, vP * 7.3), fine = texture2D(uNoise, vP.yx * 17.9 + 0.37);
      float light = 0.78 + 0.3 * texture2D(uNoise, vP * 0.21).r + 0.14 * wide.b + far * (0.75 * (grain.g - 0.5) + 0.55 * (grain.b - 0.5)) + near * (0.42 * (dust.r - 0.5) + 0.5 * (fine.g - 0.5) - 0.2 * smoothstep(0.6, 0.78, dust.b) + 0.22 * smoothstep(0.64, 0.82, dust.g));
      vec3 stone = vec3(${STONE.join(', ')}) * light * (1.0 - joint * 0.5);
      float lawn = smoothstep(49.0, 50.5, distance(vP, uMiddle) + wide.r * 3.0);
      diffuseColor.rgb = mix(stone, vec3(0.085, 0.098, 0.032) * (0.7 + 0.6 * texture2D(uNoise, vP * 0.11).g), lawn);`,
    // The car hides much of the sky from the ground beside it, and nearly all of it from the ground below. far: how far a place is outside its edge, below it less than 0
    light: `{
      vec2 d = vP - uStands.xy, q = abs(vec2(d.x * uStands.z + d.y * uStands.w, d.y * uStands.z - d.x * uStands.w)) - uBig + 0.3;
      float far = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3;
      float open = far > 0.0 ? 0.5 + 0.5 * far / sqrt(far * far + 0.7) : max(0.06, 0.5 + 0.5 * far / sqrt(far * far + 0.03));
      skyLeft *= open;
      townLeft *= open;
    }`,
  }));
  land.receiveShadow = true;
  scene.add(land);
  const trees = new Trees(renderer), { wall } = trees;
  scene.add(wall);
  trees.make().then(() => { shownHours = -1; again(); });

  let car = null, mirrors = null, old = null, motion = null, hours = DAY, shownHours = -1, wide = 0, high = 0, tour = null, round = null, last = 0;
  let key = false, late = 0; // has somebody started the engine, and how long it still runs by itself, in seconds
  // turn, up: see PLACES. far: metres from the place one looks at: along (forward), aim (up), out (to the right). from: where the eye is inside the car, null at the place of the driver, sees: how many degrees it sees there
  const eye = { turn: 0.62, up: 0.2, far: 6.6, aim: 0.7, along: 0, out: 0, inside: false, from: null, sees: INSIDE }, goal = { ...eye };
  // place: the view of PLACES that the eye goes to or stands at, there: has it arrived. free: somebody has come closer or gone back, else the whole car stays in the picture. opened: what a view has opened
  let place = null, there = false, name = '', free = false, opened = null;

  // ---------- the car turns, not the one who looks ----------

  // On photos of a car the photographer stays where the light is good and has the car turned. Here it is the same: when somebody looks from another side, the yard turns with the car on it, and the sun, the trees and the
  // eye stay. While it drives nothing turns. spin: how far the yard has turned, in radians. world: where the car stands then. base: a place of the yard (x, z), and where in the world it is (atX, atZ).
  let spin = 0;
  const world = { x: 0, z: 0 }, base = { x: 0, z: 0, atX: 0, atZ: 0 };
  sky.set(DAY);
  const good = Math.atan2(sky.dir.z, sky.dir.x) - LEFT; // the direction in which the eye should stand from the car
  function swing(by) {
    [base.x, base.z, base.atX, base.atZ] = [motion.x, motion.z, world.x, world.z];
    spin += by;
  }
  const amiss = () => { const d = good - motion.turn - spin - eye.turn; return d - Math.round(d / (Math.PI * 2)) * Math.PI * 2; }; // how far it is from there now
  const sunFrom = (turn) => swing(good - motion.turn - turn - spin); // the light for an eye that stands so far around the car, see PLACES
  const settle = (left) => sunFrom(eye.turn + left);
  const driving = () => !!round || motion.go !== 0 || Math.abs(motion.speed) > 0.05;

  // ---------- looking ----------

  const tall = Math.tan((SIGHT * Math.PI) / 360), broad = () => tall * Math.max(0.3, holder.clientWidth / Math.max(1, holder.clientHeight)); // half of what one sees, 1 m away
  const whole = (at) => fit(apart.mode ? apart.edge : car.now, broad(), tall, at);
  // Doors and lids that stand open belong to the car. True when others are open than before.
  function openedNow() {
    const { doors, bonnet, lid } = motion.want, was = car.open;
    car.open = (doors[0] || doors[1] || doors[2] || doors[3] ? 1 : 0) + (bonnet ? 2 : 0) + (lid ? 4 : 0);
    for (let i = 0; i < 3; i++) car.now[i + 1] = car.open & (1 << i) ? car.edges[i] : null;
    return car.open !== was;
  }

  function aimAt({ turn, up, at, see, near = 1.3 }) {
    goal.turn = turn;
    goal.up = up;
    if (!at) return void whole(goal);
    [goal.along, goal.aim, goal.out] = at;
    goal.far = Math.max(near, see / 2 / broad(), (see * 0.62) / 2 / tall);
  }
  // How far one of OPENS or a door (by its number) is to be open. v: from now on so far
  function part(what, v = null) {
    const { want } = motion, list = typeof what === 'number' ? want.doors : want;
    if (v !== null) list[what] = v;
    return list[what];
  }
  // where: a name of PLACES. now: at once, without a way there.
  function look(where, now = calm || still) {
    if (!car) return;
    if (!AROUND.includes(where)) takeOff('');
    const next = PLACES[where](car.model, car.joints), need = next.open ?? null;
    tour = null;
    if (opened !== null && opened !== need) part(opened, 0);
    if (opened !== need) opened = need !== null && part(need) < 0.5 ? need : null;
    if (need !== null) part(need, 1);
    name = where;
    place = next;
    there = false;
    free = !!next.see;
    if (next.inside) {
      Object.assign(eye, { inside: true, turn: next.turn, up: next.up, from: next.from ?? null, sees: next.sees ?? INSIDE });
      place = null;
      if (!driving()) sunFrom(0.45 - LEFT); // the sun shines in from the front, a little from the right
      return;
    }
    if (eye.inside) now = true;
    eye.inside = false;
    if (now) {
      aimAt(place);
      Object.assign(eye, goal, { inside: false });
      if (!driving()) settle(0);
    }
  }
  // Glides to where one wants to look, the short way around.
  const WAYS = ['turn', 'up', 'far', 'aim', 'along', 'out'];
  function glide(dt) {
    if (!openedNow() && there && holder.clientWidth === wide && holder.clientHeight === high) return;
    aimAt(place);
    const k = 1 - Math.exp(-dt * 7), left = driving() ? 0 : amiss();
    eye.turn += Math.round((goal.turn - eye.turn) / (Math.PI * 2)) * Math.PI * 2;
    there = true;
    for (const key of WAYS) {
      const way = goal[key] - eye[key], near = Math.abs(way) < 1e-3;
      eye[key] += near ? way : way * k;
      there &&= near;
    }
    if (driving()) return;
    settle(Math.abs(left) < 1e-3 ? 0 : left * (1 - k));
    there &&= Math.abs(left) < 1e-3;
  }
  // Somebody turns the car or comes closer by hand.
  function turnBy(x, y) {
    if (!car) return;
    if (tour && !round) tour = null;
    place = null;
    if (!eye.inside) name = '';
    const left = amiss();
    eye.turn += x;
    if (!eye.inside && !driving()) settle(left);
    eye.up = Math.max(eye.inside ? -0.6 : TILT[0], Math.min(TILT[1], eye.up + y));
    if (free) clear();
    else if (!eye.inside) { openedNow(); const { far } = eye; whole(eye); eye.far = Math.max(eye.far, far); } // no coming and going while it turns
  }
  // The eye never goes into the car.
  const clear = () => { eye.far = Math.max(eye.far, apart.mode ? GAP * 2 : outside(car.model, eye, GAP)); }; // taken apart there is room between its parts
  // Comes closer (k below 1) or goes back. x, y: the place in the picture that stays where it is, -1 to 1 to the right and up.
  function closer(k, x = 0, y = 0) {
    if (!car || eye.inside) return;
    if (tour && !round) tour = null;
    place = null;
    name = '';
    free = true;
    const { far } = eye, skin = apart.mode ? 0 : outside(car.model, eye);
    eye.far = Math.min(48, skin + Math.max(GAP, (far - skin) * k));
    move(x * broad() * (far - eye.far), y * tall * (far - eye.far));
  }
  // What one looks at stays on the car.
  function move(across, upward) {
    const m = car.model, more = apart.mode ? 1.6 : 0, door = motion.want.doors.some(Boolean) ? 1 : 0, most = (v, half) => Math.max(-half - more, Math.min(half + more, v)); // an open door is beside the car
    slide(eye, across, upward);
    eye.along = most(eye.along, m.length / 2);
    eye.aim = Math.max(0, Math.min(m.height + more, eye.aim));
    eye.out = most(eye.out, m.width / 2 + door);
    clear();
  }

  function stand() {
    const { pose } = motion, w = holder.clientWidth, h = holder.clientHeight, turn = motion.turn + spin, cs = Math.cos(spin), sn = Math.sin(spin), dx = motion.x - base.x, dz = motion.z - base.z;
    const x = (world.x = base.atX + dx * cs - dz * sn), z = (world.z = base.atZ + dx * sn + dz * cs);
    land.rotation.y = -spin;
    land.position.set(base.atX - base.x * cs + base.z * sn, 0, base.atZ - base.x * sn - base.z * cs);
    // The trees come along when the car drives far
    const ax = x - wall.position.x, az = z - wall.position.z, far = Math.hypot(ax, az), pull = far > ROOM ? 1 - ROOM / far : 0;
    wall.position.x += ax * pull;
    wall.position.z += az * pull;
    const mx = wall.position.x - land.position.x, mz = wall.position.z - land.position.z;
    middle.value.set(mx * cs + mz * sn, mz * cs - mx * sn);
    car.group.position.set(x, 0, z);
    stands.value.set(motion.x, motion.z, Math.cos(motion.turn), Math.sin(motion.turn));
    big.value.set(car.model.length / 2 - 0.08, car.model.width / 2 - 0.04);
    car.group.rotation.y = -turn;
    const c = Math.cos(turn), s = Math.sin(turn);
    if (eye.inside) {
      const e = eye.from ?? car.model.eye, a = turn - eye.turn;
      camera.position.set(x + e.x * c - e.z * s, e.y + pose.lift - car.joints.stance.low, z + e.x * s + e.z * c);
      camera.fov = eye.sees;
      camera.lookAt(camera.position.x + Math.cos(a) * Math.cos(eye.up), camera.position.y - Math.sin(eye.up), camera.position.z + Math.sin(a) * Math.cos(eye.up));
    } else {
      const px = x + c * eye.along - s * eye.out, pz = z + s * eye.along + c * eye.out, a = turn + eye.turn, flat = Math.cos(eye.up) * eye.far;
      camera.fov = SIGHT;
      camera.position.set(px + Math.cos(a) * flat, Math.max(0.15, eye.aim + Math.sin(eye.up) * eye.far), pz + Math.sin(a) * flat);
      camera.lookAt(px, eye.aim, pz);
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  // ---------- drawing ----------

  function draw() {
    const w = holder.clientWidth, h = holder.clientHeight;
    if (!car || !w || !h) return;
    if (w !== wide || h !== high) {
      [wide, high] = [w, h];
      renderer.setSize(w, h);
      picture.resize(w, h);
      if (!free && !place && !tour && !eye.inside) whole(eye);
    }
    stand();
    sky.clouds.update(1 / 60, 40, -0.02);
    if (hours !== shownHours) {
      sky.set(shownHours = hours);
      // The light yard throws more light up at the car than a street does
      const { sun, hemi } = sky;
      hemi.groundColor.setRGB(hemi.groundColor.r * 1.25, hemi.groundColor.g * 1.4, hemi.groundColor.b * 1.6);
      // Out in the open there is less light from all sides than between houses, and more from the sun
      if (hours === DAY) { hemi.intensity *= 0.76; sun.intensity *= 1.12; sun.color.lerp(WHITE, 0.55); }
      sky.share();
      trees.draw(sky);
    }
    shared.uEye.value.set(world.x, 0, world.z);
    shared.uTime.value = motion.time;
    // At the wheel the driver would sit in front of the eye.
    const { driver } = motion.pose;
    if (eye.inside) motion.pose.driver = 0;
    takeApart(car.apart, apart.list, apart.now, apart.mode === 'engine', apart.pick);
    car.uniforms.uBare.value = apart.mode === 'engine' ? 1 : apart.now;
    car.show(motion.pose, motion.state);
    motion.pose.driver = driver;
    light.update(world.x, 0, world.z, sky.dir, 1);
    sky.follow(world.x, 0, world.z);
    picture.exposure = eye.inside ? SHADE : 1;
    wall.material.uniforms.uGain.value.setScalar(1);
    if (eye.inside && hours === DAY) wall.material.uniforms.uGain.value.set(5.2, 6.4, 4.6);
    if (picture.count) mirrors?.draw(scene, camera); // from the second picture on: it needs the shadows of the one before
    picture.draw(scene, camera);
    // Only now: the programs of the graphics chip stay because the new car uses them already.
    old?.dispose();
    old = null;
    drawn();
  }

  // ---------- taken apart ----------

  // mode: '' whole, 'car' or 'engine'. now: how far, 0 to 1, want: how far it should be, slow: it goes there by itself,
  // home: and then it is whole again. pick: the one of the list that somebody has chosen, or -1
  const apart = { mode: '', list: [], middles: [], edge: [null], now: 0, want: 0, slow: false, home: false, pick: -1 }, spot = new THREE.Vector3();
  function takeOff(mode) {
    if (!car || mode === apart.mode) return;
    const first = !apart.mode;
    Object.assign(apart, { mode, list: mode ? partsOf(car.model.id, mode, car.shape) : [], home: false, pick: -1 });
    if (!mode) { apart.now = apart.want = 0; again(); return; }
    tour = round = null;
    motion.ready();
    motion.gas = motion.steer = motion.go = 0;
    motion.wiping = key = false;
    apart.middles = middles(car.shape, apart.list);
    apart.edge = [outline(car.shape, null, 240, takeApart(new Float32Array(car.apart.length), apart.list, 1, mode === 'engine'))];
    if (first) Object.assign(apart, { now: calm || still ? 1 : 0, want: 1, slow: true });
    look(mode === 'engine' ? 'pieces' : 'apart');
  }
  // In pieces it does not drive, and nobody sees a gear go in
  const rejoin = () => { if (apart.mode) { takeOff(''); look('corner'); } };
  // All goes back to its place, then it is a whole car again.
  function together() {
    if (calm || still || apart.now < 0.01) { takeOff(''); look('corner'); } else Object.assign(apart, { want: 0, slow: true, home: true, pick: -1 });
  }
  // Where the number of the i-th thing stands: x and y in the picture, 0 to 1, from the upper left corner. z above 1: behind the eye.
  function spotOf(i) {
    const { parts, left } = apart.list[i], o = (parts.length ? parts[0] : left[0]) * 4, [x, y, z] = apart.middles[i], a = car.apart;
    spot.set(x + a[o], y + a[o + 1], z + a[o + 2]).applyMatrix4(car.group.matrixWorld).project(camera);
    spot.x = (spot.x + 1) / 2;
    spot.y = (1 - spot.y) / 2;
    return spot;
  }

  // Is anything else than in the last picture? The numbers are kept, so that this makes nothing new at every picture.
  const seen = new Float64Array(80);
  let slot = 0, other = false, more = 0; // more: so many pictures in any case
  const is = (v) => {
    if (Math.abs(seen[slot] - v) > 1e-5) { seen[slot] = v; other = true; }
    slot++;
  };
  function changed() {
    const { pose: p, state: s } = motion;
    slot = 0;
    other = more > 0 || s.signal !== 0; // the indicators blink
    if (more > 0) more--;
    is(eye.turn); is(eye.up); is(eye.far); is(eye.aim); is(eye.along); is(eye.out); is(eye.inside ? eye.sees : 0);
    is(motion.x); is(motion.z); is(motion.turn); is(spin); is(hours); is(car.hex); is(holder.clientWidth); is(holder.clientHeight);
    for (let i = 0; i < 4; i++) { is(p.doors[i]); is(p.windows[i]); }
    is(p.bonnet); is(p.lid); is(p.mirrors); is(p.flap); is(p.wipe); is(p.steer); is(p.roll); is(p.lean); is(p.dip); is(p.lift); is(p.driver);
    is(s.brake); is(s.signal); is(s.lights); is(apart.now); is(apart.pick); is(apart.list.length); is(p.slip);
    if (car.joints.levers) { is(p.kmh); is(p.revs); is(p.fuel); is(p.heat); is(p.far); is(p.gate); is(p.push); is(p.hand); is(p.clutch); is(p.stop); is(p.gas); is(p.stalk); is(p.lamps); is(p.sweep); is(p.key); is(s.signs); }
    return other;
  }
  // Pictures that are still to come after something new: the sky gets its clouds in a few steps.
  const again = () => { more = 12; };

  function step(dt) {
    if (!car) return;
    if (apart.now !== apart.want) {
      const most = dt * (apart.slow ? 0.4 : 3);
      apart.now += Math.max(-most, Math.min(most, apart.want - apart.now));
      if (apart.now === apart.want) {
        apart.slow = false;
        if (apart.home) { takeOff(''); look('corner'); }
      }
    }
    if (tour) guide(dt);
    else if (place) glide(dt);
    if (round) drive(); else if (!tour || keys.size) hands();
    late = driving() || motion.wish || motion.wheels ? LATE : Math.max(0, late - dt);
    motion.engine = key || late > 0;
    motion.update(dt);
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (car && !still) {
      step(dt);
      if (changed()) draw();
      each();
    }
    requestAnimationFrame(frame);
  }

  // ---------- the tour and the round ----------

  // Everything once, one after the other: [seconds from the start, what happens].
  function show() {
    const w = motion.want;
    motion.ready();
    w.windows.fill(0);
    eye.inside = false;
    free = true;
    place = opened = null;
    name = '';
    const list = [
      [0.4, () => { w.doors[0] = 1; }], [1.0, () => { w.doors[2] = 1; }], [1.6, () => { w.doors[1] = 1; }], [2.2, () => { w.doors[3] = 1; }],
      [4.2, () => w.windows.fill(1)], [7.4, () => w.windows.fill(0)], [10.2, () => { w.doors[2] = w.doors[3] = 0; }], [10.7, () => { w.doors[0] = w.doors[1] = 0; }],
      [12.2, () => { w.bonnet = 1; }], [16.4, () => { w.bonnet = 0; }], [18.2, () => { w.lid = 1; }], [21.8, () => { w.lid = 0; }], [23.4, () => { w.flap = w.mirrors = 1; }], [25.4, () => { w.flap = w.mirrors = 0; }],
      [27, () => { motion.wiping = true; motion.state.lights = 1; }], [29.6, () => { motion.wiping = false; }], [30.4, () => { round = circuit(); }],
    ];
    const views = [[0, 0.95, 0.12, 10.7, 0.7], [6, 1.5, 0.1, 9.7, 0.75], [11.4, 0.45, 0.3, 8.1, 0.8], [13.5, 0.4, 0.55, 5.7, 0.75, 0.9], [17, 0.6, 0.2, 8.7, 0.8], [18.4, 2.8, 0.32, 6.5, 0.85, -0.8], [22.5, 2.6 * Math.sign(car.joints.flap?.side ?? 1), 0.13, 8.7, 0.8], [26, 0.45, 0.12, 8.1, 0.9], [30, 0.8, 0.18, 14.6, 0.6]];
    return { t: 0, next: 0, list, views };
  }
  function guide(dt) {
    tour.t += dt;
    while (tour.next < tour.list.length && tour.list[tour.next][0] <= tour.t) tour.list[tour.next++][1]();
    const { views } = tour, i = views.findLastIndex((v) => v[0] <= tour.t), k = 1 - Math.exp(-dt * 1.6), narrow = Math.max(1, (1.25 * tall) / broad()), left = amiss();
    for (const [n, key] of ['turn', 'up', 'far', 'aim', 'along'].entries()) eye[key] += ((views[i][n + 1] ?? 0) * (key === 'far' ? narrow : 1) - eye[key]) * k;
    eye.out -= eye.out * k;
    if (!driving()) settle(left * (1 - k));
    if (tour.next === tour.list.length && !round) tour = null;
  }

  // First the engine, then the gear, and the hand brake down. Only where one can see it: the other cars pull away at once
  const may = () => !car.joints.levers || Math.abs(motion.speed) > 0.05 || motion.set;
  // A round over the yard, back to the painted bay: straight on, a circle to the right, and a stop. First everything is shut.
  const circuit = () => ({ stage: 0, from: 0 });
  function drive() {
    const m = motion;
    if (round.stage === 0) {
      if (!m.ready()) return;
      m.go = 1;
      if (!may()) return;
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
      if (m.speed < 0.01) { m.brake = m.go = 0; m.turn = round.turn; round = null; }
      else round.stage = 5;
    }
  }

  // ---------- keys and fingers ----------

  const keys = new Set(), on = (k) => (keys.has(k) ? 1 : 0);
  function hands() {
    const go = on('w') - on('s');
    motion.steer = on('d') - on('a');
    motion.brake = on(' ');
    motion.go = go && motion.ready() ? go : 0;
    if (motion.go) motion.flat = go > 0; // who holds the key down has the pedal on the floor
    motion.gas = motion.go && may() ? go : 0;
  }
  const TURNS = { arrowleft: [-0.12, 0], arrowright: [0.12, 0], arrowup: [0, 0.08], arrowdown: [0, -0.08] };
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, dialog') || !car) return;
    if (e.target === holder && TURNS[k]) turnBy(...TURNS[k]);
    else if (e.target === holder && (k === '+' || k === '=')) closer(0.85);
    else if (e.target === holder && k === '-') closer(1.18);
    else if ('wasd'.includes(k) || (k === ' ' && e.target === holder)) {
      if (k !== ' ') {
        tour = round = null;
        rejoin();
      }
      keys.add(k);
    } else return;
    e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  // One finger turns the car, two come closer and move what one looks at.
  const fingers = new Map(), pair = () => { const [p, q] = [...fingers.values()]; return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, gap: Math.max(1, Math.hypot(p[0] - q[0], p[1] - q[1])) }; };
  const inPicture = (x, y) => { const r = holder.getBoundingClientRect(); return [((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2]; };
  holder.addEventListener('pointerdown', (e) => { holder.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); });
  holder.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const before = fingers.size > 1 && pair();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (before) {
      const after = pair(), metres = car && (2 * tall * (eye.far - (apart.mode ? 0 : outside(car.model, eye)))) / Math.max(1, holder.clientHeight); // for each dot of the screen
      closer(before.gap / after.gap, ...inPicture(after.x, after.y));
      if (car && !eye.inside) move((before.x - after.x) * metres, (after.y - before.y) * metres);
    } else turnBy((e.clientX - was[0]) * 0.006, (e.clientY - was[1]) * 0.005);
  });
  for (const kind of ['pointerup', 'pointercancel']) holder.addEventListener(kind, (e) => fingers.delete(e.pointerId));
  holder.addEventListener('wheel', (e) => { e.preventDefault(); closer(Math.exp(Math.max(-250, Math.min(250, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0012), ...inPicture(e.clientX, e.clientY)); }, { passive: false });
  renderer.domElement.addEventListener('webglcontextrestored', () => { shownHours = -1; again(); });

  requestAnimationFrame(frame);

  return {
    eye, look, step, draw, turnBy, closer, sunFrom,
    put(id, shape, hex) {
      if (car) {
        old?.dispose();
        old = car;
        old.group.removeFromParent();
        mirrors?.dispose();
      }
      motion = new CarMotion(id, shape.joints.stance.room);
      key = false;
      late = 0;
      spin = world.x = world.z = base.x = base.z = base.atX = base.atZ = 0;
      wall.position.set(0, 0, 0);
      car = new MovingCar(scene, shape, { color: hex, shadows: true, trees: trees.texture });
      car.hex = hex;
      car.shape = shape;
      mirrors = shape.joints.mirrors ? new CarMirrors(picture, car) : null;
      Object.assign(apart, { mode: '', list: [], now: 0, want: 0, home: false, pick: -1 });
      car.now = [outline(shape), null, null, null];
      car.edges = Object.keys(OPENS).map((part) => outline(shape, part));
      tour = round = opened = null;
      again();
      look('corner', true);
    },
    paint(hex) { car.color(hex); car.hex = hex; },
    night(on) { hours = on ? NIGHT : DAY; again(); },
    tour(on = true) { takeOff(''); round = null; tour = on ? show() : null; },
    round(on = true) { takeOff(''); tour = null; if (on) { round = circuit(); if (free && !eye.inside) look('corner'); } else round = null; }, // somebody who sits in the car stays there
    start(on = true) { rejoin(); key = on; if (!on) { motion.wish = late = 0; tour = round = null; } },
    // The car stays where it is, on rollers, and goes up or down to this gear: 1 to 5, -1 back, 0 for none
    gear(n) { rejoin(); tour = round = null; key = true; motion.flat = false; motion.wish = n; },
    // Through all gears, each up to where the engine is strongest, and then as fast as the car can go
    fast(on = true) { rejoin(); tour = round = null; key ||= on; motion.flat = on; motion.wish = on ? 5 : 0; },
    // The hand brake
    hold(on = true) { rejoin(); motion.want.hand = on ? 1 : 0; if (on) { motion.wish = 0; tour = round = null; } },
    // Takes the car apart, see apart.js. far(v): so far, 0 to 1
    apart: takeOff, together,
    far(v) { Object.assign(apart, { want: v, slow: false, home: false }); },
    pick(i) { apart.pick = i; },
    spotOf,
    get parts() { return apart; },
    get trees() { return trees; },
    get motion() { return motion; },
    get car() { return car; },
    get model() { return MODELS[car?.model.id]; },
    get name() { return name; }, // the view that was chosen last, '' when somebody has turned the car since
    get dark() { return hours === NIGHT; },
    get touring() { return !!tour; },
    get driving() { return !!round; },
    get busy() { return !!(tour || round); },
  };
}
