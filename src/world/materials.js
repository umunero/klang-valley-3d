// How roads, ground, trees, lamps and solid things look. Lane markings, paving and other surfaces
// are drawn here by the graphics card instead of using picture files. Buildings are in facade.js.

import * as THREE from 'three';
import { KIND } from './build.js';
import { SINK } from './distance.js';
import { shared, tune } from './shade.js';
import { TREES } from './treeshapes.js';

const lambert = (options) => new THREE.MeshLambertMaterial(options);

// ---------- roads ----------

const ROADS = /* glsl */ `
uniform vec2 uSunFlat;
varying vec4 vR;
varying vec2 vP;
flat varying float vCode;

vec3 paving(vec2 p, vec2 size, vec2 w, float gap) {
  float row = floor(p.y / size.y);
  float x = p.x / size.x + mod(row, 2.0) * 0.5;
  float lines = max(1.0 - band(x, gap, 1.0, w.x / size.x), 1.0 - band(p.y / size.y, gap, 1.0, w.y / size.y));
  float tone = mix(hash(vec3(floor(x), row, 3.0)), 0.5, smoothstep(0.3, 1.0, max(w.x / size.x, w.y / size.y)));
  return vec3(tone, lines, 0.0);
}

// Grains catch the sun on one side: makes flat surfaces look rough.
float rough(vec2 p, float strength) {
  vec2 d = normalize(uSunFlat + 1e-4) * 0.012;
  float near = 1.0 - smoothstep(6.0, 26.0, length(vFar));
  if (near <= 0.0) return 1.0;
  return 1.0 + (texture2D(uNoise, p + d).r - texture2D(uNoise, p - d).r) * strength * near;
}

vec3 street(inout vec3 glow, inout float wet) {
  int surface = int(vCode / 256.0);
  float c = vCode - float(surface) * 256.0;
  float cls = mod(c, 16.0), lanes = floor(mod(c, 128.0) / 16.0);
  bool one = c >= 128.0;
  float x = vR.x, s = vR.y, h = vR.z;
  vec2 w = max(fwidth(vR.xy), 0.0005);
  vec4 n1 = texture2D(uNoise, vP * 0.35), n2 = texture2D(uNoise, vP * 0.045), n3 = texture2D(uNoise, vP * 0.007);
  float grain = 0.8 + n1.r * 0.4;
  float blotch = 0.82 + n2.b * 0.36;
  // Far away the light of the lamps is only guessed from the distance along the road.
  float dist = length(vFar);
  float spots = exp(-pow((mod(s + 10.0, 36.0) - 18.0) / 8.5, 2.0)) * uNight * smoothstep(200.0, 270.0, dist);
  vec3 warm = vec3(1.0, 0.68, 0.36) * (lampAt(cameraPosition + vFar) + spots * 0.9 + uNight * 0.06) * 1.5;

  bool made = surface == 11; // of a crossing that was measured: cls is its colour, see shared/crossing.js
  if (surface <= 1 || surface == 6 || (made && cls < 7.5)) {
    vec3 col = vec3(0.088, 0.088, 0.090) * (0.72 + n1.r * 0.36 + (texture2D(uNoise, vP * 2.3).r - 0.5) * 0.5 * (1.0 - smoothstep(4.0, 22.0, dist))) * (0.78 + n2.b * 0.44) * (0.85 + n3.b * 0.3);
    if (cls > 5.5 && surface == 0) col *= 1.22;
    float paint = 0.0;
    float used = 0.55 + 0.45 * smoothstep(0.30, 0.52, n1.g);
    // Repaired patches, cracks, oil in the middle of the lane, dust along the kerb.
    vec2 cell = vec2(floor(x / 1.6), floor(s / 5.3)), in1 = vec2(fract(x / 1.6), fract(s / 5.3));
    float fix = step(hash(vec3(cell, 2.0)), 0.06) * step(0.04, in1.x) * step(in1.x, 0.94) * step(0.1, in1.y) * step(in1.y, 0.4 + 0.5 * hash(vec3(cell, 7.0)));
    fix = max(fix, step(hash(vec3(floor(s / 31.0), h, 3.0)), 0.22) * band(s / 31.0, 0.2, 0.28 + 0.3 * hash(vec3(floor(s / 31.0), h, 8.0)), w.y / 31.0));
    col *= 1.0 - fix * 0.26;
    vec4 c1 = texture2D(uNoise, vP * 0.083);
    float crack = (1.0 - smoothstep(0.0, 0.016 + w.x * 0.4, abs(c1.g - 0.5))) * smoothstep(0.52, 0.62, n3.b) * (1.0 - smoothstep(10.0, 45.0, dist));
    col *= 1.0 - crack * 0.55;
    if (surface != 1) col = mix(col, vec3(0.20, 0.18, 0.15) * grain, smoothstep(0.9, 0.0, h - abs(x)) * (0.25 + n2.g * 0.4)); // a junction does not know its kerb
    col *= rough(vP * 1.6, 1.5);
    if (surface == 0 && cls < 4.5) {
      float lw = 2.0 * h / max(lanes, 1.0);
      float t = (x + h) / lw;
      float nearLine = floor(t + 0.5);
      float d = abs(t - nearLine) * lw;
      float soft = max(w.x, 0.02);
      float inner = step(0.5, nearLine) * step(nearLine, lanes - 0.5);
      float strength = min(1.0, 0.13 / soft);
      float dash = band(s / 9.0, 0.0, 0.4, w.y / 9.0);
      bool centre = !one && abs(nearLine - lanes * 0.5) < 0.1;
      if (centre && cls < 3.5) paint = max(paint, (1.0 - smoothstep(0.05, 0.05 + soft, abs(d - 0.12))) * strength * inner);
      else paint = max(paint, (1.0 - smoothstep(0.065, 0.065 + soft, d)) * strength * dash * inner);
      if (cls < 3.5) paint = max(paint, (1.0 - smoothstep(0.06, 0.06 + soft, abs(abs(x) - h + 0.32))) * strength);
      // Tyres polish two tracks in every lane, oil drips between them.
      float lane = fract(t);
      col *= 1.0 + 0.16 * (smoothstep(0.13, 0.0, abs(lane - 0.26)) + smoothstep(0.13, 0.0, abs(lane - 0.74)));
      col *= 1.0 - 0.20 * smoothstep(0.12, 0.0, abs(lane - 0.5)) * smoothstep(0.35, 0.7, n2.g);
      // Manhole covers.
      vec2 hole = vec2((lane - 0.5) * lw, mod(s, 47.0) - 23.0);
      float d1 = length(hole);
      if (d1 < 0.6 && hash(vec3(floor(s / 47.0), floor(t), 5.0)) < 0.4) {
        float lid = smoothstep(0.37, 0.355, d1);
        vec3 iron = vec3(0.075, 0.07, 0.066) * (0.8 + 0.5 * step(0.5, fract(hole.x * 9.0)) * step(0.5, fract(hole.y * 9.0)));
        col = mix(col * (1.0 - 0.3 * smoothstep(0.6, 0.4, d1)), iron, lid);
        paint *= 1.0 - lid;
      }
    }
    if (surface == 6) paint = band(s / 1.15, 0.0, 0.52, w.y / 1.15) * 0.95;
    // The stripes of a crossing with only one way are yellow, see shared/stations.js.
    vec3 ink = surface == 6 && one ? vec3(0.70, 0.43, 0.06) : vec3(0.66);
    if (made && cls < 6.5) {
      paint = 0.95;
      ink = cls < 0.5 ? ink : cls < 1.5 ? vec3(0.70, 0.43, 0.06) : cls < 2.5 ? vec3(0.075, 0.07, 0.066) : cls < 3.5 ? vec3(0.50, 0.045, 0.04) : cls < 4.5 ? vec3(0.30, 0.31, 0.33) : cls < 5.5 ? vec3(0.05, 0.17, 0.42) : vec3(0.34, 0.33, 0.31);
    }
    col = mix(col, ink, paint * used);
    glow += col * warm * 1.3;
    wet = 1.0;
    return col;
  }
  if (surface == 2) {
    vec3 t = paving(vec2(s, x), vec2(0.6, 0.3), w.yx, 0.05);
    vec3 col = mix(vec3(0.42, 0.37, 0.33), vec3(0.50, 0.46, 0.41), t.x) * blotch * grain;
    float strip = once(x, h * 0.42, h * 0.42 + 0.3, w.x);
    col = mix(col, vec3(0.58, 0.42, 0.12) * grain, strip * 0.75);
    col *= 0.86;
    col *= 1.0 - t.y * 0.42;
    float grime = smoothstep(0.45, 0.75, n2.g * 0.6 + n3.b * 0.5);
    col = mix(col, col * vec3(0.52, 0.50, 0.44), grime * 0.75);
    col *= rough(vP * 1.3, 1.1);
    glow += col * warm;
    return col;
  }
  if (made) { // big slabs of concrete, or earth
    vec3 t = paving(vec2(s, x), vec2(2.4, 2.1), w.yx, 0.012);
    vec3 col = cls < 8.5 ? mix(vec3(0.34, 0.33, 0.31), vec3(0.43, 0.42, 0.39), t.x) * (1.0 - t.y * 0.45) : vec3(0.17, 0.12, 0.07);
    col *= blotch * grain * mix(1.0, 0.68, smoothstep(0.45, 0.75, n2.g * 0.6 + n3.b * 0.5)) * rough(vP * 1.3, 1.1);
    glow += col * warm;
    return col;
  }
  if (surface == 9) {
    float stripe = band(s / 2.0, 0.0, 0.5, w.y / 2.0);
    vec3 col = h > 1.0 ? mix(vec3(0.05), vec3(0.62), stripe) : vec3(0.40, 0.39, 0.37);
    col *= blotch * grain;
    glow += col * warm;
    return col;
  }
  if (surface == 3 || surface == 8) {
    float big = surface == 8 ? 1.2 : 0.45;
    vec3 t = paving(surface == 8 ? vP : vec2(s, x + h), vec2(big, big), surface == 8 ? fwidth(vP) : w.yx, 0.03);
    vec3 col = mix(vec3(0.31, 0.285, 0.25), vec3(0.42, 0.39, 0.345), t.x) * blotch * grain * (1.0 - t.y * 0.4);
    col *= mix(1.0, 0.62, smoothstep(0.5, 0.8, n2.g * 0.6 + n3.b * 0.5)) * rough(vP * 1.3, 1.0);
    glow += col * warm;
    return col;
  }
  if (surface == 4) {
    float edge = band(s / 0.34, 0.0, 0.25, w.y / 0.34);
    vec3 col = vec3(0.42, 0.40, 0.37) * grain * (1.0 - 0.45 * edge);
    glow += col * warm;
    return col;
  }
  if (surface == 7) {
    float fold = band(x / 0.34, 0.36, 0.64, w.x / 0.34);
    return vec3(0.46, 0.48, 0.50) * (0.95 - 0.5 * fold) * blotch;
  }
  if (surface == 10) return vec3(0.30, 0.21, 0.13) * grain * blotch;
  // Concrete with rain stains and joints.
  float streak = texture2D(uNoise, vec2(s * 0.11 + vP.x * 0.03, x * 0.012 + 0.3)).g;
  float joint = band(s / 5.0, 0.0, 0.012, w.y / 5.0);
  vec3 col = vec3(0.47, 0.46, 0.43) * (0.62 + streak * 0.55) * (0.92 + n1.r * 0.16) * (1.0 - joint * 0.5);
  glow += col * warm * 0.7;
  return col;
}
`;

export function roadMaterial() {
  return tune(lambert(), 'road', {
    vertexTop: `attribute vec4 aRoad;
      varying vec4 vR; varying vec2 vP; flat varying float vCode;`,
    vertex: `vR = vec4(aRoad.xyz / vec3(100.0, 20.0, 100.0), 0.0); vCode = aRoad.w; vP = position.xz;
      int surface = int(aRoad.w / 256.0);
      float cls = mod(aRoad.w, 16.0);
      float layer = surface == 0 ? 3.0 - cls * 0.2 : surface == 1 ? 3.4 : surface == 6 ? 4.2 : surface == 11 ? (cls < 2.5 ? 4.9 : cls < 6.5 ? 4.5 : cls < 7.5 ? 3.7 : 3.8) : surface == 2 || surface == 9 ? 3.8 : surface == 5 || surface == 7 ? 0.0 : surface == 8 ? 0.4 : 1.2;
      transformed.y += layer * 0.006;`,
    // Overlapping flat things are pulled a hair towards the camera, so the right one stays on top.
    project: `float away = length(mvPosition.xyz);
      mvPosition.xyz *= 1.0 - layer * 0.0022 * clamp(away / 40.0, 0.25, 1.0);
      gl_Position = projectionMatrix * mvPosition;`,
    top: ROADS,
    color: `vec3 glow = vec3(0.0); float wet = 0.0;
      diffuseColor.rgb = street(glow, wet);`,
    light: `totalEmissiveRadiance += glow;`,
  });
}

// ---------- ground ----------

const GROUND = {
  vertexTop: `varying vec2 vP;
    #ifdef DISTANT
      uniform sampler2D uLoaded; uniform vec4 uArea;
    #endif`,
  // The far ground is coarser than the tiles. Where it meets them it sinks on slopes, or one could look
  // under a hill into the sky.
  vertex: `vP = position.xz;
    #ifdef DISTANT
      vec2 here = (vP - uArea.xy) / uArea.zw, bit = 2.0 / uArea.zw;
      float meets = max(max(texture2D(uLoaded, here + bit).r, texture2D(uLoaded, here - bit).r),
        max(texture2D(uLoaded, here + vec2(bit.x, -bit.y)).r, texture2D(uLoaded, here + vec2(-bit.x, bit.y)).r));
      transformed.y -= step(0.5, meets) * ${SINK.toFixed(1)} * length(objectNormal.xz) / max(objectNormal.y, 0.3);
    #endif`,
  // The ground is moved slightly away from the camera, so roads laid on it are never half buried.
  project: `mvPosition.xyz *= 1.0 + uPush;
    gl_Position = projectionMatrix * mvPosition;`,
  top: `varying vec2 vP; uniform sampler2D uLoaded; uniform vec4 uArea; uniform vec2 uSunFlat; uniform vec3 uSunPower, uSkyPower;`,
  color: `
    #ifdef DISTANT
      if (texture2D(uLoaded, (vP - uArea.xy) / uArea.zw).r > 0.5) discard;
    #endif
    vec4 n0 = texture2D(uNoise, vP * 1.7), n1 = texture2D(uNoise, vP * 0.23), n2 = texture2D(uNoise, vP * 0.031), n3 = texture2D(uNoise, vP * 0.004);
    float dist = length(vFar), near = 1.0 - smoothstep(14.0, 60.0, dist);
    // The picture has one dot per metre. Edges get their natural roughness here.
    #ifndef DISTANT
      vec2 fray = (vec2(n1.g, texture2D(uNoise, vP * 0.29 + 0.4).g) - 0.5) * 2.2 + (vec2(n0.g, n0.b) - 0.5) * 0.7;
      vec4 plain = texture2D(map, vMapUv);
      diffuseColor = texture2D(map, vMapUv + fray * 0.001 * (1.0 - smoothstep(40.0, 160.0, dist)));
      // The shore of a lake or river is a clear line, see the kerb in paint.js.
      diffuseColor = mix(diffuseColor, plain, step(min(plain.a, diffuseColor.a), 0.985));
    #endif
    float solid = diffuseColor.a;
    if (solid < 0.3) discard;
    float water = clamp((1.0 - solid) / 0.32, 0.0, 1.0);
    water = smoothstep(0.35, 0.65, water);
    diffuseColor.a = 1.0;
    vec3 c = diffuseColor.rgb;
    float green = clamp((c.g - max(c.r, c.b)) * 22.0, 0.0, 1.3);
    green = mix(min(green, 1.0), smoothstep(0.28, 0.72, green + (n1.g - 0.5) * 0.5 + (n0.r - 0.5) * 0.3), 1.0 - smoothstep(60.0, 200.0, dist));
    float brown = clamp((c.r - c.b) * 5.0 - 0.55, 0.0, 1.0) * (1.0 - green);
    vec2 sd = normalize(uSunFlat + 1e-4) * 0.012;
    vec2 p2 = mat2(0.8, 0.6, -0.6, 0.8) * vP * 0.71;
    vec2 sd2 = mat2(0.8, 0.6, -0.6, 0.8) * sd;
    float bump = ((texture2D(uNoise, vP * 1.1 + sd).r - texture2D(uNoise, vP * 1.1 - sd).r) * 0.6 + (texture2D(uNoise, p2 + sd2).r - texture2D(uNoise, p2 - sd2).r) * 0.6) * near;
    vec3 grass = c * (0.42 + n0.r * 0.46 + n1.g * 0.36) * mix(vec3(1.05, 0.97, 0.76), vec3(0.76, 0.91, 0.80), clamp(n2.b * 0.75 + n3.a * 0.5 - 0.12, 0.0, 1.0)) * (1.0 + bump * 2.6);
    // Bare patches where many feet walk.
    grass = mix(grass, vec3(0.24, 0.185, 0.125) * (0.7 + n0.r * 0.6), smoothstep(0.70, 0.86, n1.b * 0.5 + n2.g * 0.6) * 0.65);
    vec3 earth = c * (0.62 + n0.r * 0.42 + n1.g * 0.3) * (1.0 + bump * 2.4);
    // Old concrete in slabs, or asphalt where the picture is dark. Dark but warm: only paving in the shade of a tree.
    float tar = smoothstep(0.31, 0.24, dot(c, vec3(0.333)) + (n2.b - 0.5) * 0.03) * smoothstep(0.26, 0.20, 1.0 - c.b / max(c.r, 0.01));
    vec2 slab = vP / 3.1, sw = fwidth(vP) / 3.1;
    float joint = max(band(slab.x, 0.0, 0.008, sw.x), band(slab.y, 0.0, 0.008, sw.y)) * near;
    float tone = mix(0.5, hash(vec3(floor(slab), 3.0)), near);
    vec3 stone = c * (0.66 + tone * 0.10 + n0.g * 0.12 + n1.r * 0.16 + n2.b * 0.22) * (1.0 - joint * 0.5) * (1.0 + bump * 0.9);
    // The painted roads of the tiles further away are as dark as the real ones, see roadMaterial.
    vec3 road = vec3(0.105, 0.104, 0.103) * mix(1.0, 0.74, smoothstep(0.125, 0.085, dot(c, vec3(0.333)))) * (0.70 + n0.r * 0.45 + n2.b * 0.4) * (1.0 + bump * 1.8);
    vec3 hard = mix(stone, road, tar);
    float stains = smoothstep(0.55, 0.8, n1.b * 0.45 + n2.g * 0.65);
    hard *= 1.0 - stains * mix(0.2, 0.32, tar);
    float crack = (1.0 - smoothstep(0.0, 0.014, abs(texture2D(uNoise, vP * 0.071).g - 0.5))) * smoothstep(0.55, 0.7, n3.b) * near;
    hard *= 1.0 - crack * 0.4 * tar;
    diffuseColor.rgb = mix(mix(hard, earth, brown), grass, green);
    vec3 glow = diffuseColor.rgb * vec3(1.0, 0.68, 0.36) * (lampAt(cameraPosition + vFar) * 1.4 + uNight * 0.05);
    vec3 ripple = vec3(0.0, 1.0, 0.0);
    if (water > 0.01) {
      vec2 a = texture2D(uNoise, vP * 0.045 + uTime * vec2(0.008, 0.004)).gb, b = texture2D(uNoise, vP * 0.11 - uTime * vec2(0.006, 0.011)).gb;
      ripple = normalize(vec3((a.x + b.x - 1.0) * 0.16, 1.0, (a.y + b.y - 1.0) * 0.16));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.052, 0.034) * (0.8 + n2.b * 0.5), water);
    }`,
  light: `totalEmissiveRadiance += glow;
    if (water > 0.01) {
      vec3 dir = normalize(vFar);
      vec3 r = reflect(dir, ripple);
      float fres = 0.05 + 0.95 * pow(1.0 - max(dot(-dir, ripple), 0.0), 4.0);
      vec3 seen = skyLight(vec3(r.x, max(r.y, 0.02), r.z));
      // Trees and houses on the other side are mirrored in the lower part.
      float way = atan(r.x, r.z), tops = 0.10 + 0.10 * texture2D(uNoise, vec2(way * 0.9, 0.3)).g + 0.07 * texture2D(uNoise, vec2(way * 4.0, 0.7)).b;
      vec3 shore = mix(vec3(0.030, 0.045, 0.018), vec3(0.16, 0.15, 0.135), smoothstep(0.52, 0.62, texture2D(uNoise, vec2(way * 1.7, 0.9)).g)) * (uSunPower * 0.4 + uSkyPower * 0.6);
      seen = mix(shore, seen, smoothstep(tops - 0.05, tops + 0.05, r.y / max(length(r.xz), 0.05)));
      totalEmissiveRadiance += water * (seen * fres * 0.85 + lin(uGlow) * uSunPower * sunLeft * pow(max(dot(r, uSun), 0.0), 260.0) * 3.0);
    }`,
};

export function groundMaterial(map) {
  const material = tune(lambert({ map }), 'ground', { ...GROUND, uniforms: { uLoaded: { value: null }, uArea: { value: new THREE.Vector4() } } });
  material.kin = 'ground'; // the tiles differ only in their picture, see shortway.js
  return material;
}

export function farGroundMaterial(map, loaded, area) {
  const m = lambert({ map });
  m.defines = { DISTANT: 1 };
  return tune(m, 'far-ground', { ...GROUND, uniforms: { uLoaded: { value: loaded }, uArea: { value: area } } });
}

// ---------- trees ----------

const PLANT_TOP = /* glsl */ `
attribute vec4 aAt; // x, y, z, size
attribute vec2 aTurn; // turn, random number
attribute vec3 aLeaf; // sway, light, 1 for leaves
varying vec4 vTint;
`;
const TINT = '(aTurn.y < 0.0 ? vec3(0.85, 0.17, 0.85) : mix(vec3(0.80, 0.95, 0.72), vec3(1.26, 1.12, 0.86), fract(aTurn.y * 3.7)))'; // below 0: bushes with dark red leaves
const PLANT = /* glsl */ `
float tc = cos(aTurn.x), ts = sin(aTurn.x);
float size = aAt.w;
vec3 grown = transformed * size * vec3(1.0, 0.9 + 0.2 * fract(aTurn.y * 7.0), 1.0);
grown = vec3(grown.x * tc + grown.z * ts, grown.y, grown.z * tc - grown.x * ts);
grown.xz += aLeaf.x * size * vec2(sin(uTime * 1.3 + aAt.x + grown.y * 0.4), cos(uTime * 1.1 + aAt.z + grown.x * 0.5)) * 0.055;
transformed = grown + aAt.xyz;
vTint = vec4(mix(vec3(1.0), ${TINT}, aLeaf.z) * aLeaf.y, aLeaf.z);`;
const PLANT_NORMAL = `{ float nc = cos(aTurn.x), ns = sin(aTurn.x); objectNormal = vec3(objectNormal.x * nc + objectNormal.z * ns, objectNormal.y, objectNormal.z * nc - objectNormal.x * ns); }`;
// Leaves let light through: they shine when the sun is behind them.
const LEAF_LIGHT = /* glsl */ `
  float through = pow(max(dot(normalize(vFar), uSun), 0.0), 3.0) * 0.55 + 0.10;
  totalEmissiveRadiance += vTint.a * diffuseColor.rgb * vec3(1.25, 1.2, 0.55) * uSunPower * sunLeft * through;
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.68, 0.36) * (lampAt(cameraPosition + vFar) * 0.7 + uNight * 0.03);`;

// Leaves between the camera and the player would hide everything, so they fade away in dots.
const CLEAR = 'if (vNear < uClear * (0.62 + 0.38 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))))) discard;';

export function plantMaterials(map, pictures, { soft = true } = {}) {
  const base = { map, alphaTest: 0.42, side: THREE.DoubleSide, alphaToCoverage: soft };
  // Drawn first without colour: marks which leaf is in front, so light is worked out only once per dot.
  const first = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uTime: shared.uTime, uClear: shared.uClear }, side: THREE.DoubleSide, colorWrite: false, alphaToCoverage: soft,
    vertexShader: `uniform float uTime; varying vec2 vUv; varying float vNear;
      ${PLANT_TOP}
      void main() {
        vec3 transformed = position;
        ${PLANT}
        vUv = uv;
        vec3 seen = (modelViewMatrix * vec4(transformed, 1.0)).xyz;
        vNear = length(seen);
        gl_Position = projectionMatrix * vec4(seen * 1.0004, 1.0);
      }`,
    fragmentShader: `uniform sampler2D map; uniform float uClear; varying vec2 vUv; varying float vNear;
      void main() {
        ${CLEAR}
        float a = texture2D(map, vUv).a;
        ${soft ? 'a = smoothstep(0.42, 0.42 + fwidth(a), a); if (a == 0.0) discard;' : 'if (a < 0.42) discard;'}
        gl_FragColor = vec4(0.0, 0.0, 0.0, a);
      }`,
  });
  const near = tune(lambert({ ...base, depthWrite: false }), 'plant', {
    vertexTop: PLANT_TOP, normal: PLANT_NORMAL, vertex: PLANT,
    top: 'varying vec4 vTint; uniform vec3 uSunPower; uniform float uClear;',
    color: `float vNear = length(vFar);
      ${CLEAR}
      diffuseColor.rgb *= vTint.rgb;`,
    pre: 'normal *= faceDirection;',
    light: LEAF_LIGHT,
  });
  const grass = tune(lambert({ ...base, alphaTest: 0.35 }), 'grass', {
    vertexTop: PLANT_TOP, normal: PLANT_NORMAL, vertex: PLANT,
    top: 'varying vec4 vTint; uniform vec3 uSunPower;',
    color: 'diffuseColor.rgb *= vTint.rgb * 1.2;',
    pre: 'normal *= faceDirection;',
    light: LEAF_LIGHT,
  });
  const shadow = tune(new THREE.MeshDepthMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide }), 'plant-shadow', { vertexTop: PLANT_TOP, vertex: PLANT });
  // Pictures of whole trees that turn to the camera, and make way where the detailed ones stand.
  const sizes = (k) => `float[5](${TREES.map((t) => t[k].toFixed(2)).join(', ')})`;
  const far = tune(lambert({ map: pictures, alphaTest: 0.34, alphaToCoverage: soft }), 'plant-far', {
    vertexTop: `uniform float uLeaves; attribute vec4 aAt; attribute vec2 aTurn; varying vec4 vTint;
      const float WIDE[5] = ${sizes('w')}; const float TALL[5] = ${sizes('h')};
      vec3 spot, lean, aside; float grow; int sort;`,
    normal: `{
      sort = aTurn.x > 9.0 ? (aTurn.y < 0.5 ? 3 : 4) : aAt.w > 0.95 ? (aTurn.y < 0.42 ? 0 : 1) : aTurn.y < 0.3 ? 2 : 1; // see kindOf in greenery.js
      spot = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz;
      grow = aAt.w * step(uLeaves, distance(spot.xz, uEye.xz));
      vec3 back = normalize(cameraPosition - spot);
      aside = normalize(vec3(back.z, 0.0, -back.x));
      lean = normalize(mix(vec3(0.0, 1.0, 0.0), cross(back, aside), 0.55));
      vec2 k = vec2(position.x * 2.0, position.y * 2.0 - 0.75);
      objectNormal = normalize(aside * k.x * 0.9 + vec3(0.0, k.y * 0.8 + 0.25, 0.0) + back * 0.55);
    }`,
    vertex: `
      transformed = aAt.xyz + (aside * position.x * WIDE[sort] + lean * position.y * TALL[sort] * (0.9 + 0.2 * fract(aTurn.y * 7.0))) * grow;
      // Every second tree has its picture mirrored. A mirrored shape would show its back, and backs are not drawn.
      float across = mod(aTurn.x, 10.0) > 3.14 ? -position.x : position.x;
      vMapUv = vec2((float(sort) + 0.004 + across + 0.5 - (across > 0.0 ? 0.008 : 0.0)) / 5.0, position.y);
      vTint = vec4(${TINT}, 1.0);`,
    top: 'varying vec4 vTint; uniform vec3 uSunPower;',
    color: `float lod = max(0.0, 0.5 * log2(max(dot(dFdx(vMapUv * vec2(1280.0, 256.0)), dFdx(vMapUv * vec2(1280.0, 256.0))), dot(dFdy(vMapUv * vec2(1280.0, 256.0)), dFdy(vMapUv * vec2(1280.0, 256.0))))));
      diffuseColor.a *= 1.0 + lod * 0.28;
      diffuseColor.rgb *= vTint.rgb;`,
    light: LEAF_LIGHT,
  });
  return { first, near, grass, shadow, far };
}

// ---------- street lamps ----------

// Rows of x, y, z, turn. Each vertex has a colour and a brightness at night.
export function lampMaterial() {
  return tune(lambert(), 'lamp', {
    vertexTop: `attribute vec4 aAt; attribute vec4 aPaint; varying vec4 vPaint;`,
    normal: `{ float nc = cos(aAt.w), ns = sin(aAt.w); objectNormal = vec3(objectNormal.x * nc - objectNormal.z * ns, objectNormal.y, objectNormal.z * nc + objectNormal.x * ns); }`,
    vertex: `{ float tc = cos(aAt.w), ts = sin(aAt.w);
      transformed = vec3(transformed.x * tc - transformed.z * ts, transformed.y, transformed.z * tc + transformed.x * ts) + aAt.xyz;
      vPaint = aPaint; }`,
    top: 'varying vec4 vPaint;',
    color: 'diffuseColor.rgb = lin(vPaint.rgb);',
    light: 'totalEmissiveRadiance += diffuseColor.rgb * (vPaint.a * uNight * 6.0 + vec3(1.0, 0.68, 0.36) * lampAt(cameraPosition + vFar));',
  });
}

// Traffic lights. The last number of aPaint says which lamp a corner belongs to (0 none, 1 red, 2 amber, 3 green, in
// thirds), aLit which one is on.
export function signalMaterial() {
  return tune(lambert(), 'signal', {
    vertexTop: `attribute vec4 aAt; attribute vec4 aPaint; attribute float aLit; varying vec4 vPaint;`,
    normal: `{ float nc = cos(aAt.w), ns = sin(aAt.w); objectNormal = vec3(objectNormal.x * nc - objectNormal.z * ns, objectNormal.y, objectNormal.z * nc + objectNormal.x * ns); }`,
    vertex: `{ float tc = cos(aAt.w), ts = sin(aAt.w);
      transformed = vec3(transformed.x * tc - transformed.z * ts, transformed.y, transformed.z * tc + transformed.x * ts) + aAt.xyz;
      float lamp = floor(aPaint.a * 3.0 + 0.5);
      vPaint = vec4(aPaint.rgb, lamp < 0.5 ? 0.0 : abs(lamp - aLit) < 0.5 ? 1.0 : -1.0); }`,
    top: 'varying vec4 vPaint;',
    color: 'diffuseColor.rgb = lin(vPaint.rgb) * (vPaint.a < -0.5 ? 0.07 : 1.0);',
    light: 'totalEmissiveRadiance += diffuseColor.rgb * (max(vPaint.a, 0.0) * (1.7 + uNight) + vec3(1.0, 0.68, 0.36) * lampAt(cameraPosition + vFar));',
  });
}

// ---------- solid things made with Build: tracks, stations, trains, landmarks ----------

// The surfaces are painted here from their own coordinates in metres, see KIND in build.js. Each one stands between two marks: a program holds only those
// that its things have, see richMaterial().
const RICH = /* glsl */ `
varying vec4 vPaint;
flat varying vec4 vInfo; // surface (and 128 under a roof), light at night, light always, share of the line colour
varying vec2 vM; // metres along the surface
uniform vec3 uSkyPower, uEarthPower; // the light of the sky and of the ground

vec3 surface(inout float gloss, inout float shine, inout vec3 glow, vec3 at) {
  vec3 c = lin(vPaint.rgb);
  int kind = int(vInfo.x + 0.5) % 128;
  vec2 w = max(fwidth(vM), 0.0004);
  float wide = max(w.x, w.y);
#if defined(HAS_PAINT) || defined(HAS_SCREEN)
  if (kind == 11 || kind == 15) { gloss = kind == 11 ? 0.32 : 0.2; return c; }
#endif
#ifdef HAS_SIGNAL
  if (kind == 16) {
    // A lamp of a traffic light that stands still in a station's street. The last number of vInfo: 1 red, 2 amber, 3 green, and 3 more for the roads
    // that cross the first ones. The times are those of life/signals.js, and uTime is the clock of the city that its cars obey.
    int lamp = int(vInfo.w + 0.5);
    float t = mod(uTime + (lamp > 3 ? 21.0 : 0.0), 42.0);
    int shows = t < 15.0 ? 3 : t < 18.0 ? (fract(t) < 0.5 ? 3 : 0) : t < 20.2 ? 2 : 1;
    if (lamp - (lamp > 3 ? 3 : 0) != shows) return c * 0.07;
    glow += c * (1.7 + uNight);
    return c;
  }
#endif
  vec4 n = texture2D(uNoise, vM * 0.11), m = texture2D(uNoise, vM * 0.021 + 0.37);
#ifdef HAS_TILE
  if (kind == 1) {
    // polished granite tiles
    vec2 g = vM / 0.6, gw = w / 0.6;
    float tone = mix(hash(vec3(floor(g), 1.0)), 0.5, smoothstep(0.3, 1.2, max(gw.x, gw.y)));
    float joint = 1.0 - band(g.x, 0.014, 1.0, gw.x) * band(g.y, 0.014, 1.0, gw.y);
    vec4 f = texture2D(uNoise, vM * 1.9);
    gloss = 0.5 * (1.0 - joint);
    return c * (0.86 + tone * 0.15 + (f.r - 0.5) * 0.16 * (1.0 - smoothstep(0.01, 0.05, wide)) + (m.b - 0.5) * 0.12) * (1.0 - joint * 0.45);
  }
#endif
#ifdef HAS_RIBS
  if (kind == 2) {
    // folded metal sheet
    float x = vM.x / 0.3, wx = w.x / 0.3;
    float fold = band(x, 0.0, 0.5, wx), edge = band(x, 0.46, 0.54, wx) + band(x, 0.96, 1.04, wx);
    gloss = 0.16;
    // Sheets with a number in vInfo.w are washed with coloured light from below after dark: 1 pink, 2 violet, 3 blue. vM.y is then the
    // height in metres over the lamps (the crystal of Starhill).
    if (vInfo.w > 0.5) glow += (vInfo.w < 1.5 ? vec3(1.0, 0.11, 0.36) : vInfo.w < 2.5 ? vec3(0.26, 0.1, 1.0) : vec3(0.07, 0.37, 1.0)) * uNight * 0.9 * exp(-max(vM.y, 0.0) / 9.0);
    return c * (0.86 + 0.14 * fold - edge * 0.16) * (0.9 + m.b * 0.2) * (0.94 + 0.12 * n.g);
  }
#endif
#ifdef HAS_CONCRETE
  if (kind == 3) {
    // concrete: joints, stains running down, fine pores
    float joint = band(vM.x / 5.0, 0.0, 0.007, w.x / 5.0);
    float streak = texture2D(uNoise, vec2(vM.x * 0.16, vM.y * 0.018)).g;
    vec4 f = texture2D(uNoise, vM * 1.3);
    return c * (0.80 + streak * 0.24 + (n.g - 0.5) * 0.16 + (m.b - 0.5) * 0.3 + (f.r - 0.5) * 0.12) * (1.0 - joint * 0.4);
  }
#endif
#ifdef HAS_BUMPS
  if (kind == 4) {
    // raised dots for people who cannot see
    vec2 q = fract(vM / 0.06) - 0.5;
    float dot1 = mix(1.0 - smoothstep(0.24, 0.34, length(q)), 0.32, smoothstep(0.2, 0.7, wide / 0.06));
    float joint = 1.0 - band(vM.x / 0.3, 0.015, 1.0, w.x / 0.3);
    return c * (0.74 + dot1 * 0.36) * (1.0 - joint * 0.3) * (0.88 + n.g * 0.24);
  }
#endif
#ifdef HAS_STEEL
  if (kind == 5) {
    // brushed steel; the fine lines only show where a dot covers some of them
    float brush = mix(0.5, texture2D(uNoise, vec2(vM.x * 0.4, vM.y * 7.0)).r, smoothstep(0.0006, 0.004, wide));
    gloss = 0.55;
    return c * (0.93 + 0.10 * brush);
  }
#endif
#ifdef HAS_PANEL
  if (kind == 6) {
    // enamel wall panels
    vec2 g = vM / vec2(1.2, 0.9), gw = w / vec2(1.2, 0.9);
    float joint = 1.0 - band(g.x, 0.008, 1.0, gw.x) * band(g.y, 0.011, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 5.0)), 0.5, smoothstep(0.3, 1.2, max(gw.x, gw.y)));
    gloss = 0.26 * (1.0 - joint);
    return c * (0.95 + tone * 0.07 + (m.b - 0.5) * 0.08) * (1.0 - joint * 0.5);
  }
#endif
#ifdef HAS_LOUVER
  if (kind == 7) {
    float s = vM.y / 0.2, sw = w.y / 0.2;
    gloss = 0.1;
    return c * (0.42 + 0.62 * band(s, 0.32, 1.0, sw));
  }
#endif
#ifdef HAS_BALLAST
  if (kind == 8) {
    // stones between concrete sleepers. x runs along the line, y across it
    vec4 f = texture2D(uNoise, vM * 1.1), k = texture2D(uNoise, vM * 2.7);
    vec3 stones = c * (0.45 + f.r * 0.62 + (k.r - 0.5) * 0.5);
    float s = band(vM.x / 0.62, 0.0, 0.4, w.x / 0.62) * once(vM.y, -1.25, 1.25, w.y);
    return mix(stones, vec3(0.34, 0.33, 0.30) * (0.8 + n.g * 0.4), s * 0.92);
  }
#endif
#ifdef HAS_GLASS
  if (kind == 9) { gloss = 0.85; return c * (0.9 + 0.2 * m.b); }
#endif
#ifdef HAS_ROOM
  if (kind == 104) {
    // a pane with a room behind it: dark by day, after dark somebody may be at home (vInfo.w says how bright)
    glow += vec3(1.0, 0.62, 0.27) * uNight * vInfo.w / 255.0 * (1.0 + 1.8 * n.b);
    gloss = 0.32;
    return c;
  }
#endif
#ifdef HAS_CLOTH
  if (kind == 10) {
    vec4 f = texture2D(uNoise, vM * 6.0);
    return c * (0.86 + (f.r - 0.5) * 0.34 * (1.0 - smoothstep(0.004, 0.02, wide)) + n.g * 0.14);
  }
#endif
#if defined(HAS_STONE) || defined(HAS_BRICK)
  if (kind == 12 || kind == 100) {
    // pale stone in large blocks, or bricks
    bool brick = kind == 100;
    bool worn = brick && vInfo.w > 0.5;
    vec2 size = brick ? vec2(0.22, 0.075) : vec2(1.4, 0.7), thin = worn ? vec2(0.075, 0.26) : brick ? vec2(0.045, 0.14) : vec2(0.01, 0.02);
    if (brick && mod(floor(vM.y / size.y), 2.0) > 0.5) { size.x = 0.11; thin.x *= 1.8; } // every other row shows the short ends of its bricks
    vec2 g = vec2(vM.x / size.x + mod(floor(vM.y / size.y), 2.0) * 0.5, vM.y / size.y), gw = w / size;
    float joint = 1.0 - band(g.x, thin.x, 1.0, gw.x) * band(g.y, thin.y, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 9.0)), 0.5, smoothstep(0.3, 1.2, max(gw.x, gw.y)));
    gloss = brick ? 0.02 : 0.08;
    if (worn) {
      // Worn paint: from so many of the bricks it has come off, more at some places than at others, and the clay shows, red, orange or grey. The mortar keeps its paint.
      float far = smoothstep(0.3, 1.2, max(gw.x, gw.y)), bare = mix(hash(vec3(floor(g), 2.0)), 0.5, far) + (texture2D(uNoise, vM * 0.45).r - 0.5) * 0.9, which = mix(hash(vec3(floor(g), 5.0)), 0.4, far);
      vec3 clay = mix(mix(vec3(0.36, 0.105, 0.08), vec3(0.42, 0.19, 0.08), smoothstep(0.3, 0.6, which)), vec3(0.24, 0.215, 0.19), smoothstep(0.55, 0.8, which));
      c = mix(c, clay * (0.75 + tone * 0.6), 0.78 * (1.0 - joint) * smoothstep(0.02, -0.16, bare - vInfo.w / 255.0) * (0.35 + 0.65 * texture2D(uNoise, vM * 2.3).r));
    }
    return c * (0.88 + (brick ? tone * 0.3 - 0.1 : tone * 0.08) + (n.g - 0.5) * 0.12 + (m.b - 0.5) * 0.12) * (1.0 - joint * (worn ? 0.06 : brick ? 0.3 : 0.22));
  }
#endif
#ifdef HAS_CLAY
  if (kind == 101) {
    // clay roof tiles: round rows down the slope (vM.y is the way up), and the edge of every tile that lies over the next one
    vec2 g = vM / vec2(0.21, 0.27), gw = w / vec2(0.21, 0.27);
    float far = smoothstep(0.3, 1.1, max(gw.x, gw.y)), tone = mix(hash(vec3(floor(g), 4.0)), 0.5, far);
    float bend = mix(sin(fract(g.x) * 3.1416), 0.64, smoothstep(0.35, 1.0, gw.x));
    float lap = 1.0 - band(g.y, 0.13, 1.0, gw.y);
    return c * (0.42 + 0.5 * bend + tone * 0.3 + (n.g - 0.5) * 0.2 + (m.b - 0.5) * 0.3) * (1.0 - lap * 0.35);
  }
#endif
#ifdef HAS_PEELED
  if (kind == 105) {
    // a wall that nobody has painted for many years: the paint has come off in pieces (vInfo.w says how much of it), plaster with small holes shows, and dirt runs down
    vec4 p = texture2D(uNoise, vM * vec2(0.041, 0.029) + 0.19), f = texture2D(uNoise, vM * 0.47), s = texture2D(uNoise, vec2(vM.x * 0.083, vM.y * 0.011));
    float off = smoothstep(-0.05, 0.045, vInfo.w / 255.0 - p.b * 0.42 - n.b * 0.26 - n.r * 0.18 - f.g * 0.14), near = 1.0 - smoothstep(0.012, 0.045, wide);
    float holes = smoothstep(0.655, 0.75, f.r * 0.55 + n.g * 0.3 + n.a * 0.15) * near * (0.3 + off * 0.7), dirt = smoothstep(0.47, 0.88, s.g * 0.46 + n.a * 0.28 + n.r * 0.26);
    gloss = 0.02;
    c = mix(c * (0.7 + n.g * 0.28 + n.r * 0.18 + f.g * 0.14), vec3(0.45, 0.375, 0.315) * (0.46 + n.b * 0.42 + n.r * 0.4 + f.r * 0.24), off);
    return c * (1.0 - holes * 0.62) * (1.0 - dirt * vec3(0.69, 0.7, 0.71));
  }
#endif
#ifdef HAS_PLASTER
  if (kind == 102) {
    // old painted plaster: fine grain, patches where it was painted again, and here and there broad streaks that the rain left (vInfo.w says how many)
    vec4 f = texture2D(uNoise, vM * 1.7), s = texture2D(uNoise, vec2(vM.x * 0.23, vM.y * 0.017));
    float streak = smoothstep(0.52, 0.86, s.r) * smoothstep(0.35, 0.75, m.r) * vInfo.w / 255.0;
    gloss = 0.03;
    return c * (0.95 + (n.g - 0.5) * 0.16 + (m.b - 0.5) * 0.14 + (f.r - 0.5) * 0.1 * (1.0 - smoothstep(0.01, 0.06, wide))) * (1.0 - streak * vec3(0.26, 0.29, 0.34));
  }
#endif
#ifdef HAS_MOSAIC
  if (kind == 103) {
    // small glazed tiles on a wall, and the streaks of rain on them (vInfo.w says how many)
    vec2 g = vM / 0.15, gw = w / 0.15;
    float tone = mix(hash(vec3(floor(g), 6.0)), 0.5, smoothstep(0.3, 1.2, max(gw.x, gw.y))), joint = 1.0 - band(g.x, 0.08, 1.0, gw.x) * band(g.y, 0.08, 1.0, gw.y);
    vec4 s = texture2D(uNoise, vec2(vM.x * 0.37, vM.y * 0.023));
    float streak = smoothstep(0.5, 0.86, s.r) * (0.4 + 0.6 * smoothstep(0.35, 0.7, m.r)) * vInfo.w / 255.0;
    gloss = 0.2 * (1.0 - joint);
    return c * (0.92 + tone * 0.08 + (n.g - 0.5) * 0.1 + (m.b - 0.5) * 0.1) * (1.0 - joint * 0.36) * (1.0 - streak * vec3(0.32, 0.33, 0.36));
  }
#endif
#ifdef HAS_TOWER
  if (kind == 13) {
    // tall towers: bands of glass between steel, lit at night. x along the wall, y height
    vec2 g = vec2(vM.x / 1.5, vM.y / 4.0), gw = w / vec2(1.5, 4.0);
    float far = smoothstep(0.35, 1.2, max(gw.x, gw.y));
    float glass = band(g.y, 0.30, 0.94, gw.y), post = band(g.x, 0.0, 0.09, gw.x);
    float r = mix(hash(vec3(floor(g), 3.0)), 0.5, far);
    float room = mix(hash(vec3(floor(g / vec2(4.0, 1.0)), 8.0)), 0.5, far);
    vec3 pane = c * (0.10 + 0.08 * r);
    float open = glass * (1.0 - post);
    gloss = mix(0.34, 0.9, open);
    glow += open * uNight * mix(step(room, 0.42), 0.42, far) * mix(vec3(1.0, 0.86, 0.66), vec3(0.86, 0.94, 1.0), r) * 0.42;
    return mix(c * (0.80 + 0.2 * n.g), pane, open);
  }
#endif
#ifdef HAS_GOLD
  if (kind == 14) { gloss = 0.6; return c * (0.9 + 0.2 * n.g); }
#endif
  gloss = 0.03;
  return c * (0.90 + (n.g - 0.5) * 0.18 + (m.b - 0.5) * 0.22 + 0.05);
}
`;

const RICH_VERTEX = `attribute vec4 aPaint, aInfo; attribute vec2 aUv;
varying vec4 vPaint; flat varying vec4 vInfo; varying vec2 vM;`;

// surfaces: the names in KIND of those that the things of this material have, besides plain ones and their own (20 to 99). With all of them the driver of the
// graphics chip needs about twice as long to make the program (1.5 to 2.3 times on a laptop with two drivers), and the picture stands still meanwhile. Without a
// list the program holds all, for things that share it. tests/surfaces.test.js finds a surface that is missing in a list.
export function richMaterial(key, { surfaces = Object.keys(KIND), options = {}, vertexTop = '', vertex = '', normal = '', top = '', color = '', light = '', uniforms } = {}) {
  const marks = Object.keys(KIND).filter((name) => surfaces.includes(name)).map((name) => `#define HAS_${name.toUpperCase()}\n`).join('');
  return tune(lambert(options), `rich-${key}`, {
    vertexTop: RICH_VERTEX + vertexTop,
    normal,
    vertex: `vPaint = aPaint; vInfo = aInfo; vM = aUv;\n${vertex}`,
    top: marks + RICH + top,
    color: `vec3 at = cameraPosition + vFar;
      vec3 glow = vec3(0.0); float gloss = 0.0, shine = 0.0;
      diffuseColor.rgb = surface(gloss, shine, glow, at);
      ${color}`,
    light: `{
      float night = vInfo.y / 255.0, lit = vInfo.z / 255.0;
      vec3 wn = transpose(mat3(viewMatrix)) * normal;
      vec3 dir = normalize(vFar);
      // Lamps are above, so floors get more of their light than ceilings.
      float shape = 0.75 + 0.25 * wn.y;
      bool roofed = vInfo.x > 127.5;
      if (roofed) {
        // The light of the sky comes in from the side here, by pale walls and floors: as bright, but hardly blue any more.
        vec3 sky = mix(uEarthPower, uSkyPower, 0.5 + 0.5 * wn.y) * skyLeft;
        glow += diffuseColor.rgb * (vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))) - sky) * 0.9;
      }
      glow += diffuseColor.rgb * (vPaint.a * 2.4 + vec3(1.0, 0.68, 0.36) * lampAt(at) * shape + vec3(1.0, 0.96, 0.88) * shape * (night * (uNight * 0.6 + 0.15) + lit));
      if (gloss > 0.001) {
        vec3 r = reflect(dir, wn);
        float fres = pow(1.0 - max(dot(-dir, wn), 0.0), 4.0);
        vec3 seen = skyLight(vec3(r.x, max(r.y, 0.0), r.z));
        seen = mix(seen * 0.3, seen, smoothstep(-0.02, 0.2, r.y));
        if (lit > 0.02 || roofed) {
          // Inside, shiny floors mirror the rows of lamps on the ceiling.
          vec2 dx = dFdx(vFar.xz), dy = dFdy(vFar.xz), ux = dFdx(vM), uy = dFdy(vM); // not from 'at': its numbers are so large that small steps get lost
          float det = dx.x * dy.y - dx.y * dy.x;
          seen = vec3(0.05);
          if (wn.y > 0.5 && abs(det) > 1e-9) {
            vec2 k = vec2(r.x * dy.y - r.z * dy.x, dx.x * r.z - dx.y * r.x) / det;
            vec2 c = vM + (ux * k.x + uy * k.y) * (3.1 / max(r.y, 0.12));
            float row = smoothstep(0.62, 0.1, abs(fract(c.y / 4.6 + 0.5) - 0.5) * 4.6);
            seen = vec3(0.10) + vec3(1.0, 0.97, 0.9) * row * 0.9;
          }
          seen *= min(1.0, lit * 1.6);
        }
        glow += seen * gloss * (0.16 + 0.84 * fres);
      }
      ${light}
      totalEmissiveRadiance += glow;
    }`,
    uniforms,
  });
}

// See-through panes. The colour is what they add, the light of the sky does the rest: less of it with `tint`, how clean the glass is.
// seen: GLSL for what the pane mirrors in the direction r, if it is not only the sky. top: functions it needs. tint: GLSL for its own colour and how much of what is
// behind it hides. first: GLSL that comes before all that.
export function glassMaterial(key = 'glass', { vertexTop = '', vertex = '', normal = '', first = '', top = '', uniforms, seen = 'skyLight(vec3(r.x, max(r.y, 0.0), r.z)) * smoothstep(-0.1, 0.2, r.y)', tint = 'vec4(lin(vPaint.rgb), 0.2 + vPaint.a * 0.8)' } = {}) {
  return tune(lambert({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), `glass-${key}`, {
    uniforms,
    vertexTop: RICH_VERTEX + vertexTop,
    normal,
    vertex: `vPaint = aPaint; vInfo = aInfo; vM = aUv;\n${vertex}`,
    top: `varying vec4 vPaint; flat varying vec4 vInfo; varying vec2 vM;\n${top}`,
    // Water in the jets of a fountain (kind 17) comes in drops that run along the tube: its length is vM.y.
    color: `${first}diffuseColor = ${tint};
      if (int(vInfo.x + 0.5) % 128 == 17) {
        float drop = smoothstep(0.2, 0.8, 0.5 + 0.5 * sin((vM.y * 1.6 - uTime * 2.6) * 6.2832));
        diffuseColor = vec4(diffuseColor.rgb * (0.7 + 0.8 * drop), diffuseColor.a * (0.25 + 1.6 * drop));
      }`,
    light: `{
      vec3 wn = transpose(mat3(viewMatrix)) * normal, dir = normalize(vFar);
      vec3 r = reflect(dir, wn);
      float fres = pow(1.0 - abs(dot(dir, wn)), 3.0);
      float lit = vInfo.z / 255.0, dull = 1.0 - vInfo.w / 255.0;
      vec3 seen = mix(${seen}, vec3(0.35), step(0.02, lit));
      totalEmissiveRadiance += seen * (0.10 + 0.9 * fres) * dull;
      diffuseColor.a = min(1.0, diffuseColor.a + fres * 0.6 * dull);
    }`,
  });
}
