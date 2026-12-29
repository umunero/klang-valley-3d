// How buildings look. From a few numbers per wall the graphics card draws windows with real depth
// and rooms behind them, shops behind covered walkways, balconies, air-con units and rain stains.

import * as THREE from 'three';
import { tune } from './shade.js';

const FACADE = /* glsl */ `
varying vec2 vU;
flat varying vec4 vC;
flat varying vec4 vI;
uniform sampler2D uSigns, uShops;
uniform vec3 uSunPower, uSkyPower, uEarthPower;

const float CW[11] = float[11](3.4, 6.0, 3.3, 1.5, 6.0, 3.6, 3.2, 4.0, 8.0, 3.6, 8.0);
const vec4 WINDOW[11] = vec4[11](
  vec4(0.18, 0.82, 0.30, 0.76), vec4(0.08, 0.42, 0.32, 0.78), vec4(0.15, 0.85, 0.30, 0.80), vec4(0.03, 0.97, 0.08, 0.97), vec4(0.06, 0.94, 0.62, 0.84),
  vec4(0.12, 0.88, 0.28, 0.80), vec4(0.30, 0.70, 0.18, 0.84), vec4(0.0), vec4(0.04, 0.96, 0.36, 0.90),
  vec4(0.08, 0.92, 0.04, 0.88), vec4(0.0));
const float LIT[11] = float[11](0.42, 0.32, 0.42, 0.46, 0.08, 0.14, 0.4, 0.0, 0.9, 0.38, 1.0);
const vec3 LAMP = vec3(1.0, 0.68, 0.36);

// Lamps behind windows. Where windows are smaller than a dot of the picture, whole groups of them
// are lit together. So far away towers still sparkle at night and do not turn into a grey block.
// own: whether this window is lit. wide: size of a dot in windows. share: how many are lit.
// calm: how soon they all become alike.
float sparkle(float own, vec2 id, vec2 wide, float seed, float share, float calm) {
  float n = log2(max(max(wide.x, wide.y) * 1.8, 1.0));
  if (n <= 0.0) return own;
  float i = floor(n);
  float a = i < 0.5 ? own : step(hash(vec3(floor(id / exp2(i)), seed + i)), share);
  float b = step(hash(vec3(floor(id / exp2(i + 1.0)), seed + i + 1.0)), share);
  return mix(mix(a, b, n - i), share, min(n * calm, 0.9));
}

vec2 slant;       // how far the view moves sideways and up for every metre into the wall
vec3 toSun;       // the same on the way back out to the sun. z: how directly it shines on the wall
vec3 sunDir;
float toSide;
vec2 tilt;        // panes are never perfectly straight

vec2 some(vec2 v) { return vec2(abs(v.x) < 1e-3 ? 1e-3 : v.x, abs(v.y) < 1e-3 ? 1e-3 : v.y); }

// Daylight on a surface inside an opening. h: metres across, up and in.
// face: 0 back wall, 1 floor, 2 ceiling, 3 side (side is 1 for the left one, -1 for the right one).
vec3 dayIn(vec3 h, int face, vec4 hole, float side) {
  float lit = 0.0;
  if (toSun.z > 0.01) {
    vec2 q = h.xy + toSun.xy * h.z;
    lit = step(hole.x, q.x) * step(q.x, hole.y) * step(hole.z, q.y) * step(q.y, hole.w);
    lit *= face == 1 ? max(sunDir.y, 0.0) : face == 0 ? toSun.z : face == 3 ? max(side * toSide, 0.0) : 0.0;
  }
  float a = (hole.y - hole.x) * (hole.w - hole.z);
  float open = a / (a + 4.0 * h.z * h.z);
  vec3 sky = mix(uEarthPower, uSkyPower, face == 1 ? 0.75 : face == 2 ? 0.08 : 0.42);
  return uSunPower * lit * sunLeft + sky * open * skyLeft;
}

// A room behind the glass. p: where the view enters. r: its walls, floor and ceiling. on: light of its lamps.
vec3 room(vec2 p, vec4 r, float deep, float z0, vec4 hole, vec3 tint, vec3 on, float look, bool office) {
  vec2 s = some(slant);
  vec2 t = (vec2(s.x > 0.0 ? r.y : r.x, s.y > 0.0 ? r.w : r.z) - p) / s;
  float z = min(min(t.x, t.y), deep);
  vec3 h = vec3(p + s * z, z + z0);
  int face = 0;
  float side = 0.0, panel = 0.0;
  vec3 c = tint;
  if (z >= deep) {
    vec2 q = (h.xy - r.xz) / (r.yw - r.xz);
    float d = fract(look * 7.0) * 0.6;
    c = mix(c, office ? vec3(0.12, 0.13, 0.14) : vec3(0.15, 0.09, 0.05), step(d, q.x) * step(q.x, d + 0.24) * step(q.y, 0.76));
    c = mix(c, vec3(0.30, 0.12, 0.08) + fract(look * vec3(3.0, 5.0, 9.0)) * 0.3, step(0.70, q.x) * step(q.x, 0.92) * step(0.46, q.y) * step(q.y, 0.72) * 0.9);
  } else if (t.y < t.x) {
    face = s.y > 0.0 ? 2 : 1;
    c = face == 2 ? vec3(0.62) : office ? vec3(0.13, 0.14, 0.16) : vec3(0.21, 0.16, 0.12);
    if (face == 2) {
      vec2 l = office ? vec2(abs(fract(h.x / 1.8) - 0.5) * 1.8 - 0.3, abs(fract(h.z / 2.4) - 0.5) * 2.4 - 0.6) : vec2(abs(h.x - 0.5 * (r.x + r.y)) - 0.22, abs(h.z - z0 - deep * 0.45) - 0.22);
      panel = step(max(l.x, l.y), 0.0);
    }
  } else {
    face = 3;
    side = s.x > 0.0 ? -1.0 : 1.0;
    c = tint * 0.92;
  }
  vec3 m = h - vec3(0.5 * (r.x + r.y), r.w, z0 + deep * 0.45);
  vec3 light = dayIn(h, face, hole, side) + on * (office ? 0.8 : 0.35 + 1.0 / (1.0 + 0.35 * dot(m, m)));
  return c * light + on * panel * (office ? 3.2 : 7.0);
}

// A box that sticks out of the wall: the stretch of a line that passes through it.
vec2 through(vec2 q, vec2 per, vec4 r, float far) {
  vec2 p = some(per), a = (r.xz - q) / p, b = (r.yw - q) / p;
  vec2 lo = min(a, b), hi = max(a, b);
  return vec2(max(max(lo.x, lo.y), 0.0), min(min(hi.x, hi.y), far));
}

void cooler(vec2 q, vec4 r, float look, inout vec3 col, inout vec3 glow, inout float shine, inout float sun) {
  const float OUT = 0.32;
  if (toSun.z > 0.02) {
    vec2 s = through(q, toSun.xy, r, OUT);
    sun *= 1.0 - smoothstep(0.0, 0.04, s.y - s.x);
  }
  float drip = smoothstep(r.x, r.x + 0.2, q.x) * smoothstep(r.y, r.y - 0.2, q.x) * smoothstep(r.z + 0.02, r.z - 0.06, q.y) * smoothstep(r.z - 1.6, r.z, q.y);
  col *= 1.0 - drip * vec3(0.30, 0.34, 0.42);
  vec2 v = through(q, -slant, r, OUT);
  float cover = smoothstep(0.0, 0.03, v.y - v.x);
  if (cover <= 0.0) return;
  vec2 f = q - slant * v.y, size = r.yw - r.xz, e = f - r.xz;
  vec3 c = vec3(0.56, 0.56, 0.53) * (0.72 + 0.32 * look);
  if (v.y >= OUT - 0.001) {
    float d = length(e - vec2(size.x * 0.37, size.y * 0.5));
    c = mix(c, vec3(0.05) + 0.20 * step(0.45, fract(d * 24.0)), smoothstep(size.y * 0.43, size.y * 0.43 - 0.015, d));
    c *= 1.0 - 0.35 * step(size.x * 0.78, e.x) * step(0.5, fract(e.y * 16.0));
  } else c *= e.y > size.y - 0.02 ? 1.1 : 0.55;
  sun = mix(sun, 1.0, cover);
  col = mix(col, c, cover);
  shine *= 1.0 - cover;
  glow *= 1.0 - cover;
}

// An opening with frame, glass and a room behind it. style of glass: 0 plain, 1 security bars, 2 slats.
void window1(vec2 q, vec4 hole, vec2 w, vec3 skin, vec3 frame, float panes, int bars, float curtain, vec3 cloth, vec4 inner, vec3 tint, vec3 on, float look,
  inout vec3 col, inout vec3 glow, inout float shine, inout float sun) {
  float cover = once(q.x, hole.x, hole.y, w.x) * once(q.y, hole.z, hole.w, w.y);
  if (cover < 0.004) return;
  const float DEEP = 0.17;
  vec2 g = q + slant * DEEP, size = hole.yw - hole.xz, e = g - hole.xz;
  float glass = once(g.x, hole.x, hole.y, w.x) * once(g.y, hole.z, hole.w, w.y);
  int face = g.y < hole.z ? 1 : g.y > hole.w ? 2 : 3;
  vec3 edge = skin * dayIn(vec3(clamp(mix(q, g, 0.5), hole.xz + 0.02, hole.yw - 0.02), DEEP * 0.5), face, hole, slant.x > 0.0 ? -1.0 : 1.0);
  vec2 sq = g + toSun.xy * DEEP;
  float lit = toSun.z > 0.01 ? once(sq.x, hole.x, hole.y, 0.03) * once(sq.y, hole.z, hole.w, 0.03) : 0.0;
  float pw = size.x / panes;
  float fr = 1.0 - once(e.x, 0.05, size.x - 0.05, w.x) * once(e.y, 0.05, size.y - 0.05, w.y);
  fr = max(fr, band(e.x / pw + 0.5, 0.5 - 0.024 / pw, 0.5 + 0.024 / pw, w.x / pw));
  float thin = 0.0;
  if (bars == 1) thin = max(band(e.x / 0.125, 0.0, 0.10, w.x / 0.125), band(e.y / 0.44, 0.0, 0.04, w.y / 0.44));
  if (bars == 2) thin = band(e.y / 0.11, 0.0, 0.14, w.y / 0.11) * 0.7;
  vec3 inside = room(g, inner, 3.6, DEEP, hole, tint, on, look, false);
  if (curtain > 0.0) {
    vec2 k = g + slant * 0.12;
    float cx = (k.x - hole.x) / size.x;
    float drawn = max(step(cx, curtain * 0.5), step(1.0 - curtain * 0.5, cx));
    float fold = 0.72 + 0.28 * sin(k.x * 40.0 + sin(k.x * 9.0) * 2.0);
    inside = mix(inside, cloth * fold * (dayIn(vec3(k, DEEP + 0.12), 0, hole, 0.0) + on * 0.5), drawn);
  }
  float clear = (1.0 - fr) * (1.0 - thin);
  col = mix(col, mix(vec3(0.0), frame * (1.0 - clear), glass), cover);
  glow = mix(glow, mix(edge, inside * clear * 0.82, glass), cover);
  shine = mix(shine, clear * glass * (bars == 2 ? 0.5 : 0.9), cover);
  sun = mix(sun, lit, cover * glass);
}

vec3 board(float pick, vec2 uv, vec2 gx, vec2 gy) {
  float i = floor(pick * 63.99);
  const vec2 K = vec2(0.25, 0.0625);
  return textureGrad(uSigns, (vec2(mod(i, 4.0), floor(i / 4.0)) + clamp(uv, 0.008, 0.992)) * K, gx * K, gy * K).rgb;
}

vec3 shopWall(float pick, vec2 uv, vec2 gx, vec2 gy) {
  float i = floor(pick * 7.99);
  const vec2 K = vec2(0.25, 0.5);
  return textureGrad(uShops, (vec2(mod(i, 4.0), floor(i / 4.0)) + clamp(uv, 0.01, 0.99)) * K, gx * K, gy * K).rgb;
}

// Daylight in the covered walkway in front of the shops.
const float POST = 0.21, WALK = 2.2;
vec3 dayWalk(vec3 h, int face, float side, float cw, float high) {
  float lit = 0.0;
  if (toSun.z > 0.01) {
    vec2 o = h.xy + toSun.xy * h.z;
    float x = mod(o.x, cw);
    lit = step(o.y, high) * step(POST, x) * step(x, cw - POST);
    lit *= face == 1 ? max(sunDir.y, 0.0) : face == 0 ? toSun.z : face == 3 ? max(side * toSide, 0.0) : 0.0;
  }
  float open = 0.22 + 0.62 / (1.0 + h.z * h.z * 0.6);
  return uSunPower * lit * sunLeft + mix(uEarthPower, uSkyPower, face == 1 ? 0.7 : face == 2 ? 0.05 : 0.4) * open * skyLeft + vec3(0.055, 0.043, 0.030) * uNight;
}

// The ground floor of a shop house: pillars, a covered walkway, and the shop behind it.
void shopFront(vec2 P, float cw, float st, vec2 w, float seed, vec3 skin, vec2 gx, vec2 gy, float close, inout vec3 col, inout vec3 glow, inout float shine, inout float sun) {
  float unit = floor(P.x / cw), high = min(st * 0.72, 3.0);
  vec2 q = vec2(P.x - unit * cw, P.y);
  float cover = once(q.x, POST, cw - POST, w.x) * once(q.y, -2.0, high, w.y);
  // Tiles on the lower part of the pillars.
  col = mix(col, vec3(0.36, 0.30, 0.25) * (0.85 + 0.2 * hash(vec3(floor(P / 0.2), seed))), once(q.y, -2.0, 1.1, w.y) * 0.8);
  if (cover > 0.004) {
    vec2 s = some(slant);
    float zf = s.y < 0.0 ? max(q.y, 0.0) / -s.y : 1e5, zc = s.y > 0.0 ? (high - q.y) / s.y : 1e5;
    float zp = s.x > 0.0 ? (cw - POST - q.x) / s.x : (q.x - POST) / -s.x;
    vec3 c;
    float gloss = 0.0;
    float open = 0.0;
    if (zp < 0.42 && zp < min(zf, zc)) c = skin * dayWalk(vec3(q + s * zp, zp), 3, s.x > 0.0 ? -1.0 : 1.0, cw, high);
    else if (min(zf, zc) < WALK) {
      float z = min(zf, zc);
      vec3 h = vec3(q + s * z, z);
      float shut = step(hash(vec3(floor((P.x + s.x * z) / cw), seed, 1.0)), 0.24);
      if (zf < zc) {
        vec2 t = vec2(P.x + s.x * z, z) / 0.3;
        float line = max(step(fract(t.x), 0.05), step(fract(t.y), 0.05)) * close;
        vec3 tile = fract(seed * 0.37) < 0.5 ? vec3(0.30, 0.135, 0.085) : vec3(0.40, 0.385, 0.36);
        c = tile * (0.82 + 0.3 * mix(0.5, hash(vec3(floor(t), seed)), close)) * (1.0 - line * 0.4) * (dayWalk(h, 1, 0.0, cw, high) + vec3(1.0, 0.88, 0.7) * uNight * 0.30 * (1.0 - shut) * smoothstep(0.0, WALK, z));
      } else {
        c = vec3(0.58, 0.57, 0.54) * (dayWalk(h, 2, 0.0, cw, high) + vec3(1.0, 0.9, 0.75) * uNight * 0.18 * (1.0 - shut));
        vec2 l = vec2(abs(h.x - cw * 0.5) - 0.6, abs(z - 1.1) - 0.05);
        c += step(max(l.x, l.y), 0.0) * (0.15 + uNight) * vec3(1.0, 0.95, 0.86) * 2.4 * step(0.35, hash(vec3(unit, seed, 6.0)));
      }
    } else {
      vec2 p = vec2(P.x + s.x * WALK, q.y + s.y * WALK);
      float u2 = floor(p.x / cw), k = hash(vec3(u2, seed, 1.0));
      vec2 e = vec2(p.x - u2 * cw, p.y);
      vec3 out1 = dayWalk(vec3(p.x, p.y, WALK), 0, 0.0, cw, high);
      float side1 = min(e.x, cw - e.x);
      if (k < 0.24) {
        vec3 paint = k < 0.10 ? vec3(0.40, 0.41, 0.42) : k < 0.17 ? vec3(0.10, 0.20, 0.34) : vec3(0.34, 0.30, 0.24);
        c = paint * (0.62 + 0.42 * band(e.y / 0.085, 0.0, 0.55, w.y / 0.085)) * out1;
        if (side1 < 0.16 || e.y > 2.7) c = skin * out1;
      } else if (side1 < 0.14 || e.y > 2.72) c = skin * out1;
      else {
        // Look into the shop.
        const float DEEP = 6.5;
        vec4 r = vec4(0.06, cw - 0.06, 0.0, 3.05);
        vec2 t = (vec2(s.x > 0.0 ? r.y : r.x, s.y > 0.0 ? r.w : r.z) - e) / s;
        float z = min(min(t.x, t.y), DEEP), pick = hash(vec3(u2, seed, 5.0));
        vec3 h = vec3(e + s * z, z);
        vec2 ax = gx * (1.0 + (z + WALK) * 0.12), ay = gy * (1.0 + (z + WALK) * 0.12);
        vec3 lamps = vec3(1.0, 0.95, 0.86) * (0.32 + 0.38 * uNight);
        if (z >= DEEP) c = shopWall(pick, vec2(h.x / cw, 1.0 - h.y / 3.05), ax / vec2(cw, -3.05), ay / vec2(cw, -3.05)) * lamps * 0.9;
        else if (t.y < t.x) {
          if (s.y > 0.0) {
            vec2 l = vec2(abs(abs(h.x - cw * 0.5) - 1.3) - 0.08, abs(fract(h.z / 2.1) - 0.5) * 2.1 - 0.6);
            c = vec3(0.6) * lamps * 0.8 + step(max(l.x, l.y), 0.0) * vec3(1.0, 0.97, 0.9) * 2.6;
          } else c = vec3(0.45, 0.42, 0.38) * lamps * (0.8 + 0.2 * step(0.04, fract(h.x / 0.4)) * step(0.04, fract(h.z / 0.4)));
        } else c = shopWall(fract(pick + 0.31), vec2(z / DEEP, 1.0 - h.y / 3.05), ax / vec2(DEEP, -3.05), ay / vec2(DEEP, -3.05)) * lamps * 0.8;
        // Some daylight falls in near the front.
        c += c * out1 * 1.2 / (1.0 + z * z);
        if (k > 0.5) {
          float f = max(max(band(e.x / (cw * 0.34) + 0.5, 0.5 - 0.02, 0.5 + 0.02, w.x / (cw * 0.34)), once(e.y, 2.12, 2.2, w.y)), once(e.y, -0.1, 0.12, w.y));
          c = mix(c, vec3(0.16, 0.16, 0.17) * out1, f);
          gloss = 0.35 * (1.0 - f);
        }
        open = 1.0;
      }
    }
    col = mix(col, vec3(0.0), cover);
    glow = mix(glow, c, cover);
    shine = mix(shine, gloss, cover);
  }
  // The sign above, with a light box behind it.
  float bw = cw - 0.24, y0 = high + 0.08, bh = min(st - y0 - 0.12, 0.8);
  float on1 = once(q.x, 0.12, cw - 0.12, w.x) * once(q.y, y0, y0 + bh, w.y);
  if (on1 > 0.0) {
    vec2 k = vec2(bw, -bh);
    float shut = step(hash(vec3(unit, seed, 1.0)), 0.24);
    vec3 s = board(hash(vec3(unit, seed, 2.0)), vec2((q.x - 0.12) / bw, 1.0 - (q.y - y0) / bh), gx / k, gy / k);
    s *= 0.85;
    col = mix(col, s, on1);
    glow = mix(glow, s * uNight * (shut > 0.5 ? 0.06 : 1.25), on1);
    shine *= 1.0 - on1;
    sun = mix(sun, 1.0, on1);
  }
}

vec3 facade(inout vec3 glow, inout float shine) {
  vec3 base = lin(vC.rgb);
  int code = int(vC.a + 0.5);
  bool bare = code > 15; // no made-up shops or signs on this wall, see BARE in buildings.js
  int style = code & 15, kind = int(mod(vI.z, 4.0) + 0.1);
  float seed = vI.x;
  if (kind == 1) {
    // Flat roofs: old concrete with dark patches where water stands.
    vec2 p = vU / 20.0;
    vec4 n = texture2D(uNoise, p * 0.021 + seed * 0.13), m = texture2D(uNoise, p * 0.13);
    float pool = smoothstep(0.52, 0.75, n.b) * 0.4;
    glow += base * LAMP * uNight * 0.02;
    return base * (0.60 + n.g * 0.3 + (m.g - 0.5) * 0.3) * (1.0 - pool);
  }
  if (kind == 2) {
    // Clay tiles, each one a little different, older ones darker.
    vec2 p = vU / 50.0, w = fwidth(p);
    float far = smoothstep(0.12, 0.4, max(w.x, w.y));
    vec2 t = vec2(p.x / 0.24, p.y / 0.34);
    float wave = 0.5 + 0.5 * cos((fract(t.x) - 0.5) * 6.2832);
    float row = band(t.y, 0.0, 0.16, w.y / 0.34);
    float each = mix(hash(vec3(floor(t), seed)), 0.5, far);
    vec4 n = texture2D(uNoise, p * 0.05 + seed * 0.1), m = texture2D(uNoise, p * 0.3);
    float moss = smoothstep(0.5, 0.85, n.b * 0.7 + m.g * 0.35);
    vec3 c = base * (0.72 + 0.34 * each) * mix(0.62 + 0.46 * wave, 0.86, far) * (1.0 - row * 0.5);
    c = mix(c, vec3(0.10, 0.105, 0.085), moss * 0.55);
    glow += c * LAMP * uNight * 0.02;
    return c;
  }
  float cw = CW[style], st = max(vI.y / 20.0, 1.0), floors = max(floor(vI.z / 4.0), 1.0);
  vec2 P = vec2(vU.x * 0.01 * cw, vU.y * 0.02);
  vec2 gx = dFdx(P), gy = dFdy(P);
  vec2 w = max(abs(gx) + abs(gy), vec2(0.0004));
  float wide = max(w.x, w.y), top = floors * st;
  vec4 n = texture2D(uNoise, P * 0.043 + seed * 0.17);
  float run = texture2D(uNoise, vec2(P.x * 0.19, P.y * 0.014) + seed * 0.07).g;
  if (kind == 3) return base * (0.74 + n.g * 0.3) * (0.85 + 0.3 * run);

  // Rain washes dark streaks down old walls, most of all below the roof.
  float age = (style == 3 || style > 8 ? 0.25 : style == 0 ? 0.55 : 0.9) * (0.35 + 0.85 * fract(seed * 0.317));
  float wet = smoothstep(0.40, 0.86, run) * (0.28 + 0.72 * smoothstep(top - 4.0, top, P.y)) + smoothstep(0.7, 0.0, P.y) * 0.4;
  vec3 skin = base * (0.90 + (n.b - 0.5) * 0.24 + (n.g - 0.5) * 0.10);
  skin *= mix(vec3(1.0), vec3(0.47, 0.48, 0.42), min(1.0, wet * age));
  vec3 col = skin;
  float sun = 1.0;
  vec3 at = cameraPosition + vFar;
  float lamps = lampAt(at) * exp(-max(P.y, 0.0) / 6.0);

  if (vI.w < 0.5 || style == 7 || P.y < 0.0) {
    glow += col * LAMP * (lamps * 0.9 + uNight * 0.02);
    return col;
  }
  vec2 id = floor(vec2(P.x / cw, P.y / st));
  vec2 q = P - id * vec2(cw, st);
  float small = smoothstep(0.35, 1.1, max(w.x / cw, w.y / st)); // cells are smaller than a dot on screen
  float r = mix(hash(vec3(id, seed)), 0.5, small), r2 = mix(hash(vec3(id.yx + 7.0, seed + 3.0)), 0.5, small), r3 = hash(vec3(id + 31.0, seed + 9.0));
  bool ground = id.y < 0.5;
  #ifdef PLAIN
  const float close = 0.0;
  #else
  float close = 1.0 - smoothstep(0.030, 0.055, wide);
  #endif
  float party = uNight;

  // Ledges between the floors, and the shadow they throw.
  if (style != 3 && style != 4 && style != 10) {
    float thick = style == 1 ? 0.30 : style == 9 ? 0.24 : 0.16, out1 = style == 1 ? 0.5 : style == 2 ? 0.25 : 0.32;
    float edge = band(P.y / st, 1.0 - thick / st, 1.0, w.y / st);
    float long1 = min(out1 * max(toSun.y, 0.0), st * 0.8);
    float dark = toSun.z > 0.01 ? band(P.y / st, 1.0 - (thick + long1) / st, 1.0 - thick / st, w.y / st) : 0.0;
    if (!(ground && style == 1)) {
      sun *= 1.0 - dark;
      col = mix(col, skin * 1.05, edge);
      col *= 1.0 - 0.12 * band(P.y / st, 1.0 - (thick + 0.35) / st, 1.0 - thick / st, w.y / st);
    }
    if (style == 1) col *= 1.0 - 0.18 * band(P.x / cw + 0.5, 0.492, 0.508, w.x / cw);
  }

  vec4 box = WINDOW[style];
  float lit = LIT[style];
  bool pane1 = style == 3;
  vec3 dye = base;
  if (style == 10 && !ground) {
    // Shopping centres: large panels, here and there a bay of glass over all floors.
    pane1 = hash(vec3(floor(id.x / 3.0), seed, 2.0)) < 0.44 && P.y < top - 1.4;
    if (pane1) {
      cw = 2.0;
      id.x = floor(P.x / cw);
      q.x = P.x - id.x * cw;
      dye = vec3(0.24, 0.33, 0.37);
      lit = 1.0;
    }
  }
  if (pane1) {
    // Offices: all glass, bands of glass, or a stone grid, depending on the building.
    float t = style == 10 ? 0.1 : fract(seed * 0.0371);
    vec3 frame = dye * 0.5;
    float deep = 0.05;
    if (t < 0.4) box = vec4(0.03, 0.97, 0.045, 0.985);
    else if (t < 0.7) { box = vec4(0.0, 1.0, 0.28, 0.92); col = mix(vec3(0.50, 0.49, 0.46), base, 0.25) * skin / max(base, vec3(0.02)); frame = vec3(0.10); deep = 0.12; }
    else { box = vec4(0.16, 0.84, 0.12, 0.92); col = mix(vec3(0.54, 0.51, 0.45), base, 0.2) * skin / max(base, vec3(0.02)); frame = vec3(0.09); deep = 0.35; }
    if (t >= 0.4) deep *= 1.0 - smoothstep(0.05, 0.2, wide); else deep = 0.0;
    vec4 hole = box * vec4(cw, cw, st, st);
    vec2 g = q + slant * deep;
    float win = band(P.x / cw, box.x, box.y, w.x / cw) * band(P.y / st, box.z, box.w, w.y / st);
    float in1 = win * once(g.x, hole.x, hole.y, w.x) * once(g.y, hole.z, hole.w, w.y);
    if (t >= 0.4 && t < 0.7) in1 = win * once(g.y, hole.z, hole.w, w.y) * (1.0 - band(P.x / cw + 0.5, 0.49, 0.51, w.x / cw));
    // The sides of deep windows.
    vec3 edge = col * (uSkyPower * 0.4 * skyLeft + (toSun.z > 0.0 ? uSunPower * sunLeft * toSun.z * 0.35 : vec3(0.0)));
    vec4 zone = vec4(floor(id.x / 4.0) * 4.0 * cw, 0.0, 0.0, 0.0);
    float who = hash(vec3(floor(id.x / 4.0), id.y, seed)), level = hash(vec3(id.y, seed, 4.0));
    float on = sparkle(max(step(who, lit * 0.8), step(level, 0.10)), vec2(floor(id.x / 4.0), id.y), vec2(w.x / cw * 0.25, w.y / st), seed, lit * 0.72 + 0.1, 0.2);
    vec3 lamp = mix(vec3(1.0, 0.86, 0.66), vec3(0.86, 0.94, 1.0), fract(level * 7.0));
    vec3 tint = dye * 0.55 + 0.12;
    vec3 light = lamp * on * (0.10 + uNight * 0.62);
    vec3 inside = vec3(0.10) * light * 3.0 + dye * 0.02;
    #ifdef PLAIN
    const float detail = 0.0;
    #else
    float detail = 1.0 - smoothstep(0.10, 0.22, wide);
    #endif
    if (detail > 0.0) {
      vec4 r4 = vec4(zone.x - id.x * cw, zone.x - id.x * cw + 4.0 * cw, 0.25, st - 0.30);
      vec3 seen = room(clamp(g, vec2(-20.0, 0.26), vec2(20.0, st - 0.31)), r4, 7.0, 0.1, vec4(-6.0, 9.0, 0.0, st), vec3(0.42, 0.42, 0.40), light, who, true);
      float blind = step(0.62, r2) * step(st * (1.0 - 0.6 * r), g.y);
      seen = mix(seen, vec3(0.5, 0.49, 0.46) * (light * 0.6 + uSkyPower * 0.2 * skyLeft), blind);
      inside = mix(inside, seen, detail);
    }
    col = mix(col, frame, win * (1.0 - in1) * (deep > 0.0 ? 0.0 : 1.0));
    glow += win * (1.0 - in1) * (deep > 0.0 ? 1.0 : 0.0) * edge;
    col = mix(col, vec3(0.0), deep > 0.0 ? win : in1);
    glow += in1 * inside * mix(vec3(1.0), dye * 1.6 + 0.25, 0.6);
    shine = in1 * 1.25;
    if (t > 0.22 && t < 0.4) {
      // Upright metal fins in front of the glass
      float fin = band(P.x / cw + 0.5, 0.44, 0.56, w.x / cw) * step(st, P.y);
      vec3 metal = mix(vec3(0.42, 0.43, 0.44), base, 0.25);
      col = mix(col, metal, fin);
      glow *= 1.0 - fin;
      shine *= 1.0 - fin;
    }
    tilt = (vec2(hash(vec3(id, seed + 1.0)), hash(vec3(id, seed + 2.0))) - 0.5) * 0.016 * (1.0 - small);
  } else if (style == 10 && !ground) {
    // Stone panels with a groove at every floor and flat pillars between the bays.
    vec2 g = vec2(P.x / 1.6, P.y / 0.8), gw = w / vec2(1.6, 0.8);
    float joint = 1.0 - band(g.x, 0.0, 0.985, gw.x) * band(g.y, 0.0, 0.97, gw.y);
    col *= (0.95 + 0.07 * mix(hash(vec3(floor(g), seed)), 0.5, smoothstep(0.3, 1.0, max(gw.x, gw.y)))) * (1.0 - joint * 0.35);
    float groove = band(P.y / st, 0.0, 0.035, w.y / st), pillar = band(P.x / cw + 0.05, 0.0, 0.10, w.x / cw);
    col = mix(col * (1.0 - 0.45 * groove), base * 0.78, pillar * (1.0 - groove * 0.5));
    // A coloured band along the top.
    vec3 band1 = mix(vec3(0.09, 0.10, 0.12), fract(seed * vec3(0.37, 0.61, 0.83)) * 0.5, step(0.5, fract(seed * 0.29)));
    col = mix(col, band1, once(P.y, top - 1.3, top - 0.35, w.y));
    float name = hash(vec3(id, seed + 2.0)), show = hash(vec3(floor(id.x / 3.0), seed, 8.0)), ph = min(top - st - 2.6, 12.5);
    float y0 = st * 0.32, bh = 1.15;
    vec2 k = vec2(cw - 1.0, -bh);
    #ifndef PLAIN
    if (!bare && show < 0.62 && ph > 4.0 && mod(id.x, 3.0) > 0.5 && mod(id.x, 3.0) < 1.5) {
      // A huge poster or screen over several floors.
      vec2 e = vec2((q.x - 0.7) / (cw - 1.4), (P.y - st - 0.8) / ph), ew = w / vec2(cw - 1.4, ph);
      float on1 = once(e.x, 0.0, 1.0, ew.x) * once(e.y, 0.0, 1.0, ew.y);
      if (on1 > 0.0) {
        float t = fract(show * 17.3);
        vec3 one = 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.62))), two = 0.5 + 0.5 * cos(6.2832 * (t * 1.7 + 0.35 + vec3(0.0, 0.25, 0.55)));
        one *= one * 0.75; two = mix(two * two, vec3(0.9), 0.35);
        vec2 c = vec2((e.x - 0.5) * (cw - 1.4), (e.y - 0.56) * ph);
        float edge = w.x * 1.5, size = min(cw - 1.4, ph) * 0.33;
        vec3 s = mix(one, one * 0.35 + two * 0.25, e.y);
        s = mix(s, two, smoothstep(edge, -edge, t < 0.5 ? length(c) - size : abs(c.x + c.y * 0.45) - size * 0.55));
        s = mix(s, one * 0.5, smoothstep(edge, -edge, length(c - vec2(size * 0.25, size * 0.2)) - size * 0.42) * step(t, 0.5));
        float line = once(c.y, -ph * 0.52, -ph * 0.52 + 1.15, w.y);
        s = mix(s, board(fract(show * 41.7), vec2(e.x, 1.0 - (c.y + ph * 0.52) / 1.15), gx / vec2(cw - 1.4, -1.15), gy / vec2(cw - 1.4, -1.15)), line);
        col = mix(col, s * 0.8, on1);
        glow = mix(glow, s * (0.03 + uNight * 0.75), on1);
      }
    } else
    #endif
    if (!bare && id.y < 2.5 && name < 0.42) {
      float on1 = once(q.x, 0.5, cw - 0.5, w.x) * once(q.y, y0, y0 + bh, w.y);
      if (on1 > 0.0) {
        vec3 s = board(fract(name * 23.7), vec2((q.x - 0.5) / (cw - 1.0), 1.0 - (q.y - y0) / bh), gx / k, gy / k) * 0.85;
        col = mix(col, s, on1);
        glow = mix(glow, s * uNight * 1.4, on1);
      }
    }
  } else if (bare && ground && (style == 1 || style == 10)) {
    // The lobby of a tower: tall glass between stone pillars, on a low step.
    float high = min(st * 0.86, 4.4);
    float pane = band(P.x / cw, 0.07, 0.93, w.x / cw) * once(P.y, 0.2, high, w.y);
    float frame = max(band(P.x / cw * 3.0, 0.0, 0.04, w.x / cw * 3.0), once(P.y, 2.5, 2.58, w.y));
    col = mix(col, mix(vec3(0.50, 0.48, 0.44), base, 0.25) * skin / max(base, vec3(0.02)), once(P.y, -2.0, st - 0.12, w.y));
    col = mix(col, mix(vec3(0.012, 0.018, 0.022), vec3(0.16), frame), pane);
    // At night some bays are lit and some are dim, and behind the glass one sees the floor lighter than the ceiling.
    float on = 0.25 + 0.75 * step(0.55, mix(hash(vec3(floor(P.x / cw * 3.0), seed, 7.0)), 0.5, smoothstep(0.2, 0.6, w.x / cw * 3.0)));
    glow += pane * (1.0 - frame) * LAMP * (0.012 + uNight * 0.09 * on * (1.25 - 0.8 * clamp(P.y / high, 0.0, 1.0)));
    shine = pane * (1.0 - frame) * 0.8;
  } else if ((style == 1 || style == 10) && ground) {
    #ifdef PLAIN
    float shop = once(P.y, -2.0, 2.6, w.y);
    col = mix(col, vec3(0.07, 0.065, 0.06), shop);
    glow += LAMP * uNight * 0.3 * shop;
    #else
    shopFront(P, cw, st, w, seed, skin, gx, gy, close, col, glow, shine, sun);
    #endif
  } else {
    vec3 frame = fract(seed * 0.91) < 0.45 ? vec3(0.62) : fract(seed * 0.91) < 0.75 ? vec3(0.09, 0.08, 0.075) : vec3(0.27, 0.17, 0.10);
    vec3 tint = mix(vec3(0.62, 0.58, 0.49), base, 0.4);
    float pick = r2, cell = cw;
    vec2 k = q;
    float panes = 4.0;
    int bars = 0;
    float gap = 0.0; // 1: an open balcony, 2: an open deck
    if (style == 0) {
      bars = fract(seed * 0.53) < 0.65 ? 1 : 0;
      if (ground && mod(id.x + seed, 2.0) < 1.0) { box = vec4(0.12, 0.88, 0.0, 0.70); bars = 1; }
    } else if (style == 1) {
      cell = 3.0;
      k.x = mod(q.x, 3.0);
      box = vec4(0.16, 0.84, 0.32, 0.78);
      pick = mix(hash(vec3(floor(P.x / 3.0), id.y, seed + 5.0)), 0.5, small);
      bars = fract(seed * 0.71) < 0.4 ? 2 : fract(seed * 0.71) < 0.6 ? 1 : 0;
      panes = 3.0;
    } else if (style == 2) {
      if (ground) { gap = 2.0; box = vec4(0.10, 1.0, 0.0, 0.84); lit = 0.7; }
      else if (mod(id.x + floor(seed), 3.0) < 1.0) { gap = 1.0; box = vec4(0.04, 0.96, 0.02, 0.92); }
      // Many blocks have bands in a second colour.
      if (fract(seed * 0.177) > 0.4 && mod(id.x + floor(seed * 0.5), fract(seed * 0.23) < 0.5 ? 4.0 : 6.0) < 1.0) { vec3 band1 = mix(vec3(0.30, 0.28, 0.26), base * vec3(0.55, 0.45, 0.40), fract(seed * 0.77)); col *= band1 / max(base, vec3(0.05)); skin = col; }
    } else if (style == 4) {
      col *= 0.80 + 0.28 * band(P.x / 0.3, 0.0, 0.5, w.x / 0.3);
      if (ground) box = mod(id.x + seed, 3.0) < 1.0 ? vec4(0.14, 0.86, 0.0, 0.80) : vec4(0.0);
    } else if (style == 9) {
      // Condominiums and hotels
      float t = fract(seed * 0.0517), part = mod(id.x + floor(seed), 4.0);
      frame = fract(seed * 0.91) < 0.5 ? vec3(0.055, 0.06, 0.065) : vec3(0.50);
      panes = 2.0;
      if (ground) { gap = 2.0; box = vec4(0.05, 1.0, 0.0, 0.88); lit = 0.95; }
      else if (t < 0.36) {
        // pairs of balconies, large windows, and a strip of wall with small ones
        if (part < 2.0) { gap = 1.0; box = part < 1.0 ? vec4(0.06, 1.0, 0.0, 0.92) : vec4(0.0, 0.94, 0.0, 0.92); }
        else if (part > 2.5) { box = vec4(0.38, 0.62, 0.40, 0.82); panes = 1.0; }
      } else if (t < 0.68) {
        // long balconies from wall to wall
        gap = 1.0;
        box = part < 1.0 ? vec4(0.10, 1.0, 0.0, 0.90) : vec4(0.0, 1.0, 0.0, 0.90);
      } else {
        // glass between upright strips of wall
        if (part < 1.0) { box = vec4(0.0); vec3 dark = mix(vec3(0.16, 0.15, 0.145), base * 0.55, step(0.5, fract(seed * 0.67))); col *= dark / max(base, vec3(0.05)); skin = col; }
        else box = vec4(0.03, 0.97, 0.10, 0.985);
      }
    } else if (style == 5) { bars = fract(seed * 0.71) < 0.5 ? 2 : 0; panes = 3.0; }
    else if (style == 8) gap = 2.0;
    vec4 hole = box * vec4(cell, cell, st, st);
    vec2 u = vec2(style == 1 ? P.x / 3.0 : P.x / cw, P.y / st), uw = vec2(w.x / cell, w.y / st);
    float on = sparkle(step(pick, lit), id, uw, seed, lit, 0.5);
    vec3 lamp = mix(vec3(1.0, 0.66, 0.32), vec3(0.80, 0.90, 1.0), r * r * 0.9);
    vec3 cloth = 0.25 + 0.5 * fract(vec3(r * 7.0, r * 13.0 + 0.2, r * 5.0 + 0.5));
    cloth = mix(vec3(dot(cloth, vec3(0.333))), cloth, 0.45) * vec3(1.05, 1.0, 0.9);
    float curtain = style == 5 ? 0.0 : pick > 0.78 ? 1.0 : pick > 0.45 ? 0.35 + 0.5 * r : 0.0;
    float far = 1.0 - close;
    vec3 before = col, colF = col, glowF = glow;
    float shineF = 0.0, sunF = sun;
    if (box.y > box.x) {
      if (style == 4 && ground) {
        // Roller doors of factories.
        float d = band(u.x, box.x, box.y, uw.x) * band(u.y, box.z, box.w, uw.y);
        col = mix(col, vec3(0.30, 0.32, 0.34) * (0.70 + 0.35 * band(P.y / 0.3, 0.0, 0.5, w.y / 0.3)), d);
        colF = col;
      } else {
        if (close > 0.0 && style != 6) {
          vec3 power = lamp * on * uNight * 0.75;
          if (gap < 0.5) {
            vec4 inner = vec4(0.04, cell - 0.04, 0.04, st - 0.12);
            window1(k, hole, w, skin, frame, panes, bars, curtain, cloth, inner, tint, power, r, col, glow, shine, sun);
            // A sill below the window.
            float sill = once(k.x, hole.x - 0.08, hole.y + 0.08, w.x) * once(k.y, hole.z - 0.09, hole.z, w.y);
            if (hole.z > 0.1) { col = mix(col, skin * 1.12, sill); col *= 1.0 - 0.25 * once(k.x, hole.x, hole.y, w.x) * once(k.y, hole.z - 0.35, hole.z - 0.09, w.y) * smoothstep(0.3, 0.7, run); }
            float want = style == 1 ? 0.55 : style == 2 ? 0.5 : style == 0 ? 0.3 : style == 9 ? 0.0 : 0.12;
            if (fract(pick * 5.7) < want && !ground) {
              float x0 = hole.x + (hole.y - hole.x) * (0.1 + 0.4 * fract(pick * 11.0));
              cooler(k, vec4(x0, x0 + 0.84, 0.16, 0.74), r, col, glow, shine, sun);
            }
          } else if (gap < 1.5) {
            // A balcony: open, with a glass door at the back, a railing, and often laundry.
            float cover = once(k.x, hole.x, hole.y, w.x) * once(k.y, hole.z, hole.w, w.y);
            vec2 s = some(slant);
            const float DEEP = 1.35;
            vec2 t = (vec2(s.x > 0.0 ? hole.y : hole.x, s.y > 0.0 ? hole.w : hole.z) - k) / s;
            float z = min(min(t.x, t.y), DEEP);
            vec3 h = vec3(k + s * z, z), c;
            if (z >= DEEP) {
              vec2 e = (h.xy - hole.xz) / (hole.yw - hole.xz);
              float door = step(0.14, e.x) * step(e.x, 0.86) * step(e.y, 0.80);
              float line = step(abs(e.x - 0.5), 0.012) + step(e.x, 0.165) + step(0.835, e.x) + step(0.78, e.y);
              vec3 back = skin * (dayIn(h, 0, hole, 0.0) + power * 0.35);
              vec3 pane = vec3(0.03) + (curtain > 0.0 ? cloth * (0.7 + 0.3 * sin(h.x * 38.0)) : vec3(0.05)) * (dayIn(h, 0, hole, 0.0) * 0.6 + power * 1.1);
              c = mix(back, mix(pane, frame * dayIn(h, 0, hole, 0.0), min(line, 1.0)), door);
            } else if (t.y < t.x) c = (s.y > 0.0 ? skin * 0.9 : vec3(0.34, 0.26, 0.21)) * (dayIn(h, s.y > 0.0 ? 2 : 1, hole, 0.0) + power * 0.25);
            else c = skin * dayIn(h, 3, hole, s.x > 0.0 ? -1.0 : 1.0);
            if (r3 > (style == 9 ? 0.86 : 0.45)) {
              vec2 l = k + s * 0.55;
              float piece = floor(l.x / 0.42), a = hash(vec3(piece, id.y, seed + id.x));
              float hang = step(0.10, fract(l.x / 0.42)) * step(l.y, 2.35) * step(2.35 - 0.45 - a * 0.6, l.y) * step(0.3, a) * step(hole.x, l.x) * step(l.x, hole.y);
              c = mix(c, fract(vec3(a * 17.0, a * 29.0, a * 41.0)) * 0.6 * dayIn(vec3(l, 0.55), 0, hole, 0.0) * 1.2, hang);
            }
            // Railing: bars, a wall or glass.
            float type = style == 9 ? (fract(seed * 0.43) < 0.25 ? 0.2 : 0.9) : fract(seed * 0.43), low = once(k.y, 0.0, 1.02, w.y);
            float rail = type < 0.45 ? max(band(k.x / 0.12, 0.0, 0.2, w.x / 0.12) * low, once(k.y, 0.96, 1.03, w.y)) : low;
            vec3 metal = type < 0.45 ? vec3(0.10) : skin;
            col = mix(col, metal * rail, cover);
            glow = mix(glow, c * (1.0 - rail), cover);
            shine = type > 0.8 ? cover * low * 0.6 : 0.0;
            if (type > 0.8) { col = mix(col, vec3(0.02), cover * low); glow = mix(glow, c * 0.7, cover * low); }
            sun = mix(sun, 1.0, cover * rail);
          } else {
            // Open decks: car parks, and the ground floor of flats.
            float cover = once(k.x, hole.x, hole.y, w.x) * once(k.y, hole.z, hole.w, w.y);
            vec4 r4 = style == 8 ? vec4(-9.0, 17.0, 0.0, st - 0.25) : vec4(-5.0, 8.0, 0.0, st - 0.1);
            vec3 seen = room(k, r4, style == 8 ? 16.0 : 9.0, 0.0, vec4(-20.0, 20.0, hole.z, hole.w), vec3(0.36, 0.355, 0.34), vec3(0.9, 0.96, 1.0) * (0.05 + uNight * 0.22), 0.0, true);
            col = mix(col, vec3(0.0), cover);
            glow = mix(glow, seen, cover);
          }
        }
        if (far > 0.0 || style == 6) {
          // The same from further away, without the depth.
          float win = band(u.x, box.x, box.y, uw.x) * band(u.y, box.z, box.w, uw.y);
          if (style == 6) {
            vec2 a = vec2((fract(u.x) - 0.5) / 0.2, (fract(u.y) - 0.64) / (0.2 * cw / st));
            if (a.y > 0.0) win *= 1.0 - smoothstep(0.9, 1.05, length(a));
          }
          vec3 pane = mix(vec3(0.016, 0.021, 0.026), vec3(0.055, 0.06, 0.06), r * r) * (0.4 + 0.6 * skyLeft);
          if (curtain > 0.3) pane = mix(pane, cloth * 0.30, curtain * 0.7);
          float mull = 0.12;
          if (gap > 0.5) {
            float rail = gap < 1.5 ? band(u.y, 0.03, 0.35, uw.y) * (fract(seed * 0.43) < (style == 9 ? 0.25 : 0.45) ? 0.25 : 1.0) : 0.0;
            pane = mix(vec3(0.05, 0.047, 0.043), style == 9 ? vec3(0.13, 0.17, 0.18) : skin * 0.9, rail);
            mull = 0.0;
          }
          colF = mix(before, mix(pane, frame, mull), win);
          sunF = mix(sunF, gap > 0.5 ? 0.6 : 0.4, win); // as it was before the near look: else the shadow of an air-con unit stays when the unit fades
          shineF = gap > 0.5 ? 0.0 : win * 0.62;
          float cosy = 0.45 + 0.5 * r;
          glowF = win * on * lamp * uNight * (gap > 1.5 ? 0.12 : 0.30) * cosy;
          if (gap < 0.5 && !ground && style != 5 && style != 9 && fract(pick * 5.7) < 0.5) colF = mix(colF, vec3(0.42), band(u.x, 0.36, 0.62, uw.x) * band(u.y, 0.06, 0.24, uw.y) * (1.0 - small));
        }
        if (style == 6) { col = colF; glow = glowF; shine = shineF; }
        else {
          col = mix(col, colF, far);
          glow = mix(glow, glowF, far);
          shine = mix(shine, shineF, far);
          sun = mix(sun, sunF, far);
        }
      }
    }
  }
  sunLeft *= sun;
  col *= mix(0.80, 1.0, smoothstep(-0.3, 2.2, P.y));
  glow += col * LAMP * (lamps * 0.9 + uNight * 0.02);
  return col;
}
`;

const fronts = (top) => tune(new THREE.MeshLambertMaterial(), 'building', {
  vertexTop: `attribute vec2 aUv; attribute vec4 aCol; attribute vec4 aInfo;
    varying vec2 vU; flat varying vec4 vC; flat varying vec4 vI;`,
  vertex: `vU = aUv; vC = vec4(aCol.rgb / 255.0, aCol.a); vI = aInfo;`,
  top,
  color: `above = mod(vI.z, 4.0) < 0.5 ? vU.y * 0.02 : vI.w * 2.0;`,
  light: `{
    vec3 glow = vec3(0.0), dir = normalize(vFar);
    float shine = 0.0;
    vec3 across = vec3(facing.z, 0.0, -facing.x);
    slant = vec2(dot(dir, across), dir.y) / max(-dot(dir, facing), 0.07);
    float front = dot(uSun, facing);
    sunDir = uSun;
    toSide = dot(uSun, across);
    toSun = vec3(vec2(toSide, uSun.y) / max(front, 0.05), front);
    tilt = vec2(0.0);
    float shade1 = sunLeft;
    diffuseColor.rgb = facade(glow, shine);
    if (shine > 0.003) {
      vec3 wn = normalize(facing + across * tilt.x + vec3(0.0, tilt.y, 0.0));
      vec3 r = reflect(dir, wn);
      float fres = 0.09 + 0.91 * pow(1.0 - max(dot(-dir, wn), 0.0), 4.0);
      // The buildings across the street are mirrored in the lower part.
      vec2 around = texture2D(uOpen, (cameraPosition.xz + vFar.xz + facing.xz * 14.0) / 8192.0).rg;
      float block = floor(atan(r.x, r.z) * 13.0);
      float skyline = clamp((around.g * 255.0 * (0.5 + hash(vec3(block, 4.0, 2.0))) - above) / 60.0, 0.02, 0.8) * (1.0 - around.r * 0.7);
      vec3 seen = skyLight(vec3(r.x, max(r.y, 0.0), r.z));
      vec3 wall = (uSkyPower * 0.35 + uSunPower * 0.16) * (0.35 + 0.4 * hash(vec3(block, 9.0, 1.0))) * (0.75 + 0.25 * step(0.4, fract(r.y * 26.0)));
      float up = r.y / max(length(r.xz), 0.05);
      seen = mix(wall, seen, smoothstep(skyline - 0.02, skyline + 0.02, up));
      glow = glow * (1.0 - shine * fres * 0.7) + seen * shine * fres;
      glow += lin(uGlow) * uSunPower * shade1 * shine * pow(max(dot(r, uSun), 0.0), 900.0) * 14.0;
    }
    totalEmissiveRadiance += glow;
  }`,
});

// All houses share one material. Its program is by far the longest: the browser needs seconds for it. So the city
// starts with plain fronts, the way houses look from further away, and finish() puts the real ones in their place.
export function buildingMaterial() {
  const material = fronts(`#define PLAIN\n${FACADE}`);
  // prepare: resolves when a material can be drawn, see programs.js.
  material.finish = async (prepare) => {
    const full = fronts(FACADE);
    await prepare(full);
    material.onBeforeCompile = full.onBeforeCompile;
    material.customProgramCacheKey = full.customProgramCacheKey;
    material.needsUpdate = true;
  };
  return material;
}
