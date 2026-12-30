// Where the parts of a moving car are: turns a pose into one matrix for each part of the shape in carparts.js. No three.js here, and nothing new is
// made while it runs, because it runs at every picture.

import { atRest } from './carhands.js';
import { BONE, BONES } from './carparts.js';

// How a car stands. Doors and windows: front right, front left, rear right, rear left; 0 shut, 1 open. All others 0 to 1 too, but:
// steer: radians, positive to the right. roll: angle of the wheels, slip: how much further the front ones have turned than those behind. lean: to the right, dip: nose down, radians. lift: metres. wipe: 0 at rest to 1.
// What the driver does with hands and feet and what the instruments show: see carhands.js.
export const restPose = () => ({ doors: [0, 0, 0, 0], windows: [0, 0, 0, 0], bonnet: 0, lid: 0, mirrors: 0, flap: 0, wipe: 0, steer: 0, roll: 0, slip: 0, lean: 0, dip: 0, lift: 0, driver: 1, ...atRest() });

export const WIDE = [1.13, 1.2]; // how far the front and the rear doors open
const FOLD = 1.05, FLAP = 1.9, SWEEP = 1.55;
const UPRIGHT = [0, 1, 0];

const M = new Float64Array(16), N = new Float64Array(16);
const one = (m, o = 0) => { m.fill(0, o, o + 16); m[o] = m[o + 5] = m[o + 10] = m[o + 15] = 1; };

// out = out * (a turn around an axis through a point), column by column as three.js has it.
function turn(out, o, px, py, pz, ax, ay, az, angle) {
  if (!angle) return;
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  M[0] = t * ax * ax + c; M[1] = t * ax * ay + s * az; M[2] = t * ax * az - s * ay; M[3] = 0;
  M[4] = t * ax * ay - s * az; M[5] = t * ay * ay + c; M[6] = t * ay * az + s * ax; M[7] = 0;
  M[8] = t * ax * az + s * ay; M[9] = t * ay * az - s * ax; M[10] = t * az * az + c; M[11] = 0;
  M[12] = px - M[0] * px - M[4] * py - M[8] * pz;
  M[13] = py - M[1] * px - M[5] * py - M[9] * pz;
  M[14] = pz - M[2] * px - M[6] * py - M[10] * pz;
  M[15] = 1;
  times(out, o);
}
function shift(out, o, x, y, z) {
  one(M);
  M[12] = x; M[13] = y; M[14] = z;
  times(out, o);
}
function times(out, o) {
  for (let i = 0; i < 16; i++) N[i] = out[o + i];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[o + c * 4 + r] = N[r] * M[c * 4] + N[4 + r] * M[c * 4 + 1] + N[8 + r] * M[c * 4 + 2] + N[12 + r] * M[c * 4 + 3];
}
const copy = (out, from, to) => { for (let i = 0; i < 16; i++) out[to * 16 + i] = out[from * 16 + i]; };

// joints: from movingShape(). out: a list for BONES matrices.
export function bonesOf(joints, pose, out = new Float32Array(BONES * 16)) {
  const { radius, axles, track, stance } = joints;
  one(out);
  shift(out, 0, 0, pose.lift - stance.low, 0);
  turn(out, 0, 0, 0.55, 0, 1, 0, 0, pose.lean);
  turn(out, 0, 0, 0.55, 0, 0, 0, 1, -pose.dip - stance.nose);
  for (let i = 1; i < BONES; i++) copy(out, 0, i);

  for (let i = 0; i < 4; i++) {
    const o = (BONE.wheel + i) * 16, x = axles[i >> 1], z = track[i >> 1] * (i % 2 ? -1 : 1);
    one(out, o);
    if (stance.flat) shift(out, o, 0, -stance.flat, 0); // the road is in front of the lowest part of the tyre, so it looks flat there
    if (i < 2) turn(out, o, x, radius, z, 0, 1, 0, -pose.steer);
    turn(out, o, x, radius, z, 0, 0, 1, i < 2 ? -pose.roll : pose.slip - pose.roll);
  }
  const [hx, hy, hz, tilt] = joints.wheel;
  turn(out, BONE.steering * 16, hx, hy, hz, Math.cos(tilt), -Math.sin(tilt), 0, pose.steer * 6);
  if (pose.driver < 0.5) out.fill(0, BONE.driver * 16, BONE.driver * 16 + 15);

  // A car with three doors has none at the back: joints.doors and joints.glass then have one entry.
  for (let i = 0; i < joints.doors.length * 2; i++) {
    const s = i % 2 ? -1 : 1, { x, z } = joints.doors[i >> 1], o = (BONE.door + i) * 16;
    const { slide } = joints.doors[i >> 1], t = pose.doors[i];
    // A sliding door first comes out of its hole and then goes back beside the car.
    if (slide) shift(out, o, -slide.back * Math.max(0, (t - 0.15) / 0.85), 0, slide.out * Math.min(1, t / 0.15) * s);
    else turn(out, o, x, 0, z * s, 0, 1, 0, WIDE[i >> 1] * t * s);
    if (!joints.glass[i >> 1]) continue; // its window is fixed
    // The pane goes down through its slit and stands more upright the deeper it is.
    const g = (BONE.glass + i) * 16, { deep, slot, lean } = joints.glass[i >> 1], w = pose.windows[i], d = deep * w;
    copy(out, BONE.door + i, BONE.glass + i);
    shift(out, g, 0, -d * Math.cos(lean), d * Math.sin(lean) * s);
    turn(out, g, 0, slot[1] + d * Math.cos(lean), (slot[2] - d * Math.sin(lean)) * s, 1, 0, 0, lean * w * w * s);
    if (i < 2) {
      copy(out, BONE.door + i, BONE.mirror + i);
      turn(out, (BONE.mirror + i) * 16, joints.mirror[0], 0, joints.mirror[2] * s, 0, 1, 0, -FOLD * pose.mirrors * s);
    }
  }
  turn(out, BONE.bonnet * 16, joints.bonnet.x, joints.bonnet.y, 0, 0, 0, 1, joints.bonnet.max * pose.bonnet);
  const { lid } = joints;
  if (lid.side) turn(out, BONE.lid * 16, lid.x, 0, lid.z, 0, 1, 0, lid.max * pose.lid);
  else turn(out, BONE.lid * 16, lid.x, lid.y, 0, 0, 0, 1, -lid.max * pose.lid);
  // The rod stands up when the bonnet is nearly open. Before that it lies across the car.
  const { foot, up, lie, roll = 0 } = joints.prop, t = Math.max(0, Math.min(1, (pose.bonnet - 0.55) / 0.45)), p = BONE.prop * 16;
  turn(out, p, foot[0], foot[1], foot[2], 0, 1, 0, -(1 - t) * lie);
  turn(out, p, foot[0], foot[1], foot[2], 0, 0, 1, up * t);
  if (roll) turn(out, p, foot[0], foot[1], foot[2], 1, 0, 0, roll * (1 - t)); // a bent rod also turns around its own line
  for (let i = 0; i < 2; i++) {
    const [x, y, z] = joints.wipers[i], [ax, ay] = joints.screen, own = joints.wiping?.[i], w = pose.wipe, o = (BONE.wiper + i) * 16;
    turn(out, o, x, y, z, ax, ay, 0, (own ? own.sweep : SWEEP) * w);
    if (!own) continue;
    // Over a bowed windscreen the arm goes up and down with the glass, and the blade turns about the pin on which it sits, see sagawipers.js
    const { across: [bx, by, bz], pin, lift, rock } = own;
    turn(out, o, x, y, z, bx, by, bz, w * (lift[0] + w * (lift[1] + w * lift[2])));
    copy(out, BONE.wiper + i, BONE.blade + i);
    turn(out, (BONE.blade + i) * 16, pin[0], pin[1], pin[2], bx, by, bz, w * (rock[0] + w * (rock[1] + w * rock[2])));
  }
  if (joints.flap) { const { x, y = 0, z, axis = UPRIGHT, wide = FLAP, side } = joints.flap; turn(out, BONE.flap * 16, x, y, z, axis[0], axis[1], axis[2], wide * pose.flap * side); }
  return out;
}
