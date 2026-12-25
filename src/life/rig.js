// The skeleton of the avatar and how it moves. Metres and radians. As in people.js: x is forward, y up, z to the right, feet at y = 0.
// Every bone has a joint, a place in the standing body. The vertex shader gets three rows of four numbers for every bone, which carry a
// point of the standing body to where it is now. This runs at every picture, so it makes no new lists or objects.

import { clamp, ease } from '../core/math.js';

export const PARENT = [];
const place = []; // x, y, z of every joint in the standing body
export const B = {};
const add = (name, parent, x, y, z) => {
  B[name] = PARENT.length;
  PARENT.push(parent === null ? -1 : B[parent]);
  place.push(x, y, z);
};

add('hips', null, 0, 0.93, 0);
add('spine', 'hips', -0.004, 1.03, 0);
add('chest', 'spine', -0.01, 1.22, 0);
add('head', 'chest', -0.016, 1.525, 0);
for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
  add(`uarm${k}`, 'chest', 0, 1.395, s * 0.19);
  add(`farm${k}`, `uarm${k}`, 0, 1.105, s * 0.205);
  add(`hand${k}`, `farm${k}`, 0, 0.855, s * 0.212);
  add(`fing${k}`, `hand${k}`, 0, 0.765, s * 0.212); // the first joints of four fingers
  add(`find${k}`, `fing${k}`, 0, 0.715, s * 0.212); // the other two
  add(`thumb${k}`, `hand${k}`, 0.026, 0.835, s * 0.205);
}
for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
  add(`thigh${k}`, 'hips', 0, 0.9, s * 0.092);
  add(`shin${k}`, `thigh${k}`, 0, 0.49, s * 0.091);
  add(`foot${k}`, `shin${k}`, 0, 0.085, s * 0.09);
  add(`toe${k}`, `foot${k}`, 0.135, 0.025, s * 0.09);
}
add('pack', 'chest', -0.12, 1.28, 0); // a bag on the back or at the hip, it swings a little
add('dangle', 'chest', 0.08, 1.46, 0); // something that hangs from the neck
add('phone', 'handR', 0, 0.8, 0.208); // only there while somebody looks at it

export const COUNT = PARENT.length;
export const JOINT = Float64Array.from(place);

// What the sole of a foot reaches, in the standing body: heel and tip, for grounding.
const HEEL = -0.062, TIP = 0.218;
const SIT = 0.4; // how far the hips sink when somebody sits: the seats are 0.43 m high

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const PI = Math.PI, TAU = Math.PI * 2;

// Pitch of a foot against the ground while it goes round: heel down, flat, heel up, swinging, heel down again.
function footPitch(psi, run) {
  const q = ((((psi - PI / 2) % TAU) + TAU) % TAU) + PI / 2; // from a quarter turn to five quarters
  const strike = lerp(0.25, 0.05, run), off = lerp(-0.55, -0.35, run);
  if (q < PI) return strike * (1 - smooth(0.5 * PI, 0.95 * PI, q));
  if (q < 1.5 * PI) return off * smooth(1.05 * PI, 1.5 * PI, q);
  if (q < 2 * PI) return lerp(off, -0.15, smooth(1.5 * PI, 1.95 * PI, q));
  return lerp(-0.15, strike, smooth(2 * PI, 2.5 * PI, q));
}

export class Rig {
  constructor() {
    this.angle = new Float64Array(COUNT * 3); // rx (sideways), ry (twist), rz (forward and back) of every bone
    this.G = new Float64Array(COUNT * 12); // a turn (three rows of three) and the place of every joint now
    this.matrices = new Float32Array(COUNT * 12); // three rows of four numbers for every bone, for the vertex shader
    this.time = 0;
    this.idle = 0; // seconds of standing still
    this.sway = 0; // which leg carries the weight when somebody stands
    this.sq = 0; // how far somebody has sunk after landing, and how fast that goes
    this.sqv = 0;
    this.high = 0;
    this.lookX = this.lookY = 0;
    this.px = this.py = this.pz = NaN; // where the player was at the last picture, to feel what the ground does
    this.vx = this.vz = 0;
    this.ax = this.az = 0;
    this.rise = 0; // how fast the ground goes up under the feet
    this.lastVy = 0;
    this.fresh = 2; // pictures until the speed is known
  }

  // Sets the angles for one leg. psi: where the leg is in its step.
  leg(k, psi, g, r, air, sit, up, kneeBend, unload) {
    const { angle: a } = this;
    const t = B[`thigh${k}`], s = B[`shin${k}`], f = B[`foot${k}`], e = B[`toe${k}`];
    const out = k === 'L' ? 1 : -1;
    let hip = Math.sin(psi) * g * lerp(0.46, 0.56, r) + r * 0.1 * g;
    const back = Math.max(0, Math.cos(psi));
    let knee = -(0.1 * g + back * g * lerp(0.85, 1.75, r) + r * 0.25 * g);
    let pitch = footPitch(psi, r);
    // Up a stair: the knee comes up higher
    hip += up * back * g * 0.55;
    knee -= up * back * g * 0.45;
    hip += kneeBend * 0.5 + unload * 0.05;
    knee -= kneeBend + unload * 0.12;
    // In the air: one knee up, one leg behind, as in a jump
    const lead = k === 'L';
    hip = lerp(hip, lead ? 0.7 : -0.12, air);
    knee = lerp(knee, lead ? -1.1 : -0.6, air);
    pitch = lerp(pitch, -0.3, air);
    hip = lerp(hip, 1.5, sit);
    knee = lerp(knee, -1.5, sit);
    pitch = lerp(pitch, 0, sit);
    a[t * 3 + 2] = hip;
    a[t * 3] = out * (0.02 + 0.05 * r * g + 0.03 * sit); // the legs are a little apart
    a[s * 3 + 2] = knee;
    a[f * 3 + 2] = pitch - hip - knee;
    a[e * 3 + 2] = clamp(-pitch * 0.9, 0, 0.7) * (1 - sit);
  }

  arm(k, swing, g, r, air, sit, rising) {
    const { angle: a } = this;
    const u = B[`uarm${k}`], f = B[`farm${k}`], h = B[`hand${k}`];
    const out = k === 'L' ? 1 : -1;
    let shoulder = swing * g * lerp(0.42, 0.95, r) + 0.03 + 0.1 * r;
    let elbow = 0.12 + g * lerp(0.18, 1.45, r) + 0.28 * Math.max(0, swing) * g * (1 - r);
    let abd = 0.03 + 0.1 * r * g;
    // In the air the arms go up and forward, then out
    shoulder = lerp(shoulder, lerp(0.5, 1.5, rising), air);
    elbow = lerp(elbow, lerp(0.7, 0.45, rising), air);
    abd = lerp(abd, lerp(0.55, 0.25, rising), air);
    // Sitting: the hands lie on the lap
    shoulder = lerp(shoulder, 0.42, sit);
    elbow = lerp(elbow, 1.38, sit);
    abd = lerp(abd, 0.02, sit);
    a[u * 3 + 2] = shoulder;
    a[u * 3] = out * abd;
    a[f * 3 + 2] = elbow;
    a[h * 3 + 2] = -0.1 * g - 0.1 * sit; // the wrist hangs a little
    // The hand is a little open, more when it swings; the thumb stays forward
    const curl = lerp(0.3, 0.5, g);
    a[B[`fing${k}`] * 3] = -out * curl;
    a[B[`find${k}`] * 3] = -out * curl * 0.9;
    a[B[`thumb${k}`] * 3] = -out * 0.1;
    a[B[`thumb${k}`] * 3 + 2] = 0.15;
  }

  // p: the player, with x y z turn step stride sit air speed vy and high.
  update(dt, p) {
    const { angle: a } = this;
    a.fill(0);
    dt = clamp(dt, 0.001, 0.1);
    this.time += dt;
    const t = this.time;
    const stride = p.stride ?? 0, sit = clamp(p.sit ?? 0, 0, 1), air = clamp(p.air ?? 0, 0, 1);
    const g = Math.min(stride, 1), r = clamp(stride - 1, 0, 1), step = p.step ?? 0;
    const vy = p.vy ?? 0, rising = clamp(0.5 + vy / 8, 0, 1);

    // How the world moves under the feet, and what the body feels of it
    if (Number.isNaN(this.px)) [this.px, this.py, this.pz] = [p.x, p.y, p.z];
    const dx = p.x - this.px, dz = p.z - this.pz, dy = p.y - this.py;
    [this.px, this.py, this.pz] = [p.x, p.y, p.z];
    if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) < 4) {
      const vx = dx / dt, vz = dz / dt;
      if (this.fresh > 0) this.fresh--;
      else {
        this.ax = ease(this.ax, clamp((vx - this.vx) / dt, -6, 6), 12, dt);
        this.az = ease(this.az, clamp((vz - this.vz) / dt, -6, 6), 12, dt);
      }
      this.vx = vx;
      this.vz = vz;
      this.rise = ease(this.rise, clamp(dy / dt, -4, 4), 8, dt);
    } else {
      this.vx = this.vz = this.ax = this.az = this.rise = 0;
      this.fresh = 2;
    }
    const up = clamp(this.rise / 0.9, 0, 1) * (1 - air); // climbing: a stair, a ramp
    this.idle = stride < 0.25 && air < 0.1 ? this.idle + dt : 0;

    // Landing: sink, and come up again
    if (this.high > 0.05 && (p.high ?? 0) < 0.02 && this.lastVy < -1) this.sqv = clamp(-this.lastVy * 0.03, 0.1, 0.3) * 8;
    this.high = p.high ?? 0;
    this.lastVy = vy;
    this.sqv += (-190 * this.sq - 17 * this.sqv) * dt;
    this.sq += this.sqv * dt;
    const squat = clamp(this.sq, 0, 0.3);

    // Weight shifts from one leg to the other while somebody stands
    const still = (1 - g) * (1 - sit) * (1 - air);
    const shift = Math.sin(t * 0.62) * 0.7 + Math.sin(t * 0.27 + 1) * 0.3;
    this.sway = ease(this.sway, shift, 3, dt);
    const roll = (-Math.cos(step) * 0.04 * g * (1 - sit) + this.sway * 0.035 * still) * (1 - air);

    this.leg('L', step, g, r, air, sit, up, squat * 5, Math.max(0, -this.sway) * still);
    this.leg('R', step + PI, g, r, air, sit, up, squat * 5, Math.max(0, this.sway) * still);
    a[B.thighL * 3] -= roll;
    a[B.thighR * 3] -= roll;
    this.arm('L', -Math.sin(step), g, r, air, sit, rising);
    this.arm('R', Math.sin(step), g, r, air, sit, rising);

    // The upper body: the hips turn one way, the shoulders the other, and it leans into a run
    const yaw = -Math.sin(step) * g * lerp(0.11, 0.2, r) * (1 - sit) * (1 - air);
    const lean = (r * 0.17 + g * 0.03 + up * 0.1) * (1 - sit) + air * 0.08 + squat * 2.2;
    const breathe = Math.sin(t * 1.7) * 0.012;
    a[B.hips * 3 + 1] = yaw;
    a[B.hips * 3] = roll;
    a[B.spine * 3 + 1] = -yaw;
    a[B.spine * 3] = -roll * 0.6;
    a[B.spine * 3 + 2] = -lean * 0.45 + sit * 0.05;
    a[B.chest * 3 + 1] = -yaw * 1.2;
    a[B.chest * 3 + 2] = -lean * 0.55 + breathe * (1 - g);
    a[B.chest * 3] = -roll * 0.4;
    // The head looks ahead, and around when somebody stands still
    const look = smooth(0.8, 2.5, this.idle) * (1 - sit * 0.4);
    const ly = (Math.sin(t * 0.43) * Math.sin(t * 0.17 + 2) + 0.3 * Math.sin(t * 1.1)) * 0.5 * look;
    const lx = Math.sin(t * 0.31 + 1) * 0.06 * look;
    this.lookX = ease(this.lookX, lx, 6, dt);
    this.lookY = ease(this.lookY, ly, 6, dt);
    a[B.head * 3 + 1] = this.lookY + 0.96 * yaw;
    a[B.head * 3 + 2] = lean * 0.85 + this.lookX - squat * 0.5;
    a[B.pack * 3 + 2] = -Math.sin(step * 2 + 0.4) * 0.02 * g - this.ax * 0.004;
    a[B.dangle * 3 + 2] = Math.sin(step * 2 + 1) * 0.04 * g * (1 + r) - this.ax * 0.01;

    // Everything stands at the place of its joints; then the lowest sole is put on the ground
    this.compose(p.turn ?? 0, 0, 0, 0);
    const m = this.matrices;
    const low = (o, x, z) => m[o + 4] * x + m[o + 6] * z + m[o + 7]; // height of a point of the sole, the standing body at y = 0
    const lf = B.footL * 12, lt = B.toeL * 12, rf = B.footR * 12, rt = B.toeR * 12;
    const floor = Math.min(low(lf, HEEL, -0.09), low(lt, TIP, -0.09), low(rf, HEEL, 0.09), low(rt, TIP, 0.09));
    let down = (1 - air) * (1 - sit) * -floor - sit * SIT;
    down += (1 - air) * r * g * 0.04 * Math.abs(Math.cos(step));
    this.lift(down);
  }

  // Moves the whole body up or down.
  lift(dy) {
    const m = this.matrices;
    for (let i = 0; i < COUNT; i++) m[i * 12 + 7] += dy;
  }

  // Turns the angles into places: the joints in a chain, then the matrices for the shader.
  compose(turn, ox, oy, oz) {
    const { G, angle: a, matrices: m } = this;
    const c = Math.cos(turn), s = Math.sin(turn);
    for (let i = 0; i < COUNT; i++) {
      const o = i * 12, x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2];
      const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
      const r00 = cz * cy - sz * sx * sy, r01 = -sz * cx, r02 = cz * sy + sz * sx * cy;
      const r10 = sz * cy + cz * sx * sy, r11 = cz * cx, r12 = sz * sy - cz * sx * cy;
      const r20 = -cx * sy, r21 = sx, r22 = cx * cy;
      const p = PARENT[i], j = i * 3;
      if (p < 0) {
        const jx = place[j] + ox, jy = place[j + 1] + oy, jz = place[j + 2] + oz;
        G[o] = c * r00 - s * r20;
        G[o + 1] = c * r01 - s * r21;
        G[o + 2] = c * r02 - s * r22;
        G[o + 3] = r10;
        G[o + 4] = r11;
        G[o + 5] = r12;
        G[o + 6] = s * r00 + c * r20;
        G[o + 7] = s * r01 + c * r21;
        G[o + 8] = s * r02 + c * r22;
        G[o + 9] = c * jx - s * jz;
        G[o + 10] = jy;
        G[o + 11] = s * jx + c * jz;
      } else {
        const q = p * 12, k = p * 3;
        const dx = place[j] - place[k], dy = place[j + 1] - place[k + 1], dz = place[j + 2] - place[k + 2];
        const p00 = G[q], p01 = G[q + 1], p02 = G[q + 2], p10 = G[q + 3], p11 = G[q + 4], p12 = G[q + 5], p20 = G[q + 6], p21 = G[q + 7], p22 = G[q + 8];
        G[o] = p00 * r00 + p01 * r10 + p02 * r20;
        G[o + 1] = p00 * r01 + p01 * r11 + p02 * r21;
        G[o + 2] = p00 * r02 + p01 * r12 + p02 * r22;
        G[o + 3] = p10 * r00 + p11 * r10 + p12 * r20;
        G[o + 4] = p10 * r01 + p11 * r11 + p12 * r21;
        G[o + 5] = p10 * r02 + p11 * r12 + p12 * r22;
        G[o + 6] = p20 * r00 + p21 * r10 + p22 * r20;
        G[o + 7] = p20 * r01 + p21 * r11 + p22 * r21;
        G[o + 8] = p20 * r02 + p21 * r12 + p22 * r22;
        G[o + 9] = G[q + 9] + p00 * dx + p01 * dy + p02 * dz;
        G[o + 10] = G[q + 10] + p10 * dx + p11 * dy + p12 * dz;
        G[o + 11] = G[q + 11] + p20 * dx + p21 * dy + p22 * dz;
      }
      // From the standing body to the posed one: turn about the joint, then go to where the joint is now
      const jx = place[j], jy = place[j + 1], jz = place[j + 2];
      m[o] = G[o];
      m[o + 1] = G[o + 1];
      m[o + 2] = G[o + 2];
      m[o + 3] = G[o + 9] - (G[o] * jx + G[o + 1] * jy + G[o + 2] * jz);
      m[o + 4] = G[o + 3];
      m[o + 5] = G[o + 4];
      m[o + 6] = G[o + 5];
      m[o + 7] = G[o + 10] - (G[o + 3] * jx + G[o + 4] * jy + G[o + 5] * jz);
      m[o + 8] = G[o + 6];
      m[o + 9] = G[o + 7];
      m[o + 10] = G[o + 8];
      m[o + 11] = G[o + 11] - (G[o + 6] * jx + G[o + 7] * jy + G[o + 8] * jz);
    }
  }
}
