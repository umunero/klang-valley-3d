// The avatar: the person you control. One mesh, drawn in one go. The skeleton (rig.js) moves it, the vertex shader bends the skin
// around the bones, and the colours of skin, face and clothes are painted from the place on the body.

import * as THREE from 'three';
import { tune } from '../world/shade.js';
import { LOOKS, buildShape } from './avatar-dress.js';
import { FINE, PLAIN, SLOT } from './avatar-shape.js';
import { COUNT, Rig } from './rig.js';

const SKIN_CODE = /* glsl */ `
attribute vec4 aSkin; // a bone, another bone, how much of the other one (0 to 255), and the colour
uniform vec4 uBone[${COUNT * 3}]; // three rows for every bone: where a point of the standing body is now
vec3 skinned(vec3 p) {
  int a = int(aSkin.x + 0.5) * 3, b = int(aSkin.y + 0.5) * 3;
  float w = aSkin.z / 255.0;
  vec4 q = vec4(p, 1.0);
  vec3 u = vec3(dot(uBone[a], q), dot(uBone[a + 1], q), dot(uBone[a + 2], q));
  if (w <= 0.0) return u;
  return mix(u, vec3(dot(uBone[b], q), dot(uBone[b + 1], q), dot(uBone[b + 2], q)), w);
}
vec3 skinnedDir(vec3 n) {
  int a = int(aSkin.x + 0.5) * 3, b = int(aSkin.y + 0.5) * 3;
  float w = aSkin.z / 255.0;
  vec3 u = vec3(dot(uBone[a].xyz, n), dot(uBone[a + 1].xyz, n), dot(uBone[a + 2].xyz, n));
  if (w <= 0.0) return u;
  return normalize(mix(u, vec3(dot(uBone[b].xyz, n), dot(uBone[b + 1].xyz, n), dot(uBone[b + 2].xyz, n)), w));
}
`;

const PAINT = /* glsl */ `
uniform vec3 uColor[12];
uniform float uStyle, uInside;
varying vec3 vPaint, vBody; flat varying float vSlot;
// Eyes, brows, lips and a little colour in the cheeks. uStyle: 0 a young man, 1 a woman, 2 an older man.
vec3 faceOf(vec3 c, vec3 b) {
  float side = abs(b.z);
  float lady = step(0.5, uStyle) * step(uStyle, 1.5), elder = step(1.5, uStyle);
  float open = length(vec2((side - 0.031) / (0.0138 + 0.0008 * lady), (b.y - 1.6335) / 0.0064));
  float iris = length(vec2(side - 0.031, b.y - 1.6335));
  vec3 eye = mix(vec3(0.78, 0.76, 0.72) * (1.0 - 0.12 * elder), vec3(0.03, 0.017, 0.012), smoothstep(0.0068, 0.0054, iris));
  c *= 1.0 - (0.3 + 0.1 * elder) * smoothstep(0.036, 0.012, length(vec2((side - 0.031) * 0.8, b.y - 1.641)));
  c = mix(c, c * vec3(1.07, 0.8, 0.78), smoothstep(0.03, 0.0, length(vec2(side - 0.045, b.y - 1.588))) * (0.45 + 0.3 * lady));
  c = mix(c, vec3(0.02), smoothstep(1.3, 1.02, open) * step(1.6335, b.y) * (0.85 + 0.15 * lady));
  c = mix(c, eye, smoothstep(1.04, 0.92, open));
  // Thin brows, high over the eyes, with an arch: highest over the eye and falling away to the temple, a little thinner there
  float th = (0.0031 - 0.0007 * lady + 0.0007 * elder) * (1.0 - 0.45 * smoothstep(0.034, 0.054, side));
  float arch = side - 0.036;
  float brow = smoothstep(th, th * 0.45, abs(b.y - 1.6675 - lady * 0.0012 + arch * arch * (mix(4.0, 11.0, step(0.0, arch)) + 3.0 * lady))) * smoothstep(0.01, 0.018, side) * smoothstep(0.054, 0.046, side);
  c = mix(c, mix(vec3(0.025, 0.017, 0.013), vec3(0.2, 0.2, 0.21), elder), brow * 0.85);
  // The lips are only a little darker than the skin, and the colour goes a little past the edge of the lips, so that there is no pale outline
  float mouth = length(vec2(b.z / 0.031, (b.y - 1.5655) / 0.0125));
  c = mix(c, c * mix(vec3(0.94, 0.8, 0.78), vec3(0.88, 0.66, 0.66), lady), smoothstep(1.25, 0.8, mouth));
  c *= 1.0 - 0.4 * smoothstep(0.0016, 0.0004, abs(b.y - 1.5655)) * smoothstep(0.026, 0.02, side);
  c *= 1.0 - 0.5 * smoothstep(0.012, 0.004, length(vec2(side - 0.0075, b.y - 1.5925))) * step(0.09, b.x);
  if (elder > 0.5) {
    // lines on the forehead, from the nose to the mouth, bags under the eyes, a grey moustache and a little stubble
    float cell = 0.0105;
    c *= 1.0 - 0.14 * (1.0 - smoothstep(0.0003, 0.0011, abs(fract((b.y - 1.68) / cell) - 0.5) * cell)) * step(1.68, b.y) * step(b.y, 1.71) * smoothstep(0.052, 0.038, side);
    vec2 q = vec2(side, b.y) - vec2(0.017, 1.595);
    float along = dot(q, vec2(0.4244, -0.9055));
    c *= 1.0 - 0.3 * smoothstep(0.0018, 0.0004, abs(dot(q, vec2(0.9055, 0.4244)))) * step(0.0, along) * step(along, 0.0353);
    c *= 1.0 - 0.14 * smoothstep(0.0035, 0.0, abs(b.y - 1.6165) - 0.0015) * smoothstep(0.01, 0.018, side) * smoothstep(0.05, 0.04, side);
    // (the moustache is a little shape of hair, in avatar-dress.js: here it is only painted, and this is all there is on the weak level)
    float mu = side / 0.037, mid = 1.5835 - 0.01 * pow(mu, 1.6), tall = 0.0046 * (1.0 - 0.5 * mu * mu) + 0.0006;
    c = mix(c, vec3(0.5, 0.5, 0.5) * c.g * 2.2, 0.6 * smoothstep(tall, tall * 0.55, abs(b.y - mid)) * smoothstep(1.0, 0.85, mu));
    c *= 1.0 - 0.18 * smoothstep(1.575, 1.55, b.y) * step(b.y, 1.575) * smoothstep(0.55, 0.9, texture2D(uNoise, b.zy * 60.0).g) * step(1.508, b.y);
  }
  return c;
}

vec3 youngDress(vec3 c, int slot, vec3 b, float side, float fine, vec4 n, vec4 m) {
  if (slot == 2 || slot == 10) {
    // The sweatshirt: knitted ribs at the cuffs and the hem, a pocket in front, folds at the elbows
    if (slot == 10) c *= 0.78 + 0.22 * step(0.5, fract((b.y < 1.0 ? b.z + b.x : b.x + b.z) * 120.0));
    else {
      float pocket = once(b.y, 0.86, 1.02, fwidth(b.y)) * once(side, 0.0, 0.125, fwidth(b.z)) * step(0.09, b.x);
      float edge = max(once(b.y, 0.855, 0.862, fwidth(b.y)) * once(side, 0.0, 0.125, fwidth(b.z)), once(side, 0.12, 0.128, fwidth(b.z)) * once(b.y, 0.86, 1.02, fwidth(b.y))) * step(0.09, b.x);
      c *= 1.0 - 0.06 * pocket - 0.25 * edge * fine;
      c *= 1.0 - 0.16 * smoothstep(0.0, 0.45, 1.3 - b.y) * (0.6 + 0.4 * n.g) * step(b.y, 1.18);
    }
    return c * (0.9 + 0.2 * n.g) * (0.92 + 0.16 * m.r);
  }
  if (slot == 3) {
    // Jeans: faded at the thighs and knees, stitches, and pockets at the back
    float wear = smoothstep(0.62, 0.8, b.y) * (1.0 - smoothstep(0.9, 1.0, b.y)) * 0.2 + smoothstep(0.43, 0.52, b.y) * (1.0 - smoothstep(0.52, 0.6, b.y)) * 0.16;
    c = mix(c, c * vec3(1.5, 1.45, 1.3), wear * (0.5 + n.g));
    float pocket = once(b.y, 0.86, 0.98, fwidth(b.y)) * once(side, 0.02, 0.118, fwidth(b.z)) * step(b.x, -0.085);
    float edge = max(once(abs(b.y - 0.98), 0.0, 0.004, fwidth(b.y)) * once(side, 0.02, 0.118, fwidth(b.z)), once(abs(side - 0.07), 0.0, 0.003, fwidth(b.z)) * once(b.y, 0.86, 0.98, fwidth(b.y))) * step(b.x, -0.085);
    c = mix(c, vec3(0.62, 0.45, 0.2) * c.g * 3.0, 0.45 * edge * fine);
    c *= 1.0 - 0.14 * pocket;
    c *= 1.0 - 0.2 * once(b.y, 1.004, 1.034, fwidth(b.y));
    return c * (0.8 + 0.36 * n.g + 0.14 * m.r);
  }
  if (slot == 4) return c * (0.9 + 0.2 * m.r) * (1.0 - 0.2 * smoothstep(0.075, 0.1, b.y));
  if (slot == 6) return mix(c, vec3(0.04), smoothstep(0.0095, 0.004, b.y) * 0.8) * (0.9 + 0.2 * m.r);
  if (slot == 7) {
    c *= 0.82 + 0.3 * n.g;
    c *= 1.0 - 0.5 * fine * max(once(abs(b.y - 1.05), 0.0, 0.003, fwidth(b.y)), once(abs(b.y - 1.34), 0.0, 0.003, fwidth(b.y)));
    return c;
  }
  return c * (0.9 + 0.2 * m.r);
}

vec3 womanDress(vec3 c, int slot, vec3 b, float side, float fine, vec4 n, vec4 m) {
  if (slot == 2) {
    // A blouse: soft folds, a row of buttons down the front
    c *= 0.93 + 0.05 * sin(b.z * 70.0 + sin(b.y * 9.0) * 1.5 + n.r * 2.0) + 0.04 * n.g;
    float front = step(0.09, b.x) * step(0.9, b.y) * step(b.y, 1.42);
    c = mix(c, vec3(0.8), smoothstep(0.0045, 0.0025, length(vec2(b.z, (fract(b.y / 0.085) - 0.5) * 0.085))) * front * fine);
    c *= 1.0 - 0.1 * smoothstep(0.003, 0.0008, abs(b.z)) * front;
    return c;
  }
  if (slot == 10) {
    // The tudung: cloth with soft folds
    float w = 0.5 + 0.5 * sin(b.z * 55.0 + b.y * 22.0 + n.r * 3.0), w2 = 0.5 + 0.5 * sin(b.y * 40.0 - b.z * 30.0 + m.g * 4.0);
    return c * (0.84 + 0.12 * w + 0.08 * w2);
  }
  if (slot == 3) {
    // Trousers: a fine weave and a crease down the front of each leg
    float crease = smoothstep(0.004, 0.001, abs(side - 0.09)) * step(0.0, b.x) * step(b.y, 0.9);
    return c * (0.88 + 0.16 * m.r + 0.06 * sin(b.y * 300.0)) * (1.0 - 0.2 * crease);
  }
  if (slot == 4) return c * (0.75 + 0.5 * m.r);
  if (slot == 7) {
    c *= 0.85 + 0.25 * n.g;
    return c * (1.0 - 0.3 * once(abs(b.y - 0.745), 0.0, 0.002, fwidth(b.y)));
  }
  if (slot == 11) {
    // The pass: a photo and two lines
    c = mix(c, lin(vec3(0.25, 0.4, 0.6)), once(b.y, 1.15, 1.178, fwidth(b.y)) * once(b.z, -0.019, 0.001, fwidth(b.z)));
    return mix(c, vec3(0.2), once(b.y, 1.128, 1.134, fwidth(b.y)) * once(b.z, -0.02, 0.02, fwidth(b.z)) * 0.7);
  }
  return c * (0.9 + 0.2 * m.r);
}

vec3 manDress(vec3 c, int slot, vec3 b, float side, float fine, vec4 n, vec4 m) {
  if (slot == 2) {
    // Batik: big flowers with five petals and leaves, in gold on dark brown, with room between them. The pattern goes round the shirt
    // (the same on both sides of the middle, as on a real shirt) and is 13 cm high, so that it is seen from a long way.
    vec2 q = vec2(abs(atan(b.z, b.x - 0.01)) * 0.19, b.y) * 7.5;
    float aa = clamp(max(fwidth(q.x), fwidth(q.y)) * 1.3, 0.05, 0.5);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 f = fract(q) - 0.5, e = abs(f);
    float r = length(f);
    float flower = 1.0 - smoothstep(0.25 + 0.1 * cos(5.0 * atan(f.y, f.x)), 0.25 + 0.1 * cos(5.0 * atan(f.y, f.x)) + aa, r);
    float heart = 1.0 - smoothstep(0.085, 0.085 + aa, r);
    vec2 w = vec2(e.x + e.y, e.x - e.y) * 0.7071;
    float leaf = (1.0 - smoothstep(1.0, 1.0 + aa * 4.0, length(vec2((w.x - 0.47) / 0.17, w.y / 0.062)))) * (1.0 - flower);
    float bud = 1.0 - smoothstep(0.06, 0.06 + aa, length(e - 0.5));
    vec3 gold = lin(uColor[10]) * (0.8 + 0.3 * m.r);
    c *= 0.75 + 0.5 * n.g;
    vec3 ground = c;
    c = mix(c, gold * vec3(0.62, 0.74, 0.5), max(leaf, bud) * 0.92);
    c = mix(c, gold, flower * 0.94);
    c = mix(c, ground * 0.7, heart);
    float pocket = once(b.y, 1.17, 1.25, fwidth(b.y)) * once(b.z, -0.125, -0.045, fwidth(b.z)) * step(0.09, b.x);
    float edge = max(once(abs(b.y - 1.17), 0.0, 0.003, fwidth(b.y)) * once(b.z, -0.125, -0.045, fwidth(b.z)), max(once(abs(b.z + 0.125), 0.0, 0.003, fwidth(b.z)), once(abs(b.z + 0.045), 0.0, 0.003, fwidth(b.z))) * once(b.y, 1.17, 1.25, fwidth(b.y))) * step(0.09, b.x);
    c *= 1.0 - 0.3 * edge;
    c = mix(c, vec3(0.8, 0.78, 0.7), smoothstep(0.004, 0.0025, length(vec2(b.z, (fract(b.y / 0.09) - 0.5) * 0.09))) * step(0.1, b.x) * step(0.8, b.y) * step(b.y, 1.42) * fine);
    return c * (0.92 + 0.12 * n.g);
  }
  if (slot == 3) {
    // Khaki: a fine weave, a crease down the front
    float crease = smoothstep(0.004, 0.001, abs(side - 0.09)) * step(0.0, b.x) * step(b.y, 0.9);
    return c * (0.86 + 0.2 * n.g + 0.08 * m.r) * (1.0 - 0.14 * crease);
  }
  if (slot == 4) return c * (0.8 + 0.4 * m.r) * (1.0 - 0.3 * once(b.x, 0.146, 0.151, fwidth(b.x)));
  if (slot == 7) {
    // The camera: black, with a silver plate on top
    c = mix(c, lin(vec3(0.72)), smoothstep(1.206, 1.211, b.y));
    return c * (0.85 + 0.2 * m.r);
  }
  if (slot == 8) {
    // The belt, with a buckle
    return mix(c * (0.9 + 0.2 * m.r), lin(vec3(0.62, 0.56, 0.4)), step(0.1, b.x) * once(side, 0.0, 0.018, fwidth(b.z)) * step(1.015, b.y) * step(b.y, 1.05));
  }
  return c * (0.9 + 0.2 * m.r);
}

vec3 dressed(vec3 c) {
  vec3 b = vBody;
  int slot = int(vSlot + 0.5);
  float side = abs(b.z), fine = 1.0 - smoothstep(0.002, 0.012, fwidth(b.y));
  vec4 n = texture2D(uNoise, vec2(b.z * 1.4 + b.x * 0.9, b.y * 0.45)), m = texture2D(uNoise, vec2(b.x + b.z, b.y) * 3.1);
  if (slot == 0) {
    c *= 0.96 + 0.08 * n.g;
    if (b.y > 1.5 && b.x > 0.04) c = faceOf(c, b);
    return c;
  }
  if (slot == 1) {
    c *= 0.7 + 0.6 * texture2D(uNoise, vec2(b.z * 5.0 + b.x * 3.0, b.y * 0.8)).r;
    // an older man has thin hair on the crown: the scalp shows through
    return mix(c, lin(uColor[0]) * 0.85, step(1.5, uStyle) * smoothstep(1.715, 1.742, b.y) * (0.3 + 0.5 * n.r));
  }
  if (slot == 5) return c * (0.9 + 0.2 * m.r);
  if (uStyle < 0.5) return youngDress(c, slot, b, side, fine, n, m);
  if (uStyle < 1.5) return womanDress(c, slot, b, side, fine, n, m);
  return manDress(c, slot, b, side, fine, n, m);
}
`;

// Two materials for one person: the body, and the shadow it casts. Every avatar has its own bones, so it needs its own pair.
// light: the light inside trains and stations, shared with the people in the crowd (see peopleMaterials).
export function avatarMaterials(light, look, bones) {
  const colors = new Float32Array(36), style = { value: look.style ?? 0 };
  Object.entries(SLOT).forEach(([name, i]) => {
    const hex = look.colors[name] ?? 0x808080;
    colors[i * 3] = ((hex >> 16) & 255) / 255;
    colors[i * 3 + 1] = ((hex >> 8) & 255) / 255;
    colors[i * 3 + 2] = (hex & 255) / 255;
  });
  const body = tune(new THREE.MeshLambertMaterial(), 'avatar', {
    vertexTop: `${SKIN_CODE}\nuniform vec3 uColor[12];\nvarying vec3 vPaint, vBody; flat varying float vSlot;`,
    normal: 'objectNormal = skinnedDir(objectNormal);',
    vertex: 'vBody = position; vSlot = aSkin.w; vPaint = uColor[int(aSkin.w + 0.5)]; transformed = skinned(position);',
    top: PAINT,
    color: 'diffuseColor.rgb = dressed(lin(vPaint));',
    light: `{
      vec3 wn = transpose(mat3(viewMatrix)) * normal;
      totalEmissiveRadiance += diffuseColor.rgb * (vec3(1.0, 0.68, 0.36) * lampAt(cameraPosition + vFar) * (0.65 + 0.35 * wn.y) + vec3(0.62, 0.63, 0.64) * uInside * (0.72 + 0.42 * wn.y));
    }`,
    uniforms: { uInside: light, uBone: bones, uColor: { value: colors }, uStyle: style },
  });
  const shadow = tune(new THREE.MeshDepthMaterial(), 'avatar-shadow', { vertexTop: SKIN_CODE, vertex: 'transformed = skinned(position);', uniforms: { uBone: bones } });
  return { body, shadow, style };
}

export class Avatar {
  // light: see peopleMaterials. look: one of LOOKS. plain: a simpler body for weak devices.
  constructor(scene, light, { look = LOOKS.student, shadows = true, plain = false } = {}) {
    this.look = look;
    this.rig = new Rig(look.fig?.arm ?? 1);
    this.bones = { value: this.rig.matrices };
    const { body, shadow } = avatarMaterials(light, look, this.bones);
    const shape = buildShape(look, plain ? PLAIN : FINE);
    this.triangles = shape.triangles;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(shape.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(shape.nor, 4, true));
    g.setAttribute('aSkin', new THREE.BufferAttribute(shape.skin, 4, false));
    g.setIndex(new THREE.BufferAttribute(shape.idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
    this.mesh = new THREE.Mesh(g, body);
    this.mesh.customDepthMaterial = shadow;
    this.mesh.castShadow = shadows;
    this.mesh.receiveShadow = shadows;
    this.last = NaN;
    this.rig.update(0.016, { x: 0, y: 0, z: 0 });
    scene.add(this.mesh);
  }

  // Somebody who is put in a new place has forgotten what they were doing.
  reset() {
    this.rig.reset();
    this.last = NaN;
  }

  // p: the player (or anything with x, y, z, turn, step, stride, sit, air, speed, vy, high).
  draw(p, now = typeof performance === 'undefined' ? 0 : performance.now()) {
    const dt = Number.isNaN(this.last) ? 0.016 : (now - this.last) / 1000;
    this.last = now;
    this.rig.update(dt, p);
    this.mesh.position.set(p.x, p.y, p.z);
    this.mesh.visible = p.visible !== false;
  }
}

export { FINE, PLAIN };
