// The surfaces inside a car that one looks at from near by, and how the light falls on them: webbing, padded vinyl, cloth with pleats, carpet, moulded plastic, and the glass of the mirror.
// Only movingcar.js draws them. The cars in the city have the simple surfaces of carshapes.js.
//
// Each place carries how little light gets to it (the first number of its uv, 0 in the light to 1 where there is none), worked out in sagacabin.js. Here it takes away the light of the sky only:
// where the sun shines in through a window it is as bright as outside, and its shadow is the real one. What shines mirrors the windows, not the sun: that would be a sharp dot, also in the shade.

import { K, MODELS, SAGA_MIRRORS, sub, unit } from './carshapes.js';
import { OUTSIDE } from './outsidepaint.js';

export const C = { strap: 44, hide: 45, cloth: 46, felt: 47, hard: 48, view: 49, tweed: 52, skin: 53, flesh: 54, linen: 55 }, LACQUER = 50, RAW = 51, ROAD = 58;
const own = (kind) => (hex) => ({ hex, kind, shady: true });
export const strapOf = own(C.strap), hideOf = own(C.hide), clothOf = own(C.cloth), feltOf = own(C.felt), hardOf = own(C.hard), viewOf = own(C.view), tweedOf = own(C.tweed);
// Both cloths have three numbers for each place: its shade, and where it lay across and along the cloth before that was sewn, in metres. So the threads follow the cloth around every edge, see Fine in carparts.js.

// The driver of the Saga: where his head is between his ears, at the height of his eyes, and how it is turned, in degrees. The same numbers as in models/saga-driver.py, and the same list: how far up his hair begins, by the degrees from his nose around his head.
export const HEAD = { at: [-0.046, 1.108, 0.34], nod: -3, turn: -4 };
export const HAIRLINE = [[0, 0.071], [14, 0.0725], [27, 0.068], [38, 0.054], [48, 0.038], [56, 0.018], [63, -0.01], [68, -0.02], [76, -0.02], [82, -0.004], [89, 0.018], [100, 0.0235], [113, 0.006], [124, -0.03], [140, -0.054], [180, -0.06]];
const num = (v) => v.toFixed(5), bent = (list, x) => list.slice(1).reduce((sum, [a, y], i) => `mix(${sum}, ${num(y)}, clamp((${x} - ${num(list[i][0])}) * ${num(1 / (a - list[i][0]))}, 0.0, 1.0))`, num(list[0][1])); // a line with bends as GLSL
const BEARD = [[0, -0.054], [18, -0.0555], [30, -0.071], [45, -0.063], [60, -0.046], [70, -0.022], [80, -0.022], [88, -0.2]]; // how far up his beard grows, he has shaved
const NOD = (HEAD.nod * Math.PI) / 180, SIDE = (HEAD.turn * Math.PI) / 180, axis = (...v) => `vec3(${v.map(num).join(', ')})`;
// His face, on the smooth skin of the model: hair, brows, eyes and lips. h: the place on his head in metres, to the front, up and to his right. px: how wide a dot of the picture is there. n: noise
const FACE = /* glsl */ `
vec3 faceOf(vec3 base, vec3 h, float px, vec3 n, out float hair) {
  float s = abs(h.z), way = degrees(atan(s, h.x)), front = smoothstep(0.03, 0.055, h.x), e = max(px * 0.7, 0.0003);
  vec3 dark = vec3(0.0105, 0.0085, 0.0075);
  // Warmer at his cheeks, his nose and his ears, darker where he has shaved
  base *= mix(vec3(1.0), vec3(1.1, 0.87, 0.82), 0.6 * front * exp(-dot(vec2((s - 0.043) / 0.022, (h.y + 0.031) / 0.017), vec2((s - 0.043) / 0.022, (h.y + 0.031) / 0.017))) + 0.5 * smoothstep(0.1, 0.112, h.x) + 0.5 * smoothstep(0.075, 0.082, s));
  base *= mix(vec3(1.0), vec3(0.72, 0.77, 0.82), 0.95 * smoothstep(0.004, -0.008, h.y - (${bent(BEARD, 'way')}) + n.x * 0.004) * smoothstep(-0.13, -0.108, h.y) * (1.0 - smoothstep(62.0, 84.0, way)) * (1.0 + n.y * 0.5));
  if (front > 0.0) {
    // The lips, with a dip in the middle, and the line between them
    float t = min(s / 0.0245, 1.0), mouth = h.y + 0.0737 - 0.0006 * t * t, bow = 1.0 - t * t, up = 0.0076 * bow - 0.001 * exp(-s * s / 0.000012), down = 0.0092 * pow(bow, 0.7);
    base *= mix(vec3(1.0), vec3(0.86, 0.67, 0.63), front * step(s, 0.0245) * smoothstep(-0.0008 - e, 0.0008 + e, mouth > 0.0 ? up - mouth : mouth + down));
    base *= 1.0 - 0.72 * (1.0 - smoothstep(0.0003, 0.0009 + e, abs(mouth))) * (1.0 - smoothstep(0.0235, 0.026, s));
    // The nostrils
    base *= 1.0 - 0.8 * (1.0 - smoothstep(0.55, 1.1, length(vec2((s - 0.0068) / 0.0042, (h.x - 0.0985) / 0.0058)))) * (1.0 - smoothstep(-0.0495, -0.0475, h.y)) * smoothstep(-0.058, -0.054, h.y);
    // The eyes: how far a place is from the upper and from the lower lid
    vec2 eye = vec2((s - 0.0315) / 0.0146, h.y + 0.0004 - 0.06 * (s - 0.0315));
    float wide = max(1.0 - eye.x * eye.x, 0.0), lid = 0.0046 * pow(wide, 0.7), over = lid - eye.y, below = eye.y + 0.0037 * wide, open = smoothstep(-e, e, min(over, below)) * step(abs(eye.x), 1.0);
    float iris = length(vec2(s - 0.0315, h.y - 0.0004)), lash = step(abs(eye.x), 1.04);
    vec3 ball = vec3(0.6, 0.56, 0.52) * (1.0 - 0.35 * eye.x * eye.x);
    ball = mix(ball, vec3(0.05, 0.021, 0.011) * (0.7 + 0.6 * smoothstep(0.002, 0.005, iris)), 1.0 - smoothstep(0.0058 - e, 0.0058 + e, iris));
    ball = mix(ball, vec3(0.002), 1.0 - smoothstep(0.0023 - e, 0.0023 + e, iris));
    ball = mix(ball, vec3(0.85), (1.0 - smoothstep(0.0006, 0.0011 + e, length(vec2(h.z - sign(h.z) * 0.0315 - 0.0016, h.y - 0.0022)))) * min(1.0, 0.0011 / e));
    base = mix(base, ball * mix(0.4, 1.0, smoothstep(0.0, 0.003, over)), open);
    base *= 1.0 - 0.85 * lash * (1.0 - smoothstep(0.0004, 0.0012 + e, abs(over + 0.0003))) * min(1.0, 0.0016 / e);
    base *= 1.0 - 0.35 * lash * (1.0 - smoothstep(0.0002, 0.0007 + e, abs(below)));
    base *= 1.0 - 0.3 * lash * (1.0 - smoothstep(0.0003, 0.0012 + e, abs(over + 0.0036))) * wide;
    // The brows, thinner outside, of single hairs
    float b = (s - 0.0105) / 0.041, arch = 0.0178 + 0.0054 * (1.0 - (b - 0.62) * (b - 0.62) / 0.385), thick = mix(0.0056, 0.0018, b * b);
    base = mix(base, dark * 1.8, 0.78 * smoothstep(0.0, 0.16, b) * (1.0 - smoothstep(0.8, 1.0, b)) * (1.0 - smoothstep(0.3, 1.15, abs(h.y - arch) / thick + n.x * 0.7)));
  }
  float line = h.y - (${bent(HAIRLINE, 'way')}) + n.x * 0.005 + n.y * 0.004;
  hair = smoothstep(-0.003 - e, 0.005 + e, line);
  return mix(base, dark * (1.0 + 1.1 * n.z), hair * (0.82 + 0.18 * smoothstep(0.004, 0.02, line)));
}
`;

// Goes above the main part of the shader.
export const CABIN_TOP = /* glsl */ `
float room = 1.0;       // how much light of the sky is left in the cabin
bool cabin = false, looksBack = false;
float sheen = 0.0, dull = 0.0; // how much the surface mirrors the windows, and how blurred they are in it
vec3 bump = vec3(0.0);  // how the surface is tilted by its grain, in the directions of the car
varying vec2 vCloth;    // the place on a cloth, across and along
bool inner(int k) { return k >= ${C.strap} && k <= ${C.view} || k >= ${C.tweed} && k < ${ROAD}; }
${FACE}// Light and dark grains of 2.5 mm all over a cloth, a little warmer here and cooler there. From far away they fade to one grey by themselves, as the small copies of the picture of noise do.
vec3 pepper(vec2 p, float much) {
  vec4 n = texture2D(uNoise, vec2(dot(p, vec2(0.866, 0.5)), dot(p, vec2(-0.5, 0.866))) * 1.55) - 0.5;
  return (1.0 + much * n.r) * (1.0 + vec3(0.06, 0.0, -0.07) * n.g);
}
// The light cloth of the seats: slanting rows of thick stitches in pale grey, sand and a little blue, over a dark ground. px: how wide a dot of the picture is on it, in metres
vec3 weave(vec2 p, float px) {
  float t = dot(p, vec2(-0.5, 0.866)) / 0.0028, row = floor(t), across = fract(t) - 0.5, r = dot(p, vec2(0.866, 0.5)) / 0.0021 + across * 0.75 + hash(vec3(row, 5.0, 1.0)), one = floor(r), e = px * 200.0;
  float a = hash(vec3(one, row, 3.0)), b = hash(vec3(row, one, 11.0)), cord = 1.0 - smoothstep(0.24 - e, 0.5 + e, abs(across)), grain = 1.0 - smoothstep(0.22 - e, 0.52 + e, abs(fract(r) - 0.5)); // each row is a cord of slanting grains
  vec3 yarn = mix(vec3(1.54, 1.52, 1.46), vec3(1.4, 1.47, 1.56), smoothstep(0.45, 0.7, b)) * (0.55 + 0.84 * a);
  float rows = 1.0 - smoothstep(0.0012, 0.0028, px), fine = 1.0 - smoothstep(0.0007, 0.0018, px);
  return mix(vec3(1.0) + 0.16 * cos(across * 6.283) * rows, mix(vec3(0.36, 0.36, 0.37), yarn, cord * (0.5 + 0.5 * grain)), fine) * pepper(p, 0.6);
}
// The dark one: a herringbone, its columns 9.5 mm wide, with a pale thread at every fourth one, rust ones across, and blue dashes between those
vec3 herring(vec2 p, float px) {
  float col = floor(p.x / 0.0095), way = mod(col, 2.0) * 2.0 - 1.0, x = p.x - col * 0.0095, s = (p.y + way * x) / 0.0031 + way * 0.25, one = floor(s), e = px * 230.0;
  float a = hash(vec3(col, one, 7.0)), thread = 1.0 - smoothstep(0.4 - e, 0.62 + e, abs(fract(s) - 0.5) * 2.0), near = 1.0 - smoothstep(0.0008, 0.0021, px);
  vec3 c = mix(vec3(1.0) + 0.09 * way * (1.0 - smoothstep(0.003, 0.007, px)), mix(vec3(0.24, 0.23, 0.24), mix(vec3(1.5, 1.52, 1.56), vec3(1.95, 1.9, 1.8), a), thread), near);
  float w = max(px, 0.0004), pale = abs(fract(p.x / 0.038 + 0.5) - 0.5) * 0.038, rust = abs(fract(p.y / 0.034 + 0.5) - 0.5) * 0.034, blue = abs(fract(p.y / 0.034) - 0.5) * 0.034;
  float faded = 1.0 - smoothstep(0.004, 0.012, px), dash = mix(0.62, step(0.3, fract(p.y / 0.0033 + col * 0.5)), near), some = mix(0.4, step(0.55, hash(vec3(floor(p.x / 0.0031), floor(p.y / 0.017), 9.0))), 1.0 - smoothstep(0.001, 0.003, px));
  c = mix(c, vec3(2.5, 2.05, 1.65), (1.0 - smoothstep(0.0007 - w * 0.5, 0.0007 + w * 0.5, pale)) * min(1.0, 0.0014 / w) * dash * 0.5 * faded);
  c = mix(c, vec3(0.75, 0.3, 0.17), (1.0 - smoothstep(0.0007 - w * 0.5, 0.0007 + w * 0.5, rust)) * min(1.0, 0.0014 / w) * 0.85 * faded);
  return mix(c, vec3(0.45, 0.85, 1.6), (1.0 - smoothstep(0.0008 - w * 0.5, 0.0008 + w * 0.5, blue)) * min(1.0, 0.0016 / w) * some * 0.75 * faded);
}
`;
// In place of carSky() of carshine.js, which gets the name openSky(): the engine mirrors the open bonnet above it, not the sky behind that. at, way: GLSL for the place on the car and the cosine and sine of its direction.
// uHood: where the bonnet turns, and the way in which it points.
export const HOOD_TOP = 'uniform vec4 uHood, uTint;\nbool underHood = false;\nfloat thin = 0.0;\nvec3 carSky(vec3 r, float rough);\n';
export const hoodSky = (at, way) => /* glsl */ `
vec3 carSky(vec3 r, float rough) {
  vec3 seen = openSky(r, rough);
  if (thin > 0.0) seen = mix(seen, 0.5 * (openSky(normalize(vec3(r.x, 0.6, r.z)), 0.6) + openSky(normalize(vec3(r.x, -0.25, r.z)), 0.6)), thin); // see carLight()
  // Over the Klang Valley the sky is pale on most days. With the blue one above the yard a silver car would be a blue car
  float pale = dot(seen, vec3(0.3, 0.5, 0.2));
  seen = mix(seen, vec3(pale), 0.5 * smoothstep(0.0, 0.35, (seen.b - seen.r) / (seen.b + 1e-4)));
  if (!underHood || uHood.w < 0.0) return seen; // shut, or taken away
  vec2 d = vec2(r.x * ${way}.x + r.z * ${way}.y, r.y), h = uHood.xy - ${at}.xy;
  float z = r.z * ${way}.x - r.x * ${way}.y, turn = d.x * uHood.w - d.y * uHood.z;
  if (abs(turn) < 1e-4) return seen;
  float t = (h.x * uHood.w - h.y * uHood.z) / turn, s = (h.x * d.y - h.y * d.x) / turn, e = 0.02 + rough * 0.4;
  if (t < 0.0) return seen;
  float hidden = smoothstep(-e, e, s) * (1.0 - smoothstep(1.08 - e, 1.08 + e, s)) * (1.0 - smoothstep(0.66 - e, 0.66 + e, abs(${at}.z + z * t)));
  return mix(seen, lin(uTint.rgb) / 3.1416 * (uSunPower * 0.2 * sunLeft + mix(uEarthPower, uSkyPower, 0.6) * skyLeft) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05, hidden);
}
`;

// In the vertex shader: an open door stands in the light. ajar: GLSL for how far the door is open that a point belongs to, 0 to 1.
export const CLOTH_TOP = `varying vec2 vCloth;\nbool woven(int k) { return k == ${C.cloth} || k == ${C.tweed}; }\nbool inner(int k) { return k >= ${C.strap} && k <= ${C.view} || k >= ${C.tweed} && k < ${ROAD}; }\n`;
export const cabinVertex = (ajar) => `vCloth = vM; if (woven(int(aInfo.x + 0.5))) vM = vec2(aMore.x, 0.0); if (inner(int(aInfo.x + 0.5))) vM.x *= 1.0 - 0.8 * ${ajar};`;

// The colour. skin: GLSL for the place on the car in metres. metallic: GLSL, 1 when the car has a metallic paint.
export const cabinPaint = (skin, metallic) => /* glsl */ `
{
  int k = int(vInfo.x + 0.5);
  if (k == ${K.left} || k == ${K.right}) burn.g *= 0.6; // amber: a bright light is washed out in the picture, and with more green it is yellow
  if (k == ${LACQUER}) {
    // Under the bonnet: paint with a deep shine, black or in the colour of the car. There too each place carries how little light gets to it.
    float left = 1.0 - clamp(vM.x, 0.0, 1.0), own = vInfo.w / 255.0;
    diffuseColor.rgb = lin(vPaint.rgb) * left * (1.0 + own * step(0.86, ${skin}.x)); // in the bay each sheet also gets the light of those around it
    coat = 0.55 * left;
    flake = ${metallic} * own * 0.8;
  }
  if (k == ${RAW}) {
    // Metal as it came out of the mould, with the grain of the sand and without polish
    vec3 q = ${skin};
    float left = 1.0 - clamp(vM.x, 0.0, 1.0), near = 1.0 - smoothstep(0.0006, 0.003, fwidth(q.x) + fwidth(q.y) + fwidth(q.z));
    vec3 g = abs(cross(dFdx(q), dFdy(q)));
    vec2 at2 = g.y > max(g.x, g.z) ? q.xz : g.x > g.z ? q.zy : q.xy; // seen from the side to which it looks, or the grain would be drawn out like that of wood
    float a = texture2D(uNoise, at2 * 23.0).r - 0.5, c = texture2D(uNoise, at2.yx * 23.0 + 0.71).r - 0.5;
    // Its wide spots are mixed from all three sides, or a round piece would have patches with an edge
    g = pow(g / max(g.x + g.y + g.z, 1e-12), vec3(3.0));
    float b = dot(g / (g.x + g.y + g.z), vec3(texture2D(uNoise, q.zy * 7.0 + 0.37).r, texture2D(uNoise, q.xz * 7.0 + 0.37).r, texture2D(uNoise, q.xy * 7.0 + 0.37).r)) - 0.5;
    diffuseColor.rgb = lin(vPaint.rgb) * left * (1.0 + 0.5 * a * near) * (1.0 + 0.3 * b);
    bump = vec3(a, c, b) * 0.3 * near;
    mirror = 0.2;
  }
  if (k == ${ROAD}) {
    // The road as one sees it below the engine: small stones in tar. It lies in the light of the yard, not in the shade of the bay
    vec2 q = ${skin}.xz;
    float near = 1.0 - smoothstep(0.003, 0.01, fwidth(q.x) + fwidth(q.y)), a = texture2D(uNoise, q * 3.1).r - 0.5, b = texture2D(uNoise, q.yx * 7.3 + 0.37).r - 0.5;
    diffuseColor.rgb = lin(vPaint.rgb) * max(0.15, 1.0 + near * (1.4 * a + 2.4 * b));
    gloss = 0.0;
  }
  underHood = (k == ${LACQUER} || k == ${RAW} || k == ${K.cast} || k == ${K.vinyl}) && ${skin}.x > 0.86;
  if (inner(k)) {
    vec3 q = ${skin}, w = fwidth(q);
    float dotSize = max(w.x, max(w.y, w.z)), fine = 1.0 - smoothstep(0.0005, 0.002, dotSize), coarse = 1.0 - smoothstep(0.0018, 0.006, dotSize);
    cabin = true;
    room = clamp(1.0 - vM.x, 0.0, 1.0);
    gloss = 0.0;
    vec3 base = lin(vPaint.rgb);
    vec3 g = abs(cross(dFdx(q), dFdy(q)));
    vec2 at2 = q.xy + q.z * vec2(0.63, 0.41), flat2 = g.y > max(g.x, g.z) ? q.xz : g.x > g.z ? q.zy : q.xy; // the fine grain is seen from the side to which it looks, or it would be drawn out like that of wood
    float a = texture2D(uNoise, flat2 * 23.0).r - 0.5, b = texture2D(uNoise, at2 * 7.0 + 0.37).r - 0.5, c = texture2D(uNoise, at2.yx * 7.0 + 0.71).r - 0.5;
    if (k == ${C.strap}) {
      // Webbing: five bands of a slanting weave between two firm edges
      float x = vM.y / 0.0094 + 2.5, side = abs(fract(x) - 0.5) * 2.0, way = mod(floor(x), 2.0) * 2.0 - 1.0;
      float rib = sin((q.y * way + vM.y) * 2600.0);
      float hem = smoothstep(0.0195, 0.0208, abs(vM.y));
      base *= (1.0 + 0.24 * rib * fine * (1.0 - hem)) * (1.0 - 0.3 * smoothstep(0.72, 0.98, side) * coarse * (1.0 - hem)) * (1.0 + 0.3 * hem);
      bump = vec3(0.0, 0.0, rib * 0.1 * fine);
      sheen = 0.5;
      dull = 0.5;
    } else if (k == ${C.hide}) {
      base *= 1.0 + 0.16 * a * fine + 0.07 * b;
      bump = vec3(b, a, c) * 0.13 * fine;
      sheen = 0.9;
      dull = 0.32;
    } else if (k == ${C.cloth}) {
      base *= weave(vCloth, max(fwidth(vCloth.x), fwidth(vCloth.y))) * (1.0 + 0.16 * b);
      bump = vec3(a, b, c) * 0.2 * fine;
    } else if (k == ${C.tweed}) {
      base *= herring(vCloth, max(fwidth(vCloth.x), fwidth(vCloth.y))) * pepper(vCloth, 0.6) * (1.0 + 0.16 * b);
      bump = vec3(a, b, c) * 0.2 * fine;
    } else if (k == ${C.skin}) {
      // The vinyl behind the seats: soft creases all over, as in leather
      float d = texture2D(uNoise, at2 * 3.1 + 0.13).r - 0.5, crease = 1.0 - abs(b + d * 0.6) * 5.0;
      base *= 1.0 + 0.14 * a * fine + 0.06 * d;
      bump = vec3(b + a * 0.5, c - max(crease, 0.0) * 0.25, d) * 0.2 * (1.0 - smoothstep(0.0015, 0.006, dotSize));
      sheen = 0.95;
      dull = 0.24;
    } else if (k == ${C.flesh}) {
      vec3 d = q - ${axis(...HEAD.at)};
      base *= (1.0 + 0.07 * b + 0.05 * c) * (1.0 + 0.05 * a * fine);
      bump = vec3(a, b, c) * 0.06 * fine;
      sheen = 0.4;
      dull = 0.42;
      if (dot(d, d) < 0.05) {
        vec3 h = vec3(dot(d, ${axis(Math.cos(SIDE) * Math.cos(NOD), Math.sin(NOD), Math.sin(SIDE) * Math.cos(NOD))}), dot(d, ${axis(-Math.cos(SIDE) * Math.sin(NOD), Math.cos(NOD), -Math.sin(SIDE) * Math.sin(NOD))}), dot(d, ${axis(-Math.sin(SIDE), 0, Math.cos(SIDE))}));
        float hair, lock = texture2D(uNoise, vec2(h.z * 6.0 + h.x * 1.2, h.x * 0.7 - h.y * 0.5)).r - 0.5; // combed back from his forehead
        base = faceOf(base, h, dotSize, vec3(a * 0.6 + b, c, lock * 2.0), hair);
        bump = mix(bump, vec3(0.0, lock * 0.2, lock * 0.7), hair);
        sheen = mix(sheen, 0.55, hair);
      }
    } else if (k == ${C.linen}) {
      // Cotton that has been worn: small folds here and there
      float d = texture2D(uNoise, at2 * 1.7 + 0.21).r - 0.5, f = texture2D(uNoise, at2.yx * 1.7 + 0.53).r - 0.5;
      base *= (1.0 + 0.12 * a * fine) * (1.0 + 0.08 * b);
      bump = vec3(d, f * 0.6, f) * 0.3 + vec3(a, b, c) * 0.08 * fine;
      sheen = 0.12;
      dull = 0.6;
    } else if (k == ${C.felt}) {
      base *= (1.0 + 1.1 * a * coarse) * (1.0 + 0.5 * b);
      bump = vec3(a, b, c) * 0.5 * fine;
    } else if (k == ${C.hard}) {
      base *= 1.0 + 0.12 * a * fine;
      bump = vec3(b, a, c) * 0.06 * fine;
      sheen = 1.0;
      dull = 0.16;
    } else looksBack = true;
    diffuseColor.rgb = base + 0.03 * sheen; // what is not polished throws back a little of all light, whatever its colour
  }
}
`;

// What a look in the direction d finds in the cabin: its colour, and how much of it is a window. blur: how soft the edges of the windows are, in metres.
// Places and directions are those of the car. The planes are those of the Saga, see sagacabin.js: its roof, the windows at the sides, the one behind and the windscreen.
export const CABIN_VIEW = /* glsl */ `
vec4 cabinSeen(vec3 p, vec3 d, float blur) {
  float behind = dot(vec2(-0.5737, 0.8193), d.xy), beside = 0.438 * d.y + 0.899 * abs(d.z), ahead = dot(vec2(0.618, 0.786), d.xy);
  float back = behind > 0.001 ? (1.6523 - dot(vec2(-0.5737, 0.8193), p.xy)) / behind : 99.0, side = beside > 0.001 ? (1.0236 - 0.438 * p.y - 0.899 * p.z * sign(d.z)) / beside : 99.0;
  float fore = ahead > 0.001 ? (1.2018 - dot(vec2(0.618, 0.786), p.xy)) / ahead : 99.0, up = d.y > 0.001 ? (1.345 - p.y) / d.y : 99.0, t = max(0.0, min(min(back, fore), min(side, up)));
  vec3 h = p + d * t;
  float e = 0.006 + blur * 0.25, open = 0.0, low, high = 1.295, half_ = 0.0;
  if (t == up || t == 0.0) low = 9.0;
  else if (t == side) {
    float post = h.x + 0.172 + (h.y - 0.872) * 0.15;
    low = 0.89;
    half_ = min(abs(post) - 0.036, min(h.x + 1.05 - (h.y - 0.95) * 0.45, 0.67 - (h.y - 0.9) * 1.27 - h.x));
  } else if (t == back) { low = 1.0; half_ = 0.565 - (h.y - 1.0) * 0.3 - abs(h.z); }
  else { low = 0.915; half_ = 0.66 - (h.y - 0.9) * 0.42 - abs(h.z); }
  open = smoothstep(-e, e, h.y - low) * smoothstep(-e, e, high - h.y) * smoothstep(-e, e, half_);
  // The roof, the dark pillars, the doors and the seats, and the floor below
  vec3 lining = mix(mix(vec3(0.016, 0.015, 0.014), vec3(0.075, 0.073, 0.07), smoothstep(0.3, 0.8, h.y)), t == up ? vec3(0.36, 0.35, 0.32) : vec3(0.024), smoothstep(0.9, 1.0, h.y));
  return vec4(lining, open);
}
`;

// What a mirror of the car shows. p, d: a place on its glass, and the direction to which that throws the look, both those of the car. warm: the light that the linings throw back. sky: what is seen out there without a car.
// The glass lies straight in the model. A real one is turned towards the driver: here the picture is turned instead, and it is a little wider, as in a glass that is bent outwards.
const far3 = (v) => `vec3(${v.map((q) => q.toFixed(4)).join(', ')})`;
const thrown = (s) => { const { eye } = MODELS.saga, { z, rings: [[x, y]] } = SAGA_MIRRORS, [a, b, c] = unit(sub([x, y, s * z], [eye.x, eye.y, eye.z])); return [-a, b, c]; }; // the look of the driver at the middle of the glass, thrown back by it
export const CABIN_MIRROR = /* glsl */ `
vec3 mirrorWay(vec3 p, vec3 d) {
  float hand = p.z < 0.0 ? -1.0 : 1.0;
  if (abs(p.z) < 0.5) { const vec3 rear = vec3(-0.9987, -0.0503, 0.0); return normalize(rear + (d - rear) * 1.6); }
  return normalize(hand > 0.0 ? vec3(-0.996, -0.05, 0.075) + (d - ${far3(thrown(1))}) * 1.5 : vec3(-0.996, -0.035, -0.06) + (d - ${far3(thrown(-1))}) * 2.4); // the one further away is bent more
}
vec3 mirrorView(vec3 p, vec3 d, vec3 r, vec2 way, vec3 sun, vec3 warm, vec3 paint) {
  // The road and the sky, with a clear line between them
  vec3 road = vec3(0.062, 0.059, 0.057) * (uSunPower * max(sun.y, 0.0) + uSkyPower) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05, air = skyLight(normalize(vec3(r.x, max(r.y, 0.004), r.z)));
  #ifdef TREES
  vec4 wood = treesAt(vec3(r.x, max(r.y, 0.004), r.z), 1.0);
  air = air * (1.0 - wood.a) + wood.rgb;
  #endif
  vec3 seen = mix(mix(road, air, 0.35 * smoothstep(-0.12, 0.0, r.y)), air, smoothstep(-0.004, 0.004, r.y));
  if (abs(p.z) < 0.5) { vec4 cab = cabinSeen(p, d, 0.0); return mix(cab.rgb * warm, seen, cab.a); }
  // The side of the car itself, up to its rear end: paint, and above it the windows
  float hand = p.z < 0.0 ? -1.0 : 1.0, away = d.z * hand, out_ = abs(p.z);
  if (away > -1e-4) return seen;
  float t = max(0.0, (out_ - 0.8) / -away), lean = 0.438 * d.y + 0.899 * away;
  vec3 h = p + d * t;
  if (h.y > 0.9 && lean < 0.0) h = p + d * max(0.0, (0.438 * p.y + 0.899 * out_ - 1.106) / -lean);
  float w = 0.004 + t * 0.002, own = smoothstep(-1.93 - w, -1.93 + w, h.x) * smoothstep(0.24 - w, 0.24 + w, h.y) * (1.0 - smoothstep(1.32 - w, 1.32 + w, h.y));
  float lit = max(dot(sun, vec3(-hand * way.y, 0.0, hand * way.x)), 0.0);
  vec3 side = paint / 3.1416 * (uSunPower * lit * 0.8 + mix(uEarthPower, uSkyPower, 0.5)) + air * 0.05;
  side = mix(side, side * 0.35, smoothstep(0.5 - w, 0.5 + w, h.y) * (1.0 - smoothstep(0.53 - w, 0.53 + w, h.y)));
  side = mix(side, vec3(0.012) + air * 0.12, smoothstep(0.9 - w, 0.9 + w, h.y));
  return mix(seen, side, own);
}
`;

// Goes into the light of richMaterial(), before that of the paint. skin: GLSL for the place on the car in metres. way: GLSL for the cosine and sine of its direction. sky: GLSL for what is seen in the direction r out there.
export const cabinLight = (skin, way, sky) => /* glsl */ `
if (underHood && dot(bump, bump) > 0.0) {
  vec2 way2 = ${way};
  wn = normalize(wn + vec3(bump.x * way2.x - bump.z * way2.y, bump.y, bump.x * way2.y + bump.z * way2.x));
  normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
}
if (cabin) {
  vec2 way2 = ${way};
  townLeft *= room;
  vec3 r = reflect(dir, normalize(wn + 0.2 * vec3(bump.x * way2.x - bump.z * way2.y, bump.y, bump.x * way2.y + bump.z * way2.x))), inner = uSkyPower * 0.16 * skyLeft + townLeft * 0.4; // inner: the light that the linings throw back
  if (dot(bump, bump) > 0.0) {
    wn = normalize(wn + vec3(bump.x * way2.x - bump.z * way2.y, bump.y, bump.x * way2.y + bump.z * way2.x));
    normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
  }
  if (looksBack) {
    vec3 d = mirrorWay(${skin}, vec3(r.x * way2.x + r.z * way2.y, r.y, r.z * way2.x - r.x * way2.y));
    glow += mirrorView(${skin}, d, vec3(d.x * way2.x - d.z * way2.y, d.y, d.x * way2.y + d.z * way2.x), way2, uSun, vec3(1.0, 0.93, 0.82) * (uSkyPower * 0.2 + uSunPower * 0.05) + inner, lin(uTint.rgb)) * 0.88;
    diffuseColor.rgb = vec3(0.004);
  } else if (sheen > 0.0) {
    float brush = 1.0 - clamp(-dot(dir, wn), 0.0, 1.0);
    vec4 seen = cabinSeen(${skin}, vec3(r.x * way2.x + r.z * way2.y, r.y, r.z * way2.x - r.x * way2.y), dull);
    vec3 air = ${sky};
    glow += mix(seen.rgb * inner, mix(air, vec3(dot(air, vec3(0.3, 0.6, 0.1))), 0.7) * 2.0, seen.a) * sheen * sqrt(room) * (0.04 + (0.75 - dull * 0.9) * brush * brush * brush * brush);
  }
  // What looks down gets its light from the ground outside only by way of the seats and the floor, and so it is less coloured
  vec3 dust = uEarthPower / max(dot(uEarthPower, vec3(0.3333)), 1e-4);
  diffuseColor.rgb /= mix(vec3(1.0), max(dust, vec3(0.2)), 0.75 * (0.5 - 0.5 * wn.y));
  skyLeft *= room;
}
`;
