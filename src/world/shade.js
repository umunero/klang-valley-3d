// Light, haze and helpers shared by every material in the world.

import * as THREE from 'three';

// These values are shared by all materials: change them once and everything follows.
export const shared = {
  uSun: { value: new THREE.Vector3(0.4, 0.7, 0.2) }, // direction to the sun, or the moon at night
  uSunFlat: { value: new THREE.Vector2(1, 0) }, // the same along the ground
  uZenith: { value: new THREE.Vector3(0.2, 0.45, 0.78) }, // sky colours, as shown on screen
  uHorizon: { value: new THREE.Vector3(0.8, 0.87, 0.92) },
  uGlow: { value: new THREE.Vector3(1, 0.9, 0.7) },
  uBright: { value: 1 }, // how bright the sky is
  uHaze: { value: 1 / 5200 },
  uNight: { value: 0 },
  uTime: { value: 0 },
  uPush: { value: 0.02 }, // see groundMaterial
  uEye: { value: new THREE.Vector3() },
  uLeaves: { value: 85 }, // up to here trees have leaves, further away they are pictures
  uClear: { value: 1 }, // leaves closer to the camera than this are left out
  uNoise: { value: null },
  uLamps: { value: null }, // light of the street lamps around the player, seen from above
  uLampArea: { value: new THREE.Vector4(0, 0, 1, 0) }, // corner x and z, size
  uFarShadow: { value: null }, // shadows of all buildings around, see citylight.js
  uFarMatrix: { value: new THREE.Matrix4() },
  uFarInfo: { value: new THREE.Vector3(1, 1, 0) }, // size of a dot, direction of depth, on or off
  uOpen: { value: null }, // how much sky each place sees, and how tall its surroundings are
  uSunPower: { value: new THREE.Vector3() }, // light of the sun, the sky and from the ground, for materials that work it out themselves
  uSkyPower: { value: new THREE.Vector3() },
  uEarthPower: { value: new THREE.Vector3() },
  uSigns: { value: null }, // pictures for shops, see shopart.js
  uShops: { value: null },
  uReach: { value: 0 }, // how far the sharp shadows around the player reach
};

// skyColor gives the colour as seen on a screen, skyLight the light itself.
const SKY = /* glsl */ `
uniform vec3 uSun, uZenith, uHorizon, uGlow;
uniform float uBright;
vec3 skyColor(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 c = mix(uHorizon, uZenith, 1.0 - exp(-h * 3.6));
  float s = max(dot(d, uSun), 0.0);
  float low = exp(-h * 5.0);
  c += uGlow * (pow(s, 5.0) * 0.32 * low + pow(s, 60.0) * 0.3);
  return min(c, vec3(1.0));
}
vec3 skyLight(vec3 d) {
  vec3 c = skyColor(d);
  return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878) * uBright;
}
`;
export const SKY_GLSL = SKY;

// Haze takes the colour of the sky behind it, so far away hills and towers melt into the horizon.
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
varying vec3 vFar;
#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
vFar = transpose(mat3(viewMatrix)) * mvPosition.xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform float fogDensity;
#ifndef HAS_FAR
varying vec3 vFar;
#endif
${SKY}
float hazeAt(float d) { return 1.0 - exp(-pow(d * fogDensity, 1.35)); }
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{
  float d = length(vFar);
  vec3 dir = vFar / d;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyLight(vec3(dir.x, max(dir.y, 0.0), dir.z)), hazeAt(d));
}
#endif`;

// Draws everything darker from now on, see picture.js. All surfaces have the haze as their last step.
export function dimLight(share) {
  THREE.ShaderChunk.fog_fragment += `\ngl_FragColor.rgb *= ${share.toFixed(4)};`;
}

// The sun is blocked by far buildings too, and little sky light reaches narrow streets.
{
  const C = THREE.ShaderChunk;
  const [before, after] = C.lights_fragment_begin.split('#if ( NUM_DIR_LIGHTS > 0 )');
  C.lights_fragment_begin = `${before}#if ( NUM_DIR_LIGHTS > 0 )${after.replace('RE_Direct(', '#ifdef HAS_SUN\n\t\tdirectLight.color *= sunLeft;\n\t\t#endif\n\t\tRE_Direct(')}`;
  const hemi = 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );';
  if (!C.lights_fragment_begin.includes(hemi) || !C.lights_fragment_begin.includes('sunLeft')) throw new Error('light code changed');
  C.lights_fragment_begin = C.lights_fragment_begin.replace(hemi, `${hemi}\n\t\t#ifdef HAS_SUN\n\t\tirradiance *= skyLeft;\n\t\tirradiance += vec3(1.0, 0.76, 0.52) * townLeft;\n\t\t#endif`);
}

export const COMMON = /* glsl */ `
#define HAS_FAR
#define HAS_SUN
varying vec3 vFar; // from the camera to this point
uniform sampler2DShadow uFarShadow; uniform mat4 uFarMatrix; uniform vec3 uFarInfo;
uniform sampler2D uOpen; uniform float uReach;
float above = 0.0; // height of this point above the street, set by the materials
float sunLeft = 1.0, skyLeft = 1.0, townLeft = 0.0;
vec3 facing = vec3(0.0, 1.0, 0.0); // direction of the surface in the world
uniform float uNight, uTime;
uniform vec3 uEye;
uniform sampler2D uNoise;
uniform sampler2D uLamps;
uniform vec4 uLampArea;
// Light of the street lamps at a place in the world.
float lampAt(vec3 at) {
  vec2 q = (at.xz - uLampArea.xy) / uLampArea.z;
  vec2 e = smoothstep(vec2(0.0), vec2(0.08), q) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - q);
  return texture2D(uLamps, q).r * e.x * e.y * uNight;
}
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1131, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
// How much sun is left at a place after the shadows of the buildings around.
float sunAt(vec3 at, vec3 n) {
  if (uFarInfo.z < 0.5) return 1.0;
  vec3 p = (uFarMatrix * vec4(at + n * uFarInfo.x * 1.2, 1.0)).xyz;
  vec2 e = abs(p.xy - 0.5);
  if (max(e.x, e.y) > 0.497) return 1.0;
  const float t = 1.0 / 2048.0;
  p.z += uFarInfo.y * 0.00012;
  float s = texture(uFarShadow, vec3(p.xy + vec2(-0.75, -0.35) * t, p.z)) + texture(uFarShadow, vec3(p.xy + vec2(0.35, -0.75) * t, p.z))
          + texture(uFarShadow, vec3(p.xy + vec2(0.75, 0.35) * t, p.z)) + texture(uFarShadow, vec3(p.xy + vec2(-0.35, 0.75) * t, p.z));
  s *= 0.25;
  // Close to the player there are sharper shadows for the edges.
  float away = smoothstep(uReach * 0.7, uReach * 0.95, distance(at.xz, uEye.xz));
  return mix(smoothstep(0.0, 0.3, s), s, away);
}
// How much of the sky a place sees.
float openAt(vec3 at, vec3 n) {
  vec2 q = texture2D(uOpen, (at.xz + n.xz * 3.2) / 8192.0).rg;
  float up = exp(-max(above, 0.0) / max(q.g * 255.0, 5.0) * 1.4);
  return 1.0 - (1.0 - q.r) * up * 0.92;
}
// At night thousands of windows, signs and cars light the streets a little, more where the town is dense.
float townAt(vec3 at) {
  float tall = texture2D(uOpen, at.xz / 8192.0).g * 255.0;
  return uNight * (0.10 + 0.62 * smoothstep(2.0, 40.0, tall)) * exp(-max(above, 0.0) / 60.0);
}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
// How much of the stretch of width w around x lies between a and b, repeating every 1.
float band(float x, float a, float b, float w) {
  w = max(w, 0.0005);
  float s = b - a;
  float p = x - a - w * 0.5, q = x - a + w * 0.5;
  return clamp((floor(q) * s + min(fract(q), s) - floor(p) * s - min(fract(p), s)) / w, 0.0, 1.0);
}
// The same without repeating.
float once(float x, float a, float b, float w) {
  w = max(w, 0.0005);
  return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0);
}
`;

// Adds our own code to one of the three.js materials.
const codes = new Map(); // shader code -> its name
export const kinds = new Map(); // one example of every kind of material, for warmup.js

export function tune(material, key, { uniforms, vertexTop = '', normal = '', vertex = '', project = '', top = '', color = '', pre = '', light = '', last = '' }) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, uniforms);
    const put = (code, at, extra) => {
      if (!code.includes(at)) throw new Error(`no ${at} in ${key}`);
      return code.replace(at, `${at}\n${extra}`);
    };
    let v = put(s.vertexShader, '#include <common>', `uniform float uTime, uPush;\nuniform vec3 uEye;\n${vertexTop}`);
    if (normal) v = put(v, '#include <beginnormal_vertex>', normal);
    if (vertex) v = put(v, '#include <begin_vertex>', vertex);
    if (project) v = put(v, '#include <project_vertex>', project);
    s.vertexShader = v;
    let f = put(s.fragmentShader, '#include <common>', COMMON + top);
    if (color) f = put(f, f.includes('#include <color_fragment>') ? '#include <color_fragment>' : '#include <map_fragment>', color);
    if (f.includes('#include <emissivemap_fragment>')) f = put(f, '#include <emissivemap_fragment>', `${pre}
    {
      vec3 at = cameraPosition + vFar;
      facing = transpose(mat3(viewMatrix)) * normal;
      sunLeft = sunAt(at, facing);
      skyLeft = openAt(at, facing);
      if (uNight > 0.01) townLeft = townAt(at);
    }
    ${light}`);
    if (last) f = put(f, '#include <opaque_fragment>', last);
    s.fragmentShader = f;
  };
  // Materials with the same code share one program, whatever they are for.
  const code = [vertexTop, normal, vertex, project, top, color, pre, light, last].join('\n//\n');
  if (!codes.has(code)) codes.set(code, `${key} ${codes.size}`);
  const id = codes.get(code);
  material.customProgramCacheKey = () => id;
  const kind = `${material.type} ${id} ${material.side} ${material.transparent}`;
  if (!kinds.has(kind)) kinds.set(kind, material);
  return material;
}

// Collects the light of all street lamps around the player into one picture.
export class LampLight {
  constructor() {
    this.n = 256;
    this.size = 560;
    this.map = new THREE.DataTexture(new Uint8Array(this.n * this.n), this.n, this.n, THREE.RedFormat);
    this.map.minFilter = this.map.magFilter = THREE.LinearFilter;
    this.map.needsUpdate = true;
    shared.uLamps.value = this.map;
    // The light of one lamp: brightest below it, gone after 17 m.
    const r = (this.r = 8);
    this.spot = [];
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) this.spot.push(Math.max(0, 1 - Math.hypot(i, j) / r) ** 1.7 * 210);
    // Light that falls out of a shop.
    this.small = [];
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) this.small.push(Math.max(0, 1 - Math.hypot(i, j) / 3.6) ** 1.4 * 105);
  }

  // tiles: with lamps as rows of x, y, z, turn and shop fronts (shine) as rows of x, z.
  update(x, z, tiles, force, chores) {
    if (!force && this.at && Math.hypot(this.at[0] - x, this.at[1] - z) < 40) return;
    this.at = [x, z];
    if (this.job) chores.cancel(this.job);
    this.job = chores.add(this.light(x, z, tiles), { rank: 1 });
  }

  // Works out a new picture on the side and then swaps it in.
  *light(x, z, tiles) {
    const { n, size, r, spot } = this;
    const d = (this.other ??= new Uint8Array(n * n));
    d.fill(0);
    const x0 = x - size / 2, z0 = z - size / 2, k = n / size;
    const add = (wx, wz, r, spot) => {
      const px = Math.round((wx - x0) * k), pz = Math.round((wz - z0) * k);
      if (px < -r || pz < -r || px >= n + r || pz >= n + r) return;
      let s = 0;
      for (let b = pz - r; b <= pz + r; b++) {
        for (let a = px - r; a <= px + r; a++, s++) {
          if (a < 0 || b < 0 || a >= n || b >= n) continue;
          const q = b * n + a;
          d[q] = Math.min(255, d[q] + spot[s]);
        }
      }
    };
    for (const { ox, oz, lamps: rows = [], shine: shops = [] } of tiles) {
      for (let i = 0; i < shops.length; i += 2) {
        if (i % 1000 === 998) yield;
        add(ox + shops[i], oz + shops[i + 1], 3, this.small);
      }
      for (let i = 0; i < rows.length; i += 4) {
        if (i % 800 === 796) yield;
        add(ox + rows[i] + Math.cos(rows[i + 3]) * 1.9, oz + rows[i + 2] + Math.sin(rows[i + 3]) * 1.9, r, spot);
      }
    }
    this.other = this.map.image.data;
    this.map.image.data = d;
    this.map.needsUpdate = true;
    shared.uLampArea.value.set(x0, z0, size, 0);
  }
}

// A repeating picture of random spots, from fine grain (red) to big patches (alpha).
export function makeNoise(size = 256) {
  const data = new Uint8Array(size * size * 4);
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
  const layer = (cells) => {
    const g = Float32Array.from({ length: cells * cells }, rnd);
    return (x, y) => {
      const u = (x / size) * cells, v = (y / size) * cells;
      const i = Math.floor(u), j = Math.floor(v);
      const s = (t) => t * t * (3 - 2 * t);
      const a = s(u - i), b = s(v - j);
      const at = (p, q) => g[(q % cells) * cells + (p % cells)];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const mixes = [[256, 128, 64], [64, 32, 128], [16, 32, 64], [4, 8, 16]].map((l) => l.map(layer));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      mixes.forEach((m, c) => {
        const v = m[0](x, y) * 0.55 + m[1](x, y) * 0.28 + m[2](x, y) * 0.17;
        data[(y * size + x) * 4 + c] = Math.max(0, Math.min(255, (v - 0.5) * 300 + 128));
      });
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  shared.uNoise.value = t;
  return t;
}
