// The surfaces of the platforms of the MRT station Bukit Bintang on strong devices. The black polished stone, the glass, the steel and the
// red panels there mirror the room: the program works out what a mirrored ray meets in a simple picture of the platforms (the doors
// with their columns, screens and signs, the red wall with its pattern, the lines of light, the lamps, the high middle with its beams).
// What lies above the floor of the ticket hall mirrors the hall, see hallmirror.js.
// The light is worked out too: bright under the lines and lamps, dim in the corners. Weak devices use the usual surface of rooms.

import * as THREE from 'three';
import { richMaterial } from '../../world/materials.js';
import { HALL_FLOOR, HALL_MIRROR } from './hallmirror.js';
import { COLUMN, DOOR, GLASS, HIGH, LAMPS, LINES, LOW, REDFROM, SLOTS, SMOOTH, TONE } from './kit.js';
import { BLACK, COLUMNS, DOORS, EDGE, FLOORS, OPENINGS, PLATFORM, RED, SHAFT } from './plan.js';
import { PATTERN } from './redwall.js';
import { ENDLAMP, SEEN as LANES } from './under.js';

const n = (x) => x.toFixed(4), COUNT = COLUMNS.platform.length, WIDES = COUNT + 1;
// A colour in the dim light under a ceiling, and where on a platform the ceiling is smooth
const dim = (hex, light) => `vec3(${[16, 8, 0].map((k) => n((((hex >> k) & 255) / 255) ** 2.2 * light)).join(', ')})`;
const smooth = (level) => SMOOTH[level].map(([a, c]) => `(q.x > ${n(a)} && q.x < ${n(c)})`).join(' || ');
const beam = (HIGH.beams[1][0] + HIGH.beams[1][1]) / 2, line = HIGH.beams.map(([, c]) => c - 1.2);

const TOP = /* glsl */ `
uniform vec3 uRoom; uniform vec2 uAlong; // the middle of the platforms on the lower rails, and the way they run
uniform sampler2D uBoards; uniform vec4 uWide[${WIDES * 2}], uTall[${COUNT * 2}], uOver[2]; // the pictures between the doors, on the columns and over the doors
const float DOORS = ${n(GLASS)}, REDWALL = ${n(RED)}, LOWER = ${n(FLOORS.lower)}, UPPER = ${n(FLOORS.upper)}, HIGH = ${n(SHAFT.high)}, TALL = ${n(SHAFT.u1)};
const float EVERY = ${n(COLUMNS.every)}, GRID = ${n(DOORS)}, HALF = ${n(COLUMN.half)}, DEEP = ${n(COLUMN.deep)};
const vec3 WARM = vec3(1.0, 0.975, 0.93), SHINE = WARM * 2.6;

// How much of a stripe is mirrored, so wide to both sides of its middle, by a surface that blurs what it shows.
float stripe(float off, float wide, float blur) { return smoothstep(-blur, blur, off + wide) - smoothstep(-blur, blur, off - wide); }

vec3 boardAt(vec4 part, vec2 q, float blur) {
  vec2 uv = vec2(mix(part.x, part.z, q.x), 1.0 - mix(part.w, part.y, q.y));
  return textureLod(uBoards, uv, log2(max(1.0, blur * 180.0))).rgb * 1.2;
}

vec3 redAt(float u, float up, float blur) {
  float k = (up - ${n(PATTERN.low)}) / ${n(PATTERN.row)}, j = (${n(PATTERN.from - (PATTERN.slant / PATTERN.row) * PATTERN.low)} - ${n(PATTERN.slant)} * k - u) / ${n(PATTERN.cell)};
  float c = mod(floor(j) + 3.0 * floor(k), 8.0);
  vec3 one = abs(c - 3.5) < 0.6 ? vec3(0.012, 0.004, 0.004) : c > 6.5 || abs(c - 2.0) < 0.1 ? vec3(0.30, 0.040, 0.032) : vec3(0.23, 0.026, 0.021);
  return mix(vec3(0.42, 0.415, 0.40), mix(one, vec3(0.20, 0.024, 0.019), smoothstep(0.15, 0.7, blur)), smoothstep(-blur, blur + 0.004, u - ${n(REDFROM)}));
}

// The wall with the doors behind the columns: h metres above the platform.
vec3 doorsAt(float u, float h, int level, float blur) {
  float soft = blur + 0.004;
  vec3 c;
  if (h > ${n(DOOR.high)} - soft) {
    float x = (fract(u / GRID) - 0.5) * GRID, on = stripe(x - 0.0775, 0.9625, soft) * stripe(h - 2.51, 0.18, soft);
    c = vec3(0.33, 0.325, 0.31) * (0.8 + 0.7 * exp(-pow((h - 2.92) / 0.14, 2.0)));
    if (on > 0.01) c = mix(c, boardAt(uOver[level], clamp(vec2((1.04 - x) / 1.925, (h - 2.33) / 0.36), 0.02, 0.98), blur), on);
    c *= smoothstep(-soft, soft, h - ${n(DOOR.high)});
    if (h > ${n(DOOR.high)} + soft) return c;
  } else c = vec3(0.0);
  float m = floor(u / EVERY), x = u - (m + 0.5) * EVERY, on = stripe(x, 1.69, soft) * stripe(h - 1.155, 1.035, soft);
  c += vec3(0.010);
  if (on > 0.01 && abs(m + 0.5) < ${n(WIDES / 2)}) {
    vec4 part = uWide[level * ${WIDES} + int(m) + ${WIDES / 2}];
    if (part.z > 0.0) c = mix(c, boardAt(part, clamp(vec2(0.5 - x / 3.38, (h - 0.12) / 2.07), 0.01, 0.99), blur), on);
  }
  return c;
}

vec3 columnAt(float x, float h, int i, int level, float blur) {
  float soft = blur + 0.004, on = stripe(x, 0.585, soft) * stripe(h - 1.2, 0.99, soft);
  vec3 c = vec3(0.46, 0.455, 0.44) * smoothstep(-soft, soft, h - 0.2) * (1.0 - stripe(h - 2.22, 0.03, soft));
  if (on > 0.01) {
    vec4 part = uTall[level * ${COUNT} + i];
    vec3 screen = part.z > 0.0 ? boardAt(part, clamp(vec2(0.5 - x / 0.97, (h - 0.31) / 1.69), 0.01, 0.99), blur) * stripe(x, 0.485, soft) * stripe(h - 1.155, 0.845, soft) : vec3(0.012);
    c = mix(c, screen, on);
  }
  return c;
}

// The planes that a ray can meet: 1 the red wall, 2 the doors with the columns before them, 3 an end wall, 4 the floor, 5 the low ceiling along the
// doors, 6 the ceiling, 7 a slanted ceiling over the escalators, 8 the wall over the doors in the high middle, 9 the high ceiling there with its opening.
// How steeply the ray r meets each of them:
float steep(int what, vec3 r) {
  if (what == 3) return abs(r.x);
  if (what == 7) return (abs(r.y) + 0.622 * abs(r.x)) * 0.85;
  return what == 1 || what == 2 || what == 8 ? abs(r.z) : abs(r.y);
}

// What it shows t metres from the place p. rough: how much the surface blurs it.
vec3 met(int what, vec3 p, vec3 r, float t, float rough, int level) {
  float F = level == 1 ? UPPER : LOWER;
  vec3 q = p + r * t;
  float h = q.y - F, d = DOORS - q.z, blur = rough * t, soft = blur + 0.004;
  if (what == 0) return vec3(0.0);
  if (what == 1) return redAt(q.x, q.y - UPPER, blur) * smoothstep(0.21 - blur, 0.23 + blur, h);
  if (what == 2) {
    // The columns stand in front of the doors, one every 11.3 m. go: the way of the ray along the platform, always forward.
    float from = max(0.0, (DOORS - DEEP - p.z) / r.z), s = r.x < 0.0 ? -1.0 : 1.0;
    float go = (p.x + r.x * from) * s, end = q.x * s, m = ceil((go - HALF - soft) / EVERY) * EVERY;
    float on = abs(m) < ${n((COUNT / 2) * COLUMNS.every)} ? smoothstep(-soft, soft, end - m + HALF) * smoothstep(-soft, soft, m + HALF - go) : 0.0;
    vec3 back = on < 0.99 ? doorsAt(q.x, h, level, blur) : vec3(0.0);
    if (on < 0.01) return back;
    vec3 front;
    if (go > m - HALF) front = columnAt((go - m) * s, p.y + r.y * from - F, int(floor(m / EVERY + 0.5) * s) + ${(COUNT - 1) / 2}, level, rough * from);
    else {
      t = (m - HALF - p.x * s) / max(abs(r.x), 1e-4);
      h = p.y + r.y * t - F;
      d = DOORS - p.z - r.z * t;
      soft = rough * t + 0.004;
      front = mix(vec3(0.40, 0.395, 0.38), vec3(0.36, 0.018, 0.014), stripe(d - 0.62, 0.06, soft)) * smoothstep(-soft, soft, h - 0.2) * (1.0 - stripe(h - 2.22, 0.03, soft));
    }
    return mix(back, front, on);
  }
  if (what == 3) return mix(vec3(0.02), vec3(0.42, 0.415, 0.40) * (1.0 - stripe(h - 2.22, 0.03, soft)), smoothstep(-soft, soft, h - 0.22));
  if (what == 7) return vec3(0.27, 0.265, 0.255);
  // Pale panels, a black gap, dark steel, and white panels above the edge of the floor of platform 1.
  if (what == 8) return vec3(0.36) - 0.355 * stripe(q.y - 5.375, 0.125, soft) - 0.26 * smoothstep(-soft, soft, q.y - 5.65) + 0.30 * smoothstep(-soft, soft, q.y - HIGH);
  if (what == 9) return vec3(0.27, 0.265, 0.255) - 0.11 * stripe(q.x, 5.7, blur * 2.0 + 0.05);
  vec2 way = normalize(r.xz + vec2(1e-5)); // the ray seen from above
  float rise = max(abs(r.y), 0.02), aside = blur * length(vec2(way.y / rise, way.x)) + 0.012; // how far a line along the platform is blurred to its sides
  if (what == 4) {
    float dark = smoothstep(-aside, aside, d - ${n(GLASS - BLACK.lower[3])}) * stripe(q.x - 0.1, ${n((BLACK.lower[1] - BLACK.lower[0]) / 2 + 0.4)}, blur / rise + 0.012);
    return mix(vec3(0.36, 0.35, 0.335), vec3(0.02, 0.02, 0.022), dark);
  }
  if (what == 5) {
    float c = abs(fract(q.x / EVERY + 0.5) - 0.5) * EVERY;
    float light = stripe(d - ${n(LINES.near)}, ${n(LINES.thin)}, aside) * smoothstep(HALF, HALF + 0.06, c) + stripe(d - ${n(LINES.far)}, ${n(LINES.wide)}, aside);
    return ${dim(TONE.panel, 0.5)} + SHINE * light;
  }
  // Slats, or smooth panels with slots, and the round lamps in three rows.
  bool smoothed = level == 0 ? ${smooth(0)} : ${smooth(1)};
  if (d < ${n(LOW.gap)}) return vec3(0.01);
  if (smoothed) {
    float lamp = ${SLOTS.map(([a, c]) => `stripe(d - ${n((a + c) / 2)}, 0.05, aside)`).join(' + ')};
    return ${dim(TONE.smooth, 0.5)} + SHINE * lamp * smoothstep(0.35, 0.3, abs(fract((q.x + d * 0.7) / ${n(LAMPS.every)}) - 0.5) * 1.5);
  }
  float cross1 = 0.07 + blur, along1 = 0.07 + min(blur / rise, 2.4), lamp = 0.0;
  vec2 o = vec2((fract((q.x - ${n(LAMPS.first)}) / ${n(LAMPS.every)} + 0.5) - 0.5) * ${n(LAMPS.every)}, 0.0);
  for (int i = 0; i < ${LAMPS.rows.length}; i++) {
    o.y = -d + ${n(LAMPS.rows[0])} + float(i) * ${n(LAMPS.rows[1] - LAMPS.rows[0])};
    float a = dot(o, way) / along1, b = dot(o, vec2(-way.y, way.x)) / cross1;
    lamp += exp(-a * a - b * b);
  }
  return vec3(0.052, 0.046, 0.040) + WARM * 16.0 * lamp * 0.0049 / (cross1 * along1);
}

// The escalators and the stairs stand between the room and the red wall: from beside one sees their steel, below their low ends down to the
// floor, and beyond those their undersides. rgb: their colour, a: how much of the ray meets them before it is 'best' metres long.
const int MANY_LANES = ${LANES.length};
const vec4 LANE[MANY_LANES] = vec4[](${LANES.map((l) => `vec4(${l.slice(0, 4).map(n).join(', ')})`).join(', ')}); // the foot, + up to the west or - to the east, the floor there, the side towards the doors
const vec4 BELOW[MANY_LANES] = vec4[](${LANES.map((l) => `vec4(${l.slice(4).map(n).join(', ')})`).join(', ')}); // the other side, how dark it is from below, how high it goes, and how high the closed space below it is
vec4 lanesSeen(vec3 p, vec3 r, float rough, float best, float F) {
  vec4 all = vec4(0.0);
  for (int i = 0; i < MANY_LANES; i++) {
    vec4 l = LANE[i], m = BELOW[i];
    float k = 0.57735 * l.y, above = l.z - 1.0 + (p.x - l.x) * k - p.y, t = (l.w - p.z) / r.z;
    if (r.z < -1e-4 && t > 0.0 && t < best) {
      vec3 q = p + r * t;
      float up = l.z + (q.x - l.x) * k, low = up - 1.0 < F + m.w ? F : up - 1.0, blur = rough * t + 0.01;
      if (up > l.z && up < m.z && up + 0.17 > F) all = mix(all, vec4(0.135, 0.126, 0.113, 1.0), smoothstep(-blur, blur, up + 0.17 - q.y) * smoothstep(-blur, blur, q.y - low + 0.02));
    }
    t = above / (r.y - r.x * k);
    if (above > 0.0 && t > 0.0 && t < best) {
      vec3 q = p + r * t;
      float blur = rough * t + 0.01;
      if (q.y > F + m.w - 0.1 && q.y < m.z - 1.0) all = mix(all, vec4(mix(vec3(0.17, 0.158, 0.14), vec3(0.011), m.y), 1.0), smoothstep(-blur, blur, q.z - m.x) * smoothstep(-blur, blur, l.w - q.z));
    }
  }
  return all;
}

// What a ray meets that leaves the place p (along, up, across) in the direction r. The two nearest planes count: where they meet, one fades into
// the other as far as the surface blurs them.
vec3 roomSeen(vec3 p, vec3 r, float rough) {
  int level = p.y > UPPER - 0.4 ? 1 : 0, what = 0, next = 0;
  float F = level == 1 ? UPPER : LOWER, best = 90.0, second = 90.0, t;
  #define HIT(T, N) if (T > 0.0 && T < second) { if (T < best) { second = best; next = what; best = T; what = N; } else { second = T; next = N; } }
  bool under = p.y < F + 3.4, middle = level == 0 && abs(p.x) < TALL + 6.0;
  if (r.z < -1e-4) { t = (REDWALL - p.z) / r.z; HIT(t, 1) }
  if (r.z > 1e-4) {
    t = (DOORS - p.z) / r.z;
    HIT(t, 2)
    if (middle) {
      t = (${n(GLASS - HIGH.wall)} - p.z) / r.z;
      if (abs(p.x + r.x * t) < TALL && p.y + r.y * t > LOWER + 3.07) HIT(t, 8)
    }
  }
  if (abs(r.x) > 1e-4) { t = ((r.x > 0.0 ? ${n(PLATFORM.u1)} : ${n(PLATFORM.u0)}) - p.x) / r.x; HIT(t, 3) }
  if (r.y < -1e-4) { t = (F - p.y) / r.y; HIT(t, 4) }
  float beam = 0.0;
  if (r.y > 1e-4) {
    if (under) {
      t = (F + ${n(LOW.high)} - p.y) / r.y;
      vec3 q = p + r * t;
      float d = DOORS - q.z;
      if (d < (level == 0 && abs(q.x) < TALL ? ${n(LOW.tall)} : ${n(LOW.to)})) { HIT(t, 5) }
      else {
        t = (F + 3.4 - p.y) / r.y;
        if (level == 1 || abs(p.x + r.x * t) > TALL) HIT(t, 6)
      }
    }
    if (middle) {
      // The high middle of the lower platform: slanted ceilings over the escalators, a flat one with the opening, and two beams across.
      t = (4.45 + (TALL - p.x * sign(r.x)) * 0.622 - p.y) / (r.y + 0.622 * abs(r.x));
      vec3 q = p + r * t;
      if (q.y > 4.44 && q.y < HIGH && q.z < ${n(EDGE)} && (r.x > 0.0 || q.z > ${n(OPENINGS.upper[1][2][1])})) HIT(t, 7)
      t = (HIGH - p.y) / r.y;
      if (abs(p.x + r.x * t) < TALL) HIT(t, 9)
      t = (${n(HIGH.beam[0])} - p.y) / r.y;
      float u = p.x + r.x * t, blur = rough * t * length(vec2(normalize(r.xz + vec2(1e-5)).x / max(r.y, 0.02), 1.0)) + 0.01;
      if (t > 0.0 && t < best) beam = stripe(abs(u) - ${n(beam)}, 1.075, blur);
      if (beam > 0.99) return vec3(0.27, 0.27, 0.265) + SHINE * stripe(u - (u < 0.0 ? ${n(line[0])} : ${n(line[1])}), 0.05, blur);
    }
  }
  #undef HIT
  vec4 lanes = lanesSeen(p, r, rough, best, F);
  vec3 c = vec3(0.0);
  if (lanes.a < 0.99) {
    c = met(what, p, r, best, rough, level);
    float apart = (second - best) / (1.5 * rough * best * (1.0 / max(steep(what, r), 0.03) + 1.0 / max(steep(next, r), 0.03)) + 0.002);
    if (next > 0 && apart < 1.0) c = mix(met(next, p, r, second, rough, level), c, 0.5 + 0.5 * apart);
  }
  return mix(mix(c, vec3(0.27, 0.27, 0.265), beam), lanes.rgb / max(lanes.a, 0.001), lanes.a);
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
    float rows = ${LAMPS.rows.map((d) => `1.0 / (1.0 + pow((d - ${n(d)}) / 2.0, 2.0))`).join(' + ')};
    e = 0.36 + 0.46 * line * sqrt(line) + mix(0.29 * rows * (1.0 + 0.2 * pool), 0.30, tall);
    if (h < 0.3) e *= 1.0 - 0.34 * exp(-max(${n(GLASS - RED)} - d, 0.0) / 0.4) - 0.22 * exp(-max(d, 0.0) / 0.22);
  } else if (w.y < -0.5) {
    // Ceilings get what the floor gives back: little over the black stone.
    e = h < 3.3 && d < 2.6 ? 0.60 : mix(0.52, 0.44, smoothstep(28.0, 22.0, abs(p.x)));
    if (h > 3.6) e = 0.62;
  } else if (w.z > 0.5) {
    // The red wall: a pool of light below every lamp.
    float y = 3.4 - h, m = 1.0 - tall;
    e = 0.55 + m * 0.40 * exp(-pow((y - 1.6) / 1.5, 2.0)) * (0.75 + 0.45 * pool);
    if (h < 3.6) e *= 1.0 - 0.3 * exp(-h / 0.3) * m;
  } else {
    e = h < 3.3 ? 0.70 + 0.10 * smoothstep(0.0, 2.6, h) : 0.74;
    if (h < 0.6) e *= 1.0 - 0.2 * exp(-h / 0.25);
  }
  return e;
}

// The sheets of brushed steel round the escalators, see under.js: nearly all of their light comes from the room. No sheet lies quite like the
// one beside it, and none is quite flat. They blur everything, only the lines of light stay sharp.
vec3 steelLook(vec3 c, float sheet, vec2 at, vec3 p, vec3 w, vec3 e) {
  vec3 lie = vec3(hash(vec3(sheet, 3.0, 1.0)), hash(vec3(sheet, 8.0, 2.0)), hash(vec3(sheet, 5.0, 7.0))) - 0.5, wave = texture2D(uNoise, at * 0.045 + sheet * 0.13).rgb - 0.5;
  vec3 r = reflect(e, normalize(w + lie * 0.012 + wave * 0.02));
  p += w * 0.002;
  // The walls at the ends of the closed spaces look into the dark between the escalators. In one of them is a long lamp.
  float ends = abs(w.x) > 0.7 && abs(w.y) < 0.2 ? 0.4 : 1.0, lamp = length(max(abs(p - vec3(${[ENDLAMP.u, FLOORS.lower + ENDLAMP.h, ENDLAMP.v].map(n).join(', ')})) - vec3(0.0, 0.0, ${n(ENDLAMP.half)}), 0.0));
  return c * WARM * ((roomLight(p, w) * 0.08 + (roomSeen(p, r, 0.12) + linesSeen(p, r, 0.006) * 1.1) * (0.9 + 0.5 * pow(1.0 - max(dot(-e, w), 0.0), 5.0))) * ends + 0.75 * exp(-lamp * 2.6));
}
`;

// This place, the direction of the surface and that of the look at it, turned into the coordinates of the platforms.
const PLACE = `
      vec3 rel = vFar + (cameraPosition - uRoom);
      vec3 p = vec3(dot(rel.xz, uAlong), rel.y, dot(rel.xz, vec2(-uAlong.y, uAlong.x)));
      vec3 w = vec3(dot(wn.xz, uAlong), wn.y, dot(wn.xz, vec2(-uAlong.y, uAlong.x)));
      vec3 e = vec3(dot(dir.xz, uAlong), dir.y, dot(dir.xz, vec2(-uAlong.y, uAlong.x)));`;

const ROOM = {
  // The usual surface mirrors rows of lamps that are not here.
  color: `float polish = gloss; gloss = 0.0;
      int kind = int(vInfo.x + 0.5) % 128;
      {
        vec2 dots = fwidth(vM); // how much of the surface one dot of the screen shows
        float wide = max(dots.x, dots.y);
        // Brushed steel: its fine lines only show from near.
        if (kind == 14) diffuseColor.rgb = lin(vPaint.rgb) * (0.94 + 0.12 * mix(0.5, texture2D(uNoise, vec2(vM.x * 0.4, vM.y * 7.0)).r, 1.0 - smoothstep(0.002, 0.012, wide)));
        if (kind == 1) {
          // Granite is made of pale and dark grains.
          float pale = smoothstep(0.02, 0.2, diffuseColor.g), near = 1.0 - smoothstep(0.0015, 0.012, wide);
          vec4 a = texture2D(uNoise, vM * 3.1), b = texture2D(uNoise, vM.yx * 5.3 + 0.41);
          diffuseColor.rgb *= 1.0 + pale * near * ((a.r - 0.5) * 0.55 + (b.r - 0.5) * 0.45);
          // The joints between black tiles are paler than the stone.
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.083, 0.078), (1.0 - pale) * clamp(1.0 - polish * 2.0, 0.0, 1.0));
        }
        // Slats far away are smaller than a dot: there they all take the same colour, or they would flicker.
        if (vInfo.w > 200.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.062, 0.054, 0.047), smoothstep(9.0, 26.0, length(vFar)));
        else if (vInfo.w > 50.0) {
          // A joint between two panels, see kit.js: the thinner it is on the screen, the more it looks like the panel.
          float way = step(145.0, vInfo.w), share = (vInfo.w - 100.0 - 50.0 * way) / 20.0;
          diffuseColor.rgb *= mix(1.0, share, smoothstep(0.1, 1.0, 0.011 / mix(dots.x, dots.y, way)));
        }
      }`,
  light: `{${PLACE}
      if (p.y > ${n(HALL_FLOOR)}) glow = hallLook(diffuseColor.rgb, vPaint.a, lit, kind, polish, vM, p, w, e);
      else if (kind == 14) glow = steelLook(diffuseColor.rgb, vInfo.w, vM, p, w, e);
      else glow = diffuseColor.rgb * (vPaint.a * 2.4 + WARM * roomLight(p, w) * lit / 0.84);
      if (polish > 0.001 && vPaint.a < 0.02 && kind != 14 && p.y < ${n(HALL_FLOOR)}) {
        float dark = 1.0 - smoothstep(0.015, 0.10, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), rough = 0.05, base = 0.045, share = 1.0;
        vec3 tint = vec3(1.0);
        if (kind == 1) {
          // No tile lies quite like the one beside it.
          vec2 tile = floor(vM / 0.6);
          w.xz += (vec2(hash(vec3(tile, 2.0)), hash(vec3(tile, 7.0))) - 0.5) * mix(0.003, 0.004, dark);
          rough = mix(0.055, 0.045, dark);
          base = mix(0.03, 0.07, dark);
          share = polish * mix(1.3, 2.0, dark);
        } else if (kind == 9) { rough = 0.006; base = 0.075; }
        else if (kind == 5) { rough = 0.085; base = 0.55; tint = diffuseColor.rgb * 1.3; }
        else if (kind == 11) {
          vec4 wave = texture2D(uNoise, vM * 0.11);
          w += (wave.rgb - 0.5) * 0.007;
          rough = 0.065;
          share = 0.8;
        } else share = 0.0;
        w = normalize(w);
        vec3 r = reflect(e, w);
        float fres = base + (1.0 - base) * pow(1.0 - max(dot(-e, w), 0.0), 5.0);
        if (rough > 0.03 && kind != 5) fres = min(fres, 0.42); // what is not polished never becomes a mirror
        if (share > 0.0) glow += roomSeen(p + w * 0.002, r, rough) * tint * fres * share * (1.0 - rough * 3.0);
      }
    }`,
};

// The glass of the platform doors: dark, with the room in it. From a train one looks through its other side.
const PANE = {
  color: 'float polish = gloss; gloss = 0.0; diffuseColor.a = gl_FrontFacing ? 0.4 : 0.12;',
  light: `{${PLACE}
      glow = diffuseColor.rgb * 0.5;
      if (gl_FrontFacing) {
        float fres = 0.05 + 0.7 * pow(1.0 - max(dot(-e, w), 0.0), 5.0);
        diffuseColor.a = 1.0 - 0.45 * (1.0 - fres);
        glow += roomSeen(p + w * 0.002, reflect(e, w), 0.006) * fres / diffuseColor.a;
      }
    }`,
};

// st: the station, up: how much higher its lower rails are than its middle, map: the picture with the boards, over, wide, tall: their places
// in it. moving: how the leaves of the doors move, for their glass alone.
function surface(key, { color, light }, { st, up, map, wide, tall, over }, options, moving = {}) {
  const list = (parts, long) => Array.from({ length: long }, (_, i) => new THREE.Vector4(...(parts[i] ?? [0, 0, 0, 0]).slice(0, 4)));
  return richMaterial(key, {
    ...moving, options, top: TOP + HALL_MIRROR, color, light,
    uniforms: {
      uRoom: { value: new THREE.Vector3(st.x, st.y + up, st.z) }, uAlong: { value: new THREE.Vector2(st.tx, st.tz) }, uBoards: { value: map },
      uWide: { value: list(wide, WIDES * 2) }, uTall: { value: list(tall, COUNT * 2) }, uOver: { value: list(over, 2) },
    },
  });
}
export const roomSurface = (place) => surface('bintang', ROOM, place, {});
export const paneSurface = (place, moving) => surface('bintang-pane', PANE, place, { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }, moving);
