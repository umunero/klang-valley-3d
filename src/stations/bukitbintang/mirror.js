// The surfaces of the platforms of the MRT station Bukit Bintang on strong devices. The black polished stone, the glass, the steel and the
// red panels there mirror the room: the program works out what a mirrored ray meets in a simple picture of the platforms (the doors
// with their columns, screens and signs, the red wall with its pattern, the lines of light, the lamps, the high middle with its beams).
// What lies above the floor of the ticket hall mirrors the hall, see hallmirror.js. There are three programs: for the hall, for the platforms and
// for the steel. One for all was too much for a weak graphics chip: every picture took longer, wherever one looked.
// The light is worked out too: bright under the lines and lamps, dim in the corners. Weak devices use the usual surface of rooms.

import * as THREE from 'three';
import { richMaterial } from '../../world/materials.js';
import { HALL_MIRROR } from './hallmirror.js';
import { COLUMN, DOOR, GLASS, HIGH, LAMPS, LINES, LOW, OPEN, REDFROM, SLOTS, SMOOTH, TONE, slope } from './kit.js';
import { BEHIND, BLACK, COLUMNS, DOORS, EDGE, FLOORS, OPENINGS, PLATFORM, RED, SHAFT } from './plan.js';
import { PATTERN } from './redwall.js';
import { HOLES, LANE } from './shaft.js';
import { PLACES } from './things.js';
import { ENDLAMP, SEEN as LANES } from './under.js';
import { PINK, WOMEN } from './women.js';

const n = (x) => x.toFixed(4), COUNT = COLUMNS.platform.length;
// A colour in the dim light under a ceiling, and how much of the ceiling of a platform is smooth at u
const dim = (hex, light) => `vec3(${[16, 8, 0].map((k) => n((((hex >> k) & 255) / 255) ** 2.2 * light)).join(', ')})`;
const even = (level) => SMOOTH[level].map(([a, c]) => `stripe(u - ${n((a + c) / 2)}, ${n((c - a) / 2)}, soft.x)`).join(' + ');
// What stands on the floor and takes light from it: benches and posts of platform 2, then those of platform 1. [along, across, half of both]
const stands = PLACES.map(({ benches, posts }) => [...benches.map(([u, d, long]) => [u, GLASS - d, Math.abs(long) / 2 - 0.05, 0.2]), ...posts.map(([u, d]) => [u, GLASS - d, 0.07, 0.24])]);
// The one nearest to p.x, for the program: it halves the list again and again. A loop over all of them took longer than all that is mirrored.
const nearest = ([...list]) => {
  if (list.length < 2) return `vec4(${list[0].map(n).join(', ')})`;
  const half = list.sort((a, b) => a[0] - b[0]).length >> 1, [[u0, , l0], [u1, , l1]] = [list[half - 1], list[half]];
  return `(p.x < ${n((u0 + l0 + u1 - l1) / 2)} ? ${nearest(list.slice(0, half))} : ${nearest(list.slice(half))})`;
};
const slant = (slope(1) - slope(3)) / 2; // so much the slanted ceilings beside the open shaft rise for every metre
const beams = HIGH.beams.map(([a, c]) => (a + c) / 2), half = (HIGH.beams[1][1] - HIGH.beams[1][0]) / 2; // the lines of light run along their middles

const TOP = /* glsl */ `
uniform vec3 uRoom; uniform vec2 uAlong; // the middle of the platforms on the lower rails, and the way they run
uniform sampler2D uBoards; uniform vec4 uOver[2]; // the pictures over the doors
const float DOORS = ${n(GLASS)}, REDWALL = ${n(RED)}, LOWER = ${n(FLOORS.lower)}, UPPER = ${n(FLOORS.upper)}, HIGH = ${n(SHAFT.high)}, TALL = ${n(SHAFT.u1)};
const float EVERY = ${n(COLUMNS.every)}, GRID = ${n(DOORS)}, HALF = ${n(COLUMN.half)}, DEEP = ${n(COLUMN.deep)};
const vec3 PINK = ${dim(PINK, 0.75)}, WARM = vec3(1.0, 0.975, 0.93), SHINE = WARM * 2.6; // a lamp in the mirror
vec3 LAMP = WARM * 6.0; // the same on the platforms, less for what is not polished
// What this place mirrors: from where a ray leaves it, which way it goes into the room of the platforms and into the hall, how much each is blurred, and
// how much of what it meets is seen. A surface only writes that down. roomSeen() and hallSeen() are called at one place each, at the end of its program:
// Windows writes such a function out anew at every place that calls it, and with six places it took 41 seconds to make the program instead of 7.
vec3 seenFrom, roomRay = vec3(0.0), hallRay = vec3(0.0), seenShare = vec3(0.0);
vec2 roomRough = vec2(0.05), hallRough = vec2(0.05);

float sq(float x) { return x * x; }
// How much of a stripe is mirrored, so wide to both sides of its middle, by a surface that blurs what it shows.
float stripe(float off, float wide, float blur) { return smoothstep(-blur, blur, off + wide) - smoothstep(-blur, blur, off - wide); }

vec3 boardAt(vec4 part, vec2 q, float blur) {
  vec2 uv = vec2(mix(part.x, part.z, q.x), 1.0 - mix(part.w, part.y, q.y));
  return textureLod(uBoards, uv, log2(max(1.0, blur * 180.0))).rgb * 1.2;
}

vec3 redPanel(vec2 q) {
  float k = (q.y - ${n(PATTERN.low)}) / ${n(PATTERN.row)}, j = (${n(PATTERN.from - (PATTERN.slant / PATTERN.row) * PATTERN.low)} - ${n(PATTERN.slant)} * k - q.x) / ${n(PATTERN.cell)};
  float c = mod(floor(j) + 3.0 * floor(k), 8.0);
  return abs(c - 3.5) < 0.6 ? vec3(0.012, 0.004, 0.004) : c > 6.5 || abs(c - 2.0) < 0.1 ? vec3(0.30, 0.040, 0.032) : vec3(0.23, 0.026, 0.021);
}
// The red wall at u, up metres above the floor of the upper platform. Four places in the blurred spot are looked at: so its edges are soft.
vec3 redAt(float u, float up, float blur) {
  vec2 q = vec2(u, up), o = vec2(0.75, 0.25) * min(blur, 0.4);
  vec3 one = blur > 0.7 ? vec3(0.0) : (redPanel(q + o) + redPanel(q - o) + redPanel(q + vec2(-o.y, o.x)) + redPanel(q + vec2(o.y, -o.x))) * 0.25;
  return mix(vec3(0.42, 0.415, 0.40), mix(one, vec3(0.20, 0.024, 0.019), smoothstep(0.15, 0.7, blur)), smoothstep(-blur, blur + 0.004, u - ${n(REDFROM)}));
}

// How much of a place along platform 1 lies at one of the two openings above it. RISEN: where in the west their ceiling begins to rise.
const vec2 RISEN = vec2(${HOLES.map((h) => n(h.u1)).join(', ')}), OVER1 = vec2(${HOLES.map((h) => n(h.turn)).join(', ')}); // OVER1: up to there the single escalator hangs over the pair
float open1(float u, float soft) { return ${HOLES.map((h) => `stripe(u - ${n((h.u0 + h.u1) / 2)}, ${n((h.u1 - h.u0) / 2)}, soft)`).join(' + ')}; }

// Which panel of the red wall lies there: its number in the pattern, and where in it the place is, from 0 to 1.
vec4 panelAt(float u, float up) {
  float k = (up - ${n(PATTERN.low)}) / ${n(PATTERN.row)}, j = (${n(PATTERN.from - (PATTERN.slant / PATTERN.row) * PATTERN.low)} - ${n(PATTERN.slant)} * k - u) / ${n(PATTERN.cell)};
  float c = mod(floor(j) + 3.0 * floor(k), 8.0), high = step(c, 2.5), rows = abs(c - 3.5) < 0.6 ? 1.0 : 2.0;
  float along = c < 1.5 ? c : c < 2.5 ? 0.0 : c < 4.5 ? c - 3.0 : c < 6.5 ? c - 5.0 : 0.0, cells = c > 6.5 || abs(c - 2.0) < 0.1 ? 1.0 : 2.0;
  return vec4(floor(j) - along, floor(k) - high, (fract(j) + along) / cells, (fract(k) + high) / rows);
}

// The wall with the doors behind the columns: h metres above the platform.
vec3 doorsAt(float u, float h, int level, float blur) {
  float soft = blur + 0.004;
  vec3 c;
  if (h > ${n(DOOR.high)} - soft) {
    float x = (fract(u / GRID) - 0.5) * GRID, on = stripe(x - 0.0775, 0.9625, soft) * stripe(h - 2.51, 0.18, soft);
    c = vec3(0.33, 0.325, 0.31) * (0.8 + 0.7 * exp(-sq((h - 2.92) / 0.14)));
    if (abs(u) < ${n(WOMEN)}) c = mix(c, PINK, stripe(h - ${n((DOOR.high + DOOR.joint) / 2)}, ${n((DOOR.joint - DOOR.high) / 2)}, soft) * (1.0 - stripe(x - 0.07, 1.16, soft))); // for the coach of the women
    if (on > 0.01) c = mix(c, boardAt(uOver[level], clamp(vec2((1.04 - x) / 1.925, (h - 2.33) / 0.36), 0.02, 0.98), blur), on);
    c *= smoothstep(-soft, soft, h - ${n(DOOR.high)});
    if (h > ${n(DOOR.high)} + soft) return c;
  } else c = vec3(0.0);
  return c + vec3(0.010);
}

// A column from the front: white, with a dark screen in it.
vec3 columnAt(float x, float h, float blur) {
  float soft = blur + 0.004;
  return mix(vec3(0.46, 0.455, 0.44) * smoothstep(-soft, soft, h - 0.2) * (1.0 - stripe(h - 2.22, 0.03, soft)), vec3(0.014), stripe(x, 0.585, soft) * stripe(h - 1.2, 0.99, soft));
}

// What a wall shows t metres from the place p in the direction r. what: 1 the red wall, 2 the doors with the columns before them, 3 an end wall.
// rough: how much the surface blurs it, up and down and to the sides.
vec3 met(int what, vec3 p, vec3 r, float t, vec2 rough, int level) {
  float F = level == 1 ? UPPER : LOWER;
  vec3 q = p + r * t;
  float h = q.y - F, d = DOORS - q.z, blur = rough.x * t, soft = blur + 0.004;
  if (what == 1) return redAt(q.x, q.y - UPPER, blur) * smoothstep(0.21 - blur, 0.23 + blur, h);
  if (what == 2) {
    // The columns stand in front of the doors, one every 11.3 m. go: the way of the ray along the platform, always forward.
    float from = max(0.0, (DOORS - DEEP - p.z) / r.z), s = r.x < 0.0 ? -1.0 : 1.0, side = rough.y * t / max(abs(r.z), 0.1) + 0.004;
    float go = (p.x + r.x * from) * s, end = q.x * s, m = ceil((go - HALF - side) / EVERY) * EVERY;
    float on = abs(m) < ${n((COUNT / 2) * COLUMNS.every)} ? smoothstep(-side, side, end - m + HALF) * smoothstep(-side, side, m + HALF - go) : 0.0;
    vec3 back = on < 0.99 ? doorsAt(q.x, h, level, blur) : vec3(0.0);
    if (on < 0.01) return back;
    vec3 front;
    if (go > m - HALF) front = columnAt((go - m) * s, p.y + r.y * from - F, rough.x * from);
    else {
      t = (m - HALF - p.x * s) / max(abs(r.x), 1e-4);
      h = p.y + r.y * t - F;
      d = DOORS - p.z - r.z * t;
      soft = rough.x * t + 0.004;
      front = mix(vec3(0.40, 0.395, 0.38), vec3(0.36, 0.018, 0.014), stripe(d - 0.62, 0.06, rough.y * t + 0.004)) * smoothstep(-soft, soft, h - 0.2) * (1.0 - stripe(h - 2.22, 0.03, soft));
    }
    return mix(back, front, on);
  }
  return mix(vec3(0.02), vec3(0.42, 0.415, 0.40) * (1.0 - stripe(h - 2.22, 0.03, soft)), smoothstep(-soft, soft, h - 0.22));
}

// The floor at q: light stone, the black one round the escalators and in a field before every door, pink pictures beside the ones in the middle.
// way, wide: as below, for the ceiling.
vec3 floorAt(vec3 q, vec2 way, vec2 wide) {
  float side = length(way.yx * wide) + 0.012, on = length(way * wide) + 0.012, d = DOORS - q.z;
  float dark = smoothstep(-side, side, ${n(BLACK.lower[3])} - q.z) * stripe(q.x - 0.1, ${n((BLACK.lower[1] - BLACK.lower[0]) / 2 + 0.4)}, on);
  vec3 c = mix(vec3(0.44, 0.43, 0.395), vec3(0.045, 0.044, 0.043), dark);
  if (d < 1.42 + side) {
    float x = abs(fract(q.x / GRID) - 0.5) * GRID;
    c = mix(c, vec3(0.045, 0.044, 0.043), stripe(d - 0.76, 0.66, side) * stripe(x, 0.93, on));
    if (abs(q.x) < ${n(WOMEN)}) c = mix(c, PINK, stripe(d - 0.8, 0.6, side) * stripe(x - 1.535, 0.575, on));
  }
  return c;
}

// The low ceiling with its slats and three rows of round lamps, or smooth panels with slots. d: metres from the glass of the doors, way: the ray
// seen from above, soft: how much is blurred along the platform and across it, wide: along the ray and to its sides.
vec3 slatsAt(float u, float d, int level, vec2 way, vec2 soft, vec2 wide) {
  float even = level == 0 ? ${even(0)} : ${even(1)}, lamp = 0.0;
  vec3 c = vec3(0.0);
  if (even > 0.003) {
    float x = (fract((u + d * 0.7) / ${n(LAMPS.every)}) - 0.5) * ${n(LAMPS.every)};
    lamp = ${SLOTS.map(([a, c]) => `stripe(d - ${n((a + c) / 2)}, 0.05, soft.y)`).join(' + ')};
    c = (${dim(TONE.smooth, 0.5)} + LAMP * lamp * mix(stripe(x, 1.7, min(soft.x, 2.5)), ${n(3.4 / LAMPS.every)}, smoothstep(1.5, 4.0, soft.x))) * even;
  }
  if (even > 0.997) return c;
  lamp = 0.0;
  vec2 k = vec2(0.07 + min(wide.x, 2.4), 0.07 + wide.y), o = vec2((fract((u - ${n(LAMPS.first)}) / ${n(LAMPS.every)} + 0.5) - 0.5) * ${n(LAMPS.every)}, 0.0);
  for (int i = 0; i < ${LAMPS.rows.length}; i++) {
    o.y = -d + ${n(LAMPS.rows[0])} + float(i) * ${n(LAMPS.rows[1] - LAMPS.rows[0])};
    vec2 a = vec2(dot(o, way), dot(o, vec2(-way.y, way.x))) / k;
    lamp += exp(-dot(a, a));
  }
  return c + (vec3(0.052, 0.046, 0.040) * smoothstep(-soft.y, soft.y, d - ${n(LOW.gap)}) + LAMP * 4.0 * lamp * 0.0049 / (k.x * k.y)) * (1.0 - even);
}

// The escalators and the stairs stand between the room and the red wall: from beside one sees their steel, below their low ends down to the
// floor, and beyond those their undersides. rgb: their colour, a: how much of the ray meets them before it is 'far' metres long.
const int MANY_LANES = ${LANES.length};
const vec4 LANE[MANY_LANES] = vec4[](${LANES.map((l) => `vec4(${l.slice(0, 4).map(n).join(', ')})`).join(', ')}); // the foot, + up to the west or - to the east, the floor there, the side towards the doors
const vec4 BELOW[MANY_LANES] = vec4[](${LANES.map((l) => `vec4(${l.slice(4, 8).map(n).join(', ')})`).join(', ')}); // the other side, how dark it is from below, how high it goes, and how high the closed space below it is on platform 2
const float BELOW1[MANY_LANES] = float[](${LANES.map((l) => n(l[8])).join(', ')}); // the same on platform 1
vec4 lanesSeen(vec3 p, vec3 r, vec2 rough, float far, float F) {
  vec4 all = vec4(0.0);
  for (int i = 0; i < MANY_LANES; i++) {
    vec4 l = LANE[i], m = BELOW[i];
    float k = 0.57735 * l.y, low = F > UPPER - 0.1 ? BELOW1[i] : m.w, above = l.z - 1.0 + (p.x - l.x) * k - p.y, t = r.z < -1e-4 ? (l.w - p.z) / r.z : 0.0, on = 0.0;
    if (t > 0.0 && t < far) {
      // Its steel side
      vec3 q = p + r * t;
      float up = l.z + (q.x - l.x) * k, soft = rough.x * t + 0.01, side = 0.6 * rough.y * t / max(-r.z, 0.1) + 0.01;
      on = smoothstep(-soft, soft, up + 0.17 - q.y) * smoothstep(-soft, soft, q.y - (up - 1.0 < F + low ? F : up - 1.0) + 0.02) * stripe(up - (l.z + m.z) * 0.5, (m.z - l.z) * 0.5, side) * step(F, up + 0.17);
      all = mix(all, vec4(0.135, 0.126, 0.113, 1.0), on);
    }
    // The wall at the end of the closed space
    t = low > 0.1 && r.x * l.y < 0.0 ? (l.x + (F + low + 1.0 - l.z) / k - p.x) / r.x : 0.0;
    if (t > 0.0 && t < far) {
      vec3 q = p + r * t;
      float soft = rough.x * t + 0.01, side = rough.y * t + 0.01;
      on = smoothstep(-side, side, q.z - m.x) * smoothstep(-side, side, l.w - q.z) * smoothstep(soft, -soft, q.y - F - low);
      all = mix(all, vec4(vec3(0.052, 0.036, 0.032) * smoothstep(-soft, soft, q.y - F - 0.24), 1.0), on);
    }
    // From below
    float turn = r.y - r.x * k;
    t = above / turn;
    if (above > 0.0 && t > 0.0 && t < far) {
      vec3 q = p + r * t;
      float soft = rough.x * t / max(turn, 0.05) + 0.01, side = rough.y * t + soft * abs(r.z) + 0.01;
      soft = soft * 0.5 + 0.01;
      on = smoothstep(-soft, soft, q.y - F - low) * smoothstep(-soft, soft, m.z - 1.0 - q.y) * smoothstep(-side, side, q.z - m.x) * smoothstep(-side, side, l.w - q.z);
      all = mix(all, vec4(mix(vec3(0.17, 0.158, 0.14), vec3(0.011), m.y), 1.0), on);
    }
  }
  return all;
}

// What a ray meets that leaves the place p (along, up, across) in the direction r. rough: how much the surface blurs it, up and down and to the
// sides. What is near covers what is far, and every edge is as soft as the blur makes it.
vec3 roomSeen(vec3 p, vec3 r, vec2 rough) {
  int level = p.y > UPPER - 0.4 ? 1 : 0;
  float F = level == 1 ? UPPER : LOWER, left = 1.0, t, on;
  vec3 s = vec3(r.x < 0.0 ? -1.0 : 1.0, 1.0, r.z < 0.0 ? -1.0 : 1.0), a = max(abs(r), vec3(1e-4)), c = vec3(0.0), q;
  // The two walls that it goes towards: the nearer one ends everything.
  float tz = ((r.z > 0.0 ? DOORS : p.z < REDWALL ? ${n(BEHIND.lower.at(-2)[1] - 0.1)} : REDWALL) - p.z) * s.z / a.z, tx = ((r.x < 0.0 ? ${n(PLATFORM.u0)} : ${n(PLATFORM.u1)}) - p.x) * s.x / a.x;
  tz = max(tz, 0.0); // at an edge the middle of a dot of the screen may lie a little behind the wall
  tx = max(tx, 0.0);
  float wall = min(tz, tx), next = max(tz, tx);
  int what = tz < tx ? (r.z < 0.0 ? 1 : 2) : 3, then = tz < tx ? 3 : (r.z < 0.0 ? 1 : 2);
  float steep1 = tz < tx ? a.z : a.x, high = p.y + r.y * wall, ends = wall * (rough.x + rough.y * a.y / max(steep1, 0.05)) + 0.002;
  vec4 lanes = r.z < 0.0 || level == 0 ? lanesSeen(p, r, rough, wall, F) : vec4(0.0);
  // wide: how much a level plane is blurred along the ray and to its sides, soft: along the platform and across it, for every metre
  vec2 way = normalize(r.xz + vec2(1e-5)), wide = vec2(rough.x / max(a.y, 0.02), rough.y), soft = vec2(length(way * wide), length(way.yx * wide));
  #define LAY(ON, COLOR) on = ON; if (on > 0.003) { c += left * on * (COLOR); left *= 1.0 - on; }
  // OVER: how much of the ray is higher than a ceiling when it comes to the wall, UPTO: how far away it meets that ceiling
  #define OVER(Y) smoothstep(-ends, ends, high - (Y))
  #define UPTO(Y) min(((Y) - p.y) / max(r.y, 1e-3), wall)
  if (high + ends > F + 3.0) {
    if (p.y < F + ${n(LOW.high)}) {
      // The low one along the doors with its two lines of light, then the one behind it
      t = UPTO(F + ${n(LOW.high)});
      q = p + r * t;
      vec2 k = soft * t + 0.012;
      float d = DOORS - q.z, out1 = level == 0 ? smoothstep(-k.x, k.x, abs(q.x) - TALL) : 1.0, x = abs(fract(q.x / EVERY + 0.5) - 0.5) * EVERY, hole = level == 1 ? open1(q.x, k.x) : 0.0;
      LAY(smoothstep(k.y, -k.y, d - mix(mix(${n(LOW.tall)}, ${n(LOW.to)}, out1), ${n(GLASS - EDGE)}, hole)) * OVER(F + ${n(LOW.high)}), ${dim(TONE.panel, 0.5)} + LAMP * (stripe(d - ${n(LINES.near)}, ${n(LINES.thin)}, k.y) * smoothstep(HALF, HALF + 0.06, x) + stripe(d - ${n(LINES.far)}, ${n(LINES.wide)}, k.y)))
      t = UPTO(F + 3.4);
      q = p + r * t;
      k = soft * t + 0.012;
      hole = level == 1 ? open1(q.x, k.x) : 0.0;
      LAY((level == 0 ? smoothstep(-k.x, k.x, abs(q.x) - TALL) : 1.0 - hole) * OVER(F + 3.4) * (1.0 - lanes.a), slatsAt(q.x, DOORS - q.z, level, way, k, wide * t))
      if (hole > 0.003) {
        // The smooth ceiling that rises to the edge of the hall, and the dark before it. What goes on to the red wall sees more of that.
        float turn = r.y + r.x * 0.57735, at = q.x < (RISEN.x + RISEN.y) * 0.5 ? RISEN.x : RISEN.y;
        t = turn > 0.01 ? (F + ${n(LOW.high)} - p.y + (at - p.x) * 0.57735) / turn : -1.0;
        q = p + r * t;
        k = soft * max(t, 0.0) + 0.012;
        if (t > 0.0 && t < wall) { LAY(stripe(q.x - at + ${n(OPEN.rise / 2)}, ${n(OPEN.rise / 2)}, k.x) * smoothstep(k.y, -k.y, q.z - ${n(EDGE)}) * (1.0 - lanes.a), ${dim(TONE.panel, 0.75)}) }
        if (what != 1) { LAY(hole * OVER(F + 3.4) * (1.0 - lanes.a), vec3(0.025)) }
      }
    }
    if (level == 0 && left > 0.01) {
      // The high middle: two beams across, from below and from the side,
      for (int i = 0; i < 2; i++) {
        float m = (i == 0) == (s.x > 0.0) ? ${n(beams[0])} : ${n(beams[1])}; // the nearer one first
        t = UPTO(${n(HIGH.beam[0])});
        q = p + r * t;
        vec2 k = soft * t + 0.012;
        LAY(stripe(q.x - m, ${n(half)}, k.x) * smoothstep(k.y, -k.y, q.z - ${n(GLASS - HIGH.wall)}) * OVER(${n(HIGH.beam[0])}), vec3(0.27, 0.27, 0.265) + LAMP * stripe(q.x - m, 0.05, k.x))
        t = (m * s.x - ${n(half)} - p.x * s.x) / a.x;
        q = p + r * t;
        LAY(stripe(q.y - ${n((HIGH.beam[0] + HIGH.beam[1]) / 2)}, ${n((HIGH.beam[1] - HIGH.beam[0]) / 2)}, rough.x * t + 0.006) * step(q.z, ${n(GLASS - HIGH.wall)}) * (t > 0.0 && t < wall ? 1.0 : 0.0), vec3(0.42, 0.415, 0.40))
      }
      c += left * lanes.a * (lanes.rgb / max(lanes.a, 0.001));
      left *= 1.0 - lanes.a;
      lanes.a = 0.0;
      // slanted ceilings over the escalators, and at both ends of the way beside them a white wall down to the low ceiling,
      if (left > 0.01) {
        t = min((4.45 + (TALL - p.x * s.x) * ${n(slant)} - p.y) / (max(r.y, 1e-3) + ${n(slant)} * a.x), wall);
        q = p + r * t;
        float k = rough.x * t + 0.012, over = smoothstep(rough.y * t + 0.012, -rough.y * t - 0.012, q.z - ${n(EDGE)});
        LAY(smoothstep(-k, k, q.y - 4.44) * step(q.y, HIGH) * over * (r.x > 0.0 || q.z > ${n(OPENINGS.upper[1][2][1])} ? 1.0 : 0.0) * (t > 0.0 ? OVER(4.45 + (TALL - (p.x + r.x * wall) * s.x) * ${n(slant)}) : 0.0), vec3(0.16, 0.156, 0.147))
        t = (TALL - p.x * s.x) / a.x;
        q = p + r * t;
        k = rough.x * t + 0.012;
        LAY(smoothstep(-k, k, q.y - 4.44) * step(q.y, HIGH) * step(${n(EDGE)}, q.z) * (t > 0.0 && t < wall ? 1.0 : 0.0), vec3(0.36, 0.355, 0.34))
        // the wall over the doors: pale panels, a black gap, dark steel, and white panels above the edge of the floor of platform 1,
        t = r.z > 0.0 ? (${n(GLASS - HIGH.wall)} - p.z) / a.z : 0.0;
        q = p + r * t;
        k = rough.x * t + 0.006;
        LAY(smoothstep(-k, k, q.y - 4.12) * step(abs(q.x), TALL) * (t > 0.0 ? 1.0 : 0.0), vec3(0.36) - 0.355 * stripe(q.y - 5.375, 0.125, k) - 0.26 * smoothstep(-k, k, q.y - 5.65) + 0.30 * smoothstep(-k, k, q.y - HIGH))
        // and the high ceiling with its opening.
        t = UPTO(HIGH);
        q = p + r * t;
        LAY(OVER(HIGH), vec3(0.27, 0.265, 0.255) - 0.11 * stripe(q.x, 5.7, soft.x * t + 0.05))
      }
    }
  }
  if (lanes.a > 0.0) {
    c += left * lanes.rgb;
    left *= 1.0 - lanes.a;
  }
  if (high - ends < F) LAY(smoothstep(ends, -ends, high - F), floorAt(p + r * min((p.y - F) / max(-r.y, 1e-3), wall), way, wide * min((p.y - F) / max(-r.y, 1e-3), wall)))
  #undef OVER
  #undef UPTO
  #undef LAY
  if (left > 0.01) {
    vec3 last = met(what, p, r, wall, rough, level);
    float apart = (next - wall) / (1.5 * rough.y * wall * (1.0 / max(a.z, 0.03) + 1.0 / max(a.x, 0.03)) + 0.002);
    if (apart < 1.0) last = mix(met(then, p, r, next, rough, level), last, 0.5 + 0.5 * apart);
    c += left * last;
  }
  return c;
}

// The lines of light alone, as sharp as polished steel shows them.
float linesSeen(vec3 p, vec3 r, float rough) {
  float F = p.y > UPPER - 0.4 ? UPPER : LOWER, t = (F + ${n(LOW.high)} - p.y) / r.y;
  if (r.y < 1e-3 || t < 0.0) return 0.0;
  vec3 q = p + r * t;
  vec2 way = normalize(r.xz + vec2(1e-5));
  float d = DOORS - q.z, aside = rough * t * length(vec2(way.y / max(r.y, 0.02), way.x)) + 0.006, c = abs(fract(q.x / EVERY + 0.5) - 0.5) * EVERY;
  return stripe(d - ${n(LINES.near)}, ${n(LINES.thin)}, aside) * smoothstep(HALF, HALF + 0.06, c) + stripe(d - ${n(LINES.far)}, ${n(LINES.wide)}, aside);
}

// The light that falls on a place: from the lines along the doors, from the lamps, and what the pale surfaces give back.
float roomLight(vec3 p, vec3 w) {
  int level = p.y > UPPER - 0.4 ? 1 : 0;
  float F = level == 1 ? UPPER : LOWER, h = p.y - F, d = DOORS - p.z;
  float tall = level == 0 ? smoothstep(TALL + 1.0, TALL - 2.0, abs(p.x)) : 0.0, e;
  float pool = cos((p.x - ${n(LAMPS.first)}) * ${n((Math.PI * 2) / LAMPS.every)});
  if (w.y > 0.5) {
    float a = d - 0.95, line = 9.7 / (9.7 + a * a);
    float rows = ${LAMPS.rows.map((d) => `1.0 / (1.0 + sq((d - ${n(d)}) / 2.0))`).join(' + ')};
    e = 0.36 + 0.46 * line * sqrt(line) + mix(0.29 * rows * (1.0 + 0.2 * pool), 0.30, tall);
    if (h < 0.3) {
      e *= 1.0 - 0.34 * exp(-max(${n(GLASS - RED)} - d, 0.0) / 0.4) - 0.22 * exp(-max(d, 0.0) / 0.22);
      // A soft shadow round the bench or the post that is there
      vec4 stand = level == 0 ? ${nearest(stands[0])} : ${nearest(stands[1])};
      vec2 q = max(abs(p.xz - stand.xy) - stand.zw, 0.0);
      e *= 1.0 - 0.5 * exp(-dot(q, q) * 34.0);
    }
  } else if (w.y < -0.5) {
    // Ceilings get what the floor gives back: little over the black stone.
    float edge = smoothstep(28.0, 22.0, abs(p.x));
    e = h < 3.3 ? mix(0.60, 0.50, smoothstep(2.4, 3.7, d)) : mix(0.52, 0.44, edge);
    if (level == 0 && h > 3.6) e = 0.62;
    if (level == 1 && w.x < -0.3) e = 0.78;
  } else if (w.z > 0.5 && (h < 3.5 || abs(p.x) < 28.0)) {
    // The red wall: a pool of light below every lamp. Not the walls of the stair to the gates, above this ceiling.
    float y = 3.4 - h, m = 1.0 - tall;
    e = 0.55 + m * 0.40 * exp(-sq((y - 1.6) / 1.5)) * (0.75 + 0.45 * pool);
    if (h < 3.6) e *= 1.0 - 0.3 * exp(-h / 0.3) * m;
  } else {
    e = h < 3.3 ? 0.70 + 0.10 * smoothstep(0.0, 2.6, h) : 0.74;
    if (h < 0.6) e *= 1.0 - 0.2 * exp(-h / 0.25);
    if (w.z < -0.5 && h > 3.35 && abs(p.z - ${n(EDGE)}) < 0.35) {
      // The wall of an opening: it is dim below the escalator that runs along it.
      for (int i = 0; i < MANY_LANES; i++) {
        vec4 l = LANE[i];
        float up = l.z - 1.0 + (p.x - l.x) * 0.57735 * l.y - p.y;
        if (l.w > ${n(EDGE - 0.3)} && up > -0.2 && up + p.y < BELOW[i].z) e *= mix(0.2, 1.0, smoothstep(-0.2, 2.8, up));
      }
    }
  }
  return e;
}

// The sheets of brushed steel round the escalators, see under.js: nearly all of their light comes from the room. No sheet lies quite like the
// one beside it, and none is quite flat. Number 48 is the steel of the benches. They blur everything, only the lines of light stay sharp.
// Higher than the ceiling of platform 1 they do not show the platform: how much of a place lies there, and what of its light is known at once.
float steelUp = 0.0;
vec3 steelOver = vec3(0.0);

// Which way its rays go
void steelRays(float sheet, vec2 at, vec3 p, vec3 w, vec3 e) {
  vec3 lie = vec3(hash(vec3(sheet, 3.0, 1.0)), hash(vec3(sheet, 8.0, 2.0)), hash(vec3(sheet, 5.0, 7.0))) - 0.5, wave = texture2D(uNoise, at * 0.045 + sheet * 0.13).rgb - 0.5, r;
  seenFrom = p + w * 0.002;
  LAMP = SHINE;
  roomRough = vec2(sheet > 47.5 ? 0.22 : 0.12); // the benches show the room more softly
  if (w.y > 0.6 && sheet < 47.5) {
    // Beside the handrails it looks up
    r = reflect(e, normalize(w + lie * 0.02 + wave * 0.05));
    hallRough = vec2(0.10, 0.02);
    if (seenFrom.y > UPPER + 0.5) hallRay = r; else roomRay = r;
    return;
  }
  // Long smooth waves, a few for every sheet
  vec3 wavy = sin(vec3(at.x * 1.1 + at.y * 0.5, at.y * 1.7 - at.x * 0.6, at.x * 0.8 + at.y * 1.3) + sheet * vec3(1.7, 2.3, 3.1)) + 0.4 * sin(vec3(at.y * 3.1, at.x * 2.7, at.x * 2.1 - at.y * 2.9) + sheet);
  if (w.z > 0.7 && p.y > UPPER && p.z < ${n(LANE)} && p.x < (p.x < ${n((HOLES[0].u1 + HOLES[1].u0) / 2)} ? OVER1.x : OVER1.y) + 2.5) {
    // The side of a pair of escalators towards the doors: above it hangs the single one, whose dark steel it shows, below that the light on the
    // wall of the opening, with a bright line at both ends.
    r = reflect(e, normalize(w + lie * 0.012 + wavy * 0.012));
    float y = p.y - UPPER + r.y / max(r.z, 0.05) * (${n(EDGE)} - p.z);
    steelUp = smoothstep(3.1, 3.35, y);
    steelOver = mix(vec3(0.27, 0.262, 0.243), vec3(0.075, 0.068, 0.062), smoothstep(4.26, 4.5, y)) * steelUp + 0.7 * exp(-sq((y - 4.36) / 0.05)) + 0.3 * exp(-sq((y - 3.3) / 0.045));
  } else if (abs(w.y) < 0.6 && p.y > UPPER + 2.6) {
    // The other sides stand in the light of the hall there: its lamps are long wavy streaks in them.
    steelUp = smoothstep(UPPER + 2.6, UPPER + 3.5, p.y);
    hallRay = reflect(e, normalize(w + lie * 0.08 + wavy * 0.055));
    hallRough = vec2(0.05, 0.007);
    if (hallRay.y <= 0.0) hallRay = vec3(0.0);
    steelOver = (vec3(0.33, 0.32, 0.30) + (hallRay.y > 0.0 ? 0.0 : 0.10)) * steelUp;
  }
  if (steelUp < 0.99) roomRay = reflect(e, normalize(w + lie * 0.012 + wavy * 0.006 + wave * 0.006));
}

// What one sees of it, when it is known what its rays meet. light: what falls on it.
const vec3 LAMPAT = vec3(${[ENDLAMP.u, FLOORS.lower + ENDLAMP.h, ENDLAMP.v].map(n).join(', ')});
vec3 steelLook(vec3 c, float sheet, vec3 p, vec3 w, vec3 e, float light, vec3 room, vec3 hall) {
  const vec3 GREY = vec3(0.3, 0.6, 0.1);
  if (w.y > 0.6 && sheet < 47.5) {
    room = min(room + hall, vec3(1.6));
    return c * WARM * (0.42 + 0.06 * sin(p.x * 1.9 + sheet) + 0.55 * mix(room, vec3(dot(room, GREY)), 0.6));
  }
  // The walls at the ends of the closed spaces look into the dark between the escalators. In one of them is a long lamp.
  float ends = abs(w.x) > 0.7 && abs(w.y) < 0.2 ? 0.32 : 1.0, lamp = length(max(abs(p - LAMPAT) - vec3(0.0, 0.0, ${n(ENDLAMP.half)}), 0.0));
  room = (room + linesSeen(p, roomRay, 0.006) * 2.5) * (0.9 + 0.5 * pow(1.0 - max(dot(-e, w), 0.0), 5.0)) + light * (sheet < 47.5 ? 0.08 : w.y > 0.3 ? 0.16 : 0.0);
  // The underside that slants up over that wall mirrors the lamp.
  if (w.x > 0.3 && w.y < -0.5 && roomRay.x < -0.05) {
    vec3 q = p + roomRay * ((LAMPAT.x - p.x) / roomRay.x) - LAMPAT;
    float d = length(vec2(q.y, max(abs(q.z) - ${n(ENDLAMP.half)}, 0.0)));
    room += SHINE * (0.6 * exp(-sq(d / 0.12)) + 0.2 * exp(-d * 1.3));
  }
  return c * WARM * ((room * ends + 0.75 * exp(-lamp * 2.6)) * (1.0 - steelUp) + steelOver + mix(hall, vec3(dot(hall, GREY)), 0.45) * 1.4 * steelUp);
}
`;

// This place, the direction of the surface and that of the look at it, turned into the coordinates of the platforms.
const PLACE = `
      vec3 rel = vFar + (cameraPosition - uRoom);
      vec3 p = vec3(dot(rel.xz, uAlong), rel.y, dot(rel.xz, vec2(-uAlong.y, uAlong.x)));
      vec3 w = vec3(dot(wn.xz, uAlong), wn.y, dot(wn.xz, vec2(-uAlong.y, uAlong.x)));
      vec3 e = vec3(dot(dir.xz, uAlong), dir.y, dot(dir.xz, vec2(-uAlong.y, uAlong.x)));`;

const ROOM = {
  surfaces: ['tile', 'bumps', 'steel', 'panel', 'louver', 'glass', 'paint', 'stone', 'screen'],
  // The usual surface mirrors rows of lamps that are not here.
  color: `float polish = gloss; gloss = 0.0;
      int kind = int(vInfo.x + 0.5) % 128;
      {
        vec2 dots = fwidth(vM); // how much of the surface one dot of the screen shows
        float wide = max(dots.x, dots.y);
        // Brushed steel: its fine lines only show from near.
        if (kind == 14) diffuseColor.rgb = lin(vPaint.rgb) * (0.94 + 0.12 * mix(0.5, texture2D(uNoise, vec2(vM.x * 0.4, vM.y * 7.0)).r, 1.0 - smoothstep(0.002, 0.012, wide)));
        if (kind == 1) {
          // Granite is made of pale and dark grains. Here every tile is as bright as the next one, and the joints between the pale ones are thin.
          float pale = smoothstep(0.08, 0.25, diffuseColor.g), near = 1.0 - smoothstep(0.0015, 0.012, wide), tone = mix(hash(vec3(floor(vM / 0.6), 1.0)), 0.5, smoothstep(0.18, 0.72, wide));
          diffuseColor.rgb *= (1.0 - (tone - 0.5) * 0.14) * (1.0 + pale * 0.45 * clamp(1.0 - polish * 2.0, 0.0, 1.0));
          vec4 a = texture2D(uNoise, vM * 3.1), b = texture2D(uNoise, vM.yx * 5.3 + 0.41);
          diffuseColor.rgb *= 1.0 + pale * near * ((a.r - 0.5) * 0.55 + (b.r - 0.5) * 0.45);
          // The joints between black tiles are paler than the stone.
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.117, 0.11), (1.0 - pale) * clamp(1.0 - polish * 2.0, 0.0, 1.0));
        }
        // Slats far away are smaller than a dot: there they all take the same colour, or they would flicker.
        if (vInfo.w > 200.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.076, 0.066, 0.056), smoothstep(9.0, 26.0, length(vFar)));
        else if (vInfo.w > 50.0) {
          // A joint between two panels, see kit.js: the thinner it is on the screen, the more it looks like the panel.
          float way = step(145.0, vInfo.w), share = (vInfo.w - 100.0 - 50.0 * way) / 20.0;
          diffuseColor.rgb *= mix(1.0, share, smoothstep(0.1, 1.0, 0.011 / mix(dots.x, dots.y, way)));
        }
      }`,
  light: `{${PLACE}
      glow = diffuseColor.rgb * (vPaint.a * 2.4 + WARM * roomLight(p, w) * lit / 0.84);
      if (kind == 15 && w.y < -0.4 && vPaint.a < 0.02) {
        // The smooth ceilings and the undersides of the slats have a satin shine: who looks along them sees the pale floor in them.
        float skim = 1.0 - max(dot(-e, w), 0.0);
        if (skim > 0.5) {
          vec3 r = reflect(e, w);
          vec2 q = p.xz + r.xz * min((p.y - (p.y > UPPER - 0.4 ? UPPER : LOWER)) / max(-r.y, 0.05), 12.0);
          glow += WARM * floorAt(vec3(q.x, 0.0, q.y), vec2(1.0, 0.0), vec2(1.2, 0.8)) * 0.24 * pow(skim, 4.0) * smoothstep(0.012, 0.06, diffuseColor.g);
        }
      }
      if (polish > 0.001 && vPaint.a < 0.02) {
        float dark = 1.0 - smoothstep(0.08, 0.25, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), base = 0.045, share = 1.0, most = 0.42; // what is not polished never becomes a mirror
        vec2 rough = vec2(0.05);
        vec3 tint = vec3(1.0);
        if (kind == 1 || (kind == 9 && w.y > 0.5 && min(abs(p.y - LOWER), abs(p.y - UPPER)) < 0.05)) {
          // No tile lies quite like the one beside it. Polished stone blurs a flat look more up and down than to the sides.
          vec2 tile = floor(vM / 0.6);
          w.xz += (vec2(hash(vec3(tile, 2.0)), hash(vec3(tile, 7.0))) - 0.5) * mix(0.003, 0.007, dark);
          rough.x = mix(0.055, 0.035, dark);
          rough.y = rough.x * max(0.35, -e.y);
          base = mix(0.03, 0.045, dark);
          share = clamp(polish * mix(1.3, 2.0, dark), 0.0, 1.0);
          most = mix(0.42, 0.7, dark);
        } else if (abs(w.z) < 0.7) share = 0.0; // thin edges would only glitter
        else if (kind == 9 || kind == 11) {
          rough = vec2(0.006);
          base = 0.05;
          most = 0.8;
          if (p.z < REDWALL + 0.2 && p.x > ${n(REDFROM)}) {
            // The red wall is as glossy as the paint of a car, but each of its panels lies a little differently and none is quite flat.
            vec4 panel = panelAt(p.x, p.y - UPPER);
            vec2 lean = vec2(hash(vec3(panel.xy, 2.0)), hash(vec3(panel.xy, 7.0))) - 0.5;
            w.xy += lean * 0.016 + (panel.zw - 0.5) * vec2(0.010, 0.014) + 0.0022 * sin(p.yx * vec2(5.1, 4.3) + lean * 40.0);
            rough = vec2(0.004 + 0.00006 * length(vFar) / max(dot(-e, w), 0.06)); // far away the waves are smaller than a dot of the screen
          } else if (kind == 11) { rough = vec2(0.14); base = 0.03; most = 0.2; LAMP = SHINE; }
        } else if (kind == 5) { rough = vec2(0.085); base = 0.55; tint = diffuseColor.rgb * 1.3; most = 1.0; LAMP = SHINE; }
        else share = 0.0;
        w = normalize(w);
        float fres = min(base + (1.0 - base) * pow(1.0 - max(dot(-e, w), 0.0), 5.0), most) * share;
        if (share > 0.0) {
          seenFrom = p + w * 0.002;
          roomRay = reflect(e, w);
          roomRough = rough;
          seenShare = tint * fres;
          glow *= 1.0 - fres * (kind == 5 ? 0.0 : 1.0);
        }
      }
      // The only place that asks, see seenFrom. No lamp is brighter in a mirror.
      if (dot(roomRay, roomRay) > 0.5) glow += min(roomSeen(seenFrom, roomRay, roomRough) * seenShare, SHINE);
    }`,
};

// The hall, see hallmirror.js
const HALL = {
  surfaces: ['tile', 'steel', 'panel', 'glass', 'paint', 'stone', 'gold'],
  color: ROOM.color,
  light: `{${PLACE}
      glow = hallLook(diffuseColor.rgb, vPaint.a, lit, kind, polish, vM, p, w, e);
      if (dot(hallRay, hallRay) > 0.5) glow += min(hallSeen(seenFrom, hallRay, hallRough) * seenShare, SHINE);
    }`,
};

// The steel round the escalators and that of the benches. It stands between the platforms and the hall, and shows both.
const SHEETS = {
  surfaces: ['gold'],
  color: ROOM.color,
  light: `{${PLACE}
      vec3 room = vec3(0.0), hall = vec3(0.0);
      steelRays(vInfo.w, vM, p, w, e);
      if (dot(roomRay, roomRay) > 0.5) room = roomSeen(seenFrom, roomRay, roomRough);
      if (dot(hallRay, hallRay) > 0.5) hall = hallSeen(seenFrom, hallRay, hallRough);
      glow = steelLook(diffuseColor.rgb, vInfo.w, p, w, e, roomLight(p, w), room, hall);
    }`,
};

// The glass of the platform doors: dark, with the room in it. From a train one looks through its other side.
const PANE = {
  surfaces: ['glass'],
  color: 'float polish = gloss; gloss = 0.0; diffuseColor.a = gl_FrontFacing ? 0.4 : 0.12;',
  light: `{${PLACE}
      glow = diffuseColor.rgb * 0.5;
      if (gl_FrontFacing) {
        float fres = 0.05 + 0.7 * pow(1.0 - max(dot(-e, w), 0.0), 5.0);
        diffuseColor.a = 1.0 - 0.45 * (1.0 - fres);
        LAMP = SHINE;
        glow += roomSeen(p + w * 0.002, reflect(e, w), vec2(0.006)) * fres / diffuseColor.a;
      }
    }`,
};

// st: the station, up: how much higher its lower rails are than its middle, map: the picture with the boards, over: the places of two of them
// in it. moving: how the leaves of the doors move, for their glass alone.
function surface(key, { surfaces, color, light }, { st, up, map, over }, options, moving = {}) {
  return richMaterial(key, {
    ...moving, surfaces, options, top: light.includes('hallSeen(') ? TOP + HALL_MIRROR : TOP, color, light,
    uniforms: {
      uRoom: { value: new THREE.Vector3(st.x, st.y + up, st.z) }, uAlong: { value: new THREE.Vector2(st.tx, st.tz) }, uBoards: { value: map },
      uOver: { value: over.map((part) => new THREE.Vector4(...part.slice(0, 4))) },
    },
  });
}
// In the order of `parts` in room.js
export const roomSurface = (place) => [surface('bintang-hall', HALL, place, {}), surface('bintang', ROOM, place, {}), surface('bintang-steel', SHEETS, place, {})];
export const paneSurface = (place, moving) => surface('bintang-pane', PANE, place, { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }, moving);
