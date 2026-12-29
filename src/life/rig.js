// The skeleton of the avatar and how it moves. Metres and radians. As in people.js: x is forward, y up, z to the right, feet at y = 0.
// How tall the avatar is says `tall` in avatar-dress.js.
// Every bone has a joint, a place in the standing body. The vertex shader gets three rows of four numbers for every bone, which carry a
// point of the standing body to where it is now. This runs at every picture, so it makes no new lists or objects.

import { clamp, ease } from '../core/math.js';
import { Soles } from './soles.js';

export const PARENT = [];
// How far from the middle the shoulder, the elbow, the wrist and the thumb are, of a man. The arms hang a little away from the body
// (3 degrees), so that the mesh and the bones agree. A narrower person has them closer: Rig(arm) scales these.
export const ARM_Z = [0.168, 0.18, 0.19, 0.183];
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
  add(`uarm${k}`, 'chest', 0, 1.395, s * ARM_Z[0]);
  add(`farm${k}`, `uarm${k}`, 0, 1.105, s * ARM_Z[1]);
  add(`hand${k}`, `farm${k}`, 0, 0.855, s * ARM_Z[2]);
  add(`fing${k}`, `hand${k}`, 0, 0.765, s * ARM_Z[2]); // the first joints of four fingers
  add(`find${k}`, `fing${k}`, 0, 0.715, s * ARM_Z[2]); // the other two
  add(`thumb${k}`, `hand${k}`, 0.026, 0.835, s * ARM_Z[3]);
}
for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
  add(`thigh${k}`, 'hips', 0, 0.9, s * 0.092);
  add(`shin${k}`, `thigh${k}`, 0, 0.49, s * 0.091);
  add(`foot${k}`, `shin${k}`, 0, 0.085, s * 0.09);
  add(`toe${k}`, `foot${k}`, 0.135, 0.025, s * 0.09);
}
add('pack', 'chest', -0.12, 1.28, 0); // a bag on the back or at the hip, it swings a little
add('dangle', 'chest', 0.08, 1.46, 0); // something that hangs from the neck
add('phone', 'handR', 0, 0.8, ARM_Z[2] - 0.004); // only there while somebody looks at it

export const COUNT = PARENT.length;
export const JOINT = Float64Array.from(place);

// The bones of the left (0) and the right (1) side, and how long the two bones of the arm are.
const gap = (a, b) => Math.hypot(place[a * 3] - place[b * 3], place[a * 3 + 1] - place[b * 3 + 1], place[a * 3 + 2] - place[b * 3 + 2]);
const SIDE = ['L', 'R'].map((k) => {
  const o = { out: k === 'L' ? 1 : -1 }; // out: which way is away from the body, in the sign of the angle
  for (const n of ['uarm', 'farm', 'hand', 'fing', 'find', 'thumb', 'thigh', 'shin', 'foot', 'toe']) o[n] = B[n + k];
  o.l1 = gap(o.uarm, o.farm);
  o.l2 = gap(o.farm, o.hand);
  return o;
});

// What the sole of a foot reaches, in the standing body: heel and tip, for grounding.
const HEEL = -0.062, TIP = 0.218;
const L1 = 0.41, L2 = 0.405, REACH = L1 + L2; // the thigh and the shin: from the hip to the ankle
const LONG = REACH - 0.004; // a leg is never quite straight
const LEG = 0.9, ANKLE = 0.085; // from the hip joint and from the ankle to the floor
const SEAT = 0.4, UNDER = 0.1; // the seats of the trains are 0.43 m high and give way a little; so much of the body is below the hip joint
const THIGH = 1.5; // how far the thighs of somebody who sits go forward, in radians, if the legs are long enough for the feet to stand on the floor
const SHRUG = 0.07; // so far a shoulder goes up when the arm is too short for what is above
export const BUILT = 1.768; // metres from the floor to the top of the hair: for such a man are all numbers here and all shapes

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const PI = Math.PI, TAU = Math.PI * 2;

// Where a hand goes, in the standing body (x forward, y up, z to the right). The strap is fixed to the train: the body may sink or rise under it.
// The phone and the lap go with the body.
export const STRAP = [0.18, 1.7, 0.24]; // a strap or the rail above, in a train that moves, when nobody tells where it is
const RAIL = 1.84; // the rail above the aisle of a train is 1.87 m high
const POLE = 1.3; // so high a hand holds a pole
const PHONE = [0.27, 1.19, 0.09]; // the phone, in front of the chest
const LAP = [0.2, 0.99, 0.12]; // a hand on the lap, on the top of a thigh

// Pitch of a foot against the ground while it goes round: heel down, flat, heel up, swinging, heel down again.
function footPitch(psi, run) {
  const q = ((((psi - PI / 2) % TAU) + TAU) % TAU) + PI / 2; // from a quarter turn to five quarters
  const strike = lerp(0.25, 0.05, run), off = lerp(-0.55, -0.35, run);
  if (q < PI) return strike * (1 - smooth(0.5 * PI, 0.95 * PI, q));
  if (q < 1.5 * PI) return off * smooth(1.05 * PI, 1.5 * PI, q);
  if (q < 2 * PI) return lerp(off, -0.15, smooth(1.5 * PI, 1.95 * PI, q));
  return lerp(-0.15, strike, smooth(2 * PI, 2.5 * PI, q));
}

// Height of a point of the sole, (x, 0, z) of the standing body, in the pose of the bone whose matrix starts at o.
const sole = (m, o, x, z) => m[o + 4] * x + m[o + 6] * z + m[o + 7];

export class Rig {
  // arm: how wide the shoulders are, 1 for a man (0.45 m from outside to outside), less for a narrower person.
  // size: how tall somebody is, 1 for BUILT. Everything in here goes on as for that man. Only what stands in the world, a rail or a seat, is
  // that much higher and further away for a smaller one, and at the very end the whole body gets its size.
  constructor(arm = 1, size = 1) {
    this.size = size;
    // Somebody who sits: how far the hips sink, how far the thighs go forward and how the knees bend, so that the feet stand on the floor. With short
    // legs the shins stand upright and the thighs slope down to them.
    this.sink = LEG - UNDER - SEAT / size;
    const legs = LEG - this.sink - ANKLE;
    this.thigh = Math.min(THIGH, Math.acos(clamp((legs - L2) / L1, -1, 1)));
    this.knee = Math.acos(clamp((legs - L1 * Math.cos(this.thigh)) / L2, -1, 1)) - this.thigh;
    this.lap = LAP[1] - LAP[0] * (Math.cos(this.thigh) - Math.cos(THIGH)); // how high the hands lie on them
    this.raise = new Float64Array(COUNT); // how far a joint goes up from its place: only the shoulders do
    this.place = Float64Array.from(place);
    if (arm !== 1) for (const n of ['uarm', 'farm', 'hand', 'fing', 'find', 'thumb']) for (const k of ['L', 'R']) this.place[B[n + k] * 3 + 2] *= arm;
    this.place[B.phone * 3 + 2] *= arm;
    this.angle = new Float64Array(COUNT * 3); // rx (sideways), ry (twist), rz (forward and back) of every bone
    this.G = new Float64Array(COUNT * 12); // a turn (three rows of three) and the place of every joint now
    this.matrices = new Float32Array(COUNT * 12); // three rows of four numbers for every bone, for the vertex shader
    this.soles = new Soles();
    this.reset();
  }

  // Forgets what the body was doing: for somebody who is put in a new place.
  reset() {
    this.soles.reset();
    this.time = 0;
    this.idle = 0; // seconds of standing or sitting still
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
    this.carry = 0; // how fast the floor itself goes, in a train
    this.carryT = 0; // for how long it has gone fast, in seconds
    this.hold = 0; // the train goes fast enough to hold on, and it has not stopped
    this.grip = this.gripL = this.gripR = 0; // a hand holds on above (0 to 1)
    this.wide = 0; // the legs are wide apart, in a train that goes
    this.gx = STRAP[0]; // where it holds on
    this.gy = STRAP[1];
    this.gz = STRAP[2];
    this.gu = 0; // 1 when that is a pole, which stands upright
    this.phone = 0; // the phone is out (0 to 1)
    this.pushF = this.pushS = 0; // the lean into what the floor does: forward and to the right
    this.dirX = 1; // which way the train goes, in the world
    this.dirZ = 0;
  }

  // Sets the angles for one leg (0 left, 1 right). psi: where the leg is in its step. stand: how much somebody stands (1) and does not walk,
  // sit, jump or hold on. unload: how much this leg carries no weight (0 to 1), drop: how far its hip is lower than the other, in metres.
  leg(i, psi, g, r, air, sit, up, kneeBend, unload, spread, stand, drop, dn = 0) {
    const { angle: a } = this, K = SIDE[i];
    const t = K.thigh * 3, s = K.shin * 3, f = K.foot * 3, e = K.toe * 3;
    let hip = Math.sin(psi) * g * lerp(0.46, 0.56, r) + r * 0.1 * g;
    const back = Math.max(0, Math.cos(psi));
    let knee = -(0.1 * g + back * g * lerp(0.85, 1.75, r) + r * 0.25 * g);
    let pitch = footPitch(psi, r) * g; // flat on the floor when somebody stands
    // Up a stair: the knee comes up higher
    hip += up * back * g * 0.55;
    knee -= up * back * g * 0.45;
    // Down a stair: the foot goes down more than forward, so the steps are shorter and the knee does not lift so high; the leg that takes the
    // weight bends, the body is let down onto it
    const take = Math.max(0, -Math.cos(psi));
    hip += dn * (take * 0.16 - Math.max(0, Math.sin(psi)) * 0.1) * g;
    knee += dn * (back * 0.3 - take * 0.34) * g;
    hip += kneeBend * 0.5 + spread * 0.04;
    knee -= kneeBend + spread * 0.1;
    // The feet are a little apart when somebody stands. The leg that carries no weight goes forward and out, and is bent so that its foot
    // still reaches the floor under a hip that has dropped: l1 cos(hip) + l2 cos(hip + knee) = (what the straight leg reaches - drop) / cos(out)
    const out = 0.02 + 0.025 * stand + 0.05 * r * g + 0.03 * sit + 0.045 * spread + 0.04 * unload;
    if (unload > 0.001) {
      const h = 0.12 * unload;
      const c = clamp(((REACH * Math.cos(0.045) - drop) / Math.cos(out) - L1 * Math.cos(h)) / L2, -1, 1);
      hip += h;
      knee -= Math.acos(c) + h;
    }
    // In the air: one knee up, one leg behind, as in a jump
    const lead = i === 0;
    hip = lerp(hip, lead ? 0.7 : -0.12, air);
    knee = lerp(knee, lead ? -1.1 : -0.6, air);
    pitch = lerp(pitch, -0.3, air);
    hip = lerp(hip, this.thigh, sit);
    knee = lerp(knee, this.knee, sit);
    pitch = lerp(pitch, 0, sit);
    a[t + 2] = hip;
    a[t] = K.out * out;
    a[t + 1] = K.out * 0.15 * stand; // the toes a little out // the legs are a little apart
    a[s + 2] = knee;
    a[f + 2] = pitch - hip - knee;
    a[f] = -a[t]; // the sole stays flat
    a[e + 2] = clamp(-pitch * 0.9, 0, 0.7) * (1 - sit);
  }

  // How much lower the foot of a leg could stand with its knee straight.
  spare(i) {
    const { angle: a } = this, K = SIDE[i], hip = a[K.thigh * 3 + 2], both = hip + a[K.shin * 3 + 2];
    const x = L1 * Math.sin(hip) + L2 * Math.sin(both), y = L1 * Math.cos(hip) + L2 * Math.cos(both);
    return Math.max(0, Math.sqrt(LONG * LONG - x * x) - y);
  }

  // Moves the foot of a leg up by dy, seen from the hip: the knee bends more or less, and the sole keeps its angle to the floor. stairs: more than 0 on steps,
  // where nobody comes down on the heel. tilt: the slope under the sole.
  step(i, dy, stairs, tilt) {
    if (Math.abs(dy) < 1e-4 && !stairs && !tilt) return;
    const { angle: a } = this, K = SIDE[i], t = K.thigh * 3 + 2, s = K.shin * 3 + 2, f = K.foot * 3 + 2, both = a[t] + a[s], toes = Math.max(0, both + a[f]) * stairs;
    dy += HEEL * Math.sin(toes);
    const x = L1 * Math.sin(a[t]) + L2 * Math.sin(both), y = L1 * Math.cos(a[t]) + L2 * Math.cos(both) - dy; // y: down
    const far = clamp(Math.hypot(x, y), 0.25, LONG), bend = Math.acos(clamp((far * far - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
    const short = Math.max(0, y - Math.sqrt(Math.max(0, LONG * LONG - x * x))); // so much the sole would hang over the step: the heel goes up, and the tip reaches it
    a[t] = Math.atan2(x, y) + Math.atan2(L2 * Math.sin(bend), L1 + L2 * Math.cos(bend));
    a[s] = -bend;
    a[f] += both - a[t] - a[s] - toes + tilt - Math.min(0.6, short / 0.2);
  }

  arm(i, swing, g, r, air, sit, rising) {
    const { angle: a } = this, K = SIDE[i];
    const u = K.uarm * 3, f = K.farm * 3, h = K.hand * 3;
    const rest = 1 - g;
    let shoulder = swing * g * lerp(0.42, 0.95, r) + 0.03 + 0.1 * r + 0.05 * rest;
    let elbow = 0.12 + g * lerp(0.18, 1.45, r) + 0.28 * Math.max(0, swing) * g * (1 - r) + (0.2 + 0.05 * K.out) * rest; // standing: a little bent, the left more
    let abd = 0.03 * g + 0.1 * r * g;
    // In the air the arms go up and forward, then out
    shoulder = lerp(shoulder, lerp(0.5, 1.5, rising), air);
    elbow = lerp(elbow, lerp(0.7, 0.45, rising), air);
    abd = lerp(abd, lerp(0.55, 0.25, rising), air);
    // Sitting: the hands lie on the lap
    shoulder = lerp(shoulder, 0.42, sit);
    elbow = lerp(elbow, 1.38, sit);
    abd = lerp(abd, 0.02, sit);
    a[u + 2] = shoulder;
    a[u] = K.out * abd;
    a[f + 2] = elbow;
    a[h + 2] = -0.1 * g - 0.1 * sit; // the wrist hangs a little
    // The hand is a little open, more when it swings; the thumb stays forward
    const curl = lerp(0.3, 0.5, g) + 0.55 * r * g; // running: a loose fist
    a[K.fing * 3] = -K.out * curl;
    a[K.find * 3] = -K.out * curl * 0.9;
    a[K.thumb * 3] = -K.out * 0.1;
    a[K.thumb * 3 + 2] = 0.15;
  }

  // Does the hand of one side get to a place above, with its shoulder up? In the standing body.
  gets(i, x, y, z) {
    const { place } = this, K = SIDE[i], o = K.uarm * 3, long = K.l1 + K.l2 + 0.06, dx = x - place[o], dz = z - place[o + 2], rest = long * long - dx * dx - dz * dz;
    return rest > 0 && y - place[o + 1] - Math.sqrt(rest) < SHRUG + 0.02;
  }

  // And to a pole there, which is not behind them?
  grasps(i, x, z) {
    const o = SIDE[i].uarm * 3, far = Math.hypot(x - this.place[o], z - this.place[o + 2]);
    return x > -0.05 && far > 0.12 && far < 0.52;
  }

  // The hand of one side goes to (tx, ty, tz) in the standing body; the elbow bends towards (px, py, pz). w: how much (0 to 1), palm: the
  // twist of the forearm, grab: how far beyond the wrist the thing in the hand is. Two bones, so this is a shoulder and an elbow, worked out
  // from the places of the joints after compose().
  // An axis (bx, by, bz) different from zero means the hand closes about a bar along it, and the twist is made for that.
  reach(i, tx, ty, tz, px, py, pz, w, palm, grab, bx, by, bz) {
    if (w < 0.002) return;
    const { G, angle: a } = this, K = SIDE[i], o = K.uarm * 12, c = B.chest * 12;
    const l1 = K.l1, l2 = K.l2, long = l1 + l2 + grab - 0.003;
    // The shoulder. Is something above too far away, it goes up a little.
    const shx = G[o + 9], shz = G[o + 11], rest = Math.sqrt(Math.max(0, long * long - (tx - shx) ** 2 - (tz - shz) ** 2));
    const more = clamp(ty - G[o + 10] - rest, 0, SHRUG) * w, shy = G[o + 10] + more;
    this.raise[K.uarm] = Math.max(this.raise[K.uarm], more);
    let wx = tx, wy = ty, wz = tz;
    let ux = 0, uy = -1, uz = 0, fx = 0, fy = -1, fz = 0; // the upper arm and the forearm, one length each
    for (let pass = 0; pass < 2; pass++) {
      let dx = wx - shx, dy = wy - shy, dz = wz - shz;
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      dx /= d;
      dy /= d;
      dz /= d;
      const far = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.003);
      const q = px * dx + py * dy + pz * dz;
      let qx = px - q * dx, qy = py - q * dy, qz = pz - q * dz;
      const ql = Math.hypot(qx, qy, qz) || 1;
      qx /= ql;
      qy /= ql;
      qz /= ql;
      const along = (l1 * l1 - l2 * l2 + far * far) / (2 * far);
      const across = Math.sqrt(Math.max(0, l1 * l1 - along * along));
      const ex = dx * along + qx * across, ey = dy * along + qy * across, ez = dz * along + qz * across; // the elbow, from the shoulder
      ux = ex / l1;
      uy = ey / l1;
      uz = ez / l1;
      fx = (dx * far - ex) / l2;
      fy = (dy * far - ey) / l2;
      fz = (dz * far - ez) / l2;
      wx = tx - fx * grab;
      wy = ty - fy * grab;
      wz = tz - fz * grab;
    }
    // The elbow bends about an axis across both bones
    let nx = uy * fz - uz * fy, ny = uz * fx - ux * fz, nz = ux * fy - uy * fx;
    const nl = Math.hypot(nx, ny, nz);
    const flex = Math.atan2(nl, ux * fx + uy * fy + uz * fz);
    if (nl < 1e-3) {
      // A straight arm: any axis across it will do, the one of the chest is the natural one
      const k = G[c + 2] * ux + G[c + 5] * uy + G[c + 8] * uz;
      nx = G[c + 2] - k * ux;
      ny = G[c + 5] - k * uy;
      nz = G[c + 8] - k * uz;
      const m = Math.hypot(nx, ny, nz) || 1;
      nx /= m;
      ny /= m;
      nz /= m;
    } else {
      nx /= nl;
      ny /= nl;
      nz /= nl;
    }
    // Both in the frame of the chest, which is what the angles of the shoulder are made in
    const ucx = G[c] * ux + G[c + 3] * uy + G[c + 6] * uz;
    const ucy = G[c + 1] * ux + G[c + 4] * uy + G[c + 7] * uz;
    const ucz = G[c + 2] * ux + G[c + 5] * uy + G[c + 8] * uz;
    const ncx = G[c] * nx + G[c + 3] * ny + G[c + 6] * nz;
    const ncy = G[c + 1] * nx + G[c + 4] * ny + G[c + 7] * nz;
    const ncz = G[c + 2] * nx + G[c + 5] * ny + G[c + 8] * nz;
    // The twist of the forearm: the fingers close about the bar, and the palm looks to the middle of the body
    if (bx !== 0 || by !== 0 || bz !== 0) {
      const k = bx * fx + by * fy + bz * fz;
      let qx = bx - k * fx, qy = by - k * fy, qz = bz - k * fz;
      const ql = Math.hypot(qx, qy, qz);
      if (ql > 0.2) {
        qx /= ql;
        qy /= ql;
        qz /= ql;
        const x0x = fz * ny - fy * nz, x0y = fx * nz - fz * nx, x0z = fy * nx - fx * ny; // the x axis of the hand before it twists
        palm = Math.atan2(-(qx * nx + qy * ny + qz * nz), qx * x0x + qy * x0y + qz * x0z);
        if (Math.sin(palm) * x0z + Math.cos(palm) * nz < 0) palm += PI;
        palm -= TAU * Math.round(palm / TAU); // the short way round: the twist grows from 0, and more than half a turn would spin the hand
      }
    }
    const rz = Math.atan2(ucx, -ucy), rx = Math.asin(clamp(-ucz, -1, 1));
    const cz = Math.cos(rz), sn = Math.sin(rz), cx = Math.cos(rx), sx = Math.sin(rx);
    // The upper arm turns about itself until the elbow bends the way the forearm goes
    const tw = Math.atan2(ncx * cz + ncy * sn, -(-ncx * sn + ncy * cz) * sx + ncz * cx);
    const U = K.uarm * 3, F = K.farm * 3;
    a[U + 2] = lerp(a[U + 2], rz, w);
    a[U] = lerp(a[U], rx, w);
    a[U + 1] = lerp(a[U + 1], tw, w);
    a[F + 2] = lerp(a[F + 2], flex, w);
    a[F + 1] = lerp(a[F + 1], palm, w);
  }

  // How tight the hand is closed (0 open, 1 a fist) and where the thumb goes.
  fist(i, w, close, thumb) {
    const { angle: a } = this, K = SIDE[i];
    a[K.fing * 3] = lerp(a[K.fing * 3], -K.out * close, w);
    a[K.find * 3] = lerp(a[K.find * 3], -K.out * close * 1.05, w);
    a[K.thumb * 3] = lerp(a[K.thumb * 3], -K.out * thumb, w);
  }

  // p: the player, with x y z turn step stride sit air speed vy and high. visible: false while nobody sees them.
  update(dt, p) {
    const { angle: a, size } = this;
    a.fill(0);
    dt = clamp(dt, 0.001, 0.1);
    this.time += dt;
    const t = this.time;
    const stride = p.stride ?? 0, sit = clamp(p.sit ?? 0, 0, 1), air = clamp(p.air ?? 0, 0, 1);
    const g = Math.min(stride, 1), r = clamp(stride - 1, 0, 1), step = p.step ?? 0;
    const vy = p.vy ?? 0, rising = clamp(0.5 + vy / 8, 0, 1), turn = p.turn ?? 0;

    // How the world moves under the feet, and what the body feels of it
    if (Number.isNaN(this.px)) {
      this.px = p.x;
      this.py = p.y;
      this.pz = p.z;
    }
    const dx = p.x - this.px, dz = p.z - this.pz, dy = p.y - this.py;
    this.px = p.x;
    this.py = p.y;
    this.pz = p.z;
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
    const up = clamp(this.rise / 0.9, 0, 1) * (1 - air) * (1 - this.hold); // climbing: a stair, a ramp (a train that climbs is not a stair)
    const dn = clamp(-this.rise / 0.9, 0, 1) * (1 - air) * (1 - this.hold); // going down
    this.idle = stride < 0.25 && air < 0.1 ? this.idle + dt : 0;

    // In a train that moves, the floor goes faster than the feet do: the body leans into what the train does, the legs are wide apart,
    // and a hand holds on above
    const world = this.fresh > 0 ? 0 : Math.hypot(this.vx, this.vz);
    this.carry = ease(this.carry, Math.max(0, Math.min(world, 50) - (p.speed ?? 0)), 6, dt); // 50 m/s: no train is faster, more is a step
    // A fast floor for a moment is a step (from the platform into a car: 0.6 m in one picture), not a train. Hold on when it lasts.
    this.carryT = this.carry > 2 ? this.carryT + dt : 0;
    if (this.carryT > 0.3) this.hold = 1;
    else if (this.carry < 0.7) this.hold = 0;
    const ride = this.hold * (1 - sit) * (1 - air);
    const c = Math.cos(turn), s = Math.sin(turn);
    if (world > 3) {
      this.dirX = ease(this.dirX, this.vx / world, 8, dt);
      this.dirZ = ease(this.dirZ, this.vz / world, 8, dt);
    }
    // Which hand holds on, and where. The train code may tell where the rail is (p.railX, p.railZ: the nearest point of it, seen from the
    // body, x ahead and z to the right); the hand on that side holds it. If nobody tells, the right hand holds something at the right.
    // The rail lies along the way the train goes. If it is too high for them, they take the nearest strap that hangs from it (p.strapX, strapY,
    // strapZ) or the nearest pole (p.poleX, p.poleZ), when they stand and can reach it. If there is nothing, they only stand with their legs apart.
    const dl = Math.hypot(this.dirX, this.dirZ) || 1;
    const bx = (this.dirX * c + this.dirZ * s) / dl, bz = (this.dirZ * c - this.dirX * s) / dl;
    let tx = STRAP[0] / size, ty = STRAP[1] / size, tz = STRAP[2] / size, tu = 0, left = p.railZ < 0, holds = ride, quick = 8;
    if (p.railZ !== undefined) {
      const rx = p.railX / size, rz = p.railZ / size, along = clamp((0.1 - rx) * bx + ((left ? -0.2 : 0.2) - rz) * bz, -0.35, 0.35); // near the front of the shoulder
      tx = rx + along * bx;
      ty = RAIL / size;
      tz = rz + along * bz;
      if (!this.gets(left ? 0 : 1, tx, ty, tz)) {
        const sx = p.strapX / size, sy = p.strapY / size, sz = p.strapZ / size, ox = p.poleX / size, oz = p.poleZ / size;
        holds *= 1 - g;
        quick = 4; // from one to the next, and not along a rail
        if (this.gets(sz < 0 ? 0 : 1, sx, sy, sz)) {
          tx = sx;
          ty = sy;
          tz = sz;
        } else if (this.grasps(oz < 0 ? 0 : 1, ox, oz)) {
          tx = ox;
          ty = POLE;
          tz = oz;
          tu = 1;
        } else {
          // The hand lets go where it is.
          tx = this.gx;
          ty = this.gy;
          tz = this.gz;
          tu = this.gu;
          holds = 0;
        }
        left = tz < 0;
      }
    }
    this.gx = ease(this.gx, tx, quick, dt);
    this.gy = ease(this.gy, ty, quick, dt);
    this.gz = ease(this.gz, tz, quick, dt);
    this.gu = ease(this.gu, tu, quick, dt);
    this.gripL = ease(this.gripL, left ? holds : 0, 4, dt);
    this.gripR = ease(this.gripR, left ? 0 : holds, 4, dt);
    this.wide = ease(this.wide, ride, 4, dt);
    this.grip = Math.max(this.gripL, this.gripR);
    const push = (1 - g) * (1 - sit) * (1 - air);
    this.pushF = ease(this.pushF, clamp((this.ax * c + this.az * s) / 9.8, -0.14, 0.14) * push, 4, dt);
    this.pushS = ease(this.pushS, clamp((this.az * c - this.ax * s) / 9.8, -0.14, 0.14) * push, 4, dt);

    // Landing: sink, and come up again
    if (this.high > 0.05 && (p.high ?? 0) < 0.02 && this.lastVy < -1) this.sqv = clamp(-this.lastVy * 0.03, 0.1, 0.3) * 8;
    this.high = p.high ?? 0;
    this.lastVy = vy;
    this.sqv += (-190 * this.sq - 17 * this.sqv) * dt;
    this.sq += this.sqv * dt;
    const squat = clamp(this.sq, 0, 0.3);

    // After a few seconds of standing or sitting, the phone comes out for a while, and goes away again. Not in a train that moves: a hand is busy.
    const wait = this.idle - 5;
    this.phone = ease(this.phone, wait > 0 && wait % 22 < 12 && ride < 0.2 && air < 0.1 ? 1 : 0, 3.5, dt);
    const phone = this.phone * (1 - this.grip);

    // Somebody who stands has the weight on one leg, and changes legs now and then: the hips go over that leg and tilt (the other side
    // drops), the shoulders tilt the other way. sway is 1 when the left leg carries the weight and -1 when the right one does.
    const stand = (1 - g) * (1 - sit) * (1 - air) * (1 - this.wide);
    this.sway = ease(this.sway, Math.sin(t * 0.23) + 0.6 * Math.sin(t * 0.071 + 1) > 0 ? 1 : -1, 1.6, dt);

    // The head looks ahead, and around when somebody stands still; at the phone, down
    const look = smooth(0.8, 2.5, this.idle) * (1 - sit * 0.4) * (1 - phone * 0.85);
    const ly = (Math.sin(t * 0.43) * Math.sin(t * 0.17 + 2) + 0.3 * Math.sin(t * 1.1)) * 0.5 * look;
    const lx = Math.sin(t * 0.31 + 1) * 0.06 * look;
    this.lookX = ease(this.lookX, lx, 6, dt);
    this.lookY = ease(this.lookY, ly, 6, dt);

    // Up to here the body feels what happens. While nobody sees it (somebody looks through its eyes), that is all: the pose, which is
    // most of the work, comes from this alone, and is there again with the first picture that shows it.
    if (p.visible === false) return void (this.soles.fresh = true);

    const sw = this.sway * stand;
    const tilt = 0.06 * sw;
    const drop = 0.184 * Math.sin(Math.abs(tilt)); // how much lower the hip of the free leg is
    const hipZ = -0.028 * sw; // the hips go over the leg that carries the weight; the legs lean back to keep the feet where they are
    const roll = -Math.cos(step) * 0.04 * g * (1 - sit) * (1 - air) + tilt;

    const apart = this.wide * (1 + 1.2 * (1 - this.grip) * (1 - g)); // the legs in a train that goes, wider when nothing is there to hold on to
    this.leg(0, step, g, r, air, sit, up, squat * 5, Math.max(0, -sw), apart, stand, sw < 0 ? drop : 0, dn);
    this.leg(1, step + PI, g, r, air, sit, up, squat * 5, Math.max(0, sw), apart, stand, sw > 0 ? drop : 0, dn);
    a[B.thighL * 3] += hipZ / LEG - roll;
    a[B.thighR * 3] += hipZ / LEG - roll;
    a[B.footL * 3] = -roll - a[B.thighL * 3]; // the soles do not roll
    a[B.footR * 3] = -roll - a[B.thighR * 3];
    this.arm(0, -Math.sin(step), g, r, air, sit, rising);
    this.arm(1, Math.sin(step), g, r, air, sit, rising);

    // The upper body: the hips turn one way, the shoulders the other, and it leans into a run
    const yaw = -Math.sin(step) * g * lerp(0.11, 0.2, r) * (1 - sit) * (1 - air);
    const lean = (r * 0.17 + g * 0.03 + up * 0.1 + dn * 0.03) * (1 - sit) + air * 0.08 + squat * 2.2 + this.pushF + phone * 0.08;
    const breathe = Math.sin(t * 1.7) * 0.012;
    a[B.hips * 3 + 1] = yaw;
    a[B.hips * 3] = roll;
    a[B.spine * 3 + 1] = -yaw;
    a[B.spine * 3] = -roll * 0.9 - this.pushS * 0.5;
    a[B.spine * 3 + 2] = -lean * 0.45 + sit * 0.05;
    a[B.chest * 3 + 1] = -yaw * 1.2;
    a[B.chest * 3 + 2] = -lean * 0.55 + breathe * (1 - g);
    a[B.chest * 3] = -roll * 0.5 - this.pushS * 0.5;
    a[B.head * 3 + 1] = this.lookY + 0.96 * yaw;
    a[B.head * 3] = this.pushS * 0.9 + roll * 0.4;
    a[B.head * 3 + 2] = lean * 0.85 + this.lookX - squat * 0.5 - phone * 0.5;
    a[B.pack * 3 + 2] = -Math.sin(step * 2 + 0.4) * 0.02 * g - this.ax * 0.004;
    a[B.dangle * 3 + 2] = Math.sin(step * 2 + 1) * 0.04 * g * (1 + r) - this.ax * 0.01;

    // The standing body at the places of its joints, with no turn yet: the lowest sole is put on the ground, and the hands reach
    this.raise.fill(0);
    this.compose(0, 0, 0, hipZ);
    const m = this.matrices;
    const lf = B.footL * 12, lt = B.toeL * 12, rf = B.footR * 12, rt = B.toeR * 12;
    const lowL = Math.min(sole(m, lf, HEEL, -0.09), sole(m, lt, TIP, -0.09)), lowR = Math.min(sole(m, rf, HEEL, 0.09), sole(m, rt, TIP, 0.09)), floor = Math.min(lowL, lowR);
    let down = (1 - air) * (1 - sit) * -floor - sit * this.sink;
    // Where the ground is not level each foot goes to its own height, and the body between them
    const { soles } = this;
    if (p.solids && p.ground && sit < 0.01 && air < 0.5) {
      const y = p.y - (p.up || 0), ll = smooth(0.005, 0.06, lowL - floor), lr = smooth(0.005, 0.06, lowR - floor);
      for (let i = 0; i < 2; i++) {
        const h = i ? rf : lf, e = i ? rt : lt, z = i ? 0.09 : -0.09;
        const hx = (m[h] * HEEL + m[h + 2] * z + m[h + 3]) * size, hz = (m[h + 8] * HEEL + m[h + 10] * z + m[h + 11]) * size;
        const ex = (m[e] * TIP + m[e + 2] * z + m[e + 3]) * size, ez = (m[e + 8] * TIP + m[e + 10] * z + m[e + 11]) * size;
        soles.feel(i, dt, p.solids, y, p.x + c * hx - s * hz, p.z + s * hx + c * hz, p.x + c * ex - s * ez, p.z + s * ex + c * ez, i ? lr : ll, 1 - dn, size);
        soles.at[i] -= (p.up || 0) / size; // the player stands on the kerb already
      }
      soles.settle(dt, this.spare(0), this.spare(1), ll, lr);
    } else soles.forget(dt);
    for (let i = 0; i < 2; i++) this.step(i, soles.at[i] - soles.body, 0.7 * clamp(soles.edge[i] / 0.1, 0, 1), soles.tilt[i]);
    down += soles.body;
    down += (1 - air) * r * g * 0.04 * Math.abs(Math.cos(step));

    // The hands lie on the lap when somebody sits; the right one only while it holds no phone
    for (let i = 0; i < 2; i++) {
      const K = SIDE[i], w = sit * (i === 1 ? 1 - phone : 1);
      this.reach(i, LAP[0], this.lap, -K.out * LAP[2], -0.3, -0.6, -K.out * 0.5, w, -K.out * 1.2, 0.04, 0, 0, 0);
      this.fist(i, w, 0.4, 0.15);
    }
    // A hand holds on, and slides on the rail when somebody walks
    for (let i = 0; i < 2; i++) {
      const K = SIDE[i], w = i === 0 ? this.gripL : this.gripR, lies = 1 - this.gu;
      this.reach(i, this.gx, this.gy - down, this.gz, 0, -1, -K.out * 0.3, w, 0, 0.06, bx * lies, this.gu, bz * lies);
      this.fist(i, w, 1.3, 0.7);
    }
    // The phone is in the right hand, in front of the chest, a little lower when somebody sits; the palm is up, the wrist bent a little
    this.reach(1, PHONE[0], PHONE[1] - sit * 0.07, PHONE[2] + hipZ, -0.2, -1, 0.6, phone, -1.2, 0.04, 0, 0, 0);
    this.fist(1, phone, 0.7, 0.2);
    a[SIDE[1].hand * 3] = lerp(a[SIDE[1].hand * 3], 0.45, phone);

    // The turn, and the whole body up or down
    this.compose(turn, 0, 0, hipZ);
    this.lift(down);
    // The phone grows in the hand and shrinks to nothing when it is put away
    const o = B.phone * 12, k = smooth(0.02, 0.4, phone);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) m[o + row * 4 + col] *= k;
      m[o + row * 4 + 3] = (1 - k) * (this.G[o + 9 + row] + (row === 1 ? down : 0)) + k * m[o + row * 4 + 3];
    }
    if (size !== 1) for (let i = 0; i < m.length; i++) m[i] *= size;
  }

  // Moves the whole body up or down.
  lift(dy) {
    const m = this.matrices;
    for (let i = 0; i < COUNT; i++) m[i * 12 + 7] += dy;
  }

  // Turns the angles into places: the joints in a chain, then the matrices for the shader.
  compose(turn, ox, oy, oz) {
    const { G, angle: a, matrices: m, place, raise } = this;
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
        G[o + 10] = G[q + 10] + p10 * dx + p11 * dy + p12 * dz + raise[i];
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
