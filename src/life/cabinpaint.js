// The surfaces inside a car that one looks at from near by, and how the light falls on them: webbing, padded vinyl, cloth with pleats, carpet, moulded plastic, and the glass of the mirror.
// Only movingcar.js draws them. The cars in the city have the simple surfaces of carshapes.js.
//
// Each place carries how little light gets to it (the first number of its uv, 0 in the light to 1 where there is none), worked out in sagacabin.js. Here it takes away the light of the sky only:
// where the sun shines in through a window it is as bright as outside, and its shadow is the real one. What shines mirrors the windows, not the sun: that would be a sharp dot, also in the shade.

import { K, MODELS, SAGA_MIRRORS, sub, unit } from './carshapes.js';

export const C = { strap: 44, hide: 45, cloth: 46, felt: 47, hard: 48, view: 49 }, LACQUER = 50, RAW = 51;
const own = (kind) => (hex) => ({ hex, kind, shady: true });
export const strapOf = own(C.strap), hideOf = own(C.hide), clothOf = own(C.cloth), feltOf = own(C.felt), hardOf = own(C.hard), viewOf = own(C.view);
export const PLEAT = 0.0475; // metres from one seam of the cloth to the next. The second number of its uv is how far a place is from the middle of the seat, 9 without pleats

// Goes above the main part of the shader.
export const CABIN_TOP = /* glsl */ `
float room = 1.0;       // how much light of the sky is left in the cabin
bool cabin = false, looksBack = false;
float sheen = 0.0, dull = 0.0; // how much the surface mirrors the windows, and how blurred they are in it
vec3 bump = vec3(0.0);  // how the surface is tilted by its grain and its pleats, in the directions of the car
`;
// In place of carSky() of carshine.js, which gets the name openSky(): the engine mirrors the open bonnet above it, not the sky behind that. at, way: GLSL for the place on the car and the cosine and sine of its direction.
// uHood: where the bonnet turns, and the way in which it points.
export const HOOD_TOP = 'uniform vec4 uHood, uTint;\nbool underHood = false;\nvec3 carSky(vec3 r, float rough);\n';
export const hoodSky = (at, way) => /* glsl */ `
vec3 carSky(vec3 r, float rough) {
  vec3 seen = openSky(r, rough);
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
export const cabinVertex = (ajar) => `if (aInfo.x > ${C.strap}.0 - 0.5 && aInfo.x < ${C.view}.5) vM.x *= 1.0 - 0.8 * ${ajar};`;

// The colour. skin: GLSL for the place on the car in metres. metallic: GLSL, 1 when the car has a metallic paint.
export const cabinPaint = (skin, metallic) => /* glsl */ `
{
  int k = int(vInfo.x + 0.5);
  if (k == ${LACQUER}) {
    // Under the bonnet: paint with a deep shine, black or in the colour of the car. There too each place carries how little light gets to it.
    float left = 1.0 - clamp(vM.x, 0.0, 1.0), own = vInfo.w / 255.0;
    diffuseColor.rgb = lin(vPaint.rgb) * left;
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
  underHood = k == ${LACQUER} || k == ${RAW} || ((k == ${K.cast} || k == ${K.vinyl}) && ${skin}.x > 0.86);
  if (k >= ${C.strap} && k <= ${C.view}) {
    vec3 q = ${skin}, w = fwidth(q);
    float dotSize = max(w.x, max(w.y, w.z)), fine = 1.0 - smoothstep(0.0005, 0.002, dotSize), coarse = 1.0 - smoothstep(0.0018, 0.006, dotSize);
    cabin = true;
    room = clamp(1.0 - vM.x, 0.0, 1.0);
    gloss = 0.0;
    vec3 base = lin(vPaint.rgb);
    vec2 at2 = q.xy + q.z * vec2(0.63, 0.41);
    float a = texture2D(uNoise, at2 * 23.0).r - 0.5, b = texture2D(uNoise, at2 * 7.0 + 0.37).r - 0.5, c = texture2D(uNoise, at2.yx * 7.0 + 0.71).r - 0.5;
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
      sheen = 0.75;
      dull = 0.34;
    } else if (k == ${C.cloth}) {
      // Tweed: threads of two colours, and seams along the seat
      base *= (1.0 + 0.6 * a * coarse) * (1.0 + 0.3 * b);
      bump = vec3(a, b, c) * 0.22 * fine;
      if (abs(vM.y) < 1.0) {
        float p = fract(vM.y / ${PLEAT} + 0.5) * 2.0 - 1.0, far = abs(p), seam = 1.0 - smoothstep(0.0, 0.06 + dotSize * 40.0, 1.0 - far);
        bump.z += sign(p) * pow(far, 1.6) * 0.4;
        base *= 1.0 - 0.42 * seam * coarse;
        room *= 1.0 - 0.22 * pow(far, 5.0);
      }
    } else if (k == ${C.felt}) {
      base *= (1.0 + 1.1 * a * coarse) * (1.0 + 0.5 * b);
      bump = vec3(a, b, c) * 0.5 * fine;
    } else if (k == ${C.hard}) {
      base *= 1.0 + 0.12 * a * fine;
      bump = vec3(b, a, c) * 0.06 * fine;
      sheen = 1.0;
      dull = 0.16;
    } else looksBack = true;
    diffuseColor.rgb = base;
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
  // The lining above, the edge of the doors and the shelf, the seats and the floor below
  vec3 lining = mix(mix(vec3(0.02, 0.014, 0.01), vec3(0.09, 0.066, 0.045), smoothstep(0.3, 0.8, h.y)), vec3(0.32, 0.285, 0.22), smoothstep(0.9, 1.1, h.y));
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
  vec3 road = vec3(0.082, 0.079, 0.074) * (uSunPower * max(sun.y, 0.0) + uSkyPower) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05, air = skyLight(normalize(vec3(r.x, max(r.y, 0.004), r.z)));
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
    glow += mirrorView(${skin}, d, vec3(d.x * way2.x - d.z * way2.y, d.y, d.x * way2.y + d.z * way2.x), way2, uSun, vec3(1.0, 0.8, 0.52) * (uSkyPower * 0.2 + uSunPower * 0.05) + inner, lin(uTint.rgb)) * 0.88;
    diffuseColor.rgb = vec3(0.004);
  } else if (sheen > 0.0) {
    float brush = 1.0 - clamp(-dot(dir, wn), 0.0, 1.0);
    vec4 seen = cabinSeen(${skin}, vec3(r.x * way2.x + r.z * way2.y, r.y, r.z * way2.x - r.x * way2.y), dull);
    glow += mix(seen.rgb * inner, ${sky}, seen.a) * sheen * sqrt(room) * (0.035 + (0.5 - dull * 0.7) * brush * brush * brush * brush);
  }
  skyLeft *= room;
}
`;
