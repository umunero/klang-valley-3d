// The surfaces inside a car that one looks at from near by, and how the light falls on them: webbing, padded vinyl, cloth with pleats, carpet, moulded plastic, and the glass of the mirror.
// Only movingcar.js draws them. The cars in the city have the simple surfaces of carshapes.js.
//
// Each place carries how little light gets to it (the first number of its uv, 0 in the light to 1 where there is none), worked out in sagacabin.js. Here it takes away the light of the sky only:
// where the sun shines in through a window it is as bright as outside, and its shadow is the real one. What shines mirrors the windows, and the sun only where that gets to.

import { K } from './carshapes.js';
import { OUTSIDE } from './outsidepaint.js';

export const C = { strap: 44, hide: 45, cloth: 46, felt: 47, hard: 48, view: 49, tweed: 52, skin: 53, flesh: 54, linen: 55, lining: 56 }, LACQUER = 50, RAW = 51, ROAD = 58, SIGNAL = 59;
const own = (kind) => (hex) => ({ hex, kind, shady: true });
export const strapOf = own(C.strap), hideOf = own(C.hide), clothOf = own(C.cloth), feltOf = own(C.felt), hardOf = own(C.hard), viewOf = own(C.view), tweedOf = own(C.tweed), liningOf = own(C.lining);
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
uniform float uSigns; // which lamps burn in the instruments, one bit for each
float room = 1.0;       // how much light of the sky is left in the cabin
bool cabin = false, looksBack = false;
float sheen = 0.0, dull = 0.0; // how much the surface mirrors the windows, and how blurred they are in it
float grit = 0.2, spot = 0.0; // how much its grain disturbs what it mirrors, and how sharp the sun shines on it, 0: not at all
vec3 bump = vec3(0.0);  // how the surface is tilted by its grain, in the directions of the car
varying vec2 vCloth;    // the place on a cloth, across and along; on webbing more than 50 along it means that it lies on the bench. On all others the first number says what they feel like: 2 rough, 3 plastic as smooth as satin, 4 polished plastic or bare rubber, 5 the mat in the boot, 6 rubbed dull, 7 a carpet with a long pile; and the second is how far the door is open to which they belong
bool inner(int k) { return k >= ${C.strap} && k <= ${C.view} || k >= ${C.tweed} && k < ${ROAD}; }
${FACE}// Both cloths are the same twill, measured on a photo of the bench that was laid flat: pale wool along, a thread every 0.87 mm, dark wool across, one every 0.9 mm. Each goes over two of the others and under two,
// and one further in every row, so its rows slant, 2.5 mm from one to the next. In the light cloth they all slant to the same side. In the dark one the side changes every 16 threads: a fishbone. There pale lines go up
// the middle of every other column, 28 mm apart, and blue stitches between them, with rust brown lines across, also 28 mm apart, and dark blue ones halfway.
// From near by one sees each stitch, then only the rows, and from further away an even cloth with clumps in its wool: no part of it is drawn any more where a dot of the picture covers too much of it.
const vec2 THREAD = vec2(0.00087, 0.0009), CHECK = vec2(0.02784, 0.0288);
float lines(float x, float every, float thick, float w) { return (1.0 - smoothstep(thick - w, thick + w, abs(fract(x / every + 0.5) - 0.5) * every * 2.0)) * min(1.0, 1.6 * thick / w); } // w: how wide a dot of the picture is
vec3 wool(vec2 p, bool plain) {
  vec2 px = dFdx(p), py = dFdy(p), tx = px / THREAD, ty = py / THREAD, w = clamp(vec2(length(vec2(px.x, py.x)), length(vec2(px.y, py.y))), 0.0004, 0.014);
  float col = p.x / CHECK.x, way = plain || abs(fract(col + 0.5) - 0.5) > 0.25 ? 1.0 : -1.0;
  // Clumps of wool, drawn out along the rows. With its own steps: where the side changes the picture of noise must not become blurred
  vec4 n = textureGrad(uNoise, vec2(p.x - p.y * way, p.x * way + p.y) * 2.8, vec2(px.x - px.y * way, px.x * way + px.y) * 2.8, vec2(py.x - py.y * way, py.x * way + py.y) * 2.8) - 0.5;
  float near = 1.0 - smoothstep(0.4, 1.1, max(length(tx), length(ty))), rows = 1.0 - smoothstep(0.34, 0.54, 0.25 * length(vec2(tx.x * way + tx.y, ty.x * way + ty.y)));
  float grain = (textureGrad(uNoise, p.yx * 5.9 + 0.31, px.yx * 2.9, py.yx * 2.9).r - 0.5) * (1.0 - near); // from further away single stitches are smaller than a dot of the picture, and one sees them as a fine grain, as on every photo
  vec2 q = p / THREAD + n.gb * 1.5, cell = floor(q), f = q - cell - 0.5; // no thread is quite straight
  float s = mod(cell.x * way + cell.y, 4.0), tone = hash(vec3(cell.x, floor((cell.x * way + cell.y) * 0.25), 3.0)) - 0.5; // 0 and 1: the pale thread is above. Each stitch has a tone of its own
  bool above = s < 1.5;
  float u = above ? s + f.y - 0.5 : (way > 0.0 ? s - 2.0 : 3.0 - s) + f.x - 0.5, v = 2.0 * (above ? f.x + way * u * 0.3 : f.y), high = max(1.0 - v * v, 0.0) * (1.0 - u * u * u * u); // where on the stitch, -1 to 1
  float pale = mix(0.37 + 0.35 * sin(1.5708 * (q.x * way + q.y)) * rows, above ? smoothstep(0.0, 0.8, high) * (1.0 + 1.1 * tone) : 0.12 * high, near) * clamp(1.0 + mix(0.6, 3.0, near) * n.r + mix(0.12, 1.2, near) * n.g + (plain ? 3.4 : 2.6) * grain, 0.0, 2.6);
  float light = mix(1.0, 0.7 + 0.45 * high, near) * (1.0 - 0.07 * cos(872.7 * p.y) * (1.0 - smoothstep(0.002, 0.0045, w.y)));
  if (plain) {
    // Some of its wool is like sand, some cooler. Every 130 mm there is a pair of paler threads
    vec3 yarn = vec3(1.8, 1.74, 1.66) * mix(vec3(1.05, 1.01, 0.91), vec3(0.97, 1.0, 1.05), smoothstep(-0.25, 0.25, n.r + n.g * 0.4));
    return mix(vec3(0.71, 0.675, 0.64), yarn, pale) * light * (1.0 + vec3(0.2, 0.17, 0.12) * lines(abs(fract((p.x - 0.0065) / 0.1305) - 0.5) * 0.1305 - 0.0026, 1.0, 0.0024, w.x));
  }
  q *= THREAD;
  float cream = lines(q.x, CHECK.x, 0.0013, w.x) * mix(0.75 + 2.0 * grain, 0.7, near), blue = lines(q.x - CHECK.x * 0.5, CHECK.x, 0.001, w.x) * mix(0.22, step(0.05, tone), near), rust = lines(q.y, CHECK.y, 0.0012, w.y), navy = lines(q.y - CHECK.y * 0.5, CHECK.y, 0.0012, w.y);
  vec3 yarn = vec3(2.48, 2.43, 2.38) * mix(vec3(1.03, 1.0, 0.93), vec3(1.03, 1.08, 1.14), mix(1.0 - smoothstep(0.002, 0.0065, abs(fract(col) - 0.5) * CHECK.x), 0.3, smoothstep(0.006, 0.014, w.x)));
  yarn = mix(mix(yarn, vec3(3.2, 2.75, 2.35) * (1.0 + 0.5 * tone * near), cream), vec3(0.6, 1.3, 2.6), blue * 0.8);
  return mix(mix(mix(vec3(0.372, 0.345, 0.332), vec3(0.66, 0.27, 0.19), rust), vec3(0.17, 0.23, 0.32), navy), yarn, mix(pale, max(pale, 0.7), cream * 0.85) * (1.0 - mix(0.95, 0.65, near) * max(rust, navy * 0.8))) * light;
}
// The grain of vinyl and of moulded plastic: small cushions of every shape with creases between them, like leather. p: the place on the surface, in metres. many: how many cushions there are in a row of one metre.
// Gives how it slopes (xy) and how high it is, 0 in a crease to 1.
vec3 grainOf(vec2 p, float many) {
  p *= many;
  vec2 cell = floor(p), f = p - cell, a = vec2(9.0), b = vec2(9.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    // The middle of each cushion near by. a: the way to the nearest one, b: to the next
    vec2 g = vec2(x, y), n = cell + g, d = g + fract(sin(vec2(dot(n, vec2(127.1, 311.7)), dot(n, vec2(269.5, 183.3)))) * 437.5853) * 0.86 + 0.07 - f;
    if (dot(d, d) < dot(a, a)) { b = a; a = d; } else if (dot(d, d) < dot(b, b)) b = d;
  }
  vec2 way = normalize(b - a);
  float far_ = dot(a + b, way) * 0.5, h = smoothstep(0.0, 0.32, far_); // how far away the crease is
  return vec3(way * (1.0 - h) * 1.3 - a * 0.7, h);
}
`;
// In place of carSky() of carshine.js, which gets the name openSky(): the engine mirrors the open bonnet above it, not the sky behind that. at, way: GLSL for the place on the car and the cosine and sine of its direction.
// uHood: where the bonnet turns, and the way in which it points.
// straight: the way in which a place on the upper side of the car mirrors, or 0. uWindows, uWide: see joints.windows in carparts.js
export const HOOD_TOP = 'uniform vec4 uHood, uTint, uWide;\nuniform vec4 uWindows[2];\nbool underHood = false;\nfloat thin = 0.0;\nvec3 straight = vec3(0.0);\nvec3 carSky(vec3 r, float rough);\n';
export const hoodSky = (at, way) => /* glsl */ `
vec3 carSky(vec3 r, float rough) {
  vec3 seen = openSky(r, rough);
  if (thin > 0.0) seen = mix(seen, 0.5 * (openSky(normalize(vec3(r.x, 0.6, r.z)), 0.6) + openSky(normalize(vec3(r.x, -0.25, r.z)), 0.6)), thin); // see carLight()
  // Over the Klang Valley the sky is pale on most days. With the blue one above the yard a silver car would be a blue car
  float pale = dot(seen, vec3(0.3, 0.5, 0.2));
  seen = mix(seen, vec3(pale), 0.5 * smoothstep(0.0, 0.35, (seen.b - seen.r) / (seen.b + 1e-4)));
  if (straight.y > 0.0) {
    // The bonnet mirrors the windscreen behind it and not the sky behind that, and so does the lid of the boot with the rear window: dark glass with some sky in it, and black rubber around it
    vec3 p = ${at}.xyz, d = vec3(straight.x * ${way}.x + straight.z * ${way}.y, straight.y, straight.z * ${way}.x - straight.x * ${way}.y);
    bool front = d.x < 0.0;
    vec4 line = front ? uWindows[0] : uWindows[1];
    vec2 wide = front ? uWide.xy : uWide.zw, l = line.zw - line.xy, h = line.xy - p.xy;
    float turn = d.x * l.y - d.y * l.x, t = (h.x * l.y - h.y * l.x) / turn, s = (h.x * d.y - h.y * d.x) / turn;
    if (t > 0.0 && (front ? h.x < 0.0 : h.x > 0.0)) {
      float e = 0.03 + rough * 0.6, off = abs(p.z + d.z * t) - mix(wide.x, wide.y, clamp(s, 0.0, 1.0)), hides = (1.0 - smoothstep(1.06 - e, 1.06 + e, s)) * (1.0 - smoothstep(-0.4 * e, 0.4 * e, off - 0.05));
      vec3 n = normalize(vec3(front ? l.y : -l.y, abs(l.x), 0.0)), up = reflect(d, n);
      float pane = smoothstep(0.02, 0.06 + e * 0.5, s) * (1.0 - smoothstep(0.94 - e * 0.5, 1.0, s)) * (1.0 - smoothstep(-0.06 - 0.3 * e, -0.02, off)), graze = 1.0 - abs(dot(d, n));
      vec3 glass = openSky(normalize(vec3(up.x * ${way}.x - up.z * ${way}.y, max(up.y, 0.1), up.x * ${way}.y + up.z * ${way}.x)), 0.3) * (0.05 + 0.6 * graze * graze * graze * graze) * pane;
      seen = mix(seen, mix(glass, vec3(dot(glass, vec3(0.3, 0.5, 0.2))), 0.55) * 0.75 + pale * 0.03, hides);
    }
  }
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

// In the vertex shader: an open door stands in the light. ajar: GLSL for how far the door is open that a point belongs to, 0 to 1. open: the same for all four doors together, which goes on to the light in the second number of the uv. beside: how much light comes to it through the door that is open next to it.
export const CLOTH_TOP = `varying vec2 vCloth;\nbool woven(int k) { return k == ${C.cloth} || k == ${C.tweed} || k == ${C.strap}; }\nbool inner(int k) { return k >= ${C.strap} && k <= ${C.view} || k >= ${C.tweed} && k < ${ROAD}; }\n`;
export const cabinVertex = (ajar, open, beside) => `vCloth = vM; if (woven(int(aInfo.x + 0.5))) vM.x = aMore.x; else vCloth = vec2(vM.y, ${ajar}); if (inner(int(aInfo.x + 0.5))) { vM.x *= 1.0 - max(0.8 * ${ajar}, 0.75 * ${beside}); vM.y = ${open}; }`;

// The colour. skin: GLSL for the place on the car in metres. metallic: GLSL, 1 when the car has a metallic paint.
export const cabinPaint = (skin, metallic) => /* glsl */ `
{
  int k = int(vInfo.x + 0.5);
  if (k == ${K.left} || k == ${K.right}) burn.g *= 0.6; // amber: a bright light is washed out in the picture, and with more green it is yellow
  if (k == ${LACQUER}) {
    // Under the bonnet: paint with a deep shine, black or in the colour of the car. There too each place carries how little light gets to it.
    float left = 1.0 - clamp(vM.x, 0.0, 1.0), own = vInfo.w / 255.0;
    diffuseColor.rgb = lin(vPaint.rgb) * left * (1.0 + own * step(0.86, ${skin}.x)); // in the bay each sheet also gets the light of those around it
    // The sheets at the edges of the doors are painted too, but nobody polishes them: they mirror little, and the ground outside, which lies in the sun, lights them
    float hidden = step(vM.y, -5.0);
    coat = mix(0.55, 0.12, hidden) * left;
    flake = ${metallic} * mix(own * 0.8, 0.6 * left, hidden);
    glow += diffuseColor.rgb * hidden * uSunPower * vec3(1.0, 0.98, 0.95) * max(uSun.y, 0.0) * 0.07 * left;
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
  if (k == ${K.lit}) diffuseColor.rgb *= mix(2.3 * vM.x, 1.0, max(uNight, 0.0)); // the marks on the instruments are far whiter by day than what is lit in a bus
  if (k == ${SIGNAL}) {
    // A lamp behind a small picture in the instruments. The arrows blink together with the lamps outside
    float n = floor(vM.x + 0.5), on = mod(floor(uSigns / exp2(n) + 0.001), 2.0) * (n < 1.5 ? step(fract(uTime * 1.5), 0.5) : 1.0);
    diffuseColor.rgb = lin(vPaint.rgb) * (n > 5.5 ? 0.24 : 0.09);
    glow += lin(vPaint.rgb) * on * mix(1.5, 0.8, uNight);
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
    // The colours of dark vinyl and plastic were read off photos, together with their shine. That is added further down, so what is below it is about half as bright
    if (k == ${C.hide} || k == ${C.hard}) base *= mix(0.53, 1.0, smoothstep(0.07, 0.2, base.g));
    vec3 g = abs(cross(dFdx(q), dFdy(q)));
    vec2 at2 = q.xy + q.z * vec2(0.63, 0.41), flat2 = g.y > max(g.x, g.z) ? q.xz : g.x > g.z ? q.zy : q.xy; // the fine grain is seen from the side to which it looks, or it would be drawn out like that of wood
    float a = 0.0, b = 0.0, c = 0.0;
    bool vinyl = k == ${C.hide} || k == ${C.skin} || k == ${C.hard};
    if (!vinyl && k != ${C.cloth} && k != ${C.tweed} && k != ${C.strap}) {
      a = texture2D(uNoise, flat2 * 23.0).r - 0.5;
      b = texture2D(uNoise, at2 * 7.0 + 0.37).r - 0.5;
      c = texture2D(uNoise, at2.yx * 7.0 + 0.71).r - 0.5;
    }
    if (vinyl) {
      // Soft vinyl has cushions of about a millimetre, and behind the seats, where it is stretched, long creases across. It shines, but wide and soft. Hard plastic has a grain like fine sand. Only what is black is smooth, and shines as if it were wet.
      bool hard = k == ${C.hard};
      float many = hard ? 900.0 : k == ${C.skin} ? 800.0 : 1200.0, sand = hard ? smoothstep(0.009, 0.03, base.g) * (1.0 - smoothstep(0.12, 0.3, base.g)) * (vCloth.x > 2.5 ? 0.12 : 1.0) : k == ${C.hide} && abs(vCloth.x - 4.0) < 0.5 ? 0.0 : 1.0, near = sand * (1.0 - smoothstep(0.3, 0.95, dotSize * many));
      vec3 way3 = g * g / max(dot(g, g), 1e-20); vec4 wide = texture2D(uNoise, q.xy * 2.3 + 0.13) * way3.z + texture2D(uNoise, q.zy * 2.3 + 0.41) * way3.x + texture2D(uNoise, q.xz * 2.3 + 0.77) * way3.y - 0.5;
      vec3 h = near > 0.0 ? grainOf(k == ${C.skin} ? flat2 * vec2(0.7, 1.0) : flat2, many) : vec3(0.0, 0.0, 0.75);
      vec2 lean = -(hard ? 0.07 : k == ${C.skin} ? 0.035 : 0.065) * near * h.xy + (hard ? 0.02 : k == ${C.skin} ? 0.05 : 0.014) * sand * wide.gb;
      bump = g.y > max(g.x, g.z) ? vec3(lean.x, 0.0, lean.y) : g.x > g.z ? vec3(0.0, lean.y, lean.x) : vec3(lean, 0.0);
      base *= 1.0 + 0.09 * near * (h.z - 0.75);
      sheen = (hard ? 1.0 : k == ${C.skin} ? 0.9 : 1.5) * (1.0 + (k == ${C.skin} ? 0.1 : 0.24) * near * (h.z - 0.75));
      dull = hard ? mix(0.14, 0.45, sand) : k == ${C.skin} ? 0.36 : 0.46;
      if (vCloth.x > 7.5) { dull = 0.32; sheen *= mix(0.42, 1.0, clamp(vCloth.y, 0.0, 1.0)); } // the rolls below the windows of the doors: the light on them has a clear edge
      else if (vCloth.x > 5.5) { dull = 0.6; sheen *= hard ? 0.4 : 0.22; } // the hems of the mats and the plates on the sills are rubbed dull
      else if (vCloth.x > 4.5) {
        // The mat in the boot: thin vinyl with long wrinkles across the car. Their edges catch the light
        near = 1.0 - smoothstep(0.4, 1.2, dotSize * 260.0);
        h = near > 0.0 ? grainOf(q.xz * vec2(1.0, 0.33) + (texture2D(uNoise, q.xz * 1.3).gb - 0.5) * 0.01, 300.0) : vec3(0.0, 0.0, 0.75);
        bump = vec3(-0.2 * h.x, 0.0, -0.07 * h.y) * near + 0.05 * vec3(wide.g, 0.0, wide.b);
        float lit = near * smoothstep(0.35, 1.0, -h.x) * smoothstep(0.95, 0.4, h.z) * (0.4 + 1.6 * smoothstep(-0.12, 0.2, wide.r));
        base *= (1.0 + 0.35 * near * (h.z - 0.75)) * (1.0 + 0.5 * wide.g);
        glow += (vec3(dot(uSkyPower, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.95, 1.0, 1.08)) * (0.05 * lit + 0.012 * (1.0 - near)) * room;
        dull = 0.6;
      } else if (vCloth.x > 3.5) { dull = hard ? 0.2 : 0.6; sheen *= hard ? 1.0 : 0.55; } // the rubber around the doors has no grain
      else if (vCloth.x > 2.5) dull = 0.55;
      else if (vCloth.x > 1.5) { dull = 0.62; sheen *= 1.4; } // as on the steering wheel: such a skin catches light from all sides
      else if (!hard) sheen *= mix(1.0, 0.35, clamp(vCloth.y, 0.0, 1.0)); // on an open door the arm rest and the ledges are duller than the roll above them
      grit = 1.0;
      spot = hard ? mix(90.0, 22.0, sand) : 16.0;
    } else if (k == ${C.strap}) {
      // Webbing, measured on photos: ribs across it every 1.8 mm. Its threads lie open and shine like satin, but not in two narrow dark lines, and less along both edges
      float x = abs(vCloth.x), line = 1.0 - smoothstep(0.0008, 0.0017, abs(x - 0.0067)), rim = smoothstep(0.0153, 0.0162, x);
      float ribs = 1.0 - smoothstep(0.0003, 0.0009, dotSize), rib = vCloth.y * 3490.0;
      base *= (vCloth.y > 50.0 ? 0.5 : 1.0) * (1.0 - 0.45 * line) * (1.0 - 0.14 * rim) * (1.0 + 0.2 * cos(rib) * ribs);
      bump = vec3(0.0, sin(rib) * 0.2 * ribs, 0.0);
      sheen = (vCloth.y > 50.0 ? 0.35 : 1.7) * (1.0 - 0.65 * line) * (1.0 - 0.25 * rim);
      dull = 0.5;
    } else if (k == ${C.cloth} || k == ${C.tweed}) {
      base *= wool(vCloth, k == ${C.cloth});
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
    } else if (k == ${C.lining}) {
      // The lining of the roof: a thin cloth, drawn tight. Seen along it, its nap catches the light of the windows
      float d = texture2D(uNoise, flat2 * 57.0).r - 0.5;
      base *= 1.0 - 0.45 * clamp(vM.y, 0.0, 1.0); // its colours are for shut doors, when little light gets up there
      base *= (1.0 + 0.7 * d * fine) * (1.0 + 0.3 * a * coarse) * (1.0 + 0.12 * b);
      bump = vec3(a, d, c) * 0.16 * fine;
      sheen = 0.35;
      dull = 0.55;
    } else if (k == ${C.felt} && vCloth.x > 6.5) {
      // The carpet below on the doors has a long pile: threads lie across each other like a net, light and brown at their tips, with dark holes between them
      vec4 comb = texture2D(uNoise, flat2 * 2.6 + 0.19) - 0.5; // how it was brushed: some places lie flat and dark, in others the threads stand up
      vec2 at = flat2 + (texture2D(uNoise, flat2 * 7.0).gb - 0.5) * 0.022;
      float seen = 1.0 - smoothstep(0.3, 1.1, dotSize * 130.0);
      vec3 net = grainOf(at * vec2(0.75, 1.0), 135.0), hair = grainOf(at.yx * vec2(1.0, 0.6) + 0.37, 300.0);
      float tips = mix(0.27, 0.62 * pow(1.0 - net.z, 1.5) + 0.38 * pow(1.0 - hair.z, 1.5), seen) * clamp(1.0 + 1.7 * comb.g + 0.35 * b, 0.4, 2.0);
      base *= mix(vec3(0.42, 0.44, 0.47), vec3(2.05, 1.83, 1.67), tips);
      bump = (vec3(net.xy, 0.0) * 0.3 + vec3(hair.yx, 0.0) * 0.2) * seen;
    } else if (k == ${C.felt}) {
      base *= (1.0 + 1.1 * a * coarse) * (1.0 + 0.5 * b);
      bump = vec3(a, b, c) * 0.5 * fine;
    } else looksBack = true;
    diffuseColor.rgb = base + (spot > 0.0 ? 0.002 : 0.03) * sheen; // what is not polished throws back a little of all light, whatever its colour
  }
}
`;

// What a look in the direction d finds in the cabin: its colour, and how much of it is a window. blur: how soft the edges of the windows are, in metres.
// Places and directions are those of the car. The planes are those of the Saga, see sagacabin.js: its roof, the windows at the sides, the one behind and the windscreen.
export const CABIN_VIEW = /* glsl */ `
uniform vec4 uDoors; // the right one in front, the left one, and those behind: 0 shut to 1 open
// How far a place is behind the windscreen, whose middle bulges forward
float glassAhead(vec3 p) { return 1.2577 - 0.13 * p.z * p.z - dot(vec2(0.58, 0.8146), p.xy); }
// 1 in the cabin, 0 for what is outside of its windows, in front of the dashboard or below the shelf behind the rear bench
float within(vec3 p) {
  return p.x < (p.y > 0.88 ? 0.91 : 0.87) && (p.x + 0.3043 * p.y > -0.8413 || p.y > 0.86 || (p.x > -1.2 && abs(p.z) > 0.64)) && p.y < 1.4 && dot(vec2(-0.5737, 0.8193), p.xy) < 1.66 && glassAhead(p) > -0.014 && 0.438 * p.y + 0.899 * abs(p.z) < 1.04 ? 1.0 : 0.0;
}
// 1 in the boot, on the rubber around it and on the lower side of its lid: what lies there does not mirror the windows, but the sky behind the open lid
float aft(vec3 p) { return p.x + 0.3043 * p.y < -0.8413 && p.x > -2.04 && p.y > 0.44 && p.y < 0.985 && (p.y < 0.924 || p.x < -1.45) ? 1.0 : 0.0; }
// How far the door is open beside a place in the cabin. hand: 1 on the right, -1 on the left
float opened(float x, float hand) {
  vec2 two = hand > 0.0 ? uDoors.xz : uDoors.yw;
  return x > -0.17 ? two.x : two.y;
}
// How much of the windows a surface mirrors that is not polished. It does not look along one line but into a cone around it, wide: half its angle. So the edges of a window are as soft as the cone is broad where the line meets its plane.
float step2(float far, float soft2) { return smoothstep(-soft2, soft2, far); }
// How much of the sky a surface in the boot mirrors: the look has to go out through the opening, and behind the rear edge of the lid or past its sides
float hatch(vec3 p, vec3 d, float wide) {
  float t = clamp(max(0.93 - p.y, 0.0) / max(d.y, 0.05), 0.0, 2.2), up = clamp((1.5 - p.y) / max(d.y, 0.05), 0.0, 4.0), e = 0.02 + 1.7 * wide * t, e2 = 0.02 + 1.7 * wide * up;
  vec2 h = p.xz + d.xz * t, high = p.xz + d.xz * up;
  float through = p.y > 0.93 ? 1.0 : step2(-1.47 - h.x, e) * step2(h.x + 1.98, e) * step2(0.6 - abs(h.y), e);
  return step2(d.y, 0.12) * through * max(step2(-1.69 - high.x, e2), step2(abs(high.y) - 0.62, e2));
}
// How much of it goes through the windows on one side. Where a door is open there is light down to the sill
float beside(vec3 p, vec3 d, float hand, float wide) {
  float to = 0.438 * d.y + 0.899 * d.z * hand, t = clamp((1.0236 - 0.438 * p.y - 0.899 * p.z * hand) / max(to, 0.05), 0.0, 2.2), e = 0.015 + 1.7 * wide * t;
  vec3 h = p + d * t;
  float post = h.x + 0.172 + (h.y - 0.872) * 0.15, high = clamp(h.y, 0.8, 1.35);
  return step2(to + 0.02, 0.12) * mix(1.0, 0.25, opened(h.x, hand)) * (step2(h.y - mix(0.872, 0.38, opened(h.x, hand)), e) - step2(h.y - 1.287, e))
    * max(0.0, step2(h.x + 1.05 - (high - 0.95) * 0.45, e) - step2(h.x - 0.67 + (high - 0.9) * 1.27, e) - step2(post + 0.036, e) + step2(post - 0.036, e));
}
float windows(vec3 p, vec3 d, float wide) {
  // The windscreen, and the window behind
  float to = dot(vec2(0.58, 0.8146), d.xy), t = clamp(max(glassAhead(p), 0.004) / max(to, 0.05), 0.0, 2.2), e = 0.015 + 1.7 * wide * t;
  vec2 h = p.yz + d.yz * t;
  float half_ = 0.66 - (clamp(h.x, 0.8, 1.35) - 0.9) * 0.42, ahead = step2(to + 0.02, 0.12) * (step2(h.x - 0.915, e) - step2(h.x - 1.29, e)) * (step2(h.y + half_, e) - step2(h.y - half_, e));
  to = 0.8193 * d.y - 0.5737 * d.x;
  t = clamp((1.6523 + 0.5737 * p.x - 0.8193 * p.y) / max(to, 0.05), 0.0, 2.2);
  e = 0.015 + 1.7 * wide * t;
  h = p.yz + d.yz * t;
  half_ = 0.57 - (clamp(h.x, 0.8, 1.35) - 1.0) * 0.3;
  float back = step2(to + 0.02, 0.12) * (step2(h.x - 0.99, e) - step2(h.x - 1.295, e)) * (step2(h.y + half_, e) - step2(h.y - half_, e));
  // Beside the car the trees stand closer, on its left a hedge, and behind there are the seats. The windows at the sides have no edge in the vinyl: they lie close, and it has a coarse grain
  return min(1.0, (ahead + 0.5 * back + 0.6 * (beside(p, d, 1.0, 2.6 * wide) + beside(p, d, -1.0, 2.6 * wide))) * mix(1.0, smoothstep(0.15, 0.55, d.y), smoothstep(0.6, 0.85, -d.z)));
}
vec4 cabinSeen(vec3 p, vec3 d, float blur) {
  float behind = dot(vec2(-0.5737, 0.8193), d.xy), beside = 0.438 * d.y + 0.899 * abs(d.z), ahead = dot(vec2(0.58, 0.8146), d.xy);
  float back = behind > 0.001 ? (1.6523 - dot(vec2(-0.5737, 0.8193), p.xy)) / behind : 99.0, side = beside > 0.001 ? (1.0236 - 0.438 * p.y - 0.899 * p.z * sign(d.z)) / beside : 99.0;
  float fore = ahead > 0.001 ? glassAhead(p) / ahead : 99.0, up = d.y > 0.001 ? (1.345 - p.y) / d.y : 99.0, t = max(0.0, min(min(back, fore), min(side, up)));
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
  vec3 lining = mix(mix(vec3(0.016, 0.015, 0.014), vec3(0.075, 0.073, 0.07), smoothstep(0.3, 0.8, h.y)), t == up ? vec3(0.028) : vec3(0.024), smoothstep(0.9, 1.0, h.y));
  return vec4(lining, open);
}
`;

// What a mirror of the car shows. p, d: a place on its glass, and the direction to which that throws the look, both those of the car. warm: the light that the linings throw back. sky: what is seen out there without a car.
// The picture is a little wider than in a flat glass, as in one that is bent outwards.
const far3 = (v) => `vec3(${v.map((q) => q.toFixed(4)).join(', ')})`;
export const BEHIND = { right: [-0.996, -0.05, 0.075], left: [-0.996, -0.035, -0.06] }; // where the mirrors at the doors throw the look of the driver: sagamirrors.js turns their glass for it
export const CABIN_MIRROR = /* glsl */ `
vec3 mirrorWay(vec3 p, vec3 d) {
  float hand = p.z < 0.0 ? -1.0 : 1.0;
  if (abs(p.z) < 0.5) { const vec3 rear = vec3(-0.9987, -0.0503, 0.0); return normalize(rear + (d - rear) * 1.6); }
  return normalize(hand > 0.0 ? ${far3(BEHIND.right)} + (d - ${far3(BEHIND.right)}) * 1.5 : ${far3(BEHIND.left)} + (d - ${far3(BEHIND.left)}) * 2.4); // the one further away is bent more
}
// The picture that carmirrors.js has drawn for this glass. a: 0 when there is none, then what follows says roughly what would be seen
uniform sampler2D uMirrors;
uniform vec4 uGlass[6], uMirrorAt[3];
uniform float uMirrorGain;
vec4 mirrorSeen(vec3 p) {
  int i = abs(p.z) < 0.5 ? 2 : p.z > 0.0 ? 0 : 1;
  vec4 cell = i == 2 ? uMirrorAt[2] : i == 0 ? uMirrorAt[0] : uMirrorAt[1], across = i == 2 ? uGlass[4] : i == 0 ? uGlass[0] : uGlass[2], up = i == 2 ? uGlass[5] : i == 0 ? uGlass[1] : uGlass[3];
  if (cell.z <= 0.0) return vec4(0.0);
  vec2 at = clamp(vec2(dot(across, vec4(p, 1.0)), dot(up, vec4(p, 1.0))), 0.0, 1.0);
  return vec4(texture2D(uMirrors, cell.xy + at * cell.zw).rgb * uMirrorGain, 1.0);
}
vec3 mirrorView(vec3 p, vec3 d, vec3 r, vec2 way, vec3 sun, vec3 warm, vec3 paint) {
  // The road and the sky, with a clear line between them
  vec3 road = vec3(0.062, 0.059, 0.057) * (uSunPower * max(sun.y, 0.0) + uSkyPower) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05, air = skyLight(normalize(vec3(r.x, max(r.y, 0.004), r.z)));
  #ifdef TREES
  vec4 wood = treesAt(vec3(r.x, max(r.y, 0.004), r.z), 1.0);
  air = air * (1.0 - wood.a) + wood.rgb;
  #endif
  vec3 seen = mix(mix(road, air, 0.35 * smoothstep(-0.12, 0.0, r.y)), air, smoothstep(-0.004, 0.004, r.y));
  if (abs(p.z) < 0.5) {
    // Whoever looks in from behind the car sees the driver in it
    vec4 cab = cabinSeen(p, d, 0.0);
    return mix(vec3(0.07, 0.055, 0.045) * warm, mix(cab.rgb * warm, seen, cab.a), smoothstep(0.4, 0.5, length(d - mirrorWay(p, normalize(${far3(HEAD.at)} - p)))));
  }
  // The side of the car itself, up to its rear end: paint, and above it the windows
  float hand = p.z < 0.0 ? -1.0 : 1.0, away = d.z * hand, out_ = abs(p.z), lean = 0.4 * d.y + 0.916 * away; // the doors stand upright up to the shoulder, and lean inwards above it
  if (lean > -1e-4 || (out_ > 0.8 && away > -1e-4)) return seen;
  float t = max(max(0.0, (0.4 * p.y + 0.916 * out_ - 1.027) / -lean), out_ > 0.8 ? (out_ - 0.8) / -away : 0.0);
  vec3 h = p + d * t;
  float w = 0.004 + t * 0.002, own = smoothstep(-1.93 - w, -1.93 + w, h.x) * smoothstep(0.24 - w, 0.24 + w, h.y) * (1.0 - smoothstep(1.32 - w, 1.32 + w, h.y));
  float lit = max(dot(sun, vec3(-hand * way.y, 0.0, hand * way.x)), 0.0);
  vec3 side = paint / 3.1416 * (uSunPower * lit * 0.8 + mix(uEarthPower, uSkyPower, 0.5)) + air * 0.05;
  side = mix(side, side * 0.35, smoothstep(0.5 - w, 0.5 + w, h.y) * (1.0 - smoothstep(0.53 - w, 0.53 + w, h.y)));
  if (h.y > 0.9 - w) {
    // Its window: some of the sky in it, more of it the flatter one looks along it, and behind it the cabin with the windows on the other side
    vec3 n = vec3(0.0, 0.4, 0.916 * hand), b = reflect(d, n);
    vec4 cab = cabinSeen(h, d, 0.0);
    float flat3 = pow(1.0 - abs(dot(d, n)), 4.0);
    vec3 over = mix(skyLight(normalize(vec3(b.x * way.x - b.z * way.y, max(b.y, 0.05), b.x * way.y + b.z * way.x))), air, flat3);
    side = mix(side, mix(cab.rgb * warm, mix(seen, over, 0.25), cab.a) * 0.65 + over * (0.11 + 0.6 * flat3), smoothstep(0.9 - w, 0.9 + w, h.y));
  }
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
  float inside = within(${skin}), rear = aft(${skin});
  townLeft *= room;
  // Where the surface turns much from one dot of the picture to the next, a narrow edge, its shine is spread: or a row of bright dots would stand there
  float bend = length(fwidth(wn));
  spot /= 1.0 + spot * bend * bend * 0.6;
  dull = min(max(dull, 0.8), sqrt(dull * dull + bend * bend * 0.6));
  vec3 r = reflect(dir, normalize(wn + grit * vec3(bump.x * way2.x - bump.z * way2.y, bump.y, bump.x * way2.y + bump.z * way2.x))), inner = uSkyPower * 0.16 * skyLeft + townLeft * 0.4; // inner: the light that the linings throw back
  if (dot(bump, bump) > 0.0) {
    wn = normalize(wn + vec3(bump.x * way2.x - bump.z * way2.y, bump.y, bump.x * way2.y + bump.z * way2.x));
    normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
  }
  if (looksBack) {
    vec3 d = mirrorWay(${skin}, vec3(r.x * way2.x + r.z * way2.y, r.y, r.z * way2.x - r.x * way2.y));
    vec4 real = mirrorSeen(${skin});
    glow += (real.a > 0.5 ? real.rgb : mirrorView(${skin}, d, vec3(d.x * way2.x - d.z * way2.y, d.y, d.x * way2.y + d.z * way2.x), way2, uSun, vec3(1.0, 0.93, 0.82) * (uSkyPower * 0.2 + uSunPower * 0.05) + inner, lin(uTint.rgb))) * 0.88;
    diffuseColor.rgb = vec3(0.004);
  } else if (sheen > 0.0) {
    float brush = max(0.0, 1.0 - clamp(-dot(dir, wn), 0.0, 1.0) - bend * 0.7);
    vec3 turned = vec3(r.x * way2.x + r.z * way2.y, r.y, r.z * way2.x - r.x * way2.y);
    bool soft = dull > 0.3 && inside + rear > 0.0;
    bool strap = int(vInfo.x + 0.5) == ${C.strap};
    float ajar = strap ? 0.0 : clamp(max(vCloth.y, rear), 0.0, 1.0); // an open door does not mirror the windows of the cabin, but what is around the car
    vec4 seen = rear > 0.0 ? vec4(vec3(0.03), hatch(${skin}, turned, 1.05 * dull * dull)) : soft ? vec4(vec3(0.03), windows(${skin}, turned, 1.05 * dull * dull)) : cabinSeen(${skin}, turned, dull);
    if (rear == 0.0) seen.a = mix(seen.a, 1.0, ajar);
    // Above the trees the sky is far brighter than a picture can show, and so all vinyl on the photos has a cool shine where it throws the look upwards. Level with it there are trees, and below the road: those hardly shine
    float bright = soft ? 24.0 * (strap ? 0.1 : mix(0.04 + 0.12 * clamp(vM.y, 0.0, 1.0), 0.72, smoothstep(0.02, 0.22, turned.y))) : 2.0;
    if (soft) r = normalize(vec3(r.x, mix(max(r.y, 0.4), rear > 0.0 ? r.y : mix(r.y, max(r.y, 0.4), smoothstep(0.02, 0.2, r.y)), ajar), r.z));
    vec3 air = ${sky};
    glow += mix(seen.rgb * inner, mix(air, dot(air, vec3(0.3, 0.6, 0.1)) * vec3(1.0, 1.0, 0.99), soft ? 0.83 : 0.7) * mix(bright, 1.25 + 9.0 * (rear > 0.0 ? smoothstep(0.42, 0.85, turned.y) : smoothstep(0.05, 0.32, turned.y) * mix(1.0, 0.25, smoothstep(0.32, 0.55, turned.y)) * mix(1.0, 0.2, smoothstep(0.42, 0.62, (${skin}).x))), ajar), seen.a) * sheen * sqrt(room) * ((soft ? 0.034 : 0.04) + mix(max(0.75 - dull * 0.9, 0.25), 0.18, ajar) * brush * brush * brush * brush);
  }
  // What looks down gets its light from the ground outside only by way of the seats and the floor, and so it is less coloured
  vec3 dust = uEarthPower / max(dot(uEarthPower, vec3(0.3333)), 1e-4);
  diffuseColor.rgb /= mix(vec3(1.0), max(dust, vec3(0.2)), 0.75 * (0.5 - 0.5 * wn.y));
  skyLeft *= inside + rear > 0.0 ? sqrt(room) : room; // in the cabin the light goes from one lining to the next, so that it is not quite dark in the corners
  if (rear > 0.0) {
    // The yard behind the car lies in the sun and lights the boot too
    vec3 blue = uSkyPower * (0.5 + 0.5 * wn.y) * skyLeft;
    glow += diffuseColor.rgb * ((vec3(dot(blue, vec3(0.2126, 0.7152, 0.0722))) - blue) * 0.55 + dot(uSunPower, vec3(0.2126, 0.7152, 0.0722)) * max(uSun.y, 0.0) * 0.12 * sqrt(room));
  }
  if (inside > 0.0) {
    // The light of the sky comes in from the side, past trees and houses and over pale linings: as bright, but less blue
    vec3 blue = uSkyPower * (0.5 + 0.5 * wn.y) * skyLeft;
    glow += diffuseColor.rgb * (vec3(dot(blue, vec3(0.2126, 0.7152, 0.0722))) - blue) * 0.55;
    vec3 sunny = vec3(uSun.x * way2.x + uSun.z * way2.y, uSun.y, uSun.z * way2.x - uSun.x * way2.y);
    float shut = 1.0 - clamp(vM.y, 0.0, 1.0), facing = 0.5 + 0.5 * dot(wn, uSun);
    // The sky is brightest around the sun, and what the sun shines on in the cabin lights what is near it: on the photos the shade is soft, and what looks to that side is hardly darker in it
    facing *= facing;
    glow += diffuseColor.rgb * dot(uSunPower, vec3(0.2126, 0.7152, 0.0722)) * (0.06 + 0.14 * facing * facing) * sqrt(room);
    // The ground outside lies in the sun. Through an open door it lights all that stands upright and looks that way, less the further away the door is
    vec3 there = ${skin};
    float out_ = wn.z * way2.x - wn.x * way2.y, hand = out_ < 0.0 ? -1.0 : 1.0, away = max(0.7 - there.z * hand, 0.0);
    glow += diffuseColor.rgb * uSunPower * vec3(1.0, 0.98, 0.95) * max(uSun.y, 0.0) * (int(vInfo.x + 0.5) == ${C.cloth} || int(vInfo.x + 0.5) == ${C.tweed} ? 0.62 : int(vInfo.x + 0.5) == ${C.strap} ? 0.06 : 0.16) * opened(there.x, hand) * abs(out_) * (1.0 - 0.35 * wn.y) / (1.0 + 2.2 * away * away) * room;
    // Tinted glass takes a part of the sun away, and at the edge of a window it fades
    sunLeft *= mix(0.55, 0.31 * smoothstep(0.42, 1.0, cabinSeen(${skin}, sunny, 0.3).a), shut);
  }
  if (spot > 0.0) {
    // The sun on what shines: brighter where it is mirrored, and only where it gets to. So the light of the sky is made less by as much
    float hot = 0.04 * (spot + 8.0) * 0.125 * pow(max(dot(normalize(uSun - dir), wn), 0.0), spot), own = dot(diffuseColor.rgb, vec3(0.3333)) + 1e-4;
    diffuseColor.rgb += hot;
    skyLeft *= own / (own + hot);
    townLeft *= own / (own + hot);
  }
}
`;
