// How the skin of the vehicles throws back the light: metallic paint under clear coat, chrome, lamps and windows. Used by fleet.js, and by dev/cars.js for the studio.
// Nothing here is a picture: what the cars mirror is worked out from the direction alone, so it costs no memory and no second drawing of the city.

// What a car sees in a direction r: the sky, a row of houses along the horizon and the road. rough: 0 a mirror, 1 a blurred one.
export const CAR_SKY = /* glsl */ `
uniform vec3 uSunPower;
vec3 skyLight(vec3 d);
// The sun itself in clear coat or glass. way: the direction to it.
vec3 carSun(vec3 r, vec3 way) {
  float hit = max(dot(r, way), 0.0);
  return uSunPower * sunLeft * (pow(hit, 900.0) * 40.0 + pow(hit, 70.0) * 0.8);
}
vec3 carSky(vec3 r, float rough) {
  vec3 up = skyLight(normalize(vec3(r.x, max(r.y, 0.03), r.z)));
  // Houses and trees around: higher here, lower there, and less of them where the place is open.
  float way = atan(r.z, r.x);
  float high = 0.05 + (0.09 + 0.035 * sin(way * 3.0 + 1.0) + 0.03 * sin(way * 7.0 + 2.6) + 0.015 * sin(way * 16.0)) * (1.5 - skyLeft * 0.7);
  float soft = 0.03 + rough * 0.3;
  vec3 far = skyLight(normalize(vec3(r.x, 0.03, r.z)));
  vec3 town = far * 0.3 + vec3(1.0, 0.7, 0.4) * townLeft * 0.25;
  // The road: in the light far away, in the shade of the car itself right below.
  vec3 road = (uSunPower * 0.03 * sunLeft + far * 0.17) * (1.0 - 0.7 * smoothstep(0.1, 0.9, -r.y)) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05;
  vec3 seen = mix(town, up, smoothstep(high - soft, high + soft, r.y));
  return mix(road, seen, smoothstep(-soft, soft, r.y)) * mix(0.35, 1.0, skyLeft);
}
`;
// The same for a car that stands alone in an open place: no houses. What it has around are the trees in the picture uTrees (dev/trees.js), or nothing while that is empty. The picture is a round wall, away metres
// from the car, seen from its middle at the height eye: once around from left to right, and from low to top metres upwards.
export const TREE_WALL = { away: 60, low: -3, top: 29, eye: 1.2 };
const wall = (v) => TREE_WALL[v].toFixed(2);
export const CAR_FIELD = /* glsl */ `
#define TREES
uniform vec3 uSunPower;
uniform sampler2D uTrees;
vec3 sunIs = vec3(0.0, 1.0, 0.0); // the way to the sun: uSun, which is only known further down
float high = 0.9; // how far above the ground the place lies that mirrors
vec3 halo = vec3(1.2); // how bright the sky is around the sun
vec3 skyLight(vec3 d);
vec3 carSun(vec3 r, vec3 way) {
  float hit = max(dot(r, way), 0.0);
  return uSunPower * sunLeft * (pow(hit, 900.0) * 40.0 + pow(hit, 70.0) * 0.8);
}
// The light of the trees in a direction, and how much of the sky they hide. blur: how many times the picture is halved before.
vec4 treesAt(vec3 d, float blur) {
  float up = ${wall('eye')} + ${wall('away')} * d.y / max(length(d.xz), 1e-3);
  return textureLod(uTrees, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, (up - ${wall('low')}) / ${(TREE_WALL.top - TREE_WALL.low).toFixed(2)}), blur);
}
vec3 carSky(vec3 r, float rough) {
  float soft = 0.03 + rough * 0.3, flat1 = max(length(r.xz), 1e-3), toSunside = dot(r.xz / flat1, normalize(sunIs.xz + 1e-5));
  vec3 up = skyLight(normalize(vec3(r.x, max(r.y, 0.03), r.z))), far = skyLight(normalize(vec3(r.x, 0.03, r.z)));
  up *= mix(vec3(1.0), vec3(0.62, 0.8, 1.0), smoothstep(0.0, 0.6, r.y)); // a clear morning: high up the sky is darker and bluer than over the city
  if (rough < 0.2) up += uSunPower * halo * exp(-5.4 * acos(clamp(dot(r, sunIs), -1.0, 1.0))); // and around the sun it is very bright
  vec4 trees = rough < 0.2 ? treesAt(vec3(r.x, max(r.y, 0.004), r.z), 1.5 + rough * 14.0) : treesAt(vec3(r.x, 0.1 * flat1, r.z), 7.0);
  if (rough >= 0.2) trees *= (1.0 - smoothstep(0.27 - soft, 0.27 + soft, r.y)) / max(trees.a, 0.5);
  // The yard. On the side of the sun it is darker close to the car, which hides half of the sky there. On the other side lies the shade of the car, about as wide as the car is high. A dull surface mirrors much of what lies nearer
  float out1 = max(high, 0.05) * flat1 / max(rough * 0.6 - r.y, 0.01), lit = mix(1.0 - 0.75 * smoothstep(0.6, 1.0, -r.y), max(0.28, smoothstep(0.75, 1.35, out1 / (1.25 * max(-toSunside, 0.05)))), smoothstep(-0.1, -0.3, toSunside));
  // Seen against the sun it is darker than with the sun behind one: its grains turn their dark sides to the eye.
  vec3 road = uSunPower * vec3(0.13, 0.121, 0.125) * lit * mix(1.05, 0.55, smoothstep(-0.4, 0.8, toSunside)) + far * 0.13 * (1.0 - 0.6 * smoothstep(0.2, 0.9, -r.y)) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05;
  return mix(road, up * (1.0 - trees.a) + trees.rgb, smoothstep(-soft, soft, r.y)) * mix(0.35, 1.0, skyLeft);
}
`;

// What carPaint() says about a point, for CAR_LIGHT below.
const CAR_SHINE = /* glsl */ `
float coat = 0.0;   // clear coat or glass on top: 0 none, 1 clean
float flake = 0.0;  // how metallic the paint under it is
float mirror = 0.0; // chrome and the reflectors of lamps
float lens = 0.0;   // 1 for the cover of a lamp
vec3 burn = vec3(0.0); // the light of its bulb
vec3 toSun = vec3(0.0); // uSun, which the shader only knows further down
`;

// What one sees through the cover of a lamp. The ray goes on behind the cover: nothing of this is a shape, it is worked out for each dot.
// All in the directions of the car. p: the place on the cover. d: where one looks. n: where the cover looks. bowl: the middle of the reflector, all 0 if there is
// none. size: half its width and half its height, and 1 more in the width if the cover is clear and the bowl round, otherwise the cover is ribbed and the bowl
// fills the whole lamp. c, s: the direction of the car. tone: the colour of the cover.
const CAR_LAMP = /* glsl */ `
vec3 lampSky(vec3 v, float c, float s, float rough) {
  vec3 w = vec3(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
  return carSky(w, rough) + uSunPower * sunLeft * pow(max(dot(w, toSun), 0.0), 50.0) * 1.6;
}
vec3 lampInside(vec3 p, vec3 d, vec3 n, vec3 bowl, vec2 size, float c, float s, vec3 tone) {
  if (bowl.y < 0.01) {
    // A small or coloured lamp: rows of pillows in the cover, 7 mm wide, each with a picture of its own of the chrome behind them.
    vec2 q = vec2(abs(n.x) > 0.5 ? p.z : p.x, p.y) / vec2(0.007, 0.0055), w = fwidth(q);
    float seen = 1.0 - smoothstep(0.3, 0.9, max(w.x, w.y));
    vec2 k = (fract(q) - 0.5) * 2.0 * seen;
    vec3 side = normalize(vec3(-n.z, 0.0, n.x) + 1e-4), way = normalize(reflect(d, n) + side * k.x * 0.5 + vec3(0.0, k.y * 0.5, 0.0));
    vec3 light = lampSky(way, c, s, 0.3);
    float seam = 1.0 - 0.3 * dot(k, k);
    return tone * (light * 0.75 + skyLeft * 0.02) * seam + burn * (0.45 + 0.75 * exp(-dot(k, k) * 1.5));
  }
  float front = sign(n.x), clear = step(1.0, size.x);
  size.x -= clear;
  float m = max(-dot(d, n) / max(abs(n.x), 0.25), 0.16); // how fast the ray gets away from the cover
  vec2 q = p.zy - bowl.zy, inside = size - abs(q);
  float rib = 0.0;
  if (clear < 0.5) {
    // The ribs of the glass: upright ones, in two rows that do not meet.
    float x = q.x / 0.011 + (q.y > 0.0 ? 0.5 : 0.0), w = fwidth(q.x / 0.011);
    rib = (fract(x) - 0.5) * 2.0 * (1.0 - smoothstep(0.3, 0.9, w));
    d.z += rib * 0.3;
    d.y += 0.05 * sin(q.y * 400.0) * (1.0 - smoothstep(0.3, 0.9, w));
  }
  vec2 v = d.zy / m;
  float start = clear > 0.5 ? 0.022 : 0.004, deep = clear > 0.5 ? size.x * 0.85 : 0.055;
  vec2 q1 = q + v * start, wide = clear > 0.5 ? size : size * 1.45, e0 = q1 / wide, g = v / wide;
  float out1 = length(e0);
  vec3 a = vec3(front, 0.0, 0.0), light;
  if (clear > 0.5 && out1 > 1.0) {
    // Around the round bowl: a rim of chrome, then satin metal in steps.
    float rim = 1.0 - smoothstep(1.1, 1.13, out1), step_ = fract(q1.y / 0.03), sw = fwidth(q1.y / 0.03);
    vec3 look_ = rim > 0.5 ? normalize(a + vec3(0.0, e0.y, e0.x) * 0.9) : normalize(a * 0.75 + n * 0.45 + vec3(0.0, mix(0.26 - step_ * 0.12, 0.2, smoothstep(0.3, 0.9, sw)), 0.0));
    light = lampSky(reflect(d, look_), c, s, rim > 0.5 ? 0.1 : 0.45) * mix(0.3, 0.85, rim);
    light *= 1.0 - 0.6 * smoothstep(1.13, 1.16, out1) * (1.0 - smoothstep(1.16, 1.35, out1)); // the shade beside the rim
    return light + burn * 0.12;
  }
  // The bowl: how deep u the ray meets it.
  float A = deep * dot(g, g), B = 1.0 + 2.0 * deep * dot(e0, g), C = deep * (1.0 - dot(e0, e0));
  float u = A < 1e-5 ? C / B : (sqrt(max(B * B + 4.0 * A * C, 0.0)) - B) / (2.0 * A);
  vec2 q2 = q1 + v * u, e = q2 / wide;
  vec3 look2 = normalize(a - deep * 2.0 * vec3(0.0, e.y / wide.y, e.x / wide.x));
  float shade = 1.0;
  if (clear < 0.5) {
    // Above, below and beside it flat walls cut the bowl off.
    vec2 reach = (sign(v) * size - q1) / (abs(v) + 1e-4) * sign(v);
    float wall = min(reach.x, reach.y);
    if (wall < u) {
      u = max(wall, 0.0);
      q2 = q1 + v * u;
      look2 = reach.y < reach.x ? vec3(0.0, -sign(v.y), 0.0) : vec3(0.0, 0.0, -sign(v.x));
      shade = 0.5;
    }
    shade *= 0.45 + 0.55 * smoothstep(0.0, 0.012, min(inside.x, inside.y));
  } else shade *= 0.55 + 0.45 * smoothstep(1.0, 0.86, out1);
  vec3 way = reflect(d, look2);
  float back = way.x * front;
  light = lampSky(way, c, s, 0.14) * shade * mix(0.3, 0.9, smoothstep(0.0, 0.35, back));
  // The bulb: a small glass with a metal cap, its hole in the bowl, and its dark picture in the chrome around it.
  float bulb = clear > 0.5 ? size.x * 0.2 : min(size.y * 0.2, 0.012), at = deep * 0.5;
  vec2 hit = q1 + v * at, seen2 = q2 + way.zy / max(back, 0.2) * (u - at);
  light *= 1.0 - 0.8 * smoothstep(bulb * 1.7, bulb * 1.4, length(q2));
  light *= 1.0 - 0.6 * smoothstep(bulb * 2.0, bulb * 1.0, length(seen2));
  float on = length(hit) / bulb;
  if (on < 1.0) {
    vec3 ball = normalize(vec3(front * sqrt(1.0 - on * on), hit.y / bulb, hit.x / bulb));
    light = mix(lampSky(reflect(d, ball), c, s, 0.1) * 0.55 + 0.04 * skyLeft, vec3(0.03) + light * 0.1, 1.0 - smoothstep(0.4, 0.5, on));
  }
  return tone * light + burn * (0.15 + 0.4 * shade + 2.4 * exp(-dot(hit, hit) / (bulb * bulb * 4.0)));
}
`;

// What carLight() and plainLight() need at the top of the shader, above CAR_GLSL.
export const CAR_TOP = `${CAR_SKY}${CAR_SHINE}${CAR_LAMP}`;
export const PLAIN_TOP = `uniform vec3 uSunPower;\n${CAR_SHINE}`;

// Goes into the light of richMaterial(). skin: GLSL for the place on the car in metres, which moves with it. way: the cosine and sine of the direction of the car.
// bowl: the reflector of a head lamp, see lampInside(); vM is its size then.
// fine: the car is looked at from near by. On an edge that is thinner than a dot of the picture one dot would mirror the sky and the next one the road, a row of dashes: there all of them get the same
// soft light. Needs a number thin above it, and a carSky() that knows it.
export const carLight = (skin, way, bowl, fine = false) => /* glsl */ `
if (coat + mirror + flake${fine ? ' + satin' : ''} > 0.001) {
  vec3 skin = ${skin};
${fine ? '  high = skin.y;\n' : ''}  float facingUs = clamp(-dot(dir, wn), 0.0, 1.0);
  float edge = pow(1.0 - facingUs, ${fine ? '3.5' : '4.0'});
  vec3 r = reflect(dir, wn);
  float hit = max(dot(r, uSun), 0.0);
  ${fine ? 'if (wn.y > 0.6 && !underHood) straight = r;\n  float bend = length(fwidth(wn));\n  thin = smoothstep(0.3, 0.9, bend);\n  vec3 whole = uSunPower * sunLeft, sun = whole * (1.0 - 0.9 * thin);' : 'vec3 sun = uSunPower * sunLeft;'}
  if (flake > 0.001) {
    // Metal flakes in the paint: they mirror all around in the colour of the car, bright where one looks straight at them and dark towards the edges.
    vec3 all = ${fine ? 'carSky(normalize(r + wn * 0.25), 0.4) * 0.82' : 'carSky(normalize(r + wn * 0.35), 0.6) * (0.4 + 1.1 * facingUs * facingUs)'};
    float size = length(fwidth(skin)) * ${fine ? '2200.0' : '900.0'};
    float spark = pow(hash(floor(skin * ${fine ? '2200.0' : '900.0'}) + 40.0), 14.0) * (1.0 - smoothstep(0.6, 2.2, size))${fine ? ' * 0.3' : ''};
    glow += diffuseColor.rgb * flake * (all * (1.0 + spark * 1.6) + sun * (${fine ? '' : 'pow(hit, 7.0) * 0.3 + '}spark * pow(hit, 3.0) * 0.8));${fine ? `
    // In the sun they are brighter than white cloth where they mirror it, and that fades fast to all sides: so on the photos a grey car is nearly white above the strip of its doors and dark below it. A grey one loses its tint there
    // On a thin bar that light is spread over all its sides
    float turn = acos(min(hit, 1.0)) / (1.0 + 0.9 * thin);
    float most = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), least = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
    glow += mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))), 0.7 * least / max(most, 1e-4)) * flake * (1.0 - mirror) * whole * (1.0 - 0.3 * thin) * (1.9 * exp(-pow(turn / 0.95, 3.2)) + 3.0 * (1.0 - thin) * exp(-7.0 * turn)) * max(dot(wn, uSun), 0.0);` : ''}
    diffuseColor.rgb *= 1.0 - ${fine ? '0.88' : '0.68'} * flake; // what shines like cloth
  }
  if (mirror > 0.001) {
    glow += diffuseColor.rgb * mirror * (carSky(r, 0.12) + sun * pow(hit, 60.0) * 1.5);
    diffuseColor.rgb *= 1.0 - ${fine ? 'mix(0.75, 1.12, smoothstep(0.5, 0.8, mirror))' : '0.75'} * mirror; // chrome has no light of its own
  }
${fine ? `  // Rubber: what is around it, dull, and a wide soft light of the sun. The narrower a round lip is in the picture, the wider and weaker
  float dull = 18.0 / (1.0 + 36.0 * bend * bend);
  if (satin > 0.001) glow += satin * (0.045 + 0.38 * edge * (1.0 - 0.8 * thin)) * (carSky(r, 0.45) + whole * pow(hit, dull) * 4.0 * pow(dull / 18.0, 0.8));
` : ''}  if (lens > 0.5) {
    vec2 way = ${way};
    vec3 d = vec3(dir.x * way.x + dir.z * way.y, dir.y, dir.z * way.x - dir.x * way.y), n = vec3(wn.x * way.x + wn.z * way.y, wn.y, wn.z * way.x - wn.x * way.y);
    toSun = uSun;
    glow += lampInside(skin, d, n, ${bowl}, vM, way.x, way.y, diffuseColor.rgb);
    diffuseColor.rgb *= 0.12;
  }
  // The coat keeps some of the light from the paint below.
  diffuseColor.rgb *= 1.0 - 0.2 * coat;
  if (coat > 0.001) glow += coat * (${fine ? '0.05 + 0.95 * edge' : '(lens > 0.5 ? 0.05 : 0.1) + 0.9 * edge'}) * (carSky(r, 0.0) + ${fine ? '(1.0 - 0.9 * thin) * (lens > 0.5 ? 0.4 : 1.0) * ' : ''}carSun(r, uSun));
}
`;

// The same for weak devices: one look at the sky for everything, no houses, no flakes, and only a bright middle in the lamps.
export const plainLight = (skinOf, bowlOf) => /* glsl */ `
if (coat + mirror + flake > 0.001) {
  vec3 skin = ${skinOf}, bowl = ${bowlOf};
  float facingUs = clamp(-dot(dir, wn), 0.0, 1.0), edge = 1.0 - facingUs;
  vec3 r = reflect(dir, wn);
  float hit = max(dot(r, uSun), 0.0);
  vec3 up = skyLight(vec3(r.x, max(r.y, 0.03), r.z));
  vec3 seen = up * mix(0.2, 1.0, smoothstep(-0.02, 0.25, r.y)) * skyLeft, sun = uSunPower * sunLeft;
if (lens > 0.5) {
    // The middle of the bowl is bright, its edge dark. A round one has a bright rim.
    if (bowl.y > 0.01) {
      float out1 = length((skin.zy - bowl.zy) / vec2(fract(vM.x), vM.y));
      diffuseColor.rgb *= vM.x < 1.0 ? 1.0 - 0.7 * smoothstep(0.35, 1.1, out1) : out1 > 1.12 ? 0.6 : out1 > 1.0 ? 1.0 : 1.0 - 0.75 * smoothstep(0.15, 0.6, out1);
    }
    glow += burn;
  }
  float metal = max(flake * 0.68, max(mirror * 0.75, lens * 0.6));
  glow += diffuseColor.rgb * metal * (seen * (0.6 + facingUs) + sun * pow(hit, 7.0) * 0.4);
  diffuseColor.rgb *= (1.0 - metal) * (1.0 - 0.2 * coat);
  glow += coat * (0.1 + 0.9 * edge * edge * edge * edge) * (seen + sun * pow(hit, 90.0) * 1.2);
}
`;
