// Where the two feet are in the world. A foot that stands stays where it is, and the body goes over it. Then it goes through the air to its next place, and looks
// for that on the ground which one sees: on a stair a step that it fits on, at a kerb the higher or the lower side. Whoever stops puts the feet side by side.
// The legs know the floor one step ahead, and the hips go from print to print: so a stair does not begin or end with a jerk.
// This runs at every picture, so it makes no new lists or objects.

import { clamp, ease, lerp, smooth, turnTo } from '../core/math.js';
import { ahead, going, rate, share } from './gait.js';

export const HEEL = -0.062, BALL = 0.135, TIP = 0.218; // the sole behind and before the ankle, in metres of the man that rig.js is made for
export const WIDE = 0.135, NARROW = 0.06, OUT = 0.15; // so far from the middle a foot stands and walks, and so much the toes of somebody who stands point out
const QUICK = 0.3; // seconds: the step of somebody who only puts the feet side by side
const TIDY = 0.05, LOOSE = 0.24; // metres: so far a foot of somebody who stands may be from its place, and so far ahead of it if the other one is at its own
const TURNS = 11; // how quickly the body turns, see player.js
const BACK = 0.68, ASIDE = 0.26, TWIST = 0.75; // metres and radians: no leg reaches further than this, and no foot turns further under the body
const FAR = 0.04; // metres: if the hips would have to sink more than that for a foot behind the body, it goes
const NEAR = 0.45; // metres of the world: what is so much higher or lower than the ground beside it is not for a foot
// But the body goes down from higher steps, see walk() in player.js, and the feet go with it: some stairs of the map begin so far below their footbridge. It is a little
// more than there, because the slope between two of the places counts, too. Up they only follow the body, or they would climb on to what stands beside its way.
const DOWN = 0.7 + 0.17;
const LOST = 0.3; // metres: a foot that would stand so much higher or lower than the body is there is on the wrong floor

// The ground from behind the heel to before the tip of the next print: so many places, so far from each other. The shoe covers SOLE of them, from FIRST on.
const GAP = 0.028, FIRST = 11, SOLE = 10, MANY = 2 * FIRST + SOLE + 1, GROUND = new Float64Array(MANY), SOME = [FIRST - 4, FIRST, FIRST + 5, FIRST + 10, FIRST + 14], MID = FIRST - HEEL / GAP;
const PATH = new Float64Array(16); // and on the way there
// Which share of the way the k-th of n places on it is. Not all as far from each other: else they would lie at the same place of every step, and miss its edge.
const place = (k, n) => (k < n ? (k - 0.6 * ((k * 0.618) % 1)) / n : 1);

// The floor at a place, for somebody who comes from another one (x0, z0) that is y high. What is further up or down is a wall or a hole for them: then it goes on as it
// was. So it does where a railing stands before a deep step.
function onto(solids, x0, z0, x, z, y, up, down) {
  const h = solids.floor(x, z, y, up), eye = Math.max(h, y) + 0.6;
  if (h > y + up + 0.001 || h < y - down) return y;
  return Math.abs(h - y) < NEAR || solids.clear(x0, eye, z0, x, eye, z) === 1 ? h : y;
}

// A print: where it is, how high the ground is there, which way it points, and how the ground slopes
const print = () => ({ x: 0, y: 0, z: 0, face: 0, tilt: 0 });
function copy(a, b) {
  a.x = b.x;
  a.y = b.y;
  a.z = b.z;
  a.face = b.face;
  a.tilt = b.tilt;
}

// The floor that comes, every quarter of a metre: as far ahead as somebody asks for it, and as far back as it was looked for. As long as they go straight on, only
// what is new has to be found.
const EVERY = 0.25, LONG = 40, KEEP = 8;
class Way {
  constructor() {
    this.high = new Float64Array(LONG);
    this.x = this.z = this.ux = this.uz = 0; // where it begins, and in which direction it goes
    this.on = 0; // so far from there the body is
    this.many = 0; // of so many places the height is known
  }

  // The body is at (p.x, p.z), on a floor so high, and goes in the direction (ux, uz).
  look(p, ux, uz, floor) {
    const dx = p.x - this.x, dz = p.z - this.z;
    this.solids = p.solids;
    this.on = dx * this.ux + dz * this.uz;
    if (this.many && this.on >= 0 && ux * this.ux + uz * this.uz > 0.995 && Math.abs(dx * this.uz - dz * this.ux) < 0.1) {
      const gone = Math.floor(this.on / EVERY) - KEEP;
      if (gone >= KEEP) {
        this.high.copyWithin(0, gone, this.many);
        this.many = Math.max(0, this.many - gone);
        this.x += this.ux * gone * EVERY;
        this.z += this.uz * gone * EVERY;
        this.on -= gone * EVERY;
      }
      if (this.many > 1 && Math.abs(this.at(0) - floor) < 0.12) return;
    }
    this.x = p.x;
    this.z = p.z;
    this.ux = ux;
    this.uz = uz;
    this.on = 0;
    this.high[0] = floor;
    this.many = 1;
  }

  // How high the floor is so many metres ahead
  at(far) {
    const { high, solids } = this, s = clamp((this.on + far) / EVERY, 0, LONG - 1.01), i = Math.floor(s);
    for (; this.many < i + 2; this.many++) {
      const b = this.many * EVERY, a = b - EVERY;
      high[this.many] = onto(solids, this.x + this.ux * a, this.z + this.uz * a, this.x + this.ux * b, this.z + this.uz * b, high[this.many - 1], NEAR, DOWN);
    }
    return lerp(high[i], high[i + 1], s - i);
  }

  // The floor of the body beside a place: at an edge there are two, and then it is the one that is nearer to a height.
  beside(x, z, y) {
    const far = (x - this.x) * this.ux + (z - this.z) * this.uz, i = Math.floor(clamp(far / EVERY, 0, LONG - 1.01));
    this.at(far - this.on);
    const a = this.high[i], b = this.high[i + 1];
    return Math.abs(a - y) < Math.abs(b - y) ? a : b;
  }

  // How steep it is from there on for so many metres, 1 is 45 degrees
  slope(from, far) {
    return clamp((this.at(from + far) - this.at(from)) / far, -0.7, 0.7);
  }

  // How steep the step is that goes over a place, or the one after it if that is steeper: the steps are short from before a stair until behind it.
  steep(at, far) {
    const next = this.slope(at, far), here = this.slope(at - 0.7 * far, far);
    return Math.abs(here) > Math.abs(next) ? here : next;
  }
}

class Foot {
  constructor(side) {
    this.side = side; // -1 left, 1 right
    this.now = print(); // where it is
    this.from = print(); // where it stood last
    this.to = print(); // where it goes
    this.goal = print(); // where it should go: `to` follows softly
    this.reset();
  }

  reset() {
    this.air = 0; // how much of its way through the air it has made. 0: it stands
    this.q = 0; // where it was in its cycle at the last picture
    this.big = 0; // how big its last step was, 0 to 1
    this.lean = 0; // of the foot, when it left the ground
    this.hump = 0; // so much higher than a straight line it goes, to get over the edges of steps
    this.high = 0; // softly
    this.own = false; // it goes on its own, long before the rhythm of the legs asks for it
    this.old = this.new = 0; // how high its last print is, and its next one, as the body follows them
    this.ahead = 0; // it lands so much of a cycle before the body is over it
    this.top = 0; // how high the higher one of its two places is, softly
    this.late = this.soon = 0; // for so much of its way it only goes up at first, or only down in the end
    this.up = this.down = 0.3; // how soon it has to be that high, and how late it may come down, as shares of its way
    this.lx = this.lz = NaN; // the place around which it has looked for the next print
    this.steps = false; // are there steps?
    this.far = 0; // it stands, and the hips have to sink so much for its leg, see Rig
    this.good = false; // somebody stands, and it is where it should be
    this.off = 0; // so far it is from there
    this.x = this.y = this.z = 0; // where it is on its way, without what it goes to the side and over edges
    this.u = 0; // and how much of the way that is
    this.rx = this.ry = this.rz = 0; // where it will be when it lands, seen from the body, in metres of the man
    this.gx = this.gy = this.gz = this.gf = 0; // where the body was then
  }
}

export class Soles {
  constructor() {
    this.feet = [new Foot(-1), new Foot(1)];
    this.way = new Way();
    this.reset();
  }

  reset() {
    this.fresh = true; // nothing is known yet: at once to their places
    this.body = 0; // how much higher than the player the body goes, because of where the feet are, in metres of the man
    this.slope = 0; // how steep the way is over which the next step goes, 1 is 45 degrees
    this.step = 1; // and how long that is, in metres of the world
    this.turned = 0; // how far they have turned on a slope just now, 1 is 57 degrees or more, and soon that is forgotten
    this.hurry = 0; // 1: the foot that stands is so far away that the other one has to come down soon
    this.way.many = 0;
    this.deep = 0; // how deep the treads of the stair are on which somebody walks, in metres of the man. 0: no stair
    this.shift = 0; // and so far before the best place for the body the last foot went down there, to stand well on a step
    this.wait = 0;
    this.feet[0].reset();
    this.feet[1].reset();
  }

  // How steep the way is over which the next step goes: the legs have to know that before the body is there.
  comes(dt, p) {
    const wish = Math.hypot(p.toX, p.toZ), v = Math.max(wish, p.speed);
    let slope = 0;
    this.turned = ease(this.turned, 0, 5, dt);
    if (p.ground && v >= 0.2) {
      const x = wish ? p.toX / wish : p.vx / v, z = wish ? p.toZ / wish : p.vz / v;
      if (Math.abs(this.slope) > 0.05) this.turned = Math.max(this.turned, Math.min(1, 4 * Math.abs(this.slope)) * Math.min(1, Math.abs(turnTo(p.turn, Math.atan2(z, x)))));
      this.way.look(p, x, z, p.y - (p.up || 0));
      this.step = clamp(0.42 * v, 0.3, 3);
      slope = this.way.steep(0.05 * v, this.step);
    }
    return (this.slope = ease(this.slope, slope, 14 - 7 * this.turned, dt));
  }

  // One picture further. p: the player. go: how they walk, see Rig.
  walk(dt, p, go) {
    const { feet } = this, floor = p.y - (p.up || 0);
    if (this.fresh) this.begin(p, go, floor);
    this.wait -= dt;
    this.hurry = 0;
    for (let i = 0; i < 2; i++) {
      const f = feet[i], q = go.q[i], was = f.q, beat = q !== was && was > Math.min(0.25, go.stands - 0.05); // by the rhythm of the legs, or on its own
      f.q = q;
      if (f.air > 0) {
        if (!beat) f.air += dt / QUICK;
        else f.air = q < was ? 1 : 1 - ((1 - f.air) * (1 - q)) / (1 - was);
        if (f.air >= 1) this.land(f);
        else this.aim(f, beat ? (1 - q) * go.cycle : (1 - f.air) * QUICK, dt, p, go);
      } else if (this.leaves(f, feet[1 - i], q, p, go, floor)) {
        copy(f.from, f.now);
        f.old = f.new;
        f.x = f.now.x;
        f.y = f.now.y;
        f.z = f.now.z;
        f.u = 0;
        f.air = 1e-6;
        f.lx = NaN;
        f.good = false;
        this.aim(f, go.on ? (1 - q) * go.cycle : QUICK, 0, p, go);
        // Up a stair it goes up before it goes ahead, and down it goes ahead before it goes down.
        const up = f.hump ? f.to.y - f.from.y : 0;
        f.late = up > 0.05 ? 0.14 : 0;
        f.soon = up < -0.05 ? 0.12 : 0;
        f.high = f.hump;
        f.top = Math.max(f.from.y, f.to.y);
        if (beat) f.air = clamp((q - go.stands) / (1 - go.stands), 1e-6, 0.1);
        f.own = !go.on || q < go.stands * go.front;
        f.big = go.on ? go.g : 0.3;
      }
      if (f.air > 0) this.fly(f, go, dt);
    }
    if (this.wait <= 0) this.wait = 0.5;
    const { fresh } = this;
    this.fresh = false;
    // From print to print: over each of them the body is as high as that one, and in between it goes on softly. A foot in the air counts with its old print, and
    // with its new one as soon as that is nearer. Whoever stands is between both feet, and a foot that goes on its own takes the body along bit by bit.
    let high = 0;
    for (let i = 0; i < 2; i++) {
      const f = feet[i], u = go.q[i] - go.stands * go.front, late = u - Math.round(u), all = this.weight(late, go.g), rest = f.own ? all : (1 - go.g) / 2;
      const y = f.air > 0 ? f.to.y : f.now.y, sure = f.air > 0 && (f.own ? f.air < 0.1 : late > 0); // it may still change its mind
      if (fresh) f.old = f.from.y;
      f.new = sure || fresh ? y : ease(f.new, y, 14, dt);
      high += f.air > 0 ? (all - rest) * (late > 0 ? f.old : f.new) + rest * lerp(f.old, f.new, smooth(0, 1, f.air)) : all * f.new;
    }
    this.body = (high - p.y) / go.size;
  }

  // How much the height of one foot counts for the body, that is over it just now (0), or was or will be so much of a cycle ago (more) or from now (less). For both
  // feet together that is 1. g: how much somebody walks.
  weight(late, g) {
    const a = 1 - 2 * Math.abs(late);
    return lerp(0.5, (a + smooth(0, 1, a)) / 2, g);
  }

  // How high the other foot stands when this one lands, or has stood just before that
  other(f, go) {
    const i = f.side < 0 ? 1 : 0, o = this.feet[i];
    return o.air > 0 ? (go.q[i] > 0.5 ? o.to.y : o.from.y) : o.now.y;
  }

  // Nobody has seen the feet until now: where they would be.
  begin(p, go, floor) {
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], { from, now, to } = f, q = go.q[i], air = go.on && q > go.stands ? (q - go.stands) / (1 - go.stands) : 0;
      f.reset();
      f.q = q;
      from.x = p.x;
      from.y = floor;
      from.z = p.z;
      from.face = p.turn;
      from.tilt = 0;
      this.aim(f, go.on ? (q > go.stands ? 1 - q : -q) * go.cycle : 0, 0, p, go);
      copy(now, to);
      f.big = go.g;
      f.air = air;
      if (!air) this.land(f);
      else {
        const way = Math.max(0, go.cycle);
        from.x = to.x - go.vx * way;
        from.z = to.z - go.vz * way;
        f.x = lerp(from.x, to.x, going(air, go.r));
        f.y = lerp(from.y, to.y, going(air, go.r));
        f.z = lerp(from.z, to.z, going(air, go.r));
        f.u = going(air, go.r);
        f.lean = -1;
      }
    }
  }

  land(f) {
    copy(f.now, f.to);
    copy(f.from, f.to);
    f.air = 0;
    f.good = false;
  }

  // Does a foot that stands go now?
  leaves(f, other, q, p, go, floor) {
    const { now } = f, dx = now.x - p.x, dz = now.z - p.z, x = (dx * go.c + dz * go.s) / go.size, z = (dz * go.c - dx * go.s) / go.size;
    // When the body turns further than a leg does, the foot turns on its ball.
    const twist = turnTo(p.turn, now.face), more = twist - clamp(twist, -TWIST, TWIST);
    if (more) {
      const k = BALL * go.size;
      now.x += Math.cos(now.face) * k;
      now.z += Math.sin(now.face) * k;
      now.face -= more;
      now.x -= Math.cos(now.face) * k;
      now.z -= Math.sin(now.face) * k;
    }
    if (go.on) {
      if (other.air && go.r < 0.02) this.hurry = clamp((Math.hypot(x, z) - 0.6) / 0.2, 0, 1);
      if (q >= go.stands && q < 0.9) return true;
      return q > 0.03 && ((f.far > FAR && x < 0 && go.r < 0.5) || Math.abs(x) > BACK || Math.abs(z - f.side * NARROW) > ASIDE) && (go.r > 0.05 || !other.air); // who walks always has a foot on the ground
    }
    if (go.busy || other.air) return false;
    // Somebody stands: is each foot at its place? If not, the one that is further from it goes first.
    if (this.rests(f, p, floor)) return false;
    this.judge(f, p, go, floor);
    if (!this.rests(other, p, floor)) this.judge(other, p, go, floor);
    f.good = f.off < TIDY || (f.off < LOOSE && other.off < TIDY);
    if (!f.good) return f.off >= other.off;
    // The ground can have come only now, with the street.
    const { x: u, z: w, face } = now;
    this.look(f, u, w, face, p, go, true);
    copy(now, f.goal);
    now.x = u;
    now.z = w;
    now.face = face;
    copy(f.from, now);
    copy(f.to, now);
    return false;
  }

  // What is known of a foot that stands stays so for as long as the body does not move.
  rests(f, p, floor) {
    return f.good && Math.abs(f.gx - p.x) + Math.abs(f.gz - p.z) < 0.03 && Math.abs(turnTo(p.turn, f.gf)) < 0.2 && Math.abs(f.gy - floor) < 0.02 && this.wait > 0;
  }

  // How far a foot is from where it should stand. A little ahead is as good as beside the other one, behind it or to the side is not.
  judge(f, p, go, floor) {
    const { now, to } = f;
    copy(f.from, now);
    f.lx = NaN;
    this.aim(f, 0, 0, p, go);
    const dx = (now.x - to.x) / go.size, dz = (now.z - to.z) / go.size, x = dx * go.c + dz * go.s, z = dz * go.c - dx * go.s;
    f.off = Math.hypot(x > 0 ? x : 2 * x, 3 * z) + Math.max(0, Math.abs(turnTo(to.face, now.face)) - 0.3);
    if (Math.hypot(dx, dz) < TIDY) f.off = Math.min(f.off, 0.9 * TIDY);
    f.gx = p.x;
    f.gy = floor;
    f.gz = p.z;
    f.gf = p.turn;
  }

  // Where a foot goes down in `left` seconds: so far before the body that this comes over it while it stands.
  aim(f, left, dt, p, go) {
    const { to, goal } = f;
    let t = 0.3;
    f.ahead = 0;
    if (go.on) {
      const wish = Math.hypot(go.toX, go.toZ);
      let { cycle } = go;
      f.ahead = go.front * go.stands;
      if (wish) {
        // It reckons with the rhythm that they will have then: somebody who starts gets quicker, and near a stair the steps are shorter.
        const v = wish / go.size, r = lerp(wish > 2.7 ? 1 : 0, go.r, Math.exp(-7 * left)), slope = this.way.steep(left * wish, this.step);
        cycle = 2 / rate(v, r, slope, this.deep);
        left *= (1 + cycle / go.cycle) / 2;
        f.ahead = ahead(r, slope) * share(v, r, slope, v * cycle);
      }
      t = f.ahead * cycle;
    }
    t += left;
    const side = f.side * lerp(WIDE, lerp(NARROW, 0.052, go.r), go.g) * go.size;
    // The body gets to its speed, or stops, a little at a time. And it turns.
    const e = (1 - Math.exp(-go.grip * t)) / go.grip, turn = p.turn + go.turn * (1 - Math.exp(-TURNS * left));
    let x = p.x + go.vx * e + go.toX * (t - e) - Math.sin(turn) * side, z = p.z + go.vz * e + go.toZ * (t - e) + Math.cos(turn) * side;
    if (f.air > 0.4) {
      // Whoever stops puts a foot down where it is just now, and not back.
      const ux = f.x - f.from.x, uz = f.z - f.from.z, far = Math.sqrt(ux * ux + uz * uz) || 1, back = clamp(((f.x - x) * ux + (f.z - z) * uz) / far, 0, 0.3 * go.size) / far;
      x += ux * back;
      z += uz * back;
    }
    const face = turn + f.side * lerp(OUT, 0.07, go.g);
    // Near the end of its way it has made up its mind, if nothing much happens.
    const lx = x - f.lx, lz = z - f.lz, far = Math.sqrt(lx * lx + lz * lz);
    if (f.air < 0.72 || far > (f.steps ? 0.22 : 0.08)) {
      if (!(far < 0.05 + 0.1 * (1 - f.air))) this.look(f, x, z, face, p, go, false);
      else if (!f.steps) {
        // On even ground it goes along with the body.
        goal.x = x;
        goal.z = z;
        goal.face = face;
      }
    }
    const k = f.air > 1e-3 ? Math.min(1, dt * (20 + 2 / Math.max(left, 0.01))) : 1;
    to.x += (goal.x - to.x) * k;
    to.y += (goal.y - to.y) * k;
    to.z += (goal.z - to.z) * k;
    to.tilt += (goal.tilt - to.tilt) * k;
    to.face += turnTo(to.face, goal.face) * k;
    // Where the body will be then
    const e1 = (1 - Math.exp(-go.grip * left)) / go.grip, bx = go.vx * e1 + go.toX * (left - e1), bz = go.vz * e1 + go.toZ * (left - e1), dx = to.x - p.x - bx, dz = to.z - p.z - bz, c = Math.cos(turn), s = Math.sin(turn);
    f.rx = (dx * c + dz * s) / go.size;
    f.ry = ((1 - this.weight(-f.ahead, go.g)) * (to.y - this.other(f, go))) / go.size; // against the height of the body then
    f.rz = (dz * c - dx * s) / go.size;
  }

  // The floor at the k-th of n places on the way from a print, for somebody who comes from another one (x0, z0) that is y high. The feet see its steps, too.
  pass(k, n, from, dx, dz, solids, x0, z0, y, up, down) {
    const t = place(k, n), x = from.x + dx * t, z = from.z + dz * t, h = onto(solids, x0, z0, x, z, y, up, down);
    PATH[k - 1] = h + solids.tread(x, z, h);
    return h;
  }

  // How high the ground is that one sees at one of the places around a print, and what is far below or above it is none.
  ground(k, solids, x, z, c, s, y, size) {
    const o = (HEEL + (k - FIRST) * GAP) * size, px = x + c * o, pz = z + s * o, h = solids.floor(px, pz, y, NEAR);
    return (GROUND[k] = h > y - NEAR && h < y + NEAR + 0.001 ? h + solids.tread(px, pz, h) : -Infinity);
  }

  // Looks for a print near (x, z), and for what is on the way there. stay: only how high the ground is, at this very place.
  look(f, x, z, face, p, go, stay) {
    const { from, goal } = f, { solids } = p, { size } = go, c = Math.cos(face), s = Math.sin(face), dx = x - from.x, dz = z - from.z, far = Math.hypot(dx, dz), n = clamp(Math.ceil(far / 0.2), 1, PATH.length);
    f.lx = x;
    f.lz = z;
    // The floor on the way, from place to place: up a stair the next print is so high that nobody would find it from here. It begins beside the body, and goes on
    // and back from there: so the feet are always on the floor that carries the body. From its last print a foot could lose that, and on a slope for ever.
    const low = go.on ? DOWN : NEAR, beside = far ? ((p.x - from.x) * dx + (p.z - from.z) * dz) / (far * far) : 1;
    let mid = 1;
    while (mid < n && place(mid, n) < beside) mid++;
    const own = this.pass(mid, n, from, dx, dz, solids, p.x, p.z, p.y - (p.up || 0), NEAR, low);
    let y = own;
    for (let k = mid - 1; k > 0; k--) y = this.pass(k, n, from, dx, dz, solids, from.x + dx * place(k + 1, n), from.z + dz * place(k + 1, n), y, low, NEAR);
    y = own;
    for (let k = mid + 1; k <= n; k++) y = this.pass(k, n, from, dx, dz, solids, from.x + dx * place(k - 1, n), from.z + dz * place(k - 1, n), y, NEAR, low);
    // Where an edge does not lie straight across, a foot can still be on the bridge while the body is on the stair below it already. Then it takes the floor of the
    // body, if there is one at its place, too: behind a railing there is none.
    if (go.on && this.way.many) {
      const floor = this.way.beside(x, z, y), h = Math.abs(y - floor) > LOST ? solids.floor(x, z, floor, NEAR) : y;
      if (Math.abs(h - floor) < NEAR) y = h;
    }
    // On even ground and on a ramp a few places tell enough.
    for (let i = 0; i < SOME.length; i++) this.ground(SOME[i], solids, x, z, c, s, y, size);
    const a = GROUND[SOME[0]], b = GROUND[SOME[4]], rise = (b - a) / (SOME[4] - SOME[0]);
    let even = Math.abs(rise) < 0.5 * GAP * size;
    for (let i = 1; i < 4 && even; i++) even = Math.abs(GROUND[SOME[i]] - a - rise * (SOME[i] - SOME[0])) < 0.008;
    let shift = 0, jump = 0;
    if (even) {
      goal.y = a + rise * (MID - SOME[0]);
      goal.tilt = Math.atan(rise / (GAP * size));
    } else {
      for (let k = 0; k < MANY; k++) if (!SOME.includes(k)) this.ground(k, solids, x, z, c, s, y, size);
      for (let k = 1; k < MANY; k++) if (Math.abs(GROUND[k] - GROUND[k - 1]) < 1) jump = Math.max(jump, Math.abs(GROUND[k] - GROUND[k - 1]));
      // A step that is much higher or lower than the other foot is only for who runs.
      const other = this.other(f, go), most = lerp(0.47, 0.7 + 0.25 * go.fast, go.r);
      let least = Infinity, best = FIRST;
      for (let j = stay ? FIRST : 0; j + SOLE < (stay ? FIRST + SOLE + 1 : MANY); j++) {
        const fit = this.fits(j, size), cost = stay ? fit : fit + 3 * Math.max(0, Math.abs(this.top - other) / size - most);
        if (cost < least) {
          least = cost;
          best = j;
        }
      }
      this.fits(best, size);
      goal.y = this.top > -Infinity ? this.top : y;
      goal.tilt = this.tilt;
      // Heel and tip do not touch the step behind them or before them
      const behind = GROUND[best - 1] > goal.y + 0.04, before = GROUND[best + SOLE + 1] > goal.y + 0.04;
      shift = stay ? 0 : (best - FIRST + (behind && !before ? 0.4 : before && !behind ? -0.4 : 0)) * GAP * size;
    }
    goal.x = x + c * shift;
    goal.z = z + s * shift;
    goal.face = face;
    f.steps = !even;
    if (stay) return;
    // Over the edges that lie on the way
    const up = goal.y - from.y, first = 0.218 * size, last = 0.062 * size;
    let hump = 0, u0 = 1, u1 = 0;
    for (let k = 1; k < n; k++) {
      const d = far * place(k, n), h0 = PATH[k - 1] - from.y;
      if (h0 - up * place(k, n) < 0.03 && jump < 0.04) continue;
      const p0 = clamp((d - first) / far, 0, 1), p1 = clamp((d + last) / far, 0, 1), need = h0 - up * (up > 0 ? p0 : p1);
      if (need < 0.02) continue;
      hump = Math.max(hump, need);
      u0 = Math.min(u0, p0);
      u1 = Math.max(u1, p1);
    }
    f.hump = hump && hump + 0.02;
    f.up = clamp(Math.sqrt(u0 / 3), 0.12, 0.4);
    f.down = clamp(Math.sqrt((1 - u1) / 3), 0.12, 0.4);
    // The treads of a stair are as deep as its steps are high, for this slope. And the legs find the rhythm in which the feet need no longer steps or shorter ones.
    const down = Math.max(Math.abs(go.slope), go.on ? Math.abs(this.way.slope(Math.hypot(x - p.x, z - p.z), this.step)) : 0), steep = down > 0.2 && jump > 0.06;
    if (steep) this.deep = jump / down / size;
    else if (down <= 0.2) this.deep = 0; // on the last steps, with the next place already behind the stair, it stays as it is
    this.shift = steep ? shift / size : 0;
  }

  // How badly a shoe stands whose heel is at place j: it should not hang over an edge, but heel or tip may a little, and there should be room for it to go up or down.
  // Leaves behind how high it stands there, and how it is tilted.
  fits(j, size) {
    const a = GROUND[j], b = GROUND[j + SOLE], rise = (b - a) / SOLE;
    let top = -Infinity, even = Math.abs(rise) < 0.5 * GAP * size, cost = Math.abs(j - FIRST) * GAP;
    for (let m = 0; m <= SOLE; m++) {
      top = Math.max(top, GROUND[j + m]);
      even = even && Math.abs(GROUND[j + m] - a - rise * m) < 0.01;
    }
    if (even) {
      this.top = a + rise * (MID - FIRST);
      this.tilt = Math.atan(rise / (GAP * size));
      return cost;
    }
    this.top = top;
    this.tilt = 0;
    for (let m = 0; m <= SOLE; m++) if (GROUND[j + m] < top - 0.02) cost += m < 3 ? 0.018 : m > 8 ? 0.03 : m > 7 ? 0.06 : 0.25;
    if (GROUND[j + SOLE + 1] > top + 0.04 || GROUND[j - 1] > top + 0.04) cost += 0.1;
    if (GROUND[j + SOLE + 2] > top + 0.04 || GROUND[j - 2] > top + 0.04) cost += 0.02;
    return cost;
  }

  // A foot on its way through the air: over the ground slowly off and slowly on, and over the edges of the steps.
  fly(f, go, dt) {
    const { from, to, now, air: s, late, soon } = f, u = Math.max(f.u, going(clamp((s - late) / (1 - late - soon), 0, 1), go.r)), out = 0.018 * go.size * f.side * Math.sin(Math.PI * s) * go.g;
    // Of the way that is left it makes this share now. So it never goes back when its place changes, only slower or faster.
    const k = f.u < 0.999 ? clamp((u - f.u) / (1 - f.u), 0, 1) : 1;
    f.u = u;
    f.x += (to.x - f.x) * k;
    f.y += (to.y - f.y) * k;
    f.z += (to.z - f.z) * k;
    now.x = f.x - go.s * out;
    now.z = f.z + go.c * out;
    now.y = f.y;
    f.high = ease(f.high, f.hump, 25, dt);
    f.top = ease(f.top, Math.max(from.y, to.y), 12, dt); // whoever stops may have another place all at once
    if (f.high > 1e-3) {
      // Never higher than it has to: over the higher one of the two places nothing is in its way.
      const way = 1 - late - soon, over = now.y + f.high * smooth(0, late + way * f.up, s) * (1 - smooth(1 - soon - way * f.down, 1, s)), most = f.top + 0.01, h = clamp(0.5 + (most - over) / 0.12, 0, 1);
      now.y = Math.max(now.y, lerp(most, over, h) - 0.06 * h * (1 - h));
    }
    now.face = from.face + turnTo(from.face, to.face) * smooth(0.1, 0.8, s);
    now.tilt = lerp(from.tilt, to.tilt, s);
  }

  // Nothing to feel: in a train, in the air, on a seat.
  forget(dt) {
    this.fresh = true;
    this.deep = this.shift = this.slope = this.hurry = this.way.many = 0;
    this.body *= Math.exp(-12 * dt);
  }
}
