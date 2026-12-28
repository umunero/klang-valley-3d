// The shapes of trees and palms. leaves.js paints the leaves, fronds, bark and grass on them.

import * as THREE from 'three';

let seed = 5;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
const span = (a, b) => a + (b - a) * rnd();

// Parts of the picture in leaves.js: u0, v0, u1, v1.
const CELL = { fine: [0, 0, 0.5, 0.5], broad: [0.5, 0, 1, 0.5], frond: [0, 0.5, 0.5, 1], grass: [0.5, 0.5, 1, 0.75], bark: [0.5, 0.75, 0.75, 1], stem: [0.75, 0.75, 1, 1] };

// For the picture of leaves. Empty at first: the materials can be made with it while a helper paints the leaves.
export function leafTexture() {
  const t = new THREE.DataTexture(null, 1, 1, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.flipY = false;
  t.generateMipmaps = false;
  return t;
}

// levels: the picture of leaves in all sizes, see leaves.js.
export function fillLeaves(texture, levels) {
  const [{ data, width, height }] = levels;
  texture.image = { data, width, height };
  texture.mipmaps = levels;
  texture.needsUpdate = true;
}

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

class Shape {
  constructor() {
    Object.assign(this, { pos: [], dir: [], uv: [], extra: [], idx: [] });
  }

  // extra: how much the wind moves it, how light it is, 1 for leaves
  vert(p, n, u, v, sway, light, leaf) {
    this.pos.push(...p);
    this.dir.push(...n);
    this.uv.push(u, v);
    this.extra.push(sway, light, leaf);
    return this.pos.length / 3 - 1;
  }

  // A flat leaf card around a place, spanned by two directions.
  card(at, a, b, [u0, v0, u1, v1], normal, light, sway = 1) {
    const n = [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, 1, u0, v0]].map(([x, y, u, v]) => {
      const p = add(add(at, a, x), b, y);
      return this.vert(p, normal(p), u, v, sway, light(p), 1);
    });
    this.idx.push(n[0], n[1], n[2], n[0], n[2], n[3]);
  }

  // A round branch through several places: [x, y, z, radius].
  branch(points, sides, [u0, v0, u1, v1], sway = 0, light = 1) {
    let last = null;
    points.forEach((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const e = unit(cross(d, Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), f = cross(d, e);
      const ring = [];
      for (let k = 0; k <= sides; k++) {
        const t = (k / sides) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        const n = [e[0] * c + f[0] * s, e[1] * c + f[1] * s, e[2] * c + f[2] * s];
        ring.push(this.vert(add(p, n, p[3]), n, u0 + (u1 - u0) * (0.04 + 0.92 * (k / sides)), v0 + (v1 - v0) * (0.04 + 0.92 * (i / (points.length - 1))), sway * (i / (points.length - 1)), light, 0));
      }
      if (last) for (let k = 0; k < sides; k++) this.idx.push(last[k], ring[k], ring[k + 1], last[k], ring[k + 1], last[k + 1]);
      last = ring;
    });
  }

  geometry() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.dir, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(this.extra, 3));
    g.setIndex(this.idx);
    g.instanceCount = 0;
    return g;
  }
}

// A leafy tree. wide, tall: half sizes of the crown. at: height of its middle. low: how far down leaves grow, -1 to 1.
function leafy({ cell, trunk, fork, limbs, wide, tall, at, low, bunches, size, lump, start }) {
  seed = start;
  const s = new Shape();
  const lean = [span(-0.25, 0.25), span(-0.25, 0.25)];
  s.branch([[0, -0.3, 0, trunk * 1.7], [lean[0] * 0.1, 0.5, lean[1] * 0.1, trunk * 1.08], [lean[0] * 0.6, fork * 0.6, lean[1] * 0.6, trunk * 0.92], [lean[0], fork, lean[1], trunk * 0.8]], 7, CELL.bark);
  const phase = [rnd() * 6, rnd() * 6];
  const edge = (a, y) => 1 + lump * (Math.sin(a * 3 + phase[0]) * 0.6 + Math.sin(a * 5 + phase[1] + y * 4) * 0.4);
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * 6.28 + span(-0.3, 0.3), h = span(0.0, 0.55), r = Math.sqrt(1 - h * h) * span(0.6, 0.8);
    const end = [Math.cos(a) * r * wide, at + h * tall * 0.75, Math.sin(a) * r * wide];
    const mid = [end[0] * 0.42 + lean[0] * 0.5, fork + (end[1] - fork) * span(0.5, 0.68), end[2] * 0.42 + lean[1] * 0.5];
    s.branch([[lean[0], fork - 0.15, lean[1], trunk * 0.62], [...mid, trunk * 0.36], [...end, trunk * 0.1]], 5, CELL.bark, 0.3);
  }
  const centre = [0, at - tall * 0.25, 0];
  const normal = (p) => unit([(p[0] - centre[0]) / wide, ((p[1] - centre[1]) / tall) * 1.1 + 0.12, (p[2] - centre[2]) / wide]);
  const light = (p) => {
    const r = Math.min(1.1, Math.hypot(p[0] / wide, (p[1] - at) / tall, p[2] / wide)), up = (p[1] - at) / tall;
    return Math.max(0.28, Math.min(1.12, 0.30 + 0.55 * r * r + 0.30 * up)) * span(0.88, 1.1);
  };
  for (let i = 0; i < bunches; i++) {
    const y = 1 - (i + 0.5) * ((1 - low) / bunches), a = i * 2.39996 + span(-0.3, 0.3);
    const inner = i % 5 === 4 ? span(0.45, 0.7) : span(0.84, 1);
    const r = Math.sqrt(Math.max(0, 1 - y * y)) * inner * edge(a, y);
    const d = [Math.cos(a) * r, y * inner, Math.sin(a) * r];
    const c = [d[0] * wide, at + d[1] * tall, d[2] * wide];
    const n = unit([d[0], d[1] * 0.8 + 0.35, d[2]]);
    const e = unit(cross(n, [0.3, 1, 0.1])), f = cross(n, e);
    const w = size * span(0.8, 1.2);
    // One card lies on the crown, two stand on it.
    const t = span(0, 3), p = add([e[0] * Math.cos(t), e[1] * Math.cos(t), e[2] * Math.cos(t)], f, Math.sin(t)), q = cross(n, p);
    const k = (v, m) => [v[0] * m, v[1] * m, v[2] * m];
    s.card(c, k(p, w), k(q, w), cell, normal, light);
    s.card(add(c, n, -w * 0.12), k(p, w * 0.95), k(unit(add(n, q, 0.5)), w * 0.85), cell, normal, light);
    if (i % 2 === 0) s.card(add(c, n, -w * 0.12), k(q, w * 0.95), k(unit(add(n, p, -0.5)), w * 0.85), cell, normal, light);
  }
  return s.geometry();
}

// Palms: a stem and curved leaves folded along the middle.
function palm({ stem, r, bark, shaft, leaves, long, wide, lift, droop, start }) {
  seed = start;
  const s = new Shape();
  const lean = span(-0.25, 0.25);
  s.branch([[0, -0.3, 0, r * 1.5], [lean * 0.15, stem * 0.3, 0, r * 1.05], [lean * 0.6, stem * 0.7, 0, r], [lean, stem, 0, r * 0.85]], 7, CELL[bark], 0.3);
  if (shaft) s.branch([[lean, stem - 0.05, 0, r * 0.95], [lean, stem + shaft * 0.6, 0, r * 0.9], [lean, stem + shaft, 0, r * 0.4]], 6, [0.02, 0.745, 0.05, 0.755], 0.3, 0.9);
  const top = stem + shaft;
  const [u0, v0, u1, v1] = CELL.frond, vm = (v0 + v1) / 2;
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.39996, up = lift - (i / leaves) * (lift + droop * 0.55) + span(-0.08, 0.08), c = Math.cos(a), z = Math.sin(a);
    const L = long * span(0.88, 1.08), twist = span(-0.25, 0.25);
    let last = null;
    const STEPS = 5;
    for (let k = 0; k <= STEPS; k++) {
      const t = k / STEPS;
      const out = L * (t * Math.cos(up * 0.9) - 0.10 * t * t * droop), y = top + L * (Math.sin(up) * t - droop * 0.62 * t * t);
      const at = [lean + c * out, y, z * out];
      const w = wide, fold = 0.42 + t * 0.35;
      const side = [-z, twist * t, c];
      const l = add(add(at, side, w), [0, -w * fold, 0]), m = add(add(at, side, -w), [0, -w * fold, 0]);
      const u = u0 + (u1 - u0) * (0.01 + 0.98 * t), light = 0.62 + 0.42 * t + up * 0.15, sway = t * 1.7;
      const n = unit([c * 0.35, 1, z * 0.35]);
      const row = [this_(s, l, unit(add(n, side, 0.5)), u, v0 + 0.004, sway, light), this_(s, at, n, u, vm, sway, light * 0.9), this_(s, m, unit(add(n, side, -0.5)), u, v1 - 0.004, sway, light)];
      if (last) s.idx.push(last[0], row[0], row[1], last[0], row[1], last[1], last[1], row[1], row[2], last[1], row[2], last[2]);
      last = row;
    }
  }
  return s.geometry();
}
const this_ = (s, p, n, u, v, sway, light) => s.vert(p, n, u, v, sway, light, 1);

// Kinds of trees. w and h: size of the picture used from far away.
export const TREES = [
  { name: 'rain', w: 13.4, h: 8.8, make: () => leafy({ cell: CELL.fine, trunk: 0.26, fork: 2.3, limbs: 6, wide: 5.5, tall: 2.5, at: 5.6, low: -0.35, bunches: 66, size: 1.35, lump: 0.17, start: 11 }) },
  { name: 'broad', w: 8.6, h: 8.6, make: () => leafy({ cell: CELL.broad, trunk: 0.2, fork: 1.9, limbs: 5, wide: 3.0, tall: 2.9, at: 4.9, low: -0.8, bunches: 58, size: 1.12, lump: 0.2, start: 23 }) },
  { name: 'small', w: 6.4, h: 5.9, make: () => leafy({ cell: CELL.broad, trunk: 0.1, fork: 1.2, limbs: 4, wide: 2.0, tall: 1.75, at: 3.3, low: -0.75, bunches: 40, size: 0.86, lump: 0.24, start: 37 }) },
  { name: 'royal', w: 7.6, h: 10.6, make: () => palm({ stem: 6.3, r: 0.17, bark: 'stem', shaft: 1.0, leaves: 15, long: 3.3, wide: 0.46, lift: 1.15, droop: 0.95, start: 5 }) },
  { name: 'oil', w: 9.2, h: 8.4, make: () => palm({ stem: 3.7, r: 0.27, bark: 'bark', shaft: 0, leaves: 27, long: 4.1, wide: 0.55, lift: 1.25, droop: 1.05, start: 9 }) },
];

export function tuft() {
  const s = new Shape();
  const [u0, v0, u1, v1] = CELL.grass;
  for (const a of [0.2, 1.75]) {
    const c = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55;
    const n = [0, 1, 0];
    const k = [[-c, -0.03, -z, u0 + 0.01, v1 - 0.002, 0, 0.62], [c, -0.03, z, u1 - 0.01, v1 - 0.002, 0, 0.62], [c, 0.44, z, u1 - 0.01, v0 + 0.004, 0.5, 1.15], [-c, 0.44, -z, u0 + 0.01, v0 + 0.004, 0.5, 1.15]].map(([x, y, q, u, v, sway, light]) => s.vert([x, y, q], n, u, v, sway, light, 1));
    s.idx.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  return s.geometry();
}

// Pictures of every tree from the side, for trees far away. Empty until paintTrees().
const SIZE = 256;
export function treePictures() {
  const target = new THREE.WebGLRenderTarget(SIZE * TREES.length, SIZE, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace });
  target.texture.anisotropy = 4;
  return target;
}

// map: the picture of leaves.
export async function paintTrees(renderer, target, shapes, map) {
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: map } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aLeaf; varying vec2 vUv; varying float vL; void main() { vUv = uv; vL = aLeaf.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float vL; void main() { vec4 c = texture2D(map, vUv); if (c.a < 0.42) discard; gl_FragColor = vec4(c.rgb * vL, 1.0); }',
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.022, 0.036, 0.010, 0.0); }' }));
  back.frustumCulled = false;
  back.renderOrder = -1;
  const scene = new THREE.Scene(), view = new THREE.OrthographicCamera();
  scene.add(back, new THREE.Mesh(shapes[0], material));
  renderer.setRenderTarget(target);
  const made = renderer.compileAsync(scene, view); // in the background, so that the page goes on
  renderer.setRenderTarget(null);
  await made;
  const shadow = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  TREES.forEach((t, i) => {
    const mesh = new THREE.Mesh(shapes[i], material);
    mesh.frustumCulled = false;
    scene.clear();
    scene.add(back, mesh);
    const cam = new THREE.OrthographicCamera(-t.w / 2, t.w / 2, t.h - 0.1, -0.1, 0.1, 60);
    cam.position.set(0, 0, 30);
    const { instanceCount } = shapes[i]; // some of them may stand somewhere already
    shapes[i].instanceCount = 1;
    target.viewport.set(i * SIZE, 0, SIZE, SIZE);
    target.scissor.set(i * SIZE, 0, SIZE, SIZE);
    target.scissorTest = true;
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    shapes[i].instanceCount = instanceCount;
  });
  target.scissorTest = false;
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = shadow;
  material.dispose();
}
