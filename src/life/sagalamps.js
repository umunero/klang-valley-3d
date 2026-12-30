// The front lamps of the Proton Saga of 1990 on the page that shows one car: their glass, the silver frame between them, and what one sees through the glass. Only that page loads this.
// The corners of the glass are measured in three photos, see docs/handover/saga.md. Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { K, SHADED, TRIM, add, cross, mix3, sub, unit } from './carshapes.js';
import { TAIL_TOP } from './sagatail.js';
import { AHEAD, Twin, bar, lit, loft, panel, pebble, shrink } from './shaping.js';

const GLASS = { hex: 0xe9eef1, kind: K.head }, SILVER = { hex: 0xaeb0b1, kind: K.steel }, CLIP = { hex: 0x6c6e6d, kind: K.trim };

// The head lamp: its lower and its upper edge, from the inner to the outer end
const LOW = [[2.0185, 0.5915, 0.3825], [1.9535, 0.5915, 0.6475]], HIGH = [[1.9645, 0.7095, 0.388], [1.9285, 0.7095, 0.6475]];
// The clear lamp goes around the corner: its lower and its upper edge
const ROUND = [[[1.9595, 0.669], [1.955, 0.684], [1.945, 0.697], [1.9275, 0.7055], [1.9068, 0.7097]], [[1.9262, 0.669], [1.9175, 0.6785], [1.9005, 0.6855], [1.876, 0.6895], [1.849, 0.691]]];
const FOOT = 0.5915, TOP = 0.7095;
// The middle of each reflector, half its width and half its height, and which kind of lamp it is, see lampInside() below
export const BOWLS = [[1.965, 0.6505, 0.5165, 0.1325, 0.059, 1.05, 2], [1.91, 0.6505, 0.6895, 0.0205, 0.059, 1.4, 3]];

// rows: the corners of the body, see sagaskin.js. face: a place on the panel between the lamps
export function lamps({ out, rows, BONE, LOOSE, paint }) {
  const pen = new Twin(out, LOOSE.lamps), body = new Twin(out, BONE.body), flatAt = (u, v) => mix3(mix3(LOW[0], LOW[1], u), mix3(HIGH[0], HIGH[1], u), v), lookAt = (u, v) => { const n = unit(cross(sub(mix3(LOW[1], HIGH[1], v), mix3(LOW[0], HIGH[0], v)), sub(mix3(HIGH[0], HIGH[1], u), mix3(LOW[0], LOW[1], u)))); return n[0] < 0 ? n.map((w) => -w) : n; }, ahead = lookAt(0.5, 0.5);
  const wide = 0.268, high = 0.1245, on = (a, b, h) => add(flatAt(a / wide, b / high), ahead, h);
  // Black behind it, and grey in the shade behind the bars below it
  const edge = (r, z) => { const [, p, q] = rows[r]; return mix3(p, q, (z - p[2]) / (q[2] - p[2])); };
  const ends = [0.349, 0].map((z, i) => { const low = i ? rows[0][3] : edge(0, z), next = i ? rows[1][3] : edge(1, z), up = i ? rows[3][3] : edge(3, z), knee = mix3(low, next, 0.9); return [low, knee, add(knee, [-0.036, 0, 0]), up]; });
  const between = (k) => [ends[0][k - 1], ends[1][k - 1], ends[1][k], ends[0][k]], CORNER = unit([0.82, 0, 0.57]);
  lit(body, SHADED, between(1), [AHEAD, CORNER, CORNER, AHEAD], [0.05, 0.05, 0.2, 0.2].map((v) => [v, 0])); // its light goes on into that of the corner
  for (const k of [2, 3]) body.look(TRIM, between(k), AHEAD);
  // The glass, with a round edge
  const outline = panel(0, wide, 0, high, 0.007), inner = shrink(outline, 0.0026).map(([a, b]) => [on(a, b, 0.0038), lookAt(a / wide, b / high)]), middle = [on(wide / 2, high / 2, 0.0038), lookAt(0.5, 0.5)];
  pebble(pen, GLASS, on, outline, [[0, -0.007], [0, 0.0012], [0.0008, 0.0028], [0.0026, 0.0038]], { lid: false });
  inner.forEach((p, i) => { const three = [middle, p, inner[(i + 1) % inner.length]]; lit(pen, GLASS, ...[0, 1].map((k) => three.map((v) => v[k]))); });
  const line = (rows2, y, h) => rows2.map(([x, z], i) => { const [p, q] = [rows2[Math.max(0, i - 1)], rows2[Math.min(rows2.length - 1, i + 1)]], w = unit([q[1] - p[1], 0, p[0] - q[0]]); return add([x, y, z], w, h); });
  const corner = [[0, -0.006], [0, 0.0004], [0.022, 0.0024], [0.978, 0.0024], [1, 0.0004], [1, -0.006]].map(([t, h]) => { const [a, d] = [line(ROUND[0], FOOT, h), line(ROUND[1], TOP, h)]; return a.map((p, i) => mix3(p, d[i], t)); });
  loft(pen, GLASS, corner, { closed: false, out: unit([1, 0.3, 0.6]) });
  // The silver frame between them, and at the inner side of the head lamp a narrow one
  out.dim = paint;
  for (const [u, r] of [[1.032, 0.0042], [-0.013, 0.0022]]) bar(pen, SILVER, [0, 0.25, 0.5, 0.75, 1].map((v) => add(flatAt(u, v), ahead, -0.0012)), r, { n: 8 });
  // Three clips hold the lamp from above
  for (const z of [0.423, 0.512, 0.613]) { const p = add(flatAt((z - 0.388) / 0.2595, 1.07), [-0.012, 0, 0]); pebble(body, CLIP, (a, b2, h) => add([p[0] + h, p[1] + b2, z + a], ahead, 0), panel(-0.0075, 0.0075, -0.0028, 0.0028, 0.0012, { n: 1 }), [[0, -0.008], [0, 0.0005]]); }
}

// In place of lampInside() of carshine.js, which gets the name otherLamp(). size.x is 2 more for the head lamp and 3 more for the clear one beside it. For the tail lamps, 4 more, and the indicators in front, 5 or 6 more, it is a place on them.
export const LAMP_TOP = /* glsl */ `
// What the reflector throws back: the sky, a dark row of houses and trees along the horizon, the ground in the light. The ribs of the glass spread the sun to a level streak. v: a direction of the car
vec3 lampLight(vec3 v, float c, float s) {
  vec3 w = normalize(vec3(v.x * c - v.z * s, v.y, v.x * s + v.z * c)), far = skyLight(normalize(vec3(w.x, 0.12, w.z)));
  vec3 sky = mix(openSky(vec3(w.x, max(w.y, 0.12), w.z), 0.3), carSky(vec3(w.x, max(w.y, 0.12), w.z), 0.3), 0.55) * 1.25;
  vec3 ground = (uSunPower * 0.065 * sunLeft + far * 0.36 * skyLeft) * vec3(0.84, 0.95, 1.08) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05;
  vec3 light = mix(ground, sky, smoothstep(-0.05, 0.12, w.y)) * (1.0 - 0.55 * exp(-pow((w.y - 0.03) / 0.09, 2.0)));
  float high = (w.y - toSun.y) / 0.13, aside = 1.0 - dot(normalize(w.xz + 1e-4), normalize(toSun.xz + 1e-4));
  return light + uSunPower * sunLeft * 0.3 * exp(-high * high - aside * aside * 2.2);
}
// The light that falls on a cover from all around, as on a wall. The chrome behind it throws back more of the sky than a wall. sunny: how much of the sun
vec3 lampDay(vec3 n, float sunny) {
  return uSunPower * sunny + (mix(uEarthPower, uSkyPower, 0.5 + 0.5 * n.y) * skyLeft + vec3(1.0, 0.7, 0.4) * townLeft * 0.2) * 1.5;
}
${TAIL_TOP}// The indicators in front, see indicator() in sagabumper.js. at_: the place on the glass from its middle, towards the middle of the car and up. half_: half its size. r: how round the corner there is
vec3 amberInside(vec3 d, vec3 n, vec2 at_, vec2 half_, float r, float c, float s, vec3 tone) {
  coat = 0.3; // it is ribbed inside, so it mirrors less than a window
  vec2 q = abs(at_) - half_ + r, rib = (fract(at_ / 0.0044) * 2.0 - 1.0) * (1.0 - smoothstep(0.35, 1.0, fwidth(at_ / 0.0044)));
  // Level ribs all over the glass. In the large one upright ribs cross them in two fields
  float edge_ = r - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0), u = at_.x / half_.x, field = step(0.05, half_.x) * (smoothstep(0.17, 0.12, abs(u + 0.42)) + smoothstep(0.17, 0.12, abs(u - 0.38)));
  vec3 way = reflect(d, normalize(n + vec3(0.0, rib.y * 0.3 - at_.y / half_.y * 0.25, 0.0) + normalize(vec3(-n.z, 0.0, n.x)) * (rib.x * 0.3 * field - u * 0.3)));
  vec3 day = lampLight(normalize(n + vec3(0.0, 0.35, 0.0)), c, s) + uSunPower * sunLeft * 0.2 * max(dot(vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c), toSun), 0.0);
  float all_ = dot(day, vec3(0.3, 0.5, 0.2)), shine = dot(lampLight(way, c, s), vec3(0.3, 0.5, 0.2)) / max(all_, 0.001), lines = 1.0 + 0.16 * rib.y + (0.14 * rib.x - 0.16) * field, bulb = exp(-dot(at_ * vec2(0.55, 1.0), at_ * vec2(0.55, 1.0)) / 0.00022);
  day = mix(vec3(all_), day, 0.3) * 1.45; // light of all colours comes together in it
  vec3 light = (tone * vec3(1.0, 0.8, 1.0) * mix(0.26, 0.52, clamp(shine, 0.0, 1.0)) + vec3(1.0, 0.26, 0.01) * 0.18 * bulb) * day * lines;
  // The glass is thick at its rim, and there darker and redder
  return light * mix(vec3(0.34, 0.2, 0.2), vec3(1.0), smoothstep(0.0024, 0.0044, edge_)) + burn * (0.35 + 1.1 * bulb) * lines;
}
vec3 lampInside(vec3 p, vec3 d, vec3 n, vec3 bowl, vec2 size, float c, float s, vec3 tone) {
  if (bowl.y < 0.01 && size.x > 3.9 && size.x < 5.0) return tailInside(p, d, n, vec2(size.x - 4.0, size.y), c, s, tone);
  if (bowl.y < 0.01 && size.x > 5.0 && size.x < 7.0) {
    bool small = size.x > 6.0;
    vec2 at_ = vec2(size.x - (small ? 6.1 : 5.1), size.y);
    return amberInside(d, n, at_, small ? vec2(0.0335, 0.0142) : vec2(0.0768, 0.0241), at_.x < 0.0 && at_.y < 0.0 && !small ? 0.013 : 0.005, c, s, tone);
  }
  if (size.x < 2.0 || bowl.y < 0.01) return otherLamp(p, d, n, bowl, size, c, s, tone);
  bool round_ = size.x > 3.0;
  size.x -= round_ ? 3.0 : 2.0;
  float side = sign(bowl.z), m = max(-dot(d, n) / max(abs(n.x), 0.3), 0.2);
  vec2 q = vec2((p.z - bowl.z) * side, p.y - bowl.y); // outwards and up
  if (round_) {
    // Around the corner it is measured along the glass
    q.x = clamp((bowl.x + 0.04 - p.x) * 0.24 + q.x * 0.5, -size.x, size.x);
    vec3 a = normalize(vec3(n.x, 0.0, n.z));
    float x = (p.z * a.x - p.x * a.z) / 0.0034, w = fwidth(x), rib = (fract(x) - 0.5) * 2.0 * (1.0 - smoothstep(0.3, 0.9, w));
    float v = q.y / size.y, u = q.x / size.x;
    vec3 way = reflect(d, normalize(a + vec3(-a.z, 0.0, a.x) * rib * 0.35 + vec3(0.0, v * 0.55, 0.0)));
    float two = exp(-pow((v - 0.5) / 0.2, 2.0) - u * u * 1.4) + exp(-pow((v + 0.48) / 0.3, 2.0) - u * u * 1.1), bar_ = smoothstep(0.12, 0.05, abs(v - 0.05));
    vec3 light = lampLight(way, c, s) * (0.5 + 0.16 * rib + 0.7 * two) * (1.0 - 0.6 * bar_);
    light = mix(light, light * vec3(1.15, 0.7, 0.42), smoothstep(0.09, 0.05, abs(v - 0.17)) * 0.8 * (1.0 - u * u));
    light *= 0.35 + 0.65 * smoothstep(1.0, 0.9, abs(v));
    return tone * light + burn * (0.25 + 1.2 * two);
  }
  // Fine upright ribs in the glass, those above the middle not in line with those below it. From further away only their even light is left.
  float near_ = 1.0 - smoothstep(0.3, 0.9, fwidth(q.x / 0.0037)), x = q.x / 0.0037 + (q.y > 0.006 ? 0.5 : 0.0), rib = (fract(x) - 0.5) * 2.0 * near_ * smoothstep(0.006, 0.03, q.x + size.x);
  // Below the middle a field of wide ribs that lean
  float lean = (q.x + q.y * 0.55) / 0.0085, field = smoothstep(0.0, -0.008, q.y) * smoothstep(0.052, 0.04, abs(q.x - 0.035)) * (1.0 - smoothstep(0.3, 0.9, fwidth(lean)));
  rib = mix(rib, (fract(lean) - 0.5) * 2.6, field);
  // The glass slants, the reflector looks straight ahead: at the inner side its front edge lies far behind the glass, and one sees the blue wall of the housing beside it. That edge has round corners
  vec2 box = vec2(0.1125, 0.052), wide = vec2(0.152, 0.092), o = q;
  float deep = 0.062, gap = max(p.x - bowl.x + 0.022, 0.004), ahead = max(-d.x * sign(n.x), 0.25);
  vec3 light = vec3(0.0), edge_ = lampLight(vec3(sign(n.x) * 0.5, 0.6, 0.0), c, s);
  for (int i = 0; i < 2; i++) {
    vec2 bend = vec2(rib * 0.15 + (float(i) - 0.5) * 0.09, 0.0), v = (vec2(d.z * side, d.y) + bend) / ahead, at_ = o + v * gap, k = abs(at_) - box + 0.014;
    float rim = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - 0.014;
    vec3 one = vec3(1.0), look_;
    if (rim > 0.0) {
      look_ = vec3(0.5, 0.15, -sign(at_.x));
      one = vec3(0.12, 0.19, 0.31) * (0.8 + 0.9 * smoothstep(0.03, 0.0, rim));
    } else {
      vec2 e0 = at_ / wide, g = v / wide;
      float A = deep * dot(g, g), B = 1.0 + 2.0 * deep * dot(e0, g), C = deep * (1.0 - dot(e0, e0));
      float u = A < 1e-5 ? C / B : (sqrt(max(B * B + 4.0 * A * C, 0.0)) - B) / (2.0 * A);
      vec2 reach = (sign(v) * box - at_) / (abs(v) + 1e-4) * sign(v);
      float wall = max(min(reach.x, reach.y), 0.0);
      vec2 e = (at_ + v * u) / wide;
      look_ = vec3(1.0, deep * 2.0 * vec2(-e.y / wide.y, -e.x / wide.x));
      if (wall < u) {
        // The flat walls of the box around the bowl
        bool level = reach.y < reach.x;
        look_ = level ? vec3(0.35, -sign(v.y), 0.0) : vec3(0.35, 0.12, -sign(v.x));
        one = level ? vec3(0.85) : vec3(0.6, 0.7, 0.85);
        u = wall;
      }
      vec2 hit = at_ + v * u, cap = (hit - vec2(-0.002, 0.018)) * vec2(0.8, 1.0);
      float dark_ = 0.5 * smoothstep(0.012, 0.007, abs(hit.y + 0.021 - hit.x * 0.2)) * smoothstep(0.075, 0.045, abs(hit.x + 0.012)); // the picture of the bulb and its holder in the chrome
      dark_ = max(dark_, 0.4 * smoothstep(0.0011, 0.0004, abs(at_.y + box.y - 0.008)) * step(at_.x, 0.05)); // a fold along its floor
      one *= (1.0 - dark_) * (1.0 + 0.6 * smoothstep(0.021, 0.014, length(cap)) * (1.0 - 0.7 * smoothstep(0.007, 0.004, length(cap - vec2(0.006, 0.003))))); // the bright cap before the bulb
    }
    look_ = normalize(vec3(look_.x, look_.y, look_.z * side));
    vec3 seen = lampLight(reflect(normalize(d + vec3(0.0, 0.0, side * bend.x)), look_), c, s) * one;
    light += 0.5 * mix(seen, edge_, 0.75 * smoothstep(0.0026, 0.0006, abs(rim))); // its edge catches the light
  }
  light = mix(light, edge_, 0.02) * (0.88 + (q.y > 0.006 ? 0.24 : 0.16) * rib);
  vec2 left_ = size - abs(q);
  light *= 0.35 + 0.65 * smoothstep(0.0, 0.0025, min(left_.x, left_.y));
  return tone * light + burn * (0.35 + 1.9 * exp(-dot(q, q) / 0.0016));
}
`;
