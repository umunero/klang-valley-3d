// Big white clouds. The graphics card walks through a volume of cloud once for the whole sky and
// keeps the result as a picture, which is renewed a small piece per frame while the sun and wind move.

import * as THREE from 'three';
import { rest } from '../core/chores.js';
import { Pass } from './picture.js';
import { shared } from './shade.js';

const BASE = /* glsl */ `
const float LOW = 900.0, HIGH = 3000.0;
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
`;

// A block of cloud matter that repeats in all directions: puffs of several sizes.
const MATTER = /* glsl */ `
uniform float uSlice;
${BASE}
vec3 pick(vec3 p) {
  uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u);
  q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u);
  return vec3(q) * (1.0 / float(0xffffffffu));
}
float puffs(vec3 p, float n) {
  p *= n;
  vec3 i = floor(p), f = p - i;
  float m = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(float(x), float(y), float(z)), r = o + pick(mod(i + o, n)) - f;
    m = min(m, dot(r, r));
  }
  return 1.0 - m;
}
float waves(vec3 p, float n) {
  p *= n;
  vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G(X, Y, Z) dot(pick(mod(i + vec3(X, Y, Z), n)) * 2.0 - 1.0, f - vec3(X, Y, Z))
  return mix(mix(mix(G(0., 0., 0.), G(1., 0., 0.), u.x), mix(G(0., 1., 0.), G(1., 1., 0.), u.x), u.y),
             mix(mix(G(0., 0., 1.), G(1., 0., 1.), u.x), mix(G(0., 1., 1.), G(1., 1., 1.), u.x), u.y), u.z);
}
float heap(vec3 p, float n) { return puffs(p, n) * 0.625 + puffs(p, n * 2.0) * 0.25 + puffs(p, n * 4.0) * 0.125; }
void main() {
  vec3 p = vec3(vUv, uSlice);
  float w = 0.0, a = 1.0, all = 0.0, n = 4.0;
  for (int i = 0; i < 5; i++) { w += waves(p, n) * a; all += a; a *= 0.55; n *= 2.0; }
  w = abs(mix(1.0, w / all * 1.6 + 0.5, 0.5) * 2.0 - 1.0);
  gl_FragColor = vec4(remap(w, 0.0, 1.0, heap(p, 4.0), 1.0), heap(p, 4.0), heap(p, 8.0), heap(p, 16.0));
}`;

const PAINT = /* glsl */ `
precision highp sampler3D;
uniform sampler3D tMatter; uniform vec3 uTo; uniform vec2 uWind; uniform float uCover;
${BASE}
float thick(vec3 p, float fine) {
  float h = (p.y - LOW) / (HIGH - LOW);
  if (h < 0.0 || h > 1.0) return 0.0;
  vec2 w = p.xz + uWind;
  // Where clouds gather, and how high they grow there.
  float big = textureLod(tMatter, vec3(w / 21000.0, 0.21), 0.0).g, mid = textureLod(tMatter, vec3(w / 8300.0, 0.63), 0.0).g;
  float cover = clamp(uCover + (big - 0.55) * 1.25 + (mid - 0.5) * 0.65, 0.0, 1.0);
  if (cover <= 0.02) return 0.0;
  float grow = 0.22 + 0.78 * cover;
  float shape = smoothstep(0.0, 0.06, h) * smoothstep(grow, grow * 0.25, h);
  vec4 m = textureLod(tMatter, vec3(w.x, p.y * 1.25, w.y) / 3600.0, 0.0);
  float d = remap(m.r, (m.g * 0.625 + m.b * 0.25 + m.a * 0.125) - 1.0, 1.0, 0.0, 1.0) * shape;
  d = remap(d, 1.0 - cover * 0.78, 1.0, 0.0, 1.0);
  if (d <= 0.0) return 0.0;
  if (fine > 0.0) {
    vec4 s = textureLod(tMatter, vec3(w.x, p.y, w.y) / 760.0 + m.b * 0.06, 0.0);
    float e = s.g * 0.6 + s.b * 0.28 + s.a * 0.12;
    d = remap(d, (1.0 - e) * 0.42 * fine, 1.0, 0.0, 1.0);
  }
  return clamp(d, 0.0, 1.0) * (0.5 + 0.9 * h);
}
float lobe(float c, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.25; }
void main() {
  float turn = (vUv.x - 0.5) * 6.2831853, up = pow(vUv.y, 1.0 / 0.7) * 1.5707963;
  vec3 dir = vec3(cos(turn) * cos(up), sin(up), sin(turn) * cos(up));
  if (dir.y < 0.018) { gl_FragColor = vec4(0.0); return; }
  float t0 = LOW / dir.y, t1 = min(HIGH / dir.y, t0 + 15000.0);
  const int N = 72;
  float dt = (t1 - t0) / float(N);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float t = t0 + dt * grain, left = 1.0, sun = 0.0, sky = 0.0;
  float c = dot(dir, uTo), glow = mix(lobe(c, -0.12), lobe(c, 0.72), 0.32) + 0.10;
  float fine = 1.0 - smoothstep(9000.0, 26000.0, t0);
  for (int i = 0; i < N; i++, t += dt) {
    vec3 p = dir * t;
    float d = thick(p, fine);
    if (d <= 0.004) continue;
    // How much cloud lies between here and the sun.
    float s = 0.0, l = 36.0;
    for (int k = 0; k < 5; k++) { vec3 q = p + uTo * l; s += thick(q, 0.0) * l * 0.85; l *= 1.9; }
    float deep = s * 0.0085;
    float lit = max(exp(-deep), 0.52 * exp(-deep * 0.27)) * (1.0 - 0.45 * exp(-d * 9.0));
    float h = (p.y - LOW) / (HIGH - LOW);
    float gone = exp(-d * dt * 0.012);
    float part = left * (1.0 - gone);
    sun += part * lit * glow;
    sky += part * (0.30 + 0.70 * smoothstep(0.0, 0.5, h));
    left *= gone;
    if (left < 0.012) break;
  }
  gl_FragColor = vec4(min(sun * 1.35, 1.0), sky, 0.0, 1.0 - left);
}`;

// Evens out the dots that come from starting every ray at a slightly different place.
const EVEN = /* glsl */ `
uniform sampler2D tRaw; uniform vec2 uDot;
void main() {
  vec4 c = vec4(0.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += textureLod(tRaw, vUv + vec2(float(x), float(y)) * uDot, 0.0);
  gl_FragColor = c / 9.0;
}`;

// Reads the picture. Gives light from the sun, light from the sky and how solid the cloud is.
export const CLOUDS_GLSL = /* glsl */ `
uniform sampler2D uCloudA, uCloudB; uniform float uCloudMix;
vec4 cloudsAt(vec3 d) {
  vec2 q = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, pow(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963, 0.7));
  return mix(textureLod(uCloudA, q, 0.0), textureLod(uCloudB, q, 0.0), uCloudMix);
}`;

export class Clouds {
  // plain: for weak devices. They paint small pieces and not so often, so that no picture comes late.
  constructor(renderer, { trees = 1, plain = false } = {}) {
    this.renderer = renderer;
    this.turn = plain ? 0.05 : 0.012; // radians of the sun until new clouds are painted
    this.long = plain ? 60 : 20; // seconds, if the sun does not move
    const n = 64;
    const matter = (this.matter = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    matter.texture.wrapR = THREE.RepeatWrapping;
    this.make = new Pass(MATTER, { uSlice: { value: 0 } });
    const [w, h] = (this.size = trees >= 0.8 ? [2048, 512] : [1024, 256]);
    this.cells = trees >= 0.8 || plain ? [16, 8] : [8, 4];
    const sheet = () => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.sheets = [sheet(), sheet()];
    this.raw = sheet();
    this.raw.scissorTest = true;
    this.even = new Pass(EVEN, { tRaw: { value: this.raw.texture }, uDot: { value: new THREE.Vector2(1 / w, 1 / h) } }, { blending: THREE.NoBlending });
    this.paint = new Pass(PAINT, { tMatter: { value: matter.texture }, uTo: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector2() }, uCover: { value: 0.5 } }, { blending: THREE.NoBlending });
    this.uniforms = { uCloudA: { value: this.sheets[0].texture }, uCloudB: { value: this.sheets[1].texture }, uCloudMix: { value: 0 } };
    this.show = 0; // the picture on screen
    this.piece = -1; // next piece to paint, -1 when nothing is to do
    this.fresh = false; // nothing painted yet
    this.frame = 0;
    this.used = new THREE.Vector3();
  }

  // What draws them, and into what, see programs.js.
  steps() {
    return [[this.make, this.matter], [this.even, this.raw], [this.paint, this.raw]];
  }

  // The block of matter and the first clouds, painted with breaks while the city is still loading.
  async first(clock, cover) {
    const { make, matter, renderer } = this;
    for (let z = 0; z < matter.depth; z++) {
      make.uniforms.uSlice.value = (z + 0.5) / matter.depth;
      make.draw(renderer, matter, z);
      if (z % 8 === 7) await rest();
    }
    make.material.dispose();
    this.begin(clock, cover);
    for (let n = 1; this.piece >= 0; n++) {
      this.step();
      if (n % 8 === 0) await rest();
    }
    this.fresh = true;
    this.fading = 1;
  }

  // cover: 0 clear to 1 grey.
  begin(clock, cover) {
    const u = this.paint.uniforms;
    u.uTo.value.copy(shared.uSun.value);
    if (u.uTo.value.y < 0.09) { u.uTo.value.y = 0.09; u.uTo.value.normalize(); }
    this.used.copy(shared.uSun.value);
    u.uWind.value.set(clock * 9 + 4000, clock * 4 - 2600);
    u.uCover.value = cover;
    this.piece = 0;
  }

  step() {
    const [nx, ny] = this.cells, [w, h] = this.size, t = this.raw;
    if (this.piece === nx * ny) {
      this.even.draw(this.renderer, this.sheets[1 - this.show]);
      this.piece = -1;
      this.fading = 0;
      return;
    }
    const i = this.piece % nx, j = Math.floor(this.piece / nx);
    t.scissor.set((i * w) / nx, (j * h) / ny, w / nx, h / ny);
    this.paint.draw(this.renderer, t);
    this.piece++;
  }

  update(dt, clock, cover) {
    const mix = this.uniforms.uCloudMix;
    if (!this.fresh) {
      this.begin(clock, cover);
      while (this.piece >= 0) this.step();
      this.fresh = true;
      this.fading = 1;
    }
    if (this.piece >= 0) {
      if (++this.frame % 2 === 0) this.step();
      return;
    }
    if (this.fading !== undefined) {
      this.fading += dt / 3;
      mix.value = this.show === 0 ? Math.min(1, this.fading) : 1 - Math.min(1, this.fading);
      if (this.fading < 1) return;
      this.show = 1 - this.show;
      this.fading = undefined;
      this.age = 0;
    }
    this.age += dt;
    const turned = this.used.distanceTo(shared.uSun.value);
    if (turned > 0.25) this.fresh = false; // the time jumped
    else if (turned > this.turn || this.age > this.long) this.begin(clock, cover);
  }
}
