// The ticket hall of the MRT station Bukit Bintang on strong devices: its floor, its walls and its columns mirror the hall, and the light on
// them is worked out. As on the platforms (mirror.js, which asks here for all that lies above the floor of the hall) a mirrored ray meets
// a simple picture: the floor, the ceiling, the walls along the hall and across its ends, the red wall with its pattern, the columns, the lines
// of light and the lamps between the slats. What stands in the hall is not in it. All sizes come from where the hall is drawn. Coordinates: along, height above the lower rails, across.

import { JOINT, SLOT } from '../hall/fittings.js';
import { spans } from '../hall/outline.js';
import { END, FAR, SHINES, SLATS, SPOTS, TOILETS as white, hall } from './concourse.js';
import { END as UNDER, under } from './pintuc.js';
import { BLACK, COLUMNS, FLOORS, GATES, HALL_RED, HALL_WALL, RED, STAIR_C } from './plan.js';

const n = (x) => x.toFixed(4), NONE = 999;
const RISE = under(0) - under(1); // how steep the stairs of Pintu C are

// The columns, row by row. In the plan stands how far along the hall each one is, or [along, across] for one beside the row.
export function rowsOf(columns, v) {
  const rows = new Map();
  for (const c of columns) { const [u, w] = Array.isArray(c) ? c : [c, v]; rows.set(w, [...(rows.get(w) ?? []), u].sort((a, b) => a - b)); }
  return [...rows].map(([w, us]) => ({ v: w, us }));
}

// Finds the first of these numbers that is not below x, for the program of the graphics chip: it halves the list again and again.
export function nextOf(list, after = NONE) {
  if (!list.length) return n(after);
  const half = list.length >> 1;
  return `(x <= ${n(list[half])} ? ${half ? nextOf(list.slice(0, half), list[half]) : n(list[0])} : ${nextOf(list.slice(half + 1), after)})`;
}

const rows = rowsOf(COLUMNS.hall, COLUMNS.v);
const { lines, beams } = hall.ceiling, every = lines[0].every, main = lines[0];
const [strip, strip2] = beams.filter(([, , , v1, deep]) => deep < 0.05 && v1 >= HALL_WALL); // dark and flat, along the long walls

// From where to where the line of light over q reaches across the hall. Without one it stays as it is.
export const REACH = lines.map(({ u0, u1, v0, v1 }) => `if (q.x > ${n(u0)} && q.x < ${n(u1)} && q.y > ${n(v0 - 0.5)} && q.y < ${n(v1 + 0.5)}) reach = vec2(${n(v0)}, ${n(v1)});`).join('\n  ');

// How far it is to the next lamp of a row between the slats. x: from its first one, row.z: from one to the next, row.w: how many come after the first.
export const LAMP = 'x - row.z * clamp(floor(x / row.z + 0.5), 0.0, row.w)';

// The walls along the hall, to the north and to the south: straight pieces from one corner to the next. Each is [to, v, k]: up to x = to it stands
// at v + k * x. What stands in the hall as a block belongs to them, but for the toilets.
const rings = [hall.outline, hall.blocks[0]];
const CUTS = rings.flat().map(([u]) => u).filter((u) => u >= FAR && u < 71).concat(71).sort((a, b) => a - b).reduce((list, u) => (u - (list.at(-1) ?? -NONE) > 0.05 ? [...list, u] : list), []);
const across = (u) => { const all = spans(rings, u); return { south: all[0][0], north: all.at(-1)[1] }; };
const wall = (side) => CUTS.slice(1).map((to, i) => { const [a, b] = [CUTS[i] + 0.02, to - 0.02], [v0, v1] = [across(a)[side], across(b)[side]], k = (v1 - v0) / (b - a); return [to, v0 - k * a, k]; });
export const WALLS = { north: wall('north'), south: wall('south') };
export const alongside = (list) => (list.length === 1 ? `(${n(list[0][1])} + ${n(list[0][2])} * x)` : (() => { const half = list.length >> 1; return `(x < ${n(list[half - 1][0])} ? ${alongside(list.slice(0, half))} : ${alongside(list.slice(half))})`; })());

// Numbers in a row, for the program.
const vec = (...x) => `vec${x.length}(${x.map(n).join(', ')})`, many = (type, list) => `${type}[${list.length}](${list.join(', ')})`;

export const HALL_MIRROR = /* glsl */ `
const float HF = ${n(FLOORS.hall)}, HR = ${n(FLOORS.hall + hall.high)}, HN = ${n(HALL_WALL)}, HS = ${n(RED)}, ROW = ${n(COLUMNS.v)}, HLONG = ${n(COLUMNS.long / 2)}, HWIDE = ${n(COLUMNS.wide / 2)};
const float ROWS[${rows.length}] = float[${rows.length}](${rows.map(({ v }) => n(v)).join(', ')}); // the columns, the first one is the long row
const vec4 HSPOTS[${SPOTS.length}] = ${many('vec4', SPOTS.map(({ v, first, every, many: all }) => vec(v, first, every, all - 1)))}; // the rows of small lamps between the slats
const vec3 HWHITE = vec3(0.51, 0.497, 0.468);
float hallLamps = 1.0; // how strongly lamps and lines of light show, see hallLook()
// Where the walls along the hall stand at x.
float northWall(float x) { return ${alongside(WALLS.north)}; }
float southWall(float x) { return ${alongside(WALLS.south)}; }
// What shines in the walls: where its middle is and which way it looks, its middle and half its size, and its light.
const vec4 SHINEAT[${SHINES.length}] = ${many('vec4', SHINES.map(({ u, v, turn }) => vec(u, v, Math.cos(turn), Math.sin(turn))))};
const vec3 SHINEBOX[${SHINES.length}] = ${many('vec3', SHINES.map(({ wide, y0, y1 }) => vec(wide / 2, (y0 + y1) / 2, (y1 - y0) / 2)))}, SHINEHUE[${SHINES.length}] = ${many('vec3', SHINES.map(({ light }) => vec(...light)))};

// The floor: black stone round the openings, pale tiles between the gates, darker ones before them.
vec3 hallFloor(vec2 q, float soft) {
  float black = stripe(q.x - ${n((BLACK.hall[0] + BLACK.hall[1]) / 2)}, ${n((BLACK.hall[1] - BLACK.hall[0]) / 2)}, soft) * smoothstep(soft, -soft, q.y - ${n(BLACK.hall[3])});
  float paid = stripe(q.x - ${n((GATES[0].u + GATES[1].u) / 2)}, ${n((GATES[1].u - GATES[0].u) / 2)}, soft);
  return mix(mix(vec3(0.317, 0.317, 0.296), vec3(0.435, 0.375, 0.30), paid), vec3(0.040, 0.037, 0.034), black);
}

// The ceiling at q, met by a ray that runs in the direction way, seen from above. blur: how far it is blurred along that way and across it.
vec3 hallTop(vec2 q, vec2 way, vec2 blur) {
  float along = length(way * blur) + 0.006, across = length(way.yx * blur) + 0.006;
  float open = stripe(q.x - ${n((SLATS.u0 + SLATS.u1) / 2)}, ${n((SLATS.u1 - SLATS.u0) / 2)}, along) * smoothstep(across, -across, q.y - ${n(SLATS.v1)});
  // Lines of light, one every ${every} m. Where they are blurred wider than that, all is evenly bright.
  vec2 reach = vec2(0.0);
  ${REACH}
  float x = (fract((q.x - ${n(main.u0 + every / 2)}) / ${n(every)} + 0.5) - 0.5) * ${n(every)};
  float line = mix(stripe(x, 0.04, min(along, ${n(every / 2)})), ${n(0.08 / every)}, smoothstep(${n(every * 0.22)}, ${n(every / 2)}, along)) * stripe(q.y - (reach.x + reach.y) * 0.5, (reach.y - reach.x) * 0.5, across);
  vec3 even = vec3(0.111, 0.087, 0.071) * (1.0 - 0.86 * smoothstep(-across, across, q.y - (q.x > ${n(strip[0])} ? ${n(strip[2])} : ${n(strip2[2])}))) + SHINE * hallLamps * line;
  // Slats with small round lamps in rows. Blurred, a lamp is a long spot that lies slanted on its row. Of each row the lamp next to this place counts, or
  // the whole row where the spots run together. a, b: how fast the spot fades along the row, and how slanted it is.
  vec3 slats = vec3(0.046, 0.035, 0.025);
  if (open > 0.01) {
    vec2 k = blur + 0.075;
    k = 1.0 / (k * k);
    float a = dot(way * way, k), b = way.x * way.y * (k.x - k.y) / a, wide = 1.0 / sqrt(a), light = 0.0;
    for (int i = 0; i < ${SPOTS.length}; i++) {
      vec4 row = HSPOTS[i];
      float off = row.x - q.y, x = q.x - b * off - row.y, o = ${LAMP};
      light += exp(-off * off * (k.x * k.y / a)) * mix(exp(-a * o * o), wide * 1.7725 / row.z, smoothstep(0.28, 0.48, wide / row.z));
    }
    slats += WARM * 0.30 * hallLamps * sqrt(k.x * k.y) * light;
  }
  // The dark beam over the columns.
  float beam = stripe(q.y - ROW, 0.45, across) * stripe(q.x + ${n(-(hall.ceiling.beams[0][0] + hall.ceiling.beams[0][1]) / 2)}, ${n((hall.ceiling.beams[0][1] - hall.ceiling.beams[0][0]) / 2)}, along);
  return mix(mix(even, slats, open), vec3(0.013), beam);
}

// The next column from x on in a row, for somebody who walks along the hall (s = 1) or back (s = -1). x and the answer count that way.
float nextColumn(int row, float s, float x) {
${rows.map(({ us }, i) => `  ${i < rows.length - 1 ? `if (row == ${i}) ` : ''}return s > 0.0 ? ${nextOf(us)} : ${nextOf(us.map((u) => 0 - u).reverse())};`).join('\n')}
}

// The columns: the colour of the one a ray meets first, and how much of the ray it stops. best: how far the ray comes.
// go: the way of the ray along the row, always forward, m: the middle of the next column.
vec4 columnSeen(vec3 p, vec3 r, vec2 rough, float best) {
  vec4 seen = vec4(0.0);
  float s = r.x < 0.0 ? -1.0 : 1.0, z = abs(r.z) < 1e-4 ? 1e-4 : r.z, thick = HWIDE / abs(z);
  for (int i = 0; i < ${rows.length}; i++) {
    float row = ROWS[i], near = (row - p.z) / z, from = max(0.0, near - thick), to = min(best, near + thick);
    if (to <= from) continue;
    float go = (p.x + r.x * from) * s, end = (p.x + r.x * to) * s, m = nextColumn(i, s, go - HLONG + 0.02), side = rough.y * from + 0.004;
    float on = smoothstep(-side, side, end - m + HLONG) * smoothstep(-side, side, m + HLONG - go);
    if (on < 0.01) continue;
    float t = go > m - HLONG ? from : (m - HLONG - p.x * s) / max(abs(r.x), 1e-4), h = p.y + r.y * t - HF, soft = rough.x * t + 0.004;
    float red = go > m - HLONG ? 0.0 : stripe(p.z + r.z * t - row, 0.225, side); // the red stripe on its short side
    vec3 white = HWHITE * (0.95 - 0.86 * stripe(h - ${n(JOINT)}, ${n(SLOT)}, soft)); // the black gap runs round the white alone
    seen = vec4(mix(white, vec3(0.115, 0.007, 0.012), red) * smoothstep(-soft, soft, h - 0.2), on);
    best = min(best, t);
  }
  return seen;
}

// The shops and machines with screens that the ray meets, over what lies behind them.
vec3 shinesSeen(vec3 p, vec3 r, vec2 rough, float best, vec3 c) {
  for (int i = 0; i < ${SHINES.length}; i++) {
    vec4 a = SHINEAT[i];
    float away = -dot(r.xz, a.zw), t = dot(p.xz - a.xy, a.zw) / max(away, 1e-3); // it is only seen from its front
    if (away < 1e-3 || t < 0.0 || t > min(best + 4.0, 30.0)) continue;
    vec3 box = SHINEBOX[i];
    float along = dot(p.xz + r.xz * t - a.xy, vec2(-a.w, a.z)), side = rough.y * t / max(away, 0.1) + 0.01, soft = rough.x * t + 0.01;
    c = mix(c, SHINEHUE[i], stripe(along, box.x, side) * stripe(p.y + r.y * t - HF - box.y, box.z, soft));
  }
  return c;
}

// The light that falls from them on a place. The ceiling is not quite matt: over the shop it glows orange.
vec3 shinesOn(vec3 p, vec3 w) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${SHINES.length}; i++) {
    vec4 a = SHINEAT[i];
    vec3 box = SHINEBOX[i], d = vec3(a.x, HF + box.y, a.y) - p;
    float q = dot(d, d);
    if (q > 90.0) continue;
    sum += SHINEHUE[i] * max(0.0, -dot(d.xz, a.zw)) * max(0.0, dot(w, d)) * box.x * box.z / (q * (q + 0.6)) * (1.0 - smoothstep(50.0, 90.0, q));
  }
  return sum * (w.y < -0.5 ? 6.0 : 1.4);
}

// Over the end of the red wall hang the stairs of Pintu C: there it mirrors their black underside and the dark red wall across. a: how much of them.
vec4 stairsSeen(vec3 p, vec3 r, vec2 rough) {
  if (p.z > HS + 0.3 || r.x < 1e-3) return vec4(0.0);
  // So far below them this place lies, and so fast the ray comes closer to them
  float below = max(0.0, HF + ${n(under(UNDER))} - p.y + (${n(UNDER)} - p.x) * ${n(RISE)}), climb = r.y + r.x * ${n(RISE)};
  float up = climb > 1e-3 ? below / climb : 99.0, end = (${n(UNDER)} - p.x) / r.x, t = min(up, end), side = rough.y * t + 0.01;
  if (t < 0.0 || p.y + r.y * t < HF) return vec4(0.0);
  return vec4(up < end ? vec3(0.004) : vec3(0.060, 0.008, 0.010), smoothstep(side, -side, p.z + r.z * t - ${n(STAIR_C.side)}));
}

// What a ray meets that leaves the place p in the direction r. rough: how much the surface blurs it up and down, and to the sides.
vec3 hallSeen(vec3 p, vec3 r, vec2 rough) {
  vec4 stairs = stairsSeen(p, r, rough);
  if (stairs.a > 0.99) return stairs.rgb;
  float upright = 60.0, level = 60.0, t; // how far it is to the next wall, and to the ceiling or the floor
  int what = 0;
  if (r.z > 1e-4) { t = (northWall(p.x) - p.z) / r.z; if (t > 0.0 && t < upright) { upright = t; what = 1; } }
  if (r.z < -1e-4) { t = (southWall(p.x) - p.z) / r.z; if (t > 0.0 && t < upright) { upright = t; what = 2; } }
  if (r.x < -1e-4) {
    // The end of the hall towards Pavilion: the wall beside Pintu E, and the one behind it.
    t = (${n(END.u)} - p.x) / r.x;
    if (t < 0.0 || p.z + r.z * t < ${n(END.v)}) t = (${n(FAR)} - p.x) / r.x;
    if (t > 0.0 && t < upright) { upright = t; what = 1; }
  }
  if (abs(r.y) > 1e-4) { t = ((r.y > 0.0 ? HR : HF) - p.y) / r.y; if (t > 0.0) level = t; }
  float best = min(upright, level);
  vec4 column = columnSeen(p, r, rough, best);
  if (column.a > 0.99) return mix(column.rgb, stairs.rgb, stairs.a);
  // Between the two openings a white wall stands before the red one.
  if (what == 2 && abs(p.x + r.x * upright - ${n((white.u0 + white.u1) / 2)}) < ${n((white.u1 - white.u0) / 2)} && p.z > ${n(white.v + 0.01)}) upright = (${n(white.v)} - p.z) / r.z;
  vec3 c = vec3(0.0);
  // Where the wall meets the ceiling or the floor both show, over the more of the picture the more it is blurred.
  float y = p.y + r.y * upright, wall = smoothstep(rough.x * upright + 0.004, -rough.x * upright - 0.004, r.y > 0.0 ? y - HR : HF - y);
  if (wall < 0.99) {
    vec2 q = p.xz + r.xz * level, way = normalize(r.xz + vec2(1e-5)), blur = rough * level; // way: the ray seen from above
    float rise = max(abs(r.y), 0.02);
    c = r.y > 0.0 ? hallTop(q, way, vec2(blur.x / rise, blur.y)) : hallFloor(q, (blur.x + 0.004) / rise);
  }
  if (wall > 0.01) {
    // White walls with a black foot, and the red wall.
    vec3 q = p + r * upright, up = c;
    vec2 blur = rough * upright;
    float soft = blur.x + 0.004, side = blur.y / max(abs(r.z), 0.1) + 0.004;
    c = HWHITE * smoothstep(-soft, soft, q.y - HF - 0.25);
    if (what == 2) {
      float red = stripe(q.x - ${n((HALL_RED[0] + HALL_RED[1]) / 2)}, ${n((HALL_RED[1] - HALL_RED[0]) / 2)}, side) * (1.0 - stripe(q.x - ${n((white.u0 + white.u1) / 2)}, ${n((white.u1 - white.u0) / 2)}, side));
      if (red > 0.01) c = mix(c, redAt(q.x, q.y - UPPER, blur.x) * 1.3, red);
      // The side of the stairs of Pintu C is of steel, and where they go up through the ceiling there is a dark red wall.
      c = mix(c, vec3(0.165, 0.155, 0.145), stripe(q.x - ${n((UNDER + STAIR_C.mouth) / 2)}, ${n((STAIR_C.mouth - UNDER) / 2)}, side) * smoothstep(soft, -soft, q.y - HF - 2.2));
      c = mix(c, vec3(0.060, 0.008, 0.010), stripe(q.x - ${n((HALL_RED[1] + UNDER) / 2)}, ${n((UNDER - HALL_RED[1]) / 2)}, side));
    }
    c = mix(up, c, wall);
  }
  return mix(mix(shinesSeen(p, r, rough, best, c), column.rgb, column.a), stairs.rgb, stairs.a);
}

// The light that falls on a place: more under the lines of light than under the slats, less where a wall or a column stands on the floor.
float hallLight(vec3 p, vec3 w) {
  float h = p.y - HF, e;
  float dim = stripe(p.x - ${n((SLATS.u0 + SLATS.u1) / 2)}, ${n((SLATS.u1 - SLATS.u0) / 2)}, 2.5) * smoothstep(1.5, -1.5, p.z - ${n(SLATS.v1)});
  if (w.y > 0.5) {
    float gap = 9.0; // to the next column
    for (int i = 0; i < ${rows.length}; i++) {
      float c = min(nextColumn(i, 1.0, p.x) - p.x, nextColumn(i, -1.0, -p.x) + p.x);
      gap = min(gap, length(max(vec2(c - HLONG, abs(p.z - ROWS[i]) - HWIDE), 0.0)));
    }
    e = mix(0.98, 0.84, dim);
    e *= 1.0 - 0.32 * exp(-gap / 0.28) - 0.24 * exp(-abs(HN - p.z) / 0.3);
  } else if (w.y < -0.5) e = 0.42;
  else {
    e = mix(0.57, 0.55, dim) * (0.88 + 0.14 * smoothstep(0.0, 1.8, h));
    // Beside every column under the slats hangs a lamp, 0.65 m from it: right below the black gap it makes a bright spot that gets wider and weaker further down.
    if (w.z < -0.5 && dim > 0.3 && abs(p.z - ROW + HWIDE) < 0.05) {
      float x = nextColumn(0, 1.0, p.x - HLONG - 0.02) - p.x, z = max(0.0, 3.1 - h), q = 0.42 + x * x + z * z;
      e *= 0.6 + 4.0 * z * z * z * z * z / (q * q * q * q);
    }
    // The red wall goes on from the platforms. Up here it is brighter: a row of lamps hangs right before it.
    if (p.z < HS + 0.45) e = mix(e, 0.55 + smoothstep(0.0, 1.2, h) * (0.35 + 0.55 * exp(-sq((HR - 0.5 - p.y) / 1.1)) * (0.8 + 0.2 * cos(p.x * ${n((Math.PI * 2) / SPOTS.at(-1).every)}))), max(0.0, stripe(p.x - ${n((HALL_RED[0] + HALL_RED[1]) / 2)}, ${n((HALL_RED[1] - HALL_RED[0]) / 2)}, 0.05)));
  }
  return e;
}

// What one sees of a surface of the hall, but for what it mirrors: that is asked for later, see seenFrom in mirror.js.
// c: its colour, self: how much it glows, lit: how much light it gets, at: metres along it, e: the look at it.
vec3 hallLook(vec3 c, float self, float lit, int kind, float polish, vec2 at, vec3 p, vec3 w, vec3 e) {
  vec2 tile = at / (kind == 6 ? vec2(1.2, 0.9) : vec2(0.6)); // which tile of the floor, or which panel: see open.js
  if (w.y > 0.5 && kind == 6) {
    // Fine grains in the pale floor, as far away as one dot of the screen is smaller than they are.
    float one = length(vFar) * 0.0009 / max(dot(-e, w), 0.05), near = 1.0 - smoothstep(0.0015, 0.012, one);
    if (near > 0.0) {
      vec2 m = tile * 0.6;
      float level = log2(one * 4.0 * float(textureSize(uNoise, 0).x));
      c *= 1.0 + near * ((textureLod(uNoise, m * 3.1, level).r - 0.5) * 0.55 + (textureLod(uNoise, m.yx * 5.3 + 0.41, level).r - 0.5) * 0.45);
    }
  }
  if (w.y > 0.5 && kind == 1) {
    // The grey stone before the gates is cloudy, and every tile was cut from another place.
    vec2 own = floor(tile);
    vec4 cloud = textureLod(uNoise, at * 0.045 + hash(vec3(own, 4.0)) * 0.05, max(0.0, log2(length(vFar) * 0.0009 / max(dot(-e, w), 0.05) * 0.045 * float(textureSize(uNoise, 0).x))));
    c *= 1.0 + (cloud.b - 0.5) * 0.55 + (cloud.g - 0.5) * 0.25 + (hash(vec3(own, 6.0)) - 0.5) * 0.16;
  }
  vec3 glow = c * (self * 2.4 + (WARM * hallLight(p, w) + shinesOn(p, w)) * lit / 0.84);
  if (self > 0.02 || polish < 0.001) return glow;
  float dark = 1.0 - smoothstep(0.08, 0.25, dot(c, vec3(0.3, 0.6, 0.1))), rough, base, share, most = 0.42; // what is not polished never becomes a mirror
  vec3 tint = vec3(1.0);
  if (kind == 5) {
    // Brushed steel is a blurred mirror in its own colour, also where it looks up.
    rough = 0.10;
    base = 0.55;
    most = 0.9;
    hallLamps = 4.0;
    share = clamp(polish * 2.0, 0.0, 1.0);
    tint = c * 1.9;
  } else if (w.y > 0.5) {
    // No tile lies quite like the one beside it.
    tile = floor(tile);
    w.xz += (vec2(hash(vec3(tile, 2.0)), hash(vec3(tile, 7.0))) - 0.5) * mix(0.003, 0.004, dark);
    rough = mix(kind == 1 ? 0.026 : 0.10, 0.040, dark); // the grey stone before the gates is polished: every line of light shows in it
    base = mix(0.035, 0.045, dark);
    if (kind == 1) hallLamps = 2.4;
    most = mix(0.42, 0.15, dark); // the black stone is matt: in the film a white wall hardly shows in it, the lamps do
    share = mix(clamp(polish * (kind == 6 ? 4.0 : 2.0), 0.0, 1.0), 1.0, dark);
  } else if (abs(w.y) < 0.5 && (kind == 6 || kind == 11)) {
    // Enamel is glossy, but no panel of a wall is quite flat: the lines of light in it are wavy. Those of the columns are even, see SMOOTH in fittings.js.
    if (vInfo.w < 0.5) {
      vec2 panel = floor(tile), turn = vec2(hash(vec3(panel, 2.0)), hash(vec3(panel, 7.0))) - 0.5, bend = fract(tile) - 0.5;
      turn = turn * 0.014 + bend * 0.020 + 0.006 * sin(at.yx * vec2(4.1, 5.3) + turn * 9.0) + 0.0025 * sin(at.yx * vec2(9.7, 13.1) + turn.yx * 9.0);
      w += vec3(-w.z, 0.0, w.x) * turn.x + vec3(0.0, turn.y, 0.0);
    }
    rough = 0.003 + 0.001 * vInfo.w + 0.00006 * length(vFar) / max(dot(-e, w), 0.06); // far away the waves are smaller than a dot of the screen
    base = 0.055;
    most = 0.62;
    hallLamps = 5.0; // a lamp is so much brighter than a white wall that it stays white in it
    share = clamp(polish * 4.0, 0.0, 1.0);
  } else return glow;
  w = normalize(w);
  float fres = min(base + (1.0 - base) * pow(1.0 - max(dot(-e, w), 0.0), 5.0), most) * share * (1.0 - rough * 3.0);
  seenFrom = p + w * 0.002;
  hallRay = reflect(e, w);
  // Something not quite polished blurs a flat look much more up and down than to the sides: lamps become long streaks.
  hallRough = vec2(rough, w.y > 0.5 ? rough * max(hallRay.y, 0.12) : rough);
  seenShare = tint * fres;
  return glow * (1.0 - fres);
}
`;
