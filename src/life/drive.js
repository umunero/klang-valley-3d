// Driving a car yourself. An object of this class is game.mode while the player sits at the wheel.
//
// W/S or the stick: go, brake, reverse. A/D or the stick: steer. Space: hand brake.
// Q: horn. V: view (behind, far behind, the driver's eyes). F or E: get out, when nearly stopped.

import { clamp, ease, turnTo } from '../core/math.js';
import { MODELS } from './carshapes.js';

const TOP = 150 / 3.6;
const REVERSE = 7; // m/s
const OUT = 5 / 3.6; // slow enough to get out
const GRIP = 9; // m/s2 sideways before the tyres let go
const SLIDE = 3.5; // the same with the hand brake on

export class Drive {
  // car: { x, y, z, turn, model, color, plate, v, owner (the Traffic it comes from, may be missing) }
  constructor(game, car) {
    this.game = game;
    this.isCar = true;
    this.owner = car.owner ?? null;
    const m = MODELS[car.model];
    this.model = car.model;
    this.color = car.color;
    this.plate = car.plate ?? 1234;
    this.x = car.x;
    this.y = car.y;
    this.z = car.z;
    this.turn = car.turn;
    this.slope = car.slope ?? 0;
    this.up = game.world.solids.kerb(car.x, car.z, car.y); // how far a pavement lifts the wheels above the floor below it
    this.length = m.length;
    this.width = m.width;
    this.r = m.width / 2;
    this.half = Math.max(0, m.length / 2 - m.width / 2);
    this.wheelbase = m.wheelbase;
    this.radius = m.radius;
    this.bike = m.leans;
    this.eye = m.eye;
    this.parked = false;
    this.speed = car.v ?? 0; // forwards, minus is backwards
    this.vx = Math.cos(this.turn) * this.speed;
    this.vz = Math.sin(this.turn) * this.speed;
    this.vy = 0;
    this.steer = 0;
    this.roll = 0;
    this.bank = 0;
    this.dip = 0;
    this.braking = false;
    this.accel = 0;
    this.pull = 0;
    this.road = '';
    this.view = 0;
    this.looked = 0; // seconds since the mouse was last used, counting down
    this.sinceRoad = 1;
    this.away = 0;
    this.v = Math.abs(this.speed);
    this.c = Math.cos(this.turn);
    this.sn = Math.sin(this.turn);
    this.id = -999;
    this.blocker = null;
    this.leaveNow = () => this.leave();
    const { follow, player } = game;
    this.first = follow.first;
    follow.first = false;
    follow.yaw = -this.turn - Math.PI / 2;
    follow.pitch = -0.2;
    player.visible = false;
    player.sit = 1;
    this.owner?.claim(car);
    if (this.owner) this.owner.driven = this;
    this.sit();
  }

  update(dt) {
    const { game } = this;
    const { input } = game;
    const free = input.free && !game.busy;
    const want = free ? input.move() : { x: 0, y: 0 };
    const hand = free && input.holds('jump');
    input.hit('jump');
    if (free && input.hit('horn')) game.sound?.play('horn', 0.8);
    if (free && input.hit('view')) this.view = (this.view + 1) % 3;

    this.y -= this.up; // down to the floor, until the wheels stand again
    // Small steps, so that a fast car does not jump through a wall.
    const steps = clamp(Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.35), 1, 12);
    const before = this.speed;
    for (let i = 0; i < steps; i++) this.move(dt / steps, want, hand);
    this.accel = ease(this.accel, (this.speed - before) / Math.max(dt, 1e-3), 8, dt);
    this.stand(dt);
    this.lean(dt);
    this.v = Math.abs(this.speed);
    this.c = Math.cos(this.turn);
    this.sn = Math.sin(this.turn);
    this.roll += (this.speed * dt) / this.radius;
    this.sit();
    this.see(dt);

    this.sinceRoad += dt;
    if (this.sinceRoad > 0.3 && this.owner) {
      this.sinceRoad = 0;
      const near = this.owner.net.nearest(this.x, this.z, this.y, 14);
      this.road = near && near.d < near.edge.width / 2 + 2 ? near.edge.name : '';
    }
    if (!game.busy && this.v < OUT) {
      game.hint?.('car', 'Get out', this.leaveNow);
      game.hint?.('use', 'Get out', this.leaveNow);
    }
  }

  // One small step of the car: engine, brakes, steering and grip.
  move(dt, want, hand) {
    let fx = Math.cos(this.turn), fz = Math.sin(this.turn);
    let ahead = this.vx * fx + this.vz * fz;
    let across = this.vz * fx - this.vx * fz; // to the right
    const gas = Math.abs(want.y) > 0.08 ? want.y : 0;

    let push = 0, brake = 0;
    if (gas > 0) {
      if (ahead < -0.5) brake = 9 * gas;
      else push = Math.min(4.4 * gas, (72 * gas) / Math.max(ahead, 1));
    } else if (gas < 0) {
      if (ahead > 0.5) brake = 9 * -gas;
      else if (ahead > -REVERSE) push = 2.8 * gas;
    }
    if (hand) brake = Math.max(brake, 5.5);
    this.braking = brake > 0;
    push -= 9.81 * Math.sin(this.slope);
    // Air and tyres.
    push -= 0.00095 * ahead * Math.abs(ahead);
    const rolling = 0.14 + brake;
    ahead += push * dt;
    ahead -= Math.sign(ahead) * Math.min(Math.abs(ahead), rolling * dt);
    // Standing still with nothing pressed, the car stays put, also on a slope.
    if (!gas && Math.abs(ahead) < 0.35) ahead = 0;
    ahead = clamp(ahead, -REVERSE, TOP);

    // Less steering when fast, so the tyres can follow.
    const most = Math.min(0.6, Math.atan((this.wheelbase * GRIP * 0.85) / Math.max(ahead * ahead, 4)));
    const goal = clamp(want.x, -1, 1) * most;
    this.steer = ease(this.steer, goal, Math.abs(goal) < Math.abs(this.steer) ? 9 : 5, dt);
    let spin = (ahead * Math.tan(this.steer)) / this.wheelbase; // radians per second, right is positive
    if (hand && Math.abs(ahead) > 4) spin *= 1.6;
    spin = clamp(spin, -2.4, 2.4);
    this.pull = spin * ahead;
    this.turn += spin * dt;

    // The car points the new way, the speed still the old way: the tyres pull it round.
    const wx = fx * ahead - fz * across, wz = fz * ahead + fx * across;
    fx = Math.cos(this.turn);
    fz = Math.sin(this.turn);
    ahead = wx * fx + wz * fz;
    across = wz * fx - wx * fz;
    across -= Math.sign(across) * Math.min(Math.abs(across), (hand ? SLIDE : GRIP) * dt);
    this.vx = fx * ahead - fz * across;
    this.vz = fz * ahead + fx * across;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.walls();
    this.cars();
    this.drop(dt);
    this.speed = this.vx * Math.cos(this.turn) + this.vz * Math.sin(this.turn);
  }

  // Pushes the car out along (nx, nz) and takes away the speed into the obstacle.
  bump(nx, nz, deep, at) {
    this.x += nx * deep;
    this.z += nz * deep;
    const into = this.vx * nx + this.vz * nz;
    if (into >= 0) return 0;
    this.vx -= nx * into * 1.15;
    this.vz -= nz * into * 1.15;
    // Scraping along costs speed too.
    const rub = Math.max(0, 1 - 0.02 * -into);
    this.vx *= rub;
    this.vz *= rub;
    // A knock on the nose or the tail turns the car.
    const torque = at * (Math.cos(this.turn) * nz - Math.sin(this.turn) * nx);
    this.turn += clamp(torque * -into * 0.006, -0.08, 0.08);
    return -into;
  }

  // Circles along the body: three for a car, more for a long one.
  circles() {
    return this.length > 6 ? 6 : 3;
  }

  walls() {
    const solids = this.game.world.solids;
    const n = this.circles();
    const r = this.bike ? 0.4 : this.r;
    const reach = Math.max(0, this.length / 2 - r);
    for (let i = 0; i < n; i++) {
      const at = reach * (1 - (2 * i) / (n - 1));
      const cx = this.x + Math.cos(this.turn) * at, cz = this.z + Math.sin(this.turn) * at;
      const p = solids.push(cx, cz, r, this.y + 0.35, this.y + 1.4);
      if (!p.hit) continue;
      const dx = p.x - cx, dz = p.z - cz;
      const deep = Math.hypot(dx, dz);
      if (deep > 1e-4) this.bump(dx / deep, dz / deep, deep, at);
    }
  }

  cars() {
    const owner = this.owner;
    if (!owner) return;
    const r = this.bike ? 0.4 : this.r;
    const reach = Math.max(0, this.length / 2 - r);
    const n = this.circles();
    owner.each(this.x, this.z, this.length / 2 + 1, (o) => {
      if (Math.abs(o.y - this.y) > 1.8) return;
      const need = r + o.r;
      for (let i = 0; i < n; i++) {
        const at = reach * (1 - (2 * i) / (n - 1));
        const cx = this.x + Math.cos(this.turn) * at, cz = this.z + Math.sin(this.turn) * at;
        const t = clamp((cx - o.x) * o.c + (cz - o.z) * o.sn, -o.half, o.half);
        const dx = cx - o.x - o.c * t, dz = cz - o.z - o.sn * t;
        const d = Math.hypot(dx, dz);
        if (d >= need || d < 1e-4) continue;
        const hard = this.bump(dx / d, dz / d, need - d, at);
        // The other one stops too.
        if (!o.parked && hard > 0.3) {
          o.v = Math.min(o.v, Math.max(0, o.v - hard));
          o.hit = 2.5;
        }
      }
    });
  }

  // Keeps the wheels on the road, the ground or a flyover. Off an edge the car falls; it never jumps.
  drop(dt) {
    const solids = this.game.world.solids;
    const floor = solids.floor(this.x, this.z, this.y, 0.7);
    if (floor === -Infinity) return;
    if (floor >= this.y - 0.4) {
      this.y = floor;
      this.vy = 0;
    } else {
      this.vy -= 9.81 * dt;
      this.y = Math.max(floor, this.y + this.vy * dt);
    }
  }

  // The slope under the two axles. Up a kerb goes one after the other, softly.
  stand(dt) {
    const solids = this.game.world.solids;
    const d = this.wheelbase / 2;
    const c = Math.cos(this.turn) * d, s = Math.sin(this.turn) * d;
    let front = solids.floor(this.x + c, this.z + s, this.y, 0.9), back = solids.floor(this.x - c, this.z - s, this.y, 0.9);
    if (!(Math.abs(front - this.y) < 1)) front = this.y;
    if (!(Math.abs(back - this.y) < 1)) back = this.y;
    const kf = solids.kerb(this.x + c, this.z + s, front), kb = solids.kerb(this.x - c, this.z - s, back);
    this.slope = ease(this.slope, Math.atan2(front + kf - back - kb, this.wheelbase), 14, dt);
    this.up = ease(this.up, (kf + kb) / 2, 14, dt);
    this.y += this.up;
  }

  // Body roll and nose dip. A motorbike leans into the bend.
  lean(dt) {
    const bank = this.bike ? clamp(Math.atan(this.pull / 9.81), -0.6, 0.6) : clamp(-this.pull * 0.006, -0.055, 0.055);
    this.bank = ease(this.bank, bank, 7, dt);
    this.dip = ease(this.dip, this.bike ? 0 : clamp(-this.accel * 0.0038, -0.022, 0.035), 7, dt);
  }

  // The player goes where the car goes.
  sit() {
    const { player } = this.game;
    player.x = this.x;
    player.y = this.y;
    player.z = this.z;
    player.turn = this.turn;
    player.speed = Math.abs(this.speed);
    player.sit = 1;
    player.stride = 0;
    player.air = 0;
    player.ground = true;
    player.visible = false;
  }

  // The camera: softly behind the car, or in the driver's seat.
  see(dt) {
    const { game } = this;
    const { follow, input, camera, world, terrain } = game;
    const behind = -this.turn - Math.PI / 2;
    // The view turns with the car.
    follow.yaw -= turnTo(this.lastTurn ?? this.turn, this.turn) * (this.looked > 0 || this.view === 2 ? 1 : 0.35);
    this.lastTurn = this.turn;
    if (Math.abs(input.look.x) + Math.abs(input.look.y) > 1) this.looked = 1.5;
    else this.looked -= dt;
    if (this.looked <= 0 && this.v > 0.6) {
      follow.yaw += turnTo(follow.yaw, behind) * (1 - Math.exp(-3.2 * dt));
      follow.pitch = ease(follow.pitch, this.view === 2 ? -0.05 : this.view === 1 ? -0.3 : -0.17, 2.5, dt);
    }
    follow.first = false;
    const yaw = follow.yaw;
    if (this.view === 2) {
      // Eyes of the driver, on the right-hand seat.
      const c = Math.cos(this.turn), s = Math.sin(this.turn);
      const e = this.eye;
      camera.position.set(this.x + c * e.x - s * e.z, this.y + e.y + Math.sin(this.slope) * e.x, this.z + s * e.x + c * e.z);
      const off = turnTo(behind, yaw);
      camera.rotation.set(follow.pitch + this.slope * Math.cos(off), yaw, 0, 'YXZ');
      return;
    }
    const zoom = clamp((follow.far ?? 4.6) / 4.6, 0.65, 2.2);
    const want = ((this.view === 1 ? 15 : 5.2) + this.length * (this.view === 1 ? 1 : 0.55) + this.v * 0.045) * zoom;
    const pitch = follow.pitch;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const dx = -Math.sin(yaw) * cp, dy = sp, dz = -Math.cos(yaw) * cp;
    const tx = this.x, ty = this.y + 1.25 + this.length * 0.08 + (this.view === 1 ? 1 : 0), tz = this.z;
    let far = want;
    const solids = world.solids;
    const t = solids.clear(tx, ty, tz, tx - dx * (want + 0.35), ty - dy * (want + 0.35), tz - dz * (want + 0.35));
    if (t < 1) far = Math.max(1.2, (want + 0.35) * t - 0.35);
    // Closer at once, further away softly.
    this.away = !this.away || far < this.away ? far : ease(this.away, far, 4, dt);
    const cx = tx - dx * this.away, cz = tz - dz * this.away;
    let cy = ty - dy * this.away;
    if (!world.underground && !solids.open(cx, cz)) cy = Math.max(cy, terrain.at(cx, cz) + 0.45);
    camera.position.set(cx, cy, cz);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  // Called by the traffic when it draws.
  draw(fleet, lights) {
    fleet.add(this.model, this.x, this.y, this.z, this.turn, this.slope, {
      color: this.color, plate: this.plate, steer: this.steer, roll: this.roll, brake: this.braking ? 1 : 0, signal: 0, lights,
      driver: this.view !== 2, bank: this.bank, dip: this.dip,
    });
  }

  // Where one can get out: the driver's door, else the other one, else behind the car.
  door() {
    const { game, owner } = this;
    const solids = game.world.solids;
    const c = Math.cos(this.turn), s = Math.sin(this.turn);
    const side = this.width / 2 + 0.6, along = clamp(this.eye.x, -this.half, this.half);
    const spots = [[along, side], [along, -side], [-this.length / 2 - 0.6, 0], [this.length / 2 + 0.6, 0]];
    for (const [u, v] of spots) {
      const x = this.x + c * u - s * v, z = this.z + s * u + c * v;
      const y = solids.floor(x, z, this.y, 0.8);
      if (!(Math.abs(y - this.y) < 1.2)) continue;
      const p = solids.push(x, z, 0.32, y + 0.45, y + 1.75);
      if (p.hit && Math.hypot(p.x - x, p.z - z) > 0.08) continue;
      if (owner?.near(x, z, 0.32, y)) continue;
      // No wall between the seat and the place.
      if (solids.clear(this.x, this.y + 1, this.z, x, y + 1, z) < 1) continue;
      return { x, y, z };
    }
    return { x: this.x - s * side, y: this.y, z: this.z + c * side };
  }

  leave() {
    const { game, owner } = this;
    if (game.mode !== this) return;
    const at = this.door();
    owner?.leftCar(this);
    if (owner) owner.driven = null;
    game.mode = null;
    game.player.place(at.x, at.y, at.z, this.turn);
    game.player.sit = 0;
    game.player.speed = 0;
    game.player.visible = true;
    game.follow.first = this.first;
    game.follow.yaw = -this.turn - Math.PI / 2;
    game.follow.pitch = -0.12;
  }
}
