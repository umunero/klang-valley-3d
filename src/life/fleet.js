// Draws many road vehicles at once: one mesh per model and distance, with a few numbers per car.
// Wheels turn and steer in the vertex shader, and at night the head lamps light the road.
//
// Use it once per frame: add() every vehicle that should be seen, then show(camera).

import * as THREE from 'three';
import { Seen } from '../core/seen.js';
import { geometryOf } from '../world/built.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import { shared, tune } from '../world/shade.js';
import { CAR_GLSL, MODELS, MODEL_IDS, SOLID, carPaint, carShape } from './carshapes.js';
import { CAR_SKY, CAR_TOP, PLAIN_TOP, carLight, plainLight } from './carshine.js';

const GONE = 1500; // metres: beyond this nothing is drawn
const SHADE = 9; // metres that a shadow may be longer than its car
// On weak devices these look like others from far away, so that fewer kinds have to be drawn.
const ALIKE = { hatch: 'sedan', suv: 'sedan', mpv: 'sedan', taxi: 'sedan', pickup: 'sedan', kancil: 'sedan', saga: 'sedan', wira: 'sedan', myvi: 'sedan', bezza: 'sedan', axia: 'sedan', viva: 'sedan', savvy: 'sedan', gen2: 'sedan', waja: 'sedan', inspira: 'sedan', kenari: 'sedan', neo: 'sedan', rusa: 'sedan', arena: 'sedan', delivery: 'bike' };
const STRIDE = 16; // numbers per car given to the graphics card
const QUEUE = 17; // numbers per car waiting for show()
const NONE = {};

const TOP = /* glsl */ `
attribute vec4 aMore; // what the point belongs to and what it turns around
attribute vec4 aAt; // x, y, z, direction
attribute vec4 aPose; // slope of the road, steering, wheel angle, lean of the body
attribute vec4 aState; // brake, indicator, lamps, plate number * 4 + leans * 2 + driver
attribute vec4 aTint; // colour (2 more in the red of a metallic one), nose dip
varying vec4 vCar;
vec2 turned(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
// point: 1 for places, 0 for directions.
vec3 carPose(vec3 p, float point) {
  float part = aMore.w;
  vec3 pivot = aMore.xyz * point;
  float leans = mod(floor(aState.w / 2.0), 2.0);
  bool wheel = part > 0.5 && part < 2.5;
  if (part > 0.5) {
    vec3 q = p - pivot;
    if (wheel) q.xy = turned(q.xy, -aPose.z);
    if (part > 2.5 && part < 3.5) q.yz = turned(q.yz, aPose.y * 2.5);
    else if (part > 1.5 && part < 2.5 || part > 4.5) q.xz = turned(q.xz, aPose.y);
    p = q + pivot;
    if (part > 3.5 && part < 4.5 && mod(aState.w, 2.0) < 0.5) p *= 0.0; // nobody at the wheel
  }
  // A motorbike leans as a whole, a car only its body.
  if (leans > 0.5) p.yz = turned(p.yz, aPose.w);
  else if (!wheel) {
    float h = 0.55 * point;
    p.y -= h;
    p.yz = turned(p.yz, aPose.w);
    p.xy = turned(p.xy, -aTint.w);
    p.y += h;
  }
  p.xy = turned(p.xy, aPose.x);
  p.xz = turned(p.xz, aAt.w);
  return p;
}
`;
const PLACE = 'transformed = carPose(transformed, 1.0) + aAt.xyz;';
const PAINTED = `vWay = vec2(cos(aAt.w), sin(aAt.w));
  vBowl = aMore.w < 0.5 ? aMore.xyz : vec3(0.0);
  vSkin = vec4(aMore.w > 0.5 && aMore.w < 2.5 ? (transformed - aMore.xyz) / aMore.y : transformed, step(1.5, aTint.r));
  vPaint.rgb = mix(vPaint.rgb, vPaint.rgb * vec3(aTint.r - 2.0 * vSkin.w, aTint.gb), aInfo.w / 255.0);
  vCar = vec4(aState.xyz, floor(aState.w / 4.0));
  ${PLACE}`;
const NORMAL = 'objectNormal = carPose(objectNormal, 0.0);';

// Glass stands in the list twice: the first time only the panes that look away from the viewer are drawn, the second time those that look at them.
// Else the windscreen can lie as a dark patch over the rear window through which one sees it.
function twice({ pos, dir, paint, info, uv, more, idx }) {
  const n = pos.length / 3, two = (list) => { const out = new list.constructor(list.length * 2); out.set(list); out.set(list, list.length); return out; };
  const out = { pos: two(pos), dir: two(dir), paint: two(paint), info: two(info), uv: two(uv), more: more && two(more), idx: two(idx) };
  for (let i = 0; i < n; i++) { out.info[i * 4 + 1] = 0; out.info[(n + i) * 4 + 1] = 255; }
  for (let i = idx.length; i < out.idx.length; i++) out.idx[i] += n;
  return out;
}

export const PANE = 'vec4(0.012, 0.022, 0.02, 0.45)'; // the glass of the cars: tinted a little

// The place on the car and whether its paint is metallic, the direction of the car, and the reflector behind the cover of a lamp.
const MORE = 'varying vec4 vSkin; flat varying vec2 vWay; flat varying vec3 vBowl;';

// plain: for weak devices, see plainLight(). There is one material for all solid parts and one for all glass, so no car costs a change of material.
// tint: the glass of all cars, or undefined where every vehicle has its own.
function materials(plain, tint) {
  const solid = richMaterial('fleet', {
    surfaces: ['ribs'], // the box of a lorry, all others are their own
    vertexTop: `${TOP}${MORE}`,
    vertex: PAINTED,
    normal: NORMAL,
    top: `varying vec4 vCar; ${MORE}\n${plain ? PLAIN_TOP : CAR_TOP}${CAR_GLSL}`,
    color: carPaint('vCar', 'step(0.5, vSkin.w)', 'vSkin.xyz'),
    light: plain ? plainLight('vSkin.xyz', 'vBowl') : carLight('vSkin.xyz', 'vWay', 'vBowl'),
  });
  const glass = glassMaterial('fleet', { // the first line: see twice()
    vertexTop: TOP, vertex: PLACE, normal: NORMAL, first: 'if (gl_FrontFacing == (vInfo.y < 0.5)) discard;\n',
    ...(plain ? {} : { top: CAR_SKY, seen: 'carSky(r, 0.0) + carSun(r, uSun)' }), tint,
  });
  const shadow = tune(new THREE.MeshDepthMaterial(), 'fleet-shadow', { vertexTop: TOP, vertex: PLACE });
  return { solid, glass, shadow };
}

// The light of the head lamps on the road: a soft patch that is added to what is there.
export function beams(max) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, 1, 1, 0, 1, 1, 0, -1], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 8), 8);
  data.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(data, 4, 0));
  g.setAttribute('aBeam', new THREE.InterleavedBufferAttribute(data, 4, 4));
  const material = new THREE.ShaderMaterial({
    uniforms: { uNight: shared.uNight },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aAt; attribute vec4 aBeam; // slope, strength, length, half width
      varying vec2 vQ; varying float vPower;
      vec2 turned(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
      void main() {
        vec3 p = vec3(position.x * aBeam.z, 0.05, position.z * aBeam.w * (1.0 + position.x * 1.6));
        p.xy = turned(p.xy, aBeam.x);
        p.xz = turned(p.xz, aAt.w);
        vec4 mv = modelViewMatrix * vec4(p + aAt.xyz, 1.0);
        float away = length(mv.xyz);
        // Roads are drawn a little closer than they are (see roadMaterial), so this is closer still.
        mv.xyz *= 1.0 - 0.009 * clamp(away / 40.0, 0.25, 1.0);
        gl_Position = projectionMatrix * mv;
        vQ = position.xz;
        vPower = aBeam.y * exp(-away / 260.0);
      }`,
    fragmentShader: `uniform float uNight; varying vec2 vQ; varying float vPower;
      void main() {
        // At the edges a dot can lie just outside the patch: a power of less than nothing would spoil the picture.
        float along = smoothstep(0.0, 0.2, vQ.x) * pow(max(1.0 - vQ.x, 0.0), 1.3);
        float across = 1.0 - smoothstep(0.3, 1.0, abs(vQ.y));
        float two = 0.82 + 0.18 * cos(vQ.y * 6.0);
        gl_FragColor = vec4(vec3(1.0, 0.88, 0.66) * along * across * two * vPower * max(uNight, 0.0) * 0.17, 1.0);
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 5;
  return { mesh, data, count: 0 };
}

// The shapes for a Fleet: every model for three distances. shop: the Workshop that makes them.
export const carShapes = (shop) => Promise.all(MODEL_IDS.flatMap((id) => [0, 1, 2].map((lod) => shop.make('car', { id, lod }, carShape))));

export class Fleet {
  // parent: what the meshes are added to. shapes: see carShapes(), they can also come later, see fill(). max: most vehicles per frame.
  // quality.inside: metres up to which cars have an inside and windows to look through.
  // quality.shape: metres up to which they have their exact shape, further away they are very plain.
  // models: which vehicles there are, others than those of the streets: see src/transit/road/index.js.
  constructor(parent, quality, shapes, max = 200, models = MODELS) {
    this.max = max;
    this.quality = quality;
    this.seen = new Seen();
    this.n = 0;
    this.group = new THREE.Group();
    parent.add(this.group);
    this.materials = materials(quality.plain, models === MODELS ? PANE : undefined);
    this.queue = new Float64Array(max * QUEUE);
    const ids = Object.keys(models);
    this.index = Object.fromEntries(ids.map((id, i) => [id, i]));
    this.models = ids.map((id) => models[id]);
    this.fill(shapes);
    this.far = ids.map((id) => Fleet.looks(id, quality.plain, ids) * 3 + 2); // what a model looks like from far away
    this.beams = beams(max);
    this.group.add(this.beams.mesh);
    // What the last show() drew.
    this.stats = { near: 0, mid: 0, far: 0, triangles: 0 };
  }

  // One set of meshes per model and distance.
  fill(shapes) {
    this.sets = shapes.map((shape, i) => this.make(shape, i % 3, this.quality.shadows));
  }

  // The number of the model that this one looks like from far away. ids: all models there are.
  static looks(id, plain, ids = MODEL_IDS) {
    const like = plain ? ids.indexOf(ALIKE[id]) : -1;
    return like < 0 ? ids.indexOf(id) : like;
  }

  make(shape, lod, shadows) {
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(shape.solid ? this.max * STRIDE : 0), STRIDE);
    data.setUsage(THREE.DynamicDrawUsage);
    const set = { data, count: 0, meshes: [], triangles: 0 };
    for (const key of ['solid', 'glass']) {
      if (!shape[key]) continue;
      const g = new THREE.InstancedBufferGeometry(), { index, attributes } = geometryOf(key === 'glass' ? twice(shape[key]) : shape[key]);
      g.index = index;
      for (const a in attributes) g.setAttribute(a, attributes[a]);
      ['aAt', 'aPose', 'aState', 'aTint'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(data, 4, i * 4)));
      const mesh = new THREE.Mesh(g, this.materials[key]);
      mesh.frustumCulled = mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      if (key === 'glass') mesh.renderOrder = 7;
      else if (shadows && lod < 2) {
        mesh.castShadow = true;
        mesh.receiveShadow = lod === 0;
        mesh.customDepthMaterial = this.materials.shadow;
      }
      set.triangles += shape[key].idx.length / 3; // glass counts once
      this.group.add(mesh);
      set.meshes.push(mesh);
    }
    return set;
  }

  // model: an id of MODELS. x, y, z: where the middle of it is, on the road. turn: forward is
  // (cos turn, sin turn) in x and z. slope: angle of the road, nose up is positive.
  // Options, all can be left out:
  //   color   0xrrggbb        steer  front wheels, radians, positive to the right
  //   roll    wheel angle (distance driven / MODELS[model].radius)
  //   brake   0 to 1          signal -1 left, 0 off, 1 right
  //   lights  0 to 1          driver false for an empty vehicle (parked)
  //   bank    lean of the body (of the whole motorbike), positive to the right
  //   dip     nose down       plate  any whole number, its own one: the shirt of the driver and the route of a bus hang on it. The plates are blank
  add(model, x, y, z, turn, slope = 0, o = NONE) {
    const m = this.index[model];
    if (m === undefined || this.n >= this.max) return false;
    const q = this.queue, i = this.n++ * QUEUE;
    const color = o.color ?? this.models[m].colors[0][0];
    const plate = o.plate ?? (color % 9973) + m;
    q[i] = m;
    q[i + 1] = x;
    q[i + 2] = y;
    q[i + 3] = z;
    q[i + 4] = turn;
    q[i + 5] = slope;
    q[i + 6] = o.steer ?? 0;
    q[i + 7] = (o.roll ?? 0) % (Math.PI * 2);
    q[i + 8] = o.bank ?? 0;
    q[i + 9] = o.brake ?? 0;
    q[i + 10] = o.signal ?? 0;
    q[i + 11] = o.lights ?? 0;
    q[i + 12] = (Math.abs(plate | 0) % 100000) * 4 + (this.models[m].leans ? 2 : 0) + (o.driver === false || o.driver === 0 ? 0 : 1);
    q[i + 13] = ((color >> 16) & 255) / 255 + (SOLID.has(color) ? 0 : 2);
    q[i + 14] = ((color >> 8) & 255) / 255;
    q[i + 15] = (color & 255) / 255;
    q[i + 16] = o.dip ?? 0;
    return true;
  }

  // Everything is drawn relative to the camera, so nothing trembles.
  show(camera) {
    const { queue: q, sets, beams: beam, stats, seen } = this, { inside, shape, shadows } = this.quality;
    const eye = camera.position, more = shadows ? SHADE : 1;
    seen.look(camera);
    this.group.position.set(eye.x, eye.y, eye.z);
    for (let s = 0; s < sets.length; s++) sets[s].count = 0;
    beam.count = 0;
    stats.near = stats.mid = stats.far = stats.triangles = 0;
    for (let k = 0; k < this.n; k++) {
      const i = k * QUEUE;
      const x = q[i + 1] - eye.x, y = q[i + 2] - eye.y, z = q[i + 3] - eye.z;
      const d = Math.sqrt(x * x + y * y + z * z);
      if (d > GONE || !seen.has(x, y, z, this.models[q[i]].length / 2 + more)) continue;
      const lod = d < inside ? 0 : d < shape ? 1 : 2;
      if (lod === 0) stats.near++;
      else if (lod === 1) stats.mid++;
      else stats.far++;
      const set = sets[lod === 2 ? this.far[q[i]] : q[i] * 3 + lod];
      const a = set.data.array, j = set.count++ * STRIDE;
      a[j] = x;
      a[j + 1] = y;
      a[j + 2] = z;
      a[j + 3] = q[i + 4];
      a[j + 4] = q[i + 5];
      a[j + 5] = q[i + 6];
      a[j + 6] = q[i + 7];
      a[j + 7] = q[i + 8];
      a[j + 8] = q[i + 9];
      a[j + 9] = q[i + 10];
      a[j + 10] = q[i + 11];
      a[j + 11] = q[i + 12];
      a[j + 12] = q[i + 13];
      a[j + 13] = q[i + 14];
      a[j + 14] = q[i + 15];
      a[j + 15] = q[i + 16];
      const lights = q[i + 11];
      if (lights > 0.02 && lod < 2 && shared.uNight.value > 0.01) this.beam(q[i], x, y, z, q[i + 4], q[i + 5], lights);
    }
    for (let s = 0; s < sets.length; s++) {
      const set = sets[s];
      for (let m = 0; m < set.meshes.length; m++) {
        set.meshes[m].visible = set.count > 0;
        set.meshes[m].geometry.instanceCount = set.count;
      }
      // Only the part that is used goes to the graphics chip.
      if (set.count) {
        set.data.clearUpdateRanges();
        set.data.addUpdateRange(0, set.count * STRIDE);
        set.data.needsUpdate = true;
      }
      stats.triangles += set.count * set.triangles;
    }
    beam.mesh.visible = beam.count > 0;
    beam.mesh.geometry.instanceCount = beam.count;
    if (beam.count) {
      beam.data.clearUpdateRanges();
      beam.data.addUpdateRange(0, beam.count * 8);
      beam.data.needsUpdate = true;
    }
    this.n = 0;
  }

  beam(m, x, y, z, turn, slope, lights) {
    const model = this.models[m], a = this.beams.data.array, j = this.beams.count++ * 8;
    const nose = model.length / 2 - 0.1;
    a[j] = x + Math.cos(turn) * nose;
    a[j + 1] = y + Math.sin(slope) * nose;
    a[j + 2] = z + Math.sin(turn) * nose;
    a[j + 3] = turn;
    a[j + 4] = slope;
    a[j + 5] = lights * (model.leans ? 0.65 : 1);
    a[j + 6] = model.leans ? 9 : 13;
    a[j + 7] = model.leans ? 0.7 : model.width * 0.62;
  }

  // One thing of every kind of surface, for programs.js. The shapes need not be there yet.
  surfaces() {
    const { materials: { solid, glass, shadow }, beams: { mesh }, quality } = this, body = new THREE.Mesh(mesh.geometry, solid);
    body.castShadow = !!quality.shadows;
    body.customDepthMaterial = shadow;
    return [body, new THREE.Mesh(mesh.geometry, glass), mesh];
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => o.geometry?.dispose());
    this.beams.mesh.material.dispose();
    for (const k in this.materials) this.materials[k].dispose();
  }
}
