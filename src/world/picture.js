// Turns the scene into the final picture, the way a camera would: real light range, soft shade in
// corners and under things, glow around bright lights, soft contrast, slightly darker corners.

import * as THREE from 'three';
import { dimLight } from './shade.js';
import { fixed } from './shortway.js';

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const sheet = fixed(new THREE.BufferGeometry());
sheet.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
sheet.setIndex([0, 1, 2]);

// A shader that paints a whole picture.
export class Pass {
  constructor(fragmentShader, uniforms = {}, options = {}) {
    this.material = new THREE.ShaderMaterial({
      uniforms, fragmentShader: `varying vec2 vUv;\n${fragmentShader}`, depthTest: false, depthWrite: false, toneMapped: false, ...options,
      vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    });
    this.uniforms = this.material.uniforms;
    this.mesh = new THREE.Mesh(sheet, this.material);
    this.mesh.frustumCulled = false;
  }

  // Prepares the program in the background. target: where it is going to draw.
  warm(renderer, target = null) {
    renderer.setRenderTarget(target);
    const done = renderer.compileAsync(this.mesh, camera);
    renderer.setRenderTarget(null);
    return done;
  }

  draw(renderer, target, layer = 0) {
    renderer.setRenderTarget(target, layer);
    renderer.render(this.mesh, camera);
  }
}

const DOWN = /* glsl */ `
uniform sampler2D tFrom; uniform vec2 uStep; uniform float uFirst;
float bright(vec3 c) { return max(c.r, max(c.g, c.b)); }
void main() {
  vec3 a = texture2D(tFrom, vUv + uStep * vec2(-1.0, -1.0)).rgb, b = texture2D(tFrom, vUv + uStep * vec2(1.0, -1.0)).rgb;
  vec3 c = texture2D(tFrom, vUv + uStep * vec2(-1.0, 1.0)).rgb, d = texture2D(tFrom, vUv + uStep * vec2(1.0, 1.0)).rgb;
  if (uFirst > 0.5) {
    // Single very bright dots would flicker, so they count less.
    vec4 w = 1.0 / (1.0 + vec4(bright(a), bright(b), bright(c), bright(d)));
    vec3 s = (a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.0));
    gl_FragColor = vec4(min(s, vec3(60.0)), 1.0);
  } else gl_FragColor = vec4((a + b + c + d) * 0.25, 1.0);
}`;

const UP = /* glsl */ `
uniform sampler2D tFrom, tSame; uniform vec2 uStep; uniform float uShare;
void main() {
  vec3 s = texture2D(tFrom, vUv).rgb * 4.0;
  s += (texture2D(tFrom, vUv + uStep * vec2(-1.0, 0.0)).rgb + texture2D(tFrom, vUv + uStep * vec2(1.0, 0.0)).rgb
      + texture2D(tFrom, vUv + uStep * vec2(0.0, -1.0)).rgb + texture2D(tFrom, vUv + uStep * vec2(0.0, 1.0)).rgb) * 2.0;
  s += texture2D(tFrom, vUv + uStep * vec2(-1.0, -1.0)).rgb + texture2D(tFrom, vUv + uStep * vec2(1.0, -1.0)).rgb
     + texture2D(tFrom, vUv + uStep * vec2(-1.0, 1.0)).rgb + texture2D(tFrom, vUv + uStep * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(mix(texture2D(tSame, vUv).rgb, s / 16.0, uShare), 1.0);
}`;

// Metres from the camera, and the place of a dot as seen from the camera. FAR: more than this is never
// written down. The sky is 70 km away, but the numbers of the corner picture end at 65,504. Laptops
// stop there; phones make it infinite, and then the sky was black.
const PLACE = /* glsl */ `
const float FAR = 400.0;
uniform highp sampler2D tDepth; uniform vec4 uView; // width and height of the view at 1 m, near, far
float away(vec2 q) {
  float d = textureLod(tDepth, q, 0.0).r;
  #ifndef REVERSED
  d = 1.0 - d; // browsers without EXT_clip_control count from the other end
  #endif
  return uView.z * uView.w / (d * (uView.w - uView.z) + uView.z);
}
vec3 place(vec2 q) { float d = away(q); return vec3((q - 0.5) * uView.xy, 1.0) * d; }
`;

// How much light reaches a dot from around: looks at a few dots nearby and checks whether they
// stand in front of it. The method is the one by McGuire, Mara and Luebke (2012).
const CORNER = /* glsl */ `
${PLACE}
uniform vec2 uDot, uSize; // size of a dot of the full picture, number of dots here
void main() {
  // This picture has half the size, so vUv lies exactly between two dots of the depth picture. Some
  // chips take now the one, now the other, which made dark stripes. So: the middle of a certain dot.
  vec2 at = (floor(gl_FragCoord.xy) * 2.0 + 0.5) * uDot;
  vec3 p = place(at);
  if (p.z > 260.0) { gl_FragColor = vec4(1.0, min(p.z, FAR), 0.0, 1.0); return; }
  vec3 l = p - place(at - vec2(uDot.x, 0.0)), r = place(at + vec2(uDot.x, 0.0)) - p;
  vec3 b = p - place(at - vec2(0.0, uDot.y)), t = place(at + vec2(0.0, uDot.y)) - p;
  vec3 n = normalize(cross(abs(t.z) < abs(b.z) ? t : b, abs(r.z) < abs(l.z) ? r : l));
  // Small things count close by, large ones further away. CLOSE: for one thing that fills the picture. Inside a car the reach for streets makes dark smears.
  #ifdef CLOSE
  float reach = 0.07 + p.z * 0.035, least = 0.0006, soft = 0.075 * reach * reach;
  #else
  float reach = clamp(0.35 + p.z * 0.045, 0.4, 5.0), least = 0.004, soft = 0.012;
  #endif
  float dots = min(reach / p.z / uView.y * uSize.y, 90.0);
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float sum = 0.0, r2 = reach * reach;
  const int N = 9;
  for (int i = 0; i < N; i++) {
    float k = (float(i) + 0.5) / float(N), a = turn + k * 6.2831853 * 4.0;
    vec3 v = place(at + vec2(cos(a), sin(a)) * k * dots / uSize) - p;
    float d = dot(v, v), f = max(r2 - d, 0.0);
    sum += f * f * f * max((dot(v, n) - least - p.z * 0.0011) / (soft + d), 0.0);
  }
  float open = max(0.0, 1.0 - sum * 4.0 / (r2 * r2 * r2 * float(N)) * reach);
  gl_FragColor = vec4(mix(open, 1.0, smoothstep(120.0, 250.0, p.z)), p.z, 0.0, 1.0);
}`;

const SMOOTH = /* glsl */ `
uniform sampler2D tFrom; uniform vec2 uStep;
void main() {
  vec2 c = textureLod(tFrom, vUv, 0.0).rg;
  float sum = c.r, all = 1.0;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec2 s = textureLod(tFrom, vUv + uStep * float(i), 0.0).rg;
    float w = (1.0 - abs(float(i)) * 0.2) * max(0.0, 1.0 - abs(s.g - c.g) / (0.03 + c.g * 0.03));
    sum += s.r * w; all += w;
  }
  gl_FragColor = vec4(sum / all, c.g, 0.0, 1.0);
}`;

const LAST = /* glsl */ `
#ifdef CORNERS
${PLACE}
uniform sampler2D tCorner; uniform vec2 uDot; // one dot of the corner picture
// The corner picture is smaller; near an edge only the dots at the same distance count.
float cornerAt() {
  float d = min(away(vUv), FAR);
  vec2 g = vUv / uDot - 0.5, f = fract(g), q = (floor(g) + 0.5) * uDot;
  vec2 a = textureLod(tCorner, q, 0.0).rg, b = textureLod(tCorner, q + vec2(uDot.x, 0.0), 0.0).rg;
  vec2 c = textureLod(tCorner, q + vec2(0.0, uDot.y), 0.0).rg, e = textureLod(tCorner, q + uDot, 0.0).rg;
  vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y) / (0.02 + abs(vec4(a.g, b.g, c.g, e.g) - d) / d);
  return dot(w, vec4(a.r, b.r, c.r, e.r)) / dot(w, vec4(1.0));
}
#endif
uniform sampler2D tScene, tGlow; uniform float uExposure, uGlowing, uSeed, uShade, uCrisp; uniform vec2 uTexel;
// About how light a dot will look, from 0 to 1.
float look(vec3 c) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)) * uExposure; return sqrt(l / (1.0 + l)); }
// Film-like curve: gentle in the shadows, straight in the middle, soft in the highlights.
vec3 film(vec3 x) {
  const float P = 1.0, a = 1.05, m = 0.23, l = 0.36, c = 1.22, b = 0.0;
  const float l0 = ((P - m) * l) / a, S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P;
  vec3 w0 = 1.0 - smoothstep(vec3(0.0), vec3(m), x), w2 = step(vec3(m + l0), x), w1 = 1.0 - w0 - w2;
  vec3 T = m * pow(x / m, vec3(c)) + b, L = m + a * (x - m), S = P - (P - S1) * exp(CP * (x - S0));
  return T * w0 + L * w1 + S * w2;
}
vec3 screen(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308))); }
void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  if (uCrisp > 0.0) {
    // A small picture gets more contrast between neighbours, but no more than there is around.
    float m = look(c), a = look(texture2D(tScene, vUv + vec2(uTexel.x, 0.0)).rgb), b = look(texture2D(tScene, vUv - vec2(uTexel.x, 0.0)).rgb);
    float d = look(texture2D(tScene, vUv + vec2(0.0, uTexel.y)).rgb), e = look(texture2D(tScene, vUv - vec2(0.0, uTexel.y)).rgb);
    float low = min(min(a, b), min(d, e)), high = max(max(a, b), max(d, e));
    float t = clamp(m + (m - (a + b + d + e) * 0.25) * uCrisp, min(m, mix(m, low, 0.8)), max(m, mix(m, high, 0.8)));
    c *= (t * t * (1.0 - min(m * m, 0.999))) / max(m * m * (1.0 - min(t * t, 0.999)), 1e-5);
  }
  #ifdef CORNERS
  // Lamps and lit windows keep their light.
  c *= mix(cornerAt(), 1.0, smoothstep(0.9, 3.0, max(c.r, max(c.g, c.b))));
  #endif
  c = mix(c, texture2D(tGlow, vUv).rgb, uGlowing);
  vec2 q = vUv - 0.5;
  c *= uExposure * (1.0 - uShade * smoothstep(0.12, 0.62, dot(q, q)));
  // Very bright colours lose some colour, like on film.
  float top = max(c.r, max(c.g, c.b));
  c = mix(c, vec3(top), smoothstep(0.9, 9.0, top) * 0.55);
  c = film(max(c, vec3(0.0)));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(grey), c, 1.06);
  c = screen(clamp(c, 0.0, 1.0));
  // A little noise hides steps in smooth skies.
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uSeed, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(c + (n - 0.5) / 255.0 * 1.6, 1.0);
}`;

// Enlarges a small picture so that edges stay smooth and crisp. It looks at twelve dots around, finds
// out which way an edge runs there, and blends along it instead of across. The method is EASU from
// AMD FidelityFX Super Resolution 1 (MIT licence), written again for WebGL.
const ENLARGE = /* glsl */ `
uniform sampler2D tFrom; uniform vec2 uSize;
vec3 at(ivec2 p) { return texelFetch(tFrom, clamp(p, ivec2(0), ivec2(uSize) - 1), 0).rgb; }
float light(vec3 c) { return c.g + 0.5 * (c.r + c.b); }
// One corner of the square around the dot: which way it gets lighter, and how sharp that edge is.
void edge(inout vec2 dir, inout float len, float w, float up, float left, float mid, float right, float down) {
  float x = right - left, y = down - up;
  float sx = clamp(abs(x) / max(max(abs(right - mid), abs(mid - left)), 1e-4), 0.0, 1.0);
  float sy = clamp(abs(y) / max(max(abs(down - mid), abs(mid - up)), 1e-4), 0.0, 1.0);
  dir += vec2(x, y) * w;
  len += (sx * sx + sy * sy) * w;
}
void add(inout vec3 sum, inout float all, vec2 off, vec2 dir, vec2 len, float lob, float cut, vec3 c) {
  vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len;
  float d = min(dot(v, v), cut), a = 0.4 * d - 1.0, b = lob * d - 1.0;
  float w = (1.5625 * a * a - 0.5625) * b * b;
  sum += c * w; all += w;
}
void main() {
  vec2 p = vUv * uSize - 0.5, g = floor(p), f = p - g;
  ivec2 q = ivec2(g);
  vec3 b = at(q + ivec2(0, -1)), c = at(q + ivec2(1, -1));
  vec3 e = at(q + ivec2(-1, 0)), m = at(q), n = at(q + ivec2(1, 0)), h = at(q + ivec2(2, 0));
  vec3 i = at(q + ivec2(-1, 1)), j = at(q + ivec2(0, 1)), k = at(q + ivec2(1, 1)), l = at(q + ivec2(2, 1));
  vec3 r = at(q + ivec2(0, 2)), s = at(q + ivec2(1, 2));
  float lm = light(m), ln = light(n), lj = light(j), lk = light(k), len = 0.0;
  vec2 dir = vec2(0.0);
  edge(dir, len, (1.0 - f.x) * (1.0 - f.y), light(b), light(e), lm, ln, lj);
  edge(dir, len, f.x * (1.0 - f.y), light(c), lm, ln, light(h), lk);
  edge(dir, len, (1.0 - f.x) * f.y, lm, light(i), lj, lk, light(r));
  edge(dir, len, f.x * f.y, ln, lj, lk, light(l), light(s));
  float d = dot(dir, dir);
  dir = d < 3e-5 ? vec2(1.0, 0.0) : dir / sqrt(d);
  len = len * 0.5;
  len *= len;
  float stretch = 1.0 / max(abs(dir.x), abs(dir.y));
  vec2 size = vec2(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
  float lob = 0.5 - 0.29 * len, cut = 1.0 / lob, all = 0.0;
  vec3 sum = vec3(0.0);
  add(sum, all, vec2(0.0, -1.0) - f, dir, size, lob, cut, b);
  add(sum, all, vec2(1.0, -1.0) - f, dir, size, lob, cut, c);
  add(sum, all, vec2(-1.0, 1.0) - f, dir, size, lob, cut, i);
  add(sum, all, vec2(0.0, 1.0) - f, dir, size, lob, cut, j);
  add(sum, all, -f, dir, size, lob, cut, m);
  add(sum, all, vec2(-1.0, 0.0) - f, dir, size, lob, cut, e);
  add(sum, all, vec2(1.0, 1.0) - f, dir, size, lob, cut, k);
  add(sum, all, vec2(2.0, 1.0) - f, dir, size, lob, cut, l);
  add(sum, all, vec2(2.0, 0.0) - f, dir, size, lob, cut, h);
  add(sum, all, vec2(1.0, 0.0) - f, dir, size, lob, cut, n);
  add(sum, all, vec2(1.0, 2.0) - f, dir, size, lob, cut, s);
  add(sum, all, vec2(0.0, 2.0) - f, dir, size, lob, cut, r);
  // Never brighter or darker than the four dots around: no bright lines along edges.
  gl_FragColor = vec4(clamp(sum / all, min(min(m, n), min(j, k)), max(max(m, n), max(j, k))), 1.0);
}`;

export class Picture {
  // close: it shows one thing from near by, not a street, see CORNER.
  constructor(renderer, { samples = 4, glow = true, corners = false, close = false } = {}) {
    this.renderer = renderer;
    // Some old chips can only draw what is not brighter than white. Then everything is drawn at a
    // quarter of its light, and the last step makes up for it.
    const { extensions } = renderer;
    const deep = extensions.has('EXT_color_buffer_float') || extensions.has('EXT_color_buffer_half_float');
    this.kind = deep ? { type: THREE.HalfFloatType } : { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace };
    this.boost = deep ? 1 : 4;
    if (!deep) {
      dimLight(1 / this.boost);
      corners = false;
    }
    this.samples = samples;
    this.glow = glow;
    this.exposure = 1;
    this.corners = corners;
    this.view = { value: new THREE.Vector4() };
    this.depth = { value: null };
    const kind = renderer.capabilities.reversedDepthBuffer ? { REVERSED: 1 } : {};
    if (corners) {
      this.corner = new Pass(CORNER, { tDepth: this.depth, uView: this.view, uDot: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2() } }, { defines: { ...kind, ...(close && { CLOSE: 1 }) } });
      this.smooth = new Pass(SMOOTH, { tFrom: { value: null }, uStep: { value: new THREE.Vector2() } });
    }
    this.down = new Pass(DOWN, { tFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.up = new Pass(UP, { tFrom: { value: null }, tSame: { value: null }, uStep: { value: new THREE.Vector2() }, uShare: { value: 0.6 } });
    const values = {
      tScene: { value: null }, tGlow: { value: null }, uExposure: { value: 1 }, uGlowing: { value: 0.05 }, uSeed: { value: 0 }, uShade: { value: 0.34 }, uCrisp: { value: 0 }, uTexel: { value: new THREE.Vector2() },
      tDepth: this.depth, uView: this.view, tCorner: { value: null }, uDot: { value: new THREE.Vector2() },
    };
    // The last step, without and with shade in the corners.
    this.plain = new Pass(LAST, values);
    this.rich = corners ? new Pass(LAST, values, { defines: { CORNERS: 1, ...kind } }) : null;
    this.last = this.rich ?? this.plain;
    this.enlarge = new Pass(ENLARGE, { tFrom: { value: null }, uSize: { value: new THREE.Vector2() } });
    this.crisp = 0.7;
    this.shade = 1; // shadows close by are drawn for every so many pictures
    this.count = 0;
  }

  // Changes what a picture costs. It takes effect with the next resize.
  set({ samples, glow, corners }) {
    corners &&= !!this.rich;
    this.glow = glow && !this.dull;
    if (samples === this.samples && corners === this.corners) return;
    this.samples = samples;
    this.corners = corners;
    this.last = corners ? this.rich : this.plain;
    this.w = 0;
  }

  // All steps with the kind of picture they draw into, so that switching one on later does not stop the picture. The third value: is it needed
  // at once, for the first picture or for prove()?
  steps() {
    const some = this.levels[0]?.a ?? null, { glow, corners, last } = this, small = !!this.small;
    const all = [[this.down, some, glow], [this.up, some, glow], [this.enlarge, null, small]];
    if (this.corner) all.push([this.corner, some, corners], [this.smooth, some, corners]);
    for (const p of [this.plain, this.rich]) if (p) all.push([p, null, p === last && !small], [p, some, (p === last && small) || (p === this.rich ? corners : glow)]);
    return all;
  }

  // w, h: size of the picture. larger: it has fewer dots than its place on the screen.
  resize(w, h, larger = false) {
    if (this.w === w && this.h === h && larger === !!this.small) return;
    this.w = w;
    this.h = h;
    this.dispose();
    this.small = larger ? new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }) : null;
    const depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType);
    this.scene = new THREE.WebGLRenderTarget(w, h, { ...this.kind, samples: this.samples, depthTexture, resolveDepthBuffer: this.corners });
    this.levels = [];
    if (this.corners) {
      const cw = Math.ceil(w / 2), ch = Math.ceil(h / 2);
      const make = () => new THREE.WebGLRenderTarget(cw, ch, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.dark = [make(), make()];
      this.depth.value = depthTexture;
      this.corner.uniforms.uDot.value.set(1 / w, 1 / h);
      this.corner.uniforms.uSize.value.set(cw, ch);
      this.last.uniforms.uDot.value.set(1 / cw, 1 / ch);
    }
    let a = Math.ceil(w / 4), b = Math.ceil(h / 4);
    for (let i = 0; i < 6 && a > 6 && b > 6; i++) {
      const make = () => new THREE.WebGLRenderTarget(a, b, { ...this.kind, depthBuffer: false });
      this.levels.push({ a: make(), b: make(), w: a, h: b });
      a = Math.ceil(a / 2);
      b = Math.ceil(b / 2);
    }
  }

  dispose() {
    this.small?.dispose();
    this.scene?.dispose();
    this.scene?.depthTexture?.dispose();
    for (const t of this.dark ?? []) t.dispose();
    this.dark = null;
    for (const l of this.levels ?? []) {
      l.a.dispose();
      l.b.dispose();
    }
  }

  // Every device calculates a little differently. This draws one tiny picture, a bright card in front of a
  // bright sky as far away as the real one, and looks whether both are bright. An effect that spoils it is
  // left out from now on. Returns the names of these.
  async prove() {
    const { renderer } = this, wrong = [], size = 32;
    if (this.boost > 1 || !(this.corners || this.glow)) return wrong; // nothing in use that could fail
    const scene = new THREE.Scene(), view = new THREE.PerspectiveCamera(60, 1, 0.12, 70000);
    const sky = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false });
    const card = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60000, 8, 6), sky), sheet = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), card);
    sheet.position.set(-20, 0, -8); // the left half
    scene.add(dome, sheet);
    const bright = async (options) => {
      const small = new Picture(renderer, options), dots = new Uint8Array(size * size * 4);
      small.resize(size, size, true);
      small.exposure = 1;
      small.compose(scene, view);
      const read = renderer.readRenderTargetPixelsAsync(small.small, 0, 0, size, size, dots);
      renderer.setRenderTarget(null);
      await read.catch(() => renderer.readRenderTargetPixels(small.small, 0, 0, size, size, dots));
      small.end();
      const light = (x) => dots[((size >> 1) * size + x) * 4 + 1];
      return Math.min(light(size >> 2), light((size * 3) >> 2)) > 90;
    };
    const { samples } = this;
    if (this.corners && !(await bright({ samples, glow: false, corners: true }))) wrong.push('corners');
    if (this.glow && !(await bright({ samples, glow: true, corners: false }))) wrong.push('glow');
    for (const m of [sky, card, dome.geometry, sheet.geometry]) m.dispose();
    if (wrong.includes('corners')) this.rich = null;
    this.dull = wrong.includes('glow');
    if (wrong.length) this.set({ samples, glow: this.glow, corners: this.corners });
    return wrong;
  }

  end() {
    this.dispose();
    for (const p of [this.corner, this.smooth, this.down, this.up, this.plain, this.rich, this.enlarge]) p?.material.dispose();
  }

  draw(scene, view) {
    this.compose(scene, view);
    if (this.small) {
      this.enlarge.uniforms.tFrom.value = this.small.texture;
      this.enlarge.uniforms.uSize.value.set(this.w, this.h);
      this.enlarge.draw(this.renderer, null);
    }
  }

  compose(scene, view) {
    const { renderer, down, up, last, levels } = this;
    renderer.setRenderTarget(this.scene);
    const auto = renderer.shadowMap.autoUpdate;
    if (this.count % this.shade) renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, view);
    renderer.shadowMap.autoUpdate = false;
    if (this.corners) {
      const high = 2 * Math.tan((view.fov * Math.PI) / 360), [a, b] = this.dark;
      this.view.value.set(high * view.aspect, high, view.near, view.far);
      this.corner.draw(renderer, a);
      for (const [from, to, x, y] of [[a, b, 1 / a.width, 0], [b, a, 0, 1 / a.height]]) {
        this.smooth.uniforms.tFrom.value = from.texture;
        this.smooth.uniforms.uStep.value.set(x, y);
        this.smooth.draw(renderer, to);
      }
      last.uniforms.tCorner.value = a.texture;
    }
    if (this.glow) {
      let from = this.scene.texture, w = this.w, h = this.h;
      levels.forEach((l, i) => {
        down.uniforms.tFrom.value = from;
        down.uniforms.uStep.value.set((i ? 0.5 : 1) / w, (i ? 0.5 : 1) / h);
        down.uniforms.uFirst.value = i ? 0 : 1;
        down.draw(renderer, l.a);
        [from, w, h] = [l.a.texture, l.w, l.h];
      });
      for (let i = levels.length - 2; i >= 0; i--) {
        const l = levels[i], small = levels[i + 1];
        up.uniforms.tFrom.value = i === levels.length - 2 ? small.a.texture : small.b.texture;
        up.uniforms.tSame.value = l.a.texture;
        up.uniforms.uStep.value.set(1 / small.w, 1 / small.h);
        up.draw(renderer, l.b);
      }
      last.uniforms.tGlow.value = levels[0].b.texture;
    }
    last.uniforms.tScene.value = this.scene.texture;
    last.uniforms.uGlowing.value = this.glow ? this.glowing ?? 0.05 : 0;
    last.uniforms.uExposure.value = this.exposure * this.boost;
    last.uniforms.uSeed.value = (this.count++ % 16) * 5.588;
    last.uniforms.uCrisp.value = this.small ? this.crisp : 0;
    last.uniforms.uTexel.value.set(1 / this.w, 1 / this.h);
    last.draw(renderer, this.small);
    renderer.shadowMap.autoUpdate = auto;
  }
}
