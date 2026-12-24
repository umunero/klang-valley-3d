// Shows in the city where the guidance leads: an arrow in the air and a ring on the ground, and small
// arrows on the ground along the streets. Behind walls it is still there, but faint.

import * as THREE from 'three';
import { clamp, ease } from '../core/math.js';

const YELLOW = new THREE.Color(0xffc62b).multiplyScalar(1.5);
const STEPS = 18, GAP = 5; // small arrows on the ground, and the metres between them
const pos = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), put = new THREE.Matrix4();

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
    for (const material of [make(true), make(false)]) {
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
        pos.y = guide.ground(pos.x, pos.z).y + Math.max(0, lift(a) + (lift(b) - lift(a)) * t) + 0.24;
        turn.setFromAxisAngle(up, -Math.atan2(b.z - a.z, b.x - a.x));
        // A wave runs along them, and the last ones get smaller.
        size.setScalar((1 + 0.22 * Math.sin(clock * 5 - n * 0.7)) * clamp((STEPS - n) / 5, 0.35, 1));
        steps.setMatrixAt(n++, put.compose(pos, turn, size));
      }
    }
    steps.visible = n > 0;
    if (!n) return;
    steps.count = n;
    steps.instanceMatrix.needsUpdate = true;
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
    rings.position.y = 0.06;
    rings.visible = d < 90;
  }
}
