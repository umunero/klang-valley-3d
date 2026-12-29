// Shows the buses that stand at the platforms of a hub. Nothing drives and nobody sits in them. Each is put there when somebody comes near and taken away
// when they have gone. Close by one looks through its windows, further away they are only painted: the levels in core/settings.js say from where on.

import * as THREE from 'three';
import { geometryOf } from '../../world/built.js';
import { glass, solid } from './paint.js';

const ABOVE = 0.012; // metres between the ground and the tyres: else the two would flicker
const FLOOR = 3; // metres higher or lower than a bus, one is on another floor
const ROOM = 0.6; // a bus does not appear when somebody is closer to its side than this
const STAY = [3, 10, 30]; // so many metres farther than where it is put there, a version still stays

export class Standing {
  // prepare(material): see Programs.make() in world/programs.js. make(job): resolves with the lists of a bus, see maker.js.
  constructor(world, prepare, make) {
    Object.assign(this, { world, prepare, make, list: [], busy: false, broken: false, x: 0, y: 0, z: 0 });
  }

  // buses: { id, how, x, z, turn, long, wide, high, weak }, see stations/README.md.
  add(buses) {
    const { terrain } = this.world;
    for (const bus of buses) {
      const { x, z, turn, long, wide } = bus, cos = Math.cos(turn), sin = Math.sin(turn), a = long / 2 - 2, b = wide / 2;
      // It stands on the road where its wheels are, and leans with it: roads fall to one side.
      const [fl, fr, rl, rr] = [[a, -b], [a, b], [-a, -b], [-a, b]].map(([a, b]) => terrain.at(x + cos * a - sin * b, z + sin * a + cos * b));
      const y = (fl + fr + rl + rr) / 4, slope = Math.atan2(fl + fr - rl - rr, a * 4), lean = Math.atan2(fl + rl - fr - rr, b * 4);
      this.list.push({ ...bus, cos, sin, y, slope, lean, lod: null, want: null, group: null, walls: null });
    }
  }

  // Are they not all as they have to be seen from where somebody was at the last update()?
  get waits() {
    return !this.broken && this.list.some(({ want, lod }) => want !== lod);
  }

  // x, y, z: where somebody stands. Asks for one bus at a time, the nearest first. Until a new version is there, the old one stays.
  update(x, y, z) {
    if (this.broken) return;
    this.x = x;
    this.y = y;
    this.z = z;
    let next = null, close = Infinity;
    for (const bus of this.list) {
      const side = beside(bus, x, z), away = Math.hypot(side, Math.max(0, Math.abs(y - bus.y) - FLOOR));
      bus.want = this.version(bus, side, away, y);
      if (bus.want === null) {
        if (bus.lod !== null) this.clear(bus);
      } else if (bus.want !== bus.lod && away < close) {
        next = bus;
        close = away;
      }
    }
    if (next && !this.busy) this.fetch(next);
  }

  // 0 near, 1 middle, 2 far or null: not there.
  version(bus, side, away, y) {
    const { quality } = this.world, there = bus.lod !== null;
    if (bus.lost || (quality.plain && !bus.weak)) return null;
    // Nobody is locked into a bus: it goes while they are where it stands, for example after a jump.
    if (side < (there ? 0.01 : ROOM) && y > bus.y - FLOOR && y < bus.y + bus.high) return null;
    return away < quality.inside + stay(bus, 0) ? 0 : away < quality.shape + stay(bus, 1) ? 1 : away < quality.halls + stay(bus, 2) ? 2 : null;
  }

  async fetch(bus) {
    const { id, how, want: lod } = bus;
    this.busy = true;
    try {
      this.ready ??= Promise.all([this.prepare(solid), this.prepare(glass)]);
      const [made, programs] = await Promise.all([this.make({ id, how, lod }), this.ready]);
      this.broken = programs.includes(false); // the graphics chip refuses the paint: all of them would be black
      // Has somebody gone on meanwhile? A bus that is there keeps its version, one that is missing takes what there is.
      if (!this.broken && (bus.want === lod || (bus.want !== null && bus.lod === null))) this.show(bus, lod, made);
    } catch (err) {
      console.error('buses', err);
      bus.lost = true;
    }
    this.busy = false;
    this.update(this.x, this.y, this.z); // the next one
  }

  show(bus, lod, made) {
    const { world } = this, { shade } = made, group = new THREE.Group(), body = meshFor(bus, made.solid, solid), shape = body.geometry;
    group.position.set(bus.x, bus.y + ABOVE, bus.z);
    group.rotation.set(bus.lean, -bus.turn, bus.slope, 'YZX');
    body.castShadow = lod < 2;
    body.receiveShadow = true;
    if (shade) {
      // Its shadow has a simple shape of its own: half the work.
      shape.setDrawRange(0, shade);
      body.onBeforeShadow = () => shape.setDrawRange(shade, Infinity);
      body.onAfterShadow = () => shape.setDrawRange(0, shade);
    }
    group.add(body);
    if (made.glass) {
      const panes = meshFor(bus, made.glass, glass);
      panes.renderOrder = 7; // after the glass of the stations
      group.add(panes);
    }
    this.remove(bus);
    Object.assign(bus, { lod, group });
    world.surface.add(group);
    world.finished(group);
    bus.walls ??= this.walls(bus);
  }

  // What people, the camera and the way on the ground go around.
  walls({ x, y, z, cos, sin, long, wide, high }) {
    const corner = (a, b) => [x + cos * a * long / 2 - sin * b * wide / 2, z + sin * a * long / 2 + cos * b * wide / 2];
    const corners = [corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1)];
    return this.world.solids.add(x, z, long / 2, corners.flatMap((from, i) => [...from, ...corners[(i + 1) % 4], y - 1, y + high]));
  }

  remove(bus) {
    if (!bus.group) return;
    this.world.surface.remove(bus.group);
    for (const { geometry } of bus.group.children) geometry.dispose();
    bus.group = null;
  }

  clear(bus) {
    this.remove(bus);
    this.world.solids.remove(bus.walls);
    bus.lod = bus.walls = null;
  }
}

// Not meshOf(): that is for what is never turned, and it chooses itself what is drawn, also the part that only throws the shadow.
// The ball around a bus is a little bigger because of its mirrors.
function meshFor({ long, wide, high }, lists, material) {
  const mesh = new THREE.Mesh(geometryOf(lists), material);
  mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, high / 2, 0), Math.hypot(long / 2 + 0.6, high / 2, wide / 2 + 0.6));
  return mesh;
}

const stay = ({ lod }, version) => (lod !== null && lod <= version ? STAY[version] : 0);

// Metres to the side of a bus, 0 for somebody who is inside.
function beside({ x, z, cos, sin, long, wide }, px, pz) {
  const dx = px - x, dz = pz - z;
  return Math.hypot(Math.max(0, Math.abs(dx * cos + dz * sin) - long / 2), Math.max(0, Math.abs(dz * cos - dx * sin) - wide / 2));
}
