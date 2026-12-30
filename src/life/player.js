// The person you control: walking, running, jumping, and the camera that follows.

import { clamp, ease, turnTo } from '../core/math.js';
import { STEEP } from '../world/solids.js';
import { Avatar } from './avatar.js';
import { LOOKS, RATIO, SIZE, TALL } from './avatar-dress.js';
import { rate } from './gait.js';

const WALK = 1.7, JOG = 3.7, SPRINT = 7.6;
const RADIUS = 0.32;
const ROOM = 0.25; // between the camera and a wall: nearer than this, the picture would begin behind it
const UNDER = 0.35; // between the camera and a ceiling
const SIDE = 0.42; // the camera looks past the right shoulder of the player
const RISE = 4; // metres a second: how fast the camera comes up again from under a ceiling
const LOW = 0.3; // above the feet of the player: lower it does not go to look through a door
const REST = Math.PI * (0.5 + 2 * 0.14); // where the legs are in their cycle when somebody stands: a little after a foot has touched the ground
export const TURNS = 11; // how quickly the body turns to where it goes
const KEEP = 0.3; // so far above the middle of the picture the head of the player may be, as an angle

export class Player {
  constructor(scene, materials, options) {
    this.spots = options?.spots;
    // Weak devices (no shadows) get the plain body
    this.avatar = new Avatar(scene, materials.light, { look: LOOKS.traveller, size: SIZE, shadows: options?.shadows ?? true, plain: options?.plain ?? options?.shadows === false });
    this.x = this.z = this.y = 0;
    this.vx = this.vz = this.vy = 0;
    this.toX = this.toZ = 0; // the speed that they want, and how quickly they get it: the feet go where the body will be
    this.grip = 9;
    this.turn = 0; // direction the body faces
    this.step = 0;
    this.stride = 0;
    this.rate = 0; // steps a second
    this.sit = 0;
    this.air = 0;
    this.ground = true;
    this.high = 0; // metres above the ground, after a jump
    this.aloft = false; // on a high bridge, or in the air above it?
    this.held = false; // has the water below the bridge stopped the jump at its rail?
    this.caught = false; // came down between walls that are closer to each other than the body is wide, such as those of a ticket gate?
    this.up = 0; // how far a pavement lifts the feet above the floor below it
    this.solids = null; // what they walk on just now, for their feet, see soles.js
    this.dt = undefined; // the step of the game at this picture, set by the game before it draws (without it the avatar takes the clock)
    // In a train: the nearest point of the rail above, seen from the body (x ahead, z to the right), the nearest strap and the nearest pole. The train code sets them.
    this.railX = this.railZ = this.strapX = this.strapY = this.strapZ = this.poleX = this.poleZ = undefined;
    this.visible = true;
  }

  place(x, y, z, turn = this.turn) {
    Object.assign(this, { x, y, z, turn, vx: 0, vy: 0, vz: 0, ground: true, aloft: false, caught: false, up: NaN, railX: undefined, railZ: undefined }); // up: not known yet
    this.avatar?.reset();
  }

  // want: { x, y } from the input, yaw: camera direction
  walk(dt, want, yaw, { run, jump, solids, limit }) {
    const speed = Math.hypot(want.x, want.y);
    const top = speed < 0.05 ? 0 : run ? SPRINT : speed < 0.55 ? WALK : JOG;
    // Camera forward is (-sin yaw, -cos yaw) on the ground.
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    let gx = 0, gz = 0;
    if (top) {
      gx = ((fx * want.y - fz * want.x) / speed) * top;
      gz = ((fz * want.y + fx * want.x) / speed) * top;
    }
    const grip = (this.grip = this.ground ? (top ? 9 : 12) : 1.6);
    this.vx = ease(this.vx, (this.toX = gx), grip, dt);
    this.vz = ease(this.vz, (this.toZ = gz), grip, dt);
    if (top) this.turn += turnTo(this.turn, Math.atan2(gz, gx)) * (1 - Math.exp(-TURNS * dt));

    if (jump && this.ground) {
      this.vy = 5.1;
      this.ground = false;
      this.held = this.aloft && solids.wet(this.x, this.z);
    }
    if (this.ground && this.up) this.y -= this.up; // down to the floor, for as long as the feet look for it
    // Small steps, so nobody runs through a thin wall.
    const steps = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.22));
    for (let i = 0; i < steps; i++) {
      // Above the water nobody jumps over the rail of a bridge: it counts from the floor on.
      const low = !this.ground && this.held ? this.y - this.high : this.y;
      const nx = this.x + (this.vx * dt) / steps, nz = this.z + (this.vz * dt) / steps;
      // Who comes down inside a ticket gate has to get out of it again, through its side: push() stops only who walks into a place that is too narrow for them.
      if (this.caught || (!this.ground && !this.held)) this.caught = solids.tight(this.x, this.z, RADIUS, low + 0.45, this.y + TALL);
      const p = solids.push(nx, nz, RADIUS, low + 0.45, this.y + TALL, this);
      const at = limit ? limit(p.x, p.z, this) : p;
      const f = solids.floor(at.x, at.z, this.y, this.ground ? 0.55 : 0.3);
      if (f === -Infinity && this.ground) continue; // nothing to stand on there
      // At the inside of a bend stairs can be so steep that the next step is too high for the feet. Nobody slips through below it
      if (this.ground && f < this.y - 0.7 && solids.floor(at.x, at.z, this.y, TALL) > this.y) continue;
      // nor in the water below a bridge. And nobody flies over the edge of the water, as through a gap between two bridges
      if ((this.aloft || (!this.ground && solids.dry(this.x, this.z, at.x, at.z) < 1)) && solids.sinks(at.x, at.z, f)) continue;
      this.aloft = solids.aloft(at.x, at.z, f);
      const { x, z } = this;
      this.x = at.x;
      this.z = at.z;
      if (this.ground) {
        if (f < this.y - 0.7) { // walked off an edge. If it is the next flight of a footbridge that lies below, its rail holds them as well, although they are still higher
          this.ground = false;
          this.held = solids.raised(at.x, at.z, f);
          this.high = this.y - f;
        } else {
          // Onto a floor or down from it softly, like up a kerb. A slope is no step.
          if (Math.abs(f - this.y) > 0.03 + STEEP * Math.hypot(this.x - x, this.z - z)) this.up += this.y - f;
          this.y = f;
        }
      }
    }
    if (!this.ground) {
      this.vy -= 13.5 * dt;
      this.y += this.vy * dt;
      const floor = solids.floor(this.x, this.z, this.y - Math.min(0, this.vy * dt), 0.3);
      this.up = solids.kerb(this.x, this.z, floor);
      const f = floor + this.up;
      this.high = Math.max(0, this.y - f);
      if (this.vy <= 0 && this.y <= f) {
        this.y = f;
        this.vy = 0;
        this.ground = true;
        this.landed = true;
      }
      // Up stairs the steps come up faster than the jump, down them the ceiling comes down on the head.
      if (!this.ground) solids.jumping(this, TALL);
    } else {
      this.vy = this.high = 0;
      // Up and down a kerb in one soft step.
      const kerb = solids.kerb(this.x, this.z, this.y);
      this.up = Number.isNaN(this.up) ? kerb : ease(this.up, kerb, 16, dt);
      this.y += this.up;
    }

    this.gait(dt, (this.speed = Math.hypot(this.vx, this.vz)), solids);
    this.air = ease(this.air, this.ground ? 0 : 1, 12, dt);
    this.sit = ease(this.sit, 0, 14, dt);
  }

  // How the legs go at this speed. With shorter ones the steps are shorter, and there are more of them. solids: where each foot finds its own ground. The floor of a
  // train is level, there it is null.
  gait(dt, speed, solids = null) {
    this.solids = solids;
    const wish = solids ? Math.hypot(this.toX, this.toZ) : 0, v = speed / SIZE, on = speed >= 0.2;
    const rig = this.avatar?.rig, soles = solids && rig?.soles, slope = soles ? soles.comes(dt, this) : rig?.slope ?? 0, deep = soles ? soles.deep : 0; // the ground, as the feet feel it
    this.stride = ease(this.stride, !on ? 0 : speed < 2.7 ? clamp(v / 1.5, 0.45, 1) : 2, 10, dt);
    const was = this.rate || 0, r = clamp(this.stride - 1, 0, 1);
    // Whoever starts has the steps of the speed that is coming, so that the first one is not too long.
    this.rate = wish / SIZE > v ? rate(wish / SIZE, wish > 2.7 ? 1 : r, slope, deep) : rate(v, r, slope, deep);
    if (on && deep) this.rate *= 1 - clamp((0.5 * soles.shift * this.rate) / v, -0.15, 0.15); // the next foot shall stand better on its step
    if (solids && !wish) this.rate = Math.max(this.rate, Math.min(was, 3.2)); // and whoever brakes does not step more slowly
    else if (solids && this.stride > 0.3) this.rate = ease(was, this.rate, 9, dt);
    if (on) this.step += dt * Math.PI * this.rate * (1 + (soles?.hurry || 0));
    // Whoever stops makes the step to its end: then one foot has just come down, and the other one is the next to go.
    else this.step = Math.min(this.step + dt * Math.PI * 2.6, Math.ceil((this.step - REST) / Math.PI - 1e-6) * Math.PI + REST);
  }

  // Standing or sitting still somewhere, for example in a train.
  rest(dt, sit = 0) {
    this.solids = null;
    this.stride = ease(this.stride, 0, 10, dt);
    this.air = this.high = 0;
    this.sit = ease(this.sit, sit, 9, dt);
    this.speed = 0;
  }

  // dt: the step of the game that moved the player (the avatar works out from it how fast the floor goes)
  draw(dt = this.dt) {
    this.avatar.draw(this, dt);
    this.spots?.player(this.x, this.y, this.z, this.turn, this.sit, this.high, this.visible, this.avatar.rig);
    this.spots?.show();
  }
}

// Everything is RATIO times as big beside the avatar as in real life, see avatar-dress.js. `far`, and what update() is told about its height and
// its distance, is meant for real life: the camera itself is that much lower and closer.
export class Follow {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = -0.12;
    this.far = 4.6; // distance the player chose
    this.now = 4.6 / RATIO; // so far away it is
    this.want = 4.6 / RATIO; // as far as it would like to be here
    this.free = false; // not in a train, in the last picture
    this.room = Infinity; // from the player's feet up to where the ceiling stops the camera
    this.up = 0; // and up to where it was in the last picture
    this.lift = 0; // how much of their jump it does not follow
    this.hop = 0; // so much higher it stands to look over something low, such as a ticket machine
    this.side = SIDE / RATIO; // so far to the right of them it stands
    this.lean = 1; // it looks past their shoulder there. 0: from their head, to come around a wall on that side
    this.first = false; // looking through the eyes
    this.speed = 0.0024;
    this.shake = 0;
  }

  look(input) {
    this.yaw -= input.look.x * this.speed;
    this.pitch = clamp(this.pitch - input.look.y * this.speed, -1.35, 1.2);
    if (input.zoom) {
      if (this.first && input.zoom > 0) {
        this.first = false;
        this.far = 2.2;
      } else {
        this.far = clamp(this.far * 1.16 ** input.zoom, 1.7, 26);
        if (this.far < 1.75 && input.zoom < 0) this.first = true;
      }
    }
  }

  // Is it far enough away to see the player, and not only their back?
  sees(least = 0.7) {
    return !this.first && this.now > least / RATIO;
  }

  // Looks at a point, from behind, and moves closer when a wall is in the way. roof: how high it may go. rooms: knows
  // what is at every place, for example another ceiling above the camera than above the player. high: how high they jump just now.
  update(dt, x, y, z, { height = 1.55, max = Infinity, solids, roof = Infinity, rooms = null, side = SIDE, floor = -Infinity, sides = null, high = 0 } = {}) {
    const c = this.camera;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dx = -Math.sin(this.yaw) * cp, dz = -Math.cos(this.yaw) * cp, dy = sp;
    c.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    if (this.first) {
      c.position.set(x, y + (height + 0.08) * SIZE, z); // the eyes of the avatar
      this.now = 0;
      return;
    }
    height /= RATIO;
    // From room to room softly: how far it wants to be, and below another ceiling. Into a train and out of it at once.
    const long = Math.min(this.far, max) / RATIO, soft = this.free && !!solids, want = (this.want = soft ? ease(this.want, long, 5, dt) : long);
    this.free = !!solids;
    // In a jump it stays almost where it is: one sees the jump, and does not come above the lower edge of a door with it.
    this.lift = soft ? ease(this.lift, Math.min(high, 1), 12, dt) : 0;
    y -= this.lift;
    const close = clamp(1 - (want * RATIO - 2) / 10, 0, 1);
    let ty = y + height + 0.05 * want;
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    // Beside the player, as far as there is room: they can come closer to a wall than that.
    let aside = this.side * close;
    if (solids) aside *= solids.sweep(x, ty, z, x + rx * aside, ty, z + rz * aside, ROOM + 0.01, false);
    const ex = x + rx * aside - dx * want, ez = z + rz * aside - dz * want;
    // Over what is low, such as a ticket machine, it looks at their head.
    const hop = solids ? solids.hurdle(x, y + height, z, ex, ty - dy * want, ez, ROOM) : 0;
    ty += this.hop = soft ? ease(this.hop, hop, 14, dt) : hop;
    // Above the stairs behind them, and the floor these come from, as in the open above the ground.
    const up = Math.max(ty - dy * want, solids ? solids.over(x, ty, z, ex, ez, y) : -Infinity);
    // Not above the ceiling there, nor so high that the wall above a door is in between. What lies behind a wall does not count.
    const reach = rooms && solids ? solids.sweep(x, ty, z, ex, ty, ez, ROOM, false) : 1, here = rooms?.place(x + (ex - x) * reach, z + (ez - z) * reach, y);
    this.side = ease(this.side, here?.rail ? 0 : side / RATIO, 4, dt);
    const lid = here && here.ceiling < Infinity ? here.ceiling - UNDER : roof, door = solids ? Math.max(y + LOW, solids.under(x, ty, z, ex, ez, y)) : Infinity, top = Math.min(lid, door);
    // Softly from where it is, but never through what is above it. Outside, beside the roof over the player, nothing is.
    const most = Math.min(here?.outside ? Infinity : lid, door) + UNDER / 2;
    this.room = soft ? Math.min(clamp(top - y, Math.min(this.room, this.up) - RISE * dt, this.room + RISE * dt), most - y) : top - y;
    const ey = Math.min(up, y + this.room);
    // Has it to stand lower than it would like to, it looks up a little more, so that the player stays in the picture.
    c.rotation.x = this.pitch + Math.max(0, Math.atan2(ty - ey, cp * want) - this.pitch - KEEP);
    // The way there begins at the shoulder. Is it longer from the head? Then from there, at once.
    let clear = 1;
    this.lean = ease(this.lean, 1, 3, dt);
    if (solids) {
      clear = this.way(solids, x + rx * aside * this.lean, ty, z + rz * aside * this.lean, ex, ey, ez);
      const head = clear < 1 ? this.way(solids, x, ty, z, ex, ey, ez) : 0;
      if (head > clear) [clear, this.lean] = [head, 0];
    }
    const sx = x + rx * aside * this.lean, sz = z + rz * aside * this.lean, ux = (ex - sx) / want, uz = (ez - sz) / want;
    let far = want * clear;
    if (sides) {
      // Platform edges with a train or a glass screen
      const v = -(sx - sides.x) * sides.tz + (sz - sides.z) * sides.tx, dv = uz * sides.tx - ux * sides.tz;
      if (dv < -0.01) far = Math.min(far, Math.max(0.35, (sides.v0 - v) / dv));
      if (dv > 0.01) far = Math.min(far, Math.max(0.35, (sides.v1 - v) / dv));
    }
    // Closer at once, further away smoothly.
    this.now = far < this.now ? far : ease(this.now, far, 5, dt);
    const cx = sx + ux * this.now, cz = sz + uz * this.now;
    let cy = ty + ((ey - ty) * this.now) / want;
    if (solids && !solids.world.underground && !solids.open(cx, cz)) cy = Math.max(cy, solids.world.terrain.at(cx, cz) + 0.28);
    c.position.set(cx, clamp(cy, floor, y + this.room), cz);
    this.up = c.position.y - y;
  }

  // How far the camera gets on a line before a wall, a floor or a ceiling is in the way, 0 to 1.
  way(solids, x0, y0, z0, x1, y1, z1) {
    return Math.min(solids.sweep(x0, y0, z0, x1, y1, z1, ROOM, false), solids.between(x0, y0, z0, x1, y1, z1));
  }
}
