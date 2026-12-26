// People: one body shape per kind of person, moved by the graphics card. Every person has a
// place, a direction, a pose and colours, so hundreds can be drawn in one go.

import * as THREE from 'three';
import { tune } from '../world/shade.js';
import { RATIO } from './avatar-dress.js';

const SKIN = 0, HAIR = 1, TOP = 2, BOTTOM = 3, SHOE = 4, DARK = 5, WHITE = 6, BAG = 7;
const ROOT = 0, HEAD = 1, ARM_L = 2, HAND_L = 3, ARM_R = 4, HAND_R = 5, LEG_L = 6, FOOT_L = 7, LEG_R = 8, FOOT_R = 9;

// How finely a body is made: for people right here, for some metres away, and for further away.
export const FINE = 0, PLAIN = 1, SMALL = 2;

class Body {
  constructor(level = FINE) {
    this.level = level;
    this.pos = [];
    this.dir = [];
    this.part = [];
    this.idx = [];
  }

  // Rings of [y, half depth, half width, x, z], joined into a smooth tube.
  // fine: too small to be seen from further away.
  loft(rings, part, slot, sides = 8, { lid = true, round = 1, fine = false } = {}) {
    if (this.level && fine) return;
    if (this.level === PLAIN) {
      sides = Math.max(5, Math.round(sides * 0.52));
      rings = rings.filter((_, i) => i === 0 || i === rings.length - 1 || rings.length < 4 || i % 2 === 1);
    }
    if (this.level) {
      // With fewer corners it has to be a little wider to look as wide.
      const wide = 1 / Math.sqrt(Math.sin((2 * Math.PI) / sides) / ((2 * Math.PI) / sides));
      rings = rings.map(([y, a, b, ...at]) => [y, a * wide, b * wide, ...at]);
    }
    const n = this.pos.length / 3;
    rings.forEach(([y, a, b, x = 0, z = 0], r) => {
      const next = rings[Math.min(rings.length - 1, r + 1)], prev = rings[Math.max(0, r - 1)];
      const slope = (prev[1] - next[1]) / (Math.abs(next[0] - prev[0]) || 1);
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * Math.PI * 2;
        let c = Math.cos(t), s = Math.sin(t);
        if (round !== 1) [c, s] = [Math.sign(c) * Math.abs(c) ** round, Math.sign(s) * Math.abs(s) ** round];
        this.pos.push(x + c * a, y, z + s * b);
        const l = Math.hypot(Math.cos(t) / a, Math.sin(t) / b) || 1;
        const ny = slope * Math.sign(next[0] - prev[0] || 1);
        const m = Math.hypot(1, ny);
        this.dir.push(Math.cos(t) / a / l / m, ny / m, Math.sin(t) / b / l / m);
        this.part.push(part, slot);
        if (r && i) {
          const k = n + r * (sides + 1) + i, q = k - sides - 1;
          if (rings[r][0] > rings[r - 1][0]) this.idx.push(q - 1, k - 1, k, q - 1, k, q);
          else this.idx.push(q - 1, k, k - 1, q - 1, q, k);
        }
      }
    });
    if (lid) {
      for (const [r, up] of [[0, rings[0][0] > rings[rings.length - 1][0]], [rings.length - 1, rings[0][0] < rings[rings.length - 1][0]]]) {
        const [y, a, b, x = 0, z = 0] = rings[r];
        const m = this.pos.length / 3;
        this.pos.push(x, y, z);
        this.dir.push(0, up ? 1 : -1, 0);
        this.part.push(part, slot);
        for (let i = 0; i <= sides; i++) {
          const t = (i / sides) * Math.PI * 2;
          this.pos.push(x + Math.cos(t) * a, y, z + Math.sin(t) * b);
          this.dir.push(0, up ? 1 : -1, 0);
          this.part.push(part, slot);
          if (i) this.idx.push(m, up ? m + i + 1 : m + i, up ? m + i : m + i + 1);
        }
      }
    }
  }

  ball(x, y, z, a, h, b, part, slot, { from = 0, to = 1, sides = 9, rows = 6, fine = false } = {}) {
    if (this.level && fine) return;
    const rings = [];
    for (let i = 0; i <= rows; i++) {
      const t = Math.PI * (from + (to - from) * (i / rows));
      const s = Math.max(0.04, Math.sin(t));
      rings.push([y - Math.cos(t) * h, a * s, b * s, x, z]);
    }
    this.loft(rings, part, slot, sides, { lid: false });
  }
}

// forward is +x, right is +z, feet at y = 0
function person({ hood = false, dress = false, long = false, bag = false, cap = false, shorts = false, slim = hood || dress || long }, level) {
  if (level === SMALL) return outline(dress);
  const b = new Body(level);
  const w = slim ? 0.92 : 1;
  // Upper body: hips, waist, chest, round shoulders
  const chest = slim ? 0.122 : 0.116;
  b.loft([[0.835, 0.122, 0.182 * w, 0.002], [0.9, 0.124, 0.178 * w, 0.002], [1.0, 0.109, 0.155 * w], [1.08, 0.1, 0.142 * w], [1.18, 0.108, 0.153 * w], [1.27, chest, 0.168 * w, 0.004], [1.35, 0.112, 0.182 * w], [1.405, 0.096, 0.178 * w, -0.004], [1.44, 0.078, 0.145 * w, -0.008], [1.47, 0.062, 0.092, -0.008], [1.482, 0.055, 0.066, -0.006]], ROOT, TOP, 12);
  if (!hood) b.loft([[1.43, 0.056, 0.058, -0.008], [1.49, 0.05, 0.052, -0.004], [1.545, 0.052, 0.052, 0.002]], ROOT, SKIN, 9, { lid: false });
  if (!dress) b.loft([[0.76, 0.07, 0.12 * w], [0.8, 0.094, 0.15 * w], [0.86, 0.106, 0.158 * w], [0.95, 0.1, 0.142 * w]], ROOT, BOTTOM, 12);
  // Head: chin, jaw, cheeks, forehead, crown
  b.loft([[1.512, 0.026, 0.024, 0.058], [1.524, 0.05, 0.04, 0.042], [1.545, 0.072, 0.055, 0.026], [1.575, 0.086, 0.066, 0.014], [1.61, 0.092, 0.072, 0.008], [1.65, 0.097, 0.0755, 0.002], [1.69, 0.095, 0.074, -0.004], [1.722, 0.08, 0.063, -0.008], [1.742, 0.05, 0.04, -0.01]], HEAD, SKIN, 14);
  b.loft([[1.594, 0.012, 0.0165, 0.1], [1.606, 0.021, 0.0155, 0.101], [1.63, 0.014, 0.0085, 0.097], [1.655, 0.005, 0.006, 0.096]], HEAD, SKIN, 6, { fine: true });
  if (!hood) for (const s of [-1, 1]) b.ball(0.0, 1.615, s * 0.0765, 0.02, 0.031, 0.011, HEAD, SKIN, { sides: 6, rows: 4, fine: true });
  if (hood) {
    // A headscarf around the face, over the shoulders and the chest.
    b.loft([[1.5, 0.074, 0.07, 0.022], [1.53, 0.098, 0.083, 0.008], [1.6, 0.108, 0.093, -0.012], [1.67, 0.112, 0.094, -0.014], [1.73, 0.1, 0.082, -0.012], [1.765, 0.066, 0.055, -0.012], [1.775, 0.02, 0.02, -0.012]], HEAD, HAIR, 14);
    b.loft([[1.52, 0.05, 0.042, 0.048], [1.55, 0.066, 0.053, 0.038], [1.61, 0.074, 0.06, 0.032], [1.66, 0.072, 0.058, 0.03], [1.69, 0.05, 0.044, 0.036]], HEAD, SKIN, 12);
    b.loft([[1.22, 0.142, 0.168], [1.32, 0.14, 0.192], [1.4, 0.116, 0.19], [1.45, 0.092, 0.142], [1.5, 0.084, 0.09, 0.006], [1.545, 0.09, 0.08, 0.008]], ROOT, HAIR, 13);
  } else {
    b.loft([[1.565, 0.05, 0.068, -0.046], [1.6, 0.074, 0.079, -0.03], [1.645, 0.09, 0.0835, -0.018], [1.685, 0.1, 0.084, -0.009], [1.725, 0.098, 0.078, -0.003], [1.755, 0.076, 0.061, -0.002], [1.772, 0.036, 0.032, -0.004]], HEAD, HAIR, 13);
    if (long) b.loft([[1.33, 0.024, 0.06, -0.098], [1.42, 0.042, 0.088, -0.09], [1.52, 0.055, 0.094, -0.066], [1.62, 0.07, 0.091, -0.036], [1.68, 0.07, 0.085, -0.02]], HEAD, HAIR, 10);
    if (cap) {
      b.loft([[1.665, 0.108, 0.09, -0.004], [1.7, 0.108, 0.09, -0.004], [1.745, 0.094, 0.078, -0.004], [1.775, 0.05, 0.042, -0.004]], HEAD, BAG, 12);
      b.loft([[1.668, 0.066, 0.07, 0.118], [1.678, 0.064, 0.068, 0.114]], HEAD, BAG, 10);
    }
  }
  // Arms: a round shoulder, sleeve, elbow, forearm, hand with thumb
  for (const [s, arm, hand] of [[-1, ARM_L, HAND_L], [1, ARM_R, HAND_R]]) {
    const z = s * 0.198 * w;
    const sleeve = hood || dress;
    const out = (k) => z + s * k;
    b.loft([[1.1, 0.037, 0.036, 0.002, out(0.016)], [1.2, 0.043, 0.041, 0, out(0.012)], [1.3, 0.047, 0.044, 0, out(0.004)]], arm, sleeve ? TOP : SKIN, 9);
    b.loft([[sleeve ? 1.1 : 1.195, sleeve ? 0.046 : 0.054, sleeve ? 0.045 : 0.053, 0, out(0.013)], [1.3, 0.056, 0.053, 0, out(0.003)], [1.37, 0.06, 0.054, -0.002, out(-0.006)], [1.415, 0.05, 0.046, -0.004, out(-0.02)], [1.44, 0.026, 0.026, -0.006, out(-0.034)]], arm, TOP, 9);
    b.ball(0.0, 1.13, out(0.016), 0.038, 0.04, 0.037, hand, sleeve ? TOP : SKIN, { sides: 8, rows: 4, fine: true });
    b.loft([[0.885, 0.026, 0.021, 0.004, out(0.024)], [0.96, 0.032, 0.028, 0.003, out(0.022)], [1.06, 0.04, 0.036, 0, out(0.018)], [1.13, 0.038, 0.036, 0, out(0.016)]], hand, sleeve ? TOP : SKIN, 9);
    b.loft([[0.785, 0.02, 0.01, 0.018, out(0.014)], [0.82, 0.036, 0.0145, 0.012, out(0.018)], [0.86, 0.037, 0.0165, 0.007, out(0.022)], [0.9, 0.024, 0.0185, 0.004, out(0.024)]], hand, SKIN, 8);
    b.loft([[0.815, 0.008, 0.008, 0.05, out(0.006)], [0.85, 0.012, 0.011, 0.04, out(0.012)], [0.875, 0.011, 0.01, 0.024, out(0.018)]], hand, SKIN, 6, { fine: true });
  }
  // Legs and shoes
  for (const [s, leg, foot] of [[-1, LEG_L, FOOT_L], [1, LEG_R, FOOT_R]]) {
    const z = s * 0.082;
    b.loft([[0.47, 0.058, 0.056, 0, z], [0.6, 0.069, 0.067, 0, z], [0.72, 0.08, 0.075, 0, z], [0.81, 0.088, 0.077, 0, z * 0.95], [0.88, 0.078, 0.066, 0, z * 0.88]], leg, dress ? TOP : BOTTOM, 10);
    b.ball(0.004, 0.49, z, 0.057, 0.058, 0.055, foot, shorts ? SKIN : dress ? TOP : BOTTOM, { sides: 9, rows: 4 });
    if (shorts) {
      b.loft([[0.08, 0.032, 0.03, -0.005, z], [0.2, 0.04, 0.036, -0.01, z], [0.34, 0.054, 0.046, -0.014, z], [0.49, 0.05, 0.049, 0, z]], foot, SKIN, 9);
      b.loft([[0.43, 0.074, 0.072, 0, z], [0.6, 0.077, 0.074, 0, z]], leg, BOTTOM, 10);
    } else b.loft([[0.055, 0.058, 0.051, 0.002, z], [0.16, 0.05, 0.047, -0.006, z], [0.32, 0.055, 0.05, -0.01, z], [0.49, 0.057, 0.055, 0, z]], foot, dress ? TOP : BOTTOM, 10);
    b.loft([[0.012, 0.136, 0.047, 0.046, z], [0.045, 0.133, 0.046, 0.044, z], [0.068, 0.11, 0.042, 0.03, z], [0.088, 0.07, 0.04, 0.004, z], [0.115, 0.046, 0.041, -0.012, z]], foot, SHOE, 11);
    b.loft([[-0.004, 0.139, 0.05, 0.046, z], [0.02, 0.141, 0.051, 0.046, z]], foot, WHITE, 11);
  }
  if (dress) b.loft([[0.1, 0.185, 0.205], [0.4, 0.165, 0.19], [0.7, 0.142, 0.175], [0.98, 0.118, 0.156], [1.05, 0.104, 0.144]], ROOT, BOTTOM, 14);
  if (dress) b.loft([[0.48, 0.178, 0.203], [0.75, 0.152, 0.186], [1.0, 0.124, 0.162], [1.1, 0.104, 0.146]], ROOT, TOP, 14);
  if (bag) {
    b.loft([[0.95, 0.052, 0.112, -0.17], [0.97, 0.078, 0.134, -0.178], [1.08, 0.092, 0.144, -0.183], [1.28, 0.084, 0.14, -0.176], [1.38, 0.064, 0.118, -0.163], [1.425, 0.03, 0.075, -0.15]], ROOT, BAG, 14, { round: 0.62 });
    b.loft([[0.985, 0.03, 0.098, -0.262], [1.0, 0.04, 0.11, -0.262], [1.14, 0.036, 0.107, -0.26], [1.17, 0.016, 0.085, -0.258]], ROOT, BAG, 10, { round: 0.6 });
    for (const s of [-1, 1]) b.loft([[1.03, 0.112, 0.021, 0.004, s * 0.118], [1.18, 0.121, 0.022, 0.004, s * 0.108], [1.3, 0.13, 0.024, 0.004, s * 0.1], [1.39, 0.118, 0.025, 0.0, s * 0.097], [1.44, 0.088, 0.024, -0.008, s * 0.092], [1.462, 0.05, 0.022, -0.016, s * 0.088]], ROOT, BAG, 8, { round: 0.8 });
  }
  return b;
}

// Somebody far away: the same outline and movements with as few corners as possible.
function outline(dress) {
  const b = new Body(SMALL), open = { lid: false };
  b.loft([[0.84, 0.118, 0.17], [1.08, 0.1, 0.142], [1.36, 0.112, 0.18], [1.47, 0.05, 0.075, -0.008]], ROOT, TOP, 5, open);
  b.loft([[1.46, 0.045, 0.045], [1.57, 0.086, 0.066, 0.014], [1.7, 0.088, 0.07, 0.004]], HEAD, SKIN, 5, open);
  b.loft(dress ? [[1.4, 0.105, 0.17], [1.52, 0.092, 0.083, -0.008], [1.68, 0.112, 0.094, -0.014], [1.775, 0.03, 0.03, -0.012]] : [[1.585, 0.06, 0.076, -0.036], [1.7, 0.1, 0.082, -0.008], [1.772, 0.036, 0.032, -0.004]], HEAD, HAIR, 5, open);
  for (const [s, arm, hand] of [[-1, ARM_L, HAND_L], [1, ARM_R, HAND_R]]) {
    b.loft([[1.11, 0.042, 0.04, 0, s * 0.206], [1.42, 0.054, 0.05, 0, s * 0.186]], arm, TOP, 4, open);
    b.loft([[0.79, 0.03, 0.018, 0.01, s * 0.216], [1.13, 0.039, 0.036, 0, s * 0.212]], hand, dress ? TOP : SKIN, 4, open);
  }
  for (const [s, leg, foot] of [[-1, LEG_L, FOOT_L], [1, LEG_R, FOOT_R]]) {
    const z = s * 0.082;
    if (!dress) b.loft([[0.47, 0.059, 0.057, 0, z], [0.88, 0.084, 0.072, 0, z * 0.92]], leg, BOTTOM, 4, open);
    b.loft([[0.05, 0.053, 0.049, 0, z], [0.49, 0.057, 0.055, 0, z]], foot, BOTTOM, 4, open);
    b.loft([[0, 0.136, 0.048, 0.046, z], [0.1, 0.06, 0.042, 0, z]], foot, SHOE, 4, open);
  }
  if (dress) {
    b.loft([[0.1, 0.185, 0.205], [0.98, 0.118, 0.156]], ROOT, BOTTOM, 6, open);
    b.loft([[0.48, 0.178, 0.203], [1.1, 0.104, 0.146]], ROOT, TOP, 6, open);
  }
  return b;
}

// Every shape is made once. All groups of people use the same lists.
const made = new Map();
function shapeOf(shape, level) {
  const key = JSON.stringify([shape, level]);
  if (!made.has(key)) {
    const { pos, dir, part, idx } = person(shape, level), small = (list) => new THREE.BufferAttribute(Int8Array.from(list, (v) => Math.round(v * 127)), 4, true);
    const four = []; // directions in groups of four, as graphics chips like them
    for (let i = 0; i < dir.length; i += 3) four.push(dir[i], dir[i + 1], dir[i + 2], 0);
    made.set(key, { position: new THREE.Float32BufferAttribute(pos, 3), normal: small(four), aPart: new THREE.Float32BufferAttribute(part, 2), index: new THREE.Uint16BufferAttribute(idx, 1) });
  }
  const { index, ...attributes } = made.get(key), g = new THREE.InstancedBufferGeometry();
  for (const k in attributes) g.setAttribute(k, attributes[k]);
  g.setIndex(index);
  return g;
}

const MOVE = /* glsl */ `
attribute vec2 aPart; // which limb, which colour
attribute vec4 iAt; // x, y, z, direction
attribute vec4 iPose; // step, stride (0 stand, 1 walk, 2 run), sit, in the air
attribute vec3 iTop, iBottom, iSkin, iHair;
varying vec3 vPaint, vBody; flat varying vec2 vSlot;
vec3 bend(vec3 p, vec3 o, float a) {
  float c = cos(a), s = sin(a);
  p -= o;
  return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z) + o;
}
vec3 pose(vec3 p, bool place) {
  float part = aPart.x;
  float t = iPose.x, stride = iPose.y, sit = iPose.z, air = iPose.w;
  float run = clamp(stride - 1.0, 0.0, 1.0), go = min(stride, 1.0);
  bool left = part < 3.5 ? part > 1.5 : (part > 5.5 && part < 7.5);
  float side = left ? 1.0 : -1.0;
  float k = place ? 1.0 : 0.0;
  if (part > 5.5) {
    float wave = sin(t) * side;
    float hip = wave * go * mix(0.46, 0.85, run) + run * 0.16;
    float back = max(0.0, cos(t) * side);
    float knee = -(0.10 * go + back * go * mix(0.85, 1.75, run) + run * 0.25);
    hip = mix(hip, left ? 0.75 : -0.15, air);
    knee = mix(knee, left ? -1.15 : -0.55, air);
    hip = mix(hip, 1.50, sit);
    knee = mix(knee, -1.52, sit);
    if (part > 8.5 || (part > 6.5 && part < 7.5)) p = bend(p, vec3(0.0, 0.49, 0.0) * k, knee);
    p = bend(p, vec3(0.0, 0.90, 0.0) * k, hip);
  } else if (part > 1.5) {
    float wave = -sin(t) * side;
    float shoulder = wave * go * mix(0.42, 0.95, run) + 0.03;
    float elbow = 0.12 + go * mix(0.18, 1.45, run);
    shoulder = mix(shoulder, left ? 0.9 : -0.5, air);
    elbow = mix(elbow, 0.7, air);
    shoulder = mix(shoulder, 0.55, sit);
    elbow = mix(elbow, 0.95, sit);
    float o = side * -0.2;
    if ((part > 2.5 && part < 3.5) || part > 4.5) p = bend(p, vec3(0.0, 1.13, 0.0) * k, elbow);
    p = bend(p, vec3(0.0, 1.41, 0.0) * k, shoulder);
  }
  if (part < 5.5) {
    // The upper body leans into a run and breathes while standing.
    p = bend(p, vec3(0.0, 0.92, 0.0) * k, -(run * 0.17 + go * 0.03) * (1.0 - sit) - air * 0.08);
    if (part > 0.5 && part < 1.5) p = bend(p, vec3(0.0, 1.5, 0.0) * k, run * 0.12);
  }
  if (place) {
    p.y += abs(cos(t)) * go * mix(0.035, 0.09, run) - go * mix(0.03, 0.075, run);
    p.y -= sit * 0.44;
    p.y += (1.0 - go) * (1.0 - sit) * sin(uTime * 1.7 + iAt.x) * 0.004 * step(0.8, p.y);
    p *= ${(1 / RATIO).toFixed(4)}; // as small beside everything as the avatar, but on a seat of the same height
    p.y += sit * ${(0.46 * (1 - 1 / RATIO)).toFixed(4)};
  }
  float c = cos(iAt.w), s = sin(iAt.w);
  return vec3(p.x * c - p.z * s, p.y, p.z * c + p.x * s);
}
`;

// The crowd's two materials are made when somebody asks for them: the person you control has its own (see avatar.js), so with no crowd the
// program for them is not built or warmed up at all.
export function peopleMaterials() {
  const light = { value: 0 }; // light inside trains and stations
  let body = null, shadow = null;
  return {
    light,
    get body() {
      return (body ??= bodyMaterial(light));
    },
    get shadow() {
      return (shadow ??= shadowMaterial());
    },
  };
}

function bodyMaterial(light) {
  return tune(new THREE.MeshLambertMaterial(), 'people', {
    vertexTop: MOVE,
    normal: 'objectNormal = pose(objectNormal, false);',
    vertex: `vBody = position; vSlot = vec2(aPart.y, fract(dot(iTop, vec3(12.98, 78.23, 37.72)) * 43.75));
      transformed = pose(transformed, true) + iAt.xyz;
      float slot = aPart.y;
      vPaint = slot < 0.5 ? iSkin : slot < 1.5 ? iHair : slot < 2.5 ? iTop : slot < 3.5 ? iBottom : slot < 4.5 ? vec3(0.16, 0.15, 0.16) : slot < 5.5 ? vec3(0.07, 0.05, 0.05) : slot < 6.5 ? vec3(0.86) : vec3(0.13, 0.26, 0.38);`,
    top: `varying vec3 vPaint, vBody; flat varying vec2 vSlot; uniform float uInside;
      // Face, clothes and folds are painted from the place on the body.
      vec3 dressed(vec3 c) {
        vec3 b = vBody;
        int slot = int(vSlot.x + 0.5);
        float side = abs(b.z), fine = 1.0 - smoothstep(0.002, 0.012, fwidth(b.y));
        vec4 n = texture2D(uNoise, vec2(b.z * 1.4 + b.x * 0.9, b.y * 0.45)), m = texture2D(uNoise, vec2(b.x + b.z, b.y) * 3.1);
        if (slot == 0) {
          c *= 0.95 + 0.1 * n.g;
          if (b.y > 1.5 && b.x > 0.04) {
            // eyes, brows, lips, a little colour in the cheeks
            float open = length(vec2((side - 0.031) / 0.0135, (b.y - 1.632) / 0.0062));
            float iris = length(vec2(side - 0.031, b.y - 1.632));
            vec3 eye = mix(vec3(0.62, 0.6, 0.57), vec3(0.025, 0.014, 0.01), smoothstep(0.0066, 0.0052, iris));
            c = mix(c, c * vec3(1.06, 0.80, 0.78), smoothstep(0.03, 0.0, length(vec2(side - 0.042, b.y - 1.588))) * 0.5);
            c *= 1.0 - 0.35 * smoothstep(0.03, 0.012, length(vec2((side - 0.031) * 0.8, b.y - 1.639)));
            c = mix(c, vec3(0.02), smoothstep(1.35, 1.05, open) * step(1.632, b.y) * 0.8);
            c = mix(c, eye, smoothstep(1.08, 0.92, open));
            float brow = smoothstep(0.0046, 0.0022, abs(b.y - 1.6555 + (side - 0.03) * (side - 0.03) * 5.0)) * smoothstep(0.012, 0.018, side) * smoothstep(0.052, 0.044, side);
            c = mix(c, vec3(0.018, 0.012, 0.01), brow * 0.85);
            float lips = length(vec2(b.z / 0.0235, (b.y - 1.5655) / 0.0072));
            c = mix(c, c * vec3(0.82, 0.46, 0.44), smoothstep(1.1, 0.7, lips));
            c *= 1.0 - 0.5 * smoothstep(0.0014, 0.0004, abs(b.y - 1.5655)) * smoothstep(0.024, 0.018, side);
          }
          return c;
        }
        if (slot == 1) return c * (0.72 + 0.55 * texture2D(uNoise, vec2(b.z * 5.0 + b.x * 3.0, b.y * 0.8)).r);
        if (slot == 2) {
          // Shirts: some striped, some checked, some batik
          float k = vSlot.y;
          if (k > 0.70 && k < 0.80) c *= mix(1.0, 0.45, band(b.y / 0.06, 0.0, 0.42, fwidth(b.y) / 0.06));
          else if (k > 0.80 && k < 0.90) c *= mix(1.0, 0.72, band(b.y / 0.05, 0.0, 0.4, fwidth(b.y) / 0.05)) * mix(1.0, 0.72, band((b.z + b.x) / 0.05, 0.0, 0.4, fwidth(b.z + b.x) / 0.05));
          else if (k > 0.90) c = mix(c, c.gbr * 0.8 + 0.05, smoothstep(0.52, 0.6, m.g) * fine);
          c *= 1.0 - 0.25 * smoothstep(1.462, 1.47, b.y);
          c *= 1.0 - 0.3 * fine * (once(b.y, 1.199, 1.203, fwidth(b.y)) * step(0.16, side) + once(b.y, 0.852, 0.856, fwidth(b.y)));
          return c * (0.87 + 0.26 * n.g);
        }
        if (slot == 3) {
          // Trousers: belt, side seams, folds behind the knees
          c *= 1.0 - 0.45 * once(b.y, 0.915, 0.945, fwidth(b.y));
          c *= 1.0 - 0.3 * fine * smoothstep(0.004, 0.001, abs(b.x)) * step(0.06, side);
          return c * (0.76 + 0.34 * n.g + 0.16 * m.r) * (0.84 + 0.16 * smoothstep(0.0, 0.075, side));
        }
        if (slot == 7) {
          c *= 0.82 + 0.3 * n.g;
          if (b.x < -0.1) c *= 1.0 - 0.55 * fine * max(once(abs(b.y - 1.315), 0.0, 0.0035, fwidth(b.y)), once(abs(b.y - 1.13), 0.0, 0.003, fwidth(b.y)));
          return c;
        }
        return c * (0.9 + 0.2 * m.r);
      }`,
    color: 'diffuseColor.rgb = dressed(lin(vPaint));',
    light: `{
      vec3 wn = transpose(mat3(viewMatrix)) * normal;
      totalEmissiveRadiance += diffuseColor.rgb * (vec3(1.0, 0.68, 0.36) * lampAt(cameraPosition + vFar) * (0.65 + 0.35 * wn.y) + vec3(0.62, 0.63, 0.64) * uInside * (0.72 + 0.42 * wn.y));
    }`,
    uniforms: { uInside: light },
  });
}

function shadowMaterial() {
  return tune(new THREE.MeshDepthMaterial(), 'people-shadow', { vertexTop: MOVE.replace('varying vec3 vPaint, vBody; flat varying vec2 vSlot;', ''), vertex: 'transformed = pose(transformed, true) + iAt.xyz;' });
}

export const SHAPES = [{}, { hood: true, dress: true }, { long: true }, { shorts: true, long: true }];
export const PLAYER_SHAPE = { bag: true, cap: false };

const TOPS = [0xe9e4da, 0x2e4a73, 0x8f2f2c, 0x3f6b4f, 0xd8a13a, 0x5a5f66, 0x7a5c8c, 0xc9d6df, 0x1f2126, 0xc46a4a, 0x46828a, 0xead3c4];
const BOTTOMS = [0x2c3444, 0x1e1f22, 0x4a4f58, 0x6b5a44, 0x384a63, 0x8a7d68];
const SKINS = [0xc68f68, 0xa87450, 0xd9a985, 0x8a5a3c, 0xe3b999, 0xb98360];
const SCARVES = [0x8d9db5, 0xd9b7b0, 0x2b2c33, 0x6c8f86, 0xb58aa5, 0xe6ddd0, 0x7b3b46, 0x3f5a7d];
const HAIRS = [0x17120f, 0x241a14, 0x33241a];

const HIDDEN = -9000; // whoever is not needed waits this deep

const put = (a, i, hex) => {
  a[i] = (hex >> 16) & 255;
  a[i + 1] = (hex >> 8) & 255;
  a[i + 2] = hex & 255;
};

// A group of people that all share one body shape. row: eight numbers for each of them, see set().
export class Crowd {
  constructor(scene, shape, max, materials, { shadows = true, level = FINE } = {}) {
    this.max = max;
    this.row = new Float32Array(max * 8);
    this.clothes = new Uint8Array(max * 16);
    const g = shapeOf(shape, level);
    const rows = (this.rows = new THREE.InstancedInterleavedBuffer(this.row, 8)), colors = (this.colors = new THREE.InstancedInterleavedBuffer(this.clothes, 16));
    rows.setUsage(THREE.DynamicDrawUsage);
    ['iAt', 'iPose'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(rows, 4, i * 4)));
    ['iTop', 'iBottom', 'iSkin', 'iHair'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(colors, 4, i * 4, true)));
    g.boundingSphere = new THREE.Sphere();
    this.mesh = new THREE.Mesh(g, materials.body);
    this.mesh.customDepthMaterial = materials.shadow;
    this.mesh.castShadow = shadows;
    this.mesh.receiveShadow = shadows;
    for (let i = 0; i < max; i++) this.hide(i);
    this.show(0);
    scene.add(this.mesh);
  }

  dress(i, { top, bottom, skin, hair }) {
    [top, bottom, skin, hair].forEach((hex, k) => put(this.clothes, i * 16 + k * 4, hex));
    this.colors.needsUpdate = true;
  }

  // Everyone is placed relative to the group's own position, which keeps numbers small.
  set(i, x, y, z, turn, step = 0, stride = 0, sit = 0, air = 0) {
    const a = this.row, k = i * 8;
    a[k] = x;
    a[k + 1] = y;
    a[k + 2] = z;
    a[k + 3] = turn;
    a[k + 4] = step;
    a[k + 5] = stride;
    a[k + 6] = sit;
    a[k + 7] = air;
  }

  hide(i) {
    this.row[i * 8 + 1] = HIDDEN;
  }

  // Draws the first n. If nobody of them is anywhere, or all are out of the picture, that costs nothing.
  show(n) {
    const { mesh, row, rows } = this;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < n * 8; k += 8) {
      const x = row[k], y = row[k + 1], z = row[k + 2];
      if (y === HIDDEN) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    mesh.visible = x1 >= x0;
    if (!mesh.visible) return;
    const { boundingSphere: ball } = mesh.geometry;
    ball.center.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.9, (z0 + z1) / 2);
    ball.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 1.6;
    mesh.geometry.instanceCount = n;
    rows.clearUpdateRanges();
    rows.addUpdateRange(0, n * 8);
    rows.needsUpdate = true;
  }
}

// Some people of every shape, already dressed. outfits: the clothes of each.
export function manyPeople(scene, max, materials, options) {
  const share = [0.4, 0.3, 0.18, 0.12];
  return SHAPES.map((s, k) => {
    const crowd = new Crowd(scene, s, Math.max(1, Math.ceil(max * share[k])), materials, options);
    crowd.outfits = Array.from({ length: crowd.max }, (_, i) => {
      const r = (n) => Math.floor(Math.abs(Math.sin((i + 1) * 12.9898 + k * 78.233 + n * 37.719) * 43758.5453) % 1 * 1000);
      return {
        top: k === 1 ? SCARVES[r(4) % SCARVES.length] : TOPS[r(1) % TOPS.length], bottom: k === 1 ? (r(5) % 2 ? SCARVES[r(4) % SCARVES.length] : BOTTOMS[r(2) % BOTTOMS.length]) : BOTTOMS[r(2) % BOTTOMS.length],
        skin: SKINS[r(3) % SKINS.length], hair: k === 1 ? SCARVES[r(6) % SCARVES.length] : HAIRS[r(7) % HAIRS.length],
      };
    });
    return crowd;
  });
}
