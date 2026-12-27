// The avatar: the person you control. One mesh, drawn in one go. The skeleton (rig.js) moves it, the vertex shader bends the skin
// around the bones, and the colours of skin, face and clothes are painted from the place on the body.

import * as THREE from 'three';
import { tune } from '../world/shade.js';
import { fixed } from '../world/shortway.js';
import { LOOKS, buildShape } from './avatar-dress.js';
import { FINE, PLAIN, SLOT } from './avatar-shape.js';
import { BUILT, COUNT, Rig } from './rig.js';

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
uniform float uInside;
varying vec3 vPaint, vBody; flat varying float vSlot;
// Eyes, brows, lips and a little colour in the cheeks: the face of a man of about fifty-five.
vec3 faceOf(vec3 c, vec3 b) {
  float side = abs(b.z);
  float sm = 0.0032 * min(1.0, b.z * b.z / 0.000729); // the corners of the mouth are higher than the middle: a smile
  float open = length(vec2((side - 0.031) / 0.0138, (b.y - 1.6335) / 0.0064));
  float iris = length(vec2(side - 0.031, b.y - 1.6335));
  vec3 eye = mix(vec3(0.78, 0.76, 0.72) * 0.88, vec3(0.03, 0.017, 0.012), smoothstep(0.0068, 0.0054, iris));
  c *= 1.0 - 0.4 * smoothstep(0.036, 0.012, length(vec2((side - 0.031) * 0.8, b.y - 1.641)));
  c = mix(c, c * vec3(1.07, 0.8, 0.78), smoothstep(0.03, 0.0, length(vec2(side - 0.045, b.y - 1.588))) * 0.45);
  c = mix(c, vec3(0.02), smoothstep(1.3, 1.02, open) * step(1.6335, b.y) * 0.85);
  c = mix(c, eye, smoothstep(1.04, 0.92, open));
  c = mix(c, vec3(0.95), smoothstep(0.0021, 0.0012, length(vec2(side - 0.0283, b.y - 1.6368))) * smoothstep(1.04, 0.92, open) * 0.85);
  // Thin brows, high over the eyes, with an arch: highest over the eye and falling away to the temple, a little thinner there
  float th = 0.0038 * (1.0 - 0.45 * smoothstep(0.034, 0.054, side));
  float arch = side - 0.036;
  float brow = smoothstep(th, th * 0.45, abs(b.y - 1.6675 + arch * arch * mix(4.0, 11.0, step(0.0, arch)))) * smoothstep(0.01, 0.018, side) * smoothstep(0.054, 0.046, side);
  c = mix(c, vec3(0.2, 0.2, 0.21), brow * 0.85);
  // The lips are only a little darker than the skin, and the colour goes a little past the edge of the lips, so that there is no pale outline
  float mouth = length(vec2(b.z / 0.031, (b.y - 1.5655 - sm) / 0.0125));
  c = mix(c, c * vec3(0.94, 0.8, 0.78), smoothstep(1.25, 0.8, mouth));
  c *= 1.0 - 0.4 * smoothstep(0.0016, 0.0004, abs(b.y - 1.5655 - sm)) * smoothstep(0.026, 0.02, side);
  c *= 1.0 - 0.5 * smoothstep(0.012, 0.004, length(vec2(side - 0.0075, b.y - 1.5925))) * step(0.09, b.x);
  {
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

vec3 outfit(vec3 c, int slot, vec3 b, float side, float fine, vec4 n, vec4 m, float frame) {
  if (slot == 2) {
    // Batik: big flowers with five petals, pointed leaves and a few dots, in gold, olive and cream on dark brown. The print goes round the shirt
    // in whole cells and is the same on both sides of the middle (as on a real shirt), so that there is no seam; a sleeve and the collar have
    // their own cells round them, as big as those of the body. Every cell has a little size of its own.
    float turn = frame < 0.5 ? atan(b.z, b.x - 0.01) : frame < 1.5 ? atan(b.z - sign(b.z) * (0.163 + 0.024 * (1.395 - clamp(b.y, 1.1, 1.395))), b.x) : atan(b.z, b.x + 0.012);
    float cells = frame < 0.5 ? 8.0 : frame < 1.5 ? 4.0 : 3.0;
    vec2 q = vec2(abs(turn) * cells / 6.2831853, b.y * 7.5);
    float aa = clamp(max(fwidth(q.x), fwidth(q.y)) * 1.3, 0.05, 0.5);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 id = floor(q), f = fract(q) - 0.5, e = abs(f);
    float h1 = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453), h2 = fract(sin(dot(id, vec2(269.5, 183.3))) * 43758.5453);
    float r = length(f), size = 0.9 + 0.2 * h1;
    float petal = (0.25 + 0.1 * sin(5.0 * atan(f.y, f.x))) * size;
    float flower = 1.0 - smoothstep(petal, petal + aa, r);
    float disc = 1.0 - smoothstep(0.105 * size, 0.105 * size + aa, r), heart = 1.0 - smoothstep(0.058 * size, 0.058 * size + aa, r);
    // a leaf along each diagonal: pointed at both ends, with a rib
    vec2 w = vec2(e.x + e.y, e.x - e.y) * 0.7071;
    float t = (w.x - 0.47) / (0.17 * (0.85 + 0.3 * h2));
    float width = 0.066 * pow(max(0.0, 1.0 - t * t), 0.75);
    float leaf = (1.0 - smoothstep(width, width + aa * 0.5, abs(w.y))) * step(abs(t), 1.0) * (1.0 - flower);
    float rib = leaf * (1.0 - smoothstep(0.004, 0.01 + aa * 0.3, abs(w.y))) * step(abs(t), 0.85);
    float bud = 1.0 - smoothstep(0.06, 0.06 + aa, length(e - 0.5));
    float dots = 1.0 - smoothstep(0.02, 0.02 + aa, length(vec2(e.x - 0.5, e.y)));
    vec3 gold = lin(uColor[10]) * (0.8 + 0.3 * m.r), cream = lin(uColor[6]) * (0.78 + 0.2 * m.r);
    c *= 0.75 + 0.5 * n.g;
    vec3 ground = c;
    vec3 olive = gold * vec3(0.44, 0.6, 0.34);
    c = mix(c, cream * 0.75, dots * 0.8);
    c = mix(c, olive, leaf * 0.94);
    c = mix(c, olive * 0.7, rib * 0.6);
    c = mix(c, olive, bud * 0.94);
    c = mix(c, gold * (1.0 - 0.28 * smoothstep(petal - 0.035, petal, r)), flower * 0.96);
    c = mix(c, mix(gold, cream, 0.6), disc * 0.95);
    c = mix(c, ground * 0.6, heart);
    if (frame < 0.5) {
      float pocket = once(b.y, 1.17, 1.25, fwidth(b.y)) * once(b.z, -0.125, -0.045, fwidth(b.z)) * step(0.09, b.x);
      float edge = max(once(abs(b.y - 1.17), 0.0, 0.003, fwidth(b.y)) * once(b.z, -0.125, -0.045, fwidth(b.z)), max(once(abs(b.z + 0.125), 0.0, 0.003, fwidth(b.z)), once(abs(b.z + 0.045), 0.0, 0.003, fwidth(b.z))) * once(b.y, 1.17, 1.25, fwidth(b.y))) * step(0.09, b.x);
      c *= 1.0 - 0.3 * edge;
      // the placket down the front, with its two lines of stitches, and the buttons on it
      float placket = (1.0 - smoothstep(0.0008, 0.002, abs(side - 0.0195))) * step(0.09, b.x) * step(0.78, b.y) * step(b.y, 1.43);
      c *= 1.0 - 0.28 * placket;
      float knob = length(vec2(b.z, (fract(b.y / 0.09) - 0.5) * 0.09)) * step(0.1, b.x) * step(0.8, b.y) * step(b.y, 1.42);
      c = mix(c, vec3(0.8, 0.78, 0.7) * (0.8 + 0.2 * smoothstep(0.0, 0.003, knob)), smoothstep(0.0046, 0.0034, knob) * step(0.0001, knob) * fine);
      // the seam across the back (the yoke) and the seams down the sides
      c *= 1.0 - 0.22 * (1.0 - smoothstep(0.0012, 0.0028, abs(b.y - 1.345))) * step(b.x, -0.02) * smoothstep(0.02, 0.05, side);
      c *= 1.0 - 0.16 * (1.0 - smoothstep(0.0012, 0.003, abs(b.x - 0.01))) * step(0.1, side) * step(b.y, 1.3);
    } else if (frame < 1.5) {
      // the stitches of the turned edge of a sleeve
      c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0008, 0.002, abs(b.y - 1.1915)));
    } else {
      // the stitches along the edge of the collar
      c *= 1.0 - 0.26 * (1.0 - smoothstep(0.0008, 0.0022, abs(b.y - 1.4665)));
    }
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
  // the colour number, and (the number of twelves above it) which part the print goes round: 0 the body, 1 a sleeve, 2 the collar
  float frame = floor((vSlot + 0.5) / 12.0);
  int slot = int(vSlot + 0.5 - 12.0 * frame);
  float side = abs(b.z), fine = 1.0 - smoothstep(0.002, 0.012, fwidth(b.y));
  vec4 n = texture2D(uNoise, vec2(b.z * 1.4 + b.x * 0.9, b.y * 0.45)), m = texture2D(uNoise, vec2(b.x + b.z, b.y) * 3.1);
  if (slot == 0) {
    c *= 0.96 + 0.08 * n.g;
    if (b.y > 1.5 && b.x > 0.04) c = faceOf(c, b);
    return c;
  }
  if (slot == 1) {
    c *= 0.7 + 0.6 * texture2D(uNoise, vec2(b.z * 5.0 + b.x * 3.0, b.y * 0.8)).r;
    // short hair fades into the skin at its lower edge (the edge itself is in avatar-dress.js: hairline(1.69, 1.655, 1.58))
    float round = abs(atan(b.z, b.x));
    float edge = round < 0.5 ? 1.69 : round < 1.5 ? mix(1.69, 1.655, smoothstep(0.0, 1.0, round - 0.5)) : mix(1.655, 1.58, smoothstep(0.0, 1.0, (round - 1.5) / 1.64));
    c = mix(lin(uColor[0]) * 0.78, c, max(smoothstep(0.0, 0.024, b.y - edge), step(0.05, b.x) * step(b.y, 1.6))); // (not the moustache, which is hair too)
    // an older man has thin hair on the crown: the scalp shows through
    return mix(c, lin(uColor[0]) * 0.85, smoothstep(1.73, 1.765, b.y) * (0.12 + 0.35 * n.r));
  }
  if (slot == 5) return c * (0.9 + 0.2 * m.r);
  return outfit(c, slot, b, side, fine, n, m, frame);
}
`;

// Two materials for one person: the body, and the shadow it casts. Every avatar has its own bones, so it needs its own pair.
// light: the light inside trains and stations, shared with the people in the crowd (see peopleMaterials).
export function avatarMaterials(light, look, bones) {
  const colors = new Float32Array(36);
  Object.entries(SLOT).forEach(([name, i]) => {
    const hex = look.colors[name] ?? 0x808080;
    colors[i * 3] = ((hex >> 16) & 255) / 255;
    colors[i * 3 + 1] = ((hex >> 8) & 255) / 255;
    colors[i * 3 + 2] = (hex & 255) / 255;
  });
  const body = tune(new THREE.MeshLambertMaterial(), 'avatar', {
    vertexTop: `${SKIN_CODE}\nuniform vec3 uColor[12];\nvarying vec3 vPaint, vBody; flat varying float vSlot;`,
    normal: 'objectNormal = skinnedDir(objectNormal);',
    vertex: 'vBody = position; vSlot = aSkin.w; vPaint = uColor[int(mod(aSkin.w + 0.5, 12.0))]; transformed = skinned(position);',
    top: PAINT,
    color: 'diffuseColor.rgb = dressed(lin(vPaint));',
    light: `{
      vec3 wn = transpose(mat3(viewMatrix)) * normal;
      totalEmissiveRadiance += diffuseColor.rgb * (vec3(1.0, 0.68, 0.36) * lampAt(cameraPosition + vFar) * (0.65 + 0.35 * wn.y) + vec3(0.62, 0.63, 0.64) * uInside * (0.72 + 0.42 * wn.y));
    }`,
    uniforms: { uInside: light, uBone: bones, uColor: { value: colors } },
  });
  const shadow = tune(new THREE.MeshDepthMaterial(), 'avatar-shadow', { vertexTop: SKIN_CODE, vertex: 'transformed = skinned(position);', uniforms: { uBone: bones } });
  return { body, shadow };
}

export class Avatar {
  // light: see peopleMaterials. look: the person to draw (LOOKS.traveller). plain: a simpler body for weak devices. size: how big, 1 for BUILT.
  constructor(scene, light, { look = LOOKS.traveller, shadows = true, plain = false, size = (look.tall ?? BUILT) / BUILT } = {}) {
    this.look = look;
    this.rig = new Rig(look.fig?.arm ?? 1, size);
    this.bones = { value: this.rig.matrices };
    const { body, shadow } = avatarMaterials(light, look, this.bones);
    const shape = buildShape(look, plain ? PLAIN : FINE);
    this.triangles = shape.triangles;
    const g = fixed(new THREE.BufferGeometry()); // the shader moves it, the shape stays the same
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

  // p: the player (or anything with x, y, z, turn, step, stride, sit, air, speed, vy, high). dt: the step of the game in seconds, the one that
  // moved the player; told that, the body feels exactly what the player did. If nobody tells it, the step comes from the clock, which is as
  // uneven as the time the game needed before this call: in a train at 20 m/s, one millisecond too much looks like a push.
  draw(p, dt) {
    if (typeof dt !== 'number' || !(dt >= 0)) {
      const now = typeof performance === 'undefined' ? 0 : performance.now();
      dt = Number.isNaN(this.last) ? 0.016 : (now - this.last) / 1000;
      this.last = now;
    }
    this.rig.update(dt, p);
    this.mesh.position.set(p.x, p.y, p.z);
    this.mesh.visible = p.visible !== false;
  }
}

export { FINE, PLAIN };
