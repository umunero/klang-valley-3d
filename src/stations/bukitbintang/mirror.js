// The surface of everything in the rooms of the MRT station Bukit Bintang on strong devices. Its black polished stone, glass, steel and
// red panels mirror the room: the program works out what a mirrored ray meets in a simple picture of the platforms (the doors with
// their columns, screens and signs, the red wall with its pattern, the lines of light, the lamps, the high middle with its beams).
// The light is worked out too: bright under the lines and lamps, dim in the corners. Weak devices use the usual surface of rooms.

import * as THREE from 'three';
import { richMaterial } from '../../world/materials.js';
import { BLACK, COLUMNS, FLOORS, PLATFORM, RED, SHAFT } from './plan.js';
import { PATTERN } from './redwall.js';

const n = (x) => x.toFixed(4);

export const LAMPS = { every: 5.55, first: 2.775, rows: [3.6, 7] }; // the round lamps between the slats: along the platform, and metres from the doors
export const LINES = { near: 0.35, far: 1.475 }; // the two lines of light along the doors

const TOP = /* glsl */ `
uniform vec3 uRoom; uniform vec2 uAlong; // the middle of the platforms and the way they run
uniform sampler2D uBoards; uniform vec4 uWide[16], uTall[14], uOver[2]; // the pictures on the doors, on the columns and over the doors
const float DOORS = ${n(PLATFORM.doors)}, REDWALL = ${n(RED)}, LOWER = ${n(FLOORS.lower)}, UPPER = ${n(FLOORS.upper)}, HIGH = ${n(SHAFT.high)};
const float EVERY = ${n(COLUMNS.every)}, GRID = ${n(LAMPS.every)};
const vec3 WARM = vec3(1.0, 0.975, 0.93);

// How much of a stripe is mirrored, so wide to both sides of its middle, by a surface that blurs what it shows.
float stripe(float off, float wide, float blur) { return smoothstep(-blur, blur, off + wide) - smoothstep(-blur, blur, off - wide); }

vec3 boardAt(vec4 part, vec2 q, float blur) {
  vec2 uv = vec2(mix(part.x, part.z, q.x), 1.0 - mix(part.w, part.y, q.y));
  return textureLod(uBoards, uv, log2(max(1.0, blur * 180.0))).rgb * 1.2;
}

vec3 redAt(float u, float up, float blur) {
  if (u < -29.0) return vec3(0.42);
  float k = (up - ${n(PATTERN.low)}) / ${n(PATTERN.row)}, j = (${n(PATTERN.from - (PATTERN.slant / PATTERN.row) * PATTERN.low)} - ${n(PATTERN.slant)} * k - u) / ${n(PATTERN.cell)};
  float c = mod(floor(j) + 3.0 * floor(k), 8.0);
  vec3 one = abs(c - 3.5) < 0.6 ? vec3(0.012, 0.004, 0.004) : c > 6.5 || abs(c - 2.0) < 0.1 ? vec3(0.30, 0.022, 0.016) : vec3(0.23, 0.013, 0.010);
  return mix(one, vec3(0.20, 0.013, 0.010), smoothstep(0.15, 0.7, blur));
}

// The wall with the doors behind the columns: h metres above the platform.
vec3 doorsAt(float u, float h, int level, float blur) {
  float soft = blur + 0.004;
  vec3 c;
  if (h > 2.21 - soft) {
    float x = (fract(u / GRID) - 0.5) * GRID, on = stripe(x - 0.075, 0.945, soft) * stripe(h - 2.51, 0.18, soft);
    c = vec3(0.33, 0.325, 0.31) * (0.8 + 0.7 * exp(-pow((h - 2.92) / 0.14, 2.0)));
    if (on > 0.01) c = mix(c, boardAt(uOver[level], clamp(vec2((1.02 - x) / 1.89, (h - 2.33) / 0.36), 0.02, 0.98), blur), on);
    c *= smoothstep(-soft, soft, h - 2.21);
    if (h > 2.21 + soft) return c;
  } else c = vec3(0.0);
  float m = floor(u / EVERY), x = u - (m + 0.5) * EVERY, on = stripe(x, 1.66, soft) * stripe(h - 1.155, 1.035, soft);
  c += vec3(0.010);
  if (on > 0.01 && abs(m + 0.5) < 4.0) {
    vec4 part = uWide[level * 8 + int(m) + 4];
    if (part.z > 0.0) c = mix(c, boardAt(part, clamp(vec2(0.5 - x / 3.32, (h - 0.12) / 2.07), 0.01, 0.99), blur), on);
  }
  return c;
}

vec3 columnAt(float x, float h, int i, int level, float blur) {
  float soft = blur + 0.004, on = stripe(x, 0.575, soft) * stripe(h - 1.2, 0.99, soft);
  vec3 c = vec3(0.46, 0.455, 0.44) * smoothstep(-soft, soft, h - 0.2) * (1.0 - stripe(h - 2.22, 0.03, soft));
  if (on > 0.01) {
    vec4 part = uTall[level * 7 + i];
    vec3 screen = part.z > 0.0 ? boardAt(part, clamp(vec2(0.5 - x / 0.95, (h - 0.31) / 1.69), 0.01, 0.99), blur) * stripe(x, 0.475, soft) * stripe(h - 1.155, 0.845, soft) : vec3(0.012);
    c = mix(c, screen, on);
  }
  return c;
}

// What a ray meets that leaves the place p (along, up, across) in the direction r. rough: how much the surface blurs it.
vec3 roomSeen(vec3 p, vec3 r, float rough) {
  int level = p.y > UPPER - 0.4 ? 1 : 0;
  float F = level == 1 ? UPPER : LOWER, best = 90.0, t;
  int what = 0;
  if (r.z < -1e-4) { t = (REDWALL - p.z) / r.z; if (t < best) { best = t; what = 1; } }
  if (r.z > 1e-4) { t = (DOORS - p.z) / r.z; if (t < best) { best = t; what = 2; } }
  if (abs(r.x) > 1e-4) { t = ((r.x > 0.0 ? ${n(PLATFORM.u1)} : ${n(PLATFORM.u0)}) - p.x) / r.x; if (t < best) { best = t; what = 3; } }
  if (r.y < -1e-4) { t = (F - p.y) / r.y; if (t > 0.0 && t < best) { best = t; what = 4; } }
  bool under = p.y < F + 3.4;
  if (r.y > 1e-4 && under) {
    t = (F + 3.12 - p.y) / r.y;
    vec3 q = p + r * t;
    float d = DOORS - q.z;
    bool tall = level == 0 && abs(q.x) < ${n(SHAFT.u1)};
    if (t > 0.0 && d < (tall ? 1.9 : 2.4)) { if (t < best) { best = t; what = 5; } }
    else {
      t = (F + 3.4 - p.y) / r.y;
      q = p + r * t;
      if (level == 0 && abs(q.x) < ${n(SHAFT.u1)}) under = false;
      else if (t < best) { best = t; what = 6; }
    }
  }
  vec2 way = normalize(r.xz + vec2(1e-5)); // the ray seen from above
  float rise = max(abs(r.y), 0.02);
  if (!under && what != 4) {
    // The high middle of the lower platform: beams, the wall over the doors, slanted ceilings, and the opening.
    if (r.y > 1e-4 && p.y < 5.5) {
      t = (5.5 - p.y) / r.y;
      float u = p.x + r.x * t;
      if (t < best && abs(abs(u) - 4.05) < 1.05) {
        float blur = rough * t * length(vec2(way.x / rise, way.y));
        return vec3(0.27, 0.27, 0.265) + WARM * 2.6 * stripe(u - (u < 0.0 ? -4.2 : 3.9), 0.05, blur + 0.01);
      }
    }
    if (r.z > 1e-4) {
      t = (${n(PLATFORM.doors - 2.1)} - p.z) / r.z;
      float y = p.y + r.y * t;
      if (t > 0.0 && t < best && y > LOWER + 3.07) return y < 5.25 ? vec3(0.36, 0.36, 0.35) : y < 5.5 ? vec3(0.005) : y < 5.65 ? vec3(0.36) : y < HIGH ? vec3(0.10) : vec3(0.40);
    }
    if (r.y > 1e-4) {
      t = r.x > 0.0 ? (4.45 + (17.0 - p.x) * 0.634 - p.y) / (r.y + 0.634 * r.x) : (4.45 + (17.0 + p.x) * 0.634 - p.y) / (r.y - 0.634 * r.x);
      float y = p.y + r.y * t;
      if (t > 0.0 && t < best && y < HIGH) return vec3(0.27, 0.265, 0.255);
      t = (HIGH - p.y) / r.y;
      if (t > 0.0 && t < best) return abs(p.x + r.x * t) < 5.6 ? vec3(0.16) : vec3(0.27, 0.265, 0.255);
    }
  }
  vec3 q = p + r * best;
  float h = q.y - F, d = DOORS - q.z, blur = rough * best;
  if (what == 1) return redAt(q.x, q.y - UPPER, blur) * smoothstep(0.22 - blur - 0.01, 0.22 + blur + 0.01, h);
  if (what == 2) {
    // The columns stand 0.85 m in front of the doors, one every 11.1 m.
    // go: the way of the ray along the platform, always forward.
    float from = max(0.0, (DOORS - 0.855 - p.z) / r.z), s = r.x < 0.0 ? -1.0 : 1.0, soft = blur + 0.004;
    float go = (p.x + r.x * from) * s, end = q.x * s, c = ceil((go - 0.885 - soft) / EVERY), m = c * EVERY;
    float on = abs(c) < 3.5 ? smoothstep(-soft, soft, end - m + 0.885) * smoothstep(-soft, soft, m + 0.885 - go) : 0.0;
    vec3 back = on < 0.99 ? doorsAt(q.x, h, level, blur) : vec3(0.0);
    if (on < 0.01) return back;
    vec3 front;
    if (go > m - 0.885) front = columnAt((go - m) * s, p.y + r.y * from - F, int(c * s) + 3, level, rough * from);
    else {
      t = (m - 0.885 - p.x * s) / max(abs(r.x), 1e-4);
      h = p.y + r.y * t - F;
      d = DOORS - p.z - r.z * t;
      soft = rough * t + 0.004;
      front = mix(vec3(0.40, 0.395, 0.38), vec3(0.36, 0.018, 0.014), stripe(d - 0.61, 0.06, soft)) * smoothstep(-soft, soft, h - 0.2) * (1.0 - stripe(h - 2.22, 0.03, soft));
    }
    return mix(back, front, on);
  }
  if (what == 3) return h < 0.22 || abs(h - 2.22) < 0.03 ? vec3(0.02) : vec3(0.42, 0.415, 0.40);
  if (what == 4) {
    bool dark = d > ${n(PLATFORM.doors - BLACK.lower[3])} && abs(q.x) < ${n(BLACK.lower[1])};
    return dark ? vec3(0.02, 0.02, 0.022) : vec3(0.36, 0.35, 0.335);
  }
  float aside = blur * length(vec2(way.y / rise, way.x)) + 0.012; // how far a line along the platform is blurred to its sides
  if (what == 5) {
    float c = abs(fract(q.x / EVERY + 0.5) - 0.5) * EVERY, line = stripe(d - ${n(LINES.near)}, 0.05, aside) * smoothstep(0.88, 0.95, c) + stripe(d - ${n(LINES.far)}, 0.095, aside);
    return vec3(0.17, 0.168, 0.16) + WARM * 2.6 * line;
  }
  // Slats, or smooth panels with slots, and the round lamps in two rows.
  bool smoothed = level == 0 && (q.x < -31.0 || abs(q.x) < 22.2);
  vec3 c = smoothed ? vec3(0.15, 0.147, 0.14) : vec3(0.052, 0.046, 0.040);
  if (d < 2.53) c = vec3(0.01);
  if (!smoothed) {
    float cross1 = 0.07 + blur, along1 = 0.07 + min(blur / rise, 2.4), lamp = 0.0;
    vec2 o = vec2((fract((q.x - ${n(LAMPS.first)}) / GRID + 0.5) - 0.5) * GRID, 0.0);
    for (int i = 0; i < 2; i++) {
      o.y = -d + (i == 0 ? ${n(LAMPS.rows[0])} : ${n(LAMPS.rows[1])});
      float a = dot(o, way) / along1, b = dot(o, vec2(-way.y, way.x)) / cross1;
      lamp += exp(-a * a - b * b);
    }
    c += WARM * 16.0 * lamp * 0.0049 / (cross1 * along1);
  } else {
    float lamp = stripe(d - 2.95, 0.05, aside) + stripe(d - 4.95, 0.05, aside) + stripe(d - 7.25, 0.05, aside);
    c += WARM * 2.6 * lamp * smoothstep(0.35, 0.3, abs(fract((q.x + d * 0.7) / 4.4) - 0.5) * 1.5);
  }
  return c;
}

// The light that falls on a place: from the lines along the doors, from the lamps, and what the pale surfaces give back.
float roomLight(vec3 p, vec3 w, float mild) {
  int level = p.y > UPPER - 0.4 ? 1 : 0;
  float F = level == 1 ? UPPER : LOWER, h = p.y - F, d = DOORS - p.z;
  float tall = level == 0 ? smoothstep(18.0, 15.0, abs(p.x)) : 0.0, e;
  float pool = cos((p.x - ${n(LAMPS.first)}) * ${n((Math.PI * 2) / LAMPS.every)});
  if (w.y > 0.5) {
    float a = d - 0.95, line = 9.7 / (9.7 + a * a);
    float r1 = 1.0 / (1.0 + pow((d - 3.6) / 2.4, 2.0)), r2 = 1.0 / (1.0 + pow((d - 7.0) / 2.4, 2.0));
    e = 0.36 + 0.46 * line * sqrt(line) + mix(0.34 * (r1 + r2) * (1.0 + 0.3 * pool), 0.30, tall);
    if (h < 0.3) e *= 1.0 - 0.34 * exp(-max(9.95 - d, 0.0) / 0.4) - 0.22 * exp(-max(d, 0.0) / 0.22);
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
  return e * mild;
}
`;

export function mirrorMaterial({ st, up, map, wide, tall, over }) {
  const list = (parts, long) => Array.from({ length: long }, (_, i) => new THREE.Vector4(...(parts[i] ?? [0, 0, 0, 0]).slice(0, 4)));
  return richMaterial('bintang', {
    options: { side: THREE.DoubleSide },
    top: TOP,
    // The usual surface mirrors rows of lamps that are not here.
    color: `float polish = gloss; gloss = 0.0;
      int kind = int(vInfo.x + 0.5) % 128;
      {
        float wide = max(fwidth(vM.x), fwidth(vM.y));
        if (kind == 1) {
          // Granite is made of pale and dark grains.
          float pale = smoothstep(0.02, 0.2, diffuseColor.g), near = 1.0 - smoothstep(0.0015, 0.012, wide);
          vec4 a = texture2D(uNoise, vM * 3.1), b = texture2D(uNoise, vM.yx * 5.3 + 0.41);
          diffuseColor.rgb *= 1.0 + pale * near * ((a.r - 0.5) * 0.55 + (b.r - 0.5) * 0.45);
        }
        // Slats far away are smaller than a dot: there they all take the same colour, or they would flicker.
        if (vInfo.w > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.062, 0.054, 0.047), smoothstep(9.0, 26.0, length(vFar)));
      }`,
    light: `{
      vec3 rel = vFar + (cameraPosition - uRoom);
      vec3 p = vec3(dot(rel.xz, uAlong), rel.y, dot(rel.xz, vec2(-uAlong.y, uAlong.x)));
      vec3 w = vec3(dot(wn.xz, uAlong), wn.y, dot(wn.xz, vec2(-uAlong.y, uAlong.x)));
      vec3 e = vec3(dot(dir.xz, uAlong), dir.y, dot(dir.xz, vec2(-uAlong.y, uAlong.x)));
      glow = diffuseColor.rgb * (vPaint.a * 2.4 + WARM * roomLight(p, w, lit / 0.84));
      if (polish > 0.001 && vPaint.a < 0.02) {
        float dark = 1.0 - smoothstep(0.015, 0.10, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), rough = 0.05, base = 0.045, share = 1.0;
        vec3 tint = vec3(1.0);
        if (kind == 1) {
          // No tile lies quite like the one beside it.
          vec2 tile = floor(vM / 0.6);
          w.xz += (vec2(hash(vec3(tile, 2.0)), hash(vec3(tile, 7.0))) - 0.5) * mix(0.004, 0.011, dark);
          rough = mix(0.055, 0.011, dark);
          base = mix(0.03, 0.075, dark);
          share = polish * mix(1.3, 2.0, dark);
        } else if (kind == 9) { rough = 0.006; base = 0.075; }
        else if (kind == 5) { rough = 0.085; base = 0.55; tint = diffuseColor.rgb * 1.3; }
        else if (kind == 11) {
          vec4 wave = texture2D(uNoise, vM * 0.11);
          w += (wave.rgb - 0.5) * 0.012;
          rough = 0.055;
          share = 0.8;
        } else share = 0.0;
        w = normalize(w);
        vec3 r = reflect(e, w);
        float fres = base + (1.0 - base) * pow(1.0 - max(dot(-e, w), 0.0), 5.0);
        if (rough > 0.03 && kind != 5) fres = min(fres, 0.42); // what is not polished never becomes a mirror
        if (share > 0.0) glow += roomSeen(p + w * 0.002, r, rough) * tint * fres * share * (1.0 - rough * 3.0);
      }
    }`,
    uniforms: {
      uRoom: { value: new THREE.Vector3(st.x, st.y + up, st.z) }, uAlong: { value: new THREE.Vector2(st.tx, st.tz) }, uBoards: { value: map },
      uWide: { value: list(wide, 16) }, uTall: { value: list(tall, 14) }, uOver: { value: list(over, 2) },
    },
  });
}
