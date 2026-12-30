// The paint of the buses that stand at a platform, see standing.js. It gives the surfaces of a vehicle the same look as carPaint() in life/carshapes.js gives
// those that drive, but it knows no brake and no indicator. So its program is short, and the page
// does not have to load the shapes of all cars for it.

import { glassMaterial, richMaterial } from '../../world/materials.js';

// The numbers of the surfaces in the lists of a vehicle, as in K of life/carshapes.js. tests/standing.test.js compares them.
export const SURFACES = { paint: 20, head: 21, tail: 22, stop: 23, left: 24, right: 25, plate: 26, dark: 27, tyre: 28, metal: 29, trim: 30, inside: 31, cloth: 32, lamp: 34, lit: 36 };
const { paint, head, tail, stop, left, right, plate, dark, tyre, metal, trim, inside, lamp, lit } = SURFACES;

const COLOUR = /* glsl */ `
int k = int(vInfo.x + 0.5);
vec3 base = lin(vPaint.rgb);
float late = max(uNight, 0.0);
diffuseColor.rgb = base;
gloss = 0.0;
if (k == ${paint}) {
  // Clear coat, and the dust of the road low down.
  float dust = 1.0 - smoothstep(0.2, 0.66, vM.y);
  diffuseColor.rgb = mix(base, vec3(0.13, 0.105, 0.08), dust * 0.32);
  gloss = 0.36 * (1.0 - dust * 0.6);
} else if (k == ${dark}) {
  diffuseColor.rgb = base * 0.6;
  gloss = vPaint.r < 0.1 ? 0.2 : 0.62;
  if (vInfo.w > 0.5) {
    // Windows that are only painted, see shine() in shapes.js. After dark one sees the light inside, less of it behind the seats. On the sides there are posts
    // between them. The windows of an upper deck are 1.85 m higher.
    float h = vM.y > 2.8 ? vM.y - 1.85 : vM.y, post = vInfo.w > 200.0 ? smoothstep(0.08, 0.14, abs(fract(vM.x / 1.55) - 0.5) * 1.55) : 1.0;
    glow += vec3(1.0, 0.97, 0.9) * late * post * mix(0.02, 0.17, smoothstep(1.5, 2.0, h)) * smoothstep(1.34, 1.44, h) * (1.0 - smoothstep(2.22, 2.32, h));
  }
} else if (k == ${trim} || k == ${tyre}) {
  gloss = k == ${trim} ? 0.07 : 0.015;
} else if (k == ${lit}) {
  // The walls inside: by day little light gets into a bus, after dark its lamps are on.
  diffuseColor.rgb = base * mix(0.4, 1.0, late);
  glow += base * late * 0.55;
} else if (k == ${inside}) {
  diffuseColor.rgb = base * 0.85;
} else if (k == ${lamp}) {
  glow += vec3(0.95, 0.97, 1.0) * late * 0.9;
} else if (k == ${metal}) {
  gloss = 0.5;
} else if (k == ${head}) {
  // A dark lens with a bright reflector and a round lamp in it.
  vec2 q = fract(vM);
  float eye = 1.0 - smoothstep(0.7, 1.0, length((q - vec2(0.34, 0.5)) * vec2(5.0, 2.4)));
  diffuseColor.rgb = base * mix(0.34 + 0.6 * smoothstep(0.1, 0.55, q.y) * (1.0 - smoothstep(0.75, 1.0, q.y)), 0.95, eye);
  gloss = 0.8;
  glow += vec3(1.0, 0.94, 0.82) * (0.12 + 1.6 * late + eye * 2.0 * late);
} else if (k == ${tail} || k == ${stop}) {
  gloss = 0.55;
  if (k == ${tail}) glow += vec3(1.0, 0.045, 0.02) * (0.06 + 0.55 * late);
} else if (k == ${left} || k == ${right}) {
  gloss = 0.5;
} else if (k == ${plate}) {
  // Blank, as in carPaint(). Without a little gloss a black one looks like a hole. After dark a lamp shines on it.
  gloss = 0.2;
  glow += base * late * 0.25;
}`;

// The sun glints on clear coat and glossy parts.
const LIGHT = /* glsl */ `
if (gloss > 0.2) {
  float hit = max(dot(reflect(dir, wn), uSun), 0.0);
  glow += uSunPower * sunLeft * (pow(hit, 90.0) * 0.45 + pow(hit, 9.0) * 0.025) * gloss;
}`;

export const solid = richMaterial('standing', { surfaces: [], top: 'uniform vec3 uSunPower;', color: COLOUR, light: LIGHT });
// The panes are in the list twice, see glazed() in shapes.js: first only those that look away from the viewer are drawn, then those that look at them.
export const glass = glassMaterial('standing', { first: 'if (gl_FrontFacing == (vInfo.y < 0.5)) discard;\n' });
for (const material of [solid, glass]) material.userData.later = true; // their programs are made when somebody comes near, see standing.js
