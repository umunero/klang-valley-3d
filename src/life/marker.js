// Shows in the city where the guidance leads: an arrow in the air and a ring on the ground, and small
// arrows on the ground along the streets. Behind walls it is still there, but faint.

import * as THREE from 'three';
import { clamp, ease } from '../core/math.js';

const YELLOW = new THREE.Color(0xffc62b).multiplyScalar(1.5);
const STEPS = 18, GAP = 5; // small arrows on the ground, and the metres between them
const INSIDE = 1.7, SMALL = 0.62; // the same in a station: closer together and smaller
const pos = new THREE.Vector3(), turn = new THREE.Quaternion(), lean = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), across = new THREE.Vector3(0, 0, 1), put = new THREE.Matrix4();

// How much higher than the land the pavement or the paving at a place is: arrow and ring lie over it.
const paved = (guide, x, y, z) => guide.game.world?.solids?.kerb(x, z, y) ?? 0;

function chevron() {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([0.42, 0, 0, -0.16, 0, -0.5, -0.42, 0, -0.5, 0.12, 0, 0, -0.42, 0, 0.5, -0.16, 0, 0.5], 3));
  shape.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 5, 5, 3, 4]);
  return shape;
}

export class Marker {
  constructor(scene) {
    const arrow = new THREE.ConeGeometry(0.34, 0.62, 4).rotateX(Math.PI).rotateY(Math.PI / 4);
    const top = new THREE.CylinderGeometry(0.11, 0.11, 0.42, 12).translate(0, 0.5, 0);
    const ring = new THREE.RingGeometry(0.72, 0.9, 48).rotateX(-Math.PI / 2);
    const make = (behind) => new THREE.MeshBasicMaterial({
      color: YELLOW, fog: false, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: !behind, transparent: true, opacity: behind ? 0.32 : 1,
      depthFunc: behind ? THREE.GreaterDepth : THREE.LessEqualDepth,
    });
    this.group = new THREE.Group();
    this.pin = new THREE.Group();
    this.rings = new THREE.Group();
    const looks = [make(true), make(false)];
    for (const material of looks) {
      this.pin.add(new THREE.Mesh(arrow, material), new THREE.Mesh(top, material));
      this.rings.add(new THREE.Mesh(ring, material));
    }
    this.group.add(this.pin, this.rings);
    this.group.traverse((o) => { o.renderOrder = 8; });
    this.group.visible = false;
    this.at = new THREE.Vector3();
    this.steps = new THREE.InstancedMesh(chevron(), make(false), STEPS);
    this.steps.frustumCulled = false;
    this.steps.renderOrder = 8;
    this.steps.visible = false;
    this.steps.material.userData.many = true; // its program is another one, see programs.js
    this.materials = [...looks, this.steps.material];
    scene.add(this.group, this.steps);
  }

  // Arrows on the ground along a way of the guide. They lie still: the player walks past them.
  lay(guide, clock) {
    const { steps } = this, way = guide.goal && guide.way?.real ? guide.way : null;
    let n = 0;
    if (way && way.off < 25) {
      const { points } = way;
      let i = way.i;
      for (let s = Math.floor((way.left - 1.5) / GAP) * GAP; n < STEPS && s > 2; s -= GAP) {
        while (i < points.length - 1 && points[i].left > s) i++;
        const a = points[i - 1], b = points[i];
        if (a.left < s) continue; // just past the corner
        const t = (a.left - s) / (a.left - b.left || 1);
        const lift = (p) => p.y - guide.ground(p.x, p.z).y;
        pos.set(a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t);
        const { y } = guide.ground(pos.x, pos.z);
        pos.y = y + Math.max(0, lift(a) + (lift(b) - lift(a)) * t) + Math.max(0.24, paved(guide, pos.x, y, pos.z) + 0.08);
        turn.setFromAxisAngle(up, -Math.atan2(b.z - a.z, b.x - a.x));
        // A wave runs along them, and the last ones get smaller.
        size.setScalar((1 + 0.22 * Math.sin(clock * 5 - n * 0.7)) * clamp((STEPS - n) / 5, 0.35, 1));
        steps.setMatrixAt(n++, put.compose(pos, turn, size));
      }
    }
    if (guide.target && guide.path?.lefts) n = this.indoors(guide.path, guide.game.player, clock);
    steps.visible = n > 0;
    if (!n) return;
    steps.count = n;
    steps.instanceMatrix.needsUpdate = true;
  }

  // From the player's feet through a station and up and down its stairs. They lie still as well: they are
  // counted from the end of the way. The points are some way before and behind the stairs, so the straight line between two of
  // them is no slope of steps: rooms knows how high the floor is.
  indoors({ points, lefts, rooms }, player, clock) {
    let n = 0, ax = player.x, ay = player.y, az = player.z, left = lefts[0] + Math.hypot(points[0].x - ax, points[0].y - ay, points[0].z - az);
    let s = Math.floor((left - 0.9) / INSIDE) * INSIDE;
    for (let i = 0; i < points.length && n < STEPS; i++) {
      const b = points[i], dx = b.x - ax, dy = b.y - ay, dz = b.z - az, flat = Math.hypot(dx, dz) || 1, long = Math.hypot(flat, dy);
      const end = left - long;
      for (; s >= end && s > 0.4 && n < STEPS; s -= INSIDE) {
        const t = (left - s) / long, x = ax + dx * t, z = az + dz * t, room = rooms.part(x, ay + dy * t + 0.9, z), ex = (dx / flat) * 0.3, ez = (dz / flat) * 0.3;
        const y = room ? rooms.floor(room, x, z) : ay + dy * t, rise = room ? (rooms.floor(room, x + ex, z + ez) - rooms.floor(room, x - ex, z - ez)) / 0.6 : dy / flat;
        // On stairs a little higher, above the edges of the steps.
        pos.set(x, y + (Math.abs(rise) > 0.1 ? 0.2 : 0.07), z);
        turn.setFromAxisAngle(up, -Math.atan2(dz, dx)).multiply(lean.setFromAxisAngle(across, Math.atan(rise)));
        size.setScalar(SMALL * (1 + 0.2 * Math.sin(clock * 5 - n * 0.7)) * clamp((STEPS - n) / 5, 0.35, 1));
        this.steps.setMatrixAt(n++, put.compose(pos, turn, size));
      }
      [ax, ay, az, left] = [b.x, b.y, b.z, end];
    }
    return n;
  }

  update(dt, guide, camera, clock) {
    const { group, pin, rings, at } = this, { target } = guide;
    this.lay(guide, clock);
    group.visible = !!target;
    if (!target) return;
    const jump = Math.hypot(target.x - at.x, target.z - at.z) > 0.5;
    at.set(target.x, jump ? target.y : ease(at.y, target.y, 8, dt), target.z);
    group.position.copy(at);
    const d = camera.position.distanceTo(at);
    // Far away it grows, so it stays visible down a long street.
    const big = clamp(d / 22, 1, 26);
    pin.scale.setScalar(big);
    pin.position.y = 2.5 + big * 0.9 + Math.sin(clock * 2.6) * 0.12 * big;
    pin.rotation.y = clock * 1.1;
    const beat = (clock * 0.7) % 1;
    rings.scale.setScalar(0.75 + beat * 0.5);
    rings.position.y = 0.06 + paved(guide, at.x, at.y, at.z);
    rings.visible = d < 90;
  }
}
