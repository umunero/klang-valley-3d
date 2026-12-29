// The skeleton of the avatar and how it moves. Metres and radians. As in people.js: x is forward, y up, z to the right, feet at y = 0.
// How tall the avatar is says `tall` in avatar-dress.js.
// Every bone has a joint, a place in the standing body. The vertex shader gets three rows of four numbers for every bone, which carry a
// point of the standing body to where it is now. This runs at every picture, so it makes no new lists or objects.

import { clamp, ease, lerp, smooth, turnTo } from '../core/math.js';
import { ahead, going, hips, lift, phase, rate, share, standing, swinging } from './gait.js';
import { BALL, HEEL, NARROW, OUT, Soles, TIP, WIDE } from './soles.js';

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

const L1 = 0.41, L2 = 0.405; // the thigh and the shin: from the hip to the ankle
const LONG = L1 + L2 - 0.002; // a leg is never quite straight
const LEG = 0.9, ANKLE = 0.085, HIP = 0.092; // from the hip joint and from the ankle to the floor, and from the middle to a hip joint
const STILL = 0.894; // so high the hips are over the feet of somebody who stands
const UP = 16; // how quickly the hips come up again after a long step
const ROOM = 0.24; // an ankle never comes nearer to the hip
const TOES = 0.7, HEELS = -1.25; // so far the toes bend up when the heel leaves the ground, and so far that goes when a leg is too short
const SEAT = 0.4, UNDER = 0.1; // the seats of the trains are 0.43 m high and give way a little; so much of the body is below the hip joint
const THIGH = 1.5; // how far the thighs of somebody who sits go forward, in radians, if the legs are long enough for the feet to stand on the floor
const SHRUG = 0.07; // so far a shoulder goes up when the arm is too short for what is above
export const BUILT = 1.768; // metres from the floor to the top of the hair: for such a man are all numbers here and all shapes

const PI = Math.PI, TAU = Math.PI * 2;

// Where a hand goes, in the standing body (x forward, y up, z to the right). The strap is fixed to the train: the body may sink or rise under it.
// The phone and the lap go with the body.
export const STRAP = [0.18, 1.7, 0.24]; // a strap or the rail above, in a train that moves, when nobody tells where it is
const RAIL = 1.84; // the rail above the aisle of a train is 1.87 m high
const POLE = 1.3; // so high a hand holds a pole
const PHONE = [0.27, 1.19, 0.09]; // the phone, in front of the chest
const LAP = [0.2, 0.99, 0.12]; // a hand on the lap, on the top of a thigh

// Where the ankle is over the print of a foot whose heel or toes are up (ax ahead, ay up): it turns about the heel, about the ball while the toes lie flat, and about the tip.
let ax = 0, ay = 0;
function roll(pitch, bend) {
  if (pitch >= 0) {
    const c = Math.cos(pitch), s = Math.sin(pitch);
    ax = HEEL - HEEL * c - ANKLE * s;
    ay = -HEEL * s + ANKLE * c;
    return;
  }
  const toe = pitch + bend, c = Math.cos(toe), s = Math.sin(toe), u = BALL - TIP, k = Math.cos(pitch), n = Math.sin(pitch), v = ANKLE - 0.025; // the joint of the toes is 2.5 cm high
  ax = TIP + u * c - 0.025 * s - BALL * k - v * n;
  ay = u * s + 0.025 * c - BALL * n + v * k;
}

// The axes of the hips (H), of a thigh, a shin and a foot in the body: x, y and z of each, three numbers.
const H = new Float64Array(9), T = new Float64Array(9), F = new Float64Array(9);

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
    // Where the ankles are when somebody sits (ahead and up), and in a jump: one knee up, one leg behind.
    this.seat = L1 * Math.sin(this.thigh) + L2 * Math.sin(this.thigh + this.knee);
    // How the legs go just now, for soles.js: whether somebody walks, or stops and the legs come to rest; where both feet are in their cycle, how many seconds that takes,
    // for how much of it a foot stands, and how much of the way over it lies before it; how much they run (0 to 1), how much of that as fast as they can, and how much they
    // walk at all; how fast the body goes over the ground, how fast it will, how quickly that comes, how far it still turns, and which way it looks.
    this.go = { on: false, busy: false, q: new Float64Array(2), cycle: 1, stands: 0.6, front: 0.42, r: 0, fast: 0, g: 0, slope: 0, vx: 0, vz: 0, toX: 0, toZ: 0, grip: 10, turn: 0, c: 1, s: 0, size };
    this.feet = new Float64Array(16); // of both: its print x, y, z in the body and the way it points, how far heel or toes are up and the toes bent, the slope below it, and how much it is in the air
    this.shade = new Float64Array(12); // of both: where the ground below the shoe is in the body (x, y, z), which way the shoe points, how the ground slopes there, and how near to it the shoe is (0 to 1)
    this.away = new Float64Array(8); // so far a foot that stood is from where it would be, when nothing is known of the ground any more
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
    this.rise = this.pace = 0; // how fast the ground goes up under the feet, and how fast the body goes over it, both softly
    this.slope = 0; // so how steep it is
    this.mx = this.mz = 0; // how fast the body goes over the ground, softly
    this.last = NaN; // where the legs were in their cycle
    this.stands = this.front = 0; // for how much of its cycle a foot stands, and how much of that lies ahead of the body
    this.fast = 0; // how much of their run is as fast as they can
    this.rough = 0; // there are steps under the feet (0 to 1)
    this.drop = this.dropV = 0; // so much lower are the hips because a foot is far away, and how fast that changes
    this.away.fill(0);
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

  // The angles of a bone whose axes in the body are b, on one with the axes a.
  bone(j, a, b) {
    const { angle } = this, k = j * 3;
    angle[k] = Math.asin(clamp(a[6] * b[3] + a[7] * b[4] + a[8] * b[5], -1, 1));
    angle[k + 1] = Math.atan2(-(a[6] * b[0] + a[7] * b[1] + a[8] * b[2]), a[6] * b[6] + a[7] * b[7] + a[8] * b[8]);
    angle[k + 2] = Math.atan2(-(a[0] * b[3] + a[1] * b[4] + a[2] * b[5]), a[3] * b[3] + a[4] * b[4] + a[5] * b[5]);
  }

  // The legs: where the feet are, how high the hips go over them, and the angles that this makes. Gives how much higher the body is than when it stands with straight legs.
  legs(dt, p, g, r, air, sit, squat, apart, hipZ, roll, yaw) {
    const { go, feet: f, away, soles, size } = this, step = p.step ?? 0, v = (p.speed ?? 0) / size, slope = p.solids && p.ground ? soles.slope : this.slope, turn = p.turn ?? 0;
    const fast = (this.fast = r * smooth(5, 9.5, v)), cycle = 2 / (p.rate || rate(v, r, slope)), way = v * cycle;
    // Whoever turns brakes and has another slope before them, all at once: the legs change their rhythm softly then.
    const by = p.solids && p.ground && !soles.fresh && soles.turned > 0.01 ? 1 - Math.exp((-12 * dt) / soles.turned) : 1;
    const stands = (this.stands += (share(v, r, slope, way) - this.stands) * by), front = (this.front += (ahead(r, slope) - this.front) * by);
    for (let i = 0; i < 2; i++) go.q[i] = phase(step, i);
    // As long as nothing is known of the ground: where the feet of somebody are who goes straight on
    const wide = lerp(WIDE - 0.026 * this.wide, lerp(NARROW, 0.052, r), g) + 0.036 * apart, out = lerp(OUT * (1 - this.wide), 0.07, g);
    for (let i = 0, k = 0; i < 2; i++, k += 8) {
      const q = go.q[i], s = (q - stands) / (1 - stands), side = i ? 1 : -1;
      if (s <= 0) {
        f[k] = way * (stands * front - q);
        f[k + 1] = 0;
        f[k + 4] = standing(q / stands, r, fast, slope) * g;
        f[k + 5] = clamp(-f[k + 4], 0, TOES);
        f[k + 7] = 0;
      } else {
        f[k] = way * (stands * (front - 1) + going(s, r) - (1 - stands) * s);
        f[k + 1] = lift(s, r, fast, slope) * g;
        f[k + 4] = swinging(s, r, fast, slope) * g;
        f[k + 5] = clamp(-standing(1, r, fast) * g, 0, TOES) * (1 - smooth(0, 0.3, s));
        f[k + 7] = s;
      }
      f[k + 1] += slope * f[k];
      f[k + 2] = side * wide;
      f[k + 3] = side * out;
      f[k + 6] = Math.atan(slope);
    }
    // On the ground of the city each foot has its own place
    let base = 0;
    if (p.solids && p.ground && sit < 0.01) {
      go.on = (p.speed ?? 0) >= 0.2;
      go.busy = step !== this.last;
      go.cycle = cycle;
      go.stands = stands;
      go.front = front;
      go.r = r;
      go.fast = fast;
      go.g = g;
      go.slope = slope;
      go.c = Math.cos(turn);
      go.s = Math.sin(turn);
      // Where the body will be when a foot lands: the player knows how fast it wants to go. But not when a wall holds it back.
      const ox = p.vx - this.vx, oz = p.vz - this.vz, own = p.toX !== undefined && Math.sqrt(ox * ox + oz * oz) < 0.3 + 0.2 * Math.sqrt(p.vx * p.vx + p.vz * p.vz);
      go.vx = own ? p.vx : this.mx;
      go.vz = own ? p.vz : this.mz;
      go.toX = own ? p.toX : this.mx;
      go.toZ = own ? p.toZ : this.mz;
      go.grip = own ? p.grip : 10;
      go.turn = own && (p.toX || p.toZ) ? turnTo(turn, Math.atan2(p.toZ, p.toX)) : 0;
      soles.walk(dt, p, go);
      base = soles.body;
      for (let i = 0, k = 0; i < 2; i++, k += 8) {
        const { now, air: s, big, lean } = soles.feet[i], q = go.q[i], dx = now.x - p.x, dz = now.z - p.z;
        const x = (dx * go.c + dz * go.s) / size, y = (now.y - p.y) / size, z = (dz * go.c - dx * go.s) / size, face = turnTo(turn, now.face);
        away[i * 4] = x - f[k];
        away[i * 4 + 1] = y - f[k + 1];
        away[i * 4 + 2] = z - f[k + 2];
        away[i * 4 + 3] = face - f[k + 3];
        f[k] = x;
        f[k + 1] = y + (s ? lift(s, r, fast, slope) : 0);
        f[k + 2] = z;
        f[k + 3] = face;
        if (s) {
          f[k + 4] = swinging(s, r, fast, slope) * big + (lean - swinging(0, r, fast) * big) * (1 - smooth(0, 0.5, s));
          f[k + 5] = clamp(-lean, 0, TOES) * (1 - smooth(0, 0.3, s));
        } else {
          const at = q < 0.9 ? Math.min(1, q / stands) : 0;
          f[k + 4] = standing(at, r, fast, slope) * (at < 0.4 ? big : g);
          f[k + 5] = clamp(-f[k + 4], 0, TOES);
        }
        f[k + 6] = now.tilt;
        f[k + 7] = s;
      }
    } else {
      soles.forget(dt);
      const less = Math.exp(-14 * dt);
      for (let i = 0; i < 8; i++) f[(i >> 2) * 8 + (i & 3)] += away[i] *= less;
      base = soles.body;
    }

    // The hips
    H[0] = Math.cos(yaw);
    H[1] = Math.sin(roll) * Math.sin(yaw);
    H[2] = -Math.cos(roll) * Math.sin(yaw);
    H[3] = 0;
    H[4] = Math.cos(roll);
    H[5] = Math.sin(roll);
    H[6] = Math.sin(yaw);
    H[7] = -Math.sin(roll) * Math.cos(yaw);
    H[8] = Math.cos(roll) * Math.cos(yaw);
    const bend = squat * 5;
    let down = lerp(STILL + 0.01 * this.wide - 0.0066 * apart, hips(go.q[0], stands, r, fast, slope, way * stands * front, way * stands * (front - 1)), g) - LEG - (L1 + L2 - Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(bend)));
    down = lerp(down + base, 0, air);
    down = lerp(down, -this.sink, sit);
    // No leg is longer than it is: the hips come down to where both still get to their feet, and in time for a foot that will land.
    let need = 0;
    for (let i = 0; i < 2; i++) {
      this.hip(i, hipZ);
      const s = f[i * 8 + 7], far = (soles.feet[i].far = s ? 0 : down - this.most(i, HEELS));
      if (!s) need = Math.max(need, far);
      else if (p.solids && s > 0.35) need = Math.max(need, (down - base - this.lands(i, standing(0, r, fast, slope) * g)) * smooth(0.35, 1, s));
    }
    need *= (1 - air) * (1 - sit);
    if (this.last !== this.last || !p.solids) this.drop = need;
    if (need >= this.drop) {
      this.drop = p.solids ? ease(this.drop, need, 30, dt) : need;
      this.dropV = 0;
    } else {
      // Up again they come softly, like something on a spring that does not swing.
      const x = this.drop - need, j = (this.dropV + UP * x) * dt, e = Math.exp(-UP * dt);
      this.drop = need + (x + j) * e;
      this.dropV = (this.dropV - UP * j) * e;
    }
    down -= this.drop;
    for (let i = 0, k = 0; i < 2; i++, k += 8) {
      this.hip(i, hipZ);
      const side = i ? 1 : -1;
      // Is a foot that stands behind too far away, its heel goes up
      if (!f[k + 7] && f[k] < 0.05 && this.most(i, f[k + 4]) < down) {
        let lo = HEELS, hi = f[k + 4];
        for (let n = 0; n < 9; n++) {
          const mid = (lo + hi) / 2;
          if (this.most(i, mid) < down) hi = mid;
          else lo = mid;
        }
        f[k + 4] = lo;
        f[k + 5] = clamp(-lo, 0, TOES);
      }
      this.ankle(i, f[k + 4], f[k + 5]);
      // Does it stand so high that the leg has no room above it, its heel stays down.
      if (!f[k + 7] && f[k + 4] < 0 && this.ey > down + this.jy - ROOM) {
        let lo = f[k + 4], hi = 0;
        for (let n = 0; n < 7; n++) {
          const mid = (lo + hi) / 2;
          this.ankle(i, mid, clamp(-mid, 0, TOES));
          if (this.ey > down + this.jy - ROOM) lo = mid;
          else hi = mid;
        }
        f[k + 4] = hi;
        f[k + 5] = clamp(-hi, 0, TOES);
        this.ankle(i, hi, f[k + 5]);
      }
      if (soles.feet[i].air === 0) soles.feet[i].lean = f[k + 4];
      // Somebody who sits has the feet on the floor before the seat. In the air one knee is up and one leg behind.
      const x = lerp(lerp(this.ex, this.seat, sit), i ? -0.316 : 0.106, air), y = lerp(lerp(this.ey, ANKLE, sit) - down, LEG - (i ? 0.712 : 0.687), air), z = lerp(lerp(this.ez, side * 0.11, sit), side * 0.11, air);
      this.leg(i, x, Math.min(y, this.jy - ROOM), z, lerp(f[k + 3], side * 0.05, Math.max(air, sit)), lerp(lerp(f[k + 4] + f[k + 6], 0, sit), -0.3, air), lerp(f[k + 5], 0, Math.max(air, sit)));
    }
    this.last = step;
    for (let i = 0; i < 2; i++) this.under(i, p, air, sit);
    this.rough = ease(this.rough, !soles.fresh && (soles.feet[0].steps || soles.feet[1].steps) ? 1 : 0, 10, dt);
    return down;
  }

  // The ground below a shoe, for its dark spot. On a stair a foot in the air is over the step that it comes from or goes to.
  under(i, p, air, sit) {
    const { feet: f, shade: o, soles } = this, k = i * 8, n = i * 6, s = f[k + 7], foot = soles.feet[i], known = !soles.fresh;
    const y = !s ? f[k + 1] : known ? ((s < 0.5 ? foot.from.y : foot.to.y) - p.y) / this.size : this.slope * f[k];
    o[n] = lerp(f[k], this.seat, sit);
    o[n + 1] = lerp(y, 0, sit);
    o[n + 2] = lerp(f[k + 2], (i ? 1 : -1) * 0.11, sit);
    o[n + 3] = f[k + 3] * (1 - sit);
    o[n + 4] = f[k + 6] * (1 - sit);
    o[n + 5] = clamp(1 - Math.abs(f[k + 1] - y) / 0.14, 0, 1) * (1 - air);
  }

  // The ankle of a foot with its heel or its toes up so far: ex, ey, ez in the body.
  ankle(i, pitch, bend) {
    const { feet: f } = this, k = i * 8, c = Math.cos(f[k + 6]), s = Math.sin(f[k + 6]);
    roll(pitch, bend);
    const x = ax * c - ay * s;
    this.ex = f[k] + x * Math.cos(f[k + 3]);
    this.ey = f[k + 1] + ax * s + ay * c;
    this.ez = f[k + 2] + x * Math.sin(f[k + 3]);
  }

  // How high the body may be for a leg to get to its foot on the ground, with the heel up so far (only behind the body it can go up).
  most(i, pitch) {
    const k = i * 8, up = this.feet[k + 4], to = this.feet[k] > 0.05 ? up : Math.min(up, pitch);
    this.ankle(i, to, clamp(-to, 0, TOES));
    return this.reaches();
  }

  // The same for a foot in the air when it lands.
  lands(i, pitch) {
    const { rx, ry, rz } = this.soles.feet[i];
    roll(pitch, clamp(-pitch, 0, TOES));
    this.ex = rx + ax;
    this.ey = ry + ay;
    this.ez = rz;
    return this.reaches();
  }

  reaches() {
    const dx = this.ex - this.jx, dz = this.ez - this.jz;
    return this.ey - this.jy + Math.sqrt(Math.max(0.09, LONG * LONG - dx * dx - dz * dz));
  }

  // The hip joint of a leg, in the body before it goes up or down: jx, jy, jz. roll, yaw: the angles of the hips.
  hip(i, hipZ) {
    const z = i ? HIP : -HIP;
    this.jx = H[6] * z - 0.03 * H[3];
    this.jy = 0.93 + H[7] * z - 0.03 * H[4];
    this.jz = hipZ + H[8] * z - 0.03 * H[5];
  }

  // One leg (0 left, 1 right) from its hip joint to an ankle at (x, y, z), its foot turned to the right by face, with the toes up by pitch and bent up by bend.
  // The knee goes forward, more or less where the toes point.
  leg(i, x, y, z, face, pitch, bend) {
    const { angle: a, jx, jy, jz } = this, K = SIDE[i];
    let dx = x - jx, dy = y - jy, dz = z - jz;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, far = clamp(d, 0.22, LONG);
    dx /= d;
    dy /= d;
    dz /= d;
    const kx = Math.cos(face * 0.65), kz = Math.sin(face * 0.65), q = kx * dx - 0.35 * dy + kz * dz; // forward and a little down: right too when the foot is far behind and high
    let qx = kx - q * dx, qy = -0.35 - q * dy, qz = kz - q * dz;
    const ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
    qx /= ql;
    qy /= ql;
    qz /= ql;
    const along = (L1 * L1 - L2 * L2 + far * far) / (2 * far), across = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    // The thigh: y goes up along it, z is the axis of the knee
    T[3] = -(dx * along + qx * across) / L1;
    T[4] = -(dy * along + qy * across) / L1;
    T[5] = -(dz * along + qz * across) / L1;
    T[6] = dy * qz - dz * qy;
    T[7] = dz * qx - dx * qz;
    T[8] = dx * qy - dy * qx;
    T[0] = T[4] * T[8] - T[5] * T[7];
    T[1] = T[5] * T[6] - T[3] * T[8];
    T[2] = T[3] * T[7] - T[4] * T[6];
    this.bone(K.thigh, H, T);
    a[K.shin * 3 + 2] = -Math.acos(clamp((far * far - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
    // The shin, in the same place
    T[3] = -(dx * (far - along) - qx * across) / L2;
    T[4] = -(dy * (far - along) - qy * across) / L2;
    T[5] = -(dz * (far - along) - qz * across) / L2;
    T[0] = T[4] * T[8] - T[5] * T[7];
    T[1] = T[5] * T[6] - T[3] * T[8];
    T[2] = T[3] * T[7] - T[4] * T[6];
    const c = Math.cos(face), s = Math.sin(face), cp = Math.cos(pitch), sp = Math.sin(pitch);
    F[0] = c * cp;
    F[1] = sp;
    F[2] = s * cp;
    F[3] = -c * sp;
    F[4] = cp;
    F[5] = -s * sp;
    F[6] = -s;
    F[7] = 0;
    F[8] = c;
    this.bone(K.foot, T, F);
    a[K.toe * 3 + 2] = bend;
  }

  arm(i, swing, g, r, air, sit, rising) {
    const { angle: a } = this, K = SIDE[i];
    const u = K.uarm * 3, f = K.farm * 3, h = K.hand * 3;
    const rest = 1 - g;
    let shoulder = swing * g * lerp(0.42, lerp(0.62, 0.95, this.fast), r) + 0.03 + 0.1 * r + 0.05 * rest;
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
      this.mx = ease(this.mx, vx, 25, dt);
      this.mz = ease(this.mz, vz, 25, dt);
      this.rise = ease(this.rise, clamp(dy / dt, -4, 4), 8, dt);
      this.pace = ease(this.pace, Math.sqrt(vx * vx + vz * vz), 8, dt);
    } else {
      this.vx = this.vz = this.mx = this.mz = this.ax = this.az = this.rise = this.pace = 0;
      this.fresh = 2;
    }
    const up = clamp(this.rise / 0.9, 0, 1) * (1 - air) * (1 - this.hold); // climbing: a stair, a ramp (a train that climbs is not a stair)
    const dn = clamp(-this.rise / 0.9, 0, 1) * (1 - air) * (1 - this.hold); // going down
    this.idle = stride < 0.25 && air < 0.1 ? this.idle + dt : 0;

    // In a train that moves, the floor goes faster than the feet do: the body leans into what the train does, the legs are wide apart,
    // and a hand holds on above
    const world = this.fresh > 0 ? 0 : Math.hypot(this.vx, this.vz);
    this.slope = clamp(this.rise / Math.max(this.pace, 0.4), -0.7, 0.7) * (1 - air) * (1 - this.hold);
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
    if (p.visible === false) return void this.soles.forget(dt);

    // The hips: they go over the leg that carries the weight, tilt and turn
    const sw = this.sway * stand, still = (1 - sit) * (1 - air);
    const hipZ = (Math.cos(step) * 0.018 * g * (1 - 0.5 * r)) * still - 0.028 * sw;
    const roll = -Math.cos(step) * 0.04 * g * still + 0.06 * sw;
    const yaw = -Math.sin(step) * g * lerp(0.11, 0.2, r) * still;
    a[B.hips * 3] = roll;
    a[B.hips * 3 + 1] = yaw;
    const apart = this.wide * (1 + 1.2 * (1 - this.grip) * (1 - g)); // the legs in a train that goes, wider when nothing is there to hold on to
    const down = this.legs(dt, p, g, r, air, sit, squat, apart, hipZ, roll, yaw);
    this.arm(0, -Math.sin(step), g, r, air, sit, rising);
    this.arm(1, Math.sin(step), g, r, air, sit, rising);

    // The upper body: the hips turn one way, the shoulders the other, and it leans into a run
    const lean = (r * lerp(0.1, 0.17, this.fast) + g * 0.03 + up * 0.1 + dn * 0.03) * (1 - sit) + air * 0.08 + squat * 2.2 + this.pushF + phone * 0.08;
    const breathe = Math.sin(t * 1.7) * 0.012;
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

    // The body at the places of its joints, with no turn yet and not up or down, and the hands reach
    this.raise.fill(0);
    this.compose(0, 0, 0, hipZ);
    const m = this.matrices;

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
