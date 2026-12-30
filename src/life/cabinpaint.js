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
varying vec2 vCloth;    // the place on a cloth, across and along; on all others the second number is how far the door is open to which they belong
bool inner(int k) { return k >= ${C.strap} && k <= ${C.view} || k >= ${C.tweed} && k < ${ROAD}; }
${FACE}// Both cloths are the same twill, measured on a photo of the bench that was laid flat: pale wool along, a thread every 0.87 mm, dark wool across, one every 0.9 mm. Each goes over two of the others and under two,
// and one further in every row, so its rows slant, 2.5 mm from one to the next. In the light cloth they all slant to the same side. In the dark one the side changes every 16 threads: a fishbone. There pale lines go up
// the middle of every other column, 28 mm apart, and blue stitches between them, with rust brown lines across, also 28 mm apart, and dark blue ones halfway.
// From near by one sees each stitch, then only the rows, and from further away an even cloth with clumps in its wool: no part of it is drawn any more where a dot of the picture covers too much of it.
const vec2 THREAD = vec2(0.00087, 0.0009), CHECK = vec2(0.02784, 0.0288);
float lines(float x, float every, float thick, float w) { return (1.0 - smoothstep(thick - w, thick + w, abs(fract(x / every + 0.5) - 0.5) * every * 2.0)) * min(1.0, thick / w); } // w: how wide a dot of the picture is
vec3 wool(vec2 p, bool plain) {
  vec2 px = dFdx(p), py = dFdy(p), tx = px / THREAD, ty = py / THREAD, w = clamp(vec2(length(vec2(px.x, py.x)), length(vec2(px.y, py.y))), 0.0004, 0.014);
  float col = p.x / CHECK.x, way = plain || abs(fract(col + 0.5) - 0.5) > 0.25 ? 1.0 : -1.0;
  // Clumps of wool, drawn out along the rows. With its own steps: where the side changes the picture of noise must not become blurred
  vec4 n = textureGrad(uNoise, vec2(p.x - p.y * way, p.x * way + p.y) * 2.8, vec2(px.x - px.y * way, px.x * way + px.y) * 2.8, vec2(py.x - py.y * way, py.x * way + py.y) * 2.8) - 0.5;
  float near = 1.0 - smoothstep(0.4, 1.1, max(length(tx), length(ty))), rows = 1.0 - smoothstep(0.3, 0.54, 0.25 * length(vec2(tx.x * way + tx.y, ty.x * way + ty.y)));
  vec2 q = p / THREAD + n.gb * 1.5, cell = floor(q), f = q - cell - 0.5; // no thread is quite straight
  float s = mod(cell.x * way + cell.y, 4.0), tone = hash(vec3(cell.x, floor((cell.x * way + cell.y) * 0.25), 3.0)) - 0.5; // 0 and 1: the pale thread is above. Each stitch has a tone of its own
  bool above = s < 1.5;
  float u = above ? s + f.y - 0.5 : (way > 0.0 ? s - 2.0 : 3.0 - s) + f.x - 0.5, v = 2.0 * (above ? f.x + way * u * 0.3 : f.y), high = max(1.0 - v * v, 0.0) * (1.0 - u * u * u * u); // where on the stitch, -1 to 1
  float pale = mix(0.37 + 0.35 * sin(1.5708 * (q.x * way + q.y)) * rows, above ? smoothstep(0.0, 0.8, high) * (1.0 + 1.1 * tone) : 0.12 * high, near) * max(0.0, 1.0 + 3.0 * n.r + 1.2 * n.g);
  float light = mix(1.0, 0.7 + 0.45 * high, near) * (1.0 - 0.07 * cos(872.7 * p.y) * (1.0 - smoothstep(0.002, 0.0045, w.y)));
  if (plain) {
    // Some of its wool is like sand, some cooler. Every 130 mm there is a pair of paler threads
    vec3 yarn = vec3(1.8, 1.74, 1.66) * mix(vec3(1.05, 1.01, 0.91), vec3(0.97, 1.0, 1.05), smoothstep(-0.25, 0.25, n.r + n.g * 0.4));
    return mix(vec3(0.71, 0.675, 0.64), yarn, pale) * light * (1.0 + 0.1 * lines(abs(fract((p.x - 0.0065) / 0.1305) - 0.5) * 0.1305 - 0.0026, 1.0, 0.0024, w.x));
  }
  q *= THREAD;
  float cream = lines(q.x, CHECK.x, 0.0013, w.x) * 0.7, blue = lines(q.x - CHECK.x * 0.5, CHECK.x, 0.001, w.x) * mix(0.4, step(0.05, tone), near), rust = lines(q.y, CHECK.y, 0.0012, w.y), navy = lines(q.y - CHECK.y * 0.5, CHECK.y, 0.0012, w.y);
  vec3 yarn = vec3(2.48, 2.43, 2.38) * mix(vec3(1.03, 1.0, 0.93), vec3(1.03, 1.08, 1.14), mix(1.0 - smoothstep(0.002, 0.0065, abs(fract(col) - 0.5) * CHECK.x), 0.3, smoothstep(0.006, 0.014, w.x)));
  yarn = mix(mix(yarn, vec3(3.2, 2.75, 2.35) * (1.0 + 0.5 * tone * near), cream), vec3(0.6, 1.3, 2.6), blue * 0.8);
  return mix(mix(mix(vec3(0.372, 0.345, 0.332), vec3(0.66, 0.27, 0.19), rust), vec3(0.17, 0.23, 0.32), navy), yarn, mix(pale, max(pale, 0.7), cream * 0.85) * (1.0 - 0.65 * max(rust, navy * 0.8))) * light;
}
// The grain of vinyl and of moulded plastic: small cushions with creases between them. p: the place on the surface, in metres. many: how often the picture of noise fits into one metre, a cushion is a hundredth part of it.
// Gives how it slopes (xy) and how high it is, 0 in a crease to 1.
vec3 grainOf(vec2 p, float many) {
  p *= many;
  vec3 h = smoothstep(0.0, 0.13, abs(vec3(texture2D(uNoise, p).g, texture2D(uNoise, p + vec2(0.004, 0.0)).g, texture2D(uNoise, p + vec2(0.0, 0.004)).g) - 0.5));
  return vec3(h.yz - h.x, h.x);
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

// In the vertex shader: an open door stands in the light. ajar: GLSL for how far the door is open that a point belongs to, 0 to 1. open: the same for all four doors together, which goes on to the light in the second number of the uv.
export const CLOTH_TOP = `varying vec2 vCloth;\nbool woven(int k) { return k == ${C.cloth} || k == ${C.tweed}; }\nbool inner(int k) { return k >= ${C.strap} && k <= ${C.view} || k >= ${C.tweed} && k < ${ROAD}; }\n`;
export const cabinVertex = (ajar, open) => `vCloth = vM; if (woven(int(aInfo.x + 0.5))) vM.x = aMore.x; else vCloth.y = ${ajar}; if (inner(int(aInfo.x + 0.5))) { vM.x *= 1.0 - 0.8 * ${ajar}; if (int(aInfo.x + 0.5) != ${C.strap}) vM.y = ${open}; }`;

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
      float many = hard ? 38.0 : k == ${C.skin} ? 9.0 : 27.0, sand = hard ? smoothstep(0.009, 0.03, base.g) * (1.0 - smoothstep(0.12, 0.3, base.g)) : 1.0, near = sand * (1.0 - smoothstep(0.003, 0.0105, dotSize * many));
      vec4 wide = texture2D(uNoise, at2 * 2.3 + 0.13) - 0.5;
      vec3 h = near > 0.0 ? grainOf(k == ${C.skin} ? flat2 * vec2(0.5, 1.0) : flat2, many) : vec3(0.0, 0.0, 0.75);
      vec2 lean = -(hard ? 0.35 : k == ${C.skin} ? 0.13 : 0.4) * near * h.xy + (hard ? 0.02 : k == ${C.skin} ? 0.14 : 0.04) * sand * wide.gb;
      bump = g.y > max(g.x, g.z) ? vec3(lean.x, 0.0, lean.y) : g.x > g.z ? vec3(0.0, lean.y, lean.x) : vec3(lean, 0.0);
      base *= 1.0 + (k == ${C.skin} ? 0.16 : 0.4) * near * (h.z - 0.75);
      sheen = (hard ? 1.0 : k == ${C.skin} ? 1.1 : 1.5) * (1.0 + (k == ${C.skin} ? 0.3 : 0.9) * near * (h.z - 0.75));
      dull = hard ? mix(0.14, 0.5, sand) : k == ${C.skin} ? 0.75 : 0.6;
      grit = 1.0;
      spot = hard ? mix(90.0, 16.0, sand) : 9.0;
    } else if (k == ${C.strap}) {
      // Webbing: five bands of a slanting weave between two firm edges
      float x = vM.y / 0.0094 + 2.5, side = abs(fract(x) - 0.5) * 2.0, way = mod(floor(x), 2.0) * 2.0 - 1.0;
      float rib = sin((q.y * way + vM.y) * 2600.0);
      float hem = smoothstep(0.0195, 0.0208, abs(vM.y));
      base *= (1.0 + 0.24 * rib * fine * (1.0 - hem)) * (1.0 - 0.3 * smoothstep(0.72, 0.98, side) * coarse * (1.0 - hem)) * (1.0 + 0.3 * hem);
      bump = vec3(0.0, 0.0, rib * 0.1 * fine);
      sheen = 0.5;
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
      base *= (1.0 + 0.7 * d * fine) * (1.0 + 0.3 * a * coarse) * (1.0 + 0.12 * b);
      bump = vec3(a, d, c) * 0.16 * fine;
      sheen = 0.35;
      dull = 0.55;
    } else if (k == ${C.felt}) {
      base *= (1.0 + 1.1 * a * coarse) * (1.0 + 0.5 * b);
      bump = vec3(a, b, c) * 0.5 * fine;
    } else looksBack = true;
    diffuseColor.rgb = base + (spot > 0.0 ? 0.008 : 0.03) * sheen; // what is not polished throws back a little of all light, whatever its colour
  }
}
`;

// What a look in the direction d finds in the cabin: its colour, and how much of it is a window. blur: how soft the edges of the windows are, in metres.
// Places and directions are those of the car. The planes are those of the Saga, see sagacabin.js: its roof, the windows at the sides, the one behind and the windscreen.
export const CABIN_VIEW = /* glsl */ `
// 1 in the cabin, 0 for what is outside of its windows, in front of the dashboard or below the shelf behind the rear bench
float within(vec3 p) {
  return p.x < 0.87 && (p.x > -1.2 || p.y > 0.86) && p.y < 1.4 && dot(vec2(-0.5737, 0.8193), p.xy) < 1.66 && dot(vec2(0.618, 0.786), p.xy) < 1.215 && 0.438 * p.y + 0.899 * abs(p.z) < 1.04 ? 1.0 : 0.0;
}
// How much of the windows a surface mirrors that is not polished. It does not look along one line but into a wide cone around it. For each window that is measured at the place which is nearest to the line, so nothing has a border. sharp: how narrow the cone is.
float windows(vec3 p, vec3 d, float sharp) {
  vec3 q = p + d * 0.7, a = vec3(clamp(q.x, -0.98, 0.42), clamp(q.y, 0.92, 1.28), 0.0), b, c;
  a.z = (1.0236 - 0.438 * a.y) / 0.899;
  q = p + d * 1.1;
  b.yz = c.yz = vec2(clamp(q.y, 0.95, 1.28), clamp(q.z, -0.5, 0.5));
  b.x = (0.8193 * b.y - 1.6523) / 0.5737;
  c.x = (1.2018 - 0.786 * c.y) / 0.618;
  vec4 near = max(vec4(dot(d, normalize(a - p)), dot(d, normalize(vec3(a.xy, -a.z) - p)), dot(d, normalize(b - p)), dot(d, normalize(c - p))), 0.0);
  return min(1.0, dot(pow(near, vec4(sharp)), vec4(1.0, 1.0, 0.7, 0.8)));
}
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
  float inside = within(${skin});
  townLeft *= room;
  vec3 r = reflect(dir, normalize(wn + grit * vec3(bump.x * way2.x - bump.z * way2.y, bump.y, bump.x * way2.y + bump.z * way2.x))), inner = uSkyPower * 0.16 * skyLeft + townLeft * 0.4; // inner: the light that the linings throw back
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
    vec3 turned = vec3(r.x * way2.x + r.z * way2.y, r.y, r.z * way2.x - r.x * way2.y);
    bool soft = dull > 0.3 && inside > 0.0;
    float ajar = clamp(vCloth.y, 0.0, 1.0); // an open door does not mirror the windows of the cabin, but what is around the car
    vec4 seen = soft ? vec4(vec3(0.03), windows(${skin}, turned, 5.0 / (dull * dull))) : cabinSeen(${skin}, turned, dull);
    seen.a = mix(seen.a, 1.0, ajar);
    // A wide cone always finds the sky above the trees too. Out there it is far brighter than a picture can show, and so all vinyl on the photos has a cool shine
    if (soft) r = normalize(vec3(r.x, mix(max(r.y, 0.4), r.y, ajar), r.z));
    vec3 air = ${sky};
    glow += mix(seen.rgb * inner, mix(air, vec3(dot(air, vec3(0.3, 0.6, 0.1))), soft ? 0.65 : 0.7) * mix(soft ? 5.0 : 2.0, 1.6, ajar), seen.a) * sheen * sqrt(room) * ((soft ? 0.018 : 0.04) + max(0.75 - dull * 0.9, 0.25) * brush * brush * brush * brush);
  }
  // What looks down gets its light from the ground outside only by way of the seats and the floor, and so it is less coloured
  vec3 dust = uEarthPower / max(dot(uEarthPower, vec3(0.3333)), 1e-4);
  diffuseColor.rgb /= mix(vec3(1.0), max(dust, vec3(0.2)), 0.75 * (0.5 - 0.5 * wn.y));
  skyLeft *= inside > 0.0 ? sqrt(room) : room; // in the cabin the light goes from one lining to the next, so that it is not quite dark in the corners
  if (inside > 0.0) {
    // The light of the sky comes in from the side, past trees and houses and over pale linings: as bright, but less blue
    vec3 blue = uSkyPower * (0.5 + 0.5 * wn.y) * skyLeft;
    glow += diffuseColor.rgb * (vec3(dot(blue, vec3(0.2126, 0.7152, 0.0722))) - blue) * 0.55;
    vec3 sunny = vec3(uSun.x * way2.x + uSun.z * way2.y, uSun.y, uSun.z * way2.x - uSun.x * way2.y);
    float shut = 1.0 - clamp(vM.y, 0.0, 1.0), facing = 0.5 + 0.5 * dot(wn, uSun);
    // The sky is brightest around the sun, and what the sun shines on in the cabin lights what is near it: on the photos the shade is soft, and what looks to that side is hardly darker in it
    facing *= facing;
    glow += diffuseColor.rgb * dot(uSunPower, vec3(0.2126, 0.7152, 0.0722)) * (0.06 + 0.14 * facing * facing) * sqrt(room);
    // Tinted glass takes a part of the sun away, and at the edge of a window it fades
    sunLeft *= mix(0.75, 0.31 * smoothstep(0.42, 1.0, cabinSeen(${skin}, sunny, 0.3).a), shut);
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
