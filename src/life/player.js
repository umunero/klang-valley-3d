// The person you control: walking, running, jumping, and the camera that follows.

import { clamp, ease, turnTo } from '../core/math.js';
import { Avatar } from './avatar.js';
import { LOOKS } from './avatar-dress.js';

const WALK = 1.7, JOG = 3.7, SPRINT = 7.6;
const RADIUS = 0.32, TALL = 1.75;

export class Player {
  constructor(scene, materials, options) {
    this.spots = options?.spots;
    // Weak devices (no shadows) get the plain body
    this.avatar = new Avatar(scene, materials.light, { look: LOOKS.traveller, shadows: options?.shadows ?? true, plain: options?.plain ?? options?.shadows === false });
    this.x = this.z = this.y = 0;
    this.vx = this.vz = this.vy = 0;
    this.turn = 0; // direction the body faces
    this.step = 0;
    this.stride = 0;
    this.sit = 0;
    this.air = 0;
    this.ground = true;
    this.high = 0; // metres above the ground, after a jump
    this.up = 0; // how far a pavement lifts the feet above the floor below it
    this.dt = undefined; // the step of the game at this picture, set by the game before it draws (without it the avatar takes the clock)
    this.railX = this.railZ = undefined; // in a train: the nearest point of the rail above, seen from the body (x ahead, z to the right); the train code may set it
    this.visible = true;
  }

  place(x, y, z, turn = this.turn) {
    Object.assign(this, { x, y, z, turn, vx: 0, vy: 0, vz: 0, ground: true, up: NaN, railX: undefined, railZ: undefined }); // up: not known yet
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
    const grip = this.ground ? (top ? 9 : 12) : 1.6;
    this.vx = ease(this.vx, gx, grip, dt);
    this.vz = ease(this.vz, gz, grip, dt);
    if (top) this.turn += turnTo(this.turn, Math.atan2(gz, gx)) * (1 - Math.exp(-11 * dt));

    if (jump && this.ground) {
      this.vy = 5.1;
      this.ground = false;
    }
    if (this.ground && this.up) this.y -= this.up; // down to the floor, for as long as the feet look for it
    // Small steps, so nobody runs through a thin wall.
    const steps = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.22));
    for (let i = 0; i < steps; i++) {
      const nx = this.x + (this.vx * dt) / steps, nz = this.z + (this.vz * dt) / steps;
      const p = solids.push(nx, nz, RADIUS, this.y + 0.45, this.y + TALL);
      const at = limit ? limit(p.x, p.z, this) : p;
      const f = solids.floor(at.x, at.z, this.y, this.ground ? 0.55 : 0.3);
      if (f === -Infinity && this.ground) continue; // nothing to stand on there
      this.x = at.x;
      this.z = at.z;
      if (this.ground) {
        if (f < this.y - 0.7) this.ground = false; // walked off an edge
        else this.y = f;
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
    } else {
      this.vy = this.high = 0;
      // Up and down a kerb in one soft step.
      const kerb = solids.kerb(this.x, this.z, this.y);
      this.up = Number.isNaN(this.up) ? kerb : ease(this.up, kerb, 16, dt);
      this.y += this.up;
    }

    const v = Math.hypot(this.vx, this.vz);
    this.speed = v;
    this.stride = ease(this.stride, v < 0.2 ? 0 : v < 4.4 ? clamp(v / 2.4, 0.35, 1.25) : 2, 10, dt);
    this.step += dt * (v < 0.2 ? 0 : 3.1 + v * 1.42);
    this.air = ease(this.air, this.ground ? 0 : 1, 12, dt);
    this.sit = ease(this.sit, 0, 14, dt);
  }

  // Standing or sitting still somewhere, for example in a train.
  rest(dt, sit = 0) {
    this.stride = ease(this.stride, 0, 10, dt);
    this.air = this.high = 0;
    this.sit = ease(this.sit, sit, 9, dt);
    this.speed = 0;
  }

  // dt: the step of the game that moved the player (the avatar works out from it how fast the floor goes)
  draw(dt = this.dt) {
    this.avatar.draw(this, dt);
    this.spots?.player(this.x, this.y, this.z, this.turn, this.sit, this.high, this.visible);
    this.spots?.show();
  }
}

export class Follow {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = -0.12;
    this.far = 4.6; // distance the player chose
    this.now = 4.6;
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

  // Looks at a point, from behind, and moves closer when a wall is in the way.
  update(dt, x, y, z, { height = 1.55, max = Infinity, solids, roof = Infinity, side = 0.42, floor = -Infinity, sides = null } = {}) {
    const c = this.camera;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dx = -Math.sin(this.yaw) * cp, dz = -Math.cos(this.yaw) * cp, dy = sp;
    c.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    if (this.first) {
      c.position.set(x, y + height + 0.08, z);
      this.now = 0;
      return;
    }
    let want = Math.min(this.far, max);
    const close = clamp(1 - (want - 2) / 10, 0, 1);
    const rx = Math.cos(this.yaw) * side * close, rz = -Math.sin(this.yaw) * side * close;
    const tx = x + rx, ty = y + height + 0.05 * want, tz = z + rz;
    if (solids) {
      const line = [x, ty, z, tx - dx * (want + 0.35), ty - dy * (want + 0.35), tz - dz * (want + 0.35)];
      want = Math.max(0.35, Math.min(want, (want + 0.35) * solids.clear(...line) - 0.35, (want + 0.35) * solids.between(...line)));
    }
    if (sides) {
      // Platform edges with a train or a glass screen
      const v = -(tx - sides.x) * sides.tz + (tz - sides.z) * sides.tx, dv = dx * sides.tz - dz * sides.tx;
      if (dv < -0.01) want = Math.min(want, Math.max(0.35, (sides.v0 - v) / dv));
      if (dv > 0.01) want = Math.min(want, Math.max(0.35, (sides.v1 - v) / dv));
    }
    // Closer at once, further away smoothly.
    this.now = want < this.now ? want : ease(this.now, want, 5, dt);
    let cy = ty - dy * this.now;
    const cx = tx - dx * this.now, cz = tz - dz * this.now;
    if (solids && !solids.world.underground && !solids.open(cx, cz)) cy = Math.max(cy, solids.world.terrain.at(cx, cz) + 0.28);
    cy = clamp(cy, floor, roof);
    c.position.set(cx, cy, cz);
  }
}
