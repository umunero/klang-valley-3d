// The front lamps of the Proton Saga of 1990 on the page that shows one car: their glass, the silver frame between them, and what one sees through the glass. Only that page loads this.
// The corners of the glass are measured in three photos, see docs/handover/saga.md. Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { K, SHADED, TRIM, add, cross, mix3, sub, unit } from './carshapes.js';
import { TAIL_TOP } from './sagatail.js';
import { AHEAD, Twin, bar, lit, loft, panel, pebble, shrink } from './shaping.js';

const GLASS = { hex: 0xe9eef1, kind: K.head }, SILVER = { hex: 0x84888c, kind: K.trim }, CLIP = { hex: 0x6c6e6d, kind: K.trim }, RIM = { hex: 0x676c68, kind: K.trim };

// The head lamp: its lower and its upper edge, from the inner to the outer end
const LOW = [[2.0185, 0.5915, 0.3825], [1.9535, 0.5915, 0.6475]], HIGH = [[1.9645, 0.7095, 0.388], [1.9285, 0.7095, 0.6475]];
// The clear lamp goes around the corner: its lower and its upper edge
const ROUND = [[[1.961, 0.662], [1.9555, 0.683], [1.945, 0.697], [1.9275, 0.7055], [1.9068, 0.7097]], [[1.9274, 0.662], [1.9178, 0.678], [1.9005, 0.6855], [1.876, 0.6895], [1.849, 0.691]]];
const FOOT = 0.5915, TOP = 0.7095;
// The middle of each reflector, half its width and half its height, and which kind of lamp it is, see lampInside() below
export const BOWLS = [[1.965, 0.6505, 0.5165, 0.1325, 0.059, 1.05, 2], [1.91, 0.6505, 0.686, 0.024, 0.059, 1.4, 3]];

// Behind the bars below the lamps it is dark: paint in deep shade
export const SHADE = { ...SHADED, hex: 0x595959 };
// rows: the corners of the body, see sagaskin.js. face: a place on the panel between the lamps
export function lamps({ out, rows, BONE, LOOSE, paint }) {
  const pen = new Twin(out, LOOSE.lamps), body = new Twin(out, BONE.body), flatAt = (u, v) => mix3(mix3(LOW[0], LOW[1], u), mix3(HIGH[0], HIGH[1], u), v), lookAt = (u, v) => { const n = unit(cross(sub(mix3(LOW[1], HIGH[1], v), mix3(LOW[0], HIGH[0], v)), sub(mix3(HIGH[0], HIGH[1], u), mix3(LOW[0], LOW[1], u)))); return n[0] < 0 ? n.map((w) => -w) : n; }, ahead = lookAt(0.5, 0.5);
  const wide = 0.268, high = 0.1245, on = (a, b, h) => add(flatAt(a / wide, b / high), ahead, h);
  // Black behind it, and grey in the shade behind the bars below it
  const edge = (r, z) => { const [, p, q] = rows[r]; return mix3(p, q, (z - p[2]) / (q[2] - p[2])); };
  const ends = [0.349, 0].map((z, i) => { const low = i ? rows[0][3] : edge(0, z), next = i ? rows[1][3] : edge(1, z), up = i ? rows[3][3] : edge(3, z), knee = mix3(low, next, 0.9); return [low, knee, add(knee, [-0.036, 0, 0]), up]; });
  const between = (k) => [ends[0][k - 1], ends[1][k - 1], ends[1][k], ends[0][k]], CORNER = unit([0.82, 0, 0.57]);
  lit(body, SHADE, between(1), [AHEAD, CORNER, CORNER, AHEAD], [0.05, 0.05, 0.2, 0.2].map((v) => [v, 0])); // its light goes on into that of the corner
  for (const k of [2, 3]) body.look(TRIM, between(k), AHEAD);
  body.look(TRIM, [[1.941, 0.586, 0.615], [1.941, 0.586, 0.672], [1.911, 0.722, 0.672], [1.911, 0.722, 0.615]], AHEAD); // and between it and the corner lamp
  // The glass, with a round edge
  const outline = panel(0, wide, 0, high, 0.007), inner = shrink(outline, 0.0026).map(([a, b]) => [on(a, b, 0.0038), lookAt(a / wide, b / high)]), middle = [on(wide / 2, high / 2, 0.0038), lookAt(0.5, 0.5)];
  pebble(pen, GLASS, on, outline, [[0, -0.007], [0, 0.0012], [0.0008, 0.0028], [0.0026, 0.0038]], { lid: false });
  inner.forEach((p, i) => { const three = [middle, p, inner[(i + 1) % inner.length]]; lit(pen, GLASS, ...[0, 1].map((k) => three.map((v) => v[k]))); });
  const line = (rows2, y, h) => rows2.map(([x, z], i) => { const [p, q] = [rows2[Math.max(0, i - 1)], rows2[Math.min(rows2.length - 1, i + 1)]], w = unit([q[1] - p[1], 0, p[0] - q[0]]); return add([x, y, z], w, h); });
  const corner = [[0, -0.006], [0, 0.0004], [0.022, 0.0024], [0.978, 0.0024], [1, 0.0004], [1, -0.006]].map(([t, h]) => { const [a, d] = [line(ROUND[0], FOOT, h), line(ROUND[1], TOP, h)]; return a.map((p, i) => mix3(p, d[i], t)); });
  loft(pen, GLASS, corner, { closed: false, out: unit([1, 0.3, 0.6]) });
  // The silver frame between them, which stands before the black sheet at its foot, and at the inner side of the head lamp the grey edge of its housing
  out.dim = paint;
  for (const [mat, u, r, foot] of [[SILVER, 1.028, 0.0041, 0.0046], [RIM, -0.014, 0.0022, 0]]) bar(pen, mat, [0, 0.25, 0.5, 0.75, 1].map((v) => add(flatAt(u, v), ahead, foot * (1 - v * 0.7))), r, { n: 8 });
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
  return uSunPower * sunny + (mix(uEarthPower, uSkyPower, 0.5 + 0.5 * n.y) * skyLeft + vec3(1.0, 0.7, 0.4) * townLeft * 0.1) * (1.5 - 0.7 * uNight);
}
${TAIL_TOP}// The indicators in front, see indicator() in sagabumper.js. at_: the place on the glass from its middle, towards the middle of the car and up. half_: half its size. r: how round the corner there is
vec3 amberInside(vec3 d, vec3 n, vec2 at_, vec2 half_, float r, float c, float s, vec3 tone) {
  coat = 0.7;
  vec2 q = abs(at_) - half_ + r, cell = at_ / 0.0044, seen = 1.0 - smoothstep(vec2(0.3), vec2(0.75), fwidth(cell)), k = (fract(cell) * 2.0 - 1.0) * seen;
  float edge_ = r - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0), wide = step(0.05, half_.x), thin_ = max(fwidth(at_.y) * 0.6, 0.0003), sunny = max(dot(vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c), toSun), 0.0) * sunLeft;
  vec3 day = lampDay(n, sunny), side = normalize(vec3(-n.z, 0.0, n.x));
  day = mix(vec3(dot(day, vec3(0.3, 0.5, 0.2))), day, 0.4);
  // Level ribs, each of them a lens. In the large lamp upright ones cross them. Behind both ends, where the screws are, it is flat, then comes a dark step down into the bowl, and deep in that is the bulb
  vec2 o = at_ + k * 0.005 + vec2(dot(d, side), d.y) / max(-dot(d, n), 0.3) * 0.03, bulb = abs(o - vec2(0.0, 0.003)) - vec2(0.0085, 0.0115);
  float u = abs(at_.x) / half_.x, high_ = wide * smoothstep(-0.8, 0.8, at_.y / half_.y), bowl_ = smoothstep(0.7, 0.68, u), step_ = bowl_ * smoothstep(0.58, 0.61, u), upright = wide * bowl_ * smoothstep(0.75, 0.45, abs(u - 0.32));
  float lines = (1.0 + 0.18 * k.y - 0.34 * smoothstep(0.6, 1.0, abs(k.y)) * seen.y) * (1.0 + upright * (0.12 * k.x - 0.2 * smoothstep(0.4, 1.0, abs(k.x)) * seen.x)) * (1.0 + 0.1 * seen.y);
  lines = mix(1.0, lines, mix(1.0, 0.35, wide * (1.0 - bowl_)));
  float shade = 1.0 - wide * (0.42 * step_ + 0.3 * bowl_ * smoothstep(0.002, -0.002, max(bulb.x, bulb.y)) - 0.2 * sunny * bowl_ * smoothstep(0.004, -0.012, o.y)), hot = exp(-dot(o * vec2(0.6, 1.0), o * vec2(0.6, 1.0)) / 0.0003);
  // The glass is thick at its rim, and there darker and redder
  vec3 rim = tone * vec3(1.0, 0.38, 1.0) * day * 0.062 + 0.015 * lampLight(reflect(d, normalize(n + vec3(0.0, sign(at_.y) * 0.5, 0.0))), c, s);
  return mix(rim + burn * 0.1, tone * vec3(1.0, 0.86 - 0.24 * high_, 1.0) * day * (0.47 - 0.17 * high_) * mix(1.15, 0.92, bowl_) * shade * lines + burn * vec3(0.62, 0.42, 0.4) * (0.7 + 1.9 * hot) * lines, smoothstep(-thin_, thin_, edge_ - 0.0042 - wide * (0.001 + 0.002 * smoothstep(0.5, -0.9, at_.y / half_.y))));
}
// What the mirror behind the clear glass shows in a direction of the car: sky, trees and ground, and the sun, which the ribs of the glass draw out to a level streak. The lamp mirrors itself as well: that makes the trees blue, and its
// steps and walls are fields of light and dark with sharp borders
vec3 bowlLight(vec3 v, float c, float s) {
  v = normalize(v);
  vec3 w = vec3(v.x * c - v.z * s, v.y, v.x * s + v.z * c), far = openSky(w, 0.12), over = openSky(normalize(vec3(w.x, 0.9, w.z)), 0.3);
  float high = asin(clamp(w.y, -1.0, 1.0)) - asin(clamp(toSun.y, -1.0, 1.0)), aside = acos(clamp(dot(normalize(w.xz + 1e-4), normalize(toSun.xz + 1e-4)), -1.0, 1.0));
  float field = sin(v.y * 9.0 - v.z * 4.0 + 0.6) + 0.8 * sin(v.z * 8.0 + v.y * 5.0);
  far = mix(far, over * 0.75, 0.72);
  far = mix(vec3(dot(far, vec3(0.3, 0.5, 0.2))), far, 0.45) * vec3(1.0, 1.13, 1.22) * mix(0.6, 1.0, smoothstep(-0.5, -0.35, field));
  return far + dot(over, vec3(0.3, 0.5, 0.2)) * 1.8 * smoothstep(0.8, 0.95, field) + uSunPower * sunLeft * 3.0 * exp(-high * high / 0.012 - aside * aside / 0.5);
}
vec3 lampInside(vec3 p, vec3 d, vec3 n, vec3 bowl, vec2 size, float c, float s, vec3 tone) {
  if (bowl.y < 0.01 && size.x > 3.9 && size.x < 5.0) return tailInside(p, d, n, vec2(size.x - 4.0, size.y), c, s, tone);
  if (bowl.y < 0.01 && size.x > 5.0 && size.x < 7.0) {
    bool small = size.x > 6.0;
    vec2 at_ = vec2(size.x - (small ? 6.1 : 5.1), size.y);
    return amberInside(d, n, at_, small ? vec2(0.0335, 0.0142) : vec2(0.0768, 0.0262), at_.x < 0.0 && at_.y < 0.0 && !small ? 0.013 : 0.005, c, s, tone);
  }
  if (size.x < 2.0 || bowl.y < 0.01) return otherLamp(p, d, n, bowl, size, c, s, tone);
  bool round_ = size.x > 3.0;
  size.x -= round_ ? 3.0 : 2.0;
  float side = sign(bowl.z), sunny = max(dot(vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c), toSun), 0.0) * sunLeft, lit_ = vCar.z * (0.9 + 0.9 * uNight);
  vec2 q = vec2((p.z - bowl.z) * side, p.y - bowl.y); // outwards and up
  vec3 fire = vec3(1.0, 0.94, 0.82) * lit_; // by day as well one has to see that the lights are on
  if (round_) {
    // Around the corner it is measured along the glass, x and u. From above to below: dark sky, a bright spot, a dark step, a wide bright field, and dark again. No rib is quite like the next
    vec3 a = normalize(vec3(n.x, 0.0, n.z)), sky = openSky(normalize(vec3(a.x * c - a.z * s, 1.1, a.x * s + a.z * c)), 0.3), day = lampDay(n, sunny);
    float x = (q.x + (bowl.x + 0.05 - p.x - (q.y + 0.059) * 0.36) * 0.8) / 0.0048, near_ = 1.0 - smoothstep(0.35, 0.9, fwidth(x)), rib = (fract(x) * 2.0 - 1.0) * near_, strip = (hash(vec3(floor(x), 5.0, 1.0)) - 0.5) * near_;
    float v = q.y / size.y, u = clamp(((bowl.x + 0.045 - p.x) * 0.24 + q.x * 0.5) / size.x, -1.0, 1.0), w = v + strip * 0.05;
    float step_ = smoothstep(0.0, 0.05, w) * smoothstep(0.38, 0.32, w), hot = smoothstep(0.15, 0.06, abs(w - 0.49)) * smoothstep(-0.6, -0.25, u) * smoothstep(0.8, 0.3, u) + smoothstep(-0.78, -0.6, w) * smoothstep(0.0, -0.14, w) * smoothstep(1.0, 0.5, u);
    vec3 light = mix(vec3(dot(sky, vec3(0.3, 0.5, 0.2))), sky, 0.6) * 0.5 * (1.0 + (0.25 + 0.5 * step_) * rib + 0.7 * strip) * (1.0 - 0.6 * step_) + day * 0.42 * hot * (1.0 + 0.14 * rib + 0.4 * strip);
    light = mix(light, light * vec3(1.35, 0.85, 0.5), smoothstep(0.07, 0.03, abs(v - 0.15)) * (1.0 - u * u) * 0.8);
    return tone * light * 0.72 * (0.25 + 0.75 * smoothstep(1.0, 0.94, abs(v))) + fire * (0.1 + 1.1 * exp(-(v - 0.1) * (v - 0.1) * 4.0 - u * u * 2.0)) * (1.0 + 0.3 * rib);
  }
  // The head lamp. Its ribs lie the same way on both sides of the car, not mirrored: gx counts to the right. Fine upright ones above, wide ones below that, and in one part wide ones that lean. No rib is quite like the next: strip. From
  // further away one does not see them any more, but they blur what lies behind them sideways
  float gx = q.x * side, below = step(q.y, 0.012), leans = smoothstep(0.018, 0.021, gx) * smoothstep(0.1, 0.097, gx) * step(q.y, -0.004), smooth_ = step(abs(gx + 0.04), 0.05) * step(abs(q.y + 0.0415), 0.0075), px = fwidth(gx);
  vec3 turns = vec3(q.x / 0.0018, q.x / 0.0049, (gx - q.y * 0.55) / 0.0062), sharp = 1.0 - smoothstep(vec3(0.25), vec3(0.65), fwidth(turns)), saw = (fract(turns) * 2.0 - 1.0) * sharp;
  float turn_ = mix(mix(saw.x * 0.6, saw.y, below), saw.z, leans) * (1.0 - smooth_), blur = mix(0.3, 0.06, mix(mix(sharp.x, sharp.y, below), sharp.z, leans)), strip = (hash(vec3(floor(gx / 0.0054), 2.0 + below, 1.0)) - 0.5) * (1.0 - smoothstep(0.0019, 0.0049, px));
  vec2 rib = turn_ * mix(vec2(1.0, 0.0), vec2(side, -0.5), leans);
  // The glass slants, the reflector looks straight ahead: at the inner side its front edge lies far behind the glass, and one sees the blue wall of the housing beside it. It is a bowl between flat walls, and its middle, with a cap of
  // metal before the bulb, lies above that of the glass. All its places are measured in three photos that were laid flat
  vec2 box = vec2(0.1175, 0.0545), mid_ = vec2(0.007, 0.0275), wide = vec2(0.152, 0.092);
  float deep = 0.062, gap = max(p.x - bowl.x + 0.022, 0.004), ahead = max(-d.x * sign(n.x), 0.25);
  vec3 light = vec3(0.0), edge_ = (openSky(normalize(vec3(c, 0.9, s)), 0.3) + uSunPower * sunny) * 0.62, wall_ = openSky(normalize(vec3(c, 1.3, s)), 0.3);
  wall_ = mix(vec3(dot(wall_, vec3(0.3, 0.5, 0.2))), wall_, 0.55);
  float in_ = 0.0;
  // The cap before the bulb, its bright edge, and its shade in the bowl
  vec2 h = q - vec2(0.0035, -0.002) + (vec2(d.z * side, d.y) + rib * 0.1) / ahead * (gap + 0.024) - mid_, kb = abs(h) - vec2(0.015 - 0.12 * max(h.y, 0.0), 0.005);
  float cap = length(max(kb, 0.0)) + min(max(kb.x, kb.y), 0.0) - 0.014, round2 = (1.0 + 1.0 * smoothstep(0.0024, 0.0006, abs(cap + 0.0022))) * (1.0 - 0.5 * step(0.0, cap) * smoothstep(0.006, 0.0, cap));
  for (int i = 0; i < 2; i++) {
    vec2 way2 = vec2(d.z * side, d.y) + vec2((float(i) - 0.5) * blur, 0.0), v = (way2 + rib * 0.26) / ahead, at_ = q - vec2(0.0035, -0.002) + (way2 + rib * 0.1) / ahead * gap, k = abs(at_) - box + 0.012;
    float rim = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - 0.012;
    if (rim > 0.0) {
      light += 0.5 * wall_ * (0.24 + 0.7 * smoothstep(-0.03, 0.055, at_.y)) * (0.7 + 0.6 * hash(vec3(floor(at_.x / 0.004), 1.0, side)));
      continue;
    }
    in_ += 0.5;
    vec3 way, one = vec3(0.7), look_, into = normalize(vec3(-1.0, v.y, v.x));
    vec2 e0 = (at_ - mid_) / wide, g = v / wide, reach = (sign(v) * box - at_) / (abs(v) + 1e-4) * sign(v);
    float A = deep * dot(g, g), B = 1.0 + 2.0 * deep * dot(e0, g), C = deep * (1.0 - dot(e0, e0)), u = A < 1e-5 ? C / B : (sqrt(max(B * B + 4.0 * A * C, 0.0)) - B) / (2.0 * A), wall = max(min(reach.x, reach.y), 0.0);
    vec2 hit = at_ + v * min(u, wall), e = (hit - mid_) / wide;
    look_ = wall < u ? (reach.y < reach.x ? vec3(0.25, -sign(v.y), 0.0) : vec3(0.25, 0.12, -sign(v.x))) : vec3(1.0, -deep * 2.0 * e.y / wide.y + 0.05 * sin(hit.x * 52.0 + hit.y * 90.0), -deep * 2.0 * e.x / wide.x + 0.05 * sin(hit.y * 120.0 - hit.x * 35.0)); // no reflector is quite even
    way = reflect(into, normalize(look_));
    way.x = abs(way.x) + 0.02;
    // On its way out the light meets a wall once more
    if (abs(hit.x + way.z / max(way.x, 0.08) * min(u, wall)) > box.x) { way.z = -way.z; one *= 0.85; }
    way.y = hit.y > mid_.y ? 1.5 * abs(way.y) + 0.14 : hit.y < -0.047 ? -way.y : way.y + 0.08;
    if (cap < 0.0) { way = reflect(into, normalize(vec3(1.0, h.y * 25.0 + 0.65, h.x * 13.0))); way.y += 0.12; one = vec3(0.6); }
    one *= round2 * (1.0 + 0.9 * smoothstep(0.0014, 0.0006, abs(at_.y + 0.0445)) * step(abs(gx + 0.035), 0.06) - 0.4 * smoothstep(0.0012, 0.0004, abs(at_.y + 0.0415)) * step(abs(gx + 0.035), 0.06)); // folds along its floor
    vec3 seen = bowlLight(vec3(way.x, way.y, way.z * side), c, s) * one;
    light += 0.5 * mix(seen, edge_, mix(0.25, 0.7, smoothstep(0.02, 0.045, at_.y)) * smoothstep(0.0036, 0.0014, abs(rim + 0.002))); // its edge catches the light, most of all above
  }
  light *= (1.0 + 0.22 * turn_ + 0.75 * strip) * (1.0 - 0.3 * smoothstep(0.6, 1.0, abs(turn_)));
  // In the glass itself: an upright seam below, and a smooth step where the ribs that lean end
  light += edge_ * (0.6 * smoothstep(0.0016 + 0.5 * px, 0.0005, abs(gx + 0.013)) * step(q.y, -0.03) + 0.35 * smoothstep(0.0055, 0.0008, abs(gx - 0.103 - (q.y + 0.028) * 0.28)) * step(q.y, 0.004));
  // The glass is thick: above one looks into its edge, and all around it is dark
  vec2 left_ = size - abs(q);
  light = mix(light, wall_ * 0.3, step(0.0, q.y) * smoothstep(0.0065, 0.0045, left_.y));
  light *= 0.3 + 0.7 * smoothstep(0.0, 0.002, min(left_.x, left_.y));
  vec2 far_ = q - mid_;
  float r2 = dot(far_, far_);
  light *= vec3(0.74, 0.83, 0.97) * mix(0.78, 1.0, smoothstep(0.25, 0.95, dot(light, vec3(0.3, 0.5, 0.2)))); // as bright as on the photos, and with their dark fields
  return tone * light + fire * (0.06 + in_ * (0.12 + 0.9 * exp(-r2 / 0.007) + 2.4 * exp(-r2 / 0.0014))) * (1.0 + 0.4 * turn_);
}
`;
