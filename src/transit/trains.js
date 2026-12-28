// Draws every train near the player and knows where their doors are.

import * as THREE from 'three';
import { Seen } from '../core/seen.js';
import { geometryOf } from '../world/built.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import { tune } from '../world/shade.js';
import { fixed } from '../world/shortway.js';
import { LOOKS, familyOf, kindOf, kindsOf } from './cars.js';
import { DOORWAYS } from './network.js';

const FASTEST = 95; // m/s at which a train and the player can come closer to each other
const MAX = [16, 40, 90]; // cars that can be drawn at the same time: with all details, simple, from far away

const TOP = `attribute vec4 aAt, aTilt, aMore; attribute vec3 aTint; varying vec2 vLamp;`;
// aAt: x, y, z, direction. aTilt: slope, left doors, right doors, lamps (1 front, -1 back).
const PLACE = `{
  float open = aMore.y < 0.0 ? aTilt.y : aTilt.z;
  transformed.x += aMore.x * open;
  transformed.z += aMore.y * 0.045 * min(1.0, open * 6.0);
  float pc = cos(aTilt.x), ps = sin(aTilt.x);
  transformed = vec3(transformed.x * pc - transformed.y * ps, transformed.x * ps + transformed.y * pc, transformed.z);
  float tc = cos(aAt.w), ts = sin(aAt.w);
  transformed = vec3(transformed.x * tc - transformed.z * ts, transformed.y, transformed.z * tc + transformed.x * ts) + aAt.xyz;
}`;
const PAINT = `vPaint.rgb = mix(vPaint.rgb, vPaint.rgb * aTint, aInfo.w / 255.0);
  vLamp = vec2(aMore.w, 0.0);
  if (aMore.z > 0.5) { vPaint.rgb = aTilt.w > 0.0 ? vec3(1.0, 0.97, 0.9) : vec3(0.9, 0.05, 0.03); vPaint.a = aTilt.w > 0.0 ? 1.0 : 0.8; }`;
const NORMAL = `{ float nc = cos(aAt.w), ns = sin(aAt.w); objectNormal = vec3(objectNormal.x * nc - objectNormal.z * ns, objectNormal.y, objectNormal.z * nc + objectNormal.x * ns); }`;

const ROW = 11; // numbers for every car: place and turn 4, slope, doors and lamps 4, colour 3

class Fleet {
  constructor(group, shapes, max, materials, shadows) {
    this.max = max;
    this.n = 0;
    // All in one list, so that it is sent in one go.
    const rows = (this.rows = new THREE.InstancedInterleavedBuffer(new Float32Array(max * ROW), ROW));
    rows.setUsage(THREE.DynamicDrawUsage);
    this.used = { start: 0, count: 0 }; // the part of it that is sent
    rows.updateRanges.push(this.used);
    rows.clearUpdateRanges = () => {}; // three.js would empty the list after every picture, and it would have to be made anew
    const at = new THREE.InterleavedBufferAttribute(rows, 4, 0), tilt = new THREE.InterleavedBufferAttribute(rows, 4, 4), tint = new THREE.InterleavedBufferAttribute(rows, 3, 8);
    this.meshes = [];
    for (const [k, material] of [['solid', materials.solid], ['glass', materials.glass]]) {
      if (!shapes[k]) continue;
      const g = fixed(new THREE.InstancedBufferGeometry()), { index, attributes } = geometryOf(shapes[k]);
      g.index = index;
      for (const a in attributes) g.setAttribute(a, attributes[a]);
      g.setAttribute('aAt', at);
      g.setAttribute('aTilt', tilt);
      g.setAttribute('aTint', tint);
      const m = new THREE.Mesh(g, material);
      m.frustumCulled = m.matrixAutoUpdate = false;
      if (k === 'glass') m.renderOrder = 7;
      else if (shadows) {
        m.castShadow = m.receiveShadow = true;
        m.customDepthMaterial = materials.shadow;
      }
      group.add(m);
      this.meshes.push(m);
    }
    this.show(); // nobody is there yet
  }

  add(x, y, z, turn, slope, left, right, lamps, tint) {
    if (this.n >= this.max) return;
    const a = this.rows.array, i = this.n++ * ROW;
    a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = turn;
    a[i + 4] = slope; a[i + 5] = left; a[i + 6] = right; a[i + 7] = lamps;
    a[i + 8] = (tint >> 16) / 255; a[i + 9] = ((tint >> 8) & 255) / 255; a[i + 10] = (tint & 255) / 255;
  }

  show() {
    for (const m of this.meshes) {
      m.visible = this.n > 0;
      m.geometry.instanceCount = this.n;
    }
    if (this.n) {
      this.used.count = this.n * ROW;
      this.rows.needsUpdate = true;
    }
    this.n = 0;
  }
}

const p0 = [0, 0, 0], p1 = [0, 0, 0];

// The shapes for all Trains: { kind: { end, mid } }, each for three distances. A line has one kind of train, or two (kindsOf()). Two kinds
// differ only in the face, so they have the same middle cars: made once, and drawn from one list. shop: the Workshop that makes them.
export async function trainShapes(network, shop) {
  const all = {}, waits = [];
  for (const line of network.lines) {
    const family = familyOf(line.id);
    for (const kind of kindsOf(family)) {
      if (all[kind]) continue;
      const cars = (all[kind] = {}), size = { len: line.carLen, width: line.width, doors: DOORWAYS[line.id], look: LOOKS[kind] };
      for (const [key, end] of kind === family ? [['end', true], ['mid', false]] : [['end', true]]) {
        const shapes = MAX.map((_, level) => shop.make('train', { ...size, end, plain: level > 0, far: level > 1 }));
        waits.push(Promise.all(shapes).then((list) => (cars[key] = list)));
      }
    }
  }
  await Promise.all(waits);
  for (const line of network.lines) for (const kind of kindsOf(familyOf(line.id))) all[kind].mid ??= all[familyOf(line.id)].mid;
  return all;
}

// The surfaces of trains, made before there is a train, see trackSurfaces() in track.js.
export const trainSurfaces = () => ({
  solid: richMaterial('car', { vertexTop: TOP, vertex: PLACE + PAINT, normal: NORMAL, top: 'varying vec2 vLamp;',
    color: `if (vLamp.x > 0.5) {
      // Trains far away: doors and windows are only painted.
      float x = vM.x / 2.8;
      float w = band(x, 0.08, 0.92, fwidth(x));
      glow += vec3(1.0, 0.95, 0.85) * w * (0.08 + 0.75 * max(uNight, 0.0));
    }` }),
  glass: glassMaterial('car', { vertexTop: TOP, vertex: PLACE + 'vLamp = vec2(0.0);', normal: NORMAL }),
  shadow: tune(new THREE.MeshDepthMaterial(), 'car-shadow', { vertexTop: TOP, vertex: PLACE }),
});

export class Trains {
  // shapes: see trainShapes().
  constructor(network, world, quality, shapes, materials = trainSurfaces()) {
    this.network = network;
    this.world = world;
    this.quality = quality;
    this.group = new THREE.Group();
    world.group.add(this.group);
    this.fleets = {};
    this.all = []; // every one of them
    for (const line of network.lines) {
      const f = familyOf(line.id);
      line.family = f;
      line.tint = parseInt(line.color.slice(1), 16);
      line.next = new Float64Array(line.count); // when a train that is far away can be near at the earliest
      const make = (list) => list.map((shape, level) => new Fleet(this.group, shape, MAX[level], materials, quality.shadows && level < 2));
      for (const kind of kindsOf(f)) {
        if (this.fleets[kind]) continue;
        const end = make(shapes[kind].end), mid = kind === f ? make(shapes[kind].mid) : this.fleets[f].mid;
        this.fleets[kind] = { end, mid };
        this.all.push(...end, ...(kind === f ? mid : []));
      }
    }
    this.seen = new Seen();
    this.now = {};
    this.last = { x: Infinity, z: Infinity, clock: 0 };
  }

  // Metres.
  get view() {
    return Math.min(3000, this.quality.view * 0.5) * this.quality.lines;
  }

  // Is this train certainly too far away to be seen or heard?
  far(line, k) {
    return this.network.clock < line.next[k];
  }

  // Where a car of a train is. The origin is on the rails, in the middle of the car.
  car(line, t, c, out = {}) {
    const path = line.paths[t.d];
    const mid = t.s + (c - (line.cars - 1) / 2) * line.carLen;
    const half = line.carLen * 0.34;
    path.at(mid + half, p1);
    path.at(mid - half, p0);
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const l = Math.hypot(dx, dz) || 1;
    out.x = (p0[0] + p1[0]) / 2;
    out.y = (p0[1] + p1[1]) / 2;
    out.z = (p0[2] + p1[2]) / 2;
    out.c = dx / l;
    out.s = dz / l;
    out.turn = Math.atan2(dz, dx);
    out.slope = Math.atan2(dy, l);
    return out;
  }

  // Everything is drawn relative to the camera, so nothing trembles.
  update(camera) {
    const { network, world, view, seen } = this, { seats, windows, shadows } = this.quality, eye = camera.position;
    seen.look(camera);
    this.frame = (this.frame ?? 0) + 1;
    this.group.position.set(eye.x, eye.y, eye.z);
    this.nearest = null;
    // After a jump to another place or time every train has to be looked at again.
    const { last } = this, { clock } = network;
    if (Math.hypot(eye.x - last.x, eye.z - last.z) > 40 || clock < last.clock || clock > last.clock + 5 || view > last.view) for (const line of network.lines) line.next.fill(0);
    Object.assign(last, { x: eye.x, z: eye.z, clock, view });
    const pose = this.pose ?? (this.pose = {});
    let best = Infinity;
    for (const line of network.lines) {
      const long = line.cars * line.carLen;
      for (let k = 0; k < line.count; k++) {
        if (clock < line.next[k]) continue;
        const t = network.train(line, k, this.now);
        const path = line.paths[t.d];
        path.at(t.s, p0);
        const d = Math.hypot(p0[0] - eye.x, p0[2] - eye.z);
        line.next[k] = clock + (d - view - long) / FASTEST;
        if (t.stop) {
          const q = (t.stop.train ??= {});
          q.k = k;
          q.doors = t.doors;
          q.left = t.left;
          q.frame = this.frame;
        }
        if (d > view + long) continue;
        const deep = path.isDeep(t.s - long / 2 - 30) && path.isDeep(t.s + long / 2 + 30);
        if (deep && !world.showDeep) continue;
        if (!deep && !world.surface.visible) continue;
        if (d < long && t.next) (t.next.edge ??= {}).busy = this.frame;
        if (d < best) {
          best = d;
          this.nearest = { line, k, d, v: t.v, stop: t.stop, y: p0[1] };
        }
        const wide = shadows ? 14 : 3; // metres that count around a car, with its shadow
        if (!seen.has(p0[0] - eye.x, p0[1] + 1.8 - eye.y, p0[2] - eye.z, long / 2 + wide)) continue;
        const open = t.doors ? 1 - (1 - t.doors) ** 2 : 0;
        const side = t.stop?.side ?? 0;
        const f = this.fleets[kindOf(line.family, k)];
        for (let c = 0; c < line.cars; c++) {
          const q = this.car(line, t, c, pose);
          const last = c === 0, first = c === line.cars - 1;
          const x = q.x - eye.x, y = q.y - eye.y, z = q.z - eye.z;
          if (!seen.has(x, y + 1.8, z, line.carLen / 2 + wide)) continue;
          const away = Math.max(0, Math.sqrt(x * x + y * y + z * z) - line.carLen / 2), level = away < seats ? 0 : away < windows ? 1 : 2;
          const L = side < 0 ? open : 0, R = side > 0 ? open : 0;
          const group = (last || first ? f.end : f.mid)[level];
          if (last) group.add(x, y, z, q.turn + Math.PI, -q.slope, R, L, -1, line.tint);
          else group.add(x, y, z, q.turn, q.slope, L, R, 1, line.tint);
        }
      }
    }
    for (const fleet of this.all) fleet.show();
  }

  // The train standing at a platform edge with open doors, if any.
  standing(edge) {
    for (const stop of edge.stops) if (stop.train?.frame === this.frame) return { stop, ...stop.train, line: stop.line };
    return null;
  }

  // Is a train at this platform edge, or just coming or going?
  near(edge) {
    return (edge.busy ?? -9) >= this.frame - 1 || !!this.standing(edge);
  }

  openAt(edge) {
    const t = this.standing(edge);
    return t ? 1 - (1 - t.doors) ** 2 : 0;
  }
}
